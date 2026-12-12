(()=>{
// ARENA kart sahneleri: three.js ile 3B modeller + 2B arka plan kompozisyonu
const T=window.__T,S=540;
const R=new T.WebGLRenderer({canvas:document.getElementById('gl'),antialias:true,alpha:true,preserveDrawingBuffer:true});
R.setPixelRatio(1);R.setSize(S,S,false);R.toneMapping=4;R.toneMappingExposure=1.12;
const V=(x,y,z)=>new T.Vector3(x,y,z);
function M(c,o){return new T.MeshPhysicalMaterial(Object.assign({color:c,roughness:.28,metalness:.1,clearcoat:1,clearcoatRoughness:.15},o||{}))}
function E(c,i){return new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:i||1.2,roughness:.4})}
function mesh(g,m,p,x,y,z){const o=new T.Mesh(g,m);o.position.set(x||0,y||0,z||0);if(p)p.add(o);return o}
function grp(p,x,y,z){const g=new T.Group();g.position.set(x||0,y||0,z||0);if(p)p.add(g);return g}
function rr(w,h,r){const s=new T.Shape(),x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s}
function rbox(w,h,d,r,mat,p,x,y,z){const b=Math.min(r*.8,d*.3);const g=new T.ExtrudeGeometry(rr(w-2*b,h-2*b,Math.max(.01,r-b)),{depth:Math.max(.01,d-2*b),bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:4,curveSegments:8});g.center();return mesh(g,mat,p,x,y,z)}
function ext(shape,d,mat,p,bev){const b=bev===undefined?d*.25:bev;const g=new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:b>0,bevelThickness:b,bevelSize:b,bevelSegments:4,curveSegments:16});g.center();return mesh(g,mat,p)}
function tex(draw,w,h){const c=document.createElement('canvas');c.width=w||256;c.height=h||256;draw(c.getContext('2d'),c.width,c.height);const t=new T.Texture(c);t.needsUpdate=true;t.colorSpace='srgb';t.anisotropy=8;return t}
function yaziTex(txt,renk,o){o=o||{};return tex((g,w,h)=>{g.textAlign='center';g.textBaseline='middle';const fs=o.fs||(txt.length>2?h*.42:h*.66);g.font='900 '+fs+'px Arial Black,Arial,sans-serif';if(o.golge!==false){g.fillStyle='rgba(0,0,0,.35)';g.fillText(txt,w/2+5,h/2+8)}g.fillStyle=renk;g.fillText(txt,w/2,h/2+h*.03)},o.w,o.h)}
function plane(w,h,t,p,x,y,z,em){const m=new T.MeshStandardMaterial({map:t,transparent:true,roughness:.35,emissive:em?'#ffffff':'#000000',emissiveMap:em?t:null,emissiveIntensity:em?.6:0});return mesh(new T.PlaneGeometry(w,h),m,p,x,y,z)}
// harf / sayı karosu
function karo(p,txt,renk,yazRenk,x,y,z,s,o){o=o||{};s=s||1;const g=grp(p,x,y,z);rbox(s,s,s*(o.d||.34),s*.18,M(renk,{roughness:.25,metalness:.05}),g);plane(s*.86,s*.86,yaziTex(txt,yazRenk||'#fff',{fs:o.fs}),g,0,0,s*(o.d||.34)/2+.006);return g}
function top(p,r,renk,x,y,z,o){return mesh(new T.SphereGeometry(r,48,32),M(renk,Object.assign({roughness:.12},o||{})),p,x,y,z)}
function silindir(p,r1,r2,h,mat,x,y,z,seg){return mesh(new T.CylinderGeometry(r1,r2,h,seg||40),mat,p,x,y,z)}
function torus(p,r,t,mat,x,y,z){return mesh(new T.TorusGeometry(r,t,24,64),mat,p,x,y,z)}
function lathe(pts,mat,p,x,y,z){return mesh(new T.LatheGeometry(pts.map(a=>new T.Vector2(a[0],a[1])),64),mat,p,x,y,z)}
// sahneyi hedef kutuya sığdır
function sigdir(g,boy){g.updateMatrixWorld(true);let mn=V(1e9,1e9,1e9),mx=V(-1e9,-1e9,-1e9);g.traverse(o=>{if(!o.isMesh)return;o.geometry.computeBoundingBox();const b=o.geometry.boundingBox;for(const cx of[b.min.x,b.max.x])for(const cy of[b.min.y,b.max.y])for(const cz of[b.min.z,b.max.z]){const v=V(cx,cy,cz).applyMatrix4(o.matrixWorld);mn.min(v);mx.max(v)}});
 const sz=Math.max(mx.x-mn.x,(mx.y-mn.y)*1.05),k=boy/sz;g.scale.multiplyScalar(k);g.position.x-=(mn.x+mx.x)/2*k;g.position.y-=(mn.y+mx.y)/2*k;g.position.z-=(mn.z+mx.z)/2*k}
