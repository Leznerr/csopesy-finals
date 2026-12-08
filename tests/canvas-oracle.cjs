/* Independent oracles: parse only the displayed givens, never call the production solvers. */
(function(root){
"use strict";
const range=n=>Array.from({length:n},(_,i)=>i),sum=a=>a.reduce((s,x)=>s+x,0),round=x=>Number(x.toFixed(2)),seqstr=a=>a.length?a.join(", "):"Empty";
function audit(X,env,seeds){
 let fields=0,scenarios=0;const failures=[],coverage={};
 const check=(key,q,expected)=>{scenarios++;coverage[key]=(coverage[key]||0)+1;const actual=Array.isArray(q.answer)?q.answer:[q.answer];if(actual.length!==expected.length){failures.push([q.id,"length",actual.length,expected.length]);return;}for(let i=0;i<actual.length;i++){fields++;if(String(actual[i]).toUpperCase()!==String(expected[i]).toUpperCase())failures.push([q.id,i,actual[i],expected[i]]);}};
 const parse=c=>c.split("\n").filter(l=>/^P\d+ \|/.test(l)).map(l=>{const [id,at,bt,pr,need]=l.split(" | ");return {id,at:+at,bt:+bt,pr:+pr,need:+need};});
 function schedule(jobs,alg,cores){
  const left=Object.fromEntries(jobs.map(j=>[j.id,j.bt])),active=Array(cores).fill(null),queue=[],timeline=[],ready=[],first={},last={};let budget=0;
  for(let t=0;Object.values(left).some(x=>x>0);t++){
   if(t>300)throw Error("schedule runaway");
   const arrivals=jobs.filter(j=>j.at===t).map(j=>j.id);
   if(alg==="rr"){queue.push(...arrivals);if(active[0]&&left[active[0]]===0){active[0]=null;budget=0;}if(active[0]&&budget===0){queue.push(active[0]);active[0]=null;}if(!active[0]&&queue.length){active[0]=queue.shift();budget=2;}ready.push([...queue]);}
   else{
    for(let c=0;c<cores;c++)if(active[c]&&left[active[c]]===0)active[c]=null;
    const pre=["srtf","pprio"].includes(alg),rank=j=>alg==="srtf"?left[j.id]:alg==="sjf"?j.bt:["prio","pprio"].includes(alg)?j.pr:j.at;
    const eligible=jobs.filter(j=>j.at<=t&&left[j.id]>0).sort((a,b)=>rank(a)-rank(b)||(pre?Number(!active.includes(a.id))-Number(!active.includes(b.id)):0)||a.at-b.at||a.id.localeCompare(b.id));
    if(pre){const chosen=eligible.slice(0,cores).map(j=>j.id);for(let c=0;c<cores;c++)if(!chosen.includes(active[c]))active[c]=null;}
    const waiting=eligible.map(j=>j.id).filter(id=>!active.includes(id));for(let c=0;c<cores;c++)if(!active[c]&&waiting.length)active[c]=waiting.shift();
   }
   timeline.push(active.map(id=>id||"0"));for(const id of active)if(id){if(first[id]===undefined)first[id]=t;left[id]--;last[id]=t+1;}budget--;
  }
  const metrics=jobs.map(j=>({ct:last[j.id],tat:last[j.id]-j.at,wt:last[j.id]-j.at-j.bt,rt:first[j.id]-j.at}));return {timeline,metrics,ready};
 }
 function replace(refs,n,alg){
  const slots=Array(n).fill(null),order=[],last=new Map(),bits=Array(n).fill(0);let hand=0;const trace=[],hits=[],victims=[];
  for(let i=0;i<refs.length;i++){const page=refs[i];let f=slots.indexOf(page);const hit=f>=0;hits.push(hit?"H":"F");if(!hit){if(alg==="clock"){while(slots[hand]!==null&&bits[hand]){bits[hand]=0;hand=(hand+1)%n;}f=hand;hand=(hand+1)%n;}else if(slots.includes(null))f=slots.indexOf(null);else if(alg==="fifo")f=slots.indexOf(order.shift());else if(alg==="lru")f=slots.indexOf([...slots].sort((a,b)=>last.get(a)-last.get(b))[0]);else{let far=-1;for(let j=0;j<n;j++){let next=refs.slice(i+1).indexOf(slots[j]);next=next<0?Infinity:next;if(next>far){far=next;f=j;}}}if(slots[f]!==null)victims.push(slots[f]);slots[f]=page;if(alg==="fifo")order.push(page);}last.set(page,i);bits[f]=1;trace.push(slots.map(x=>x===null?"Free":x));}
  const faults=hits.filter(x=>x==="F").length;return {trace,hits,victims,faults,ratio:round(100*(refs.length-faults)/refs.length)};
 }
 function dispatch(jobs,initial,alg,swap){
  const left=Object.fromEntries(jobs.map(j=>[j.id,j.bt])),pages={},done={},free=[...initial],queue=[],snapshots=[];let current=null,budget=0;
  for(let t=0;;t++){
   if(t>300)throw Error("paging runaway");
   if(current&&left[current]===0){done[current]=t;free.push(...pages[current].filter(f=>f!==null));delete pages[current];current=null;budget=0;}
   if(Object.keys(done).length===jobs.length)break;
   const arrivals=jobs.filter(j=>j.at===t).map(j=>j.id);
   let candidates;if(alg==="rr"){queue.push(...arrivals);if(current&&budget===0){queue.push(current);current=null;}candidates=[...(current?[current]:[]),...queue];}
   else{const rank=j=>alg==="srtf"?left[j.id]:alg==="pprio"?j.pr:j.bt;const ordered=jobs.filter(j=>j.at<=t&&left[j.id]>0).sort((a,b)=>rank(a)-rank(b)||Number(a.id!==current)-Number(b.id!==current)||a.at-b.at||a.id.localeCompare(b.id)).map(j=>j.id);candidates=alg==="sjf"&&current?[current,...ordered.filter(id=>id!==current)]:ordered;}
   const need=id=>pages[id]?pages[id].filter(x=>x===null).length:jobs.find(j=>j.id===id).need;
   const chosen=candidates.find(id=>swap||need(id)<=free.length);
   if(chosen&&chosen!==current){current=chosen;if(alg==="rr"){queue.splice(queue.indexOf(chosen),1);budget=2;}}
   if(current){if(!pages[current])pages[current]=Array(jobs.find(j=>j.id===current).need).fill(null);
    if(need(current)>free.length){for(const v of jobs.filter(j=>j.id!==current&&pages[j.id]).sort((a,b)=>a.at-b.at||a.id.localeCompare(b.id))){for(let i=0;i<pages[v.id].length&&need(current)>free.length;i++)if(pages[v.id][i]!==null){free.push(pages[v.id][i]);pages[v.id][i]=null;}}}
    for(let i=0;i<pages[current].length;i++)if(pages[current][i]===null)pages[current][i]=free.shift();
   }
   const map=initial.map(()=> "Free"),missing=[];for(const [id,tab] of Object.entries(pages))tab.forEach((f,i)=>{if(f===null)missing.push(id+"["+i+"]");else map[f]=id+"["+i+"]";});snapshots.push({cpu:current||"0",free:[...free],map,missing});if(current){left[current]--;budget--;}
  }
  return {snapshots,done,free};
 }
 for(const seed of seeds){
  for(const key of ["fcfs","sjf","srtf","prio","pprio","rr","multi","multifcfs"]){const qs=X.build(key,seed,env);for(let j=0;j<qs.length;j+=3){const a=qs[j],b=qs[j+1],c=qs[j+2],jobs=parse(a.context),alg=key==="multi"?(j===0?"srtf":"pprio"):key==="multifcfs"?"fcfs":key,r=schedule(jobs,alg,a.rows.length);check(key,a,range(a.rows.length).flatMap(i=>r.timeline.map(t=>t[i])));check(key,b,r.metrics.flatMap(m=>[m.ct,m.tat,m.wt]));const av=["tat","wt","rt"].map(k=>round(sum(r.metrics.map(m=>m[k]))/jobs.length));if(key==="rr")av.push(seqstr(r.ready[4]));check(key,c,av);}}
  for(const key of ["replacement","belady","clock"]){const qs=X.build(key,seed,env);for(let i=0;i<qs.length;i++){const q=qs[i],m=q.context.match(/Reference string \(\d+ references\): ([\d, ]+)\./);const refs=m[1].split(",").map(Number);if(q.rows[0]==="Frame 0"){const alg=q.prompt.split(":")[0].toLowerCase(),r=replace(refs,3,alg);check(key,q,range(3).flatMap(f=>r.trace.map(z=>z[f])).concat(r.hits));const vals=[r.faults,r.ratio];if(alg==="clock")vals.push(seqstr(r.victims));check(key,qs[++i],vals);}else{const f3=replace(refs,3,"fifo").faults,f4=replace(refs,4,"fifo").faults;check(key,q,[f3,f4,replace(refs,3,"lru").faults,replace(refs,4,"lru").faults,f4>f3?"Yes":"No"]);}}}
  for(const key of ["dispatch","dispatchswap","dispatchother"]){const qs=X.build(key,seed,env);for(let i=0;i<qs.length;i+=2){const q=qs[i],b=qs[i+1],ctx=q.context,jobs=parse(ctx),free=ctx.match(/Initial free-frame FIFO \(front to back\): ([\d, ]+)\./)[1].split(",").map(Number),alg=ctx.includes("Round Robin,")?"rr":ctx.includes("Priority (preemptive)")?"pprio":ctx.includes("Shortest Job First")?"sjf":"srtf",r=dispatch(jobs,free,alg,ctx.includes("Backing store ON")),times=q.columns.map(c=>+c.slice(2)),snaps=times.map(t=>r.snapshots[t]);check(key,q,range(free.length).flatMap(f=>snaps.map(s=>s.map[f])));check(key,b,snaps.flatMap(s=>[s.cpu,seqstr(s.free),seqstr(s.missing)]).concat(jobs.map(j=>r.done[j.id]),seqstr(r.free)));}}
  {const qs=X.build("pcb64",seed,env),bytes=qs[0].context.split("\n").filter(l=>/^0x[0-9A-F]{8} \|/.test(l)).flatMap(l=>l.split(" | ").slice(1).map(s=>parseInt(s,16)));for(let i=0;i<10;i++){const field=i%5,off=32*Math.floor(i/5)+[0,4,8,20,24][field],width=[4,4,8,4,8][field],v=bytes.slice(off,off+width).reduce((n,b,j)=>n+(BigInt(b)<<BigInt(j*8)),0n);check("pcb64",qs[i],[field===1?["New","Ready","Running","Waiting","Terminated"][Number(v)]:width===8?"0x"+v.toString(16).toUpperCase().padStart(16,"0"):Number(v)]);}}
  {const q=X.build("address",seed,env)[0],size=+q.context.match(/Page size: (\d+)/)[1],table=Object.fromEntries(q.context.split("\n").filter(l=>/^\d+ \|/.test(l)).map(l=>l.split(" | ").map(Number)));check("address",q,q.rows.flatMap(s=>{const v=+s,p=Math.floor(v/size),o=v-p*size,phys=table[p]*size+o;return [p,o,phys,"0x"+phys.toString(16).toUpperCase()];}));}
  {const [q,b]=X.build("tlb",seed,env),[t,m,h]=q.context.match(/Lookup time (\d+) ns; memory access (\d+) ns; TLB hit ratio (\d+)%/).slice(1).map(Number),eat=+b.context.match(/measured effective access time ([\d.]+) ns/)[1];check("tlb",q,[t+m,t+2*m,round(t+2*m-m*h/100)]);check("tlb",b,[round((t+2*m-eat)*100/m)]);}
  {const q=X.build("sem",seed,env)[0];let s=+q.context.match(/Initial counting semaphore (\d+)/)[1],waiting=[];const ans=[];for(const line of q.rows){const [,id,op]=line.match(/^\d+\. (\w+) (wait|signal)$/);let w="None";if(op==="wait"){if(--s<0)waiting.push(id);}else if(++s<=0)w=waiting.shift();ans.push(s,w);}check("sem",q,ans);}
  {const [q,b]=X.build("fork",seed,env);const n=+q.context.match(/^(\d+) unconditional/)[1],total=2**n+(q.context.includes("only the original parent")?1:0);check("fork",q,[total,total-1]);}
  {const q=X.build("amdahl",seed,env)[0],[s,c,t]=q.context.match(/Serial (\d+)%, (\d+) cores, original (\d+) s/).slice(1).map(Number);const runtime=t*(s/100+(1-s/100)/c);check("amdahl",q,[round(t/runtime),round(100/s),round(runtime)]);}
  {const q=X.build("race",seed,env)[0],[x,a,b]=q.context.match(/x=(\d+); A adds (\d+); B multiplies by (\d+)/).slice(1).map(Number);check("race",q,[(x+a)*b,x*b+a,x+a,x*b]);}
  {const q=X.build("bits",seed,env)[0],[bits,size,pte]=q.context.match(/(\d+)-bit virtual address, page size (\d+) B, (\d+) B PTE/).slice(1).map(Number),o=Math.log2(size),pages=2**(bits-o);check("bits",q,[o,bits-o,pages,pages*pte]);}
  {const [q,b]=X.build("demand",seed,env);const [normal,ms,p,max]=q.context.match(/Normal (\d+) ns, total fault service (\d+) ms, p=([\d.]+)\. EAT ns \(2 decimals\)\. Find maximum p for EAT ≤(\d+) ns/).slice(1).map(Number),fault=ms*1e6;check("demand",q,[fault,round(normal+(fault-normal)*p),round((max-normal)/(fault-normal)*1e6)]);const [n,clean,dirty,pct,prob]=b.context.match(/Normal (\d+) ns; clean fault (\d+) ms; dirty fault (\d+) ms; (\d+)% dirty; p=(\d*\.\d+)/).slice(1).map(Number),f=(clean+(dirty-clean)*pct/100)*1e6;check("demand",b,[f,round(n+(f-n)*prob)]);}
  {const q=X.build("allocation",seed,env)[0],m=q.context.match(/Holes \(KB, index 0 onward\): ([\d, ]+)\. Requests: ([\d, ]+)\./),holes=m[1].split(",").map(Number),req=m[2].split(",").map(Number),runs=["first","best","worst"].map(k=>{const h=[...holes];return req.map(n=>{const fit=h.map((v,i)=>({v,i})).filter(x=>x.v>=n);if(k!=="first")fit.sort((a,b)=>(k==="best"?a.v-b.v:b.v-a.v)||a.i-b.i);if(!fit.length)return [-1,-1];const i=fit[0].i;h[i]-=n;return [i,h[i]];});});check("allocation",q,req.flatMap((v,i)=>runs.flatMap(r=>r[i])));}
 }
 return {skills:Object.keys(coverage).length,scenarios,fields,coverage,failures};
}
const api={audit};if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.ACEOracle=api;
})(typeof globalThis!=="undefined"?globalThis:this);
