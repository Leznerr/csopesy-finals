const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium,webkit,devices}=require('playwright');
const base='http://127.0.0.1:8765/';fs.mkdirSync('native-evidence',{recursive:true});
(async()=>{for(const profile of [{name:'iphone-se',engine:webkit,options:devices['iPhone SE']},{name:'iphone-13',engine:webkit,options:devices['iPhone 13']},{name:'android',engine:chromium,options:devices['Pixel 7']},{name:'desktop',engine:chromium,options:{viewport:{width:1440,height:900}}}])for(const theme of ['light','dark']){
 const b=await profile.engine.launch(),ctx=await b.newContext({...profile.options,colorScheme:theme});
 try{
 await ctx.route(url=>url.origin!==new URL(base).origin,r=>r.abort());const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(base);await p.waitForFunction(()=>!!window.ACETouch);await p.evaluate(t=>{store.theme=t;save();render()},theme);
 const shot=async n=>{
 const path='native-evidence/correction-'+profile.name+'-'+theme+'-'+n+'.png';
 await p.screenshot({path,animations:'disabled'});
 const layout=await p.evaluate(()=>({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,overflow:[...document.querySelectorAll('main *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.right>innerWidth+2&&!e.closest('.ac-scroll,.worksheet-scroll')}).slice(0,12).map(e=>({tag:e.tagName,cls:e.className?.baseVal??e.className,right:e.getBoundingClientRect().right}))}));
 assert.ok(layout.scrollWidth-layout.width<=2,profile.name+' '+theme+' '+n+' '+JSON.stringify(layout));
 };
 await p.locator('[data-focus=round]').first().click();const original=await p.evaluate(()=>({id:store.active.id,ids:[...store.active.ids]}));
 async function answer(wrong){const idx=await p.evaluate(w=>{const q=BY[store.active.ids[store.active.index]],correct=q.options.indexOf(q.answer);return w?(correct+1)%q.options.length:correct;},wrong);await p.locator('[data-choice="'+idx+'"]').check();await p.locator('[data-action=check]').click();await p.locator('.cf-feedback').waitFor();}
 async function advance(last){await p.locator(last?'[data-action=finish-round]':'[data-action=next]').click();}
 for(let i=0;i<original.ids.length;i++){await answer(i<2);await advance(i===original.ids.length-1);}
 await p.waitForFunction(()=>view==='results');assert.equal(await p.locator('.correction-card .correction-count').innerText(),'0/2');await shot('initial');
 const source=await p.evaluate(()=>JSON.stringify(store.history[0]));
 await p.locator('.correction-card [data-action=mistake-round]').click();assert.deepEqual(await p.evaluate(()=>store.active.ids),original.ids.slice(0,2));assert.deepEqual(await p.evaluate(()=>store.active.answers),{});
 assert.equal(await p.evaluate(()=>store.active.deadline),null);await answer(false);await advance(false);
 await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>!!window.ACETouch);assert.equal(await p.evaluate(()=>store.active.index),1);assert.equal(await p.evaluate(()=>store.active.correctionRoot),original.id);
 await answer(true);await advance(true);await p.waitForFunction(()=>view==='results');assert.equal(await p.locator('.correction-count').innerText(),'1/2');await shot('remaining');
 await p.locator('.correction-card [data-action=mistake-round]').click();assert.deepEqual(await p.evaluate(()=>store.active.ids),[original.ids[1]]);await answer(false);await advance(true);await p.waitForFunction(()=>view==='results');
 assert.match(await p.locator('.correction-card h2').innerText(),/All mistakes corrected/);assert.equal(await p.locator('.correction-count').innerText(),'2/2');assert.equal(await p.locator('.correction-card [data-action=mistake-round]').count(),0);await shot('complete');
 assert.equal(await p.evaluate(()=>JSON.stringify(store.history[0])),source);assert.equal(await p.evaluate(()=>mistakeQueue().length),0);assert.equal(await p.evaluate(()=>validate(store)),true);
 await p.evaluate(id=>go('results',{snapshot:{reviewId:id,reviewIndex:0,reviewFilter:'all'}}),original.id);assert.match(await p.locator('.correction-card h2').innerText(),/All mistakes corrected/);assert.deepEqual(errors,[]);
 await p.evaluate(()=>go('academy'));await p.locator('[data-ac=fresh]').first().click();const prompt=await p.locator('.ac-content .panel').last().innerText();await p.locator('[data-ac=check]').click();await p.locator('[data-ac=retry-problem]').click();assert.equal(await p.locator('[data-ac-answer]:disabled').count(),0);assert.ok(await p.locator('[data-ac-answer]').evaluateAll(es=>es.every(e=>e.value==='')));assert.equal(await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('csopesy-academy-drafts-v2'));return s[s.lastTopic].correctingProblem}),true);await shot('academy-retry');

 // Timed exam: exercise actual timer/deferred grading, one partial grid and one blank question.
 await p.evaluate(()=>go('mocks'));await p.locator('[data-focus=timed]').first().click();
 const timed=await p.evaluate(()=>{const r=store.active;if(!r?.deadline||r.feedbackTiming!=='deferred')throw Error('Expected a timed exam');
 const grid=r.ids.find(id=>BY[id].type==='grid'&&BY[id].points>1&&!BY[id].heldout&&!BY[id].examOnly);
 const blank=r.ids.find(id=>BY[id].type==='mc'&&!BY[id].heldout&&!BY[id].examOnly);
 if(!grid||!blank)throw Error('Expected eligible grid and MC question');
 for(const id of r.ids)if(id!==blank)r.answers[id]=id===grid?[BY[id].answer[0]]:BY[id].answer;
 if(E.grade(BY[grid],r.answers[grid]).earned!==1)throw Error('Expected partial credit');
 const result={id:r.id,grid,blank};finish(false,true);return result;});
 await p.waitForFunction(()=>view==='results');assert.equal(await p.locator('.correction-count').innerText(),'0/2');await shot('timed-results');
 const timedSource=await p.evaluate(id=>JSON.stringify(store.history.find(r=>r.id===id)),timed.id);
 await p.locator('.correction-card [data-action=mistake-round]').click();
 assert.deepEqual((await p.evaluate(()=>store.active.ids)).sort(),[timed.grid,timed.blank].sort());
 assert.equal(await p.evaluate(()=>store.active.deadline),null);assert.deepEqual(await p.evaluate(()=>store.active.answers),{});
 await p.evaluate(()=>{for(const id of store.active.ids)store.active.answers[id]=BY[id].answer;finish(false,true);});
 assert.equal(await p.locator('.correction-count').innerText(),'2/2');
 assert.equal(await p.evaluate(id=>JSON.stringify(store.history.find(r=>r.id===id)),timed.id),timedSource);
 // Check a real restricted item and ensure retries never expose restricted originals.
 const restricted=await p.evaluate(()=>{const q=Object.values(RESERVED).find(q=>q.heldout||q.examOnly)||STATIC.find(q=>q.heldout||q.examOnly);if(!q)throw Error('Missing restricted fixture');
 register(q);const r=E.makeRun('retry',BANK,BLUE,{ids:[q.id],seed:12345});activateNew(r);finish(false,true);return {id:r.id,target:q.id};});
 await p.locator('.correction-card [data-action=mistake-round]').click();
 const fallback=await p.evaluate(({id,target})=>({active:store.active?{ids:store.active.ids,targets:store.active.reviewTargets,eligible:store.active.ids.every(q=>!BY[q].examOnly&&!BY[q].heldout)}:null,remaining:correctionState(store.history.find(r=>r.id===id)).remaining.map(t=>t.id),notice}),restricted);
 assert.deepEqual(fallback.remaining,[restricted.target]);
 if(fallback.active){assert.equal(fallback.active.eligible,true);assert.ok(!fallback.active.ids.includes(restricted.target));assert.equal(fallback.active.targets[fallback.active.ids[0]],restricted.target);}
 else assert.match(fallback.notice,/No eligible practice equivalent/);
 assert.equal(await p.evaluate(()=>validate(store)),true);assert.deepEqual(errors,[]);
 console.log('CORRECTION_LOOP_PASS '+profile.name+' '+theme);
 }finally{await ctx.close();await b.close();}
}})().catch(e=>{console.error(e);process.exitCode=1});
