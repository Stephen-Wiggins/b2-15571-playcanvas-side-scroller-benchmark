import * as pc from 'playcanvas'
// Closed polygonal frusta, each face has its own normal for cel-like faceting.
export function kit(app){
 const meshes=new Map(),materials=new Map()
 function shape(n,ratio){
   const key=n+'/'+ratio
   if(meshes.has(key))return meshes.get(key)
   const pos=[],idx=[]
   function pt(i,y,r){let a=(2*i+1)*Math.PI/n;return [Math.cos(a)*r*.5,y,Math.sin(a)*r*.5]}
   function tri(a,b,c){let j=pos.length/3;pos.push(...a,...b,...c);idx.push(j,j+1,j+2)}
   for(let i=0;i<n;i++){
     let a=pt(i,-.5,1),b=pt(i+1,-.5,1),c=pt(i,.5,ratio),d=pt(i+1,.5,ratio)
     tri(a,c,b);tri(b,c,d);tri([0,-.5,0],a,b);tri([0,.5,0],d,c)
   }
   let m=new pc.Mesh(app.graphicsDevice)
   m.setPositions(pos);m.setNormals(pc.calculateNormals(pos,idx));m.setIndices(idx);m.update()
   m.incRefCount();meshes.set(key,m);return m
 }
 function paint(color){
   if(materials.has(color))return materials.get(color)
   let mat=new pc.StandardMaterial(),flat=color.startsWith('!')
   let c=new pc.Color().fromString('#'+color.replace('!',''))
   mat.useLighting=!flat
   if(flat){mat.diffuse=new pc.Color(0,0,0);mat.emissive=c}
   else{mat.diffuse=c;mat.emissive=c.clone().mulScalar(.2)}
   mat.useSkybox=false;mat.update();materials.set(color,mat);return mat
 }
 function group(parent,name,x=0,y=0,z=0){
   let e=new pc.Entity(name);parent.addChild(e);e.setLocalPosition(x,y,z);return e
 }
 function part(parent,c,x,y,z,w,h,d,n=4,ratio=1,angle=0){
   let e=group(parent,'facet',x,y,z)
   e.addComponent('render',{meshInstances:[new pc.MeshInstance(shape(n,ratio),paint(c),e)]})
   let k=n===4?Math.SQRT2:1
   e.setLocalScale(w*k,h,d*k);e.setLocalEulerAngles(0,0,angle)
   return e
 }
 function bone(parent,c,x,y,X,Y,z,w,d=w,taper=.8,n=7){
   return part(parent,c,(x+X)/2,(y+Y)/2,z,w,Math.hypot(X-x,Y-y),d,n,taper,Math.atan2(x-X,Y-y)*180/Math.PI)
 }
 // All pier facets are fixed relative to one another. Bake their transforms once.
 function combine(root){
   const buckets=new Map(),v=new pc.Vec3(),inverse=root.getWorldTransform().clone().invert()
   for(const r of root.findComponents('render')){
     const {mesh,material}=r.meshInstances[0]
     if(!buckets.has(material))buckets.set(material,[])
     const xyz=[],positions=buckets.get(material)
     const matrix=new pc.Mat4().mul2(inverse,r.entity.getWorldTransform())
     mesh.getPositions(xyz)
     for(let i=0;i<xyz.length;i+=3){
       matrix.transformPoint(v.set(xyz[i],xyz[i+1],xyz[i+2]),v)
       positions.push(v.x,v.y,v.z)
     }
   }
   for(const child of [...root.children])child.destroy()
   for(const [material,pos] of buckets){
     const m=new pc.Mesh(app.graphicsDevice),indices=Array.from({length:pos.length/3},(_,i)=>i)
     m.setPositions(pos);m.setNormals(pc.calculateNormals(pos,indices));m.setIndices(indices);m.update()
     const e=group(root,'Pier batch')
     e.addComponent('render',{meshInstances:[new pc.MeshInstance(m,material,e)]})
   }
 }
 return {part,group,bone,paint,combine}
}
