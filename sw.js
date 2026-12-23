const C="noor96-v2";const F=["index.html","features.html","app.html","setup.html","privacy.html","theme.css","app.js"];
self.addEventListener("install",e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{if(e.request.method!=="GET"||new URL(e.request.url).origin!==location.origin)return;
const html=e.request.mode==="navigate"||(e.request.headers.get("accept")||"").includes("text/html");
if(html){e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(C).then(x=>x.put(e.request,c));return r;}).catch(()=>caches.match(e.request)));}
else{e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)));}});