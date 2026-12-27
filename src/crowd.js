import {people} from './people.js'
import {sampleWalk} from './walkers.js'
import {surfaceHeight} from './terrain.js'
import {covers} from './collision.js'

function occupied(t,x,z){
 const a=t.arrays,b=a[2],off=a[7]
 for(const i of t.nearby(x,z)){
  if(x>=b[i]&&z>=b[i+1]&&x<=b[i+2]&&z<=b[i+3]&&covers(a[6],off[i/5],off[i/5+1],x,z))return true
 }
 return false
}
export function crowd(){
 const limit=88,model=people(limit),routes=[],q={}
 let last=-1
 function reset(){routes.length=0;last=-1;model.commit(0)}
 function add(t,type,x,z,dx,dz,attrs,salt){
  const hash=Math.sin(x*3.61+z*2.31+salt*19.73)*23761.43
  const seed=hash-Math.floor(hash)
  routes.push({t,type,x,z,dx,dz,seed,...attrs})
 }
 function sidewalk(t,x,z,dx,dz,l,r,edge,span,h,at){
  if(r-l<10)return
  const count=Math.ceil((r-l)/(span>3?24:41)),step=(r-l)/count
  for(let j=0;j<count;j++){
   const u=l+(j+.5)*step
   if(Math.abs(u-at)>190)continue
   for(const s of [-1,1]){
    const v=s*(edge+span*(j%2?.66:.45))
    add(t,'walk',x+dx*u,z+dz*u,dx,dz,{v,h,d:step-2},s)
   }
  }
 }
 function crossing(t,x,z,dx,dz,w,phase,av){
  const n=av?4:2
  for(let i=0;i<n;i++)add(t,'cross',x,z,dx,dz,{phase,av,w,side:i%2?1:-1,lane:(i-(n-1)/2)*.84},i+5)
 }
 function shop(t,x,z,dx,dz,len,gap,h){
  if(gap<1.95||len<4.5)return
  add(t,'shop',x,z,dx,dz,{d:len-.9,v:Math.min(gap-.25,1.63),h},9)
 }
 function finish(scene,p){
  if(model.mesh.parent!==scene)scene.add(model.mesh)
  for(const r of routes){
   const t=r.t,k=t.scale||1
   r.ground=surfaceHeight(t.heights,r.x/t.size,r.z/t.size)
   r.dist=Math.hypot(t.left+r.x*k-p.x,t.top+r.z*k-p.z)
  }
  routes.sort((a,b)=>a.dist-b.dist)
  routes.length=Math.min(routes.length,limit*2)
 }
 function tick(time,p,enabled){
  if(!enabled||!routes.length){model.commit(0);last=-1;return}
  if(time>=last&&time-last<.022)return
  last=time
  // Skip pose and building checks entirely in high flight.
  if(p.y-routes[0].ground>200){model.commit(0);return}
  let n=0
  const a=model.data
  outer:for(const r of routes){
   const t=r.t,k=t.scale||1
   sampleWalk(r,time,q)
   const x=t.left+q.x*k,z=t.top+q.z*k
   const d=(x-p.x)**2+(z-p.z)**2
   if(d>138**2)continue
   const y=surfaceHeight(t.heights,q.x/t.size,q.z/t.size)+q.y
   if(d+(y-p.y)**2>138**2||occupied(t,q.x,q.z))continue
   for(let j=0;j<n*8;j+=8)if((a[j]-x)**2+(a[j+2]-z)**2<.46**2)continue outer
   const i=n*8
   a[i]=x;a[i+1]=y;a[i+2]=z;a[i+3]=q.yaw
   a[i+4]=r.seed;a[i+5]=q.walk;a[i+6]=5.33+1.22*r.seed;a[i+7]=.9+.16*((r.seed*13)%1)
   if(++n===limit)break
  }
  model.commit(n)
 }
 return {reset,sidewalk,crossing,shop,finish,tick}
}
