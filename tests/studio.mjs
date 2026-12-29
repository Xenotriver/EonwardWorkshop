// Run against a native build, using its actual catalogue and evaluator.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {build,preset} from '../ui/engine-kit.js'
import {visualFor,applyVisual,switchArchitecture} from '../ui/studio-design.js'
import {exhaustState,previewState,paintExhaust} from '../ui/exhaust.js'

const folder=mkdtempSync(join(tmpdir(),'Workshop-Studio-'))
const api=(action,data={})=>JSON.parse(execFileSync(resolve(process.argv[2]),
 [action,'--workspace',folder,'--json',JSON.stringify(data)],{maxBuffer:24e6}))
api('init',{name:'Studio'})
const {limits,presets,defaults}=api('catalog')
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} vs ${b}`)
for(const spec of presets){
 const d=spec.design,p=visualFor(d)
 const model=build(p)
 const exits=model.markers.filter(m=>m.name.startsWith('Exit_'))
 assert.equal(exits.length,d.chamberCount)
 near(-exits[0].origin[1]*1000*p.scale,d.nozzleLengthMm)
 near(p.exit*1000*p.scale,d.exitDiameterMm)
 near(Math.min(p.diameter,p.exit)*p.throat*1000*p.scale,d.throatDiameterMm)
 const before=structuredClone(d)
 applyVisual(spec,{...p,housing:1},'housing',limits)
 assert.deepEqual(d,before)
}
const spec=api('list').draft
const edit=(key,value)=>applyVisual(spec,{...spec.visual,[key]:value},key,limits)
const evaluate=()=>{
 const result=api('evaluate',{spec})
 assert.ok(result.valid,JSON.stringify(result.notes))
 return result.performance
}
const base=evaluate()
spec.visual=visualFor(spec.design)
edit('throat',.4)
assert.notEqual(evaluate().thrustN,base.thrustN)
edit('scale',.5)
near(spec.design.chamberDiameterMm,470)
near(spec.design.nozzleLengthMm,315)
edit('nozzle',2)
const bell=evaluate()
edit('curve',.1)
const custom=evaluate()
assert.notEqual(custom.thrustN,bell.thrustN)
assert.notDeepEqual(custom.contour.samples,bell.contour.samples)
spec.design.chamberMode='TargetLStar'
spec.visual=visualFor(spec.design,spec.visual)
near(spec.visual.height*spec.visual.scale,spec.design.targetLStarM*(spec.design.throatDiameterMm/470)**2)
edit('shape',1)
assert.equal(spec.design.chamberMode,'TargetLStar')
edit('height',.83)
assert.equal(spec.design.chamberMode,'Dimensions')
near(spec.design.chamberLengthMm,415)
switchArchitecture(spec,'SolidMotor',defaults)
edit('diameter',.64)
edit('height',2.4)
near(spec.design.grainOuterDiameterMm,320)
near(spec.design.grainLengthMm,1200)
assert.equal(spec.design.chamberCount,1)
assert.equal(previewState(evaluate()).solid,true)
switchArchitecture(spec,'PressureFed',defaults)
spec.lab=true
spec.design.exitDiameterMm=20000
spec.visual=visualFor(spec.design,{...preset('LRE-01'),scale:.1})
near(build(spec.visual).p.exit,200)
assert.equal(api('evaluate',{spec}).experimental,true)

const result={performance:base,eventTimeS:5,outcome:'Anomaly',samples:[
 {timeS:4,thrustN:base.thrustN,disturbed:false},
 {timeS:6,thrustN:base.thrustN*.5,disturbed:true},
 {timeS:10,thrustN:base.thrustN*.25,disturbed:true}]}
assert.equal(exhaustState(result,.49).power,1)
assert.equal(exhaustState(result,.5).anomaly,true)
assert.ok(exhaustState(result,.6).power>exhaustState(result,.8).power)
result.outcome='Rud'
assert.equal(exhaustState(result,.49).rupture,null)
assert.equal(exhaustState(result,.5).rupture,0)
assert.equal(exhaustState(result,.51).power,0)
assert.equal(exhaustState(result,1),null)
const scene={im:{width:64,height:64,data:new Uint8ClampedArray(64*64*4)},
 ctx:{createImageData:()=>({data:new Uint8ClampedArray(64*64*4)}),putImageData(){}},
 depth:new Float32Array(64*64).fill(-Infinity),scale:1,cp:1,sp:0,radius:7,length:30,
 outlets:[[12,10,0],[52,10,0]]}
scene.depth[12+64*15]=100
const pixel=(x,y)=>scene.frame.data.slice((x+y*64)*4,(x+y*64)*4+4)
paintExhaust(scene,previewState(base),1)
assert.equal(pixel(12,15)[3],0)
assert.ok(pixel(12,12)[3]>0&&pixel(52,12)[3]>0)
const blue=pixel(12,12)
paintExhaust(scene,previewState({...base,design:{...base.design,propellantId:'lox-kerosene'}}),1)
assert.ok(pixel(12,12)[0]>blue[0]&&pixel(12,12)[2]<blue[2])
paintExhaust(scene,exhaustState(result,.95),1)
assert.deepEqual(scene.frame.data,scene.im.data)
console.log('PASS Studio · Sim, presets, LAB, L*, SRM, fuel, depth, anomaly and RUD')
