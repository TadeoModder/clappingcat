// ClappingCat: motor propio (0x88, alfa-beta, tablas de transposición). Sin Stockfish.
const VAL=[0,100,320,335,500,950,0],OFF=[[],[],[-33,-31,-18,-14,14,18,31,33],[-17,-15,15,17],[-16,-1,1,16],[-17,-16,-15,-1,1,15,16,17],[-17,-16,-15,-1,1,15,16,17]]
let seed=1234567;const rnd=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return seed>>>0}
const Z=[0,1].map(()=>Array.from({length:13*128+1+16+128},rnd))
class Game{
  constructor(fen='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -'){
    const [p,s,c,e]=fen.split(' ');this.b=new Array(128).fill(0);let sq=0
    for(const ch of p){if(ch==='/')sq+=8;else if(+ch)sq+=+ch;else{const t=' pnbrqk'.indexOf(ch.toLowerCase());this.b[sq++]=ch<'a'?t:-t}}
    this.side=s==='b'?-1:1;this.castle=[...'KQkq'].reduce((a,x,i)=>a|(c.includes(x)?1<<i:0),0)
    this.ep=e&&e!=='-'?(8-+e[1])*16+e.charCodeAt(0)-97:-1;this.half=0;this.hist=[];this.keys=[]
  }
  key(){if(this.k!=null)return this.k;let a=0,b=0;const add=i=>{a^=Z[0][i];b^=Z[1][i]}
    for(let s=0;s<120;s++){if(s&0x88){s+=7;continue}if(this.b[s])add((this.b[s]+6)*128+s)}
    if(this.side<0)add(1664);add(1665+this.castle);if(this.ep>=0)add(1681+this.ep)
    return this.k=a*1048576+(b>>>12)}
  attacked(sq,by){const b=this.b
    for(const d of by>0?[15,17]:[-15,-17]){const s=sq+d;if(!(s&0x88)&&b[s]===by)return true}
    for(const [t,dirs,slide] of [[2,OFF[2],0],[6,OFF[6],0],[3,OFF[3],1],[4,OFF[4],1]])for(const d of dirs){
      let s=sq+d;while(!(s&0x88)){const p=b[s];if(p){if(p===by*t||(slide&&p===by*5))return true;break}if(!slide)break;s+=d}}
    return false}
  check(side=this.side){return this.attacked(this.b.indexOf(side*6),-side)}
  moves(cap=false){const out=[],b=this.b,me=this.side
    const add=(f,t,flag=0)=>out.push({f,t,flag,p:Math.abs(b[f]),c:flag===1?1:Math.abs(b[t]),pr:0})
    for(let f=0;f<120;f++){if(f&0x88){f+=7;continue}if(b[f]*me<=0)continue;const p=Math.abs(b[f])
      if(p===1){const d=-16*me,last=me>0?0:7,start=me>0?6:1
        const pawn=(t,flag)=>{if((t>>4)===last)for(const pr of [5,4,3,2]){add(f,t,flag);out[out.length-1].pr=pr}else add(f,t,flag)}
        let t=f+d;if(!(t&0x88)&&!b[t]&&(!cap||(t>>4)===last)){pawn(t,0);if((f>>4)===start&&!b[t+d])add(f,t+d,2)}
        for(const x of [d-1,d+1]){t=f+x;if(t&0x88)continue;if(b[t]*me<0)pawn(t,0);else if(t===this.ep)add(f,t,1)}
        continue}
      for(const d of OFF[p]){let t=f+d;while(!(t&0x88)){if(b[t]*me>0)break;if(b[t]||!cap)add(f,t);if(b[t]||p===2||p===6)break;t+=d}}
      if(p===6&&!cap&&f===(me>0?116:4)&&!this.attacked(f,-me)){const bit=me>0?0:2
        if(this.castle&1<<bit&&!b[f+1]&&!b[f+2]&&b[f+3]===me*4&&!this.attacked(f+1,-me))add(f,f+2,3)
        if(this.castle&2<<bit&&!b[f-1]&&!b[f-2]&&!b[f-3]&&b[f-4]===me*4&&!this.attacked(f-1,-me))add(f,f-2,4)}
    }
    return out}
  make(m){const b=this.b,me=this.side;this.keys.push(this.key());this.hist.push([m,this.castle,this.ep,this.half,b[m.t]])
    this.half=m.p===1||m.c?0:this.half+1
    b[m.t]=m.pr?me*m.pr:b[m.f];b[m.f]=0
    if(m.flag===1)b[m.t+16*me]=0
    if(m.flag===3){b[m.t-1]=b[m.t+1];b[m.t+1]=0}
    if(m.flag===4){b[m.t+1]=b[m.t-2];b[m.t-2]=0}
    for(const [s,mask] of [[116,3],[119,1],[112,2],[4,12],[7,4],[0,8]])if(m.f===s||m.t===s)this.castle&=~mask
    this.ep=m.flag===2?m.f-16*me:-1;this.side=-me;this.k=null
    if(this.check(me)){this.undo();return false}return true}
  undo(){const [m,c,e,h,cap]=this.hist.pop(),b=this.b;this.k=this.keys.pop();this.side=-this.side;const me=this.side
    this.castle=c;this.ep=e;this.half=h;b[m.f]=me*m.p;b[m.t]=cap
    if(m.flag===1)b[m.t+16*me]=-me
    if(m.flag===3){b[m.t+1]=b[m.t-1];b[m.t-1]=0}
    if(m.flag===4){b[m.t-2]=b[m.t+1];b[m.t+1]=0}}
  legal(){return this.moves().filter(m=>{if(!this.make(m))return false;this.undo();return true})}
  draw(){const k=this.key();return this.half>=100||this.keys.filter(x=>x===k).length>=2||this.b.every(p=>!p||Math.abs(p)===6)}
}
function evaluate(g){const b=g.b;let s=0,heavy=0;const files=[[],[]],pieces=[],bishops=[0,0]
  for(let q=0;q<120;q++){if(q&0x88){q+=7;continue}const p=b[q];if(!p)continue;const t=Math.abs(p),c=p>0?0:1;pieces.push([q,t,c])
    if(t>1&&t<6)heavy+=VAL[t];if(t===1)files[c].push(q&7);if(t===3)bishops[c]++}
  const end=heavy<2600
  for(const [q,t,c] of pieces){const f=q&7,r=c?q>>4:7-(q>>4),mid=7-Math.abs(f-3.5)-Math.abs(r-3.5);let v=VAL[t]
    if(t===1){v+=r*r*(end?4:1)+(f===3||f===4?r*6:0);if(files[c].filter(x=>x===f).length>1)v-=12
      if(!files[c].includes(f-1)&&!files[c].includes(f+1))v-=12
      if(!pieces.some(([o,ot,oc])=>ot===1&&oc!==c&&Math.abs((o&7)-f)<2&&(c?o>>4>q>>4:o>>4<q>>4)))v+=r*r*(end?5:2)}
    else if(t===6){v+=end?mid*12:-mid*10-r*15
      if(!end)for(const d of [-1,0,1]){const s2=q+(c?16:-16)+d;if(!(s2&0x88)&&b[s2]===(c?-1:1))v+=14}}
    else{v+=mid*(t===2?9:t===3?5:t===5?2:0);if(t===2||t===3){if(r===0)v-=18}
      if(t===4){if(!files[c].includes(f))v+=files[1-c].includes(f)?12:24;if(r===6)v+=20}
      if(t===3||t===4)for(const d of OFF[t]){let s2=q+d;while(!(s2&0x88)&&!b[s2]){v+=2;s2+=d}}}
    if(!end&&t>1&&t<6){const k=b.indexOf(c?6:-6),d=Math.max(Math.abs((k&7)-f),Math.abs((k>>4)-(q>>4)));if(d<4)v+=(4-d)*9}
    s+=c?-v:v}
  s+=(bishops[0]>1?35:0)-(bishops[1]>1?35:0)
  // peones ligados y caballos en puestos avanzados protegidos
  for(const [q,t,c] of pieces){if(t!==1&&t!==2)continue;const back=c?-16:16,r=c?q>>4:7-(q>>4)
    const held=[-1,1].some(d=>!((q+back+d)&0x88)&&b[q+back+d]===(c?-1:1))
    if(held){const v=t===1?6+r*2:r>2&&r<6?22:0;s+=c?-v:v}}
  // Remate: con gran ventaja y el rival casi solo, arrincona su rey y acerca el tuyo
  for(const c of [0,1]){const mine=pieces.filter(p=>p[2]===c),theirs=pieces.filter(p=>p[2]!==c)
    if(theirs.length===1&&mine.some(p=>p[1]>1&&p[1]<6)){const k=theirs[0][0],m=mine.find(p=>p[1]===6)[0]
      const edge=Math.abs((k&7)-3.5)+Math.abs((k>>4)-3.5),dist=Math.abs((k&7)-(m&7))+Math.abs((k>>4)-(m>>4))
      let v=edge*40+(14-dist)*20
      const bs=mine.filter(p=>p[1]===3)
      if(mine.length===3&&bs.length===1&&mine.some(p=>p[1]===2)){const color=(bs[0][0]&7)+(bs[0][0]>>4)&1
        const corners=color?[7,112]:[0,119];v+=(14-Math.min(...corners.map(x=>Math.abs((k&7)-(x&7))+Math.abs((k>>4)-(x>>4)))))*40}
      s+=c?-v:v}}
  return s*g.side+12}
