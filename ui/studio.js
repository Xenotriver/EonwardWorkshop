// Adapted from the Eonward Engine Studio editor. The kit owns geometry and export.
import {build,glb,preset,presets,nozzles,limits,palette} from './engine-kit.js'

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
 layout:['Jedna komora','Dwie komory','Cztery komory','Wiele komór','Klaster silników','Moduł zintegrowany'],
 housing:['Odsłonięty','Osłona','Zwężona osłona'],mount:['Osiowe','Boczne']
}
const code=n=>String(n).padStart(2,'0')
const lengths=[0,1.3,1.65,2.95,2.75,2.2,1.1,.97,.76,1.5,1.64,1.25]
const components=['Korpus','Krótka dysza','Długa dysza','Klatka nośna','Osprzęt','Przewody','Osłona termiczna','Napęd elektryczny','Napęd jądrowy']
const byId=id=>presets.find(p=>p.id===id)
const defaults=d=>preset(({PressureFed:'LRE-01',SolidMotor:'SRM-01',TurbopumpOpenExhaust:'LRE-03'})[d.architecture])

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

export function mountStudio({root,draft,change,ic,toast,error}){
 const find=s=>root.querySelector(s)
 const sidebar=find('#studioControls')
 const stage=find('#studioStage')
 let state=draft.visual??defaults(draft.design)
 let family=byId(state.id).family,tab='nozzle',model
 const camera={yaw:.46,pitch:-.29,zoom:1}
 const canvas=find('canvas')
 let frame
 function request(){
  if(!frame)frame=requestAnimationFrame(()=>{
   frame=0
   if(canvas.isConnected)draw(canvas,model,camera)
  })
 }
 const observer=new ResizeObserver(request)
 observer.observe(canvas)
 function resetCamera(){
  Object.assign(camera,{yaw:.46,pitch:-.29,zoom:1})
  request()
 }
 function update(save=true){
  model=build(state)
  state=model.p
  if(save){
   draft.visual=structuredClone(state)
   change()
  }
  const item=byId(state.id)
  find('#studioCode').textContent=state.id+'  /  NZ-'+code(state.nozzle)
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
   el.onchange=()=>{apply(el.value);update();controls();find('#'+el.id)?.focus({preventScroll:true})}
   label(title).append(el)
  }
  function pick(id){state=preset(id);camera.zoom=1}
  function choice(key,title){
   select(key,title,choices[key].entries(),state[key],value=>state[key]=+value)
  }
  function range(key,title){
   const l=label(title),el=document.createElement('input'),o=document.createElement('output')
   const [min,max]=limits[key]
   el.type='range';el.id='studio-'+key;el.min=min;el.max=max;el.step=key==='count'?1:.01;el.value=state[key]
   el.setAttribute('aria-label',title)
   const display=()=>{
    el.style.setProperty('--pct',100*(el.value-min)/(max-min)+'%')
    o.textContent=key==='count'?el.value:['throat','curve','scale','extension'].includes(key)?
     Math.round(el.value*100)+'%':Number(el.value).toFixed(2).replace('.',',')+' m'
   }
   el.oninput=()=>{state[key]=+el.value;display();update()}
   display();l.append(o,el)
  }
  select('family','Rodzina modelu',Object.entries(labels),family,v=>{family=v;pick(families.get(v)[0].id)})
  select('preset','Model 3D',families.get(family).map(p=>[p.id,p.id+' · '+p.name]),state.id,pick)
  const tabs=document.createElement('div')
  tabs.className='seg'
  for(const [key,title] of Object.entries({nozzle:'Dysza',chamber:'Komora',assembly:'Montaż'})){
   const b=document.createElement('button')
   b.dataset.group=key;b.textContent=title;b.className=tab===key?'active':''
   b.onclick=()=>{tab=key;controls();find('[data-group='+key+']').focus({preventScroll:true})}
   tabs.append(b)
  }
  sidebar.append(tabs)
  const n=state.nozzle
  if(tab==='nozzle'){
   select('nozzle','Profil dyszy',nozzles.map((t,i)=>[i+1,'NZ-'+code(i+1)+' · '+t]),n,v=>{state.nozzle=+v;state.length=lengths[v]})
   range('exit','Szerokość wylotu');range('length','Długość')
   if([1,2,3,4,5,9,11].includes(n))range('throat','Szerokość gardzieli')
   if([2,3,4,5,9].includes(n))range('curve','Krzywizna')
   if(n===4)range('extension','Wysunięcie')
  }else if(tab==='chamber'){
   choice('shape','Kształt komory');range('diameter','Średnica');range('height','Wysokość')
   choice('propellant','Oznaczenia paliwa')
  }else{
   choice('layout','Układ')
   if(state.layout>=3)range('count','Liczba komór')
   choice('housing','Osprzęt');choice('mount','Mocowanie')
   const l=label('Wariant skrócony'),el=document.createElement('input')
   el.type='checkbox';el.id='studio-compact';el.checked=state.compact
   el.onchange=()=>{state.compact=el.checked;update()}
   l.append(el)
   range('scale','Skala modelu')
  }
 }
 function replace(recipe){
  state=recipe;family=byId(state.id).family;resetCamera();update();controls()
 }
 function save(data,name){
  const link=document.createElement('a')
  link.download=name;link.href=URL.createObjectURL(new Blob([data],{type:name.endsWith('.glb')?'model/gltf-binary':'application/json'}))
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),3000)
 }
 find('#studioReset').onclick=()=>replace(preset(state.id))
 find('#studioAssign').onclick=()=>update()
 find('#studioDetach').onclick=()=>{
  delete draft.visual;change();state=defaults(draft.design);family=byId(state.id).family
  update(false);controls();toast('Odłączono model od szkicu')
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
 find('#studioFit').onclick=resetCamera
 find('#studioIn').onclick=()=>zoom(1.2)
 find('#studioOut').onclick=()=>zoom(1/1.2)
 find('#studioExpand').onclick=()=>stage.classList.toggle('expanded')
 update(false);controls()
 return ()=>{observer.disconnect();cancelAnimationFrame(frame)}
}

