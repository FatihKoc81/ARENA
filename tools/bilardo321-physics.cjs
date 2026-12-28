const assert=require('node:assert/strict'),old=require(process.env.ARENA_OLD_ROOT+'/arena-oyunlar4.js'),next=require(process.env.ARENA_NEW_ROOT+'/arena-oyunlar4.js');
function prng(n){return ()=>((n=Math.imul(n,1664525)+1013904223|0)>>>0)/4294967296}let pockets=0;
for(let i=1;i<=12;i++){const rng=prng(i),top=old.BLF.dizilis(rng),a=(rng()-.5)*.65;for(const [p,sx,sy] of [[.91,.54,-.41],[.63,0,0],[1,-1,1]]){
 let x=old.BLF.vur(top,Math.sin(a),-Math.cos(a),p,sx,sy),y=next.BLF.vur(top,Math.sin(a),-Math.cos(a),p,sx,sy);assert.deepEqual(x,y);assert.deepEqual(old.BLF.sonuc(x.T,x.v,[null,null],0),next.BLF.sonuc(y.T,y.v,[null,null],0));pockets+=(y.v.pockets||[]).length;
}}assert.ok(pockets>0);console.log('PASS 36 exact Test320 vs Test321 physics outcomes and rules; '+pockets+' real pocket events identical');
