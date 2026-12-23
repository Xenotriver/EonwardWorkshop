const copy=structuredClone

export function colony({ctx,cat,root,ui:u,button,select,field,check,tabs,stat,glyph,worlds,sites,files,save,types,xy,same}){
 const {api,esc,num,header,ic,id}=ctx
 const make=(site,at,turn=0)=>({site,at,turn,id:id()})
 function example(dense=false){
   const items=[]
   if(dense){
     for(let y=0;y<cat.height;y+=2)for(let x=0;x<cat.width;x++)items.push(make(['solar','plant','tank'][x%3],{x,y}))
   }
   return {items,world:copy(cat.worlds[0]),profile:copy(ctx.state.draft.profile),credits:50000,metal:500,water:100,waste:0,time:0,gridFailure:false}
 }
 function clear(){Object.assign(u,{pick:null,at:null,focus:null,turn:0,preview:null,problem:''})}
 function start(hex,name){
   clear()
   Object.assign(u,{hex,initial:copy(hex),name,actions:0,undos:0,errors:0,seconds:null,notes:'',began:null,past:[],future:[],dirty:true})
 }
 if(!u.hex){
   Object.assign(u,{play:false,menu:'A',layer:'power',reverse:false,filter:'all',right:false,compact:false,region:0,regions:[null,null]})
   start(example(),'Próba tlenowa')
 }
 const selected=()=>sites().find(s=>s.key===u.pick)
 const plan=()=>{const v=selected().variant;return (v.level===2&&v.upgradeLayout)||v.layout||v.base.plan}
 const complex=()=>ctx.state.complexes.find(c=>c.key===u.complex)
 function record(hex){
   u.past.push(u.hex)
   u.future=[]
   u.hex=hex
   u.dirty=true
   clear()
 }
 function itemsMenu(){
   const list=sites().filter(s=>u.filter==='all'||(u.filter==='own'?s.key.length===32:s.key.length!==32))
   if(u.reverse)list.reverse()
   return `<div class="stack choices">${list.map(s=>{
     const b=s.variant.base
     return button('pick:'+s.key,glyph(s.variant.visual||b.visual)+`<span>${esc(b.name)}<small>${s.key.length===32?'R · '+s.key.slice(0,8):b.cost+' kr · '+b.metal+' met.'}</small></span>`,s.key===u.pick?'picked':'',u.menu==='B'&&!u.at?'disabled':'')
   }).join('')||'<p class="muted">Brak projektów w tym filtrze.</p>'}</div>`
 }
 function scenario(){
   const h=u.hex
   return `<div class="stack">
   ${select('scenario','Zapisane scenariusze',{'':'Wybierz kopię…',...Object.fromEntries(ctx.state.scenarios.map(s=>[s.id,s.name+' · '+s.menu+' · '+s.actions+' akcji']))},'')}
   <div class="row wrap">${button('small','Mały')}${button('dense','Gęsty')}${button('clone','Klonuj')}</div>
   ${field('name','Nazwa scenariusza lub kompleksu',u.name,'text')}
   ${worlds(h.world)}
   ${select('profile','Profil technologii',Object.fromEntries(ctx.state.profiles.map(p=>[p.id,p.name])),h.profile.id)}
   <div class="grid2">${field('credits','Kredyty',h.credits)}${field('metal','Metal',h.metal)}${field('water','Woda · kg',h.water)}${field('time','Czas · h',h.time)}</div>
   ${button('checkpoint','Ustaw punkt kontrolny')}
   <h3>Menu budowy</h3>${check('right','Menu po prawej',u.right)}${check('reverse','Odwróć kolejność',u.reverse)}${check('compact','Skróć inspektor',u.compact)}
   ${select('filter','Filtr',{all:'Wszystkie',own:'Własne',samples:'Wzorce'},u.filter)}
   </div>`
 }
 function region(){
   return `<div class="stack"><div class="row tiles">${[0,1].map(i=>button('region:'+i,'H'+(i+1)+' · '+(i===u.region?u.hex:(u.regions[i]||{items:[]})).items.length.toString().padStart(2,'0'),i===u.region?'picked':'')).join('')}</div>
    <p class="muted">Wybierz heks, aby zobaczyć wnętrze. Wstawienie kompleksu wymaga pustego heksu.</p>
    ${button('publish','Zapisz kompleks','primary',!u.hex.items.length?'disabled':'')}
    ${select('complex','Rewizje kompleksów',{'':'Wybierz…',...Object.fromEntries(ctx.state.complexes.map(c=>[c.key,c.name+' · '+c.key.slice(0,8)]))},u.complex||'')}
    ${complex()?button('place','Wstaw na tym heksie'):''}
    <div class="row wrap">${files(u.complex)}</div></div>`
 }
 function menu(){
   if(u.play)return itemsMenu()
   return `<div class="stack">${tabs('panel',{build:'Buduj',edit:'Scena',region:'Region'},u.panel||'build')}
   ${u.panel==='edit'?scenario():u.panel==='region'?region():itemsMenu()}</div>`
 }
 function board(r){
   const nodes=r.nodes
   const preview=u.preview?.balance.nodes.find(n=>n.item.id===u.preview.id)
   const colors={power:'#ffab68',oxygen:'#62dfd0'}
   const ports=(n,out)=>n.shape.ports.find(p=>p.type===u.layer+(out?'Out':'In'))?.at||n.item.at
   const lines=r.links.filter(l=>l.type===u.layer).map(l=>{
     const a=ports(nodes.find(n=>n.item.id===l.from),true),b=ports(nodes.find(n=>n.item.id===l.to),false)
     const d=Math.hypot(a.x-b.x,a.y-b.y)
     const dest=(x,y)=>y+.5+(x-y)*.38/d
     return `<line x1="${dest(b.x,a.x)}" y1="${dest(b.y,a.y)}" x2="${dest(a.x,b.x)}" y2="${dest(a.y,b.y)}" marker-end="url(#flow)"/>`
   }).join('')
   const cells=Array.from({length:cat.width*cat.height},(_,i)=>{
     const pos={x:i%cat.width,y:Math.floor(i/cat.width)}
     const has=(n,k)=>n?.shape[k].some(c=>same(c,pos))
     const n=nodes.find(n=>has(n,'mask'))
     const center=n&&same(n.item.at,pos)
     const zone=nodes.find(n=>has(n,'service')||has(n,'exclusion'))
     const selected=u.at&&same(pos,u.at)
     const cls=[n?'built':zone?has(zone,'service')?'service':'excluded':'',n&&n.efficiency===0?'stopped':'',
       n&&n.item.id===u.focus?'focused':'',has(preview,'mask')?'ghostPlan':'',has(preview,'service')||has(preview,'exclusion')?'service':'',
       selected?'target':''].join(' ')
     let tag=''
     if(center){
       tag=u.layer==='people'?n.item.absent?'Brak':n.spec.crew+' os.':u.layer==='risk'?n.item.damaged?'Awaria':n.item.disconnected?'Przerwa':u.hex.world.radiation?'☢':'OK':
        n.efficiency===0?'STOP':u.layer==='oxygen'?num(n.spec.capacity?n.item.stock:n.oxygen):num(n.kw)
     }
     return button('cell:'+xy(pos),center?glyph(n.spec.visual)+'<b>'+tag+'</b>':selected?'＋':'',cls,`aria-label="Pole ${xy(pos)}" title="${xy(pos)} ${n?esc(n.spec.name+' · '+n.status):''}"`)
   }).join('')
   return `<div class="terrain" style="--cols:${cat.width};--rows:${cat.height}">${cells}
   <svg viewBox="0 0 ${cat.width} ${cat.height}" class="links" stroke="${colors[u.layer]||'none'}" stroke-width=".054">
   <defs><marker id="flow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0L10 5L0 10Z" fill="${colors[u.layer]||'none'}" stroke="none"/></marker></defs>${lines}</svg></div>`
 }
 function inspector(r){
   if(u.problem)return `<p class="note bad">Blokada · ${esc(u.problem)}</p>${button('cancel','Wyczyść wybór')}`
   if(u.preview){
     const n=u.preview.balance.nodes.find(n=>n.item.id===u.preview.id)
     const old=r.nodes.find(n=>n.item.id===u.preview.id)
     return `<div class="stack"><h2>${esc(n?.spec.name||old?.spec.name||complex()?.name)}</h2>
       ${stat('Koszt',(u.hex.credits-u.preview.hex.credits)+' kr · '+(u.hex.metal-u.preview.hex.metal)+' met.')}
       ${n?stat('Obrys',(old?old.shape.mask.length+' → ':'')+n.shape.mask.length+' pól · '+n.item.turn*90+'°')+stat('Po uruchomieniu',n.status):old?'<p>Demontaż usunie połączenia i zapas instalacji.</p>':''}
       ${stat('Eksport po zmianie',num(u.preview.balance.exportKw)+' kW')}
       ${button('confirm','Potwierdź','primary')}${button('cancel','Anuluj')}</div>`
   }
   const n=r.nodes.find(n=>n.item.id===u.focus)
   if(!n)return `<p class="muted">Zasil tlenownię i podłącz magazyn. Postaw elektrownię, tlenownię i zbiornik w odstępach do 3 pól. Kliknij instalację, aby sprawdzić przepływy.</p>`
   const item=n.item
   const links=r.connections.filter(l=>[l.from,l.to].includes(item.id)).map(l=>{
     const flow=r.links.find(a=>a.type===l.type&&a.from===l.from&&a.to===l.to)
     const to=l.from===item.id,other=r.nodes.find(a=>a.item.id===(to?l.to:l.from))
     return stat((to?'→ ':'← ')+esc(other.spec.name)+' · '+xy(other.item.at),flow?num(flow.rate)+(l.type==='power'?' kW':' kg/h'):other.status==='Praca'?'Brak przepływu':other.status)
   }).join('')
   return `<div class="stack"><h2>${esc(n.spec.name)} · ${xy(item.at)}</h2>
    <p class="${n.efficiency===1?'aqua':'orange'}">${esc(n.status)} · ${num(n.efficiency*100)}%</p>
    <div>${links||'<small>Brak aktywnych połączeń</small>'}
    ${stat('Rezerwa',num(item.battery)+' kWh')}${stat('Tlen',num(item.stock)+' / '+n.spec.capacity+' kg')}
    ${u.compact?'':stat('Woda / odpad',num(n.water)+' / '+num(n.waste)+' kg/h')+n.shape.ports.map(p=>stat(types[p.type]+' · '+xy(p.at),p.range+' pól · '+p.limit+(p.type.startsWith('power')?' kW':' kg/h'))).join('')}</div>
    ${field('set.priority','Priorytet · 0 pierwszy, 9 ostatni',item.priority)}
    ${Object.entries({off:'Wyłączenie',damaged:'Uszkodzenie',disconnected:'Awaria portu',...(n.spec.crew?{absent:'Brak załogi'}:{}),...(n.spec.eco?{eco:'Tryb 50%'}:{})}).map(([k,t])=>check('set.'+k,t,item[k])).join('')}
    <div class="row wrap">${button('upgrade','Ulepsz')}${button('remove','Demontuj')}</div></div>`
 }
 async function draw(){
   const h=u.hex,r=await api('colony',{hex:h})
   if(u.began&&u.seconds==null&&r.oxygen>0)u.seconds=Math.round((Date.now()-u.began)/1000)
   const instruction=u.focus?'Wybrano instalację':u.pick&&u.at?'Sprawdź podgląd w inspektorze':u.pick?'Wskaż pole budowy':u.at?'Wybierz budynek':u.menu==='A'?'A · Budynek → miejsce':'B · Miejsce → budynek'
   const nominal=u.panel==='region'&&!u.play&&complex()?await api('complex',{id:u.complex}):null
   root.innerHTML=`<div class="toolbar"><div><h1>${esc(u.name)}</h1><p class="sub">H${u.region+1} · ${esc(h.world.body+' / '+h.world.biome)} · ${h.time} h · ${num(h.credits)} kr · ${h.metal} met.</p></div>
    <div class="row wrap">${tabs('mode',{edit:'EDIT',play:'PLAY'},u.play?'play':'edit')}${tabs('menu',{A:'A · Budynek',B:'B · Miejsce'},u.menu)}
    ${button('reset',ic('refresh')+'Reset')}${button('undo','↶ Cofnij','',u.past.length?'':'disabled')}${button('redo','↷ Ponów','',u.future.length?'':'disabled')}
    ${button('step','+1 h','primary')}${button('save',ic('save')+'Zapisz próbę','','data-save')}</div></div>
    <div class="work ${u.right?'flipped':''}">
    <div class="panel scroll">${header('factory','Menu budowy','<span class="chip">'+(u.play?'PLAY':'EDIT')+'</span>')}<div class="pad">${menu()}</div></div>
    <div class="panel col">${header('grid','Heks '+(u.region+1),tabs('layer',{power:'Moc · kW',oxygen:'Tlen · kg',people:'Obsada',risk:'Ryzyko'},u.layer))}
    <div class="drafting">${board(r)}</div>
    <div class="hint row wrap"><span>${instruction}</span><span class="grow"></span>
     ${u.pick?button('rotate','Obróć · '+u.turn*90+'°'):''}${u.pick||u.at?button('cancel','Anuluj'):''}</div></div>
    <div class="panel scroll">${header('graph','Inspektor')}<div class="stack pad">
    <div class="totals"><div><small>Eksport · kW</small><strong>${num(r.exportKw)}</strong></div><div><small>Tlen · kg/h</small><strong>${num(r.oxygen)}</strong></div></div>
    <div>${stat('Produkcja / pobór',num(r.producedKw)+' / '+num(r.usedKw)+' kW')}${stat('Woda / odpad',num(h.water)+' / '+num(h.waste)+' kg')}</div>
    ${check('gridFailure','Awaria przyłącza zewnętrznego',h.gridFailure)}
    ${h.gridFailure?'<p class="orange">Przerwa · brak eksportu ze źródeł '+r.nodes.filter(n=>n.spec.supplyKw).map(n=>xy(n.item.at)).join(' · ')+'</p>':''}
    ${nominal?stat('Nominalnie',num(nominal.exportKw)+' kW · '+num(nominal.capacity)+' kg')+'<p>'+esc(nominal.functions.join(' · '))+'</p>':''}
    ${inspector(r)}
    <div class="caps">Próba ${u.menu} · ${u.seconds==null?'w toku':u.seconds+' s'}</div>
    ${stat('Akcje / błędy / cofnięcia',[u.actions,u.errors,u.undos].join(' / '))}
    ${field('notes','Notatki',u.notes,'text')}</div></div></div>`
 }
 async function preview(op,item){
   u.problem='';u.preview=null
   try{
     const result=await api('colony',{hex:u.hex,operation:{op,item,complexKey:u.complex}})
     u.preview={...result,id:item?.id}
   }catch(e){u.errors++;u.problem=e.message}
 }
 async function change(action,value){
   const [key,arg]=action.split(/[:.]/)
   const h=u.hex
   const current=h.items.find(i=>i.id===u.focus)
   if(key==='layer'||key==='panel'){u[key]=arg;return}
   if(key==='mode'){u.play=arg==='play';clear();return}
   if(key==='menu'){
     if(u.menu!==arg){
       u.menu=arg
       clear()
       Object.assign(u,{actions:0,errors:0,undos:0,seconds:null,began:null,notes:'',dirty:true})
     }
     return
   }
   if(key==='save'){
     await save('save-scenario',{scenario:{id:id(),name:u.name,initial:u.initial,current:h,menu:u.menu,actions:u.actions,errors:u.errors,undos:u.undos,seconds:u.seconds,notes:u.notes,layout:{right:u.right,reverse:u.reverse,compact:u.compact,filter:u.filter}}})
     u.dirty=false;return
   }
   if(key==='scenario'){
     const s=ctx.state.scenarios.find(s=>s.id===value)
     if(s){start(copy(s.current),s.name);Object.assign(u,s.layout,{initial:copy(s.initial),menu:s.menu,notes:s.notes,seconds:s.seconds,actions:s.actions,undos:s.undos,errors:s.errors,dirty:false})}
     return
   }
   if(key==='small'||key==='dense')return start(example(key==='dense'),key==='dense'?'Gęsty heks':'Próba tlenowa')
   if(key==='clone'||key==='checkpoint')return start(h,u.name+(key==='clone'?' · kopia':''))
   if(key==='reset')return start(copy(u.initial),u.name)
   if(key==='publish'){u.complex=(await save('save-complex',{hex:h,name:u.name})).key;return}
   if(key==='region'){
     if(+arg!==u.region){
       u.regions[u.region]=h
       u.region=+arg
       start(u.regions[u.region]||{...h,items:[],water:0,waste:0,gridFailure:false,time:0},'Heks '+(u.region+1))
     }
     return
   }
   if(['right','reverse','filter','compact','notes','name','complex'].includes(key)){
     u[key]=value;u.dirty=true
     if(key==='complex'||key==='filter')clear()
     return
   }
   u.actions++;u.dirty=true;u.began??=Date.now()
   if(key==='cancel')return clear()
   if(key==='undo'||key==='redo'){
     if(key==='undo'?!u.past.length:!u.future.length)return
     if(key==='undo'){u.future.push(h);u.hex=u.past.pop();u.undos++}
     else{u.past.push(h);u.hex=u.future.pop()}
     clear();return
   }
   if(key==='confirm'){if(u.preview)record(u.preview.hex);return}
   if(key==='step'){
     const focus=u.focus
     record((await api('colony',{hex:h})).next)
     u.focus=focus
     return
   }
   if(key==='upgrade'||key==='remove')return preview(key,current)
   if(key==='place')return preview('place')
   if(key==='set'){
     const result=await api('colony',{hex:h,operation:{op:'set',item:{...current,[arg]:value}}})
     record(result.hex);u.focus=current.id;return
   }
   if(key==='pick'||key==='cell'||key==='rotate'){
     if(key==='pick'){
       if(u.menu==='A')clear()
       u.pick=arg;u.focus=null;u.turn=plan().turns[0]
     }else if(key==='cell'){
       const [x,y]=arg.split(',').map(Number)
       const pos={x,y}
       if(!u.pick||u.menu==='B'){
         clear()
         const r=await api('colony',{hex:h})
         const found=r.nodes.find(n=>n.shape.mask.some(c=>same(c,pos)))
         if(found){u.focus=found.item.id;if(u.menu==='B')u.at=pos}
         else if(u.menu==='B')u.at=pos
         return
       }
       u.at=pos
     }else{
       const turns=plan().turns
       u.turn=turns[(turns.indexOf(u.turn)+1)%turns.length]
     }
     if(u.pick&&u.at)await preview('build',make(u.pick,u.at,u.turn))
     return
   }
   const next=copy(h)
   if(key==='world')next.world=copy(cat.worlds.find(w=>w.body===value))
   else if(key==='env')next.world[arg]=value
   else if(key==='profile')next.profile=copy(ctx.state.profiles.find(p=>p.id===value))
   else next[key]=value
   await api('colony',{hex:next})
   record(next)
 }
 return {draw,change,imported:key=>{clear();if(ctx.state.complexes.some(c=>c.key===key))u.complex=key}}
}
