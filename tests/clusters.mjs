import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import assert from 'node:assert/strict'
import {build,glb} from '../ui/engine-kit.js'
import {engineCount,layouts,parseRings,ringPoints} from '../ui/clusters.js'
import {visualFor,applyVisual} from '../ui/studio-design.js'
import {exhaustState,paintExhaust} from '../ui/exhaust.js'

const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-8*Math.max(1,Math.abs(y)),x+' vs '+y)
for(const text of ['','9+','4++3','1+3','-1','1.5','9+0','64+1','8+8+8+8+8+8+8+4+1'])assert.throws(()=>parseRings(text))
assert.deepEqual(parseRings('1+1'),[2])
assert.deepEqual(parseRings(' 20 + 10 + 3 '),[20,10,3])
assert.throws(()=>build({id:'LRE-01',layout:2,cluster:[24,6]}))
for(const [,rings] of layouts){
 const points=ringPoints(rings)
 assert.equal(points.length,engineCount(rings))
 for(const [i,p] of points.entries())for(const q of points.slice(i+1))assert.ok(Math.hypot(p.x-q.x,p.z-q.z)>.999999)
}
const work=mkdtempSync(join(tmpdir(),'Workshop-Clusters-'))
const app=spawn(resolve(process.argv[2]),['serve','--workspace',work,'--no-open'])
app.stderr.pipe(process.stderr)
try{
 const url=String((await once(app.stdout,'data'))[0]).match(/http:\/\/127\.0\.0\.1:\d+/)[0]
 const token=(await (await fetch(url)).text()).match(/name="session" content="([^"]+)"/)[1]
 async function api(action,data={},invalid=false){
  const res=await fetch(url+'/api',{method:'POST',headers:{'X-Workshop':token,'Content-Type':'application/json'},body:JSON.stringify({action,...data})})
  const result=await res.json()
  assert.equal(res.status,invalid?400:200,result.message)
  return invalid?result:result.value
 }
 const {defaults,limits}=await api('catalog')
 const {draft}=await api('list')
 const variant=(n,rings,unit=draft.design)=>{
  const design={...unit,chamberCount:n,cluster:rings}
  return {...draft,design,visual:visualFor(design)}
 }
 const evaluate=async spec=>(await api('evaluate',{spec})).performance
 const base=await evaluate(draft)
 for(const [n,rings] of [[64],[4,[8,1]],[1,[20,10,3]],[1,[24,6]],[2,[2]],[1,[64]]]){
  const spec=variant(n,rings)
  const units=engineCount(rings)
  const p=await evaluate(spec)
  near(p.thrustN,base.thrustN*n*units)
  near(p.burnTimeS,base.burnTimeS/n)
  near(p.propellantMassKg,base.propellantMassKg*units)
  near(p.reliability,base.reliability**units)
  const model=build(spec.visual)
  const bytes=glb(model),len=new DataView(bytes.buffer).getUint32(12,true)
  const doc=JSON.parse(new TextDecoder().decode(bytes.slice(20,20+len)))
  assert.equal(doc.nodes.filter(x=>x.name.startsWith('Exit_')).length,n*units)
  const restored=structuredClone(draft)
  applyVisual(restored,doc.extras.visual,'recipe',limits)
  assert.equal(restored.design.chamberCount,n)
  assert.deepEqual(restored.design.cluster,rings)
  near((await evaluate(restored)).thrustN,p.thrustN)
 }
 for(const rings of [[],[0],[1,2],[8,1,1],[65],[33,32]]){
  const spec={...draft,design:{...draft.design,cluster:rings}}
  assert.equal((await api('evaluate',{spec},true)).code,'CLUSTER')
 }
 const many=variant(1,[20,10,3])
 const over={...many,design:{...many.design,chamberCount:2}}
 assert.equal((await api('draft',{spec:over},true)).code,'CLUSTER')
 const a=(await api('physics',{spec:draft})).points[0].w25
 const b=(await api('physics',{spec:many})).points[0].w25
 for(const k of ['flow','thrustKn','massKg'])near(b[k],a[k]*33)
 near(b.reliability,a.reliability**33)
 const solid=defaults.find(d=>d.architecture==='SolidMotor')
 near((await evaluate(variant(1,[2],solid))).thrustN,2*(await evaluate(variant(1,undefined,solid))).thrustN)
 const trial=await api('test',{spec:many})
 assert.deepEqual(await api('replay',{id:trial.id}),trial.result)
 const r=trial.result
 assert.ok(r.failedEngine>=1&&r.failedEngine<=33)
 const last=r.samples.at(-1)
 near(last.thrustN,r.performance.thrustN*(1-(r.outcome==='Rud'?1:.15)/33))
 const damaged=exhaustState({...r,outcome:'Rud',eventTimeS:0},.8)
 const scene={im:{width:64,height:64,data:new Uint8ClampedArray(64*64*4)},
  ctx:{createImageData:()=>({data:new Uint8ClampedArray(64*64*4)}),putImageData(){}},
  depth:new Float32Array(64*64).fill(-Infinity),scale:1,cp:1,sp:0,radius:7,length:30,
  outlets:[[12,10,0,r.failedEngine],[52,10,0,r.failedEngine%33+1]]}
 paintExhaust(scene,damaged,1)
 assert.equal(scene.frame.data[(12+12*64)*4+3],0)
 assert.ok(scene.frame.data[(52+12*64)*4+3]>0)
 const unit=await api('release',{spec:draft}),group=await api('release',{spec:many})
 const {item}=await api('saturn')
 const rocket=(engine,count,rings,diameterM)=>({...item.rocket,stages:[{...item.rocket.stages[0],engine,count,rings,diameterM,fuel:draft.design.propellantId}]})
 const stage=rocket(unit.key,33,[20,10,3],12)
 const explicit=await api('rocket',{rocket:stage})
 const built=await api('rocket',{rocket:rocket(group.key,1,undefined,12)})
 for(const mode of ['w2','w25']){
  near(explicit[mode].thrustKn,built[mode].thrustKn)
  near(explicit[mode].twr,built[mode].twr)
 }
 assert.equal(explicit.parts[unit.key],33)
 assert.equal(built.parts[group.key],1)
 assert.equal((await api('rocket',{rocket:rocket(unit.key,1,[8,1],15)},true)).code,'CLUSTER')
 const wide=await api('rocket',{rocket:rocket(unit.key,33,[33],8)})
 assert.ok(wide.notes.some(n=>n.code==='CLUSTER'))
 const rev=await api('save-build',{rocket:stage})
 assert.deepEqual(rev.rocket.stages[0].rings,[20,10,3])
 console.log('PASS clusters · layout, export, 64 exits, independent engines, local failure, stage and replay')
}finally{app.kill()}
