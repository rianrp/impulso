import './style.css'
import * as T from 'three'
import {cullBlocks,toggleBlocks,traffic,recenter,reset,coords,stream,floorAt,radar} from './world.js'
import {pilot} from './pilot.js'
import {sky,clouds,daylight,env,periods} from './sky.js'
import {capture} from './recorder.js'
const $=s=>document.querySelector(s)
const cities=[
 ['São Paulo',-23.56385,-46.65398,314,127],
 ['Nova York',40.741,-73.988,27,278],
 ['Rio de Janeiro',-22.95216,-43.20856,262,383],
 ['Copacabana',-22.982,-43.1906,39,240],
 ['Paris',48.85378,2.30012,309,165],
 ['Paulista · rua',-23.561669,-46.656159,314,2.12],
 ['Montmartre',48.8834,2.3409,18,80],
 ['Tóquio',35.6535,139.742,20,185],
 ['Quioto',35.0005,135.779,305,86],
 ['Dubai',25.19,55.265,39,460],
 ['Londres',51.504,-.087,11,245],
 ['São Francisco',37.787,-122.406,43,268],
 ['Vitrines · SP',-23.560852,-46.65734,258,1.89],
 ['Travessia · SP',-23.561466,-46.656392,314,2.45]
]
const renderer=new T.WebGLRenderer({canvas:$('#view'),antialias:true})
renderer.autoClear=false
const scene=new T.Scene(),hero=new T.Group(),camera=new T.PerspectiveCamera(68,1,.25,15000),rig={distance:5.35}
const dome=sky(scene)
scene.fog=new T.FogExp2(0xe6cdb7,.00032)
const lighting=daylight(scene,renderer),billows=clouds(scene)

