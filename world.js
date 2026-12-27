import {collisionGrid,covers} from './collision.js'
import {facadeShader} from './facades.js'
import {addRooftops} from './rooftopsView.js'
import {terraces} from './balconies.js'
import {inside} from './footprints.js'
import {lamps} from "./lamps.js"
import {lowRise} from './houses.js'
import {paris} from './paris.js'
import {addRio,surfaceHeight} from './rio.js'
import {env} from './sky.js'
import {ocean} from './ocean.js'
import {addCars} from './cars.js'
import * as T from 'three'
import TileWorker from './tiles.js?worker&inline'
const worker=new TileWorker()
const material=new T.ShaderMaterial({
 side:T.DoubleSide,uniforms:env,
 vertexShader:`
 attribute vec4 detail;
 attribute vec3 tint;
 attribute float variant;
 varying float finish;
 varying vec3 eyeLocal;
 varying vec3 paint;
 varying vec2 site;
 varying vec4 v;
 varying float dist;
 void main(){
 finish=variant;eyeLocal=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
 site=position.xz;paint=tint;
 v=detail/vec4(8.,8.,12000.,8000.);
 vec4 p=modelViewMatrix*vec4(position,1.);
 dist=length(p.xyz);
 gl_Position=projectionMatrix*p;
 }`,
 fragmentShader:facadeShader
})
import {neighborhood} from './streetsView.js'
const streets=neighborhood()
const balconies=terraces()
const tiles=new Map()
let ox,oy,unit,active=0,epoch=0
export function reset(lat,lon){
 for(let t of tiles.values())remove(t)
 streets.reset();balconies.mesh.visible=false;tiles.clear();epoch++;document.querySelector("#gsi").hidden=true
 ox=(lon+180)/360*16384;oy=(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)*8192
 unit=40075016.686*Math.cos(lat*Math.PI/180)/16384
}
export function coords(x,z){
 return [Math.atan(Math.sinh(Math.PI*(1-(oy+z/unit)/8192)))*180/Math.PI,((ox+x/unit)*360/16384%360+360)%360-180]
}
let structures=true
export function toggleBlocks(){
 structures=!structures
 for(const t of tiles.values())if(t.z===14&&t.mesh)t.mesh.visible=structures
 return structures
}
function linkPalette(t){
 const land=tiles.get([epoch,12,Math.floor(t.x/4),Math.floor(t.y/4)].join('/'))
 const u=t.mesh.material.uniforms
 u.aerial.value=land?.aerial||null
 u.region.value.set(((t.x%4)+4)%4/4,((t.y%4)+4)%4/4,land?.aerial ? .25/t.size : 0)
}
function remove(t){
 if(!t.mesh)return
 t.mesh.removeFromParent();t.mesh.geometry.dispose()
 if(t.map){t.mesh.material.map.dispose();t.mesh.material.dispose();t.map.close();t.mask.close();t.mesh.material.userData.water.dispose();t.photo?.close()}
 t.mesh.traverse(m=>{if(m!==t.mesh&&(m.isMesh||m.isPoints)){m.dispose?.();m.geometry.dispose();if(m.material!==t.mesh.material){m.material.map?.dispose();m.material.dispose()}}})
 if(!t.map)t.mesh.material.dispose()
 if(t.aerial){
  t.aerial.dispose();t.aerial=null
  for(const tile of tiles.values())if(tile.mesh&&tile.z===14)linkPalette(tile)
 }
 t.shade?.close()
}
worker.onmessage=({data:d})=>{
 let t=tiles.get(d.id)
 if(d.photo){
  if(!t?.mesh){d.photo.close();return}
  t.photo=d.photo
  t.aerial=new T.DataTexture(new Uint8Array(d.raw.buffer),512,512)
  t.aerial.magFilter=t.aerial.minFilter=T.LinearFilter;t.aerial.needsUpdate=true
  for(const tile of tiles.values())if(tile.mesh&&tile.z===14)linkPalette(tile)
  const texture=t.mesh.material.map
  texture.image=d.photo;texture.needsUpdate=true
  return
 }
 active--
 if(!t){d.map?.close();d.mask?.close();d.shade?.close();return}
 if(d.error){t.retry=performance.now()+4000;return}
 Object.assign(t,d)
 let g,m,N=Math.sqrt(d.heights.length)-1
 if(d.map){
  g=new T.PlaneGeometry(t.size,t.size,N,N).rotateX(-Math.PI/2).translate(t.size/2,0,t.size/2)
  for(let i=0;i<d.heights.length;i++)g.attributes.position.setY(i,d.heights[i])
  g.computeVertexNormals()
  let tex=new T.Texture(d.map);tex.colorSpace=T.SRGBColorSpace;tex.needsUpdate=true;tex.anisotropy=4
  for(let i=0;i<g.attributes.uv.count;i++)g.attributes.uv.setY(i,1-g.attributes.uv.getY(i))
  m=new T.MeshLambertMaterial({map:tex});ocean(m,d.mask)
 }else{
  t.nearby=collisionGrid(d.arrays[2],t.size)
  g=new T.BufferGeometry()
  m=material.clone()
  m.uniforms={...env,aerial:{value:null},region:{value:new T.Vector3()}}
 }
 t.mesh=d.map?new T.Mesh(g,m):Object.assign(new T.Group(),{geometry:g,material:m});t.mesh.position.set(t.left,0,t.top);if(t.scale)t.mesh.scale.set(t.scale,1,t.scale);t.scene.add(t.mesh)
 if(!d.map){
  linkPalette(t);t.mesh.visible=structures
  let start=0
  t.blocks=[]
  for(const end of d.arrays[11]){
   const chunk=new T.BufferGeometry()
   for(const [name,i,width] of [['position',0,3],['detail',1,4],['tint',5,3],['variant',8,1]]){
    chunk.setAttribute(name,new T.BufferAttribute(d.arrays[i].subarray(start*width,end*width),width,i>=5))
   }
   chunk.computeBoundingBox()
   const block=new T.Mesh(chunk,m)
   t.mesh.add(block);t.blocks.push(block);start=end
  }
 }
 if(d.japan)document.querySelector("#gsi").hidden=false
 t.mesh.receiveShadow=!!d.map
 addRio(t);paris(t)
 if(d.shade){
  const geom=new T.PlaneGeometry(t.size,t.size,N,N).rotateX(-Math.PI/2).translate(t.size/2,0,t.size/2)
  for(let i=0;i<d.heights.length;i++){
   geom.attributes.position.setY(i,d.heights[i]+.13)
   geom.attributes.uv.setY(i,1-geom.attributes.uv.getY(i))
  }
  const tex=new T.Texture(d.shade);tex.needsUpdate=true;tex.anisotropy=4;tex.colorSpace=T.SRGBColorSpace
  t.mesh.add(t.shadeMesh=new T.Mesh(geom,new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:0,polygonOffsetUnits:-1})))
 }
 if(d.arrays?.[9].length)t.equipment=addRooftops(t.mesh,d.arrays[9])
 if(d.arrays?.[4].length)t.blocks.push(lowRise(t.mesh,d.arrays[4]))
 if(d.arrays?.[3].length)t.trunks=foliage(t.mesh,d.arrays[3])
 if(d.museum){masp(t.mesh,d.museum);avenue(t)}
 if(d.roads?.length){addCars(t);lamps(t)}
}
export function stream(scene,p,yaw){
 streets.update(scene,tiles,p,structures)
 balconies.update(scene,tiles,p,structures)
 let queue=[]
 for(let z of [12,14]){
  let f=z===12?4:1,size=unit*f
  let u=(ox+p.x/unit)/f,v=(oy+p.z/unit)/f
  for(let x=Math.floor(u)-2;x<=Math.floor(u)+2;x++)for(let y=Math.floor(v)-2;y<=Math.floor(v)+2;y++){
   let dx=x+.5-u,dy=y+.5-v
   let dist=Math.hypot(dx,dy),ahead=dx*Math.sin(yaw)-dy*Math.cos(yaw)
   if(dist>(z===12?1.56:1.86)+ahead*.32||y<0||y>=2**z)continue
   let id=[epoch,z,x,y].join('/')
   let old=tiles.get(id)
   if(old&&!(old.retry<performance.now()))continue
   queue.push({id,x,y,z,size,left:(x*f-ox)*unit,top:(y*f-oy)*unit,priority:dist-ahead*.28+(z===12?-.12:0)})
  }
 }
 for(let [key,t] of tiles)if(Math.hypot(t.left+t.size/2-p.x,t.top+t.size/2-p.z)>t.size*(t.z===12?2.3:2.55)){
  remove(t);tiles.delete(key)
 }
 for(let t of queue.sort((a,b)=>a.priority-b.priority)){
  if(active>=6)break
  active++;worker.postMessage(t);tiles.set(t.id,{...t,scene})
 }
}
export function floorAt(p){
 let ground=0,roof=0,ready=false,land=false
 for(let t of tiles.values()){
  let x=(p.x-t.left)/(t.scale||1),z=(p.z-t.top)/(t.scale||1)
  if(!t.mesh||x<0||z<0||x>=t.size||z>=t.size)continue
  if(t.map){
   land=true
   ground=surfaceHeight(t.heights,x/t.size,z/t.size)
  }
  else{
   ready=true
   if(t.museum){
    const dx=x-t.museum[0],dz=z-t.museum[2],u=.725*dx+.689*dz,v=.725*dz-.689*dx
    if(u>-920&&u<302&&v>20&&v<52)continue
   }
   let b=t.arrays[2]
   const points=t.arrays[6],offsets=t.arrays[7]
   for(const i of t.nearby(x,z)){
    if(x<b[i]||z<b[i+1]||x>b[i+2]||z>b[i+3]||b[i+4]<=roof)continue
    if(covers(points,offsets[i/5],offsets[i/5+1],x,z)&&!t.courts[i]?.some(h=>inside(h,x,z)))roof=b[i+4]
   }
  }
 }
 return {ground,roof,ready:ready&&land}
}
export function radar(ctx,p,yaw){
 ctx.fillStyle='#34546a';ctx.fillRect(0,0,256,256);ctx.save()
 ctx.translate(128,128);ctx.rotate(-yaw);ctx.scale(.13,.13)
 for(let t of tiles.values())if(t.map)ctx.drawImage(t.map,t.left-p.x,t.top-p.z,t.size*(t.scale||1),t.size*(t.scale||1))
 ctx.restore()
}