// ---- arka plan (2B)
function arka(g,tema){const [a,b,c]=tema.renk;const lg=g.createLinearGradient(0,0,0,S);lg.addColorStop(0,b);lg.addColorStop(1,'#050816');g.fillStyle=lg;g.fillRect(0,0,S,S);
 let rg=g.createRadialGradient(S*.56,S*.36,10,S*.56,S*.36,S*.6);rg.addColorStop(0,a+'cc');rg.addColorStop(.45,a+'33');rg.addColorStop(1,'#0000');g.fillStyle=rg;g.fillRect(0,0,S,S);
 // ışık huzmeleri
 g.save();g.translate(S*.56,S*.05);g.globalCompositeOperation='lighter';for(let i=-3;i<=3;i++){g.rotate(0);g.beginPath();g.moveTo(0,0);g.lineTo(i*70-26,S*.9);g.lineTo(i*70+26,S*.9);g.closePath();const l=g.createLinearGradient(0,0,0,S*.9);l.addColorStop(0,c+'33');l.addColorStop(1,'#0000');g.fillStyle=l;g.fill()}g.restore();
 if(tema.zemin==='izgara'){g.save();g.strokeStyle=a+'55';g.lineWidth=2;const hy=S*.62;for(let i=-12;i<=12;i++){g.beginPath();g.moveTo(S/2+i*14,hy);g.lineTo(S/2+i*120,S);g.stroke()}for(let j=0;j<8;j++){const y=hy+Math.pow(j/8,1.8)*(S-hy);g.globalAlpha=.3+j*.08;g.beginPath();g.moveTo(0,y);g.lineTo(S,y);g.stroke()}g.restore()}
 if(tema.zemin==='zemin'){const zg=g.createLinearGradient(0,S*.58,0,S);zg.addColorStop(0,c+'00');zg.addColorStop(.3,c+'44');zg.addColorStop(1,'#000000aa');g.fillStyle=zg;g.fillRect(0,S*.58,S,S*.42)}
 if(tema.zemin==='duman'){for(let i=0;i<26;i++){const x=Math.random()*S,y=S*.35+Math.random()*S*.5,r=40+Math.random()*90;const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'rgba(255,140,60,.18)');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r)}
  g.fillStyle='#120b10';for(let i=0;i<9;i++){const w=30+Math.random()*50,h=40+Math.random()*120;g.fillRect(i*62-10,S*.62-h,w,h+S)}}
 // bokeh / parıltı
 g.save();g.globalCompositeOperation='lighter';for(let i=0;i<34;i++){const x=Math.random()*S,y=Math.random()*S*.75,r=Math.random()<.8?1+Math.random()*2.5:6+Math.random()*12;const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,(Math.random()<.5?c:a)+'cc');q.addColorStop(1,'#0000');g.fillStyle=q;g.beginPath();g.arc(x,y,r,0,7);g.fill()}g.restore();
 // temas gölgesi
 const sg=g.createRadialGradient(S*.56,S*.64,4,S*.56,S*.64,S*.34);sg.addColorStop(0,'rgba(0,0,0,.55)');sg.addColorStop(1,'rgba(0,0,0,0)');g.save();g.scale(1,.28);g.fillStyle=sg;g.fillRect(0,S*.64/.28-S*.4,S,S*.8);g.restore()}
function isik(sc,tema){const p1=new T.PointLight(tema.renk[2],18,20);p1.position.set(-3,3,4);sc.add(p1);const p2=new T.PointLight(tema.renk[0],26,20);p2.position.set(3.5,-1,3);sc.add(p2);sc.add(new T.HemisphereLight('#dfe8ff',tema.renk[1],1.3));const k=new T.DirectionalLight('#fff4e0',3.2);k.position.set(-3,5,6);sc.add(k);const r=new T.DirectionalLight(tema.renk[0],3);r.position.set(5,2,-4);sc.add(r);const f=new T.DirectionalLight('#ffffff',.8);f.position.set(0,-2,6);sc.add(f)}
function ciz(id,tema,kur){const sc=new T.Scene();isik(sc,tema);const kok=grp(sc);kur(kok,sc);kok.rotation.set(tema.rx===undefined?.32:tema.rx,tema.ry===undefined?-.42:tema.ry,0);
 const sar=grp(sc);sc.remove(kok);sar.add(kok);sigdir(sar,(tema.boy||3.3)*1.02);sar.position.x+=(tema.dx===undefined?.35:tema.dx)*.4;sar.position.y+=(tema.dy===undefined?.55:tema.dy)*.5+.1;
 const cam=new T.PerspectiveCamera(36,1,.1,100);cam.position.set(0,.6,7.6);cam.lookAt(V(0,0,0));R.render(sc,cam);
 const out=document.createElement('canvas');out.width=out.height=S;const g=out.getContext('2d');arka(g,tema);g.save();g.globalCompositeOperation='lighter';g.globalAlpha=.38;g.filter='blur(14px) brightness(1.2)';g.drawImage(R.domElement,0,0);g.restore();
 g.save();g.filter='drop-shadow(0 0 7px '+tema.renk[2]+'aa) drop-shadow(0 14px 16px rgba(0,0,0,.65))';g.drawImage(R.domElement,0,0);g.restore();
 g.save();g.globalCompositeOperation='lighter';g.globalAlpha=.18;g.filter='blur(3px)';g.drawImage(R.domElement,0,0);g.restore();
 const vg=g.createRadialGradient(S/2,S*.42,S*.3,S/2,S*.5,S*.78);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.55)');g.fillStyle=vg;g.fillRect(0,0,S,S);
 if(tema.son)tema.son(g);return out.toDataURL('image/png')}

