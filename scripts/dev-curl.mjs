// Local test server for the terminal version (no Vercel account needed).
//   npm run dev:curl           then: curl -sL localhost:3000/timeline
// Optional: FIREBASE_SERVICE_ACCOUNT='<json>' npm run dev:curl  (else in-memory state)
import { createServer } from 'node:http'
import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'

const out = resolve('node_modules/.tmp/dev-curl')
execFileSync('npx', ['rolldown', 'api/curl.ts', '--format', 'esm', '--platform', 'node', '--dir', out,
  '--external', 'firebase-admin/app', '--external', 'firebase-admin/firestore'], { stdio: 'inherit' })
const handler = await import(pathToFileURL(resolve(out, 'curl.js')).href)

const port = Number(process.env.PORT ?? 3000)
createServer(async (req, res) => {
  try {
  const url = new URL(req.url, `http://localhost:${port}`)
  const ua = req.headers['user-agent'] ?? ''
  const accept = req.headers.accept ?? ''
  const wantsText = /curl|wget|httpie|libcurl/i.test(ua) || (accept && !accept.includes('text/html'))
  if (!wantsText) {
    res.writeHead(200, { 'content-type': 'text/plain' })
    return res.end('Browser request: the React app would be served here (run `npm run dev` for it).\n')
  }
  const target = new URL('http://localhost/api/curl')
  target.searchParams.set('path', url.pathname)
  for (const [k, v] of url.searchParams) target.searchParams.set(k, v)
  const body = ['GET', 'HEAD'].includes(req.method) ? undefined : await new Promise((ok) => {
    let b = ''; req.on('data', (c) => (b += c)); req.on('end', () => ok(b))
  })
  const fn = handler[req.method] ?? handler.GET
  const r = await fn(new Request(target, { method: req.method, body, headers: req.headers }))
  res.writeHead(r.status, Object.fromEntries(r.headers))
  res.end(await r.text())
  } catch (e) {
    console.error(e)
    res.writeHead(500, { 'content-type': 'text/plain' })
    res.end('Internal error\n')
  }
}).listen(port, () => console.log(`Terminal version on http://localhost:${port}`))