// Keep the camera near the origin on long flights, preserving the loaded tiles.
export function recenter(p){
 const [lat]=coords(p.x,p.z)
 ox+=p.x/unit;oy+=p.z/unit
 unit=40075016.686*Math.cos(lat*Math.PI/180)/16384
 for(const t of tiles.values()){
  t.left=(t.x*2**(14-t.z)-ox)*unit
  t.top=(t.y*2**(14-t.z)-oy)*unit
  t.scale=unit*2**(14-t.z)/t.size
  if(t.mesh){
   t.mesh.position.set(t.left,0,t.top)
   t.mesh.scale.set(t.scale,1,t.scale)
  }
 }
 p.x=p.z=0
}

function masp(parent,center){
 const museum=new T.Group();museum.position.set(...center);museum.rotation.y=-.76;parent.add(museum)
 function block(col,x,y,z,w,h,d){
  const obj=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:col,roughness:.55}))
  obj.position.set(x,y,z);museum.add(obj)
 }
 block(0xb5ada3,0,-1,0,88,3,39)
 block(0x274154,0,15,0,73,13,27)
 for(const y of [8,15,22])block(0x918d86,0,y,0,74,1.25,28)
 for(const k of [-1,1]){
  for(let x=-35;x<=35;x+=3.5)block(0x112431,x,15,k*13.56,.18,13,.19)
  block(0xd72412,0,24,k*10,76,3.2,2.6)
  for(const j of [-1,1])block(0xd72412,j*37,10,k*10,3.4,28,3)
 }
}

