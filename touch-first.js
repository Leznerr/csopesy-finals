/* v3.9: touch-first navigation and exam workspace. Existing actions own all state. */
(function(){
'use strict';
const mobile=matchMedia('(max-width: 780px)');
const compact=matchMedia('(max-width: 1100px)');
const short=matchMedia('(max-height: 430px)');
const root=document.body, nav=document.createElement('nav');
nav.className='touch-nav';nav.setAttribute('aria-label','Quick navigation');
const routes=[['home','Today'],['lessons','Notes'],['topic','Modules'],['academy','Solve'],['mocks','Exams'],['history','Progress']];
const escText=x=>esc(String(x));
const navIcons={more:'<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',map:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',tick:'<path d="m5 12 4 4 10-10"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>'};
const navIcon=k=>'<svg class="study-icon native-nav-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+navIcons[k]+'</svg>';
const sourceNav=k=>document.querySelector('#main-nav button[data-nav="'+k+'"]');
for(const [k,label] of routes){const b=document.createElement('button');b.type='button';b.dataset.touchNav=k;b.className='touch-tab';const svg=sourceNav(k)?.querySelector('svg');if(svg)b.append(svg.cloneNode(true));const span=document.createElement('span');span.textContent=label;b.append(span);b.addEventListener('click',()=>{const original=sourceNav(k);if(original)original.click();});nav.append(b);}
root.append(nav);
function section(v){if(['carbon','comprehensive-setup','custom','ace','midterm','extended','mocks','results'].includes(v))return 'mocks';if(['lab','problems','academy'].includes(v))return 'academy';if(v==='mastery')return 'history';if(['practice','topic'].includes(v))return 'topic';return v;}
function updateTabs(){for(const b of nav.children){let active=b.dataset.touchNav===section(view);b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');}}
function mapTrigger(){return document.querySelector('[data-touch-map-trigger],.exam-top [data-focus="map"],.exam-top [data-action="toggle-navigator"]');}
function mapLabel(open){const b=mapTrigger();if(!b)return;b.setAttribute('aria-expanded',String(open));if(compact.matches){const span=b.querySelector('.study-action-label');if(span)span.textContent='Questions';else b.innerHTML=navIcon('map')+'<span class="study-action-label">Questions</span>';if(!b.querySelector('svg'))b.insertAdjacentHTML('afterbegin',navIcon('map'));b.setAttribute('aria-label','Questions');b.title='Question menu';b.setAttribute('aria-haspopup','dialog');if(open)b.setAttribute('aria-controls','touch-question-map');else b.removeAttribute('aria-controls');}else{b.removeAttribute('aria-haspopup');b.setAttribute('aria-controls','navigator-content');window.ACEPolish?.mapLabel(b,open);}}
let dialog=null,openedRun=null,dialogTimer=0,resizeWatch=null;
function closeMap({restore=true}={}){if(!dialog)return;const d=dialog;dialog=null;openedRun=null;clearInterval(dialogTimer);if(d.open)d.close();d.remove();mapLabel(false);if(restore&&view==='exam')mapTrigger()?.focus({preventScroll:true});}
function filterMap(mode){if(!dialog)return;for(const b of dialog.querySelectorAll('[data-map-filter]'))b.setAttribute('aria-pressed',String(b.dataset.mapFilter===mode));let shown=0;for(const b of dialog.querySelectorAll('[data-touch-jump]')){const display=mode==='all'||(mode==='incomplete'&&!b.classList.contains('answered'))||(mode==='flagged'&&b.classList.contains('flagged'));b.hidden=!display;if(display)shown++;}for(const group of dialog.querySelectorAll('.nav-section'))group.hidden=!group.querySelector('[data-touch-jump]:not([hidden])');dialog.querySelector('.touch-map-status').textContent=shown?shown+' question'+(shown===1?'':'s')+' shown':'No matching questions';}
function showMap(){const r=store.active;if(!r||view!=='exam')return;if(dialog){closeMap();return;}if(document.querySelector('dialog[open]'))return;const p=progressRun(r),complete=r.ids.filter(id=>E.filled(BY[id],r.answers[id])===BY[id].points).length,flagged=r.ids.filter(id=>r.flags[id]).length;let d=document.createElement('dialog');d.id='touch-question-map';d.className='touch-sheet';d.setAttribute('aria-labelledby','touch-map-title');d.innerHTML='<div class="touch-sheet-head"><div><h2 id="touch-map-title">Questions</h2><p>'+complete+' of '+r.ids.length+' complete · '+p.answered+'/'+p.total+' points answered</p></div><button type="button" data-touch-close>Close</button></div>'+(r.deadline?'<div class="touch-map-clock">Time remaining <b></b></div>':'')+'<div class="touch-map-filters" aria-label="Filter questions"><button type="button" data-map-filter="all" aria-pressed="true">All '+r.ids.length+'</button><button type="button" data-map-filter="incomplete" aria-pressed="false">Incomplete '+(r.ids.length-complete)+'</button><button type="button" data-map-filter="flagged" aria-pressed="false">Flagged '+flagged+'</button></div><p class="touch-map-legend">✓ Complete · ◐ Partial · ⚑ Flagged · Outline = current</p><p class="touch-map-status" role="status"></p><div class="touch-map-scroll">'+navGrid(r)+'</div>';
for(const b of d.querySelectorAll('[data-action="jump"]')){b.dataset.touchJump=b.dataset.index;delete b.dataset.action;delete b.dataset.index;const status=document.createElement('small');status.className='touch-map-mark';status.setAttribute('aria-hidden','true');status.textContent=(b.classList.contains('answered')?'✓':b.classList.contains('partial')?'◐':'')+(b.classList.contains('flagged')?' ⚑':'');b.append(status);}
dialog=d;openedRun=r.id;root.append(d);mapLabel(true);d.showModal();filterMap('all');const tickClock=()=>{let target=d.querySelector('.touch-map-clock b');if(target&&r.deadline){let seconds=Math.max(0,Math.ceil((r.deadline-Date.now())/1000));target.textContent=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');}};tickClock();if(r.deadline)dialogTimer=setInterval(tickClock,500);
d.addEventListener('cancel',e=>{e.preventDefault();closeMap();});d.addEventListener('close',()=>{if(dialog===d)closeMap();});d.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-touch-close'))closeMap();else if(b.dataset.mapFilter)filterMap(b.dataset.mapFilter);else if(b.dataset.touchJump!==undefined){const i=b.dataset.touchJump;closeMap({restore:false});act('jump',{dataset:{index:i}});}});const close=d.querySelector('[data-touch-close]');if(close){close.innerHTML=navIcon('close')+'<span>Close</span>';close.setAttribute('aria-label','Close questions');}d.querySelector('[aria-current="step"]')?.focus({preventScroll:true});}
window.addEventListener('click',e=>{if(!compact.matches||view!=='exam')return;const b=e.target.closest('[data-touch-map-trigger],.exam-top [data-focus="map"],.exam-top [data-action="toggle-navigator"]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();showMap();},true);
function keyboardState(){const v=window.visualViewport,el=document.activeElement,typing=!!el?.matches('input:not([type=radio]):not([type=checkbox]),textarea,[contenteditable=true]');const shown=!!(v&&typing&&window.innerHeight-v.height>120&&v.scale<=1.1);root.classList.toggle('touch-keyboard',shown);}

/* Relocate existing controls, never duplicate their actions. Restore on expanded layouts. */
let placement=null, readingPlacement=null, readingOpen=false;
const move=(node,dest,moves)=>{if(!node)return;const mark=document.createComment('original position');node.before(mark);moves.push([node,mark]);dest.append(node);};
function restorePlacement(p){if(!p)return;for(const [node,mark] of p.moves){if(mark.isConnected)mark.replaceWith(node);delete node.dataset.touchMapTrigger;if(node.dataset.action==='next'){node.hidden=false;const label=node.querySelector('.study-action-label');if(label)label.textContent='Skip';node.setAttribute('aria-label','Skip');}if(node.dataset.action==='clear-answer'){node.hidden=false;const label=node.querySelector('.study-action-label');if(label)label.textContent='Clear';node.setAttribute('aria-label','Clear');}}for(const item of p.created)item.remove();}
function composeExam(){
 const top=main.querySelector('.exam-top'),foot=main.querySelector('.question-actions'),body=main.querySelector('.question-body');
 if(placement&&placement.top!==top)placement=null;
 if(!compact.matches||!top||!foot||!body){restorePlacement(placement);foot?.classList.remove('native-compact-dock');const check=foot?.querySelector('[data-action=check] .study-action-label');if(check)check.textContent='Check answer';placement=null;return;}
 if(placement)return;
 const moves=[],created=[],actions=top.querySelector('.exam-top-actions'),title=top.querySelector('.exam-top-title'),map=mapTrigger();
 const options=document.createElement('details');options.className='exam-options';
 const summary=document.createElement('summary');summary.innerHTML=navIcon('more')+'<span>More</span>';summary.setAttribute('aria-label','Exam options');
 const list=document.createElement('div');list.className='exam-options-list';options.append(summary,list);
 actions.append(options);created.push(options);
 move(actions.querySelector('[data-action="home"]'),list,moves);move(actions.querySelector('[data-action="review-submit"]'),list,moves);
 move(actions.querySelector('[data-key-help]'),list,moves);move(title.querySelector('.sync-link'),list,moves);
 move(title.querySelector('.exit-note'),list,moves);
 const center=document.createElement('div');center.className='exam-dock-center';foot.insertBefore(center,foot.children[1]);created.push(center);
 move(map,center,moves);if(map)map.dataset.touchMapTrigger='true';
 const secondary=document.createElement('div');secondary.className='exam-secondary-actions';(mobile.matches&&foot.querySelector('[data-action=check]')?foot:body).append(secondary);created.push(secondary);
 const clear=foot.querySelector('[data-action="clear-answer"]');move(clear,secondary,moves);
 if(clear){const span=clear.querySelector('.study-action-label');if(span)span.textContent='Clear answer';clear.setAttribute('aria-label','Clear answer');}
 // The checked/unanswered guided modes retain the same check/skip actions.
 const check=foot.querySelector('[data-action="check"]'),next=foot.querySelector('[data-action="next"],[data-action="finish-round"]');
 if(check&&next){move(next,secondary,moves);}
 if(!secondary.children.length)secondary.hidden=true;
 for(const choice of body.querySelectorAll('.choice:has(input:not(:disabled))')){
  const mark=document.createElement('span');mark.className='native-choice-mark';mark.setAttribute('aria-hidden','true');mark.innerHTML=navIcon('tick');choice.append(mark);created.push(mark);
 }
 const timer=top.querySelector('.timer');if(timer&&!top.querySelector('.native-clock')){const clock=document.createElement('span');clock.className='native-clock';clock.setAttribute('aria-hidden','true');clock.innerHTML=navIcon('clock');timer.before(clock);created.push(clock);}
 const closeLabel=options.querySelector('summary');closeLabel.title='Exam options';
 options.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();options.open=false;summary.focus();}});
 list.addEventListener('click',e=>{if(e.target.closest('button'))options.open=false;});
 placement={top,moves,created};
}
function composeReading(){
 const page=main.querySelector('.ln-page'),toolbar=page?.querySelector('.ln-toolbar');
 if(readingPlacement&&readingPlacement.page!==page)readingPlacement=null;
 if(!mobile.matches||!page||!toolbar){restorePlacement(readingPlacement);readingPlacement=null;return;}
 if(readingPlacement)return;
 const moves=[],created=[],picker=document.createElement('details');picker.className='reading-picker';
 const summary=document.createElement('summary');summary.innerHTML=navIcon('map')+'<span>Browse topics</span>';summary.setAttribute('aria-label','Choose module or topic');picker.append(summary);
 toolbar.before(picker);created.push(picker);
 move(toolbar,picker,moves);move(page.querySelector('#ln-search-panel'),picker,moves);
 picker.open=readingOpen||!!page.querySelector('#ln-query');
 picker.addEventListener('toggle',()=>{if(picker.isConnected)readingOpen=picker.open;});
 readingPlacement={page,moves,created};
}
document.addEventListener('pointerdown',e=>{const open=main.querySelector('.exam-options[open]');if(open&&!open.contains(e.target))open.open=false;});

function syncSecondary(){
 const secondary=main.querySelector('.exam-secondary-actions');if(!secondary||!store.active||view!=='exam')return;
 const foot=main.querySelector('.question-actions'),body=main.querySelector('.question-body'),target=mobile.matches&&foot?.querySelector('[data-action=check]')?foot:body;
 if(target&&secondary.parentElement!==target)target.append(secondary);
 const skip=secondary.querySelector('[data-action=next]'),clear=secondary.querySelector('[data-action=clear-answer]'),r=store.active;
 const answered=E.filled(BY[r.ids[r.index]],r.answers[r.ids[r.index]])>0;
 const inline=mobile.matches&&!!foot?.querySelector('[data-action=check]')&&!!skip;
 foot?.classList.toggle('native-compact-dock',inline);
 if(clear)clear.hidden=inline&&!answered;
 if(skip){skip.hidden=mobile.matches&&answered;const label=skip.querySelector('.study-action-label');if(label)label.textContent=answered?'Check answer':'Skip';skip.setAttribute('aria-label',answered?'Check answer':'Skip');}
 const check=foot?.querySelector('[data-action=check] .study-action-label');if(check)check.textContent=mobile.matches?'Check':'Check answer';
 const next=foot?.querySelector(':scope > div:not(.exam-secondary-actions) > [data-action=next] .study-action-label');if(next&&guidedRun(r))next.textContent=mobile.matches?'Next':'Continue';
}
const originalUpdateProgress=updateProgress;updateProgress=function(){originalUpdateProgress();syncSecondary();};
function layout(){updateTabs();composeExam();composeReading();syncSecondary();const menu=document.getElementById('menu-toggle');if(menu){const span=menu.querySelector('.study-action-label');if(span)span.textContent='More';menu.setAttribute('aria-label','More navigation and settings');}if(dialog&&(view!=='exam'||!compact.matches||store.active?.id!==openedRun))closeMap({restore:false});if(view!=='exam'||!store.active){root.style.removeProperty('--touch-exam-dock');resizeWatch?.disconnect();resizeWatch=null;return;}if(compact.matches)main.getAnimations?.().forEach(a=>a.cancel());const footer=document.querySelector('.question-panel .question-actions');if(footer){resizeWatch?.disconnect();const size=()=>{root.style.setProperty('--touch-exam-dock',Math.ceil(footer.getBoundingClientRect().height)+'px');};size();if(window.ResizeObserver){resizeWatch=new ResizeObserver(size);resizeWatch.observe(footer);}}if(compact.matches){mapLabel(!!dialog);const next=footer?.querySelector('[data-action=next]'),r=store.active;if(next&&!guidedRun(r)){const span=next.querySelector('.study-action-label');if(span)span.textContent='Next';else next.textContent='Next';next.setAttribute('aria-label','Next');}const f=document.querySelector('.question-meta [data-action=flag]');if(f){const span=f.querySelector('.study-action-label');if(span)span.textContent=f.getAttribute('aria-pressed')==='true'?'Flagged':'Flag';}}else if(!dialog){const next=footer?.querySelector('[data-action=next]');if(next&&!guidedRun(store.active)){const span=next.querySelector('.study-action-label');if(span)span.textContent='Continue';next.setAttribute('aria-label','Continue');}const f=document.querySelector('.question-meta [data-action=flag]');if(f){const span=f.querySelector('.study-action-label');if(span)span.textContent=f.getAttribute('aria-pressed')==='true'?'Flagged':'Flag for review';}mapLabel(navigatorOpen||!!document.querySelector('.focus-map[open]'));}keyboardState();}
const originalRender=render;render=function(){const picker=main.querySelector('.reading-picker');if(picker)readingOpen=picker.open;else if(view!=='lessons')readingOpen=false;originalRender();layout();};
const originalHeader=header;header=function(){originalHeader();updateTabs();};
const menu=document.getElementById('menu-toggle');if(menu){const span=menu.querySelector('.study-action-label');if(span)span.textContent='More';menu.setAttribute('aria-label','More navigation and settings');}
for(const m of [mobile,compact,short])m.addEventListener?.('change',()=>{layout();});window.visualViewport?.addEventListener('resize',keyboardState);document.addEventListener('focusin',keyboardState);document.addEventListener('focusout',()=>requestAnimationFrame(keyboardState));
root.classList.add('touch-first');window.ACETouch={showMap,closeMap,layout};layout();
})();