const BASE='/app';
const VERSION='batidas-v5';
const SHELL=VERSION+'-app', PAGES=VERSION+'-pages';
const APP=['/','/index.html','/css/app.css','/js/config.js','/js/app.js','/manifest.webmanifest','/data/library.json','/data/search-index.json','/data/sumarios.json','/files/assets/icon-192.png','/files/assets/icon-512.png','/files/assets/vitrine-cozinha-perfeita.webp'].map(p=>BASE+p);
const INDEX=BASE+'/index.html';
self.addEventListener('install',e=>{e.waitUntil(caches.open(SHELL).then(c=>c.addAll(APP)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('batidas-')&&![SHELL,PAGES].includes(k)).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const url=new URL(e.request.url);
  if(e.request.method!=='GET'||url.origin!==self.location.origin||url.pathname.startsWith(BASE+'/files/pdf/'))return;
  if(e.request.mode==='navigate'){
    e.respondWith(fetch(e.request).then(async r=>{if(r.ok){const c=await caches.open(SHELL);await c.put(INDEX,r.clone());}return r;}).catch(()=>caches.match(INDEX)));return;
  }
  if(url.pathname.startsWith(BASE+'/files/pages/')||url.pathname.startsWith(BASE+'/files/thumbs/')){
    e.respondWith(caches.open(PAGES).then(async c=>{const cached=await c.match(e.request);if(cached)return cached;const r=await fetch(e.request);if(r.ok)try{await c.put(e.request,r.clone());}catch{}return r;}));return;
  }
  e.respondWith(caches.open(SHELL).then(async c=>{try{const r=await fetch(e.request);if(r.ok)await c.put(e.request,r.clone());return r;}catch{const r=await c.match(e.request);return r||Response.error();}}));
});
