'use strict';
// Cache only the blank site. Never intercept or cache credentials, API responses or user data.
const prefix='daynote-safe-'+self.registration.scope+'-';
const version=prefix+'DtwbyS9PoCHTjA';
const appVersion='1.11.0';
// The manual version check reads version.json from the network, never from this cache.
self.addEventListener('message',event=>{
 if(event.data?.type==='DAYNOTE_VERSION')event.ports[0]?.postMessage({version:appVersion});
});
const root=new URL(self.registration.scope);
const assets=['index.html','icon.png','manifest.webmanifest'].map(f=>new URL(f,root).href);
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(version);
 const responses=await Promise.all(assets.map(u=>fetch(u,{cache:'reload',credentials:'omit',redirect:'error'})));
 if(responses.some(r=>!r.ok)||!(await responses[0].clone().text()).includes('<meta name="daynote-version" content="'+appVersion+'">'))throw Error('Incomplete release');
 await Promise.all(responses.map((r,i)=>c.put(assets[i],r)));
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith(prefix)&&name!==version)await caches.delete(name);
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 const req=e.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==root.origin||req.headers.has('Authorization'))return;
 const key=url.pathname===root.pathname?assets[0]:url.origin+url.pathname;
 if(!assets.includes(key))return;
 e.respondWith((async()=>{
  const c=await caches.open(version),saved=await c.match(key);
  return saved||fetch(req);
 })());
});
