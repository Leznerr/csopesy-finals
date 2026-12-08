/* Complete local backups and revision-checked, opt-in cloud progress. */
(function(root){
"use strict";
const KEYS=["csopesy-ace-phase23-v1","csopesy-academy-v1","csopesy-academy-drafts-v2","csopesy-keys-enabled-v1","ace-notes-reading-v1","csopesy-reading-v1"];
const NOTES=KEYS[4],READING=KEYS[5],ADDITIONAL=[NOTES,READING];
const MAIN=KEYS[0], MIRROR=MAIN+"-last-good", META="csopesy-cloud-base-v1", RECOVERY="csopesy-progress-recovery-v1", JOURNAL="csopesy-progress-restore-v1";
const obj=x=>!!x&&typeof x==="object"&&!Array.isArray(x);
const canonical=x=>JSON.stringify(x,(_,v)=>obj(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
const meaningful=p=>{const d=p.data,m=d[MAIN]||{},a=d[KEYS[1]]||{},s=d[KEYS[2]]||{};return !!(m.active||m.drafts?.length||m.history?.length||Object.keys(m.problemNotes||{}).length||Object.keys(m.problemSeen||{}).length||m.ace?.events?.length||Object.keys(a).length||Object.entries(s).some(([k,v])=>k!=="lastTopic"&&(v.mode==="practice"||v.step>0||Object.keys(v.answers||{}).length||v.attemptSeed!==1||canonical(v.config)!==canonical(v.draft)))||Object.keys(s).filter(k=>k!=="lastTopic").length>1||s.lastTopic&&!["metrics","pcb64"].includes(s.lastTopic)||m.theme==="dark"||d[KEYS[3]]==="off"||Object.keys(d[NOTES]?.seen||{}).length||Object.keys(d[NOTES]?.last||{}).length||d[READING]&&(d[READING].density!=="balanced"||d[READING].font!=="inter"||d[READING].emphasis!==true));};
function decide(local,remote,base,uid,localHash,remoteHash){
 if(base&&base.uid!==uid)return "conflict";
 if(!remote)return base&&base.revision?"conflict":"create";
 if(localHash===remoteHash)return "equal";
 if(!base)return meaningful(local)?"conflict":"pull";
 const localChanged=localHash!==base.hash,remoteChanged=remoteHash!==base.hash;
 if(localChanged&&remoteChanged)return "conflict";
 if(localChanged)return "push";
 if(remoteChanged)return "pull";
 return "conflict";
}
function normalize(p,validateMain){
 if(!obj(p)||p.format!==1||!obj(p.data)||Object.keys(p.data).some(k=>!KEYS.includes(k))||!obj(p.data[MAIN])||!validateMain(p.data[MAIN]))throw Error("Invalid or incompatible exam backup.");
 const marks=p.data[KEYS[1]],drafts=p.data[KEYS[2]],keys=p.data[KEYS[3]];
 if(marks!==undefined&&(!obj(marks)||Object.values(marks).some(v=>!obj(v)||!Number.isInteger(v.attempts)||v.attempts<0||!Number.isInteger(v.perfect)||v.perfect<0||v.perfect>v.attempts)))throw Error("Invalid Academy mastery backup.");
 if(drafts!==undefined&&(!obj(drafts)||Object.entries(drafts).some(([k,v])=>k==="lastTopic"?typeof v!=="string":!obj(v)||!["learn","practice"].includes(v.mode)||!Number.isInteger(v.attemptSeed)||!obj(v.config)||!obj(v.answers)||v.mode==="practice"&&(!obj(v.exercise)||!Array.isArray(v.exercise.answers)))))throw Error("Invalid Academy session backup.");
 const notes=p.data[NOTES],reading=p.data[READING];
 if(notes!==undefined&&(!obj(notes)||!obj(notes.seen)||!obj(notes.last)||Object.values(notes.seen).some(v=>v!==true)||Object.values(notes.last).some(v=>typeof v!=="string")||!(notes.module===null||typeof notes.module==="string")))throw Error("Invalid lecture reading backup.");
 if(reading!==undefined&&(!obj(reading)||!["compact","balanced","comfortable"].includes(reading.density)||!["inter","atkinson","system"].includes(reading.font)||typeof reading.emphasis!=="boolean"))throw Error("Invalid reading preferences.");
 if(keys!==undefined&&!["on","off"].includes(keys))throw Error("Invalid keyboard preference.");
 return p;
}
function authFailure(e){
 const code=e?.code||"",status=Number(e?.status);
 if(code==="over_email_send_rate_limit"||status===429)return "Email limit reached. Do not resend repeatedly. Try after the provider limit resets; existing progress remains on this device.";
 if(code==="otp_expired"||code==="otp_disabled")return "The code or link is expired or unavailable. Use the latest email or request a new one when allowed.";
 if(code==="email_address_not_authorized")return "This email is not authorized by the mail provider. Contact the app administrator.";
 if(code==="invalid_credentials"||code==="validation_failed")return "Check your email and sign-in code.";
 return "Unable to complete sign-in. Check your connection and try again later. Local progress is kept.";
}
const validAuthCode=value=>/^[0-9]{6,10}$/.test(String(value).trim());
const pure={decide,normalize,canonical,meaningful,authFailure,validAuthCode,KEYS};
if(typeof module!=="undefined"&&module.exports){module.exports=pure;return;}
let ls;try{ls=root.localStorage;}catch{}const observed={},volatile={};let authBusy=false,verifyBusy=false,authEmail="",authCode="",sendUntil=0,cooldownTimer=null;try{sendUntil=Number(root.sessionStorage.getItem("ace-auth-send-until"))||0;}catch{}let hooks=null,failed=false,stale=false,mirrorFailed=false,client=null,user=null,busy=false,queued=false,timer=null,conflict=null,message="Saved on this device",connected=false,meta=null;
function read(k){try{return ls.getItem(k);}catch{return null;}}
function parse(raw){try{return JSON.parse(raw);}catch{return null;}}
function rawValue(k,v){return k===KEYS[3]?v:JSON.stringify(v);}
function readValue(k){const raw=Object.hasOwn(volatile,k)?volatile[k]:observed[k];return k===KEYS[3]?raw:parse(raw);}
function paint(){const x=document.getElementById("cloud-sync-state");if(x)x.textContent=message;const h=document.getElementById("cloud-sync-inline");if(h)h.textContent=message;const y=document.getElementById("storage");if(y&&stale)y.textContent="Another tab changed progress — export this tab before reloading";const z=document.getElementById("cloud-dialog-status");if(z)z.textContent=message;}
function status(m){message=m;paint();}
function recoverInterrupted(){const raw=read(JOURNAL);if(!raw)return;try{const j=JSON.parse(raw);for(const k of KEYS){if(j.previous[k]===null)ls.removeItem(k);else ls.setItem(k,j.previous[k]);}if(j.mirror===null)ls.removeItem(MIRROR);else ls.setItem(MIRROR,j.mirror);if(Object.hasOwn(j,"meta")){if(j.meta===null)ls.removeItem(META);else ls.setItem(META,j.meta);}ls.removeItem(JOURNAL);}catch{failed=true;status("Recovery interrupted — export progress before continuing.");}}
recoverInterrupted();
for(const k of KEYS)observed[k]=read(k);
function readMain(validate){const a=parse(read(MAIN));if(a&&validate(a))return a;const b=parse(read(MIRROR));if(b&&validate(b)){try{const raw=read(MAIN);if(raw)ls.setItem(MAIN+"-recovery",raw);ls.setItem(MAIN,JSON.stringify(b));observed[MAIN]=read(MAIN);}catch{failed=true;}return b;}return null;}
function assertCurrent(){if(stale||KEYS.some(k=>read(k)!==observed[k])){stale=true;status("Progress changed in another tab. Export this tab before reloading.");throw Error("Concurrent local write");}}
function write(k,raw){
 if(!KEYS.includes(k))throw Error("Unknown progress key");
 volatile[k]=raw;
 try{
  assertCurrent();
  ls.setItem(k,raw);observed[k]=raw;delete volatile[k];
  if(k===MAIN){try{ls.setItem(MIRROR,raw);mirrorFailed=false;}catch{mirrorFailed=true;}}
  if(!stale&&Object.keys(volatile).length===0)failed=false;
  if(mirrorFailed)status("Saved locally; recovery copy unavailable (storage full).");
  else if(!stale&&!failed)status(connected?"Saved locally · sync pending":root.ACE_CLOUD_CONFIG?.url?"Saved locally · sign in to sync":"Local only · cloud not configured");
  schedule();return true;
 }catch{failed=true;status(stale?"Another tab changed progress. Export this tab before reloading.":"Local save failed. Export your progress now.");return false;}
}
function capture(){
 const data={};for(const k of KEYS){const v=readValue(k);if(v!==null&&v!==undefined)data[k]=v;}
 if(hooks)data[MAIN]=hooks.getMain();return JSON.parse(JSON.stringify({format:1,data}));
}
function download(p,name="csopesy-complete-progress.json"){const a=document.createElement("a"),url=URL.createObjectURL(new Blob([JSON.stringify(p,null,2)],{type:"application/json"}));a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function exportAll(){download(capture());}
function stashRecovery(p){const raw=JSON.stringify(p);if(read(RECOVERY)===raw)return;const key=read(RECOVERY)?RECOVERY+"-"+Date.now()+"-"+Math.random().toString(36).slice(2,7):RECOVERY;ls.setItem(key,raw);}
function recoveryKeys(){try{return Object.keys(ls).filter(k=>k===RECOVERY||k.startsWith(RECOVERY+"-")).sort().reverse();}catch{return [];}}
function apply(p,baseRecord,protect=true){
 normalize(p,hooks.validate);assertCurrent();const previous=Object.fromEntries(KEYS.map(k=>[k,read(k)]));const mirror=read(MIRROR);
 // Preserve both branches before any destructive replacement. Refuse if disk is full.
 const old=capture();if(protect)stashRecovery(old);ls.setItem(JOURNAL,JSON.stringify({previous,mirror,meta:read(META)}));
 try{
  for(const k of KEYS){if(Object.hasOwn(p.data,k))ls.setItem(k,rawValue(k,p.data[k]));else if(!ADDITIONAL.includes(k))ls.removeItem(k); /* preserve newer local fields when importing older backups */}
  ls.setItem(MIRROR,JSON.stringify(p.data[MAIN]));
  if(baseRecord)ls.setItem(META,JSON.stringify(baseRecord));else ls.removeItem(META);
  ls.removeItem(JOURNAL);
 }catch(e){recoverInterrupted();throw e;}
 location.reload();
}
function importAll(p){if(p?.format!==1){if(!hooks.validate(p))return false;const existing=capture();existing.data[MAIN]=p;p=existing;}normalize(p,hooks.validate);if(confirm("Replace this device's progress with the backup? The current copy will be preserved in recovery."))apply(p,null);return true;}
async function digest(p){const bytes=new TextEncoder().encode(canonical(p));const h=await crypto.subtle.digest("SHA-256",bytes);return Array.from(new Uint8Array(h),n=>n.toString(16).padStart(2,"0")).join("");}
function remember(uid,row,hash){const next={uid,revision:Number(row.revision),hash};ls.setItem(META,JSON.stringify(next));meta=next;}
function schedule(delay=450){if(!client||!user)return;clearTimeout(timer);timer=setTimeout(sync,delay);}
async function getRemote(){const {data,error}=await client.from("ace_progress").select("revision,payload,updated_at").eq("user_id",user.id).maybeSingle();if(error)throw error;if(data)normalize(data.payload,hooks.validate);return data;}
async function put(p,row){let q=client.from("ace_progress");if(row)q=q.update({payload:p,revision:Number(row.revision)+1,updated_at:new Date().toISOString()}).eq("user_id",user.id).eq("revision",row.revision);else q=q.insert({user_id:user.id,payload:p,revision:1});const {data,error}=await q.select("revision,payload").maybeSingle();if(error){if(error.code==="23505")return null;throw error;}return data;}
async function sync(){
 if(!client||!user)return;
 if(busy){queued=true;return;} if(stale||failed){status("Local storage issue — export before syncing");return;}
 if(!navigator.onLine){status("Offline · progress saved on this device");return;}
 busy=true;queued=false;const uid=user.id;status("Syncing…");
 try{
  const remote=await getRemote();if(user?.id!==uid)return;
  const local=capture();normalize(local,hooks.validate);
  const localHash=await digest(local),remoteHash=remote?await digest(remote.payload):null;if(user?.id!==uid)return;assertCurrent();const plan=decide(local,remote,meta,uid,localHash,remoteHash);
  if(plan==="conflict"){conflict={remote,uid};status("Different progress on devices — choose which copy to keep");renderDialog();return;}
  if(plan==="pull"){
   // Re-read immediately to avoid replacing an answer typed while the GET was in flight.
   if(canonical(capture())!==canonical(local)){queued=true;return;}
   if(document.body.dataset.view==="exam"){status("Cloud update available · finish or leave this exam before syncing");return;}
   const baseRecord={uid,revision:Number(remote.revision),hash:remoteHash};
   apply(remote.payload,baseRecord,false);return;
  }
  if(plan==="equal"){remember(uid,remote,localHash);conflict=null;status("Synced across devices");return;}
  const written=await put(local,remote);if(user?.id!==uid)return;
  if(!written){queued=true;status("Progress changed elsewhere — checking again");return;}
  remember(uid,written,localHash);conflict=null;status("Synced across devices");
  if(canonical(capture())!==canonical(local))queued=true;
 }catch(e){status("Not synced · local progress kept. Retry when connected.");console.warn("ACE sync:",e?.message||"request failed");}
 finally{busy=false;if(queued)schedule(100);}
}
async function resolveConflict(useCloud){
 if(!conflict||busy||!user||conflict.uid!==user.id)return;
 if(!confirm(useCloud?"Use cloud progress on this device? Your local copy will be kept in recovery.":"Replace cloud progress with this device's copy? A copy of the cloud version will be saved in recovery."))return;
 const uid=user.id,old=conflict.remote;busy=true;try{
  const row=await getRemote();if(user?.id!==uid)return;assertCurrent();
  if(Number(row?.revision||0)!==Number(old?.revision||0)){conflict={remote:row,uid:user.id};status("Cloud changed again. Review your choice.");return;}
  if(useCloud){if(!row)throw Error("No cloud copy");const hash=await digest(row.payload);if(user?.id!==uid)return;apply(row.payload,{uid,revision:Number(row.revision),hash});return;}
  if(row)stashRecovery(row.payload);
  const local=capture(),hash=await digest(local);normalize(local,hooks.validate);if(user?.id!==uid)return;assertCurrent();const written=await put(local,row);if(user?.id!==uid)return;if(!written){conflict={remote:await getRemote(),uid};status("Cloud changed again. Review your choice.");return;}
  remember(uid,written,hash);conflict=null;status("Synced across devices");if(canonical(capture())!==canonical(local))queued=true;
 }catch(e){status("Conflict not resolved · both copies retained where available.");}
 finally{busy=false;renderDialog();if(queued)schedule(100);}
}
function cooldown(ms){sendUntil=Date.now()+ms;try{root.sessionStorage.setItem("ace-auth-send-until",String(sendUntil));}catch{}}
function paintAuth(){
 const b=document.getElementById("cloud-send"),v=document.getElementById("cloud-verify");
 const left=Math.max(0,Math.ceil((sendUntil-Date.now())/1000));
 if(b){b.disabled=authBusy||left>0||!navigator.onLine;b.textContent=authBusy?"Sending…":left>0?"Resend in "+left+"s":"Email me a sign-in link or code";}
 if(v){v.disabled=verifyBusy||!navigator.onLine;v.textContent=verifyBusy?"Verifying…":"Verify sign-in code";}
 if(left>0&&b){clearTimeout(cooldownTimer);cooldownTimer=setTimeout(paintAuth,1000);}
}
function renderDialog(){
 const d=document.getElementById("cloud-dialog");if(!d)return;
 const e=d.querySelector("#cloud-auth");e.replaceChildren();
 const add=(tag,t)=>{const x=document.createElement(tag);x.textContent=t;e.append(x);return x;};
 const btn=(t,fn)=>{const b=add("button",t);b.type="button";b.addEventListener("click",fn);return b;};
 if(!client){add("p","Cloud sync is not configured yet. Local saving and full backup remain available.");}
 else if(!user){
  add("p","Sign in with the same email on each device.");
  const input=document.createElement("input");input.type="email";input.required=true;input.autocomplete="email";input.placeholder="Email address";input.setAttribute("aria-label","Email address");input.value=authEmail;input.addEventListener("input",()=>{authEmail=input.value;});e.append(input);
  const send=btn("Email me a sign-in link or code",async()=>{
   if(authBusy||Date.now()<sendUntil||!navigator.onLine||!input.reportValidity())return;
   authEmail=input.value.trim();authBusy=true;cooldown(60000);paintAuth();
   try{const {error}=await client.auth.signInWithOtp({email:authEmail,options:{emailRedirectTo:location.origin+location.pathname}});if(error)throw error;status("Check your latest email. If it contains a code, enter it here to sign in directly in this app.");}
   catch(error){if(error?.code==="over_email_send_rate_limit"||Number(error?.status)===429)cooldown(60000);status(authFailure(error));}
   finally{authBusy=false;paintAuth();}
  });send.id="cloud-send";
  const details=add("details","");const summary=document.createElement("summary");summary.textContent="Sign in with an email code";details.append(summary);
  const help=document.createElement("p");help.textContent="If your email contains a one-time code, enter it here. This avoids switching to Safari when using the Home Screen app.";details.append(help);
  const code=document.createElement("input");code.type="text";code.inputMode="numeric";code.autocomplete="one-time-code";code.maxLength=10;code.placeholder="One-time code";code.setAttribute("aria-label","One-time code");code.value=authCode;code.addEventListener("input",()=>{authCode=code.value;});details.append(code);
  const verify=document.createElement("button");verify.type="button";verify.id="cloud-verify";verify.textContent="Verify sign-in code";details.append(verify);
  verify.addEventListener("click",async()=>{
   if(verifyBusy||!navigator.onLine||!input.reportValidity()||!validAuthCode(code.value)){if(!verifyBusy)status("Enter your email and the numeric code from your latest email.");return;}
   verifyBusy=true;paintAuth();
   try{const {error}=await client.auth.verifyOtp({email:input.value.trim(),token:code.value.trim(),type:"email"});if(error)throw error;authCode="";}
   catch(error){status(authFailure(error));}finally{verifyBusy=false;paintAuth();}
  });paintAuth();
 }else{
  add("p","Signed in: "+(user.email||"Account"));btn("Sync now",()=>schedule(0));
  btn("Sign out",async()=>{if(!confirm("Sign out of cloud sync? Progress stays on this device."))return;await client.auth.signOut();});
  if(conflict){add("p","Both copies have changes. Choose deliberately; neither is silently overwritten.");if(conflict.remote)btn("Use cloud copy",()=>resolveConflict(true));btn("Use this device",()=>resolveConflict(false));if(conflict.remote)btn("Download cloud copy",()=>download(conflict.remote.payload,"csopesy-cloud-backup.json"));}
 }
 btn("Export complete backup",exportAll);
 const recoveries=recoveryKeys();if(recoveries.length)btn("Export recovery copies ("+recoveries.length+")",()=>{for(const [i,k] of recoveries.entries()){const p=parse(read(k));if(p)download(p,"csopesy-recovery-"+(i+1)+".json");}});
 btn("Protect local storage",async()=>{try{const granted=await navigator.storage?.persist?.();status(granted?"Browser granted persistent storage":"Browser did not grant persistent storage. Keep a backup.");}catch{status("Persistent storage is unavailable on this browser.");}});
 paint();
}
function dialog(){
 let d=document.getElementById("cloud-dialog");if(!d){d=document.createElement("dialog");d.id="cloud-dialog";d.setAttribute("aria-labelledby","cloud-dialog-title");d.innerHTML='<h2 id="cloud-dialog-title">Progress & sync</h2><p id="cloud-dialog-status" role="status"></p><div id="cloud-auth"></div><div class="actions"><button type="button" id="cloud-close">Close</button></div>';document.body.append(d);d.querySelector("#cloud-close").addEventListener("click",()=>d.close());}
 renderDialog();d.showModal();
}
async function init(h){
 hooks=h;document.addEventListener("click",e=>{if(e.target.closest("[data-cloud-sync]"))dialog();});
 window.addEventListener("online",()=>{paintAuth();schedule(0);});window.addEventListener("offline",paintAuth);window.addEventListener("focus",()=>schedule(0));
 document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")schedule(0);else if(user)schedule(0);});
 window.addEventListener("storage",e=>{if(KEYS.includes(e.key)&&e.newValue!==observed[e.key]){stale=true;status("Progress changed in another tab. Reload before studying; export first if you have unsaved work.");}});
 const cfg=root.ACE_CLOUD_CONFIG;if(!cfg?.url||!cfg?.key){if(!failed&&!stale&&!mirrorFailed)status("Local only · cloud not configured");else paint();return;}
 try{
  if(!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(cfg.url)||typeof cfg.key!=="string"||!cfg.key.startsWith("sb_publishable_"))throw Error("Expected Supabase public URL and publishable key");
  const {createClient}=await import("https://esm.sh/@supabase/supabase-js@2.49.4");
  client=createClient(cfg.url,cfg.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
  meta=parse(read(META));if(!meta||typeof meta.uid!=="string"||!Number.isSafeInteger(meta.revision)||typeof meta.hash!=="string")meta=null;
  client.auth.onAuthStateChange((event,session)=>{user=session?.user||null;connected=!!user;conflict=null;status(user?"Checking cloud progress…":"Local only · sign in to sync");setTimeout(()=>{renderDialog();if(user)schedule(0);},0);});
  setInterval(()=>{if(document.visibilityState==="visible")schedule(0);},20000);
 }catch(e){status("Cloud sync unavailable · local progress kept");}
}
root.ACEProgress={readMain,write,capture,exportAll,importAll,init,schedule,paint,statusText:()=>message};
})(typeof globalThis!=="undefined"?globalThis:this);