const MOR=['#a65bff','#2a1466','#ff7bf0'],MAVI=['#2f9bff','#0b2a66','#7fe0ff'],YESIL=['#3ee06a','#0b3a2a','#c8ff7a'],ALTIN=['#ffb627','#3a2408','#ffe39a'],KIRMIZI=['#ff4d6a','#3a0b1c','#ffb36b'],TURKUAZ=['#22e0d0','#08343a','#a8fff4'];
const HR={sari:'#ffc21a',tur:'#ff8a1c',kir:'#ff3b4e',mor:'#9b4dff',mav:'#2f7dff',yes:'#2ccf5a',cam:'#22d8f0',pem:'#ff5bc8'};
const SAHNE={
tankBattleCity:[{renk:KIRMIZI,zemin:'duman',ry:-.62,rx:.3,boy:3.9,dx:.2,son:(g)=>{g.save();g.globalCompositeOperation='lighter';for(const [r,c] of [[70,'rgba(255,120,30,.55)'],[36,'rgba(255,210,90,.9)'],[14,'rgba(255,255,230,1)']]){const q=g.createRadialGradient(S*.9,S*.36,0,S*.9,S*.36,r);q.addColorStop(0,c);q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(0,0,S,S)}g.restore()}},(g)=>{const yesil=M('#5c8a34',{roughness:.38,clearcoat:.6,metalness:.25}),koyu=M('#2a3a1c',{roughness:.6,clearcoat:.2}),pal=M('#1b1b1b',{roughness:.7,clearcoat:0});
 rbox(2.6,.55,1.5,.12,yesil,g,0,.35,0);rbox(2.9,.32,1.7,.1,koyu,g,0,.05,0);for(const z of[-.95,.95]){rbox(3.1,.5,.42,.2,pal,g,0,0,z);for(let i=0;i<6;i++){const w=silindir(g,.21,.21,.44,M('#555',{metalness:.6}),-1.2+i*.48,-.02,z);w.rotation.x=Math.PI/2}}
 const kule=grp(g,-.15,.85,0);rbox(1.3,.48,1.1,.2,yesil,kule);const nam=silindir(kule,.09,.11,2.2,M('#3d5a24',{metalness:.4}),1.6,.05,0);nam.rotation.z=Math.PI/2;silindir(kule,.15,.15,.3,koyu,2.65,.05,0).rotation.z=Math.PI/2;
 }],
superPati:[{renk:ALTIN,zemin:'zemin',ry:-.35},(g)=>{const tur=M('#ff9a2e',{roughness:.45,clearcoat:.4}),beyaz=M('#fff3e0',{roughness:.5});
 for(let i=0;i<4;i++)rbox(.9,.9,.9,.08,M(i===2?'#ffc21a':'#c4622c',{roughness:.5,clearcoat:.3}),g,-1.6+i*.95,-1.25,0);plane(.6,.6,yaziTex('?','#fff'),g,-1.6+2*.95,-1.25,.47);
 const k=grp(g,0,.35,0);const ba=top(k,.75,'#ff9a2e');ba.material=tur;const yuz=top(k,.45,'#fff',0,-.18,.45);yuz.material=beyaz;yuz.scale.set(1.2,.8,.6);
 for(const s of[-1,1]){const kul=silindir(k,0,.3,.55,tur,s*.45,.72,0,4);kul.rotation.z=-s*.35;top(k,.15,'#111',s*.27,.12,.66,{roughness:.05});top(k,.05,'#fff',s*.24,.17,.8)}top(k,.09,'#ff5a7a',0,-.06,.78);
 const gov=top(g,.6,'#ff9a2e',0,-.55,-.1);gov.material=tur;gov.scale.set(1,.85,.9);
 for(const [x,y] of[[1.6,.9],[2.1,.3],[-1.7,.6]]){const c=silindir(g,.28,.28,.08,M('#ffcc22',{metalness:.9,roughness:.2}),x,y,0);c.rotation.x=Math.PI/2}}],
tetrisPro:[{renk:MOR,zemin:'izgara',ry:-.5},(g)=>{const C=[HR.cam,HR.sari,HR.mor,HR.yes,HR.kir,HR.mav,HR.tur];const kup=(x,y,c)=>rbox(.95,.95,.95,.14,M(c,{roughness:.18}),g,x,y,0);
 [[0,0,6],[1,0,6],[2,0,6],[3,0,6],[0,1,5],[0,2,5],[1,1,5],[2,1,1],[3,1,1],[2,2,1],[3,2,1],[1,2,2],[1,3,2],[2,3,2],[1,4,2],[3,3,4],[3,4,4],[4,4,4]].forEach(([x,y,c])=>kup(x,y,C[c]));
 [[1.5,6.2],[2.5,6.2],[3.5,6.2],[2.5,7.2]].forEach(([x,y])=>kup(x,y,HR.kir))}],
satranc:[{renk:ALTIN,zemin:'zemin',rx:.22,ry:-.3,boy:3.9,dy:.4},(g)=>{const ac=M('#e9e2d4',{roughness:.3}),ko=M('#1c1c24',{roughness:.25});for(let i=0;i<6;i++)for(let j=0;j<4;j++)rbox(.9,.2,.9,.04,(i+j)%2?ko:ac,g,-2.25+i*.9,-1.1,-.6-j*.9+.9);
 const altin=M('#ffcf3a',{metalness:.95,roughness:.18});const sah=lathe([[0,0],[.55,0],[.55,.15],[.38,.28],[.28,.5],[.2,1.2],[.36,1.35],[.22,1.45],[.3,1.75],[.12,1.95],[0,1.95]],altin,g,-.2,-1,.4);
 rbox(.12,.5,.12,.03,altin,g,-.2,1.15,.4);rbox(.36,.12,.12,.03,altin,g,-.2,1.17,.4);
 const s=new T.Shape();[[-.5,0],[.5,0],[.45,.15],[.3,.25],[.35,.6],[.5,.95],[.55,1.2],[.4,1.45],[.15,1.6],[.05,1.78],[-.05,1.6],[-.35,1.45],[-.6,1.1],[-.68,.95],[-.55,.85],[-.3,.95],[-.1,.85],[-.3,.55],[-.35,.25],[-.5,.15]].forEach((p,i)=>i?s.lineTo(p[0],p[1]):s.moveTo(p[0],p[1]));
 const at=ext(s,.35,M('#15151c',{roughness:.2,metalness:.3}),g,.06);at.position.set(1.15,-.15,.6);at.scale.setScalar(1.15);lathe([[0,0],[.5,0],[.5,.12],[.3,.22],[0,.22]],ko,g,1.15,-1,.6);
 for(const [x,z,c] of[[-1.6,-.6,ac],[1.9,-.9,ko],[-2.1,.3,ac]])lathe([[0,0],[.32,0],[.32,.1],[.18,.22],[.12,.55],[.2,.62],[.12,.68],[.2,.85],[0,.95]],c,g,x,-1,z)}],
ticTacToe:[{renk:MOR,zemin:'izgara',ry:-.25,rx:.45},(g)=>{const s=[['S','#ff4d9a'],['O','#ffd21f'],['S','#22d8f0']];s.forEach(([h,c],i)=>{const t=karo(g,h,'#1d1f5c',c,-1.3+i*1.3,(1-i)*.45,0,1.15,{d:.4});t.rotation.z=(i-1)*-.12});
 const c=silindir(g,.07,.07,4,E('#3dff7a',2),0,0,.35);c.rotation.z=Math.PI/2+.33}],
passaparola:[{renk:MAVI,zemin:'izgara',rx:.55,ry:-.2},(g)=>{const H='ABCÇDEFGH'.split(''),C=[HR.mav,HR.yes,HR.kir,HR.sari,HR.mor,HR.cam,HR.tur,HR.pem,HR.mav];H.forEach((h,i)=>{const a=i/H.length*Math.PI*2,b=grp(g,Math.cos(a)*1.9,Math.sin(a)*1.9,0);top(b,.42,C[i]);plane(.72,.72,yaziTex(h,'#fff'),b,0,0,.43)});
 const m=grp(g);top(m,.75,'#1b1f6a',0,0,0,{});plane(.9,.9,yaziTex('?','#ffd21f'),m,0,0,.76);torus(g,1.9,.04,E('#4fb8ff',1.5),0,0,0)}],
kelime:[{renk:KIRMIZI,zemin:'zemin',ry:-.4},(g)=>{rbox(5.2,.3,1.1,.1,M('#7a3d1c',{roughness:.5}),g,0,-.75,0);'HARF'.split('').forEach((h,i)=>{const t=karo(g,h,i===2?'#ffd21f':'#fff6e0',i===2?'#7a3d1c':'#d6283c',-1.95+i*1.3,0,.1,1.15);t.rotation.x=-.12});
 const k=grp(g,1.9,1.25,-.4);const b=rbox(.25,2.4,.1,.05,M('#dfe6f0',{metalness:.95,roughness:.15}),k);rbox(.9,.15,.2,.05,M('#ffcc33',{metalness:.9}),k,0,-1.1,0);rbox(.16,.6,.16,.05,M('#5a2a12'),k,0,-1.45,0);k.rotation.z=-.6}],
rotasyon:[{renk:ALTIN,zemin:'duman',rx:.4,ry:-.3},(g)=>{const P=[['H',-1.4,.9],['A',.1,1.4],['R',1.3,.2],['F',-.4,-.7]],al=M('#ffc23a',{metalness:.8,roughness:.22});
 P.forEach(([h,x,y])=>{const d=silindir(g,.55,.55,.3,al,x,y,0);d.rotation.x=Math.PI/2;plane(.75,.75,yaziTex(h,'#6b2a00'),g,x,y,.16)});
 for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],dx=b[1]-a[1],dy=b[2]-a[2],l=Math.hypot(dx,dy);const c=silindir(g,.09,.09,l,al,(a[1]+b[1])/2,(a[2]+b[2])/2,-.05);c.rotation.z=Math.atan2(dy,dx)-Math.PI/2}}],
