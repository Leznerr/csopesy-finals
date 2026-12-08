/* Versioned, deterministic competency assessments. Original question bank remains untouched. */
(function(root){
'use strict';
const catalog=[
 ['04','pcb64','PCB: 32/64-bit little-endian fields','Exercise 4; L04-07'],
 ['04','fork','Process creation and fork counts','L04-16; SG1 §4'],
 ['05','amdahl','Amdahl speedup and runtime','L05-05'],
 ['06','fcfs','FCFS','Exercise 1; L06-13'],
 ['06','sjf','Non-preemptive SJF','Exercise 1; L06-16'],
 ['06','srtf','SRTF','Exercise 2; L06-20'],
 ['06','prio','Non-preemptive priority','Exercise 2; L06-23'],
 ['06','pprio','Preemptive priority','L06-24'],
 ['06','rr','Round Robin and queue order','Exercise 3; L06-21'],
 ['06','prr','Priority + Round Robin','L06-25'],
 ['06','mlq','Multilevel queue','L06-27'],
 ['06','mlfq','Multilevel feedback queue','L06-29'],
 ['06','multifcfs','Two-core FCFS','L06-32'],
 ['06','multi','Two-core SRTF and preemptive priority','L06-32; mock final IV'],
 ['06','metrics','Burst prediction and scheduling performance','L06-11; L06-18'],
 ['07','race','Race outcomes','L07; SG2 §7.2; G-M1'],
 ['07','sem','Counting semaphore and FIFO wakeup','L07; G-E1'],
 ['07','buffer','Bounded buffer and blocking','L07; G-E2'],
 ['07','ordering','Semaphore ordering and progress','L07; G-M2'],
 ['07','atomic','CAS, TestAndSet and mutex ownership','L07; G-M3'],
 ['07','readers','Readers-writers trace','L07; G-H2'],
 ['08','base','Base/limit and segmentation','L08; C-H2'],
 ['08','allocation','First/best/worst fit and compaction','L08-18; E-M1; E-H1'],
 ['08','address','Paging address translation, decimal and hex','L08-24; C-E1; C-M1'],
 ['08','bits','Address bits and multilevel table size/index','L08; C-M2; C-M3'],
 ['08','inverted','Inverted page table','L08; C-H1'],
 ['08','valid','Valid pages and internal fragmentation','L08; C-H3'],
 ['08','tlb','TLB effective access time and reverse calculation','L08-28; D-M1; D-M2'],
 ['08','malloc','Dynamic allocation, splitting and coalescing','Syllabus malloc/dealloc; L08'],
 ['09','replacement','Compare FIFO, LRU and OPT','L09-18/20/22; B-M1'],
 ['09','belady','Belady anomaly and hit ratio','L09; B-H1'],
 ['09','clock','Second chance / Clock','L09; B-H2'],
 ['09','demand','Page-fault EAT, dirty victim and TLB','L09-12; B-H3; D-H1/H2'],
 ['09','frames','Equal, proportional and weighted frames','L09-26; F-E1/F-M1'],
 ['09','working','Working sets, thrashing and PFF','L09-30; F-M2/F-H1'],
 ['09','memoryextra','Buddy block, TLB reach and fault handling','SG2 §9.15; L09'],
 ['10','banker','Banker safety and new request','Syllabus; SG2 §10.1; G-H3'],
 ['10','detect','Deadlock detection matrix','Syllabus; SG2 §10.1'],
 ['10','rag','Resource graph and lock ordering','Syllabus; G-H1'],
 ['11','dispatch','Dispatch SRTF: no backing store','Mock A-E1/A-M1; demand paging'],
 ['11','dispatchswap','Dispatch SRTF: partial page eviction','Mock A-H1'],
 ['11','dispatchother','Dispatch RR, priority and SJF with memory constraints','Mock A-E2/A-M2/A-H2'],
 ['11','arrival','Arrival allocation: no swapping and oldest-loaded','DR-PAGING; alternate classroom model'],
 ['11','swaplru','Whole-process LRU swapping','Quiz 6.3; alternate classroom model'],
 ['12','cpp1','C++ Job / process state','CPP1; SG2 §12'],
 ['12','cpp2','C++ FramePool / free queue','CPP2; SG2 §12'],
 ['12','cpp3','C++ Scheduler / dispatch','CPP3; SG2 §12'],
 ['12','cpp4','C++ PageTable / translation','CPP4; SG2 §12'],
 ['12','cpp5','C++ SimSemaphore / blocking','CPP5; SG2 §12'],
 ['12','cpp6','C++ MemoryPool / backing store','CPP6; SG2 §12']
].map(([module,key,title,source])=>({module,key,title,source}));
const byKey=Object.fromEntries(catalog.map(x=>[x.key,x]));
const list=m=>catalog.filter(x=>x.module===m);
const validSeed=s=>Number.isInteger(s)&&s>=0&&s<=4294967295;
const seq=n=>Array.from({length:n},(_,i)=>i),sum=a=>a.reduce((s,x)=>s+x,0),round=x=>+x.toFixed(2);
const fmt=x=>x===null?'Free':String(x);
const number=x=>/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(String(x));
const hex=x=>'0x'+x.toString(16).toUpperCase();
const queue=x=>x.length?x.join(','):'empty';
function build(key,seed,{bank,generator:G,compute:C,academy:A}){
 const spec=byKey[key];if(!spec||!validSeed(seed))throw Error('Invalid essential competency or seed');
 let state=seed>>>0;const rand=(a,b)=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return a+Math.floor(state/4294967296*(b-a+1));};
 const records=[];const add=q=>{const {id,options,choiceExplanations,acceptedAnswers,...rest}=q;let rec={...rest,id:'E46:'+key+':'+seed+':'+records.length,module:spec.module,anchor:'ESS:'+key,concept:spec.title,provenance:'Essential mastery; '+spec.source,validationStatus:'essential-v1',essentialKey:key};if(q.type==='mc'){rec.type=number(q.answer)?'number':'text';rec.points=1;rec.answer=String(q.answer).replace(/−/g,'-');if(/^\[.*\]$/.test(rec.answer))rec.answerMode='sequence';}else if(acceptedAnswers)rec.acceptedAnswers=acceptedAnswers;records.push(rec);};
 const grid=(context,prompt,rows,columns,answers,explanation,formats)=>{const answer=answers.map(fmt);add({type:'grid',context,prompt,rows,columns,answer,points:answer.length,explanation,cellFormats:formats||answer.map(v=>number(v)?(Number.isInteger(Number(v))?'integer':'number'):'text'),tolerance:.005});};
 const fields=(context,rows,answers,explanation,formats)=>grid(context,'Complete the answers. Use the units and formats requested.',rows,['Answer'],answers,explanation,formats);
 const drill=(id,subseed=seed)=>{const q=A.drill(id,subseed);if(!q)throw Error('Missing Academy drill '+id);fields(q.prompt,q.answers.map(x=>x.label),q.answers.map(x=>x.answer),q.explain);};
 const gen=(family,indices=null,subseed=seed)=>{const q=G.generate(family,subseed).records;for(const [i,x] of q.entries())if(!indices||indices.includes(i))add(x);};
 const table=p=>'PID | AT | BT | Priority'+(p[0].need?' | Pages':'')+'\n'+p.map(x=>[x.id,x.at,x.bt,x.pr,...(x.need?[x.need]:[])].join(' | ')).join('\n');
 function schedule(alg,cores=1){
  const p=[{id:'P1',at:0,bt:rand(6,8),pr:3},{id:'P2',at:1,bt:rand(2,4),pr:1},{id:'P3',at:2,bt:rand(1,3),pr:1},{id:'P4',at:rand(3,5),bt:rand(3,6),pr:2}];
  const q=2;
  let timeline,metrics,ready,policy;
  if(cores===2){const x=A.schedule(p,alg,2,q);timeline=x.trace.map(z=>z.cpu);metrics=x.metrics;policy='Two cores, '+(alg==='pprio'?'global preemptive priority (lower number higher)':alg==='srtf'?'global shortest remaining time':'non-preemptive FCFS')+'. Incumbents win equal-rank ties for preemptive policies; remaining ties earlier arrival then numeric PID; selected jobs retain cores; new jobs take lowest free core.';}
  else {const x=C.scheduling(p,alg,q);timeline=x.timeline.map(v=>[v]);metrics=x.metrics;ready=x.ready;policy=({fcfs:'FCFS, non-preemptive.',sjf:'SJF, non-preemptive.',srtf:'SRTF; preempt only for strictly shorter remaining time.',prio:'Non-preemptive priority; smaller number higher.',pprio:'Preemptive priority; smaller number higher; strict improvement.',rr:'Round Robin q=2. Arrivals before expired requeue.',prr:'Priority RR q=2; fixed priority classes; higher class preempts, preserves unused quantum and front position; arrivals before expired requeue.',mlq:'Fixed queues: priority 1 RR q=2, priority 2 RR q=4, priority 3 FCFS; no migration; higher queue preempts preserving budget; arrivals before expired requeue.',mlfq:'All enter Q0; quanta 2,4,8; expiry demotes one level, Q2 remains Q2; higher queue preempts preserving budget; no boosts/I/O; arrivals before expired requeue.'})[alg];}
  const ctx=table(p)+'\n'+policy+' Ties by arrival then PID unless incumbent rule applies. CPU-only; no switch overhead. Time cells [t,t+1). 0=idle.';
  grid(ctx,'Construct the CPU timeline.',seq(cores).map(i=>'CPU'+i),seq(timeline.length).map(String),seq(cores).flatMap(i=>timeline.map(z=>z[i])),'Timeline follows the stated policy; completion is the boundary after the last running cell.',seq(cores*timeline.length).map(()=>'text'));
  const primary=['fcfs','sjf','srtf','prio','pprio','rr'].includes(alg)&&cores===1,cols=primary?['ST','CT','TAT','WT','RT']:['CT','WT','RT'],chosen=primary?metrics:metrics.slice(0,2),vals=chosen.flatMap(m=>primary?[m.st,m.ct,m.tat,m.wt,m.rt]:[m.ct,m.wt,m.rt]);
  grid(ctx,'Compute the requested metrics from your timeline.',chosen.map(x=>x.id),cols,vals,'TAT=CT−AT; WT=TAT−BT; RT=ST−AT.');
  const labels=['Average TAT','Average WT','Average RT'],answers=['tat','wt','rt'].map(k=>round(sum(metrics.map(x=>x[k]))/p.length));
  if(alg==='rr'&&ready){const t=Math.min(2,ready.length-1);labels.push('Ready queue after dispatch at t='+t+' (comma-separated or empty)');answers.push(queue(ready[t]));}
  fields(ctx,labels,answers,'Average the metrics; utilization = busy CPU units / total available core units; throughput = completed jobs / elapsed time.',answers.map((v,i)=>i>=3?'sequence':number(v)?(Number.isInteger(Number(v))?'integer':'number'):'text'));
 }
 function replacement(alg,refs,n=3){
  const x=A.replacement(refs,n,alg),labels=seq(n).map(i=>'Frame '+i).concat(['Fault/Hit']),answers=seq(n).flatMap(i=>x.trace.map(z=>z.slots[i])).concat(x.trace.map(z=>z.hit?'H':'F'));

  const ctx=alg.toUpperCase()+'; '+n+' empty frames. References: '+refs.join(', ')+'. Lowest free slot and lowest slot on OPT ties. F=fault; H=hit; Free=empty.'+(alg==='clock'?' Circular hand starts at 0, bits start 0; hits set bit; on fault clear 1s while advancing; load with bit 1 and advance.':'');
  grid(ctx,'Trace frames after each reference; include F/H.',labels,refs.map((v,i)=>i+': '+v),answers,'Faults: '+x.faults+'. '+x.trace.map(z=>z.why).join(' '));
  const labels2=['Total faults','Hit ratio (%)'],vals=[x.faults,round(100*(refs.length-x.faults)/refs.length)],formats=['integer','number'];if(alg==='clock'){const ix=x.trace.map((z,i)=>!z.hit&&z.victim!==null?i:-1).filter(i=>i>=0).slice(0,2);for(const i of ix){labels2.push('Bits at reference '+i+' (comma-separated)','Next hand at reference '+i);vals.push(x.trace[i].bits.join(','),x.trace[i].hand);formats.push('sequence','integer');}}fields(ctx,labels2,vals,'Count F; hit ratio = hits / references; Clock clears set bits on the sweep.',formats);
 }
 function dispatch(alg,swap,compact=false){
  const p=[{id:'P1',at:0,bt:rand(6,9),pr:4,need:4},{id:'P2',at:1,bt:rand(3,5),pr:3,need:3},{id:'P3',at:2,bt:1,pr:1,need:4},{id:'P4',at:3,bt:rand(2,4),pr:2,need:2}];
  const free=seq(8).map(x=>x+rand(0,0));for(let i=7;i>0;i--){let j=rand(0,i);[free[i],free[j]]=[free[j],free[i]];}
  const x=A.paging(p,free,alg,2,swap),ctx=table(p)+'\nFree FIFO: '+free.join(', ')+'. '+alg.toUpperCase()+'; q=2 for RR; lower priority number higher. '+(swap?'Backing store ON: evict only enough individual pages from earliest-arrived other resident process, in page-ID order.':'Backing store OFF: skip jobs that cannot fit.')+' Allocate at dispatch, not arrival. Preempted pages remain unless evicted. On completion append resident frames in page-ID order. Equal rank keeps incumbent, then arrival/PID. RR arrivals precede expired requeue. Snapshots after dispatch, before CPU interval. Missing=previously loaded but absent page; Free=unowned physical frame.';
  const times=compact?[Math.min(3,x.trace.length-1)]:[Math.min(2,x.trace.length-1),Math.min(3,x.trace.length-1)],snaps=times.map(t=>x.trace[t]);
  const owner=(z,f)=>{for(const [pid,tab] of Object.entries(z.tables)){const page=tab.indexOf(f);if(page>=0)return pid+'['+page+']';}return 'Free';};
  grid(ctx,'For each snapshot enter PID[page] (for example P1[0]) or Free.',[...free].sort((a,b)=>a-b).map(v=>'Frame '+v),times.map(t=>'t='+t),[...free].sort((a,b)=>a-b).flatMap(v=>snaps.map(z=>owner(z,v))),'Follow dispatch allocation and release/eviction order.');
  const labs=[],vals=[],formats=[];for(const z of snaps){labs.push('CPU at t='+z.t,'Free FIFO at t='+z.t,'Missing pages at t='+z.t+' (PID[page] order or empty)');vals.push(z.cpu,queue(z.free),queue(Object.entries(z.tables).flatMap(([pid,tab])=>tab.flatMap((f,i)=>f===null?[pid+'['+i+']']:[])).sort()));formats.push('text','sequence','set');}
  for(const m of x.metrics){labs.push(m.id+' CT');vals.push(m.ct);formats.push('number');}labs.push('Final free FIFO');vals.push(queue(x.final));formats.push('sequence');
  fields(ctx,labs,vals,'Track each process, its resident page table and the FIFO. Missing pages are only from previously dispatched processes; completed processes are removed.',formats);
 }
 function whole(family,s){const qs=G.generate(family,s).records;add(qs[0]);add(qs[1]);const a=qs[2],b=qs[3],c=qs[4];grid(a.context,'Compute TAT, WT and RT for the requested processes.',a.rows.slice(0,2),['TAT','WT','RT'],seq(2).flatMap(i=>[a.answer[i*2],a.answer[i*2+1],c.answer[i]]),a.explanation);grid(b.context,'Give the last allocated frames for the requested process (before final release).',[b.rows[0]],b.columns,b.answer.slice(0,b.columns.length),b.explanation);}
 function cpp(n){
  const original=bank.find(q=>q.id==='CPP'+n+'-01');if(!original)throw Error('Missing program template');
  let ctx=original.context,labels=[],ans=[],formats=[];
  const F=(l,v,t)=>{labels.push(l);ans.push(v);formats.push(t|| (number(v)?(Number.isInteger(Number(v))?'integer':'number'):'text'));};
  if(n===1){const b=rand(4,9),steps=rand(1,b-2),core=rand(0,3);ctx+='\nTrace a fresh Job j(7,'+b+'): assign('+core+'), step() '+steps+' times, block(), step() once while waiting, wake(), assign(0), then finish.';F('Remaining after first steps',b-steps);F('Core after block',-1);F('Remaining after WAITING step',b-steps);F('State after wake','READY');F('Final state','FINISHED');F('Final core',-1);F('lines() after finishing',b);F('Friend class','Scheduler');F('Does another owning shared_ptr keep Job alive? yes/no','yes');}
  if(n===2){const shift=rand(0,20),a=[5,2,7,0].map(x=>x+shift);ctx=ctx.replace('free{5, 2, 7, 0}','free{'+a.join(', ')+'}')+'\nTrace: load(1,2), attempt load(2,3), release(1), load(2,2).';F('P1 frames initially',queue(a.slice(0,2)),'sequence');F('Does first load(2,3) succeed? true/false','false');F('Free count after failure',2);F('Free FIFO after release(1)',queue([...a.slice(2),...a.slice(0,2)]),'sequence');F('P2 frames after successful load',queue(a.slice(2)),'sequence');F('Does duplicate load(2,1) succeed? true/false','false');F('Friend class','MemoryManager');F('Can unrelated code access pool.free? yes/no','no');}
  if(n===3){const b=rand(2,7),c=rand(2,7),p=rand(11,50);ctx=ctx.split('// Unless otherwise')[0]+'\nScheduler(2); Job A pid='+p+' left=1, B pid='+(p+1)+' left='+b+', C pid='+(p+2)+' left='+c+'. Admit A,B,C, dispatch(), then tick().';F('CPU0 PID after dispatch',p);F('CPU0 PID after tick',p+2);F('B.left after tick',b-1);F('C.left after tick',c);F('queued() after tick',0);F('Total ticks until all finish',Math.max(b,1+c));F('owner(0) when idle',-1);F('owner(2) exception type','std::out_of_range');F('Does scheduler own/delete jobs? yes/no','no');F('Are simultaneous calls synchronized? yes/no','no');}
  if(n===4){const size=2**rand(8,11),f0=rand(3,8),f1=f0+1,off=rand(1,size-1);ctx=ctx.split('// Fresh PageTable')[0]+'\nFresh PageTable(4,'+size+'); map(0,'+f0+'), map(1,'+f1+'), map(3,'+(f1+2)+').';F('translate('+(size+off)+')',f1*size+off);F('translate('+(2*size)+')',-1);F('translate('+(4*size)+')',-1);F('resident()',3);F('After unmap(1), translate('+size+')',-1);F('map(2,0) succeeds? yes/no','yes');F('After map(2,0), translate('+(2*size+off)+')',off);F('map(4,1) succeeds? yes/no','no');F('Return type of translate','int');F('Can map enforce unique physical frame ownership? yes/no','no');}
  if(n===5){const k=rand(1,2),count=rand(4,5),ids=seq(count).map(i=>String.fromCharCode(65+i));ctx=ctx.split('// Fresh SimSemaphore')[0]+'\nFresh SimSemaphore('+k+'); '+ids.join(', ')+' wait in order; then signal twice.';F('Value after first wait',k-1);F('Value after all waits',k-count);F('Blocked count after all waits',count-k);F('First signal returns',ids[k]);F('Value after first signal',k-count+1);F('Second signal returns',ids[k+1]||'None');F('Blocked count after second signal',Math.max(0,count-k-2));F('Queue policy','FIFO');F('Real concurrent semaphore thread-safe? yes/no','no');F('Does sem(2) guarantee mutual exclusion? yes/no','no');}
  if(n===6){const k=rand(2,6);ctx=ctx.split('// Sequential classroom model. Fresh')[0]+'\nFresh MemoryPool('+2*k+'): load(1,'+k+'), load(2,'+k+'), swapOut(1), load(3,'+k+'), swapOut(2), reload(1).';F('P1 initial frames',queue(seq(k)),'sequence');F('P2 initial frames',queue(seq(k).map(i=>i+k)),'sequence');F('P1 onDisk after swapOut(1)? true/false','true');F('P3 frames',queue(seq(k)),'sequence');F('P1 reloaded frames',queue(seq(k).map(i=>i+k)),'sequence');F('PID still on disk',2);F('Free count at end',0);F('Reload(2) succeeds? true/false','false');F('Does load bypass disk residency? yes/no','no');F('Is LRU victim selection implemented? yes/no','no');F('Does concurrent load need external synchronization? yes/no','yes');}
  fields(ctx,labels,ans,'Trace the given class exactly, in order. Private members are accessible only to members/friends; check bounds and return values; this is a sequential classroom model.',formats);
 }
 switch(key){
 case 'pcb64':{const vals=[rand(100,9000),rand(0,4),BigInt(rand(1,65535))*0x100000000n+BigInt(rand(0,65535)),rand(1,64)*1024,rand(0,15),0xC0000000n+BigInt(rand(0,4096))],bytes=A.encodePCB(vals),decoded=A.decodePCB(bytes)[0];fields('32-byte packed little-endian PCB. Offsets 00 PID (4), 04 state (4), 08 PC (8), 10 memory (4), 14 open files (4), 18 parent pointer (8), hex offsets. States 0 NEW, 1 READY, 2 RUNNING, 3 WAITING, 4 TERMINATED. Bytes:\n'+bytes.map((x,i)=>x.toString(16).toUpperCase().padStart(2,'0')+((i+1)%16===0?'\n':' ')).join(''),decoded.map(x=>x.name+(x.w===8?' (0x + 16 hex digits)':x.name==='State'?' (name)':' (decimal)')),decoded.map(x=>x.answer),'Reverse bytes within each field, not across the record. Use exact 64-bit hexadecimal.',decoded.map(x=>x.w===8||x.name==='State'?'text':'number'));break;}
 case 'fork':{const n=rand(2,6),extra=rand(0,1);fields(n+' unconditional successful fork() calls, every resulting process reaches each call. '+(extra?'Afterward only the original parent executes one additional successful fork().':'No additional forks.'),['Total processes including original','New processes'],[2**n+extra,2**n+extra-1],'Each unconditional fork doubles the processes; original-only fork adds one.');break;}
 case 'amdahl':drill('amdahl');break;
 case 'fcfs':case 'sjf':case 'srtf':case 'prio':case 'pprio':case 'rr':case 'prr':case 'mlq':case 'mlfq':schedule(key);break;
 case 'multifcfs':schedule('fcfs',2);break;
 case 'multi':schedule('srtf',2);schedule('pprio',2);break;
 case 'metrics':{const old=rand(4,15),actual=rand(2,12),alpha=rand(1,9)/10,at=rand(2,6),bt=rand(3,8),st=at+rand(0,4),ct=st+bt+rand(0,4);fields('Previous predicted burst '+old+' ms, actual '+actual+' ms, alpha='+alpha+'. Separately CPU-only job AT='+at+', ST='+st+', BT='+bt+', CT='+ct+'.',['Next predicted burst (ms, 2 decimals)','TAT','WT','RT'],[round(alpha*actual+(1-alpha)*old),ct-at,ct-at-bt,st-at],'Exponential estimate = alpha×actual+(1−alpha)×previous.');const busy=rand(5,12),elapsed=busy+rand(2,6),jobs=rand(2,4);fields('CPU busy '+busy+' units over '+elapsed+' elapsed units; '+jobs+' jobs complete. Round to two decimals.',['CPU utilization %','Throughput jobs/unit'],[round(100*busy/elapsed),round(jobs/elapsed)],'Utilization=busy/elapsed; throughput=jobs/elapsed.');break;}
 case 'race':drill('race');break;
 case 'sem':gen('sem');break;
 case 'buffer':{const cap=rand(3,9),n=rand(1,cap-1);fields('Initially empty bounded buffer, capacity '+cap+'. Producer inserts '+n+', consumer removes all '+n+'; then consumer attempts one additional removal. Separately producer fills all '+cap+' slots and attempts another insertion. Standard wait(empty)/wait(full) before mutex; answer completed states before blocked wait.',['Initial empty','Initial full','After emptying: mutex','After emptying: empty','After emptying: full','Additional consumer blocks on','After filling: empty','After filling: full','Additional producer blocks on'],[cap,0,1,cap,0,'full',0,cap,'empty'],'Full counts occupied slots; empty counts free slots. A blocked operation waits before acquiring mutex.');break;}
 case 'ordering':{const k=rand(2,4);fields('Force S1→S2→S3 with semaphores X and Y. P1 executes S1 then signal(X); P2 must wait before S2 then signal(Y); P3 must wait before S3. Separately '+k+' callers wait on a zero-valued semaphore before one signal.',['Initial X','Initial Y','P2 waits on','P3 waits on','Still blocked after one signal','Flags-only Peterson competitors both spin: failed requirement'],[0,0,'X','Y',k-1,'progress'],'Zero initial semaphores enforce ordering; signal wakes one; both competitors spinning with empty critical section violates progress.');break;}
 case 'atomic':drill('atomic');gen('mutex');{const x=rand(0,1);fields('Atomic TestAndSet returns old boolean value and writes 1. Lock initially '+x+'. A then B call it with no release between.',['A returns','B returns','Did A acquire? yes/no'],[x,1,x===0?'yes':'no'],'Only a caller observing old zero acquired the lock.');}break;
 case 'readers':drill('readers');break;
 case 'base':drill('base');gen('segment');break;
 case 'allocation':{const h=[rand(3,5)*100,rand(5,7)*100,rand(2,4)*100,rand(6,8)*100],r=[rand(1,2)*100,rand(4,6)*100,rand(2,4)*100,rand(5,8)*100];const ctx='Holes (KB, index 0 onward): '+h.join(', ')+'. Requests: '+r.join(', ')+'. Each policy starts with original holes; ties lower index; no fit = -1 for both cells.';const a=['first','best','worst'];grid(ctx,'Trace all allocation methods.',r.map((v,i)=>'R'+(i+1)+' ('+v+' KB)'),a.flatMap(x=>[x+' index',x+' remainder']),r.flatMap((v,i)=>a.flatMap(k=>C.allocation(h,r,k).steps[i])),'First fit takes first eligible; best fit smallest eligible; worst fit largest eligible; split remaining hole.');drill('compact');break;}
 case 'address':{const page=2**rand(8,12),vpn=rand(1,6),off=rand(1,page-1),frame=rand(8,15),la=vpn*page+off;fields('Page size '+page+' bytes; logical address '+la+' ('+hex(la)+'); page '+vpn+' maps to frame '+frame+'.',['Page number','Offset (decimal)','Physical address (decimal)','Physical address (hex)'],[vpn,off,frame*page+off,hex(frame*page+off)],'Page=floor(LA/page size); offset=LA mod size; physical=frame×size+offset.');break;}
 case 'bits':drill('bits');drill('twolvl');{const va=rand(1,1023)*2**22+rand(1,1023)*4096+rand(1,4095);fields('32-bit virtual address '+hex(va)+'; split 10|10|12.',['Outer index (decimal)','Inner index (decimal)','Offset (hex)'],[Math.floor(va/2**22),Math.floor(va/4096)%1024,hex(va%4096)],'Extract outer, inner and offset bit fields.');}break;
 case 'inverted':drill('inverted');break;
 case 'valid':drill('valid');break;
 case 'tlb':drill('tlb');break;
 case 'malloc':{const a=rand(20,80),b=rand(10,30),c=rand(15,45);fields('Contiguous free block '+(a+b+c)+' bytes at address 0. malloc('+a+'), malloc('+b+'), then free first, then free second. Split exactly; coalesce adjacent free blocks; no metadata overhead.',['Free bytes after both mallocs','Start of remaining tail','Largest hole after first free', 'Largest hole after both frees'],[c,a+b,Math.max(a,c),a+b+c],'Split on allocation; only adjacent holes merge when freed.');break;}
 case 'replacement':{const offset=rand(0,7),a=seq(5).map(x=>x+offset);for(let i=4;i>0;i--){let j=rand(0,i);[a[i],a[j]]=[a[j],a[i]];}const refs=[a[0],a[1],a[2],a[0],a[3],a[1],a[4],a[2],a[rand(0,3)]];for(const k of ['fifo','lru','opt'])replacement(k,refs);break;}
 case 'belady':{const offset=rand(0,9),r=A.examples.refs.map(v=>v+offset),extra=rand(0,r.length-1);r.splice(extra,0,r[extra]);const f3=A.replacement(r,3,'fifo').faults,f4=A.replacement(r,4,'fifo').faults;fields('Shared reference string '+r.join(', ')+'. Compare FIFO and LRU, 3 and 4 empty frames.',['FIFO 3-frame faults','FIFO 4-frame faults','FIFO 3-frame hit %','FIFO Belady anomaly? yes/no','LRU 3-frame faults','LRU 4-frame faults','Can LRU exhibit Belady anomaly? yes/no'],[f3,f4,round(100*(r.length-f3)/r.length),f4>f3?'yes':'no',A.replacement(r,3,'lru').faults,A.replacement(r,4,'lru').faults,'no'],'FIFO can suffer Belady anomaly. LRU is a stack algorithm.');}break;
 case 'clock':{const o=rand(0,9),tail=rand(1,4);replacement('clock',[2,3,2,1,5,2,4,5,tail].map(v=>v+o));break;}
 case 'demand':drill('demand');drill('dirty');{const mem=rand(8,15)*10,h=rand(80,95)/100,p=.00001,f=rand(4,9)*1e6;fields('RAM '+mem+' ns; TLB hit '+round(h*100)+'%, lookup ignored; one-level table. Fault probability '+p+'; total fault path '+(f/1e6)+' ms.',['Non-fault EAT ns','Combined EAT ns (2 decimals)'],[round(mem*h+2*mem*(1-h)),round((1-p)*(mem*h+2*mem*(1-h))+p*f)],'Weight TLB hits and misses, then weight total fault path separately.');}break;
 case 'frames':gen('frames');gen('priorityframes');break;
 case 'working':drill('working');drill('pff');break;
 case 'memoryextra':{const request=2**rand(4,8)+rand(1,10),entries=2**rand(4,7),size=2**rand(10,13);fields('Buddy allocator uses power-of-two byte blocks; request '+request+' bytes. TLB '+entries+' entries, '+size+' B pages.',['Smallest buddy block (bytes)','TLB reach (bytes)'],[2**Math.ceil(Math.log2(request)),entries*size],'Round request up to the next power of two; TLB reach = entries×page size.');drill('fault');break;}
 case 'banker':gen('banker',[0,1,3]);drill('bankrequest');break;
 case 'detect':gen('detect');break;
 case 'rag':gen('rag');fields('P1 holds S, requests Q; P2 holds Q, requests S; each resource has one instance. Both hold until successful completion. Choose a single common acquisition order to prevent this cycle.',['Deadlock? yes/no','If both acquire S before Q, which condition is broken?'],['yes','circular wait'],'A cycle with single-instance resources implies deadlock; impose global acquisition order.');break;
 case 'dispatch':dispatch('srtf',false);break;
 case 'dispatchswap':dispatch('srtf',true);break;
 case 'dispatchother':dispatch('rr',true,true);dispatch('pprio',false,true);dispatch('sjf',false,true);break;
 case 'arrival':whole('noswap',seed);whole('oldest',G.seedMix(seed,1));break;
 case 'swaplru':whole('swaplru',seed);break;
 default:if(/^cpp[1-6]$/.test(key))cpp(+key.slice(3));else throw Error('Unhandled essential competency');
 }
 if(!records.length||records.some(q=>!q.points||!['grid','number','text'].includes(q.type)||q.type==='grid'&&q.rows.length*q.columns.length!==q.points))throw Error('Invalid essential record');
 return records;
}
const signature=records=>JSON.stringify(records.map(q=>[q.context,q.prompt,q.answer]));
function resolve(id,env){const m=/^E46:([a-z0-9]+):(\d+):(\d+)$/.exec(id);if(!m||!byKey[m[1]]||!validSeed(+m[2]))return null;try{const q=build(m[1],+m[2],env)[+m[3]];return q?.id===id?q:null;}catch{return null;}}
function matches(r,env){try{return !!r&&r.mode==='topic'&&r.moduleStudyTrack==='problem'&&r.moduleStudyScope==='essential'&&byKey[r.essentialKey]?.module===r.topicModule&&validSeed(r.seed)&&JSON.stringify(r.ids)===JSON.stringify(build(r.essentialKey,r.seed,env).map(q=>q.id));}catch{return false;}}
function progress(module,history,env,engine){
 const runs=[...new Map(history.filter(r=>r?.essentialKey).map(r=>[r.id,r])).values()].sort((a,b)=>(a.started||0)-(b.started||0));
 return list(module).map(spec=>{let mastered=false,latest=null,attempts=0,used=new Set();for(const r of runs){if(r.essentialKey!==spec.key||!matches(r,env))continue;const records=build(spec.key,r.seed,env),sig=signature(records),fresh=!used.has(sig);used.add(sig);if(r.assisted||r.answerMode!=='manual'||r.feedbackTiming!=='deferred'||r.exactCorrection||r.evidenceVersion!==1||!r.finished||!r.firstAnswers||r.expired)continue;let earned=0,total=0;for(const q of records){const g=engine.grade(q,Object.hasOwn(r.firstAnswers,q.id)?r.firstAnswers[q.id]:undefined);earned+=g.earned;total+=g.total;}attempts++;latest={id:r.id,earned,total,pct:Math.round(1000*earned/total)/10,fresh};if(fresh&&earned===total&&total>0)mastered=true;}return {...spec,mastered,attempts,latest};});
}
function freshSeed(key,seed,runs,env){
 const used=new Set(runs.filter(r=>r.essentialKey===key&&matches(r,env)).map(r=>signature(build(key,r.seed,env))));
 for(let i=0;i<512;i++){const s=(seed+i*2654435761)>>>0;if(!used.has(signature(build(key,s,env))))return s;}
 throw Error('No fresh scenario found for this competency. Review previous attempts in Progress.');
}
const api={catalog,list,byKey,build,resolve,matches,progress,freshSeed,signature};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ACEEssential=api;
})(typeof globalThis!=='undefined'?globalThis:this);
