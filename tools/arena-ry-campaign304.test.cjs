const test=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto'),path=require('node:path');
const root=process.env.ARENA_NEW_ROOT||path.join(__dirname,'..');
const {RY}=require(path.join(root,'arena-oyunlar4.js'));
function checkCertificate(b) {
 const n=b.R*b.C, used=new Set(), endpointSet=new Set(b.uclar.flat());
 assert.equal(b.hucre.length,n);
 assert.deepEqual(b.hucre,Array.from({length:n},(_,i)=>i));
 assert.equal(endpointSet.size,2*b.uclar.length);
 assert.equal(b.cozum.length,b.uclar.length);
 for(let k=0;k<b.cozum.length;k++){
  const r=b.cozum[k];
  assert.ok(r.length>=4);
  assert.equal(r[0],b.uclar[k][0]);assert.equal(r.at(-1),b.uclar[k][1]);
  for(let j=0;j<r.length;j++){
   const h=r[j];assert.ok(Number.isInteger(h)&&h>=0&&h<n&&!used.has(h));
   if(j>0){const p=r[j-1];assert.equal(Math.abs(Math.floor(p/b.C)-Math.floor(h/b.C))+Math.abs(p%b.C-h%b.C),1);}
   if(j>0&&j<r.length-1)assert.ok(!endpointSet.has(h));
   used.add(h);
  }
 }
 assert.equal(used.size,n);
}
function endpointSignature(b){return b.R+'x'+b.C+':'+b.uclar.map(u=>u.slice().sort((a,b)=>a-b).join('-')).sort().join(',');}
test('Renk Yolu solo: all 1000 layouts have distinct endpoints, valid constructive certificates and increasingly difficult stages',()=>{
 let seen=new Set(),stage=Array.from({length:10},()=>[]),now=Date.now();
 for(let n=1;n<=RY.KAMPANYA;n++){
  const b=RY.kampanya(n);
  assert.equal(b.seviye,n);checkCertificate(b);
  assert.ok(RY.bitti(b,b.cozum));assert.ok(RY.kampanyaYollarGecerli(b,b.cozum));
  let sig=endpointSignature(b);assert.ok(!seen.has(sig),'Repeated endpoint layout '+n);seen.add(sig);
  stage[Math.floor((n-1)/100)].push(RY.kampanyaOlcu(b));
  if([1,100,500,1000].includes(n))console.log('Renk Yolu',n,b.R+'x'+b.C,b.uclar.length+' colours',RY.kampanyaOlcu(b));
 }
 assert.equal(seen.size,1000);
 let last=-1,lastSteps=0;
 stage.forEach((s,i)=>{let avg=s.reduce((a,b)=>a+b.puan,0)/s.length;
  assert.ok(avg>last,'Stage complexity did not increase '+i);
  assert.ok(s[0].adim>lastSteps,'Board path workload did not increase '+i);
  last=avg;lastSteps=s[0].adim;
 });
 assert.ok(RY.kampanya(1).R*RY.kampanya(1).C>=20&&RY.kampanya(1).uclar.length>=3);
 console.log('1000 distinct full-grid solutions verified in',Date.now()-now,'ms; each stage mean complexity and route workload increased');
});
test('Renk Yolu deterministic level generation, bounded level cap, valid/invalid partial paths',()=>{
 for(const i of [1,19,98,100,181,500,999,1000])assert.deepEqual(RY.kampanya(i),RY.kampanya(i));
 assert.equal(RY.kampanya(-10).seviye,1);assert.equal(RY.kampanya(1001).seviye,1000);
 const b=RY.kampanya(500),parts=b.cozum.map((r,i)=>r.slice(0,i+1));
 assert.ok(RY.kampanyaYollarGecerli(b,parts));assert.ok(!RY.bitti(b,parts));
 const dup=b.cozum.map(r=>r.slice());dup[0].splice(1,0,dup[0][0]);assert.equal(RY.kampanyaYollarGecerli(b,dup),false);
 const foreign=b.cozum.map(r=>r.slice());foreign[0].splice(1,0,foreign[1][0]);assert.equal(RY.kampanyaYollarGecerli(b,foreign),false);
 const invalid=b.cozum.map(r=>r.slice());invalid[0].push(-1);assert.equal(RY.kampanyaYollarGecerli(b,invalid),false);
});
test('Original seeded online race puzzle protocol remains identical to Test303',()=>{
 function rand(seed){let x=seed;return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296;};}
 const expected={1:'e126dfa082e72b66427cbf72379ea520a008a167171ddb6075a25700a197b90c',8:'52b8b705c20e231270fe6ac7e8667e49eea684d027823e95fbce28d88cab4aec',15:'f5c957c9dbdf040f2cdabf77eb6d9ab9d863587aab3b38e0b443652b267f36fa',1000:'f5c957c9dbdf040f2cdabf77eb6d9ab9d863587aab3b38e0b443652b267f36fa'};
 for(const key of Object.keys(expected)){const b=RY.uret(Number(key),rand(13579));assert.equal(crypto.createHash('sha256').update(JSON.stringify(b)).digest('hex'),expected[key]);}
});
