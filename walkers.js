import {signalPhase,signalPeriod} from './junctions.js'
const clamp=t=>Math.max(0,Math.min(1,t))
function ease(t){t=clamp(t);return t*t*(3-2*t)}
// A local frame has u along the street and v towards its right-hand curb.
// Each walker has a persistent phase, even when a tile is rebuilt mid-stride.
export function sampleWalk(r,time,out){
 let u,v,angle,walk,h=r.h
 if(r.type==='cross'){
  const period=signalPeriod(r.av),t=signalPhase(time,r.phase,r.av)
  const side=r.side*(Math.floor((time+r.phase)/period)%2?-1:1)
  const start=12.4+r.seed*.95
  const length=r.w+1.64
  const duration=Math.min(period-start-1,length/(1.38+r.seed*.2))
  const end=start+duration
  // Use the remaining red and the following green for a continuous
  // out-and-back pavement walk, followed by a wait at the curb.
  const after=t>=end?t-end:t+period-end
  const stride=(period-end+start-3.1)/2
  const turn=after-stride
  const approach=t<start||t>=end
  const distance=approach?Math.min(after,2*stride+.8-after):0
  u=r.lane+1.18*Math.max(0,distance-.4)
  v=side*length*(.5-clamp((t-start)/duration))
  angle=-side*Math.PI*.5
  walk=1
  if(approach){
   const facing=side*(t>=end?1:-1)
   angle=-facing*Math.PI*.5*(1-ease(after/.4))
   angle+=facing*Math.PI*(ease(turn/.8)-.5*ease((turn-stride-.4)/.5))
   walk=ease(after/.45)*ease(Math.abs(turn-.4)/.4)*ease((stride+.45-turn)/.35)
  }
  const curb=ease((Math.abs(v)-r.w/2+.25)/.5)
  h=r.av?.91+.07*curb:.24+.08*curb
 }else{
  const browse=r.type==='shop',speed=1.12+.48*r.seed
  const pass=r.d/speed,pause=browse?3.4+3*r.seed:0
  const half=pass+pause+.85,clock=(time+r.seed*half*2)%(half*2)
  const dir=clock<half?1:-1,t=clock%half
  const stop=pass*(dir===1?.32:.68)
  const look=browse?ease((t-stop+.25)/.72)*ease((stop+pause+.25-t)/.72):0
  const progress=clamp((t-Math.min(pause,Math.max(0,t-stop)))/pass)
  u=dir*(progress-.5)*r.d
  v=r.v-(browse?.35*look:0)
  angle=dir>0?0:-Math.PI
  angle+=dir*(-Math.PI*.5*look-Math.PI*ease((t-pass)/.85))
  walk=ease(t/.3)*ease((pass+pause-t)/.3)*(1-look)
 }
 out.x=r.x+u*r.dx+v*r.dz;out.z=r.z+u*r.dz-v*r.dx
 out.y=h;out.yaw=Math.atan2(r.dx,r.dz)+angle
 out.walk=walk
}
