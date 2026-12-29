import {layouts,ringMap,engineCount,chamberCount,parseRings,setCluster,maxOutlets} from './clusters.js'
// Adapted from the Eonward Engine Studio editor. The kit owns geometry and export.
import {engine as sketch} from './drawing.js'
import {visualFor,applyVisual,studioRanges,switchArchitecture} from './studio-design.js'
import {paintExhaust,previewState} from './exhaust.js'
import {build,glb,preset,presets,nozzles,palette} from './engine-kit.js'

const families=new Map()
for(const item of presets)for(const family of [item.family,item.also].filter(Boolean)){
 if(!families.has(family))families.set(family,[])
 families.get(family).push(item)
}
const names=['Ciekłe','Stałopaliwowe','Hybrydowe','Detonacyjne','Gazowe i termiczne','Elektrostatyczne',
 'Elektrotermiczne','Elektromagnetyczne','Jądrowe termiczne','Jądrowe elektryczne','Jądrowe dwutrybowe','Fuzyjne','Egzotyczne i międzygwiezdne']
const labels=Object.fromEntries([...families.keys()].map((f,i)=>[f,names[i]]))
const choices={
 propellant:['Jednoskładnikowe','Dwuskładnikowe','Trójskładnikowe','Wielotrybowe'],
 shape:['Cylindryczna','Zwężana','Zaokrąglona','Wielościenna'],
 layout:['Jedna komora','Dwie komory','Cztery komory · RD','Szereg komór','Pierścień komór','Moduł zintegrowany'],
 housing:['Odsłonięty','Osłona','Zwężona osłona'],mount:['Osiowe','Boczne']
}
const code=n=>String(n).padStart(2,'0')
const lengths=[0,1.3,1.65,2.95,2.75,2.2,1.1,.97,.76,1.5,1.64,1.25]
const components=['Korpus','Krótka dysza','Długa dysza','Klatka nośna','Osprzęt','Przewody','Osłona termiczna','Napęd elektryczny','Napęd jądrowy']
const byId=id=>presets.find(p=>p.id===id)

async function readRecipe(file){
 if(file.size>2*1024*1024)throw Error('Plik modelu przekracza 2 MB.')
 const bytes=await file.arrayBuffer()
 const view=new DataView(bytes)
 let recipe
 if(bytes.byteLength>=20&&view.getUint32(0,true)===0x46546c67){
  const length=view.getUint32(12,true)
  if(view.getUint32(4,true)!==2||view.getUint32(8,true)!==bytes.byteLength||
     length>bytes.byteLength-20||view.getUint32(16,true)!==0x4e4f534a)throw Error('Niepoprawny plik GLB.')
  recipe=JSON.parse(new TextDecoder().decode(bytes.slice(20,20+length))).extras?.visual
 }else recipe=JSON.parse(new TextDecoder().decode(bytes))
 if(!byId(recipe?.id)||('compact' in recipe&&typeof recipe.compact!=='boolean'))
  throw Error('Wybierz JSON lub GLB z ustawieniami Engine Studio.')
 return build(recipe).p
}

