const assert=require("node:assert/strict");
const fs=require("node:fs");
const {chromium}=require("playwright");
(async()=>{
 const browser=await chromium.launch({headless:true});
 const issues=[];let checks=0;
 try{
  for(const width of [390,768,1440])for(const theme of ["light","dark"]){
   const context=await browser.newContext({viewport:{width,height:900}});
   await context.route("**/*",route=>route.request().url().startsWith("http://127.0.0.1:8765/")?route.continue():route.abort());
   const page=await context.newPage();
   page.on("pageerror",e=>issues.push(e.message));
   await page.goto("http://127.0.0.1:8765/",{waitUntil:"domcontentloaded"});
   await page.waitForFunction(()=>typeof ACEVisual==="object"&&typeof go==="function");
   await page.evaluate(t=>{store.theme=t;save();go("lab")},theme);
   await page.locator(".worksheet-library summary").click();
   await page.locator('button[data-action="single"][data-id="LAB-PCB"]').click();
   await page.locator(".vc-given").waitFor();
   assert.equal(await page.locator(".vc-solution").count(),0);
   assert.equal(await page.locator(".vc-field").count(),0);
   assert.equal(await page.locator(".vc-given .vc-table").count(),2);
   const answer=["2048","4660","4096","8192"];
   for(let i=0;i<answer.length;i++)await page.locator('[data-cell="'+i+'"]').fill(answer[i]);
   assert.equal(await page.locator(".vc-solution").count(),0);
   await page.locator('[data-action="check"]').click();
   await page.locator(".vc-solution").waitFor();
   assert.equal(await page.locator(".vc-decode").count(),4);
   assert.match(await page.locator(".vc-solution").innerText(),/4660/);
   assert.equal(await page.locator("[data-cell]:disabled").count(),4);
   const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
   assert.ok(overflow<=2,"PCB overflow "+width+" "+theme+": "+overflow);
   fs.mkdirSync("browser-evidence",{recursive:true});
   await page.evaluate(()=>window.scrollTo(0,0));
   await page.screenshot({path:"browser-evidence/pcb-"+width+"-"+theme+".png",fullPage:true});
   await page.locator('[data-action="finish-round"]').click();
   await page.locator(".vc-solution").waitFor();
   assert.equal(await page.locator(".vc-decode").count(),4);
   await page.reload({waitUntil:"domcontentloaded"});
   assert.ok(await page.evaluate(()=>store.history.some(r=>r.ids.includes("LAB-PCB"))));
   // A generated problem uses the real exam renderer and answer controls.
   await page.evaluate(()=>go("lab"));
   await page.locator("#gen-family").selectOption("rr");
   await page.locator("#gen-seed").fill("42");
   await page.locator('[data-action="generate-lab"]').click();
   await page.locator(".vc-given").waitFor();
   assert.equal(await page.locator(".vc-solution").count(),0);
   await page.locator("[data-cell]").first().fill("0");
   await page.locator('[data-action="check"]').click();
   await page.locator(".vc-gantt").waitFor();
   assert.ok(await page.locator(".vc-run").count()>0);
   const rrOverflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
   assert.ok(rrOverflow<=2,"RR overflow "+width+" "+theme+": "+rrOverflow);
   const trace=page.locator(".vc-trace").filter({hasText:"Detailed scheduling decisions"});
   assert.equal(await trace.getAttribute("open"),null);
   await trace.locator("summary").focus();await page.keyboard.press("Enter");assert.notEqual(await trace.getAttribute("open"),null);await page.keyboard.press("Enter");assert.equal(await trace.getAttribute("open"),null);
   await page.evaluate(()=>window.scrollTo(0,0));
   await page.screenshot({path:"browser-evidence/rr-"+width+"-"+theme+".png",fullPage:true});
   // Deferred assessment: actual module setup, jump to PCB, never render feedback before submit.
   await page.evaluate(()=>go("topic"));
   await page.locator(".focus-advanced>summary").click();
   await page.locator("#topic-module").selectOption("04");
   await page.locator("#feedback-timing").selectOption("deferred");
   await page.locator('[data-action="start-topic"]').click();
   await page.evaluate(()=>{const i=store.active.ids.indexOf("LAB-PCB");if(i<0)throw Error("PCB record not in module exam");act("jump",{dataset:{index:String(i)}})});
   await page.locator(".vc-given").waitFor();
   assert.equal(await page.locator(".vc-solution").count(),0);
   assert.equal(await page.locator('[data-action="check"]').count(),0);
   await page.locator("[data-cell]").first().fill("2048");
   assert.equal(await page.locator(".vc-solution").count(),0);
   checks++;await context.close();
  }
  assert.deepEqual(issues,[]);console.log("Browser scenarios passed:",checks);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