// Software rasterizer from Editor.html, also runs on machines without WebGL.
function draw(canvas,model,{pitch,yaw,zoom}){
 const {min,max,sin,cos}=Math
 const ctx=canvas.getContext('2d')
 const ratio=min(2,Math.sqrt(1500000/max(1,canvas.clientWidth*canvas.clientHeight)))
 const w=canvas.width=Math.round(canvas.clientWidth*ratio),h=canvas.height=Math.round(canvas.clientHeight*ratio)
 if(!w||!h)return
 const im=ctx.createImageData(w,h),pixels=new Uint32Array(im.data.buffer),depth=new Float32Array(w*h).fill(-Infinity)
 const sy=sin(yaw),cy=cos(yaw),sp=sin(pitch),cp=cos(pitch)
 function rotate([x,y,z]){const u=x*sy+z*cy;return [cy*x-sy*z,sp*u-cp*y,sp*y+cp*u]}
 let tris=[],x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity
 for(const {origin,name} of model.instances)for(const [m,list] of Object.entries(model.parts[name])){
  const rgb=palette[m].match(/../g).map(x=>parseInt(x,16))
  for(let [a,b,c,n] of list){
   let [nx,ny,nz]=rotate(n)
   if(nz<0){nx=-nx;ny=-ny;nz=-nz}
   let diffuse=.45+.59*max(0,-nx*.54-ny*.73+nz*.42)+.23*max(0,nx)
   let spec=110*max(0,-nx*.36-ny*.46+nz*.811)**25+45*(1-nz)**3
   let [r,g,b1]=rgb.map(x=>min(255,x*diffuse+spec)|0)
   let pts=[a,b,c].map(v=>{let p=rotate([v[0]+origin[0],v[1]+origin[1],v[2]+origin[2]]);x0=min(x0,p[0]);y0=min(y0,p[1]);x1=max(x1,p[0]);y1=max(y1,p[1]);return p})
   tris.push([...pts,0xff000000|b1<<16|g<<8|r])
  }
 }
 const scale=zoom*min(w*.85/(x1-x0),(h*.87)/(y1-y0)),dx=w/2-(x0+x1)*scale/2,dy=h/2-(y0+y1)*scale/2
 for(let [a,b,c,color] of tris){
  for(let v of [a,b,c]){v[0]=dx+scale*v[0];v[1]=dy+scale*v[1]}
  let ux=b[0]-a[0],uy=b[1]-a[1],vx=c[0]-a[0],vy=c[1]-a[1],det=ux*vy-uy*vx
  if(Math.abs(det)<.001)continue
  let left=max(0,Math.ceil(min(a[0],b[0],c[0]))),right=min(w-1,max(a[0],b[0],c[0])),bottom=min(h-1,max(a[1],b[1],c[1]))
  for(let y=max(0,Math.ceil(min(a[1],b[1],c[1])));y<=bottom;y++)for(let x=left;x<=right;x++){
   let u=((x-a[0])*vy-(y-a[1])*vx)/det,v=(ux*(y-a[1])-uy*(x-a[0]))/det
   if(u<0||v<0||u+v>1)continue
   let z=a[2]+u*(b[2]-a[2])+v*(c[2]-a[2]),j=x+y*w
   if(z>depth[j]){depth[j]=z;pixels[j]=color}
  }
 }
 ctx.putImageData(im,0,0)
}

