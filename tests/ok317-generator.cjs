const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const W={document:{addEventListener(){}},ArenaMiniOyunlar:{},addEventListener(){}};const ctx={window:W,document:W.document,localStorage:{getItem(){return null},setItem(){}},Event:function(){}};vm.runInNewContext(fs.readFileSync('bulmaca-ek.js','utf8'),ctx);
const gen=W.ArenaBulmacaEk._okKampanya;let min=1,mean=0,tot=0,p25=null,begin=Date.now();
for(let m=1;m<=4;m++)for(let l=1;l<=1000;l++){
 const b=gen(m,l),{C,R,oklar,solution}=b,N=C*R,occ=new Int32Array(N).fill(-1);assert(oklar.length>0&&solution.length===oklar.length);
 let density=0,turns=0,bends=0,large=0;for(let i=0;i<oklar.length;i++){const p=oklar[i];assert(p.length>=2);density+=p.length;let d0=null,t=0;for(let j=0;j<p.length;j++){const q=p[j];assert(Number.isInteger(q)&&q>=0&&q<N&&occ[q]===-1,JSON.stringify([m,l,i,j,q]));occ[q]=i;if(j){const a=p[j-1],dx=q%C-a%C,dy=Math.floor(q/C)-Math.floor(a/C);assert(Math.abs(dx)+Math.abs(dy)===1);let d=dx+','+dy;if(d0&&d!==d0)t++;d0=d;}}
 turns+=t;if(t>=2)bends++;if(p.length>=7)large++;
 }assert.equal(density,b.density);assert.equal(turns,b.turns);assert.equal(bends,b.bendPaths);assert.equal(large,b.largePaths);
 for(const i of solution){const p=oklar[i],a=p[p.length-2],z=p[p.length-1],dx=z%C-a%C,dy=Math.floor(z/C)-Math.floor(a/C);for(let x=z%C+dx,y=Math.floor(z/C)+dy;x>=0&&x<C&&y>=0&&y<R;x+=dx,y+=dy)assert.equal(occ[y*C+x],-1,'blocked ray '+[m,l,i,x,y]);for(const q of p){assert.equal(occ[q],i);occ[q]=-1;}}
 assert(occ.every(x=>x===-1));let ratio=density/N;assert(ratio>=.82,"sparse board "+[m,l,ratio]);min=Math.min(min,ratio);mean+=ratio;tot++;
 if(m===1&&l===25){p25={C,R,arrows:oklar.length,density:ratio,bends,large,turns,lengths:oklar.map(x=>x.length)};assert(C>=12&&R>=15&&bends>=5&&large>=4&&ratio>.79);}
 if(l===1||l===25||l===500||l===1000)assert.equal(JSON.stringify(b),JSON.stringify(gen(m,l)),'non-deterministic');
}
console.log('PASS all 4000 deterministic certified levels (4×1000), no duplicate cells, orthogonal and all exit rays free, min density',min,'mean',mean/tot,'ms',Date.now()-begin,'level25',JSON.stringify(p25));
