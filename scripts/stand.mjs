import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { dirname, extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../dist/', import.meta.url))
const index = resolve(root, 'index.html')
try { await stat(index) } catch {
  console.error('Missing build. Run npm run build first.')
  process.exit(1)
}
const mime = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.ttf': 'font/ttf' }
const server = createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
    const file = path === '/' ? index : resolve(root, '.' + path)
    if (!file.startsWith(dirname(index) + sep) || !mime[extname(file)]) throw new Error()
    const content = await readFile(file)
    const type = mime[extname(file)]
    res.writeHead(200, { 'Content-Type': type.startsWith('text/') ? type + '; charset=utf-8' : type })
    res.end(content)
  } catch { res.writeHead(404); res.end() }
})
server.listen(4173, '127.0.0.1', () => console.log('Game http://127.0.0.1:4173/   Board http://127.0.0.1:4173/board.html'))
