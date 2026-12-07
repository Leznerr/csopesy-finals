const assert=require('node:assert/strict'),{chromium}=require('playwright'),fs=require('node:fs');
(async()=>{const browser=await chromium.launch({headless:true});try{
let cases=0;fs.mkdirSync('browser-evidence',{recursive:true});
for(const theme of ['dark','light']){const ctx=await browser.newContext({viewport:{width:390,height:844}});await ctx.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:8765/')?r.continue():r.abort());const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!!window.ACEPolish);await page.evaluate(t=>{store.theme=t;save();render()},theme);
for(const width of [320,390,768,1024,1440]){await page.setViewportSize({width,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=2),'home '+theme+' '+width);await page.screenshot({path:'browser-evidence/polish-home-'+theme+'-'+width+'.png',fullPage:true});cases++;}
await page.locator('[data-focus=round]').first().click();await page.waitForFunction(()=>store.active?.focusModule==='01');
for(const width of [320,390,768,1024,1440]){
 await page.setViewportSize({width,height:844});
 await page.waitForFunction(compact=>!!document.querySelector('.exam-options')===compact,width<=1100);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=2),'quiz '+theme+' '+width);
 const metrics=els=>els.map(e=>({name:e.getAttribute('aria-label'),w:e.getBoundingClientRect().width,h:e.getBoundingClientRect().height,svg:!!e.querySelector('svg[aria-hidden=true]')}));
 const check=controls=>assert.ok(controls.every(x=>x.name&&x.svg&&x.w>=43&&x.h>=43),JSON.stringify(controls));
 // The compact More disclosure intentionally hides secondary actions until opened.
 const controls=await page.locator('.exam-top-actions .study-icon-control:not(.exam-options-list *):visible,.exam-dock-center .study-icon-control:visible,.question-meta .flag-button:visible,.question-actions [data-action=prev]:visible').evaluateAll(metrics);
 assert.ok(controls.length>=3);check(controls);
 if(width<=1100){
  const menu=page.locator('.exam-options'),summary=menu.locator('summary'),items=menu.locator('.study-icon-control');
  assert.equal(await menu.evaluate(e=>e.open),false);
  assert.ok(await items.count()>=3);
  assert.ok((await items.evaluateAll(metrics)).every(x=>x.w===0&&x.h===0),'closed menu must not occupy layout');
  const trigger=await summary.boundingBox();assert.ok(trigger.width>=43&&trigger.height>=43);
  await summary.click();assert.equal(await menu.evaluate(e=>e.open),true);
  for(const selector of ['[data-action=home]','[data-action=review-submit]','[data-key-help]'])assert.ok(await menu.locator(selector).isVisible(),selector);
  check(await items.evaluateAll(metrics));
  await summary.click();assert.equal(await menu.evaluate(e=>e.open),false);
 }
 await page.screenshot({path:'browser-evidence/polish-quiz-'+theme+'-'+width+'.png',fullPage:true});cases++;
}
await page.setViewportSize({width:390,height:844});const flag=page.locator('[data-action=flag]');await flag.click();assert.equal(await flag.getAttribute('aria-pressed'),'true');assert.equal(await flag.getAttribute('aria-label'),'Flagged');const map=page.locator('[data-focus=map]');await map.click();assert.equal(await map.getAttribute('aria-expanded'),'true');assert.equal(await map.locator('svg').count(),1);await page.locator('#touch-question-map [data-touch-close]').click();assert.equal(await map.getAttribute('aria-expanded'),'false');
const idx=await page.evaluate(()=>{let q=BY[store.active.ids[store.active.index]];return q.options.indexOf(q.answer)});await page.locator('[data-choice="'+idx+'"]').check();await page.locator('[data-action=check]').click();await page.locator('.cf-feedback').waitFor();
for(const width of [320,390,768,1024,1440]){await page.setViewportSize({width,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=2),'feedback '+theme+' '+width);await page.screenshot({path:'browser-evidence/polish-feedback-'+theme+'-'+width+'.png',fullPage:true});cases++;}
await page.locator('[data-action=next]').click();assert.equal(await page.evaluate(()=>store.active.index),1);assert.deepEqual(errors,[]);await ctx.close();}
console.log('Responsive study polish scenarios passed:',cases);
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});