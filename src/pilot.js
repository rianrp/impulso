import * as T from 'three'
import {cinematic} from './cinematic.js'
const {sin,cos,PI}=Math
const smooth=T.MathUtils.smoothstep
export function pilot(scene){
 const suit=0x101f38,plate=0x284569,trim=0xffac35,boot=0x081529
 const mats=new Map(),sphere=new T.SphereGeometry(1,18,12)
 function joint(parent,x,y,z){
  const b=new T.Group();parent.add(b);b.position.set(x,y,z);return b
 }
 function mesh(parent,geometry,color){
  if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({
   color,emissive:color,emissiveIntensity:.23,roughness:color===trim?.28:.49,metalness:color===trim?.52:.2
  }))
  const a=new T.Mesh(geometry,mats.get(color));parent.add(a);return a
 }
 function part(parent,color,x,y,z,w,h,d){
  const a=mesh(parent,sphere,color);a.position.set(x,y,z);a.scale.set(w,h,d);return a
 }
 // Elliptical cross-sections create a continuous silhouette at shoulders and joints.
 function profile(parent,color,rings){
  const points=[],indices=[],steps=20
  for(let j=0;j<rings.length;j++){
   const [y,w,d,z=0]=rings[j]
   for(let i=0;i<steps;i++){
    const a=i*2*PI/steps
    points.push(w*sin(a),y,z+d*cos(a))
    if(!j)continue
    const u=(j-1)*steps+i,v=(j-1)*steps+(i+1)%steps
    indices.push(u,v,u+steps,v,v+steps,u+steps)
   }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setIndex(indices);geo.computeVertexNormals()
  return mesh(parent,geo,color)
 }
 const root=joint(scene,0,0,0),spin=joint(root,0,0,0),body=joint(spin,0,0,0)
 const director=cinematic(scene)
 part(spin,suit,0,-.043,0,.195,.163,.14)
 profile(body,suit,[[0,.179,.13],[.12,.166,.12],[.28,.228,.14],[.42,.293,.166],[.49,.262,.134],[.55,.11,.104],[.57,.084,.089]])
 profile(body,trim,[[.007,.19,.14],[.026,.195,.144],[.05,.187,.14]])
 for(let i=0;i<3;i++)part(body,plate,0,.084+i*.06,-.083,.142+i*.013,.043,.056)
 part(body,suit,0,.548,0,.092,.113,.095)
 const head=joint(body,0,.553,0)
 profile(head,boot,[[0,.075,.085,-.03],[.043,.101,.115,-.024],[.142,.134,.145],[.223,.132,.135],[.297,.07,.09]])
 part(head,trim,0,.16,-.045,.137,.061,.131)
 part(head,0x152335,0,.16,-.055,.137,.043,.134)
 part(head,plate,0,.221,.013,.14,.122,.146)
 part(head,trim,0,.222,.01,.014,.124,.149)
 part(head,0xffd67d,0,.172,-.074,.123,.008,.118)
 const limbs=[-1,1].map(s=>{
  part(head,trim,s*.133,.155,.004,.011,.045,.043)
  part(head,boot,s*.139,.155,.004,.01,.033,.031)
  part(body,plate,s*.12,.392,-.1,.14,.103,.077).rotation.z=.17*s
  part(body,trim,s*.091,.366,-.168,.019,.132,.023).rotation.z=-s*.88
  part(body,trim,s*.115,.413,-.162,.011,.098,.019).rotation.z=-s*.94
  const arm=joint(body,s*.268,.434,0),elbow=joint(arm,0,-.328,0),hand=joint(elbow,0,-.31,0)
  part(arm,plate,0,-.026,0,.119,.133,.13)
  part(arm,trim,0,-.089,0,.111,.042,.116)
  profile(arm,suit,[[-.339,.071,.066],[-.285,.074,.078],[-.18,.091,.101],[-.09,.087,.086],[-.04,.082,.078]])
  part(elbow,boot,0,-.018,0,.076,.087,.081)
  profile(elbow,plate,[[-.27,.06,.061],[-.22,.067,.072],[-.113,.084,.086],[-.049,.079,.079],[0,.069,.073]])
  profile(elbow,trim,[[-.288,.064,.066],[-.26,.066,.067],[-.248,.065,.066]])
  part(hand,boot,0,-.055,0,.063,.095,.073)
  part(hand,suit,-s*.046,-.048,-.039,.036,.06,.036)
  for(let j=0;j<4;j++)part(hand,suit,s*.016,-.122,(j-1.5)*.029,.039,.036,.02)
  const leg=joint(spin,s*.104,-.081,0),knee=joint(leg,0,-.446,0),foot=joint(knee,0,-.414,0)
  profile(leg,suit,[[-.449,.076,.078],[-.362,.086,.091],[-.231,.111,.117,-.012],[-.13,.117,.119],[-.025,.105,.119],[.047,.091,.104]])
  part(leg,plate,s*.093,-.19,.001,.024,.139,.06)
  part(knee,plate,0,0,-.009,.084,.101,.096)
  profile(knee,boot,[[-.43,.059,.064],[-.356,.058,.068],[-.21,.081,.093,.014],[-.128,.085,.09,.014],[-.02,.073,.075]])
  profile(knee,trim,[[-.14,.087,.095,.014],[-.107,.088,.094,.013]])
  part(foot,plate,0,-.05,-.052,.073,.082,.151)
  part(foot,boot,0,-.108,-.062,.074,.032,.158)
  part(foot,trim,0,-.067,.058,.065,.047,.033)
  return {s,arm,elbow,hand,leg,knee,foot}
 })
 const cloth=new T.PlaneGeometry(1,1,32,44)
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=1024
 const c=canvas.getContext('2d')
 let gradient=c.createLinearGradient(0,0,0,1024)
 gradient.addColorStop(0,'#a80e0b');gradient.addColorStop(.52,'#fc4115');gradient.addColorStop(1,'#990908')
 c.fillStyle=gradient;c.fillRect(0,0,512,1024)
 c.fillStyle='#ffbf48';for(let x of [10,22,486,498])c.fillRect(x,0,4,1024)
 for(let s of [-1,1]){
  c.save();c.translate(256,280);c.scale(s,1);c.beginPath();c.moveTo(0,140);c.lineTo(162,-104);c.lineTo(65,-38);c.lineTo(0,71);c.fill();c.restore()
 }
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace
 const cape=new T.Mesh(cloth,new T.MeshStandardMaterial({map:tex,emissiveMap:tex,emissive:0xffffff,emissiveIntensity:.28,side:T.DoubleSide,roughness:.78}))
 cape.frustumCulled=false;spin.add(cape)
 const points=cloth.attributes.position,pin=new T.Vector3()
 let last=0,started=-5,axis=0,dir=1,bend=0,phase=0
 function move(type,direction){
  if(last-started<1.08)return
  axis=type;dir=direction;started=last
 }
 function pose(t,bank,turbo,v,pitch,launch,options={}){
  const dt=Math.max(0,Math.min(t-last,.1))
  last=t
  const fly=smooth(v,1,30),hover=1-fly
  const thrust=Math.exp(-(((launch-.6)/.22)**2))
  const coil=Math.exp(-(((launch-.28)/.17)**2))
  const beat=sin(t*2.1),switchSide=Math.tanh(3*sin(t*.76+.5))
  const a=smooth(t-started,0,1.08),tuck=sin(a*PI),flip=axis===2?tuck:0
  spin.rotation.set(axis===2?-2*PI*a:0,axis===1?dir*2*PI*a:0,0)
  const lean=pitch*fly
  const dive=smooth(-pitch,.45,1.42)*fly
  root.rotation.set(-.07-1.45*fly+lean-.21*thrust-.18*coil,-bank*.22,-bank*.95,'YZX')
  root.position.set(bank*.14,.035*beat+.056*hover*sin(t*2.8)-.13*coil+.12*thrust,-.4*thrust)
  body.rotation.set(-.22*coil+.1*fly+.04*beat-.56*flip,.19*switchSide*fly*(1-turbo)+bank*.21,bank*.11)
  head.rotation.set(1.08*fly+.067*beat+.09*pitch-.81*flip,-.43*bank+.12*sin(t*1.3),-.12*bank)
  for(let {s,arm,elbow,hand,leg,knee,foot} of limbs){
   const lead=(1+s*switchSide)*.5,inside=Math.max(0,s*bank)
   const reach=fly*(lead*(1-turbo)+turbo)*(1-Math.abs(bank)*.86)*(1-.86*tuck)*(1-.7*dive)
   const spread=Math.abs(bank)*fly*(1-tuck)
   // Move from trailing to forward with a lateral sweep, clear of the torso.
   const sweep=sin(reach*PI)
   arm.rotation.set(-.15-.42*coil+3.13*reach+.12*beat*s+.24*spread+.37*flip,
     s*(-.19+.31*reach),s*(.42+.06*beat+.35*hover+.84*spread+.26*inside-.52*reach+.46*sweep+.24*dive),'ZXY')
   elbow.rotation.set(.29+.5*coil+.38*fly*(1-reach)+.08*sin(3*t+s)-.18*reach+.72*flip,0,-s*.085)
   hand.rotation.z=s*.11
   const bent=(s===1?.8:.13)*hover+(1-lead)*.41*fly*(1-turbo)+.34*inside+.43*coil+1.67*flip
   leg.rotation.set(bent+.1*s*sin(t*2.5)-.12*fly,0,s*(.12+.19*inside+.04*beat))
   knee.rotation.x=-.17-bent*1.12-.08*s*cos(t*2.5)
   foot.rotation.x=-.32-.92*fly+.08*s*beat
  }
  bend=T.MathUtils.damp(bend,bank,4.5,dt)
  phase+=dt*(4.4+fly*2.2+v*.013)
  for(let i=0;i<=32;i++){
   const u=i/16-1
   pin.set(u*.255,.478,.145+.044*(1-u*u)).applyQuaternion(body.quaternion)
   for(let j=0;j<=44;j++){
    const r=j/44,wave=phase-r*10
    const lift=1-smooth(r,0,.45)
    points.setXYZ(j*33+i,
     u*(.255+r*.22)+(pin.x-u*.255)*lift+r*r*(-.5*fly-.38*bend+.115*sin(wave*.46)+.21*dir*tuck),
     .478+(pin.y-.478)*lift-r*(1.62+.16*turbo)+.048*r*sin(u*7+wave),
     pin.z*lift+(.21+.035*(1-u*u))*(1-lift)+.29*r+.12*r*sin(wave+u*1.5)+(.016+r*.04)*sin(10*u+5*r-phase*.47)+.14*bend*u*r+.18*thrust*r+.3*r*flip)
   }
  }
  points.needsUpdate=true;cloth.computeVertexNormals()
  director.update(t,bank,v,pitch,root,options)
 }
 pose.roll=bank=>move(1,bank<-.05?-1:1)
 pose.flip=()=>move(2,1)
 pose.reset=()=>{started=-5;axis=0;bend=0;phase=0;director.reset()}
 return pose
}
