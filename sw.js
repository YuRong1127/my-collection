const CACHE='link-pocket-v10.10';
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(['./','./index.html','./couple-map-data.js?v=10.3','./cloud.js?v=10.7','./config.js','./manifest.webmanifest','./icon-192.png','./icon-512.png'])).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('link-pocket-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url);
 if(r.method!=='GET'||u.origin!==self.location.origin)return;
 const nav=r.mode==='navigate';
 e.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  try{
   const response=await fetch(r,{cache:nav?'no-store':'no-cache'});
   if(response.ok&&u.pathname.endsWith('/japan-map-data.js')&&u.searchParams.get('v')==='10.8'){try{await cache.put(r,response.clone())}catch{}}
   if(response.ok||!nav||response.status<500)return response;
   return await cache.match('./index.html')||response;
  }catch{
   return await cache.match(nav?'./index.html':r)||Response.error();
  }
 })());
});
