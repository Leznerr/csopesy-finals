const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
(async()=>{const browser=await chromium.launch();try{
for(const width of [390,1440])for(const theme of ['light','dark']){
 const ctx=await browser.newContext({viewport:{width,height:900}});
 try{
 await ctx.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:8765/')?r.continue():r.abort());const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>!!window.ACECanvas&&!!window.ACEFocus);
 await p.evaluate(t=>{store.theme=t;save();go('mocks')},theme);
 await p.locator('[data-action=start-canvas-final]').click();await p.waitForFunction(()=>view==='exam'&&store.active?.canvasScope==='final');
 const state=await p.evaluate(()=>({id:store.active.id,deadline:store.active.deadline,started:store.active.started,points:store.active.ids.reduce((n,id)=>n+BY[id].points,0),feedback:store.active.feedbackTiming}));assert.equal(state.points,80);assert.equal(state.deadline-state.started,130*60000);assert.equal(state.feedback,'deferred');
 assert.equal(await p.locator('[data-action=check]').count(),0);assert.equal(await p.locator('.vc-solution,.cf-feedback').count(),0);
 await p.evaluate(()=>{const r=store.active,i=r.ids.findIndex(id=>BY[id].type==='number'&&id.startsWith('C48:'));if(i<0)throw Error('No numeric item');act('jump',{dataset:{index:String(i)}})});
 const id=await p.evaluate(()=>store.active.ids[store.active.index]);await p.locator('#numeric').fill('123');await p.locator('#numeric').blur();
 await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>!!window.ACEFocus&&view==='exam');assert.equal(await p.evaluate(()=>store.active.id),state.id);assert.equal(await p.evaluate(()=>store.active.deadline),state.deadline);assert.equal(await p.evaluate(id=>String(store.active.answers[id]),id),'123');
 assert.equal(await p.locator('[data-action=check]').count(),0);assert.equal(await p.locator('.vc-solution,.cf-feedback').count(),0);
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=2));
 fs.mkdirSync('browser-evidence',{recursive:true});await p.screenshot({path:'browser-evidence/canvas-final-'+width+'-'+theme+'.png'});
 await p.evaluate(()=>{finish(false,true);});await p.waitForFunction(()=>view==='results');assert.ok(await p.evaluate(id=>store.history.some(r=>r.id===id),state.id));
 await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>!!window.ACEFocus);assert.ok(await p.evaluate(id=>store.history.some(r=>r.id===id),state.id));
 await p.evaluate(()=>go('mocks'));
 await p.locator('[data-focus=gridfinal]').click();
 await p.waitForFunction(()=>view==='exam'&&store.active?.canvasScope==='gridfinal');
 const gridState=await p.evaluate(()=>({id:store.active.id,deadline:store.active.deadline,points:store.active.ids.reduce((n,id)=>n+BY[id].points,0),first:BY[store.active.ids[0]]}));
 assert.equal(gridState.first.type,'grid');assert.equal(gridState.first.rows.length,2);assert.ok(gridState.points>80);
 assert.equal(await p.locator('[data-action=check]').count(),0);
 assert.equal(await p.locator('.vc-solution,.cf-feedback').count(),0);
 await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>!!window.ACEFocus&&view==='exam');
 assert.equal(await p.evaluate(()=>store.active.id),gridState.id);
 assert.equal(await p.evaluate(()=>store.active.deadline),gridState.deadline);
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=2));
 await p.screenshot({path:'browser-evidence/canvas-grid-'+width+'-'+theme+'.png'});
 assert.deepEqual(errors,[]);
 }finally{await ctx.close();}
}
console.log('Canvas final browser flows passed at 2 widths × 2 themes');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
