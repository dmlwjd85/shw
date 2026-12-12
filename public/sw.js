// stamp.mjs replaces this identifier on each build.
const version='__BUILD__'
self.addEventListener('install', e=>e.waitUntil(caches.open('shw-'+version).then(c=>c.addAll(['./', ...[] /* PRECACHE */]))))
self.addEventListener('message',e=>{if(e.data==='activate')self.skipWaiting()})
self.addEventListener('activate',e=>e.waitUntil((async()=>{
for(const k of await caches.keys())if(k.startsWith('shw-')&&k!=='shw-'+version)await caches.delete(k)
await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
const req=e.request
if(req.method!=='GET'||!req.url.startsWith(self.registration.scope))return
e.respondWith((async()=>{
const c=await caches.open('shw-'+version)
try{
const r=await fetch(req)
if(r.ok)await c.put(req,r.clone())
return r
}catch{return (await c.match(req))||Response.error()}
})())
})
