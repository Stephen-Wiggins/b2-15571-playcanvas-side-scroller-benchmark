import {chromium} from '../03_reference_solution/node_modules/playwright/index.mjs'
import {existsSync} from 'node:fs'
import assert from 'node:assert/strict'
const chrome='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||(existsSync(chrome)?chrome:undefined)})
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(new URL('../Tidefall-06559.html',import.meta.url).href)
 const shot=n=>page.screenshot({path:new URL('../docs/'+n+'.png',import.meta.url).pathname})
 const state=()=>page.evaluate(()=>window.__GAME_DEBUG__.getState())
 const k=page.keyboard
 await page.locator('#go').waitFor()
 for(const [key,x] of [['a',-7],['d',7]]){
   await k.press('r');await k.down(key)
   await page.waitForFunction(x=>window.__GAME_DEBUG__.getState().hero.x===x,x)
   const {scene:{camera},hero}=await state()
   assert.ok(Math.abs(hero.x-camera.x)+2.43<=camera.half)
   await shot('edge-'+key);await k.up(key)
 }
 console.log('PASS both edges in gameplay')
 const burst=page.locator('[data-key=burst]')
 const color=()=>burst.evaluate(e=>getComputedStyle(e).backgroundColor)
 await k.press('r')
 const idle=await color()
 await k.down('u')
 await page.waitForFunction(()=>window.__GAME_DEBUG__.getState().energy===100)
 assert.notEqual(await color(),idle)
 assert.equal(await page.locator('#charged').innerText(),'必杀就绪')
 const tip=await page.locator('#charged').boundingBox()
 const key=await burst.boundingBox()
 assert.ok(tip.x>=0&&tip.x+tip.width<=1280&&tip.y+tip.height<=key.y)
 assert.ok(Math.abs(tip.x+tip.width/2-key.x-key.width/2)<10)
 await shot('charged')
 await k.up('u')
 await k.press('i')
 await page.waitForFunction(()=>window.__GAME_DEBUG__.getState().bursts===1)
 assert.equal(await page.locator('#charged').textContent(),'')
 assert.equal(await color(),idle)
 console.log('PASS charged / spent button and status')
 await k.press('r');await k.down('u')
 await page.waitForFunction(()=>document.querySelectorAll('.pop').length>=2)
 const boxes=await page.locator('.pop').evaluateAll(els=>els.map(e=>e.getBoundingClientRect().toJSON()))
 assert.ok(boxes.length>=2)
 for(const [i,a] of boxes.entries())for(const b of boxes.slice(i+1))
   assert.ok(a.right<=b.left||b.right<=a.left||a.bottom<=b.top||b.bottom<=a.top)
 console.log('PASS concurrent damage numbers separated')
 await page.waitForFunction(()=>window.__GAME_DEBUG__.getState().wave===3,null,{timeout:90000})
 await k.up('u')
 for(const name of ['rush','slash','slam']){
   await page.waitForFunction(n=>{const s=window.__GAME_DEBUG__.getState(),b=s.enemies[0];return b?.move===n&&b.act==='wind'&&s.scene.zone},name)
   await shot('warn-'+name)
 }
 assert.deepEqual(errors,[])
 console.log('PASS boss warnings and no page errors')
}finally{await browser.close()}
