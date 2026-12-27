import * as T from 'three'

const { sin,cos,PI }=Math
const smooth=T.MathUtils.smoothstep
const tau=PI*2

// One short, locally synthesized double impulse with a low-frequency tail.
function boom(ctx,mix){
 const duration=1.08, buffer=ctx.createBuffer(1,Math.ceil(duration*ctx.sampleRate),ctx.sampleRate)
 const data=buffer.getChannelData(0)
 let low=0
 for(let i=0;i<data.length;i++){
  const t=i/ctx.sampleRate
  low+=.17*(Math.random()*2-1-low)
  for(const offset of [0,.096]){
   const u=t-offset
   if(u<0)continue
   const pulse=sin(tau*(41*u+1.5*(1-Math.exp(-u*37))))
   data[i]+=(offset?.5:1)*Math.min(1,u*750)*(.31*pulse*Math.exp(-u*6)+low*Math.exp(-u*4.7)+.135*(Math.random()-.5)*Math.exp(-u*46))
  }
 }
 const node=ctx.createBufferSource()
 node.buffer=buffer
 node.connect(ctx.destination);if(mix)node.connect(mix);node.onended=()=>node.disconnect();node.start()
 return node
}

// A tapered, translucent sheet of vapor with a variable-radius leading edge.
function shock(scene){
 const plume=new T.Group()
 scene.add(plume)
 const geometry=new T.CylinderGeometry(.06,1,1,72,18,1)
 const material=new T.ShaderMaterial({
  side:T.DoubleSide,transparent:true,depthWrite:false,
  uniforms:{elapsed:{value:0},strength:{value:0}},
  vertexShader:`
   varying vec2 st;
   uniform float elapsed;
   void main(){
    st=uv;
    float a=uv.x*6.283185;
    vec3 p=position;
    p.xz*=1.+.038*sin(a*17.+elapsed*9.)+.024*sin(a*29.+uv.y*8.-elapsed*12.);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`
   varying vec2 st;
   uniform float elapsed;
   uniform float strength;
   void main(){
    float a=st.x*6.283185;
    float f=.68+.13*sin(31.*a+st.y*7.-elapsed*11.)+.13*sin(15.*a+st.y*3.+elapsed*4.)+.06*sin(9.*a);
    float mist=pow(1.-st.y,1.65)*smoothstep(0.,.22,st.y);
    float alpha=f*mist+exp(-400.*(st.y-.18)*(st.y-.18))*.4;
    gl_FragColor=vec4(.81,.94,1.,strength*alpha);
   }`
 })
 const cone=new T.Mesh(geometry,material)
 cone.position.y=-.28
 plume.add(cone)
 const ring=new T.Mesh(new T.TorusGeometry(1,.011,5,96),new T.MeshBasicMaterial({color:0xe4f6ff,transparent:true,depthWrite:false}))
 ring.rotation.x=PI/2
 plume.add(ring)
 return (t,age,v,root)=>{
  const strength=smooth(v,270,337)*(1-smooth(v,357,415))
  plume.visible=strength>.002||age<.85
  if(!plume.visible)return
  plume.quaternion.copy(root.quaternion);plume.position.copy(root.position)
  const r=.69+strength*.29+.046*sin(t*25)
  cone.scale.set(r,2.02,r)
  material.uniforms.elapsed.value=t
  material.uniforms.strength.value=.64*strength+.27*(1-smooth(age,.05,.52))
  ring.visible=age<.85
  if(ring.visible){
   ring.position.y=-.69-age*3
   ring.scale.setScalar(.7+age*7.8)
   ring.material.opacity=.86*(1-smooth(age,.02,.63))
  }
 }
}

export function cinematic(scene){
 const vapor=shock(scene)
 let last=0,view=0,angle=0,modeStart=0,alt=0,zoom=1,focus=0
 let armed=true,sonic=-10,noise=null
 function reset(){
  last=0;view=0;angle=0;modeStart=0;alt=0;zoom=1;focus=0
  armed=true;sonic=-10
  if(noise){noise.stop();noise=null}
 }
 function update(t,bank,v,pitch,root,options={}){
  const {rig,camera,yaw=0,mode=0,firstPerson=false,sound,muted=true}=options
  const dt=Math.min(.1,Math.max(0,t-last))
  last=t
  if(v<300)armed=true
  if(armed&&v>=343){
   armed=false;sonic=t
   if(sound&&!muted)noise=boom(sound,options.mix)
  }
  if(noise&&muted){noise.stop();noise=null}
  const age=t-sonic
  vapor(t,age,v,root)
  if(!rig||!camera)return
  const kick=Math.exp(-Math.max(0,age)*6)
  camera.rotation.z+=kick*.021*sin(t*68)
  camera.fov+=kick*6
  camera.updateProjectionMatrix()
  const current=firstPerson?0:mode
  if(current!==view){view=current;modeStart=t}
  const desired=[0,PI,PI*.5,.29+(t-modeStart)*.52,-.62-.23*sin(t*.37)][current]||0
  const damping=1-Math.exp(-dt*6.5)
  // Use the shortest arc to avoid a full spin when leaving orbit.
  angle+=Math.atan2(sin(desired-angle),cos(desired-angle))*damping
  const top=[0,-.14,-.16,-.15+.16*sin(t*.75),.28+.13*sin(t*.43)][current]||0
  alt+=(top-alt)*damping
  zoom+=(([1,.92,1.08,1.04,1.86][current]||1)-zoom)*damping
  focus+=((current?1:0)-focus)*damping
  rig.distance=5.35*zoom
  if(firstPerson||(!view&&focus<.001))return
  const horizon=T.MathUtils.clamp(pitch*.79*cos(angle)-.28-alt,-1.51,1.51)
  camera.rotation.set(horizon,angle-yaw,-bank*(.17-.125*focus)+kick*.02*sin(t*77),'YXZ')
 }
 return {update,reset,get sideView(){return Math.abs(sin(angle))}}
}
