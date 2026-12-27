import * as T from 'three'
import {env} from './sky.js'

// One articulated model, with local coordinates in metres. Faces +Z.
export function people(limit){
 const pos=[],part=[],normal=[],indices=[]
 function body(joint,side,fabric,rings,n=7){
  const start=pos.length/3
  for(let k=0;k<rings.length;k++)for(let i=0;i<n;i++){
   const [y,w,d,z=0,x=0]=rings[k],a=i*2*Math.PI/n
   pos.push(x+w*Math.sin(a),y,z+d*Math.cos(a))
   part.push(joint,side,fabric)
   normal.push(Math.sin(a),Math.cos(a))
  }
  for(let j=1;j<rings.length;j++)for(let i=0;i<n;i++){
   const a=start+(j-1)*n+i,b=start+(j-1)*n+(i+1)%n
   indices.push(a,b,a+n,a+n,b,b+n)
  }
 }
 // Tapered jacket, collar, neck and head.
 body(0,0,1,[[.77,0,0],[.79,.207,.145],[1.04,.173,.132],[1.36,.225,.144],[1.46,.11,.09],[1.47,0,0]])
 body(0,0,2,[[1.42,.079,.075],[1.55,.073,.07]])
 body(3,0,2,[[1.48,0,0,.04],[1.51,.087,.099,.025],[1.64,.117,.122,.014],[1.72,.08,.08]])
 body(3,0,3,[[1.57,.11,.08,-.045],[1.655,.127,.145],[1.74,.107,.115],[1.77,0,0]])
 body(3,0,2,[[1.569,0,0,.124],[1.587,.021,.029,.132],[1.627,0,0,.126]],4)
 body(4,0,3,[[1.27,.095,.047,-.115],[1.54,.135,.095,-.07],[1.68,.115,.081,-.05]])
 body(5,0,5,[[.91,0,0,-.169],[.95,.142,.095,-.17],[1.26,.146,.093,-.172],[1.33,.09,.06,-.153],[1.34,0,0,-.15]])
 body(5,0,6,[[1,.11,.025,-.26],[1.11,.11,.025,-.26],[1.115,0,0,-.25]])
 for(const s of [-1,1]){
  body(3,s,3,[[1.605,0,0,.126,s*.044],[1.618,.011,.009,.126,s*.044],[1.63,0,0,.126,s*.044]],4)
  body(1,s,0,[[.092,.059,.055,0,s*.108],[.44,.079,.081,.018,s*.104],[.88,.103,.111,0,s*.101]],6)
  body(1,s,7,[[.016,0,0,.05,s*.11],[.025,.081,.149,.049,s*.11],[.084,.078,.139,.04,s*.11],[.139,.066,.072,0,s*.11]],6)
  body(2,s,1,[[.82,.048,.054,.067,s*.262],[1.095,.061,.065,-.015,s*.25],[1.344,.08,.09,0,s*.212],[1.393,0,0,0,s*.182]],6)
  body(2,s,2,[[.684,0,0,.092,s*.259],[.726,.042,.055,.085,s*.26],[.85,.045,.041,.065,s*.262]],5)
 }
 body(6,0,0,[[.016,0,0],[.016,.245,.35]],12)
 const g=new T.InstancedBufferGeometry()
 for(const [name,a,k] of [['position',pos,3],['part',part,3],['facing',normal,2]])g.setAttribute(name,new T.Float32BufferAttribute(a,k))
 g.setIndex(indices)
 const data=new T.InstancedInterleavedBuffer(new Float32Array(limit*8),8).setUsage(T.DynamicDrawUsage)
 g.setAttribute('origin',new T.InterleavedBufferAttribute(data,4,0))
 g.setAttribute('style',new T.InterleavedBufferAttribute(data,4,4))
 const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{...env},
 vertexShader:`
 attribute vec3 part;
 attribute vec2 facing;
 attribute vec4 origin,style;
 uniform float clockT,night,gold;
 varying vec3 col;
 varying float shade;
 mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
 void main(){
  vec3 p=position;
  float id=style.x;
  float j=part.x,s=part.y,f=part.z;
  float stepTime=clockT*style.z+id*46.;
  float gait=style.y;
  float swing=sin(stepTime)*s*gait;
  float turn=.12*sin(clockT*1.7+id*34.);
  float bob=.034*gait*pow(abs(sin(stepTime)),2.);
  shade=0.;
  if(j==1.){
   float flex=.61*max(0.,s*cos(stepTime))*gait;
   if(p.y<.44)p.yz=vec2(.44,.018)+rot(-flex)*(p.yz-vec2(.44,.018));
   p.yz=vec2(.86,0.)+rot(.415*swing)*(p.yz-vec2(.86,0.));
  }
  if(j==2.)p.yz=vec2(1.34,0.)+rot(-.38*swing)*(p.yz-vec2(1.34,0.));
  if(j==3.||j==4.)p.xz=rot(turn)*p.xz;
  if((j==4.&&fract(id*19.)>.35)||(j==5.&&fract(id*31.)>.42))p=vec3(0.,1.24,0.);
  if(j==6.)shade=1.;
  else p.y-=bob;
  p.x*=.89+.22*fract(id*17.);
  p*=style.w;
  p.xz=rot(origin.w)*p.xz;
  float tint=fract(id*11.);
  vec3 coat=tint<.14?vec3(.86,.29,.16):tint<.28?vec3(.18,.52,.61):
   tint<.42?vec3(.99,.69,.18):tint<.56?vec3(.88,.81,.68):tint<.7?vec3(.25,.31,.46):
   tint<.84?vec3(.58,.26,.42):vec3(.24,.52,.39);
  vec3 skin=mix(vec3(.39,.204,.127),vec3(1.,.804,.643),fract(id*23.));
  vec3 hair=mix(vec3(.096,.065,.058),vec3(.68,.46,.25),pow(fract(id*7.),3.));
  col=f==0.?mix(vec3(.11,.124,.16),vec3(.29,.42,.54),fract(id*41.)):
   f==1.?coat:f==2.?skin:f==3.?hair:f==5.?vec3(.13,.145,.17):f==6.?vec3(.48,.285,.175):
   position.y<.06||id<.43?vec3(.85,.82,.77):vec3(.134,.105,.09);
  col*=.81+.21*dot(rot(origin.w)*facing,vec2(.8,.6));
  col*=mix(vec3(1.,1.-gold*.13,1.-gold*.26),vec3(.49,.48,.53),night);
  gl_Position=projectionMatrix*viewMatrix*vec4(origin.xyz+p,1.);
 }`,
 fragmentShader:`
 uniform float night;
 varying vec3 col;
 varying float shade;
 void main(){

  gl_FragColor=vec4(shade>.5?vec3(.22,.20,.17)*(1.-night*.75):col,1.);
 }`})
 const mesh=new T.Mesh(g,mat)
 mesh.frustumCulled=false;mesh.visible=false
 return {mesh,data:data.array,commit(n){
  mesh.visible=n>0;g.instanceCount=n
  if(n){data.clearUpdateRanges();data.addUpdateRange(0,n*8);data.needsUpdate=true}
 }}
}
