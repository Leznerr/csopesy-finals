(function keyboardModule(root){
"use strict";
const routes={h:["home","Home"],m:["mocks","Mock exams"],p:["academy","Problem solving"],r:["mistakes","Review mistakes"],s:["history","Progress"],t:["topic","Module exams"],l:["lessons","Lecture notes"],b:["lab","Simulation lab"],d:["problems","Problem bank"],a:["mastery","Mastery"],w:["practice","Practice settings"],e:["resume","Resume saved attempt"],q:["smart-start","Start quick practice"]};
const direct={exam:{ArrowLeft:"prev",ArrowRight:"next",f:"flag",m:"map",v:"review-submit",c:"check",Enter:"advance"},results:{ArrowLeft:"review-prev",ArrowRight:"review-next",Enter:"primary",r:"mistake-round"},academy:{ArrowLeft:"ac:prev",ArrowRight:"ac:next",h:"ac:learn",n:"ac:fresh",c:"ac:check",v:"ac:end",t:"focus-topic",Enter:"academy-advance"}};
function interpret(e,s){
 const key=e.key?.length===1?e.key.toLowerCase():e.key, cmd=e.ctrlKey||e.metaKey;
 if(e.defaultPrevented||e.isComposing||e.repeat||e.altGraph)return null;
 if(e.modal)return null;
 if(e.altKey&&e.shiftKey&&!cmd&&key==="k")return "palette";
 if(cmd&&!e.altKey&&!e.shiftKey&&key==="Enter"&&!e.multiline&&!e.button&&(s.view==="exam"||s.view==="academy"))return s.view==="exam"?"advance":"academy-check";
 if(e.ctrlKey||e.metaKey||e.altKey)return null;
 if(e.gridText&&key==="Enter")return e.shiftKey?"cell-prev":"cell-next";
 if(e.answerText&&!e.shiftKey&&key==="Enter")return s.view==="exam"?"advance":"academy-check";
 if(e.editable||e.nativeInteractive)return null;
 if(key==="Escape"&&s.prefix)return "cancel-prefix";
 if(!s.enabled)return null;
 if(key==="?"||key==="/"&&!e.shiftKey)return "palette";
 if(e.shiftKey)return null;
 if(s.prefix&&routes[key])return "route:"+key;
 if(key==="g")return "prefix";
 if(e.button){if(s.view==="academy"&&e.stepButton&&(key==="ArrowLeft"||key==="ArrowRight"))return direct.academy[key];return null;}
 if(s.view==="exam"&&e.choiceCount&&/^[1-9]$/.test(key)&&Number(key)<=e.choiceCount)return "choice:"+key;
 return direct[s.view]?.[key]||(key==="Enter"?"primary":null);
}
const api={interpret,routes,direct};if(typeof module!=="undefined"&&module.exports){module.exports=api;return;}
const doc=root.document,ctx=root.ACEKeyboardContext;if(!doc||!ctx)return;
const main=()=>doc.getElementById("main");
const esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let enabled=true;try{enabled=root.localStorage.getItem("csopesy-keys-enabled-v1")!=="off";}catch{}
doc.body.dataset.keysEnabled=enabled?"on":"off";
let prefix=false,prefixTimer=null,dialog=null,entries=[],filtered=[],selected=0,opener=null;
const status=doc.createElement("div");status.className="ace-key-status";status.setAttribute("role","status");status.setAttribute("aria-live","polite");doc.body.append(status);
const live=(msg)=>{status.textContent=msg;status.classList.toggle("shown",!!msg);};
function clearPrefix(){prefix=false;root.clearTimeout(prefixTimer);live("");}
function startPrefix(){clearPrefix();prefix=true;live("Go to: H Home · M Mocks · P Problems · R Mistakes · S Progress · E Resume");prefixTimer=root.setTimeout(clearPrefix,2500);}
const visible=b=>!!b&&!b.disabled&&!b.hidden&&!b.closest("[hidden]")&&b.getClientRects().length>0;
const find=(sel)=>[...main().querySelectorAll(sel)].find(visible);
const actionButton=a=>find(`button[data-action="${a}"]`);
const acButton=a=>find(`button[data-ac="${a}"]`);
function focusQuestion(){let t=doc.getElementById("question-title")||main().querySelector(".ac-content h2, main h1, h1, h2");if(t){t.tabIndex=-1;t.focus({preventScroll:true});}}
function click(b,{focus=true}={}){if(!visible(b))return false;b.click();if(focus&&!b.isConnected&&!(["prev","next","end"].includes(b.dataset.ac)&&doc.activeElement?.closest(".cm-workspace")))focusQuestion();return true;}
function resume(){return ctx.resume();}
function route(key){let r=routes[key];if(!r)return false;clearPrefix();if(r[0]==="resume")return resume();if(r[0]==="smart-start"){ctx.action("smart-start");return true;}ctx.go(r[0]);return true;}
function advance(){
 if(ctx.view()!=="exam")return false;
 if(actionButton("check")){let b=actionButton("check");return click(b);}
 // Last question always opens the existing review dialog; never submits via shortcut alone.
 return click(actionButton("next")||actionButton("review-submit")||actionButton("finish-round"));
}
function academyAdvance(checkOnly=false){
 if(ctx.view()!=="academy")return false;
 const check=acButton("check");if(check)return click(check);
 if(checkOnly)return false;
 const step=acButton("next");if(step)return click(step);
 return click(acButton("practice")||find(".ac-practice-result button[data-ac=fresh]"));
}
function primary(){
 if(ctx.view()==="exam")return advance();
 if(ctx.view()==="academy")return academyAdvance();
 return click(find(".hero button.primary:not([data-action=discard]), .v2-quick button.primary, .form-actions button.primary, main .panel button.primary, button.primary"));
}
function focusTopic(){let t=doc.getElementById("ac-topic");if(!t)return false;t.focus();return true;}
function map(){let b=find("[data-touch-map-trigger]")||actionButton("toggle-navigator");if(b)return click(b,{focus:false});let nav=doc.getElementById("navigator");if(!nav)return false;let n=nav.querySelector("button.current")||nav.querySelector("button");n?.focus();return !!n;}
function cellsMove(t,delta){
 let fields=[...main().querySelectorAll("input[data-cell], select[data-cell], input[data-ac-answer]")].filter(visible);
 let i=fields.indexOf(t);if(i<0)return false;let next=fields[i+delta];
 if(!next){let b=ctx.view()==="exam"?actionButton("check")||actionButton("next")||actionButton("review-submit"):acButton("check");if(delta>0&&b){b.focus();return true;}return false;}
 next.focus();if(next.tagName==="INPUT"&&["text","number"].includes(next.type))next.select?.();return true;
}
function execute(a,t){
 if(a==="prefix"){startPrefix();return true;}if(a==="cancel-prefix"){clearPrefix();return true;}
 if(a==="palette"){openPalette();return true;}
 if(a.startsWith("route:"))return route(a.slice(6));
 if(a.startsWith("choice:")){let b=find(`[data-choice="${Number(a.slice(7))-1}"]`);return click(b,{focus:false});}
 if(a.startsWith("ac:")){let b=acButton(a.slice(3));return click(b);}
 if(a==="advance")return advance();if(a==="academy-advance")return academyAdvance();
 if(a==="academy-check")return academyAdvance(true);if(a==="primary")return primary();
 if(a==="map")return map();if(a==="focus-topic")return focusTopic();
 if(a==="review-submit"&&ctx.view()==="exam"&&main().querySelector(".exam-options")&&!actionButton(a)){ctx.action(a);return true;}
 if(a==="cell-next"||a==="cell-prev")return cellsMove(t,a==="cell-next"?1:-1);
 return click(actionButton(a));
}
function describeCommands(){
 let list=Object.entries(routes).map(([key,[v,label]])=>({label,keys:"G "+key.toUpperCase(),group:"Navigation",run:()=>route(key)}));
 list.push({label:"Go back",keys:"",group:"Navigation",run:()=>ctx.action("back")},{label:"Toggle light / dark theme",keys:"",group:"Navigation",run:()=>ctx.action("theme")});
 for(let r of ctx.saved())list.push({label:"Resume "+r.label,keys:"",group:"Saved attempts",run:()=>ctx.resume(r.id)});
 if(ctx.view()==="exam"){
  list.push({label:"Choose answer (1–9)",keys:"1–9",group:"This exam",info:"Use the displayed option number; multiple choice toggles selections."},{label:"Check answer / continue",keys:"Enter",group:"This exam",run:advance},{label:"Previous question",keys:"←",group:"This exam",run:()=>execute("prev")},{label:"Next question",keys:"→",group:"This exam",run:()=>execute("next")},{label:"Flag question",keys:"F",group:"This exam",run:()=>execute("flag")},{label:"Question map",keys:"M",group:"This exam",run:map},{label:"Review before submitting",keys:"V",group:"This exam",run:()=>execute("review-submit")});
 }else if(ctx.view()==="academy"){
  list.push({label:"Choose a problem topic",keys:"T",group:"Problem solving",run:focusTopic},{label:"Show me how",keys:"H",group:"Problem solving",run:()=>execute("ac:learn")},{label:"Solve a new problem",keys:"N",group:"Problem solving",run:()=>execute("ac:fresh")},{label:"Check answers",keys:"C",group:"Problem solving",run:()=>execute("ac:check")},{label:"Previous visual step",keys:"←",group:"Problem solving",run:()=>execute("ac:prev")},{label:"Next visual step",keys:"→",group:"Problem solving",run:()=>execute("ac:next")},{label:"Show final visual step",keys:"V",group:"Problem solving",run:()=>execute("ac:end")});
 }else if(ctx.view()==="results"){
  list.push({label:"Previous answer review",keys:"←",group:"Results",run:()=>execute("review-prev")},{label:"Next answer review",keys:"→",group:"Results",run:()=>execute("review-next")},{label:"Continue mistake round",keys:"R",group:"Results",run:()=>execute("mistake-round")});
 }
 // A searchable shortcut to every Academy topic, without adding permanent navigation clutter.
 for(let l of root.ACEAcademy?.lessons||[])list.push({label:l.title,group:"Problem topics · "+l.group,keys:"",run:()=>{ctx.go("academy");let s=doc.getElementById("ac-topic");if(s){s.value=l.id;s.dispatchEvent(new Event("change",{bubbles:true}));focusQuestion();return true;}return false;}});
 for(let m of ctx.modules())list.push({label:"Module "+m.id+" · "+m.name,group:"Module exams",keys:"",run:()=>ctx.module(m.id)});
 // Discover controls on the current screen, including advanced forms. Never expose destructive/submit actions here.
 let deny=new Set(["discard","discard-draft","submit","clear-answer","retry-one","review-jump","jump","close-review","import","export-recovery","finish-round","reset"]);
 let seen=new Set(list.map(x=>x.label.toLowerCase()));
 for(let b of main().querySelectorAll("button[data-action],button[data-ac]")){
  let a=b.dataset.action||b.dataset.ac;if(!visible(b)||deny.has(a))continue;
  let label=b.textContent.trim().replace(/\s+/g," ");if(!label||seen.has(label.toLowerCase()))continue;
  seen.add(label.toLowerCase());list.push({label,keys:"",group:"On this page",run:()=>click(b)});
 }
 return list;
}
function showMatches(){
 let search=dialog.querySelector("#ace-key-search"),q=search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
 filtered=entries.filter(x=>q.every(t=>`${x.label} ${x.group} ${x.keys||""} ${x.info||""}`.toLowerCase().includes(t)));
 selected=0;drawOptions();
}
function drawOptions(scroll=false){
 let list=dialog.querySelector("#ace-key-options"),input=dialog.querySelector("#ace-key-search");
 if(!filtered.length){list.innerHTML='<p class="muted ace-key-empty">No matching commands.</p>';input.removeAttribute("aria-activedescendant");return;}
 list.innerHTML=filtered.map((x,i)=>`<div id="ace-key-option-${i}" role="option" aria-selected="${i===selected}" data-key-index="${i}" class="ace-key-option"><span><b>${esc(x.label)}</b><small>${esc(x.group)}${x.info?" · "+esc(x.info):""}</small></span>${x.keys?`<kbd>${esc(x.keys)}</kbd>`:""}</div>`).join("");
 input.setAttribute("aria-activedescendant","ace-key-option-"+selected);
 if(scroll)list.children[selected]?.scrollIntoView({block:"nearest"});
}
function choose(i){let item=filtered[i];if(!item?.run)return;let d=dialog;d.dataset.executing="true";d.close();let ok=item.run();if(ok===false){live("This command is not available on the current screen.");root.setTimeout(()=>{if(!prefix)live("");},2500);}else if(doc.activeElement===doc.body)focusQuestion();}
function openPalette(){
 clearPrefix();if(doc.querySelector("dialog[open]"))return;
 opener=doc.activeElement;entries=describeCommands();dialog=doc.createElement("dialog");dialog.id="ace-key-dialog";dialog.setAttribute("aria-labelledby","ace-key-title");
 dialog.innerHTML=`<div class="ace-key-head"><div><h2 id="ace-key-title">Keyboard controls</h2><small>Search any page, topic or action.</small></div><button type="button" data-key-close aria-label="Close keyboard controls">Esc</button></div><label class="ace-key-search-label" for="ace-key-search">Find a command</label><input id="ace-key-search" type="search" role="combobox" aria-autocomplete="list" aria-expanded="true" aria-controls="ace-key-options" autocomplete="off" placeholder="e.g. Round Robin, resume, mock exam"><div class="ace-key-options" id="ace-key-options" role="listbox" aria-label="Commands"></div><div class="ace-key-footer"><small><kbd>↑</kbd> <kbd>↓</kbd> Choose · <kbd>Enter</kbd> Run · <kbd>Esc</kbd> Close</small><small><kbd>Tab</kbd> / <kbd>Shift+Tab</kbd> Move between controls · <kbd>Enter</kbd> next text worksheet cell · <kbd>Ctrl/⌘+Enter</kbd> check answer</small><label><input id="ace-key-enabled" type="checkbox" ${enabled?"checked":""}> Enable quick single-key shortcuts</label><small>For G shortcuts, press G, release it, then press the letter. When typing, use Alt+Shift+K to open this menu. Turn quick keys off at any time.</small></div>`;
 let d=dialog,previousFocus=opener;doc.body.append(d);let search=d.querySelector("#ace-key-search");
 search.addEventListener("input",showMatches);
 search.addEventListener("keydown",e=>{if(e.isComposing)return;if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();if(filtered.length){selected=(selected+(e.key==="ArrowDown"?1:-1)+filtered.length)%filtered.length;drawOptions(true);}}else if(e.key==="Enter"){e.preventDefault();if(!e.repeat)choose(selected);}});
 d.addEventListener("click",e=>{let opt=e.target.closest("[data-key-index]");if(opt)choose(Number(opt.dataset.keyIndex));if(e.target.closest("[data-key-close]"))d.close();});
 d.querySelector("#ace-key-enabled").addEventListener("change",e=>{enabled=e.target.checked;doc.body.dataset.keysEnabled=enabled?"on":"off";try{if(root.ACEProgress)root.ACEProgress.write("csopesy-keys-enabled-v1",enabled?"on":"off");else root.localStorage.setItem("csopesy-keys-enabled-v1",enabled?"on":"off");}catch{}clearPrefix();});
 d.addEventListener("close",()=>{d.remove();if(dialog===d)dialog=null;if(!d.dataset.executing&&previousFocus?.isConnected)previousFocus.focus();},{once:true});
 showMatches();d.showModal();search.focus();
}
doc.addEventListener("click",e=>{if(e.target.closest("[data-key-help]"))openPalette();});
doc.addEventListener("focusin",e=>{if(prefix&&e.target.closest("input,select,textarea,[contenteditable]"))clearPrefix();});
doc.addEventListener("keydown",e=>{
 const t=e.target,tag=t.tagName||"", choice=!!t.closest?.("input[data-choice]"), textAnswer=!!t.closest?.("#numeric,input[data-ac-answer]"), gridText=!!t.closest?.("input[data-cell],.ac-input-grid input[data-ac-answer]");
 let editable=!!t.closest?.("input,select,textarea,[contenteditable]:not([contenteditable=false])"),button=!!t.closest?.("button,a[href],summary,[role=button]"),nativeInteractive=!!t.closest?.("[role=combobox],[role=listbox],[role=slider]");
 let ev={key:e.key,ctrlKey:e.ctrlKey,metaKey:e.metaKey,altKey:e.altKey,shiftKey:e.shiftKey,repeat:e.repeat,defaultPrevented:e.defaultPrevented,isComposing:e.isComposing,altGraph:e.getModifierState?.("AltGraph"),modal:!!doc.querySelector("dialog[open]"),editable:editable&&!choice,button,stepButton:!!t.closest?.(".cm-stepper button[data-ac=prev],.cm-stepper button[data-ac=next],.cm-stepper button[data-ac=end]"),nativeInteractive,multiline:tag==="TEXTAREA"||!!t.closest?.("[contenteditable]:not([contenteditable=false])"),answerText:textAnswer||choice,gridText,choiceCount:ctx.view()==="exam"?main().querySelectorAll("[data-choice]:not(:disabled)").length:0};
 // Native radio/checkbox interaction stays intact; number shortcuts alone may select other options.
 if(choice&&(/^(Arrow|Home|End|Page)/.test(e.key)||e.key===" "||e.key==="Spacebar"))ev.editable=true;
 let a=interpret(ev,{view:ctx.view(),enabled,prefix});
 if(prefix&&a!=="prefix"&&!a?.startsWith("route:"))clearPrefix();
 if(a&&execute(a,t)){e.preventDefault();}
});
root.ACEKeys={open:openPalette,interpret};
})(typeof globalThis!=='undefined'?globalThis:this);
