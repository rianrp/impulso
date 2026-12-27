import * as T from 'three'
import tz from '@photostructure/tz-lookup'
import {getTimes,getPosition,getMoonPosition} from 'suncalc'
const rad=Math.PI/180
export const env={
 solar:{value:new T.Vector3()},lunar:{value:new T.Vector3()},night:{value:0},gold:{value:0},
 mist:{value:new T.Color()},clockT:{value:0}
}
function direction(target,{azimuth,altitude}){
 const a=azimuth*rad,h=altitude*rad
 target.set(Math.sin(a)*Math.cos(h),Math.sin(h),-Math.cos(a)*Math.cos(h))
}
const {solar,lunar,night,gold,mist,clockT}=env
export const periods=['Local','Manhã','Dia','Pôr do sol','Noite']
export function daylight(scene,renderer){
 const sun=new T.DirectionalLight(),hemi=new T.HemisphereLight(0xe2efff,0xffbb99)
 scene.add(sun,hemi,sun.target)
 sun.castShadow=true
 Object.assign(sun.shadow.camera,{near:5,far:2600,left:-370,right:370,top:370,bottom:-370})
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(1024,1024)
 sun.shadow.bias=-.00045;sun.shadow.normalBias=.7
 renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false
 let last=0,zone,fmt
 return (lat,lon,p,time,mode,force=false)=>{
  clockT.value=time
  if(!force&&performance.now()-last<500)return
  last=performance.now()
  const z=tz(lat,lon)
  if(zone!==z){
   zone=z
   try{fmt=new Intl.DateTimeFormat('pt-BR',{timeZone:zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'})}
   catch{fmt=new Intl.DateTimeFormat('pt-BR',{timeZone:'UTC',hour:'2-digit',minute:'2-digit'})}
  }
  let d=new Date()
  if(mode){
   const times=getTimes(d,lat,lon)
   d=new Date([d,+times.sunrise+1500000,+times.solarNoon,+times.sunset-900000,+times.solarNoon+32400000][mode])
   if(!Number.isFinite(+d)||d.getFullYear()<2000)d=new Date()
  }
  document.querySelector('#hour').textContent=fmt.format(d)
  document.querySelector('#period').textContent=periods[mode]
  const pos=getPosition(d,lat,lon)
  direction(solar.value,pos);direction(lunar.value,getMoonPosition(d,lat,lon))
  const n=night.value=1-T.MathUtils.smoothstep(pos.altitude,-9,3)
  const g=gold.value=(1-T.MathUtils.smoothstep(pos.altitude,1,23))*(1-n)
  mist.value.setRGB(.75,.855,.93).lerp(new T.Color().setRGB(1,.68,.46),g).lerp(new T.Color().setRGB(.063,.108,.185),n)
  scene.fog.color.copy(mist.value).convertSRGBToLinear()
  scene.fog.density=.000255+n*.000055
  sun.intensity=(2.22+g*.5)*(1-n);hemi.intensity=1.67-1.43*n
  hemi.color.set(0xcbe7ff).lerp(new T.Color(0x78a0ef),n)
  hemi.groundColor.set(0xffc798).lerp(new T.Color(0x6b6eaa),n)
  sun.color.set(0xfff1db).lerp(new T.Color(0xff9859),g)
  sun.position.copy(p).addScaledVector(solar.value,1300);sun.target.position.copy(p)
  renderer.shadowMap.needsUpdate=true

 }
}
export function sky(scene){
 const mat=new T.ShaderMaterial({uniforms:env,side:T.BackSide,depthWrite:false,
 vertexShader:`varying vec3 dir;
 void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`
 varying vec3 dir;
 uniform vec3 solar,lunar,mist; uniform float night,gold,clockT;
 float hash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
 float noise(vec2 p){
 vec2 a=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 return mix(mix(hash(a),hash(a+vec2(1,0)),u.x),mix(hash(a+vec2(0,1)),hash(a+1.),u.x),u.y);
 }
 void main(){
 vec3 d=normalize(dir);
 float h=max(d.y,0.);
 float sun=max(dot(d,solar),0.);
 vec3 zen=mix(vec3(.10,.43,.79),vec3(.21,.31,.55),gold);
 vec3 col=mix(mist,mix(zen,vec3(.008,.018,.064),night),1.-exp(-h*4.5));
 col+=vec3(.37,.17,.03)*pow(sun,10.)*(1.-night);
 if(h>.008){
 vec2 p=d.xz/(h+.035)*1.3+clockT*.004;
 vec2 stars=d.xz/(h+1.)*370.;
 float st=hash(floor(stars));
 col+=night*step(.994,st)*(1.-smoothstep(.04,.32,length(fract(stars)-.5)))*min(1.,h*5.);
 float moon=max(dot(d,lunar),0.);
 col+=night*vec3(.7,.82,.97)*(.21*pow(moon,206.)+smoothstep(.99978,.99986,moon));
 float f=noise(p)*.53+noise(p*2.4)*.25+noise(p*5.)*.13+noise(p*11.)*.06+noise(p*26.)*.03;
 vec3 cloud=mix(vec3(.66,.69,.78),vec3(1.,.96,.89),smoothstep(.5,.74,f));
 cloud*=mix(vec3(1.),vec3(1.,.76,.62),gold);
 col=mix(col,mix(cloud,vec3(.085,.12,.2),night),smoothstep(.50,.69,f)*smoothstep(.01,.17,h)*.85);
 }
 col+=(1.-night)*(vec3(.55,.35,.15)*pow(sun,120.)+vec3(1.,.97,.74)*smoothstep(.99945,.99962,sun));
 gl_FragColor=vec4(col,1.);
 }`})
 const dome=new T.Mesh(new T.SphereGeometry(12500,48,24),mat);dome.renderOrder=-10;scene.add(dome)
 return dome
}

// Billows occupy a layer of world space. Each sprite fades as the camera crosses it.
export function clouds(scene){
 const size=96,rgba=new Uint8Array(size*size*4)
 for(let i=0;i<size*size;i++){
  const x=(i%size)/48-1,y=Math.floor(i/size)/48-1
  const a=Math.max(0,1-x*x-y*y)
  rgba.set([245,247,255,Math.round(155*a*a*(.76+.24*Math.random()))],i*4)
 }
 const tex=new T.DataTexture(rgba,size,size);tex.magFilter=T.LinearFilter;tex.needsUpdate=true
 const sprites=[]
 let seed=52
 const rng=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 for(let i=0;i<14;i++){
  let x=rng()*7800,z=rng()*7800
  for(let j=0;j<7;j++){
   const sp=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false,fog:false}))
   sp.scale.set(620+rng()*630,310+rng()*460,1)
   sp.userData={x:x+rng()*700,z:z+rng()*460,h:1170+rng()*300}
   scene.add(sp);sprites.push(sp)
  }
 }
 return (p,t)=>{
  for(const sp of sprites){
   const {x,z,h}=sp.userData
   sp.position.set(p.x+T.MathUtils.euclideanModulo(x+t*6-p.x,7800)-3900,h,p.z+T.MathUtils.euclideanModulo(z-p.z,7800)-3900)
   const d=sp.position.distanceTo(p)
   sp.material.opacity=(1-T.MathUtils.smoothstep(d,2150,3800))*.69
   sp.material.color.setRGB(1,.985-gold.value*.27,1-gold.value*.51).multiplyScalar(1-night.value*.975)
  }
 }
}
