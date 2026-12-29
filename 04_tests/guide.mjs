import {chromium} from '../03_reference_solution/node_modules/playwright/index.mjs'
import {existsSync} from 'node:fs'
import assert from 'node:assert/strict'
const chrome='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||(existsSync(chrome)?chrome:undefined)})
try{
 for(const [name,width,height,touch] of [['desktop',1280,720,false],['small',800,450,false],['touch',844,390,true],['portrait',390,844,true]]){
   const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   await page.goto(new URL('../Tidefall-06559.html',import.meta.url).href)
   await page.locator('#go').waitFor()
   const shot=n=>page.screenshot({path:new URL('../docs/'+n+'.png',import.meta.url).pathname})
   const state=()=>page.evaluate(()=>window.__GAME_DEBUG__.getState())
   const press=k=>page.keyboard.press(k)
   const click=id=>touch?page.locator(id).tap():page.locator(id).click()
   const items=page.locator('.moves kbd')
   assert.deepEqual(await items.allTextContents(),['空格','F','J','U','K','I'])
   for(const el of [...await items.all(),page.locator('#help')]){
     const r=await el.boundingBox()
     assert.ok(r&&r.x>=0&&r.y>=0&&r.x+r.width<=width&&r.y+r.height<=height)
   }
   assert.ok((await page.locator('#evilHP').innerText()).includes('本波总生命'))
   assert.equal(await page.locator('.tag span').count(),3)
   for(const sel of ['#help','#power','#evilHP','.tag i',...(touch?[]:['.pad span'])]){
     const el=page.locator(sel).first()
     assert.ok(await el.isVisible())
     if(sel==='#help')assert.ok(await el.evaluate(e=>parseFloat(getComputedStyle(e).fontSize)>=11))
   }
   if(name==='portrait'){
     const sizes=await page.locator('.moves button').evaluateAll(nodes=>nodes.map(e=>[e.offsetWidth,e.offsetHeight,parseFloat(getComputedStyle(e).fontSize)]))
     for(const [w,h,f] of sizes)assert.ok(w>=50&&h>=48&&f>=12)
     assert.ok(Math.max(...sizes.map(s=>s[0]))-Math.min(...sizes.map(s=>s[0]))<=1)
   }
   await shot('keys-'+name)
   await click('#help')
   assert.ok(await page.locator('#guide').isVisible())
   assert.equal((await state()).phase,'ready')
   await shot('guide-'+name)
   await click('#back')
   await click('#go')
   await page.waitForFunction(()=>window.__GAME_DEBUG__.getState().tick>=3)
   if(touch)await click('#help');else await press('h')
   const paused=await state()
   assert.equal(paused.phase,'paused')
   await page.waitForTimeout(160)
   assert.equal((await state()).tick,paused.tick)
   if(touch)await click('#back');else await press('Escape')
   await page.waitForFunction(()=>window.__GAME_DEBUG__.getState().phase==='playing')
   await press('p');await click('#pauseGuide');await click('#back')
   assert.equal((await state()).phase,'paused')
   assert.deepEqual(errors,[])
   console.log('PASS',name,'key names, HP labels, guide open and resume, manual pause')
   await page.close()
 }
}finally{await browser.close()}
