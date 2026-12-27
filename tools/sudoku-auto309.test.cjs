const assert=require('node:assert/strict'),path=require('path');
const M=require(path.resolve(process.env.ARENA_NEW_ROOT||__dirname,'sudoku-pro.js'));
let counts={};
function rnd(seed){let x=seed;return()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;};}
for(let z of M.ZORLUKLAR){
 counts[z]=0;
 for(let seed=1;seed<=100;seed++){
  let st=M.yeniOyun(z,rnd(seed)),blank=st.tahta.flatMap((v,i)=>v?[]:[i]);
  assert.equal(M.otoPlan(st.tahta),null);
  for(let i of blank.slice(0,-10))M.yerlestir(st,i,st.cozum[i],10);
  assert.equal(M.otoPlan(st.tahta),null);
  const i=blank.at(-10);M.yerlestir(st,i,st.cozum[i],10);
  let src=st.tahta.slice(),plan=M.otoPlan(src);assert.deepEqual(st.tahta,src);
  if(!plan)continue;
  assert.equal(plan.length,9);counts[z]++;
  let seen=new Set();for(let a of plan){assert.equal(st.tahta[a.i],0);assert.equal(st.verilen[a.i],false);assert.equal(a.v,st.cozum[a.i]);assert.ok(!seen.has(a.i));seen.add(a.i);M.yerlestir(st,a.i,a.v,10);}
  assert.equal(st.bitti,true);assert.equal(st.kaybetti,false);assert.deepEqual(st.tahta,st.cozum);
 }
 assert.ok(counts[z]>95);
}
const st=M.yeniOyun("Kolay",rnd(91)),board=st.cozum.slice();
board[0]=board[1];board[2]=0;assert.equal(M.otoPlan(board),null);
const ambiguous="534678912672195348198342567859761423426853791713924856961537284287419635345286179".split("").map(Number);
[3,4,30,31].forEach(i=>ambiguous[i]=0);assert.ok(M.cozumSay(ambiguous,2)>1);assert.equal(M.otoPlan(ambiguous),null);
assert.equal(M.otoPlan([]),null);assert.equal(M.otoPlan(st.cozum),null);
console.log('PASS logical auto plans by mode',counts,'; 10+ blanks, contradictions, multi-solution, solved/invalid rejected');
