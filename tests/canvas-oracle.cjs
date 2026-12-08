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

  for(const key of ["prr","mlq","mlfq"]){
   const [q,b,c]=X.build(key,seed,env),jobs=parse(q.context),left=Object.fromEntries(jobs.map(j=>[j.id,j.bt])),first={},last={},levels={},budget={},queues=[[],[],[]],timeline=[];let running=null;
   const level=j=>key==="mlfq"?levels[j.id]:j.pr-1,quantum=j=>key==="mlfq"?[2,4,8][level(j)]:key==="mlq"?[2,4,j.bt][level(j)]:2;
   for(let t=0;Object.values(left).some(v=>v>0);t++){
    for(const j of jobs.filter(j=>j.at===t)){levels[j.id]=0;budget[j.id]=quantum(j);queues[level(j)].push(j);}
    if(running){if(left[running.id]===0)running=null;else if(budget[running.id]===0){if(key==="mlfq")levels[running.id]=Math.min(2,levels[running.id]+1);budget[running.id]=quantum(running);queues[level(running)].push(running);running=null;}}
    const k=queues.findIndex(v=>v.length);if(running&&k>=0&&k<level(running)){queues[level(running)].unshift(running);running=null;}
    if(!running&&k>=0)running=queues[k].shift();timeline.push(running?.id||"0");if(running){first[running.id]??=t;left[running.id]--;budget[running.id]--;last[running.id]=t+1;}
   }
   const m=jobs.map(j=>[last[j.id],last[j.id]-j.at,last[j.id]-j.at-j.bt,first[j.id]-j.at]);check(key,q,timeline);check(key,b,m.flatMap(v=>v.slice(0,3)));check(key,c,[1,2,3].map(i=>round(sum(m.map(v=>v[i]))/jobs.length)));
  }
  for(const key of ["arrival","swaplru"]){
   const qs=X.build(key,seed,env);
   for(let k=0;k<qs.length;k+=4){const [q,b,m,lastq]=qs.slice(k,k+4),jobs=parse(q.context),free=q.context.match(/queue \[([\d, ]+)\]/)[1].split(",").map(Number),mode=q.context.includes("No swapping")?"none":q.context.includes("least recently used")?"lru":"oldest",map=new Map(),disk=new Map(),waiting=[],remaining=Object.fromEntries(jobs.map(j=>[j.id,j.bt])),loadTime={},lastRun={},first={},last={},done={},snap=[];let cur=null;
    const tie=(a,b)=>a.at-b.at||a.id.localeCompare(b.id),release=j=>{free.push(...map.get(j.id));map.delete(j.id);},load=(j,t)=>{map.set(j.id,free.splice(0,4));last[j.id]=[...map.get(j.id)];loadTime[j.id]=lastRun[j.id]=t;for(const [slot,id] of disk)if(id===j.id)disk.delete(slot);},evict=()=>{let residents=jobs.filter(j=>map.has(j.id));if(residents.length>1)residents=residents.filter(j=>j.id!==cur);residents.sort((a,b)=>(mode==="lru"?lastRun[a.id]-lastRun[b.id]:loadTime[a.id]-loadTime[b.id])||loadTime[a.id]-loadTime[b.id]||tie(a,b));const victim=residents[0];release(victim);let slot=0;while(disk.has(slot))slot++;disk.set(slot,victim.id);};
    for(let t=0;t<300;t++){if(cur&&remaining[cur]===0){done[cur]=t;release(jobs.find(j=>j.id===cur));cur=null;}if(Object.keys(done).length===jobs.length)break;
     while(waiting.length&&free.length>=4)load(waiting.shift(),t);
     for(const j of jobs.filter(j=>j.at===t)){if(mode==="none"&&free.length<4)waiting.push(j);else{while(free.length<4)evict();load(j,t);}}
     const ready=jobs.filter(j=>map.has(j.id)||[...disk.values()].includes(j.id)).sort((a,b)=>remaining[a.id]-remaining[b.id]||Number(a.id!==cur)-Number(b.id!==cur)||tie(a,b));const next=ready[0];if(next&&!map.has(next.id)){while(free.length<4)evict();load(next,t);}
     snap[t]=range(12).map(f=>jobs.find(j=>map.get(j.id)?.includes(f))?.id||"Free").concat(range(2).map(i=>disk.get(i)||"Free"));cur=next?.id||null;if(cur){first[cur]??=t;remaining[cur]--;lastRun[cur]=t;}
    }
    for(const record of [q,b])check(key,record,snap[+record.prompt.match(/t=(\d+)/)[1]]);check(key,m,jobs.slice(0,2).flatMap(j=>[done[j.id]-j.at,done[j.id]-j.at-j.bt,first[j.id]-j.at]));check(key,lastq,last[jobs[0].id]);
   }
  }
  {const q=X.build("buffer",seed,env)[0],cap=+q.context.match(/capacity (\d+)/)[1];check("buffer",q,[cap,0,1,cap,0,"full",0,cap,"empty"]);}
  {const q=X.build("ordering",seed,env)[0],n=+q.context.match(/Separately (\d+) callers/)[1];check("ordering",q,[0,0,"X","Y",n-1,"progress"]);}
  {const [q,b,c]=X.build("atomic",seed,env),initial=+q.context.match(/Lock initially (\d)/)[1],x=+c.context.match(/Lock initially (\d)/)[1];check("atomic",q,[initial,1,0,initial===0?"yes":"no"]);let owner="None",wait=[];const ans=[];for(const row of b.rows){const [,p,op]=row.match(/^\d+\. (\w+) (lock|unlock)$/);if(op==="lock"){if(owner==="None")owner=p;else wait.push(p);}else owner=wait.shift()||"None";ans.push(owner,wait.length);}check("atomic",b,ans);check("atomic",c,[x,1,x===0?"yes":"no"]);}
  {const q=X.build("readers",seed,env)[0],[w,r]=q.context.match(/then (\d+) writers W1 onward call wait\(rw_mutex\), then R2 through R(\d+)/).slice(1).map(Number);check("readers",q,[r,-w,0,1-w,"W1"]);}
  {const [q,b]=X.build("base",seed,env),[base,lim,a,z]=q.context.match(/Base=(\d+), limit=(\d+)\. Translate offset (\d+) and (\d+)/).slice(1).map(Number);check("base",q,[a<lim?base+a:"trap",z<lim?base+z:"trap"]);const tab=b.context.split("\n").slice(1).map(l=>l.split(" | ").map(Number));check("base",b,b.rows.flatMap(l=>{const [s,o]=l.match(/\((\d+), (\d+)\)/).slice(1).map(Number);const [,base,limit]=tab[s];return o<limit?["Valid",base+o]:["Invalid",-1];}));}
  {const q=X.build("inverted",seed,env)[0],[size,page,frame,la]=q.context.match(/Page size (\d+); inverted table contains \(PID 2,page (\d+)\) in frame (\d+), .*Translate PID 2 logical address (\d+)/).slice(1).map(Number);check("inverted",q,[Math.floor(la/size),la%size,frame,frame*size+la%size]);}
  {const q=X.build("valid",seed,env)[0],[bits,size,n]=q.context.match(/(\d+)-bit VA, (\d+) B pages, process size (\d+) B/).slice(1).map(Number),count=Math.ceil(n/size);check("valid",q,[2**bits/size,count,count*size-n,count*size,n%size===0?"yes":"no"]);}
  {const q=X.build("malloc",seed,env)[0],[total,a,b]=q.context.match(/Contiguous free block (\d+) bytes at address 0\. malloc\((\d+)\), malloc\((\d+)\)/).slice(1).map(Number);check("malloc",q,[total-a-b,a+b,Math.max(a,total-a-b),total]);}
  {const qs=X.build("frames",seed,env);for(const q of qs){const frames=+q.context.match(/(\d+) frames/)[1],weights=q.rows.map(r=>+r.match(/\((?:weight )?(\d+)/)[1]),total=sum(weights),shares=weights.map(w=>Math.floor(w*frames/total)),order=range(weights.length).sort((a,b)=>(weights[b]*frames%total)-(weights[a]*frames%total)||a-b);// allocate residual count separately below
    const floors=weights.map(w=>Math.floor(w*frames/total)),res=frames-sum(floors);for(let i=0;i<res;i++)floors[order[i]]++;check("frames",q,q.columns.length===2?floors.flatMap(n=>[Math.floor(frames/weights.length),n]):floors);}}
  {const [q,b]=X.build("working",seed,env),[rs,delta,others,capacity]=q.context.match(/References ([\d, ]+); Δ=(\d+)\. At final reference, other processes demand (\d+) frames; system has (\d+)/).slice(1),ws=new Set(rs.split(",").map(Number).slice(-Number(delta))).size,d=ws+Number(others);check("working",q,[ws,d,d>Number(capacity)?"yes":"no"]);const [sizes,cap]=b.context.match(/Working-set sizes ([\d, ]+); capacity (\d+)/).slice(1),w=sizes.split(",").map(Number),total=sum(w);check("working",b,[total,Math.min(...w.filter(n=>total-n<=+cap)),"reclaim","keep","grant"]);}
  {const [q,b]=X.build("memoryextra",seed,env),[n,entries,size]=q.context.match(/request (\d+) bytes\. TLB (\d+) entries, (\d+) B pages/).slice(1).map(Number);check("memoryextra",q,[2**Math.ceil(Math.log2(n)),entries*size]);check("memoryextra",b,[b.context.includes("victim is dirty")?"yes":"no","yes",+b.context.match(/each of (\d+) distinct/)[1]]);}
  for(const key of ["banker","detect"]){const qs=X.build(key,seed,env),q=qs[0],available=q.context.match(/Available: ([\d, ]+)/)[1].split(",").map(Number),rows=q.context.split("\n").filter(l=>/^P\d+ \|/.test(l)).map(l=>l.split(" | ").slice(1).map(v=>v.split(",").map(Number))),alloc=rows.map(r=>r[0]),need=rows.map(([a,v])=>v.map((x,i)=>key==="banker"?x-a[i]:x)),done=alloc.map(a=>key==="detect"&&a.every(x=>x===0)),work=[...available],order=[];while(true){const i=need.findIndex((v,i)=>!done[i]&&v.every((x,j)=>x<=work[j]));if(i<0)break;done[i]=true;order.push("P"+(i+1));alloc[i].forEach((x,j)=>work[j]+=x);}if(key==="detect")check(key,q,done.map(v=>v?"Not deadlocked":"Deadlocked"));else{check(key,q,need.flat());check(key,qs[1],[done.every(Boolean)?"Safe":"Unsafe"]);check(key,qs[2],range(4).map(i=>order[i]||"None"));const r=qs[3],[v,a1,m1,a2,m2,request]=r.context.match(/Available=(\d+)\. P1 Allocation=(\d+), Max=(\d+)\. P2 Allocation=(\d+), Max=(\d+)\. P1 requests all (\d+) available units/).slice(1).map(Number),left=v-request,need1=m1-a1-request,need2=m2-a2,safe=need1<=left&&need2<=left+a1+request||need2<=left&&need1<=left+a2;check(key,r,[m1-a1,left,safe?"yes":"no",safe?"yes":"no"]);}}
  {const [q,b]=X.build("rag",seed,env),[own,req]=q.context.split("Owners: ")[1].split(". Requests: "),owners=Object.fromEntries([...own.matchAll(/(R\d+)→(P\d+)/g)].map(m=>m.slice(1))),edges=Object.fromEntries([...req.matchAll(/(P\d+)→(R\d+|None)/g)].map(([,p,r])=>[p,owners[r]||"None"]));check("rag",q,Object.keys(edges).flatMap(p=>{let x=edges[p],seen=new Set([p]);while(x!=="None"&&!seen.has(x)){seen.add(x);x=edges[x];}return [edges[p],x===p?"Yes":"No"];}));check("rag",b,["yes","circular wait"]);}
  {const [q,b]=X.build("metrics",seed,env),[old,act,alpha,at,st,bt,ct]=q.context.match(/Previous predicted burst (\d+) ms, actual (\d+) ms, alpha=([\d.]+)\. Separately CPU-only job AT=(\d+), ST=(\d+), BT=(\d+), CT=(\d+)/).slice(1).map(Number);check("metrics",q,[round(old+alpha*(act-old)),ct-at,ct-at-bt,st-at]);const [busy,elapsed,jobs]=b.context.match(/CPU busy (\d+) units over (\d+) elapsed units; (\d+) jobs complete/).slice(1).map(Number);check("metrics",b,[round(100*busy/elapsed),round(jobs/elapsed)]);}
  {const q=X.build("cpp1",seed,env)[0],[burst,core,steps]=q.context.match(/Job j\(7,(\d+)\): assign\((\d+)\), step\(\) (\d+) times/).slice(1).map(Number);check("cpp1",q,[burst-steps,-1,burst-steps,"READY","FINISHED",-1,burst,"Scheduler","yes"]);}
  {const q=X.build("cpp2",seed,env)[0],f=q.context.match(/free\{([\d, ]+)\}/)[1].split(",").map(Number);check("cpp2",q,[f.slice(0,2).join(","),"false",2,[...f.slice(2),...f.slice(0,2)].join(","),f.slice(2).join(","),"false","MemoryManager","no"]);}
  {const q=X.build("cpp3",seed,env)[0],[a,b,bt,c,ct]=q.context.match(/Job A pid=(\d+) left=1, B pid=(\d+) left=(\d+), C pid=(\d+) left=(\d+)/).slice(1).map(Number);check("cpp3",q,[a,c,bt-1,ct,0,Math.max(bt,ct+1),-1,"std::out_of_range","no","no"]);}
  {const q=X.build("cpp4",seed,env)[0],[size,f0,f1,f3]=q.context.match(/Fresh PageTable\(4,(\d+)\); map\(0,(\d+)\), map\(1,(\d+)\), map\(3,(\d+)\)/).slice(1).map(Number),a=+q.rows[0].match(/\d+/)[0],b=+q.rows[6].match(/translate\((\d+)\)/)[1];check("cpp4",q,[f1*size+a%size,-1,-1,3,-1,"yes",b%size,"no","int","no"]);}
  {const q=X.build("cpp5",seed,env)[0],[n,ids]=q.context.match(/Fresh SimSemaphore\((\d+)\); ([A-Z, ]+) wait in order/).slice(1),p=ids.split(", "),k=+n;check("cpp5",q,[k-1,k-p.length,p.length-k,p[k],k-p.length+1,p[k+1]||"None",Math.max(0,p.length-k-2),"FIFO","no","no"]);}
  {const q=X.build("cpp6",seed,env)[0],n=+q.context.match(/Fresh MemoryPool\((\d+)\)/)[1],k=n/2,a=range(k).join(","),b=range(k).map(i=>i+k).join(",");check("cpp6",q,[a,b,"true",a,b,2,0,"false","no","no","yes"]);}

  {const [,q,b]=X.build("bits",seed,env),[bits,size,pte,ram]=q.context.match(/(\d+)-bit VA; (\d+) B page, (\d+) B PTE; inner table one page; physical RAM (\d+) MiB/).slice(1).map(Number),offset=Math.log2(size),inner=Math.log2(size/pte);check("bits",q,[offset,inner,bits-offset-inner,ram*2**20/size]);const address=BigInt(b.context.match(/virtual address (0x[0-9A-F]+)/)[1]);check("bits",b,[Number(address>>22n),Number((address>>12n)&1023n),"0x"+(address&4095n).toString(16).toUpperCase()]);}
  {const q=X.build("demand",seed,env)[2],[ram,hit,prob,ms]=q.context.match(/RAM (\d+) ns; TLB hit (\d+)%, lookup ignored; one-level table\. Fault probability ([\d.]+); total fault path (\d+) ms/).slice(1).map(Number),normal=ram*(2-hit/100);check("demand",q,[round(normal),round((1-prob)*normal+prob*ms*1e6)]);}
  {const q=X.build("allocation",seed,env)[1],[base,total,a,b,c,d,req]=q.context.match(/starts at (\d+) KB and is (\d+) KB long\. A=(\d+), B=(\d+), C=(\d+), D=(\d+) allocate consecutively\. B and D finish\. Request (\d+) KB/).slice(1).map(Number),free=total-a-c,largest=Math.max(b,total-a-b-c);check("allocation",q,[free,largest,largest>=req?"yes":"no",base+a+c]);}
 }
 return {skills:Object.keys(coverage).length,scenarios,fields,coverage,failures};
}
const api={audit};if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.ACEOracle=api;
})(typeof globalThis!=="undefined"?globalThis:this);
