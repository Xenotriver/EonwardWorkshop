import {engineCount} from './clusters.js'
// Artistic colours keyed by the actual HardwareCatalogue fuel, independent of
// the number of decorative feed lines on the mesh.
const colours={
 'lox-ethanol75':[76,167,255],'lox-ethanol':[106,124,255],
 'lox-gasoline':[255,142,58],'lox-kerosene':[255,100,35],
 'workshop-lox-lh2':[56,209,255],'rfna-aniline':[255,100,69],
 'svstoff-tonka250':[255,176,83],'galcit-53':[255,190,92],'galcit-61c':[255,141,56]
}
export function previewState(p){
 const d=p.design
 return {colour:colours[d.propellantId]??[154,187,255],solid:d.architecture==='SolidMotor',
  power:1,spread:d.testAltitudeKm/100,instability:p.instability??0,anomaly:false,rupture:null}
}

export function exhaustState(result,fraction){
 const {samples,eventTimeS,outcome,performance:p}=result
 if(!p||!samples.length||fraction>=1)return null
 const duration=samples.at(-1).timeS,time=fraction*duration
 const event=eventTimeS!=null&&time>=eventTimeS
 const rupture=event&&outcome==='Rud'?(time-eventTimeS)/duration:null
 const anomaly=event&&outcome==='Anomaly'
 // Samples straddling a failure must not fade the jet before the event.
 const right=samples.findIndex(s=>s.timeS>=time)
 const b=samples[right],a=samples[Math.max(0,right-1)]
 const t=(time-a.timeS)/(b.timeS-a.timeS||1)
 const thrust=a.disturbed===b.disturbed?a.thrustN+(b.thrustN-a.thrustN)*t:event?b.thrustN:a.thrustN
 const failedEngine=event?result.failedEngine:null
 const loss=failedEngine?(rupture!=null?1:.15)/engineCount(p.design.cluster):0
 const power=rupture!=null&&!failedEngine?0:Math.min(1.35,Math.sqrt(Math.max(0,thrust)/Math.max(p.thrustN*(1-loss),.001)))
 return {...previewState(p),power,anomaly,rupture,failedEngine}
}

// Composite a soft axial plume at each projected GLB exit. The static mesh
// and its depth buffer are reused until the camera or geometry changes.
export function paintExhaust(scene,effect,seconds){
 const {ctx,im,depth,scale,cp,sp,radius:r,length,outlets}=scene
 const {width:w,height:h}=im
 const frame=scene.frame??=ctx.createImageData(w,h)
 const rgba=frame.data
 rgba.set(im.data)
 const {colour,solid,spread,instability,failedEngine}=effect
 const {sin,cos,min,max,abs,sqrt}=Math
 for(const [i,[ox,oy,oz,engine]] of outlets.entries()){
  const affected=!failedEngine||engine===failedEngine
  const broken=affected&&effect.rupture!=null
  const anomaly=affected&&effect.anomaly
  const power=effect.power*(anomaly&&failedEngine?Math.sqrt(.85):1)
  const tint=broken||anomaly?[255,105,24]:colour
  const flash=broken?max(0,1-effect.rupture*12):0
  const smoke=broken?max(0,1-effect.rupture*2.7):solid?.5:0
  const jitter=anomaly?.32:.025+instability*.09
  const size=broken?.35+min(.45,effect.rupture*2):power
  if(size<=0||broken&&smoke===0)continue
  const phase=seconds*28+i*2.4
  const len=length*size*(.92+jitter*sin(phase))
  const width=r*(broken?1.6+flash:1+spread*.5)
  const edge=max(1,width*abs(sp))
  const bottom=min(h-1,Math.ceil(oy+len*cp+edge))
  for(let y=max(0,Math.floor(oy-edge));y<=bottom;y++){
   const dy=y-oy
   // Near the nozzle axis the projected jet collapses into the exit disc.
   const u=min(1,max(0,dy*len*cp/((len*cp)**2+edge**2*.35)))
   const end=(dy-len*cp*u)/edge
   const pulse=sin(phase-18*u)+.5*sin(phase*1.7-39*u)
   const cx=ox+width*u*(jitter*pulse+(anomaly?.28:0))
   const cell=.5+.5*cos(24*u-.22*pulse)
   const rad=max(1,width*(.84-.35*u+.18*cell+spread*u*.55+jitter*pulse*.3+smoke*u))
   const z=oz-len*u*sp/scale
   const fade=(1-u)*(1-.1*pulse)
   const right=min(w-1,Math.ceil(cx+1.55*rad))
   for(let x=max(0,Math.floor(cx-1.55*rad));x<=right;x++){
    const j=x+y*w
    const dist=((x-cx)/rad)**2+end*end
    if(dist>2.4||depth[j]>z+sqrt(max(0,1-dist))*rad*cp/scale)continue
    const core=max(0,1-dist)
    const glow=max(0,1-dist*.42)**2
    const heat=broken?flash:power*fade
    const white=core**3*heat*(.28+.58*cell)
    const haze=glow*smoke*(.68+.26*pulse)
    const alpha=min(1,glow*heat+core*heat*.6+haze)
    const k=j*4
    const behind=rgba[k+3]/255*(1-alpha)
    const opacity=alpha+behind
    if(!opacity)continue
    for(let c=0;c<3;c++){
     const light=tint[c]*glow*heat+255*white+135*haze
     rgba[k+c]=(rgba[k+c]*behind+light)/opacity
    }
    rgba[k+3]=255*opacity
   }
  }
 }
 ctx.putImageData(frame,0,0)
}
