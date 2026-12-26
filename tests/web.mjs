// Run against the published wwwroot served as a static Pages project.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
const url=new URL(process.argv[2])
const reference=process.argv[3] && JSON.parse(await fs.readFile(process.argv[3],'utf8'))
const dir=await fs.mkdtemp(path.join(tmpdir(),'Workshop-Web-'))
console.log(dir)
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'})
const context=await browser.newContext({viewport:{width:1366,height:768}})
const page=await context.newPage()
const errors=[]
context.on('request',r=>{
 if(r.method()!=='GET'||!r.url().startsWith(url.href))errors.push(r.method()+' '+r.url())
})
context.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,200))})
page.setDefaultTimeout(15000)
const q=s=>page.locator(s)
const click=(a,k)=>q('[data-do="'+a+'"]'+(k?'[data-key="'+k+'"]':'')).first().click()
const ready=()=>q('.hero strong').first().waitFor()
const project=async()=>{
 await click('settings')
 const file=page.waitForEvent('download')
 await click('downloadProject')
 const data=JSON.parse(await fs.readFile(await (await file).path(),'utf8'))
 await click('close')
 return data
}
const load=async data=>{
 await click('settings')
 await click('openProject')
 await q('#projectFile').setInputFiles({name:'project.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))})
 await click('confirmProject')
}
async function checkStudio(){
 const initial=await project()
 const download=async selector=>{
  const event=page.waitForEvent('download')
  await q(selector).click()
  return fs.readFile(await (await event).path())
 }
 const open=async(name,buffer)=>q('#studioFile').setInputFiles({name,buffer,mimeType:'application/octet-stream'})
 await click('engineView','studio')
 await q('#studioAssign').waitFor()
 await q('#studio-preset').selectOption('LRE-06')
 await q('#studio-extension').fill('0.33')
 await q('[data-group=assembly]').click()
 await q('#studio-layout').selectOption('4')
 await q('#studio-count').fill('3')
 await q('#studio-compact').check()
 const recipe=JSON.parse(await download('#studioSave'))
 assert.equal(recipe.extension,.33)
 assert.equal(recipe.compact,true)
 const glb=await download('#studioGlb')
 assert.equal(glb.readUInt32LE(0),0x46546c67)
 const doc=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)))
 assert.deepEqual(doc.extras.visual,recipe)
 assert.equal(doc.nodes.filter(n=>n.name.startsWith('Exit_')).length,3)
 await q('#studioReset').click()
 await open('recipe.glb',glb)
 await q('#studio-count').waitFor()
 assert.equal(await q('#studio-count').inputValue(),'3')
 await open('bad.json',Buffer.from('{"id":"LRE-06","nozzle":12}'))
 await q('#toast.error').waitFor()
 assert.deepEqual((await project()).draft.visual,recipe)
 await q('#studioDetach').click()
 await open('recipe.json',Buffer.from(JSON.stringify(recipe)))
 await q('#studioDetach').waitFor()
 await click('release')
 await click('applyMeta')
 await q('#modal').waitFor({state:'hidden'})
 await ready()
 await click('test')
 await q('#testLabel').filter({hasText:'zapisano'}).waitFor()
 const data=await project()
 assert.deepEqual(data.draft.design,initial.draft.design)
 assert.deepEqual(data.draft.visual,recipe)
 assert.deepEqual(data.library.at(-1).spec.visual,recipe)
 assert.deepEqual(data.trials.at(-1).spec.visual,recipe)
 await page.reload()
 await ready()
 assert.equal(await q('#studio-extension').inputValue(),'0.33')
 await q('#studioDetach').click()
 await click('page','book')
 await click('lib','own')
 await q('#query').fill('LRE-06')
 await click('open')
 await click('replace')
 await ready()
 assert.deepEqual((await project()).draft.visual,recipe)
 await click('engineView','classic')
 await ready()
 assert.match(await q('.hero strong').innerText(),/255,27/)
 console.log('PASS Studio 3D · GLB, JSON, validation, revision, trial, offline reload')
}
// Compare the web worker to an independent build of SpaceProgramManager/Sim.
async function checkEngines(expected){
 const actual=await page.evaluate(async()=>{
  const {request}=await import('./browser.js')
  const {value:{presets}}=await request('catalog')
  const runs={}
  for(const spec of presets){
   const {value}=await request('evaluate',{spec})
   if(!value.valid)throw Error(spec.preset)
   const {performance,samples,outcome,eventTimeS}=value
   runs[spec.preset]={performance,samples,outcome,eventTimeS}
  }
  return runs
 })
 let count=0,maxError=0
 function compare(a,b,field){
  if(typeof b==='number'){
   // WASM and native math libraries may round the last bits differently.
   const delta=Math.abs(a-b)/Math.max(1,Math.abs(b))
   assert.ok(typeof a==='number' && delta<=1e-12,`${field}: ${a} vs ${b}`)
   count++
   maxError=Math.max(maxError,delta)
  }else if(b && typeof b==='object'){
   assert.equal(Array.isArray(a),Array.isArray(b),field)
   assert.deepEqual(Object.keys(a).sort(),Object.keys(b).sort(),field)
   for(const key of Object.keys(b))compare(a[key],b[key],field+'.'+key)
  }else assert.equal(a,b,field)
 }
 assert.ok(Object.keys(expected).length>0)
 assert.deepEqual(Object.keys(actual).sort(),Object.keys(expected).sort())
 for(const [key,{performance,samples,outcome,eventTimeS}] of Object.entries(expected)){
  compare(actual[key],{performance,samples,outcome,eventTimeS:eventTimeS===-1?null:eventTimeS},key)
 }
 console.log('PASS Sim.Hardware ·',Object.keys(expected).length,'presets,',count,'numbers, max scaled error',maxError)
}
try{
 await page.goto(url.href)
 await ready()
 assert.match(await q('.hero strong').first().innerText(),/255,27/)
 await q('.online').filter({hasText:'OFFLINE'}).waitFor({timeout:90000})
 await page.waitForFunction(()=>navigator.serviceWorker.controller!==null)
 await page.screenshot({path:path.join(dir,'web.png')})
 await context.setOffline(true)
 await page.reload()
 await ready()
 if(reference)await checkEngines(reference)
 await checkStudio()
 await click('page','rocket')
 await q('[data-build=saturn]').first().click()
 await q('#stage-picker option').nth(2).waitFor({state:'attached'})
 await q('#buildReport .statBox').first().waitFor()
 assert.equal(await q('#stage-picker option').count(),3)
 await click('page','payload')
 await q('[data-build=generate]').first().click()
 await q('#buildReport .chip.ok').waitFor()
 await click('page','physics')
 await q('.ab-table').first().waitFor()
 await click('page','grid')
 await q('[data-bind=world]').selectOption('Mars')
 await q('#settlement').getByText('1645',{exact:true}).waitFor()
 await click('page','factory')
 await q('[data-act="panel:edit"]').click()
 await q('[data-act="dense"]').click()
 await page.waitForFunction(()=>document.querySelectorAll('.terrain .built').length===60)
 await click('page','graph')
 await q('[data-node="3"].locked').waitFor()
 await q('[data-r="study:1"]').click()
 await q('[data-node="3"].done').waitFor()
 const snapshot=await project()
 assert.equal(snapshot.schema,4)
 assert.equal(snapshot.builds[0].rocket.stages.length,3)
 await load({...snapshot,schema:99})
 await q('#dialogError').filter({hasText:'SCHEMA'}).waitFor()
 await click('close')
 assert.deepEqual(await project(),snapshot)
 const imported='Ziemia · Łódź'
 await load({...snapshot,name:imported})
 await q('#project').filter({hasText:imported}).waitFor()
 await ready()
 assert.equal((await project()).name,imported)
 await click('settings')
 await click('restore')
 await click('recover')
 await q('#project').filter({hasText:snapshot.name}).waitFor()
 await ready()
 const restored=await project()
 assert.deepEqual(restored.builds,snapshot.builds)
 // A second tab cannot overwrite a newer revision even when it has a cached UI.
 const tab=await context.newPage()
 await tab.goto(url.href)
 await tab.locator('.hero strong').first().waitFor()
 await click('settings')
 await q('#projectName').fill('Nowszy projekt')
 await click('configure')
 await q('#project').filter({hasText:'Nowszy projekt'}).waitFor()
 await tab.locator('#settings').click()
 await tab.locator('#projectName').fill('Starszy projekt')
 await tab.locator('[data-do=configure]').click()
 await tab.locator('#dialogError').filter({hasText:'STALE'}).waitFor()
 assert.equal((await project()).name,'Nowszy projekt')
 assert.deepEqual(errors,[])
 console.log('PASS WebAssembly · static subpath, offline, models, project import/export, restore, conflict')
}catch(e){
 console.log(errors, (await q('body').innerText()).slice(-660))
 await page.screenshot({path:path.join(dir,'fail.png')})
 throw e
}finally{await browser.close()}
