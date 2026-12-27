import * as T from 'three'

// Share one box and one draw per tile. Distance removes the smaller details
// before the skyline, without requiring textures, lights or extra shadow maps.
export function addRooftops(parent,data){
 if(!data?.length)return
 const geo=new T.InstancedBufferGeometry(), box=new T.BoxGeometry()
 geo.setIndex(box.index)
 geo.setAttribute('position',box.attributes.position)
 geo.setAttribute('normal',box.attributes.normal)
 const records=new T.InstancedInterleavedBuffer(data,10)
 for(const [name,n,start] of [['centre',3,0],['axes',2,3],['extent',3,5],['modelKind',2,8]])
  geo.setAttribute(name,new T.InterleavedBufferAttribute(records,n,start))
 geo.instanceCount=data.length/10
 const mat=new T.ShaderMaterial({
  uniforms:parent.material.uniforms,
  vertexShader:`
  attribute vec3 centre,extent;
  attribute vec2 axes,modelKind;
  uniform vec3 solar;
  varying vec4 info;
  varying vec3 uvw;
  varying vec2 dimensions;
  void main(){
   vec4 eye=modelViewMatrix*vec4(centre,1.);
   float d=length(eye.xyz);
   if(d>950.){gl_Position=vec4(2.,2.,2.,1.);return;}
   mat2 frame=mat2(axes,vec2(-axes.y,axes.x));
   vec3 p=position*extent;
   p.xz=frame*p.xz;
   p.y=(p.y+.5*extent.y)*(1.-smoothstep(650.,950.,d));
   vec3 norm=normal;
   norm.xz=frame*norm.xz;
   info=vec4(modelKind,d,.64+.11*normal.y+.37*max(dot(norm,solar),0.));
   uvw=position+.5;
   dimensions=extent.xz;
   gl_Position=projectionMatrix*(eye+modelViewMatrix*vec4(p,0.));
  }`,
  fragmentShader:`
  varying vec4 info;
  varying vec3 uvw;
  varying vec2 dimensions;
  uniform vec3 mist;
  uniform float gold,night;
  void main(){
   float kind=info.x;
   float nearDetail=1.-smoothstep(125.,480.,info.z);
   vec3 col=mix(vec3(.49,.52,.55),vec3(.83,.81,.74),info.y);
   if(uvw.y>.999){
    if(kind>.5&&kind<1.5){
     vec2 panel=uvw.xz;
     panel.x=fract(panel.x*max(1.,floor(dimensions.x/dimensions.y+.5)));
     float r=length(panel-.5);
     float aa=clamp(fwidth(r),.015,.2);
     col*=.36+.64*smoothstep(.34-aa,.34+aa,r);
     if(r<.31)col+=nearDetail*vec3(.09)*step(.55,fract(r*12.));
    }else if(kind<.5){
     vec2 border=min(uvw.xz,1.-uvw.xz)*dimensions;
     col*=min(border.x,border.y)<.15?1.22:.87;
    }else if(kind<2.5)col*=.44;
   }else{
    float h=uvw.y;
    if(kind<2.5&&h>.16&&h<.83){
     float u=dot(uvw.xz,dimensions);
     if(fract(u*.8)>.09)col*=.57+nearDetail*.17*step(.5,fract(h*8.));
    }
    col*=.52+.48*smoothstep(.0,.42,h);
   }
   col*=info.w*mix(vec3(1.,1.-gold*.16,1.-gold*.28),vec3(.14,.19,.3),night);
   gl_FragColor=vec4(mix(col,mist,1.-exp(-pow(info.z*.00034,1.6))),1.);
  }`
 })
 const mesh=new T.Mesh(geo,mat)
 mesh.frustumCulled=false
 parent.add(mesh);return mesh
}
