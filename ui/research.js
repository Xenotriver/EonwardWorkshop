const copy=structuredClone
const width=208,height=108
const kinds={tech:'Technologia W1',part:'Część ładunku',variant:'Wariant budynku',recipe:'Receptura',range:'Zakres',add:'Zmiana granic'}
const split=v=>[...new Set(v.split(',').map(x=>x.trim()).filter(Boolean))]
const toggle=(a,v)=>a.includes(v)?a.filter(x=>x!==v):[...a,v]
const status=s=>s.done?'done':s.ready?'ready':'locked'
const names={done:'✓ Zbadane',ready:'○ Dostępne',locked:'× Blokada'}
let session
window.addEventListener('beforeunload',e=>{if(session?.dirty){e.preventDefault();e.returnValue=true}})

export function mountResearch({main,state,catalog,esc,ic,api,toast,error,download,saveLabel,id,fields,refresh}){
 const u=session??={graph:copy(state.researchDraft),selection:['D'],study:0,tab:'why',past:[],future:[],dirty:false}
 const graph=()=>u.graph, nodes=()=>graph().nodes, study=()=>graph().studies[u.study]
 const active=()=>nodes().find(n=>n.id===u.selection.at(-1))
 const report=()=>u.result.studies[u.study]
 const result=key=>report().states.find(r=>r.id===key)
 const pos=key=>graph().layout.find(p=>p.id===key)
 const opts=(k,t,items,v)=>`<label>${t}<select data-edit="${k}">${Object.entries(items).map(([key,label])=>`<option value="${esc(key)}" ${key==v?'selected':''}>${esc(label)}</option>`).join('')}</select></label>`
 const input=(k,t,v,type='number')=>`<label>${t}<input data-edit="${k}" type="${type}" value="${esc(v)}"></label>`
 const button=(k,t,cls='',attrs='')=>`<button data-r="${k}" class="${cls}" ${attrs}>${t}</button>`
 const tabs=(k,options,v)=>`<div class="seg">${Object.entries(options).map(([key,t])=>button(k+':'+key,t,key==v?'active':'')).join('')}</div>`
 const choices=kind=>{
   if(kind==='tech')return catalog.tech
   if(kind==='part')return Object.fromEntries(catalog.modules.map(p=>[p.id,p.label]))
   if(kind==='variant')return Object.fromEntries([...catalog.settlement.samples,...state.sites].map(b=>[b.key,b.variant.base.name+' · '+b.key.slice(0,8)]))
   if(kind==='recipe')return {oxygen:'Produkcja tlenu'}
   return Object.fromEntries(Object.entries(catalog.research.units).map(([k,v])=>[k,fields[k][0]+' · '+v]))
 }
 const label=(kind,target)=>esc(choices(kind)[target]??target)
 const effectName=e=>['range','add'].includes(e.kind)?
    esc(fields[e.target]?.[0]??e.target)+' · '+(e.kind==='add'?'Δ ':'')+e.min+' / '+e.max+' '+esc(catalog.research.units[e.target]):label(e.kind,e.target)
 const badge=(ok,t)=>`<div class="condition ${ok?'met':''}"><span>${ok?'✓':'×'}</span>${esc(t)}</div>`
 main.innerHTML=`<section id="research">
   <div class="toolbar"><div><h1>Drzewo technologii</h1><p class="sub" id="summary"></p></div>
    <div class="row wrap">${button('example','Przykład')}${button('undo','↶ Cofnij')}${button('redo','↷ Ponów')}
    ${button('import',ic('down')+'Import')}${button('export',ic('download')+'Eksport')}${button('save',ic('save')+'Zapisz szkic')}
    ${button('add',ic('plus')+'Badanie','primary')}</div></div>
   <div class="research-grid">
    <div class="panel col">
     <div class="r-controls"><input id="r-search" placeholder="Szukaj nazwy lub ID…" aria-label="Szukaj badania">
      <div id="r-studies"></div>${button('compare','Porównaj')}${button('profile','Profil W1')}</div>
     <div class="r-space grow" tabindex="0" aria-label="Graf badań">
      <div id="r-plane"></div><div id="r-map"></div>
      <div class="r-zoom">${button('out','−')}${button('fit','100%')}${button('in','+')}</div>
     </div>
     <div class="r-footer"><span>Przeciągnij z ●, aby połączyć · Shift tworzy OR · Ctrl zaznacza wiele</span>
      ${button('notes','Walidacja')}</div>
    </div>
    <aside class="panel scroll" id="r-info"></aside>
   </div><input hidden type="file" id="r-file" accept=".json">
  </section>`
 const root=main.firstChild,$=s=>root.querySelector(s),space=$('.r-space'),plane=$('#r-plane'),info=$('#r-info')
 const size=()=>({w:Math.max(840,...graph().layout.map(p=>p.x+width+28)),h:Math.max(530,...graph().layout.map(p=>p.y+height+40))})
 let x=0,y=0,z=1,drag,serial=0
 function position(){
   plane.style.transform=`translate(${x}px,${y}px) scale(${z})`
   plane.classList.toggle('distant',z<.56)
   $('[data-r="fit"]').textContent=Math.round(z*100)+'%'
   const map=$('#r-map svg')
   if(map){
     const {w,h}=size(),mw=Math.max(w,(space.clientWidth-x)/z),mh=Math.max(h,(space.clientHeight-y)/z)
     map.setAttribute('viewBox',`0 0 ${mw} ${mh}`)
     const box=map.lastElementChild
     for(const [k,v] of Object.entries({x:-x/z,y:-y/z,width:space.clientWidth/z,height:space.clientHeight/z}))box.setAttribute(k,v)
   }
 }
 function fit(){
   const {w,h}=size()
   z=Math.min(1.25,space.clientWidth/w,space.clientHeight/h)
   x=(space.clientWidth-w*z)/2;y=(space.clientHeight-h*z)/2;position()
 }
 function zoom(scale,a=space.clientWidth/2,b=space.clientHeight/2){
   const next=Math.min(2,Math.max(.15,z*scale))
   x=a-(a-x)*next/z;y=b-(b-y)*next/z;z=next;position()
 }
 function locate(key){
   const p=pos(key)
   if(!p)return
   u.selection=[key];u.tab='why'
   z=Math.max(z,.86)
   x=space.clientWidth/2-(p.x+width/2)*z;y=space.clientHeight/2-(p.y+height/2)*z
   draw()
 }
 function ensureLayout(){
   const seen=new Set()
   graph().layout=graph().layout.filter(p=>nodes().some(n=>n.id===p.id)&&!seen.has(p.id)&&seen.add(p.id))
   nodes().forEach((n,i)=>{
     if(!pos(n.id))graph().layout.push({id:n.id,x:40+i%3*270,y:40+Math.floor(i/3)*140,group:''})
   })
   u.selection=u.selection.filter(key=>pos(key))
   if(!active()&&nodes().length)u.selection=[nodes()[0].id]
 }
 const path=(a,b)=>{
   const bend=Math.max(42,Math.abs(b.x-a.x)*.5)
   return `M${a.x} ${a.y} C${a.x+bend} ${a.y} ${b.x-bend} ${b.y} ${b.x} ${b.y}`
 }
 function edges(){
   let lines=''
   for(const n of nodes()){
     const b=pos(n.id)
     n.routes.forEach((route,j)=>route.forEach(key=>{
       const a=pos(key)
       if(!a)return
       const end=b.y+height*(j+1)/(n.routes.length+1)
       const cl=result(key).done?'met':''
       const d=path({x:a.x+width,y:a.y+height/2},{x:b.x-5,y:end})
       lines+=`<path class="${cl}" d="${d}" marker-end="url(#arrow)"/>`
     }))
   }
   $('#r-edges').innerHTML=`<defs><marker id="arrow" orient="auto" markerWidth="6" markerHeight="7" refX="5" refY="3.5"><path d="M0 0 L6 3.5 L0 7Z" style="fill:#89a5bb;stroke:none"/></marker></defs>${lines}<path id="rubber"/>`
 }
 function canvas(){
   plane.innerHTML='<svg id="r-edges"></svg>'+nodes().map((n,i)=>{
     const p=pos(n.id),r=result(n.id),st=status(r)
     const logic=n.routes.length>1?'OR':n.routes[0]?.length>1?'AND':''
     return `<button class="r-node ${st} ${u.selection.includes(n.id)?'chosen':''}" data-node="${i}" style="left:${p.x}px;top:${p.y}px" title="${esc(n.name)} · ${esc(n.id)}">
      <span class="r-id"><b>${esc(n.id.slice(0,8))}</b> ${esc(p.group)} <em>${n.year}</em></span>
      <strong>${esc(n.name)}</strong>
      <span class="r-meta"><span>${names[st]}${r.override?' *':''}</span>${logic?'<b>'+logic+'</b>':''}<em>${n.hours} h</em></span>
      <i class="r-port" title="Połącz z badaniem"></i></button>`
   }).join('')
   edges()
   $('#r-map').innerHTML=`<svg>${nodes().map(n=>{
     const p=pos(n.id)
     return `<rect x="${p.x}" y="${p.y}" width="${width}" height="${height}" rx="16" class="${status(result(n.id))}"/>`
   }).join('')}<rect class="window"/></svg>`
   position();search()
 }
 function search(){
   const q=$('#r-search').value.toLowerCase()
   plane.querySelectorAll('[data-node]').forEach((el,i)=>{
     const n=nodes()[i]
     el.classList.toggle('dim',![n.id,n.name,pos(n.id).group].join(' ').toLowerCase().includes(q))
   })
 }
 function why(n,s){
   return `<div class="r-stats"><div><small>Badanie</small><b>${n.cost} kr</b></div><div><small>Czas</small><b>${n.hours} h</b></div><div><small>Od roku</small><b>${n.year}</b></div></div>
    <h3>Warunki rozpoczęcia</h3>
    ${s.routes.map((a,i)=>(i?'<div class="r-or">LUB</div>':'')+'<div class="r-route">'+a.map(c=>badge(c.met,c.label)).join('<small>i</small>')+'</div>').join('')}
    <div class="r-conditions">${s.conditions.map(c=>badge(c.met,c.label)).join('')}</div>
    <h3>Efekty po ukończeniu</h3>
    ${n.effects.map(e=>`<div class="r-line"><small>${esc(kinds[e.kind])}</small>${effectName(e)}</div>`).join('')||'<p class="muted">Otwiera kolejne badania.</p>'}
    <p class="muted">Kliknij nazwę badania na płótnie, aby sprawdzić jego warunki.</p>`
 }
 function edit(n){
   return `${input('node.name','Nazwa',n.name,'text')}
   <div class="grid2">${input('node.year','Od roku',n.year)}${input('node.hours','Czas · h',n.hours)}
    ${input('node.cost','Koszt · kr',n.cost)}${input('node.metal','Metal',n.metal)}</div>
   ${input('group','Grupa na płótnie',pos(n.id).group,'text')}
   ${input('node.experiments','ID prób po przecinku',n.experiments.join(', '),'text')}
   ${input('node.buildings','ID budynków po przecinku',n.buildings.join(', '),'text')}
   <h3>Alternatywy OR</h3>
   ${n.routes.map((r,j)=>`<div class="r-line">${input('route.'+j,'Wymagane razem (AND)',r.join(', '),'text')}${button('drop:'+j,'Usuń','ghost')}</div>`).join('')}
   ${button('route','Dodaj ścieżkę OR')}
   ${button('remove','Usuń zaznaczone ('+u.selection.length+')','danger')}`
 }
 function effects(n){
   return n.effects.map((e,j)=>`<div class="r-route stack">
     ${opts('kind.'+j,'Rodzaj',kinds,e.kind)}
     ${opts('target.'+j,'Cel · '+esc(e.target),choices(e.kind),e.target)}
     ${['range','add'].includes(e.kind)?`<div class="grid2">${input('min.'+j,'Dolna granica',e.min)}${input('max.'+j,'Górna granica',e.max)}</div>`:''}
     ${button('delEffect:'+j,'Usuń efekt','ghost')}</div>`).join('')+button('effect','Dodaj efekt')
 }
 function profile(){
   const s=study()
   return `<h2>Kopia profilu W1</h2>
    ${opts('base','Załaduj profil',Object.fromEntries(state.profiles.map(p=>[p.id,p.name])),s.profile.id)}
    ${input('profile.name','Nazwa nowego profilu',s.profile.name,'text')}
    <div class="grid2">${input('profile.year','Rok',s.profile.year)}${input('study.credits','Kredyty',s.credits)}${input('study.metal','Metal',s.metal)}</div>
    ${input('study.experiments','Ukończone próby · ID',s.experiments.join(', '),'text')}
    ${input('study.buildings','Dostępne budynki · ID',s.buildings.join(', '),'text')}
    <small>Wpisuj ID po przecinku, np. test-01 oraz lab. Możesz użyć ID prób hamowni i zapisanych budynków.</small>
    <h3>Ukończone badania</h3>
    ${nodes().map((n,i)=>`<label class="row"><input type="checkbox" data-edit="done.${i}" ${s.researched.includes(n.id)?'checked':''}>${esc(n.name)} ${result(n.id).override?' · ręcznie':''}</label>`).join('')}
    ${button('apply','Zapisz i aktywuj profil','primary',u.result.valid?'':'disabled')}`
 }
 function compare(){
   const [a,b]=u.result.studies
   const row=(t,l,r)=>`<div class="r-diff ${l!==r?'delta':''}"><span>${t}</span><b>${esc(l)}</b><b>${esc(r)}</b></div>`
   const value=(s,k)=>s.access.bands.find(b=>b.field===k)
   const range=(s,k)=>{const b=value(s,k)||catalog.limits[k];return b.min+'…'+b.max}
   return `<h2>Porównanie profili</h2>${row('Rok',...graph().studies.map(s=>s.profile.year))}
    ${nodes().map(n=>row(esc(n.name),...[a,b].map(s=>names[status(s.states.find(r=>r.id===n.id))]))).join('')}
    <h3>Odblokowania</h3>
    ${[...new Set([...a.unlocked,...b.unlocked,...a.access.blocked,...b.access.blocked])].map(k=>{
       const [kind,target]=k.split(':')
       return row(label(kind,target),...[a,b].map(s=>s.unlocked.includes(k)?'Tak':'Nie'))
    }).join('')}
    <h3>Parametry</h3>
    ${Object.keys(catalog.research.units).filter(k=>value(a,k)||value(b,k)).map(k=>row(label('range',k),range(a,k),range(b,k))+
       [a,b].map((s,i)=>value(s,k)?'<small>'+graph().studies[i].profile.year+' · '+esc(value(s,k).sources.join(' → '))+'</small>':'').join('')).join('')}
    <p class="muted">Zakresy są przecinane. Potem dodawane są zmiany granic w kolejności ID, w granicach modelu Sim.</p>`
 }
 function removal(){
   const list=nodes().filter(n=>u.selection.includes(n.id))
   const impacted=new Set(u.selection)
   let previous
   do{
     previous=impacted.size
     for(const n of nodes())if(n.routes.flat().some(k=>impacted.has(k)))impacted.add(n.id)
   }while(previous!==impacted.size)
   const affected=nodes().filter(n=>!list.includes(n)&&impacted.has(n.id))
   return `<h2>Skutki usunięcia</h2>${list.map(n=>'<b>'+esc(n.name)+'</b>').join('')}
    <h3>Zależne badania</h3>${esc(affected.map(n=>n.name).join(', ')||'—')}
    <h3>Utracone powiązania</h3>${list.flatMap(n=>n.effects.map(effectName)).join(' · ')||'—'}
    <h3>Projekty do sprawdzenia</h3>${esc([...new Set([...list,...affected].flatMap(n=>result(n.id).projects))].join(', ')||'—')}
    <p class="muted">Odwołania w innych badaniach pozostaną oznaczone jako brakujące. Wydane projekty zachowają swoje profile.</p>
    ${button('confirm','Potwierdź usunięcie','danger')}${button('cancel','Anuluj')}`
 }
 function inspector(){
   if(u.tab==='profile')return profile()
   if(u.tab==='compare')return compare()
   if(u.tab==='remove')return removal()
   if(u.tab==='notes')return '<h2>Walidacja grafu</h2>'+(u.result.notes.map(n=>`<div class="note ${n.error?'bad':''}">${esc(n.code+' · '+n.field)}<p>${esc(n.message)}</p></div>`).join('')||'Wszystkie ścieżki są osiągalne.')
   const n=active()
   if(!n)return 'Dodaj pierwsze badanie.'
   const s=result(n.id)
   return `<div class="row between"><small class="truncate" title="${esc(n.id)}">ID · ${esc(n.id)}</small><span class="chip ${s.done?'ok':''}">${names[status(s)]}</span></div>
    <h2>${esc(n.name)}</h2>
    ${button('done',s.done?'Cofnij ukończenie':s.ready?'Oznacz jako zbadane':'Ukończ ręcznie',s.ready&&!s.done?'primary':'')}
    ${s.override?'<p class="orange">Ręczne odstępstwo od warunków</p>':''}
    ${tabs('tab',{why:'Warunki',edit:'Edycja',effects:'Efekty'},u.tab)}
    ${u.tab==='edit'?edit(n):u.tab==='effects'?effects(n):why(n,s)}`
 }
 function draw(){
   const states=report().states
   $('#summary').textContent=Object.entries(names).map(([k,t])=>(k==='locked'?'Zablokowane':t.slice(2))+' '+states.filter(s=>status(s)===k).length).join('   ·   ')
   $('#r-studies').innerHTML=tabs('study',graph().studies.map((s,i)=>(i?'B':'A')+' · '+s.profile.year),u.study)
   $('[data-r="undo"]').disabled=!u.past.length
   $('[data-r="redo"]').disabled=!u.future.length
   $('[data-r="export"]').disabled=!u.result.valid
   const notes=$('[data-r="notes"]')
   notes.className=u.result.valid?'':'danger'
   notes.textContent=u.result.notes.length?'Diagnostyka · '+u.result.notes.length:'✓ Graf poprawny'
   const scroll=info.scrollTop
   info.innerHTML='<div class="stack pad">'+inspector()+'</div>'
   info.scrollTop=scroll
   canvas()
   if(root.isConnected)saveLabel.textContent=u.dirty?'Szkic technologii · Ctrl+S':'Zapisano lokalnie'
 }
 async function analyze(reset=false){
   const current=++serial
   ensureLayout()
   const r=await api('tech-validate',{graph:graph()})
   if(serial!==current||!root.isConnected)return
   u.result=r
   if(reset)fit()
   draw()
 }
 function remember(before=copy(graph())){
   u.past.push(before)
   if(u.past.length>80)u.past.shift()
   u.future=[];u.dirty=true
 }
 function done(n){
   study().researched=toggle(study().researched,n.id)
 }
 function focusTab(tab){u.tab=tab;info.scrollTop=0;draw()}
 async function act(key){
   const [action,arg]=key.split(':'),n=active()
   if(action==='fit')return fit()
   if(action==='in'||action==='out')return zoom(action==='in'?1.2:1/1.2)
   if(action==='study'){u.study=+arg;return draw()}
   if(action==='tab')return focusTab(arg)
   if(['profile','notes','compare','remove'].includes(action))return focusTab(action)
   if(action==='cancel')return focusTab('why')
   if(action==='import')return $('#r-file').click()
   if(action==='export')return download(await api('tech-export',{graph:graph()}),'technologie.json')
   if(action==='save'||action==='apply'){
     const snapshot=copy(graph())
     await api(action==='save'?'tech-save':'tech-profile',{graph:snapshot,study:u.study,name:study().profile.name+' · W7'},true)
     state=await refresh()
     u.dirty=JSON.stringify(graph())!==JSON.stringify(snapshot)
     toast(action==='save'?'Zapisano szkic technologii':'Nowy profil jest aktywny')
     return analyze()
   }
   if(action==='undo'||action==='redo'){
     const a=action==='undo'?u.past:u.future,b=action==='undo'?u.future:u.past
     if(!a.length)return
     b.push(graph());u.graph=a.pop();u.dirty=true;u.tab='why'
     return analyze()
   }
   if(action==='add'&&nodes().length>=256)throw Error('Limit 256 badań')
   remember()
   switch(action){
    case 'done':done(n);break
    case 'example':u.graph=copy(catalog.research.example);u.study=0;u.selection=['D'];u.tab='why';break
    case 'add':{
      const key=id().slice(0,8)
      nodes().push({id:key,name:'Nowe badanie',year:study().profile.year,cost:500,hours:12,metal:0,routes:[],experiments:[],buildings:[],effects:[]})
      const clamp=v=>Math.max(0,Math.min(20000,Math.round(v)))
      graph().layout.push({id:key,x:clamp((space.clientWidth/2-x)/z-width/2+30),y:clamp((space.clientHeight/2-y)/z+12)})
      u.selection=[key];u.tab='edit';info.scrollTop=0;break
    }
    case 'confirm':
      graph().nodes=nodes().filter(v=>!u.selection.includes(v.id))
      for(const s of graph().studies)s.researched=s.researched.filter(k=>!u.selection.includes(k))
      u.tab='why';break
    case 'route':n.routes.push([]);break
    case 'drop':n.routes.splice(+arg,1);break
    case 'effect':n.effects.push({kind:'tech',target:'pressure',min:0,max:0});break
    case 'delEffect':n.effects.splice(+arg,1);break
   }
   await analyze(action==='example')
 }
 async function change(el){
   if(el.id==='r-file'){
     const file=el.files[0];el.value=''
     if(!file)return
     const pack=JSON.parse(await file.text())
     await api('tech-import',{researchPack:pack,dryRun:true})
     remember();u.graph=pack.graph;u.tab='why';u.study=0
     toast('Wczytano do szkicu · Ctrl+S zapisuje zmiany')
     return analyze(true)
   }
   if(!el.dataset.edit)return
   const [kind,key]=el.dataset.edit.split('.'),n=active()
   const v=el.type==='number'?Number(el.value):el.value
   if(el.type==='number'&&(!el.value||!Number.isFinite(v)||
      (!['min','max'].includes(kind)&&(!Number.isInteger(v)||Math.abs(v)>2147483647))||
      (kind==='profile'&&(v<1900||v>2200))||(kind==='study'&&v<0))){
     draw();throw Error('Sprawdź zakres liczby. Profil obejmuje lata 1900–2200.')
   }
   if(kind==='profile'&&key==='name'&&(!v.trim()||v.length>94)){draw();throw Error('Podaj nazwę do 94 znaków.')}
   remember()
   if(kind==='base'){
     const s=study(),p=copy(state.profiles.find(p=>p.id===v))
     s.profile=p
     s.researched=nodes().filter(n=>n.effects.some(e=>e.kind==='tech'&&p.tech.includes(e.target))).map(n=>n.id)
   }else if(kind==='done')done(nodes()[+key])
   else if(kind==='group')pos(n.id).group=v
   else if(kind==='route')n.routes[+key]=split(v)
   else if(['node','profile','study'].includes(kind)){
     const target=kind==='node'?n:kind==='study'?study():study().profile
     target[key]=Array.isArray(target[key])?split(v):v
   }else{
     const e=n.effects[+key]
     e[kind]=v
     if(kind==='kind'){
       e.target=Object.keys(choices(v))[0];e.min=0;e.max=0
     }
     if(e.kind==='range'&&['kind','target'].includes(kind)){
       e.min=catalog.limits[e.target].min;e.max=catalog.limits[e.target].max
     }
   }
   await analyze()
 }
 root.onclick=e=>{
   const el=e.target.closest('[data-r]')
   if(el)act(el.dataset.r).catch(error)
 }
 root.onchange=e=>change(e.target).catch(error)
 $('#r-search').oninput=search
 $('#r-search').onkeydown=e=>{
   if(e.key==='Enter'){
     const found=plane.querySelector('[data-node]:not(.dim)')
     if(found)locate(nodes()[+found.dataset.node].id)
   }
 }
 root.onkeydown=e=>{
   if(e.target.matches('input,select'))return
   if(e.key==='Delete'&&active())focusTab('remove')
   if(e.ctrlKey&&e.key==='z'){e.preventDefault();act('undo').catch(error)}
   if(e.key==='Enter'&&e.target.matches('[data-node]'))locate(nodes()[+e.target.dataset.node].id)
 }
 function local(e){
   const rect=space.getBoundingClientRect()
   return {x:e.clientX-rect.left,y:e.clientY-rect.top}
 }
 space.onwheel=e=>{
   e.preventDefault()
   const p=local(e)
   zoom(e.deltaY<0?1.12:1/1.12,p.x,p.y)
 }
 space.onpointerdown=e=>{
   if(e.button!==0||e.target.closest('.r-zoom')||!u.result)return
   if(e.target.closest('#r-map')){
     const p=new DOMPoint(e.clientX,e.clientY).matrixTransform($('#r-map svg').getScreenCTM().inverse())
     x=space.clientWidth/2-p.x*z;y=space.clientHeight/2-p.y*z;position();return
   }
   const el=e.target.closest('[data-node]')
   const n=el&&nodes()[+el.dataset.node],link=e.target.matches('.r-port')
   if(n&&!link){
     const multi=e.ctrlKey||e.metaKey||e.shiftKey
     u.selection=multi?toggle(u.selection,n.id):u.selection.includes(n.id)?[...u.selection.filter(k=>k!==n.id),n.id]:[n.id]
     if(!u.selection.length)u.selection=[n.id]
     u.tab='why';info.scrollTop=0
   }
   drag={start:local(e),x,y,n,link,before:n&&copy(graph()),shift:e.shiftKey}
   space.setPointerCapture(e.pointerId)
 }
 space.onpointermove=e=>{
   if(!drag)return
   const p=local(e),dx=p.x-drag.start.x,dy=p.y-drag.start.y
   if(!drag.n){x=drag.x+dx;y=drag.y+dy;position();return}
   if(drag.link){
     const a=pos(drag.n.id)
     $('#rubber').setAttribute('d',path({x:a.x+width,y:a.y+height/2},{x:(p.x-x)/z,y:(p.y-y)/z}))
     return
   }
   if(!drag.moved&&Math.hypot(dx,dy)<3)return
   drag.moved=true
   for(const key of u.selection){
     const a=drag.before.layout.find(v=>v.id===key),b=pos(key)
     b.x=Math.min(20000,Math.max(0,Math.round(a.x+dx/z)))
     b.y=Math.min(20000,Math.max(0,Math.round(a.y+dy/z)))
     const el=plane.querySelector('[data-node="'+nodes().findIndex(n=>n.id===key)+'"]')
     el.style.left=b.x+'px';el.style.top=b.y+'px'
   }
   edges()
 }
 space.onpointercancel=()=>{if(drag?.before)u.graph=drag.before;drag=null;draw()}
 space.onpointerup=e=>{
   if(!drag)return
   const d=drag;drag=null
   if(!d.n)return
   if(d.link){
     const el=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-node]')
     if(el){
       const target=nodes()[+el.dataset.node]
       remember()
       if(d.shift||e.shiftKey||!target.routes.length)target.routes.push([d.n.id])
       else target.routes[0].push(d.n.id)
       u.selection=[target.id];u.tab='why'
       analyze().catch(error);return
     }
   }
   if(d.moved)remember(d.before)
   draw()
 }
 analyze(true).catch(error)
}
