/* Presentation only. Existing actions, answer records, scoring and storage remain unchanged. */
(function(){
"use strict";
const paths={
 exit:'<path d="M10 17l5-5-5-5m5 5H3"/><path d="M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7"/>',
 map:'<rect x="3" y="3" width="7" height="7" rx="1.4"/><rect x="14" y="3" width="7" height="7" rx="1.4"/><rect x="3" y="14" width="7" height="7" rx="1.4"/><rect x="14" y="14" width="7" height="7" rx="1.4"/>',
 flag:'<path d="M5 21V4m0 1c5-4 9 4 14 0v10c-5 4-9-4-14 0"/>',
 review:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 10l1 1 2-2m2 1h2m-7 5 1 1 2-2m2 1h2"/>',
 help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 4 3c-1 .5-1 1-1 2m0 3h.01"/>',
 prev:'<path d="m15 6-6 6 6 6"/>',next:'<path d="m9 6 6 6-6 6"/>',
 check:'<path d="m5 12 4 4L19 6"/>',clear:'<path d="M4 12a8 8 0 1 1 2 5m-2-5V5m0 7h7"/>',
 book:'<path d="M3 5c4-2 7-1 9 1v15c-2-2-5-3-9-1zm18 0c-4-2-7-1-9 1v15c2-2 5-3 9-1z"/>',
 calculator:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h2m4 0h2M8 15h2m4 0h2M8 18h8"/>',
 play:'<path d="m9 5 11 7-11 7z"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
 settings:'<circle cx="12" cy="12" r="3"/><path d="m10 3-.5 3-2 .9-2.5-1.5-2 3.4L5.5 11v2L3 15.2l2 3.4 2.5-1.5 2 .9.5 3h4l.5-3 2-.9 2.5 1.5 2-3.4-2.5-2.2v-2L21 8.8l-2-3.4-2.5 1.5-2-.9L14 3z"/>',
 cloud:'<path d="M7 18H6a4 4 0 0 1 0-8 6 6 0 0 1 11-2 5 5 0 0 1 1 10h-2m-7-3 3 3 3-3"/>',
 chart:'<path d="M4 20h16M7 16v-5m5 5V5m5 11V9"/>'
};
const icon=k=>'<svg class="study-icon" aria-hidden="true" focusable="false" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+paths[k]+'</svg>';
function decorate(b,k,label,compact=false){if(!b)return;if(b.dataset.polishIcon===k&&b.getAttribute("aria-label")===label)return;b.dataset.polishIcon=k;b.setAttribute("aria-label",label);b.title=label;b.classList.add("study-action");if(compact)b.classList.add("study-icon-control");b.innerHTML=icon(k)+'<span class="study-action-label">'+escapeText(label)+'</span>';}
function escapeText(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");}
function mapLabel(b,open){if(!b)return;decorate(b,"map",open?"Hide map":"Map",true);b.setAttribute("aria-expanded",String(open));}
window.ACEPolish={mapLabel};
function apply(){
const root=document.querySelector("main"),top=root.querySelector(".exam-top");
if(top){
const find=(sel)=>root.querySelector(sel),act=(a)=>find('[data-action="'+a+'"]');
decorate(top.querySelector('[data-action="home"]'),"exit","Save & exit",true);
decorate(top.querySelector("[data-key-help]"),"help","Keyboard controls",true);
decorate(top.querySelector('[data-action="review-submit"]'),"review","Review",true);
const map=top.querySelector("[data-focus=map],[data-action=toggle-navigator]");mapLabel(map,map?.getAttribute("aria-expanded")==="true");
const flag=act("flag");decorate(flag,"flag",flag?.getAttribute("aria-pressed")==="true"?"Flagged":"Flag for review",true);
decorate(act("prev"),"prev","Previous",true);
decorate(act("clear-answer"),"clear","Clear",true);
const next=act("next");if(next)decorate(next,"next",next.textContent.includes("skip")||next.textContent.includes("Skip")?"Skip":"Continue");
decorate(act("check"),"check","Check answer");
decorate(act("finish-round"),"check","Finish round");
const submit=find(".question-actions [data-action=review-submit]");decorate(submit,"review","Review & submit");
const timer=top.querySelector(".timer");if(timer)timer.setAttribute("title","Time remaining");
const progress=root.querySelector(".cm-exam-progress-label");if(progress){let first=progress.firstElementChild;first.innerHTML=icon("chart")+'<span>Progress</span>';}
const sync=top.querySelector(".sync-link");if(sync&&!sync.querySelector("svg"))sync.insertAdjacentHTML("afterbegin",icon("cloud"));
const details=root.querySelector(".focus-map");if(details){details.addEventListener("toggle",()=>mapLabel(map,details.open));}
}
const buttons=[["[data-focus=round]","play"],["[data-focus=notes]","book"],["[data-focus=timed]","clock"],["[data-focus=problems]","calculator"],["[data-focus=note-prev]","prev"],["[data-focus=note-next]","next"],["[data-action=resume]","play"],["[data-action=resume-draft]","play"],["[data-ac=fresh]","play"],["[data-ac=check]","check"],["[data-ac=learn]","book"]];
for(const [selector,k] of buttons)for(const b of root.querySelectorAll(selector)){if(b.dataset.polishIcon)continue;decorate(b,k,b.textContent.trim());}
const path=root.querySelector(".focus-path");if(path){for(const [i,row] of [...path.querySelectorAll(".focus-row")].entries()){if(!row.querySelector(".study-path-icon"))row.insertAdjacentHTML("afterbegin",'<span class="study-path-icon">'+icon(["book","calculator","review"][i]||"chart")+'</span>');let b=row.querySelector("button");if(b)decorate(b,"next","Open "+(row.querySelector("b")?.textContent.replace(/^\d+\.\s*/,"")||"study section"),true);}}
const menu=document.getElementById("menu-toggle");decorate(menu,"menu","Menu",true);
const settings=document.querySelector(".focus-settings>summary");if(settings&&!settings.querySelector("svg"))settings.insertAdjacentHTML("afterbegin",icon("settings"));
}
const original=render;render=function(){original();apply();};document.body.classList.add("study-polish");apply();
})();