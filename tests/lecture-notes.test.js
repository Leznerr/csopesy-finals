const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),topics=require('../lecture-note-topics.js');
const html=fs.readFileSync('index.html','utf8'),tag='<script id="ace-data" type="application/json">',d=JSON.parse(html.split(tag)[1].split('</script>')[0]);
test('all 12 sections have structured notes and every original slide is assigned exactly once',()=>{
 assert.equal(topics.length,61); assert.equal(new Set(topics.map(t=>t.id)).size,61);
 assert.deepEqual([...new Set(topics.map(t=>t.module))],Array.from({length:12},(_,i)=>String(i+1).padStart(2,'0')));
 assert.equal(d.curriculum.length,217);
 const assigned=new Map(d.curriculum.map(s=>[s.id,0]));
 for(const t of topics){for(const field of ['title','key','example','trap','question','answer','guide'])assert.ok(t[field]?.trim(),t.id+' '+field);assert.ok(t.points.length>=2&&t.points.every(p=>p.trim()),t.id);if(t.pages.length){assert.ok(t.pages.length===2&&t.pages[0]<=t.pages[1]);let slides=d.curriculum.filter(s=>s.module===t.module&&s.page>=t.pages[0]&&s.page<=t.pages[1]);assert.equal(slides.length,t.pages[1]-t.pages[0]+1,t.title);for(const s of slides)assigned.set(s.id,assigned.get(s.id)+1);}}
 assert.deepEqual([...assigned].filter(([id,n])=>n!==1),[]);
});
test('all lecture notes assets are loaded after the existing study layer',()=>{
 for(const asset of ['lecture-note-topics.js?v=3.8','lecture-notes.js?v=3.8','lecture-notes.css?v=3.8'])assert.ok(html.includes(asset));
 assert.ok(html.indexOf('lecture-note-topics.js?v=3.8')<html.indexOf('lecture-notes.js?v=3.8'));
 assert.ok(html.indexOf('study-polish.js?v=3.7')<html.indexOf('lecture-notes.js?v=3.8'));
});