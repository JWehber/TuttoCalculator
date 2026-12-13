import { readdir, readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'

const files = (await readdir('dist', { recursive: true, withFileTypes: true }))
  .filter((e) => e.isFile() && e.name !== 'sw.js')
  .map((e) => e.parentPath.replaceAll('\\', '/').replace(/^dist/, '.') + '/' + e.name)
  .sort()
const hash = createHash('sha256')
for (const path of files) hash.update(path).update(await readFile('dist/' + path))
const version = hash.digest('hex').slice(0, 16)
await writeFile(
  'dist/sw.js',
  `
const prefix = 'tutto:' + self.registration.scope + ':'
const cacheName = prefix + '${version}'
const assets = ${JSON.stringify(files)}
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(
    assets.map(path=>new Request(path,{cache:'reload'}))
  )))
})
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for(const key of await caches.keys()) {
      if(key.startsWith(prefix) && key!==cacheName) await caches.delete(key)
    }
    await self.clients.claim()
  })())
})
self.addEventListener('fetch', event => {
  if(event.request.method !== 'GET' || !event.request.url.startsWith(self.registration.scope)) return
  const url = new URL(event.request.url)
  if(url.pathname.endsWith('/')) url.pathname += 'index.html'
  event.respondWith(caches.open(cacheName).then(async cache =>
    (await cache.match(url.href,{ignoreSearch:true})) || fetch(event.request)))
})
`,
)
