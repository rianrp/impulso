// All positions are metres in the same local frame as the footprint data.
// A 29 m boulevard needs more clearance than a neighbourhood street.
export const signalPeriod=avenue=>avenue?34:24
export const signalPhase=(time,offset,avenue)=>(time+offset)%signalPeriod(avenue)
export function network(size,left=false){
 const segments=[],nodes=new Map(),bins=new Map(),frontages=[]
 const cell=(x,z)=>Math.floor(x/40)+512*Math.floor(z/40)
 function connect(x,z,dx,dz,w,d){
  if(x<0||x>=size||z<0||z>=size)return
  const key=Math.round(x*20)+200000*Math.round(z*20)
  let n=nodes.get(key)
  if(!n)nodes.set(key,n={x,z,arms:[]})
  const arm={dx,dz,w,d}
  if(!n.arms.some(a=>a.dx*dx+a.dz*dz>.94))n.arms.push(arm)
  return arm
 }
 function add(line,scale,w,props){
  if(props.brunnel||props.ramp||['motorway','trunk'].includes(props.class))return
  const surface=['gravel','dirt','unpaved','ground','sand','earth','mud'].includes(props.surface)?1:
    ['sett','paving_stones','cobblestone','bricks'].includes(props.surface)?2:0
  let travelled=0
  for(let i=1;i<line.length;i++){
   const x=line[i-1].x*scale,z=line[i-1].y*scale
   let dx=line[i].x*scale-x,dz=line[i].y*scale-z,d=Math.hypot(dx,dz)
   if(d<.25)continue
   dx/=d;dz/=d
   const a=connect(x,z,dx,dz,w,d),b=connect(x+dx*d,z+dz*d,-dx,-dz,w,d)
   const s={x,z,dx,dz,w,d,a,b,surface,travelled,oneway:!!props.oneway}
   travelled+=d;segments.push(s)
   let last=null
   const steps=Math.ceil(d/10)
   for(let j=0;j<=steps;j++){
    const k=cell(x+dx*d*j/steps,z+dz*d*j/steps)
    if(k===last)continue
    if(!bins.has(k))bins.set(k,[])
    bins.get(k).push(s);last=k
   }
  }
 }
 function frontage(ring,base,high,zone,seed,small){
  if(high<4.1||zone===4||small&&zone<2&&ring.length===4||frontages.length>=72000)return
  let best=null,score=0
  for(let i=0;i<ring.length;i++){
   const a=ring[i],b=ring[(i+1)%ring.length]
   const x=(a.x+b.x)/2,z=(a.y+b.y)/2,len=Math.hypot(a.x-b.x,a.y-b.y)
   if(len<4||len>140)continue
   const dx=(b.x-a.x)/len,dz=(b.y-a.y)/len,k=cell(x,z)
   for(let m=-1;m<=1;m++)for(let j=-1;j<=1;j++){
    const list=bins.get(k+m+j*512)
    if(!list)continue
    for(const s of list){
     const parallel=Math.abs(dx*s.dx+dz*s.dz)
     if(parallel<.72)continue
     const u=(x-s.x)*s.dx+(z-s.z)*s.dz
     if(u< -3||u>s.d+3)continue
     const gap=(s.x+u*s.dx-x)*dz-(s.z+u*s.dz-z)*dx-s.w/2
     if(gap<.9||gap>22)continue
     const value=(Math.min(len,26)+s.w*1.7)*parallel/(1+gap*.13)
     if(value>score){
      score=value
      // The face runs camera-right to left along the exterior winding.
      const shop=zone===2||zone===3||(!small&&zone<2&&s.w>=8&&seed>.16)||(zone<2&&len>19&&s.w>=6&&gap<9)
      best=[x,base,z,dx,dz,len,seed,shop?1:0,gap]
     }
    }
   }
  }
  if(best)frontages.push(...best)
 }
 function pack(museum){
  const pavement=[],junctions=[],groups=new Map()
  const c=Math.cos(.76),s=Math.sin(.76)
  function avenue(x,z){
   if(!museum)return null
   const u=(x-museum[0])*c+(z-museum[2])*s,v=(z-museum[2])*c-(x-museum[0])*s-36
   return u> -920&&u<302&&Math.abs(v)<19?u:null
  }
  for(const n of nodes.values()){
   const {arms,x,z}=n
   if(arms.length<3)continue
   arms.sort((a,b)=>b.w-a.w||b.d-a.d)
   const main=arms[0]
   if(!arms.some(a=>Math.abs(a.dx*main.dz-a.dz*main.dx)>.55))continue
   for(const a of arms){
    const side=arms.find(b=>Math.abs(b.dx*a.dz-b.dz*a.dx)>.55)
    a.trim=(side?.w||6)*.5+1.4
   }
   const along=avenue(x,z)
   if(along!=null){
    if(!groups.size||![...groups.keys()].some(u=>Math.abs(u-along)<38))groups.set(along,true)
    continue
   }
   const phase=Math.floor((x+z)*.1)%12
   for(const a of arms){
    const cross=Math.abs(a.dx*main.dx+a.dz*main.dz)<.68
    if(a.d<a.trim+5||a.w<6||main.w<8)continue
    const offset=phase+(cross?12:0)
    junctions.push(x+a.dx*(a.trim+2),z+a.dz*(a.trim+2),a.dx,a.dz,a.w,offset,main.w>=10?(left?-1:1):0,0)
   }
  }
  if(museum)for(const u of groups.keys())for(const sign of [-1,1]){
   const x=museum[0]+(u+sign*6)*c-36*s,z=museum[2]+(u+sign*6)*s+36*c
   junctions.push(x,z,c*sign,s*sign,29,0,1,1)
  }
  for(const {x,z,dx,dz,d,w,a,b,travelled,surface,oneway} of segments){
   if(avenue(x+dx*d*.5,z+dz*d*.5)!=null)continue
   pavement.push(x,z,dx,dz,d,w,a?.trim||0,b?.trim||0,travelled,surface,+oneway)
  }
  return [pavement,junctions,frontages].map(a=>new Float32Array(a))
 }
 return {add,frontage,pack}
}

