// Original joint illustrations. Each tile is rasterized once at load, then shared by all rigs.
import * as pc from 'playcanvas'
const ink='#130f23',ivory='#fff6d8',gold='#ffbd54',red='#ff3a2f'
const path=(d,f=ink,s='none',w=2)=>'<path d="'+d+'" fill="'+f+'" stroke="'+s+'" stroke-width="'+w+'" stroke-linejoin="round"/>'
const palette={
 hero:['#077777','#36e6cc','#052b40'],ronin:['#9d2834','#ff6034','#432035'],
 fox:['#763973','#ff87ad','#332043'],guard:['#444761','#eda750','#242132'],oni:['#9a182a','#ff5433','#410e24']
}
const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
function face(t){
 const [c,b,d]=palette[t]
 if(t==='hero')return path('M63 35Q49 18 28 22L7 11 18 30 3 27 17 42 7 43 36 52 20 61 42 71 49 85 80 66 91 34 76 27Z')+
 path('M12 19L39 30 29 31 52 44 22 36 27 33Z M13 44L43 46 32 51Z','#35455a')+
 path('M36 49L52 34 88 44 82 61 88 68 82 70 77 85 61 82 48 70Z','#efa068',ink,3)+
 path('M68 53L85 49 81 63 86 67 79 68 76 76 62 71Z','#ffdab0')+
 path('M62 56L82 60 71 66Z',ivory,ink,1)+path('M58 52L83 58 81 61 73 61 73 65 69 64 68 60Z')+
 path('M34 32L53 17 51 25 69 12 68 20 91 19 85 28 97 26 84 41 89 51 78 44 71 56 70 43 57 68 56 56 44 80 45 69 30 74 36 61 27 65Z')+
 path('M36 36L56 25 52 35 78 22 70 32 84 29 62 40 67 33 49 48 54 39 39 51 49 37Z','#385367')+
 path('M51 51L77 34 68 43 56 49 52 59Z M27 24L41 27 36 31Z',b)+
 path('M38 66L61 69 83 65 79 85 62 94 43 81Z',d,ink,2)+path('M53 71L79 68 66 74 75 78 63 76Z',c)+
 path('M37 30L25 44 31 47 43 33Z',red)+path('M31 41L38 33',gold,gold,1.4)
 if(t==='oni'||t==='guard')return path('M21 51L9 44 19 38Q42 -2 77 24L93 52 82 53 85 80 68 96 45 89 19 91 7 85 23 69Z',d,ink,3)+
 path('M19 40Q39 14 65 22L39 31 33 41 54 36 42 47Z',c)+
 path('M12 55L49 49 42 82 11 84 24 75 12 75 25 65 12 66 24 58Z',ink)+
 repeat(3,i=>path('M17 '+(57+i*10)+'l23 -4 -3 4 -19 4Z',gold))+
 path('M43 50L89 47 83 66 90 76 77 75 81 91 56 89 58 80 44 74Z',t==='oni'?'#d72c2b':'#8c7e76',ink,2.5)+
 path('M44 49L79 60 77 66 62 68 51 62ZM61 78L84 76 76 86Z')+
 path('M55 57L76 61 66 64Z M57 71L65 83 68 73 74 85 76 74 81 72 78 81Z',ivory)+
 path('M44 39L90 34 97 48 62 47 46 54 26 51Z',ink)+path('M34 46L81 38 94 44 63 43Z',gold)+
 path('M49 39Q21 32 22 5L40 22 60 29 81 21 92 3Q93 37 64 44L59 53Z',gold,ink,2)+
 path('M27 15L44 29 58 30 45 34Z M66 30L82 23 72 33Z',ivory)+path('M60 24L69 35 61 44 53 35Z',red,ink)
 return path('M43 23L27 8 9 12 23 17 8 24 36 32Q7 51 24 73L9 88 42 84 58 92 86 76 91 47 77 23Z',d,ink,3)+
 path('M20 48Q39 17 77 29L42 36 39 48 24 61Z',c)+
 path('M34 41L88 31 58 44 39 46Z',b)+
 path('M41 53L30 21 56 44 78 42 94 20 88 53 92 66 73 91 58 79Z',t==='fox'?'#ffe4c7':'#baa997',ink,2.6)+
 path('M42 52L52 54 57 72 73 90 53 79Z M55 47L80 42 86 56 70 51Z',ivory)+
 path('M49 51L73 63 62 66 55 61Z M81 61L88 52 86 61Z M71 75L82 73 76 79Z')+
 path('M47 55L59 68 49 64 64 77 61 71 54 66ZM66 46L72 58 77 45 71 49Z M85 64L92 59 81 72Z',red)
}
export const portrait=t=>'<svg viewBox="3 5 96 92" xmlns="http://www.w3.org/2000/svg">'+face(t)+'</svg>'
function tiles(t){
 const [c,b,d]=palette[t],hero=t==='hero'
 return {
 head:face(t),
 tunic:path('M21 18L53 3 85 22 87 47 73 74 82 95 17 95 28 74 12 51Z',d,ink,3)+
 path('M27 18L62 36 84 23 82 48 66 67 39 59Z',c)+
 path('M23 18L42 13 76 49 63 67 43 40Z',ink)+path('M28 17L41 13 66 47Z',b)+
 path('M38 68L74 20 81 24 54 76Z',ivory,ink,2)+path('M41 72L82 29 61 70Z',c)+
 path('M17 53L38 69 72 50 54 70 75 65 67 78 28 77Z',ink)+
 path('M22 69L78 62 76 81 22 86Z','#613128',ink,2)+path('M51 66H68V81H51ZM27 72L46 69 44 72 27 75Z',gold)+
 path('M54 70H65V77H54Z',ink)+path('M12 18L54 26 90 11 79 29 86 28 53 41 20 29Z',hero?red:b,ink,2)+path('M21 19L55 31 73 25 53 34Z',ivory),
 skirt:path('M19 7L81 5 96 81 55 96 44 50 39 86 4 72Z',d,ink,3)+
 path('M22 16L34 17 13 67 36 32 26 72 9 70ZM53 16L76 15 91 76 71 53 78 77Z',c)+
 path('M18 17L77 12 78 20 20 24Z M13 64L8 71 36 80 35 75Z M56 80L93 69 93 74 56 87Z',gold)+
 repeat(3,i=>path('M'+(51+i*11)+' 38l4 -5 6 4 -4 6Z',b)),
 sleeve:path('M18 19L47 3 75 15 94 61 79 91 25 94 8 71 17 54 5 60Z',d,ink,3)+
 path('M15 26L56 13 80 34 52 26 25 59 30 35 16 53Z M21 65L45 81 74 55 62 83 35 91Z',c)+
 path('M13 21L46 6 63 12 25 23Z',b)+
 repeat(3,i=>path('M'+(13+i*3)+' '+(28+i*11)+'l55 -8 8 8 -54 9Z',i===0?gold:ink,ink,1))+
 path('M39 41L48 30 59 39 50 50Z',gold,ink,2),
 glove:path('M19 6L76 8 86 24 69 68 83 80 65 96 32 96 17 75 27 60 10 25Z',ink)+
 path('M18 16L73 18 65 65 38 64Z',c)+path('M23 18L45 28 36 48Z M55 74L74 78 67 84Z',b)+
 repeat(3,i=>path('M20 '+(22+13*i)+'l54 8 -3 5 -49 -7Z',i===2?gold:ivory,ink,1.6)),
 pants:path('M20 8L72 4 93 56 82 90 32 99 6 68 14 53 2 58Z',d,ink,4)+
 path('M16 26L47 13 71 51 40 32 18 55 31 30ZM15 65L44 84 65 58 58 88 35 93Z',c)+
 path('M14 26L33 16 18 33ZM29 89L43 85 35 91Z',b),
 boot:path('M17 5L67 3 58 63 86 72 99 83 93 94 8 94 15 68Z',ink,ink,2)+
 path('M22 15L53 8 43 64 25 72Z',c)+path('M24 15L39 11 29 47Z M55 73L83 77 88 84 68 83Z',b)+
 repeat(4,i=>path('M16 '+(12+13*i)+'l46 -8 -1 6 -45 10Z',i===0?gold:ivory,ink,2))+path('M10 85L58 90 96 85 94 91 11 92Z',gold),
 sash:path('M99 44Q76 29 55 42T4 13L22 44 4 39Q29 78 48 64L38 80Q72 55 99 65Z',hero?'#bd1025':d,ink,1.6)+
 path('M99 42Q76 29 55 42T4 13Q36 71 59 53T99 52Z',hero?'#ff392d':b)+path('M15 33L45 45 33 44Z M48 49L81 38 74 43Z',gold),
 blade:path('M1 43H21L23 12 26 42Q73 45 99 11L96 47Q74 81 26 64L23 91 21 64H1Z',ink,ink,.75)+
 path('M26 47Q73 54 98 20Q82 72 26 56Z',hero?'#45eada':b)+path('M26 57Q76 66 98 22L95 46Q73 76 26 63Z',ivory)+path('M22 18H24V85H22Z M3 46H7V61H3Z M12 46H14V61H12Z',gold)
 }}
