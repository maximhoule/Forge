const CACHE='forge-v90';
const CORE=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-180.png'];
self.addEventListener('install', e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)));
});
self.addEventListener('message', e=>{
  if(e.data && e.data.type==='SKIP_WAITING') self.skipWaiting();
});
self.addEventListener('activate', e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.map(k=>k===CACHE?null:caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch', e=>{
  const req=e.request;
  if(req.method!=='GET') return;
  if(!/^https?:/.test(req.url)) return;
  if(req.url.indexOf('fresh=')>=0) return;
  if(req.mode==='navigate'){
    e.respondWith(
      fetch(req.url,{cache:'no-cache',credentials:'same-origin'}).then(r=>{
        if(r && r.ok){ const c=r.clone(); caches.open(CACHE).then(x=>x.put('./index.html', c)); }
        return r;
      }).catch(()=> caches.match('./index.html').then(r=> r || new Response('Offline', {status:503, headers:{'Content-Type':'text/plain'}})))
    );
    return;
  }
  e.respondWith(
    caches.match(req).then(hit=> hit || fetch(req).then(r=>{
      try{
        const sameOrigin = new URL(req.url).origin === self.location.origin;
        if(r && r.ok && sameOrigin){ const c=r.clone(); caches.open(CACHE).then(x=>x.put(req, c)); }
      }catch(_){}
      return r;
    }).catch(()=> new Response('', {status:504, statusText:'offline'})))
  );
});