const MATE=100000
const TT=new Map()
function search(g,ms){if(TT.size>1500000)TT.clear();const tt=TT,killers=[],history={};let end=Date.now()+ms,nodes=0,stop=false,best=null,score=0,depth=0,rootBest=null
  const order=(list,hm,ply)=>{for(const m of list)m.o=hm&&m.f===hm.f&&m.t===hm.t&&m.pr===hm.pr?1e9:m.c?1e6+VAL[m.c]*10-VAL[m.p]+m.pr:killers[ply]===m.f*128+m.t?9e5:m.pr?8e5:history[m.f*128+m.t]||0
    return list.sort((a,b)=>b.o-a.o)}
  const quiet=(a,b)=>{const e=evaluate(g);if(e>=b)return e;a=Math.max(a,e)
    for(const m of order(g.moves(true),null,0)){if(e+VAL[m.c]+200<a&&!m.pr)continue;if(VAL[m.c]+50<VAL[m.p]&&!m.pr&&g.attacked(m.t,-g.side))continue;if(!g.make(m))continue;const v=-quiet(-b,-a);g.undo();if(v>=b)return v;a=Math.max(a,v)}
    return a}
  const ab=(d,a,b,ply,canNull)=>{if((++nodes&2047)===0&&Date.now()>end&&depth>0)stop=true;if(stop)return 0
    if(ply&&g.draw())return 0
    const inCheck=g.check();if(inCheck)d++;if(d<=0)return quiet(a,b)
    const k=g.key(),h=tt.get(k)
    if(h&&ply&&h.d>=d&&Math.abs(h.v)<MATE-1000&&(h.f===0||(h.f>0&&h.v>=b)||(h.f<0&&h.v<=a)))return h.v
    if(canNull&&!inCheck&&d>2&&ply&&g.b.some(p=>p*g.side>1&&p*g.side<6)){const ep=g.ep;g.keys.push(k);g.side=-g.side;g.ep=-1;g.k=null
      const v=-ab(d-3-(d>>2),-b,-b+1,ply+1,false);g.side=-g.side;g.ep=ep;g.keys.pop();g.k=k;if(v>=b&&!stop)return b}
    if(!inCheck&&ply&&d<=3&&Math.abs(b)<MATE-1000){const e=evaluate(g);if(e-130*d>=b)return e}
    let top=-2*MATE,bm=null,n=0;const a0=a
    for(const m of order(g.moves(),h&&h.m,ply)){if(!g.make(m))continue;n++;let v
      if(d<=3&&!inCheck&&n>8+d*d*2&&!m.c&&!m.pr&&top>1000-MATE&&!g.check()){g.undo();continue}
      if(n===1)v=-ab(d-1,-b,-a,ply+1,true)
      else{const red=d>2&&n>3&&!m.c&&!m.pr&&!inCheck?Math.min(d-2,Math.floor(.8+Math.log(d)*Math.log(n)/2.4)):0
        v=-ab(d-1-red,-a-1,-a,ply+1,true);if(v>a&&(red||v<b))v=-ab(d-1,-b,-a,ply+1,true)}
      g.undo();if(stop)return 0
      if(v>top){top=v;bm=m;if(!ply)rootBest=m}a=Math.max(a,v)
      if(a>=b){if(!m.c){killers[ply]=m.f*128+m.t;history[m.f*128+m.t]=(history[m.f*128+m.t]||0)+d*d}break}}
    if(!n)return inCheck?-MATE+ply:0
    tt.set(k,{d,v:top,m:bm,f:top>=b?1:top<=a0?-1:0});return top}
  for(let d=1;d<40;d++){let lo=d>4?score-40:-2*MATE,hi=d>4?score+40:2*MATE,v=ab(d,lo,hi,0,false);if(!stop&&(v<=lo||v>=hi))v=ab(d,-2*MATE,2*MATE,0,false);if(stop)break;best=rootBest;score=v;depth=d;if(Math.abs(v)>MATE-100||Date.now()>end)break}
  // Estilo ClappingCat: si un sacrificio es casi tan bueno como la mejor jugada, lo prefiere
  let sacrifice=false
  if(best&&depth>2&&Math.abs(score)<MATE-100){stop=false;end=Date.now()+ms*.2
    for(const m of g.legal()){if(Date.now()>end)break;if(m.p<2||m.p>5)continue
      g.make(m);const takers=g.moves(true).filter(x=>x.t===m.t).map(x=>VAL[x.p]||1000)
      // sacrificio de verdad: si lo capturan, se pierde material
      const loss=takers.length?VAL[m.p]-VAL[m.c]-(g.attacked(m.t,-g.side)?Math.min(...takers):0):0
      let v=-2*MATE;if(loss>100)v=-ab(Math.max(2,depth-2),-score-1,-score+60,1,true)
      g.undo();if(stop)break;if(loss>100&&v>=score-45&&v>-30){best=m;sacrifice=true;break}}}
  return{move:best,score,depth,nodes,sacrifice}}
