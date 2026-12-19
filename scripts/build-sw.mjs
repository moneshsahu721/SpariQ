import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

const files = readdirSync('dist', { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => relative('dist', join(entry.parentPath, entry.name)).split(sep).join('/'))
  .filter((file) => file !== 'sw.js')
  .sort()
const hash = createHash('sha256')
for (const file of files) hash.update(file).update(readFileSync('dist/' + file))
const sw = readFileSync('scripts/worker.js', 'utf8')
writeFileSync(
  'dist/sw.js',
  sw
    .replace('__BUILD__', hash.update(sw).digest('hex').slice(0, 12))
    .replace(/\[\s*['"]__FILES__['"]\s*\]/, JSON.stringify(files)),
)
