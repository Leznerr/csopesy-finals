/* Guided mobile interaction: actual actions, no answer-engine stubs. */
const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium,webkit,devices}=require('playwright');
const base='http://127.0.0.1:8765/',out='native-evidence';fs.mkdirSync(out,{recursive:true});
(async()=>{
 for(const profile of [{name:'iphone-se',engine:webkit,options:devices['iPhone SE']},{name:'iphone-13',engine:webkit,options:devices['iPhone 13']},{name:'android',engine:chromium,options:devices['Pixel 7']}])for(const theme of ['light','dark']){
  const browser=await profile.engine.launch(),ctx=await browser.newContext({...profile.options,colorScheme:theme});
  try{
   await ctx.route(url=>url.origin!==new URL(base).origin,r=>r.abort());
   const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(base);await p.waitForFunction(()=>!!window.ACETouch);
   await p.evaluate(t=>{store.theme=t;save();render()},theme);
   await p.locator('[data-focus=round]').first().click();
   await p.waitForFunction(()=>view==='exam'&&!!store.active);
   const initial=await p.evaluate(()=>({id:store.active.id,index:store.active.index,deadline:store.active.deadline}));
   const dock=p.locator('.question-panel .question-actions');
   const shot=async name=>{assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=2),name+' overflow');await p.screenshot({path:out+'/guided-'+profile.name+'-'+theme+'-'+name+'.png',animations:'disabled'});};
   for(const selector of ['[data-action=prev]','[data-touch-map-trigger]','[data-action=check]','[data-action=next]']){
    const b=dock.locator(selector),rect=await b.boundingBox();assert.ok(rect&&rect.width>=44&&rect.height>=44,selector+' target');assert.ok(await b.locator('svg').isVisible(),selector+' icon');
   }
   assert.ok(await p.locator('.exam-options summary svg').isVisible());assert.ok(await dock.locator('[data-action=clear-answer]').isDisabled());assert.ok(await dock.locator('[data-action=clear-answer]').isHidden());assert.ok(await dock.evaluate(e=>e.classList.contains('native-compact-dock')));
   const rows=await dock.locator('[data-action=prev],[data-touch-map-trigger],[data-action=next],[data-action=check]').evaluateAll(bs=>bs.map(b=>Math.round(b.getBoundingClientRect().top)));assert.ok(Math.max(...rows)-Math.min(...rows)<=2,'single-row action alignment');
   await shot('unanswered');
   await dock.locator('[data-action=next]').tap();assert.equal(await p.evaluate(()=>store.active.index),initial.index+1);
   await dock.locator('[data-action=prev]').tap();assert.equal(await p.evaluate(()=>store.active.index),initial.index);
   await p.locator('[data-action=flag]').tap();assert.equal(await p.locator('[data-action=flag]').getAttribute('aria-pressed'),'true');
   await dock.locator('[data-touch-map-trigger]').tap();await p.locator('#touch-question-map [data-map-filter=flagged]').tap();assert.equal(await p.locator('#touch-question-map [data-touch-jump]:visible').count(),1);
   await shot('map');await p.locator('#touch-question-map [data-touch-close]').tap();
   const choice=p.locator('.choice').first();await choice.tap();
   assert.ok(await choice.locator('input').isChecked());
   assert.equal(await choice.locator('.native-choice-mark svg').evaluate(e=>getComputedStyle(e).visibility),'visible');
   assert.ok(await dock.locator('[data-action=next]').isHidden());assert.ok(await dock.locator('[data-action=clear-answer]').isEnabled());const reset=await dock.locator('[data-action=clear-answer]').boundingBox();assert.ok(reset&&reset.width>=44&&reset.height>=44);assert.ok(await dock.locator('[data-action=clear-answer] svg').isVisible());
   assert.equal(await p.locator('.cf-feedback').count(),0);await shot('selected');
   await dock.locator('[data-action=clear-answer]').tap();assert.ok(await p.locator('.choice input:checked').count()===0);assert.ok(await dock.locator('[data-action=next]').isVisible());
   await p.locator('.choice').first().tap();await dock.locator('[data-action=check]').tap();await p.locator('.cf-feedback').waitFor();
   assert.equal(await p.evaluate(()=>store.active.checked[store.active.ids[store.active.index]]),true);
   assert.ok(await p.locator('.choice input').first().isDisabled());await shot('checked');
   await dock.locator('[data-action=next]').tap();assert.equal(await p.evaluate(()=>store.active.index),initial.index+1);
   assert.deepEqual(await p.evaluate(()=>({id:store.active.id,deadline:store.active.deadline})),{id:initial.id,deadline:initial.deadline});
   assert.deepEqual(errors,[]);console.log('MOBILE_GUIDED_INTERACTION_PASS '+profile.name+' '+theme);
  }finally{await ctx.close();await browser.close();}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
