import assert from 'node:assert/strict'
const {Duel}=await import('../'+(process.argv.includes('--starter')?'02_starter_project':'03_reference_solution')+'/src/duel.js')
const play=()=>{let g=new Duel(6559);g.phase='playing';return g}
const follow=(g,n,keys=[])=>{for(let i=0;i<n;i++)g.step(new Set(keys))}
let g=play()
g.input('burst');follow(g,1);assert.equal(g.bursts,0)
g.input('dash');follow(g,15);assert.equal(g.hero.immune,1);follow(g,1);assert.equal(g.hero.immune,0)
console.log('PASS R2 insufficient meter and 15-tick dodge')
g=play()
g.input('jab');follow(g,4);g.input('jab');follow(g,5);g.input('jab');follow(g,9);assert.equal(g.chain,3)
g=play();follow(g,80,['left','up']);assert.equal(g.hero.x,-7);assert.equal(g.hero.z,-1.58)
console.log('PASS R1 bounds and R2 triple jab')
function trace(){
 let run=play(), key=new Set(['cut']), waves=new Set(),bossMoves=new Set(),guarded=0,marks=[]
 for(let i=0;i<3000&&run.phase==='playing';i++){
   waves.add(run.wave)
   if(run.wave===3&&run.power===100&&!run.q.length)run.input('burst')
   let prev=run.hero.hp
   run.step(key)
   if(run.hero.act==='burst'){
     assert.ok(run.hero.immune>0);assert.equal(prev,run.hero.hp);guarded++
   }
   if(run.wave===3&&run.foes[0]?.act==='wind')bossMoves.add(run.foes[0].move)
   if(i%20===0)marks.push([run.wave,run.score,run.hero.hp,run.kills,run.power])
   run.events.length=0
 }
 assert.deepEqual([...waves],[1,2,3]);assert.equal(run.phase,'victory')
 assert.equal(run.kills,8);assert.ok(run.blocks>=1);assert.ok(guarded>=(run.bursts-1)*46&&guarded<=run.bursts*46)
 assert.deepEqual([...bossMoves].sort(),['rush','slam','slash'])
 return {marks,blocks:run.blocks,guarded}
}
const result=trace();assert.deepEqual(trace(),result)
console.log('PASS R2/R3/R4 deterministic victory, boss attacks and immunity',result.blocks,'blocked hits,',result.guarded,'protected ticks')
g=play();follow(g,2000,['cut']);assert.equal(g.phase,'defeat')
console.log('PASS R4 holding heavy alone loses at default seed')

g=play()
for(let i=0;i<300&&!g.parries;i++){
  if(g.foes.some(u=>u.act==='wind'&&u.left===5)){g.input('guard');follow(g,6,['guard'])}
  else g.step()
}
assert.equal(g.parries,1);assert.equal(g.hero.hp,120);assert.equal(g.power,20)
g=play();follow(g,140,['guard']);assert.equal(g.hero.hp,118)
console.log('PASS R2 parry +20, held block costs 2')
g=play()
while(!g.launches&&g.tick<350)follow(g,1,['jab'])
assert.ok(g.launches>0);g.input('jump');follow(g,35,['jab']);assert.ok(g.airHits>0)
console.log('PASS R2 launcher and airborne hit')
g=play()
while(!g.power&&g.tick<300)follow(g,1,['cut'])
assert.equal(g.power,14)
assert.equal(g.events.find(e=>e.kind==='impact').n,20)
console.log('PASS R2 reduced heavy damage 20 and energy gain 14')

// The same step-count probes used to characterize the previous release.
for(const [name,frame] of [['jab',3],['cut',7]]){
  g=play();g.input(name);follow(g,frame-1);assert.ok(!g.events.some(e=>e.kind==='swing'))
  follow(g,1);assert.ok(g.events.some(e=>e.kind==='swing'))
}
for(const cmd of ['dash','guard','jump','left']){
  g=play();g.input('cut');g.step();g.input('jab');g.input(cmd);g.step()
  if(cmd==='jump')assert.ok(g.hero.y>0)
  else if(cmd==='left')assert.equal(g.hero.face,-1)
  else assert.equal(g.hero.act,cmd)
  if(cmd!=='left')assert.equal(g.q.length,0)
}
console.log('PASS R2 swing at 3/7, next-step dodge, guard, jump and reversal')
g=play();g.input('cut');follow(g,1);g.input('jab');follow(g,10)
assert.equal(g.hero.act,'jab')
g=play();g.input('left');g.input('dash');follow(g,3);assert.ok(g.hero.x < -4)
g=play();g.input('jab');follow(g,1);g.input('jab');g.input('jab');g.input('dash');follow(g,24)
assert.equal(g.hero.act,'idle');assert.equal(g.q.length,0)
console.log('PASS R2 cut into jab, directional dash and no stray buffered hits')
g=play();follow(g,2000,['jab']);assert.equal(g.phase,'defeat')
console.log('PASS R4 held chase alone does not beat the boss')
g=play();g.input('jab');follow(g,1,['jab'])
assert.ok(g.hero.x> -3.5);follow(g,65,['jab']);assert.ok(g.score>0)
for(const key of ['jab','cut']){
  g=play();g.input('right');g.input(key);follow(g,120,['right',key])
  assert.ok(g.hero.x<4&&g.score>200)
}
console.log('PASS R1/R2 immediate pursuit, no running through targets during held strikes')

// 260 ms between taps at 60 Hz, alternating 15 and 16 ticks.
for(const dir of ['tap','up','down']){
  g=play()
  const keys=new Set(['right'])
  if(dir!=='tap'){keys.add(dir);keys.add('jab')}
  for(const key of keys)g.input(key)
  for(let i=0;i<(dir==='tap'?64:120);i++){
    if(dir==='tap'&&[0,16,31,47].includes(i))g.input('jab')
    g.step(keys)
    assert.ok(g.foes.every(e=>e.x>g.hero.x),dir+' crossed at tick '+g.tick)
  }
  assert.ok(g.score>0)
  if(dir==='tap'){follow(g,26,['right']);assert.ok(g.hero.x>2)}
  else assert.ok(Math.abs(g.hero.z)>1.5)
}
console.log('PASS R1 four taps, both diagonals, free movement after recovery')
for(let second=0;second<=19;second++){
  g=play();g.input('dash');follow(g,second);g.input('dash')
  const due=Math.max(16,second+1)
  follow(g,due-second)
  assert.equal(g.hero.act,'dash')
  assert.equal(g.hero.left,15)
  assert.equal(g.hero.immune,10)
  assert.equal(g.events.filter(e=>e.kind==='dash').length,2)
  follow(g,10);assert.equal(g.hero.immune,0)
  follow(g,6);assert.equal(g.hero.act,'idle')
}
console.log('PASS R2 same-frame, early, boundary and late double taps with no recovery gap')
