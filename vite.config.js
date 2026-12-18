import { defineConfig } from 'vite'
import fs from 'node:fs'
import path from 'node:path'

// Every generated route is a real HTML entry, so Vite emits static pages for all
// 36 routes. Barba handles client-side navigation between them.
function findPages(dir, depth = 0, acc = []) {
  if (depth > 3) return acc
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name.startsWith('.')) continue
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name === 'public' || entry.name === 'src' || entry.name === 'scripts' || entry.name === 'tools')
        continue
      findPages(full, depth + 1, acc)
    } else if (entry.name === 'index.html' || entry.name === '404.html') {
      acc.push(full)
    }
  }
  return acc
}

export default defineConfig({
  appType: 'mpa',
  server: {
    host: '127.0.0.1',
    port: 5180,
    strictPort: true,
  },
  build: {
    target: 'es2020',
    cssCodeSplit: false,
    rollupOptions: {
      input: findPages(process.cwd()),
    },
  },
})
