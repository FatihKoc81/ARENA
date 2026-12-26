const fs=require('fs'),vm=require('vm'),assert=require('assert');let raw=[],now=0,store={};const window={document:{hidden:false},navigator:{getGamepads:()=>raw},localStorage:{getItem:k=>store[k],setItem:(k,v)=>{store[k]=v}},location:{origin:'https://local.test'}};window.top=window;window.parent=window;
vm.runInNewContext(fs.readFileSync(process.env.ARENA_NEW_ROOT?require('path').join(process.env.ARENA_NEW_ROOT,'arena-local-gamepads.js'):'arena299/patch/arena-local-gamepads.js','utf8'),{window,Map,Set,Array,Number,String,Math,Object,Date,JSON});
const g=(i,axes=[0,0],btn=[],mapping='standard',id='same HID')=>({connected:true,index:i,id,mapping,axes,buttons:Array.from({length:17},(_,n)=>({pressed:btn.includes(n),value:btn.includes(n)?1:0}))});
const m=window.ArenaLocalPads.create({now:()=>now});const poll=(v,t=100)=>{raw=v;now+=t;return m.poll()};const twice=v=>{poll(v);return poll(v)};
let s=poll([g(0)]);assert.equal(s[0].index,0);assert(!s[1].connected);assert(m.describe().includes('1 gerçek kol'));s=poll([g(0),g(0),g(1)]);assert(m.ready());assert.equal(m.devices().length,2);assert(s[0].index===0&&s[1].index===1);
s=poll([g(0,[-1,0],[0]),g(1,[1,0],[2])]);assert(s[0].left&&s[0].a&&!s[0].x);assert(s[1].right&&s[1].x&&!s[1].a);
s=poll([g(0),null]);assert(!s[1].connected);s=twice([g(0),g(3)]);assert(!s[1].connected); // no auto-reclaim new id
s=poll([g(0),g(3,[0,0],[6])]);assert(!s[1].connected);s=poll([g(0),g(3,[0,0],[6])]);assert(s[1].connected&&!s[1].ready&&!s[1].fire&&s[1].index===3);s=poll([g(0),g(3)]);assert(m.ready());
s=poll([g(0),null]);twice([g(0),g(7)]);poll([g(0),g(7,[0,-1])]);s=poll([g(0),g(7,[0,-1])]);assert(s[1].index===7&&!s[1].ready&&!s[1].up);s=poll([g(0),g(7)]);assert(m.ready());
m.clear();s=poll([g(0,[-1,0]),g(7,[1,0])]);assert(!s.some(d=>d.left||d.right));poll([g(0),g(7)]);window.document.hidden=true;assert(!poll([g(0),g(7)])[0].ready);window.document.hidden=false;assert(poll([g(0),g(7)]).every(d=>d.ready));m.setActive(false);assert(!poll([g(0),g(7)]).some(d=>d.ready));m.setActive(true);assert(poll([g(0),g(7)]).every(d=>d.ready));
// Deliberately non-standard: horizontal axis3, vertical axis2; trigger at rest -1;
// action physical buttons 6,3,9,1,12,7. No standard mapping inferred.
const base=[0,0,0,0,-1],gen=(i,axis=base,btn=[])=>g(i,axis,btn,'','Same generic USB dongle');
m.reset();const neutral=[gen(0),gen(1)];for(let i=0;i<4;i++)poll(neutral);assert(!m.ready());assert(m.describe().includes('Kalibrasyon'));
const actions=[{a:[0,0,-1,0,-1]},{a:[0,0,1,0,-1]},{a:[0,0,0,-1,-1]},{a:[0,0,0,1,-1]},{b:[6]},{b:[3]},{b:[9]},{b:[1]},{b:[12]},{b:[7]}];
for(let i=0;i<actions.length;i++){const x=actions[i],p=[gen(0,x.a||base,x.b||[]),gen(1,x.a||base,x.b||[])];twice(p);assert(!m.ready());for(let k=0;k<3;k++)poll(neutral)}
for(let k=0;k<3;k++)poll(neutral);assert(m.ready(),m.describe());s=poll([gen(0,[0,0,0,-1,-1],[6]),gen(1,[0,0,0,1,-1],[9])]);assert(s[0].left&&s[0].a&&!s[0].x);assert(s[1].right&&s[1].x&&!s[1].a);assert(!s[0].down&&!s[1].up);assert.equal(m.devices().length,2);
m.reset();poll(neutral);assert(m.ready(),'persistent per-player calibration reused');s=poll([gen(0),null]);twice([gen(0),gen(5)]);poll([gen(0),gen(5,base,[3])]);s=poll([gen(0),gen(5,base,[3])]);assert.equal(s[1].index,5);assert(!s[1].ready&&!s[1].b);poll([gen(0),gen(5)]);assert(m.ready());
m.recalibrate();poll([gen(0),gen(5)]);assert(!m.ready());assert(m.hasGeneric());
console.log('PASS distinct actual indices, no duplicate HID, standard+generic calibration, raw B/trigger/analog reconnect debounce, neutral gate, persistent profiles, disconnect, visibility and recalibration.')
