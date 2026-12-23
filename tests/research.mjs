import {spawnSync} from 'node:child_process'
import {readFileSync,writeFileSync,mkdtempSync,cpSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
const exe=resolve(process.argv[2])
const dir=mkdtempSync(join(tmpdir(),'Workshop-badania-'))
let ws=join(dir,'a')
const saved=()=>readFileSync(join(ws,'project.json'),'utf8')
function run(cmd,data={},error){
 const before=error&&saved()
 const res=spawnSync(exe,[cmd,'--workspace',ws,'--json',JSON.stringify(data)],{encoding:'utf8',timeout:15000})
 assert.equal(res.status,error?2:0,cmd+' '+(res.stderr||res.stdout).slice(0,320))
 if(!error)return JSON.parse(res.stdout)
 assert.equal(saved(),before)
 const fault=JSON.parse(res.stderr||res.stdout)
 if(error==='invalid'){assert.equal(fault.valid,false);return fault}
 assert.equal(fault.code,error)
 return fault
}
run('init')
const legacy=JSON.parse(saved())
legacy.schema=3
delete legacy.researchDraft
writeFileSync(join(ws,'project.json'),JSON.stringify(legacy))
const {research:{example}}=run('catalog')
const copy=structuredClone
const analyze=(graph,error)=>run('tech-validate',{graph},error)
const check=(graph,code)=>assert.ok(analyze(graph,'invalid').notes.some(n=>n.code===code&&n.error),code)
const graph=copy(example)
const base=analyze(graph)
assert.equal(base.valid,true)
assert.equal(base.studies[0].access.bands[0].max,40)
assert.equal(base.studies[0].states[0].canStart,false)
assert.ok(base.studies[1].tech.includes('pump'))
assert.equal(base.studies[1].access.bands[0].max,80)
assert.deepEqual(base.studies[1].access.bands[0].sources,['D · 1…65','E · Δ 0 / 15'])
assert.ok(base.studies[0].access.blocked.includes('part:motor'))
assert.equal(base.studies[1].access.blocked.length,0)
for(const [researched,ready] of [[[],false],[['A'],false],[['A','B'],true],[['C'],true]]){
 const g=copy(graph)
 g.studies[0].researched=researched
 const d=run('tech-explain',{graph:g,id:'D'})
 assert.equal(d.done,false)
 assert.equal(d.ready,ready)
 assert.deepEqual(d.routes.map(r=>r.map(c=>c.met)),[['A','B'],['C']].map(r=>r.map(i=>researched.includes(i))))
}
const study=copy(graph)
Object.assign(study.studies[1],{experiments:[],buildings:[],credits:10,metal:0})
const result=run('tech-explain',{graph:study,id:'E',study:1})
assert.equal(result.override,true)
assert.deepEqual(result.conditions.filter(c=>!c.met).map(c=>c.key),['credits','metal','experiment','building'])
const loop=copy(graph)
loop.nodes[2].routes=[['D']]
const open=analyze(loop)
assert.ok(open.notes.some(n=>n.code==='CYCLE_OPEN'&&!n.error&&n.message.includes('C → D')))
assert.ok(open.studies[0].states.every(n=>n.reachable))
loop.nodes[3].routes=[['C']]
const closed=analyze(loop,'invalid')
assert.ok(closed.notes.some(n=>n.code==='CYCLE'&&n.message.includes('D → C')))
assert.deepEqual(closed.studies[1].states.filter(n=>!n.reachable).map(n=>n.id),['C','D','E','F'])
assert.equal(run('tech-save',{graph:loop}).valid,false)
assert.equal(run('list').schema,4)
assert.deepEqual(run('list').researchDraft,loop)
run('tech-profile',{},'UNREACHABLE')
run('tech-export',{},'UNREACHABLE')
const missing=copy(graph)
missing.nodes[0].routes=[['Z']]
check(missing,'DANGLING')
const duplicate=copy(graph)
duplicate.nodes.push(graph.nodes[1])
check(duplicate,'DUPLICATE')
const ranges=copy(graph)
ranges.nodes[0].effects=[{kind:'range',target:'chamberPressureBar',min:70,max:90}]
check(ranges,'RANGE')
const invalid=copy(graph)
invalid.nodes[0].effects=[{kind:'part',target:'nonexistent'}]
check(invalid,'TARGET')
const moved=copy(graph)
moved.layout[0].x+=20
moved.layout.reverse()
assert.deepEqual(analyze(moved),base)
run('tech-save',{graph})
const pack=run('tech-export')
assert.deepEqual(pack.graph,graph)
ws=join(dir,'inny')
run('init')
run('tech-import',{...pack,model:'other'},'MODEL')
run('tech-import',{...pack,graph:missing},'DANGLING')
run('tech-import',pack)
assert.deepEqual(run('tech-export'),pack)
const revision=run('release')
const early=run('tech-profile',{study:0,name:'Próba A'})
const {hex}=JSON.parse(readFileSync(new URL('../examples/colony.json',import.meta.url)))
run('colony',{hex:{...hex,profile:early}},'TECH')
const payload={id:'b'.repeat(32),name:'Ładunek',parts:{drive:'motor'}}
assert.ok(run('payload',{payload}).notes.some(n=>n.message.includes('W7')))
const late=run('tech-profile',{study:1,name:'Próba B'})
assert.equal(run('colony',{hex:{...hex,profile:late}}).oxygen,8)
assert.ok(!run('payload',{payload}).notes.some(n=>n.code==='TECH'))
const spec=run('list').draft
spec.design.chamberPressureBar=81
assert.ok(run('evaluate',{spec}).notes.some(n=>n.field==='chamberPressureBar'&&n.code==='TECH'))
assert.deepEqual(run('list').library[0],revision)
assert.ok(run('tech-explain',{id:'D'}).projects.some(k=>k.includes(revision.key)))
run('switch',{id:early.id})
assert.deepEqual(run('list').draft.profile,early)
cpSync(ws,join(dir,'przeniesiony'),{recursive:true})
ws=join(dir,'przeniesiony')
assert.deepEqual(run('tech-export'),pack)
console.log('PASS W7 CLI · migration, AND/OR, cycle classes, invalid draft, profiles, ranges, integration, transfer')
