const C="noor96-v4";
const F=["index.html","features.html","app.html","setup.html","privacy.html","theme.css","app.js"];
const assets=new Set(F.map(path=>new URL(path,self.registration.scope).href));
self.addEventListener("install",e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith("noor96-")&&k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{if(e.request.method!=="GET"||!assets.has(e.request.url)||e.request.headers.has("Authorization"))return;
e.respondWith(fetch(e.request).then(async r=>{if(r.ok&&!r.redirected){const c=await caches.open(C);await c.put(e.request,r.clone());}return r;}).catch(async()=>await caches.match(e.request)||Response.error()));});