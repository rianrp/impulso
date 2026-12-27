import {crowd} from './crowd.js'
import * as T from 'three'
import {surfaceHeight} from './terrain.js'
import {streetMaterial} from './streetMaterial.js'

// Reuse one indexed batch across the entire neighbourhood.
export function neighborhood(){
 const pedestrians=crowd()
 const cap=16000,data=new Float32Array(cap*28),index=new Uint16Array(cap*6)
 for(let i=0;i<cap;i++)for(const [j,k] of [0,1,2,2,1,3].entries())index[i*6+j]=4*i+k
 const geo=new T.BufferGeometry(),buffer=new T.InterleavedBuffer(data,7).setUsage(T.DynamicDrawUsage)
 geo.setIndex(new T.BufferAttribute(index,1))
 geo.setAttribute('position',new T.InterleavedBufferAttribute(buffer,3,0))
 geo.setAttribute('params',new T.InterleavedBufferAttribute(buffer,4,3))
 const mesh=new T.Mesh(geo,streetMaterial())
 mesh.frustumCulled=false;mesh.visible=false
 let used=0,lastX=Infinity,lastZ=0,previous=[],tile
 function point(x,z,h){return [tile.left+x*(tile.scale||1),h,tile.top+z*(tile.scale||1)]}
 function height(x,z){return surfaceHeight(tile.heights,x/tile.size,z/tile.size)}
 function quad(kind,extra,a,b,c,d,u=0,U=1,v=0,V=1){
  if(used>=cap)return
  let i=used++*28
  function push(p,s,t){
   data[i++]=p[0];data[i++]=p[1];data[i++]=p[2]
   data[i++]=s;data[i++]=t;data[i++]=kind;data[i++]=extra
  }
  push(a,u,v);push(b,U,v);push(c,u,V);push(d,U,V)
 }
 function street(x,z,dx,dz,d,w,start,end,run,oneway,av=false){
  const px=(lastX-tile.left)/(tile.scale||1)-x,pz=(lastZ-tile.top)/(tile.scale||1)-z
  const at=px*dx+pz*dz
  if(Math.abs(px*dz-pz*dx)>280||at< -280||at>d+280)return
  const floor=av?.98:.32,edge=w/2,span=av?4.6:w>=10?2.45:1.6
  function p(u,v,h){
   const X=x+u*dx+v*dz,Z=z+u*dz-v*dx
   return point(X,Z,height(X,Z)+h)
  }
  pedestrians.sidewalk(tile,x,z,dx,dz,start,d-end,edge,span,floor,at)
  for(let a=Math.max(0,Math.floor((at-280)/8)*8);a<Math.min(d,at+280);a+=8){
   const b=Math.min(d,a+8)
   if(!av)quad(0,oneway?-w:w,p(a,-edge,.18),p(b,-edge,.18),p(a,edge,.18),p(b,edge,.18),run+a,run+b,-edge,edge)
   const l=Math.max(a,start),r=Math.min(b,d-end)
   if(r<=l)continue
   for(const sign of [-1,1]){
    const e=sign*edge,f=sign*(edge+span),A=p(l,e,floor),B=p(r,e,floor)
    quad(1,0,A,B,p(l,f,floor),p(r,f,floor),run+l,run+r,0,span)
    quad(2,0,p(l,e,floor-.2),p(r,e,floor-.2),A,B)
   }
  }
 }
 function crossing(x,z,dx,dz,w,phase,signal,av){
  const edge=w*.5,h=av?.91:.24
  function p(u,v,y=h){
   const X=x+u*dx+v*dz,Z=z+u*dz-v*dx
   return point(X,Z,height(X,Z)+y)
  }
  for(let l=-edge;l<edge;l+=3){
   const r=Math.min(edge,l+3)
   quad(3,w,p(-1.8,l),p(1.8,l),p(-1.8,r),p(1.8,r),-1.8,1.8,l,r)
  }
  if(!signal)return
  pedestrians.crossing(tile,x,z,dx,dz,w,phase,av)
  const pole=edge+.7,arm=edge*.48
  quad(4,0,p(2.7,.1*signal),p(3.06,.1*signal),p(2.7,edge*signal),p(3.06,edge*signal))
  const base=p(-2.2,pole*signal)[1]
  function bar(u,v,y){v*=signal;return point(x+dx*(u-2.2)+dz*v,z+dz*(u-2.2)-dx*v,base+y)}
  function box(u,v,y,a,b,t,front=5){
   for(const sign of [-1,1]){
    const i=u+sign*a,j=v+sign*b
    quad(sign===1?front:5,av?-1:phase,bar(i,v-b,y),bar(i,v+b,y),bar(i,v-b,y+t),bar(i,v+b,y+t))
    quad(5,0,bar(u-a,j,y),bar(u+a,j,y),bar(u-a,j,y+t),bar(u+a,j,y+t))
   }
   quad(5,0,bar(u-a,v-b,y+t),bar(u+a,v-b,y+t),bar(u-a,v+b,y+t),bar(u+a,v+b,y+t))
  }
  box(0,pole,0,.095,.095,6.12)
  box(0,pole,0,.17,.17,.62)
  box(0,(pole+arm)/2,5.86,.085,(pole-arm)/2+.17,.16)
  box(.17,arm,4.62,.18,.34,1.65,6)
  box(.25,arm,6.26,.3,.36,.06)
  box(.15,pole,2.55,.14,.24,1.22,6)
 }
 function store(x,base,z,dx,dz,len,seed,shop,gap){
  const m=tile.museum
  const across=m?(z-m[2])*Math.cos(.76)-(x-m[0])*Math.sin(.76)-36:Infinity
  const along=m?(x-m[0])*Math.cos(.76)+(z-m[2])*Math.sin(.76):Infinity
  const lift=Math.abs(across)<26&&along> -920&&along<302?.69:0
  const n=shop?Math.min(6,Math.max(1,Math.round(len/7))):1
  const step=shop?Math.min(len/n,9):Math.min(len,4.7)
  for(let j=0;j<n;j++){
   const k=(j-(n-1)/2)*step,X=x-k*dx,Z=z-k*dz
   const h=height(X,Z)+lift,w=step*.5-.12
   if(Math.abs(h-base)>4.5)continue
   const id=(Math.floor(seed*103+Math.abs(x+z)*2)+j*5)%(shop?12:4)+(shop?0:12)
   function p(u,v,y){return point(X-u*dx+v*dz,Z-u*dz-v*dx,h+y)}
   function strip(type,l,r,a,b,y,Y){
    quad(type,id,p(l,a,y),p(r,a,y),p(l,b,Y),p(r,b,Y))
   }
   strip(9,-w,w,.1,.1,-.65,.32)
   strip(7,-w,w,.14,.14,.08,3.65)
   for(const side of [-w,w])strip(9,side-.09,side+.09,.21,.21,-.24,3.68)
   const depth=Math.min(shop?1.26:1.52,gap-.1),drop=shop&&id%3!==1?.37:.05
   strip(8,-w,w,.14,depth,2.93,2.93-drop)
   strip(8,-w,w,depth,depth,2.75-drop,2.93-drop)
   strip(9,-w,w,.14,.38,3.65,3.65)
   if(shop&&(n<3||j%2===0))pedestrians.shop(tile,X,Z,dx,dz,step,gap,.265+lift)
   const apron=Math.min(5,gap)
   function slab(u,v){const q=p(u,v,0);q[1]=height(X-u*dx+v*dz,Z-u*dz-v*dx)+.265+lift;return q}
   quad(1,shop?apron:0,slab(-w-.12,0),slab(w+.12,0),slab(-w-.12,apron),slab(w+.12,apron),0,w*2,2,2+apron)
  }
 }
 function update(scene,tiles,p,enabled){
  const near=[]
  if(enabled)for(const t of tiles.values()){
   if(!t.arrays?.[12])continue
   const x=(p.x-t.left)/(t.scale||1),z=(p.z-t.top)/(t.scale||1)
   if(Math.max(-x,-z,x-t.size,z-t.size)>320)continue
   if(p.y-surfaceHeight(t.heights,x/t.size,z/t.size)<330)near.push(t)
  }
  if(!near.length){reset();return}
  if(near.length===previous.length&&near.every((t,i)=>t===previous[i])&&(lastX-p.x)**2+(lastZ-p.z)**2<45**2)return
  pedestrians.reset()
  previous=near;lastX=p.x;lastZ=p.z;used=0
  if(mesh.parent!==scene)scene.add(mesh)
  const items=[]
  for(const t of near){
   const x=(p.x-t.left)/(t.scale||1),z=(p.z-t.top)/(t.scale||1)
   for(const [a,stride,radius,draw] of [[t.arrays[13],8,242,crossing],[t.arrays[14],9,185,store]]){
    for(let i=0;i<a.length;i+=stride){
     const d=(x-a[i])**2+(z-a[i+(stride===8?1:2)])**2
     if(d<radius**2)items.push({t,a,i,stride,d,draw})
    }
   }
  }
  for(const entry of items.sort((a,b)=>a.d-b.d)){
   if(used>8500)break
   const {t,a,i,stride,draw}=entry;tile=t;draw(...a.subarray(i,i+stride))
  }
  for(const t of near){
   tile=t
   if(t.museum){
    const c=Math.cos(.76),s=Math.sin(.76)
    street(t.museum[0]-920*c-36*s,t.museum[2]-920*s+36*c,c,s,1222,29,0,0,0,true,true)
   }
   const a=t.arrays[12]
   for(let i=0;i<a.length&&used<cap;i+=11)if(!a[i+9])street(a[i],a[i+1],a[i+2],a[i+3],a[i+4],a[i+5],a[i+6],a[i+7],a[i+8],a[i+10])
  }
  pedestrians.finish(scene,p)
  tile=null;geo.setDrawRange(0,used*6);mesh.visible=used>0
  buffer.clearUpdateRanges();buffer.addUpdateRange(0,used*28);buffer.needsUpdate=true
 }
 function reset(){pedestrians.reset();mesh.visible=false;previous=[]}
 return {reset,update,tick:pedestrians.tick}
}