scene.add(hero)
hero.scale.setScalar(.91)
const offset=new T.Vector3()
let chase=1,hover=false
$('#view').addEventListener('wheel',e=>{
 e.preventDefault()
 chase=T.MathUtils.clamp(chase*Math.exp(e.deltaY*.0015),.54,4)
},{passive:false})
let pose=pilot(hero)
const wind=$('#wind'),ctx=wind.getContext('2d'),map=$('#map').getContext('2d')
function resize(){
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.45,Math.sqrt(2450000/(innerWidth*innerHeight))));renderer.setSize(innerWidth,innerHeight)
 wind.width=innerWidth;wind.height=innerHeight
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
}
onresize=resize;resize()
let p=new T.Vector3(),yaw,speed,pitch,bank,boost,started,loaded,paused=false,time=0,firstPerson=false,launch=0
let dialog=$('#places'),keys=new Set(),drag=null
const rad=Math.PI/180
let mode=0,period=0,slow=false,notice='',until=0,rioStart=false
function notify(text){notice=text;until=performance.now()+2400;update=0}
const record=capture(notify)
const local=new T.Group()
scene.add(local)
function compareTerrain(){
 const visible=toggleBlocks()
 $('#mapMode').textContent=visible?'Mapa 3D':'Terreno'
 $('#mapMode').setAttribute('aria-pressed',String(visible))
 notify(visible?'Construções e vegetação':'Terreno · N para voltar')
}
$('#mapMode').onclick=compareTerrain
function light(){
 period=(period+1)%periods.length
 lighting(...coords(p.x,p.z),p,time,period,true)
 notify('Luz · '+periods[period])
}
$('#light').onclick=light
function travel([name,lat,lon,angle,alt]){
 mode=0;pose.reset();hover=alt<4;chase=hover?(alt<2?.86:1.6):1;firstPerson=false;rioStart=lat===-22.95216&&lon===-43.20856;until=0
 reset(lat,lon);p.set(0,alt,0);yaw=angle*rad;pitch=boost=bank=0;speed=launch=0
 started=performance.now();loaded=paused=false;$('#city').textContent=name
 lighting(lat,lon,p,time,period,true)
 $('#results').replaceChildren()
 dialog.close();stream(local,p,yaw)
}
for(let city of cities){
 let b=document.createElement('button');b.textContent=city[0];b.onclick=()=>travel(city);$('section').append(b)
}
let queryId=0
$('#search').onsubmit=async e=>{
 e.preventDefault()
 const target=$('#results'),q=$('#search input').value.trim(),id=++queryId
 target.textContent='Buscando…'
 try{
  const r=await fetch('https://photon.komoot.io/api/?limit=5&q='+encodeURIComponent(q),{signal:AbortSignal.timeout(10000)})
  if(!r.ok)throw Error()
  const {features}=await r.json()
  if(id!==queryId||!dialog.open)return
  target.textContent=''
  for(const {geometry,properties:a} of features){
   const [lon,lat]=geometry.coordinates
   if(Math.abs(lat)>85)continue
   let name=a.name||a.street||a.city||a.country
   const b=document.createElement('button')
   b.textContent=[...new Set([name,a.housenumber,a.city,a.state,a.country].filter(Boolean))].join(' · ')
   b.onclick=()=>travel([name,lat,lon,0,250])
   target.append(b)
  }
  if(!target.children.length)target.textContent='Nenhum resultado. Tente incluir a cidade.'
 }catch{if(id===queryId)target.textContent='Busca indisponível. Use os destinos ou coordenadas.'}
}
$('#coord').onsubmit=e=>{
 e.preventDefault()
 travel(['Personalizado',...Array.from(document.querySelectorAll('#coord input'),el=>Number(el.value)),0,350])
}
$('#location').onclick=()=>{
 let [lat,lon]=coords(p.x,p.z)
 document.querySelectorAll('#coord input').forEach((el,i)=>el.value=[lat,lon][i].toFixed(5))
 keys.clear();dialog.showModal()
}
$('#close').onclick=()=>dialog.close()
$('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()
let sound,gain,filter,muted=true
$('#audio').onclick=()=>{
 if(!sound){
  sound=new AudioContext()
  let buffer=sound.createBuffer(1,sound.sampleRate*3,sound.sampleRate)
  let channel=buffer.getChannelData(0)
  for(let i=0;i<channel.length;i++)channel[i]=Math.random()*2-1
  let noise=sound.createBufferSource();noise.buffer=buffer;noise.loop=true
  filter=sound.createBiquadFilter();gain=sound.createGain()
  noise.connect(filter).connect(gain).connect(sound.destination);noise.start()
 }
 muted=!muted;sound.resume()
 $('#waves').setAttribute('d',muted?'m16 10 5 5m0-5-5 5':'M16 9q3 3 0 6m3-9q6 6 0 12')
}
onkeydown=e=>{
 if(dialog.open||e.ctrlKey||e.metaKey||e.altKey)return
 if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault()
 if(e.repeat)return
 keys.add(e.code)
 if(e.code==='KeyB'){hover=!hover;notify(hover?'Pairando · B para retomar':'Voo livre')}
 if(e.code==='KeyW'||e.code.startsWith('Shift'))hover=false
 if(e.code==='KeyV'){firstPerson=!firstPerson;notify(firstPerson?'Primeira pessoa':'Terceira pessoa')}
 if(e.code==='KeyT')light()
 if(e.code==='KeyN')compareTerrain()
 if(e.code==='KeyG'){
  const before=record.mix
  record.toggle(sound)
  if(!before&&record.mix)gain.connect(record.mix)
 }
 if(e.code==='KeyR')pose.roll(bank)
 if(e.code==='KeyX')pose.flip()
 if(e.code==='KeyC'){mode=(mode+1)%5;firstPerson=false;notify(['Perseguição','Frontal','Lateral','Órbita','Drone'][mode])}
 if(e.code==='KeyL'){slow=!slow;notify(slow?'Câmera lenta · 0,25×':'Velocidade normal')}
 if(e.code==='KeyH')$('#hud').hidden=!$('#hud').hidden
 if(e.code==='KeyM')$('#audio').click()
 if(e.code==='KeyF')$('#full').click()
 if(e.code==='Space')paused=!paused
 if(e.code==='Escape')$('#hud').hidden=false
}
onkeyup=e=>keys.delete(e.code)
onblur=()=>{keys.clear();drag=null}
for(let b of document.querySelectorAll('[data-key]')){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.key)}
 b.onlostpointercapture=()=>keys.delete(b.dataset.key)
}
$('#view').onpointerdown=e=>{e.target.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,dx:0,dy:0}}
$('#view').onpointermove=e=>{if(drag){drag.dx=(e.clientX-drag.x)/130;drag.dy=(drag.y-e.clientY)/110}}
$('#view').onlostpointercapture=()=>drag=null
for(let i=-90;i<=450;i+=5){
 let mark=document.createElement('i');mark.style.left=i*3+'px';$('#ticks').append(mark)
 if(!(i%45)){
  mark.style.height='9px'
  let b=document.createElement('b');b.textContent=['N','NE','L','SE','S','SO','O','NO'][(i/45+8)%8];b.style.left=mark.style.left;$('#ticks').append(b)
 }
}
const streaks=Array.from({length:100},()=>[Math.random()*6.28,Math.random(),Math.random()])
function lines(){
 ctx.clearRect(0,0,innerWidth,innerHeight)
 if(mode&&!firstPerson)return
 let w=innerWidth/2,h=innerHeight/2
 for(let [a,r,s] of streaks){
  let t=(r+time*(.45+boost*1.7))%1
  let x=w*Math.cos(a),y=h*Math.sin(a),l=.46+t*.97
  ctx.strokeStyle='rgba(255,255,255,'+(Math.sin(t*Math.PI)*(.08*speed/135+.29*boost)*s)+')'
  ctx.beginPath();ctx.moveTo(w+x*l,h+y*l);l+=.043+boost*.21;ctx.lineTo(w+x*l,h+y*l);ctx.stroke()
 }
}
const clamp=T.MathUtils.clamp,damp=T.MathUtils.damp,key=k=>Number(keys.has(k))
let last=performance.now(),update=0,altitude=0
function frame(now){
 let dt=Math.min(.06,(now-last)/1000);last=now
 let {ground,roof,ready}=floorAt(p)
 if(!loaded&&ready){loaded=true;p.y=rioStart?767:p.y+ground;lighting(...coords(p.x,p.z),p,time,period,true)}
 let stop=paused||dialog.open||!loaded
 if(stop)dt=0;else if(slow)dt*=.25
 time+=dt
 launch=(hover||key("KeyS"))&&speed<2?0:launch+dt
 let turn=clamp(key('KeyD')+key('ArrowRight')-key('KeyA')-key('ArrowLeft')+(drag?.dx||0),-1,1)
 let rise=clamp(key('ArrowUp')+key('KeyE')-key('ArrowDown')-key('KeyQ')+(drag?.dy||0),-1,1)
 bank=damp(bank,turn,4,dt);yaw+=bank*dt*1.22
 pitch=damp(pitch,rise*(hover?.18:1.51),3.6,dt)
 boost=damp(boost,key('ShiftLeft')||key('ShiftRight'),4,dt)
 speed=damp(speed,hover||key('KeyS')||launch<.32?0:32+key('KeyW')*50+boost*368,launch<1?5:2.1,dt)
 let step=dt*speed*Math.cos(pitch)
 p.x+=Math.sin(yaw)*step;p.z-=Math.cos(yaw)*step
 const [lat]=coords(p.x,p.z)
 if(Math.abs(lat)>85.04){yaw=Math.PI-yaw;p.z-=Math.cos(yaw)*step*2}
 if(Math.hypot(p.x,p.z)>30000){
  recenter(p)
 }
 if(loaded){
  const next=floorAt(p)
  if(next.ready){ground=next.ground;roof=next.roof}
  p.y=clamp(p.y+(hover?rise*6:Math.sin(pitch)*Math.max(speed,24))*dt,Math.max(ground+1.4,roof+1.32),ground+5000)
 }
 altitude=loaded?Math.max(0,p.y-ground):p.y
 camera.position.copy(p);if(!loaded)camera.position.y+=ground;dome.position.copy(camera.position)
 camera.rotation.set(pitch*.79-(altitude<8?.115:.23),-yaw,-bank*.17,'YXZ')
 camera.fov=66+boost*22+speed*.019;camera.updateProjectionMatrix()
 traffic(time,p,env.night.value)
 lighting(...coords(p.x,p.z),p,time,period)
 billows(camera.position,time)
 pose(time,bank,boost,speed,pitch,launch,{rig,camera,yaw,mode,firstPerson,sound,mix:record.mix,muted:muted||stop})
 // Hero, vehicles and scenery share one view matrix, projection and depth buffer.
 hero.visible=!firstPerson&&loaded
 hero.position.copy(p)
 hero.rotation.y=-yaw
 if(hero.visible){
  const distance=chase*rig.distance+boost*1.7
  offset.set(0,mode===0?.132:.06,1).applyQuaternion(camera.quaternion).multiplyScalar(distance)
  camera.position.copy(p).add(offset)
  const obstruction=floorAt(camera.position)
  if(obstruction.ready){
   const min=Math.max(obstruction.ground,obstruction.roof)+.65
   if(camera.position.y<min){
    camera.position.y=min
    camera.lookAt(p.x,p.y+.35,p.z)
   }
  }
  dome.position.copy(camera.position)
 }
 if(now>update){
  stream(local,p,yaw);radar(map,p,yaw);update=now+125
  $('#status').textContent=!loaded?(now-started>9000?'Aguardando o mapa • tentando reconectar…':'Carregando o cenário…'):paused?'Voo pausado • Espaço para voltar':now<until?notice:speed>=343?'MACH '+(speed/343).toFixed(2):hover?'Pairando · B para retomar':''
  $('#speed').textContent=Math.round(speed*3.6);$('#speed').style.fontSize=speed>277?'clamp(38px,5vw,59px)':'';$('#alt').textContent=Math.round(altitude)
  $('.track i').style.width=speed/450*100+'%'
  document.querySelectorAll('kbd').forEach((k,i)=>k.classList.toggle('active',keys.has(['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ShiftLeft','KeyH'][i])))
 }
 $('#ticks').style.transform='translateX('+(-((yaw/rad%360+360)%360)*3)+'px)'
 if(sound){
  gain.gain.setTargetAtTime(muted||stop?0:.09+speed*.00077,sound.currentTime,.15)
  filter.frequency.value=340+speed*5+Math.sin(time*2)*70
 }
 camera.updateMatrixWorld();cullBlocks(camera);renderer.clear();renderer.render(scene,camera);lines();record.frame(now,renderer.domElement,wind)
 requestAnimationFrame(frame)
}
const preset=new URLSearchParams(location.search).get('voo')
const routes=new Map([['copacabana',3],['paris',4],['travessia',13],['rio',2],['vitrines',12],['tokyo',7]])
if(routes.has(preset))period=preset==='copacabana'?3:2
travel(cities[routes.get(preset)??4]);requestAnimationFrame(frame)
