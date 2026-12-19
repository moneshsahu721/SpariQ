import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'

// Older Render services may still start with "npm run dev" after an install-only build.
if (process.env.RENDER === 'true') {
  if (!existsSync('dist/sw.js')) {
    execFileSync(process.execPath, [process.env.npm_execpath, 'run', 'build:web'], { stdio: 'inherit' })
  }
  await import('./serve.mjs')
} else {
  const { createServer } = await import('vite')
  const server = await createServer({ configLoader: 'runner', server: { host: '127.0.0.1' } })
  await server.listen()
  server.printUrls()
  server.bindCLIShortcuts()
}
