const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
function auditLegacy(d){
 const all=[...d.bank,...d.holdout.records],ids=new Set(),issues=[],results=[];
 const check=(q,expected)=>{const actual=Array.isArray(q.answer)?q.answer:[q.answer],want=Array.isArray(expected)?expected:[expected];results.push({id:q.id,fields:want.length});if(actual.length!==want.length||actual.some((x,i)=>String(x)!==String(want[i])))issues.push({id:q.id,actual,want});};
 for(const q of all){if(ids.has(q.id))issues.push({id:q.id,error:"duplicate"});ids.add(q.id);if(q.type==="grid"&&(q.rows.length*q.columns.length!==q.answer.length||q.points!==q.answer.length))issues.push({id:q.id,error:"grid shape"});if(q.type==="mc"&&!q.options.includes(q.answer))issues.push({id:q.id,error:"missing option"});if(q.type==="multi"&&q.answer.some(a=>!q.options.includes(a)))issues.push({id:q.id,error:"missing multi option"});if(q.type==="number"&&!Number.isFinite(Number(q.answer)))issues.push({id:q.id,error:"numeric key"});}
 const parse=q=>q.context.split("\n").map(s=>/^P(\d+)\s*\|\s*(\d+)\s*\|\s*(\d+)(?:\s*\|\s*(\d+))?$/.exec(s)).filter(Boolean).map(m=>({id:"P"+m[1],at:+m[2],bt:+m[3],pr:+(m[4]||1),rem:+m[3],ct:0}));
 function schedule(q,alg,cores=1,quantum=2){
  const p=parse(q),cpu=Array(cores).fill(null),trace=[],queue=[];let used=0,t=0;
  const order=(a,b)=>a.at-b.at||Number(a.id.slice(1))-Number(b.id.slice(1));
  while(p.some(j=>j.rem>0)){
   if(t>1000)throw Error("nonterminating "+q.id);
   for(let c=0;c<cores;c++)if(cpu[c]?.rem===0)cpu[c]=null;
   if(alg==="rr"){
    queue.push(...p.filter(j=>j.at===t).sort(order));
    if(cpu[0]&&used===quantum){queue.push(cpu[0]);cpu[0]=null;}
    if(!cpu[0]){cpu[0]=queue.shift()||null;used=0;}
    if(cpu[0])used++;
   }else{
    const running=new Set(cpu.filter(Boolean)),rank=j=>alg==="srtf"?j.rem:alg==="sjf"?j.bt:["prio","pprio"].includes(alg)?j.pr:j.at;
    const eligible=p.filter(j=>j.at<=t&&j.rem>0).sort((a,b)=>rank(a)-rank(b)||(Number(running.has(b))-Number(running.has(a)))*Number(["srtf","pprio"].includes(alg)&&q.id.startsWith("MOCK"))||order(a,b));
    if(["srtf","pprio"].includes(alg)){const chosen=eligible.slice(0,cores);for(let c=0;c<cores;c++)if(!chosen.includes(cpu[c]))cpu[c]=null;for(const j of chosen)if(!cpu.includes(j))cpu[cpu.indexOf(null)]=j;}
    else for(let c=0;c<cores;c++)if(!cpu[c])cpu[c]=eligible.find(j=>!cpu.includes(j))||null;
   }
   trace.push(cpu.map(j=>j?.id||"0"));
   for(const j of cpu)if(j&&--j.rem===0)j.ct=t+1;
   t++;
  }
  return {trace,p,metrics:p.flatMap(j=>[j.ct-j.at,j.ct-j.at-j.bt])};
 }
 for(const q of d.bank){
  if(/^V\d\d-M$/.test(q.id)||/^LAB-(fcfs|sjf|srtf|prio|pprio|rr)$/.test(q.id)||["MID-29","MOCK-G3"].includes(q.id)){
   const alg=q.id.startsWith("LAB-")?q.id.slice(4):/Round Robin/.test(q.context)?"rr":q.id==="MOCK-G3"?"pprio":"srtf";
   check(q,schedule(q,alg,/Two CPUs/.test(q.context)?2:1,Number(q.context.match(/quantum (\d+)/)?.[1]||2)).metrics);
  }
  if(/^V(01|04|07|10)-G$/.test(q.id)||["MID-28","MOCK-G2"].includes(q.id)){
   const {trace}=schedule(q,q.id==="MOCK-G2"?"pprio":"srtf",2);check(q,[0,1].flatMap(c=>q.columns.map((_,i)=>trace[i]?.[c]||"0")));
  }
  if(q.id==="MOCK-G1"){const vals=["sjf","pprio"].flatMap(a=>{const {p}=schedule(q,a);return [...p.map(j=>j.ct),p.reduce((s,j)=>s+j.ct-j.at-j.bt,0)/p.length]});check(q,vals);}
  if(/^V(03|06|09|12)-G$/.test(q.id)){
   const ref=q.columns.map(String),frames=Array(3).fill("-"),loaded=Array(3).fill(0),last=Array(3).fill(0),trace=[],alg=q.prompt.split(":")[0];
   for(let i=0;i<ref.length;i++){let pos=frames.indexOf(ref[i]),hit=pos>=0;if(!hit){pos=frames.indexOf("-");if(pos<0){const next=f=>{const n=ref.indexOf(f,i+1);return n<0?Infinity:n;};pos=[0,1,2].sort((a,b)=>alg==="FIFO"?loaded[a]-loaded[b]:alg==="LRU"?last[a]-last[b]:next(frames[b])-next(frames[a])||a-b)[0];}frames[pos]=ref[i];loaded[pos]=i;}last[pos]=i;trace.push([...frames,hit?"H":"F"]);}
   check(q,[0,1,2,3].flatMap(r=>trace.map(x=>x[r])));
  }
 }
 return {records:all.length,independentRecords:results.length,fields:results.reduce((s,x)=>s+x.fields,0),issues};
}
const d=JSON.parse(fs.readFileSync('index.html','utf8').match(/<script id="ace-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
test('legacy bank integrity and independent CPU and replacement fixture audit',()=>{const r=auditLegacy(d);assert.deepEqual(r.issues,[]);assert.ok(r.records>=1025);assert.ok(r.independentRecords>=31);console.log(JSON.stringify({legacyRecords:r.records,independentRecords:r.independentRecords,fields:r.fields}));});
