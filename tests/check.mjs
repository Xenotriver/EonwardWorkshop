// Run against a packaged executable, under a fresh portable workspace.
import {spawnSync} from 'node:child_process'
import {readFileSync,writeFileSync,mkdtempSync,cpSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
const exe=resolve(process.argv[2])
const dir=mkdtempSync(join(tmpdir(),'Eonward-Próby 1946-'))
let ws=join(dir,'a')
const saved=()=>readFileSync(join(ws,'project.json'),'utf8')
function run(action,data={},fail=false){
 const r=spawnSync(exe,[action,'--workspace',ws,'--json',JSON.stringify(data)],{encoding:'utf8',maxBuffer:24e6,timeout:20000})
 if(r.error)throw r.error
 if(fail? ![2,3].includes(r.status):r.status!==0)throw new Error(action+' '+r.status+' '+(r.stderr||r.stdout).slice(0,350))
 return JSON.parse(r.stderr||r.stdout)
}
const reject=(cmd,req)=>{const prev=saved();run(cmd,req,true);assert.equal(saved(),prev)}
run('init',{name:'Próby 1946'})
const a=run('list').draft
const presets=run('catalog').presets
const engine=(spec,changes)=>({...spec,design:{...spec.design,...changes}})
const ref=process.argv[3]&&JSON.parse(readFileSync(process.argv[3],'utf8'))
for(const spec of presets){
 const result=run('evaluate',{spec})
 assert.ok(result.valid,spec.name)
 if(ref){
   const b=ref[spec.preset]
   assert.deepEqual(result.performance,b.performance)
   assert.deepEqual(result.samples,b.samples)
   assert.equal(result.outcome,b.outcome)
   assert.equal(result.eventTimeS,b.eventTimeS===-1?null:b.eventTimeS)
 }
 console.log(spec.name,result.performance.thrustN,result.performance.burnTimeS,result.outcome)
}
console.log('catalogue OK',ref?'all Sim performance + samples identical':'no external comparison')
for(const [field,max] of [['chamberDiameterMm',1200],['exitDiameterMm',3000]]){
 const sweep={field,values:[max-1,max,max+1,10000,0,-1,50,max]}
 const base=run('sweep',{sweep})
 assert.deepEqual(base.result.map(t=>t.thrustKn!==null),[true,true,false,false,false,false,false,true])
 const lab=run('sweep',{sweep,spec:{...a,lab:true}})
 assert.equal(lab.result[3].applied,10000)
 assert.equal(lab.result[3].game,max)
 assert.equal(lab.result[3].status,'lab')
 assert.equal(lab.result[3].notes[0].code,'EXTRAPOLATION')
 assert.deepEqual(run('replay',{id:lab.id}),lab.result)
}
const cut=run('test',{spec:{...a,duration:0.1}})
assert.equal(cut.result.samples.at(-1).timeS,0.1)
const trial=run('test')
const old=ws
ws=join(dir,'Księżyc')
cpSync(old,ws,{recursive:true})
assert.deepEqual(run('replay',{id:trial.id}),trial.result)
assert.equal(run('list').name,'Próby 1946')
console.log('game / LAB, series, cutoff, portable replay OK')
const revision=run('release')
const order={id:revision.key,units:15,transaction:'partia-A'}
for(const units of [0,-5,1.3,10001])reject('produce',{...order,units})
run('balance',{credits:1e8,metal:374})
reject('produce',order)
run('balance',{credits:1e8,metal:10000})
const before=saved()
run('produce',{...order,dryRun:true})
assert.equal(saved(),before)
const lot=run('produce',order)
reject('produce',order)
const q={id:lot.id,units:5}
run('reserve',q)
run('return',q)
reject('mount',q)
run('reserve',q)
run('mount',q)
const b=run('release',{spec:engine(a,{chamberLengthMm:900})})
assert.equal(b.number,2)
assert.equal(run('list').lots[0].revision,revision.key)
assert.equal(run('list').lots[0].free,10)
assert.equal(run('list').lots[0].mounted,5)
const sim=run('produce',{...order,mode:'Simulation',transaction:'timed'})
for(const k of ['metal','credits','quality','hours'])assert.equal(sim.order[k],lot.order[k])
reject('reserve',{id:sim.id,units:1})
run('advance',{hours:sim.order.hours})
run('reserve',{id:sim.id,units:1})
const prev=run('list')
const cancel=run('produce',{id:b.key,mode:'Simulation'})
run('cancel',{id:cancel.id})
assert.equal(run('list').credits,prev.credits)
run('switch',{id:'early'})
reject('produce',{id:b.key})
assert.equal(run('produce',{id:b.key,mode:'Creative'}).order.credits,0)
const copy=run('profile',{profile:{id:'',year:1954,name:'Test 1954',tech:['pump']}})
assert.deepEqual(copy.profile.tech,['pump'])
run('switch',{id:'late'})
run('switch',{id:copy.profile.id})
assert.deepEqual(run('list').draft.profile,copy.profile)
assert.ok(!run('list').profiles[0].tech.includes('pump'))
console.log('profiles, revisions, reservations, instant, queue, creative, atomic orders OK')
const pack=run('export',{id:revision.key})
ws=join(dir,'b')
run('init')
run('import',pack)
run('import',pack)
assert.deepEqual(run('export',{id:revision.key}),pack)
assert.equal(run('list').library.length,1)
assert.equal(run('list').lots.length,0)
reject('import',{...pack,dependencies:[]})
reject('import',{...pack,schema:10})
reject('import',{...pack,path:'../../outside.json'})
reject('import',{...pack,item:{...pack.item,spec:{...pack.item.spec,name:'conflict'}}})
reject('draft',{version:0,spec:a})
const file=join(ws,'project.json')
const good=saved()
writeFileSync(file,JSON.stringify({...JSON.parse(good),schema:5}))
reject('release',{})
reject('restore',{})
writeFileSync(file,'{"schema":1,"incomplete":')
run('restore')
assert.equal(run('list').library.length,1)
console.log('packages, conflict rejection, future schema and recovery OK')
console.log('PASS',dir)
