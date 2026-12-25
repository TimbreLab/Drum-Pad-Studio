const C='dps-v10';
const FILES=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png',...Array.from({length:16},(_,i)=>'samples/'+i+'.mp3'),'https://cdnjs.cloudflare.com/ajax/libs/lamejs/1.2.0/lame.min.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('dps-')&&n!==C).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
// Rede primeiro (para receber atualizações); sem internet, usa a cópia salva
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||!r.url.startsWith('http'))return;
 e.respondWith(fetch(r).then(res=>{if(res.ok||res.type==='opaque'){const copy=res.clone();e.waitUntil(caches.open(C).then(c=>c.put(r,copy)))}return res})
  .catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||(r.mode==='navigate'?caches.match('index.html'):Response.error()))))});
