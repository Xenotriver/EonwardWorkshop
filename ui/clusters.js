// Ring order is outside in. Centres are spaced by at least one unit, both
// within a ring and between its neighbours. Launch.RingSpan uses the same radii.
export const maxOutlets=64
export const engineCount=rings=>rings?.reduce((a,b)=>a+b,0)??1
export const chamberCount=p=>[1,2,4,p.count,p.count,p.count][p.layout]
export const layouts=[
 ['Solo',[1]],['Duet · 1+1',[2]],['Trójkąt',[3]],['Kwadrat',[4]],
 ['Saturn V',[4,1]],['Heksagon',[6,1]],['Falcon 9',[8,1]],['Pierścienie',[12,6,1]],
 ['N1',[24,6]],['Super Heavy',[20,10,3]],['Korona',[24,18,12,6,1]]
]
export function checkRings(rings,chambers=1){
 if(!Array.isArray(rings)||!rings.length||rings.length>8||rings.some((n,i)=>
   !Number.isInteger(n)||n<(i===rings.length-1?1:2))||engineCount(rings)*chambers>maxOutlets)
  throw Error('Podaj do 8 pierścieni od zewnątrz. Tylko środek może mieć 1 silnik. Maksymalnie 64 wyloty.')
 return rings
}
export function parseRings(text,chambers=1){
 if(!/^\s*\d+(\s*\+\s*\d+)*\s*$/.test(text))throw Error('Podaj liczby rozdzielone znakiem +, np. 8+1.')
 const values=text.split('+').map(Number)
 return checkRings(values.length===2&&values.every(n=>n===1)?[2]:values,chambers)
}
export function ringPoints(rings){
 const points=[]
 let radius=0
 for(let i=rings.length-1;i>=0;i--){
  const n=rings[i]
  if(n>1)radius=Math.max(i===rings.length-1?0:radius+1,.5/Math.sin(Math.PI/n))
  const phase=n===4?Math.PI/4:n===2?0:-Math.PI/2+(i%2?Math.PI/n:0)
  points.unshift(...Array.from({length:n},(_,j)=>{
   const angle=phase+2*Math.PI*j/n
   return {x:radius*Math.cos(angle),z:radius*Math.sin(angle),ring:i,radius}
  }))
 }
 return points
}
export function ringMap(rings,chambers=1,subrings=null){
 const points=ringPoints(rings)
 const scale=46/(.5+points[0].radius)
 const colours=['#63dece','#ffad69','#b9acff','#88c9ff']
 const guides=[...new Set(points.map(p=>p.radius))].filter(Boolean).map(r=>
  `<circle r="${r*scale}" fill="none" stroke="#516578" stroke-width=".7" stroke-dasharray="2 2"/>`).join('')
 const group=ringPoints([chambers])
 const units=ringPoints(subrings??[1])
 const pitch=.94*scale/(2*units[0].radius+1)
 const spacing=.92*pitch/(2*group[0].radius+1)
 const dots=points.map(({x,z,ring})=>{
  const color=colours[ring%4]
  const outline=subrings?`<circle r="${.48*scale}" fill="#101a22" stroke="${color}" stroke-width=".35"/>`:''
  const motors=units.map(unit=>group.map(p=>
   `<circle cx="${unit.x*pitch+p.x*spacing}" cy="${unit.z*pitch+p.z*spacing}" r="${.43*spacing}" fill="${subrings?colours[unit.ring%4]:color}" stroke="#0f1920" stroke-width="${.05*spacing}"/>`).join('')).join('')
  return `<g transform="translate(${x*scale} ${z*scale})">${outline}${motors}</g>`
 }).join('')
 return `<svg viewBox="-50 -50 100 100" aria-hidden="true">${guides}${dots}</svg>`
}
export function setCluster(target,rings){
 if(engineCount(rings)>1)target.cluster=[...rings]
 else delete target.cluster
}
export function formationPicker(parent,current,apply,error){
 const select=document.createElement('select')
 select.setAttribute('aria-label','Układ silników')
 const active=(current??[1]).join('+')
 for(const [name,rings] of layouts)select.add(new Option(name+' · '+rings.join('+'),rings.join('+')))
 if(![...select.options].some(o=>o.value===active))select.add(new Option('Własny · '+active,active))
 select.value=active
 select.add(new Option('Własne pierścienie…','custom'))
 const input=document.createElement('input'),button=document.createElement('button')
 input.type='text';input.value=active;input.maxLength=32;input.setAttribute('aria-label','Pierścienie od zewnątrz')
 button.type='button';button.textContent='Zastosuj'
 input.hidden=button.hidden=true
 const submit=()=>{
  try{apply(parseRings(input.value))}catch(e){error(e)}
 }
 select.onchange=()=>{
  if(select.value!=='custom'){apply(parseRings(select.value));return}
  input.hidden=button.hidden=false;input.focus();input.select()
 }
 button.onclick=submit
 input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();submit()}}
 parent.append(select,input,button)
}
