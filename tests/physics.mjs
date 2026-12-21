import assert from 'node:assert/strict'
import {spawn,spawnSync} from 'node:child_process'
import {once} from 'node:events'
import {readFileSync,mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'

const exe=resolve(process.argv[2])
const work=mkdtempSync(join(tmpdir(),'Workshop-AB-'))
const cli=(...args)=>{
 const run=spawnSync(exe,[...args,'--workspace',work],{encoding:'utf8',maxBuffer:16e6})
 assert.equal(run.status,0,run.stderr)
 return JSON.parse(run.stdout)
}
cli('init')
const app=spawn(exe,['serve','--workspace',work,'--no-open'])
app.stderr.pipe(process.stderr)
const close=(a,b,tol=1e-8)=>assert.ok(Math.abs(a-b)<tol,JSON.stringify({a,b}))
try{
 const url=await Promise.race([once(app.stdout,'data').then(([v])=>String(v).match(/http:\/\/127\.0\.0\.1:\d+/)[0]),once(app,'exit').then(()=>{throw Error('server error')})])
 const html=await (await fetch(url)).text()
 const token=html.match(/name="session" content="([^"]+)"/)[1]
 async function api(action,data={},invalid=false){
   const response=await fetch(url+'/api',{method:'POST',headers:{'X-Workshop':token,'Content-Type':'application/json'},body:JSON.stringify({action,...data})})
   const result=await response.json()
   assert.equal(response.status,invalid?400:200,result.message)
   return result.value
 }
 const cat=await api('catalog')
 const first=await api('list')
 const spec={...first.draft,seed:42,duration:0,lab:false,name:'W2.5 • 763 × 114',
   design:{...first.draft.design,propellantId:'lox-kerosene',chamberCount:4,chamberDiameterMm:763,
   chamberLengthMm:114,throatDiameterMm:186,exitDiameterMm:400,nozzleLengthMm:469,
   chamberPressureBar:31.8,injectorPressureDropBar:3.8,nozzle:'Bell',testAltitudeKm:.4,pumpMarginPercent:100}}
 const variant=(design={},props={})=>({...spec,...props,design:{...spec.design,...design}})
 const pair=async (s=spec,options)=> (await api('physics',{spec:s,options})).points[0]
 const {w2:a,w25:b}=await pair()
 assert.deepEqual(await pair(cat.physicsExample),{value:null,w2:a,w25:b,game:null,applied:null})
 close(a.thrustKn,504.135075503487)
 close(a.eventTimeS,31.6619161008083)
 close(a.reliability,.79)
 close(a.lStarM,1.9183508498)
 close(b.lStarM,3.7320175466)
 close(b.geometry.taperLitres,49.2802892455)
 close(Object.entries(b.mass).filter(([k])=>k!=='totalKg').reduce((n,[,v])=>n+v,0),b.massKg)
 assert.equal(b.chamber,4)
 assert.equal(b.outcome,'ChamberOut')
 const other=await pair(variant({chamberDiameterMm:381.5,chamberLengthMm:456}))
 close(other.w2.thrustKn,a.thrustKn)
 close(other.w2.lStarM,a.lStarM)
 assert.notEqual(other.w25.reliability,b.reliability)
 assert.notEqual(other.w25.thrustKn,b.thrustKn)
 const single=(await pair(variant({chamberCount:1}))).w25
 assert.ok(b.mass.supplyKg<4*single.mass.supplyKg)
 assert.ok(single.reliability>b.reliability)
 const small=await pair(variant({chamberMode:'TargetLStar',targetLStarM:.5}))
 assert.equal(small.w25.status,'invalid')
 assert.equal(small.w2.status,'ok')
 assert.equal(small.w25.thrustKn,null)
 close((await pair(variant({chamberMode:'TargetLStar',targetLStarM:3.8}))).w25.lStarM,3.8)
 const transition=await pair(variant({injectorPressureDropBar:3.9}))
 close(transition.w2.reliability-a.reliability,.14)
 assert.ok(Math.abs(transition.w25.reliability-b.reliability)<.01)
 const cutoff=await pair(variant({},{duration:5}))
 assert.equal(cutoff.w25.eventTimeS,null)
 assert.equal(cutoff.w25.outcome,'Nominal')
 assert.deepEqual(cutoff.w25.samples.filter(p=>p.timeS<5),b.samples.filter(p=>p.timeS<5))
 const aged=(await pair(spec,{priorStarts:100})).w25
 assert.ok(aged.loads.heat>b.loads.heat && aged.reliability<b.reliability)
 assert.ok((await pair(spec,{material:'reinforced'})).w25.massKg>b.massKg)
 assert.ok((await pair(spec,{cooling:'enhanced'})).w25.loads.heat<b.loads.heat)
 assert.ok((await pair(spec,{supply:20})).w25.flow<b.flow)
 assert.ok((await pair(variant({exitDiameterMm:10000},{lab:true}))).w25.status==='lab')
 await api('physics',{spec,options:{supply:0}},true)
 const sweep={field:'chamberDiameterMm',values:[763,0,1201,382]}
 const sw=await api('physics',{spec,sweep})
 assert.deepEqual(sw.points.map(p=>p.applied),[763,null,null,382])
 const lab=await api('physics',{spec:{...spec,lab:true},sweep})
 assert.equal(lab.points[2].game,1200)
 assert.equal(lab.points[2].applied,1201)
 for(const name of ['w2','w25'])assert.deepEqual(sw.points.map(p=>p[name].thrustKn!=null),[true,false,false,true])
 for(const preset of cat.presets){
   const {w2,w25}=await pair(preset)
   const baseline=await api('evaluate',{spec:preset})
   close(w2.massKg,baseline.performance.dryMassKg)
   assert.deepEqual(w2.samples,baseline.samples)
   assert.ok(w25.massKg>0 && w25.thrustKn>0 && w25.reliability>0 && w25.reliability<=1)
   if(preset.design.architecture==='SolidMotor'){
     assert.equal(w25.mass.supplyKg,0)
     assert.equal(w25.loads.demand,0)
     assert.ok(!w25.risks.some(r=>r.code==='INJECTOR'))
   }
   console.log(preset.preset,w2.thrustKn.toFixed(2),w25.thrustKn.toFixed(2),w25.outcome)
 }
 const shared=(await pair(variant({},{seed:221}),{supply:10})).w25
 assert.equal(shared.cause,'SYSTEM')
 assert.equal(shared.outcome,'Shutdown')
 assert.equal(shared.chamber,null)
 assert.equal(shared.samples.at(-1).thrustN,0)
 assert.ok(shared.samples.some(p=>p.disturbed&&p.thrustN>0))
 const off=shared.samples.findIndex(p=>p.thrustN===0)
 assert.ok(shared.samples.slice(off).every(p=>p.thrustN===0))
 assert.ok(b.samples.at(-1).thrustN>0)
 assert.deepEqual(await api('list'),first)
 const original=await api('test',{spec})
 const old=await api('replay',{id:original.id})
 assert.deepEqual(old,original.result)
 const comparison=await api('compare',{id:original.id})
 assert.deepEqual(comparison.result.input.applied,original.result.applied)
 assert.deepEqual(comparison.result.input.contour,original.result.performance.contour)
 assert.deepEqual(comparison.result.points[0].w2,a)
 assert.deepEqual(comparison.result.points[0].w25,b)
 const saved=await api('compare',{spec,sweep,options:{priorStarts:40,cooling:'passive'}})
 const project=JSON.parse(readFileSync(join(work,'project.json'),'utf8'))
 assert.deepEqual(project.draft,first.draft)
 assert.deepEqual(project.lots,first.lots)
 assert.deepEqual(project.library,first.library)
 assert.deepEqual(cli('replay','--id',saved.id),saved.result)
 assert.deepEqual(cli('physics','--id',comparison.id),comparison.result)
 assert.deepEqual(cli('replay','--id',original.id),original.result)
 console.log('PASS W2.5 · geometry, 10 presets, risks, cutoff, shared/local faults, CLI + HTTP replay')
}finally{app.kill()}
