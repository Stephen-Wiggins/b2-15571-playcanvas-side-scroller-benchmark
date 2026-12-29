export function fighter(K,world,type){
 const {group:G,part:P,ink}=K
 let hero=type==='hero',boss=type==='oni',heavy=type==='guard'||boss
 const root=G(world,type),offset=G(root,'air'),plane=G(offset,'rig'),pelvis=G(plane,'hips'),spine=G(pelvis,'back')
 const T=(p,k,...a)=>ink.tile(p,type,k,...a)
 let size=boss?1.29:type==='guard'?1.04:hero?1:type==='fox'?.83:.91
 const shadow=G(root,'shadow')
 if(hero){P(shadow,'!2ee6c8',0,.01,0,2.05,.014,.78,24);P(shadow,'!a8fff0',0,.016,.3,1.15,.016,.09,8)}
 if(!hero){P(shadow,boss?'!ff5a3c':'!c23b4e',0,.008,0,1.95,.012,.72,24);P(shadow,'!2a1230',0,.013,.26,1.2,.014,.08,8)}
 P(shadow,'!25132d',0,.018,0,1.7,.012,.57,18)
 P(shadow,'!140e21',0,.03,0,1.22,.01,.37,12)
 if(hero)P(shadow,'!64ffdc',0,.04,.28,.86,.02,.055,8)
 plane.setLocalEulerAngles(-19,0,0)
 T(spine,'tunic',0,.345,0,.76,.91)
 T(spine,'skirt',-.064,-.091,.025,.83,.57)
 let head=G(spine,'neck',.05,.74,.015)
 T(head,'head',.02,.25,0,boss?.98:.91,boss?.93:.81)
 let sash=G(spine,'sash',-.21,.66,-.05)
 T(sash,'sash',-.65,0,0,hero?1.48:.96,.64)
 if(hero||boss)T(sash,'sash',-.74,.065,-.005,1.76,.36).setLocalEulerAngles(0,0,-16)
 const legs=[],arms=[]
 for(let s of [-1,1]){
   let hip=G(pelvis,'hip',.137*s,.021,s===1?.015:-.055)
   let knee=G(hip,'knee',0,-.472,.004)
   T(hip,'pants',0,-.227,0,.46,.619)
   T(knee,'boot',.068,-.236,0,.454,.631)
   let arm=G(spine,'arm',-.112*s,.57,.042*s),elbow=G(arm,'wrist',0,-.358,.008*s)
   T(arm,'sleeve',0,-.131,0,heavy?.62:.45,heavy?.58:.49)
   T(elbow,'glove',0,-.198,0,.291,.524)
   legs.push({hip,knee,s});arms.push({arm,elbow,s})
 }
 const blade=G(arms[1].elbow,'blade',0,-.344,-.003)
 let length=boss?2.07:type==='fox'?1.52:1.94
 T(blade,'blade',length*.36,.015,0,length,heavy?.58:.366)
 const surfaces=plane.findComponents('render').map(r=>r.meshInstances[0])
 let flashing=false
 function pose(u,t){
   let h=u.y||0,run=u.moving,wind=u.act==='wind',hurt=u.act==='hurt',dash=u.act==='dash'||u.act==='rush',ult=u.act==='burst',parry=u.act==='guard'
   const breath=Math.sin(t*.077+u.id),stride=run?Math.sin(t*.36):0
   let strike=u.act==='jab'||u.act==='cut'||u.act==='strike'
   const heavyCut=u.act==='cut',up=u.act==='jab'&&u.chain===3||u.chain===2&&u.act==='jab'
   let delta=u.left-(hero?u.contact:14)
   let swing=strike?Math.tanh(delta*(heavyCut?.42:.69)):0
   root.setLocalPosition(u.x,.025,u.z);offset.setLocalPosition(0,h,hero?.118:0)
   plane.setLocalScale(size*u.face*(hurt?1.12:1),size*(hurt?.9:1),size)
   shadow.setLocalScale(size/(1+h*.3),1,size)
   pelvis.setLocalPosition(0,(dash?.51:strike?.791:.908)+breath*.022+Math.abs(stride)*.044,0)
   spine.setLocalEulerAngles(0,0,hurt?24:dash?-39:parry?-8:run?-22:ult?8:strike?-17+13*swing:wind?18:-7)
   head.setLocalEulerAngles(0,0,-breath*3+(dash?32:run?13:hurt?-18:0))
   sash.setLocalEulerAngles(0,0,Math.sin(t*.19)*8+(run||dash?-14:4))
   for(let {hip,knee,s} of legs){
     let front=s===1
     hip.setLocalEulerAngles(0,0,h>.05?front?69:-12:dash?front?81:-27:(front?38:-8)+s*stride*37+(strike?13:0))
     knee.setLocalEulerAngles(0,0,h>.05?-68:dash?front?-12:-42:front?-37-Math.max(0,stride*s)*35:-23-Math.max(0,stride*s)*35)
   }
   for(let {arm,elbow,s} of arms){
     let front=s===1
     let a=front?wind?146:ult?131:strike?86+(up?-1:1)*swing*49:dash?8:parry?52:21+breath*5:-44-stride*16
     let b=front?strike?18:wind?51:ult?13:72:76
     arm.setLocalEulerAngles(0,0,a);elbow.setLocalEulerAngles(0,0,b)
     if(front)blade.setLocalEulerAngles(0,0,(wind?129:parry?80:ult?u.left>28?82:-8:strike?(up?-1:1)*(heavyCut?72:52)*swing+16:dash?-11:12+breath*4)-a-b)
   }
   if(flashing!==(u.flash>5)){flashing=!flashing;surfaces.forEach(m=>m.material=flashing?ink.flash:ink.material)}
 }
 return {root,pose,size}
}
