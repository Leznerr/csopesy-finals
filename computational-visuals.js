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
function given(q){
 const p=pcb(q);
 if(p)return '<section class="vc-given" aria-label="PCB input data"><p>Extract each field from the memory dump. Enter unsigned decimal values.</p><div class="vc-facts"><span><small>Byte order</small><b>'+esc(p.endian)+'-endian</b></span><span><small>Layout</small><b>Packed · no padding</b></span><span><small>Answer format</small><b>Decimal</b></span></div><h4>Memory dump · increasing byte offsets</h4><div class="vc-fields">'+p.fields.map((f,i)=>'<div class="vc-field vc-tone-'+i%4+'"><div><b>'+esc(f.name)+'</b><small>'+f.width+' bytes · offsets '+f.offset+'–'+(f.offset+f.width-1)+'</small></div>'+bytesMarkup(f.bytes)+'</div>').join("")+'</div><details class="vc-original"><summary>Original question data</summary><p>'+esc(q.prompt)+'</p>'+(q.context?'<pre>'+esc(q.context)+'</pre>':"")+'</details></section>';
 // Preserve the complete original wording; only transform a strictly recognized matrix.
 const lines=String(q.context??"").split("\n"),header=lines.findIndex(l=>/^(Process \| Allocation \| (Max|Outstanding request)|Segment \| Base \| Limit)$/.test(l));
 if(header>=0){const heads=lines[header].split(" | "),rows=[];let i=header+1;while(i<lines.length&&/^(P\d+|\d+) \| /.test(lines[i])){let row=lines[i].split(" | ");if(row.length!==heads.length)return "";rows.push(row);i++;}
 if(rows.length)return '<section class="vc-given" aria-label="Given data">'+(header?'<p>'+esc(lines.slice(0,header).join("\n"))+'</p>':"")+table(heads,rows,"Given matrix")+(i<lines.length?'<p class="vc-rules">'+esc(lines.slice(i).join("\n"))+'</p>':"")+'</section>';}
 return "";
}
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
function solution(q,gen=root.ACEGen){
 const p=pcb(q);if(p)return pcbSolution(q,p);
 const b=generated(q,gen);if(!b)return "";
 const {kind:k,spec:s,result:r}=b;let parts=[];
 const add=(t,html)=>parts.push(step(parts.length+1,t,html));
 if(r.metrics&&s.p){
  const swapping=Array.isArray(r.trace), timeline=r.timeline||r.cpu;
  add("Read the scheduling rules",para("Use the arrival times, burst times and the exact policy given in the question. Process arrivals and scheduling events in the stated order."));
  if(swapping){
   const limit=String(q.prompt).match(/at t=(\d+)/),trace=limit?r.trace.slice(0,Number(limit[1])+1):r.trace;
   add("Track each memory snapshot",table(["Time","CPU","Resident frames","Backing store","Free queue"],trace.map((x,i)=>[i,x.cpu||"Idle",Object.entries(x.resident).map(([p,f])=>p+": "+vec(f)).join("; ")||"Empty",Object.entries(x.backing).map(([n,p])=>n+": "+p).join("; ")||"Empty",vec(x.free)]),"After events, before execution"));
   if(/^Last allocated frames/.test(q.prompt))add("Read each process’s last allocation",table(["Process","Initial frames","Last frames"],s.p.map(p=>[p.id,vec(r.first[p.id]),vec(r.last[p.id])]),"Allocation order"));
  }else if(timeline){
   const n=Array.isArray(timeline[0])?timeline[0].length:1;
   add("Trace execution one interval at a time",table(["Interval",...Array.from({length:n},(_,i)=>"CPU "+i)],timeline.map((v,i)=>[i+"–"+(i+1),...(Array.isArray(v)?v:[v]).map(x=>x===null||x==="0"||x===0?"Idle":x)]),"Half-open execution intervals"));
   if(k==="rr"&&r.ready)add("Read the ready queue",table(["Time","Running","Ready queue (front → back)"],r.ready.map((v,i)=>[i,timeline[i],list(v)||"Empty"]),"After dispatch, excluding the running process"));
  }
  add("Calculate individual metrics",table(["Process","AT","BT","ST","CT","TAT = CT − AT","WT = TAT − BT","RT = ST − AT"],r.metrics.map(m=>{const p=s.p.find(x=>x.id===m.id);return [m.id,p.at,p.bt,m.st,m.ct,m.ct+" − "+p.at+" = "+m.tat,m.tat+" − "+p.bt+" = "+m.wt,m.st+" − "+p.at+" = "+m.rt];}),swapping?"Waiting includes all non-running time":"CPU-only scheduling metrics"));
  if(/average/i.test(q.prompt))add("Calculate the mean",table(["Metric","Sum ÷ process count","Result"],["tat","wt","rt"].map(f=>{let v=r.metrics.map(m=>m[f]);return [f.toUpperCase(),"("+v.join(" + ")+") ÷ "+v.length,fmt(v.reduce((a,b)=>a+b,0)/v.length)];}),"Arithmetic mean; round as requested"));
 }else if(["fifo","lru","opt"].includes(k)){
  add("Select the replacement rule",para({fifo:"FIFO: replace the earliest-loaded resident page. Hits do not change insertion order.",lru:"LRU: replace the resident page whose last access is oldest. Hits refresh recency.",opt:"OPT: replace the page used farthest in the future, or never used again."}[k]+" Use the stated free-slot and tie rules."));
  add("Follow the reference string",table(["Step","Reference","Before","Decision","After"],r.states.map((v,i)=>[i,s.refs[i],vec((i?r.states[i-1]:Array(s.n).fill(null)).map(x=>x??"Free")),r.hits[i]?"Hit":r.victims[i]===null?"Fault · free slot":"Fault · evict "+r.victims[i],vec(v.map(x=>x??"Free"))]),"One reference per step"));
  add("Count the faults",para(r.hits.map(h=>h?"H":"F").join(" · ")+" → "+r.faults+" page faults."));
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
  add("Apply each operation in sequence",table(["Event","Before","Operation","After","Blocked queue","Wakes"],r.map((v,i)=>[s.events[i].join(" "),i?r[i-1].value:s.initial,s.events[i][1]==="wait"?"−1":"+1",v.value,list(v.queue)||"Empty",v.woke]),"Semaphore trace"));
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
