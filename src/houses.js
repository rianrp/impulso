import * as T from 'three'
import {palette} from './palette.js'

// One draw per tile. The wall and roof coordinates below are in actual metres.
export function lowRise(parent,data){
 const verts=[]
 const p=[[-.5,0,-.5],[.5,0,-.5],[.5,0,.5],[-.5,0,.5]]
 function vertex(i,y,u,v,face){verts.push(p[i][0],y,p[i][2],u,v,face)}
 for(let i=0;i<4;i++){
  for(const k of [0,1,2,2,1,3])vertex((i+k%2)%4,k>>1,k%2,k>>1,i)
  if(i%2){
   vertex(i,1,0,1,i);vertex((i+1)%4,1,1,1,i)
   verts.push(p[i][0],2,0,.5,1.3,i)
  }
 }
 for(const side of [-1,1])for(const k of [0,1,2,2,1,3]){
  verts.push(k%2-.5,k<2?1:2,k<2?side*.5:0,k%2,k>>1,side+6)
 }
 const geom=new T.InstancedBufferGeometry()
 const stream=new T.InterleavedBuffer(new Float32Array(verts),6)
 geom.setAttribute('position',new T.InterleavedBufferAttribute(stream,3,0))
 geom.setAttribute('wall',new T.InterleavedBufferAttribute(stream,3,3))
 const matrix=new T.InstancedInterleavedBuffer(data,10)
 for(let i=0;i<3;i++)geom.setAttribute(['origin','basis','spec'][i],new T.InterleavedBufferAttribute(matrix,3,i*3))
 geom.setAttribute('variant',new T.InterleavedBufferAttribute(matrix,1,9))
 geom.instanceCount=data.length/10
 const mat=new T.ShaderMaterial({uniforms:parent.material.uniforms,side:T.DoubleSide,
 vertexShader:`
 varying vec2 site;
 attribute vec3 origin,basis,spec,wall;
 attribute float variant;
 uniform vec3 solar;
 varying vec4 info,shape;
 varying vec3 viewRay;
 varying float depth;
 void main(){
  float rise=spec.z<.65?min(spec.x*.24,1.65):0.;
  vec2 d=vec2(position.x*basis.z,position.z*spec.x);
  float y=position.y<.5?-3.:spec.y-(position.y<1.5?rise:0.);
  vec3 local=origin+vec3(dot(d,vec2(basis.x,-basis.y)),y,dot(d,basis.yx));
  site=local.xz;
  vec4 eye=modelViewMatrix*vec4(local,1.);
  depth=length(eye.xyz);
  vec2 right=basis.xy,forward=vec2(-basis.y,basis.x);
  vec2 normal=wall.z<.5?-forward:wall.z<1.5?right:wall.z<2.5?forward:-right;
  vec2 tangent=vec2(-normal.y,normal.x);
  vec3 toEye=cameraPosition-(modelMatrix*vec4(local,1.)).xyz;
  viewRay=vec3(dot(tangent,toEye.xz),toEye.y,dot(normal,toEye.xz));
  float width=mod(wall.z,2.)<.5?basis.z:spec.x;
  float light=.65+.52*max(0.,dot(normal,solar.xz));
  if(wall.z>4.){
   vec2 slope=forward*(wall.z-6.)*rise;
   vec3 n=normalize(vec3(slope.x,.5*spec.x,slope.y));
   light=.72+.39*max(0.,dot(n,solar));
   width=basis.z;
   y=d.y;
  }
  info=vec4(wall.x*width,y,wall.z,variant);
  shape=vec4(width,spec.y-rise,rise,light);
  gl_Position=projectionMatrix*eye;
 }`,
 fragmentShader:`
 ${palette}
 uniform float night,gold;
 uniform vec3 mist;
 varying vec4 info,shape;
 varying vec3 viewRay;
 varying float depth;

 // Distance to the nearest edge of an axis-aligned panel.
 float box(vec2 q,vec2 radius){
  vec2 d=abs(q)-radius;
  return max(d.x,d.y);
 }
 void main(){
  float seed=info.w,face=floor(info.z+.5);
  vec2 p=info.xy;
  float edge=min(p.x,shape.x-p.x);
  vec2 pixel=fwidth(p);
  float aa=clamp(max(pixel.x,pixel.y)*.48,.004,.16);
  float detail=1.-smoothstep(.045,.21,aa);
  vec3 col,emission=vec3(0.);
  if(face>4.){
   bool flatTop=shape.z<.01;
   vec3 clay=mix(vec3(.54,.255,.15),vec3(.79,.42,.24),seed);
   col=flatTop?mix(vec3(.45,.47,.49),vec3(.78,.75,.68),seed):
    seed<.48?clay:mix(vec3(.21,.26,.32),vec3(.53,.55,.56),fract(seed*2.));
   col=roofColor(col);
   if(depth<260.){
    if(flatTop){
     vec2 seams=abs(fract(p/vec2(1.1,3.5))-.5);
     col*=1.-detail*.18*step(.475,max(seams.x,seams.y));
    }else{
     // Rounded pantiles, lapped courses and a continuous ridge cap.
     vec2 tile=vec2(p.x/.205,abs(p.y)/.315);
     vec2 v=fract(tile);
     float noise=fract(dot(floor(tile),vec2(.371,.717))+seed);
     float wave=1.-abs(v.x*2.-1.);
     float bevel=.81+.22*wave+.10*noise-.21*step(.86,v.y);
     col*=mix(1.,bevel,detail);
     if(abs(p.y)<.13)col*=1.22-abs(p.y)*3.;
    }
    if(edge<.105)col*=.68;
   }
  }else{
   float h=shape.y,top=h-p.y;
   float floors=max(1.,floor(h/3.+.5));
   float bays=max(1.,floor(shape.x/(2.65+.8*seed)+.5));
   vec2 pitch=vec2(shape.x/bays,h/floors);
   vec2 cell=p/pitch;
   vec2 slot=floor(cell);
   vec2 q=(fract(cell)-vec2(.5,.53))*pitch;
   float room=fract(dot(slot,vec2(.613,.349))+seed*9.53+face*.231);
   vec2 halfPane=min(vec2(.53+.29*seed,.74),pitch*vec2(.30,.25));
   float frame=box(q,halfPane);
   float glass=1.-smoothstep(-aa,aa,frame);
   if(p.y<0.||top<0.)glass=0.;
   vec3 stucco=mix(vec3(.91,.865,.775),vec3(.71,.75,.765),seed);
   bool brick=seed<.24;
   col=brick?mix(vec3(.61,.325,.224),vec3(.76,.49,.335),seed*4.):stucco;
   vec3 pane=mix(vec3(.105,.155,.205),vec3(.36,.475,.54),room);
   float lamp=step(.57,room);
   if(depth<215.){
    vec3 trim=mix(vec3(.225,.23,.215),vec3(.96,.94,.86),step(.38,seed));
    if(brick||seed>.86){
     vec2 bond=p/vec2(.30,brick?.102:.19);
     bond.x+=.5*mod(floor(bond.y),2.);
     vec2 seam=fract(bond);
     float joint=brick?max(step(.935,seam.x),step(.90,seam.y)):step(.918,seam.y);
     col=mix(col,brick?vec3(.82,.71,.61):col*.72,detail*joint);
    }
    if(p.y>=0.&&top>0.){
     // Trim, louvered shutters and a projecting sill with contact shadow.
     if(edge<.135)col=mix(col,trim,.42);
     vec2 a=abs(q)-halfPane;
     if((seed<.18||seed>.62)&&a.x>.11&&a.x<min(.44,pitch.x*.47-halfPane.x)&&a.y<.07){
      col=mix(vec3(.135,.246,.215),vec3(.29,.22,.19),seed);
      col*=1.-detail*.26*step(.68,fract(q.y*13.));
     }
     if(frame<.12)col=frame<.045?trim*.53:trim;
     if(a.x<.17&&q.y<-halfPane.y-.05&&a.y<.24)col=a.y<.15?vec3(.83,.80,.73):col*.53;
     if(frame<aa){
      // View-dependent reveal, curtains and a central mullion.
      vec2 look=clamp(viewRay.xy/max(.1,abs(viewRay.z)),vec2(-2.),vec2(2.));
      vec2 inset=(q-look*.16)/halfPane;
      float reveal=box(inset,vec2(1.));
      pane+=vec3(.17,.156,.123)*max(0.,-look.y);
      if(abs(inset.x)>.51+.43*room) {
       pane=mix(pane,vec3(.82,.76,.68),.54);
       lamp*=.55;
      }
      if(reveal>0.){pane=trim*.41;lamp=0.;}
      if(abs(q.x)<.031||abs(q.y-.23)<.025){pane=trim*.75;lamp=0.;}
     }
     if(mod(face,2.)<.5&&slot.x==floor(bays*.42)&&slot.y==0.&&abs(q.x)<.65&&p.y<2.36){
      glass=0.;
      col=trim;
      if(abs(q.x)<.54&&p.y<2.24){
       col=mix(vec3(.22,.13,.09),vec3(.14,.26,.28),seed);
       if(abs(q.x)<.39&&p.y>1.24&&p.y<2.05){pane=vec3(.23,.30,.33);glass=1.;lamp=.32;}
       if(abs(q.x-.39)<.042&&abs(p.y-1.01)<.053)col=vec3(.96,.75,.45);
      }
     }
    }
    if(abs(top)<.095)col=vec3(.26,.245,.22);
    if(top>.095&&top<.36)col*=.64+top;
    if(top<-.095)col*=.84+.13*step(.14,fract(p.x*5.))*detail;
   }
   if(p.y<.28)col*=.69;
   col=mix(col,pane,glass);
   emission=mix(vec3(.99,.615,.27),vec3(.78,.83,.91),step(.89,room))*glass*lamp;
  }
  col=mix(col*shape.w*vec3(1.,1.-gold*.16,1.-gold*.28),col*vec3(.14,.19,.30)+emission,night);
  gl_FragColor=vec4(mix(col,mist,1.-exp(-pow(depth*.00034,1.6))),1.);
 }`})
 const mesh=new T.Mesh(geom,mat)
 // Bound the instanced positions, not just the unit house.
 const box=new T.Box3(),v=new T.Vector3()
 for(let i=0;i<data.length;i+=10){
  const r=.5*Math.hypot(data[i+5],data[i+6])
  box.expandByPoint(v.set(data[i]-r,data[i+1]-3,data[i+2]-r))
  box.expandByPoint(v.set(data[i]+r,data[i+1]+data[i+7],data[i+2]+r))
 }
 geom.boundingBox=box
 geom.boundingSphere=box.getBoundingSphere(new T.Sphere())
 parent.add(mesh)
 return mesh
}
