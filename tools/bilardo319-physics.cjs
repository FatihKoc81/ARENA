const assert=require('node:assert/strict'),old=require(process.env.ARENA_OLD_ROOT+'/arena-oyunlar4.js'),newer=require(process.env.ARENA_NEW_ROOT+'/arena-oyunlar4.js');
let pockets=0;function prng(n){return ()=>((n=Math.imul(n,1664525)+1013904223|0)>>>0)/4294967296}
for(let i=1;i<=12;i++){const rand=prng(i),top=old.BLF.dizilis(rand),a=(rand()-.5)*.65;for(const [p,sx,sy] of [[.91,.54,-.41],[.63,0,0],[1,-1,1]]){
 let x=old.BLF.vur(top,Math.sin(a),-Math.cos(a),p,sx,sy),y=newer.BLF.vur(top,Math.sin(a),-Math.cos(a),p,sx,sy);
 assert.deepEqual(x.T,y.T);let {pockets:pp,...v}=y.v;assert.deepEqual(x.v,v);if(pp){pockets+=pp.length;assert.deepEqual(pp.filter(x=>x.n).map(x=>x.n),v.cep);assert.ok(pp.every(x=>x.hz>0&&Number.isFinite(x.x)&&Number.isFinite(x.y)))}
 assert.deepEqual(old.BLF.sonuc(x.T,x.v,[null,null],0),newer.BLF.sonuc(y.T,y.v,[null,null],0));
}}
assert.ok(pockets>0);console.log('PASS 36 deterministic baseline-equivalent shots (spin, collisions, rail, rules), '+pockets+' real pocket events');
