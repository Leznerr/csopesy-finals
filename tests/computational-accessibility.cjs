const assert=require("node:assert/strict"), fs=require("node:fs"),{chromium}=require("playwright");
(async()=>{
 const browser=await chromium.launch({headless:true});
 let cases=0;const violations=[],fonts=[],errors=[];
 try{
 for(const theme of ["light","dark"]){
  const ctx=await browser.newContext({viewport:{width:1440,height:900}});
  await ctx.route("**/*",route=>route.request().url().startsWith("http://127.0.0.1:8765/")?route.continue():route.abort());
  const page=await ctx.newPage();page.on("pageerror",e=>errors.push(e.message));
  await page.goto("http://127.0.0.1:8765/",{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>typeof ACEVisual==="object");
  await page.evaluate(t=>{store.theme=t;save();go("lab")},theme);
  await page.locator(".worksheet-library summary").click();
  await page.locator('button[data-action="single"][data-id="LAB-PCB"]').click();
  for(const font of ["ACE Inter","ACE Atkinson","ACE Plex Mono"]){
   const ok=await page.evaluate(async f=>{const loaded=await document.fonts.load('16px "'+f+'"',"0123456789ABCDEF");return loaded.length>0&&loaded.every(x=>x.status==="loaded")},font);assert.ok(ok,font+" did not load");fonts.push(theme+" "+font);
  }
  for(const w of [1440,720,390,320]){
   await page.setViewportSize({width:w,height:900});
   assert.equal(await page.locator(".vc-solution").count(),0);
   const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);assert.ok(overflow<=2,"Question reflow "+theme+" "+w+": "+overflow);
   cases++;
  }
  await page.setViewportSize({width:390,height:900});
  for(let i=0;i<4;i++)await page.locator('[data-cell="'+i+'"]').fill(["2048","4660","4096","8192"][i]);
  await page.locator('[data-action="check"]').click();
  await page.locator(".vc-solution").waitFor();
  await page.addScriptTag({path:require.resolve("axe-core/axe.min.js")});
  const audit=await page.evaluate(async()=>await axe.run({include:[[".vc-given"],[".vc-solution"]]}, {runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21a","wcag21aa"]}}));
  violations.push(...audit.violations.map(v=>({theme,id:v.id,impact:v.impact,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))})));
  for(const w of [1440,720,390,320]){
   await page.setViewportSize({width:w,height:900});
   const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);assert.ok(overflow<=2,"Solution reflow "+theme+" "+w+": "+overflow);
   cases++;
  }
  // WCAG text-spacing stress applied to the actual computational workspaces.
  const spacing=await page.addStyleTag({content:".vc-given *, .vc-solution *{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}.vc-given p,.vc-solution p{margin-bottom:2em!important}"});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=2),"Text spacing overflow "+theme);
  assert.ok(await page.locator(".vc-final").last().isVisible());cases++;
  await page.screenshot({path:"browser-evidence/spacing-320-"+theme+".png",fullPage:true});
  await spacing.evaluate(el=>el.remove());
  await page.setViewportSize({width:720,height:900});
  const size=await page.addStyleTag({content:"html:root{font-size:32px!important}"});
  // Scoped text enlargement, rather than claiming to reproduce browser chrome zoom.
  const widths=await page.locator(".vc-given,.vc-solution").evaluateAll(els=>els.map(e=>({width:e.clientWidth,scroll:e.scrollWidth})));
  assert.ok(widths.every(x=>x.scroll-x.width<=2),"200% root text overflow "+JSON.stringify(widths));cases++;
  await page.screenshot({path:"browser-evidence/text200-720-"+theme+".png",fullPage:true});
  await size.evaluate(el=>el.remove());await ctx.close();
 }
 fs.writeFileSync("browser-evidence/accessibility.json",JSON.stringify({cases,fonts,violations,errors},null,2));
 assert.deepEqual(errors,[]);assert.deepEqual(violations,[]);console.log("Accessibility/reflow scenarios passed:",cases,"Font loads:",fonts.length);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
