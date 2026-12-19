-- FORM & FIELD CMS — schema, row level security and the public media bucket.
-- Safe to run once on a fresh Supabase project (Mumbai / ap-south-1 recommended).
-- Apply with:  supabase db push   (or paste into the Supabase SQL editor)

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

-- The admin flag lives in auth.users.app_metadata, which only the service role
-- can write. A signed-in user can never grant themselves the role.
create or replace function public.is_admin()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false)
$$;

revoke all on function public.is_admin() from public;
-- anon needs EXECUTE because the public-read policies on projects and services
-- call is_admin(); Postgres checks function EXECUTE for the querying role when
-- it sets up a policy expression. The function returns false without an
-- app_metadata role, so anon never gains anything by it.
grant execute on function public.is_admin() to anon, authenticated, service_role;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Site settings: exactly one row (id = 1)
-- ---------------------------------------------------------------------------
create table if not exists public.site_settings (
  id smallint primary key default 1 check (id = 1),
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Page copy: one row per page (homepage, about, studios, contact, privacy,
-- services_index, work, not_found)
-- ---------------------------------------------------------------------------
create table if not exists public.page_content (
  page text primary key check (page in (
    'homepage', 'about', 'studios', 'contact', 'privacy', 'services_index', 'work', 'not_found'
  )),
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Projects (work archive + case studies)
-- ---------------------------------------------------------------------------
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  sort_order integer not null default 0,
  status text not null default 'draft' check (status in ('draft', 'published')),
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists projects_sort_idx on public.projects (sort_order, created_at);

-- ---------------------------------------------------------------------------
-- Services
-- ---------------------------------------------------------------------------
create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  sort_order integer not null default 0,
  status text not null default 'draft' check (status in ('draft', 'published')),
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists services_sort_idx on public.services (sort_order, created_at);

-- ---------------------------------------------------------------------------
-- Media library metadata. Binaries live in the `media` storage bucket; rows
-- here hold the public URL, variants, credit and the cleanup state.
-- ---------------------------------------------------------------------------
create table if not exists public.media_assets (
  id uuid primary key default gen_random_uuid(),
  key text not null unique check (key ~ '^[a-z0-9][a-z0-9-]*$'),
  kind text not null check (kind in ('photo', 'video')),
  path text not null,
  url text not null,
  variants jsonb not null default '{}'::jsonb,
  mime text not null,
  width integer check (width is null or width > 0),
  height integer check (height is null or height > 0),
  bytes bigint check (bytes is null or bytes >= 0),
  alt text not null default '',
  credit text not null default '',
  credit_url text not null default '',
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Old binaries waiting to be removed after a replacement has been published.
-- asset_key is deliberately not a foreign key: a deleted asset's row is gone
-- while its old binary stays queued until the next successful deployment.
-- detail holds a JSON object {"paths": [...]} listing every storage object.
create table if not exists public.media_retirements (
  id uuid primary key default gen_random_uuid(),
  asset_key text not null,
  old_path text not null,
  old_url text not null default '',
  reason text not null default 'replaced' check (reason in ('replaced', 'deleted')),
  status text not null default 'pending' check (status in ('pending', 'deleted', 'kept')),
  detail text not null default '',
  publish_run_id uuid,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);
create index if not exists media_retirements_status_idx on public.media_retirements (status, created_at);

-- ---------------------------------------------------------------------------
-- Contact enquiries. Written only by the server (service role) after
-- validation; visitors can never read or write this table directly.
-- ---------------------------------------------------------------------------
create table if not exists public.contact_enquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  company text not null default '',
  service_slug text not null default '',
  message text not null,
  status text not null default 'new' check (status in ('new', 'read', 'replied')),
  notification_status text not null default 'not_configured'
    check (notification_status in ('sent', 'failed', 'not_configured')),
  notification_error text not null default '',
  created_at timestamptz not null default now(),
  read_at timestamptz,
  replied_at timestamptz
);
create index if not exists contact_enquiries_created_idx on public.contact_enquiries (created_at desc);

-- ---------------------------------------------------------------------------
-- Publish runs: one row per "Publish website" request. A run is only marked
-- succeeded by a verified Vercel deployment webhook.
-- ---------------------------------------------------------------------------
create table if not exists public.publish_runs (
  id uuid primary key default gen_random_uuid(),
  status text not null default 'queued' check (status in ('queued', 'building', 'succeeded', 'failed')),
  triggered_by text not null default '',
  detail text not null default '',
  deployment_id text not null default '',
  deployment_url text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz
);
create index if not exists publish_runs_created_idx on public.publish_runs (created_at desc);

alter table public.media_retirements
  drop constraint if exists media_retirements_publish_run_id_fkey;
alter table public.media_retirements
  add constraint media_retirements_publish_run_id_fkey
  foreign key (publish_run_id) references public.publish_runs (id) on delete set null;

-- updated_at triggers
do $$
declare
  t text;
begin
  foreach t in array array['site_settings', 'page_content', 'projects', 'services', 'media_assets', 'publish_runs']
  loop
    execute format('drop trigger if exists set_updated_at on public.%I', t);
    execute format(
      'create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()',
      t
    );
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- CMS write lease: one row. Every mutation that validates references and then
-- writes (content saves, media replace/delete/update) holds this lease, so a
-- content save and a media deletion can never both pass validation and leave a
-- reference to a missing media row. A request takes the lease with a
-- conditional update while it is free or expired and releases it in a `finally`
-- block; an expired lease is taken over automatically if a request dies.
-- ---------------------------------------------------------------------------
create table if not exists public.cms_lock (
  id smallint primary key default 1 check (id = 1),
  holder uuid,
  expires_at timestamptz not null default 'epoch'
);
insert into public.cms_lock (id, holder, expires_at)
values (1, null, 'epoch')
on conflict (id) do nothing;

-- Fencing: the lease only works if a request that lost it (its lease expired
-- and was taken over by another request) can no longer write. The server sends
-- the holder it believes it has in the `x-cms-lease` header, and these
-- statement triggers reject any write to the content or media tables unless
-- that header matches the current, unexpired holder of the cms_lock row.
-- Writes made outside the API (SQL editor, migrations) are rejected the same
-- way; disable the trigger for that table in the SQL editor if you ever need
-- to edit rows by hand. publish_runs, media_retirements, contact_enquiries and
-- cms_lock are deliberately not fenced: the publish button, the deployment
-- webhook and the contact form write them outside the CMS lease.
create or replace function public.cms_require_lease()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  headers json;
  given text;
  holder text;
begin
  begin
    headers := nullif(current_setting('request.headers', true), '')::json;
  exception when others then
    headers := null;
  end;
  given := lower(coalesce(headers ->> 'x-cms-lease', ''));
  -- FOR SHARE holds the lease row until this write's transaction commits, so a
  -- takeover (the conditional update on cms_lock) waits: a request that passed
  -- this check can always commit before the lease changes hands, and a request
  -- whose lease expired cannot commit after a takeover has succeeded.
  select lower(l.holder::text) into holder
    from public.cms_lock l
   where l.id = 1 and l.expires_at > now()
     for share of l;
  if holder is null or given = '' or given <> holder then
    raise exception 'The CMS write lease is missing, expired or held by another request.'
      using errcode = '55000';
  end if;
  return null;
end;
$$;

do $$
declare
  t text;
begin
  foreach t in array array['site_settings', 'page_content', 'projects', 'services', 'media_assets']
  loop
    execute format('drop trigger if exists cms_require_lease on public.%I', t);
    execute format(
      'create trigger cms_require_lease before insert or update or delete on public.%I for each statement execute function public.cms_require_lease()',
      t
    );
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Row level security: enabled on every table. The public site build reads
-- with the service role; the browser never receives a Supabase key because
-- the CMS talks to /api/admin instead. These policies are the second line of
-- defence for anyone holding the anon key.
-- ---------------------------------------------------------------------------
alter table public.site_settings enable row level security;
alter table public.page_content enable row level security;
alter table public.projects enable row level security;
alter table public.services enable row level security;
alter table public.media_assets enable row level security;
alter table public.media_retirements enable row level security;
alter table public.contact_enquiries enable row level security;
alter table public.publish_runs enable row level security;
alter table public.cms_lock enable row level security;

-- Public read: site settings and page copy
create policy "site_settings public read" on public.site_settings
  for select to anon, authenticated using (true);
create policy "site_settings admin write" on public.site_settings
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "page_content public read" on public.page_content
  for select to anon, authenticated using (true);
create policy "page_content admin write" on public.page_content
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Projects and services: published rows are public, drafts are admin-only
create policy "projects public read published" on public.projects
  for select to anon, authenticated using (status = 'published' or public.is_admin());
create policy "projects admin write" on public.projects
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "services public read published" on public.services
  for select to anon, authenticated using (status = 'published' or public.is_admin());
create policy "services admin write" on public.services
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Media metadata and cleanup queue
create policy "media_assets public read" on public.media_assets
  for select to anon, authenticated using (true);
create policy "media_assets admin write" on public.media_assets
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "media_retirements admin only" on public.media_retirements
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Enquiries: admin read/update/delete only. No insert policy on purpose:
-- submissions are written by the server after validation.
create policy "contact_enquiries admin read" on public.contact_enquiries
  for select to authenticated using (public.is_admin());
create policy "contact_enquiries admin update" on public.contact_enquiries
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "contact_enquiries admin delete" on public.contact_enquiries
  for delete to authenticated using (public.is_admin());

-- Publish runs
create policy "publish_runs admin only" on public.publish_runs
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Write lease (only the server's service role uses it)
create policy "cms_lock admin only" on public.cms_lock
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Storage: one public-read bucket for site media, admin-only writes.
-- 25 MB ceiling in the bucket; the CMS upload endpoint enforces 4 MB because
-- Vercel functions cap request bodies at 4.5 MB.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'media',
  'media',
  true,
  26214400,
  array['image/avif', 'image/webp', 'image/jpeg', 'image/png', 'video/mp4', 'video/webm']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "media bucket public read" on storage.objects;
create policy "media bucket public read" on storage.objects
  for select to anon, authenticated using (bucket_id = 'media');

drop policy if exists "media bucket admin insert" on storage.objects;
create policy "media bucket admin insert" on storage.objects
  for insert to authenticated with check (bucket_id = 'media' and public.is_admin());

drop policy if exists "media bucket admin update" on storage.objects;
create policy "media bucket admin update" on storage.objects
  for update to authenticated using (bucket_id = 'media' and public.is_admin())
  with check (bucket_id = 'media' and public.is_admin());

drop policy if exists "media bucket admin delete" on storage.objects;
create policy "media bucket admin delete" on storage.objects
  for delete to authenticated using (bucket_id = 'media' and public.is_admin());
