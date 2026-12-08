/* Module journey: separate local practice checkpoints from formal ACE readiness. */
(function(root){
'use strict';
const own=(x,k)=>Object.prototype.hasOwnProperty.call(x||{},k);
const variantKey=id=>id.replace(/^V\d+-/,'V:');
const stageKey=r=>r.moduleStudyTrack==='theory'?'theory':r.moduleStudyTrack==='problem'?(r.answerMode==='choices'?'choices':'manual'):null;
function journey({bank,by,registry,generator,topic,engine,study,modules,history=[],saved=[],essential=null}){
 const eligible=bank.filter(q=>!q.examOnly&&!q.heldout),recent=[...new Map(history.map(r=>[r.id,r])).values()].sort((a,b)=>(b.finished||b.started)-(a.finished||a.started));
 const draft=saved.filter(r=>r.moduleStudyTrack&&own(modules,r.topicModule));
 function result(r,module,track,expected,families){
  if(!r||r.evidenceVersion!==1||r.mode!=='topic'||r.exactCorrection||!Array.isArray(r.ids)||!r.ids.length||new Set(r.ids).size!==r.ids.length||!r.finished||!r.firstAnswers)return null;
  if(r.ids.some(id=>!by[id]||by[id].module!==module||study.kind(by[id])!==track))return null;
  const ids=new Set(r.ids),keys=new Set(r.ids.map(variantKey));
  if(expected.some(id=>!keys.has(variantKey(id))))return null;
  // A focused RR assessment must include all questions from one coherent scenario.
  const rr=expected.filter(id=>/^V\d+-RR\d+$/.test(id));
  if(rr.length){const prefixes=new Set(r.ids.filter(id=>/^V\d+-RR\d+$/.test(id)).map(id=>id.split('-')[0]));if(![...prefixes].some(p=>rr.every(id=>ids.has(id.replace(/^V\d+/,p)))))return null;}
  if(track==='problem'){if(!generator.validSeed(r.seed))return null;for(const [i,k] of families.entries()){const batch=generator.generate(k,generator.seedMix(r.seed,i));if(batch.records.some(q=>!ids.has(q.id)))return null;}}
  let earned=0,total=0;for(const id of r.ids){const q=by[id],g=engine.grade(q,own(r.firstAnswers,id)?r.firstAnswers[id]:undefined);earned+=g.earned;total+=g.total;}
  return {id:r.id,earned,total,pct:total?Math.round(1000*earned/total)/10:null,complete:total>0&&earned===total&&!r.expired,expired:!!r.expired,at:r.finished,assisted:!!r.assisted};
 }
 const rows=Object.entries(modules).sort(([a],[b])=>Number(a)-Number(b)).map(([id,name])=>{
  const c=topic.catalog(bank,registry,id),theory=eligible.filter(q=>q.module===id&&study.kind(q)==='theory'),problems=eligible.filter(q=>q.module===id&&study.kind(q)==='problem');
  const available={theory:theory.length>0,choices:problems.length>0||c.families.length>0,manual:problems.length>0||c.families.length>0};
  const checkpoints={};
  for(const key of ['theory','choices','manual']){
   if(!available[key]){checkpoints[key]={available:false,latest:null,complete:false};continue;}
   const track=key==='theory'?'theory':'problem',expected=(key==='theory'?theory:problems).map(q=>q.id);
   let latest=null;for(const r of recent){if(r.topicModule!==id||stageKey(r)!==key||(key==='choices'?r.assisted!==true:!!r.assisted))continue;latest=result(r,id,track,expected,track==='problem'?c.families:[]);if(latest)break;}
   checkpoints[key]={available:true,latest,complete:!!latest?.complete};
  }
  const skills=essential?essential.api.progress(id,history,essential.env,engine):[];if(skills.length){const old=checkpoints.manual;available.manual=available.choices=true;checkpoints.manual={...old,available:true,legacyComplete:old.complete,latest:null,complete:skills.every(x=>x.mastered),essential:skills};}
 const required=['theory','manual'].filter(k=>available[k]),complete=required.length>0&&required.every(k=>checkpoints[k].complete);
  const done=required.filter(k=>checkpoints[k].complete).length;
  const pending=draft.find(r=>r.topicModule===id);
  let next=pending?{type:'resume',stage:stageKey(pending),id:pending.id}:complete?{type:'next'}:!checkpoints.theory.complete&&available.theory?{type:'start',stage:'theory'}:!skills.length&&available.choices&&!checkpoints.choices.latest&&!checkpoints.manual.latest?{type:'start',stage:'choices'}:{type:'start',stage:'manual'};
  return {id,name,available,checkpoints,required,done,complete,next,skills,theoryCount:theory.length,problemCount:problems.length,familyCount:c.families.length};
 });
 const next=rows.find(m=>m.id===draft[0]?.topicModule)||rows.find(m=>!m.complete)||null;
 return {rows,next,coreDone:rows.filter(m=>Number(m.id)<=9&&m.complete).length,coreTotal:rows.filter(m=>Number(m.id)<=9).length,extraDone:rows.filter(m=>Number(m.id)>9&&m.complete).length,extraTotal:rows.filter(m=>Number(m.id)>9).length};
}
const api={journey,variantKey,stageKey};if(typeof module!=='undefined'&&module.exports){module.exports=api;return;}root.ACEModuleJourney=api;
})(typeof globalThis!=='undefined'?globalThis:this);
