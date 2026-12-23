import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import path from 'node:path'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {tmpdir} from 'node:os'
const dir=fs.mkdtempSync(path.join(tmpdir(),'Workshop-UI-'))
const proc=spawn(path.resolve(process.argv[2]),['serve','--workspace',dir,'--no-open'])
proc.stderr.pipe(process.stderr)
let browser
try {
const url=await Promise.race([once(proc.stdout,'data').then(([v])=>String(v).match(/http:\/\/127\.0\.0\.1:\d+/)?.[0]),once(proc,'exit').then(()=>{throw Error('server error')})])
console.log(url)
browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||(process.platform==='win32'?'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe':'/usr/bin/chromium'),headless:true,args:['--disable-background-networking','--disable-extensions','--disable-sync']})
const page=await browser.newPage({viewport:{width:1366,height:768}})
const errors=[]
page.on('pageerror',e=>{errors.push(e.message);console.log('ERROR',e.message)})
page.on('console',m=>{if(m.type()==='error')console.log(m.text())})
page.setDefaultTimeout(4500)
const q=s=>page.locator(s)
const btn=(a,k)=>q('[data-do="'+a+'"]'+(k?'[data-key="'+k+'"]':''))
const click=(a,k)=>btn(a,k).first().click()
const snap=async file=>{await page.waitForTimeout(300);await page.screenshot({path:path.join(dir,file+'.png')})}
const act=k=>q('[data-act="'+k+'"]').click()
const input=k=>q('[data-bind="'+k+'"]')
const text=t=>q('#settlement').getByText(t,{exact:true}).first().waitFor()
const project=()=>JSON.parse(fs.readFileSync(path.join(dir,'project.json')))
const saved=async()=>{await page.waitForFunction(()=>document.querySelector('#saveState').textContent==='Zapisano lokalnie')}
console.log(dir)
try{
 await page.goto(url)
 await click('page','grid')
 await input('world').selectOption('Księżyc')
 await text('Brak powietrza')
 await snap('building')
 await act('tab:plan')
 await act('rotate:1')
 await q('.blueprint button:disabled').first().waitFor()
 await act('rotate:0')
 await act('save')
 await page.waitForFunction(()=>document.querySelector('[data-bind=key]').options.length===5)
 await click('page','factory')
 const build=async (site,x,menu)=>{
   const cell='cell:'+x+',4'
   if(menu==='A'){await act('pick:'+site);await act(cell)}
   else{await act(cell);await act('pick:'+site)}
   await act('confirm')
   await q('[data-act=confirm]').waitFor({state:'hidden'})
 }
 for(const menu of ['A','B']){
   await act('menu:'+menu)
   await act('mode:play')
   await q('[data-act="mode:play"].active').waitFor()
   assert.equal(await q('[data-act="panel:edit"]').count(),0)
   await build('solar',3,menu)
   await build('plant',5,menu)
   await build('tank',7,menu)
   await text('320')
   await act('cell:5,4')
   await text('Praca · 100%')
   if(menu==='A'){
     await q('#toast').waitFor({state:'hidden',timeout:5500})
     await snap('colony')
     await act('remove')
     await act('confirm')
     await text('500')
     await act('undo')
     await text('320')
     await input('gridFailure').check()
     await text('0')
     await input('gridFailure').uncheck()
     await text('320')
   }
   await act('step')
   await text('90 / 2 kg')
   await act('save')
   await saved()
   if(menu==='A'){
     await act('menu:B')
     await q('[data-act="menu:B"].active').waitFor()
     await text('90 / 2 kg')
   }
   await act('reset')
   await q('.terrain .built').first().waitFor({state:'hidden'})
 }
 const {scenarios}=project()
 assert.equal(scenarios.length,2)
 const normalize=h=>({...h,items:h.items.map(({id,...rest})=>rest)})
 assert.deepEqual(normalize(scenarios[0].current),normalize(scenarios[1].current))
 assert.deepEqual(scenarios[0].initial,scenarios[1].initial)
 assert.deepEqual(scenarios.map(s=>s.menu),['A','B'])
 await act('mode:edit')
 await act('panel:edit')
 await input('scenario').selectOption(scenarios[0].id)
 await text('320')
 await act('panel:region')
 await act('publish')
 await q('[data-act=place]').waitFor()
 await act('region:1')
 await text('Heks 2')
 await act('place')
 await act('confirm')
 await q('.terrain .built').first().waitFor()
 await act('panel:edit')
 await act('dense')
 await page.waitForFunction(()=>document.querySelectorAll('.terrain .built').length===60)
 await snap('dense')
 const t=performance.now()
 await act('step')
 await text('0 / 20 kg')
 console.log('60 installations, step to UI (ms)',Math.round(performance.now()-t))
 assert.deepEqual(errors,[])
 console.log('colony UI OK')
}catch(e){
 await snap('error')
 console.log(await q('#toast').textContent())
 throw e
}
}finally{await browser?.close();proc.kill()}
