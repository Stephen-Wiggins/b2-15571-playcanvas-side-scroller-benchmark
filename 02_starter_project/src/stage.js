import {frame,warningBox} from './bounds.js'
import {makeWater} from './water.js'
import {atlas} from "./ink.js"
import * as pc from 'playcanvas'
import {kit} from './geometry.js'
import {fighter} from './actor.js'
export async function stage(canvas){
 const app=new pc.Application(canvas,{graphicsDeviceOptions:{alpha:true,antialias:true,powerPreference:'high-performance'}})
 if(/swiftshader|llvmpipe/i.test(app.graphicsDevice.unmaskedRenderer||''))app.graphicsDevice.setResolution(1280,720)
 const K=kit(app),{part:P,group:G,bone:B}=K,world=app.root
 K.ink=await atlas(app.graphicsDevice)
 const cam=G(world,'Harbor lens',0,7.05,18)
 cam.addComponent('camera',{projection:pc.PROJECTION_ORTHOGRAPHIC,orthoHeight:3.92,clearColor:new pc.Color(0,0,0,0),nearClip:.1,farClip:60})
 cam.lookAt(0,1.42,0)
 app.scene.ambientLight=new pc.Color(.68,.57,.73)
 let sun=G(world,'Setting sun')
 sun.addComponent('light',{type:'directional',color:new pc.Color(1,.82,.63),intensity:1.65})
 sun.setEulerAngles(46,-35,13)
 let key=G(world,'Amber key')
 key.addComponent('light',{type:'directional',color:new pc.Color(1,.77,.64),intensity:1.22})
 key.setEulerAngles(52,149,-17)
 const dock=G(world,'Pier')
 let wood='4d2840',ink='23182e',trim='!f79053'
 P(dock,ink,0,-.35,0,30,.48,6.14)
 for(let i=-19;i<35;i++){
   let x=i*.53
   P(dock,['4c3045','533447','533444','573148','512c42'][(i+20)%5],x,-.072,0,.518,.144,5.82)
   if(i%2===0)for(let z of [-2.48,2.48])P(dock,'!381f35',x,.006,z,.074,.019,.072,7)
   P(dock,'!aa5656',x+.248,.004,-.52,.012,.008,3.92)
   for(let j=0;j<3;j++)P(dock,j===0?'!311d37':'!87434b',x+.14*Math.sin(i*51+j*33),.006,Math.cos(i*31+j*55)*1.46,.012,.008,.82+.65*Math.sin(j*2+i),5,.05)
   P(dock,'!d67551',x,-.024,-2.68,.51,.064,.106)
 }
 for(let z of [-2.75,2.75]){
   P(dock,wood,0,.045,z,36,.085,.28)
   P(dock,'!c46644',0,.098,z,36,.015,.024)
 }
 P(dock,'5c3752',0,-.62,3,35,1.3,.28)
 P(dock,'4a3153',0,-1.12,3.02,35,.34,.3)
 for(let i=-3;i<=5;i++){
   let x=i*3.5
   P(dock,ink,x,.33,-2.77,.23,1.51,.245,8)
   P(dock,'b96237',x,1.082,-2.77,.29,.12,.285,8)
   P(dock,ink,x,-.36,3,.39,1.05,.41,8)
   for(let j=0;j<3;j++)P(dock,'bb784d',x,.68+j*.064,-2.77,.268,.05,.268,8)
   let rope=(j)=>.7-.31*Math.sin(j*Math.PI/6)
   for(let j=0;j<6;j++)B(dock,ink,x+j*3.5/6,rope(j),x+(j+1)*3.5/6,rope(j+1),-2.77,.047,.05,1,4)
 }
 function lamp(parent,x,y,z,k){
   let lamp=G(parent,'Paper lantern',x,y,z)
   lamp.setLocalScale(k,k,k)
   P(lamp,'!ec3525',0,0,0,.51,.66,.5,10)
   P(lamp,'!ff9037',0,0,0,.52,.49,.51,10)
   for(let j=-3;j<=3;j++)P(lamp,'!c72a24',0,.091*j,0,.535,.016,.52,10)
   for(let s of [-1,1])P(lamp,ink,0,.34*s,0,.392,.104,.4,8)
   P(lamp,'!ffcf6c',0,0,.267,.23,.223,.013,4,1,45)
   P(lamp,'!851935',0,0,.282,.131,.13,.013,4,1,45)
   P(lamp,trim,0,-.5,0,.093,.24,.08,6,.42)
 }
 for(let x of [-7.3,7.3,0,14.6]){
   if(x===0){lamp(dock,0,1.49,-2.77,.83);continue}
   let dir=x<0?1:-1
   P(dock,ink,x,2.7,-2.81,.36,5.68,.38,9,.79)
   P(dock,'873438',x,2.77,-2.81,.37,3.44,.388,9,.84)
   P(dock,ink,x+dir*.54,4.48,-2.8,2.77,.175,.403,4,1,dir*4)
   B(dock,ink,x,3.47,x+dir*.92,4.53,-2.81,.15,.18,1,4)
   for(let j=0;j<2;j++){
     let xx=x+dir*(1.49-j*.69)
     P(dock,ink,xx,4-j*.22,-2.84,.036,1.19,.035)
     lamp(dock,xx,3.45-j*.71,-2.84,1.12-j*.26)
   }
 }
 // Dock front face: plank seams, worn highlights and waterline reflections
 // so the foreground band is not one flat slab.
 for(let i=-19;i<35;i+=2){
   let x=i*.53
   P(dock,'!2a1830',x+.248,-.34,3.15,.014,.3,.012)
   if(i%3===0)P(dock,'!7a4258',x,-.22-(i%5)*.045,3.15,.34,.018,.012)
   if(i%4===1)P(dock,'!a85a52',x+.1,-.47,3.15,.26,.014,.012)
 }
 // Horizontal beams, post shadows and a waterline reflection band give the
 // foreground wall real structure down to the bottom of the frame.
 for(let y of [-.3,-.66,-1.0])P(dock,'3d2747',0,y,3.16,35,.07,.03)
 // Lit gradient bands: sunset catches the top of the wall, water glow below.
 P(dock,'!8a5570',0,-.14,3.15,35,.16,.02)
 P(dock,'!6e4462',0,-.46,3.15,35,.3,.015)
 P(dock,'!54395e',0,-.84,3.15,35,.34,.015)
 P(dock,'!7a4a63',0,-1.2,3.16,35,.14,.02)
 for(let y of [-.26,-.62])P(dock,'!8a4a58',0,y,3.17,35,.018,.02)
 for(let i=-5;i<=6;i++){
   P(dock,'33203f',i*3.5,-.62,3.16,.42,1.3,.04,8)
   P(dock,'!9a6274',i*3.5+.24,-.62,3.17,.05,1.3,.02)
 }
 // One foreground dressing set per wave, kept at the frame edges so the
 // combat lane stays clear: cargo, war banners, stone lanterns.
 const dressing=[1,2,3].map(w=>{
   const set=G(world,'Wave '+w+' dressing')
   if(w===1)for(let s of [-1,1]){
     // stacked cargo crates + barrel, large enough to read at a glance
     P(set,'6b3d5c',s*5.75,.52,-2.35,1.5,1.04,.95,8)
     P(set,'7d4a66',s*5.75,1.1,-2.35,1.28,.14,.82,8)
     P(set,'59304e',s*4.72,.38,-2.18,.95,.76,.8,8)
     P(set,'!e07850',s*5.75,.52,-1.85,1.52,.1,.04)
     P(set,'!e07850',s*5.75,.52,-1.85,.1,1.06,.04)
     P(set,'8a5560',s*6.68,.46,-2.5,.72,.92,.72,10)
     P(set,'!c46644',s*6.68,.78,-2.5,.76,.07,.76,10)
     P(set,'241430',s*6.55,-.5,2.75,1.7,1.15,.8,8)
   }
   if(w===2)for(let s of [-1,1]){
     // tall war banners with gold crest + spear rack
     P(set,ink,s*6.05,1.7,-2.42,.12,3.4,.12,8)
     P(set,'a3273c',s*5.55,2.25,-2.42,.95,1.85,.05)
     P(set,'7e1c30',s*5.55,1.28,-2.42,.95,.22,.05)
     P(set,'!ffcf6c',s*5.55,2.45,-2.37,.46,.46,.03,4,1,45)
     P(set,'6b3d5c',s*4.85,.42,-2.25,1.15,.84,.8,8)
     for(let j=0;j<4;j++)B(set,'d8dce8',s*4.55+j*.2,.7,s*4.38+j*.2,1.85,-2.25,.045,.045,.5,4)
     P(set,'241430',s*6.55,-.5,2.75,1.7,1.15,.8,8)
   }
   if(w===3)for(let s of [-1,1]){
     // big glowing stone lanterns
     P(set,'443258',s*5.8,.28,-2.4,.95,.56,.95,8)
     P(set,'54406e',s*5.8,.95,-2.4,.48,.85,.48,8)
     P(set,'!ffb356',s*5.8,1.62,-2.4,.58,.5,.58,8)
     P(set,'!ffe2a0',s*5.8,1.62,-2.08,.34,.3,.04)
     P(set,'33244a',s*5.8,2.02,-2.4,1.15,.3,1.15,4)
     P(set,'241430',s*6.55,-.5,2.75,1.7,1.15,.8,8)
   }
   return set
 })
 const water=makeWater(document.getElementById('water'))
 let camera={x:0,half:3.92*16/9}, zone=null
 K.combine(dock)
 const leaves=Array.from({length:27},(_,i)=>P(world,i%3?'!ffb94d':'!ff6840',0,0,0,.095,.037,.036,5,.16))
 const warning=G(world,'Boss telegraph')
 // Only the inset marks move. The boundary is the exact reachable footprint.
 P(warning,'!82182c',0,.018,0,2,.014,2)
 P(warning,'!b83030',0,.026,0,1.94,.01,1.86)
 for(const sign of [-1,1]){
   P(warning,'!ffdb87',sign*.991,.034,0,.018,.01,2)
   P(warning,'!ff7944',0,.034,sign*.972,2,.01,.056)
 }
 const arrows=[-1,1].map(side=>{
   const group=G(warning,'Direction',side*.48,0,0)
   for(const i of [-1,1])for(let j=-3;j<=3;j++)
     P(group,'!ffad59',.12+i*.205-Math.abs(j)*.053,.042,j*.16,.108,.012,.162)
   K.combine(group)
   return group
 })
 const models=new Map(),fx=[]
 let shake=0
 function effect(e){
   let slash=['swing','claw','nova','quake'].includes(e.kind),sparks=['impact','pain','fall','parry','guarded','land','jump'].includes(e.kind)
   if(!slash&&!sparks&&e.kind!=='dash')return
   let root=G(world,e.kind,e.x,(e.y||0)+(slash?1.13:1.27),e.z+.63)
   root.setLocalScale(e.face,1,1)
   const big=e.kind==='nova'||e.kind==='quake',friendly=e.kind==='swing'||e.kind==='nova'
   if(e.kind==='parry'||e.kind==='pain'||e.kind==='impact'&&e.n>=20)shake=5
   if(e.kind==='nova')shake=9
   if(e.kind==='jump'||e.kind==='land')root.setLocalPosition(e.x,.07,e.z+.105)
   if(e.kind==='dash'){
     for(let i=0;i<12;i++)B(root,i%3?'!34efdf':'!fffbd8',-1.5+i%4*.4,i*.15-.95,.5+i*.16,i*.15-.87,0,.02,.045,1.8,4)
   }else if(slash){
     const col=friendly?'!54fff2':'!ff452e'
     for(let i=0;i<14;i++){
       let curve=t=>[Math.cos(t)*(big?1.3:e.n===1?2.46:2.03),Math.sin(t)*(big?.46:e.n===1?1.36:.83)*(e.n===-1?-1:1)]
       let a=(big?Math.PI*2:2.41)/14,t=a*i-1.06
       let [x,y]=curve(t),[xx,yy]=curve(t+a)
       const width=.019+.2*Math.sin((i+.5)/14*Math.PI)
       B(root,col,x,y,xx,yy,0,width,.049,.94,4)
       if(i>1&&i<12)B(root,col,x*.83,y*.93,xx*.83,yy*.93,0,.033,.04,.86,4)
       B(root,'!ffffde',x*.97,y*.94,xx*.97,yy*.94,.04,.056,.04,.8,4)
       if(i>2&&i<11)B(root,friendly?'!1e8f9e':'!8f1e2e',x*1.09,y*1.07,xx*1.09,yy*1.07,-.03,.05,.035,.7,4)
     }
   }else{
     for(let i=0;i<10;i++){let a=i/10*Math.PI*2;B(root,e.kind==='parry'?'!4defff':'!ffd76b',.3*Math.cos(a),.3*Math.sin(a),.52*Math.cos(a),.52*Math.sin(a),-.02,.05,.035,.5,4)}
     for(let i=0;i<18;i++){
     let a=i*2.4,r=.25+(i%5)*.18
     B(root,e.kind==='parry'?'!4defff':i%3?'!ffbf42':'!fffdd8',.14*Math.cos(a),.14*Math.sin(a),r*Math.cos(a),r*Math.sin(a),0,.082,.05,.03,4)
     }
   }
   fx.push({root,dir:e.face,big,time:big?23:12,slash,dust:e.kind==='land'||e.kind==='jump'})
 }
 function clearFx(){fx.splice(0).forEach(f=>f.root.destroy())}
 function clear(){
   camera={x:0,half:3.92*16/9};zone=null;shake=0
   models.forEach(m=>m.root.destroy());models.clear()
   fx.splice(0).forEach(f=>f.root.destroy())
 }
 function render(game,dt,frames){
   if(game.phase!=='playing')shake=0
   if(dt)shake=Math.max(0,shake-dt*.8)
   const units=[game.hero,...game.foes]
   const zoom=game.hero.act==='burst'&&game.phase==='playing'?.32*Math.sin(Math.PI*game.hero.left/46):0
   camera=frame(units,camera,zoom,dt)
   cam.setLocalPosition(camera.x+.009*shake*Math.cos(frames*2.4),7.05+.008*shake*Math.sin(frames*2),18)
   cam.camera.orthoHeight=camera.half*9/16
   dock.setLocalPosition(-game.route,0,0)
   dressing.forEach((set,i)=>set.enabled=game.wave===i+1)
   const mood=[[1,.82,.63,.68,.57,.73],[1,.62,.5,.55,.42,.62],[.72,.66,1,.4,.42,.66]][game.wave-1]
   sun.light.color.set(mood[0],mood[1],mood[2]);app.scene.ambientLight.set(mood[3],mood[4],mood[5])
   const [,waterline]=xy(0,-.45,3.18)
   water(waterline,game.wave,game.route+camera.x,camera.half,game.phase==='ready'?frames:game.tick)
   leaves.forEach((leaf,i)=>{
     const t=game.tick*(.7+(i%5)*.13)+i*229.45
     leaf.setLocalPosition(8.9-(t*.023)%18,5.3-(t*.005)%5.14+.25*Math.cos(t*.053),i%2?-1.95:1.9)
     leaf.setLocalEulerAngles(t*3,t,t*2)
   })
   const boss=game.foes[0]
   warning.enabled=!!(boss?.type==='oni'&&boss.act==='wind'&&game.phase==='playing')
   zone=warning.enabled?warningBox(boss):null
   if(zone){
     const {left,right,near,far}=zone
     warning.setLocalScale((right-left)/2,1,(near-far)/2)
     warning.setLocalPosition((right+left)/2,.008,(near+far)/2)
     arrows.forEach((a,i)=>{
       const side=i?1:-1,dir=boss.move==='slam'?side:boss.face
       a.setLocalScale(dir,1,1)
       a.setLocalPosition(side*.48+dir*.06*Math.sin(game.tick*.26),0,0)
     })
   }
   for(const [id,m] of models)if(!units.some(u=>u.id===id)){m.root.destroy();models.delete(id)}
   for(let u of units){
     if(!models.has(u.id))models.set(u.id,fighter(K,world,u.type))
     models.get(u.id).pose(u,game.phase==='ready'?frames:game.tick)
   }
   if(game.phase==='defeat'||game.phase==='victory')clearFx()
   for(let i=fx.length-1;i>=0;i--){
     let f=fx[i];f.time-=dt
     if(f.time<=0){f.root.destroy();fx.splice(i,1);continue}
     let a=1-f.time/(f.big?23:12),k=f.big?1+7*a:f.slash?1:.29+a
     f.root.setLocalScale(f.dir*k,f.dust?.155:Math.min(1,(1-a)*3),1)
   }
 }
 function xy(x,y,z){
   let pos=cam.camera.worldToScreen(new pc.Vec3(x,y,z))
   return [pos.x/canvas.clientWidth*100,pos.y/canvas.clientHeight*100]
 }
 return {app,render,clear,effect,xy,stats:()=>({camera,zone,fighters:models.size,fx:fx.length,meshes:app.root.findComponents('render').length,backend:app.graphicsDevice.deviceType})}
}
