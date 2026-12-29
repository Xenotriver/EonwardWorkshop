import {engineCount,formationPicker,setCluster,ringMap} from './clusters.js'
import {visualFor,switchArchitecture} from './studio-design.js'
import {exhaustState} from './exhaust.js'
import {mountStudio,studioPanels} from './studio.js'
import {engine as sketch,plot} from './drawing.js'
import {mountPhysics} from './physics.js'
import {mountResearch} from './research.js'
import {mountSettlement} from './settlement.js'
import {mountAssembly} from './assembly.js'
const engine=(design,p,fire)=>sketch(design,p,fire,catalog.taperRatio)
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)]
const esc=v=>String(v??'').replace(/[<>"'&]/g,c=>'&#'+c.charCodeAt(0)+';')
const num=(v,d=2)=>Number.isFinite(v)?v.toLocaleString('pl-PL',{maximumFractionDigits:d}):'—'
const id=()=>crypto.randomUUID().replaceAll('-','')
const icons={
 payload:"M7 10l3-3 7 7-3 3z M9 7l4-4 3 3-4 4 M7 11l-5 5 4 4 5-5 M14 16a5 5 0 0 0 6-6 M17 17l4 4",
 rocket:"M7 14c2-7 6-11 14-11 0 8-4 12-11 14z M8 10l-5 1-1 4 5-1 M14 16l-1 5-4 1 1-5 M3 21l3-3 M14 8l2 2",
 physics:"M3 19V5 M21 19V5 M3 16l5-6 4 3 4-5 5 4 M3 7l5 8 4 2 4-2 5 2",
 engine:"M4 3h16v4H4z M6 7l3 5-5 8h16l-5-8 3-5 M8 12h8 M9 17h6",
 test:"M2 12h4l3-9 5 18 3-9h5",
 book:"M3 4h6v16H3z M9 4h5v16H9z M15 5l4-1 3 15-4 1z",
 box:"M3 7l9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5 M12 12v10 M8 4l9 5",
 profile:"M9 3h6v6H9z M3 15h6v6H3z M15 15h6v6h-6z M12 9v3 M6 15v-3h12v3",
 down:"M6 9l6 6 6-6",plus:"M12 4v16 M4 12h16",x:"M5 5l14 14 M5 19L19 5",
 settings:"M3 6h6m4 0h8M3 12h11m4 0h3M3 18h3m4 0h11 M9 4v4h4V4z M14 10v4h4v-4z M6 16v4h4v-4z",
 save:"M4 3h13l4 4v14H3V3z M7 3v6h9V3 M7 21v-8h10v8",
 edit:"M4 16L17 3l4 4-13 13-5 1z M14 6l4 4",
 grid:"M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
 play:"M6 3l15 9-15 9z", expand:"M4 9V4h5 M15 4h5v5 M20 15v5h-5 M9 20H4v-5",
 graph:"M3 3v17h18 M6 15l4-6 4 3 7-8",back:"M19 12H4 M10 6l-6 6 6 6",
 download:"M12 3v12m-5-5 5 5 5-5 M4 16v5h16v-5",
 copy:"M8 8h12v13H8z M4 16V3h12",clock:"M12 3a9 9 0 1 1-0.01 0 M12 7v5l4 2",
 factory:"M3 21V10l7-4v5l6-4v4l2-8h3v18z M7 16h1m4 0h1m4 0h1",
 refresh:"M4 11a8 8 0 1 0 2-5L3 9m0-6v6h6"
}
const ic=key=>key?`<svg class="ic" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[key]}"/></svg>`:''
const btn=(a,t,i='',cls='',key='',title='')=>`<button type="button" class="${cls}" data-do="${a}" data-key="${esc(key)}" title="${esc(title||t)}" aria-label="${esc(title||t)}">${ic(i)}${t}</button>`
const opt=(k,v,s)=>`<option value="${esc(k)}" ${k==s?'selected':''}>${esc(v)}</option>`
const options=(obj,s)=>Object.entries(obj).map(([k,v])=>opt(k,v,s)).join('')
const inp=(k,t,v,type='text',extra='')=>`<label>${t}<input id="${k}" type="${type}" value="${esc(v)}" ${extra}></label>`
const select=(k,t,items,s)=>`<label>${t}<select id="${k}">${options(items,s)}</select></label>`
const note=(s,cls='')=>`<div class="note ${cls}">${s}</div>`
const metric=(k,v,u='')=>`<div class="metric"><span>${k}</span><b>${v} <small>${u}</small></b></div>`
const header=(i,t,tail='')=>`<div class="paneltop"><h2>${ic(i)}${t}</h2>${tail}</div>`
const chip=(v,c='')=>`<span class="chip ${c}">${esc(v)}</span>`
const tabs=(action,items,active,cls='seg')=>`<div class="${cls}">${Object.entries(items).map(([k,t])=>btn(action,t,'',k===active?'active':'',k)).join('')}</div>`
const empty=t=>`<div class="placeholder">${t}</div>`
const val=k=>$('#'+k).value, number=k=>Number(val(k))
const main=$('#main'),modal=$('#modal'),saveLabel=$('#saveState')
let catalog,folder,state,draft,report,version,dirty=false,section='engine',panel='shape',chart='thrustN',trial,lib='preset',compareKey,abort,timer,saveTimer,seq=0,flight,revisionKey,uiSize=100
let studio=location.hash==='#studio',studioView
const names={engine:'Silniki',test:'Hamownia',physics:'Fizyka A/B',payload:'Ładunki',rocket:'Rakiety',grid:'Budynki',factory:'Kolonia',graph:'Technologie',book:'Biblioteka',box:'Magazyn'}
const arch={PressureFed:'Ciśnieniowy',TurbopumpOpenExhaust:'Turbopompowy',SolidMotor:'Stałopaliwowy'}
const curves={flat:'Płaska',boost:'Wzmocniony start',taper:'Malejąca',spike:'Impuls'}
const fields={
 chamberDiameterMm:['Średnica komory','mm'],chamberLengthMm:['Długość komory','mm'],
 chamberPressureBar:['Ciśnienie komory','bar',.1],throatDiameterMm:['Średnica gardzieli','mm'],
 exitDiameterMm:['Średnica wylotu','mm'],nozzleLengthMm:['Długość dyszy','mm'],
 injectorPressureDropBar:['Spadek na wtrysku','bar',.1],testAltitudeKm:['Wysokość próby','km',.1],
 pumpMarginPercent:['Margines pompy','%'],grainOuterDiameterMm:['Średnica ziarna','mm'],
 grainLengthMm:['Długość ziarna','mm'],grainWebMm:['Grubość ziarna','mm'],
 testPropellantMassKg:['Paliwo na silnik','kg'],developmentPace:['Tempo rozwoju','',.01],
 targetLStarM:['Długość L*','m',.01],chamberCount:['Komory na silnik','szt.']
}
const msg={LSTAR_LONG:'Zbyt długa komora',LSTAR_SHORT:'Zbyt krótka komora',LOW_INJECTOR_DP:'Mały spadek ciśnienia',HIGH_INJECTOR_DP:'Duży spadek ciśnienia',LOW_PUMP_MARGIN:'Mały margines pompy',FEED_LIMIT:'Granica układu zasilania',HIGH_KN:'Wysokie Kn',LOW_KN:'Niskie Kn',EROSIVE_BURNING:'Spalanie erozyjne',MOTOR_OVERPRESSURE:'Przekroczone ciśnienie',SEPARATION:'Separacja przepływu',EXTRAPOLATION:'Ekstrapolacja LAB',TECH:'Blokada technologii',NORMALIZATION:'Poza zakresem gry'}
Object.assign(msg,{MODEL_FLOOR:'Dolna granica modelu',FLOW_SEPARATION:'Separacja przepływu',STEEP_DIVERGENCE:'Duży kąt dyszy',UNDEREXPANSION:'Niedostateczne rozprężenie',NO_BURN:'Brak ciągu'})
const outcome={Nominal:'Nominalna',Anomaly:'Anomalia',Rud:'Rozpad silnika',Unavailable:'Brak próby'}
function toast(s,bad=false){
 const el=$('#toast');el.hidden=false;el.className=bad?'error':'';el.textContent=s
 clearTimeout(timer);timer=setTimeout(()=>el.hidden=true,4000)
}
function error(e){
 if(e.name==='AbortError')return
 const t=e.message||String(e)
 if(modal.open)$('#dialogError').innerHTML=note(esc(t),'bad')
 else toast(t,true)
}
function dialog(title,html,wide=false){
 modal.className=wide?'wide':''
 modal.innerHTML=header('',title,btn('close','','x','ghost','','Zamknij'))+`<div class="stack dialogbody">${html}<div id="dialogError"></div></div>`
 if(!modal.open)modal.showModal()
}
// The local desktop server substitutes its session token into index.html.
const web=$('meta[name=session]').content.startsWith('_')
async function request(action,data={},signal){
 if(web)return (await import('./browser.js')).request(action,data,signal)
 const r=await fetch('/api',{method:'POST',headers:{'X-Workshop':$('meta[name=session]').content,'Content-Type':'application/json'},body:JSON.stringify({action,...data}),signal})
 if(!r.ok){
  const fault=await r.json().catch(()=>({}))
  throw new Error(fault.message?fault.code+' · '+(fault.field||'')+' · '+fault.message:'Nie udało się połączyć z Workshop.')
 }
 return action==='ping'?{}:r.json()
}
// Serialize reads and edits against the same project. Never silently replace another window's changes.
let chain=Promise.resolve()
function api(action,data={},write=false,signal){
 const payload=structuredClone(data)
 const run=chain.then(async()=>{
   if(write)Object.assign(payload,{version,transaction:id()})
   const result=await request(action,payload,signal)
   if(write||action==='list')version=result.version
   return result.value
 })
 chain=run.catch(()=>{})
 return run
}
async function reload(){
 state=await api('list');draft=state.draft;dirty=false
 $('#project').textContent=state.name
 saveLabel.textContent='Zapisano lokalnie'
}
async function flush(){
 clearTimeout(saveTimer)
 if(!dirty){await chain;return}
 const snapshot=JSON.stringify(draft)
 await api('draft',{spec:draft},true)
 if(snapshot===JSON.stringify(draft)){dirty=false;saveLabel.textContent='Zapisano lokalnie'}
}
function change(){
 if(draft.visual)draft.visual=visualFor(draft.design,draft.visual)
 dirty=true;saveLabel.textContent='Zapisywanie…';trial=null;clearTimeout(saveTimer)
 saveTimer=setTimeout(()=>flush().catch(error),380)
}
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=true}})
function download(obj,name){
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([typeof obj==='string'?obj:JSON.stringify(obj,null,2)],{type:name.endsWith('csv')?'text/csv':'application/json'}))
 link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}
