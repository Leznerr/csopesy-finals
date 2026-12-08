const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
function auditSwapAndRR(d){
 const bank=new Map(d.bank.map(q=>[q.id,q])),issues=[],checked=[];
 const check=(id,expected)=>{const q=bank.get(id);if(!q)throw Error("missing "+id);const a=Array.isArray(q.answer)?q.answer:[q.answer],b=Array.isArray(expected)?expected:[expected];checked.push({id,fields:b.length});if(a.length!==b.length||a.some((v,i)=>String(v)!==String(b[i])))issues.push({id,actual:q.answer,expected});};
 const parse=c=>[...c.matchAll(/^P(\d+) \| (\d+) \| (\d+)(?: \| (\d+))?$/gm)].map(m=>({id:"P"+m[1],at:+m[2],burst:+m[3],left:+m[3],need:+(m[4]||0),frames:null,first:null,ct:null,loaded:-1,last:-1}));
 for(const q of d.bank.filter(q=>/^V\d\d-G[56]$/.test(q.id))){
  const jobs=parse(q.context),free=q.context.match(/Initial free queue: \[([^\]]+)\]/)[1].split(/,\s*/).map(Number),total=free.length,backing=Array(q.rows.length-total).fill(null),snap=+q.prompt.match(/t=(\d+)/)[1];let current=null;
  const order=(a,b)=>a.at-b.at||a.id.localeCompare(b.id);
  function load(j,t){
   const slot=backing.indexOf(j.id);if(slot>=0)backing[slot]=null;
   while(free.length<j.need){
    const residents=jobs.filter(x=>x!==j&&x.frames!==null),waiting=residents.filter(x=>x!==current),pool=waiting.length?waiting:residents;
    const victim=pool.sort((a,b)=>Math.max(a.last,a.loaded)-Math.max(b.last,b.loaded)||a.loaded-b.loaded||order(a,b))[0];if(!victim)throw Error("no victim");
    const idx=backing.indexOf(null);if(idx<0)throw Error("no backing slot");backing[idx]=victim.id;free.push(...victim.frames);victim.frames=null;
   }
   j.frames=free.splice(0,j.need);j.loaded=t;
  }
  for(let t=0;t<=snap;t++){
   if(current&&current.left===0){current.ct=t;free.push(...current.frames);current.frames=null;current=null;}
   for(const j of jobs.filter(j=>j.at===t).sort(order))load(j,t);
   current=jobs.filter(j=>j.at<=t&&j.left>0).sort((a,b)=>a.left-b.left||Number(b===current)-Number(a===current)||order(a,b))[0]||null;
   if(current&&!current.frames)load(current,t);
   const owners=Array(total).fill("Free");for(const j of jobs)for(const frame of j.frames||[]){if(owners[frame]!=="Free")throw Error("double allocated frame");owners[frame]=j.id;}
   if(free.length!==owners.filter(x=>x==="Free").length||new Set(free).size!==free.length||free.some(f=>owners[f]!=="Free"))throw Error("frame conservation");
   if(t===snap)check(q.id,[...owners,...backing.map(x=>x||"Free")]);
   if(current){current.left--;current.last=t;}
  }
 }
 const jobs=parse(bank.get("MID-18").context),quantum=+bank.get("MID-18").context.match(/Quantum (\d+)/)[1],queue=[],trace=[];let current=null,used=0,t=0;
 while(jobs.some(j=>j.left>0)){
  if(t>1000)throw Error("RR nontermination");
  if(current&&current.left===0)current=null;
  queue.push(...jobs.filter(j=>j.at===t));
  if(current&&used===quantum){queue.push(current);current=null;}
  if(!current){current=queue.shift()||null;used=0;}
  trace.push({cpu:current?.id||"0",queue:queue.map(j=>j.id)});
  if(current){if(current.first===null)current.first=t;if(--current.left===0)current.ct=t+1;used++;}
  t++;
 }
 const by=id=>jobs.find(j=>j.id===id),tat=j=>j.ct-j.at,wt=j=>tat(j)-j.burst,sort=(fn)=>[...jobs].sort((a,b)=>fn(a)-fn(b));
 check("MID-18",trace[10].queue.join(", "));check("MID-19",trace[15].cpu);check("MID-20",by("P3").first);check("MID-21",by("P4").ct);check("MID-22",sort(j=>j.ct)[0].id);check("MID-23",sort(j=>j.ct).at(-1).id);check("MID-24",sort(tat)[0].id);check("MID-25",sort(wt).at(-1).id);check("MID-26",jobs.reduce((s,j)=>s+tat(j),0)/jobs.length);check("MID-27",jobs.reduce((s,j)=>s+wt(j),0)/jobs.length);
 return {records:checked.length,fields:checked.reduce((s,x)=>s+x.fields,0),issues};
}
const d=JSON.parse(fs.readFileSync('index.html','utf8').match(/<script id="ace-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
test('legacy whole-process swapping and reconstructed midterm RR match independent simulation',()=>{const r=auditSwapAndRR(d);assert.deepEqual(r.issues,[]);assert.equal(r.records,18);assert.equal(r.fields,122);console.log(JSON.stringify(r));});
