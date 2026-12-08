const assert=require('node:assert/strict');
const {decide,normalize,canonical,meaningful,authFailure,validAuthCode,KEYS}=require('../progress.js');
const [main,marks,drafts,prefs]=KEYS;
const state=(history=[],other={})=>({format:1,data:{[main]:{version:1,active:null,drafts:[],history,theme:'light'},...other}});
const blank=state(),one=state([{id:'one'}]),two=state([{id:'one'},{id:'two'}]),base={uid:'u1',revision:4,hash:'one'};
const row=(revision,payload)=>({revision,payload});
const checks=[
 ['first upload',one,null,null,'u1','one',null,'create'],
 ['fresh second device',blank,row(4,one),null,'u1','blank','one','pull'],
 ['same payload',one,row(4,one),null,'u1','one','one','equal'],
 ['unmigrated local work',two,row(4,one),null,'u1','two','one','conflict'],
 ['local edits',two,row(4,one),base,'u1','two','one','push'],
 ['remote edits',one,row(5,two),base,'u1','one','two','pull'],
 ['concurrent edits',two,row(5,blank),base,'u1','two','blank','conflict'],
 ['remote deleted',one,null,base,'u1','one',null,'conflict'],
 ['account mismatch',one,row(4,one),base,'u2','one','one','conflict'],
 ['revision advanced but content unchanged',two,row(5,one),base,'u1','two','one','push']
];
for(const [label,...args] of checks){const expected=args.pop();assert.equal(decide(...args),expected,label);}
const valid=m=>m.version===1&&Array.isArray(m.history);
const full=state([{id:'one'}],{[marks]:{pcb64:{attempts:2,perfect:1}},[drafts]:{lastTopic:'pcb64',pcb64:{mode:'practice',attemptSeed:1,config:{},answers:{0:'20'},exercise:{answers:[]}}},[prefs]:'off'});
assert.equal(normalize(full,valid),full);
assert.equal(meaningful(blank),false);
assert.equal(meaningful(full),true);
assert.equal(meaningful(state([],{[drafts]:{lastTopic:'pcb64',pcb64:{mode:'learn',step:0,config:{},draft:{},answers:{},attemptSeed:1}}})),false);
assert.equal(canonical({b:1,a:{y:2,x:3}}),canonical({a:{x:3,y:2},b:1}));
for(const bad of [null,{format:2,data:{}},{...blank,data:{...blank.data,unknown:1}},state([],{[prefs]:'bad'}),state([],{[marks]:{a:{attempts:1,perfect:2}}}),state([],{[drafts]:{a:{mode:'practice',attemptSeed:1,config:{},answers:{}}}})])assert.throws(()=>normalize(bad,valid));
console.log('10 sync decisions, 5 complete backup/canonicalization checks, 6 invalid input cases passed');

const [, , , , notes, reading]=KEYS;
const extended=state([],{[notes]:{seen:{banker:true},last:{'08':'banker'},module:'08'},[reading]:{density:'comfortable',font:'inter',emphasis:true}});
assert.equal(normalize(extended,valid),extended);assert.equal(meaningful(extended),true);
assert.throws(()=>normalize(state([],{[notes]:{seen:{banker:false},last:{},module:null}}),valid));
assert.throws(()=>normalize(state([],{[reading]:{density:'unknown',font:'inter',emphasis:true}}),valid));
assert.match(authFailure({status:429,code:'over_email_send_rate_limit'}),/Email limit reached/);
assert.match(authFailure({code:'otp_expired'}),/expired/);
assert.match(authFailure({code:'email_address_not_authorized'}),/not authorized/);
console.log('Extended reading progress backup and authentication error checks passed');

for(const code of ['123456','000000',' 123456 ','1234567890'])assert.equal(validAuthCode(code),true);
for(const code of ['12345','12345678901','abc123','123 456','',String.fromCharCode(92)+'dddddd'])assert.equal(validAuthCode(code),false);
console.log('Numeric email code validation checks passed');

const pristineMetrics=state([],{[drafts]:{lastTopic:'metrics',metrics:{mode:'learn',step:0,config:{},draft:{},answers:{},attemptSeed:1}}});
assert.equal(meaningful(pristineMetrics),false,'initial Academy session is not user progress');
assert.equal(decide(pristineMetrics,row(4,one),null,'u1','fresh','one'),'pull');
assert.equal(meaningful(state([],{[drafts]:{lastTopic:'metrics',metrics:{mode:'learn',step:1,config:{},draft:{},answers:{},attemptSeed:1}}})),true);
assert.equal(meaningful(state([],{[drafts]:{lastTopic:'metrics',metrics:{mode:'practice',step:0,config:{},draft:{},answers:{},attemptSeed:1,exercise:{answers:[]}}}})),true);
