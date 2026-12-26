const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
const root=process.env.ARENA_NEW_ROOT||path.resolve('arena301/integrated');
const source=fs.readFileSync(path.join(root,'tetrix-snake-local-duo.js'),'utf8');
let engine=source.slice(source.indexOf('const TC='),source.indexOf('const SW='));
const returnSig='return {move,rot,drop,swap,soft()';
assert.equal(engine.split(returnSig).length,2);
// Expose a fixture-only injection point into the exact production engine closure.
engine=engine.replace(returnSig,'return {fixture(row,shape,nx,ny){b.splice(0,b.length,...row.map(x=>x.slice()));kind=shape;p=copy(PIECES[shape]);x=nx;y=ny;rotation=0;done=false;lastRotate=false;},move,rot,drop,swap,soft()');
const ctx={Math,Array};vm.createContext(ctx);vm.runInContext(engine+'\nglobalThis.create=tetrix;',ctx);
const a=ctx.create(401),b=ctx.create(401),fresh=()=>Array.from({length:22},()=>Array(12).fill(0));
assert.equal(a.state.cols,12);assert.equal(a.state.visibleRows,20);assert.deepEqual(a.state.board,b.state.board);assert.equal(a.state.kind,b.state.kind);
let board=fresh();board[21].fill(3,0,8);a.fixture(board,0,8,8);a.drop();assert.equal(a.state.lines,1);assert(a.state.score>0);assert(a.state.board.every(r=>r.length===12&&!r.every(Boolean)));assert.equal(b.state.lines,0);assert.equal(b.state.score,0);
board=fresh();board[2].fill(3);a.fixture(board,1,5,0);a.drop();assert(a.state.done);assert(!b.state.done);
const k=b.state.kind;b.swap();assert.equal(b.state.hold,k);assert(b.state.next>=0&&b.state.next<9);const bags=new Set();for(let i=0;i<30;i++){const s=b.state;bags.add(s.kind);b.fixture(fresh(),s.kind,s.x,1);b.drop()}assert.equal(bags.size,9);
console.log('PASS exact dual-player 12x20 engine: 12-wide row clear, independent score/game over, hold/next and all nine piece types');