function shell(){
 $('#nav').innerHTML=Object.entries(names).map(([k,t])=>btn('page',t,k,k===section?'active':'',k)).join('')
 $('#profile').innerHTML=ic('profile')+'<span>'+esc(draft.profile.name)+'</span>'+ic('down')
 $('#settings').innerHTML=ic('settings')
}
function render(sourceId=''){
 studioView?.dispose();studioView=null
 clearInterval(flight)
 if(!dirty)saveLabel.textContent='Zapisano lokalnie'
 shell()
 if(section==='graph'){
   mountResearch({main,state,catalog,esc,ic,api,toast,error,download,saveLabel,id,fields,
     refresh:async()=>{await reload();shell();return state}})
   return
 }
 if(section==='grid'||section==='factory'){
   mountSettlement({main,catalog,state,api,esc,num,ic,download,error,header,id,toast,section,saveLabel,
     refresh:async()=>{await reload();return state}})
   return
 }
 if(section==='rocket'||section==='payload'){
   mountAssembly({main,catalog,state,api,esc,num,ic,download,error,header,id,toast,production,kind:section,
    saveLabel,refresh:async()=>{await reload();return state}})
   return
 }
 if(section==='engine')designer()
 else if(section==='book')library()
 else if(section==='box')warehouse()
 else if(section==='physics')mountPhysics({main,catalog,state,draft,api,esc,num,ic,download,error,fields,sourceId})
 else bench()
}
function slider(key){
 const [label,u,step=1]=fields[key], v=draft.design[key],limits=catalog.limits[key]||{min:1,max:Math.floor(catalog.maxChambers/engineCount(draft.design.cluster))}
 let {min,max}=limits
 if(draft.lab&&['chamberDiameterMm','exitDiameterMm'].includes(key))max=20000
 if(key==='exitDiameterMm')min=Math.min(max-1,Math.max(min,draft.design.throatDiameterMm+1))
 const band=draft.profile.access?.bands.find(b=>b.field===key)
 const pct=Math.min(100,Math.max(0,100*(v-min)/(max-min||1)))
 return `<div class="param"><div class="row"><label for="n-${key}">${label}</label>
 <div class="num"><input id="n-${key}" type="number" step="${step}" value="${v}" data-param="${key}">${u}</div></div>
 <input aria-label="${label} · suwak" data-slider="${key}" type="range" min="${min}" max="${max}" step="${step}" value="${v}" style="--pct:${pct}%">
 ${band?'<small class="aqua">Profil W7 · '+num(band.min)+'–'+num(band.max)+' '+u+'</small>':''}</div>`
}
const designSelect=(k,t,o,v=draft.design[k])=>select('d-'+k,t,o,v)
function controls(){
 const d=draft.design,solid=d.architecture==='SolidMotor'
 const propellants=Object.fromEntries((solid?catalog.solids:catalog.liquids).map(p=>[p.id,p.label]))
 const shape=solid?designSelect('grain','Geometria ziarna',Object.fromEntries(catalog.grains.map(k=>[k,k])))+['grainOuterDiameterMm','grainLengthMm','grainWebMm'].map(slider).join(''):
 [slider('chamberDiameterMm'),slider(d.chamberMode==='Dimensions'?'chamberLengthMm':'targetLStarM')].join('')
 let content=''
 if(panel==='shape')content='<div id="clusterPicker" class="clusterPicker"><label>Układ silników</label></div>'+shape+['throatDiameterMm','exitDiameterMm','nozzleLengthMm'].map(slider).join('')+
 designSelect('nozzle','Kształt dyszy',{Conical:'Stożkowa',Bell:'Dzwonowa'})+
 (solid?'':slider('chamberCount')+designSelect('chamberMode','Wymiarowanie',{Dimensions:'Długość komory',TargetLStar:'Docelowe L*'}))
 if(panel==='feed')content=designSelect('architecture','Architektura',arch)+designSelect('propellantId','Paliwo',propellants)+
 (solid?note('Masa i ciśnienie wynikają z geometrii ziarna.','info'):['chamberPressureBar','injectorPressureDropBar',...(d.architecture==='PressureFed'?[]:['pumpMarginPercent']),'testPropellantMassKg'].map(slider).join(''))+
 '<div class="divider"></div>'+slider('developmentPace')
 if(panel==='run')content=slider('testAltitudeKm')+select('curve','Przebieg ciągu',{...curves,custom:'Własna krzywa'},curveKey(d))+
 btn('curve','Edytuj punkty','edit','ghost')+'<div class="divider"></div>'+trialInputs()+`<p class="sub">Czas 0 oznacza pełną próbę. Ziarno steruje losowaniem zdarzeń.</p><div class="divider"></div>${btn('page','Serie pomiarowe','graph','','test')}`
 $('#params').innerHTML=content
 if(panel==='shape')formationPicker($('#clusterPicker'),d.cluster,rings=>{
  if(engineCount(rings)*d.chamberCount>catalog.maxChambers){
   error(Error('Za dużo wylotów. Zmniejsz liczbę komór na silnik.'))
  }else{
   setCluster(d,rings);change();update()
  }
  controls()
 },error)
}
function curveKey(d){
 if(!d.thrustCurve)return 'flat'
 return Object.keys(catalog.curves).find(k=>JSON.stringify(catalog.curves[k])===JSON.stringify(d.thrustCurve))||'custom'
}
const trialInputs=()=>`<div class="grid2">${inp('seed','Ziarno',draft.seed,'number','min="0"')+inp('duration','Czas [s]',draft.duration,'number','min="0" step="any"')}</div>`
function engineSubtitle(){
 const d=draft.design
 return `${draft.historical?'Specyfikacja':'Projekt'} · ${draft.year} &nbsp; / &nbsp; ${arch[d.architecture]} &nbsp; / &nbsp; ${esc([...catalog.liquids,...catalog.solids].find(x=>x.id===d.propellantId)?.label)}`
}
function designer(){
 studioView?.dispose();studioView=null
 report=null
 const testPanel=`${header('test','Hamownia',`<select aria-label="Wielkość na wykresie" id="chart">${options({thrustN:'Ciąg · kN',chamberPressureBar:'Ciśnienie · bar',specificImpulseS:'Isp · s'},chart)}</select>`)}
 <div class="chartArea" id="chartArea"></div>
 <div class="chartBottom row between"><span id="testLabel" class="muted"></span>${btn('test','Uruchom próbę','play','primary')}</div>`
 main.innerHTML=`<div class="toolbar engineToolbar">
 <div style="min-width:0"><div class="row"><h1 class="truncate">${esc(draft.name)}</h1>${btn('meta','','edit','ghost','','Nazwa, rok i dane historyczne')}</div>
 <div class="sub truncate" id="engineSubtitle">${engineSubtitle()}</div></div>
 ${tabs('engineView',{classic:'Przekrój 2D',studio:'Studio 3D'},studio?'studio':'classic')}
 <div class="row">${btn('new','Nowy','plus','ghost')+btn('page','Presety','grid','','book')+btn('release','Zapisz rewizję','save')+btn('produce','Produkuj','factory','primary')}</div></div>
 <div class="work">
 ${studio?studioPanels(ic,header):`
 <aside class="panel col">${header('settings','Parametry',btn('reset','','refresh','ghost','','Przywróć ustawienia bazowe'))}
 ${tabs('panel',{shape:'Geometria',feed:'Zasilanie',run:'Próba'},panel,'tabs')}
 <div id="params" class="params scroll grow"></div>
 <div class="paneltop" style="border-top:1px solid var(--line);border-bottom:0"><span class="muted">Tryb</span>${tabs('mode',{game:'Eonward',lab:'LAB'},draft.lab?'lab':'game')}</div>
 </aside>
 <section class="center">
 <div class="panel drawing col">${header('engine','Przekrój silnika',btn('zoom','','expand','ghost','','Powiększ rysunek'))}
 <div id="diagram"></div><div class="legend"><span id="viewStatus"></span><span>SCHEMAT 2D &nbsp; / &nbsp; mm</span></div></div>
 <div class="panel col">${testPanel}</div>
 </section>`}
 <aside class="panel col ${studio?'studioSide':''}">${header('graph','Osiągi','<span id="status"></span>')}
 <div id="results" class="scroll grow"></div>${studio?testPanel:''}</aside>
 </div>`
 if(studio)studioView=mountStudio({root:main,draft,catalog,ic,toast,error,change:()=>{
  change();$('#engineSubtitle').innerHTML=engineSubtitle();update(70)
 }})
 else controls()
 $('[data-do=test]').disabled=true
 update()
}
let calcTimer
function update(delay=0){
 clearInterval(flight);clearTimeout(calcTimer);const current=++seq
 studioView?.setTrial(null)
 if($('#results'))$('[data-do=test]').disabled=true
 calcTimer=setTimeout(async()=>{
 try{
  const fresh=await api('evaluate',{spec:draft})
  if(current!==seq||!$('#results'))return
  report=fresh
  draw()
 }catch(e){if(current===seq&&$('#results'))$('#results').innerHTML=note(esc(e.message),'bad')}
 },delay)
}
function diagnostics(r){
 const fuel=catalog.liquids.find(p=>p.id===r.requested.propellantId)
 const hints={
  FLOW_SEPARATION:'Ciśnienie wylotowe jest za niskie względem otoczenia. Porównaj wyniki na większej wysokości.',
  STEEP_DIVERGENCE:'Sprawdź wpływ długości dyszy i jej kształtu na ciąg.',
  UNDEREXPANSION:'Ciśnienie na wylocie przekracza zakres optymalny dla tej wysokości.',
  EDITED_THRUST_CURVE:'Własna krzywa zmienia ciąg. Model zachowuje przepływ i czas pracy.',
  FEED_LIMIT:'Ciśnienie przekracza zakres katalogowy wybranego zasilania.',
  LOW_PUMP_MARGIN:'Margines pompy jest mniejszy niż 15%.'
 }
 if(fuel)hints.LSTAR_LONG=hints.LSTAR_SHORT='L* = '+num(r.performance?.characteristicLengthM)+' m. Dla tej pary paliw zakres modelu wynosi '+num(fuel.minLStarM)+'–'+num(fuel.maxLStarM)+' m.'
 return r.notes.map(n=>{
   const label=n.field==='sim'?n.code:fields[n.field]?.[0]||n.field
   const hint=hints[n.code]
   const details=hint?esc(hint)+'<details><summary>Komunikat Sim</summary>'+esc(n.message)+'</details>':esc(n.message)
   return note(`<b>${esc(msg[n.code]||n.code)}</b> · ${esc(label)}<br>${details}`,n.error?'bad':'')
 }).join('')||note('Model nie zgłosił ostrzeżeń.','info')
}
const delta=(a,b)=>a==null||b==null?'—':(a>=b?'+':'')+num((a-b)*100/b,1)+'%'
function draw(){
 const r=report,p=r.performance,d=draft.design,ref=draft.reference,units=engineCount(d.cluster)
 if(studio)studioView.setPerformance(p)
 else $('#diagram').innerHTML=engine(d,p)
 $('#status').innerHTML=chip(!r.valid?'Błąd':r.experimental?'LAB':r.notes.length?'Uwagi '+r.notes.length:'OK',!r.valid||r.notes.length?'warn':'ok')
 if(!studio)$('#viewStatus').innerHTML=`<span class="${!r.valid||r.experimental?'orange':'aqua'}"><i class="dot"></i>${r.experimental?'EKSTRAPOLACJA':r.valid?'SIM.HARDWARE':'BRAK WYNIKU'}</span>`
 $('#results').innerHTML=p?`<div class="hero"><span class="caps muted">Ciąg przy ${num(d.testAltitudeKm)} km</span><strong>${num(p.thrustN/1000)} <small>kN</small></strong></div>
 ${units>1?`<div class="clusterMetrics">${ringMap(d.cluster,d.chamberCount)}<div><b>${units} × ${d.chamberCount} · ${units*d.chamberCount} wyl.</b><small>${num(p.thrustN/units/1000)} kN / silnik</small></div></div>`:''}
 <div class="pad" style="padding-top:.32rem">
 ${metric('Impuls właściwy',num(p.specificImpulseS,1),'s')+metric('Przepływ',num(p.massFlowKgS),'kg/s')+
 metric('Czas pracy',num(p.burnTimeS),'s')+metric('Ciąg w próżni',num(p.vacuumThrustN/1000),'kN')+
 metric('Masa sucha',num(p.dryMassKg,1),'kg')+metric(units>1?'Bez awarii zespołu':'Niezawodność',num(100*p.reliability,units>1?3:1),'%')}
 <div class="eyebrow">Diagnostyka</div>${diagnostics(r)}
 <div class="eyebrow">Parametry modelu</div>
 ${metric('Ciśnienie',num(p.chamberPressureBar),'bar')+metric('Paliwo',num(p.propellantMassKg),'kg')+metric('L*',num(p.characteristicLengthM),'m')+metric('Rozprężenie',num(p.expansionRatio))+
 metric('Impuls całkowity',num(p.totalImpulseNs/1000),'kN·s')}
 <div class="eyebrow">Odniesienie · ${({source:'źródło',estimate:'szacunek',derived:'obliczenia'})[ref.origin]}</div>
 ${metric('Ciąg',num(ref.thrustKn),'kN')+metric('Różnica ciągu',delta(p.thrustN/1000,ref.thrustKn))+metric('Czas lotu',num(ref.seconds),'s')+metric('Różnica czasu',delta(p.burnTimeS,ref.seconds))}
 <p class="sub" style="overflow-wrap:anywhere">${esc(ref.conditions)}<br>${esc(ref.source)}</p>${btn('meta','Źródła i metryka','edit','ghost')}
 </div>`:`<div class="pad">${diagnostics(r)}<p class="sub">LAB pozwala przekroczyć maksymalną średnicę komory lub wylotu do 20 000 mm. To granica eksperymentu, nie fizyki.</p></div>`
 $('[data-do=test]').disabled=!p
 chartView()
}
function sameSpec(a,b){
 // Optional fields can be added in either order by the editor.
 const key=s=>JSON.stringify({...s,design:{...s.design,cluster:undefined},cluster:s.design.cluster})
 return key(a)===key(b)
}
function chartView(fraction=1){
 if(!report)return
 const ran=trial&&!trial.sweep&&sameSpec(trial.spec,draft), p=report.performance
 const samples=ran?trial.result.samples:p?.burnCurve||[]
 let points=samples.map(s=>({x:s.timeS,y:chart==='thrustN'?s.thrustN/1000:chart==='specificImpulseS'?s.specificImpulseS??(s.massFlowKgS?s.thrustN/s.massFlowKgS/9.80665:0):s.chamberPressureBar}))
 if(points.length&&points[0].x>0)points.unshift({...points[0],x:0})
 const time=(points.at(-1)?.x||0)*fraction
 $('#chartArea').innerHTML=plot(points,{thrustN:'kN',specificImpulseS:'s',chamberPressureBar:'bar'}[chart],'s',false,fraction<1?time:null,studio)
 $('#testLabel').textContent=ran?(fraction<1?'Próba · '+num(time)+' s':outcome[trial.result.outcome]+(trial.result.failedEngine?' · silnik '+trial.result.failedEngine:'')+(trial.result.eventTimeS!=null?' · '+num(trial.result.eventTimeS)+' s':'')+' · zapisano'):'Podgląd · '+num(draft.design.testAltitudeKm)+' km'
}
function profileWindow(){
 const pr=draft.profile
 dialog('Profil technologiczny',`<p class="muted">Badania i budynki uwzględniają rok. Profil z W7 zachowuje ograniczenia części i parametrów. Profile startowe są testowe.</p>
 ${select('baseProfile','Wybierz bazę',Object.fromEntries(state.profiles.map(p=>[p.id,p.name])),pr.id)}
 <div class="grid2">${inp('pName','Nazwa wariantu',pr.name+' · kopia')+inp('pYear','Rok',pr.year,'number')}</div>
 <div id="techList" class="grid2"></div><div id="changes" class="sub"></div>
 <div class="actions">${btn('switch','Użyj bazy')+btn('addProfile','Zapisz i aktywuj wariant','plus','primary')}</div>`)
 showTech(pr)
}
function showTech(pr){
 $('#techList').innerHTML=Object.entries(catalog.tech).map(([k,t])=>`<label class="control"><input type="checkbox" value="${k}" ${pr.tech.includes(k)?'checked':''}>${esc(t)}</label>`).join('')
 diffTech()
}
function diffTech(){
 const list=getTech(),old=draft.profile.tech
 $('#changes').textContent='Zmiany względem aktywnego profilu: '+(Object.keys(catalog.tech).filter(k=>list.includes(k)!==old.includes(k)).map(k=>(list.includes(k)?'+ ':'− ')+catalog.tech[k]).join(', ')||'brak')
}
const getTech=()=>$$('#techList input:checked').map(el=>el.value)
function metadata(next='metadata'){
 const r=draft.reference
 dialog('Metryka projektu',`${inp('title','Nazwa projektu',draft.name)}
 <div class="grid2">${inp('year','Rok',draft.year,'number')+inp('family','Rodzina',draft.family)}</div>
 ${select('style','Przeznaczenie',{design:'Projekt inżynieryjny',history:'Specyfikacja historyczna'},draft.historical?'history':'design')}
 <p class="muted">Parametry modelu można dopasować do danych odniesienia. Zostaw nieznane wartości puste.</p>
 <div class="grid2">${inp('refThrust','Ciąg odniesienia [kN]',r.thrustKn,'number','step="any"')+inp('refTime','Czas odniesienia [s]',r.seconds,'number','step="any"')}</div>
 ${select('origin','Pochodzenie danych odniesienia',{estimate:'Szacunek',source:'Dane źródłowe',derived:'Obliczenia'},r.origin)+inp('source','Źródło / notatki',r.source)+inp('conditions','Warunki pomiaru',r.conditions)}
 <div class="actions">${btn('applyMeta',next==='metadata'?'Zastosuj':'Zapisz rewizję','save','primary',next)}</div>`)
}
function library(){
 main.innerHTML=`<div class="toolbar"><div><h1>Biblioteka silników</h1><p class="sub">Wczytanie otwiera edytowalny szkic. Wydane rewizje pozostają w bibliotece.</p></div><div class="row">${btn('import','Importuj JSON','plus')+btn('new','Nowy silnik','engine','primary')}</div></div>
 <div class="row wrap">${tabs('lib',{preset:'Presety Sim',own:'Moje rewizje'},lib)}
 <input id="query" placeholder="Szukaj po nazwie, rodzinie, roku lub profilu…" class="grow" aria-label="Szukaj">
 ${btn('compare','Porównaj','copy')}</div>
 <div id="cards" class="grid3" style="margin-top:1rem"></div>`
 cards()
}
const allItems=()=>[...state.library.slice().reverse(),...catalog.presets.map(spec=>({spec,key:spec.preset}))]
const findItem=k=>allItems().find(item=>item.key===k)
function cards(){
 const q=val('query').trim().toLowerCase()
 const items=allItems().filter(r=>!!r.number===(lib==='own')&&[r.spec.name,r.spec.family,r.spec.visual?.id,r.spec.year,r.spec.profile.name].join(' ').toLowerCase().includes(q))
 $('#cards').innerHTML=items.map(({spec:s,key,number:n})=>`<article class="card">
 <div class="row between">${chip(n?'R'+n+' / '+s.year:'SIM · '+s.year)}${s.visual?chip('3D · '+s.visual.id,'ok'):''}<small>${esc(s.family)}</small></div>
 <h2>${esc(s.name)}</h2><p class="muted">${arch[s.design.architecture]} · ${esc(s.design.propellantId)}<br>${n?esc(s.profile.name):'Profil po otwarciu: '+esc(draft.profile.name)}</p>
 <div class="row wrap">${btn('open','Otwórz','engine','',key)+btn('clone','Klonuj','copy','ghost',key)+(n?btn('export','','download','ghost',key,'Eksportuj JSON')+btn('produce','','factory','ghost',key,'Produkuj'):'')}</div></article>`).join('')||empty('Brak pasujących silników. Zapisz pierwszą rewizję w Projekcie.')
}
async function comparison(){
 const get=k=>k==='current'?draft:findItem(k).spec
 const a=get(val('left')),b=get(val('right'))
 const [l,r]=await Promise.all([a,b].map(spec=>api('evaluate',{spec})))
 if(!$('#diff'))return
 const row=(t,x,y)=>`<tr><td>${esc(t)}</td><td>${esc(x)}</td><td class="${x!==y?'aqua':''}">${esc(y)}</td></tr>`
 const perf=rep=>rep.performance||{}
 $('#diff').innerHTML=`<table><thead><tr><th>Porównanie</th><th>A</th><th>B</th></tr></thead><tbody>
 ${row('Profil',a.profile.name,b.profile.name)+row('Architektura',arch[a.design.architecture],arch[b.design.architecture])+row('Paliwo',a.design.propellantId,b.design.propellantId)+
 row('Tryb',a.lab?'LAB':'Eonward',b.lab?'LAB':'Eonward')+
 row('Krzywa',curveKey(a.design),curveKey(b.design))+
 row('Układ silników',a.design.cluster?.join('+')??'1',b.design.cluster?.join('+')??'1')+
 row('Dysza',a.design.nozzle,b.design.nozzle)+row('Rok',a.year,b.year)+
 row('Ciąg [kN]',num(perf(l).thrustN/1000),num(perf(r).thrustN/1000))+
 row('Impuls [s]',num(perf(l).specificImpulseS),num(perf(r).specificImpulseS))+
 row('Czas pracy [s]',num(perf(l).burnTimeS),num(perf(r).burnTimeS))+
 row('Masa [kg]',num(perf(l).dryMassKg),num(perf(r).dryMassKg))+
 Object.entries(fields).filter(([k])=>a.design[k]!==b.design[k]).map(([k,[t,u]])=>row(t+' '+u,num(a.design[k]),num(b.design[k]))).join('')}
 </tbody></table>`
}
const kLabel=r=>(r.spec?.name??r.name)+(r.number?' · R'+r.number:' · Sim')
const stockItem=key=>state.builds.find(x=>x.key===key)||findItem(key)
function warehouse(){
 main.innerHTML=`<div class="toolbar"><div><h1>Magazyn i produkcja</h1><p class="sub">Czas symulacji · ${num(state.clock)} h</p></div><div class="row wrap">${btn('resources','Zasoby','settings')+btn('advance','Przewiń czas','clock')+btn('produce','Produkuj','factory','primary')}</div></div>
 <div class="grid3">${[['Kredyty',num(state.credits)],['Metal',num(state.metal)],['Wolne egzemplarze',num(state.lots.reduce((a,b)=>a+(b.ready<=state.clock?b.free:0),0))]].map(([k,v])=>`<div class="panel hero"><span class="caps muted">${k}</span><strong>${v}</strong></div>`).join('')}</div>
 <div class="eyebrow">Partie · ${state.lots.length}</div>
 <div class="panel table">${state.lots.length?`<table><thead><tr><th>Projekt</th><th>Produkcja</th><th>Jakość</th><th>Wolne</th><th>Rezerwacja</th><th>Montaż</th><th>W rakietach</th><th>Operacja</th></tr></thead><tbody>${state.lots.slice().reverse().map(l=>{
 const o=l.order,pending=l.ready>state.clock
 return `<tr><td><b>${esc(kLabel(stockItem(l.revision)))}</b><div class="sub">${l.id.slice(0,8)} · ${o.units} szt.</div></td><td>${o.mode} · ${o.factory}<div class="sub">${pending?'Gotowe za '+num(l.ready-state.clock)+' h':'Gotowe'} · ${o.grade}</div></td><td>${num(o.quality)}%</td><td>${pending?'—':l.free}</td><td>${l.reserved}</td><td>${l.mounted}</td><td>${l.used}</td><td>${btn('lot',pending?'Kolejka':'Zarządzaj','','',l.id)}</td></tr>`
 }).join('')}</tbody></table>`:empty('Brak partii. Wybierz projekt i kliknij Produkuj.')}</div>`
}
function production(key){
 const item=stockItem(key)
 dialog('Zlecenie produkcji',`<h2>${esc(kLabel(item))}</h2><p class="muted">Aktywny profil · ${esc(draft.profile.name)}</p>
 <div class="grid2">${inp('units','Liczba sztuk',5,'number','min="1"')+select('mode','Tryb',{Instant:'Instant',Creative:'Creative',Simulation:'Simulation'},'Instant')+
 select('factory','Zakład',{A:'A · standard',B:'B · szybszy (+15% kr)'})+select('grade','Kontrola jakości',{standard:'Standardowa',premium:'Rozszerzona'})+inp('orderSeed','Ziarno jakości',draft.seed,'number')}</div>
 ${item.rocket?select('supplyMode','Źródło silników i ładunku',{fill:'Magazyn + wyprodukuj braki',stock:'Wyłącznie magazyn',build:'Wyprodukuj komplet od zera'},'fill'):''}
 <div id="quote"></div><div class="actions">${btn('confirm','Produkuj','factory','primary',key)}</div>`)
 revisionKey=key
 refreshQuote()
}
const order=()=>({id:revisionKey,units:number('units'),mode:val('mode'),factory:val('factory'),grade:val('grade'),seed:number('orderSeed'),source:$('#supplyMode')?.value||'fill'})
let quoteNo=0
async function refreshQuote(){
 const n=++quoteNo, button=$('[data-do=confirm]')
 button.disabled=true
 $('#dialogError').innerHTML=''
 try{
 const q=await api('quote',order())
 if(!$('#quote')||n!==quoteNo)return
 $('#quote').innerHTML=(q.bill||[]).map(b=>metric(esc(b.name)+' × '+b.units,'stan '+b.available+' · pobierz '+b.take+' · dorób '+b.make)).join('')+
 metric(q.bill?.length?'Montaż bez części / szt.':'Cennik za sztukę',num(q.unitPrice)+' kr · '+num(q.unitMetal),'met.')+
 metric('Koszt partii',num(q.credits)+' kr · '+num(q.metal),'met.')+metric('Jakość partii',num(q.quality),'%')+
 metric('Czas produkcji',q.mode==='Simulation'?num(q.hours):'0','h')+
 `<p class="sub">${q.estimated?'Koszty szacowane na podstawie modelu.':'Bazowe ceny katalogu Sim.'} Zakłady i jakość są uproszczeniem Workshop. ${q.mode==='Creative'?'Creative pomija koszty oraz wymagania technologiczne.':''}</p>`+
 q.blockers.map(b=>note(esc(b),'bad')).join('')
 button.disabled=!!q.blockers.length
 }catch(e){if(n===quoteNo)error(e)}
}
function bench(){
 const previous=$('#field')&&{field:val('field'),kind:val('inputKind'),entries:$('#values')?{values:val('values')}:{start:val('start'),end:val('end'),step:val('step')}}
 const history=state.trials.filter(t=>t.model===catalog.model).reverse()
 main.innerHTML=`<div class="toolbar"><div><h1>Hamownia</h1><p class="sub">${esc(draft.name)} · ${draft.lab?'LAB':'Eonward'} · stałe pozostałe parametry szkicu</p></div>
 <div class="row">${btn('page','Wróć do projektu','back','','engine')+btn('test','Pojedyncza próba','play','primary')}</div></div>
 <div class="flex">
 <div class="side stack">
 <div class="panel">${header('graph','Seria pomiarowa')}
 <div class="pad stack">${tabs('mode',{game:'Eonward',lab:'LAB'},draft.lab?'lab':'game')}
 ${select('field','Zmieniany parametr',Object.fromEntries(Object.entries(fields).filter(([k])=>catalog.limits[k]&&applicable(k)).map(([k,[t,u]])=>[k,t+' · '+u])),'exitDiameterMm')}
 ${select('inputKind','Sposób próbkowania',{list:'Lista wartości',range:'Od / do / krok'})}
 <div id="range"></div>
 <div class="row">${btn('sweep','Uruchom serię','play','primary grow')+btn('stop','','x','','','Przerwij serię')}</div></div></div>
 <div class="panel">${header('clock','Historia',chip(history.length))}
 <div class="scroll" style="max-height:300px">${history.map(t=>`<button class="ghost" style="width:100%;justify-content:start" data-do="trial" data-key="${esc(t.id)}">${ic(t.sweep?'graph':'test')}<div class="truncate" style="text-align:left">${esc(t.name)}<div class="sub">${new Date(t.at).toLocaleString('pl-PL')} · ${t.sweep?t.sweep.values.length+' pkt':'próba'}</div></div></button>`).join('')||empty('Tu pojawią się zapisane próby.')}</div></div>
 </div>
 <div class="grow stack" id="trialView"></div></div>`
 if(previous&&applicable(previous.field)){
  $('#field').value=previous.field
  $('#inputKind').value=previous.kind
 }
 rangeForm()
 if(previous&&val('field')===previous.field)for(const [k,v] of Object.entries(previous.entries))$('#'+k).value=v
 if(trial)trialView()
 else $('#trialView').innerHTML=`<div class="panel drawing col" style="height:380px">${header('engine','Projekt próby')}<div id="diagram">${engine(draft.design,report?.performance)}</div></div>${note('Zacznij od listy przykładowych średnic. W Eonward zobaczysz granicę wejść gry. Przełącz na LAB i powtórz serię, aby porównać ekstrapolację do 10 m.','info')}`
}
function applicable(k){
 const d=draft.design
 if(d.architecture==='SolidMotor')return !/^(chamber|injector|pump|target|testPropellant)/.test(k)
 return !k.startsWith('grain')&&(k!=='pumpMarginPercent'||d.architecture==='TurbopumpOpenExhaust')&&
 (k!=='targetLStarM'||d.chamberMode==='TargetLStar')&&(k!=='chamberLengthMm'||d.chamberMode==='Dimensions')
}
function rangeForm(){
 const field=val('field'),{min,max}=catalog.limits[field],v=draft.design[field]
 const values=['exitDiameterMm','chamberDiameterMm'].includes(field)?[v,max-1,max,max+1,5000,10000]:[min,v,max]
 $('#range').innerHTML=val('inputKind')==='list'?`<label>Wartości · rozdziel średnikiem<textarea rows="3" id="values">${values.join('; ')}</textarea></label>`:
 `<div class="stack"><div class="grid2">${inp('start','Od',min,'number')+inp('end','Do',max,'number')}</div>${inp('step','Krok',(max-min)/10,'number')}</div>`
}
function seriesRequest(){
 let values=[]
 if(val('inputKind')==='list')values=val('values').trim().split(/[;\s]+/).filter(Boolean).map(x=>Number(x.replace(',','.')))
 else{
  const a=number('start'),b=number('end'),d=number('step')
  if(d<=0||b<a)throw new Error('Sprawdź zakres i dodatni krok.')
  for(let i=0;i<501&&a+i*d<=b+d*1e-10;i++)values.push(Number((a+i*d).toPrecision(13)))
 }
 if(!values.length||values.length>500||!values.every(Number.isFinite))throw new Error('Wymagane 1–500 skończonych wartości.')
 return {field:val('field'),values}
}
function trialView(){
 const {result:r,sweep:s,spec:b}=trial
 let html=`<div class="row between wrap"><div><h2>${esc(b.name)} · ${s?esc(fields[s.field][0]):'Próba pojedyncza'}</h2>
 <p class="sub">${b.lab?'LAB':'Eonward'} · ${b.design.testAltitudeKm} km · ziarno ${b.seed}${b.visual?' · 3D '+esc(b.visual.id):''} ${b.design.cluster?' · '+b.design.cluster.join('+')+' siln.':''}${r.failedEngine?' · awaria silnika '+r.failedEngine:''} · ${esc(trial.model.slice(0,21))}</p></div>
 <div class="row wrap">${btn('trialAB','Porównaj W2.5','physics')+btn('loadTrial','Do projektu','engine')+btn('json','JSON','download')+btn('csv','CSV','download')}</div></div>`
 if(s){
 const first=r.find(p=>p.notes.length),gap=r.find(p=>p.status==='invalid'),unit=fields[s.field][1]
 const floor=r.find(p=>p.notes.some(n=>n.code==='MODEL_FLOOR'))
 if(floor)html+=note('Pierwszy punkt z dolnym limitem modelu: '+num(floor.value,5)+' '+unit+'. '+esc(floor.notes.find(n=>n.code==='MODEL_FLOOR').message))
 html+=`<div class="panel col">${header('graph','Ciąg nominalny',chip(r.length+' pkt'))}<div class="chartArea" style="height:250px;flex:auto">${plot(r.map(p=>({x:p.value,y:p.thrustKn,status:p.status})), 'kN',unit,true)}</div></div>
 <p class="sub">Pierwsza uwaga · ${first?num(first.value)+' '+unit+' / '+esc(first.notes[0].code):'brak'} &nbsp; · &nbsp; Pierwsza przerwa · ${gap?num(gap.value)+' '+unit:'brak'} &nbsp; · &nbsp; Pomarańczowy punkt oznacza uwagę lub LAB.</p>
 <div class="panel table"><table><thead><tr><th>Żądane [${unit}]</th><th>Limit Sim¹</th><th>Użyte</th><th>Ciąg [kN]</th><th>Isp [s]</th><th>Status i reguły</th></tr></thead><tbody>${r.map(p=>`<tr><td>${num(p.value,5)}</td><td>${num(p.game,5)}</td><td>${num(p.applied,5)}</td><td>${num(p.thrustKn)}</td><td>${num(p.isp)}</td><td class="${p.status}"><details><summary>${p.status.toUpperCase()} · ${esc(p.notes[0]?.code||p.outcome)}</summary>${p.notes.map(n=>esc(n.message)).join('<br>')}</details></td></tr>`).join('')}</tbody></table></div><small>¹ Wartość po normalizacji w grze. Kreska oznacza brak wyniku.</small>`
 }else{
 html+=`<div class="panel col">${header('test','Ciąg w czasie',chip(outcome[r.outcome]||'Brak wyniku',r.outcome==='Nominal'?'ok':'warn'))}
 <div class="chartArea" style="height:250px;flex:auto">${plot(r.samples.map(p=>({x:p.timeS,y:p.thrustN/1000})),'kN','s',false,r.eventTimeS)}</div></div>
 <div class="panel pad">${metric('Zdarzenie',num(r.eventTimeS),'s')+metric('Liczba próbek',r.samples.length)+metric('Czas obserwacji',num(r.samples.at(-1)?.timeS),'s')}</div><div>${diagnostics(r)}</div>`
 }
 $('#trialView').innerHTML=html
}
async function write(action,data={},page=section){
 await flush()
 const result=await api(action,data,true)
 await reload()
 modal.close();section=page;render()
 return result
}
function replace(spec){
 draft=structuredClone(spec);section='engine';panel='shape';modal.close();change();render()
}
function selectedRevision(){
 return state.library.find(r=>sameSpec(r.spec,draft))
}
async function runTrial(sweep){
 await flush()
 abort=new AbortController()
 try{
  const snapshot=JSON.stringify(draft)
  const completed=await api(sweep?'sweep':'test',{spec:draft,sweep},true,abort.signal)
  state.trials.push({...completed,name:completed.spec.name})
  if(snapshot!==JSON.stringify(draft))return
  trial=completed
  if(section==='engine'&&report){
   const current=trial
   const start=performance.now()
   clearInterval(flight)
   flight=setInterval(()=>{
    if(!$('#chartArea')||trial!==current){clearInterval(flight);return}
    const fraction=Math.min(1,(performance.now()-start)/2200)
    const result=trial.result
    const exhaust=exhaustState(result,fraction)
    if(studio)studioView.setTrial(exhaust)
    else $('#diagram').innerHTML=engine(draft.design,report.performance,exhaust?.power>0)
    chartView(fraction)
    if(fraction===1)clearInterval(flight)
   },55)
  }else render()
 }finally{abort=null}
}
async function act(action,key){
 switch(action){
 case 'close':modal.close();break
 case 'page':
  await flush();section=key
  if(key==='book')lib='preset'
  render();break
 case 'engineView':
  studio=key==='studio'
  history.replaceState(null,'',location.pathname+location.search+(studio?'#studio':''))
  render();break
 case 'panel':panel=key;designer();break
 case 'mode':draft.lab=key==='lab';change();render();break
 case 'zoom':$('#diagram').classList.toggle('expanded');break
 case 'profile':profileWindow();break
 case 'switch':await write('switch',{id:val('baseProfile')});trial=null;render();break
 case 'addProfile':
  await write('profile',{profile:{id:'',year:number('pYear'),name:val('pName'),tech:getTech(),access:state.profiles.find(p=>p.id===val('baseProfile'))?.access}})
  trial=null;render();break
 case 'settings':
  dialog('Ustawienia pracowni',`${inp('projectName','Nazwa pracowni',state.name)}
  ${inp('zoom','Rozmiar interfejsu [%]',uiSize,'number','min="75" max="160"')}
  <p class="muted" style="overflow-wrap:anywhere">${esc(folder)}<br>Workshop ${catalog.version} · format ${state.schema} · Sim 04740505</p>
  ${web?`<p>Projekt pozostaje w tej przeglądarce. Pobierz kopię przed wyczyszczeniem danych witryny lub zmianą urządzenia.</p>
  <div class="row wrap">${btn('downloadProject','Pobierz projekt','download')+btn('openProject','Wczytaj project.json','down')}</div>`:''}
  <div class="actions">${(web?'':btn('quit','Zakończ Workshop'))+btn('restore','Przywróć kopię')+btn('configure','Zapisz','save','primary')}</div>`);break
 case 'downloadProject':
  await flush()
  download(await api('download-project'),'project.json')
  break
 case 'openProject':
  dialog('Wczytaj projekt',note('Plik zastąpi projekt tej przeglądarki. Zachowamy poprzedni zapis. Przed wczytaniem zapisz otwarte szkice.')+
    '<input type="file" id="projectFile" accept=".json">'+btn('confirmProject','Wczytaj i otwórz','down','primary'))
  break
 case 'confirmProject':{
  const file=$('#projectFile').files[0]
  if(!file)throw Error('Wskaż plik project.json.')
  await flush()
  await api('open-project',{raw:await file.text()},true)
  location.reload();break
 }
 case 'configure':
  uiSize=await api('scale',{scale:Math.max(75,Math.min(160,Math.round(number('zoom'))))})
  scale();await write('rename',{name:val('projectName')});break
 case 'restore':
  dialog('Odzyskiwanie',note('Przywrócić poprzedni zapis? Bieżący plik trafi do osobnej kopii.')+btn('recover','Przywróć poprzedni zapis','refresh'));break
 case 'recover':
  await request('restore',web?{version}:{});location.reload();break
 case 'quit':
  await flush();await request('quit').catch(()=>{});modal.close();main.innerHTML=empty('Workshop zamknięty. Możesz zamknąć kartę.');break
 case 'reset':
  dialog('Przywrócić parametry?',note('Szkic wróci do parametrów bazowych silnika.')+btn('doReset','Przywróć','refresh'));break
 case 'doReset':
  replace({...draft,design:findItem(draft.preset)?.spec.design||catalog.defaults[Object.keys(arch).indexOf(draft.design.architecture)]});break
 case 'meta':metadata();break
 case 'release':metadata('release');break
 case 'applyMeta':{
  const spec={...draft,name:val('title').trim(),year:number('year'),family:val('family'),historical:val('style')==='history',
   reference:{origin:val('origin'),source:val('source'),conditions:val('conditions'),thrustKn:val('refThrust')?number('refThrust'):null,seconds:val('refTime')?number('refTime'):null}}
  if(!spec.name)throw new Error('Wpisz nazwę projektu.')
  trial=null; if(key==='metadata'){await flush();await api('draft',{spec},true);await reload();modal.close();render()}
  else{
   const r=await write('release',{spec})
   toast('Zapisano rewizję R'+r.number)
   if(key==='produce')production(r.key)
  }
  break}
 case 'curve':
  dialog('Krzywa ciągu',`<p class="muted">Jeden punkt w wierszu. Część czasu od 0 do 1 i mnożnik ciągu od 0 do 2, oddzielone spacją.</p>
   <textarea rows="7" id="points">${(draft.design.thrustCurve||catalog.curves.flat||[{timeFraction:0,thrustMultiplier:1},{timeFraction:1,thrustMultiplier:1}]).map(p=>p.timeFraction+' '+p.thrustMultiplier).join('\n')}</textarea>
   ${btn('applyCurve','Zastosuj','','primary')}`);break
 case 'applyCurve':{
  const rows=val('points').trim().split('\n').map(l=>l.trim().replaceAll(',','.').split(/\s+/).map(Number))
  if(rows.length>128||rows[0][0]!==0||rows.at(-1)[0]!==1||rows.some(([x,y,...other],i)=>other.length||!Number.isFinite(x)||!(y>=0&&y<=2)||i&&x<=rows[i-1][0]))throw new Error('Zacznij od 0, zakończ na 1. Punkty muszą być rosnące.')
  draft.design.thrustCurve=rows.map(([timeFraction,thrustMultiplier])=>({timeFraction,thrustMultiplier}))
  change();modal.close();designer();break}
 case 'lib':lib=key;library();break
 case 'open':case 'clone':case 'new':{
  const item=findItem(key)
  const spec=structuredClone(item?.spec||catalog.presets[0])
  if(!item||!item.number||action==='clone'){
   spec.id=id();spec.profile=draft.profile;spec.year=draft.profile.year
  }
  if(action==='new')Object.assign(spec,{name:'Nowy silnik',family:'Własne',preset:null,design:catalog.defaults[0],reference:{source:'',conditions:'',origin:'estimate',thrustKn:null,seconds:null}})
  if(action==='clone')spec.name+=' · kopia'
  if(dirty)await flush()
  dialog('Otwórz projekt',`<p>${esc(spec.name)} · ${spec.year}</p>${note('Bieżący szkic zostanie zastąpiony. Możesz wcześniej zapisać go jako rewizję.')}
  <div class="actions">${btn('saveFirst','Zapisz bieżący i otwórz','save')+btn('replace','Otwórz','engine','primary')}</div>`)
  compareKey=spec;break}
 case 'saveFirst':await api('release',{spec:draft},true);await reload();replace(compareKey);break
 case 'replace':replace(compareKey);break
 case 'export':download(await api('export',{id:key}),'engine-'+key+'.json');break
 case 'import':$('#upload').click();break
 case 'compare':{
  const items=Object.fromEntries([['current','Aktualny szkic'],...allItems().map(r=>[r.key,kLabel(r)])])
  dialog('Porównaj projekty',`<div class="grid2">${select('left','A',items,'current')+select('right','B',items,allItems()[0].key)}</div><div class="table" id="diff"></div>`,true)
  await comparison();break}
 case 'produce':{
  const rev=key||selectedRevision()?.key
  if(rev)production(rev)
  else metadata('produce')
  break}
 case 'confirm':await write('produce',order(),'box');toast('Zapisano zlecenie produkcji');break
 case 'advance':
  dialog('Przewiń czas symulacji',inp('hours','Liczba godzin',24,'number')+btn('tick','Przewiń','clock','primary'));break
 case 'tick':await write('advance',{hours:number('hours')});break
 case 'resources':
  dialog('Zasoby scenariusza',inp('credits','Kredyty',state.credits,'number')+inp('metal','Metal',state.metal,'number')+btn('balance','Zastosuj','save','primary'));break
 case 'balance':await write('balance',{credits:number('credits'),metal:number('metal')});break
 case 'lot':{
  const l=state.lots.find(x=>x.id===key),o=l.order
  dialog('Partia '+key.slice(0,8),`<p>${esc(kLabel(stockItem(l.revision)))} · ${o.mode} · ziarno ${o.seed}</p>
  <div>${metric('Cena partii',num(o.credits),'kr')+metric('Zużycie',num(o.metal),'met.')+metric('Czas modelowy',num(o.hours),'h')}</div>
  ${l.ready>state.clock?btn('cancel','Anuluj i zwróć zasoby','','',key):
    inp('qty','Liczba sztuk',1,'number')+`<div class="grid2">${Object.entries({reserve:'Zarezerwuj',return:'Zwolnij',mount:'Zamontuj z rezerwacji',unmount:'Wymontuj'}).map(([k,t])=>btn(k,t,'','',key)).join('')}</div>`}`);break}
 case 'reserve':case 'return':case 'mount':case 'unmount':case 'cancel':
  await write(action,{id:key,units:action==='cancel'?1:number('qty')});break
 case 'trial':
  trial=await api('trial',{id:key});trialView();break
 case 'trialAB':
  await flush();section='physics';render(trial.id);break
 case 'loadTrial':compareKey=trial.spec;dialog('Otwórz dane próby',note('Otworzyć dane historyczne w miejsce szkicu?')+btn('saveFirst','Zapisz szkic i otwórz','save')+btn('replace','Otwórz','engine','primary'));break
 case 'sweep':await runTrial(seriesRequest());break
 case 'test':await runTrial(null);break
 case 'stop':abort?.abort();break
 case 'json':download(trial,'trial-'+trial.id+'.json');break
 case 'csv':{
  const rows=trial.sweep?trial.result.map(p=>({...p,notes:p.notes.map(n=>n.code).join('|')})):trial.result.samples
  if(!rows.length)throw new Error('Brak próbek.')
  const keys=Object.keys(rows[0])
  download([keys.join(','),...rows.map(r=>keys.map(k=>r[k]??'').join(','))].join('\r\n'),'trial-'+trial.id+'.csv')
  break}
 }
}
function scale(){document.documentElement.style.fontSize=uiSize===100?'':14*uiSize/100+'px'}
document.addEventListener('click',async e=>{
 const b=e.target.closest('button[data-do]')
 if(!b){if(e.target.closest('#diagram.expanded'))$('#diagram').classList.remove('expanded');return}
 if(b.disabled)return
 const action=b.dataset.do
 if(abort&&action!=='stop')return
 b.disabled=true
 try{await act(action,b.dataset.key)}catch(e){error(e)}
 finally{if(b.isConnected)b.disabled=false}
})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape')$('#diagram.expanded,#studioStage.expanded')?.classList.remove('expanded')
 if(e.ctrlKey&&e.key==='s'&&!modal.open){e.preventDefault();if($('#research'))$('#research [data-r=save]').click();else if($('#settlement'))$('#settlement [data-save]')?.click();else if($('#buildRoot'))$('#buildRoot [data-build=save]')?.click();else metadata('release')}
})
document.addEventListener('input',e=>{
 const el=e.target,k=el.dataset.param||el.dataset.slider
 if(k){
  if(el.value==='')return
  const v=Number(el.value)
  if(!Number.isFinite(v)||k==='chamberCount'&&!Number.isInteger(v))return
  const range=$('[data-slider="'+k+'"]')
  if(k==='chamberCount'&&(v<1||v>+range.max)){
   toast('Liczba komór na silnik od 1 do '+range.max+' dla tego układu.',true);return
  }
  draft.design[k]=v;range.value=v
  if(el.dataset.slider)$('#n-'+k).value=v
  range.style.setProperty('--pct',(range.value-range.min)/(range.max-range.min||1)*100+'%')
  change();update(70)
 }
 if(el.id==='query')cards()
 if(['units','orderSeed','grade','mode','factory','supplyMode'].includes(el.id))refreshQuote()
 if(el.closest('#techList'))diffTech()
})
document.addEventListener('change',async e=>{
 try{
  const el=e.target,k=el.id,v=el.value
  if(el.dataset.param){el.value=draft.design[el.dataset.param];if(el.dataset.param==='throatDiameterMm')controls()}
  if(k.startsWith('d-')){
   if(k==='d-architecture'){
    switchArchitecture(draft,v,catalog.defaults)
    toast('Zmieniono architekturę i wyczyszczono odniesienie do presetu')
   }else draft.design[k.slice(2)]=v
   change();designer()
  }
  if(k==='curve'){
   if(v==='custom')return act('curve')
   draft.design.thrustCurve=catalog.curves[v];change();update()
  }
  if(['duration','seed'].includes(k)){
   if(+v<0||!v||k==='seed'&&(!Number.isInteger(+v)||+v>2147483647)||k==='duration'&&+v>1e6){el.value=draft[k];throw new Error('Sprawdź zakres liczby.')}
   draft[k]=+v;change();update()
  }
  if(k==='baseProfile'){
   const p=state.profiles.find(p=>p.id===v)
   $('#pName').value=p.name+' · kopia';$('#pYear').value=p.year;showTech(p)
  }
  if(k==='left'||k==='right')await comparison()
  if(k==='chart'){chart=v;chartView()}
  if(k==='field'||k==='inputKind')rangeForm()
  if(k==='upload'){
   const file=el.files[0];el.value=''
   if(file){await write('import',{package:JSON.parse(await file.text())});lib='own';library();toast('Sprawdzono i wczytano paczkę')}
  }
 }catch(e){error(e)}
})
async function init(){
 if(web){
   $('.online').textContent='●  WEB'
   main.innerHTML=empty('Uruchamianie .NET w przeglądarce… Przy pierwszym starcie pobieranie może potrwać chwilę.')
 }
 const c=await request('catalog');folder=c.folder;catalog=c.value
 uiSize=c.scale;scale()
 if(web&&'serviceWorker' in navigator){
   navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'})
     .then(()=>navigator.serviceWorker.ready)
     .then(()=>$('.online').textContent='●  WEB · OFFLINE')
     .catch(()=>toast('Zapis offline strony niedostępny. Pobierz kopię projektu w ustawieniach.',true))
 }
 if(!web)setInterval(()=>request('ping').catch(()=>{}),45000)
 await reload();render()
}
init().catch(e=>{main.innerHTML=empty(esc(e.message))+btn('restore','Odzyskaj poprzedni zapis')})
