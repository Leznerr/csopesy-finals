/* Optional module-only exams and answer-choice practice. Academic records are never rewritten. */
(function(root){
'use strict';
// Applied multiple-choice items from the original lecture bank. All other T items are concept questions.
const applied=new Set(('T076 T094 T097 T098 T119 T128 T137 T138 T139 T145 T146 T175 T176 T190 T206 T207 T210 T211 T212 T213 T217 T218 T219 T222 T223 T224 T234 T235 T249 T250 T252 T257 T282 T299 T302 T306 T315').split(' '));
const eligible=q=>!q.examOnly&&!q.heldout;
const kind=q=>!eligible(q)?null:q.id.startsWith('T')&&['mc','multi'].includes(q.type)&&!applied.has(q.id)?'theory':'problem';
function hash(s){let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
function shuffle(a,seed){let out=[...a],s=seed>>>0;for(let i=out.length-1;i>0;i--){s=(Math.imul(s,1664525)+1013904223)>>>0;let j=s%(i+1);[out[i],out[j]]=[out[j],out[i]];}return out;}
function fixedFor(bank,module,track,scope='focused',seen={},seed=0){
 const all=bank.filter(q=>q.module===module&&kind(q)===track);
 if(track==='theory'||scope==='all')return all;
 // Keep a complete shared RR scenario together. For other repeated variants select one per question family.
 const groups=new Map(),fixed=[];
 for(const q of all){if(!/^V\d+-/.test(q.id)){fixed.push(q);continue;}
 const suffix=q.id.replace(/^V\d+-/,'').replace(/^RR\d+$/,'RR').replace(/^G[56]$/,'G56'),key=q.anchor+':'+suffix;
 const variants=groups.get(key)||new Map();groups.set(key,variants);
 const scenario=q.id.match(/^V\d+/)[0],items=variants.get(scenario)||[];variants.set(scenario,items);items.push(q);}
 for(const variants of groups.values()){const a=shuffle([...variants.values()],seed).sort((x,y)=>x.reduce((n,q)=>n+(seen[q.id]||0),0)/x.length-y.reduce((n,q)=>n+(seen[q.id]||0),0)/y.length);fixed.push(...a[0]);}
 return fixed;
}
function build({bank,registry,generator,topic,engine,modules,module,track,scope='focused',answerMode='manual',feedback='immediate',minutes=0,seed=0,seen={},now=Date.now()}){
 if(!Object.hasOwn(modules,module)||!['theory','problem'].includes(track)||!['focused','all'].includes(scope)||!['manual','choices'].includes(answerMode)||!['immediate','deferred'].includes(feedback)||!generator.validSeed(seed)||!Number.isInteger(minutes)||minutes<0||minutes>300)throw Error('Invalid module study settings.');
 if(track==='theory')answerMode='manual';
 const c=topic.catalog(bank,registry,module),fixed=fixedFor(bank,module,track,scope,seen,seed),records=[],sections=[],ids=[];
 const add=(name,qs)=>{if(!qs.length)return;sections.push({name,start:ids.length,end:ids.length+qs.length});ids.push(...qs.map(q=>q.id));};
 if(track==='theory')add('Concepts and theory',shuffle(fixed,seed));
 else{
 add('Fixed applied questions and worksheets',fixed);
 for(const [i,k] of c.families.entries()){const b=generator.generate(k,generator.seedMix(seed,i));if(b.records.some(q=>q.module!==module))throw Error('Generated question is outside this module.');records.push(...b.records);add(generator.families[k],b.records);}
 }
 if(!ids.length)throw Error(track==='problem'?'No computational problems are available for this module. Choose Theory instead.':'No theory questions are available for this module.');
 if(ids.length>1000||new Set(ids).size!==ids.length)throw Error('Invalid question selection.');
 const label=modules[module]+' · '+(track==='theory'?'Theory only':'Problem solving · '+(answerMode==='choices'?'Choices':'Manual'));
 return {records,run:{id:seed+'-module-study-'+now,mode:'topic',label,topicModule:module,topicKey:'study:'+track,moduleStudyTrack:track,moduleStudyScope:scope,answerMode,feedbackTiming:feedback,assisted:answerMode==='choices',seed,generated:records.length>0,ids,sections,answers:{},checked:{},flags:{},index:0,started:now,deadline:feedback==='deferred'&&minutes?now+minutes*60000:null}};
}
function choices(correct,{domain=[],valid=x=>String(x)===String(correct),seed=0,tolerance=0}={}){
 const answer=String(correct??'');if(!answer.trim()||!valid(answer))return null;
 let alternatives=domain.map(String).filter(x=>x.trim()&&!valid(x));
 const unique=a=>[...new Set(a)];
 if(domain.length){alternatives=unique(alternatives);if(!alternatives.length)return null;return shuffle([answer,...alternatives],seed);}
 if(/^[-+]?\d+(?:\.\d+)?$/.test(answer)&&Number.isFinite(Number(answer))){
  if(/^[-+]?\d+$/.test(answer)){try{const n=BigInt(answer),step=BigInt(Math.max(1,Math.ceil(tolerance*2)));for(const d of [1n,-1n,2n,-2n,3n,4n]){const x=n+d*step;if(n>=0n&&x<0n)continue;alternatives.push(String(x));}}catch{}}
  else{const n=Number(answer),dec=answer.split('.')[1].length,step=Math.max(10**(-Math.min(dec,8)),tolerance*2,Number.EPSILON*Math.max(1,Math.abs(n))*4);for(const d of [1,-1,2,-2,3,4]){const x=n+d*step;if(n>=0&&x<0)continue;alternatives.push(String(Number(x.toPrecision(14))));}}
 }else if(/^0x[0-9a-f]+$/i.test(answer)){try{const n=BigInt(answer);for(const d of [1n,-1n,16n,-16n,256n])if(n+d>=0n)alternatives.push('0x'+(n+d).toString(16).toUpperCase().padStart(answer.length-2,'0'));}catch{}}
 else if(/^P\d+$/i.test(answer)){const n=Number(answer.slice(1));alternatives=[1,2,3,4,5,6,7,8].filter(x=>x!==n).map(x=>'P'+x);}
 else if(/^[FH]$/i.test(answer))alternatives=[answer.toUpperCase()==='F'?'H':'F'];
 else if(/^(Free|Idle)$/i.test(answer))alternatives=['P1','P2','P3'];
 else if(/^[-]$/.test(answer))alternatives=['0','1','2'];
 else if(/^(true|false|yes|no)$/i.test(answer))alternatives=[({true:'false',false:'true',yes:'no',no:'yes'})[answer.toLowerCase()]];
 else if(/^[\w-]+(?:\s*[,; ]\s*[\w-]+){1,20}$/.test(answer)){const parts=answer.split(/[,; ]+/);if(parts.every(x=>/^P\d+$|^-?\d+$/.test(x))){const sep=answer.includes(',')?', ':answer.includes(';')?'; ':' ';for(let i=1;i<parts.length;i++){const a=[...parts];[a[0],a[i]]=[a[i],a[0]];alternatives.push(a.join(sep));}}}
 alternatives=unique(alternatives).filter(x=>x.trim()&&!valid(x));
 if(!alternatives.length)return null;
 return shuffle([answer,...shuffle(alternatives,seed^0x9e3779b9).slice(0,3)],seed);
}
function questionChoices(q,k,engine,seed){
 const grid=q.type==='grid',correct=grid?q.answer[k]:q.answer;
 if(correct===undefined||correct===null)return null;
 let domain=grid?q.cellOptions||[]:[];
 if(grid&&q.rows.includes('Fault/Hit'))domain=q.rows[Math.floor(k/q.columns.length)]==='Fault/Hit'?['F','H']:domain.filter(x=>x!=='F'&&x!=='H');
 const valid=x=>grid?engine.grade(q,q.answer.map((v,i)=>i===k?x:v)).marks[k]:engine.grade(q,x).earned===q.points;
 return choices(correct,{domain,valid,seed:hash(q.id+':'+seed+':'+k),tolerance:q.tolerance??1e-9});
}
const api={kind,fixedFor,build,choices,questionChoices,hash};
if(typeof module!=='undefined'&&module.exports){module.exports=api;return;}
root.ACEModuleStudy=api;
let selected=null,track='theory',scope='focused',answerMode='manual',feedback='immediate',minutes='0';
const e=esc,stageName={theory:'Theory & concepts',choices:'Problem solving · MCQ',manual:'Essential problem solving'};
function snapshot(){return root.ACEModuleJourney.journey({bank:STATIC,by:BY,registry:REG,generator:G,topic:ACETopic,engine:E,study:api,modules,history:store.history,saved:unfinished(),essential:{api:root.ACEEssential,env:essentialEnv()}});}
api.journey=snapshot;
function current(s){if(!s.rows.some(m=>m.id===selected))selected=s.next?.id||s.rows[0].id;return s.rows.find(m=>m.id===selected);}
const stageRun=(m,k)=>unfinished().find(r=>r.topicModule===m&&root.ACEModuleJourney.stageKey(r)===k);
function settings(){
 const c=ACETopic.catalog(STATIC,REG,selected),fixed=fixedFor(STATIC,selected,track,scope,seen(),0),n=STATIC.filter(q=>q.module===selected&&kind(q)===track).length,gen=track==='problem'?c.families.length:0;
 return '<p class="ms-count" role="status"><b>'+fixed.length+' fixed questions'+(gen?' + '+gen+' fresh problem families':'')+'</b> · '+(track==='theory'?'All eligible conceptual MCQs and multi-select.':scope==='focused'?'Extra reinforcement only; '+n+' fixed questions in full-bank mode.':'All eligible applied questions, plus fresh worksheets.')+'</p>';
}
const checkpointText=x=>x.essential?x.essential.filter(s=>s.mastered).length+'/'+x.essential.length+' skills mastered':!x.available?'Not applicable':!x.latest?'Not started':x.complete?'Passed · 100%':x.latest.pct+'% first pass'+(x.latest.expired?' · time expired':'');
function stageCard(m,k,n){
 const x=m.checkpoints[k],saved=stageRun(m.id,k),optional=k==='choices',status=x.complete?'complete':saved?'resume':x.latest?'practice':'new';
 const desc=k==='theory'?'Definitions, principles and scenarios.':optional?'Practice one skill using answer choices.':'Solve one skill at a time, without choices.';
 const recommended=m.next.stage===k&&(!m.complete||m.next.type==='resume'),latest=x.latest&&store.history.find(r=>r.id===x.latest.id),correcting=latest&&correctionState(latest).remaining.length>0;
 const action=recommended&&!correcting?'<span class="ms-stage-next">Next</span>':'<button type="button" data-ms-stage="'+k+'" aria-label="'+e((saved?'Resume ':x.complete?'Review ':'Start ')+stageName[k])+'">'+(saved?'Resume':x.complete?'Review':'Start')+'</button>';
 return '<article class="ms-stage" data-state="'+status+'"><span class="ms-step-number" aria-hidden="true">'+(x.complete?'✓':n)+'</span><div class="ms-stage-copy"><div class="ms-stage-top"><h3>'+e(stageName[k])+'</h3><span class="ms-status">'+e(saved?'Saved attempt':checkpointText(x))+'</span></div><p>'+e(desc)+(optional?' Optional.':' Required.')+'</p></div>'+action+'</article>';
}
function nextMarkup(m,s){
 if(m.next.type==='resume')return '<div class="ms-next"><small>YOUR NEXT STEP</small><h3>Resume '+e(root.ACEEssential.byKey[stageRun(m.id,m.next.stage)?.essentialKey]?.title||stageName[m.next.stage])+'</h3><p>Continue your saved module attempt.</p><button type="button" class="primary" data-ms-stage="'+m.next.stage+'">Resume study</button></div>';
 if(m.complete){let next=s.rows.find(x=>!x.complete&&Number(x.id)>Number(m.id))||s.rows.find(x=>!x.complete);return '<div class="ms-next"><small>MODULE CONQUERED</small><h3>All required practice checkpoints passed.</h3><p>Move on, or review to maintain recall.</p>'+(next?'<button type="button" class="primary" data-ms-open="'+next.id+'">Next · '+e(next.name)+'</button>':btn('Continue to ACE readiness','history','','primary'))+'</div>';}
 const k=m.next.stage,x=m.checkpoints[k];if(k==='manual'&&m.skills?.length){const next=m.skills.find(z=>!z.mastered);if(next)return '<div class="ms-next"><small>YOUR NEXT SKILL</small><h3>'+e(next.title)+'</h3><p>'+m.skills.filter(z=>z.mastered).length+' of '+m.skills.length+' essential skills mastered. '+(next.attempts?'Try a fresh scenario after reviewing your mistakes.':'Solve independently; then move on.')+'</p><button type="button" class="primary" data-ms-stage="manual">'+(next.attempts?'Try fresh problem':'Start essential problem')+'</button></div>';}
 const r=x.latest&&store.history.find(r=>r.id===x.latest.id),remaining=r?correctionState(r).remaining.length:0;
 return '<div class="ms-next"><small>YOUR NEXT STEP</small><h3>'+e(remaining?'Correct mistakes in '+stageName[k]:stageName[k])+'</h3><p>'+e(remaining?remaining+' missed or partial questions. Correct them, then retake the checkpoint.':k==='theory'?'Build a complete foundation before solving.':k==='choices'?'Optional guided practice before working independently.':'Demonstrate independent first-pass problem solving.')+'</p>'+(remaining?btn('Correct '+remaining+' mistakes','mistake-round','data-id="'+e(r.id)+'"','primary'):'<button type="button" class="primary" data-ms-stage="'+k+'">'+(x.latest?'Retake checkpoint':'Start '+(k==='theory'?'theory':k==='choices'?'guided problems':'independent problems'))+'</button>')+'</div>';
}
function skillsMarkup(m){if(!m.skills?.length)return '';const done=m.skills.filter(x=>x.mastered).length;return '<details class="ms-skills"><summary>Essential skills · '+done+'/'+m.skills.length+'</summary><progress max="'+m.skills.length+'" value="'+done+'" aria-label="Essential skills mastered"></progress><div class="ms-skill-list">'+m.skills.map(x=>'<div class="ms-skill"><span><b>'+e(x.title)+'</b><small>'+e(x.mastered?'Mastered':x.latest?'Needs reinforcement · '+x.latest.pct+'%':'Not started')+'</small></span><button type="button" data-ms-skill="'+x.key+'">'+(x.mastered?'Review':'Start')+'</button></div>').join('')+'</div>'+(m.checkpoints.manual.legacyComplete?'<small>Previous full-bank checkpoint passed; retained in Progress. New essential evidence is tracked separately.</small>':'')+'</details>';}
function journeyBody(m,s){
 const stages=['theory','choices','manual'].filter(k=>m.checkpoints[k].available);
 const title='<div class="ms-module-heading"><div><span class="focus-kicker">MODULE '+m.id+'</span><h3 id="ms-active-title" tabindex="-1">'+e(m.name)+'</h3><p>'+m.done+' of '+m.required.length+' required checkpoints complete</p></div><button type="button" data-focus="notes" data-module="'+m.id+'">Read notes</button></div>';
 return title+nextMarkup(m,s)+'<h3 class="ms-section-label">Learning steps</h3><div class="ms-stage-list">'+stages.map((k,i)=>stageCard(m,k,i+1)).join('')+'</div>'+skillsMarkup(m)+'<details class="ms-help"><summary>How mastery is measured</summary><p>Pass theory and each essential skill independently with 100% first-pass accuracy on a fresh scenario. Correct or practice only the skills you miss. Guided choices are optional. Previous results are retained; these practice milestones are not formal ACE readiness.</p></details>';
}
function overview(s){return '<div class="ms-overview"><div><span>Core modules conquered</span><strong>'+s.coreDone+' <small>/ '+s.coreTotal+'</small></strong><progress max="'+(s.coreTotal||1)+'" value="'+s.coreDone+'" aria-label="Core modules conquered"></progress><button type="button" class="ms-roadmap-jump" data-ms-roadmap>View all modules</button></div></div>';}
function mapMarkup(s){
 const row=m=>{const active=m.id===selected,started=m.done>0||store.history.some(r=>r.topicModule===m.id&&r.moduleStudyTrack)||Object.values(m.checkpoints).some(x=>x.latest)||!!stageRun(m.id,'theory')||!!stageRun(m.id,'choices')||!!stageRun(m.id,'manual'),state=m.complete?'complete':started?'progress':'new',label=m.complete?'Conquered':started?'In progress · '+m.done+'/'+m.required.length:'Not started';return '<button type="button" data-ms-open="'+m.id+'" data-module-state="'+state+'" '+(active?'aria-current="true"':'')+'><span class="ms-map-index" aria-hidden="true">'+(m.complete?'✓':m.id)+'</span><span class="ms-map-copy"><b>'+e(m.name)+'</b><small>'+e(label)+'</small></span><span class="ms-map-arrow" aria-hidden="true">›</span></button>';};
 return '<nav class="ms-map" id="ms-roadmap" aria-label="Module roadmap"><h3>Core modules</h3><div class="ms-map-list">'+s.rows.filter(m=>Number(m.id)<=9).map(row).join('')+'</div><details class="ms-extra" '+(Number(selected)>9?'open':'')+'><summary>Supplementary modules · '+s.extraDone+'/'+s.extraTotal+'</summary><div class="ms-map-list">'+s.rows.filter(m=>Number(m.id)>9).map(row).join('')+'</div></details></nav>';
}
function panel(){
 const s=snapshot(),m=current(s);
 return '<section class="focus-card ms-panel" aria-label="Module focus exams">'+overview(s)+'<input type="hidden" id="ms-module" value="'+e(m.id)+'"><div class="ms-layout"><div class="ms-workspace"><div id="ms-journey-body">'+journeyBody(m,s)+'</div><details class="ms-custom"><summary>More study options</summary><div class="ms-quick"><button type="button" data-focus="round" data-module="'+m.id+'">Quick theory practice (up to 12 questions)</button></div>'+customSettings()+'</details></div>'+mapMarkup(s)+'</div></section>';
}
function customSettings(){return '<div class="ms-custom-settings"><h3>Custom assessment</h3><div class="ms-fields"><label for="ms-track">Study mode<select id="ms-track"><option value="theory" '+(track==='theory'?'selected':'')+'>Theory / concepts only (MCQ)</option><option value="problem" '+(track==='problem'?'selected':'')+'>Problem solving only</option></select></label><div class="ms-problem" '+(track==='problem'?'':'hidden')+'><label for="ms-scope">Practice volume<select id="ms-scope"><option value="focused" '+(scope==='focused'?'selected':'')+'>Extra practice · representative variants</option><option value="all" '+(scope==='all'?'selected':'')+'>Complete problem bank</option></select></label><label for="ms-answer">Answer method<select id="ms-answer"><option value="manual" '+(answerMode==='manual'?'selected':'')+'>From scratch · type the answers</option><option value="choices" '+(answerMode==='choices'?'selected':'')+'>Choose answers · tap blank cells</option></select></label><small>Original MCQs retain their options. Unsupported answer formats remain manual.</small></div><label for="ms-feedback">Feedback<select id="ms-feedback"><option value="immediate" '+(feedback==='immediate'?'selected':'')+'>Learn as you go</option><option value="deferred" '+(feedback==='deferred'?'selected':'')+'>Mock exam · after submission</option></select></label><label class="ms-time" '+(feedback==='deferred'?'':'hidden')+' for="ms-minutes">Time limit<select id="ms-minutes">'+[0,30,60,130,180,300].map(n=>'<option value="'+n+'" '+(minutes===String(n)?'selected':'')+'>'+(n?n+' minutes':'Untimed')+'</option>').join('')+'</select></label></div><div id="ms-count">'+settings()+'</div><button type="button" class="primary" data-ms-start>Start customized assessment</button></div>';}
const oldTopic=topicView;
topicView=function(){const old=oldTopic(),advanced=old.match(/<details class="focus-details focus-advanced">[\s\S]*<\/details>(?=<\/div>$)/);return '<div class="focus-page"><div class="focus-heading"><h1>Study modules</h1></div>'+panel()+(advanced?advanced[0].replace('More practice options','Additional practice tools'):'')+'</div>';};
const oldConfigure=configureFeedback;configureFeedback=function(r){return r.moduleStudyTrack?r:oldConfigure(r);};
function syncForm(p){const value=p.querySelector('#ms-module').value;if(Object.hasOwn(modules,value))selected=value;else p.querySelector('#ms-module').value=selected;track=p.querySelector('#ms-track').value;scope=p.querySelector('#ms-scope').value;answerMode=p.querySelector('#ms-answer').value;feedback=p.querySelector('#ms-feedback').value;minutes=p.querySelector('#ms-minutes').value;p.querySelector('.ms-problem').hidden=track!=='problem';p.querySelector('.ms-time').hidden=feedback!=='deferred';p.querySelector('#ms-count').innerHTML=settings();const s=snapshot();p.querySelector('#ms-journey-body').innerHTML=journeyBody(current(s),s);p.querySelector('.ms-quick button').dataset.module=selected;for(const b of p.querySelectorAll('.ms-map-list button'))if(b.dataset.msOpen===selected)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current');}
const oldRestore=restoreFields;restoreFields=function(x){oldRestore(x);const p=document.querySelector('.ms-panel');if(!p||!x)return;if(x.fields?.['ms-module'])syncForm(p);else if(Object.hasOwn(modules,x.topicModule)){p.querySelector('#ms-module').value=x.topicModule;syncForm(p);const advanced=document.querySelector('.focus-advanced');if(advanced)advanced.open=true;}};
document.addEventListener('change',ev=>{const t=ev.target;if(!t.id?.startsWith('ms-'))return;const p=t.closest('.ms-panel');if(p)syncForm(p);});
function resume(r){if(r===store.active)act('resume',{dataset:{}});else resumeDraft(r.id);}
function startEssential(key,mode='manual'){const P=root.ACEEssential,env=essentialEnv(),spec=P.byKey[key];if(!spec||spec.module!==selected)throw Error('Invalid essential skill');const draft=unfinished().find(r=>r.essentialKey===key&&r.answerMode===mode);if(draft){resume(draft);return;}const seed=P.freshSeed(key,Date.now()>>>0,[...store.history,...unfinished()],env),records=P.build(key,seed,env);records.forEach(register);const now=Date.now();activateNew({id:seed+'-essential-'+key+'-'+now,mode:'topic',label:modules[selected]+' · '+spec.title,topicModule:selected,topicKey:'study:problem',moduleStudyTrack:'problem',moduleStudyScope:'essential',essentialKey:key,answerMode:mode,feedbackTiming:mode==='manual'?'deferred':'immediate',assisted:mode==='choices',seed,generated:true,ids:records.map(q=>q.id),sections:[{name:spec.title,start:0,end:records.length}],answers:{},checked:{},flags:{},index:0,started:now,deadline:null});}
function start(){const duration=feedback==='deferred'?Number(minutes):0;const saved=unfinished().find(r=>r.moduleStudyTrack===track&&r.topicModule===selected&&r.answerMode===(track==='theory'?'manual':answerMode)&&r.moduleStudyScope===scope&&r.feedbackTiming===feedback&&((r.deadline?r.deadline-r.started:0)===duration*60000));if(saved){resume(saved);return;}
 const x=build({bank:STATIC,registry:REG,generator:G,topic:ACETopic,engine:E,modules,module:selected,track,scope,answerMode,feedback,minutes:duration,seed:Date.now()>>>0,seen:seen()});x.records.forEach(register);activateNew(x.run);
}
function open(m){if(!Object.hasOwn(modules,m))return;selected=m;if(view==='topic'){const p=document.querySelector('.ms-panel');if(p){p.querySelector('#ms-module').value=m;syncForm(p);const h=p.querySelector('#ms-active-title');h.focus({preventScroll:true});h.scrollIntoView({block:'start',behavior:'auto'});return;}}go('topic');}
api.open=open;
const oldAct=act;act=function(a,b){if((a==='module-exam'||a==='lesson-exam')&&view==='topic'&&Object.hasOwn(modules,b.dataset.module)){const p=document.querySelector('.ms-panel'),advanced=document.querySelector('.focus-advanced');if(p){p.querySelector('#ms-module').value=b.dataset.module;syncForm(p);}if(advanced)advanced.open=true;}return oldAct(a,b);};
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-ms-start],[data-ms-stage],[data-ms-open],[data-ms-roadmap],[data-ms-skill]');if(!b||b.disabled)return;try{
 if(b.hasAttribute('data-ms-roadmap')){const target=document.querySelector('.ms-map [aria-current=true]')||document.querySelector('.ms-map button');if(target){target.focus({preventScroll:true});target.scrollIntoView({block:'center',behavior:'auto'});}return;}
 if(b.dataset.msOpen){open(b.dataset.msOpen);return;}if(b.dataset.msSkill){startEssential(b.dataset.msSkill);return;}
 if(b.dataset.msStage){const k=b.dataset.msStage;const saved=stageRun(selected,k);if(saved){resume(saved);return;}const m=current(snapshot());if(k!=='theory'&&m.skills?.length){const skill=m.skills.find(x=>!x.mastered)||m.skills[0];startEssential(skill.key,k==='choices'?'choices':'manual');return;}track=k==='theory'?'theory':'problem';answerMode=k==='choices'?'choices':'manual';scope='focused';feedback=k==='manual'?'deferred':'immediate';minutes='0';start();return;}
 const p=b.closest('.ms-panel');syncForm(p);start();
 }catch(err){notice=err.message;showNotice();}});
