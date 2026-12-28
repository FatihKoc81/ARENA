const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(process.env.ARENA_NEW_ROOT||__dirname);
function load(raster){const w={document:{addEventListener(){}},ArenaMiniOyunlar:{},addEventListener(){}};w.window=w;if(raster){vm.runInNewContext(fs.readFileSync(path.join(root,'yapboz-raster312.js'),'utf8'),w);vm.runInNewContext(fs.readFileSync(path.join(root,'yapboz-raster312b.js'),'utf8'),w);}vm.runInNewContext(fs.readFileSync(path.join(root,'yapboz.js'),'utf8'),w);return w.ArenaYapboz;}
const M=load(true);
const legacy=['Gün Batımı','Karlı Dağlar','Gece Şehri','Balon Vadisi','Deniz Feneri','Kuzey Işıkları','Lale Bahçesi','Çöl Kervanı','Zümrüt Göl','Sakura Tapınağı','Altın Çöl','Şelale Ormanı','Mor Lavanta','Kızıl Sonbahar'];
assert.deepEqual(Array.from(M.SAHNE.slice(0,legacy.length),x=>x.ad),legacy);
assert.equal(M.SAHNE.length,70);
assert.equal(M.SAHNE[68].id,'raster-alpine312');assert.match(M.SAHNE[68].src,/^data:image\/webp;base64,/);assert.equal(M.SAHNE[69].id,'raster-fox312');assert.match(M.SAHNE[69].src,/^data:image\/webp;base64,/);
assert.equal(new Set(Array.from(M.SAHNE.slice(8),x=>x.id)).size,62);
assert.equal(Array.from(M.SAHNE.slice(32,68)).filter(x=>x.id.startsWith('paint-')&&typeof x.ciz==='function').length,36);
const tile={25:100,50:80,100:70,250:50,500:45,1000:40};
for(let n of [25,50,100,250,500,1000]) {const [C,R]=M.boyut(n);assert.equal(C*R,n);for(let mem of [2,8]){const [w,h]=M.textureSize(C*tile[n],R*tile[n],mem);assert.ok(w>=C*tile[n]&&h>=R*tile[n]);assert.ok(w*h<=(mem<4?2701000:4101000));}}
assert.deepEqual(Array.from(M.textureSize(1000,1600,2)),[1280,2048]);assert.deepEqual(Array.from(M.textureSize(1000,1600,8)),[1600,2560]);
console.log('PASS 70 scene descriptors and 62 stable unique IDs, raster data, 36 new all original renderers, six layouts and low/normal pixel budget');
