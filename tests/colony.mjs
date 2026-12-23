import {spawnSync} from 'node:child_process'
import {readFileSync,writeFileSync,mkdtempSync,cpSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
const exe=resolve(process.argv[2])
const dir=mkdtempSync(join(tmpdir(),'Workshop-kolonia-'))
let ws=join(dir,'a')
const saved=()=>readFileSync(join(ws,'project.json'),'utf8')
function run(cmd,data={},error){
 const before=error&&saved()
 const res=spawnSync(exe,[cmd,'--workspace',ws,'--json',JSON.stringify(data)],{encoding:'utf8',timeout:15000})
 assert.equal(res.status,error?2:0,cmd+' '+(res.stderr||res.stdout).slice(0,320))
 if(!error)return JSON.parse(res.stdout)
 assert.equal(saved(),before)
 const fault=JSON.parse(res.stderr)
 assert.equal(fault.code,error)
 return fault
}
run('init')
const legacy=JSON.parse(saved())
legacy.schema=2
for(const k of ['sites','complexes','scenarios'])delete legacy[k]
writeFileSync(join(ws,'project.json'),JSON.stringify(legacy))
const {samples,worlds}=run('catalog').settlement
const [lab,solar,plant]=samples.map(s=>s.variant)
const at=(x,y)=>({x,y})
const building=variant=>run('building',{variant})
const reports=worlds.map(environment=>building({...lab,environment}))
assert.deepEqual(reports.map(r=>[r.spec.cost,r.spec.demandKw]),[[900,60],[1765,96],[1645,96]])
const moon={...lab,environment:worlds[1]}
assert.equal(run('building-compare',{variant:lab,other:moon}).cost,865)
assert.ok(!building({...moon,base:{...lab.base,crew:0}}).rules.some(r=>/życia|Hermetyzacja|Redundancja/.test(r.system)))
run('building',{variant:{...moon,demandKw:1}},'CONFLICT')
const invalid=structuredClone(lab)
invalid.base.plan.ports[0].at=at(2,2)
assert.equal(run('save-building',{variant:invalid},'PORT').field,'plan.ports[0].at')
const a=run('save-building',{variant:moon})
const revision=run('save-building',{variant:{...lab,visual:'tank',level:2,environment:worlds[2]}})
assert.equal(run('list').schema,4)
assert.equal(run('building',{id:revision.key}).spec.visual,'tank')
assert.deepEqual(run('building',{id:a.key}),reports[1])
const pack=id=>run('settlement-pack',{id})
const file=pack(a.key)
const {hex}=JSON.parse(readFileSync(new URL('../examples/colony.json',import.meta.url)))
const [e,p,t]=hex.items
const sim=(items,opts={})=>run('colony',{hex:{...hex,items,...opts}})
const act=(op,item,opts={},complexKey)=>run('colony',{hex:{...hex,...opts},operation:{op,item,complexKey}})
const labUnit={id:'lab',site:'lab',at:at(4,4)}
for(let turn=0;turn<4;turn++){
 const shape=sim([{...labUnit,turn}]).nodes[0].shape
 const rotate=({x,y})=>{for(let i=0;i<turn;i++)[x,y]=[-y,x];return at(4+x,4+y)}
 for(const k of ['mask','doors','service','exclusion'])assert.deepEqual(shape[k],lab.base.plan[k].map(rotate))
 assert.deepEqual(shape.ports[0].at,rotate(lab.base.plan.ports[0].at))
}
const r=sim(hex.items)
assert.deepEqual([r.usedKw,r.exportKw,r.oxygen,r.next.water,r.next.waste,r.next.items[2].stock],[180,320,8,90,2,8])
assert.equal(sim(hex.items,{gridFailure:true}).exportKw,0)
assert.equal(sim([{...e,disconnected:true},p,t]).exportKw,0)
assert.equal(sim([e,{...p,damaged:true},t]).oxygen,4)
assert.equal(sim([e,{...p,off:true},t]).oxygen,0)
assert.equal(sim([e,p,{...t,stock:80}]).usedKw,0)
assert.equal(sim([e,p,{...t,stock:79}]).next.water,98.75)
assert.equal(sim(hex.items,{water:5}).oxygen,4)
assert.equal(sim([p,t]).nodes[0].efficiency,0)
assert.match(sim([e,p]).nodes[1].status,/magazynu/)
assert.equal(sim([e,{...labUnit,absent:true}]).usedKw,0)
const charged=sim([e,labUnit])
assert.equal(charged.exportKw,410)
assert.equal(sim([charged.next.items[1]]).next.items[0].battery,0)
const third={...p,id:'p3',at:at(5,3),priority:0}
const shared=sim([e,p,{...p,id:'p2',at:at(5,5)},third,t])
assert.equal(shared.usedKw,500)
assert.equal(shared.nodes[3].kw,180)
assert.equal(shared.exportKw,0)
assert.equal(shared.next.items.at(-1).stock,shared.oxygen)
assert.equal(act('upgrade',p).balance.oxygen,12)
assert.equal(act('remove',p).balance.links.length,0)
run('colony',{hex:{...hex,items:[e,{...p,at:e.at}]}},'COLLISION')
run('colony',{hex:{...hex,world:{...hex.world,biome:'Ocean'}}},'BIOME')
run('colony',{hex:{...hex,credits:0},operation:{op:'build',item:labUnit}},'FUNDS')
run('save-building',{variant:{...solar,base:{...solar.base,demandKw:1}}},'CYCLE')
const broad=run('save-building',{variant:{...plant,upgradeLayout:{...plant.base.plan,mask:[at(0,0),at(1,0)]}}})
const wide={...p,site:broad.key}
assert.equal(act('upgrade',wide,{items:[e,wide,t]}).balance.nodes[1].shape.mask.length,2)
run('colony',{hex:{...hex,items:[e,wide,{...t,at:at(6,4)}]},operation:{op:'upgrade',item:wide}},'COLLISION')
const custom=run('save-building',{variant:plant})
const items=[e,{...p,site:custom.key,damaged:true},{...t,stock:22}]
const complex=run('save-complex',{hex:{...hex,items,gridFailure:true},name:'Baza 1'})
const bundle=pack(complex.key)
assert.ok(bundle.complex.items.every(i=>!i.stock&&!i.damaged))
const previous=ws
ws=join(dir,'przeniesiony')
cpSync(previous,ws,{recursive:true})
assert.deepEqual(run('building',{id:a.key}),reports[1])
ws=join(dir,'czysty')
run('init')
const unpack=(data,error)=>run('settlement-unpack',data,error)
unpack({...file,visuals:{}},'ASSET')
unpack({...file,model:'v9'},'MODEL')
unpack({...bundle,sites:bundle.sites.filter(s=>s.key!==custom.key)},'DEPENDENCY')
unpack(file)
unpack(file)
assert.deepEqual(run('building',{id:a.key}),reports[1])
const conflict=structuredClone(file)
conflict.sites[0].variant.base.cost++
unpack(conflict,'CONFLICT')
unpack({...bundle,complex:{...bundle.complex,connections:[]}},'DEPENDENCY')
unpack(bundle)
const nominal=run('complex',{id:complex.key})
const installed=act('place',null,{items:[]},complex.key)
assert.equal(installed.hex.credits,50000-2400)
assert.equal(installed.hex.metal,500-35)
assert.equal(installed.hex.items[2].stock,0)
for(const k of ['exportKw','oxygen','capacity','functions','links'])assert.deepEqual(installed.balance[k],nominal[k])
console.log('PASS W5/W6 · schema, variants, rotation, faults, priorities, stock, packaging, import, placement')
