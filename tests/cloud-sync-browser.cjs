/* Isolated synthetic auth and data API; never sends real mail or touches production records. */
const assert=require('node:assert/strict'),{chromium,webkit,devices}=require('playwright');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const base='http://127.0.0.1:8768/',uid='isolated-test-user';
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'};
async function startMock(handler){
 const server=http.createServer(async(req,res)=>{
  try{
   const pathname=new URL(req.url,base).pathname;
   if(pathname==='/__mock_cloud'&&req.method==='POST'){
    let raw='';for await(const chunk of req)raw+=chunk;
    const result=await handler(JSON.parse(raw));
    res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(result));return;
   }
   // Keep the SDK mock on the same origin, including when the cached app reloads.
   // Only the import specifier is substituted; the application auth/sync logic is unchanged.
   if(pathname==='/__mock_sdk.js'){res.writeHead(200,{'Content-Type':'text/javascript','Cache-Control':'no-store'});res.end(moduleSource);return;}
   if(pathname==='/progress.js'){
    const original=fs.readFileSync('progress.js','utf8');
    const sdk='https://esm.sh/@supabase/supabase-js@2.49.4';
    assert.ok(original.includes(sdk),'expected SDK import');
    res.writeHead(200,{'Content-Type':'text/javascript','Cache-Control':'no-store'});
    res.end(original.replace(sdk,'./__mock_sdk.js'));return;
   }
   const file=path.resolve(process.cwd(),'.'+(pathname==='/'?'/index.html':pathname));
   if(!file.startsWith(process.cwd()+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return;}
   res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});fs.createReadStream(file).pipe(res);
  }catch(e){console.error('MOCK_SERVER_FAILURE '+e.message);res.writeHead(500);res.end();}
 });
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(8768,'127.0.0.1',resolve);});return server;
}
const moduleSource=`
export function createClient(){
 let callback,session=localStorage.getItem('__test_session')?{user:{id:'isolated-test-user',email:'test@example.invalid'}}:null;
 console.log('MOCK_SDK_INIT '+JSON.stringify({session:!!session,origin:location.origin}));
 async function call(body){const r=await fetch('/__mock_cloud',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});return r.json();}
 return {auth:{
 onAuthStateChange(fn){callback=fn;setTimeout(()=>{console.log('MOCK_AUTH_INITIAL '+!!session);fn('INITIAL_SESSION',session);},0);},
 async signInWithOtp(payload){return call({op:'send',payload});},
 async verifyOtp(payload){const result=await call({op:'verify',payload});if(!result.error){localStorage.setItem('__test_session','yes');if(localStorage.getItem('__test_session')!=='yes')throw Error('Mock session write failed');console.log('MOCK_SESSION_STORED');session={user:{id:'isolated-test-user',email:'test@example.invalid'}};callback('SIGNED_IN',session);}return result;},
 async signOut(){localStorage.removeItem('__test_session');session=null;callback('SIGNED_OUT',null);}
 },from(){let op='get',values=null,filters={};const q={select(){return q;},eq(key,v){filters[key]=v;return q;},insert(v){op='insert';values=v;return q;},update(v){op='update';values=v;return q;},maybeSingle(){return call({op,values,filters});}};return q;}};
}
`;
(async()=>{
 for(const profile of [{name:'chromium',engine:chromium,options:{viewport:{width:1440,height:900}}},{name:'webkit-mobile',engine:webkit,options:devices['iPhone 13']}]){
  const browser=await profile.engine.launch();let row=null,sends=0,verifies=0,forceRate=true;
  const contexts=[];
  const server=await startMock(async body=>{
    let data=null,error=null;
    if(body.op==='send'){sends++;await new Promise(r=>setTimeout(r,250));if(forceRate){error={status:429,code:'over_email_send_rate_limit'};forceRate=false;}}
    else if(body.op==='verify'){verifies++;assert.equal(body.payload.token,'123456');assert.equal(body.payload.type,'email');}
    else if(body.op==='get'){assert.equal(body.filters.user_id,uid);data=row;}
    else if(body.op==='insert'){assert.equal(body.values.user_id,uid);if(row)error={code:'23505'};else data=row={revision:1,payload:body.values.payload};}
    else if(body.op==='update'){assert.equal(body.filters.user_id,uid);if(row?.revision===body.filters.revision)data=row={revision:body.values.revision,payload:body.values.payload};}
    else throw Error('Unexpected operation '+body.op);
    return {data,error};
   });
  async function device(){
   const ctx=await browser.newContext(profile.options);contexts.push(ctx);
   await ctx.route('**/*',r=>{
    const url=r.request().url();
    if(url.startsWith(base))return r.continue();
    return r.abort();
   });
   const p=await ctx.newPage();p.on('console',m=>{if(/^MOCK_|^ACE sync:/.test(m.text()))console.log(profile.name+' '+m.text());});p.on('pageerror',e=>console.error('MOCK_PAGE_ERROR '+profile.name+' '+e.message));await p.goto(base);await p.waitForFunction(()=>ACEProgress.statusText().includes('sign in to sync'));
   return p;
  }
  const open=async p=>{if(profile.name==='webkit-mobile'&&!await p.locator('[data-cloud-sync]').isVisible())await p.locator('#menu-toggle').tap();await p.locator('[data-cloud-sync]').click();await p.locator('#cloud-dialog').waitFor();};
  async function signIn(p,{rate=false}={}){
   await open(p);await p.getByRole('textbox',{name:'Email address'}).fill('test@example.invalid');
   if(rate){
    const send=p.locator('#cloud-send');assert.ok(await send.isEnabled(),'send control initially enabled');
    await send.evaluate(b=>{b.click();b.click();b.click();});
    try{await p.waitForFunction(()=>ACEProgress.statusText().includes('Email limit reached'));}
    catch(e){console.error('MOCK_RATE_DIAGNOSTIC '+JSON.stringify({profile:profile.name,sends,status:await p.evaluate(()=>ACEProgress.statusText()),online:await p.evaluate(()=>navigator.onLine),disabled:await send.isDisabled(),text:await send.innerText()}));throw e;}
    assert.equal(sends,1);assert.ok(await send.isDisabled());
   }
   await p.getByText('Sign in with an email code',{exact:true}).click();await p.getByRole('textbox',{name:'One-time code'}).fill('123456');await p.locator('#cloud-verify').click();
   try{await p.waitForFunction(()=>ACEProgress.statusText().includes('Synced across devices'));}
   catch(error){console.error('CLOUD_SIGN_IN_DIAGNOSTIC '+JSON.stringify({profile:profile.name,sends,verifies,revision:row?.revision??null,status:await p.evaluate(()=>ACEProgress.statusText()),mockSession:await p.evaluate(()=>localStorage.getItem('__test_session')==='yes'),local:await p.evaluate(()=>ACEProgress.capture()),dialog:await p.locator('#cloud-dialog-status').textContent().catch(()=>null)}));throw error;}
   if(await p.locator('#cloud-dialog[open]').count())await p.locator('#cloud-close').click();
  }
  try{
   const a=await device();await signIn(a,{rate:true});
   await a.evaluate(()=>go('lessons'));const topicId=await a.evaluate(()=>ACENotes.current().id);
   await a.locator('[data-notes=complete]').click();
   assert.equal(await a.evaluate(()=>ACENotes.readCount()),1);
   await a.evaluate(()=>{if(!ACEProgress.write('csopesy-reading-v1',JSON.stringify({density:'comfortable',font:'inter',emphasis:true})))throw Error('reading save failed');});
   await a.waitForFunction(()=>ACEProgress.statusText().includes('Synced across devices'));
   assert.equal(row.payload.data['ace-notes-reading-v1'].seen[topicId],true);
   assert.equal(row.payload.data['csopesy-reading-v1'].density,'comfortable');
   const b=await device();await signIn(b);
   assert.equal(await b.evaluate(id=>ACEProgress.capture().data['ace-notes-reading-v1'].seen[id],topicId),true);
   assert.equal(await b.evaluate(()=>ACEProgress.capture().data['csopesy-reading-v1'].density),'comfortable');
   assert.equal(await b.evaluate(()=>ACENotes.readCount()),1);
   assert.equal(await b.evaluate(()=>document.documentElement.dataset.reading),'comfortable');
   assert.equal(verifies,2);
   // Verify the restored device stays signed in across an explicit additional reload.
   await b.reload({waitUntil:'domcontentloaded'});await b.waitForFunction(()=>window.ACEProgress?.statusText().includes('Synced across devices'));
   assert.equal(await b.evaluate(()=>localStorage.getItem('__test_session')),'yes');
   assert.equal(await b.evaluate(()=>ACENotes.readCount()),1);
   console.log('MOCK_CLOUD_SYNC_PASS '+profile.name);
  }finally{for(const c of contexts)await c.close();await browser.close();await new Promise((resolve,reject)=>{server.close(e=>e?reject(e):resolve());server.closeAllConnections();});}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
