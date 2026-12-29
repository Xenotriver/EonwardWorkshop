// The draft owns physical dimensions in mm. Studio recipes store metres before
// scale, compaction and deployment, and a throat fraction of the smaller bore.
import {chamberCount as count,engineCount,maxOutlets,setCluster} from './clusters.js'
import {limits,preset} from './engine-kit.js'

const clamp=(v,[lo,hi])=>Math.max(lo,Math.min(hi,v))
const heightFactor=p=>p.compact?.72:1
const lengthFactor=p=>(p.compact?.78:1)*(p.nozzle===4?.63+.37*p.extension:1)
const diameterKey=d=>d.architecture==='SolidMotor'?'grainOuterDiameterMm':'chamberDiameterMm'
const heightKey=d=>d.architecture==='SolidMotor'?'grainLengthMm':'chamberLengthMm'
const defaults={PressureFed:'LRE-01',SolidMotor:'SRM-01',TurbopumpOpenExhaust:'LRE-03'}

export function switchArchitecture(draft,architecture,designs){
 const d=draft.design
 if(d.architecture===architecture)return
 if([d.architecture,architecture].includes('SolidMotor')){
  draft.design=structuredClone(designs.find(item=>item.architecture===architecture))
  setCluster(draft.design,d.cluster)
 }else d.architecture=architecture
 draft.preset=null
 draft.reference={source:'',conditions:'',origin:'estimate',thrustKn:null,seconds:null}
 if(draft.visual)draft.visual=visualFor(draft.design,{...draft.visual,id:defaults[architecture]})
}

export function visualFor(d,base=preset(defaults[d.architecture])){
 const p={...base},mm=p.scale*1000
 const diameter=d[diameterKey(d)]
 const height=d.architecture!=='SolidMotor'&&d.chamberMode==='TargetLStar'
  ?d.targetLStarM*1000*(d.throatDiameterMm/diameter)**2:d[heightKey(d)]
 setCluster(p,d.cluster)
 const chambers=d.architecture==='SolidMotor'?1:clamp(d.chamberCount,[1,Math.floor(maxOutlets/engineCount(d.cluster))])
 if(count(p)!==chambers){
  if(chambers>=3&&p.layout>=3)p.count=chambers
  else if(chambers===3||chambers>4){p.layout=4;p.count=chambers}
  else p.layout=chambers===4?2:chambers-1
 }
 p.nozzle=d.nozzle==='Conical'?1:p.nozzle===1?2:p.nozzle
 p.curve=d.bellCurve??.58
 // A temporarily invalid 2D input must still be editable and saveable.
 const set=(key,v)=>{
  if(Number.isFinite(v)&&Math.abs(v-p[key])>1e-12)p[key]=clamp(v,limits[key])
 }
 set('diameter',diameter/mm)
 set('height',height/(mm*heightFactor(p)))
 set('exit',d.exitDiameterMm/mm)
 set('length',d.nozzleLengthMm/(mm*lengthFactor(p)))
 set('throat',d.throatDiameterMm/Math.min(diameter,d.exitDiameterMm))
 return p
}

export function studioRanges(draft,p,limitsMm){
 const d=draft.design,mm=p.scale*1000
 const range=k=>[limitsMm[k].min,draft.lab&&['chamberDiameterMm','exitDiameterMm'].includes(k)?20000:limitsMm[k].max]
 const diameter=range(diameterKey(d)),exit=range('exitDiameterMm')
 const height=range(heightKey(d)),length=range('nozzleLengthMm'),throat=range('throatDiameterMm')
 const bore=Math.max(6,Math.min(d[diameterKey(d)],d.exitDiameterMm))
 return {...limits,count:[3,Math.floor(maxOutlets/engineCount(d.cluster))],
  diameter:[Math.max(diameter[0],d.throatDiameterMm+1)/mm,diameter[1]/mm],
  height:height.map(x=>x/(mm*heightFactor(p))),
  exit:[Math.max(exit[0],d.throatDiameterMm+1)/mm,exit[1]/mm],
  throat:[throat[0]/bore,Math.min(throat[1],bore-1)/bore],
  length:length.map(x=>x/(mm*lengthFactor(p)))}
}

// Only write fields affected by this edit. In particular, changing fittings
// must never round a dimension or switch a TargetLStar project to Dimensions.
export function applyVisual(draft,p,key,limitsMm){
 const d=draft.design,mm=p.scale*1000,solid=d.architecture==='SolidMotor'
 const all=key==='recipe',resize=all||key==='scale'
 const diameter=diameterKey(d),height=heightKey(d)
 const put=(field,value,max=limitsMm[field].max)=>{
  if(draft.lab&&['chamberDiameterMm','exitDiameterMm'].includes(field))max=20000
  d[field]=clamp(+value.toFixed(8),[limitsMm[field].min,max])
 }
 if(resize||key==='diameter')put(diameter,p.diameter*mm)
 if(resize||key==='exit')put('exitDiameterMm',p.exit*mm)
 if(resize||key==='throat')put('throatDiameterMm',p.throat*Math.min(d[diameter],d.exitDiameterMm),
  Math.min(limitsMm.throatDiameterMm.max,d[diameter]-1,d.exitDiameterMm-1))
 if(resize||key==='height'||key==='compact'){
  if(!solid)d.chamberMode='Dimensions'
  put(height,p.height*mm*heightFactor(p))
 }
 if(resize||['length','compact','extension','nozzle'].includes(key))
  put('nozzleLengthMm',p.length*mm*lengthFactor(p))
 if(all||key==='formation')setCluster(d,p.cluster)
 if(all||key==='layout'||key==='count'||key==='formation')d.chamberCount=solid?1:count(p)
 if(all||key==='nozzle'||key==='curve'){
  d.nozzle=p.nozzle===1?'Conical':'Bell'
  if(d.nozzle==='Bell'&&p.curve!==.58)d.bellCurve=p.curve
  else delete d.bellCurve
 }
 draft.visual=visualFor(d,p)
 return draft.visual
}
