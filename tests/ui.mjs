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
page.on('pageerror',e=>console.log('ERROR',e.message))
page.on('console',m=>{if(m.type()==='error')console.log(m.text())})
page.setDefaultTimeout(4500)
const q=s=>page.locator(s)
const btn=(a,k)=>q('[data-do="'+a+'"]'+(k?'[data-key="'+k+'"]':''))
const click=(a,k)=>btn(a,k).first().click()
const snap=async file=>{await page.waitForTimeout(300);await page.screenshot({path:path.join(dir,file+'.png')})}
await page.goto(url)
await q('.hero strong').waitFor()
await snap('home')
await q('.hero strong').waitFor()
console.log(await q('.hero strong').innerText())
try{
await click('test');await page.waitForTimeout(2600)
await click('page','test');await snap('bench')
await click('sweep');await q('td.invalid').first().waitFor();await snap('series')
await click('mode','lab');await click('sweep');await q('td.lab').first().waitFor();await snap('lab')
await click('page','engine')
await q('#n-exitDiameterMm').fill('10000');await q('#viewStatus').getByText('EKSTRAPOLACJA').waitFor()
await q('#n-exitDiameterMm').fill('740');await page.waitForTimeout(500)
await click('mode','game')
await click('produce')
await q('#title').fill('Próba 1969')
await click('applyMeta')
await q('#quote .metric').first().waitFor();await snap('quote')
await click('confirm')
await click('lot');await click('reserve')
await click('lot');await click('mount');await snap('stock')
const stored=JSON.parse(fs.readFileSync(path.join(dir,'project.json'),'utf8'))
assert.equal(stored.lots[0].mounted,1)
assert.equal(stored.lots[0].free,4)
await click('profile');await q('#baseProfile').selectOption('early');await click('addProfile')
await click('page','book');await click('lib','own');await click('compare');await q('#diff tr').first().waitFor();await snap('compare');await click('close')
await click('lib','preset');await click('open','tiny_tim_booster');await click('replace')
await q('#n-grainLengthMm').waitFor();await snap('solid')
await click('panel','feed');await q('#d-architecture').selectOption('PressureFed');await click('panel','run')
await q('#curve').selectOption('boost');await page.waitForTimeout(600)
await click('test');await page.waitForTimeout(2800)
await page.reload();await q('#diagram svg').waitFor()
await click('settings');await q('#zoom').fill('105');await click('configure')
await q('#diagram svg').waitFor()
await page.setViewportSize({width:1920,height:1080});await snap('large')
await page.setViewportSize({width:390,height:844});await snap('small')
console.log('PASS UI',dir)
}catch(err){await snap('fail');console.log(await q('body').innerText().then(s=>s.slice(-600)));throw err}}finally{await browser?.close();proc.kill()}