wordScramble:[{renk:MOR,zemin:'izgara',rx:.35,ry:-.45},(g)=>{[['R',-1.3,.8,.3],['F',.9,1.1,-.25],['H',-.2,-.2,.1],['A',-1.5,-1.2,-.2],['R',1.1,-1,.35]].forEach(([h,x,y,r])=>{const t=karo(g,h,'#7b3dff','#fff',x,y,0,1.05,{d:.5});t.rotation.z=r});
 const s=new T.Shape();s.moveTo(-.1,0);s.absarc(0,0,1.7,Math.PI*.15,Math.PI*.75,false);const a=ext(s,.05,E('#ffcc33',1.4),g,0)}],
miniSudoku:[{renk:MAVI,zemin:'izgara',rx:.75,ry:-.25},(g)=>{const n={0:'5',2:'3',4:'7',6:'9',8:'1'};for(let i=0;i<9;i++){const x=(i%3-1)*1.05,y=(1-Math.floor(i/3))*1.05;if(n[i])karo(g,n[i],'#f4f7ff',i===4?'#e0283c':'#1c3a9e',x,y,.1,.95,{d:.3});else rbox(.95,.95,.08,.08,M('#163a8a',{roughness:.3,transparent:true,opacity:.85}),g,x,y,0)}
 rbox(3.4,3.4,.06,.1,E('#2f9bff',.7),g,0,0,-.12);const k=grp(g,1.9,-.4,.6);silindir(k,.13,.13,2.4,M('#ffb020'),0,0,0,6);silindir(k,0,.13,.4,M('#f0d0a0',{clearcoat:0}),0,-1.4,0,6);silindir(k,.13,.13,.3,M('#ff6a8a'),0,1.3,0);k.rotation.z=.7}],
