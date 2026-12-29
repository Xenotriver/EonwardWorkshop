import {engine} from './drawing.js'

const quantities={
 thrustKn:['Ciąg nominalny','kN'],isp:['Impuls właściwy','s'],flow:['Przepływ','kg/s'],
 burnTimeS:['Czas nominalny','s'],massKg:['Masa sucha','kg'],lStarM:['L*','m',3],
 reliability:['Bez zdarzenia','%',2,100],observedImpulseKnS:['Impuls w obserwacji','kN·s']
}
const outcomes={Nominal:'Nominalna',Anomaly:'Anomalia',Rud:'Rozpad',Shutdown:'Wyłączenie',
 Degraded:'Degradacja',ChamberOut:'Utrata komory',EngineOut:'Utrata silnika'}
const traces={thrustN:['Ciąg','kN',.001],chamberPressureBar:['Ciśnienie','bar',1],
 specificImpulseS:['Impuls właściwy','s',1]}
const mass={shellKg:'Płaszcz',taperKg:'Część zbieżna',nozzlesKg:'Dysze',headsKg:'Głowice',
 supplyKg:'Wspólne zasilanie',coolingKg:'Chłodzenie',mountKg:'Mocowania',totalKg:'Łącznie'}
const factors={mixing:'Nierównomierność',acoustic:'Oscylacje',heat:'Ciepło',stress:'Konstrukcja',
 wear:'Zużycie',injection:'Wtrysk',feed:'Zasilanie',exhaust:'Dysza'}

// Paired lines share scales. Break each trace independently at rejected measurements.
function graph(lines,unit,xUnit,num,events){
 const points=lines.flat()
 const finite=points.filter(p=>Number.isFinite(p.y))
 if(!finite.length)return '<p class="placeholder">Brak wyników do narysowania. Sprawdź diagnostykę.</p>'
 const low=Math.min(...points.map(p=>p.x)), high=Math.max(...points.map(p=>p.x))
 const max=unit==='%'?100:Math.max(.001,...finite.map(p=>p.y))*1.12
 const X=x=>high===low?360:70+595*(x-low)/(high-low)
 const Y=y=>186-152*y/max
 let svg=`<svg viewBox="0 0 720 222" role="img" aria-label="W2 i W2.5 we wspólnej skali"><text x="10" y="16">${unit}</text><text x="710" y="211" text-anchor="end">${xUnit}</text>`
 for(let i=0;i<5;i++){
  const y=Y(i*max/4), v=low+(high-low)*i/4, x=X(v)
  svg+=`<path stroke="#2b3843" d="M70 ${y}H665M${x} 34V186"/><text x="63" y="${y+4}" text-anchor="end">${num(max*i/4,max<10?2:0)}</text>`
  if(high>low||!i)svg+=`<text x="${x}" y="211" text-anchor="${i===4?'end':'middle'}">${num(v,2)}</text>`
 }
 lines.forEach((line,i)=>{
  let curve='',pen='M',marks=''
  const color=i?'#ff9357':'#63e2d1'
  if(events[i]!=null){
   const x=X(events[i])
   marks+=`<path d="M${x} 34V186" stroke="${color}" opacity=".72" stroke-dasharray="3 4"><title>${i?'W2.5':'W2'} · ${num(events[i],3)} s</title></path>`
  }
  for(const p of line){
   const x=X(p.x)
   if(!Number.isFinite(p.y)){
    pen='M'
    marks+=`<path d="M${x-3} ${173+i*9}l6 6m-6 0l6 -6" stroke="${color}" stroke-width="2"/>`
    continue
   }
   const y=Y(p.y)
   curve+=pen+x+' '+y+' ';pen='L'
   if(line.length<65||p.mark)marks+=`<circle cx="${x}" cy="${y}" r="${p.mark?5:3}" fill="${color}"><title>${i?'W2.5':'W2'} · ${num(p.x,4)} ${xUnit} · ${num(p.y,4)} ${unit}</title></circle>`
  }
  svg+=`<path d="${curve}" stroke="${color}" stroke-width="2.6" fill="none" stroke-dasharray="${i?'8 4':'none'}"/>${marks}`
 })
 return svg+'</svg>'
}