export function mountStudio({root,draft,catalog,change,ic,toast,error}){
 const find=s=>root.querySelector(s)
 const sidebar=find('#studioControls')
 const stage=find('#studioStage')
 let state=visualFor(draft.design,draft.visual)
 let family=byId(state.id).family,tab='nozzle',model
 const camera={yaw:.46,pitch:state.cluster?-.95:-.29,zoom:1}
 const canvas=find('canvas')
 const preview=find('#studioPreview')
 const cutaway=find('#studioCutaway'),toggle=find('#studioSection')
 function drawCutaway(){
  if(!cutaway.hidden)cutaway.innerHTML=sketch(draft.design,performanceData,
   (showPreview&&performanceData)||trial?.power>0,catalog.taperRatio)
 }
 toggle.onclick=()=>{
  cutaway.hidden=!cutaway.hidden
  toggle.setAttribute('aria-pressed',String(!cutaway.hidden))
  drawCutaway()
 }
 let frame,scene,trial,performanceData,showPreview=false,last=0
 function request(){
  scene=null
  find('#studioBottom').setAttribute('aria-pressed',String(camera.pitch===-Math.PI/2))
  schedule()
 }
 function schedule(){
  if(!frame)frame=requestAnimationFrame(render)
 }
 function render(now){
  frame=0
  if(!canvas.isConnected)return
  const playing=showPreview&&performanceData
  if(playing)schedule()
  const effect=playing?previewState(performanceData):trial
  if(scene&&playing&&now-last<40)return
  last=now
  if(!scene||scene.firing!==!!effect)scene=draw(canvas,model,camera,!!effect)
  if(scene&&effect)paintExhaust(scene,effect,now/1000)
 }
 function togglePreview(on){
  showPreview=on
  preview.setAttribute('aria-pressed',String(on))
  drawCutaway()
  schedule()
 }
 preview.onclick=()=>togglePreview(!showPreview)
 const observer=new ResizeObserver(request)
 observer.observe(canvas)
 function resetCamera(){
  Object.assign(camera,{yaw:.46,pitch:state.cluster?-.95:-.29,zoom:1})
  request()
 }
 function update(key){
  if(key){
   if(key==='recipe'){
    const architecture=state.id.startsWith('SRM-')?'SolidMotor':state.id==='LRE-01'?'PressureFed':
     state.id.startsWith('LRE-')?'TurbopumpOpenExhaust':draft.design.architecture
    switchArchitecture(draft,architecture,catalog.defaults)
   }
   state=applyVisual(draft,state,key,catalog.limits)
   change()
  }
  model=build(state)
  state=model.p
  const item=byId(state.id)
  const units=engineCount(state.cluster),bores=chamberCount(state)
  find('#studioCode').textContent=state.id+'  /  NZ-'+code(state.nozzle)+'  ·  '+units+' × '+bores+' KOM.'
  find('#studioLayout').textContent=state.cluster?'Układ '+state.cluster.join('+'):'Układ silników'
  find('#studioName').textContent=item.name+(item.code?' · '+item.code:'')
  find('#studioAssign').hidden=!!draft.visual
  find('#studioDetach').hidden=!draft.visual
  let low=Infinity,high=-Infinity,count=0
  for(const groups of Object.values(model.parts))for(const tris of Object.values(groups))
   for(const [a,b,c] of tris){
    low=Math.min(low,a[1],b[1],c[1]);high=Math.max(high,a[1],b[1],c[1])
   }
  for(const {name} of model.instances)for(const list of Object.values(model.parts[name]))count+=list.length
  find('#studioSize').textContent=((high-low)*state.scale).toLocaleString('pl-PL',{minimumFractionDigits:2,maximumFractionDigits:2})+' m'
  find('#studioCount').textContent=count.toLocaleString('pl-PL')+' trójkątów'
  request()
 }
 function controls(){
  sidebar.replaceChildren()
  const d=draft.design,solid=d.architecture==='SolidMotor'
  const ranges=studioRanges(draft,state,catalog.limits)
  const refresh=[]
  function label(title){
   const el=document.createElement('label')
   el.textContent=title
   sidebar.append(el)
   return el
  }
  function select(key,title,items,selected,apply){
   const el=document.createElement('select')
   el.id='studio-'+key
   for(const [value,name] of items)el.add(new Option(name,value))
   el.value=selected
   el.onchange=()=>{apply(el.value);update(['preset','family'].includes(key)?'recipe':key);controls();find('#'+el.id)?.focus({preventScroll:true})}
   label(title).append(el)
  }
  function pick(id){
   const next=preset(id)
   setCluster(next,state.cluster)
   state=next;camera.zoom=1
  }
  function choice(key,title){
   const items=[...choices[key].entries()]
   const max=Math.floor(maxOutlets/engineCount(state.cluster))
   select(key,title,key==='layout'?items.filter(([i])=>[1,2,4,3,3,3][i]<=max):items,state[key],value=>{
    state[key]=+value
    if(key==='layout'&&state.layout>=3)state.count=Math.min(state.count,max)
   })
  }
  function range(key,title){
   const l=label(title),el=document.createElement('input'),o=document.createElement('output')
   el.type='range';el.id='studio-'+key
   el.setAttribute('aria-label',title)
   const display=()=>{
    const [min,max]=ranges[key]
    el.min=min;el.max=max;el.step=key==='count'?1:['curve','extension','scale'].includes(key)?.01:'any'
    el.value=state[key]
    el.style.setProperty('--pct',100*(el.value-min)/(max-min||1)+'%')
    const mm={diameter:solid?d.grainOuterDiameterMm:d.chamberDiameterMm,
     height:state.height*state.scale*1000*(state.compact?.72:1),length:d.nozzleLengthMm,
     exit:d.exitDiameterMm,throat:d.throatDiameterMm}[key]
    o.textContent=mm!=null?mm.toLocaleString('pl-PL',{maximumFractionDigits:2})+' mm':
     key==='count'?el.value:Math.round(el.value*100)+'%'
    el.setAttribute('aria-valuetext',o.textContent)
   }
   el.oninput=()=>{
    state[key]=+el.value
    update(key)
    Object.assign(ranges,studioRanges(draft,state,catalog.limits))
    refresh.forEach(fn=>fn())
   }
   refresh.push(display)
   display();l.append(o,el)
  }
  if(tab!=='formation'){
   select('family','Rodzina modelu',Object.entries(labels),family,v=>{family=v;pick(families.get(v)[0].id)})
   select('preset','Model 3D',families.get(family).map(p=>[p.id,p.id+' · '+p.name]),state.id,pick)
   select('fuel','Paliwo',(solid?catalog.solids:catalog.liquids).map(f=>[f.id,f.label]),d.propellantId,v=>d.propellantId=v)
  }
  const tabs=document.createElement('div')
  tabs.className='seg'
  for(const [key,title] of Object.entries({nozzle:'Dysza',chamber:'Komora',assembly:'Montaż',formation:'Układ'})){
   const b=document.createElement('button')
   b.dataset.group=key;b.textContent=title;b.className=tab===key?'active':''
   b.onclick=()=>{tab=key;controls();sidebar.parentElement.scrollTop=0;find('[data-group='+key+']').focus({preventScroll:true})}
   tabs.append(b)
  }
  sidebar.append(tabs)
  const n=state.nozzle
  if(tab==='formation'){
   const rings=state.cluster??[1],units=engineCount(rings),bores=chamberCount(state)
   function formation(next,n){
    setCluster(state,next)
    state.layout=n===1?0:n===2?1:n===4?2:4
    if(state.layout===4)state.count=n
    update('formation')
    Object.assign(camera,{yaw:0,pitch:n===1&&engineCount(next)===1?-.29:-1.15,zoom:1})
    controls()
   }
   const summary=document.createElement('div')
   summary.className='formationSummary'
   summary.innerHTML=ringMap(rings,bores)+`<div><b>${units} × ${bores} · ${units*bores} wyl.</b><small>Silniki × komory na silnik</small></div>`
   sidebar.append(summary)
   const tiles=document.createElement('div')
   tiles.className='formationTiles'
   for(const [name,pattern,n=1] of [...layouts.slice(0,3),['RD · 4 kom.',[1],4],...layouts.slice(3)]){
    if(n>1&&solid)continue
    const button=document.createElement('button')
    button.type='button';button.dataset.pattern=n>1?'rd':pattern.join('+')
    button.setAttribute('aria-pressed',String(n===bores&&rings.join('+')===pattern.join('+')))
    button.innerHTML=ringMap(pattern,n)+`<span>${name}<small>${n>1?'1 × 4':pattern.join('+')}</small></span>`
    button.onclick=()=>formation(pattern,n)
    tiles.append(button)
   }
   sidebar.append(tiles)
   const editor=document.createElement('form')
   editor.className='ringEditor'
   editor.innerHTML=`<label>Własne pierścienie<input id="studio-rings" type="text" maxlength="32" value="${rings.join('+')}" required></label>
    <label>Komory / silnik<input id="studio-bores" type="number" min="1" max="${maxOutlets}" value="${bores}" ${solid?'disabled':''} required></label>
    <small>Od zewnątrz do środka, np. 12+6+1 · do 64 wylotów</small>
    <button id="studioApplyRings" type="submit">Zastosuj układ</button>`
   editor.onsubmit=e=>{
    e.preventDefault()
    const n=solid?1:Number(find('#studio-bores').value)
    try{formation(parseRings(find('#studio-rings').value,n),n)}catch(e){error(e)}
   }
   sidebar.append(editor)
  }else if(tab==='nozzle'){
   select('nozzle','Profil dyszy',nozzles.map((t,i)=>[i+1,'NZ-'+code(i+1)+' · '+t]),n,v=>{state.nozzle=+v;state.length=lengths[v]})
   range('exit','Szerokość wylotu');range('length','Długość')
   range('throat','Średnica gardzieli')
   if([2,3,4,5,9].includes(n))range('curve','Krzywizna')
   if(n===4)range('extension','Wysunięcie')
  }else if(tab==='chamber'){
   choice('shape','Kształt komory');range('diameter',solid?'Średnica ziarna':'Średnica komory');range('height',solid?'Długość ziarna':'Długość komory')
   choice('propellant','Oznaczenia paliwa')
  }else{
   if(!solid)choice('layout','Komory jednego silnika')
   if(state.layout>=3)range('count','Liczba komór')
   choice('housing','Osprzęt');choice('mount','Mocowanie')
   const l=label('Wariant skrócony'),el=document.createElement('input')
   el.type='checkbox';el.id='studio-compact';el.checked=state.compact
   el.onchange=()=>{state.compact=el.checked;update('compact');controls()}
   l.append(el)
   range('scale','Skala modelu')
  }
 }
 function replace(recipe){
  state=recipe;family=byId(state.id).family;resetCamera();update('recipe');controls()
 }
 function save(data,name){
  const link=document.createElement('a')
  link.download=name;link.href=URL.createObjectURL(new Blob([data],{type:name.endsWith('.glb')?'model/gltf-binary':'application/json'}))
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),3000)
 }
 find('#studioReset').onclick=()=>replace(preset(state.id))
 find('#studioAssign').onclick=()=>update('assign')
 find('#studioDetach').onclick=()=>{
  delete draft.visual;change();state=visualFor(draft.design);family=byId(state.id).family
  update();controls();toast('Odłączono model od szkicu')
 }
 find('#studioSave').onclick=()=>save(JSON.stringify(state,null,2),state.id+'.json')
 find('#studioGlb').onclick=()=>save(glb(model),state.id+'.glb')
 find('#studioNozzle').onclick=()=>save(glb(build(state,true)),'NZ-'+code(state.nozzle)+'.glb')
 find('#studioLoad').onclick=()=>find('#studioFile').click()
 find('#studioFile').onchange=async e=>{
  const file=e.target.files[0];e.target.value=''
  if(!file)return
  try{
   const recipe=await readRecipe(file)
   if(stage.isConnected){replace(recipe);toast('Wczytano model '+recipe.id)}
  }catch{error(Error('Nie udało się odczytać ustawień. Wybierz JSON lub GLB z Engine Studio i sprawdź zakresy parametrów.'))}
 }
 find('#studioParts').innerHTML=components.map((name,i)=>{
  const id='ENG-'+code(i+1)
  return `<a href="./${id}.glb" download>${ic('download')}${id} · ${name}</a>`
 }).join('')
 function orbit(dx,dy){
  camera.yaw-=dx*.01;camera.pitch=Math.max(-1.55,Math.min(1.55,camera.pitch+dy*.01));request()
 }
 function zoom(factor){camera.zoom=Math.min(4,Math.max(.4,camera.zoom*factor));request()}
 canvas.onpointerdown=e=>canvas.setPointerCapture(e.pointerId)
 canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))orbit(e.movementX,e.movementY)}
 canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.001))}
 canvas.ondblclick=resetCamera
 canvas.onkeydown=e=>{
  const moves={ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,-12],ArrowDown:[0,12]}
  if(moves[e.key]){e.preventDefault();orbit(...moves[e.key])}
  if(e.key==='Home')resetCamera()
 }
 find('#studioLayout').onclick=()=>{tab='formation';controls();sidebar.parentElement.scrollTop=0}
 find('#studioBottom').onclick=()=>{
  if(camera.pitch===-Math.PI/2)resetCamera()
  else{Object.assign(camera,{yaw:0,pitch:-Math.PI/2,zoom:1});request()}
 }
 find('#studioFit').onclick=resetCamera
 find('#studioIn').onclick=()=>zoom(1.2)
 find('#studioOut').onclick=()=>zoom(1/1.2)
 find('#studioExpand').onclick=()=>stage.classList.toggle('expanded')
 update();controls()
 return {
  dispose(){observer.disconnect();cancelAnimationFrame(frame)},
  setPerformance(p){performanceData=p;preview.disabled=!p;drawCutaway();schedule()},
  setTrial(effect){
   const changed=(trial?.power>0)!==(effect?.power>0)
   trial=effect
   preview.disabled=!!trial||!performanceData
   if(changed)drawCutaway()
   if(effect&&showPreview)togglePreview(false)
   schedule()
  }
 }
}