game2048:[{renk:ALTIN,zemin:'izgara',ry:-.35},(g)=>{[['2',-.6,.6,'#efe4d6','#6b5a4a'],['4',.6,.6,'#eedfc0','#6b5a4a'],['8',-.6,-.6,'#ff9a4a','#fff'],['2048',.6,-.6,'#ffcf2a','#fff']].forEach(([n,x,y,c,t])=>karo(g,n,c,t,x*1.05,y*1.05,0,1.1,{d:.45,fs:n.length>3?66:150}))}],
blokbulmaca:[{renk:ALTIN,zemin:'zemin',rx:.6},(g)=>{const ah=['#c98a4a','#b06a2e','#e0a868','#8a4a1c'];rbox(4.2,4.2,.25,.15,M('#5a3010',{roughness:.6}),g,0,0,-.25);
 [[0,0,0],[1,0,0],[2,0,0],[0,1,0],[2,1,2],[3,1,2],[3,2,2],[0,3,1],[1,3,1],[1,2,1],[3,3,3]].forEach(([x,y,c])=>rbox(.95,.95,.55,.1,M(ah[c],{roughness:.45,clearcoat:.5}),g,-1.5+x,-1.5+y,.15));
 [[0,0],[1,0],[1,1]].forEach(([x,y])=>rbox(.95,.95,.55,.1,M('#ffcf6a',{roughness:.4}),g,1+x,2.3+y,.9))}],
okbulmaca:[{renk:TURKUAZ,zemin:'izgara',rx:.5},(g)=>{const ok=(c,x,y,r)=>{const s=new T.Shape();s.moveTo(-.5,-.15);s.lineTo(.1,-.15);s.lineTo(.1,-.35);s.lineTo(.55,0);s.lineTo(.1,.35);s.lineTo(.1,.15);s.lineTo(-.5,.15);s.closePath();const m=ext(s,.25,M(c),g,.06);m.position.set(x,y,0);m.rotation.z=r};
 [[HR.cam,-1,1,0],[HR.sari,0,1,-Math.PI/2],[HR.kir,1,1,Math.PI],[HR.yes,-1,0,Math.PI/2],[HR.mor,0,0,0],[HR.tur,1,0,-Math.PI/2],[HR.mav,-1,-1,0],[HR.pem,0,-1,Math.PI/2],[HR.yes,1,-1,Math.PI]].forEach(([c,x,y,r])=>ok(c,x*1.25,y*1.25,r))}],
