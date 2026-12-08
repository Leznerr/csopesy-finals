/* Standalone shell controls only. Never resets progress, signs in or reloads an exam. */
(function(){
'use strict';
const root=document.documentElement, standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const release=document.querySelector('meta[name="ace-release"]')?.content||'unknown';
const sidebarRelease=document.getElementById('sidebar-release');
if(sidebarRelease)sidebarRelease.textContent=release==='unknown'?'Version unknown':'v'+release;
let registration=null, deferred=null, ready=false, failed=false, pending=false, checking=false, updateMessage='';
const observedRegistrations=new WeakSet(),observedWorkers=new WeakSet();
function mode(){root.dataset.appMode=standalone()?'standalone':'browser';}
mode();matchMedia('(display-mode: standalone)').addEventListener?.('change',mode);
const button=document.createElement('button');
button.type='button';button.className='native-app-settings';button.textContent='App & offline';button.setAttribute('aria-haspopup','dialog');
document.querySelector('.rail-foot')?.append(button);
function status(){
 if(failed)return 'Offline setup unavailable. Online study still works.';
 if(pending)return 'Update downloaded, not installed yet. Save your work, fully close this app from your phone’s app switcher and close any ACE browser tabs, then reopen. Do not clear app data.';
 if(ready&&navigator.serviceWorker?.controller)return 'Ready for offline study on this device.';
 return 'Preparing offline study. Keep this page online until ready.';
}
function refresh(){const s=document.getElementById('native-offline-status');if(s)s.textContent=status();const u=document.getElementById('native-update-message');if(u)u.textContent=updateMessage;const b=document.querySelector('[data-native-update]');if(b){b.disabled=checking||!navigator.onLine;b.textContent=checking?'Checking…':'Check for update';}const n=document.getElementById('native-network-status');if(n)n.textContent=navigator.onLine?'Online':'Offline · local study only';const t=document.querySelector('meta[name=theme-color]');if(t)t.content=getComputedStyle(document.body).getPropertyValue('--bg').trim()||'#f6f7f5';}
button.addEventListener('click',()=>{
 if(document.getElementById('native-app-dialog'))return;
 const d=document.createElement('dialog');d.id='native-app-dialog';d.setAttribute('aria-labelledby','native-app-title');
 d.innerHTML='<div class="native-sheet-head"><h2 id="native-app-title">Your study app</h2><button type="button" data-native-close aria-label="Close app settings">Close</button></div><p class="native-app-mode"></p><section><h3>Home Screen</h3><p class="native-install-help"></p><button type="button" class="primary native-install" hidden>Install app</button></section><section><h3>Offline access</h3><p id="native-network-status"></p><p id="native-offline-status" role="status"></p><p>Study notes and take exams offline after setup. Sync requires internet.</p><details class="native-progress-info"><summary>Keep your study progress</summary><p>Safari and the installed app may store progress separately. Export a backup or sync before switching.</p></details><button type="button" data-native-update>Check for update</button><p id="native-update-message" role="status"></p></section><small id="native-release"></small>';
 d.querySelector('#native-release').textContent='Installed page version · '+(release==='unknown'?'Unknown':'v'+release);
 d.querySelector('.native-app-mode').textContent=standalone()?'Running as a Home Screen app.':'Running in your browser.';
 d.querySelector('.native-install-help').textContent=standalone()?'Open CSOPESY ACE from your Home Screen.':'In Safari, tap Share → Add to Home Screen. Then launch CSOPESY ACE from its icon.';
 const install=d.querySelector('.native-install');install.hidden=!deferred||standalone();
 install.addEventListener('click',async()=>{const event=deferred;if(!event)return;deferred=null;install.hidden=true;try{await event.prompt();}catch{}});
 d.querySelector('[data-native-close]').addEventListener('click',()=>d.close());
 d.querySelector('[data-native-update]').addEventListener('click',()=>checkForUpdate());
 d.addEventListener('close',()=>{d.remove();if(button.isConnected&&button.getClientRects().length)button.focus();},{once:true});
 document.body.append(d);d.showModal();refresh();void verify();
});
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();deferred=event;});
window.addEventListener('appinstalled',()=>{deferred=null;mode();refresh();});
window.addEventListener('online',()=>{refresh();void verify();});window.addEventListener('offline',refresh);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)void verify();});
new MutationObserver(refresh).observe(root,{attributes:true,attributeFilter:['data-theme']});
// Search results return the learner to the content rather than leaving the entire picker open.
document.addEventListener('click',event=>{
 if(!event.target.closest?.('[data-notes="jump"]'))return;
 if(!matchMedia('(max-width:780px)').matches)return;
 const picker=document.querySelector('.reading-picker');if(picker)picker.open=false;
 const title=document.getElementById('ln-title');if(title){title.focus({preventScroll:true});title.scrollIntoView({block:'start',behavior:'instant'});}
});
const supported='serviceWorker' in navigator&&isSecureContext;
function observeWorker(worker){
 if(!worker||observedWorkers.has(worker))return;
 observedWorkers.add(worker);
 worker.addEventListener('statechange',()=>{
  if(worker.state==='redundant'&&!navigator.serviceWorker.controller){failed=true;refresh();}
  void verify();
 });
}
function observeRegistration(r){
 if(!r)return;
 if(!observedRegistrations.has(r)){
  observedRegistrations.add(r);
  r.addEventListener('updatefound',()=>{observeWorker(r.installing);void verify();});
 }
 observeWorker(r.installing);observeWorker(r.waiting);
}
async function verify(){
 if(!supported)return null;
 try{
  // Some WebKit registration wrappers do not reflect updates made through a different wrapper.
  // Query the current registration instead of relying on the object retained at startup.
  const current=await navigator.serviceWorker.getRegistration();
  if(current){registration=current;observeRegistration(current);}
  pending=!!current?.waiting;
  ready=!!navigator.serviceWorker.controller&&!!(await caches.match(new URL('index.html',location.href).href));
  if(ready)failed=false;
  if(pending)updateMessage='';
  refresh();return current;
 }catch{refresh();return null;}
}
async function checkForUpdate(){
 if(checking)return;
 if(!supported||!navigator.onLine){updateMessage='Connect to the internet to check for updates.';refresh();return;}
 checking=true;updateMessage='';refresh();
 try{
  const current=await verify();
  if(!current)throw Error('No active registration');
  if(!current.waiting)await current.update();
  // Re-read registration during installation. This also covers browsers that dispatch
  // updatefound/statechange on a different registration wrapper.
  for(let i=0;i<60;i++){
   const latest=await verify();
   if(pending)break;
   if(i>=3&&!latest?.installing)break;
   await new Promise(resolve=>setTimeout(resolve,500));
  }
  if(!pending)updateMessage=registration?.installing?'Update is downloading. Keep studying.':'No update is waiting to install. This page is running '+(release==='unknown'?'an unversioned release':'v'+release)+'.';
 }catch{updateMessage='Could not check for updates. Try again when online.';}
 finally{checking=false;refresh();}
}
if(supported){
 window.addEventListener('load',async()=>{try{
  registration=await navigator.serviceWorker.getRegistration();
  if(!registration)registration=await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'});
  observeRegistration(registration);
  navigator.serviceWorker.addEventListener('controllerchange',()=>void verify());
  await navigator.serviceWorker.ready;await verify();
 }catch{failed=!navigator.serviceWorker.controller;await verify();}});
 // Refresh status only while settings are visible; never reload or activate a waiting worker.
 setInterval(()=>{if(document.getElementById('native-app-dialog')&&!checking)void verify();},2000);
}else failed=true;
window.ACENativeApp={status,standalone,checkForUpdate,release};
refresh();
})();