export const studioPanels=(ic,header)=>`
 <aside class="panel col">
  ${header('settings','Wygląd silnika',`<button id="studioReset" class="ghost" title="Przywróć ustawienia modelu" aria-label="Przywróć ustawienia modelu">${ic('refresh')}</button>`)}
  <div class="scroll grow">
   <div id="studioControls"></div>
   <details class="parts"><summary>Komponenty GLB · 9</summary><div id="studioParts"></div></details>
  </div>
  <div class="studioNote">Zmiany wyglądu zapisują się w szkicu. Osiągi zależą od parametrów w widoku 2D.</div>
 </aside>
 <section class="panel col" id="studioStage">
  <div class="studioTop row between">
   <div><div class="caps aqua" id="studioCode"></div><h2 id="studioName"></h2></div>
   <div class="row">
    <button id="studioAssign">Przypisz do szkicu</button><button id="studioDetach" class="ghost" title="Odłącz model od szkicu">Odłącz</button>
    <button id="studioExpand" title="Zmień rozmiar widoku (Esc)" aria-label="Zmień rozmiar widoku">${ic('expand')}</button>
   </div>
  </div>
  <div class="studioViewport grow">
   <canvas tabindex="0" aria-label="Model silnika 3D. Przeciągnij lub użyj strzałek. Home przywraca widok."></canvas>
   <div class="studioScale"><strong id="studioSize"></strong><small id="studioCount"></small></div>
   <div class="studioTools">
    <button aria-label="Pomniejsz" id="studioOut">−</button>
    <button title="Dopasuj widok" aria-label="Dopasuj widok" id="studioFit">${ic('refresh')}</button>
    <button aria-label="Powiększ" id="studioIn">+</button>
   </div>
  </div>
  <div class="legend"><span>Przeciągnij, aby obrócić · Kółko myszy zmienia zoom</span><span>3D / m</span></div>
  <div class="studioFiles row wrap">
   <input type="file" id="studioFile" accept=".json,.glb" hidden>
   <button id="studioLoad" title="Wczytaj model z JSON lub GLB Engine Studio">${ic('down')}Wczytaj</button>
   <button id="studioSave" title="Pobierz ustawienia modelu">${ic('save')}JSON</button>
   <button id="studioNozzle" title="Pobierz samą dyszę">${ic('download')}Dysza GLB</button>
   <button id="studioGlb">${ic('download')}Silnik GLB</button>
  </div>
 </section>`