// Libro de aperturas (origen y destino de cada jugada)
const BOOK=`e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 b2b4 c5b4 c2c3 b4a5 d2d4
e2e4 e7e5 f2f4 e5f4 g1f3 g7g5 f1c4 g5g4 e1g1
e2e4 e7e5 d2d4 e5d4 c2c3 d4c3 f1c4 c3b2 c1b2
e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f8e7 f1e1 b7b5 a4b3 d7d6 c2c3 e8g8
e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 f3g5 d7d5 e4d5 c6a5 c4b5 c7c6 d5c6 b7c6
e2e4 e7e5 g1f3 b8c6 d2d4 e5d4 f3d4 g8f6 b1c3 f8b4
e2e4 e7e5 g1f3 g8f6 f3e5 d7d6 e5f3 f6e4 d2d4 d6d5
e2e4 e7e5 b1c3 g8f6 f2f4 d7d5 f4e5 f6e4
e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6 c1g5 e7e6 f2f4
e2e4 c7c5 g1f3 b8c6 d2d4 c5d4 f3d4 g8f6 b1c3 e7e5 d4b5 d7d6
e2e4 c7c5 d2d4 c5d4 c2c3 d4c3 b1c3 b8c6 g1f3 d7d6 f1c4
e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 g7g6 c1e3 f8g7 f2f3
e2e4 e7e6 d2d4 d7d5 b1c3 f8b4 e4e5 c7c5 a2a3 b4c3 b2c3
e2e4 c7c6 d2d4 d7d5 b1c3 d5e4 c3e4 c8f5 e4g3 f5g6
e2e4 d7d5 e4d5 d8d5 b1c3 d5a5 d2d4 g8f6
e2e4 g8f6 e4e5 f6d5 d2d4 d7d6 g1f3
e2e4 d7d6 d2d4 g8f6 b1c3 g7g6 f2f4 f8g7 g1f3
d2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c1g5 f8e7 e2e3 e8g8
d2d4 d7d5 c2c4 d5c4 g1f3 g8f6 e2e3 e7e6 f1c4 c7c5
d2d4 d7d5 c2c4 c7c6 g1f3 g8f6 b1c3 d5c4 a2a4 c8f5
d2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6 g1f3 e8g8 f1e2 e7e5
d2d4 g8f6 c2c4 e7e6 b1c3 f8b4 e2e3 e8g8
d2d4 g8f6 c2c4 g7g6 b1c3 d7d5 c4d5 f6d5 e2e4 d5c3 b2c3
d2d4 g8f6 c2c4 c7c5 d4d5 b7b5 c4b5 a7a6 b5a6
d2d4 g8f6 c2c4 c7c5 d4d5 e7e6 b1c3 e6d5 c4d5 d7d6
d2d4 g8f6 c2c4 e7e6 g2g3 d7d5 f1g2 f8e7
d2d4 f7f5 g2g3 g8f6 f1g2 g7g6
d2d4 d7d5 c1f4 g8f6 e2e3 c7c5 c2c3 b8c6
c2c4 e7e5 b1c3 g8f6 g1f3 b8c6 g2g3 d7d5
g1f3 d7d5 c2c4 d5d4 e2e3 b8c6`.split('\n').map(l=>l.split(' '))
const sq=s=>'abcdefgh'[s&7]+(8-(s>>4))
function bookMove(g,log){const played=log.map(m=>sq(m.f)+sq(m.t))
  const next=BOOK.filter(l=>l.length>played.length&&played.every((x,i)=>l[i]===x)).map(l=>l[played.length])
  const pick=next[Math.random()*next.length|0]
  return g.legal().find(m=>sq(m.f)+sq(m.t)===pick)}