blokKaydir:[{renk:KIRMIZI,zemin:'zemin',rx:.6},(g)=>{rbox(4.4,4.4,.3,.15,M('#4a2a10',{roughness:.6}),g,0,0,-.3);const a=M('#d9a35e',{roughness:.45,clearcoat:.4});
 rbox(1.9,.9,.6,.12,M('#e0283c',{roughness:.25}),g,-.6,.1,.1);rbox(.9,1.9,.6,.12,a,g,1.5,.6,.1);rbox(1.9,.9,.6,.12,a,g,0,-1.4,.1);rbox(.9,1.9,.6,.12,a,g,-1.6,1.1,.1);rbox(.9,.9,.6,.12,a,g,.6,1.6,.1);
 const s=new T.Shape();s.moveTo(0,-.3);s.lineTo(.5,0);s.lineTo(0,.3);s.closePath();const o=ext(s,.1,E('#ffcc33',1.5),g,.03);o.position.set(2.5,.1,.1)}],
yapboz:[{renk:MAVI,zemin:'zemin',rx:.5},(g)=>{const parca=(c,x,y,r)=>{const s=new T.Shape();s.moveTo(-.5,-.5);s.lineTo(-.12,-.5);s.absarc(0,-.5,.14,Math.PI,0,true);s.lineTo(.5,-.5);s.lineTo(.5,-.12);s.absarc(.5,0,.14,-Math.PI/2,Math.PI/2,false);s.lineTo(.5,.5);s.lineTo(.12,.5);s.absarc(0,.5,.14,0,Math.PI,true);s.lineTo(-.5,.5);s.lineTo(-.5,.12);s.absarc(-.5,0,.14,Math.PI/2,-Math.PI/2,true);s.closePath();const m=ext(s,.18,M(c,{roughness:.3}),g,.04);m.position.set(x,y,0);m.rotation.z=r||0;return m};
 parca(HR.mav,-.55,.55);parca(HR.sari,.55,.55);parca(HR.yes,-.55,-.55);const p=parca(HR.kir,1.3,-1);p.position.z=.6;p.rotation.set(.3,.3,.5)}],
renkBlok:[{renk:MOR,zemin:'izgara',ry:-.45},(g)=>{const C=[HR.kir,HR.sari,HR.yes,HR.mav,HR.mor,HR.pem];const h=[3,5,2,4,3];h.forEach((n,x)=>{for(let y=0;y<n;y++)rbox(.95,.95,.95,.16,M(C[(x*2+y)%C.length],{roughness:.15}),g,(x-2)*1.02,y*1.02,0)});[0,1,2].forEach(i=>rbox(.95,.95,.95,.16,M(HR.cam),g,-.5+i*1.02,6,0))}],
halkalar:[{renk:TURKUAZ,zemin:'zemin',rx:.5,ry:-.3},(g)=>{rbox(4.6,.3,1.4,.12,M('#2a2f5a',{roughness:.4}),g,0,-1.4,0);[[-1.6,[HR.kir,HR.sari,HR.kir]],[0,[HR.mav,HR.yes,HR.mav,HR.yes]],[1.6,[HR.mor,HR.mor]]].forEach(([x,cs])=>{silindir(g,.08,.08,3,M('#d0d6f0',{metalness:.8}),x,0,0);cs.forEach((c,i)=>{const t=torus(g,.55,.2,M(c,{roughness:.15}),x,-1.05+i*.42,0);t.rotation.x=Math.PI/2})})}],
solitaire:[{renk:YESIL,zemin:'zemin',rx:.4,ry:-.2},(g)=>{const kart=(t,c,x,y,r,z)=>{const k=grp(g,x,y,z);rbox(1.6,2.3,.05,.15,M('#ffffff',{roughness:.3}),k);plane(1.5,2.2,tex((q,w,h)=>{q.fillStyle='#fff';q.fillRect(0,0,w,h);q.fillStyle=c;q.font='900 86px Arial';q.textAlign='left';q.fillText(t[0],16,92);q.font='900 170px Arial';q.textAlign='center';q.fillText(t[1],w/2,h*.7)},256,368),k,0,0,.03);k.rotation.z=r};
 kart('A♠','#111',-1.3,0,.35,0);kart('K♥','#d6203a',-.45,.2,.12,.1);kart('Q♦','#d6203a',.45,.2,-.12,.2);kart('J♣','#111',1.3,0,-.35,.3)}],
