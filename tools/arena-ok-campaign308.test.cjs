const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),crypto=require('crypto');
const file=process.env.ARENA_NEW_ROOT?process.env.ARENA_NEW_ROOT+'/bulmaca-ek.js':__dirname+'/bulmaca-ek.js';
const w={document:{addEventListener(){}},ArenaMiniOyunlar:{}};w.window=w;new Function("window",fs.readFileSync(file,"utf8"))(w);
const generate=w.ArenaBulmacaEk._okKampanya;
const signatures=new Set(), summary=[];
for(let m=1;m<=4;m++){let sums=Array.from({length:10},()=>({area:0,arrows:0,turns:0,chain:0,coverage:0}));
 for(let l=1;l<=1000;l++){
  const x=generate(m,l),{C,R,oklar}=x,occ=new Int32Array(C*R).fill(-1),deps=oklar.map(()=>new Set());
  assert.ok(oklar.length>4);let occupied=0;
  for(let i=0;i<oklar.length;i++){const p=oklar[i];assert.ok(p.length>=2);for(let j=0;j<p.length;j++){let q=p[j];assert.ok(q>=0&&q<C*R);assert.equal(occ[q],-1);occ[q]=i;occupied++;if(j){const a=p[j-1];assert.equal(Math.abs(a%C-q%C)+Math.abs(Math.floor(a/C)-Math.floor(q/C)),1);}}}
  function ray(i){const p=oklar[i],a=p.at(-2),b=p.at(-1),dx=b%C-a%C,dy=Math.floor(b/C)-Math.floor(a/C),v=[];for(let x=b%C+dx,y=Math.floor(b/C)+dy;x>=0&&x<C&&y>=0&&y<R;x+=dx,y+=dy)v.push(occ[y*C+x]);return v;}
  for(let i=0;i<oklar.length;i++){for(const t of ray(i))if(t>=0){assert.notEqual(t,i);assert.ok(t>i);deps[i].add(t);}}
  let chain=Array(oklar.length).fill(1);
  for(let i=oklar.length-1;i>=0;i--)chain[i]=1+Math.max(0,...[...deps[i]].map(j=>chain[j]));
  for(let i of x.solution){assert.ok(ray(i).every(j=>j<0));for(let q of oklar[i])occ[q]=-1;}
  assert.ok(occ.every(q=>q===-1));
  const h=crypto.createHash('sha256').update(JSON.stringify([C,R,oklar])).digest('hex');assert.ok(!signatures.has(h));signatures.add(h);
  const s=sums[Math.floor((l-1)/100)];s.area+=C*R;s.arrows+=oklar.length;s.turns+=x.turns;s.chain+=Math.max(...chain);s.coverage+=occupied/(C*R);
  if([1,100,500,1000].includes(l))console.log('sample',m,l,C,R,oklar.length,x.turns,Math.max(...chain),Math.round(100*occupied/(C*R))+'%');
 }
 let av=sums.map(s=>Object.fromEntries(Object.entries(s).map(([k,v])=>[k,Math.round(v*100/100)/100])));
 console.log('tier means',m,JSON.stringify(av));for(let i=1;i<10;i++)assert.ok(av[i].area>av[i-1].area);
 summary.push(av);
}
for(let i=1;i<4;i++) for(let t=0;t<10;t++){assert.ok(summary[i][t].area>summary[i-1][t].area);assert.ok(summary[i][t].arrows>summary[i-1][t].arrows);}
console.log('PASS 4000 unique certified solvable levels, board/arrow count means by difficulty');