// Stop lines use the path distance measured from the car's starting end.
export function stopsFor(road,junctions){
 const stops=[],p=road.points
 let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity
 for(let i=0;i<p.length;i+=3){
  x0=Math.min(x0,p[i]);x1=Math.max(x1,p[i]);z0=Math.min(z0,p[i+1]);z1=Math.max(z1,p[i+1])
 }
 const margin=road.avenue?15:1.2
 for(let k=0;k<junctions.length;k+=8){
  if(!junctions[k+6]||!!junctions[k+7]!==!!road.avenue)continue
  const x=junctions[k],z=junctions[k+1]
  if(x<x0-margin||x>x1+margin||z<z0-margin||z>z1+margin)continue
  for(let i=0;i+5<p.length;i+=3){
   const d=p[i+5]-p[i+2],dx=(p[i+3]-p[i])/d,dz=(p[i+4]-p[i+1])/d
   if((dx*junctions[k+2]+dz*junctions[k+3])*road.dir>-.94)continue
   const t=(x-p[i])*dx+(z-p[i+1])*dz
   if(t<0||t>d||Math.abs((x-p[i])*dz-(z-p[i+1])*dx)>(road.avenue?15:1.2))continue
   const distance=(road.dir===1?p[i+2]+t:road.length-p[i+2]-t)-5.3
   if(distance>0)stops.push([distance,junctions[k+5]])
   break
  }
 }
 return stops.sort((a,b)=>a[0]-b[0])
}

// Integrate all vehicles on a route from the same snapshot, including its wrap.
export function advance(road,time,dt){
 const {count,length,stops,speed}=road
 if(!road.motion){
  road.motion=Float64Array.from({length:count},(_,j)=>((road.phase+j/count)%1)*length)
  // A tile can arrive halfway through a red. Keep newly spawned vehicles
  // out of both zebra crossings until the junction opens.
  for(const [where,phase] of stops){
   if(signalPhase(time,phase,road.avenue)<9)continue
   for(let j=0;j<count;j++){
    const past=road.motion[j]-where
    if(past>0&&past<Math.min(29,length/count-6))road.motion[j]=where
   }
  }
  road.next=new Float64Array(count)
 }
 const {motion,next}=road
 for(let j=0;j<count;j++){
  const at=motion[j]
  let step=Math.min(dt,.25)*speed
  if(count>1)step=Math.min(step,Math.max(0,(motion[(j+1)%count]-at+length)%length-6))
  for(const [where,phase] of stops){
   const remaining=where>=at?where-at:where-at+length
   if(remaining<13&&signalPhase(time,phase,road.avenue)>=9)step=Math.min(step,remaining,dt*(remaining*1.4+.4))
  }
  next[j]=at+step>=length?at+step-length:at+step
 }
 road.next=motion;road.motion=next
}
