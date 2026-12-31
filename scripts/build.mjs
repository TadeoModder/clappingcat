
// Hace todo en local: TypeScript (sin npx), base de aperturas en Rust y pruebas.
import {stripTypeScriptTypes} from 'node:module'
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {spawnSync} from 'node:child_process'

for(const [from,to] of [['src/local/ws.ts','website/local/ws.js'],['src/db/db.ts','website/db/db.js']]){
  mkdirSync(to.slice(0,to.lastIndexOf('/')),{recursive:true})
  writeFileSync(to,stripTypeScriptTypes(readFileSync(from,'utf8')))
  console.log('compilado',to)
}
function run(cmd,args,optional){
  const r=spawnSync(cmd,args,{stdio:'inherit'})
  if(r.error?.code==='ENOENT'&&optional)return console.log(cmd,'no está instalado: se omite ese paso')
  if(r.status!==0)process.exit(1)
}
run('g++',['-O3','-std=c++17','cpp/test.cpp','-o','cpp/test.bin'],!process.env.CI)
if(existsSync('cpp/test.bin'))run('./cpp/test.bin',[])
run('clang',['--target=wasm32','-O3','-std=c++17','-nostdlib','-fno-builtin','-fno-exceptions','-fno-rtti',
  '-Wl,--no-entry','-Wl,--allow-undefined','-Wl,-z,stack-size=4194304',
  ...['new_game','play','think','depth','score'].map(f=>'-Wl,--export='+f),'cpp/engine.cpp','-o','website/engine.wasm'],!process.env.CI)
if(existsSync('website/engine.wasm')){
  const {instance}=await WebAssembly.instantiate(readFileSync('website/engine.wasm'),{env:{now:()=>performance.now()}})
  instance.exports.new_game()
  if(instance.exports.think(1000)<0)process.exit(1)
  console.log('WebAssembly OK, profundidad',instance.exports.depth())
}
run('cargo',['run','--release','--manifest-path','rust/bookdb/Cargo.toml'],!process.env.CI)
run(process.execPath,['test/perft.cjs'])
run(process.execPath,['test/mates.cjs'])
console.log('Todo listo en website/')
