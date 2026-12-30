// Cache hors ligne. Changer la version à chaque déploiement.
const C='dlc-v2';
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const c=await caches.open(C), r=await fetch('./index.html',{cache:'reload'});
  const html=await r.clone().text();
  const assets=[...html.matchAll(/(?:src|href)="(\.\/[^"]+)"/g)].map(m=>m[1]);
  await c.put('./index.html',r); await c.addAll(assets); self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  e.respondWith(caches.match(e.request.mode==='navigate'?'./index.html':e.request,{ignoreVary:true}).then(h=>h||fetch(e.request)));
});
