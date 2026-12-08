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
   const wrongIndex=await p.evaluate(()=>{const q=BY[store.active.ids[store.active.index]];return q.options.findIndex(x=>x!==q.answer);});
   const choice=p.locator('.choice').nth(wrongIndex);await choice.tap();
   assert.ok(await choice.locator('input').isChecked());
   const contrast=await choice.locator('.choice-letter').evaluate(e=>{const s=getComputedStyle(e);const lum=c=>{const rgb=c.match(/[0-9.]+/g).slice(0,3).map(n=>Number(n)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];};const a=lum(s.color),b=lum(s.backgroundColor);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);});
   assert.ok(contrast>=4.5,'selected option letter contrast '+contrast);
   assert.equal(await choice.locator('.native-choice-mark svg').evaluate(e=>getComputedStyle(e).visibility),'visible');
   assert.ok(await dock.locator('[data-action=next]').isHidden());assert.ok(await dock.locator('[data-action=clear-answer]').isEnabled());const reset=await dock.locator('[data-action=clear-answer]').boundingBox();assert.ok(reset&&reset.width>=44&&reset.height>=44);assert.ok(await dock.locator('[data-action=clear-answer] svg').isVisible());
   assert.equal(await p.locator('.cf-feedback').count(),0);await shot('selected');
   await dock.locator('[data-action=clear-answer]').tap();assert.ok(await p.locator('.choice input:checked').count()===0);assert.ok(await dock.locator('[data-action=next]').isVisible());
   await p.locator('.choice').nth(wrongIndex).tap();await dock.locator('[data-action=check]').tap();await p.locator('.cf-feedback').waitFor();
   assert.equal(await p.evaluate(()=>store.active.checked[store.active.ids[store.active.index]]),true);
   assert.ok(await p.locator('.choice input').first().isDisabled());
   const colors=await p.evaluate(()=>{const expected=key=>{const el=document.createElement('span');el.style.color='var('+key+')';document.body.append(el);const color=getComputedStyle(el).color;el.remove();return color;};const wrong=document.querySelector('.choice.wrong'),correct=document.querySelector('.choice.correct');return {wrong:getComputedStyle(wrong).borderTopColor,correct:getComputedStyle(correct).borderTopColor,error:expected('--err'),success:expected('--ok')};});
   assert.equal(colors.wrong,colors.error,'wrong answer must use error border');assert.equal(colors.correct,colors.success,'correct answer must use success border');await shot('checked');
   await dock.locator('[data-action=next]').tap();assert.equal(await p.evaluate(()=>store.active.index),initial.index+1);
   assert.deepEqual(await p.evaluate(()=>({id:store.active.id,deadline:store.active.deadline})),{id:initial.id,deadline:initial.deadline});
   assert.deepEqual(errors,[]);console.log('MOBILE_GUIDED_INTERACTION_PASS '+profile.name+' '+theme);
  }finally{await ctx.close();await browser.close();}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
