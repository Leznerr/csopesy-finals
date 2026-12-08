const assert=require('node:assert/strict'),{chromium}=require('playwright'),fs=require('node:fs');
(async()=>{let browser=await chromium.launch({headless:true});try{
for(const width of [390,1440]){let ctx=await browser.newContext({viewport:{width,height:900}});await ctx.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:8765/')?r.continue():r.abort());let p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>!!window.ACEFocus);assert.equal(await p.locator('.focus-card').first().locator('h2').innerText(),'Introduction');assert.equal(await p.locator('#topic-module').count(),0);
fs.mkdirSync('browser-evidence',{recursive:true});await p.screenshot({path:'browser-evidence/focus-home-'+width+'.png',fullPage:true});
await p.locator('[data-focus=round]').first().click();await p.waitForFunction(()=>store.active?.focusModule==='01');
assert.equal(await p.evaluate(()=>store.active.ids.length),12);assert.ok(await p.evaluate(()=>store.active.ids.every(id=>id.startsWith('T')&&BY[id].module==='01')));
for(let i=0;i<12;i++){let idx=await p.evaluate((wrong)=>{let r=store.active,q=BY[r.ids[r.index]],correct=q.options.indexOf(q.answer);return wrong?(correct+1)%q.options.length:correct;},i===0);await p.locator('[data-choice="'+idx+'"]').check();await p.locator('[data-action=check]').click();if(i<11)await p.locator('[data-action=next]').click();else await p.locator('[data-action=finish-round]').click();}
await p.waitForFunction(()=>view==='results');assert.match(await p.locator('.focus-score').innerText(),/11\s*\/\s*12/);let missed=await p.evaluate(()=>store.history.at(-1).ids[0]);await p.locator('.correction-card [data-action=mistake-round]').click();assert.equal(await p.evaluate(()=>store.active.ids[0]),missed);assert.equal(await p.evaluate(()=>store.active.ids.length),1);
await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>!!window.ACEFocus);assert.equal(await p.evaluate(()=>store.active.exactCorrection),true);await p.evaluate(()=>go('topic'));await p.locator('[data-focus=notes]').first().click();assert.equal(await p.locator('.ln-article').count(),1);let n=await p.locator('#ln-title').innerText();await p.locator('[data-notes=complete]').click();assert.notEqual(await p.locator('#ln-title').innerText(),n);
await p.evaluate(()=>go('academy'));assert.match(await p.locator('.focus-card h2').first().innerText(),/CT, TAT/);await p.locator('[data-ac=fresh]').first().click();assert.equal(await p.locator('.cm-workspace').count(),0);assert.equal(await p.locator('.ac-answers input').first().isVisible(),true);
await p.evaluate(()=>go('mocks'));await p.locator('[data-focus=timed]').click();assert.equal(await p.evaluate(()=>store.active.feedbackTiming),'deferred');assert.equal(await p.evaluate(()=>store.active.ids.reduce((n,id)=>n+BY[id].points,0)),80);assert.equal(await p.locator('[data-action=check]').count(),0);assert.equal(await p.evaluate(()=>store.active.deadline-store.active.started),130*60000);assert.deepEqual(errors,[]);await ctx.close();}

if(fs.readFileSync('index.html','utf8').includes('name="ace-release" content="4.7"')){
 for(const width of [375,1440]){
  const ctx=await browser.newContext({viewport:{width,height:900}});
  await ctx.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:8765/')?r.continue():r.abort());
  const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>!!window.ACEFocus);
  await p.evaluate(()=>go('mocks'));
  await p.locator('[data-focus=timed-final]').click();
  await p.waitForFunction(()=>view==='exam'&&store.active?.label.startsWith('Final-focused practice'));
  const result=await p.evaluate(()=>({points:store.active.ids.reduce((n,id)=>n+BY[id].points,0),late:store.active.ids.slice(0,17).filter(id=>['07','08','09'].includes(BY[id].module)).length,modules:new Set(store.active.ids.slice(0,17).map(id=>BY[id].module)).size,reserved:store.active.ids.some(id=>BY[id].heldout||BY[id].examOnly),feedback:store.active.feedbackTiming,duration:store.active.deadline-store.active.started}));
  assert.deepEqual(result,{points:80,late:11,modules:9,reserved:false,feedback:'deferred',duration:130*60000});
  assert.equal(await p.locator('[data-action=check]').count(),0);
  await p.screenshot({path:'browser-evidence/final-focused-'+width+'.png'});
  await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>!!window.ACEFocus);
  assert.equal(await p.evaluate(()=>store.active.label.startsWith('Final-focused practice')),true);
  assert.deepEqual(errors,[]);
  await ctx.close();
 }
 console.log('Final-focused mock browser flow, resume and exam boundaries passed: 2 widths');
}
console.log('Guided study browser flows passed: 2 widths');}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});