// Software rasterizer from Editor.html, also runs on machines without WebGL.
function draw(canvas,model,{pitch,yaw,zoom},firing){
 const {min,max,sin,cos}=Math
 const ctx=canvas.getContext('2d')
 const ratio=min(2,Math.sqrt(1500000/max(1,canvas.clientWidth*canvas.clientHeight)))
 const w=canvas.width=Math.round(canvas.clientWidth*ratio),h=canvas.height=Math.round(canvas.clientHeight*ratio)
 if(!w||!h)return
 const im=ctx.createImageData(w,h),pixels=new Uint32Array(im.data.buffer),depth=new Float32Array(w*h).fill(-Infinity)
 const sy=sin(yaw),cy=cos(yaw),sp=sin(pitch),cp=cos(pitch)
 function rotate([x,y,z]){const u=x*sy+z*cy;return [cy*x-sy*z,sp*u-cp*y,sp*y+cp*u]}
 // Transform and shade each unique mesh once. Instances only translate it.
 const meshes={},instances=[]
 let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity
 for(const [name,groups] of Object.entries(model.parts)){
  const tris=[]
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity
  function vertex(v){
   const q=rotate(v)
   left=min(left,q[0]);top=min(top,q[1]);right=max(right,q[0]);bottom=max(bottom,q[1])
   return q
  }
  for(const [m,list] of Object.entries(groups)){
   const rgb=palette[m].match(/../g).map(x=>parseInt(x,16))
   for(const [a,b,c,n] of list){
    let [nx,ny,nz]=rotate(n)
    if(nz<0){nx=-nx;ny=-ny;nz=-nz}
    const diffuse=.45+.59*max(0,-nx*.54-ny*.73+nz*.42)+.23*max(0,nx)
    const spec=110*max(0,-nx*.36-ny*.46+nz*.811)**25+45*(1-nz)**3
    const [r,g,blue]=rgb.map(x=>min(255,x*diffuse+spec)|0)
    tris.push([vertex(a),vertex(b),vertex(c),0xff000000|blue<<16|g<<8|r])
   }
  }
  meshes[name]={left,top,right,bottom,tris}
 }
 for(const {origin,name} of model.instances){
  const [x,y,z]=rotate(origin),mesh=meshes[name]
  x0=min(x0,x+mesh.left);x1=max(x1,x+mesh.right)
  y0=min(y0,y+mesh.top);y1=max(y1,y+mesh.bottom)
  instances.push({x,y,z,mesh})
 }
 const outlets=model.markers.filter(m=>m.name.startsWith('Exit_')).map(m=>rotate(m.origin))
 const radius=model.p.exit/2
 const length=min(radius*6,max(radius*2,(y1-y0)*.95))
 if(firing)y1=max(y1,...outlets.map(([,y])=>y+length*cp+radius*Math.abs(sp)))
 const scale=zoom*min(w*.85/(x1-x0),(h*.87)/(y1-y0)),dx=w/2-(x0+x1)*scale/2,dy=h/2-(y0+y1)*scale/2
 for(const {x:ox,y:oy,z:oz,mesh} of instances){
  const tx=dx+ox*scale,ty=dy+oy*scale
  if(tx+mesh.right*scale<0||tx+mesh.left*scale>w||ty+mesh.bottom*scale<0||ty+mesh.top*scale>h)continue
  for(const [a,b,c,color] of mesh.tris){
   const ax=tx+a[0]*scale,ay=ty+a[1]*scale
   const ux=(b[0]-a[0])*scale,uy=(b[1]-a[1])*scale,vx=(c[0]-a[0])*scale,vy=(c[1]-a[1])*scale,det=ux*vy-uy*vx
   if(Math.abs(det)<.001)continue
   const left=max(0,Math.ceil(ax+min(0,ux,vx))),right=min(w-1,ax+max(0,ux,vx))
   const top=max(0,Math.ceil(ay+min(0,uy,vy))),bottom=min(h-1,ay+max(0,uy,vy))
   for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
    const u=((x-ax)*vy-(y-ay)*vx)/det,v=(ux*(y-ay)-uy*(x-ax))/det
    if(u<0||v<0||u+v>1)continue
    const z=oz+a[2]+u*(b[2]-a[2])+v*(c[2]-a[2]),j=x+y*w
    if(z>depth[j]){depth[j]=z;pixels[j]=color}
   }
  }
 }
 ctx.putImageData(im,0,0)
 return {ctx,im,depth,firing,scale,cp,sp,radius:radius*scale,length:length*scale,
  outlets:outlets.map(([x,y,z],i)=>[dx+x*scale,dy+y*scale,z,1+Math.floor(i/chamberCount(model.p))]).sort((a,b)=>a[2]-b[2])}
}

