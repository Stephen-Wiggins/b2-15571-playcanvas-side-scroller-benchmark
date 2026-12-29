import {chromium} from '../03_reference_solution/node_modules/playwright/index.mjs'
import {existsSync} from 'node:fs'
import assert from 'node:assert/strict'
const chrome='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||(existsSync(chrome)?chrome:undefined)})
try{
 const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:1})
 const session=await page.context().newCDPSession(page)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(new URL('../Tidefall-06559.html',import.meta.url).href)
 const wait=expr=>page.waitForFunction('(()=>{const s=window.__GAME_DEBUG__.getState();return '+expr+'})()',null,{timeout:8000})
 const read=()=>page.evaluate(()=>window.__GAME_DEBUG__.getState())
 await page.locator('#go').tap()
 const point=async(selector,id,dx=.5,dy=.5)=>{
   let r=await page.locator(selector).boundingBox()
   assert.ok(r&&r.x>=0&&r.y>=0&&r.x+r.width<=844&&r.y+r.height<=390)
   return {x:r.x+r.width*dx,y:r.y+r.height*dy,id}
 }
 const stick=await point('#stick',1,.88,.18), jab=await point('[data-key="jab"]',2)
 const touch=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
 await touch('touchStart',stick)
 await wait('s.hero.x> -3.25 && s.hero.z<0')
 await touch('touchStart',stick,jab)
 await wait('s.hero.act==="jab"&&s.hero.z<-.54')
 const first=await read()
 console.log('PASS diagonal + jab',first.hero.x,first.hero.z,first.hero.act)
 const reversed=await point('#stick',1,.12,.55)
 await touch('touchMove',reversed,jab)
 await wait('s.hero.face===-1')
 await page.screenshot({path:new URL('../docs/08-touch.png',import.meta.url).pathname})
 await touch('touchEnd')
 await wait('s.hero.act==="idle"&&!s.hero.moving')
 const end=await read()
 await page.waitForTimeout(150)
 const after=await read()
 assert.ok(Math.abs(end.hero.x-after.hero.x)<.001)
 assert.deepEqual(errors,[])
 console.log('PASS reverse + release, no stuck input, no page errors')
}finally{await browser.close()}
