import * as T from 'three'
import {surfaceHeight} from './terrain.js'
import {env} from './sky.js'

// Sample poles from the same routes as the vehicles. No extra light passes
// per lamp. The small halo and the larger patch below are additive sprites.
export function lamps(t){
 const points=[]
 for(const road of t.roads){
  if(road.dir<0||road.length<65)continue
  const {points:path,length,offset}=road
  let i=0
  for(let d=23;d<length;d+=46){
   while(i+5<path.length&&path[i+5]<d)i+=3
   if(i+5>=path.length)break
   const len=path[i+5]-path[i+2],a=(d-path[i+2])/len
   const dx=path[i+3]-path[i],dz=path[i+4]-path[i+1]
   const edge=road.avenue?0:Math.sign(offset||1)*Math.max(4,Math.abs(offset)*2.35)
   const x=path[i]+a*dx-edge*dz/len,z=path[i+1]+a*dz+edge*dx/len
   if(x<0||z<0||x>=t.size||z>=t.size)continue
   const y=surfaceHeight(t.heights,x/t.size,z/t.size)+(road.avenue?.95:.3)
   points.push(x,y+6.5,z,x,y,z)
  }
 }
 if(!points.length)return
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 const mat=new T.ShaderMaterial({uniforms:env,blending:T.AdditiveBlending,depthWrite:false,transparent:true,
  vertexShader:`
   varying float pool,power;
   void main(){
    vec4 eye=modelViewMatrix*vec4(position,1.);
    float d=length(eye.xyz);
    gl_Position=projectionMatrix*eye;
    pool=mod(float(gl_VertexID),2.);
    gl_PointSize=clamp((pool>.5?5400.:1000.)/max(1.,d),1.4,64.);
    power=(1.-smoothstep(1200.,3200.,d))*(pool>.5?.21:1.)*smoothstep(5.,16.,d);
   }`,
  fragmentShader:`
   varying float pool,power;
   uniform float night;
   void main(){
    vec2 q=gl_PointCoord-.5;
    q.y*=1.+pool;
    float r=length(q);
    float shine=pow(max(0.,1.-r*2.),2.)+1.3*(1.-smoothstep(.02,.13,r));
    gl_FragColor=vec4(1.,.65,.29,power*shine*night);
   }`})
 t.lamps=new T.Points(g,mat)
 t.mesh.add(t.lamps)
}
