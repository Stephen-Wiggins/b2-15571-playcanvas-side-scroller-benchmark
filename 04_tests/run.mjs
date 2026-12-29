import {createRequire} from 'node:module'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {resolve,join} from 'node:path'
import {writeFile, mkdir} from 'node:fs/promises'
import {existsSync} from 'node:fs'
import assert from 'node:assert/strict'
const root=fileURLToPath(new URL('../',import.meta.url)), starter=process.argv.includes('--starter')
const dir=join(root,starter?'02_starter_project':'03_reference_solution')
const require=createRequire(join(dir,'package.json'))
const {chromium}=require('playwright')
const {preview}=await import(pathToFileURL(require.resolve('vite').replace('index.cjs','dist/node/index.js')))
const local=process.argv.find(a=>a.endsWith('.html'))
let server,browser
let log={target:local?'offline':starter?'starter':'reference',seed:6559,checks:[],errors:[],warnings:[]}
const docs=join(root,'docs')
await mkdir(docs,{recursive:true})
try{
 if(!local)server=await preview({root:dir,preview:{host:'127.0.0.1',port:0},logLevel:'error'})
 const url=local?pathToFileURL(resolve(local)).href:'http://127.0.0.1:'+server.httpServer.address().port+'/'
 const chrome='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH||(existsSync(chrome)?chrome:undefined),args:process.argv.includes('--native')?[]:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl']})
 log.browser=browser.version();log.mode=process.argv.includes('--native')?'default':'SwiftShader'
 const page=await browser.newPage({viewport:{width:1280,height:720}})
 page.on('console',m=>{if(m.type()==='error')log.errors.push(m.text());if(m.type()==='warning')log.warnings.push(m.text().replace(/0x[0-9a-f]+/g,'GPU'))})
 page.on('pageerror',e=>log.errors.push(e.message))
 page.on('request',r=>{if(!/^(file:|data:|blob:|http:\/\/127\.0\.0\.1:)/.test(r.url()))log.errors.push('External request '+r.url())})
 await page.goto(url+'?seed=6559')
 const state=()=>page.evaluate(()=>window.__GAME_DEBUG__.getState())
 const wait=async(condition,timeout=15000)=>{
    await page.waitForFunction('(()=>{const s=window.__GAME_DEBUG__?.getState();return s&&('+condition+')})()',null,{timeout})
    return state()
 }
 const check=(name,ok,details={})=>{console.log(ok?'PASS':'FAIL',name,details);log.checks.push({name,ok:!!ok,...details});assert.ok(ok,name)}
 const shot=async name=>{if(!starter&&!local)await page.screenshot({path:join(docs,name+'.png')})}
 const kb=page.keyboard,press=k=>kb.press(k)
 let s=await wait('s.frames>=4')
 check('R1 3D stage',s.phase==='ready'&&s.scene.backend==='webgl2'&&s.scene.fighters===4&&s.scene.meshes>100,s.scene)
 await shot('01-start')
 await page.locator('#go').click()
 await kb.down('ArrowRight');s=await wait('s.hero.x > -3.15');await kb.up('ArrowRight')
 await kb.down('w');s=await wait('s.hero.z < -.1');await kb.up('w')
 check('R1 movement',s.hero.x>-3.15&&s.hero.z<-.1)
 await page.locator('[data-key="dash"]').click()
 s=await wait('s.hero.act==="dash"')
 check('R2 dash',s.hero.immune>0)
 // Repeat the reviewer's tap cadence independently of render speed.
 await press('r');await kb.down('ArrowRight')
 const origin=(await state()).tick
 for(const offset of [0,16,31,47]){
   if(offset)await wait('s.tick>='+ (origin+offset))
   await press('j')
 }
 s=await wait('s.tick>='+(origin+60));await kb.up('ArrowRight')
 check('R1 tap J advancing',s.score>0&&s.enemies.every(e=>e.x>s.hero.x),{hero:s.hero.x,front:Math.min(...s.enemies.map(e=>e.x))})
 for(const dir of ['w','s']){
   await press('r');await kb.down('ArrowRight');await kb.down(dir);await kb.down('j')
   s=await wait('s.tick>=90')
   await kb.up('j');await kb.up(dir);await kb.up('ArrowRight')
   check('R1 diagonal '+dir,s.score>0&&Math.abs(s.hero.z)>1.4&&s.enemies.every(e=>e.x>s.hero.x),{hero:s.hero.x,front:Math.min(...s.enemies.map(e=>e.x))})
 }
 await press('r');await press('k');await press('k')
 s=await wait('s.hero.x>1.65')
 check('R2 consecutive dodge',s.tick<=36&&s.hero.x>1.65,{tick:s.tick})
 await press('r');await kb.down('f');s=await wait('s.hero.act==="guard"')
 s=await wait('s.hero.hp<120',22000)
 check('R2 held guard',s.hero.hp===118,{loss:120-s.hero.hp});await kb.up('f')
 await press('r');await kb.down('j')
 s=await wait('s.launches>=1&&s.enemies.some(e=>e.y>0)',20000)
 check('R2 launcher',s.enemies.some(e=>e.y>0))
 await press('Space')
 s=await wait('s.hero.y>.4&&s.airHits>0',12000)
 check('R2 air pursuit',s.airHits>0&&s.launches>=1&&s.hero.y>0,{airHits:s.airHits})
 await shot('07-air');await kb.up('j')
 await press('r');await press('j');await press('u')
 s=await wait('s.hero.act==="cut"')
 check('R2 buffered J then U',s.tick>=7&&s.tick<39,{at:s.tick})
 await press('r');await kb.down('u')
 await wait('s.hero.act==="cut"')
 await press('k')
 s=await wait('s.hero.act==="dash"');await kb.up('u')
 check('R2 escape during heavy',s.hero.immune>0&&s.queue===0,{at:s.tick})
 await press('r');await press('ArrowLeft')
 s=await wait('s.hero.face===-1')
 check('R1 short tap',s.hero.x< -3.6)
 await kb.down('ArrowLeft');await kb.down('ArrowRight')
 s=await wait('s.hero.face===1')
 check('R1 direction reversal',s.hero.face===1)
 await kb.up('ArrowRight');await kb.up('ArrowLeft')
 await press('r');await press('f');s=await wait('s.hero.act==="guard"')
 check('R2 tap guard',s.hero.act==='guard')
 await press('p');let t=(await state()).tick;await page.waitForTimeout(300)
 check('R5 pause',(await state()).tick===t)
 await press('p');await wait('s.phase==="playing"')
 await press('r');await kb.down('u')
 s=await wait('s.energy>0&&s.kills<3')
 check('R2 heavy hits',s.score>0&&s.energy>=14,{energy:s.energy})
 await shot('02-combat')
 s=await wait('s.kills>=3',25000)
 if(starter){
   await wait('s.tick>540',45000);s=await state()
   check('R3 wave progression',s.wave>=2,{actual:s.wave,kills:s.kills})
 }
 s=await wait('s.wave===2',16000)
 check('R3 wave 2',s.enemies.length===4&&s.kills===3)
 await shot('03-guard')
 s=await wait('s.wave===3',90000)
 check('R3 boss',s.kills===7&&s.enemies[0].type==='oni'&&s.energy===100)
 await press('i')
 s=await wait('s.hero.act==="burst"')
 check('R2 burst',s.energy===0&&s.hero.immune>0&&s.bursts===1)
 await wait('s.enemies[0]?.act==="wind"&&s.enemies[0].flash===0&&s.enemies[0].hp<374',30000)
 await shot('04-boss')
 for(let i=0;i<6;i++){
   s=await wait('s.energy===100||s.phase!=="playing"',65000)
   if(s.phase!=='playing')break
   const count=s.bursts
   await press('i')
   s=await wait('s.bursts>'+count+'||s.phase!=="playing"')
 }
 await kb.up('u')
 check('R4 victory',s.phase==='victory'&&s.kills===8&&s.enemies.length===0&&s.hero.hp>0&&s.scene.fx===0,{hp:s.hero.hp,bursts:s.bursts,blocks:s.blocks,score:s.score})
 const result=await page.locator('#panel').innerText()
 check('R4 scoreboard',result.includes('VICTORY')&&result.includes('得分 '+s.score)&&result.includes('击倒 8')&&result.includes('潮涌 '+s.bursts))
 await shot('05-win')
 await page.locator('#go').click()
 s=await wait('s.phase==="playing"&&s.tick>3')
 const fresh=s=>s.hero.hp===120&&!s.energy&&!s.kills&&!s.score&&!s.bursts&&!s.queue&&s.scene.fighters===4&&!s.scene.fx&&s.wave===1
 check('R5 restart after win',fresh(s))
 s=await wait('s.phase==="defeat"',100000)
 check('R4 defeat',s.hero.hp===0&&s.kills===0&&s.scene.fx===0&&await page.getByText('DEFEAT').isVisible())
 await shot('06-loss')
 await press('r');s=await wait('s.phase==="playing"&&s.tick>=3')
 check('R5 reset after loss',fresh(s))
 check('R5 console and network',log.errors.length===0,{errors:log.errors})
} catch(err){
 log.failure=String(err);console.error(err);process.exitCode=1
} finally {
 await browser?.close();server?.httpServer.close()
 await writeFile(join(root,'04_tests',log.target+'.json'),JSON.stringify(log,null,2))
}
