const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
function auditMemory(d){
 const records=new Map(d.bank.map(q=>[q.id,q])),results=[],issues=[];
 const get=id=>{const q=records.get(id);if(!q)throw Error("Missing "+id);return q;};
 const eq=(id,expected,unordered=false)=>{const q=get(id),actual=q.answer;
 let a=Array.isArray(actual)?actual:[actual],b=Array.isArray(expected)?expected:[expected];
 if(unordered){a=String(actual).split(/,\s*/).sort();b=String(expected).split(/,\s*/).sort();}
 const ok=a.length===b.length&&a.every((x,i)=>String(x)===String(b[i])||(typeof b[i]==="number"&&Number.isFinite(+x)&&Math.abs(+x-b[i])<1e-8));
 results.push({id,fields:Array.isArray(expected)?expected.length:1});if(!ok)issues.push({id,actual,expected});
 };
 const prompt=id=>get(id).prompt,ctx=id=>get(id).context,nums=s=>[...s.matchAll(/\d+(?:\.\d+)?/g)].map(m=>+m[0]),csv=a=>a.join(", ");
 const pcb=prompt("LAB-PCB").split("Bytes: ")[1].split(".")[0].split("|").map(s=>s.trim().split(/\s+/).reduce((n,b,i)=>n+parseInt(b,16)*256**i,0));eq("LAB-PCB",pcb);
 let sem=+prompt("LAB-SEM").match(/starts at (\d+)/)[1];eq("LAB-SEM",get("LAB-SEM").rows.map(r=>sem+=r.endsWith("wait")?-1:1));
 eq("LAB-BANK",[...prompt("LAB-BANK").matchAll(/Max=\((\d+),(\d+)\), Alloc=\((\d+),(\d+)\)/g)].flatMap(m=>[+m[1]-m[3],+m[2]-m[4]]));
 {const [t,m,h]=[...prompt("LAB-TLB").matchAll(/(?:lookup=|RAM=|ratio=)([\d.]+)/g)].map(x=>+x[1]);eq("LAB-TLB",[t+m,t+2*m,t+m*h+2*m*(1-h)]);}
 {const [size,addr,page,frame]=nums(prompt("LAB-ADDR"));if(Math.floor(addr/size)!==page)throw Error("page mismatch");eq("LAB-ADDR",[page,addr%size,frame*size+addr%size]);}
 {const [total,...sizes]=nums(prompt("LAB-FRAME"));eq("LAB-FRAME",sizes.map(n=>total*n/sizes.reduce((s,x)=>s+x,0)));}
 {const [s,n]=nums(prompt("LAB-NUM1"));eq("LAB-NUM1",1/(s+(1-s)/n));}
 {const [a,c,b]=nums(prompt("LAB-NUM2"));eq("LAB-NUM2",c-a-b);}
 {const [s,a]=nums(prompt("LAB-NUM3"));eq("LAB-NUM3",a%s);}
 {const [n,a,b]=nums(prompt("LAB-NUM4"));eq("LAB-NUM4",n*b/(a+b));}
 {const [n,f]=nums(prompt("LAB-NUM5"));eq("LAB-NUM5",n-f);}
 const refs=nums(ctx("MOCK-41").match(/Reference string: ([\d, ]+)\./)[1]);
 function replacePages(alg,n){
  const slots=[],last=new Map(),loaded=new Map(),trace=[];
  for(let i=0;i<refs.length;i++){const page=refs[i],hit=slots.includes(page);let victim=null;if(!hit){if(slots.length<n)slots.push(page);else{
   const next=p=>{const j=refs.indexOf(p,i+1);return j<0?Infinity:j;};
   victim=[...slots].sort((a,b)=>alg==="FIFO"?loaded.get(a)-loaded.get(b):alg==="LRU"?last.get(a)-last.get(b):next(b)-next(a)||slots.indexOf(a)-slots.indexOf(b))[0];
   slots[slots.indexOf(victim)]=page;}loaded.set(page,i);}last.set(page,i);trace.push({hit,victim,slots:[...slots]});}
  return {trace,faults:trace.filter(x=>!x.hit).length};
 }
 const f3=replacePages("FIFO",3),f4=replacePages("FIFO",4),l3=replacePages("LRU",3),l4=replacePages("LRU",4),o3=replacePages("OPT",3);
 eq("MOCK-41",f3.faults);eq("MOCK-42",f4.faults);eq("MOCK-43",f4.faults>f3.faults?"Belady anomaly":"No anomaly");eq("MOCK-44",l3.faults);eq("MOCK-45",o3.faults);
 eq("MOCK-46",f3.trace[nums(prompt("MOCK-46")).at(-1)-1].victim);eq("MOCK-47",l3.trace[nums(prompt("MOCK-47")).at(-1)-1].victim);eq("MOCK-48",csv(l3.trace[nums(prompt("MOCK-48")).at(-1)-1].slots),true);eq("MOCK-49",+(100*(refs.length-o3.faults)/refs.length).toFixed(1));eq("MOCK-50",l4.faults);
 for(const id of ["MOCK-51","MOCK-52"]){const [s,...v]=nums(prompt(id)),a=v.pop();eq(id,v[Math.floor(a/s)]*s+a%s);}
 {const [bits,kb,pte]=nums(prompt("MOCK-53")),off=Math.log2(kb*1024),n=2**(bits-off);eq("MOCK-53",csv([off,n,n*pte]));}
 {const [size,page]=nums(prompt("MOCK-54")),n=Math.ceil(size/page);eq("MOCK-54",csv([n,n*page-size]));}
 for(const id of ["MOCK-55","MOCK-56"]){const [base,limit,a]=nums(prompt(id));eq(id,a<limit?base+a:"trap");}
 {const [m,h]=nums(prompt("MOCK-57"));eq("MOCK-57",m*h/100+2*m*(1-h/100));}
 {const [m,ms,p]=nums(prompt("MOCK-58"));eq("MOCK-58",(1-p)*m+p*ms*1e6);}
 {const v=nums(prompt("MOCK-59")),holes=v.slice(0,-2).map((n,i)=>({n,i})),out=[];for(const req of v.slice(-2)){const h=holes.filter(h=>h.n>=req).sort((a,b)=>a.n-b.n||a.i-b.i)[0];out.push(h.n);h.n-=req;}eq("MOCK-59",csv(out));}
 {const [total,...sizes]=nums(prompt("MOCK-60"));eq("MOCK-60",csv(sizes.map(n=>total*n/sizes.reduce((s,x)=>s+x,0))));}
 {let s=+ctx("MOCK-61").match(/S=(\d+)/)[1],queue=[],trace=[];for(const m of ctx("MOCK-61").matchAll(/(P\d+) (wait|signal)/g)){let woke=null;if(m[2]==="wait"){if(--s<0)queue.push(m[1]);}else if(++s<=0)woke=queue.shift();trace.push({s,blocked:queue.length,woke});}eq("MOCK-61",trace[2].s);eq("MOCK-62",trace[3].blocked);eq("MOCK-63",trace[4].woke);eq("MOCK-64",trace[5].s);}
 {const c=ctx("MOCK-65"),n=+c.match(/N=(\d+)/)[1];let full=0;for(const m of c.matchAll(/(inserts|removes) (\d+)/g))full+=(m[1]==="inserts"?1:-1)*m[2];eq("MOCK-65",csv([1,n-full,full]));eq("MOCK-66",full===n?"block, empty":"proceed");}
 {const m=prompt("MOCK-70").match(/frameSize = (\d+).*?=\s*\{([\d, ]+)\}.*?translate\(\d+, (\d+)\)/),size=+m[1],tab=nums(m[2]),addr=+m[3];eq("MOCK-70",tab[Math.floor(addr/size)]*size+addr%size);}
 function paging(context,dispatch){
  const jobs=[...context.matchAll(/^P(\d+) \| (\d+) \| (\d+)(?: \| (\d+) \| \d+)?$/gm)].map(m=>({id:"P"+m[1],at:+m[2],rem:+m[3],need:+(m[4]||4),frames:null,ct:null,first:null}));
  const free=nums(context.match(/FIFO: ([\d, ]+)/i)[1]),initial=[...free],trace=[],assigned={},allocationTime={};let current=null;
  const admit=(j,t)=>{j.frames=free.splice(0,j.need);assigned[j.id]=[...j.frames];allocationTime[j.id]=t;};
  for(let t=0;jobs.some(j=>j.ct===null);t++){
   if(t>1000)throw Error("paging nontermination");
   if(current&&current.rem===0){current.ct=t;free.push(...current.frames);current.frames=null;current=null;}
   if(jobs.every(j=>j.ct!==null))break;
   const pending=jobs.filter(j=>j.at<=t&&j.ct===null);
   if(!dispatch)for(const j of pending.filter(j=>j.frames===null).sort((a,b)=>a.at-b.at||a.id.localeCompare(b.id)))if(free.length>=j.need)admit(j,t);
   const candidates=pending.filter(j=>j.frames!==null||(dispatch&&free.length>=j.need)).sort((a,b)=>a.rem-b.rem||Number(b===current)-Number(a===current)||a.at-b.at||a.id.localeCompare(b.id));
   current=candidates[0]||null;
   if(current&&current.frames===null)admit(current,t);
   if(current&&current.first===null)current.first=t;
   const owners={};for(const j of pending)for(const frame of j.frames||[])owners[frame]=j.id;
   const waiting=pending.filter(j=>!j.frames).map(j=>j.id);
   if(new Set([...free,...Object.keys(owners).map(Number)]).size!==initial.length||free.length+Object.keys(owners).length!==initial.length)throw Error("frame conservation");
   trace.push({cpu:current?.id||"0",waiting,free:[...free],owners});
   if(current)current.rem--;
  }
  return {trace,assigned,allocationTime,jobs,free};
 }
 const a=paging(ctx("MOCK-31"),false),b=paging(ctx("MOCK36-31"),true);
 eq("MOCK-31",csv(a.assigned.P3));eq("MOCK-32",a.trace[3].cpu);eq("MOCK-33",csv(a.trace[4].waiting));eq("MOCK-34",csv(a.assigned.P4));eq("MOCK-35",a.allocationTime.P5);eq("MOCK-36",csv(a.assigned.P5));eq("MOCK-37",csv(a.trace[6].free));eq("MOCK-38",a.trace[8].owners[12]);eq("MOCK-39",a.jobs[0].ct);eq("MOCK-40",csv(a.free));
 eq("MOCK36-31",csv(b.assigned.P3));eq("MOCK36-32",b.trace[3].cpu);eq("MOCK36-33",csv(b.trace[4].waiting));eq("MOCK36-34",csv([b.trace[6].cpu,...b.assigned[b.trace[6].cpu]]));eq("MOCK36-35",csv(b.assigned.P4));eq("MOCK36-36",b.jobs.find(j=>j.id==="P4").first);eq("MOCK36-37",csv(b.trace[8].free));eq("MOCK36-38",b.trace[8].owners[12]);eq("MOCK36-39",b.jobs[0].ct);eq("MOCK36-40",csv(b.free));
 return {records:results.length,fields:results.reduce((n,x)=>n+x.fields,0),issues};
}
const d=JSON.parse(fs.readFileSync('index.html','utf8').match(/<script id="ace-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
test('legacy memory, synchronization, PCB and paging fixtures match independent calculations',()=>{const r=auditMemory(d);assert.deepEqual(r.issues,[]);assert.equal(r.records,58);assert.equal(r.fields,76);console.log(JSON.stringify(r));});