memory:[{renk:MOR,zemin:'izgara',rx:.55},(g)=>{const s=['★','●','★','◆','▲','●'];s.forEach((h,i)=>{const x=(i%3-1)*1.35,y=(i<3?.75:-.75);const ac=i===0||i===2||i===4;const k=grp(g,x,y,0);rbox(1.15,1.4,.14,.15,M(ac?'#f4f0ff':'#6a2fd0'),k);if(ac)plane(1,1,yaziTex(h,i===4?'#2f9bff':'#ff9a1a'),k,0,0,.08);else plane(1,1.2,yaziTex('?','#c9a8ff'),k,0,0,.08)})}],
islem:[{renk:MAVI,zemin:'izgara',ry:-.4},(g)=>{[['7','#2f7dff'],['×','#ff8a1c'],['8','#2f7dff'],['=','#ff8a1c']].forEach(([h,c],i)=>karo(g,h,c,'#fff',-2.1+i*1.4,i%2?.1:0,0,1.15,{d:.4}));karo(g,'56','#ffd21f','#7a3d00',0,-1.6,.2,1.6,{d:.45})}],
mathSprint:[{renk:KIRMIZI,zemin:'izgara',ry:-.3},(g)=>{const s=grp(g,-.2,.1,0);const k=silindir(s,1.3,1.3,.35,M('#e8ecf4',{metalness:.7,roughness:.2}),0,0,0);k.rotation.x=Math.PI/2;torus(s,1.3,.12,M('#ff3b4e'),0,0,0);plane(2.2,2.2,tex((q,w,h)=>{q.fillStyle='#0d1440';q.beginPath();q.arc(w/2,h/2,w/2,0,7);q.fill();q.strokeStyle='#fff';q.lineWidth=8;for(let i=0;i<12;i++){const a=i/12*Math.PI*2;q.beginPath();q.moveTo(w/2+Math.cos(a)*w*.42,h/2+Math.sin(a)*h*.42);q.lineTo(w/2+Math.cos(a)*w*.36,h/2+Math.sin(a)*h*.36);q.stroke()}q.strokeStyle='#ff3b4e';q.lineWidth=12;q.beginPath();q.moveTo(w/2,h/2);q.lineTo(w*.78,h*.3);q.stroke();q.fillStyle='#ffd21f';q.font='900 70px Arial';q.textAlign='center';q.fillText('30',w/2,h*.78)}),s,0,0,.19);
 silindir(s,.18,.18,.4,M('#ff3b4e'),0,1.5,0);karo(g,'+','#2ccf5a','#fff',1.6,1.1,.4,.8);karo(g,'÷','#9b4dff','#fff',1.8,-.6,.3,.8)}],
kumblok:[{renk:ALTIN,zemin:'zemin',ry:-.4},(g)=>{const C=['#ffb627','#ff6a2e','#2fb6ff','#ffd95a'];for(let i=0;i<260;i++){const c=Math.floor(Math.random()*4),x=(Math.random()-.5)*4,h=1.6-Math.abs(x)*.5+Math.random()*.3,y=-1+Math.random()*h,z=(Math.random()-.5)*1.2;rbox(.22,.22,.22,.03,M(C[Math.floor((x+2)/1.01)%4],{roughness:.6,clearcoat:.2}),g,x,y,z)}}],
snake:[{renk:YESIL,zemin:'izgara',rx:.6},(g)=>{const p=[];for(let i=0;i<22;i++){const t=i/21;p.push([Math.sin(t*Math.PI*2.2)*1.4-0,1.8-t*3.6])}p.forEach(([x,y],i)=>top(g,.42-i*.008,i%2?'#26e05a':'#7dff6a',x,y,0,{emissive:'#1aff4a',emissiveIntensity:.25}));
 const b=p[0];top(g,.11,'#111',b[0]-.18,b[1]+.12,.38);top(g,.11,'#111',b[0]+.18,b[1]+.12,.38);const el=top(g,.42,'#ff2a3a',1.6,1.5,0);silindir(g,.04,.04,.3,M('#5a3010'),1.6,1.95,0)}],
reflexTap:[{renk:KIRMIZI,zemin:'izgara'},(g)=>{[1.6,1.15,.7].forEach((r,i)=>{const t=torus(g,r,.16,M(i%2?'#ffffff':'#ff3b4e'),0,0,-i*.05)});silindir(g,.4,.4,.2,M('#ff3b4e'),0,0,0).rotation.x=Math.PI/2;
 const s=new T.Shape();[[.3,1.3],[-.5,-.1],[0,-.1],[-.35,-1.3],[.6,.25],[.05,.25]].forEach((q,i)=>i?s.lineTo(q[0],q[1]):s.moveTo(q[0],q[1]));const y=ext(s,.3,E('#ffcc22',1.4),g,.06);y.position.set(.4,.2,.6);y.scale.setScalar(1.3)}],
