import { build } from 'esbuild'
import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises'
import sharp from 'sharp'
import { createHash } from 'node:crypto'
const asset = async (path, mime = 'image/svg+xml') =>
  'data:' + mime + ';base64,' + (await readFile(path)).toString('base64')
const logo = await asset('public/logo.svg'),
  buddy = await asset('public/buddy.svg')
const font = await asset(
  'node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2',
  'font/woff2',
)
const bundled = await build({
  entryPoints: ['src/main.tsx'],
  bundle: true,
  minify: true,
  write: false,
  format: 'iife',
  target: 'chrome105',
  legalComments: 'inline',
  define: { 'process.env.NODE_ENV': '"production"' },
})
const js = bundled.outputFiles[0].text
  .replaceAll('LOGO_URL', logo)
  .replaceAll('ART_URL', buddy)
  .replaceAll('</script', '<\\/script')
const css = (await readFile('src/style.css', 'utf8')).replace('FONT_URL', font)
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>RecallIQ – Smart Flashcard Quiz</title><meta name="theme-color" content="#6354e8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: 'self'; font-src data:; connect-src 'self'; worker-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'none'"><link rel="icon" href="${logo}"><style>${css}</style></head><body><div id="root"><div class="empty">Opening RecallIQ…</div></div><script>${js}</script></body></html>`
await mkdir('dist', { recursive: true })
await writeFile('dist/RecallIQ.html', html)
const web = html
  .replace('</head>', '<link rel="manifest" href="manifest.webmanifest"></head>')
  .replace(
    '</body>',
    `<script>if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>window.recallNotice?.('Offline web caching unavailable. Use RecallIQ.html for offline study.'))</script></body>`,
  )
await writeFile('dist/index.html', web)
for (const size of [192, 512])
  await sharp('public/logo.svg', { density: 720 })
    .resize(size, size)
    .png()
    .toFile('dist/icon-' + size + '.png')
await copyFile('public/manifest.webmanifest', 'dist/manifest.webmanifest')
const version = createHash('sha256').update(web).digest('hex').slice(0, 12)
await writeFile('dist/sw.js', (await readFile('public/sw.js', 'utf8')).replace('VERSION', version))
console.log('Built offline HTML and web app', version, Buffer.byteLength(html), 'bytes')
