// A narrow reflection strip below the pier. Cache the light field and refract it
// with two travelling waves, so highlights follow the posts as the camera pans.
export function makeWater(canvas){
  const {width:w,height:h}=canvas, ctx=canvas.getContext('2d',{alpha:false})
  const image=document.createElement('canvas')
  image.width=w+80;image.height=h
  const light=image.getContext('2d')
  let cache='',last=-1
  const glints=Array.from({length:92},(_,i)=>({x:(i*137.52)%w,y:4+(i*43.18)%88,p:i*1.7}))
  function glow(x,r,color){
    const g=light.createRadialGradient(x,14,0,x,14,r)
    g.addColorStop(0,color);g.addColorStop(1,'transparent')
    light.fillStyle=g;light.fillRect(x-r,0,2*r,h)
  }
  return (top,wave,offset,half,time)=>{
    canvas.style.top=top+'%';canvas.style.height=(100-top+.05)+'%'
    const key=[wave,offset.toFixed(2),half.toFixed(2)].join('/')
    if(key===cache&&time-last>=0&&time-last<2)return
    last=time
    if(key!==cache){
      cache=key
      const colors=[['#37203d','#925169','#34274c','#191932'],['#371b39','#924057','#392248','#191530'],['#221536','#6e3c66','#2d2149','#111531']][wave-1]
      const sky=light.createLinearGradient(0,0,0,h)
      colors.forEach((c,i)=>sky.addColorStop([0,.24,.68,1][i],c))
      light.fillStyle=sky;light.fillRect(0,0,w+80,h)
      glow(530,206,wave===3?'#db749256':'#ffa268a1')
      for(let i=-4;i<6;i++){
        const x=w*.5+40+(3.5*i-offset)*w/(2*half)
        glow(x,65,'#170e27db')
        light.fillStyle='#130d22b3';light.fillRect(x-13,0,26,h)
        glow(x+38,42,'#ff9a41c0');glow(x+38,16,'#ffe19bcc')
      }
    }
    const t=time*.032
    for(let y=0;y<h;y++){
      const n=y/h,dx=(Math.sin(y*.34+t)+.52*Math.sin(y*.91-1.3*t)+.27*Math.sin(y*2.4+t))*(3+15*n)
      const sy=Math.min(h-1,Math.abs(y+Math.sin(y*.52-t)*4))
      ctx.drawImage(image,40+dx,sy,w,1,0,y,w,1)
    }
    for(const a of glints){
      const f=.5+.5*Math.sin(t*1.12+a.p)
      const x=a.x+Math.sin(t*.7+a.p)*7,y=a.y+Math.sin(t+a.p)*1.7
      ctx.fillStyle=a.p%3>1?'#ffd2a4':'#e88884'
      ctx.globalAlpha=f*f*.61
      ctx.beginPath();ctx.moveTo(x-10*f,y)
      ctx.quadraticCurveTo(x,y-2*f,x+14*f,y+.3)
      ctx.quadraticCurveTo(x+3,y+.9*f,x-10*f,y);ctx.fill()
    }
    ctx.globalAlpha=1
  }
}
