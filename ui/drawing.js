// Engineering view uses a common axial/radial scale. Fittings and jacket are schematic.
const f=(n,d=1)=>n.toLocaleString('pl-PL',{maximumFractionDigits:d})
const path=(d,fill='none',stroke='none',width=1)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`
const text=(x,y,t,c='#98adbf',anchor='middle',size=12)=>`<text x="${x}" y="${y}" font-family="Consolas,monospace" font-size="${size}" text-anchor="${anchor}" fill="${c}">${t}</text>`
const grad=(id,colors,h=false)=>`<linearGradient id="${id}" x2="${h?1:0}" y2="${h?0:1}">${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`
const rect=(x,y,w,h,fill,rx=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"/>`

export function engine(d,p,fire,taperRatio,geometry=null){
 const solid=d.architecture==='SolidMotor'
 const diam=solid?d.grainOuterDiameterMm:d.chamberDiameterMm
 const len=geometry?.cylinderMm??(solid?d.grainLengthMm:d.chamberMode==='TargetLStar'?d.targetLStarM*1000*(d.throatDiameterMm/diam)**2:d.chamberLengthMm)
 const end=d.exitDiameterMm, neck=d.throatDiameterMm, n=d.nozzleLengthMm
 if(![diam,len,end,neck,n].every(x=>Number.isFinite(x)&&x>0))return '<div class="placeholder">Sprawdź wymiary projektu</div>'
 const taper=geometry?.taperMm??Math.max(0,diam-neck)*taperRatio, k=Math.min(450/(len+n+taper),143/Math.max(end,diam))
 const a=306-(len+n+taper)*k/2,b=a+len*k,t=b+taper*k,z=t+n*k
 const r=diam*k/2,h=neck*k/2,e=end*k/2
 const contour=p?.contour.samples.map(s=>[t+s.axialMm*k,s.radiusMm*k])||[[t,h],[z,e]]
 const steel='url(#steel)',dark='url(#dark)',copper='url(#cu)'
 const pipe=(x,y,x2,y2)=>[7,4,1.3].map((w,i)=>path(`M${x} ${y} V${y2+6} q0 -6 6 -6 H${x2}`,'none',['#18242d','#8da4ad','#d5e9ec'][i],w)).join('')
 const top=[[a,-r],[b,-r],[t,-h],...contour.map(([x,y])=>[x,-y])]
 const line=pts=>pts.map(q=>q.join(',')).join(' L')
 const mirror=top.map(([x,y])=>[x,-y]).reverse()
 const shell=`M${line(top)} L${line(mirror)} Z`
 const flange=(x,y,w=7)=>rect(x-w/2,-y-8,w,2*y+16,steel)+rect(x+w/3,-y-8,1,2*y+16,'#192634')
 const annotations=(x,y,tx,ty,title,val)=>path(`M${x} ${y} L${tx} ${ty>0?ty-15:ty+24}`,'none','#668697')+
    `<circle cx="${x}" cy="${y}" r="2.4" fill="#6fe0cc"/>`+text(tx,ty,title,'#93aebe','middle',10)+text(tx,ty+15,'Ø '+f(val)+' mm','#c4d8e6')
 let svg=`<svg viewBox="0 0 640 290" aria-label="Przekrój silnika"><defs>
 ${grad('steel',['#6e8596','#d6e6f4','#93acbb','#4b5e70','#263746','#5f7681','#16242d'])}
 ${grad('dark',['#1a2837','#51677a','#2e424e','#0f1926','#0c151c','#405565','#16242e'])}
 ${grad('cu',['#78351f','#ffa362','#bd653e','#70341d','#b75d35','#592b1c'])}
 ${grad('hot',fire?['#c24f26','#ffb361','#fffbe7','#ffbd5b','#d95521']:['#793424','#d66932','#fb9952','#b04b28','#58231d'])}
 ${grad('jet',['#ffde98','#e57537','#864c3b','#374453','#25333d'],true)}
 <pattern id="ribs" width="6" height="8" patternUnits="userSpaceOnUse"><path d="M1 0V8" stroke="#060e15" opacity=".58" stroke-width="2"/><path d="M3 0V8" stroke="#fff" opacity=".2"/></pattern>
 </defs><g transform="translate(0 145)">`
 svg+=path('M18 0 H620','none','#566b7a')
 // Rear manifold and supply line
 svg+=pipe(a-20,0,b,-r-17)+pipe(a-32,0,a+12,-r-10)
 svg+=rect(a-44,-r*.45,30,r*.9,dark,4)+rect(a-28,-r*.78,25,1.56*r,steel,4)+rect(a-10,-r-3,12,2*r+6,copper)
 svg+=path(shell,dark,'#18212a',16)+path(shell,steel,'#b1c7d0',8)+path(shell,'url(#ribs)')
 svg+=flange(a,r,10)+flange(b,r)+flange(z,e,7)+flange(t,h,9)
 for(let i=1;i<=3;i++)svg+=flange(a+(b-a)*i/4,r-3,3)
 for(let i=1;i<5;i++){
   let [x,y]=contour[Math.floor((contour.length-1)*i/5)]
   if(x>t)svg+=flange(x,y-3,2.7)
 }
 // Cut through the lower half of the casing.
 svg+=path(`M${a} 0 H${z} L${line(mirror)} Z`,'#111a22','#f6af79',1.8)
 svg+=path(`M${a+5} 0 H${t} L${t} ${h*.87} L${b} ${r*.86} H${a+5} Z`,solid?copper:'url(#hot)')
 svg+=path(`M${t} 0 H${z} L${line(mirror.slice(0,contour.length).map(([x,y])=>[x,y*.91]))} Z`,'url(#jet)')
 svg+=rect(a-9,0,9,r,steel)+rect(a-4,0,4,r,'url(#ribs)')
 if(solid)svg+=rect(a+3,0,b-a-3,Math.max(1,r-d.grainWebMm*k),'#1c2833')
 else for(let j=0;j<6;j++)svg+=path(`M${a} ${r*j/7} l${(b-a)*.22} -2`,'none','#ffcb86',1.7)
 if(fire)svg+=path(`M${z+3} -${e} Q${z+40} 0 632 -${e*.48} L624 0 L631 ${e*.48} Q${z+40} 0 ${z+3} ${e}Z`,'url(#jet)')
 svg+=`<path d="M20 0H620" stroke="#bbd4df" stroke-dasharray="14 5 2 5" opacity=".72"/>`
 svg+=annotations((a+b)/2,-r-4,146,-116,solid?'ZIARNO':'KOMORA',diam)
 svg+=annotations(t,h+2,322,112,'GARDZIEL',neck)
 svg+=annotations(z,-e-5,500,-116,'WYLOT',end)
 svg+=text(22,126,d.cluster?d.cluster.join('+')+' SILN. × '+(solid?'SRM':d.chamberCount+' KOM.'):solid?'SRM':'×'+d.chamberCount+' KOM.','#768f9f','start',11)
 svg+=text(618,126,'MAX Ø '+f(Math.max(diam,end))+' mm','#94aabc','end',11)
 return svg+'</g></svg>'
}

export function plot(points,unit,xUnit,highlight=false,marker=null,compact=false){
 const valid=points.filter(p=>Number.isFinite(p.y))
 if(!valid.length)return '<div class="placeholder">Brak poprawnych punktów</div>'
 const lo=Math.min(...points.map(p=>p.x)), hi=Math.max(...points.map(p=>p.x))
 const max=Math.max(...valid.map(p=>p.y),.00001)*1.12
 const width=compact?312:586,right=width-28
 const X=x=>54+(right-54)*((x-lo)/(hi-lo||1)),Y=y=>128-y/max*112
 let s=`<svg viewBox="0 0 ${width} 156" preserveAspectRatio="none" aria-label="Wykres ${unit}"><defs><linearGradient id="shade" x2="0" y2="1"><stop stop-color="#4fdfcf" stop-opacity=".24"/><stop offset="1" stop-color="#4fdfcf" stop-opacity=".01"/></linearGradient></defs>`
 for(let i=0;i<=4;i++){
   let y=Y(max*i/4),x=X(lo+(hi-lo)*i/4)
   s+=path(`M54 ${y}H${right} M${x} 16 V128`,'none','#2b3843')
   s+=text(46,y+4,f(max*i/4,max<5?2:0),'#91a7b9','end')
   if(hi>lo||i==0)s+=text(x,148,f(lo+(hi-lo)*i/4),undefined,i===4?'end':'middle')
 }
 s+=text(9,12,unit,undefined,'start',10)+text(width-1,148,xUnit,undefined,'end',11)
 let line=''
 for(let i=0;i<points.length;i++){
   const p=points[i],x=X(p.x)
   if(!Number.isFinite(p.y)){s+=path(`M${x-4} 121l8 8m-8 0l8 -8`,'none','#ff8682',2);continue}
   const y=Y(p.y)
   if(!line)line=`M${x} 128 L${x} ${y}`
   else line+=` L${x} ${y}`
   if(highlight)s+=`<circle cx="${x}" cy="${y}" r="3.6" fill="${p.status==='ok'?'#65dece':'#ff9357'}"><title>${p.x} ${xUnit} · ${f(p.y,3)} ${unit}</title></circle>`
   if(!Number.isFinite(points[i+1]?.y)){
     s+=path(line+` L${x} 128Z`,'url(#shade)')+path('M'+line.split(' L').slice(1).join(' L'),'none','#60e1ce',2.4)
     if(!highlight&&valid.length===1)s+=`<circle cx="${x}" cy="${y}" r="4" fill="#65dece"/>`
     line=''
   }
 }
 if(marker!=null)s+=path(`M${X(marker)} 13V128`,'none','#ff9357',2)
 return s+'</svg>'
}
