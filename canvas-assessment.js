/* Independent source-style assessment variants. Old IDs remain immutable. */
(function(root){
"use strict";
const seq=n=>Array.from({length:n},(_,i)=>i),avg=a=>a.reduce((s,x)=>s+x,0)/a.length,round=x=>+x.toFixed(2),qstr=a=>a.length?a.join(", "):"Empty";
const sched=["fcfs","sjf","srtf","prio","pprio","rr","prr","mlq","mlfq","multi","multifcfs"];
function build(key,seed,env){
 const {generator:G,compute:C,academy:A,essential:P}=env,spec=P.byKey[key];if(!spec||!G.validSeed(seed))throw Error("Invalid assessment skill or seed");
 let state=seed>>>0;const rand=(a,b)=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return a+Math.floor(state/4294967296*(b-a+1));};
 const out=[],add=q=>{let {id,essentialKey,...rest}=q;out.push({...rest,id:"C48:"+key+":"+seed+":"+out.length,module:spec.module,anchor:"ESS:"+key,concept:spec.title,provenance:"Original Canvas-format practice; "+spec.source,validationStatus:"canvas-format-v1"});};
 const grid=(context,prompt,rows,columns,answer,explanation,cellFormats)=>add({type:"grid",context,prompt,rows,columns,answer:answer.map(String),points:answer.length,explanation,cellFormats:cellFormats||answer.map(x=>typeof x==="number"?(Number.isInteger(x)?"integer":"number"):"text"),tolerance:.005});
 const fields=(context,rows,answer,explanation,formats)=>grid(context,"Provide the requested values.",rows,["Answer"],answer,explanation,formats);
 const table=p=>"Process | Arrival Time (ms) | CPU Burst Time (ms) | Priority (1 = highest)"+(p[0].need?" | Frames required":"")+"\n"+p.map(x=>[x.id,x.at,x.bt,x.pr,...(x.need?[x.need]:[])].join(" | ")).join("\n");
 const p=()=>seq(5).map(i=>({id:"P"+(i+1),at:i===0?0:rand(i,2*i),bt:rand(i===0?6:2,i===0?10:8),pr:rand(1,5)}));
 const policy={fcfs:"First-Come, First-Served (non-preemptive).",sjf:"Shortest Job First (non-preemptive).",srtf:"Shortest Remaining Time First (preemptive).",prio:"Priority (non-preemptive).",pprio:"Priority (preemptive).",rr:"Round Robin, quantum 2 ms. Arrivals at quantum expiry join before the expired job.",prr:"Priority Round Robin, quantum 2 ms. Fixed priority classes; higher class preempts immediately, retaining remaining quantum and front position.",mlq:"Fixed queues: priority 1 RR q=2, priority 2 RR q=4, priority 3 FCFS. No migration; higher class preempts, retaining remaining quantum and front position.",mlfq:"All jobs enter Q0; quanta 2, 4, 8; expiry demotes one level (Q2 stays Q2); no boosts or I/O. Higher queue preempts, retaining remaining quantum and front position."};
 function schedule(alg,cores=1){
  const jobs=p();if(["mlq","prr"].includes(alg))jobs.forEach(j=>j.pr=1+(j.pr-1)%3);
  const special=["prr","mlq","mlfq"].includes(alg),run=special?C.scheduling(jobs,alg,2):A.schedule(jobs,alg,cores,2);
  const timeline=special?run.timeline.map(v=>[v]):run.trace.map(z=>z.cpu),metrics=run.metrics;
  const ctx=table(jobs)+"\n"+(cores===2?"Two CPUs. ":"")+policy[alg]+" Ties by earlier arrival, then PID; incumbent wins equal rank for preemptive policies. For RR queues admit arrivals before expired requeue. No context-switch cost. Each time cell is [t,t+1); 0 means idle. Continuing jobs retain CPU, newly dispatched jobs use lowest free CPU. Round averages to two decimal places.";
  grid(ctx,"Complete the CPU schedule.",seq(cores).map(i=>"CPU"+i),seq(timeline.length).map(String),seq(cores).flatMap(i=>timeline.map(z=>z[i])),"CPU timeline: "+timeline.map((z,i)=>i+": "+z.join("/")).join("; "));
  grid(ctx,"Calculate the completion, turnaround and waiting time for each process.",jobs.map(j=>j.id),["CT (ms)","TAT (ms)","WT (ms)"],metrics.flatMap(m=>[m.ct,m.tat,m.wt]),"TAT = CT − AT; WT = TAT − BT.");
  const labels=["Average turnaround time (ms)","Average waiting time (ms)","Average response time (ms)"],answers=["tat","wt","rt"].map(k=>round(avg(metrics.map(m=>m[k]))));
  if(alg==="rr"){const t=Math.min(4,timeline.length-1);labels.push("Ready queue after dispatch at t="+t+" (front to back, or Empty)");answers.push(qstr(run.trace[t].ready.map(v=>v.split("(")[0])));}
  fields(ctx,labels,answers,"Use the schedule to calculate the metrics.",answers.map((x,i)=>i===3?"sequence":typeof x==="number"?"number":"text"));
 }
 function replacement(key){
  const offset=rand(0,4),refs=(key==="belady"?[1,2,3,4,1,2,5,1,2,3,4,5]:[7,0,1,2,0,3,0,4,2,3,0,rand(1,4),rand(0,5)]).map(v=>v+offset);
  const algs=key==="clock"?["clock"]:["fifo","lru","opt"];
  const ctx="Reference string ("+refs.length+" references): "+refs.join(", ")+". All frames initially empty. Fill the lowest-index free frame. OPT ties: lowest frame index. F = fault, H = hit, Free = empty. Round ratios to two decimal places."+(key==="clock"?" Clock hand starts at frame 0, bits start at 0; a load or hit sets bit 1; on fault clear 1s while advancing; replace first 0, then advance.":"");
  for(const alg of algs){const run=A.replacement(refs,3,alg),head=seq(3).map(i=>"Frame "+i).concat(["Fault/Hit"]);grid(ctx,alg.toUpperCase()+": complete the frame contents after every reference.",head,refs.map((v,i)=>(i+1)+": "+v),seq(3).flatMap(i=>run.trace.map(z=>z.slots[i]===null?"Free":z.slots[i])).concat(run.trace.map(z=>z.hit?"H":"F")),"Faults: "+run.faults+". "+run.trace.map(z=>z.why).join(" "));const rows=["Total page faults","Hit ratio (%)"],values=[run.faults,round(100*(refs.length-run.faults)/refs.length)];if(key==="clock"){rows.push("Victims in reference order (comma-separated, excluding initial loads)");values.push(qstr(run.trace.filter(z=>z.victim!==null).map(z=>z.victim)));}fields(ctx,rows,values,"Count faults and hits from the completed trace.",key==="clock"?["integer","number","sequence"]:undefined);}
  if(key==="belady"){const f3=A.replacement(refs,3,"fifo").faults,f4=A.replacement(refs,4,"fifo").faults;fields(ctx,["FIFO faults, 3 frames","FIFO faults, 4 frames","LRU faults, 3 frames","LRU faults, 4 frames","Does FIFO show Belady's anomaly? (Yes/No)"],[f3,f4,A.replacement(refs,3,"lru").faults,A.replacement(refs,4,"lru").faults,f4>f3?"Yes":"No"],"Compare independent simulations of each frame count.");}
 }
 function paging(alg,swap,variant){
  const jobs=[{id:"P1",at:0,bt:rand(8,10),pr:4,need:4},{id:"P2",at:1,bt:rand(4,6),pr:3,need:4},{id:"P3",at:2,bt:rand(5,7),pr:2,need:4},{id:"P4",at:3,bt:rand(1,3),pr:1,need:variant?5:4},{id:"P5",at:5,bt:rand(2,4),pr:1,need:variant?3:4}];
  const free=seq(13);for(let i=12;i>0;i--){let j=rand(0,i);[free[i],free[j]]=[free[j],free[i]];}
  const run=A.paging(jobs,free,alg,2,swap);
  const ctx=table(jobs)+"\nInitial free-frame FIFO (front to back): "+free.join(", ")+". "+policy[alg]+" Allocate frames only on dispatch; preempted pages remain resident. Completion appends resident frames in page-ID order before dispatch. "+(swap?"Backing store ON: evict only enough individual pages from earliest-arrived other resident process, in page-ID order.":"Backing store OFF: skip a candidate that cannot fit.")+" Incumbent wins ties, then earlier arrival and PID. Snapshot is after dispatch and before [t,t+1). Enter Pn[page] for resident pages, Free for unowned frames, Empty for an empty queue.";
  const times=[3,6],snaps=times.map(t=>run.trace[t]),owner=(z,f)=>{for(const [id,tab] of Object.entries(z.tables)){const i=tab.indexOf(f);if(i>=0)return id+"["+i+"]";}return "Free";};
  grid(ctx,"Complete the physical memory maps at the indicated times.",seq(13).map(i=>"Frame "+i),times.map(t=>"t="+t),seq(13).flatMap(f=>snaps.map(z=>owner(z,f))),"Follow frame allocation, release and eviction order.");
  const labs=[],vals=[],formats=[];for(const z of snaps){labs.push("CPU at t="+z.t,"Free-frame FIFO at t="+z.t,"Missing resident pages at t="+z.t+" (comma-separated or Empty)");vals.push(z.cpu,qstr(z.free),qstr(Object.entries(z.tables).flatMap(([id,tab])=>tab.flatMap((f,i)=>f===null?[id+"["+i+"]"]:[]))));formats.push("text","sequence","set");}
  jobs.forEach((j,i)=>{labs.push(j.id+" completion time (ms)");vals.push(run.metrics[i].ct);formats.push("integer");});labs.push("Final free-frame FIFO");vals.push(qstr(run.final));formats.push("sequence");fields(ctx,labs,vals,"Simulate dispatch and frame conservation through completion.",formats);
 }
 if(key==="pcb64")G.generate("pcbexam",seed).records.forEach(add);
 else if(sched.includes(key)){if(key==="multi"){schedule("srtf",2);schedule("pprio",2);}else if(key==="multifcfs")schedule("fcfs",2);else schedule(key);}
 else if(["replacement","belady","clock"].includes(key))replacement(key);
 else if(key==="dispatch")paging("srtf",false,false);
 else if(key==="dispatchswap")paging("srtf",true,true);
 else if(key==="dispatchother"){paging("rr",true,true);paging("pprio",false,true);paging("sjf",false,true);}
 else P.build(key,seed,env).forEach(add);
 if(!out.length)throw Error("Empty Canvas assessment bundle");return out;
}
function resolve(id,env){const m=/^C48:([a-z0-9]+):(\d{1,10}):(\d{1,3})$/.exec(id);if(!m)return null;try{const q=build(m[1],Number(m[2]),env)[Number(m[3])];return q?.id===id?q:null;}catch{return null;}}
function make(scope,seed,env,now=Date.now()){if(!env.generator.validSeed(seed))throw Error("Invalid seed");const items=env.essential.catalog.filter(s=>s.module===scope||s.key===scope);if(!items.length)throw Error("Select a module or skill");const records=[],sections=[];for(const spec of items){let start=records.length;records.push(...build(spec.key,seed,env));sections.push({name:spec.title,start,end:records.length});}const points=records.reduce((s,q)=>s+q.points,0),minutes=Math.ceil(points*130/80);return {records,run:{id:seed+"-canvas-"+scope+"-"+now,mode:"custom",label:"Canvas-style problem exam · "+scope,ids:records.map(q=>q.id),sections,answers:{},checked:{},flags:{},index:0,seed,started:now,deadline:now+minutes*60000,feedbackTiming:"deferred",generated:true,canvasScope:scope},points,minutes};}
const api={build,resolve,make};if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.ACECanvas=api;
})(typeof globalThis!=="undefined"?globalThis:this);
