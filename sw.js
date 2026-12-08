/* v4.1: versioned, same-origin-only offline shell. Bump CACHE and precache URLs on every release.
   No forced activation/reload, no user-data caching, no storage migration. */
const CACHE='csopesy-ace-shell-v48-6';
const PREFIX='csopesy-ace-shell-';
const FILES=['index.html','design-system.css?v=3.3.2','focus-study.css?v=3.5','study-polish.css?v=3.7','lecture-notes.css?v=3.8','touch-first.css?v=4.2.1','native-app.css?v=4.1.5','cloud-config.js?v=2.3','progress.js?v=2.4.2','typography.js?v=3.3.1','computational-visuals.css?v=3.4.3','computational-visuals.js?v=4.8','feedback.js?v=3.4.2','academy.js?v=4.6','pareto.js?v=4.6','canvas-assessment.js?v=4.8.3','canvas-assessment.css?v=4.8','keyboard.js?v=4.0','focus-study.js?v=4.8.1','study-polish.js?v=3.7','lecture-note-topics.js?v=3.8','lecture-notes.js?v=3.8.2','touch-first.js?v=4.2.1','native-app.js?v=4.5','readiness.js?v=4.2','readiness.css?v=4.2','module-journey.js?v=4.6','module-study.js?v=4.6.1','module-study.css?v=4.6.1','fonts/atkinson.woff2','fonts/inter.woff2','fonts/plex.woff2','manifest.webmanifest','app-icon.svg','app-icon-192.png','app-icon-512.png','apple-touch-icon.png'];
const scope=new URL(self.registration.scope);
const urls=FILES.map(p=>new URL(p,scope).href),allowed=new Set(urls);
const index=new URL('index.html',scope).href;
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 await cache.addAll(urls.map(url=>new Request(url,{cache:'reload'})));
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(PREFIX)&&key!==CACHE)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname))return;
 const navigation=request.mode==='navigate'&&(url.pathname===scope.pathname||url.pathname===new URL(index).pathname);
 if(!navigation&&!allowed.has(url.href))return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE),key=navigation?index:url.href;
  const cached=await cache.match(key);
  return cached||fetch(request);
 })());
});
