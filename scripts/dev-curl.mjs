// Local server for everything under api/ (no Vercel account needed).
//   npm run dev:curl      →  http://localhost:3000
//   curl -sL localhost:3000/timeline ; curl localhost:3000/api/profiles
// Reads .env.local / .env (e.g. from `vercel env pull`). Optional: FIREBASE_SERVICE_ACCOUNT='<json>' (else state lives in memory).
import { createServer } from 'node:http'
import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'

for (const f of ['.env.local', '.env']) {
  try { process.loadEnvFile(f) } catch { /* file missing */ }
}

const out = resolve('node_modules/.tmp/dev-api')
const names = ['curl', 'profiles', 'session', 'progress', 'state', 'echo', 'fakes']
execFileSync('npx', ['rolldown', ...names.map((n) => `api/${n}.ts`), '--format', 'esm', '--platform', 'node', '--dir', out,
  '--external', 'firebase-admin/app', '--external', 'firebase-admin/firestore'], { stdio: 'inherit' })
const mods = Object.fromEntries(await Promise.all(names.map(async (n) => [n, await import(pathToFileURL(resolve(out, `${n}.js`)).href)])))

const port = Number(process.env.PORT ?? 3000)
createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://localhost:${port}`)
    const ua = req.headers['user-agent'] ?? ''
    const accept = req.headers.accept ?? ''
    const api = url.pathname.match(/^\/api\/(\w+)$/)?.[1]
    // Same exclusions as vercel.json: /assets/* and anything with a dot are static files.
    const staticPath = url.pathname.startsWith('/assets/') || url.pathname.includes('.')
    const textClient = !staticPath && (/curl|wget|httpie|libcurl/i.test(ua) || (accept && !accept.includes('text/html')))
    if (!api && !textClient) {
      // Browsers get the built website (run `npm run build` first), like on Vercel.
      const dist = resolve('dist')
      let file = join(dist, url.pathname)
      if (!file.startsWith(dist) || !existsSync(file) || statSync(file).isDirectory()) file = join(dist, 'index.html')
      if (!existsSync(file)) {
        res.writeHead(200, { 'content-type': 'text/plain' })
        return res.end('No build found: run `npm run build` first (or `npm run dev` for the hot-reload app).\n')
      }
      const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff': 'font/woff', '.woff2': 'font/woff2' }
      res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' })
      return res.end(readFileSync(file))
    }
    let target = url
    let mod = mods[api]
    if (!api) {
      mod = mods.curl
      target = new URL('http://localhost/api/curl')
      target.searchParams.set('path', url.pathname)
      for (const [k, v] of url.searchParams) target.searchParams.set(k, v)
    }
    if (!mod) {
      res.writeHead(404, { 'content-type': 'application/json' })
      return res.end('{"error":"not_found"}')
    }
    const body = ['GET', 'HEAD'].includes(req.method) ? undefined : await new Promise((ok) => {
      let b = ''; req.on('data', (c) => (b += c)); req.on('end', () => ok(b))
    })
    const fn = mod[req.method] ?? (req.method === 'HEAD' ? mod.GET : undefined)
    if (!fn) {
      res.writeHead(405)
      return res.end()
    }
    const r = await fn(new Request(target, { method: req.method, body, headers: req.headers }))
    const headers = Object.fromEntries(r.headers)
    const cookies = r.headers.getSetCookie?.() ?? []
    if (cookies.length) headers['set-cookie'] = cookies
    res.writeHead(r.status, headers)
    res.end(await r.text())
  } catch (e) {
    console.error(e)
    res.writeHead(500, { 'content-type': 'text/plain' })
    res.end('Internal error\n')
  }
}).listen(port, () => console.log(`API on http://localhost:${port}`))
