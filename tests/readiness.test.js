const test=require('node:test'),assert=require('node:assert/strict');
const R=require('../readiness.js');
const now=1700000000000;
const attempt=(id,extra={})=>({id,label:id,finished:now-1000,evidenceVersion:1,...extra});
function fixture(history=[],overrides={}){
 const groups=[{key:'a',module:'01',title:'Introduction',mastered:false,attempts:0,status:'Not studied'},{key:'b',module:'09',title:'Paging',mastered:false,attempts:0,status:'Not studied'}];
 const mastery={analytics:(s)=>{assert.ok(s.history.every(R.independent));return {groups,labs:{}}},challengeStatus:()=>({streak:0,passedFinal:false,available:[]}),report:r=>({total:10,earned:r.earned??0,firstPct:(r.earned??0)*10,scenarioTotal:r.fresh??0,scenarioEarned:r.freshEarned??0})};
 return {store:{history},by:{},registry:{},mastery,families:{paging:'Paging'},forms:[],academy:{done:0,total:2},now,...overrides};
}
test('empty evidence is not a fabricated score or readiness',()=>{
 const s=R.snapshot(fixture());assert.equal(s.freshPct,null);assert.equal(s.last,null);assert.equal(s.completed,0);assert.equal(s.ready,false);assert.equal(s.next.action,'adaptive-key');
});
test('exact corrections and assisted work cannot inflate independent performance',()=>{
 const s=R.snapshot(fixture([attempt('original',{earned:7,fresh:10,freshEarned:7}),attempt('corrected',{exactCorrection:true,earned:10,fresh:10,freshEarned:10}),attempt('assisted',{assisted:true,earned:10,fresh:10,freshEarned:10})]));
 assert.equal(s.last.id,'original');assert.equal(s.freshPct,70);assert.equal(s.scores.length,1);
});
test('deduplication, legacy evidence and point-weighted rolling accuracy',()=>{
 const a=attempt('a',{earned:9,fresh:10,freshEarned:9}),b=attempt('b',{earned:2,fresh:2,freshEarned:2}),old=attempt('old',{finished:now-8*86400000,earned:1,fresh:10,freshEarned:1}),legacy=attempt('legacy',{evidenceVersion:undefined,earned:10});
 const s=R.snapshot(fixture([a,b,old,legacy,a]));assert.equal(s.freshTotal,12);assert.equal(s.freshEarned,11);assert.equal(s.freshPct,92);assert.equal(s.legacy,1);assert.equal(s.scores.length,3);
});
test('all five gates required; lab denominator follows registry',()=>{
 const f=fixture();f.mastery.analytics=()=>({groups:[{key:'a',module:'01',title:'A',mastered:true,attempts:2,status:'Mastered'}],labs:{paging:{perfect:true},unknown:{perfect:true}}});f.academy={done:2,total:2};f.mastery.challengeStatus=()=>({streak:3,passedFinal:true,available:[]});
 let s=R.snapshot(f);assert.equal(s.ready,true);assert.equal(s.completed,5);assert.equal(s.milestones[1].total,1);
 f.academy=undefined;s=R.snapshot(f);assert.equal(s.ready,false);assert.equal(s.completed,4);
 f.academy={done:0,total:0};assert.equal(R.snapshot(f).ready,false);
 f.academy={done:2,total:2};f.mastery.challengeStatus=()=>({streak:2,passedFinal:true,available:[]});assert.equal(R.snapshot(f).ready,false);
});
test('saved attempt and mistake queue have deterministic action priority',()=>{
 let f=fixture([], {saved:1,mistakes:7,academyWeak:2});assert.equal(R.snapshot(f).next.action,'history');
 f.saved=0;assert.equal(R.snapshot(f).next.action,'mistake-round');f.mistakes=0;assert.equal(R.snapshot(f).next.action,'academy-review');
});
test('does not mutate persisted history',()=>{
 const history=[attempt('a',{earned:5})];const f=fixture(history);const before=JSON.stringify(f.store);R.snapshot(f);assert.equal(JSON.stringify(f.store),before);
});