export const studioPanels=(ic,header)=>`
 <aside class="panel col">
  ${header('settings','Parametry silnika',`<button id="studioReset" class="ghost" title="Przywróć ustawienia modelu" aria-label="Przywróć ustawienia modelu">${ic('refresh')}</button>`)}
  <div class="scroll grow">
   <div id="studioControls"></div>
   <details class="parts"><summary>Komponenty GLB · 9</summary><div id="studioParts"></div></details>
  </div>
  <div class="studioNote">Układ określa liczbę silników. Montaż zmienia komory jednego silnika. W przekroju 2D widać jedną z nich.</div>
 </aside>
 <section class="panel col" id="studioStage">
  <div class="studioTop row between">
   <div><div class="caps aqua" id="studioCode"></div><h2 id="studioName"></h2></div>
   <div class="row">
    <button id="studioLayout"></button>
    <button id="studioAssign">Przypisz do szkicu</button><button id="studioDetach" class="ghost" title="Odłącz model od szkicu">Odłącz</button>
    <button id="studioExpand" title="Zmień rozmiar widoku (Esc)" aria-label="Zmień rozmiar widoku">${ic('expand')}</button>
   </div>
  </div>
  <div class="studioViewport grow">
   <canvas tabindex="0" aria-label="Model silnika 3D. Przeciągnij lub użyj strzałek. Home przywraca widok."></canvas>
   <div class="studioScale"><strong id="studioSize"></strong><small id="studioCount"></small></div>
   <div class="studioTools">
    <button id="studioBottom" aria-pressed="false" title="Widok od strony dysz">Spód</button>
    <button aria-label="Pomniejsz" id="studioOut">−</button>
    <button title="Dopasuj widok" aria-label="Dopasuj widok" id="studioFit">${ic('refresh')}</button>
    <button aria-label="Powiększ" id="studioIn">+</button>
   </div>
  </div>
  <div id="studioCutaway" hidden></div>
  <div class="legend"><span>Przeciągnij, aby obrócić</span>
   <div class="row"><button id="studioSection" aria-pressed="false" aria-controls="studioCutaway">Przekrój 2D</button>
    <button id="studioPreview" aria-pressed="false" disabled>Podgląd strugi</button></div>
  </div>
  <div class="studioFiles row wrap">
   <input type="file" id="studioFile" accept=".json,.glb" hidden>
   <button id="studioLoad" title="Wczytaj model z JSON lub GLB Engine Studio">${ic('down')}Wczytaj</button>
   <button id="studioSave" title="Pobierz ustawienia modelu">${ic('save')}JSON</button>
   <button id="studioNozzle" title="Pobierz samą dyszę">${ic('download')}Dysza GLB</button>
   <button id="studioGlb">${ic('download')}Silnik GLB</button>
  </div>
 </section>`
