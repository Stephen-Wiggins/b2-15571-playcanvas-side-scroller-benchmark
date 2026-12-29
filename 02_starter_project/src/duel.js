import {attackBox,within,rushSteps,rushSpeed} from './bounds.js'
// One tick = 1/60 second. Inputs are edge events plus a held direction/action set.
export const zones=['落日渡口','千灯长堤','鬼门关']
const roster=[['ronin','ronin','fox'],['guard','fox','ronin','guard'],['oni']]
const hp={ronin:65,fox:47,guard:106,oni:430}
const moves={jab:[15,2,2.18,9],cut:[27,6,2.58,20],dash:[15,1,0,0],burst:[46,18,18,54]}
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v))
const dist=(a,b)=>Math.hypot(a.x-b.x,(a.z-b.z)*1.6)
export class Duel {
  constructor(seed=6559){
    this.seed=this.rng=seed
    this.phase='ready'; this.tick=0; this.wave=0; this.kills=this.score=this.power=this.bursts=0
    this.combo=this.best=this.chain=this.lastHit=this.lastJab=this.blocks=0
    this.parries=this.launches=this.airHits=0;this.guardHeld=0;this.jumpBuffer=0
    this.hero={y:0,vy:0,chain:0,id:0,type:'hero',x:-3.6,z:0.3,face:1,hp:120,max:120,act:'idle',left:0,immune:0,flash:0}
    this.foes=[]; this.q=[]; this.events=[]; this.route=0; this.gap=0; this.clearInputs(); this.spawn()
  }
  random(){ this.rng=(Math.imul(this.rng,1664525)+1013904223)>>>0; return this.rng/4294967296 }
  spawn(){
    this.wave++
    this.foes=roster[this.wave-1].map((type,i)=>({
      type,y:0,vy:0,id:this.wave*10+i,x:(this.wave===2&&i===2)?-6.75:2+i*1.75,z:[.35,-1.21,1.19,-.35][i],
      hp:hp[type],max:hp[type],face:-1,act:'idle',left:0,cool:18+i*23,flash:0,turn:0
    }))
    this.emit('wave',this.hero)
  }
  emit(kind,u,n=0){this.events.push({kind,y:u.y||0,x:u.x,z:u.z,face:u.face,n,id:u.id})}
  clearInputs(){
    this.q=[];this.jumpBuffer=this.guardHeld=this.guardTap=0
    this.axisTap={};this.priority=null;this.preferred=null;this.spacingUntil=-1
  }
  input(key){
    if(this.phase!=='playing')return
    if(['left','right','up','down'].includes(key)){
      const axis=['left','right'].includes(key)?'x':'z'
      this.axisTap[axis]={key,until:this.tick+2}
      return
    }
    if(this.gap>10)return
    if(key==='burst'&&this.power<100){this.emit('low',this.hero);return}
    if(['guard','jump','dash','burst'].includes(key)){
      // A deliberate escape overrides buffered offense, including held attacks.
      this.q=[];this.guardTap=0
      if(key==='guard')this.guardHeld=0
      // Keep one follow-up through the current dodge, even for a very early double tap.
      const life=key==='dash'&&this.hero.act==='dash'?this.hero.left:12
      const twice=key==='dash'&&this.priority?.key==='dash'&&this.hero.act!=='dash'
      this.priority={key,until:this.tick+life,twice}
      return
    }
    if(!['jab','cut'].includes(key))return
    if(this.hero.act==='dash'&&this.priority?.key==='dash')this.priority=null
    this.preferred=key
    this.guardTap=0
    const item={key,until:this.tick+16}
    if(this.q.length && this.q.at(-1).key!==key&&this.hero.left)this.q=[item]
    else if(this.q.length<2)this.q.push(item)
  }
  startMove(key){
    let p=this.hero
    if(key==='burst'){
      if(this.power<100)return
      this.power=0;this.bursts++;this.emit('charge',p)
    }
    if(key==='jab'){
      this.chain=this.tick-this.lastJab<32?this.chain%3+1:1
      this.lastJab=this.tick;p.chain=this.chain
    }else if(key==='cut')this.chain=0
    p.act=key;p.left=moves[key][0];p.contact=p.left-moves[key][1]
    // TODO R2: protect the entire burst from counterattacks.
    if(key==='dash')p.immune=Math.max(p.immune,p.left)
    this.emit(key,p)
  }
  gravity(u){
    if(u.y>0||u.vy>0){
      u.y=Math.max(0,u.y+u.vy)
      u.vy-=.009
      if(!u.y){u.vy=0;this.emit('land',u)}
    }
  }
  advance(keys){
    const p=this.hero
    if(p.flash)p.flash--
    if(p.immune)p.immune--
    if(p.left&&!--p.left)p.act='idle'
    const axis=(name,lo,hi)=>{
      const tap=this.axisTap[name]
      if(tap&&tap.until>=this.tick)return tap.key===lo?-1:1
      return Number(keys.has(hi))-Number(keys.has(lo))
    }
    const x=axis('x','left','right'),z=axis('z','up','down')
    if(p.act==='guard')p.act='idle'
    if(this.guardTap)this.guardTap--
    if(this.jumpBuffer)this.jumpBuffer--
    if(this.priority?.until<this.tick)this.priority=null
    if(p.dashFresh)p.dashFresh--
    const locked=p.act==='burst'||(p.act==='hurt'&&p.left>6)
    let urgent=this.priority?.key
    if(urgent==='guard'&&p.y>0)urgent=null
    if(urgent==='dash'&&p.act==='dash')urgent=null
    if(urgent&&!locked){
      const chainDash=this.priority?.twice
      this.priority=null
      if(p.act==='dash')p.immune=0
      p.left=0;p.act='idle'
      if(urgent==='jump')this.jumpBuffer=9
      if(urgent==='guard')this.guardTap=8
      if(urgent==='dash'){
        // Movement chains immediately. Subsequent evasions have a vulnerable tail.
        const repeated=p.dashFresh>0
        p.dashFresh=25
        this.spacingUntil=-1
        const len=Math.hypot(x,z)||1
        p.vx=x||z?x/len:p.face;p.vz=z/len
        if(x)p.face=x
        this.startMove('dash')
        if(repeated)p.immune=10
        if(chainDash)this.priority={key:'dash',until:this.tick+moves.dash[0]}
      }
      if(urgent==='burst')this.startMove('burst')
    }
    if(this.jumpBuffer&&!p.y&&!locked&&!p.left){
      this.jumpBuffer=0;p.vy=.182
      const target=this.foes.filter(e=>(e.y>0||e.vy>0)&&dist(e,p)<3.5).sort((a,b)=>dist(a,p)-dist(b,p))[0]
      if(target){p.face=target.x<p.x?-1:1;p.follow=target.id}
      this.emit('jump',p)
    }
    this.gravity(p)
    if(!p.y)p.follow=0
    let attacking=p.act==='jab'||p.act==='cut'
    const nearest=this.foes.reduce((a,b)=>!a||dist(b,p)<dist(a,p)?b:a,null)
    const target=this.foes.find(e=>e.id===p.follow)||nearest
    this.q=this.q.filter(i=>i.until>=this.tick)
    const blocking=(keys.has('guard')||this.guardTap)&&!p.y
    if(!blocking)this.guardHeld=0
    if(blocking&&!locked&&!this.q.length&&p.act!=='dash'){
      this.guardHeld++
      p.left=0;p.act='guard';p.moving=false
      if(x)p.face=x
      else if(target)p.face=target.x<p.x?-1:1
      return
    }
    const held=keys.has(this.preferred)?this.preferred:keys.has('jab')?'jab':keys.has('cut')?'cut':null
    const newSwing=this.q[0]?.key
    if(!locked&&p.act!=='dash'&&x)p.face=x
    // A second press shortens recovery, but a held button never builds a backlog.
    if(newSwing&&((attacking&&p.left<=p.contact-4)||(p.act==='dash'&&p.left<=9))){
      if(p.act==='dash')p.immune=0
      p.left=0;p.act='idle'
    }
    p.moving=false
    if(!p.left){
      const move=this.q.shift()?.key||held
      if(move){
        if(!x&&target)p.face=target.x<p.x?-1:1
        const approach=move==='jab'&&!newSwing&&!x&&!z&&target&&dist(target,p)>2.35
        if(!approach)this.startMove(move)
      }
    }
    attacking=p.act==='jab'||p.act==='cut'
    if(p.act==='dash'){
      p.x+=.216*p.vx;p.z+=.191*p.vz
    }else if(!locked&&p.act!=='hurt'){
      const d=(p.y?.142:attacking?.101:.14)/Math.max(1,Math.hypot(x,z))
      // Space by the active swing, not by how long the physical button stays down.
      // Bridge short gaps between taps. Depth motion remains independent.
      if(attacking)this.spacingUntil=this.tick+5
      const nextZ=clamp(p.z+z*d*.97,-1.58,1.58)
      const spacing=x&&!p.y&&(this.tick<=this.spacingUntil||held)
      const ahead=spacing?this.foes
        .filter(e=>(e.x-p.x)*x>=0&&Math.abs(e.z-nextZ)<1.15)
        .reduce((gap,e)=>Math.min(gap,Math.abs(e.x-p.x)),Infinity):Infinity
      const stride=Math.min(d,Math.max(0,ahead-.94))
      p.x+=x*stride;p.z=nextZ
      p.moving=!!(x*stride||z)&&!p.y
      const chasing=held==='jab'&&(!p.left||p.act==='jab'&&target&&dist(target,p)>2.35)
      if(target&&(attacking||chasing||p.follow)){
        const dx=target.x-p.x,dz=target.z-p.z
        if(!x&&(p.left>=p.contact||chasing||p.follow))p.face=dx<0?-1:1
        if(!z&&Math.abs(dx)<(chasing?20:3.45))p.z+=clamp(dz,-.122,.122)
        if(!x&&!z){
          const speed=p.follow?.21:chasing?.155:attacking&&p.left>=p.contact?.136:.053
          if(Math.abs(dx)>1.28&&(chasing||p.follow||Math.abs(dx)<3.42)){
            p.x+=clamp(dx-Math.sign(dx)*1.28,-speed,speed)
            if(chasing&&!p.y)p.moving=true
          }
        }
      }
    }
    p.x=clamp(p.x,-7,7);p.z=clamp(p.z,-1.58,1.58)
    const m=moves[p.act]
    if(!m||p.left!==m[0]-m[1])return
    const big=p.act==='burst',heavy=p.act==='cut',third=p.act==='jab'&&this.chain===3
    this.emit(big?'nova':'swing',p,heavy?1:this.chain>=2?-1:0)
    for(const e of this.foes){
      const dx=(e.x-p.x)*p.face
      if(!big&&(dx<-.35||dx>m[2]||Math.abs(e.z-p.z)>1.12||Math.abs(e.y-p.y)>(heavy?2.05:1.42)))continue
      const armor=e.type==='oni'||(e.type==='guard'&&!heavy&&!big)
      const airborne=p.y>.2
      const damage=Math.min(e.hp,Math.round((third?15:m[3])*(armor&&e.type==='guard'?.5:1)*(airborne&&!big?1.25:1)))
      if(airborne&&!big){
        this.airHits++
        if(e.y>0&&!armor&&!heavy)e.vy=Math.max(e.vy,.035)
        this.emit('aerial',e)
      }
      if(third&&!armor&&!p.y&&e.hp>damage){
        e.vy=.161;this.launches++;this.emit('lift',e)
      }
      this.combo=this.tick-this.lastHit<85?this.combo+1:1;this.best=Math.max(this.best,this.combo)
      e.hp-=damage;e.flash=7;this.lastHit=this.tick;this.score+=damage*2+this.combo*5
      if(!big)this.power=Math.min(100,this.power+(heavy?14:9))
      if(!armor){
        e.x=clamp(e.x+p.face*(heavy||third?.65:.13),-7,7)
        e.left=third?37:heavy?23:11;e.act='hurt'
      }
      this.emit('impact',e,damage)
      if(e.hp<=0){this.kills++;this.score+=250;this.emit('fall',e)}
    }
    this.foes=this.foes.filter(e=>e.hp>0)
  }
  ai(e){
    this.gravity(e)
    const p=this.hero,dx=p.x-e.x,dz=p.z-e.z, boss=e.type==='oni',fast=e.type==='fox'
    const enraged=boss&&e.hp<=e.max/2
    if(e.flash)e.flash--
    if(e.cool)e.cool--
    e.moving=false
    if(e.left){
      e.left--
      if(e.act==='rush'){
        e.x=clamp(e.x+rushSpeed*e.face,-7,7);this.strike(e,12)
      }
      if(e.left)return
      if(e.act==='wind'){
        if(e.move==='rush'){e.act='rush';e.left=rushSteps;this.emit('rush',e);return}
        let sweep=e.move==='slam'
        this.strike(e,boss?enraged?14:11:e.type==='guard'?8:6)
        this.emit(sweep?'quake':'claw',e)
        e.act='strike';e.left=14;return
      }
      if(e.act==='rush'||e.act==='strike')e.cool=boss?enraged?16:28:44+Math.floor(this.random()*24)
      e.act='idle'
    }
    e.face=dx<0?-1:1
    let next=boss?['rush','slash','slam','slash'][e.turn%4]:'slash'
    const reach=next==='rush'?6.7:next==='slam'?2.85:boss?1.8:1.24
    if(!e.cool&&Math.abs(dx)<reach&&Math.abs(dz)<(next==='slam'?2:.65)){
      e.move=next;e.turn++;e.act='wind';e.hit=false
      e.duration=e.left=boss?(next==='slash'?29:45)-(enraged?9:0):fast?22:34
      this.emit('warn',e);return
    }
    let k=boss?.046:fast?.063:e.type==='guard'?.031:.043
    if(Math.abs(dx)>.99||Math.abs(dz)>.42){
      e.moving=true
      e.x+=Math.abs(dx)>.96?e.face*k:0
      e.z+=clamp(dz,-k*.72,k*.72)
    }
    for(const b of this.foes)if(e!==b&&dist(b,e)<.98){
      e.x+=Math.sign(e.x-b.x)*.023;e.z+=Math.sign(e.z-b.z)*.025
    }
    e.x=clamp(e.x,-7,7);e.z=clamp(e.z,-1.58,1.58)
  }
  strike(e,n){
    const p=this.hero
    if(e.hit||!within(attackBox(e),p))return
    e.hit=true
    if(p.immune){
      if(p.act==='burst')this.blocks++
      if(p.act==='dash'){this.power=Math.min(100,this.power+10);this.emit('dodge',p)}
      return
    }
    if(p.act==='guard'&&(e.x-p.x)*p.face>=-.18){
      if(this.guardHeld<=10){
        this.parries++;this.power=Math.min(100,this.power+20)
        e.cool=64;e.flash=5;e.hit=true;p.immune=24
        this.emit('parry',p);return
      }
      n=Math.ceil(n*.25)
      p.hp=Math.max(0,p.hp-n);p.immune=15;this.emit('guarded',p,n)
      return
    }
    p.hp=Math.max(0,p.hp-n);p.immune=37;p.flash=10;p.left=9;p.act='hurt';this.combo=0
    p.x=clamp(p.x+e.face*.49,-7,7);this.emit('pain',p,n)
  }
  step(keys=new Set()){
    if(this.phase!=='playing')return
    this.tick++
    if(this.tick-this.lastHit>=85)this.combo=0
    if(this.gap){
      this.route+=3.6/42;this.hero.moving=true;this.hero.face=1;this.hero.x+=(-3.6-this.hero.x)*.07
      if(!--this.gap){this.hero.hp=Math.min(120,this.hero.hp+18);this.spawn()}
      return
    }
    this.advance(keys)
    for(let e of this.foes){this.ai(e);if(!this.hero.hp)break}
    if(!this.hero.hp||(!this.foes.length&&this.wave===3)){
      this.phase=this.hero.hp?'victory':'defeat';this.emit(this.phase,this.hero);this.q=[]
    }else if(!this.foes.length&&this.hero.act!=='burst'){
      // TODO R3: release the first gate after the last enemy falls.
      if(this.wave===1)return
      this.hero.act='idle';this.hero.left=0;this.hero.immune=0;this.hero.flash=0;this.hero.y=this.hero.vy=this.jumpBuffer=0;this.clearInputs();this.gap=42
    }
  }
}