carJam:[{renk:ALTIN,zemin:'izgara',ry:-.6,rx:.35},(g)=>{const ot=grp(g);rbox(3.6,1.6,1.5,.25,M('#ffc21a'),ot,0,.3,0);for(let i=0;i<4;i++)rbox(.62,.55,.04,.08,M('#3a6cff',{metalness:.6,roughness:.1}),ot,-1.25+i*.8,.55,.76);rbox(.4,.55,1.2,.08,M('#3a6cff',{metalness:.6,roughness:.1}),ot,1.8,.55,0);
 for(const [x,z] of[[-1.1,.7],[1.1,.7],[-1.1,-.7],[1.1,-.7]]){const w=silindir(ot,.32,.32,.25,M('#1b1b1b',{clearcoat:.2}),x,-.55,z);w.rotation.x=Math.PI/2}
 const ar=(c,x,z)=>{const a=grp(g,x,-.3,z);rbox(1.3,.45,.8,.15,M(c),a);rbox(.75,.35,.7,.12,M('#bfe4ff',{metalness:.5,roughness:.1}),a,-.1,.35,0)};ar(HR.kir,-1,1.6);ar(HR.mav,1.3,1.8)}],
colorSort:[{renk:MOR,zemin:'zemin'},(g)=>{const cam=new T.MeshPhysicalMaterial({color:'#ffffff',transmission:.6,transparent:true,opacity:.35,roughness:.05,clearcoat:1});[[HR.kir,HR.mav,HR.kir],[HR.mav,HR.yes,HR.yes],[HR.sari,HR.sari,HR.mor]].forEach((cs,i)=>{const x=(i-1)*1.3;silindir(g,.5,.5,2.6,cam,x,0,0);cs.forEach((c,j)=>top(g,.42,c,x,-.9+j*.85,0))});top(g,.42,HR.mor,1.3,1.8,.2)}],
liquidSort:[{renk:TURKUAZ,zemin:'zemin'},(g)=>{const cam=new T.MeshPhysicalMaterial({color:'#ffffff',transparent:true,opacity:.3,roughness:.05,clearcoat:1});[[HR.kir,HR.mav,HR.yes],[HR.sari,HR.kir],[HR.mav,HR.mav,HR.sari]].forEach((cs,i)=>{const x=(i-1)*1.3;silindir(g,.5,.5,2.8,cam,x,0,0);cs.forEach((c,j)=>silindir(g,.44,.44,.78,M(c,{roughness:.05,transmission:.2}),x,-.95+j*.8,0))})}],
ballSort:[{renk:MAVI,zemin:'zemin',rx:.25},(g)=>{const cam=new T.MeshPhysicalMaterial({color:'#bfe8ff',transparent:true,opacity:.3,roughness:.05,clearcoat:1});[[HR.cam,HR.pem,HR.cam,HR.sari],[HR.pem,HR.sari,HR.pem],[HR.yes,HR.yes,HR.cam,HR.sari]].forEach((cs,i)=>{const x=(i-1)*1.25;silindir(g,.48,.48,3.3,cam,x,0,0);cs.forEach((c,j)=>top(g,.4,c,x,-1.25+j*.8,0))})}],
matchTriple:[{renk:ALTIN,zemin:'zemin',ry:-.3},(g)=>{const ah=M('#8a4a1c',{roughness:.55,clearcoat:.3});rbox(4.4,.2,1.2,.05,ah,g,0,-.2,0);rbox(4.4,.2,1.2,.05,ah,g,0,-1.8,0);
 for(let i=0;i<3;i++){top(g,.4,HR.kir,-1.4+i*1.2,.25,0);const s=grp(g,-1.4+i*1.2,-1.2,0);rbox(.7,1,.6,.1,M(HR.mav),s)}silindir(g,.25,.3,1.1,M(HR.yes),2,.45,0)}],
colorHunt:[{renk:MOR,zemin:'izgara',rx:.55},(g)=>{for(let i=0;i<9;i++){const x=(i%3-1)*1.05,y=(1-Math.floor(i/3))*1.05;rbox(.95,.95,.3,.15,M(i===5?'#ff7ad0':'#ff4dba'),g,x,y,0)}
 const b=grp(g,1.2,-.4,.9);torus(b,.55,.1,M('#d8dcf0',{metalness:.9}),0,0,0);mesh(new T.SphereGeometry(.5,32,16),new T.MeshPhysicalMaterial({color:'#bfe0ff',transparent:true,opacity:.25,roughness:0}),b).scale.z=.2;const sap=silindir(b,.1,.12,1.1,M('#3a2a5a'),.65,-.65,0);sap.rotation.z=Math.PI/4}],
colorMemory:[{renk:MAVI,zemin:'izgara',rx:.55},(g)=>{[[HR.yes,-1,1],[HR.kir,1,1],[HR.sari,-1,-1],[HR.mav,1,-1]].forEach(([c,x,y],i)=>{const m=rbox(1.8,1.8,.4,.35,i===1?E(c,1.1):M(c),g,x,y,i===1?.15:0)});silindir(g,.6,.6,.5,M('#1b1f3a'),0,0,.1).rotation.x=Math.PI/2}],
};
window.cizHepsi=(ids)=>{const o={};for(const id of ids){if(!SAHNE[id])continue;const [tema,kur]=SAHNE[id];try{o[id]=ciz(id,tema,kur)}catch(e){o[id]='ERR '+e.message}}return o};
window.SAHNE_IDS=Object.keys(SAHNE);
})();
