// Orthographic assembly drawings. Labels are supplied by the editor and escaped there.
const path=(d,fill,stroke='#0c131d')=>`<path d="${d}" fill="${fill}" stroke="${stroke}"/>`
const box=(x,y,w,h,fill,rx=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"/>`
const line=(x,y,a,b,color='#7393ab')=>`<path d="M${x} ${y}L${a} ${b}" stroke="${color}" fill="none"/>`
const label=(x,y,s,color='#afc4d6',anchor='start',size=12)=>`<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${color}" font-size="${size}">${s}</text>`
const gradient=(id,colors)=>`<linearGradient id="${id}">${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`
const steel='url(#hull)',black='url(#hblack)',brass='url(#hgold)',teal='#62e2d1',orange='#ff965c'
const svg=(h,desc,body)=>`<svg viewBox="0 0 480 ${h}" role="img" aria-label="${desc}" xmlns="http://www.w3.org/2000/svg"><defs>
${gradient('hull',['#667688','#b7c6d3','#fafbfc','#dce5eb','#9baecc','#52677c'])}
${gradient('hblack',['#08101a','#263543','#07101a'])}
${gradient('hgold',['#7a4a2c','#ffd48a','#cc8a42','#804722'])}
${gradient('wing',['#112947','#29558d','#112b46'])}
</defs>${body}</svg>`

export function stackDrawing(r,selected,names,errors,esc,num,split=false){
 const h=Math.max(550,r.stages.length*76+120)
 const sum=r.stages.reduce((a,s)=>a+s.heightM,0)
 const scale=Math.min((h-114)/sum,156/Math.max(...r.stages.map(s=>s.diameterM)))
 const space=split?16:2
 const factor=(h-108-space*r.stages.length)/sum
 let y=h-35, body=line(230,12,230,h-18,'#354857')
 const centre=230
 for(const [i,s] of r.stages.entries()){
   const w=Math.min(158,Math.max(14,s.diameterM*scale)),x=centre-w/2
   const high=Math.max(8,s.heightM*factor),top=y-high
   const joint=Math.min(19,high*.17),skirt=Math.min(17,high*.13)
   const next=r.stages[i+1],nose=next?Math.max(14,next.diameterM*scale):w
   const a=errors.has('stage'+i)?'#ff696c':i===selected?orange:teal
   const ink=i===selected?'#223c5540':'transparent'
   let g=box(101,top,268,high,ink,7)
   g+=path(`M${centre-nose/2} ${top}h${nose}L${x+w} ${top+joint}h-${w}Z`,steel)
   g+=box(x,top+joint,w,high-joint-skirt,steel)
   g+=box(x,top+joint,w,2,black)+box(x,y-skirt-3,w,3,black)
   for(let j=0;j<20;j++){
     g+=line(x+j*w/20,top+joint+2,x+j*w/20,top+joint+Math.min(high*.1,13),'#27394b44')
     g+=line(x+j*w/20,y-skirt-4,x+j*w/20,y-skirt-high*.11,'#27394b44')
   }
   for(let j=0;j<4;j++)g+=box(x+j*w/4,top+joint+2,w/8,Math.min(14,high*.12),black)
   if(!i&&high>80){
     g+=box(x,y-skirt-34,w*.19,31,black)+box(x+w*.81,y-skirt-34,w*.19,31,black)
     for(const side of [-1,1]){
       let xx=centre+w*.44*side
       g+=path(`M${xx} ${y-skirt-40}l${side*w*.17} 31v10h${-side*w*.19}Z`,steel)
     }
   }
   const visible=Math.min(5,s.count),pitch=w*.94/visible,ew=Math.min(skirt*.85,pitch*.9)
   for(let k=0;k<visible;k++){
    const ex=centre+(k-(visible-1)/2)*pitch
    g+=path(`M${ex-ew*.22} ${y-skirt}h${ew*.44}q0 ${skirt*.65} ${ew*.28} ${skirt}h-${ew}q${ew*.28} -${skirt*.45} ${ew*.28} -${skirt}Z`,black,'#96aaba')
    g+=line(ex-ew*.48,y-1,ex+ew*.48,y-1,'#e1a36b')
   }
   const cy=(y+top)/2
   if(split&&high>48){
     const inside=high-skirt-joint-6
     const filled=inside*Math.min(1,s.fuelKg/s.capacityKg)
     g+=box(x+w*.16,top+joint+2,w*.68,inside,'#152639',w*.21)
     if(filled>2)g+=box(x+w*.19,top+joint+2+inside-filled,w*.62,filled,teal+'a0',w*.21)
     g+=line(x+w*.16,cy,x+w*.84,cy,'#384b5c')
   }else if(high>66){
     g+=label(centre,cy,esc(s.name.slice(0,7)),'#253b52','middle',Math.min(10,w*.18))
     g+=line(x+w*.16,top+joint+2,x+w*.16,y-skirt-3,'#33455699')
     g+=line(x+w*.82,top+joint+2,x+w*.82,y-skirt-3,'#ffffffaa')
     if(!i&&high>104&&s.engine.startsWith('506000'))g+=label(centre,cy-24,'USA','#b84432','middle',Math.min(11,w*.23))
   }
   if(i===selected||errors.has('stage'+i))
     g+=`<rect x="${x-8}" y="${top}" width="${w+16}" height="${high}" fill="none" stroke="${a}" stroke-dasharray="4 3"/>`
   const ty=h-55-(i+.55)*(h-120)/r.stages.length
   g+=line(120,ty,x-10,cy,a)+label(16,ty-6,esc(s.name.slice(0,13)),a,'start',15)
   g+=label(16,ty+13,num(s.heightM,1)+' m · Ø '+num(s.diameterM,1),'#a2b9cb','start',10)
   g+=line(x+w+8,cy,346,ty,a)+label(354,ty-6,s.count+' × '+esc((names[i]||'—').split(' · ')[0].slice(0,11)),a)
   g+=label(354,ty+12,num(s.fuelKg/1000,1)+' t','#c1ccda')
   const fuelY=ty+20
   g+=box(354,fuelY,100,3,'#33414d')+box(354,fuelY,100*Math.min(1,s.fuelKg/s.capacityKg),3,a)
   body+=`<g role="button" tabindex="0" aria-label="Wybierz stopień ${i+1}" data-build="focus" data-index="${i}">${g}</g>`
   y=top-space
 }
 const cap=Math.max(12,r.bayM*scale),height=Math.min(50,r.bayHeightM*scale)
 if(r.instrumentKg>0){
    body+=box(centre-cap/2,y-9,cap,9,black)+line(centre+cap/2,y-5,332,y-5)+label(342,y-1,'IU · '+num(r.instrumentKg,0)+' kg')
    y-=9
 }
 if(r.payloadKey||r.fairingKg)body+=path(`M${centre-cap/2} ${y}v-${height*.58}q0 -${height*.28} ${cap/2} -${height*.42}q${cap/2} ${height*.14} ${cap/2} ${height*.42}V${y}Z`,r.fairingKg?steel:brass)
 else body+=line(centre-cap/2,y-1,centre+cap/2,y-1,orange)
 body+=label(centre,19,r.payloadKey?'ŁADUNEK':'WOLNE MOCOWANIE',orange,'middle',11)
 return svg(h,'Rakieta, widok stopni od pierwszego na dole',body+label(centre,h-10,'Σ '+num(sum,1)+' m · '+(split?'napełnienie zbiorników':'schemat stopni'),'#7895b1','middle',11))
}

export function cargoDrawing(rep,num,folded){
 const w=rep.widthM,h=rep.heightM
 const k=Math.min(178/w,180/h,folded?1e6:418/rep.deployedM)
 const x=240-w*k/2,y=160-h*k/2,v=h*k,b=w*k,arm=(rep.deployedM-w)*k/2
 let g=line(240,22,240,290,'#3c5664')
 const simple=rep.design.main==='simple'
 if(!simple&&!folded){
  for(const a of [x-arm,x+b]){
   const span=Math.max(0,arm-9),height=Math.min(70,span*.7)
   g+=box(a,157,arm,6,steel)+box(a+4,160-height/2,span,height,'url(#wing)')
   for(let i=0;i<9;i++)g+=line(a+4+span*i/8,160-height/2,a+4+span*i/8,160+height/2,i%4?'#618ac4':'#b8c5cb')
   for(let i=0;i<5;i++)g+=line(a+4,160-height/2+height*i/4,a+4+span,160-height/2+height*i/4,'#537cb7')
  }
 }
 g+=box(x,y,b,v,simple?steel:brass,5)
 for(let i=0;i<4;i++)g+=box(x,y+v*i/4,b,3,steel)
 g+=box(240-b*.34,y+v,b*.68,9,black,2)+box(240-b*.4,y+v+6,b*.8,5,steel,2)
 if(!simple){
  g+=box(237,y-18,6,18,steel)
  g+=path(`M206 ${y-32}q34 40 68 0Z`,steel)+line(240,y-32,240,y-48,teal)
  g+=box(237,y-50,6,6,teal,3)
  for(const a of [x+3,x+b-9])g+=box(a,y,6,v,folded?'url(#wing)':steel)
 }
 const extent=folded?w:rep.deployedM
 g+=line(240-extent*k/2,283,240+extent*k/2,283,teal)+label(240,304,num(extent)+' m · '+(folded?'transport':'po rozłożeniu'),teal,'middle')
 return svg(322,'Ładunek i rozpiętość paneli',g)
}

// Each line uses the same nominal constant flow and separation masses as the stage table.
export function budgetChart(report,num,esc){
 const flights=[report.w2,report.w25]
 if(!flights.some(Boolean))return ''
 const end=Math.max(...flights.map(m=>m?.burnS||0))
 const top=Math.max(...flights.map(m=>m?.deltaV||0))
 const x=t=>60+398*t/end,y=v=>136-111*v/top
 let g=label(12,13,'Δv · m/s','#9fb7cd','start',10)
 for(let i=0;i<=4;i++){
   const ty=y(i*top/4),tx=x(i*end/4)
   g+=line(60,ty,458,ty,'#2b3c4d')+line(tx,25,tx,136,'#253342')
   g+=label(53,ty+3,num(i*top/4,0),'#a2b9cb','end',10)
   g+=label(tx,154,num(i*end/4,1),'#a2b9cb',i===4?'end':'middle',10)
 }
 g+=label(473,154,'s')
 for(const [j,m] of flights.entries()){
   if(!m)continue
   let t=0,v=0,points='M60 136',marks=''
   const color=j?orange:teal
   for(const stage of m.stages){
    for(let i=1;i<=30;i++){
     const dt=stage.burnS*i/30
     const gain=stage.thrustKn*1000/stage.flow*Math.log(stage.startKg/(stage.startKg-dt*stage.flow))
     points+=' L'+x(t+dt)+' '+y(v+gain)
    }
    t+=stage.burnS;v+=stage.deltaV
    marks+=`<circle cx="${x(t)}" cy="${y(v)}" r="3" fill="${color}"><title>${j?'W2.5':'W2'} · ${esc(stage.name)} · ${num(t)} s · ${num(v)} m/s</title></circle>`
   }
   g+=`<path d="${points}" stroke="${color}" fill="none" stroke-width="2" stroke-dasharray="${j?'6 4':'none'}"/>${marks}`
 }
 return svg(161,'Narastanie idealnego Δv w czasie pracy silników',g)
}