export function mountPhysics({main,catalog,state,draft,api,esc,num,ic,download,error,fields,sourceId}){
 main.innerHTML='<section id="abRoot"></section>'
 const root=main.querySelector('#abRoot'), q=s=>root.querySelector(s)
 const opt=(value,title)=>`<option value="${esc(value)}">${esc(title)}</option>`
 const button=(k,label,icon,c='')=>`<button type="button" class="${c}" data-ab="${k}">${ic(icon)}${label}</button>`
 const input=(key,title,max)=>`<label>${title}<input type="number" id="ab-${key}" min="0" max="${max}" required></label>`
 const get=k=>q('#ab-'+k).value
 let spec,previous,active,controller,chartKey='thrustKn',traceKey='thrustN',currentSweep=null
 root.innerHTML=`<div class="toolbar"><div><h1>Fizyka A/B</h1><p class="sub" id="ab-sub"></p></div>
 <div class="row wrap">${button('json','JSON','download')+button('csv','CSV','download')+button('save','Zapisz w historii','save','primary')}</div></div>
 <div class="ab-layout">
 <aside class="panel col"><div class="paneltop"><h2>${ic('settings')}Warunki porównania</h2></div>
 <form id="abForm" class="pad stack">
 <label>Źródło danych<select id="ab-source"></select></label>
 <div class="sub" id="ab-info"></div>
 <label>Zakres wejść<select id="ab-lab">${opt('game','Eonward')+opt('lab','LAB · ekstrapolacja')}</select></label>
 <div class="grid2">${input('seed','Ziarno',2147483647)+input('duration','Czas [s] · 0 = cały',1000000)}</div>
 <label>Porównaj<select id="ab-field"></select></label>
 <label id="ab-sweep" hidden>Wartości rozdzielone średnikiem<textarea rows="2" id="ab-values"></textarea></label>
 <div class="caps orange">Założenia W2.5</div>
 <div class="grid2"><label>Materiał<select id="ab-material">${opt('standard','Standard')+opt('reinforced','Wzmocniony')+opt('light','Lekki')}</select></label>
 <label>Chłodzenie<select id="ab-cooling">${opt('passive','Pasywne')+opt('jacket','Płaszcz')+opt('enhanced','Wydajne')}</select></label>
 ${input('priorStarts','Wcześniejsze starty',1000)+input('supply','Zasilanie [pkt]',300)}</div>
 <div class="row">${button('run','Przelicz oba modele','play','grow')+button('stop','Przerwij','x')}</div>
 <small>Wspólny silnik, wysokość, czas i ziarno. Parametry W2.5 są regułami gry. Magazyn i produkcja nadal używają W2.</small>
 </form></aside>
 <div class="stack" id="ab-content" aria-live="polite"></div></div>`
 q('#ab-duration').step='any'
 q('#ab-supply').min=10
 function sources(key){
   q('#ab-source').innerHTML=opt('','Bieżący szkic · '+draft.name)+
     opt('example','Przykład · '+catalog.physicsExample.name)+
     state.trials.slice().reverse().map(t=>opt(t.id,(t.model===catalog.model?'W2':'A/B')+' · '+t.name+' · '+new Date(t.at).toLocaleString('pl-PL')+(t.sweep?' · seria':''))).join('')
   q('#ab-source').value=key
 }
 function defaults(){
  const k=get('field')
  q('#ab-sweep').hidden=!k
  if(!k)return
  const {min,max}=catalog.limits[k]
  const v=spec.design[k]
  q('#ab-values').value=(k==='chamberDiameterMm'||k==='exitDiameterMm'?[v,max-1,max,max+1,5000,10000]:
   k==='injectorPressureDropBar'?[3.7,3.8,3.81,3.82,3.9,4]:[min,v,max]).join('; ')
 }
 function populate(s,options,sweep){
  spec=structuredClone(s)
  const d=spec.design, solid=d.architecture==='SolidMotor'
  q('#ab-sub').textContent=spec.name+' · '+spec.year+'  /  '+d.propellantId+'  /  '+spec.profile.name
  q('#ab-info').textContent=(d.cluster?d.cluster.join('+')+' siln. · ':'')+(solid?'Ziarno '+d.grainOuterDiameterMm+' × '+d.grainLengthMm:
    d.chamberCount+' × Ø '+d.chamberDiameterMm+(d.chamberMode==='Dimensions'?' × '+d.chamberLengthMm:' (L* '+d.targetLStarM+' m)'))+
    ' mm · gardziel Ø '+d.throatDiameterMm+' mm · '+num(d.testAltitudeKm)+' km'
  q('#ab-field').innerHTML=opt('','Jedna próba')+
    Object.keys(catalog.limits).filter(k=>k===sweep?.field||(solid?!/^(chamber|injector|pump|target|testPropellant)/.test(k):
     !k.startsWith('grain')&&(k!=='pumpMarginPercent'||d.architecture==='TurbopumpOpenExhaust')&&
     (k!=='targetLStarM'||d.chamberMode==='TargetLStar')&&(k!=='chamberLengthMm'||d.chamberMode==='Dimensions')))
    .map(k=>opt(k,'Seria · '+fields[k][0]+' '+fields[k][1])).join('')
  for(const [k,v] of Object.entries({...options,seed:s.seed,duration:s.duration,lab:s.lab?'lab':'game',field:sweep?.field||''}))q('#ab-'+k).value=v
  q('#ab-supply').disabled=solid
  if(solid)q('#ab-supply').value=100
  defaults()
  if(sweep)q('#ab-values').value=sweep.values.join('; ')
 }
 function busy(on){
   root.querySelectorAll('button,input,textarea,select').forEach(el=>{
     if(el.dataset.ab==='stop')el.hidden=!on
     else if(el.id!=='ab-supply'||spec?.design.architecture!=='SolidMotor')el.disabled=on
   })
   if(!on)root.querySelectorAll('[data-ab=csv],[data-ab=json],[data-ab=save]').forEach(el=>el.disabled=!active)
 }
 function invalidate(){
   active=null
   q('#ab-content').innerHTML='<div class="panel placeholder">Zmieniono warunki. Przelicz oba modele, aby zobaczyć nowe wyniki.</div>'
   busy(false)
 }
 async function loadSource(){
  invalidate();busy(true)
  try{
   const source=get('source')
   previous=source==='example'?{spec:catalog.physicsExample}:source?await api('trial',{id:source}):null
   const saved=previous?.model===catalog.candidate
   populate(previous?.spec||draft,saved?previous.result.options:catalog.physicsOptions,previous?.sweep)
   if(saved){
    active=previous;currentSweep=active.sweep;show()
   }else await calculate()
  }finally{busy(false)}
 }
 async function calculate(){
   if(!q('#abForm').reportValidity())return
   const options={material:get('material'),cooling:get('cooling'),priorStarts:+get('priorStarts'),supply:+get('supply')}
   const sample={...spec,lab:get('lab')==='lab',duration:+get('duration'),seed:+get('seed')}
   const field=get('field')
   const values=field?get('values').trim().split(/[;\s]+/).filter(Boolean).map(x=>Number(x.replace(',','.'))):[]
   if(field&&(!values.length||values.length>500||!values.every(Number.isFinite)))throw Error('Podaj 1–500 skończonych wartości.')
   const sweep=field?{field,values}:null
   busy(true);controller=new AbortController()
   try{
    const result=await api('physics',{spec:sample,options,sweep},false,controller.signal)
    active={spec:sample,sweep,model:catalog.candidate,result};currentSweep=sweep
    show()
   }finally{busy(false);controller=null}
 }
 async function save(){
   busy(true)
   try{
    const result=await api('compare',{spec:active.spec,sweep:active.sweep,options:active.result.options},true)
    state.trials.push({id:result.id,at:result.at,name:result.spec.name,sweep:result.sweep,model:result.model})
    sources(result.id);active=result;previous=result;show()
   }finally{busy(false)}
 }
 const amount=(key,m)=>m[key]==null?null:m[key]*(quantities[key][3]||1)
 const fmt=(key,m)=>num(amount(key,m),quantities[key][2]||2)
 const outcome=m=>m.status==='invalid'?'Brak wyniku':(outcomes[m.outcome]||'—')+(m.eventTimeS==null?'':' · '+num(m.eventTimeS)+' s')
 const noteList=m=>m.notes.map(n=>`<div class="note ${n.error?'bad':''}"><b>${esc(n.code)}</b><br>${esc(n.message)}</div>`).join('')||'<span class="muted">Brak uwag</span>'
 function metrics(a,b){
  return `<table class="ab-table"><thead><tr><th>Parametr</th><th class="aqua">W2</th><th class="orange">W2.5</th><th>Zmiana</th></tr></thead><tbody>${Object.entries(quantities).map(([k,[title,u,d]])=>{
   const left=amount(k,a),right=amount(k,b)
   const change=left==null||right==null?'—':(right>left?'+':'')+num(right-left,d??2)+(k==='reliability'?' pp':'')
   return `<tr><td>${title} <small>${u}</small></td><td>${fmt(k,a)}</td><td>${fmt(k,b)}</td><td>${change}</td></tr>`
  }).join('')}</tbody></table>`
 }
 function eventCard(m,label,color){
  const cause=m.risks?.find(r=>r.code===m.cause)
  const detail=cause?cause.label+(cause.shared?' · układ wspólny':' · komora '+m.chamber):
    m.status==='invalid'?m.notes.find(n=>n.error)?.message:m.eventTimeS==null?'Bez zdarzenia w czasie obserwacji':'Losowanie zbiorcze W2'
  return `<div class="panel pad"><div class="caps ${color}">${label}</div><h2>${outcome(m)}</h2><p class="sub">${esc(detail)}</p></div>`
 }
 function details(a,b){
  const g=b.geometry
  const rows=(obj,names,unit)=>Object.entries(names).map(([k,title])=>`<div class="metric">${title}<b>${num(obj[k],3)} <small>${unit}</small></b></div>`).join('')
  const risks=b.risks?.slice().sort((x,y)=>y.exposure-x.exposure)||[]
  const exposure=risks.reduce((total,x)=>total+x.exposure,0)
  return `<div class="ab-pair">
   <div class="stack"><div class="panel table">${metrics(a,b)}</div>
   <div class="panel pad"><h2>Geometria W2.5</h2>
   ${b.status!=='invalid'?`<div class="ab-engine">${engine(active.spec.design,active.result.input,false,catalog.taperRatio,g)}</div>`:''}
   ${g?rows(g,{cylinderMm:'Długość cylindra',taperMm:'Długość części zbieżnej'},'mm')+rows(g,{cylinderLitres:'Cylinder',taperLitres:'Część zbieżna'},'l')+rows(g,{aspect:'L / D cylindra',contraction:'Stosunek pól'},''):'<p class="sub">Brak geometrii komory ciekłej.</p>'}
   </div></div>
   <div class="stack">
   ${b.loads?`<div class="panel pad"><h2>Co wpływa na ryzyko?</h2>
   <p class="sub">Udział w łącznym obciążeniu ryzykiem przez pełny cykl W2.5.</p>
   ${risks.filter(r=>r.exposure>0).map(r=>`<div class="ab-risk"><span>${esc(r.label)}<small> · ${r.shared?'wspólne':'lokalne'}</small></span><b>${num(100*r.exposure/exposure,1)}%</b>
   <div><i style="width:${100*r.exposure/exposure}%"></i></div></div>`).join('')}
   <details><summary>Wskaźniki gry · od 0 do 1</summary>${rows(b.loads,factors,'')}
   ${b.loads.available?rows(b.loads,{demand:'Potrzeby zasilania',available:'Dostępny budżet'},'pkt'):''}</details>
   </div>`:''}
   ${b.mass?`<div class="panel pad"><h2>Masa W2.5</h2>${rows(b.mass,mass,'kg')}</div>`:''}
   </div></div>
   <div class="grid2"><div><h2 class="eyebrow">W2 · diagnostyka</h2>${noteList(a)}</div><div><h2 class="eyebrow">W2.5 · diagnostyka</h2>${noteList(b)}</div></div>`
 }
 function seriesTable(points){
  const u=quantities[chartKey][1]
  return `<div class="panel table"><table class="ab-table"><thead><tr><th>${fields[currentSweep.field].slice(0,2).filter(Boolean).join(' · ')}</th><th class="aqua">W2 · ${u}</th><th class="orange">W2.5 · ${u}</th><th>Przebieg W2 / W2.5</th></tr></thead>
  <tbody>${points.map(({value,game,applied,w2:a,w25:b})=>`<tr><td>${num(value,5)}</td><td>${fmt(chartKey,a)}</td><td>${fmt(chartKey,b)}</td><td><details><summary>${outcome(a)} / ${outcome(b)}</summary>
    <p class="sub">Wejście ${num(value,5)} · po normalizacji gry ${num(game,5)} · użyto ${num(applied,5)}</p>
    <p class="eyebrow">W2</p>${noteList(a)}<p class="eyebrow">W2.5 · ${esc(b.cause)}</p>${noteList(b)}
    </details></td></tr>`).join('')}</tbody></table></div>`
 }
 function show(){
  const {points}=active.result
  const {w2:a,w25:b}=points[0]
  const [trace,traceUnit,scale]=traces[traceKey]
  const unit=currentSweep?quantities[chartKey][1]:traceUnit
  const lines=['w2','w25'].map(k=>{
   if(currentSweep)return points.map(p=>({x:p.value,y:amount(chartKey,p[k])}))
   const model=points[0][k]
   const line=(model.samples||[]).map(p=>({x:p.timeS,y:p[traceKey]*scale,mark:p.timeS===model.eventTimeS}))
   if(line.length&&line[0].x>0)line.unshift({x:0,y:line[0].y})
   return line
  })
  q('#ab-content').innerHTML=`<div class="row wrap between">
   <div class="row"><strong class="aqua">━━ W2 · Sim</strong><strong class="orange">┄┄ W2.5 · eksperyment</strong></div>
   <span class="chip ${active.spec.lab?'warn':'ok'}">${active.spec.lab?'LAB':'Eonward'} · ${active.id?'Zapisano':'Podgląd'}</span></div>
   <div class="panel"><div class="paneltop"><h2>${ic('graph')}${currentSweep?fields[currentSweep.field][0]:trace+' w czasie'}</h2>
    <select aria-label="Wielkość porównywana" id="ab-chart">${Object.entries(currentSweep?quantities:traces).map(([k,[title,u]])=>opt(k,title+' · '+u)).join('')}</select></div>
    <div class="ab-plot">${graph(lines,unit,currentSweep?fields[currentSweep.field][1]:'s',num,currentSweep?[]:[a.eventTimeS,b.eventTimeS])}</div></div>
   ${currentSweep?seriesTable(points):`<div class="grid2">${eventCard(a,'W2','aqua')+eventCard(b,'W2.5','orange')}</div>${details(a,b)}`}
   <p class="sub">Wartości nominalne dotyczą pełnego cyklu przed awarią. Impuls w obserwacji jest całką z próbek próby. Opisane ryzyka i założenia W2.5 służą do porównywania wariantów w grze.</p>`
  q('#ab-chart').value=currentSweep?chartKey:traceKey
 }
 function csv(){
  const lines=[['input','game','applied','model','timeS','thrustN','pressureBar','sampleIsp',...Object.keys(quantities),
    'status','outcome','eventTimeS','cause','chamber','notes']]
  for(const point of active.result.points)for(const model of ['w2','w25']){
    const m=point[model]
    for(const s of m.samples?.length?m.samples:[{}])
      lines.push([point.value,point.game,point.applied,model,s.timeS,s.thrustN,s.chamberPressureBar,s.specificImpulseS,...Object.keys(quantities).map(k=>m[k]),m.status,m.outcome,m.eventTimeS,m.cause,m.chamber,m.notes.map(n=>n.code).join('|')])
  }
  download(lines.map(row=>row.join(',')).join('\r\n'),'porownanie.csv')
 }
 q('form').onsubmit=e=>{e.preventDefault();calculate().catch(error)}
 root.oninput=e=>{
  if(!['ab-source','ab-chart'].includes(e.target.id))invalidate()
 }
 root.onchange=e=>{
  if(e.target.id==='ab-source')loadSource().catch(error)
  if(e.target.id==='ab-field')defaults()
  if(e.target.id==='ab-chart'){
   if(currentSweep)chartKey=get('chart')
   else traceKey=get('chart')
   show()
  }
 }
 root.onclick=e=>{
  switch(e.target.closest('[data-ab]')?.dataset.ab){
   case 'run':calculate().catch(error);break
   case 'stop':controller?.abort();break
   case 'save':save().catch(error);break
   case 'json':download(active,'porownanie.json');break
   case 'csv':csv();break
  }
 }
 sources(sourceId)
 loadSource().catch(error)
}
