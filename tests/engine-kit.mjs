import {build,glb,presets,nozzles,limits} from '../ui/engine-kit.js'
import assert from 'node:assert/strict'
let n=0
for (const {id} of presets) for(let nozzle=1;nozzle<=nozzles.length;nozzle++){
 const params={id,nozzle,layout:n%6,housing:Math.floor(n/6)%3,mount:Math.floor(n/18)%2,compact:n%5===1,propellant:n%4,shape:Math.floor(n/4)%4}
 if(n%3)Object.entries(limits).forEach(([key,range],i)=>params[key]=range[(n>>i%6)&1])
 const model=build(params)
 const bytes=glb(model)
 const header=new DataView(bytes.buffer)
 assert.equal(header.getUint32(0,true),0x46546c67)
 assert.equal(header.getUint32(8,true),bytes.length)
 const data=JSON.parse(new TextDecoder().decode(bytes.slice(20,20+header.getUint32(12,true))))
 assert.deepEqual(data.extras.visual,model.p)
 assert.equal(data.nodes.filter(p=>p.name.startsWith('Exit_')).length,[1,2,4,model.p.count,model.p.count,model.p.count][params.layout])
 for(const a of data.accessors)if(a.type==='VEC3')assert([...a.min,...a.max].every(Number.isFinite))
 n++
}
console.log(n,'visual combinations passed')
