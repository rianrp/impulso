import {drivable,extractRoads} from '../src/roads.js'
import {corcovado} from '../src/terrain.js'
import {paris} from '../src/paris.js'
import * as T from 'three'
import assert from 'node:assert/strict'
for(const key of ['pedestrian','footway','cycleway','path','steps','sidewalk','track','bridleway']){
 assert(!drivable({class:key}))
 assert(!drivable({class:'minor',subclass:key}))
}
assert(!drivable({class:'primary',access:'private'}))
assert(drivable({class:'primary'}))
const x=Math.floor(corcovado[0]*4),y=Math.floor(corcovado[1]*4)
const cx=(corcovado[0]*4-x)*2200,cz=(corcovado[1]*4-y)*2200
function layer(offset){
 return {length:1,extent:2200,feature:()=>({type:2,properties:{class:'primary'},loadGeometry:()=>[[{x:cx-500,y:cz+offset},{x:cx+500,y:cz+offset}]]})}
}
assert(!extractRoads(layer(0),x,y,2200,null).length)
assert(extractRoads(layer(500),x,y,2200,null).length>0)
const tile={z:14,x:8296,y:5636,mesh:new T.Group(),size:1610,heights:new Float32Array(289),arrays:[0,0,[]]}
paris(tile)
const bounds=new T.Box3().setFromObject(tile.mesh)
assert(Math.abs(bounds.max.y-330)<.1)
console.log('Trajetos, bloqueio do Corcovado e altura da Torre Eiffel verificados.')
import {buildings,roof,rectangle,inside} from '../src/footprints.js'
const outside=[{x:0,y:0},{x:10,y:0},{x:10,y:10},{x:0,y:10},{x:0,y:0}]
const hole=[{x:2,y:2},{x:2,y:8},{x:8,y:8},{x:8,y:2},{x:2,y:2}]
const feature={properties:{},loadGeometry:()=>[outside,hole]}
const groups=buildings(feature,1)
assert.equal(groups.length,1)
assert(inside(groups[0][1],5,5))
assert(rectangle(groups[0][0]))
assert(!rectangle([{x:0,y:0},{x:10,y:0},{x:4,y:5},{x:0,y:5}]))
const {points,indices}=roof(groups[0][0],groups[0].slice(1))
let area=0
for(let i=0;i<indices.length;i+=3){
 const [a,b,c]=indices.slice(i,i+3).map(k=>points[k])
 area+=Math.abs((b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x))/2
}
assert.equal(area,64)
feature.properties.hide_3d=true;assert(!buildings(feature,1).length)
console.log('Pátios, plantas irregulares e exclusões 3D verificados.')
import {design,pigment} from '../src/architecture.js'
const parcel=[{x:0,y:0},{x:12,y:0},{x:12,y:8},{x:0,y:8}]
const house=design(parcel,[],7,1)
assert.equal(house.small,true)
assert.deepEqual(design(parcel.map(p=>({x:p.x+801,y:p.y-900})),[],7,1),house)
assert.equal(design(parcel,[],7,4).industrial,true)
assert.notEqual(design(parcel,[],35,1).style,design(parcel,[],35,2).style)
assert.equal(pigment('#ace'),0xaaccee)
assert.equal(pigment('#ffaa53'),0xffaa53)
assert.equal(pigment(undefined),0)
console.log('Uso do solo, cor e independência de coordenadas verificados.')
import {collisionGrid,covers} from '../src/collision.js'
const nearby=collisionGrid([0,0,20,20,45, 100,100,130,130,15],160)
assert.deepEqual(nearby(6,7),[0])
assert.deepEqual(nearby(109,112),[5])
const rotated=[0,10,10,0,20,10,10,20]
assert(!covers(rotated,0,8,2,2))
assert(covers(rotated,0,8,11,12))
const ell=[0,0,20,0,20,5,5,5,5,20,0,20]
assert(!covers(ell,0,12,15,15))
assert(covers(ell,0,12,2,15))
console.log('Colisões em esquinas diagonais e imóveis em L verificadas.')
import {addCrown,crownFor} from '../src/skyline.js'
import {packBlocks} from '../src/blocks.js'
import {rooftop} from '../src/rooftop.js'
import {finishFor,balconySpan} from '../src/architecture.js'
const square=[{x:0,y:0},{x:30,y:0},{x:30,y:30},{x:0,y:30}]
for(const [seed,expected] of [[.25,'drum'],[.69,'step'],[.92,'spire']]){
 const cap=crownFor(square,[],180,false,seed)
 assert.equal(cap.profile,expected)
 const vertices=[]
 const top=addCrown(square,180,cap,.12,(p,h)=>vertices.push([p,h]))
 assert.equal(vertices.length%3,0)
 assert(vertices.every(([p,h])=>h<=180&&h>=180-cap.rise&&p.x>=0&&p.x<=30&&p.y>=0&&p.y<=30))
 if(expected==='drum'){
  assert(top.length>=16)
  for(const p of top)assert(Math.abs(Math.hypot(p.x-15,p.y-15)-cap.radius*.88*.78)<.001)
 }
 if(expected==='spire')assert.equal(top,null)
}
assert.equal(crownFor(square,[hole],135,true,.9),null)
const mechanical=[]
rooftop(square,[],100,80,.32,false,.45,mechanical)
assert(mechanical.length>0&&mechanical.length%10===0)
for(let i=0;i<mechanical.length;i+=10)assert(mechanical[i+6]<=1.25)
const bays=[]
balconySpan(square[0],square[1],0,35,.4,false,bays)
assert.equal(bays.length,9)
assert(bays[0]-bays[5]/2>=0&&bays[0]+bays[5]/2<=30)
assert.equal(finishFor(125,10,20),finishFor(125,500,230))
const fixture=packBlocks([2,4,0,5,4,0,5,6,0],[0,0,1,3.95,3,0,1,3.95,3,2,1,3.95],[0,0,0,0,0xaa00ff,1],10)
assert.deepEqual([...fixture.ends],[3])
assert.equal(fixture.uv[3],31600)
assert.equal(fixture.tint[2],255)
assert.equal(fixture.seed[0],255)
console.log('Cúpulas, pontas, recuos, sacadas, equipamentos e malhas verificados.')
const roundTower=Array.from({length:16},(_,i)=>({x:45+12*Math.cos(i*Math.PI/8),y:45+12*Math.sin(i*Math.PI/8)}))
for(const shape of [square,roundTower])for(let i=0;i<256;i++){
 const profile=crownFor(shape,[],185,false,i/255)
 if(!profile)continue
 let count=0
 const tip=addCrown(shape,185,profile,.28,(p,y,u,normal,style)=>{
  count++
  for(const value of [p.x,p.y,y,u,normal,style])assert(Number.isFinite(value))
 })
 assert.equal(count%3,0)
 if(tip)for(const p of tip)assert(inside(shape,p.x,p.y))
}
console.log('256 acabamentos em torres quadradas e circulares sem coordenadas inválidas.')

