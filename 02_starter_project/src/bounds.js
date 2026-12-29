// Simulation units. A rush hits after each step, including the first and last.
export const rushSteps=21, rushSpeed=.29
const limit=(x,r)=>Math.max(-r,Math.min(r,x))
export function attackBox(e,preview=false){
  const slam=e.move==='slam', rush=e.move==='rush'
  const ahead=slam?3.3:rush?1.18:e.type==='oni'?2.3:1.62
  const behind=slam?3.3:.46
  const depth=slam?2.3:rush?1.05:.87
  const drift=preview&&rush?rushSpeed*e.face:0
  const start=limit(e.x+drift,7)-e.face*behind
  const end=limit(e.x+drift*rushSteps,7)+e.face*ahead
  return {left:Math.min(start,end),right:Math.max(start,end),near:e.z+depth,far:e.z-depth,
    height:slam?.4:rush?1.2:1.42}
}
export function warningBox(e){
  const a=attackBox(e,true)
  return {left:limit(a.left,7),right:limit(a.right,7),near:limit(a.near,1.58),far:limit(a.far,1.58)}
}
export function within(box,p){
  return p.x>=box.left&&p.x<=box.right&&p.z>=box.far&&p.z<=box.near&&p.y<=box.height
}
// Soft tracking near a wall, hard framing constraints even during a dash or a super.
export function frame(units,previous,zoom,dt){
  const left=Math.min(...units.map((u,i)=>u.x-(i===0?2.44:1.23)))
  const right=Math.max(...units.map((u,i)=>u.x+(i===0?2.44:1.23)))
  const base=(3.92-zoom)*16/9
  const half=Math.max(base,(right-left)/2, previous.half-(dt*.045))
  const desired=(Math.max(0,right-base+.68)+Math.min(0,left+base-.68))*.77
  const x=previous.x+(desired-previous.x)*(1-Math.exp(-.19*dt))
  return {x:Math.min(left+half,Math.max(right-half,x)),half}
}
