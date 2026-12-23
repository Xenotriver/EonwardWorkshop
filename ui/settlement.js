import {colony} from './colony.js'

const memory={}
const visuals={lab:'Laboratorium',solar:'Ogniwa',plant:'Fabryka',tank:'Zbiornik'}
const types={powerIn:'E−',powerOut:'E+',oxygenIn:'O₂−',oxygenOut:'O₂+'}
const same=(a,b)=>a.x===b.x&&a.y===b.y
const xy=p=>p.x+','+p.y
const copy=structuredClone

export function mountSettlement(ctx){
 const {main,catalog,section,esc,ic,api,error,toast,refresh,download,saveLabel}=ctx
 const cat=catalog.settlement
 main.innerHTML='<div id="settlement"></div>'
 const root=main.firstChild
 const ui=memory[section]??={}
 const button=(a,t,cls='',extra='')=>`<button data-act="${esc(a)}" class="${cls}" ${extra}>${t}</button>`
 const select=(k,t,items,v)=>`<label>${t}<select data-bind="${esc(k)}">${Object.entries(items).map(([id,name])=>`<option value="${esc(id)}" ${id==v?'selected':''}>${esc(name)}</option>`).join('')}</select></label>`
 const field=(k,t,v,kind='number',hint='')=>`<label>${t}<input data-bind="${esc(k)}" type="${kind}" value="${esc(v)}" placeholder="${esc(hint)}"></label>`
 const check=(k,t,v)=>`<label class="row"><input data-bind="${esc(k)}" type="checkbox" ${v?'checked':''}>${t}</label>`
 const tabs=(k,options,v)=>`<div class="seg">${Object.entries(options).map(([key,t])=>button(k+':'+key,t,key==v?'active':'')).join('')}</div>`
 const stat=(t,n)=>`<div class="metric"><span>${t}</span><b>${esc(n)}</b></div>`
 const glyph=k=>`<svg viewBox="-2 -2 28 28" class="glyph" aria-hidden="true"><path d="${cat.visuals[k]||''}"/></svg>`
 const worlds=h=>`${select('world','Ciało',Object.fromEntries(cat.worlds.map(w=>[w.body,w.body])),h.body)}
 <div class="grid2">${field('env.biome','Biom',h.biome,'text')}${field('env.terrain','Teren',h.terrain,'text')}</div>
 ${check('env.breathable','Powietrze zdatne do oddychania',h.breathable)}
 <div class="row wrap">${check('env.cold','Mróz',h.cold)}${check('env.radiation','Promieniowanie',h.radiation)}</div>`
 const sites=()=>[...cat.samples,...ctx.state.sites]
 const files=key=>`${button('import',ic('down')+'Import')}${key?button('export:'+key,ic('download')+'Eksport'):''}<input type="file" accept=".json" hidden data-bind="file">`
 const save=async(action,data)=>{
   const result=await api(action,data,true)
   ctx.state=await refresh()
   toast('Zapisano w projekcie')
   return result
 }
 const tools={ctx,cat,root,ui,button,select,field,check,tabs,stat,glyph,worlds,sites,files,save,types,xy,same}
 const page=section==='grid'?designer(tools):colony(tools)
 async function render(){
   const scroll=[...root.querySelectorAll('.scroll')].map(e=>e.scrollTop)
   await page.draw()
   root.querySelectorAll('.scroll').forEach((e,i)=>e.scrollTop=scroll[i]||0)
   if(root.isConnected)saveLabel.textContent=ui.dirty?'Szkic · Ctrl+S zapisuje wersję':'Zapisano lokalnie'
 }
 let pending=Promise.resolve()
 function handle(action,value){
   pending=pending.then(async()=>{
     if(!root.isConnected)return
     if(action==='import')return root.querySelector('[type=file]').click()
     if(action==='file'){
       if(!value)return
       const key=await save('settlement-unpack',{settlementPack:JSON.parse(await value.text())})
       page.imported(key)
     }else if(action.startsWith('export:')){
       const id=action.slice(7)
       return download(await api('settlement-pack',{id}),'workshop-'+id+'.json')
     }else await page.change(action,value)
     await render()
   }).catch(async e=>{
     error(e)
     try{if(root.isConnected)await render()}catch(next){error(next)}
   })
 }
 root.onclick=e=>{
   const el=e.target.closest('[data-act]')
   if(el)handle(el.dataset.act)
 }
 root.onchange=e=>{
   const el=e.target
   if(el.dataset.bind)handle(el.dataset.bind,el.type==='checkbox'?el.checked:el.type==='number'?(el.value===''?null:+el.value):el.type==='file'?el.files[0]:el.value)
 }
 pending=render().catch(error)
}

