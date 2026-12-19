// The fake Supabase used by the other tests must behave like the services it
// stands in for where those differences would hide real bugs: PostgREST
// transactions and unique constraints, GoTrue sessions and current account
// metadata, and live table access from fixtures.
import test from 'node:test'
import assert from 'node:assert/strict'
import { startFakeSupabase } from './helpers/fake-supabase.mjs'
import { seedTables } from './helpers/fixtures.mjs'

const json = (body) => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})

test('an unseeded table stays live: rows pushed through the accessor are visible to REST reads', async (t) => {
  const fake = await startFakeSupabase({ tables: {} })
  t.after(() => fake.close())
  fake.table('contact_enquiries').push({ id: 'e1', name: 'Asha', email: 'asha@example.com' })
  const res = await fetch(`${fake.url}/rest/v1/contact_enquiries?select=*`)
  const rows = await res.json()
  assert.equal(rows.length, 1)
  assert.equal(rows[0].id, 'e1')
})

test('a batch insert that hits a unique constraint leaves no earlier row behind', async (t) => {
  const tables = seedTables()
  const fake = await startFakeSupabase({ tables })
  t.after(() => fake.close())
  const before = fake.table('projects').length

  const res = await fetch(`${fake.url}/rest/v1/projects`, {
    ...json([
      { id: 'p-fresh', slug: 'fresh-batch-project', status: 'draft', sort_order: 0, data: {} },
      { id: 'p-dup', slug: 'nightshift', status: 'draft', sort_order: 0, data: {} },
    ]),
    headers: { 'content-type': 'application/json', prefer: 'return=representation' },
  })
  assert.equal(res.status, 409)
  assert.equal(fake.table('projects').length, before, 'the failed batch is rolled back as a whole')
  assert.ok(!fake.table('projects').some((p) => p.id === 'p-fresh'))

  // A batch without conflicts commits in one go.
  const ok = await fetch(`${fake.url}/rest/v1/projects`, {
    ...json([{ id: 'p-fresh', slug: 'fresh-batch-project', status: 'draft', sort_order: 0, data: {} }]),
    headers: { 'content-type': 'application/json', prefer: 'return=representation' },
  })
  assert.equal(ok.status, 201)
  assert.equal(fake.table('projects').length, before + 1)
})

test('PATCH enforces unique values and changes nothing on a conflict', async (t) => {
  const tables = seedTables()
  const fake = await startFakeSupabase({ tables })
  t.after(() => fake.close())
  const fresh = fake.table('projects').find((p) => p.slug !== 'nightshift')
  const originalSlug = fresh.slug

  // Renaming onto another project's slug is refused and neither row changes.
  const clash = await fetch(`${fake.url}/rest/v1/projects?id=eq.${fresh.id}`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ slug: 'nightshift' }),
  })
  assert.equal(clash.status, 409)
  assert.equal(fake.table('projects').find((p) => p.id === fresh.id).slug, originalSlug)

  // A non-conflicting rename still works.
  const ok = await fetch(`${fake.url}/rest/v1/projects?id=eq.${fresh.id}`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ slug: 'renamed-project' }),
  })
  assert.equal(ok.status, 200)
  assert.equal(fake.table('projects').find((p) => p.id === fresh.id).slug, 'renamed-project')
})

test('refreshing keeps the session identity, reads current account metadata, and logout ends the whole session', async (t) => {
  const fake = await startFakeSupabase({
    users: [{ email: 'admin@example.com', password: 'pw', role: 'admin' }],
  })
  t.after(() => fake.close())

  const signIn = async () => {
    const res = await fetch(
      `${fake.url}/auth/v1/token?grant_type=password`,
      json({ email: 'admin@example.com', password: 'pw' }),
    )
    return res.json()
  }
  const refresh = async (token) => {
    const res = await fetch(`${fake.url}/auth/v1/token?grant_type=refresh_token`, json({ refresh_token: token }))
    return res.json()
  }
  const logout = (access) =>
    fetch(`${fake.url}/auth/v1/logout`, { method: 'POST', headers: { authorization: `Bearer ${access}` } })

  const first = await signIn()
  const second = await signIn() // an unrelated session (another browser)

  // The account is demoted to editor; refreshing returns the new role and a
  // new token pair, and the old refresh token is spent.
  fake.setUser('admin@example.com', { role: 'editor' })
  const rotated = await refresh(first.refresh_token)
  assert.equal(rotated.refresh_token !== first.refresh_token, true)
  assert.equal(rotated.user.app_metadata.role, 'editor', 'refresh returns current metadata')
  const reused = await fetch(
    `${fake.url}/auth/v1/token?grant_type=refresh_token`,
    json({ refresh_token: first.refresh_token }),
  )
  assert.equal(reused.status, 400, 'a spent refresh token stops working')

  // GET /user reports the current role too.
  const me = await fetch(`${fake.url}/auth/v1/user`, { headers: { authorization: `Bearer ${rotated.access_token}` } })
  assert.equal((await me.json()).app_metadata.role, 'editor')

  // Logging out with the rotated pair revokes every token of that session
  // (including the original pair) but leaves the other session alone.
  const out = await logout(rotated.access_token)
  assert.equal(out.status, 204)
  const oldAccess = await fetch(`${fake.url}/auth/v1/user`, {
    headers: { authorization: `Bearer ${first.access_token}` },
  })
  assert.equal(oldAccess.status, 401, 'the pre-refresh access token is gone with the session')
  const oldRefresh = await fetch(
    `${fake.url}/auth/v1/token?grant_type=refresh_token`,
    json({ refresh_token: rotated.refresh_token }),
  )
  assert.equal(oldRefresh.status, 400, 'the current refresh token is revoked too')

  const other = await fetch(`${fake.url}/auth/v1/user`, { headers: { authorization: `Bearer ${second.access_token}` } })
  assert.equal(other.status, 200, 'a separate sign-in session is not affected')
  const otherRefresh = await refresh(second.refresh_token)
  assert.ok(otherRefresh.access_token, 'the other session can still refresh')
})
