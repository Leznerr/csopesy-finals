const test=require("node:test"),assert=require("node:assert/strict"),v=require("../computational-visuals.js");
const fixed={"id":"LAB-PCB","type":"grid","prompt":"Packed little-endian fields: PID uint32 @0, PC uint32 @4, memory uint32 @8, parent pointer uint32 @12. Bytes: 00 08 00 00 | 34 12 00 00 | 00 10 00 00 | 00 20 00 00. Enter decimal values.","columns":["Decimal"],"rows":["PID","PC","Memory bytes","Parent address"],"answer":[2048,4660,4096,8192]};
const big={"id":"G3:pcb:1:0","type":"grid","prompt":"Decode every packed PCB field into unsigned decimal.","columns":["Decimal"],"rows":["PID","Priority"],"context":"PID: unsigned 4 bytes @ 0\nPriority: unsigned 2 bytes @ 4\nNo padding, big endian. Bytes: 00 00 0C C3 00 2C","answer":[3267,44]};
test("fixed PCB layout and decimal solution",()=>{assert.equal(v.pcb(fixed).fields.length,4);assert.match(v.solution(fixed),/4660/);assert.match(v.solution(fixed),/8192/);assert.doesNotMatch(v.given(fixed),/4660|8192|Decimal conversion/);});
test("big endian mixed widths and invalid offsets",()=>{assert.match(v.solution(big),/3267/);assert.match(v.solution(big),/44/);assert.equal(v.pcb({...big,context:big.context.replace("@ 4","@ 5")}),null);assert.equal(v.solution({...big,answer:[0,44]}),"");});
test("unknown records keep original renderer",()=>{assert.equal(v.given({prompt:"Other"}),"");assert.equal(v.solution({id:"unknown"}),"");});
test("matrix presentation escapes content",()=>{assert.match(v.given({context:"Process | Allocation | Max\nP1 | 1, 2 | <img>"}),/&lt;img&gt;/);});
test("generated solution requires exact record match",()=>{const q={id:"G3:address:1:0",prompt:"Translate",context:"Given",answer:[0,2,12]};const g={parseId:()=>({kind:"address",seed:1,index:0}),generate:()=>({kind:"address",spec:{pageSize:10,table:[1],addresses:[2]},result:[[0,2,12]],records:[q]})};assert.match(v.solution(q,g),/1 × 10 \+ 2 = 12/);assert.equal(v.solution({...q,answer:[1]},g),"");});

test("Gantt and fixed numerical solutions have release-independent rendering",()=>{const q={id:"LAB-NUM1",prompt:"Amdahl: serial fraction 0.25, 3 processors. Compute speedup.",answer:2,type:"number"};assert.match(v.solution(q),/1 ÷ 0.5 = 2 times/);assert.equal(v.solution({...q,answer:3}),"");});
test("pre-answer sequence does not depend on grading data",()=>{const q={id:"G3:fifo:1:0",type:"grid",prompt:"Trace",context:"Reference string: 1, 2, 3.",answer:[2],explanation:"Secret"};assert.match(v.given(q),/Reference sequence/);assert.equal(v.given(q),v.given({...q,answer:[9],explanation:"Changed"}));});

test("fixed scalar walkthrough rejects a mismatched key",()=>{const q={id:"MOCK-58",type:"number",prompt:"100 ns memory, 6 ms total fault service, p=0.0005; EAT in ns?",answer:3099.95};assert.match(v.solution(q),/99.95 \+ 3000 = 3099.95/);assert.equal(v.solution({...q,answer:0}),"");});

test("actual bank and seeded generated records retain full computational rendering and pre-answer isolation",()=>{
 const fs=require("node:fs"),vm=require("node:vm");
 const html=fs.readFileSync(require.resolve("../index.html"),"utf8");
 const scripts=[...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)];
 const payload=scripts.find(s=>s[1].includes('id="ace-data"'));
 const bank=JSON.parse(payload[2]).bank;
 const model=scripts.find(s=>s[2].includes("Original ACE Phase 02–03 scoring"));
 const generator=scripts.find(s=>s[2].includes("Pure deterministic classroom-model solvers"));
 const root=vm.createContext({});
 for(const source of [model[2],generator[2],fs.readFileSync(require.resolve("../computational-visuals.js"),"utf8"),fs.readFileSync(require.resolve("../feedback.js"),"utf8")])vm.runInContext(source,root);
 const v=root.ACEVisual;
 let fixed=0,generated=0;
 for(const q of bank){if(q.type==="grid"||q.type==="number"){assert.ok(v.solution(q),q.id);fixed++;}assert.equal(v.given(q),v.given({...q,answer:"UNRELATED",explanation:"SECRET"}),q.id);}
 assert.equal(fixed,74);
 for(const k of Object.keys(root.ACEGen.families))for(let seed=0;seed<20;seed++)for(const q of root.ACEGen.generate(k,seed).records){
  const before=v.given(q),worked=v.solution(q);
  assert.ok(before,q.id);assert.ok(worked,q.id);
  assert.doesNotMatch(before,/Step-by-step solution/);
  assert.equal(before,v.given({...q,answer:"UNRELATED",explanation:"SECRET"}),q.id);
  assert.doesNotMatch(worked,/undefined|NaN/);
  const feedback=root.ACEFeedback.render(q,undefined,{earned:0,total:q.points},null,"");
  assert.match(feedback,/vc-solution/);
  assert.ok(feedback.indexOf("Step-by-step solution")<feedback.indexOf("Original explanation"),q.id);
  generated++;
 }
 assert.equal(generated,2280);
});

test("PCB exam source-style dump and independent byte decoding",()=>{
 const fs=require("node:fs"),vm=require("node:vm"),html=fs.readFileSync(require.resolve("../index.html"),"utf8");const root=vm.createContext({});for(const [,attrs,code] of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g))if(!attrs&&(code.startsWith("/* Original ACE")||code.startsWith("/* ACE v0.3.")))vm.runInContext(code,root);
 const G=root.ACEGen,E=root.ACE;for(let seed=0;seed<100;seed++){const b=G.generate("pcbexam",seed);assert.equal(b.spec.bytes.length,64);assert.equal(b.records.length,10);for(let i=0;i<10;i++){const q=b.records[i],field=i%5,off=[0,4,8,20,24][field]+32*Math.floor(i/5),w=[4,4,8,4,8][field],bytes=Buffer.from(b.spec.bytes);const n=w===8?bytes.readBigUInt64LE(off):BigInt(bytes.readUInt32LE(off));const expected=field===1?["New","Ready","Running","Waiting","Terminated"][Number(n)]:w===8?"0x"+n.toString(16).toUpperCase().padStart(16,"0"):Number(n);assert.equal(q.answer,expected);assert.equal(E.grade(q,expected).earned,1);assert.equal(G.resolve(q.id).answer,expected);assert.match(v.given(q,{strict:true}),/Raw memory dump/);assert.doesNotMatch(v.given(q,{strict:true}),/vc-field|Step-by-step solution/);assert.match(q.context,/uint64_t program_counter/);assert.equal(q.context.split("\n").filter(x=>/^0x[0-9A-F]{8} \| /.test(x)).length,4);}}
});
test("strict presentation suppresses extra derived visual aids but preserves PCB layout and source text",()=>{const q={id:"G3:fifo:1:0",type:"grid",prompt:"Trace",context:"Reference string: 1, 2, 3."};assert.equal(v.given(q,{strict:true}),"");assert.match(v.given(fixed,{strict:true}),/Raw memory dump/);assert.doesNotMatch(v.given(fixed),/vc-field/);});
