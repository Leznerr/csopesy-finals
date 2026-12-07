const assert=require('node:assert/strict'),{chromium}=require('playwright'),fs=require('node:fs');
const out='browser-evidence';fs.mkdirSync(out,{recursive:true});
const urls={before:'http://127.0.0.1:8766/',after:'http://127.0.0.1:8765/'};
const report=[];
async function capture(p,version,width,theme,screen,emit=false){
 await p.evaluate(()=>window.scrollTo(0,0));await p.waitForTimeout(180);
 const filename=out+'/composition-'+version+'-'+width+'-'+theme+'-'+screen+'.png';
 await p.screenshot({path:filename,fullPage:false,animations:'disabled'});
 if(emit){const jpeg=await p.screenshot({type:'jpeg',quality:45,animations:'disabled'});console.log('VISUAL|'+version+'|'+screen+'|'+theme+'|'+jpeg.toString('base64'));}
 const metrics=await p.evaluate(()=>{
 const rect=s=>{const e=document.querySelector(s);if(!e)return null;const b=e.getBoundingClientRect();return {x:Math.round(b.x),y:Math.round(b.y),w:Math.round(b.width),h:Math.round(b.height),bottom:Math.round(b.bottom),font:getComputedStyle(e).fontSize,line:getComputedStyle(e).lineHeight};};
 const head=rect('.exam-top'),dock=rect('.question-actions');return {width:innerWidth,height:innerHeight,overflow:document.documentElement.scrollWidth-innerWidth,header:head,dock,question:rect('#question-title'),choice:rect('.choice'),notes:rect('#ln-title'),key:rect('.ln-takeaway'),home:rect('.focus-card'),nav:rect('.touch-nav'),chrome:head&&dock?head.h+dock.h:null};
 });report.push({version,width,theme,screen,...metrics});assert.ok(metrics.overflow<=2,JSON.stringify({version,width,theme,screen,overflow:metrics.overflow}));return metrics;
}
(async()=>{const browser=await chromium.launch({headless:true});try{
for(const theme of ['light','dark'])for(const width of [320,390,768,1024]){
 const pair={};
 for(const version of ['before','after']){
 const c=await browser.newContext({viewport:{width,height:844},hasTouch:true,deviceScaleFactor:1});await c.route('**/*',r=>r.request().url().startsWith(urls[version])?r.continue():r.abort());const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(urls[version],{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>!!window.ACETouch);await p.evaluate(t=>{store.theme=t;save();render()},theme);await p.evaluate(()=>document.fonts.ready);
 const emit=width===390&&theme==='light';
 await capture(p,version,width,theme,'home',emit);
 await p.evaluate(()=>go('lessons',{snapshot:{lessonModule:'07',lessonSearch:''}}));await p.locator('#ln-title').waitFor();
 const notes=await capture(p,version,width,theme,'notes',emit);
 if(version==='after'&&width<=780){const picker=p.locator('.reading-picker');assert.equal(await picker.evaluate(e=>e.open),false);await picker.locator('summary').click();await p.locator('#ln-module').selectOption('08');assert.equal(await p.locator('#ln-module').inputValue(),'08');assert.ok(await p.locator('.reading-picker').evaluate(e=>e.open));await p.locator('[data-notes=search]').click();await p.locator('#ln-query').fill('Banker');assert.ok(await p.locator('#ln-results').getByRole('button',{name:/Banker/}).count());}
 await p.evaluate(()=>go('academy'));await capture(p,version,width,theme,'solve',emit);
 await p.evaluate(()=>go('mocks'));await capture(p,version,width,theme,'mocks',emit);
 // Exercise the real timed-mock entry point with a deterministic question seed.
 await p.evaluate(()=>{const start=begin;begin=(mode,opts)=>start(mode,{...opts,seed:42});try{document.querySelector('[data-focus="timed"]').click();}finally{begin=start;}});
 await p.waitForFunction(()=>view==='exam'&&store.active?.deadline);
 const timed=await p.evaluate(()=>({seed:store.active.seed,mode:store.active.mode,feedback:store.active.feedbackTiming,duration:store.active.deadline-store.active.started,points:store.active.ids.reduce((n,id)=>n+BY[id].points,0)}));
 assert.deepEqual(timed,{seed:42,mode:'carbon',feedback:'deferred',duration:130*60000,points:80});
 const exam=await capture(p,version,width,theme,'exam',emit);assert.ok(exam.question&&exam.dock&&exam.header);
 if(version==='after'){assert.ok(exam.choice===null||exam.choice.h>=63);assert.ok(exam.header.h<=100,'exam header too tall '+JSON.stringify(exam.header));assert.ok(exam.dock.h<=110);assert.ok(exam.question.x>=15);
 const dock=p.locator('.question-actions');assert.equal(await dock.evaluate(e=>getComputedStyle(e).position),'fixed');
 assert.ok(await p.locator('.exam-options>summary').isVisible());const options=p.locator('.exam-options');await options.locator('summary').click();assert.ok(await options.locator('[data-action=home]').isVisible());assert.ok(await options.locator('[data-action=review-submit]').isVisible());await options.locator('summary').click();
 const map=p.locator('[data-touch-map-trigger]');assert.ok(await map.isVisible());await map.click();assert.ok(await p.locator('#touch-question-map').isVisible());await p.locator('#touch-question-map [data-touch-close]').click();
 await p.locator('#question-title').focus();await p.keyboard.press('m');assert.ok(await p.locator('#touch-question-map').isVisible());await p.locator('#touch-question-map [data-touch-close]').click();await p.locator('#question-title').focus();await p.keyboard.press('v');assert.ok(await p.locator('#review-dialog').isVisible());await p.locator('#review-dialog [data-action=close-review]').first().click();await p.locator('#review-dialog').waitFor({state:'detached'});
 // Resize across the compact boundary and back without losing the active question or timer.
 const state=await p.evaluate(()=>({id:store.active.id,index:store.active.index,deadline:store.active.deadline}));
 await p.setViewportSize({width:1440,height:900});await p.waitForFunction(()=>!document.querySelector('.exam-options'));assert.equal(await p.locator('[data-touch-map-trigger]').count(),0);assert.equal(await p.locator('.exam-top [data-action=home]').count(),1);await p.setViewportSize({width,height:844});await p.waitForFunction(()=>!!document.querySelector('[data-touch-map-trigger]'));assert.deepEqual(await p.evaluate(()=>({id:store.active.id,index:store.active.index,deadline:store.active.deadline})),state);
 }
 pair[version]={exam,notes};assert.deepEqual(errors,[]);await c.close();
 }
 const old=pair.before.exam,n=pair.after.exam;assert.ok(n.chrome<old.chrome,'chrome did not decrease '+JSON.stringify({width,theme,old:old.chrome,new:n.chrome}));if(width<=780)assert.ok(n.question.w>=old.question.w,'reading width did not increase');
 if(width<=780)assert.ok(pair.after.notes.notes.y<pair.before.notes.notes.y,'notes title did not move earlier');
 console.log('COMPOSITION|'+JSON.stringify({width,theme,examChromeBefore:old.chrome,examChromeAfter:n.chrome,questionWidthBefore:old.question.w,questionWidthAfter:n.question.w,notesTitleBefore:pair.before.notes.notes.y,notesTitleAfter:pair.after.notes.notes.y}));
}
}finally{fs.writeFileSync(out+'/mobile-composition-metrics.json',JSON.stringify(report,null,2));await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});