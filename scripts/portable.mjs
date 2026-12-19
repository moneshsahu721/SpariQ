import { build } from 'vite'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
const files = readdirSync('dist', { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((e) => (e.parentPath.endsWith('assets') ? 'assets/' + e.name : e.name))
const hash = createHash('sha256')
for (const file of files) hash.update(readFileSync('dist/' + file))
const sw = readFileSync('scripts/worker.js', 'utf8')
writeFileSync(
  'dist/sw.js',
  sw
    .replace('__BUILD__', hash.update(sw).digest('hex').slice(0, 12))
    .replace(/\[\s*['"]__FILES__['"]\s*\]/, JSON.stringify(files)),
)

// Inline chunks for the separate file:// demonstration only.
const outDir = 'node_modules/.portable'
await build({
  configLoader: 'runner',
  logLevel: 'warn',
  build: {
    outDir,
    emptyOutDir: true,
    assetsInlineLimit: 3000000,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
})
const read = (file) => readFileSync(outDir + '/' + file, 'utf8')
const page = read('index.html')
  .replace(/<link rel="(manifest|apple-touch-icon)"[^>]*>/g, '')
  .replace(
    /href="([^"]+\.svg)"/,
    (_, file) => 'href="data:image/svg+xml;base64,' + Buffer.from(read(file)).toString('base64') + '"',
  )
  .replace(
    /<script [^>]*src="([^"]+)"[^>]*><\/script>/,
    (_, file) => '<script type="module">' + read(file).replaceAll('</script', '<\\/script') + '</script>',
  )
  .replace(
    /<link rel="stylesheet" [^>]*href="([^"]+)"[^>]*>/,
    (_, file) => '<style>' + read(file) + '</style>',
  )
writeFileSync('SpareSetu.html', page)
