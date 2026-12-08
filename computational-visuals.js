/* Computational presentation: no grading, question generation or persistence mutations. */
(function(root){const api=(function visualFactory(root){
"use strict";
const esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const hex=x=>x.toString(16).toUpperCase().padStart(2,"0"),list=x=>x.join(", "),vec=x=>"["+list(x)+"]",fmt=x=>Number(x.toFixed(6)).toString();
function pcb(q){
 if(q.type!=="grid"||q.columns?.length!==1||q.columns[0]!=="Decimal"||!Array.isArray(q.rows))return null;
 let endian,bytes,fields=[];
 if(q.prompt==="Packed little-endian fields: PID uint32 @0, PC uint32 @4, memory uint32 @8, parent pointer uint32 @12. Bytes: 00 08 00 00 | 34 12 00 00 | 00 10 00 00 | 00 20 00 00. Enter decimal values."&&q.id==="LAB-PCB"){
  endian="little";bytes="00 08 00 00 34 12 00 00 00 10 00 00 00 20 00 00";fields=q.rows.map((name,i)=>({name,width:4,offset:i*4}));
 }else if(/^G3:pcb:\d+:\d+$/.test(q.id)&&q.prompt==="Decode every packed PCB field into unsigned decimal."){
  const lines=String(q.context??"").split("\n"),last=lines.pop()?.match(/^No padding, (little|big) endian\. Bytes: ((?:[0-9A-F]{2} )*[0-9A-F]{2})$/i);
  if(!last)return null;endian=last[1].toLowerCase();bytes=last[2];
  for(const line of lines){const m=line.match(/^(.+): unsigned ([1248]) bytes @ (\d+)$/);if(!m)return null;fields.push({name:m[1],width:Number(m[2]),offset:Number(m[3])});}
 }else return null;
 const raw=bytes.split(" ").map(b=>parseInt(b,16));let offset=0;
 if(fields.length!==q.rows.length||fields.some((f,i)=>{let bad=f.offset!==offset||f.name!==q.rows[i]||f.width>4;offset+=f.width;return bad;})||offset!==raw.length)return null;
 return {endian,fields:fields.map(f=>({...f,bytes:raw.slice(f.offset,f.offset+f.width)}))};
}
function table(headers,rows,label){return '<div class="vc-scroll" tabindex="0" role="region" aria-label="'+esc(label)+'"><table class="vc-table"><caption>'+esc(label)+'</caption><thead><tr>'+headers.map(x=>'<th scope="col">'+esc(x)+'</th>').join("")+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map((x,i)=>i?'<td>'+esc(x)+'</td>':'<th scope="row">'+esc(x)+'</th>').join("")+'</tr>').join("")+'</tbody></table></div>';}
function bytesMarkup(bytes){return '<span class="vc-bytes">'+bytes.map(b=>'<code>'+hex(b)+'</code>').join("")+'</span>';}
function title(q){return pcb(q)?"Decode a packed Process Control Block":q.prompt;}
function givenSupplement(q){
 const c=String(q.context??""),p=String(q.prompt??""),family=String(q.id??"").match(/^G3:([a-z]+):/)?.[1];
 const ref=c.match(/(?:Reference string|References):?\s*([\d,\s]+)(?=[.;\n]|$)/i);
 let refs=ref?ref[1].trim().split(/\s*,\s*/).filter(x=>/^\d+$/.test(x)):null;
 if(!refs&&q.type==="grid"&&q.rows?.at(-1)==="Fault/Hit"&&/^(FIFO|LRU|OPT):/.test(p)&&q.columns?.every(v=>/^\d+$/.test(v)))refs=q.columns;
 if(refs?.length)return '<div class="vc-input-sequence"><h4>Reference sequence · left to right</h4><div class="vc-sequence">'+refs.map((v,i)=>'<span><small>'+i+'</small><code>'+esc(v)+'</code></span>').join("")+'</div></div>';
 // Exact data fragments from question text, displayed without calculating anything.
 const fragments=[];
 for(const m of (c||p).matchAll(/(?:page size\s+\d+\s+bytes|logical address\s+\d+|hit rate\s+\d+%|TLB\s+\d+\s+ns|memory\s+\d+\s+ns|(?:initial counting semaphore|initial value)\s*[:=]?\s*\d+|(?:initial free queue|initial FIFO|available)\s*:\s*\[?[\d, ]+\]?|window size\s*[:=]?\s*\d+|Δ\s*=\s*\d+|quantum\s+\d+|frames\s*=\s*\d+|total frames\s*[:=]?\s*\d+|buffer capacity\s+\d+)/gi)){const value=m[0].trim();if(!fragments.includes(value))fragments.push(value);}
 if(fragments.length>=2)return '<div class="vc-facts" aria-label="Given parameters">'+fragments.map(x=>'<span><b>'+esc(x)+'</b></span>').join("")+'</div>';
 return "";
}
function generatedGiven(q,gen=root.ACEGen){
 if(!gen||!q.id)return "";
 const id=gen.parseId(q.id);if(!id)return "";
 let b,record;try{b=gen.generate(id.kind,id.seed);record=b.records[id.index];}catch{return "";}
 if(!record||record.prompt!==q.prompt||record.context!==q.context||JSON.stringify(record.rows)!==JSON.stringify(q.rows)||JSON.stringify(record.columns)!==JSON.stringify(q.columns))return "";
 const s=b.spec,k=b.kind,c=String(q.context??""),facts=(pairs)=>'<div class="vc-facts">'+pairs.map(([label,value])=>'<span><small>'+esc(label)+'</small><b>'+esc(value)+'</b></span>').join("")+'</div>';
 const seq=(label,values)=>'<div class="vc-input-sequence"><h4>'+esc(label)+'</h4><div class="vc-sequence">'+values.map((v,i)=>'<span><small>'+i+'</small><code>'+esc(v)+'</code></span>').join("")+'</div></div>';
 let body="";
 if(Array.isArray(s.p)){
  const lines=c.split("\n"),head=lines[0].split(" | "),rows=[];let i=1;
  while(i<lines.length&&/^P\d+ \| /.test(lines[i])){const cells=lines[i].split(" | ");if(cells.length!==head.length)return "";rows.push(cells);i++;}
  if(!rows.length)return "";
  body=table(head,rows,"Process data")+(i<lines.length?'<div class="vc-rules">'+esc(lines.slice(i).join("\n"))+'</div>':"");
  if(s.frames)body+=seq("Initial free-frame queue",s.frames);
  return '<section class="vc-given" aria-label="Given data">'+body+'</section>';
 }
 if(k==="allocation")body=seq("Holes in address order (KB)",s.holes)+seq("Request sizes (KB)",s.requests)+facts([["Fit policy",s.alg+"-fit"]]);
 else if(k==="address")body=facts([["Page size",s.pageSize+" bytes"]])+table(["Page","Frame"],s.table.map((v,i)=>[i,v]),"Page table")+seq("Logical addresses",s.addresses);
 else if(k==="tlb")body=facts([["Hit rate",Math.round(s.h*100)+"%"],["TLB lookup",s.t+" ns"],["Memory access",s.m+" ns"]]);
 else if(k==="demand")body=facts([["Fault probability",s.p.toFixed(5)],["Normal path",s.normal+" ns"],["Fault path",s.fault+" ns"]]);
 else if(k==="frames"||k==="priorityframes")body=facts([["Available frames",s.m]])+table(["Process",k==="frames"?"Pages":"Weight"],s.sizes.map((v,i)=>["P"+(i+1),v]),"Allocation inputs");
 else if(["fifo","lru","opt"].includes(k))body=facts([["Replacement policy",k.toUpperCase()],["Physical frames",s.n]])+seq("Reference sequence · left to right",s.refs);
 else if(k==="working")body=facts([["Window Δ",s.window]])+seq("Reference sequence · left to right",s.refs);
 else if(k==="fragment")body=facts([["Page size",s.pageSize+" bytes"]])+table(["Process","Size (bytes)"],s.sizes.map((v,i)=>["P"+(i+1),v]),"Process sizes");
 else if(k==="sem")body=facts([["Initial count",s.initial]])+table(["Step","Actor","Operation"],s.events.map((e,i)=>[i+1,...e]),"Operation order");
 else if(k==="mutex")body=table(["Step","Actor","Operation"],s.events.map((e,i)=>[i+1,...e]),"Operation order");
 else if(k==="rag")body=table(["Resource","Current owner"],s.owners.map((v,i)=>["R"+(i+1),"P"+(v+1)]),"Resource ownership")+table(["Process","Requested resource"],s.requests.map((v,i)=>["P"+(i+1),v===null?"None":"R"+(v+1)]),"Requests");
 if(!body)return "";
 return '<section class="vc-given" aria-label="Given data">'+body+(c?'<div class="vc-rules">'+esc(c)+'</div>':"")+'</section>';
}
function rawByteTable(bytes,base=null){
 const headers=["Address",...Array.from({length:16},(_,i)=>"+"+i.toString(16).toUpperCase())];
 const rows=Array.from({length:Math.ceil(bytes.length/16)},(_,r)=>[base===null?"+"+(r*16).toString(16).toUpperCase().padStart(2,"0"):"0x"+(base+r*16).toString(16).toUpperCase().padStart(8,"0"),...Array.from({length:16},(_,i)=>bytes[r*16+i]===undefined?"":hex(bytes[r*16+i]))]);
 return table(headers,rows,"Raw memory dump (increasing byte offsets)");
}
function given(q,{strict=false}={}){
 const p=pcb(q);
 if(p){
  const layout=table(["Field","Byte offset (decimal)","Size (bytes)"],p.fields.map(f=>[f.name,f.offset,f.width]),"PCB layout");
  return '<section class="vc-given" aria-label="PCB input data"><p>Foundational PCB drill. Assume '+esc(p.endian)+'-endian byte order, packed layout, no padding. Enter unsigned decimal values.</p>'+layout+rawByteTable(p.fields.flatMap(f=>f.bytes))+'</section>';
 }
 if(/^(?:G3:pcbexam|C48:pcb64):\d+:\d+$/.test(q.id)){
  const c=String(q.context??""),mark="Raw memory dump (increasing byte offsets):\n",i=c.indexOf(mark);
  if(i>=0){const lines=c.slice(i+mark.length).split("\n"),head=lines.shift().split(" | "),rows=lines.map(l=>l.split(" | "));if(head.length===17&&rows.length===4&&rows.every(r=>r.length===17&&r.slice(1).every(b=>/^[0-9A-F]{2}$/.test(b))))return '<section class="vc-given" aria-label="PCB input data"><pre class="context">'+esc(c.slice(0,i).trim())+'</pre>'+table(head,rows,"Raw memory dump (increasing byte offsets)")+'</section>';}
 }
 // Independent exam: original question text and source tables only; no extracted parameter cards.
 if(strict)return "";
 // Preserve the complete original wording; only transform a strictly recognized matrix.
 const lines=String(q.context??"").split("\n"),header=lines.findIndex(l=>/^(Process \| Allocation \| (Max|Outstanding request)|Segment \| Base \| Limit)$/.test(l));
 if(header>=0){const heads=lines[header].split(" | "),rows=[];let i=header+1;while(i<lines.length&&/^(P\d+|\d+) \| /.test(lines[i])){let row=lines[i].split(" | ");if(row.length!==heads.length)return "";rows.push(row);i++;}
 if(rows.length)return '<section class="vc-given" aria-label="Given data">'+(header?'<p>'+esc(lines.slice(0,header).join("\n"))+'</p>':"")+table(heads,rows,"Given matrix")+(i<lines.length?'<p class="vc-rules">'+esc(lines.slice(i).join("\n"))+'</p>':"")+'</section>';}
 const generatedInput=generatedGiven(q);if(generatedInput)return generatedInput;if(/^Process \| Arrival \| Burst/m.test(String(q.context??"")))return "";const extra=givenSupplement(q);return extra?'<section class="vc-given" aria-label="Given data">'+extra+(q.context?'<div class="vc-rules">'+esc(q.context)+'</div>':"")+'</section>':"";
}
function gantt(timeline){
 if(!Array.isArray(timeline)||!timeline.length)return "";
 const units=timeline.map(v=>Array.isArray(v)?v:[v]),n=units[0].length;
 if(units.some(u=>u.length!==n))return "";
 return '<div class="vc-scroll" tabindex="0" role="region" aria-label="CPU Gantt chart"><div class="vc-gantt" style="--vc-units:'+units.length+'"><div class="vc-gantt-axis"><span>Time</span>'+units.map((_,i)=>'<span>'+i+'</span>').join("")+'</div>'+Array.from({length:n},(_,core)=>{const runs=[];units.forEach((u,i)=>{const pid=String(u[core]??"0"),prev=runs.at(-1);if(prev?.pid===pid)prev.len++;else runs.push({pid,start:i,len:1});});return '<div class="vc-gantt-row"><span>CPU '+core+'</span>'+runs.map(x=>{const idle=x.pid==="0"||x.pid==="Idle",tone=/^P\d+$/.test(x.pid)?Number(x.pid.slice(1))%5:0;return '<div class="vc-run '+(idle?"vc-idle":"vc-pid-"+tone)+'" style="grid-column:'+(x.start+2)+' / span '+x.len+'"><b>'+esc(idle?"Idle":x.pid)+'</b><small>'+x.start+'–'+(x.start+x.len)+'</small></div>';}).join("")+'</div>';}).join("")+'</div></div>';
}
function disclose(label,body){return '<details class="vc-trace"><summary>'+esc(label)+'</summary>'+body+'</details>';}
function step(n,title,body){return '<div class="vc-step"><span class="vc-number" aria-hidden="true">'+n+'</span><div><h5>'+esc(title)+'</h5>'+body+'</div></div>';}
function para(s){return '<p>'+esc(s)+'</p>';}
function section(body){return '<section class="vc-solution" aria-label="Worked solution"><h4>Step-by-step solution</h4>'+body+'</section>';}
function pcbSolution(q,p){
 const decoded=p.fields.map(f=>{const ordered=p.endian==="little"?[...f.bytes].reverse():[...f.bytes],terms=ordered.map((b,i)=>b*256**(ordered.length-1-i));return {...f,ordered,terms,value:terms.reduce((a,b)=>a+b,0)};});
 if(!Array.isArray(q.answer)||decoded.some((f,i)=>String(f.value)!==String(q.answer[i])))return "";
 return section(step(1,"Locate the field",para("Use the byte offset and width to extract only that field. Each pair of hex digits is one byte."))+step(2,"Apply the byte order",para(p.endian==="little"?"Reverse the byte groups within each field; do not reverse individual hex digits.":"Keep the bytes in their original order (most significant byte first)."))+step(3,"Convert to decimal",para("From right to left, the place values are 1, 256, 65,536 and 16,777,216. Multiply each byte’s decimal value by its place value and add."))+'<div class="vc-decodes">'+decoded.map((f,i)=>'<article class="vc-decode vc-tone-'+i%4+'"><h5>'+esc(f.name)+' <small>offset '+f.offset+'</small></h5><div class="vc-transform"><div><small>Stored bytes</small>'+bytesMarkup(f.bytes)+'</div><span aria-hidden="true">→</span><div><small>Standard hex order</small>'+bytesMarkup(f.ordered)+'</div></div><code class="vc-formula">0x'+f.ordered.map(hex).join("")+'</code>'+table(["Byte (hex)","Decimal × place value","Contribution"],f.ordered.map((b,j)=>[hex(b),b+" × "+256**(f.width-1-j),f.terms[j]]),"Decimal conversion")+'<div class="vc-final"><span>'+f.terms.join(" + ")+' =</span><strong>'+f.value+'</strong></div></article>').join("")+'</div>');
}
function generated(q,gen){
 if(!gen||typeof gen.parseId!=="function")return null;
 const id=gen.parseId(q.id);if(!id)return null;
 try{const b=gen.generate(id.kind,id.seed),r=b.records[id.index];if(!r||r.prompt!==q.prompt||r.context!==q.context||JSON.stringify(r.answer)!==JSON.stringify(q.answer))return null;return b;}catch{return null;}
}
function fixedBundle(q,C){
 if(!C||!q.id||q.id.startsWith("G3:"))return null;
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),eq=(a,b)=>String(a)===String(b),ctx=String(q.context??""),p=String(q.prompt??"");
 const proc=[...ctx.matchAll(/^(P\d+) \| (\d+) \| (\d+)(?: \| (\d+))?$/gm)].map(m=>({id:m[1],at:+m[2],bt:+m[3],pr:+(m[4]||1),need:+(m[4]||1)}));
 if(proc.length&&q.type==="grid"){
  const metric=q.columns?.join(",")==="TAT,WT",cpu=q.rows?.every(x=>/^CPU\d+$/.test(x));
  if((metric||cpu)&&(/^(V\d+-[GM]|LAB-(fcfs|sjf|srtf|prio|pprio|rr)|MID-(28|29)|MOCK-G[23])$/.test(q.id))){
   let timeline,match=String(q.explanation??"").match(/CPU timeline:\s*((?:\d+:\s*(?:P\d+|0|Idle)(?:\/(?:P\d+|0|Idle))*(?:\s*·\s*|\s*$))+)/);
   if(match){const pairs=[...match[1].matchAll(/(\d+):\s*([^·\s]+)/g)];if(pairs.some((v,n)=>+v[1]!==n))return null;timeline=pairs.map(v=>v[2].includes("/")?v[2].split("/"):v[2]);}
   else if(cpu&&q.rows.length===2&&q.columns.every((x,n)=>+x===n)){timeline=q.columns.map((_,n)=>q.rows.map((_,h)=>q.answer[h*q.columns.length+n]));}
   else if(metric&&/Two CPUs.*global SRTF/i.test(ctx)){timeline=C.multicore(proc,2,"srtf").timeline;}
   else if(metric&&q.id==="MOCK-G3"){return null;}
   if(timeline?.length){const n=Array.isArray(timeline[0])?timeline[0].length:1,units=timeline.map(v=>Array.isArray(v)?v:[v]);let invalid=units.some((u,t)=>u.length!==n||new Set(u.filter(v=>v!=="0"&&v!=="Idle")).size!==u.filter(v=>v!=="0"&&v!=="Idle").length||u.some(v=>v!=="0"&&v!=="Idle"&&!proc.some(x=>x.id===v&&x.at<=t)));if(invalid)return null;const metrics=proc.map(x=>{let times=units.map((u,t)=>u.includes(x.id)?t:-1).filter(t=>t>=0),st=times[0],ct=times.at(-1)+1,tat=ct-x.at;return {id:x.id,st,ct,tat,wt:tat-x.bt,rt:st-x.at,count:times.length};});if(metrics.some((m,j)=>m.count!==proc[j].bt))return null;
    if(metric&&!same(metrics.flatMap(m=>[m.tat,m.wt]),q.answer))return null;
    if(cpu){if(q.columns.length<timeline.length)return null;const exp=q.rows.flatMap((_,h)=>q.columns.map((_,t)=>units[t]?.[h]??"0"));if(!same(exp,q.answer))return null;}
    return {kind:"fixed-scheduling",spec:{p:proc},result:{timeline,metrics}};
   }
  }
  const snap=p.match(/^Fill physical memory and backing store at t=(\d+)\.$/),queue=ctx.match(/Initial free queue: \[([\d, ]+)\]/);
  if(snap&&queue&&ctx.includes("Whole-process LRU")&&q.columns?.join(",")==="Owner"){
   const frames=queue[1].split(",").map(Number),r=C.swapping(proc,frames,"lru"),z=r.trace[+snap[1]];if(!z)return null;
   const expected=q.rows.map(row=>{let m=row.match(/^Frame (\d+)$/);if(m)return Object.keys(z.resident).find(id=>z.resident[id].includes(+m[1]))||"Free";m=row.match(/^Backing (\d+)$/);return m?z.backing[+m[1]]||"Free":null;});
   if(expected.every((v,n)=>eq(v,q.answer[n])))return {kind:"swaplru",spec:{p:proc,frames,mode:"lru"},result:r};
  }
 }
 let m=p.match(/^(FIFO|LRU|OPT): (\d+) initially empty frames;/);
 if(m&&q.type==="grid"&&q.rows?.at(-1)==="Fault/Hit"&&q.columns.every(v=>/^\d+$/.test(v))){const k=m[1].toLowerCase(),n=+m[2],refs=q.columns.map(Number),r=C.replacement(refs,n,k),expected=[...Array.from({length:n},(_,h)=>r.states.map(v=>String(v[h]??"-"))).flat(),...r.hits.map(h=>h?"H":"F")];if(same(expected,q.answer))return {kind:k,spec:{refs,n},result:r};}
 m=p.match(/^(FIFO|LRU|OPT),? (\d+) frames: (.+)\?$/);const ref=ctx.match(/^Reference string: ([\d, ]+)\./);
 if(m&&ref&&q.type==="number"){const k=m[1].toLowerCase(),n=+m[2],refs=ref[1].split(",").map(Number),r=C.replacement(refs,n,k);let expected=null;const v=m[3].match(/^victim at reference (\d+)$/);if(m[3]==="page faults")expected=r.faults;else if(v)expected=r.victims[+v[1]-1];else if(m[3]==="hit ratio as a percentage rounded to one decimal")expected=Number((100*(refs.length-r.faults)/refs.length).toFixed(1));if(expected!==null&&eq(expected,q.answer))return {kind:k,spec:{refs,n},result:r};}
 if(q.id==="LAB-SEM"&&p.startsWith("Semaphore starts at 1.")){const events=q.rows.map(x=>x.split(" ")),initial=1,r=C.semaphore(initial,events);if(same(r.map(x=>x.value),q.answer))return {kind:"sem",spec:{initial,events},result:r};}
 if(q.id==="LAB-BANK"&&p==="Compute Need=Max−Allocation. Available=(1,2). P1 Max=(3,3), Alloc=(2,1); P2 Max=(4,3), Alloc=(1,2); P3 Max=(2,2), Alloc=(1,0)."){const max=[[3,3],[4,3],[2,2]],alloc=[[2,1],[1,2],[1,0]],available=[1,2],r=C.banker(max,alloc,available);if(same(r.need.flat(),q.answer))return {kind:"banker",spec:{max,alloc,available},result:r};}
 if(q.id==="LAB-TLB"&&p==="TLB lookup=10ns, RAM=100ns, hit ratio=.9, serial lookup, single-level table, no faults. Enter ns.") {const h=.9,t=10,m=100,r=C.tlb(h,t,m);if(same(r.map(x=>Number(x.toFixed(2))),q.answer))return {kind:"tlb",spec:{h,t,m},result:r};}
 if(q.id==="LAB-ADDR"&&p==="Page size 1024 bytes, logical address 2500; page 2 maps to frame 7. Enter decimal.") {const pageSize=1024,table=[0,0,7],addresses=[2500],r=C.address(pageSize,table,addresses);if(same(r.flat(),q.answer))return {kind:"address",spec:{pageSize,table,addresses},result:r};}
 m=p.match(/^(\d+)-byte pages; page table \[([\d, ]+)\]\. Translate address (\d+)\.$/);
 if(m&&q.type==="number"){const pageSize=+m[1],table=m[2].split(",").map(Number),addresses=[+m[3]],r=C.address(pageSize,table,addresses);if(eq(r[0][2],q.answer))return {kind:"address",spec:{pageSize,table,addresses},result:r};}
 if(q.id==="LAB-FRAME"&&p==="Proportional allocation, 24 frames, process sizes 10,20,30 pages; exact shares."){const sizes=[10,20,30],m=24,r=C.frames(sizes,m);if(same(r.proportional,q.answer))return {kind:"frames",spec:{sizes,m},result:r};}
 return null;
}
function extraFixed(q,C){
 if(!q.id)return null;
 // Latest source fixture: dispatch-only paging, not the old arrival-admission solver.
 if(/^MOCK36-(3[1-9]|40)$/.test(q.id)){
   const ctx=String(q.context||"");
   const expectedRows="P1 | 0 | 10 | 4 | 1\nP2 | 1 | 6 | 4 | 1\nP3 | 2 | 4 | 4 | 1\nP4 | 3 | 2 | 4 | 1\nP5 | 5 | 1 | 4 | 1";
   if(!ctx.includes(expectedRows)||!ctx.includes("Free FIFO: 7, 2, 10, 0, 5, 11, 3, 8, 1, 9, 4, 6, 12. SRTF. No backing store.")||!ctx.includes("Frames are allocated at dispatch"))return null;
   const correct={"31":"1, 9, 4, 6","32":"P3","33":"P4","34":"P5, 12, 1, 9, 4","35":"6, 12, 1, 9","36":"7","37":"4","38":"P4","39":"23","40":"4, 6, 12, 1, 9, 5, 11, 3, 8, 7, 2, 10, 0"};
   let n=q.id.split("-")[1];if(String(q.answer)!==correct[n])return null;
   return {kind:"scalar",spec:{},result:[
    ["Trace the first dispatches","P1 takes 7, 2, 10, 0 at t=0. P2 takes 5, 11, 3, 8 at t=1. P3 takes 1, 9, 4, 6 at t=2. Only frame 12 is free. P4 cannot obtain four frames."],
    ["Release and reuse","P3 finishes at t=6, appends 1, 9, 4, 6. P5 takes 12, 1, 9, 4, completes at 7. P4 then takes 6, 12, 1, 9. Frame 4 stays free at t=8."],
    ["Complete the schedule","P1 0–1, P2 1–2, P3 2–6, P5 6–7, P4 7–9, P2 9–14, P1 14–23. Return frames in page order on every completion."],
    ["Read the requested answer",correct[n]]
   ]};
 }

 const p=String(q.prompt??""),ctx=String(q.context??""),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),eq=(a,b)=>Number(a)===Number(b);
 const proc=[...ctx.matchAll(/^(P\d+) \| (\d+) \| (\d+)(?: \| (\d+))?$/gm)].map(m=>({id:m[1],at:+m[2],bt:+m[3],pr:+(m[4]||1),need:4}));
 if(/^MID-(20|21|26|27)$/.test(q.id)&&ctx.includes("Quantum 3. At simultaneous boundaries admit arrivals before requeue.")&&proc.length===4){
  const r=C.scheduling(proc,"rr",3),m=r.metrics,mean=k=>m.reduce((a,x)=>a+x[k],0)/m.length;
  const expected={"MID-20":m.find(x=>x.id==="P3").st,"MID-21":m.find(x=>x.id==="P4").ct,"MID-26":mean("tat"),"MID-27":mean("wt")}[q.id];
  if(eq(expected,q.answer))return {kind:"rr",spec:{p:proc,alg:"rr",q:3},result:r};
 }
 if(q.id==="MOCK-G1"&&p==="Compute completion times and average waiting time for SJF and preemptive priority."&&proc.length===5&&ctx.includes("incumbent wins ties")){
  const runs=["sjf","pprio"].map(k=>({k,r:C.scheduling(proc,k,2)}));
  const expected=runs.flatMap(({r})=>[...r.metrics.map(m=>m.ct),r.metrics.reduce((a,m)=>a+m.wt,0)/proc.length]);if(same(expected,q.answer))return {kind:"compare-schedule",spec:{p:proc},result:runs};
 }
 if(q.id==="MOCK-G3"&&p==="Calculate TAT and WT for Part IV."&&proc.length===5&&ctx.includes("Two CPUs; preemptive priority.")){
  let current=[null,null],t=0,rem=Object.fromEntries(proc.map(x=>[x.id,x.bt])),timeline=[],start={},ct={};
  while(Object.keys(ct).length<proc.length&&t<200){
   const selected=proc.filter(x=>x.at<=t&&rem[x.id]>0).sort((a,b)=>a.pr-b.pr||Number(!current.includes(a))-Number(!current.includes(b))||a.at-b.at||Number(a.id.slice(1))-Number(b.id.slice(1))).slice(0,2);
   current=current.map(x=>selected.includes(x)?x:null);for(const x of selected)if(!current.includes(x))current[current.indexOf(null)]=x;
   timeline.push(current.map(x=>x?.id||"0"));for(const x of current)if(x){start[x.id]??=t;if(--rem[x.id]===0)ct[x.id]=t+1;}t++;
  }
  const metrics=proc.map(x=>({id:x.id,st:start[x.id],ct:ct[x.id],tat:ct[x.id]-x.at,wt:ct[x.id]-x.at-x.bt,rt:start[x.id]-x.at}));
  if(same(metrics.flatMap(m=>[m.tat,m.wt]),q.answer))return {kind:"fixed-scheduling",spec:{p:proc,alg:"multicore-priority"},result:{timeline,metrics}};
 }
 if(/^MOCK-(35|39)$/.test(q.id)&&ctx.includes("4 frames each;")&&ctx.includes("No swapping.")){
  const m=ctx.match(/initial FIFO: ([\d, ]+)/);if(m){const frames=m[1].split(",").map(Number),r=C.swapping(proc,frames,"none"),first=r.trace.findIndex(z=>Object.hasOwn(z.resident,"P5")),expected=q.id==="MOCK-35"?first:r.ct.P1;if(eq(expected,q.answer))return {kind:"noswap",spec:{p:proc,frames,mode:"none"},result:r};}
 }
 if(/^MOCK-(61|62|64)$/.test(q.id)&&ctx.startsWith("Counting semaphore S=2, FIFO waiting queue.")){
  const events=[...ctx.matchAll(/\b(P\d+) (wait|signal)\b/g)].map(m=>[m[1],m[2]]),initial=2,r=C.semaphore(initial,events),expected=q.id==="MOCK-61"?r[2]?.value:q.id==="MOCK-62"?r[3]?.queue.length:r[5]?.value;
  if(eq(expected,q.answer))return {kind:"sem",spec:{initial,events},result:r};
 }
 const scalar={
 "LAB-NUM1":["Amdahl: serial fraction 0.25, 3 processors. Compute speedup.",2,[["Separate serial and parallel work","S = 0.25; P = 1 − 0.25 = 0.75; N = 3."],["Substitute into Amdahl’s law","Speedup = 1 ÷ (S + P/N) = 1 ÷ (0.25 + 0.75/3)."],["Simplify","1 ÷ (0.25 + 0.25) = 1 ÷ 0.5 = 2 times."]]],
 "LAB-NUM2":["A CPU-only job arrives at 2, finishes at 13 and has burst 6. Compute waiting time.",5,[["Find turnaround","TAT = CT − AT = 13 − 2 = 11."],["Subtract running time","WT = TAT − BT = 11 − 6 = 5."]]],
 "LAB-NUM3":["Page size 512, logical address 1200. Compute the offset.",176,[["Divide by page size","1200 ÷ 512 = 2 with a remainder."],["Find the offset","1200 − (2 × 512) = 1200 − 1024 = 176 bytes."]]],
 "LAB-NUM4":["Allocate 30 frames proportionally to processes of size 20 and 40. How many frames for the larger process?",20,[["Add process sizes","20 + 40 = 60."],["Compute the larger share","30 × (40 ÷ 60) = 20 frames."]]],
 "LAB-NUM5":["A bounded buffer capacity 12 currently has 5 items. How many empty slots?",7,[["Identify capacity and occupancy","Capacity = 12; occupied = 5."],["Subtract occupied from capacity","Empty = 12 − 5 = 7 slots."]]],
 "MOCK-55":["Base=2500, limit=1200; translate logical 1199.",3699,[["Check protection","0 ≤ 1199 < 1200, so the logical address is valid."],["Relocate","Physical = base + logical = 2500 + 1199 = 3699."]]],
 "MOCK-57":["80 ns memory, 95% TLB hits, no TLB lookup time; EAT in ns?",84,[["Compute access paths","Hit = 80 ns. Miss = 2 × 80 = 160 ns."],["Convert probabilities","Hit = 0.95; miss = 0.05."],["Weight and add","0.95 × 80 + 0.05 × 160 = 76 + 8 = 84 ns."]]],
 "MOCK-58":["100 ns memory, 6 ms total fault service, p=0.0005; EAT in ns?",3099.95,[["Use consistent units","6 ms = 6,000,000 ns. Fault probability = 0.0005."],["Compute weighted paths","Normal = (1 − 0.0005) × 100 = 99.95 ns. Fault = 0.0005 × 6,000,000 = 3000 ns."],["Add","99.95 + 3000 = 3099.95 ns."]]]
 }[q.id];
 if(scalar&&scalar[0]===p&&eq(scalar[1],q.answer))return {kind:"scalar",spec:{},result:scalar[2]};
 return null;
}
function victimReason(k,s,r,i){
 if(r.hits[i])return "Already resident; no eviction";
 if(r.victims[i]===null)return "Use first free slot";
 const before=r.states[i-1],victim=r.victims[i];
 if(k==="opt"){const next=before.map(v=>{const n=s.refs.indexOf(v,i+1);return v+": "+(n<0?"never":n);});return "Next use — "+next.join(", ")+"; evict "+victim;}
 if(k==="lru"){const last=before.map(v=>v+": "+s.refs.slice(0,i).lastIndexOf(v));return "Last access — "+last.join(", ")+"; evict "+victim;}
 const loaded=before.map((v,slot)=>{let t=i-1;while(t>0&&r.states[t-1][slot]===v)t--;return v+": "+t;});return "Loaded at — "+loaded.join(", ")+"; evict "+victim;
}
function schedulingDecisions(timeline,processes,ready){
 const rem=Object.fromEntries(processes.map(p=>[p.id,p.bt]));
 return timeline.map((slot,t)=>{const running=(Array.isArray(slot)?slot:[slot]).filter(x=>x&&x!=="0"&&x!=="Idle");
 const arrivals=processes.filter(p=>p.at===t).map(p=>p.id),eligible=processes.filter(p=>p.at<=t&&rem[p.id]>0).map(p=>p.id+":"+rem[p.id]);
 for(const x of running)rem[x]--;const completed=running.filter(x=>rem[x]===0);
 return [t,arrivals.join(", ")||"—",eligible.join(" · ")||"—",running.join(", ")||"Idle",ready?.[t]?.join(", ")||"—",completed.join(", ")||"—"];});
}
function solution(q,gen=root.ACEGen){
 const p=pcb(q);if(p)return pcbSolution(q,p);
 if(/^G3:pcbexam:\d+:\d+$/.test(q.id)){
  const b=generated(q,gen);if(!b)return "";
  const n=gen.parseId(q.id).index,pcbIndex=Math.floor(n/5),field=n%5,off=[0,4,8,20,24][field],w=[4,4,8,4,8][field],raw=b.spec.bytes.slice(pcbIndex*32+off,pcbIndex*32+off+w),rev=[...raw].reverse(),v=rev.reduce((a,x)=>a*256n+BigInt(x),0n);
  const expected=field===1?["New","Ready","Running","Waiting","Terminated"][Number(v)]:field===2||field===4?"0x"+v.toString(16).toUpperCase().padStart(16,"0"):String(v);
  if(String(expected)!==String(q.answer))return "";
  return section(step(1,"Locate the field",para("PCB "+(pcbIndex+1)+", offset 0x"+off.toString(16).toUpperCase().padStart(2,"0")+", "+w+" bytes."))+step(2,"Reverse whole bytes",para(raw.map(hex).join(" ")+" → "+rev.map(hex).join(" ")))+step(3,"Use the requested answer format",para("0x"+v.toString(16).toUpperCase().padStart(w*2,"0")+" → "+expected)));
 }
 let b=generated(q,gen);if(!b){try{b=fixedBundle(q,root.ACECompute)||extraFixed(q,root.ACECompute)}catch{return "";}}if(!b)return "";
 const {kind:k,spec:s,result:r}=b;let parts=[];
 const add=(t,html)=>parts.push(step(parts.length+1,t,html));
 if(k==="scalar"){for(const [t,v] of r)add(t,para(v));}else if(k==="compare-schedule"){for(const run of r){const label=run.k==="sjf"?"Nonpreemptive SJF":"Preemptive priority";add(label+" — execution timeline",gantt(run.r.timeline));add(label+" — completion and waiting time",table(["Process","CT","TAT = CT − AT","WT = TAT − BT"],run.r.metrics.map(m=>{const p=s.p.find(x=>x.id===m.id);return [m.id,m.ct,m.ct+" − "+p.at+" = "+m.tat,m.tat+" − "+p.bt+" = "+m.wt];}),label));add(label+" — average waiting time",para("("+run.r.metrics.map(m=>m.wt).join(" + ")+") ÷ "+s.p.length+" = "+fmt(run.r.metrics.reduce((a,m)=>a+m.wt,0)/s.p.length)));}}else if(r.metrics&&s.p){
  const swapping=Array.isArray(r.trace), timeline=r.timeline||r.cpu;
  const rules={fcfs:"FCFS: run the earliest-arrived ready job to completion.",sjf:"Nonpreemptive SJF: when idle, select the ready job with smallest burst and run it to completion.",srtf:"SRTF: select the shortest remaining ready job; preempt only on strict improvement.",prio:"Nonpreemptive priority: select the smallest numeric priority when idle, then run to completion.",pprio:"Preemptive priority: a strictly higher priority (smaller number) preempts the incumbent.",rr:"Round Robin: run the front of the FIFO queue for at most "+s.q+" units, admitting arrivals before expired-job requeue.",prr:"Priority Round Robin: highest-priority eligible queue first; rotate within a class.",mlq:"Multilevel queue: use fixed classes and their stated scheduling policies.",mlfq:"Multilevel feedback queue: all jobs begin at Q0 and demote on quantum expiration according to the given rules.",multi:"Global SRTF: choose the two eligible jobs with shortest remaining bursts and preserve selected core assignments.",multifcfs:"Two-core FCFS: preserve active jobs; fill idle cores in arrival order."};add("Read the scheduling rules",para(rules[k]||"Use the arrival times, burst times and exact policy given in the question. Process scheduling events in the stated order."));
  if(swapping){
   const limit=String(q.prompt).match(/at t=(\d+)/),trace=limit?r.trace.slice(0,Number(limit[1])+1):r.trace;
   add("Track each memory snapshot",table(["Time","CPU","Resident frames","Backing store","Free queue"],trace.map((x,i)=>[i,x.cpu||"Idle",Object.entries(x.resident).map(([p,f])=>p+": "+vec(f)).join("; ")||"Empty",Object.entries(x.backing).map(([n,p])=>n+": "+p).join("; ")||"Empty",vec(x.free)]),"After events, before execution"));
   if(q.id==="MOCK-35")add("Locate the first resident snapshot for P5",para("P5 first appears in resident memory at t = "+r.trace.findIndex(z=>Object.hasOwn(z.resident,"P5"))+"."));if(q.id==="MOCK-39")add("Find P1 completion",para("The last execution interval for P1 ends at t = "+r.ct.P1+"."));if(/^Last allocated frames/.test(q.prompt))add("Read each process’s last allocation",table(["Process","Initial frames","Last frames"],s.p.map(p=>[p.id,vec(r.first[p.id]),vec(r.last[p.id])]),"Allocation order"));
  }else if(timeline){
   const n=Array.isArray(timeline[0])?timeline[0].length:1;
   add("Trace execution one interval at a time",gantt(timeline)+disclose("Full interval table",table(["Interval",...Array.from({length:n},(_,i)=>"CPU "+i)],timeline.map((v,i)=>[i+"–"+(i+1),...(Array.isArray(v)?v:[v]).map(x=>x===null||x==="0"||x===0?"Idle":x)]),"Half-open execution intervals")));
   if(r.ready||Array.isArray(timeline[0]))add("Track arrivals, remaining bursts and completions",para("Read arrivals, remaining bursts and the ready queue at each time. Expand the trace to inspect every decision.")+disclose("Detailed scheduling decisions",table(["Time","Arrivals","Eligible jobs : remaining before dispatch","Running","Ready queue (after dispatch)","Finishes at t+1"],schedulingDecisions(timeline,s.p,r.ready),"Decision evidence; use the stated policy and tie rules")));
  }
  add("Calculate individual metrics",table(["Process","AT","BT","ST","CT","TAT = CT − AT","WT = TAT − BT","RT = ST − AT"],r.metrics.map(m=>{const p=s.p.find(x=>x.id===m.id);return [m.id,p.at,p.bt,m.st,m.ct,m.ct+" − "+p.at+" = "+m.tat,m.tat+" − "+p.bt+" = "+m.wt,m.st+" − "+p.at+" = "+m.rt];}),swapping?"Waiting includes all non-running time":"CPU-only scheduling metrics"));
  if(/average/i.test(q.prompt))add("Calculate the mean",table(["Metric","Sum ÷ process count","Result"],["tat","wt","rt"].map(f=>{let v=r.metrics.map(m=>m[f]);return [f.toUpperCase(),"("+v.join(" + ")+") ÷ "+v.length,fmt(v.reduce((a,b)=>a+b,0)/v.length)];}),"Arithmetic mean; round as requested"));
 }else if(["fifo","lru","opt"].includes(k)){
  add("Select the replacement rule",para({fifo:"FIFO: replace the earliest-loaded resident page. Hits do not change insertion order.",lru:"LRU: replace the resident page whose last access is oldest. Hits refresh recency.",opt:"OPT: replace the page used farthest in the future, or never used again."}[k]+" Use the stated free-slot and tie rules."));
  add("Follow the reference string",table(["Step","Reference","Before","Decision","Why","After"],r.states.map((v,i)=>[i,s.refs[i],vec((i?r.states[i-1]:Array(s.n).fill(null)).map(x=>x??"Free")),r.hits[i]?"Hit":r.victims[i]===null?"Fault · free slot":"Fault · evict "+r.victims[i],victimReason(k,s,r,i),vec(v.map(x=>x??"Free"))]),"One reference per step"));
  add("Count the faults",para(r.hits.map(h=>h?"H":"F").join(" · ")+" → "+r.faults+" page faults; "+(s.refs.length-r.faults)+" hits."));if(/hit ratio/i.test(q.prompt))add("Calculate the hit ratio",para((s.refs.length-r.faults)+" ÷ "+s.refs.length+" × 100 = "+(100*(s.refs.length-r.faults)/s.refs.length).toFixed(1)+"%."));
 }else if(k==="address"){
  add("Split the logical address",para("Page = floor(address ÷ page size); offset = address mod page size. Page size = "+s.pageSize+" bytes."));
  add("Look up the physical frame and preserve the offset",table(["Address","Page","Offset","Frame","Physical address"],r.map((a,i)=>[s.addresses[i], "floor("+s.addresses[i]+" / "+s.pageSize+") = "+a[0],s.addresses[i]+" mod "+s.pageSize+" = "+a[1],s.table[a[0]],s.table[a[0]]+" × "+s.pageSize+" + "+a[1]+" = "+a[2]]),"Translation"));
 }else if(k==="segment"){
  add("Check the offset against the segment limit",para("Offset must be strictly less than the limit. Invalid addresses return −1."));
  add("Translate valid addresses",table(["Segment, offset","Base","Limit","Check","Address"],s.addresses.map(([g,o],i)=>[g+", "+o,s.segments[g][0],s.segments[g][1],o+(r[i][0]==="Valid"?" < ":" ≥ ")+s.segments[g][1],r[i][0]==="Valid"?s.segments[g][0]+" + "+o+" = "+r[i][1]:"Invalid → −1"]),"Bounds and translation"));
 }else if(k==="allocation"){
  let holes=[...s.holes];add("Use the specified fit rule",para("Scan fitting holes using "+s.alg+"-fit, with lowest index on ties. Split the selected hole; no frees or coalescing."));
  add("Allocate requests in order",table(["Request","Holes before (KB)","Chosen index","Holes after (KB)"],s.requests.map((v,i)=>{let before=vec(holes),[j,remaining]=r.steps[i];if(j>=0)holes[j]=remaining;return [v,before,j<0?"−1 · no fit":j,vec(holes)];}),"Allocation trace"));
 }else if(k==="tlb"){
  add("Compute both access paths",para("Hit = "+s.t+" + "+s.m+" = "+r[0]+" ns. Miss = "+s.t+" + 2 × "+s.m+" = "+r[1]+" ns."));
  add("Weight each path by its probability",para("EAT = "+s.h+" × "+r[0]+" + "+fmt(1-s.h)+" × "+r[1]+" = "+r[2].toFixed(2)+" ns."));
 }else if(k==="demand"){
  add("Convert probability to a decimal",para("p = "+s.p.toFixed(5)+"; normal path = "+s.normal+" ns; total fault path = "+s.fault+" ns."));
  add("Calculate weighted contributions",para("Normal: (1 − "+s.p.toFixed(5)+") × "+s.normal+" = "+fmt((1-s.p)*s.normal)+" ns. Fault: "+s.p.toFixed(5)+" × "+s.fault+" = "+fmt(s.p*s.fault)+" ns."));
  add("Add and round as instructed",para("EAT = "+fmt((1-s.p)*s.normal)+" + "+fmt(s.p*s.fault)+" = "+q.answer[0]+" ns. Fault contribution = "+q.answer[1]+" ns."));
 }else if(k==="frames"||k==="priorityframes"){
  const total=s.sizes.reduce((a,b)=>a+b,0);add("Compute allocation quotas",para("Total "+(k==="frames"?"pages":"weights")+" = "+s.sizes.join(" + ")+" = "+total+". Equal allocation (if requested) = floor("+s.m+" ÷ "+s.sizes.length+") = "+r.equal[0]+"."));
  add("Distribute the remaining frames",table(["Process","Exact quota","Floor","Remainder numerator / "+total,"Final proportional"],s.sizes.map((v,i)=>["P"+(i+1),v+" × "+s.m+" / "+total,Math.floor(v*s.m/total),v*s.m%total,r.proportional[i]]),"Largest remainder; ties lower PID"));
 }else if(k==="fragment"){
  add("Round the required page count up",para("Pages = ceil(bytes ÷ page size). Waste = pages × page size − bytes."));
  add("Substitute each process size",table(["Process","Pages","Allocated bytes","Waste"],r.map((a,i)=>["P"+(i+1),"ceil("+s.sizes[i]+" / "+s.pageSize+") = "+a[0],a[0]+" × "+s.pageSize+" = "+a[0]*s.pageSize,a[0]*s.pageSize+" − "+s.sizes[i]+" = "+a[1]]),"Internal fragmentation"));
 }else if(k==="sem"){
  add("Start with the given count",para("S = "+s.initial+". Wait decrements; signal increments. In the specified negative-count model, block if the new count is negative; wake the oldest waiter if a signal produces S ≤ 0."));
  add("Apply each operation in sequence",table(["Event","Before","Operation","After","Blocked queue","Wakes"],r.map((v,i)=>[s.events[i].join(" "),i?r[i-1].value:s.initial,s.events[i][1]==="wait"?"−1":"+1",v.value,list(v.queue)||"Empty",v.woke]),"Semaphore trace"));if(q.id==="MOCK-62")add("Count blocked processes",para("After P4 waits, the queue contains "+list(r[3].queue)+": "+r[3].queue.length+" blocked processes."));
 }else if(k==="mutex"){
  add("Start unlocked",para("Lock acquires if free, otherwise enqueue. Unlock transfers ownership to the first FIFO waiter or leaves it unlocked."));
  add("Trace each event",table(["Event","Owner after","FIFO waiters","Count"],r.map((v,i)=>[s.events[i].join(" "),v.owner,list(v.waiting)||"Empty",v.waiting.length]),"Mutex state"));
 }else if(k==="banker"){
  add("Subtract Allocation from Max",table(["Process","Max","Allocation","Need"],r.need.map((v,i)=>["P"+(i+1),vec(s.max[i]),vec(s.alloc[i]),vec(v)]),"Need matrix"));
  add("Scan for an eligible process",para("Start Work = "+vec(s.available)+". Choose lowest unfinished PID with Need ≤ Work componentwise. After completion, release Allocation into Work."));
  add("Release resources after each selection",table(["Chosen process","Work before","Need","Released","Work after"],r.sequence.map((i,j)=>["P"+(i+1),vec(j?r.steps[j-1]:s.available),vec(r.need[i]),vec(s.alloc[i]),vec(r.steps[j])]),"Safety scan"));
  add("Determine safety",para(r.safe?"All processes can finish: safe.":"No further eligible process exists: unsafe (not necessarily already deadlocked)."));
 }else if(k==="detect"){
  add("Initialize detection",para("Work = "+vec(s.available)+". Zero-allocation processes start finished. Compare outstanding request ≤ Work for each remaining process."));
  const done=s.alloc.map(a=>a.every(v=>v===0)),rows=[];let work=[...s.available];while(true){const i=s.request.findIndex((a,j)=>!done[j]&&a.every((v,h)=>v<=work[h]));if(i<0)break;const before=vec(work);done[i]=true;work=work.map((v,h)=>v+s.alloc[i][h]);rows.push(["P"+(i+1),before,vec(s.request[i]),vec(s.alloc[i]),vec(work)]);}
  add("Finish eligible processes and release allocations",rows.length?table(["Process","Work before","Request","Release","Work after"],rows,"Detection scan"):para("No eligible unfinished process."));
  add("Identify unfinished processes",para("Deadlocked: "+(r.deadlocked.map(i=>"P"+(i+1)).join(", ")||"None")+"."));
 }else if(k==="working"){
  add("Take the last Δ references",para("Δ = "+s.window+". Include the current reference and use the available prefix at the beginning."));
  add("Count distinct pages",table(["Step","Window","Distinct pages","Count"],s.refs.map((_,i)=>{const a=s.refs.slice(Math.max(0,i-s.window+1),i+1);return [i,vec(a),vec([...new Set(a)]),r[i]];}),"Working-set trace"));
 }else if(k==="rag"){
  add("Map each requested resource to its owner",table(["Process","Requested resource","Waits for","In a cycle"],s.requests.map((v,i)=>["P"+(i+1),v===null?"None":"R"+(v+1),r.edges[i]===null?"None":"P"+(r.edges[i]+1),r.deadlocked.includes(i)?"Yes":"No"]),"Wait-for edges"));
  add("Follow edges until they stop or repeat",para("Cycles: "+(r.cycles.map(c=>[...c,c[0]].map(i=>"P"+(i+1)).join(" → ")).join("; ")||"None")+". Only cycle members count in this question."));
 }
 if(!parts.length)return "";
 // Existing answer key remains authoritative and the original explanation is still shown.
 return section(parts.join(""));
}
return {pcb,title,given,solution,generated};
})(root);if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.ACEVisual=api;})(typeof globalThis!=="undefined"?globalThis:this);
