import {ringPoints,checkRings,chamberCount,maxOutlets} from './clusters.js'
// Visual presets only. No simulation or engineering properties.
export const presets=[], nozzles=['Conical','Bell','Extended Bell','Extendable Bell','Dual Bell','Annular Aerospike','Linear Aerospike','Truncated Aerospike','Expansion-Deflection','Plug Nozzle','Magnetic Nozzle']
const id=(prefix,n)=>prefix+'-'+String(n).padStart(2,'0')
function group(family,prefix,list,nz,style){
 list.split('|').forEach((item,i)=>{
 const [name,code,status]=item.split(':')
 presets.push({id:id(prefix,i+1),name,code,status,family,style,variant:i,nozzle:nz[i]||nz[0]})
 })
}
group('Liquid','LRE','Pressure-fed:PF|Electric pump-fed:EP|Gas generator:GG|Tap-off:TO|Closed expander:CE|Open expander / Expander bleed:EB|Dual expander:DE|Split expander:SE|Fuel-rich staged combustion:FRSC|Oxygen-rich staged combustion:ORSC|Full-flow staged combustion:FFSC',[1,2,2,5,3,4,3,2,2,2,2],'liquid')
group('Solid','SRM','Conventional solid|Segmented solid|Multi-pulse solid|Variable-thrust solid',[1,2,5,9],'solid')
group('Hybrid','HYB','Conventional hybrid|Reverse hybrid|Mixed hybrid',[2,1,6],'hybrid')
group('Detonation','DET','Pulse Detonation Rocket Engine:PDRE:Experimental|Rotating Detonation Rocket Engine:RDRE:Experimental',[1,6],'pulse')
group('Cold and thermal','GAS','Cold Gas Thruster|Warm Gas Thruster|Resistojet|Electrothermal water thruster|Steam rocket|Solar thermal rocket',[1,2,1,3,2,10],'gas')
group('Electrostatic','EST','Gridded Ion Thruster:GIT|Hall Effect Thruster:HET|Field Emission Electric Propulsion:FEEP|Electrospray Thruster|Colloid Thruster|Highly Efficient Multistage Plasma Thruster:HEMPT',[11,6,7,8,7,11],'ion')
group('Electromagnetic','EM','Magnetoplasmadynamic Thruster:MPD|Applied-field MPD:AF-MPD|Pulsed Plasma Thruster:PPT|Pulsed Inductive Thruster:PIT|Variable Specific Impulse Magnetoplasma Rocket:VASIMR|Helicon Plasma Thruster:HPT|Vacuum Arc Thruster:VAT',[10,11,7,6,11,11,8],'plasma')
group('Electrothermal','ET','Arcjet|Microwave Electrothermal Thruster|Radiofrequency Electrothermal Thruster',[2,6,11],'thermal')
presets.find(p=>p.name==='Resistojet').also='Electrothermal'
group('Nuclear thermal','NTP','Solid Core::Ground tested|Particle Bed::Experimental|Pebble Bed::Conceptual|Liquid Core::Conceptual|Gas Core — Open Cycle::Conceptual|Gas Core — Closed Cycle::Conceptual|Nuclear Lightbulb::Conceptual',[3,2,5,4,2,3,9],'reactor')
group('Nuclear electric','NEP','Nuclear Ion|Nuclear Hall Effect|Nuclear MPD|Nuclear VASIMR',[11,6,10,11],'atomic')
group('Bimodal nuclear','BIM','Bimodal nuclear propulsion',[4],'bimodal')
group('Fusion','FUS','Direct Fusion Drive:DFD|Inertial Confinement Fusion:ICF|Magnetic Confinement Fusion:MCF|Magneto-Inertial Fusion:MIF|Z-Pinch Fusion|Pulsed Fusion Propulsion|Fusion Electric Propulsion|Fusion Thermal Propulsion',[11,8,11,6,11,5,11,3],'fusion')
group('Exotic and interstellar','EX','Antimatter Thermal Rocket::Hypothetical|Antimatter Plasma Rocket::Hypothetical|Antimatter-Catalyzed Fusion::Hypothetical|Photon Rocket::Theoretical|Black Hole Starship::Speculative|Bussard Ramjet::Hypothetical|Laser Thermal Propulsion::Experimental|Microwave Thermal Propulsion::Experimental',[3,11,6,10,11,6,9,7],'exotic')
export const options={propellant:['Monopropellant','Bipropellant','Tripropellant','Multimode'],shape:['Barrel','Tapered','Rounded','Faceted'],layout:['Single chamber','Dual chamber','Quad chamber','Multi-chamber','Engine cluster','Integrated engine module'],housing:['Exposed machinery','Shrouded machinery','Boattail'],mount:['Inline','Radial']}
export const limits={diameter:[.008,200],height:[1e-10,280],exit:[.001,200],length:[.004,82],throat:[.00025,.99999],curve:[0,1],extension:[0,1],count:[3,maxOutlets],scale:[.1,5]}
export function preset(key){
 const p=presets.find(p=>p.id===key)
 if(!p)throw Error('Unknown preset')
 const i=p.variant,s=p.style,n=p.nozzle,small=['gas','ion','thermal'].includes(s)
 return {id:key,nozzle:n,shape:['reactor','fusion','exotic'].includes(s)?2:i%4,propellant:1,layout:0,housing:0,mount:0,compact:false,count:6,scale:small?.65:1,diameter:1+.08*(i%3),height:({solid:3.7,hybrid:2.6,reactor:3.1,atomic:2.8,fusion:2.4,ion:.84})[s]||1.42+.1*(i%4),exit:n===7?2.45:n===3?2.32:1.75,length:([0,1.3,1.65,2.95,2.75,2.2,1.1,.97,.76,1.5,1.64,1.25])[n],throat:.55,curve:.58,extension:1}
}
const {sin,cos,PI,max,min,sqrt}=Math,T=2*PI
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(v=>v*k)
const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u],unit=a=>mul(a,1/(Math.hypot(...a)||1))
const at=(r,y,a)=>[r*cos(a),y,-r*sin(a)]
export const palette={graphite:'323a45',carbon:'141a24',silver:'b7c5cf',steel:'647382',ceramic:'e3e3da',copper:'cb713e',amber:'ffac39',blue:'2997db',mint:'43e7d2',red:'f15139',violet:'a782ed',ice:'9ddfff'}
export function build(input,only=false){
 const p=preset(input.id)
 for(const [k,[a,b]] of Object.entries({...limits,...Object.fromEntries(Object.entries(options).map(([k,v])=>[k,[0,v.length-1]])),nozzle:[1,11]})){
 let v=input[k]??p[k];if(!Number.isFinite(v)||v<a||v>b||((options[k]||['nozzle','count'].includes(k))&&!Number.isInteger(v)))throw Error('Invalid '+k);p[k]=v
 }
 p.compact=!!input.compact
 if(input.cluster!=null)p.cluster=[...checkRings(input.cluster,chamberCount(p))]
 const {style:s,variant:i}=presets.find(x=>x.id===p.id),n=p.nozzle
 const R=p.diameter/2,H=p.height*(p.compact?.72:1),E=p.exit/2,L=p.length*(p.compact?.78:1),r=min(E,R)*p.throat
 const A='graphite',K='carbon',W='ceramic',S='steel',C='copper',F='silver'
 const color=({liquid:C,solid:'red',hybrid:'amber',pulse:'red',gas:F,ion:'blue',plasma:'mint',thermal:'ice',reactor:'amber',atomic:'blue',bimodal:'mint',fusion:'violet',exotic:'mint'})[s]
 let group='Nozzle',parts={},markers=[]
 const seg=20
 function tri(m,a,b,c){
  const v=cross(sub(b,a),sub(c,a));if(Math.hypot(...v)<1e-10)return
  ;((parts[group]??={})[m]??=[]).push([a,b,c,unit(v)])
 }
 function link(a,b,m){for(let j=0;j<a.length;j++){let k=(j+1)%a.length;tri(m,a[j],a[k],b[k]);tri(m,a[j],b[k],b[j])}}
 function lathe(rows,N=seg,x=0,z=0){
  let last
  for(const [y,w,m] of rows){
   let a=Array.from({length:N},(_,j)=>add(at(w,y,j*T/N),[x,0,z]))
   if(last)link(last,a,m);last=a
  }
 }
 function disk(y,h,w,m,N=seg,x=0,z=0){lathe([[y,0],[y,w,m],[y+h,w,m],[y+h,0,m]],N,x,z)}
 function hoop(y,w,d,m,N=seg){
  lathe([[y-d*.5,w-d*.48],[y-d*.5,w+d*.26,m],[y+d*.5,w+d*.26,m],[y+d*.5,w-d*.48,m],[y-d*.5,w-d*.48,m]],N)
 }
 function rod(a,b,w,m,N=7,d=w){
  const v=unit(sub(b,a)),u=unit(cross(v,Math.abs(v[1])>.98?[0,0,1]:[0,1,0])),t=cross(v,u)
  const ring=o=>Array.from({length:N},(_,j)=>{let q=(j+.5)*T/N;return add(o,add(mul(u,w*cos(q)),mul(t,d*sin(q))))})
  let l=ring(a),h=ring(b);link(l,h,m)
  for(let j=1;j<N-1;j++){tri(m,l[0],l[j+1],l[j]);tri(m,h[0],h[j],h[j+1])}
 }
 function box(x,y,z,w,h,d,m){rod([x,y-h/2,z],[x,y+h/2,z],w/Math.SQRT2,m,4,d/Math.SQRT2)}
 const lip=min(.045*E,.06*L), neck=min(.08*r,.035*L)
 let depth=L
 if(n<=5||n===9){
  const radius=t=>{
   const u=n===5?(t<=.5?t*2:t*2-1):t
   const arc=1-(1-u)**(1+.75*p.curve/.58)
   return r+(E-r)*(n===1?t:n===5?(t<=.5?.47*arc:.47+.53*arc):arc)
  }
  let profile=[0,.09,.22,.38,.5,.61,.76,.9,1].map(t=>[t,radius(t)])
  if(n===4){
   depth=L*(.63+.37*p.extension)
   profile=[[0,r],[.16,radius(.16)],[.38,radius(.38)],[.6,radius(.6)]]
  }
  function shell(points,m){
   let rows=points.map(([t,w])=>[-t*L,w,K])
   lathe([...rows,...rows.slice().reverse().map(([y,w],j)=>[y,w+lip,j?m:F]),[rows[0][0],rows[0][1],S]])
  }
  shell(profile,A)
  for(let [t,w] of profile.slice(1))hoop(-L*t,w+lip,lip*.69,t===.9||t===.5?C:S)
  if(n===4){
   group='Extension'
   const t=.55-.37*(1-p.extension)
   shell([[t,radius(.6)+lip*2.7],[t+.2,(E+radius(.6))*.5+lip*2.7],[t+.45,E+lip*2.7]],S)
   hoop(-t*L,radius(.6)+lip*3.7,lip*1.35,'amber')
  }
  if(n===9)lathe([[-L*.84,0],[-L*.76,E*.27,S],[-L*.55,E*.32,C],[-L*.29,r*.54,K],[0,r*.59,S]])
 }else if(n===7){
  for(let k of [-1,1]){
   box(0,-L*.15,k*E*.25,2*E,.3*L,E*.21,S)
   rod([0,-L*.26,k*.22*E],[0,-L*.96,0],1.39*E,C,4,.13*E)
   for(let j=-4;j<=4;j++)box(j*E*.211,-L*.14,k*.385*E,E*.125,.26*L,.09*E,K)
  }
  box(0,-L*.04,0,2*E,.1*L,E*.6,A)
 }else if(n===11){
  for(let j=0;j<5;j++){
   let t=j/4,w=r+(E-r)*(.44+.56*t)
   hoop(-(.08+.84*t)*L,w,min(E*.15,L*.12),j%2?color:S)
   if(j)for(let k=0;k<4;k++)rod(at(w,-(.08+.84*t)*L,k*PI/2),at(w-(E-r)*.14,-(.08+.84*(t-.25))*L,k*PI/2),.038*E,A)
  }
  disk(-L*.09,L*.09,r+(E-r)*.44,K);disk(-L*.105,L*.019,r,'ice')
 }else{
  const tip=n===8?.43:n===6?.12:.025
  lathe([[-L,0],[-L,E*tip,S],[-.83*L,E*(tip+.1),C],[-.28*L,E*(n===10?.43:.69),S],[0,E*.72,K],[0,0,K]])
  lathe([[-L*.32,E],[-L*.32,.8*E,F],[0,.72*E,K],[0,E,S],[-L*.32,E,A]])
  hoop(-L*.14,E,lip*1.6,color)
 }
 group='Collar'
 disk(-neck,neck*2,r+lip*1.5,S)
 const count=only?1:chamberCount(p)
 const width=max(E*1.25,R*1.96),pitch=width*2.08
 const row=p.mount===0&&p.layout===3
 const ringRadius=count===1?0:pitch/(2*sin(PI/count))
 const local=Array.from({length:count},(_,j)=>row?[(j-(count-1)/2)*pitch,0,0]:at(ringRadius,0,T*j/count+(count===4?PI/4:0)))
 const span=(row?(count-1)*pitch:2*ringRadius)+pitch
 const engines=ringPoints(only?[1]:p.cluster??[1]).map(({x,z})=>[x*span,0,z*span])
 const centers=engines.flatMap(origin=>local.map(offset=>add(origin,offset)))
 const accents=[['amber'],['blue','red'],['blue','red','amber'],['mint','violet','mint','violet']][p.propellant]
 if(!only){
  group='Chamber'
  const form=[[.8,1,1,.86],[.63,.8,1,.97],[.66,.97,.97,.64],[.9,1,1,.9]][p.shape]
  lathe([[0,r],[.09*H,R*form[0],C],[.26*H,R*form[1],S],[.74*H,R*form[2],s==='solid'?W:A],[.9*H,R*form[3],S],[H,R*.71,K],[H,0,S]],p.shape===3?8:seg)
  const d=min(.09*R,.04*H)
  for(const [t,f] of [[.26,1],[.74,2],[.9,3]])hoop(H*t,R*form[f],d,F,p.shape===3?8:seg)
  group='Machinery'
  let pumps=[0,2,2,1,1,2,4,3,2,3,4][i]
  if(s==='liquid'||s==='hybrid'||s==='gas'){
   if(s!=='liquid')pumps=s==='gas'?i%3:i+1
   const total=pumps?max(pumps,accents.length):0
   for(let j=0;j<total;j++){
    const a=j*T/total-.99+i*.31,pt=(w,t)=>at(w*R,t*H,a),m=accents[j%accents.length]
    const [x,,z]=pt(1.29,0),b=.22+(i+j)%3*.065
    disk(H*b,H*.49,R*.29,S,10,x,z)
    for(let k=0;k<3;k++)disk(H*(b+.07+k*.136),.053*H,.32*R,k===1?m:K,10,x,z)
    rod(pt(.67,.84),pt(1.29,b+.42),R*.112,F)
    rod(pt(.58,.08),pt(1.3,b+.04),R*.088,C)
    if(i===1||i===10)box(x,H*.56,z,.69*R,.25*H,.54*R,m)
   }
   for(let j=0;j<accents.length;j++){
    let a=j*T/accents.length+1.14
    let route=[at(.73*R,.93*H,a),at(1.18*R,.82*H,a),at(1.19*R,.24*H,a),at(.68*R,.08*H,a)]
    for(let k=1;k<4;k++)rod(route[k-1],route[k],.065*R,accents[j])
   }
   if(s==='hybrid')for(let j=0;j<4;j++)hoop((.32+j*.1)*H,R,d,W)
  }else{
   const bands=({solid:1+i,pulse:3+i*3,ion:2,plasma:4,thermal:3,reactor:2,atomic:4,bimodal:4,fusion:5,exotic:3})[s]+i%3
   const exotic=['fusion','exotic','plasma'].includes(s)
   for(let j=0;j<bands;j++)hoop(H*(.18+.63*(j+.5)/bands),R*(exotic?1.26:1.04),min(.32*H/bands,.16*R),j%2?F:color)
   const fins=s==='solid'?4:6+2*(i%5)
   for(let j=0;j<fins;j++){
    const a=j*T/fins
    rod(at(.82*R,.13*H,a),at((exotic?1.24:1.04)*R,.28*H,a),.08*R,S,4)
    rod(at((exotic?1.24:1.04)*R,.28*H,a),at((exotic?1.24:1.04)*R,.81*H,a),R*(s==='solid'?.06:.12),j%3?S:color,4,R*(exotic?.23:.12))
   }
   if(['reactor','atomic','bimodal'].includes(s))for(let j=0;j<10;j++)rod(at(1.32*R,.22*H,j*T/10),at(1.32*R,.75*H,j*T/10),.12*R,K,4,.43*R)
  }
  group='Frame'
  for(let j=0;j<4;j++){
   let a=j*PI/2+.24
   rod(at(R*.65,H*.18,a),at(1.58*R,H,a),R*.066,S)
  }
  disk(H,.08*H,R*1.73,A);hoop(1.062*H,R*1.73,d*.8,color)
  for(let j=0;j<accents.length;j++)hoop(H*(1.008+.033*j/accents.length),R*1.73,min(.026*H,.048*R)/accents.length,accents[j])
  if(p.housing){
   group='Housing'
   const bottom=p.housing===1?1.81:1.07
   lathe([[.08*H,R*bottom],[.28*H,1.82*R,S],[.36*H,1.82*R,color],[.93*H,1.82*R,W],[1.08*H,1.72*R,S],[1.08*H,0,K]])
   for(let j=0;j<accents.length;j++)hoop((.81+j*.12/accents.length)*H,1.82*R,.058*H/accents.length,accents[j])
  }
 }
 const instances=[]
 for(const [j,pos] of centers.entries()){
  for(const name of Object.keys(parts))instances.push({name,origin:pos})
  markers.push({name:'Exit_'+j,origin:add(pos,[0,-depth,0])})
 }
 let top=only?0:H*1.08
 if(count>1){
  group='Carrier'
  if(p.layout===5||p.layout===4)disk(top,R*.37,ringRadius+1.74*R,p.layout===5?W:A,32)
  else for(const pos of local)rod(add(pos,[0,top,0]),[0,top,0],.48*R,S,4,.24*R)
  disk(top,R*.43,1.2*R,S);top+=R*.43
  for(const origin of engines)instances.push({name:group,origin})
 }
 if(engines.length>1){
  group='Cluster'
  const outer=Math.hypot(...engines[0])+span*.47
  disk(top,R*.22,outer,A,64)
  hoop(top+R*.12,outer,R*.15,F,64)
  // Braces and colour-coded rails follow the same rings as the exit markers.
  const rails=ringPoints(p.cluster)
  for(const [j,{radius,ring}] of rails.entries()){
   if(!radius||rails[j-1]?.ring===ring)continue
   hoop(top-R*.045,radius*span,R*.15,['mint','amber','violet','ice'][ring%4],64)
  }
  for(let j=0;j<12;j++){
   const a=j*T/12
   rod(at(outer*.11,top-R*.045,a),at(outer*.98,top-R*.045,a),.08*R,S,4)
  }
  disk(top-R*.1,R*.1,outer*.125,K,32)
  top+=R*.22
  instances.push({name:group,origin:[0,0,0]})
 }
 if(p.mount&&!only){
  group='Bracket'
  const x=max(...centers.map(v=>v[0]))+width
  box(x/2,top+R*.15,0,x,.32*R,R,A);box(x,top,0,R*.25,R*1.64,R*1.75,S)
  instances.push({name:group,origin:[0,0,0]});markers.push({name:'Mount',origin:[x+R*.125,top,0]})
 }else markers.push({name:'Mount',origin:[0,top,0]})
 markers.push({name:'Seat',origin:[0,0,0]})
 return {parts,instances,markers,p}
}
export function glb(model){
 const {parts,instances,markers,p}=model
 const doc={asset:{version:'2.0',generator:'Eonward Visual Kit'},scene:0,materials:[],meshes:[],accessors:[],bufferViews:[],nodes:[],extras:{visual:p}}
 let size=0,chunks=[],keys=Object.keys(parts),mats=[]
 function acc(arr,idx=false){
  const v=idx?new Uint16Array(arr):new Float32Array(arr.flat())
  const a={bufferView:chunks.length,componentType:idx?5123:5126,count:arr.length,type:idx?'SCALAR':'VEC3'}
  if(!idx)for(let f of ['min','max'])a[f]=[0,1,2].map(j=>Math[f](...arr.map((_,k)=>v[k*3+j])))
  doc.bufferViews.push({buffer:0,byteOffset:size,byteLength:v.byteLength})
  chunks.push(new Uint8Array(v.buffer));size=(size+v.byteLength+3)&~3
  return doc.accessors.push(a)-1
 }
 for(const [name,groups] of Object.entries(parts)){
  const primitives=[]
  for(const [m,tris] of Object.entries(groups)){
   if(!mats.includes(m)){
    mats.push(m)
    const rgb=palette[m].match(/../g).map(x=>(parseInt(x,16)/255)**2.2)
    doc.materials.push({name:m,doubleSided:true,pbrMetallicRoughness:{baseColorFactor:[...rgb,1],metallicFactor:m==='ceramic'?.18:.61,roughnessFactor:.36}})
   }
   let pos=[],norm=[],ix=[],lut=new Map()
   for(let [a,b,c,n] of tris)for(let v of [a,b,c]){
    const key=[...v,...n].join(',')
    if(!lut.has(key)){lut.set(key,pos.length);pos.push(v);norm.push(n)}
    ix.push(lut.get(key))
   }
   primitives.push({material:mats.indexOf(m),indices:acc(ix,true),attributes:{POSITION:acc(pos),NORMAL:acc(norm)}})
  }
  doc.meshes.push({name,primitives})
 }
 instances.forEach(({name,origin},i)=>doc.nodes.push({name:name+'_'+i,mesh:keys.indexOf(name),translation:mul(origin,p.scale),scale:[p.scale,p.scale,p.scale]}))
 markers.forEach(({name,origin})=>doc.nodes.push({name,translation:mul(origin,p.scale)}))
 doc.scenes=[{nodes:doc.nodes.map((_,i)=>i)}];doc.buffers=[{byteLength:size}]
 const json=new TextEncoder().encode(JSON.stringify(doc)),len=(json.length+3)&~3,out=new Uint8Array(28+len+size)
 out.set(new Uint8Array(new Uint32Array([0x46546c67,2,out.length,len,0x4e4f534a]).buffer))
 out.fill(32,20,20+len);out.set(json,20)
 out.set(new Uint8Array(new Uint32Array([size,0x004e4942]).buffer),20+len)
 chunks.forEach((v,i)=>out.set(v,28+len+doc.bufferViews[i].byteOffset))
 return out
}
