// The publish script prefixes this file with the exact release and asset list.
const prefix='workshop:'+self.registration.scope+':'
const cacheName=prefix+release
const root=new URL(self.registration.scope)
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(cacheName)
  // Only install complete, matching versions of the UI, runtime and model.
  for(let i=0;i<assets.length;i+=12){
   await cache.addAll(assets.slice(i,i+12).map(([file,integrity])=>
    new Request(new URL(file,root),{integrity,cache:'no-cache'})))
  }
 })())
})
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  for(const key of await caches.keys()){
   if(key.startsWith(prefix)&&key!==cacheName)await caches.delete(key)
  }
  await self.clients.claim()
 })())
})
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url)
 if(event.request.method!=='GET'||!url.href.startsWith(root.href))return
 const file=url.pathname.slice(root.pathname.length)||'index.html'
 if(!assets.some(([path])=>file===path))return
 event.respondWith(caches.open(cacheName).then(cache=>cache.match(new URL(file,root))).then(hit=>hit||fetch(event.request)))
})
