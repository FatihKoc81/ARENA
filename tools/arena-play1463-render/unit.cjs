const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const src=fs.readFileSync('tools/arena-play1463-render/quality.js','utf8'); const data=new Map();
function fresh(dpr=3){const w={devicePixelRatio:dpr,localStorage:{getItem:k=>data.has(k)?data.get(k):null,setItem:(k,v)=>data.set(k,v)},dispatchEvent:()=>{}};vm.runInNewContext(src,{window:w,CustomEvent:function(){}});return w.ArenaRenderQuality}
let q=fresh();assert.equal(q.get(),'low');assert.equal(q.dpr(3),1);assert.equal(q.pixelScale(3),1);assert.equal(q.fixedScale(2),1);assert.equal(q.tile(30),18);
assert.equal(q.set('medium'),true);q=fresh();assert.equal(q.get(),'medium');assert.equal(q.dpr(3),1.5);assert.equal(q.tile(30),24);
q.set('high');q=fresh();assert.equal(q.get(),'high');assert.equal(q.dpr(2.5),2.5);assert.equal(q.pixelScale(3),3);assert.equal(q.fixedScale(2),2);assert.equal(q.tile(30),30);
assert.equal(q.set('invalid'),false);assert.equal(q.get(),'high');assert.equal(fresh(.8).dpr(3),.8);
console.log('PASS freshly low, explicit medium/high persisted, cap and original fixed scene semantics');
