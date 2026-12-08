const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),os=require('node:os'),path=require('node:path'),{spawnSync}=require('node:child_process');
const html=fs.readFileSync('index.html','utf8'),d=JSON.parse(html.match(/<script id="ace-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
const ctx=vm.createContext({console});for(const [,attrs,code] of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g))if(!attrs&&(code.startsWith('/* Original ACE')||code.startsWith('/* ACE v0.3.')))vm.runInContext(code,ctx);
const E=ctx.ACE,M=ctx.ACEMastery,by=Object.fromEntries([...d.bank,...d.holdout.records].map(q=>[q.id,q])),forms=d.holdout.forms.filter(f=>f.label),added=d.holdout.records.filter(q=>q.validationStatus==='v47-authored-review');
test('final-focused forms are distinct, source-linked, reserved, cumulative, and correctly graded',()=>{
 assert.equal(forms.length,4);assert.equal(added.length,128);assert.equal(new Set([...d.bank,...d.holdout.records].map(q=>q.id)).size,d.bank.length+d.holdout.records.length);
 const anchors=new Map(d.curriculum.map(x=>[x.id,x.module]));
 const ordinary=new Set(d.bank.map(q=>q.id));
 for(const f of forms){
  assert.equal(f.theory.length,17);assert.equal(f.code.length,15);
  const theory=f.theory.map(id=>by[id]);assert.equal(theory.filter(q=>['07','08','09'].includes(q.module)).length,11);
  for(const m of ['01','02','03','04','05','06','07','08','09'])assert.ok(theory.some(q=>q.module===m),f.id+' '+m);
  assert.equal(new Set(f.code.map(id=>by[id].context)).size,1);
  for(const q of theory)assert.equal(anchors.get(q.anchor),q.module,q.id);
  for(const id of [...f.theory,...f.code]){const q=by[id];assert.ok(!ordinary.has(id)&&q.heldout&&q.examOnly);assert.equal(q.type,'mc');assert.ok([4,5].includes(q.options.length));assert.equal(new Set(q.options).size,q.options.length);assert.equal(q.options.filter(x=>x===q.answer).length,1);assert.equal(q.choiceExplanations.length,q.options.length);assert.ok(q.choiceExplanations.every(Boolean));assert.equal(E.grade(q,q.answer).earned,1);for(const a of q.options.filter(x=>x!==q.answer))assert.equal(E.grade(q,a).earned,0);}
 }
 assert.equal(new Set(forms.map(f=>by[f.code[0]].context)).size,4);
});
test('all four new form blueprints compose 80 points and 130 minutes across six seeds; final stays locked without streak',()=>{
 const blank=()=>({history:[],ace:{events:[],exposure:{ids:{},items:{},scenarios:{}}}});
 const final=forms.find(f=>f.role==='final');
 assert.throws(()=>M.challenge(blank(),d.bank,d.blueprints,d.holdout.forms,d.holdout.records,{form:final.id,closedNotes:true,by,seed:0,now:10000}),/locked/);
 // Role substitution is local to the test; it exercises the final blueprint without weakening runtime gates.
 const testForms=d.holdout.forms.map(f=>f.id===final.id?{...f,role:'qualifier'}:f);
 for(const f of forms)for(const seed of [0,1,17,42,12345,4294967295]){
  const x=M.challenge(blank(),d.bank,d.blueprints,testForms,d.holdout.records,{form:f.id,closedNotes:true,by,seed,now:10000});
  const lookup={...by,...Object.fromEntries(x.records.map(q=>[q.id,q]))};
  assert.equal(x.run.ids.reduce((n,id)=>n+lookup[id].points,0),80);
  assert.equal(x.run.deadline-x.run.started,130*60000);
  assert.equal(new Set(x.run.ids).size,x.run.ids.length);
  assert.deepEqual(Array.from(x.run.ids.slice(0,17)),f.theory);
  assert.deepEqual(Array.from(x.run.ids.slice(-15)),f.code);
  for(const id of x.run.ids){const q=lookup[id];assert.equal(E.grade(q,q.answer).earned,q.points,id);}
 }
});
test('independent C++17 execution matches all 54 executable code-trace answers',()=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'ace-v47-cpp-'));
 const check=(form,body)=>{
  const get=n=>by[form.code[n-1]].answer;
  const expect=(n,expr)=>{const a=get(n);assert.match(a,/^(?:-?\d+|true|false)$/);return 'assert(('+expr+') == ('+a+'));';};
  const src='#include <cassert>\n'+by[form.code[0]].context+'\nint main(){\n'+body(expect)+'\n}\n';
  const p=path.join(tmp,form.id+'.cpp'),bin=path.join(tmp,form.id);fs.writeFileSync(p,src);
  const compiled=spawnSync('g++',['-std=c++17','-Wall','-Wextra','-pedantic-errors',p,'-o',bin],{encoding:'utf8'});
  assert.equal(compiled.status,0,compiled.error?.message||compiled.stderr);
  const ran=spawnSync(bin,[],{encoding:'utf8'});assert.equal(ran.status,0,ran.stderr||form.id);
 };
 try{
  check(forms[0],e=>['s.acquire(21);',e(1,'s.count()'),'s.acquire(22);',e(2,'s.count()'),e(3,'s.acquire(23)'),'s.acquire(24);',e(4,'s.count()'),e(5,'s.queued()'),e(6,'s.release()'),e(7,'s.front()'),'s.acquire(25);',e(8,'s.count()'),e(9,'s.queued()'),e(10,'s.release()'),e(11,'s.release()'),e(12,'s.count()'),e(13,'s.front()')].join('\n'));
  check(forms[1],e=>['t.mapPage(0,5,true);',e(1,'t.access(10,false)'),'t.mapPage(2,9,false);',e(2,'t.access(520,false)'),e(3,'t.access(520,true)'),e(4,'t.access(256,false)'),'t.mapPage(3,1,true);',e(5,'t.access(800,true)'),e(6,'t.count()'),e(7,'t.unmap(0)'),e(8,'t.access(10,false)'),e(9,'t.count()'),'t.mapPage(2,7,true);',e(10,'t.access(520,true)'),e(11,'t.count()'),e(12,'t.unmap(4)'),e(13,'t.access(-1,false)')].join('\n'));
  check(forms[2],e=>['c.touch(4);c.touch(7);',e(1,'c.size()'),'c.touch(2);',e(2,'c.misses()'),e(3,'c.oldest()'),e(4,'c.touch(4)'),e(5,'c.oldest()'),e(6,'c.touch(9)'),e(7,'c.misses()'),'c.touch(2);',e(8,'c.oldest()'),e(9,'c.touch(7)'),e(10,'c.newest()'),'c.touch(9);',e(11,'c.oldest()'),e(12,'c.touch(4)'),e(13,'c.misses()'),e(14,'c.newest()')].join('\n'));
  check(forms[3],e=>['x.add({11,4,3,0});',e(1,'x.freeCount()'),e(2,'x.pick()'),e(3,'x.freeCount()'),'x.tick(11);x.add({22,2,3,1});',e(4,'x.jobs()'),e(5,'x.pick()'),'x.tick(11);',e(6,'x.freeCount()'),'x.add({33,1,2,2});',e(7,'x.pick()'),e(8,'x.freeCount()'),'x.tick(33);',e(9,'x.freeCount()'),e(10,'x.jobs()'),e(11,'x.pick()'),'x.tick(11);x.tick(11);',e(12,'x.freeCount()'),e(13,'x.pick()'),'x.tick(22);x.tick(22);',e(14,'x.freeCount()')].join('\n'));
 }finally{fs.rmSync(tmp,{recursive:true,force:true});}
});

test('optional final-focused practice is cumulative, post-midterm weighted, unreserved and preserves computation',()=>{
 const X=ctx.ACEExams;
 for(const focus of X.focuses)for(const seed of [0,1,17,42,12345,4294967295]){
  const standard=X.build('carbon',d.bank,d.blueprints,{focus,seed,minutes:130,now:10000});
  const revised=X.build('carbon',d.bank,d.blueprints,{focus,seed,minutes:130,now:10000,finalTheory:true});
  const theory=Array.from(revised.run.ids.slice(0,17)).map(id=>by[id]);
  assert.equal(theory.filter(q=>['07','08','09'].includes(q.module)).length,11);
  for(const m of ['01','02','03','04','05','06','07','08','09'])assert.ok(theory.some(q=>q.module===m));
  assert.ok(theory.every(q=>!q.heldout&&!q.examOnly));
  assert.deepEqual(Array.from(revised.run.ids.slice(17)),Array.from(standard.run.ids.slice(17)));
  const lookup={...by,...Object.fromEntries(revised.records.map(q=>[q.id,q]))};
  assert.equal(revised.run.ids.reduce((n,id)=>n+lookup[id].points,0),80);
  assert.equal(revised.run.deadline-revised.run.started,130*60000);
 }
});