if(typeof module!=='undefined')module.exports={Game,search,evaluate,BOOK,bookMove}
// En el navegador piensa el motor C++ (WebAssembly); este JavaScript queda de respaldo.
let cpp,pondering
// Mente oculta: en tu turno sigue calculando tus jugadas y sus respuestas (no se dibuja nada)
function ponder(m){if(!cpp.play(m.f,m.t,m.pr))return;let n=0
  // Flecha oculta: adivina tu mejor respuesta y piensa de antemano qué hará después
  pondering=setTimeout(()=>{const x=cpp.think(1500);if(x<0||!cpp.play(x&255,x>>8&255,x>>16))return
    const tick=()=>{cpp.think(500);if(++n<60)pondering=setTimeout(tick,0)};tick()},0)}
if(typeof importScripts==='function')onmessage=async e=>{clearTimeout(pondering);const {moves,ms}=e.data,g=new Game();for(const m of moves)g.make(m)
  const book=bookMove(g,moves);if(book)return postMessage({move:book,book:true})
  try{
    if(!cpp){const bytes=await(await fetch('engine.wasm')).arrayBuffer();cpp=(await WebAssembly.instantiate(bytes,{env:{now:()=>performance.now()}})).instance.exports}
    cpp.new_game();for(const m of moves)if(!cpp.play(m.f,m.t,m.pr))throw Error('desincronizado')
    const x=cpp.think(ms),move=g.legal().find(m=>m.f===(x&255)&&m.t===(x>>8&255)&&m.pr===x>>16)
    if(!move)throw Error('sin jugada')
    postMessage({move,depth:cpp.depth(),score:cpp.score(),cpp:true});ponder(move)
  }catch(err){console.error(err);postMessage(search(g,ms))}}
