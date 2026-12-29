import {portrait} from './ink.js'
import './style.css'
import {Duel,zones} from './duel.js'
import {stage} from './stage.js'
import {harbor} from './harbor.js'
const $=id=>document.getElementById(id)
const show=(id,value)=>{const node=$(id);if(node.textContent!==value)node.textContent=value}
$('harbor').innerHTML=harbor()
async function boot(){
const screen=await stage($('scene')),held=new Set()
$('player').innerHTML=portrait('hero')
const seed=Number(new URLSearchParams(location.search).get('seed'))||6559
let g=new Duel(seed),acc=0,frames=0,notice=0,last='',ctx,sound=true,freeze=0,elapsed=0
const devices=new Map()
function releaseAll(){devices.clear();held.clear();g.clearInputs();freeze=0}
const mapping={f:'guard',' ':'jump',a:'left',d:'right',w:'up',s:'down',arrowleft:'left',arrowright:'right',arrowup:'up',arrowdown:'down',j:'jab',k:'dash',shift:'dash',u:'cut',i:'burst',l:'burst'}
function noise(type){
 if(!sound||!ctx)return
 const params={jump:[150,399,.107],parry:[1450,450,.29],guarded:[287,105,.071],impact:[165,39,.108],pain:[113,24,.19],swing:[650,137,.085],charge:[95,780,.34],nova:[330,34,.48],warn:[290,256,.095],rush:[186,43,.25],dash:[360,55,.12],quake:[110,23,.31],wave:[144,370,.23]}[type]
 if(!params)return
 let [a,b,d]=params,o=ctx.createOscillator(),v=ctx.createGain(),t=ctx.currentTime
 o.type=type==='swing'?'sawtooth':'triangle';o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+d)
 v.gain.setValueAtTime(type==='swing'?.035:.17,t);v.gain.exponentialRampToValueAtTime(.001,t+d)
 o.connect(v).connect(ctx.destination);o.start();o.stop(t+d)
}
function unlock(){if(sound&&window.AudioContext){ctx??=new AudioContext();if(ctx.state==='suspended')ctx.resume()}}
function reset(){
 releaseAll();screen.clear();g=new Duel(seed);g.phase='playing';acc=freeze=elapsed=notice=0
 $('pops').replaceChildren();$('banner').textContent='';last='';unlock();hud()
}
function pause(){
 if(!['playing','paused'].includes(g.phase))return
 g.phase=g.phase==='playing'?'paused':'playing';releaseAll();acc=0;hud()
}
function toggle(){sound=!sound;$('audio').textContent=sound?'♫':'×';unlock()}
$('pause').onclick=pause;$('audio').onclick=toggle
const guide=$('guide')
let resumeAfterGuide=false
function openGuide(){
  resumeAfterGuide=g.phase==='playing'
  if(resumeAfterGuide)pause()
  $('back').textContent=resumeAfterGuide?'继续战斗':'返回游戏'
  guide.showModal()
}
function closeGuide(){
  if(!guide.open)return
  guide.close();$('help').blur()
  if(resumeAfterGuide&&g.phase==='paused'&&!document.hidden)pause()
  resumeAfterGuide=false
}
$('help').onclick=openGuide
$('back').onclick=closeGuide
guide.oncancel=e=>{e.preventDefault();closeGuide()}
guide.onclick=e=>{if(e.target===guide)closeGuide()}
const buttons=[...document.querySelectorAll('[data-key]')]
function refresh(){
  held.clear()
  for(const keys of devices.values())for(const k of keys){
    const other={left:'right',right:'left',up:'down',down:'up'}[k]
    if(other)held.delete(other)
    held.add(k)
  }
  for(const b of buttons)b.classList.toggle('on',held.has(b.dataset.key))
}
function press(source,keys){
 if(g.phase==='ready')reset()
 if(g.phase!=='playing')return
 const old=devices.get(source)||[]
 if(keys.join()===old.join())return
 devices.delete(source);devices.set(source,keys)
 refresh();freeze=0
 for(const key of keys)if(!old.includes(key))g.input(key)
}
function release(source){
 if(devices.delete(source))refresh()
}
const physical=e=>e.code?.startsWith('Key')?e.code.slice(3).toLowerCase():e.code==='Space'?' ':e.key.toLowerCase()
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return
 const k=physical(e)
 if(guide.open){
   if(!e.repeat&&['h','escape','p','enter'].includes(k)){e.preventDefault();closeGuide()}
   return
 }
 if(k==='h'){e.preventDefault();if(!e.repeat)openGuide();return}
 if((k==='enter'||k===' ')&&e.target===$('help')&&$('help').matches(':focus-visible'))return
 if(mapping[k]||k==='enter')e.preventDefault()
 if(e.repeat)return
 if(k==='r')return reset()
 if(k==='m')return toggle()
 if(k==='escape'||k==='p')return pause()
 if(k==='enter'){if(g.phase==='paused')pause();else if(g.phase!=='playing')reset();return}
 if(mapping[k])press(e.code||k,[mapping[k]])
})
window.addEventListener('keyup',e=>release(e.code||physical(e)))
window.addEventListener('blur',()=>{if(g.phase==='playing')pause()})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&g.phase==='playing')pause()})
for(let b of buttons){
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);press(e.pointerId,[b.dataset.key])}
 b.onlostpointercapture=b.onpointercancel=b.onpointerup=e=>release(e.pointerId)
 b.oncontextmenu=e=>e.preventDefault()
}
const stick=$('stick')
let pointer=null
function slide(e){
 if(e.pointerId!==pointer)return
 const r=stick.getBoundingClientRect()
 const x=(e.clientX-r.left)/r.width*2-1,z=(e.clientY-r.top)/r.height*2-1
 const len=Math.hypot(x,z),keys=[]
 if(len>.16){
   if(Math.abs(x)/len>.4)keys.push(x>0?'right':'left')
   if(Math.abs(z)/len>.4)keys.push(z>0?'down':'up')
 }
 stick.firstElementChild.style.transform='translate('+x/Math.max(1,len)*73+'%,'+z/Math.max(1,len)*73+'%)'
 press(pointer,keys)
}
stick.onpointerdown=e=>{e.preventDefault();pointer=e.pointerId;stick.setPointerCapture(pointer);slide(e)}
stick.onpointermove=slide
stick.onlostpointercapture=stick.onpointercancel=stick.onpointerup=e=>{
 if(e.pointerId!==pointer)return
 release(pointer);pointer=null;stick.firstElementChild.style.transform=''
}
// Keep a separate lane for each live number, above the enemy nameplates.
function floatHit(node,e){
 const [x,y]=screen.xy(e.x,(e.id>=30?3.42:2.72)+e.y,e.z)
 const active=[...$('pops').children].map(el=>[parseFloat(el.style.left),parseFloat(el.style.top)])
 for(let row=0;row<5;row++)for(const dx of [0,-5.7,5.7,-11.4,11.4,-17.1,17.1]){
   const a=Math.max(3,Math.min(97,x+dx)), b=Math.max(20,y-row*8.6)
   if(active.some(([u,v])=>Math.abs(u-a)<5.4&&Math.abs(v-b)<8.4))continue
   node.style.left=a+'%';node.style.top=b+'%'
   $('pops').append(node)
   node.onanimationend=()=>node.remove()
   return
 }
 $('pops').firstElementChild.remove()
 floatHit(node,e)
}
function event(e){
 noise(e.kind);screen.effect(e)
 if(e.kind==='charge'){
   $('special').innerHTML=portrait('hero')+'<div>秘技　<b>潮　涌</b></div>'
 }
 let msg={lift:'挑空　·　空格追击',aerial:'空中追击',parry:'完美格挡　+20',guarded:'防御',wave:['按住 J 追敌连斩　·　K 穿身','按 U 破甲　·　F 格挡','鬼将来袭　·　红区按 K 闪避'][g.wave-1],low:'能量不足  ·  命中蓄能',charge:'秘技  ·  潮涌',dodge:'极限闪避  +10'}[e.kind]
 if(msg){$('banner').textContent=msg;notice=e.kind==='wave'?105:43}
 if(['impact','pain','guarded'].includes(e.kind)){
   let p=document.createElement('span');p.className='pop';p.textContent='−'+e.n
   if(e.kind==='pain'||e.kind==='guarded')p.style.color='#ff6753'
   floatHit(p,e)
   freeze=e.n>=20?2:1
 }
}
function hud(){
 const p=g.hero
 const scene=String(g.wave+(g.gap&&g.gap<=35?1:0))
 if($('arena').dataset.wave!==scene)$('arena').dataset.wave=scene
 $('harbor').style.transform='translateX('+(-g.route*.47)+'%)'
 const target=g.foes.find(u=>u.type==='guard')||g.foes[0]
 let opponent=target?.type||(g.wave===3?'oni':'ronin')
 if($('enemy').dataset.type!==opponent){
   $('enemy').dataset.type=opponent;$('enemy').innerHTML=portrait(opponent)
 }
 const left=g.foes.reduce((n,u)=>n+u.hp,0),max=[177,324,430][g.wave-1]
 show('opName',['赤面众','铁甲卫',left<=215?'鬼将 · 狂暴':'鬼将'][g.wave-1])
 show('evilHP',(g.wave===3?'鬼将生命 ':'本波总生命 ')+left+' / '+max)
 $('enemybar').style.width=left/max*100+'%'
 show('units','敌阵　'+'◆ '.repeat(g.foes.length)+'◇ '.repeat([3,4,1][g.wave-1]-g.foes.length))
 $('trail').style.width=p.hp/1.2+'%'
 if($('special').childElementCount&&(p.act!=='burst'||p.left<29||g.phase!=='playing'))$('special').replaceChildren()
 show('life','生命 '+p.hp+' / 120');$('hp').style.width=p.hp/1.2+'%'
 show('power',g.power+' / 100');$('ki').style.width=g.power+'%'
 show('wave','WAVE  0'+g.wave+'  /  03');show('location',zones[g.wave-1])
 show('pips','◆'.repeat(g.wave)+'◇'.repeat(3-g.wave))
 show('score',String(g.score).padStart(6,'0'))
 if($('combo').dataset.n!==String(g.combo)){
   $('combo').dataset.n=g.combo
   $('combo').innerHTML=g.combo>1?'<b>'+g.combo+'</b> 连击':''
   $('combo').style.setProperty('--tier',Math.min(4,Math.floor(g.combo/6)))
 }
 if(!notice)show('banner',g.gap?'向前推进  ·  生命 +18':'')
 buttons.forEach(b=>b.classList.toggle('on',held.has(b.dataset.key)))
 buttons.at(-1).classList.toggle('full',g.power===100)
 show('charged',g.power===100?'必杀就绪':'')
 let occupied=[],labels=$('labels')
 while(labels.children.length>g.foes.length)labels.lastChild.remove()
 g.foes.forEach((u,i)=>{
   let tag=labels.children[i]||labels.appendChild(document.createElement('div')),boss=u.type==='oni'
   tag.className=boss?'tag boss':'tag'
   const warning=u.act==='wind'
   const title=warning?'<b>! '+({rush:'冲锋',slam:'震地',slash:'斩击'}[u.move])+'</b>':'<span>♥ '+u.hp+' / '+u.max+'</span>'
   tag.setAttribute('aria-label','敌人生命 '+u.hp+' / '+u.max)
   if(tag.dataset.title!==title){tag.innerHTML=title+'<i></i>';tag.dataset.title=title}
   tag.style.setProperty('--life',u.hp/u.max*100+'%');let [x,y]=screen.xy(u.x,(boss?3.02:u.type==="guard"?2.4:2.14)+(u.y||0),u.z)
   x=Math.min(95,Math.max(5,x))
   while(occupied.some(([a,b])=>Math.abs(a-x)<7.5&&Math.abs(b-y)<4.7))y-=4.8
   occupied.push([x,y]);tag.style.left=x+'%';tag.style.top=y+'%'
 })
 if(last===g.phase)return
 last=g.phase;let panel=$('panel');panel.className=last;panel.replaceChildren()
 $('arena').dataset.mode=last
 if(last==='playing')return
 if(last==='victory'||last==='defeat'){$('pops').replaceChildren();$('banner').textContent='';$('combo').replaceChildren();$('labels').replaceChildren()}
 let [en,cn,info,cta]=last==='ready'?['TIDEFALL','潮斩','长按 J 追斩　·　K 闪避　·　H 键位','出战　Enter']:last==='paused'?['PAUSED','已暂停','J 三段挑空 → 空格追击 → U 落斩<br>H 按键说明　·　P 继续　·　R 重开　·　M 音效','继续战斗']:
 [last==='victory'?'VICTORY':'DEFEAT',last==='victory'?'潮平关破':'折戟渡口','第 '+g.wave+' 阵　击倒 '+g.kills+'　连击 '+g.best+'　潮涌 '+g.bursts+'　得分 '+g.score,'重新挑战  R']
 panel.innerHTML='<small>'+en+'</small><h1>'+cn+'</h1><p>'+info+'</p><button id="go">'+cta+'</button>'
 $('go').onclick=last==='paused'?pause:reset
 if(last==='paused'){
   const guideLink=document.createElement('button')
   guideLink.id='pauseGuide';guideLink.textContent='H　按键说明';guideLink.onclick=openGuide
   panel.append(guideLink)
 }
}
const snapshot=()=>structuredClone({phase:g.phase,seed,wave:g.wave,tick:g.tick,elapsed,frames,hero:g.hero,enemies:g.foes,energy:g.power,score:g.score,kills:g.kills,combo:g.combo,best:g.best,parries:g.parries,launches:g.launches,airHits:g.airHits,bursts:g.bursts,blocks:g.blocks,queue:g.q.length,gap:g.gap,scene:screen.stats()})
Object.defineProperty(window,'__GAME_DEBUG__',{value:Object.freeze({getState:snapshot}),writable:false})
screen.app.on('update',dt=>{
 frames++
 const playing=g.phase==='playing'
 if(playing){
   acc+=Math.min(dt,.126)*60
   while(acc>=1&&g.phase==='playing'){
     acc--;elapsed++;if(notice)notice--
     if(freeze){freeze--;continue}
     g.step(held);g.events.splice(0).forEach(event)
   }
 }
 if(playing||frames===1||g.phase==='ready'){
   screen.render(g,playing?dt*60:0,frames)
   if(playing||frames===1)hud()
 }
})
screen.app.start()

}
boot()
