const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium,webkit,devices}=require('playwright');
const base='http://127.0.0.1:8765/';fs.mkdirSync('native-evidence',{recursive:true});
(async()=>{for(const profile of [{name:'iphone-se',engine:webkit,options:devices['iPhone SE']},{name:'iphone-13',engine:webkit,options:devices['iPhone 13']},{name:'android',engine:chromium,options:devices['Pixel 7']},{name:'desktop',engine:chromium,options:{viewport:{width:1440,height:900}}}])for(const theme of ['light','dark']){
 const b=await profile.engine.launch(),ctx=await b.newContext({...profile.options,colorScheme:theme});
 try{
 await ctx.route(url=>url.origin!==new URL(base).origin,r=>r.abort());const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(base);await p.waitForFunction(()=>!!window.ACEReadiness?.current);await p.evaluate(t=>{store.theme=t;save();render()},theme);
 const shot=async n=>{await p.screenshot({path:'native-evidence/readiness-'+profile.name+'-'+theme+'-'+n+'.png',animations:'disabled',fullPage:true});const m=await p.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth}));assert.ok(m.scroll-m.width<=2,JSON.stringify(m));};
 assert.equal(await p.locator('.rd-hero').count(),1);await p.locator('.rd-hero [data-action=history]').click();
 assert.equal(await p.evaluate(()=>view),'history');
 const progressTab=p.locator('[data-touch-nav=history]');assert.equal(await progressTab.getAttribute('aria-current'),'page');assert.equal(await p.locator('.touch-tab.active').count(),1);assert.equal(await p.locator('[data-touch-nav=academy]').getAttribute('aria-current'),null);
 if(await progressTab.isVisible()){assert.ok(await progressTab.evaluate(e=>{const r=e.getBoundingClientRect();return r.width>=44&&r.height>=44;}));await p.locator('[data-touch-nav=home]').click();await progressTab.click();assert.equal(await p.evaluate(()=>view),'history');assert.equal(await progressTab.getAttribute('aria-current'),'page');}
 assert.equal(await p.locator('.rd-ring strong').innerText(),'0/5');
 assert.equal(await p.locator('#cloud-sync-inline').count(),1);await shot('empty');
 assert.equal(await p.evaluate(()=>ACEReadiness.current().freshPct),null);
 await p.locator('.rd-module summary').first().click();assert.ok(await p.locator('.rd-module[open] .rd-concept').first().isVisible());await shot('module');
 // Answer a real quiz with one incorrect item, then correct it.
 await p.evaluate(()=>go('home'));await p.locator('[data-focus=round]').first().click();
 const ids=await p.evaluate(()=>[...store.active.ids]);
 for(let i=0;i<ids.length;i++){const choice=await p.evaluate(w=>{const q=BY[store.active.ids[store.active.index]],correct=q.options.indexOf(q.answer);return w?(correct+1)%q.options.length:correct;},i===0);await p.locator('[data-choice="'+choice+'"]').check();await p.locator('[data-action=check]').click();await p.locator(i===ids.length-1?'[data-action=finish-round]':'[data-action=next]').click();}
 await p.waitForFunction(()=>view==='results');
 const before=await p.evaluate(()=>{const s=ACEReadiness.current();return {id:s.last.id,score:s.last.firstPct,fresh:s.freshPct,groups:JSON.stringify(s.groups),mistakes:s.mistakes,history:JSON.stringify(store.history[0])};});
 assert.equal(before.mistakes,1);
 await p.locator('.correction-card [data-action=mistake-round]').click();
 const correct=await p.evaluate(()=>{const q=BY[store.active.ids[0]];return q.options.indexOf(q.answer);});await p.locator('[data-choice="'+correct+'"]').check();await p.locator('[data-action=check]').click();await p.locator('[data-action=finish-round]').click();
 await p.waitForFunction(()=>view==='results');
 await p.evaluate(()=>go('history'));const after=await p.evaluate(()=>{const s=ACEReadiness.current();return {id:s.last.id,score:s.last.firstPct,fresh:s.freshPct,groups:JSON.stringify(s.groups),mistakes:s.mistakes,history:JSON.stringify(store.history[0])};});
 assert.deepEqual(after,{...before,mistakes:0});await shot('corrected');
 await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>!!window.ACEReadiness?.current);await p.evaluate(()=>go('history'));assert.equal(await p.evaluate(()=>ACEReadiness.current().last.id),before.id);
 assert.deepEqual(errors,[]);console.log('READINESS_BROWSER_PASS '+profile.name+' '+theme);
 }finally{await ctx.close();await b.close();}
}})().catch(e=>{console.error(e);process.exitCode=1});
