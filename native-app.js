/* Standalone shell controls only. Never resets progress, signs in or reloads an exam. */
(function(){
'use strict';
const root=document.documentElement, standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
let registration=null, deferred=null, ready=false, failed=false;
function mode(){root.dataset.appMode=standalone()?'standalone':'browser';}
mode();matchMedia('(display-mode: standalone)').addEventListener?.('change',mode);
const button=document.createElement('button');
button.type='button';button.className='native-app-settings';button.textContent='App & offline';button.setAttribute('aria-haspopup','dialog');
document.querySelector('.rail-foot')?.append(button);
function status(){
 if(failed)return 'Offline setup unavailable. Online study still works.';
 if(registration?.waiting)return 'Update downloaded. Save your work, then close all app and browser windows before reopening.';
 if(ready&&navigator.serviceWorker?.controller)return 'Ready for offline study on this device.';
 return 'Preparing offline study. Keep this page online until ready.';
}
function refresh(){const s=document.getElementById('native-offline-status');if(s)s.textContent=status();const n=document.getElementById('native-network-status');if(n)n.textContent=navigator.onLine?'Online':'Offline · local study only';const t=document.querySelector('meta[name=theme-color]');if(t)t.content=getComputedStyle(document.body).getPropertyValue('--bg').trim()||'#f6f7f5';}
button.addEventListener('click',()=>{
 if(document.getElementById('native-app-dialog'))return;
 const d=document.createElement('dialog');d.id='native-app-dialog';d.setAttribute('aria-labelledby','native-app-title');
 d.innerHTML='<div class="native-sheet-head"><h2 id="native-app-title">Your study app</h2><button type="button" data-native-close aria-label="Close app settings">Close</button></div><p class="native-app-mode"></p><section><h3>Home Screen</h3><p class="native-install-help"></p><button type="button" class="primary native-install" hidden>Install app</button></section><section><h3>Offline access</h3><p id="native-network-status"></p><p id="native-offline-status" role="status"></p><p>Study notes and take exams offline after setup. Sync requires internet.</p><details class="native-progress-info"><summary>Keep your study progress</summary><p>Safari and the installed app may store progress separately. Export a backup or sync before switching.</p></details><button type="button" data-native-update>Check for update</button></section><small>CSOPESY Finals ACE · v4.1</small>';
 d.querySelector('.native-app-mode').textContent=standalone()?'Running as a Home Screen app.':'Running in your browser.';
 d.querySelector('.native-install-help').textContent=standalone()?'Open CSOPESY ACE from your Home Screen.':'In Safari, tap Share → Add to Home Screen. Then launch CSOPESY ACE from its icon.';
 const install=d.querySelector('.native-install');install.hidden=!deferred||standalone();
 install.addEventListener('click',async()=>{const event=deferred;if(!event)return;deferred=null;install.hidden=true;try{await event.prompt();}catch{}});
 d.querySelector('[data-native-close]').addEventListener('click',()=>d.close());
 d.querySelector('[data-native-update]').addEventListener('click',async()=>{if(registration&&navigator.onLine)try{await registration.update();}catch{}refresh();});
 d.addEventListener('close',()=>{d.remove();if(button.isConnected&&button.getClientRects().length)button.focus();},{once:true});
 document.body.append(d);d.showModal();refresh();
});
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();deferred=event;});
window.addEventListener('appinstalled',()=>{deferred=null;mode();refresh();});
window.addEventListener('online',refresh);window.addEventListener('offline',refresh);
new MutationObserver(refresh).observe(root,{attributes:true,attributeFilter:['data-theme']});
// Search results return the learner to the content rather than leaving the entire picker open.
document.addEventListener('click',event=>{
 if(!event.target.closest?.('[data-notes="jump"]'))return;
 if(!matchMedia('(max-width:780px)').matches)return;
 const picker=document.querySelector('.reading-picker');if(picker)picker.open=false;
 const title=document.getElementById('ln-title');if(title){title.focus({preventScroll:true});title.scrollIntoView({block:'start',behavior:'instant'});}
});
if('serviceWorker' in navigator&&isSecureContext){
 const verify=async()=>{try{ready=!!navigator.serviceWorker.controller&&!!(await caches.match(new URL('index.html',location.href).href));}catch{ready=false;}refresh();};
 window.addEventListener('load',async()=>{try{
  // An already installed worker remains valid when the origin is unavailable.
  registration=await navigator.serviceWorker.getRegistration();
  if(!registration)registration=await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'});
  const watch=worker=>worker?.addEventListener('statechange',()=>{if(worker.state==='redundant'&&!navigator.serviceWorker.controller){failed=true;refresh();}else verify();});
  watch(registration.installing);registration.addEventListener('updatefound',()=>{watch(registration.installing);refresh();});
  navigator.serviceWorker.addEventListener('controllerchange',verify);
  await navigator.serviceWorker.ready;await verify();
 }catch{failed=!navigator.serviceWorker.controller;await verify();}});
}else failed=true;
window.ACENativeApp={status,standalone};
refresh();
})();
