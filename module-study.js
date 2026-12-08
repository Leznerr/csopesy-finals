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
 const suffix=q.id.replace(/^V\d+-/,'').replace(/^RR\d+$/,'RR'),key=q.anchor+':'+suffix;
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
let selected='06',track='theory',scope='focused',answerMode='manual',feedback='immediate',minutes='0';
const e=esc;
function settings(){
 const c=ACETopic.catalog(STATIC,REG,selected),fixed=fixedFor(STATIC,selected,track,scope,seen(),0);
 const n=STATIC.filter(q=>q.module===selected&&kind(q)===track).length,gen=track==='problem'?c.families.length:0;
 return '<p class="ms-count" role="status"><b>'+fixed.length+' fixed questions'+(gen?' + '+gen+' fresh problem families':'')+'</b> · '+(track==='theory'?'Only concept-based multiple choice / multiple select.':scope==='focused'?'One representative of each repeated variant group; '+n+' fixed questions available in full-bank mode.':'All eligible fixed applied questions, plus fresh worksheets.')+'</p>';
}
function panel(){return '<section class="focus-card ms-panel" aria-label="Module focus exams"><div class="focus-kicker">NEW STUDY OPTION</div><h2>Conquer one module at a time</h2><p>Separate theory from calculations. Your existing exams remain available.</p><div class="ms-fields"><label for="ms-module">Module<select id="ms-module">'+moduleEntries().map(([id,n])=>'<option value="'+id+'" '+(selected===id?'selected':'')+'>'+id+' · '+e(n)+'</option>').join('')+'</select></label><label for="ms-track">Study mode<select id="ms-track"><option value="theory" '+(track==='theory'?'selected':'')+'>Theory / concepts only (MCQ)</option><option value="problem" '+(track==='problem'?'selected':'')+'>Problem solving only</option></select></label><div class="ms-problem" '+(track==='problem'?'':'hidden')+'><label for="ms-scope">Practice volume<select id="ms-scope"><option value="focused" '+(scope==='focused'?'selected':'')+'>Focused · fewer repetitive variants</option><option value="all" '+(scope==='all'?'selected':'')+'>Complete problem bank</option></select></label><label for="ms-answer">Answer method<select id="ms-answer"><option value="manual" '+(answerMode==='manual'?'selected':'')+'>From scratch · type the answers</option><option value="choices" '+(answerMode==='choices'?'selected':'')+'>Choose answers · tap blank cells</option></select></label><small>Choice-assisted worksheets are learning practice, not independent ACE mastery. Original MCQs keep their options. Unsupported answer formats remain manual.</small></div><label for="ms-feedback">Feedback<select id="ms-feedback"><option value="immediate" '+(feedback==='immediate'?'selected':'')+'>Learn as you go</option><option value="deferred" '+(feedback==='deferred'?'selected':'')+'>Mock exam · after submission</option></select></label><label class="ms-time" '+(feedback==='deferred'?'':'hidden')+' for="ms-minutes">Time limit<select id="ms-minutes">'+[0,30,60,130,180,300].map(n=>'<option value="'+n+'" '+(minutes===String(n)?'selected':'')+'>'+(n?n+' minutes':'Untimed')+'</option>').join('')+'</select></label></div><div id="ms-count">'+settings()+'</div><button type="button" class="primary" data-ms-start>Start module focus</button></section>';}
function wrap(fn){return function(){const html=fn.apply(this,arguments);return html.includes('class="focus-page"')?html.replace(/(<div class="focus-page">[\s\S]*?<\/h1>)/, '$1') .replace(/(<div class="focus-page">)/,'$1'+panel()):panel()+html;};}
const oldTopic=topicView,oldMocks=mockLibrary;
topicView=wrap(oldTopic);mockLibrary=wrap(oldMocks);
const oldConfigure=configureFeedback;configureFeedback=function(r){return r.moduleStudyTrack?r:oldConfigure(r);};
document.addEventListener('change',ev=>{const t=ev.target;if(!t.id?.startsWith('ms-'))return;
 if(t.id==='ms-module')selected=t.value;else if(t.id==='ms-track')track=t.value;else if(t.id==='ms-scope')scope=t.value;else if(t.id==='ms-answer')answerMode=t.value;else if(t.id==='ms-feedback')feedback=t.value;else if(t.id==='ms-minutes')minutes=t.value;
 const p=t.closest('.ms-panel');if(p){p.querySelector('.ms-problem').hidden=track!=='problem';p.querySelector('.ms-time').hidden=feedback!=='deferred';p.querySelector('#ms-count').innerHTML=settings();}
});
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-ms-start]');if(!b)return;try{const p=b.closest('.ms-panel');selected=p.querySelector('#ms-module').value;track=p.querySelector('#ms-track').value;scope=p.querySelector('#ms-scope').value;answerMode=p.querySelector('#ms-answer').value;feedback=p.querySelector('#ms-feedback').value;minutes=p.querySelector('#ms-minutes').value;
 const saved=unfinished().find(r=>r.moduleStudyTrack===track&&r.topicModule===selected&&r.answerMode===(track==='theory'?'manual':answerMode)&&r.moduleStudyScope===scope&&r.feedbackTiming===feedback);
 if(saved){if(saved===store.active)go('exam');else resumeDraft(saved.id);return;}
 const x=build({bank:STATIC,registry:REG,generator:G,topic:ACETopic,engine:E,modules,module:selected,track,scope,answerMode,feedback,minutes:Number(minutes),seed:Date.now()>>>0,seen:seen()});x.records.forEach(register);activateNew(x.run);
 }catch(err){notice=err.message;showNotice();}});
const oldResults=results;results=function(opts){const html=oldResults(opts),r=store.history.find(x=>x.id===reviewId)||store.history.at(-1);if(opts?.embedded||!r?.moduleStudyTrack)return html;return '<section class="panel ms-result"><h2>'+e(modules[r.topicModule])+' · '+(r.moduleStudyTrack==='theory'?'Theory':'Problem solving')+'</h2><p>'+ (r.answerMode==='choices'?'Choice-assisted practice · excluded from independent mastery.':'First-pass results are preserved.')+'</p>'+btn('Continue module focus','topic','','primary')+'</section>'+html;};
render();
})(typeof globalThis!=='undefined'?globalThis:this);