function foliage(parent,points){
 const mesh=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshLambertMaterial(),points.length/4)
 const trunks=new T.InstancedMesh(new T.CylinderGeometry(.13,.22,1,5),new T.MeshLambertMaterial({color:0x584332}),points.length/4)
 const mat=new T.Matrix4(),color=new T.Color()
 for(let i=0;i<points.length;i+=4){
  const [x,y,z,r]=points.subarray(i,i+4)
  mat.makeScale(1,r*1.68,1);mat.setPosition(x,y-r*.45,z);trunks.setMatrixAt(i/4,mat)
  mat.makeScale(r,r*1.14,r);mat.setPosition(x,y+r*.38,z)
  mesh.setMatrixAt(i/4,mat)
  mesh.setColorAt(i/4,color.setHSL(.235+.084*(x%1),.28+.19*(z%1),.055+.1*(r%1)))
 }
 parent.add(mesh,trunks);return trunks
}

// The avenue runs parallel to the museum. Follow the sampled elevation along its crest.
function avenue(tile){
 const [cx,,cz]=tile.museum,angle=.76,c=Math.cos(angle),s=Math.sin(angle)
 function point(u,v){
  const x=cx+u*c-v*s,z=cz+u*s+v*c
  const a=x/tile.size*16,b=z/tile.size*16,i=Math.floor(a)+17*Math.floor(b)
  const h=tile.heights
  const r=a%1,q=b%1
  const y=r+q<=1?h[i]*(1-r-q)+h[i+1]*r+h[i+17]*q:h[i+18]*(r+q-1)+h[i+1]*(1-q)+h[i+17]*(1-r)
  return [x,y+.82,z]
 }
 const start=-920,end=302
 const texCanvas=document.createElement('canvas');texCanvas.width=256;texCanvas.height=512
 const g=texCanvas.getContext('2d')
 g.fillStyle='#46474b';g.fillRect(0,0,256,512)
 for(let i=0;i<10000;i++){
  g.fillStyle=i%2?'#ffffff0d':'#00000010'
  g.fillRect(Math.random()*256,Math.random()*512,1,3)
 }
 g.fillStyle='#b7afa0'
 for(let x of [0,113,245])g.fillRect(x,0,x===113?30:11,512)
 g.fillStyle='#aa3b2c';g.fillRect(117,0,22,512)
 g.fillStyle='#e8e3d5'
 for(let x of [35,61,87,168,194,220])for(let y=0;y<512;y+=64)g.fillRect(x,y,1.9,30)
 for(let x of [12,112,143,243])g.fillRect(x,0,1.6,512)
 const map=new T.CanvasTexture(texCanvas);map.colorSpace=T.SRGBColorSpace
 map.wrapT=T.RepeatWrapping;map.repeat.y=(end-start)/60;map.anisotropy=8
 const geometry=new T.PlaneGeometry(1,1,4,100)
 for(let j=0;j<=100;j++)for(let i=0;i<=4;i++){
  geometry.attributes.position.setXYZ(j*5+i,...point(start+j/100*(end-start),20+i*8))
 }
 geometry.computeVertexNormals()
 tile.mesh.add(new T.Mesh(geometry,new T.MeshLambertMaterial({map,side:T.DoubleSide})))
} 
export function traffic(time,p,night){
 streets.tick(time,p,structures)
 for(const tile of tiles.values()){
  tile.animate?.(time,p,night);if(tile.tower)tile.tower.emissive.setRGB(.85*night,.36*night,.045*night)
  if(tile.mesh&&!tile.map){
   const dist=Math.max(Math.abs(p.x-tile.left-tile.size/2),Math.abs(p.z-tile.top-tile.size/2))-tile.size/2
   for(const block of tile.blocks)block.castShadow=!block.geometry.isInstancedBufferGeometry&&night<.92&&dist<550
   if(tile.equipment)tile.equipment.visible=dist<960
   if(tile.trunks)tile.trunks.visible=dist<680
  }
  if(tile.lamps)tile.lamps.visible=night>.02
  if(tile.shadeMesh)tile.shadeMesh.material.color.setRGB(1-.77*night,1-.84*night,1-.9*night)
 }
}

// Street-level views expose a narrow horizontal band. A box rejects more
// off-screen buildings than the default sphere. Keep nearby shadow casters.
const frustum=new T.Frustum(),clip=new T.Matrix4(),bounds=new T.Box3()
export function cullBlocks(camera){
 if(!structures)return
 frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
 for(const t of tiles.values())if(t.blocks){
  for(const block of t.blocks){
   bounds.copy(block.geometry.boundingBox)
   if(t.scale){bounds.min.x*=t.scale;bounds.min.z*=t.scale;bounds.max.x*=t.scale;bounds.max.z*=t.scale}
   bounds.translate(t.mesh.position)
   block.visible=frustum.intersectsBox(bounds)||block.castShadow&&bounds.distanceToPoint(camera.position)<500
  }
 }
}
