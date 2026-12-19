import { readdirSync, readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const port = Number(process.env.PORT || 10000)
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid PORT')

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
}

// The small static build fits in memory. Only files in this snapshot are routable.
const root = fileURLToPath(new URL('../dist/', import.meta.url))
const files = new Map()
for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile()) continue
  const path = join(entry.parentPath, entry.name)
  const url = '/' + relative(root, path).split(sep).join('/')
  files.set(url, { body: readFileSync(path), type: types[extname(path)] || 'application/octet-stream' })
}
if (!files.has('/index.html') || !files.has('/sw.js')) throw new Error('Run npm run build:web first')
files.set('/', files.get('/index.html'))
files.set('/healthz', { body: Buffer.from('ok\n'), type: 'text/plain' })

const server = createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' }).end()
    return
  }
  const path = req.url.split('?')[0]
  const file = files.get(path)
  if (!file) {
    res.writeHead(404).end()
    return
  }
  res.writeHead(200, {
    'Content-Type': file.type,
    'Content-Length': file.body.length,
    'Cache-Control': path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
    'X-Content-Type-Options': 'nosniff',
  })
  res.end(file.body)
})
server.listen(port, '0.0.0.0', () => console.log('SpareSetu listening on 0.0.0.0:' + port))
process.on('SIGTERM', () => server.close())
