const assert=require('node:assert/strict'),{chromium}=require('playwright'),fs=require('node:fs');
(async()=>{const browser=await chromium.launch({headless:true});let cases=0;try{
fs.mkdirSync('browser-evidence',{recursive:true});
for(const theme of ['light','dark'])for(const width of [320,390,768,1024,1440]){
 const ctx=await browser.newContext({viewport:{width,height:844},hasTouch:width<=1024});await ctx.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:8765/')?r.continue():r.abort());let p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>!!window.ACETouch);await p.evaluate(t=>{store.theme=t;save();render()},theme);
 const compact=width<=1100,phone=width<=780,tab=p.locator('.touch-nav');
 assert.equal(await tab.isVisible(),phone);
 if(phone){
  for(const [key,v] of [['lessons','lessons'],['topic','topic'],['academy','academy'],['mocks','mocks'],['history','history'],['home','home']]){await p.locator('[data-touch-nav="'+key+'"]').tap();assert.equal(await p.evaluate(()=>view),v);assert.equal(await p.locator('[data-touch-nav="'+key+'"]').getAttribute('aria-current'),'page');assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=2),key+' overflow '+width);}
  const targets=await tab.locator('button').evaluateAll(bs=>bs.map(b=>({w:b.getBoundingClientRect().width,h:b.getBoundingClientRect().height})));assert.ok(targets.every(x=>x.w>=44&&x.h>=44));
  await p.screenshot({path:'browser-evidence/touch-home-'+theme+'-'+width+'.png',fullPage:false});
  await p.locator('[data-touch-nav=mocks]').tap();
 }else await p.locator('#main-nav [data-nav=mocks]').click();
 await p.locator('[data-focus=timed]').click();await p.waitForFunction(()=>view==='exam'&&store.active?.deadline);
 const starting=await p.evaluate(()=>({id:store.active.id,deadline:store.active.deadline,index:store.active.index}));
 assert.equal(await tab.isVisible(),false);assert.equal(await p.locator('[data-action=check]').count(),0);assert.ok(await p.locator('#timer').isVisible());
 assert.equal(await p.locator('.cf-feedback').count(),0);
 if(compact){
  const dock=p.locator('.question-panel .question-actions');
  assert.equal(await dock.evaluate(e=>getComputedStyle(e).position),'fixed');
  await p.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));const scrolled=await dock.boundingBox();assert.ok(Math.abs(scrolled.y+scrolled.height-844)<=2,'dock remains at viewport bottom after scroll');await p.evaluate(()=>window.scrollTo(0,0));
  const box=await dock.boundingBox();assert.ok(box.y+box.height<=845&&box.y>=0);
  const controls=p.locator('.exam-options>summary,.exam-dock-center [data-touch-map-trigger],.question-meta .flag-button');
  const targets=await controls.evaluateAll(bs=>bs.map(b=>({w:b.getBoundingClientRect().width,h:b.getBoundingClientRect().height,label:b.innerText.trim()})));assert.ok(targets.length===3&&targets.every(t=>t.w>=44&&t.h>=44&&t.label),JSON.stringify(targets));
  await p.locator('[data-action=flag]').click();assert.equal(await p.locator('[data-action=flag]').getAttribute('aria-pressed'),'true');
  const map=p.locator('[data-touch-map-trigger]');await map.click();
  const sheet=p.locator('#touch-question-map');assert.ok(await sheet.isVisible());assert.equal(await sheet.locator('[data-touch-jump]').count(),await p.evaluate(()=>store.active.ids.length));
  await sheet.locator('[data-map-filter=flagged]').click();assert.equal(await sheet.locator('[data-touch-jump]:visible').count(),1);await sheet.locator('[data-map-filter=all]').click();
  const menuTarget=await sheet.locator('[data-touch-jump]').first().boundingBox();assert.ok(menuTarget.width>=44&&menuTarget.height>=44);
  await p.screenshot({path:'browser-evidence/touch-map-'+theme+'-'+width+'.png',fullPage:false});
  await sheet.locator('[data-touch-jump="2"]').click();assert.equal(await p.evaluate(()=>store.active.index),2);assert.equal(await sheet.count(),0);
  await p.locator('[data-action=prev]').click();assert.equal(await p.evaluate(()=>store.active.index),1);
  await p.locator('[data-action=next]').click();assert.equal(await p.evaluate(()=>store.active.index),2);
  await map.click();await sheet.locator('[data-touch-close]').click();assert.equal(await sheet.count(),0);assert.equal(await map.getAttribute('aria-expanded'),'false');
  await p.screenshot({path:'browser-evidence/touch-exam-'+theme+'-'+width+'.png',fullPage:false});
 }else{
  assert.notEqual(await p.locator('.question-panel .question-actions').evaluate(e=>getComputedStyle(e).position),'fixed');
  await p.locator('#question-title').focus();await p.keyboard.press('ArrowRight');assert.equal(await p.evaluate(()=>store.active.index),1);await p.locator('#question-title').focus();await p.keyboard.press('ArrowLeft');assert.equal(await p.evaluate(()=>store.active.index),0);
 }
 assert.deepEqual(await p.evaluate(()=>({id:store.active.id,deadline:store.active.deadline})),{id:starting.id,deadline:starting.deadline});
 assert.equal(await p.locator('.cf-feedback').count(),0);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=2),'exam overflow '+width+' '+theme);
 if(compact)await p.locator('.exam-options>summary').click();await p.locator(compact?'.exam-options-list [data-action=review-submit]':'.sidebar-footer [data-action=review-submit]').click();assert.ok(await p.locator('#review-dialog').isVisible());await p.locator('#review-dialog [data-action=close-review]').first().click();await p.locator('#review-dialog').waitFor({state:'detached'});assert.equal(await p.locator('#review-dialog').count(),0);assert.equal(await p.evaluate(()=>store.active.id),starting.id);
 assert.deepEqual(errors,[]);cases++;await ctx.close();
}
console.log('Touch navigation and timed-exam scenarios passed:',cases,'(5 widths × 2 themes)');}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});