import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
export function serve(port = 4173) {
  return createServer(async (req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname.slice(1) || 'index.html'
    if (!/^[a-zA-Z0-9.-]+$/.test(path) || path.includes('..')) {
      res.writeHead(404).end()
      return
    }
    try {
      const file = await readFile('dist/' + path)
      res.setHeader(
        'Content-Type',
        {
          html: 'text/html; charset=UTF-8',
          js: 'text/javascript',
          png: 'image/png',
          webmanifest: 'application/manifest+json',
        }[path.split('.').pop()] || 'application/octet-stream',
      )
      res.end(file)
    } catch {
      res.writeHead(404).end()
    }
  }).listen(port, '127.0.0.1')
}
if (process.argv[1].endsWith('serve.mjs')) {
  serve()
  console.log('Open http://127.0.0.1:4173')
}