function shortcut(){const s=snapshot(),m=s.next||s.rows[0];return '<section class="panel ms-shortcut"><div><span class="focus-kicker">MODULE JOURNEY</span><h2>'+e(s.next?m.name:'All module checkpoints complete')+'</h2><p>'+s.coreDone+'/'+s.coreTotal+' core modules conquered · '+e(s.next?(m.next.type==='resume'?'Resume saved attempt':stageName[m.next.stage]||'Continue practice'):'Continue with ACE readiness')+'</p></div><button type="button" data-ms-open="'+m.id+'" class="primary">Continue studying</button></section>';}
const oldHome=home;home=function(){const s=snapshot(),html=oldHome().replace(/\d+\/9 core modules practiced/,s.coreDone+'/'+s.coreTotal+' core modules conquered');if(unfinished().length)return html;return html.replace(/<section class="focus-card">[\s\S]*?<\/section>/g,card=>card.includes('data-focus="round"')?shortcut().replace('class="panel ms-shortcut"','class="focus-card ms-shortcut"').replace('</section>', '<button type="button" class="focus-link" data-focus="round" data-module="'+(snapshot().next||snapshot().rows[0]).id+'">Quick practice</button></section>'):card);};
const oldHistory=historyView;historyView=function(){const html=oldHistory();return html.replace(/(<\/header>)/,'$1'+shortcut());};
const oldResults=results;results=function(opts){const html=oldResults(opts),r=store.history.find(x=>x.id===reviewId)||store.history.at(-1);if(opts?.embedded||!r?.moduleStudyTrack)return html;const s=snapshot(),m=s.rows.find(m=>m.id===r.topicModule),p=M.report(r,BY),remaining=correctionState(r).remaining.length;if(r.essentialKey){const skill=m?.skills?.find(x=>x.key===r.essentialKey),mastered=skill?.mastered;return '<section class="panel ms-result"><div class="focus-kicker">ESSENTIAL MASTERY</div><h2>'+e(skill?.title||r.label)+'</h2><p><b>'+p.earned+'/'+p.total+' first-pass points.</b> '+e(r.assisted?'Guided attempt · not independent mastery.':mastered?'Skill mastered. Continue to your next skill.':'Review missed answers, then try a fresh scenario for this skill.')+'</p><button type="button" class="primary" data-ms-open="'+r.topicModule+'">Continue module journey</button></section>'+html;}return '<section class="panel ms-result"><div class="focus-kicker">MODULE CHECKPOINT</div><h2>'+e(modules[r.topicModule])+' · '+e(stageName[root.ACEModuleJourney.stageKey(r)])+'</h2><p><b>'+p.earned+'/'+p.total+' first-pass points.</b> '+e(r.assisted?'Assisted practice · not independent mastery.':remaining?'Correct missed answers, then retake to verify.':m?.complete?'Required module checkpoints complete.':'Continue your module journey.')+'</p><button type="button" class="primary" data-ms-open="'+r.topicModule+'">Return to module journey</button></section>'+html;};
render();
})(typeof globalThis!=='undefined'?globalThis:this);
