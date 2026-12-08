const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium,webkit,devices}=require('playwright');
const http=require('node:http'),path=require('node:path');
const origin='http://127.0.0.1:8767',base=origin+'/';
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'};
async function startServer({nextRelease=false}={}){
 const server=http.createServer((req,res)=>{
  const pathname=new URL(req.url,base).pathname;
  const file=path.resolve(process.cwd(),'.'+(pathname==='/'?'/index.html':pathname));
  if(!file.startsWith(process.cwd()+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404,{'Cache-Control':'no-store'});res.end();return;}
  res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});
  if(nextRelease&&pathname==='/sw.js'){
   const original=fs.readFileSync(file,'utf8');
   const updated=original.replace(/const CACHE='([^']+)'/,(_,name)=>"const CACHE='"+name+"-update-test'");
   assert.notEqual(updated,original);res.end(updated);return;
  }
  if(nextRelease&&(pathname==='/'||pathname==='/index.html')){
   const original=fs.readFileSync(file,'utf8');res.end(original.replace('</head>','<meta name="ace-test-release" content="updated"></head>'));return;
  }
  fs.createReadStream(file).pipe(res);
 });
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(8767,'127.0.0.1',resolve);});
 return server;
}
async function stopServer(server){await new Promise((resolve,reject)=>{server.close(e=>e?reject(e):resolve());server.closeAllConnections();});}
const out='native-evidence';fs.mkdirSync(out,{recursive:true});
const snapshot=p=>p.evaluate(()=>({id:store.active.id,index:store.active.index,deadline:store.active.deadline,answers:JSON.stringify(store.active.answers),flags:JSON.stringify(store.active.flags)}));
async function resume(p){
 await p.waitForFunction(()=>!!window.ACENativeApp&&!!navigator.serviceWorker.controller);
 if(await p.evaluate(()=>view)!=='exam'){const b=p.locator('[data-action=resume]').first();assert.ok(await b.isVisible());await b.click();}
}
const profiles=[{name:'iphone-se',engine:webkit,options:devices['iPhone SE']},{name:'iphone-13',engine:webkit,options:devices['iPhone 13']},{name:'android',engine:chromium,options:devices['Pixel 7']},{name:'desktop',engine:chromium,options:{viewport:{width:1440,height:900}}}];
(async()=>{
 const report=[];
 for(const profile of profiles)for(const theme of ['light','dark']){
  let server=await startServer();const browser=await profile.engine.launch();const ctx=await browser.newContext({...profile.options,colorScheme:theme});
  try{
   let p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await ctx.route(url=>url.origin!==origin,r=>r.abort());
   await p.goto(base);await p.waitForFunction(()=>!!window.ACENativeApp);
   await p.evaluate(t=>{store.theme=t;save();render()},theme);
   await p.waitForFunction(()=>navigator.serviceWorker.controller&&window.ACENativeApp.status().includes('Ready for offline'),{},{timeout:60000});
   const manifest=await p.evaluate(async()=>await (await fetch('manifest.webmanifest')).json());
   assert.equal(manifest.display,'standalone');assert.equal(manifest.scope,'./');assert.equal(manifest.start_url,'./');
   for(const icon of manifest.icons.filter(x=>x.type==='image/png')){
    const dim=await p.evaluate(async src=>{const img=new Image();img.src=src;await img.decode();return img.naturalWidth+'x'+img.naturalHeight},icon.src);
    assert.equal(dim,icon.sizes);
   }
   assert.equal(await p.evaluate(async()=>{const img=new Image();img.src='apple-touch-icon.png';await img.decode();return img.naturalWidth}),180);
   const mobile=profile.name!=='desktop';
   const shot=async name=>{assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=2),'overflow '+profile.name+' '+name);await p.screenshot({path:out+'/'+profile.name+'-'+theme+'-'+name+'.png',animations:'disabled'});};
   await shot('home');
   if(mobile)await p.locator('#menu-toggle').tap();
   await p.locator('.native-app-settings').click();await p.locator('#native-app-dialog').waitFor();
   assert.equal(await p.locator('#native-release').innerText(),'Installed page version · v'+require('node:fs').readFileSync('index.html','utf8').match(/<meta name="ace-release" content="([^"]+)"/)[1]);
   assert.equal(await p.evaluate(()=>ACENativeApp.release),await p.locator('meta[name=ace-release]').getAttribute('content'));
   assert.equal(await p.locator('#sidebar-release').textContent(),'v'+await p.locator('meta[name=ace-release]').getAttribute('content'));
   assert.match(await p.locator('#native-offline-status').innerText(),/Ready for offline/);
   await shot('app-settings');
   await p.locator('[data-native-close]').click();
   if(mobile&&await p.locator('body').evaluate(e=>e.classList.contains('menu-open')))await p.locator('#menu-toggle').tap();
   const nav=async key=>{if(mobile)await p.locator('[data-touch-nav="'+key+'"]').tap();else if(key==='lessons')await p.evaluate(()=>go('lessons'));else await p.locator('#main-nav [data-nav="'+key+'"]').click();};
   await nav('lessons');if(mobile)await p.locator('.reading-picker summary').tap();
   await p.locator('#ln-module').selectOption('08');await p.locator('[data-notes=search]').click();await p.locator('#ln-query').fill('Banker');await p.locator('#ln-results').getByRole('button',{name:/Banker/}).click();
   assert.match(await p.locator('#ln-title').innerText(),/Banker/);if(mobile)assert.equal(await p.locator('.reading-picker').evaluate(e=>e.open),false,'search result should return to reading');await shot('notes');
   await nav('mocks');await shot('mocks');await p.locator('[data-focus=timed]').click();
   await p.waitForFunction(()=>view==='exam'&&store.active?.deadline);
   const before=await p.evaluate(()=>({id:store.active.id,deadline:store.active.deadline,started:store.active.started,feedback:store.active.feedbackTiming,points:store.active.ids.reduce((n,id)=>n+BY[id].points,0)}));
   assert.equal(before.deadline-before.started,130*60000);assert.equal(before.feedback,'deferred');assert.equal(before.points,80);
   await shot('exam');
   if(mobile){await p.locator('[data-action=flag]').tap();assert.equal(await p.locator('[data-action=flag]').getAttribute('aria-pressed'),'true');await p.locator('[data-touch-map-trigger]').tap();await shot('map');await p.locator('#touch-question-map [data-touch-jump="2"]').tap();}
   else{await p.locator('#question-title').focus();await p.keyboard.press('ArrowRight');}
   const state=await p.evaluate(()=>({id:store.active.id,index:store.active.index,deadline:store.active.deadline}));
   const cached=await p.evaluate(async()=>{const names=await caches.keys();const name=names.find(x=>x.startsWith('csopesy-ace-shell-'));const cache=await caches.open(name);return (await cache.keys()).map(r=>r.url);});
   assert.ok(cached.includes(base+'index.html'));assert.ok(cached.length>=29,'complete shell cached');
   await stopServer(server);server=null;
   await assert.rejects(fetch(base+'index.html?unreachable=1',{signal:AbortSignal.timeout(3000)}),'origin must be genuinely unreachable');
   // New navigation with an uncached query, HTTP no-store, and no listening server:
   // success requires the offline service worker, not ordinary HTTP cache or an emulated network toggle.
   const reopened=await ctx.newPage();reopened.on('pageerror',e=>errors.push(e.message));
   await reopened.goto(base+'?offline-reopen=1',{waitUntil:'domcontentloaded',timeout:30000});
   await reopened.waitForFunction(()=>!!window.ACENativeApp&&!!navigator.serviceWorker.controller);
   await p.close();p=reopened;
   await p.waitForFunction(()=>window.ACENativeApp.status().includes('Ready for offline'));
   if(await p.evaluate(()=>view)!=='exam'){
    const resume=p.locator('[data-action=resume]').first();assert.ok(await resume.isVisible(),'saved attempt must be offered after reopen');await resume.click();
   }
   assert.deepEqual(await p.evaluate(()=>({id:store.active.id,index:store.active.index,deadline:store.active.deadline})),state);
   assert.ok(await p.locator('#timer').isVisible());assert.equal(await p.locator('.cf-feedback').count(),0);
   await shot('offline-exam');
   await p.locator('[data-action=next]').click();assert.equal(await p.evaluate(()=>store.active.index),state.index+1);
   let updateLifecycle='not in this profile';
   if(theme==='light'&&['iphone-13','desktop'].includes(profile.name)){
    const previousState=await snapshot(p);
    const previousCache=await p.evaluate(async()=> (await caches.keys()).find(x=>x.startsWith('csopesy-ace-shell-')));
    server=await startServer({nextRelease:true});
    // Simulate a real new deployment using the exact service-worker implementation with a new cache ID.
    // Do not use skipWaiting, force reload, or synthetic activation.
    await p.evaluate(()=>ACENativeApp.checkForUpdate());
    await p.waitForFunction(async()=>{const r=await navigator.serviceWorker.getRegistration();return !!r?.waiting;},{},{timeout:60000});
    assert.deepEqual(await snapshot(p),previousState);
    assert.equal(await p.locator('meta[name=ace-test-release]').count(),0);
    await p.waitForFunction(()=>ACENativeApp.status().includes('Update downloaded'),{},{timeout:15000});
    assert.match(await p.evaluate(()=>ACENativeApp.status()),/Update downloaded/);
    const cachesWhileWaiting=await p.evaluate(()=>caches.keys());
    assert.ok(cachesWhileWaiting.includes(previousCache));assert.ok(cachesWhileWaiting.includes(previousCache+'-update-test'));
    // The waiting worker must not interrupt the user or replace the active cache.
    await p.locator('[data-action=next]').click();
    const afterNext=await snapshot(p);assert.equal(afterNext.index,previousState.index+1);
    assert.equal(afterNext.id,previousState.id);assert.equal(afterNext.deadline,previousState.deadline);
    await p.close();
    // All controlled windows are closed. Allow the worker to activate naturally.
    // Reclose if navigation races activation; no page is kept open on the old worker.
    let updated=false;
    for(let i=0;i<10;i++){
      await new Promise(r=>setTimeout(r,1000));
      p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));
      await p.goto(base+'?post-update='+i,{waitUntil:'domcontentloaded'});
      if(await p.locator('meta[name=ace-test-release]').count()){updated=true;break;}
      await p.close();
    }
    assert.ok(updated,'new release must become active after clients close');
    await resume(p);
    assert.deepEqual(await snapshot(p),afterNext);
    await p.waitForFunction(async old=>{const names=await caches.keys();return !names.includes(old)&&names.includes(old+'-update-test');},previousCache);
    await stopServer(server);server=null;
    await assert.rejects(fetch(base+'index.html?unreachable=after-update',{signal:AbortSignal.timeout(3000)}));
    const updatedOffline=await ctx.newPage();updatedOffline.on('pageerror',e=>errors.push(e.message));
    await updatedOffline.goto(base+'?updated-offline=1',{waitUntil:'domcontentloaded'});await p.close();p=updatedOffline;
    assert.equal(await p.locator('meta[name=ace-test-release]').count(),1);
    await resume(p);assert.deepEqual(await snapshot(p),afterNext);
    await shot('updated-offline-exam');updateLifecycle='pass';
    console.log('NATIVE_UPDATE_PASS '+profile.name);
   }
   assert.deepEqual(errors,[]);report.push({profile:profile.name,theme,status:'pass',offlineMethod:'origin server stopped, no-store, fresh navigation',updateLifecycle});console.log('NATIVE_APP_PASS '+profile.name+' '+theme);
  }finally{fs.writeFileSync(out+'/report.json',JSON.stringify({report},null,2));await ctx.close();await browser.close();if(server)await stopServer(server);}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
