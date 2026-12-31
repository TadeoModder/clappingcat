
const {Game,search}=require('../website/engine.js')
let fail=0
for(const [n,fen] of [['dama','8/8/8/4k3/8/8/8/3QK3 w - -'],['torre','8/8/8/4k3/8/8/8/R3K3 w - -'],['dos torres','8/8/8/4k3/8/8/8/R3K2R w - -'],['dos alfiles','8/8/8/4k3/8/8/8/2B1KB2 w - -']]){
  const g=new Game(fen);let plies=0
  while(plies<100&&g.legal().length&&!g.draw()){g.make(search(g,250).move);plies++}
  const mate=!g.legal().length&&g.check();if(!mate)fail=1
  console.log(n,mate?'mate en '+Math.ceil(plies/2)+' jugadas':'SIN MATE')}
process.exit(fail)