export async function atlas(device){
 const ids={},art=[]
 for(const t in palette)for(const [name,svg] of Object.entries(tiles(t))){
   let i=art.length;ids[t+name]=i
   art.push('<g transform="translate('+i%8*256+' '+Math.floor(i/8)*256+') scale(2.56)">'+svg+'</g>')
 }
 const pic=new Image()
 pic.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="2048">'+art.join('')+'</svg>')
 await pic.decode()
 const texture=new pc.Texture(device,{width:2048,height:2048,format:pc.PIXELFORMAT_SRGBA8,flipY:true,mipmaps:true})
 texture.setSource(pic)
 const material=new pc.StandardMaterial()
 material.diffuse=new pc.Color(0,0,0);material.useLighting=false;material.useSkybox=false
 material.emissive=new pc.Color(1,1,1);material.emissiveMap=texture
 material.opacityMap=texture;material.opacityMapChannel='a';material.alphaTest=.47
 material.cull=pc.CULLFACE_NONE;material.update()
 const flash=material.clone();flash.emissive=new pc.Color(1,.84,.6);flash.emissiveMap=null;flash.update()
 const meshes=new Map()
 function tile(parent,t,key,x,y,z,w,h){
   let id=ids[t+key],mesh=meshes.get(id)
   if(!mesh){
     const l=id%8/8,b=1-(Math.floor(id/8)+1)/8
     mesh=new pc.Mesh(device);mesh.setPositions([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0])
     mesh.setNormals([0,0,1,0,0,1,0,0,1,0,0,1])
     mesh.setUvs(0,[l,b,l+.125,b,l+.125,b+.125,l,b+.125])
     mesh.setIndices([0,1,2,0,2,3]);mesh.update();mesh.incRefCount();meshes.set(id,mesh)
   }
   const e=new pc.Entity(key);parent.addChild(e);e.setLocalPosition(x,y,z);e.setLocalScale(w,h,1)
   e.addComponent('render',{meshInstances:[new pc.MeshInstance(mesh,material,e)]})
   return e
 }
 return {tile,material,flash}
}
