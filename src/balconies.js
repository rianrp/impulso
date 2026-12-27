import * as T from 'three'
import {env} from './sky.js'

// One dynamic batch shared by the nearest residential facades.
const limit=1600
export function terraces(){
 const geometry=new T.InstancedBufferGeometry()
 const vertices=[]
 function face(a,b,c,d,material){
  for(const i of [a,b,c,c,b,d])vertices.push(...i,material)
 }
 const a=[-.5,0,0],b=[.5,0,0],c=[-.5,0,1],d=[.5,0,1]
 face(a,b,c,d,0)
 face(c,d,[-.5,-.19,1],[.5,-.19,1],1)
 face(c,d,[-.5,1,1],[.5,1,1],2)
 for(const x of [-.5,.5])face([x,0,0],[x,0,1],[x,1,0],[x,1,1],3)
 const data=new T.InterleavedBuffer(new Float32Array(vertices),4)
 geometry.setAttribute('position',new T.InterleavedBufferAttribute(data,3,0))
 geometry.setAttribute('part',new T.InterleavedBufferAttribute(data,1,3))
 const instances=new T.InstancedInterleavedBuffer(new Float32Array(limit*8),8).setUsage(T.DynamicDrawUsage)
 geometry.setAttribute('origin',new T.InterleavedBufferAttribute(instances,4,0))
 geometry.setAttribute('basis',new T.InterleavedBufferAttribute(instances,4,4))
 const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:env,vertexShader:`
 attribute vec4 origin,basis;
 attribute float part;
 uniform vec3 solar;
 varying vec4 rail;
 varying vec3 lighting;
 void main(){
  vec2 normal=vec2(basis.y,-basis.x);
  float distanceToEye=length(cameraPosition-origin.xyz);
  float depth=basis.z*(1.-smoothstep(145.,230.,distanceToEye));
  vec2 xz=basis.xy*position.x*origin.w+normal*depth*position.z;
  gl_Position=projectionMatrix*viewMatrix*vec4(origin.xyz+vec3(xz.x,position.y,xz.y),1.);
  rail=vec4((position.x+.5)*origin.w,position.y,position.z*depth,part);
  lighting=vec3(.62+.43*max(0.,dot(normal,solar.xz)),basis.w,distanceToEye);
 }`,fragmentShader:`
 varying vec4 rail;
 varying vec3 lighting;
 uniform vec3 mist;
 uniform float night,gold;
 void main(){
  vec3 col=vec3(.89,.84,.74);
  if(rail.w<.5)col*=gl_FrontFacing?.74:.50;
  if(rail.w>1.5){
   float u=rail.w>2.5?rail.z:rail.x;
   float spacing=lighting.y<.48?.16:1.3;
   float k=fract(u/spacing);
   if(rail.y<.91&&min(k,1.-k)*spacing>.024){
    if(lighting.y<.48)discard;
    col=vec3(.23,.37,.43);
   }else col=vec3(.13,.15,.17);
  }
  col*=lighting.x*mix(vec3(1.,1.-.18*gold,1.-.32*gold),vec3(.15,.21,.30),night);
  gl_FragColor=vec4(mix(col,mist,smoothstep(0.,1100.,lighting.z)),1.);
 }`})
 const mesh=new T.Mesh(geometry,mat)
 mesh.frustumCulled=false;mesh.visible=false
 return {mesh,update(scene,tiles,p,visible){
  if(!mesh.parent)scene.add(mesh)
  let n=0
  if(visible)for(const t of tiles.values()){
   const list=t.arrays?.[10]
   if(!list?.length)continue
   const k=t.scale||1
   if(p.x<t.left-245||p.z<t.top-245||p.x>t.left+t.size*k+245||p.z>t.top+t.size*k+245)continue
   for(let i=0;i<list.length&&n<limit;i+=9){
    const x=t.left+list[i]*k,z=t.top+list[i+2]*k,dx=x-p.x,dz=z-p.z
    const d=dx*dx+dz*dz
    if(d>240*240)continue
    const classic=list[i+7],seed=list[i+8]
    const pitch=classic?3.32:3.26
    for(let h=3.4+(classic?pitch:0);h<list[i+6]-2.6&&n<limit;h+=pitch*(classic?3:1)){
     const y=list[i+1]+h
     if(d+(y-p.y)**2>240*240)continue
     instances.array.set([x,y,z,list[i+5]*k,list[i+3],list[i+4],classic?.66:1.22,classic?.2:seed],n++*8)
    }
   }
  }
  mesh.visible=n>0
  geometry.instanceCount=n
  if(n){instances.clearUpdateRanges();instances.addUpdateRange(0,n*8);instances.needsUpdate=true}
 }}
}