function designer({ctx,cat,root,ui:u,button,select,field,check,tabs,stat,glyph,worlds,sites,files,save}){
 const {api,esc,num,header,ic}=ctx
 function load(key){
   const variant=copy(sites().find(s=>s.key===key).variant)
   Object.assign(u,{key,v:variant,turn:0,tab:'world',tool:'mask',dirty:false,compare:null})
 }
 if(!u.v)load('lab')
 const plan=()=>(u.v.level===2&&u.v.upgradeLayout)||u.v.layout||u.v.base.plan
 function rotate(c,t){
   const a=plan().anchor
   let x=c.x-a.x,y=c.y-a.y
   for(let i=0;i<t;i++) [x,y]=[-y,x]
   return {x:x+a.x,y:y+a.y}
 }
 function grid(){
   const p=plan()
   const occupied=[...p.mask,...p.service,...p.exclusion,...p.doors,...p.ports.map(a=>a.at)].map(c=>rotate(c,u.turn))
   const minX=Math.min(-3,...occupied.map(c=>c.x)),minY=Math.min(-3,...occupied.map(c=>c.y))
   const size=Math.max(3-minX,3-minY,...occupied.flatMap(c=>[c.x-minX,c.y-minY]))+1
   return `<div class="blueprint" style="--cols:${size}">${Array.from({length:size*size},(_,i)=>{
     const pos={x:i%size+minX,y:Math.floor(i/size)+minY},c=rotate(pos,4-u.turn)
     const has=k=>p[k].some(d=>same(c,d))
     const cls=has('mask')?'built':has('service')?'service':has('exclusion')?'excluded':''
     const tags=[has('doors')?'WE':'',...p.ports.filter(d=>same(c,d.at)).map(d=>types[d.type])].join(' ')
     return button('cell:'+xy(c),`<small>${same(c,p.anchor)?'◎':xy(pos)}</small>${same(c,p.anchor)?glyph(u.v.visual||u.v.base.visual):''}<b>${tags}</b>`,cls,`title="Pole ${xy(pos)}" ${u.turn?'disabled':''}`)
   }).join('')}</div>`
 }
 function form(){
   const v=u.v,b=v.base,p=plan()
   if(u.tab==='world')return `${worlds(v.environment)}
     ${select('level','Ulepszenie',{1:'I · bazowe',2:'II · wydajność +50%'},v.level)}
     ${select('visual','Model wariantu',{'':'Odziedzicz',...visuals},v.visual||'')}
     ${check('layout','Osobny obrys wariantu',!!v.layout)}
     ${v.level===2?check('upgradeLayout','Osobny obrys poziomu II',!!v.upgradeLayout):''}
     <div class="grid2">${field('cost','Koszt · kr',v.cost,'number','Dziedzicz')}${field('demandKw','Pobór · kW',v.demandKw,'number','Dziedzicz')}</div>`
   if(u.tab==='plan')return `${select('tool','Narzędzie', {mask:'Obrys',anchor:'Punkt odniesienia',service:'Obsługa',exclusion:'Wykluczenie',doors:'Wejście',...types},u.tool)}
     <div class="row wrap">${[0,1,2,3].map(t=>check('turn.'+t,t*90+'°',p.turns.includes(t))).join('')}</div>
     <p class="muted">Kliknij pole, aby dodać lub usunąć oznaczenie. Edytujesz ${v.level===2&&v.upgradeLayout?'poziom II':v.layout?'wariant':'bazę'}. Port wymaga krawędzi obrysu.</p>
     ${p.ports.map((a,i)=>`<h3>${types[a.type]} · ${xy(a.at)}</h3><div class="grid2">${field('range.'+i,'Pola',a.range)}${field('limit.'+i,a.type.startsWith('power')?'kW':'kg/h',a.limit)}</div>`).join('')}`
   const labels={cost:'Koszt · kr',metal:'Metal',hours:'Budowa · h',year:'Rok profilu',crew:'Obsada',seats:'Miejsca',demandKw:'Pobór · kW',supplyKw:'Moc · kW',waterPerHour:'Woda · kg/h',oxygenPerHour:'Tlen · kg/h',wastePerHour:'Odpad · kg/h',capacity:'Zbiornik · kg',reserveKwh:'Rezerwa · kWh',damagedPercent:'Po awarii · %'}
   return `${select('rebase','Porównaj z inną bazą w szkicu',{'':'Wybierz bazę…',...Object.fromEntries(sites().map(s=>[s.key,s.variant.base.name+' · '+s.key.slice(0,8)]))},'')}
    ${field('base.name','Nazwa bazy',b.name,'text')}${select('base.visual','Model bazy',visuals,b.visual)}
    <div class="grid2">${Object.entries(labels).map(([k,t])=>field('base.'+k,t,b[k])).join('')}</div>
    ${field('base.forbiddenBiome','Zabroniony biom',b.forbiddenBiome,'text')}${check('base.eco','Zezwól na tryb 50%',b.eco)}`
 }
 async function draw(){
   const v=u.v
   let report
   try{
     const r=await api('building',{variant:v})
     const b=r.spec
     report=`<div class="totals"><div><small>Koszt · kr</small><strong>${num(b.cost)}</strong></div><div><small>Pobór · kW</small><strong>${num(b.demandKw)}</strong></div></div>
      ${stat('Baza',v.base.cost+' kr · '+v.base.demandKw+' kW')}
      ${r.rules.map(a=>stat(esc(a.system)+'<small>'+esc(a.reason)+'</small>','+'+a.cost+' kr · +'+a.kw+' kW')).join('')}
      ${stat('Odziedziczone',r.inheritedCost+' kr · '+r.inheritedKw+' kW')}
      ${stat('Nadpisane',r.overrides.join(', ')||'—')}
      ${stat('Budowa',b.metal+' metalu · '+b.hours+' h')}
      ${stat('Obsada',b.crew+' / '+b.seats)}
      ${stat('Moc źródła',b.supplyKw+' kW')}
      ${stat('Woda → tlen + odpad',b.waterPerHour+' → '+b.oxygenPerHour+' + '+b.wastePerHour+' kg/h')}`
     if(u.compare){
       const diff=await api('building-compare',{variant:u.compare,other:v})
       report=stat('Δ względem '+esc(u.compare.base.name)+' · '+esc(u.compare.environment.body),diff.cost+' kr · '+diff.kw+' kW')+
         stat('Obrys / model',diff.left.spec.plan.mask.length+' → '+b.plan.mask.length+' · '+diff.left.spec.visual+' → '+b.visual)+report
     }
   }catch(e){report='<p class="note bad">'+esc(e.message)+'</p>'}
   root.innerHTML=`<div class="toolbar"><div><h1>${esc(v.base.name)}</h1><p class="sub">Budynek · ${esc(v.environment.body)} / ${esc(v.environment.biome)} · ${u.dirty?'szkic':esc(u.key.slice(0,8))}</p></div>
    <div class="row wrap">${files(u.dirty?'':u.key)}${button('compare',u.compare?'Zakończ porównanie':'Przypnij do porównania')}${button('save',ic('save')+'Zapisz rewizję','primary','data-save')}</div></div>
    <div class="work"><div class="panel scroll"><div class="stack pad">
    ${select('key','Wzorzec lub rewizja',Object.fromEntries(sites().map(s=>[s.key,s.variant.base.name+' · '+s.key.slice(0,8)])),u.key)}
    ${tabs('tab',{world:'Wariant',base:'Baza',plan:'Obrys'},u.tab)}${form()}</div></div>
    <div class="panel col">${header('grid','Rzut z góry',tabs('rotate',{0:'0°',1:'90°',2:'180°',3:'270°'},u.turn))}
    <div class="drafting">${grid()}</div>
    <div class="legend"><span>◎ Punkt odniesienia</span><span class="aqua">▰ Obrys</span><span class="orange">▧ Obsługa</span><span>× Wykluczenie</span><span>1 pole = ${cat.cellMeters} m</span></div>
    <p class="hint">${u.turn?'Podgląd obrotu · wróć do 0°, aby edytować.':u.tab==='plan'?'Narzędzie · '+esc(types[u.tool]||({mask:'Obrys',anchor:'Punkt',doors:'Wejście',service:'Obsługa',exclusion:'Wykluczenie'})[u.tool]):'Wybierz kartę Obrys, aby edytować siatkę.'}</p></div>
    <div class="panel scroll">${header('graph','Bilans wariantu')}<div class="pad">${report}</div></div></div>`
 }
 async function change(k,value){
   const [key,arg]=k.split(/[:.]/),p=plan(),v=u.v
   if(key==='key'){const prev=u.compare;load(value);u.compare=prev;return}
   if(key==='tab'){u.tab=arg;return}
   if(key==='tool'){u.tool=value;return}
   if(key==='rotate'){u.turn=+arg;return}
   if(key==='compare'){u.compare=u.compare?null:copy(v);return}
   if(key==='rebase'){
     if(!value)return
     const base=copy(sites().find(s=>s.key===value).variant.base)
     const proposed={...v,base}
     await api('building-compare',{variant:v,other:proposed})
     u.compare=copy(v);u.v=proposed;u.dirty=true
     return
   }
   if(key==='save'){u.key=(await save('save-building',{variant:v})).key;u.dirty=false;return}
   if(key==='cell'){
     if(u.tab!=='plan'){u.tab='plan';return}
     const [x,y]=arg.split(',').map(Number),c={x,y}
     if(u.tool==='anchor')p.anchor=c
     else if(types[u.tool]){
       const old=p.ports.find(a=>a.type===u.tool)
       p.ports=p.ports.filter(a=>a.type!==u.tool)
       if(!old||!same(c,old.at))p.ports.push({type:u.tool,range:3,limit:1000,...old,at:c})
     }else{
       const list=p[u.tool],i=list.findIndex(a=>same(a,c))
       if(i<0)list.push(c);else list.splice(i,1)
     }
   }else if(key==='world')v.environment=copy(cat.worlds.find(w=>w.body===value))
   else if(key==='turn')p.turns=value?[...p.turns,+arg]:p.turns.filter(t=>t!==+arg)
   else if(key==='range'||key==='limit')p.ports[arg][key]=value
   else if(key==='env')v.environment[arg]=value
   else if(key==='base')v.base[arg]=value
   else if(key==='layout')v.layout=value?copy(v.base.plan):null
   else if(key==='upgradeLayout')v.upgradeLayout=value?copy(v.layout||v.base.plan):null
   else v[key]=key==='level'?+value:value===''?null:value
   u.dirty=true
 }
 return {draw,change,imported:key=>{if(sites().some(s=>s.key===key))load(key)}}
}