import {network,stopsFor,advance,signalPhase} from '../src/junctions.js'
{
 const net=network(200)
 const path=[{x:0,y:100},{x:100,y:100},{x:200,y:100}]
 net.add(path,1,10,{})
 net.add(path.map(({x,y})=>({x:y,y:x})),1,8,{})
 net.add(path,1,10,{brunnel:'bridge'})
 net.frontage([{x:20,y:110},{x:40,y:110},{x:40,y:126},{x:20,y:126}],0,12,3,.5,false)
 const [roads,cross,shop]=net.pack()
 assert.equal(roads.length,44)
 assert.equal(cross.length,32)
 assert.equal(shop.length,9)
 assert.equal(shop[7],1)
 assert.equal(shop[8],5)
 const route={points:[0,100,0,100,100,100,200,100,200],dir:1,length:200,count:2,speed:10,phase:.36}
 route.stops=stopsFor(route,cross)
 assert.equal(route.stops.length,1)
 const [line,phase]=route.stops[0]
 assert(line<90&&line>80)
 for(let j=0;j<100;j++)advance(route,14-phase+j*.05,.05)
 assert(Math.abs(route.motion[0]-line)<.001)
 advance(route,24-phase,.1)
 assert(route.motion[0]>line)
 assert.equal(signalPhase(24-phase,phase),0)
 assert.equal(stopsFor({...route,dir:-1},cross).length,1)
 console.log('Cruzamento, loja, fase do sinal e frenagem verificados.')
}

import {sampleWalk} from '../src/walkers.js'
import {signalPeriod} from '../src/junctions.js'
{
 const q={},r={x:0,z:0,dx:1,dz:0,phase:0,type:'cross',lane:.4}
 for(const w of [6,8,10,13,29])for(const side of [-1,1])for(const seed of [0,.35,.99]){
  const av=w===29,period=signalPeriod(av)
  Object.assign(r,{av,w,side,seed})
  let prev=null,crossed=0
  for(let i=0;i<=period*100;i++){
   const t=i/50
   sampleWalk(r,t,q)
   assert(Object.values(q).every(Number.isFinite))
   if(Math.abs(q.z)<w/2){
    assert(signalPhase(t,0,av)>11)
    assert(Math.abs(q.x)<1.8)
   }
   if(prev){
    assert(Math.hypot(q.x-prev.x,q.z-prev.z)<.04)
    if(Math.sign(prev.z)!==Math.sign(q.z)&&q.z!==0)crossed++
   }
   prev={...q}
  }
  assert.equal(crossed,2)
 }
 Object.assign(r,{type:'shop',d:6,v:1.6,h:.265})
 let stopped=false,moving=false
 for(let i=0;i<500;i++){
  sampleWalk(r,i/20,q)
  if(!q.walk&&q.z< -1.2&&q.z> -1.3&&Math.cos(q.yaw)>.99)stopped=true
  if(q.walk>.9&&Math.abs(Math.sin(q.yaw))>.95)moving=true
 }
 assert(stopped&&moving)
 console.log('Pedestres atravessam no vermelho, liberam a faixa e param de frente para a vitrine.')
}
{
 const route={phase:.54,length:200,count:2,speed:11,avenue:true,stops:[[100,0]]}
 advance(route,26,.1)
 assert.equal(route.motion[0],100)
 advance(route,34,.1)
 assert(route.motion[0]>100)
 console.log('Carros aguardam ao carregar uma avenida durante a travessia.')
}
