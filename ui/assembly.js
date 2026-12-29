import {formationPicker,ringMap,engineCount} from './clusters.js'
import {cargoDrawing,stackDrawing,budgetChart} from './vehicle.js'

const sessions={}
export function mountAssembly({main,catalog,state,api,esc,num,ic,download,error,header,id,toast,production,kind,refresh,saveLabel}){
 const rocket=kind==='rocket',copy=structuredClone
 const list=()=>state.builds.filter(b=>b[kind]).reverse()
 const memory=sessions[kind]??={selected:0,tab:rocket?'stage':'mission',folded:false,split:false}
 const roots=()=>Object.fromEntries(list().map(b=>[b.key,b.name+' · R'+b.number]))
 const btn=(a,t,ico='',style='',idx='',title='')=>`<button type="button" class="${style}" data-build="${a}" data-index="${idx}" title="${esc(title||t)}" aria-label="${esc(title||t)}">${ic(ico)}${t}</button>`
 const options=(all,current)=>Object.entries(all).map(([v,t])=>`<option value="${esc(v)}" ${v===(current??'')?'selected':''}>${esc(t)}</option>`).join('')
 const value=path=>path.split('.').reduce((v,k)=>v?.[k],memory.design)
 const input=(key,title,unit='')=>`<label>${title} <small>${unit}</small><input ${key.endsWith('name')?'type="text"':'type="number" step="any"'} data-field="${key}" value="${esc(value(key))}"></label>`
 const pick=(key,title,all)=>`<label>${title}<select data-field="${key}">${options(all,value(key))}</select></label>`
 const pair=(...items)=>`<div class="grid2">${items.join('')}</div>`
 const metric=(title,val,u='')=>`<div class="metric"><span>${title}</span><b>${val} <small>${u}</small></b></div>`
 const fmt=(v,d=2)=>num(v,d)
 const title=t=>`<div class="caps muted">${t}</div>`
 const root=()=>main.querySelector('#buildRoot'), q=s=>rootNode?.querySelector(s)
 const mount={A:'A · pierścień',B:'B · szyna'}
 const selectFuel=()=>Object.fromEntries([...catalog.liquids,...catalog.solids].map(p=>[p.id,p.label]))
 const findEngine=key=>state.library.find(r=>r.key===key)
 const revisions=()=>Object.fromEntries(state.library.map(r=>[r.key,r.spec.name+' · R'+r.number]))
 const stage=(i=0)=>{
    const eng=state.library.at(-1),d=eng.spec.design
    return {name:'Stopień '+(i+1),engine:eng.key,count:1,fuel:d.propellantId,diameterM:3,heightM:12,structureKg:1200,
       capacityKg:25000,fuelKg:10000,reservePct:2,limitS:180,altitudeKm:i?70:0,joinM:3,jointKg:90}
 }
 function blank(){
    if(rocket)return state.library.length?{id:id(),name:'Nowa rakieta',stages:[stage()],mount:'A',payloadKey:null,bayM:2.4,bayHeightM:4,adapterKg:50,
       instrumentKg:50,fairingKg:0,targetDv:2500,minTwr:1,options:copy(catalog.physicsOptions)}:null
    return {id:id(),name:'Satelita 01',main:'comms',extra:'',orbit:'LEO',months:12,margin:15,seed:42,mount:'A',massKg:100,widthM:.8,heightM:1,
       parts:{bus:'bus1',radio:'dipole',sensor:'relay',attitude:'spin',thermal:'foil',drive:'off',solar:'wing1',battery:'cell1'},locks:[]}
 }
 function prepare(d){
   if(!d)return null
   const c=copy(d)
   if(rocket)c.options={...catalog.physicsOptions,...c.options}
   else{c.parts??={};c.locks??=[]}
   return c
 }
 if(memory.design===undefined)memory.design=prepare(list()[0]?.[kind]||blank())
 if(rocket&&!memory.design&&state.library.length)memory.design=blank()
 let seq=0,editTimer,rootNode
 const active=()=>list().find(b=>JSON.stringify(prepare(b[kind]))===JSON.stringify(memory.design))
 const snapshot=()=>{memory.before=copy(memory.design);memory.old=memory.report}
 const updateHistory=()=>{q('[data-build=undo]').disabled=!memory.before}
 function switchTo(d){
    snapshot();memory.design=prepare(d);memory.selected=0
    memory.tab=rocket?'stage':'mission';memory.report=null;render()
 }
 function actions(){
   return `<div class="row wrap">
    ${rocket?btn('saturn','Saturn V','rocket','saturn'):''}
    ${btn('new','Nowy','plus')+btn('undo','','back','ghost','','Cofnij ostatnią zmianę')+btn('import','','download','ghost','','Importuj paczkę JSON')}
    <input id="import-build" hidden type="file" accept=".json">
    ${memory.design?btn('pack','Eksport','download')+btn('save','Zapisz rewizję','save')+btn('make','Produkuj','factory','primary'):''}
   </div>`
 }
 function render(){
    if(!main.contains(rootNode)&&rootNode)return
    const d=memory.design
    main.innerHTML=`<section id="buildRoot"><div class="toolbar">
      <div class="buildName"><div class="row wrap"><h1>${rocket?'Rakiety':'Ładunki'}</h1>
      <select aria-label="Otwórz zapisaną rewizję" id="build-picker">${options({'':'Otwórz rewizję…',...roots()},'')}</select></div>
      <p class="sub" id="buildStatus"></p></div>${actions()}</div>
      ${!d?`<div class="panel buildIntro"><span class="caps aqua">AS-506 · 1969</span>
      <h1>Saturn V</h1><p>Załaduj trzy stopnie, dwa projekty silników i jednostkę instrumentów. Mocowanie ładunku zostaje wolne.</p>
      ${btn('saturn','Wczytaj Saturna V','rocket','primary')}<p class="sub">Aby zacząć od własnej konstrukcji, zapisz pierwszą rewizję w zakładce Silniki.</p></div>`:
      `<div class="buildGrid">
      <aside class="panel col">${header('settings',rocket?'Montaż':'Konfiguracja')}
      <div class="scroll buildForm" id="buildForm"></div></aside>
      <section class="panel col">
       ${header(kind,rocket?(memory.base?'Układ na stopniu':'Przekrój rakiety'):'Obrys satelity',rocket?btn('base',memory.base?'Bok':'Spód')+btn('split',memory.split?'Złóż':'Rozsuń','expand'):btn('fold',memory.folded?'Rozłóż':'Złóż','expand'))}
       <div id="buildPicture" class="buildPicture grow"></div><div id="buildStrip"></div>
      </section>
      <section class="panel col">${header(rocket?'physics':'graph',rocket?'Cała rakieta · A/B':'Bilans ładunku',btn('result','JSON','download'))}
      <div id="buildReport" class="pad scroll"></div></section>
      </div><div id="buildMore"></div>`}</section>`
    rootNode=root()
    rootNode.onclick=click;rootNode.oninput=edit;rootNode.onchange=change
    updateHistory()
    if(!d)return
    form();analyze()
 }
 function form(){
   const d=memory.design,t=memory.tab
   const tabs=rocket?{stage:'Stopień',head:'Ładunek',budget:'Warunki'}:{mission:'Misja',parts:'Podzespoły'}
   q('#buildForm').innerHTML=`<div class="stack pad">${input('name','Nazwa projektu')}
    <div class="seg">${Object.entries(tabs).map(([k,v])=>btn('tab',v,'',t===k?'active':'',k)).join('')}</div>
    ${rocket?flightForm(d,t):cargoForm(d,t)}</div>`
   if(rocket&&t==='stage')stagePicker()
 }
 function stagePicker(){
   const s=memory.design.stages[memory.selected],box=q('#stageRings')
   if(!box)return
   box.replaceChildren()
   formationPicker(box,s.rings??[s.count],rings=>{
    snapshot()
    s.rings=rings;s.count=engineCount(rings)
    memory.base=true;render()
   },error)
   if(!s.rings){
    const select=box.querySelector('select')
    select.add(new Option('Automatyczny · '+s.count,'auto'),0)
    select.selectedIndex=0;select.options[0].disabled=true
   }
 }
 function cargoForm(d,t){
   if(t==='parts')return d.main==='simple'?'<p class="sub">Prosty ładunek testowy ma stałe wymiary. Aby wybrać części, zmień funkcję główną.</p>':
    `<small>Zablokuj część, aby zachować ją przy ponownym generowaniu.</small>`+
    Object.entries(catalog.slots).map(([k,v])=>`<div class="row end">
    ${pick('parts.'+k,v,Object.fromEntries(catalog.modules.filter(x=>x.slot===k).map(x=>[x.id,x.label+' · '+x.kg+' kg'+(state.draft.profile.access?.blocked.includes('part:'+x.id)?' · blokada W7':'')])))}
    <label class="lock"><input type="checkbox" data-lock="${k}" ${d.locks.includes(k)?'checked':''}> Stała</label></div>`).join('')+btn('generate','Generuj pozostałe','refresh','primary')
   return pick('main','Funkcja główna',{...catalog.functions,simple:'Ładunek testowy'})+
    (d.main==='simple'?input('massKg','Masa','kg')+pair(input('widthM','Średnica','m'),input('heightM','Wysokość','m')):
    pick('extra','Funkcja dodatkowa',{'':'Brak',...Object.fromEntries(Object.entries(catalog.functions).filter(([k])=>k!==d.main))})+
    pair(pick('orbit','Orbita',{LEO:'LEO',MEO:'MEO',GEO:'GEO'}),input('months','Misja','mies.'))+
    pair(input('margin','Zapas','%'),input('seed','Ziarno')))+pick('mount','Mocowanie',mount)+
    (d.main==='simple'?'':btn('generate','Generuj podzespoły','refresh','primary')+
    '<small>Generator proponuje nowy zestaw do porównania. Zapisujesz go osobno jako rewizję.</small>')
 }
 function flightForm(d,t){
   if(t==='head')return pick('payloadKey','Rewizja ładunku',{'':'Bez ładunku',...Object.fromEntries(state.builds.filter(b=>b.payload).map(b=>[b.key,b.name+' · R'+b.number]))})+
     pick('mount','Mocowanie',mount)+pair(input('bayM','Średnica','m'),input('bayHeightM','Wysokość','m'))+
     pair(input('adapterKg','Adapter','kg'),input('fairingKg','Osłona','kg'))+input('instrumentKg','Jednostka instrumentów','kg')+
     '<small>Obrys do transportu jest porównywany ze światłem osłony. Adapter, IU i osłona pozostają na górnym stopniu.</small>'
   if(t==='budget')return title('Wymagany budżet')+pair(input('targetDv','Idealne Δv','m/s'),input('minTwr','Min. TWR przy starcie'))+
     title('Założenia W2.5')+pick('options.material','Materiał',{standard:'Standard',light:'Lekki',reinforced:'Wzmocniony'})+
     pick('options.cooling','Chłodzenie',{jacket:'Płaszcz',enhanced:'Wydajne',passive:'Pasywne'})+
     pair(input('options.supply','Zasilanie','pkt'),input('options.priorStarts','Przebieg','starty'))+
     '<small>Ustawienia dotyczą każdego silnika W2.5. Porównanie pomija straty lotu i trajektorię. Moc zasilania w punktach gry.</small>'
   const i=memory.selected,k='stages.'+i+'.',s=d.stages[i],e=findEngine(s.engine)
   const solid=e?.spec.design.architecture==='SolidMotor'
   const reuse=state.builds.filter(b=>b.rocket).flatMap(b=>b.rocket.stages.map((s,i)=>[b.key+':'+i,b.name+' R'+b.number+' · '+s.name]))
   return `<div class="row"><select id="stage-picker" aria-label="Aktywny stopień">${options(Object.fromEntries(d.stages.map((x,j)=>[j,(j+1)+' · '+x.name])),String(i))}</select>
   ${btn('add','','plus','','','Dodaj stopień')+btn('duplicate','','copy','','','Powiel stopień')+btn('remove','','x','ghost','','Usuń stopień')}</div>`+
   input(k+'name','Nazwa stopnia')+pick(k+'engine','Silnik · rewizja',revisions())+
   pair(input(k+'count',e?.spec.design.cluster?'Liczba zespołów':'Liczba silników'),input(k+'altitudeKm','Wysokość','km'))+
   '<div class="clusterPicker"><label>Układ na stopniu</label><div id="stageRings"></div></div>'+
   (e?.spec.design.cluster?'<small>Jeden zespół zawiera '+e.spec.design.cluster.join('+')+' silników.</small>':'')+
   (solid?'<small>Ziarno wbudowane w silnik stały.</small>':pick(k+'fuel','Mieszanka w zbiorniku',selectFuel())+
     pair(input(k+'capacityKg','Pojemność','kg'),input(k+'fuelKg','Załadowano','kg')))+
   pair(input(k+'limitS','Limit pracy','s'),solid?'':input(k+'reservePct','Rezerwa','%'))+
   `<details><summary>Konstrukcja i połączenia</summary><div class="stack">
   ${pair(input(k+'diameterM','Średnica','m'),input(k+'heightM','Wysokość','m'))}
   ${input(k+'structureKg','Konstrukcja bez silników i łącznika','kg')}
   ${pair(input(k+'joinM','Górne złącze Ø','m'),input(k+'jointKg','Łącznik','kg'))}</div></details>
   <div class="row">${btn('down','↓ Niżej')+btn('up','↑ Wyżej')}</div>`+
   (reuse.length?`<label>Wstaw kopię zapisanego stopnia<select id="reuse">${options({'':'Wybierz stopień…',...Object.fromEntries(reuse)},'')}</select></label>`:'')
 }
 const notes=ns=>ns.map(n=>`<div class="note ${n.error?'bad':''}"><b>${esc(n.code)}</b> · ${esc(n.message)}</div>`).join('')
 function picture(){
   const a=memory.report,d=memory.design
   const drawing=rocket?{...d,stages:d.stages.map((s,i)=>findEngine(s.engine)?.spec.design.architecture==='SolidMotor'&&a.w2?
    {...s,fuelKg:a.w2.stages[i].fuelKg,capacityKg:a.w2.stages[i].fuelKg}:s)}:null
   q('#buildPicture').innerHTML=rocket?stackDrawing(drawing,memory.selected,d.stages.map(s=>findEngine(s.engine)?.spec.name),
     new Set(a.notes.filter(n=>n.error).map(n=>n.field)),esc,num,memory.split):cargoDrawing(a,num,memory.folded)
   if(rocket&&memory.base){
    const s=d.stages[memory.selected],engine=findEngine(s.engine).spec.design
    const rings=s.count===1&&engine.cluster?engine.cluster:s.rings??[s.count]
    const units=s.count*engineCount(engine.cluster)
    const groups=s.count>1?engine.cluster:null
    const needed=a.requiredDiametersM[memory.selected]
    q('#buildPicture').innerHTML=`<div class="stageMap">${ringMap(rings,engine.chamberCount,groups)}
     <strong>${esc(s.name)} · ${rings.join(' + ')} ${groups?'zesp.':'siln.'}</strong>
     <small>${units} siln. × ${engine.chamberCount} kom. · ${units*engine.chamberCount} wylotów</small>
     <small>Ø stopnia ${num(s.diameterM,3)} m · min. ${num(needed,3)} m</small>
     ${needed>s.diameterM&&needed<=100?btn('fitRings','Dopasuj średnicę stopnia','','primary'):''}</div>`
   }
   q('#buildStrip').innerHTML=rocket?`<div class="stepStrip">${d.stages.map((s,i)=>btn('focus',esc(s.name),'',i===memory.selected?'active':'',i)).join('')}</div>`:
    `<div class="pad">${title('Obciążenie szczytowe')}<div class="powerTrack"><i style="width:${Math.min(100,a.peakW/Math.max(1,a.supplyW)*100)}%"></i></div>
    ${metric('Pobór / generacja',fmt(a.peakW)+' / '+fmt(a.supplyW),'W')}</div>`
 }
 function renderCargo(a){
   const old=memory.old
   const info=(k,v,u)=>metric(v,fmt(a[k])+(old&&old[k]!==a[k]?` <small class="orange">(${a[k]>old[k]?'+':''}${fmt(a[k]-old[k])})</small>`:''),u)
   return `<span class="chip ${a.valid?'ok':'warn'}">${a.valid?'Bilans poprawny':'Sprawdź podzespoły'}</span>
    <div class="bigNum">${fmt(a.launchKg)} <small>kg</small></div>
    ${info('dryKg','Masa sucha','kg')+info('launchKg','Masa startowa','kg')+info('widthM','Średnica złożona','m')+
       info('heightM','Wysokość','m')+info('deployedM','Po rozłożeniu','m')}
    ${a.design.main==='simple'?'':info('averageW','Moc średnia','W')+info('peakW','Moc szczytowa','W')+info('supplyW','Moc paneli','W')+
       metric('Zapas mocy',fmt(a.supplyW-a.peakW),'W')+metric('Energia / potrzeba',fmt(a.batteryWh)+' / '+fmt(a.requiredWh),'Wh')}
    ${old?'<p class="sub">W nawiasach zmiany względem poprzedniego wariantu.</p>':''}
    ${notes(a.notes)}
    <div class="eyebrow">Mocowanie · ${a.design.mount}</div>`
 }
 function compareTable(a,b,meta){
    return `<table class="buildTable"><thead><tr><th>Parametr</th><th class="aqua">W2</th><th class="orange">W2.5</th><th>Δ</th></tr></thead><tbody>${meta.map(([key,name,unit,d=2,m=1])=>{
     const x=a?.[key],y=b?.[key]
     const delta=x==null||y==null?'—':(y>x?'+':'')+fmt((y-x)*m,d)
     return `<tr><td>${name} <small>${unit}</small></td><td>${x==null?'—':fmt(x*m,d)}</td><td>${y==null?'—':fmt(y*m,d)}</td><td>${delta}</td></tr>`
    }).join('')}</tbody></table>`
 }
 const totals=[['startKg','Masa startowa','t',2,.001],['dryKg','Masa sucha','t',2,.001],['fuelKg','Paliwo','t',2,.001],
   ['thrustKn','Ciąg','kN',1],['twr','TWR start',''],['burnS','Praca','s',1],['deltaV','Idealne Δv','m/s',0],
   ['capacityKg','Udźwig*','kg',0],['reliability','Bez zdarzenia†','%',3,100]]
 const detail=[['dryKg','Sucha','kg',1],['carriedKg','Przenoszona','kg',1],['startKg','Zapłon','kg',1],['endKg','Odcięcie','kg',1],
  ['flow','Przepływ','kg/s'],['thrustKn','Ciąg','kN'],['isp','Isp','s'],['twr','TWR zapłon',''],['tankS','Z paliwa','s'],
  ['burnS','Po limicie','s'],['leftKg','Pozostaje','kg',1],['deltaV','Idealne Δv','m/s',0]]
 function renderFlight(a){
   const d=a.design,w=a.w2,v=a.w25
   const status=(m,name,cls)=>`<div class="statBox"><span class="caps ${cls}">${name} · TWR</span><strong class="${cls}">${fmt(m?.twr)}</strong>
   <small>${!m?'Brak wyniku':m.twr<1?'Za mały ciąg':m.budgetOk?'Budżet osiągnięty':'Poniżej celu'}</small></div>`
   return `<div class="grid2">${status(w,'W2','aqua')+status(v,'W2.5','orange')}</div>
    <div class="table">${compareTable(w,v,totals)}</div>
    <p class="sub">* Dla Δv ≥ ${fmt(d.targetDv)} m/s i TWR ≥ ${fmt(d.minTwr)}. Bez symulacji orbity.</p>
    ${a.payload?metric('Ładunek',fmt(a.payloadKg),'kg'):''}
    ${notes(a.notes)}
    <p class="sub">† Szansa pracy bez zdarzenia dla niezależnych pełnych prób silników. Zobacz poniżej bilans wybranego stopnia.</p>`
 }
 function more(a){
  const d=memory.design,i=memory.selected
  if(!rocket){
   if(d.main==='simple')return ''
   const old=memory.old?.design?.parts
   const component=id=>catalog.modules.find(m=>m.id===id)
   return `<div class="panel table">${header('grid','Zestawienie podzespołów')}
    <table><thead><tr><th>Funkcja</th><th>Moduł</th>${old?'<th>Poprzedni</th>':''}<th>Masa</th><th>Pobór</th><th>Potrzeba / dostępne</th></tr></thead><tbody>
    ${Object.entries(catalog.slots).map(([k,name])=>{
     const m=component(d.parts[k])
     return `<tr><td>${name}</td><td class="${old&&old[k]!==d.parts[k]?'orange':''}">${m?.label||'—'}</td>${old?`<td>${component(old[k])?.label||'—'}</td>`:''}
      <td>${fmt(m?.kg)} kg</td><td>${fmt(m?.watts)} W</td><td>${esc(a.reasons.find(x=>x.startsWith(name+' · '))||'—')}</td></tr>`
    }).join('')}</tbody></table></div>`
  }
  return `<div class="grid2">
    <div class="panel table">${header('graph','Bilans · '+esc(d.stages[i].name))}
     ${compareTable(a.w2?.stages[i],a.w25?.stages[i],detail)}</div>
    <div class="panel">${header('clock','Zapłon i odrzucanie stopni')}
    <div class="pad">${budgetChart(a,num,esc)}
    <p class="sub"><span class="aqua">━━ W2</span> · <span class="orange">┄┄ W2.5</span> · suma Δv w czasie pracy. Punkty oznaczają odcięcia.</p>
    ${d.stages.map((s,j)=>{
      const x=a.w2?.stages[j],y=a.w25?.stages[j]
      const max=Math.max(1,a.w2?.burnS||0,a.w25?.burnS||0)
      const bar=(v,cls)=>`<div class="burnTrack"><i class="${cls}" style="width:${(v?.burnS||0)/max*100}%"></i></div>`
      return `<div class="burnItem">${btn('focus',(j+1)+' · '+esc(s.name),'',i===j?'active':'',j)}
      <div class="grow">${bar(x,'a')+bar(y,'b')}</div>
      <span class="aqua">${fmt(x?.burnS,1)} s</span><span class="orange">${fmt(y?.burnS,1)} s</span></div>`
    }).join('')}
    ${metric('Silniki i ładunek',Object.values(a.parts).reduce((x,y)=>x+y,0),'szt.')}
    ${Object.entries(a.parts).map(([k,n])=>metric(esc(findEngine(k)?.spec.name||state.builds.find(x=>x.key===k)?.name),n,'szt.')).join('')}
    <p class="sub">Najpierw zapłon dolnego stopnia. Po odcięciu odrzucamy stopień, łącznik i pozostałość paliwa. Bilans nominalny pomija trajektorię i straty lotu.</p>
    ${d.stages.some(s=>s.engine.startsWith('506000'))?'<p class="sub orange">AS-506 · model gry. F-1 zastępuje zespół dwóch wirtualnych komór W2. LOX / LH₂ i geometria J-2 są przybliżone. IU pozostaje na ostatnim stopniu.</p>':''}
    </div></div></div>`
 }
 function syncButtons(){
  const rev=active()
  saveLabel.textContent=rev?'Zapisano lokalnie':'Niezapisany szkic · Ctrl+S'
  q('#buildStatus').textContent=(rev?'R'+rev.number+' · zapisano':'Szkic w tej karcie · Ctrl+S zapisuje rewizję')+' / '+state.draft.profile.name
  for(const name of ['make','pack','save','result']){
   const b=q('[data-build='+name+']')
   if(b)b.disabled=!memory.report||(name!=='result'&&!memory.report.valid)
  }
  updateHistory()
 }
 async function analyze(){
   const n=++seq
   if(!main.contains(rootNode)||!q('#buildReport'))return
   memory.report=null;syncButtons()
   try{
    const result=await api(kind,{[kind]:memory.design})
    if(n!==seq||!main.contains(rootNode))return
    memory.report=result
    q('#buildReport').innerHTML=rocket?renderFlight(result):renderCargo(result)
    q('#buildMore').innerHTML=more(result)
    picture();syncButtons()
   }catch(e){
    if(n!==seq||!main.contains(rootNode))return
    q('#buildReport').innerHTML=`<div class="note bad">${esc(e.message)}</div>`
    q('#buildPicture').innerHTML=q('#buildMore').innerHTML=q('#buildStrip').innerHTML=''
   }
 }
 function edit(event){
   const el=event.target,path=el.dataset.field
   if(!path&&!el.dataset.lock)return
   if(el.localName==='select'&&event.type==='input')return
   if(el.localName!=='select'&&event.type==='change')return
   const d=memory.design
   if(memory.report)snapshot()
   if(el.dataset.lock){
     const key=el.dataset.lock
     d.locks=el.checked?[...new Set([...d.locks,key])]:d.locks.filter(k=>k!==key)
   }else{
     const keys=path.split('.'),key=keys.pop(),obj=keys.reduce((o,k)=>o[k],d)
     obj[key]=el.type==='number'?(el.value===''?null:Number(el.value)):el.value
     if(path==='payloadKey'&&!el.value)obj[key]=null
     if(key==='count'){delete obj.rings;stagePicker()}
     if(key==='engine')obj.fuel=findEngine(el.value).spec.design.propellantId
     if(key==='main'&&(d.extra===d.main||d.main==='simple'))d.extra=''
     if(key==='engine'||key==='main')form()
   }
   if(memory.report)memory.old=memory.report
   memory.report=null;seq++;syncButtons()
   clearTimeout(editTimer);editTimer=setTimeout(analyze,65)
 }
 function focus(i){
   memory.selected=i;memory.tab='stage'
   form()
   if(memory.report){picture();q('#buildMore').innerHTML=more(memory.report)}
 }
 function insert(s){
   if(memory.design.stages.length>=12)throw Error('Limit 12 stopni.')
   snapshot();memory.design.stages.splice(++memory.selected,0,s);render()
 }
 async function change(event){
   try{
    const el=event.target
    if(el.dataset.field)return edit(event)
    if(el.id==='build-picker'&&el.value)switchTo(state.builds.find(x=>x.key===el.value)[kind])
    if(el.id==='stage-picker')focus(Number(el.value))
    if(el.id==='reuse'&&el.value){
     const [key,j]=el.value.split(':')
     insert(copy(state.builds.find(b=>b.key===key).rocket.stages[j]))
    }
    if(el.id==='import-build'&&el.files[0]){
     const bundle=JSON.parse(await el.files[0].text())
     if(bundle.kind!==kind)throw Error('Wybierz paczkę z tej kategorii.')
     const saved=await api('unpack',{bundle},true)
     state=await refresh();switchTo(saved[kind]);toast('Wczytano paczkę i zależności')
    }
   }catch(e){error(e)}
 }
 async function ensureSave(force){
   let rev=active()
   if(!rev||force){
    rev=await api('save-build',{[kind]:memory.design},true)
    state=await refresh()
    toast('Zapisano '+rev.name+' · R'+rev.number)
    if(main.contains(rootNode)){
     q('#build-picker').innerHTML=options({'':'Otwórz rewizję…',...roots()},'')
     syncButtons()
    }
   }
   return rev
 }
 async function click(e){
   const b=e.target.closest('[data-build]')
   if(!b||b.disabled)return
   const key=b.dataset.build,d=memory.design,i=memory.selected,st=d?.stages
   try{
    if(['generate','saturn','make','save','pack'].includes(key))rootNode.inert=true
    switch(key){
     case 'new':
      if(rocket&&!state.library.length)throw Error('Zacznij od silnika lub wybierz Saturn V.')
      switchTo(blank());break
     case 'undo':
      if(memory.before){
       const prior=memory.before
       switchTo(prior)
      }
      break
     case 'saturn':{
      const data=await api('saturn',{},true)
      state=await refresh();switchTo(data.item.rocket)
      toast(data.rocketsAdded?'Dodano AS-506, F-1 i J-2':'Otwarto zapisanego Saturna V')
      break}
     case 'generate':{
      const proposed=await api('generate',{payload:d})
      snapshot();memory.design=prepare(proposed.design)
      render();toast('Propozycja gotowa · porównaj części poniżej lub cofnij')
      break}
     case 'tab':memory.tab=b.dataset.index;form();if(!memory.report)analyze();break
     case 'focus':focus(+b.dataset.index);if(!memory.report)analyze();break
     case 'fold':memory.folded=!memory.folded;render();break
     case 'fitRings':
      if(!memory.report)return
      snapshot()
      st[i].diameterM=memory.report.requiredDiametersM[i]
      render();break
     case 'base':memory.base=!memory.base;render();break
     case 'split':memory.base=false;memory.split=!memory.split;render();break
     case 'add':insert(stage(st.length));break
     case 'duplicate':insert(copy(st[i]));break
     case 'remove':
      if(st.length===1)throw Error('Wymagany jeden stopień.')
      snapshot();st.splice(i,1);memory.selected=Math.min(i,st.length-1);render();break
     case 'up':case 'down':{
      const j=i+(key==='up'?1:-1)
      if(!st[j])throw Error('To już koniec rakiety.')
      snapshot();[st[i],st[j]]=[st[j],st[i]];memory.selected=j;render();break}
     case 'import':q('#import-build').click();break
     case 'save':await ensureSave(true);break
     case 'make':production((await ensureSave(false)).key);break
     case 'pack':{
      const rev=await ensureSave(false)
      download(await api('pack',{id:rev.key}),kind+'-'+rev.key+'.json')
      break}
     case 'result':download(memory.report,kind+'-report.json');break
    }
   }catch(err){error(err)}
   finally{rootNode.inert=false}
 }
 render()
}
