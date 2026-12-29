import assert from 'node:assert/strict'
import {Duel} from '../03_reference_solution/src/duel.js'
import {frame,warningBox,within,attackBox,rushSpeed,rushSteps} from '../03_reference_solution/src/bounds.js'
let tested=0
for(const move of ['slash','rush','slam'])for(const face of [-1,1])for(const x of [-7,-5.11,0,4.66,7])for(const z of [-1.58,.2,1.58]){
  const e={move,face,x,z,type:'oni'},box=warningBox(e)
  const steps=[]
  for(let i=0;i<(move==='rush'?rushSteps:1);i++){
    if(move==='rush')e.x=Math.max(-7,Math.min(7,e.x+face*rushSpeed))
    steps.push(attackBox(e))
  }
  for(let i=-70;i<=70;i++)for(let j=-15;j<=15;j++){
    const p={x:i/10,z:j/10,y:0}
    const hit=steps.some(s=>within(s,p))
    const inside=p.x>=box.left&&p.x<=box.right&&p.z>=box.far&&p.z<=box.near
    if(hit!==inside&&Math.min(Math.abs(p.x-box.left),Math.abs(p.x-box.right))>1e-10)
      assert.fail(JSON.stringify({move,face,x,z,p,box,hit}))
    tested++
  }
}
console.log('PASS reachable warning region, grid samples',tested)
for(const target of [-.34,-.6]){
  const g=new Duel(6559)
  g.phase='playing'
  let checked=false
  for(let i=0;i<1500&&g.phase==='playing';i++){
    const b=g.foes[0],p=g.hero
    if(b?.move!=='slash'||b.act!=='wind'||g.wave!==3){g.step(new Set(g.wave<3?['cut']:[]));continue}
    const d=(p.x-b.x)*b.face,keys=Math.abs(target-d)>.08?[(target-d)*b.face>0?'right':'left']:[]
    const test=b.left===1,before=p.hp,inside=within({...warningBox(b),height:0},p)
    g.step(new Set(keys))
    if(test){
      assert.equal(keys.length,0)
      assert.equal(inside,target===-.34)
      assert.equal(before-g.hero.hp,inside?11:0)
      console.log('PASS rear slash at',d.toFixed(3),'marked',inside,'damage',before-g.hero.hp)
      checked=true;break
    }
  }
  assert.ok(checked)
}
for(const zoom of [0,.32]){
 let cam={x:0,half:3.92*16/9}
 for(let i=-70;i<=70;i++)for(let j=-70;j<=70;j++){
   const units=[{x:i/10},{x:j/10}]
   cam=frame(units,cam,zoom,1)
   assert.ok(Math.abs(units[0].x-cam.x)+2.44<=cam.half+1e-8)
   assert.ok(Math.abs(units[1].x-cam.x)+1.23<=cam.half+1e-8)
 }
}
console.log('PASS wall margins, opposing edges, normal and burst')
