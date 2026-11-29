// Service worker: game bisa dibuka offline setelah sekali dimuat (stale-while-revalidate).
const CACHE='mr3d-v10-89-6';
const CORE=['./','index.html','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','lib/three.min.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>Promise.all(CORE.map(u=>c.add(u).catch(()=>{})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);
 if(r.method!=='GET'||!/^https?:$/.test(u.protocol))return;
 if(/\.(mp3|ogg|m4a|wav)$/i.test(u.pathname))return; // audio: biarkan browser (Range/206 tidak bisa di-cache)
 const ok=u.origin===location.origin||u.hostname==='cdnjs.cloudflare.com';if(!ok)return;
 e.respondWith(caches.open(CACHE).then(async c=>{const hit=await c.match(r,{ignoreSearch:true});
  const net=fetch(r).then(res=>{if(res&&(res.ok||res.type==='opaque'))c.put(r,res.clone());return res}).catch(()=>hit);
  return hit||net}))});
