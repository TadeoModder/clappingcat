const {Game,search}=require('../website/engine.js'),assert=require('assert')
const perft=(g,d)=>{if(!d)return 1;let n=0;for(const m of g.moves())if(g.make(m)){n+=perft(g,d-1);g.undo()}return n}
assert.equal(perft(new Game(),4),197281)
assert.equal(perft(new Game('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -'),3),97862)
assert.equal(perft(new Game('8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - -'),4),43238)
const mate=search(new Game('6k1/5ppp/8/8/8/8/5PPP/R5K1 w - -'),1000)
assert.equal(mate.move.t,0)
const r=search(new Game(),3000);console.log('OK. profundidad',r.depth,'nodos',r.nodes)
const {BOOK}=require('../website/engine.js')
for(const line of BOOK){const g=new Game();for(const u of line){const m=g.legal().find(m=>['f','t'].map(k=>'abcdefgh'[m[k]&7]+(8-(m[k]>>4))).join('')===u);assert(m,'Jugada ilegal en el libro: '+u+' de '+line.join(' '));g.make(m)}}
console.log('Libro OK:',BOOK.length,'líneas')
