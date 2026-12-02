const CACHE = 'viti-shell-v23'
const APP_SHELL = ['/', '/index.html', '/nexora-offline.html', '/nexora-favicon.svg']
const isNexora = path => path === '/' || path === '/sensaciones' || path.startsWith('/sensaciones/') || path.startsWith('/nexora/')
const isPublicAsset = path => /^\/assets\/[A-Za-z0-9_.-]+\.(?:js|css|woff2?|ttf|svg|png|webp|jpg|jpeg)$/i.test(path) || ['/nexora-favicon.svg','/nexora-logo.svg','/nexora-brand.svg','/viti-mark.svg'].includes(path)
const offlinePage = () => new Response('<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sin conexión</title><body><h1>No hay conexión</h1><p>Vuelve a conectarte para acceder a la plataforma.</p><a href="/">Reintentar</a></body></html>', {status:503,headers:{'Content-Type':'text/html; charset=utf-8'}})

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(APP_SHELL)).catch(() => undefined))
  // Do not interrupt an editor already open; the new worker activates when old tabs close.
})
self.addEventListener('activate', event => {
  event.waitUntil((async()=>{
    const keys=await caches.keys()
    await Promise.all(keys.filter(key=>key.startsWith('viti-shell-')&&key!==CACHE).map(key=>caches.delete(key)))
    await self.clients.claim()
  })())
})
self.addEventListener('fetch', event => {
  const request=event.request
  if(request.method!=='GET')return
  const url=new URL(request.url)
  if(url.origin!==self.location.origin)return
  if(request.mode==='navigate'){
    if(url.pathname.startsWith('/api/')||url.pathname.startsWith('/sanctum/')||url.pathname.startsWith('/storage/'))return
    event.respondWith((async()=>{
      try{return await fetch(request)}
      catch{
        const cache=await caches.open(CACHE)
        // Never store authenticated navigation responses or return them offline.
        if(isNexora(url.pathname))return await cache.match('/nexora-offline.html')||offlinePage()
        return await cache.match('/index.html')||await cache.match('/')||offlinePage()
      }
    })())
    return
  }
  // Only build assets are eligible. API, media, signed URLs and other requests bypass caches.
  if(url.search||!isPublicAsset(url.pathname)||request.headers.has('Authorization'))return
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE)
    try{
      const response=await fetch(request)
      if(response.ok&&!response.redirected&&response.type==='basic'&&!/\b(?:private|no-store)\b/i.test(response.headers.get('Cache-Control')||'')){
        await cache.put(request,response.clone()).catch(()=>undefined)
      }
      return response
    }catch{return await cache.match(request)||new Response('',{status:503,statusText:'Offline'})}
  })())
})
