/* Final readiness: derived, read-only analytics and presentation. No new persisted state. */
(function(root){
'use strict';
const independent=r=>!!r&&!r.assisted&&!r.exactCorrection;
const tracked=r=>independent(r)&&r.evidenceVersion===1;
const time=r=>r.finished||r.started||0;
const uniqueHistory=history=>[...new Map(history.map(r=>[r.id,r])).values()].sort((a,b)=>time(a)-time(b));
const percent=(n,d)=>d>0?Math.round(100*n/d):null;
const count=(n,d)=>({done:n,total:d,complete:Number.isInteger(d)&&d>0&&n===d});
function snapshot({store,by,registry,mastery,families,forms,academy,mistakes=0,academyWeak=0,saved=0,now=Date.now()}){
 const history=uniqueHistory(store.history||[]),eligible=history.filter(independent),fresh=eligible.filter(tracked);
 const evidence=mastery.analytics({...store,history:eligible},by,registry,now),groups=evidence.groups;
 const challenges=mastery.challengeStatus({...store,history},by,forms);
 const familyKeys=Object.keys(families);
 const groupCount=count(groups.filter(g=>g.mastered).length,groups.length);
 const labCount=count(familyKeys.filter(k=>evidence.labs[k]?.perfect===true).length,familyKeys.length);
 const academyCount=academy&&Number.isInteger(academy.done)&&Number.isInteger(academy.total)&&academy.done>=0&&academy.done<=academy.total?count(academy.done,academy.total):null;
 const qualifier=count(Math.min(3,challenges.streak),3);
 const final=count(challenges.passedFinal?1:0,1);
 const milestones=[{name:'Concept mastery',...groupCount},{name:'Fresh full labs',...labCount},{name:'Independent problem solving',...(academyCount||{done:null,total:null,complete:false})},{name:'Qualifying exams',...qualifier},{name:'Final ACE challenge',...final}];
 const scores=fresh.map(r=>({id:r.id,label:r.label,time:time(r),...mastery.report(r,by)})).filter(r=>r.total>0);
 const freshScores=scores.filter(r=>r.scenarioTotal>0);
 const last=scores.at(-1)||null;
 const recent=freshScores.filter(r=>r.time>=now-7*86400000&&r.time<=now);
 const freshEarned=recent.reduce((a,r)=>a+r.scenarioEarned,0),freshTotal=recent.reduce((a,r)=>a+r.scenarioTotal,0);
 const moduleMap={};for(const g of groups){const m=moduleMap[g.module]??={id:g.module,done:0,total:0,groups:[]};m.total++;if(g.mastered)m.done++;m.groups.push(g);}
 const rank=g=>g.status==='Needs remediation'?0:g.due?1:!g.attempts?2:!g.mastered?3:4;
 const ordered=[...groups].sort((a,b)=>rank(a)-rank(b)||(a.latest??0)-(b.latest??0)||(a.firstTotal??0)-(b.firstTotal??0)||a.key.localeCompare(b.key));
 const weakest=ordered.find(g=>!g.mastered||g.due),missingLab=familyKeys.find(k=>!evidence.labs[k]?.perfect);
 const due=groups.filter(g=>g.due).length;
 let next;
 if(saved)next={action:'history',label:'Resume your saved session',reason:'Your unfinished work is preserved.'};
 else if(mistakes)next={action:'mistake-round',label:'Correct '+mistakes+' mistakes',reason:'Resolve missed questions, then verify with fresh practice.'};
 else if(academyWeak)next={action:'academy-review',label:'Review missed problems',reason:academyWeak+' computational topics need more practice.'};
 else if(weakest)next={action:'adaptive-key',key:weakest.key,label:'Practice '+weakest.title,reason:weakest.due?'This concept is due for review.':'More independent evidence is needed.'};
 else if(missingLab)next={action:'lab',family:missingLab,label:'Practice '+families[missingLab],reason:'A perfect first-pass fresh full worksheet is still needed.'};
 else if(!academyCount?.complete)next={action:'academy',label:'Continue problem solving',reason:academyCount?'Complete two distinct independent correct attempts per problem type.':'Problem-solving evidence is unavailable.'};
 else if(!qualifier.complete||!final.complete)next={action:'ace',label:'Review ACE challenges',reason:challenges.available.length?'Check eligible reserved forms before starting. Opening a form consumes it.':'No eligible reserved forms remain.'};
 else next={action:'mastery',label:'Maintain your mastery',reason:'All internal milestones are met. Keep knowledge fresh.'};
 return {milestones,completed:milestones.filter(m=>m.complete).length,ready:milestones.every(m=>m.complete),groups,moduleMap,retained:groups.filter(g=>g.mastered&&g.retained).length,due,last,scores,freshEarned,freshTotal,freshPct:percent(freshEarned,freshTotal),mistakes,academyWeak,saved,next,challenges,legacy:eligible.filter(r=>!tracked(r)).length};
}
const api={snapshot,independent,tracked,percent,uniqueHistory};
if(typeof module!=='undefined'&&module.exports){module.exports=api;return;}
root.ACEReadiness=api;
const originalAnalytics=M.analytics;
M.analytics=function(s,by,reg,now){return originalAnalytics({...s,history:uniqueHistory(s.history||[]).filter(independent)},by,reg,now);};
function current(){return snapshot({store,by:BY,registry:REG,mastery:M,families:G.families,forms:HOLD.forms,academy:root.academyFocusInfo?.(),mistakes:mistakeQueue().length,academyWeak:(root.academyWeakTopics?.()||[]).length,saved:unfinished().length});}
api.current=current;
const e=esc,pct=(n,d)=>percent(n,d)===null?'Not assessed':percent(n,d)+'%';
const bar=(n,d,label)=>d>0?'<progress class="rd-bar" max="'+d+'" value="'+Math.min(n,d)+'" aria-label="'+e(label)+'"></progress>':'<span class="rd-unknown">Evidence unavailable</span>';
const action=(n,cls='primary')=>n.action==='history'&&unfinished().length?btn('Resume saved session',unfinished()[0]===store.active?'resume':'resume-draft','data-id="'+e(unfinished()[0].id)+'"',cls):n.family?'<button class="'+cls+'" data-focus="lab" data-family="'+e(n.family)+'">'+e(n.label)+'</button>':btn(n.label,n.action,n.key?'data-key="'+e(n.key)+'"':'',cls);
function hero(s,compact=false){
 return '<section class="rd-hero panel" aria-label="ACE final readiness"><div class="rd-head"><div><span class="rd-kicker">ACE FINAL READINESS</span><h2>'+ (s.ready?'All internal criteria met':s.completed?'Building readiness':'Start building readiness')+'</h2><p>'+ (s.ready?'Maintain your skills with fresh and delayed practice.':(5-s.completed)+' milestones remaining. One step at a time.')+'</p></div><div class="rd-ring" style="--rd-angle:'+s.completed*72+'deg" aria-label="'+s.completed+' of 5 milestones complete"><div><strong>'+s.completed+'/5</strong><small>milestones</small></div></div></div>'+ (compact?btn('View final readiness','history','','primary'):'<div class="rd-next"><span class="rd-kicker">NEXT BEST ACTION</span><h3>'+e(s.next.label)+'</h3><p>'+e(s.next.reason)+'</p>'+action(s.next)+'</div>')+'</section>';
}
function metrics(s){
 const list=[['Fresh accuracy · 7 days',s.freshPct===null?'—':s.freshPct+'%',s.freshTotal?s.freshEarned+'/'+s.freshTotal+' new-scenario points':'No tracked fresh evidence'],['Latest independent score',s.last?Math.round(s.last.firstPct)+'%':'—',s.last?s.last.earned+'/'+s.last.total+' first-pass points':'Not yet assessed'],['Questions to correct',s.mistakes,'Correction progress is separate'],['Delayed recall',s.retained+'/'+s.groups.length,s.due+' concepts due for review']];
 return '<div class="rd-metrics">'+list.map(([l,v,d])=>'<div class="panel rd-metric"><small>'+e(l)+'</small><strong>'+e(String(v))+'</strong><span>'+e(d)+'</span></div>').join('')+'</div>';
}
function milestones(s){
 return '<section class="panel rd-section"><h2>Readiness milestones</h2><p>All five must be complete. This is not a prediction of your official grade.</p>'+s.milestones.map((m,i)=>'<div class="rd-row"><div class="rd-row-head"><b>'+e(m.name)+'</b><span>'+ (m.complete?'Complete':m.total===null?'Unavailable':i===4&&!s.milestones[3].complete?'Locked':m.done+'/'+m.total)+'</span></div>'+bar(m.done,m.total,m.name)+ '</div>').join('')+btn('Review challenge requirements','ace','','')+'</section>';
}
function curriculum(s){
 const make=items=>items.map(m=>'<details class="rd-module"><summary><span><b>'+e(modules[m.id]||m.id)+'</b><small>'+m.done+'/'+m.total+' concepts mastered</small></span><strong>'+pct(m.done,m.total)+'</strong></summary>'+bar(m.done,m.total,modules[m.id]||m.id)+'<div class="rd-concepts">'+m.groups.slice().sort((a,b)=>Number(a.mastered)-Number(b.mastered)||Number(b.due)-Number(a.due)).map(g=>'<div class="rd-concept"><span><b>'+e(g.title)+'</b><small>'+e(g.status)+(g.due?' · Due for review':'')+'</small></span>'+btn('Practice','adaptive-key','data-key="'+e(g.key)+'"')+'</div>').join('')+'</div></details>').join('');
 const all=Object.values(s.moduleMap).sort((a,b)=>a.id.localeCompare(b.id));
 return '<section class="panel rd-section"><h2>Curriculum mastery</h2><p>Open any module to see evidence and practice its concepts.</p><div class="rd-module-grid">'+make(all.filter(m=>Number(m.id)<=9))+'</div><details class="rd-supplement"><summary>Supplementary and integrated topics</summary><div class="rd-module-grid">'+make(all.filter(m=>Number(m.id)>9))+'</div></details></section>';
}
function trends(s){
 return '<section class="panel rd-section"><h2>Independent performance</h2><p>Latest 10 tracked, independent attempts. Corrections and assisted work are excluded.</p>'+ (s.scores.length?'<div class="rd-trends">'+s.scores.slice(-10).reverse().map(r=>'<div class="rd-trend"><span><b>'+e(r.label||'Practice')+'</b><small>'+e(new Date(r.time).toLocaleDateString())+' · '+r.earned+'/'+r.total+'</small></span>'+bar(r.earned,r.total,'First-pass score')+'<strong>'+Math.round(r.firstPct)+'%</strong></div>').join('')+'</div>':'<p>No independent evidence yet. Complete a practice round to establish your baseline.</p>')+'<details><summary>How evidence is counted</summary><p>Fresh accuracy is point-weighted across tracked independent attempts in the past seven days. Delayed recall is perfect performance at least 24 hours after an earlier perfect attempt; it does not guarantee transfer to unfamiliar questions. '+s.legacy+' legacy attempts lack first-response tracking. Exact corrections do not count toward independent mastery. No data is not a zero score. The five readiness gates are the existing ACE criteria, not a calibrated exam prediction.</p></details></section>';
}
const oldHome=home,oldHistory=historyView;
home=function(){return hero(current(),true)+oldHome();};
historyView=function(){const s=current();return '<div class="focus-page rd-page"><header class="focus-heading"><h1>Final readiness</h1><p>Know where you stand and what to do next.</p><button type="button" class="sync-link" data-cloud-sync><span id="cloud-sync-inline" role="status">Progress &amp; sync</span></button></header>'+hero(s)+metrics(s)+milestones(s)+curriculum(s)+trends(s)+'<details class="focus-details rd-previous"><summary>Study history, saved attempts and backup</summary>'+oldHistory().replaceAll('id="cloud-sync-inline"','class="rd-sync-secondary"')+'</details></div>';};
const oldAce=aceView;
aceView=function(){return hero(current(),true)+oldAce();};
render();
})(typeof globalThis!=='undefined'?globalThis:this);
