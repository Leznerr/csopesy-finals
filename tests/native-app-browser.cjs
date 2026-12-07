const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium,webkit,devices}=require('playwright');
const base='http://127.0.0.1:8765/';
const out='native-evidence';fs.mkdirSync(out,{recursive:true});
const profiles=[{name:'iphone-se',engine:webkit,options:devices['iPhone SE']},{name:'iphone-13',engine:webkit,options:devices['iPhone 13']},{name:'android',engine:chromium,options:devices['Pixel 7']},{name:'desktop',engine:chromium,options:{viewport:{width:1440,height:900}}}];
(async()=>{
 const report=[];
 for(const profile of profiles)for(const theme of ['light','dark']){
  const browser=await profile.engine.launch();const ctx=await browser.newContext({...profile.options,colorScheme:theme});
  try{
   const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
   await ctx.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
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
   assert.match(await p.locator('#native-offline-status').innerText(),/Ready for offline/);
   await shot('app-settings');
   await p.locator('[data-native-close]').click();
   if(mobile&&await p.locator('body').evaluate(e=>e.classList.contains('menu-open')))await p.locator('#menu-toggle').tap();
   const nav=async key=>{if(mobile)await p.locator('[data-touch-nav="'+key+'"]').tap();else if(key==='lessons')await p.evaluate(()=>go('lessons'));else await p.locator('#main-nav [data-nav="'+key+'"]').click();};
   await nav('lessons');if(mobile)await p.locator('.reading-picker summary').tap();
   await p.locator('#ln-module').selectOption('08');await p.locator('[data-notes=search]').click();await p.locator('#ln-query').fill('Banker');await p.locator('#ln-results').getByRole('button',{name:/Banker/}).click();
   assert.match(await p.locator('#ln-title').innerText(),/Banker/);await shot('notes');
   await nav('mocks');await shot('mocks');await p.locator('[data-focus=timed]').click();
   await p.waitForFunction(()=>view==='exam'&&store.active?.deadline);
   const before=await p.evaluate(()=>({id:store.active.id,deadline:store.active.deadline,started:store.active.started,feedback:store.active.feedbackTiming,points:store.active.ids.reduce((n,id)=>n+BY[id].points,0)}));
   assert.equal(before.deadline-before.started,130*60000);assert.equal(before.feedback,'deferred');assert.equal(before.points,80);
   await shot('exam');
   if(mobile){await p.locator('[data-action=flag]').tap();assert.equal(await p.locator('[data-action=flag]').getAttribute('aria-pressed'),'true');await p.locator('[data-touch-map-trigger]').tap();await shot('map');await p.locator('#touch-question-map [data-touch-jump="2"]').tap();}
   else{await p.locator('#question-title').focus();await p.keyboard.press('ArrowRight');}
   const state=await p.evaluate(()=>({id:store.active.id,index:store.active.index,deadline:store.active.deadline}));
   await ctx.setOffline(true);await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>!!window.ACENativeApp);
   assert.deepEqual(await p.evaluate(()=>({id:store.active.id,index:store.active.index,deadline:store.active.deadline})),state);
   assert.ok(await p.locator('#timer').isVisible());assert.equal(await p.locator('.cf-feedback').count(),0);
   await shot('offline-exam');
   await p.locator('[data-action=next]').click();assert.equal(await p.evaluate(()=>store.active.index),state.index+1);
   assert.deepEqual(errors,[]);report.push({profile:profile.name,theme,status:'pass'});console.log('NATIVE_APP_PASS '+profile.name+' '+theme);
  }finally{fs.writeFileSync(out+'/report.json',JSON.stringify({report},null,2));await ctx.close();await browser.close();}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
