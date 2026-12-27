import {network,stopsFor} from './junctions.js'
import {paintRoad} from './streets.js'
import {crownFor,addCrown} from './skyline.js'
import {packBlocks} from './blocks.js'
import {rooftop} from './rooftop.js'
import {zones,design,pigment,finishFor,balconySpan} from './architecture.js'
import {VectorTile} from '@mapbox/vector-tile'
import Pbf from 'pbf'
import {buildings,roof,rectangle} from './footprints.js'

import {terrain,corcovado} from './terrain.js'
import {extractRoads,drivable,leftHandTraffic} from './roads.js'
let source
async function get(url){
 const r=await fetch(url,{signal:AbortSignal.timeout(12000)})
 if(!r.ok)throw Error(r.status)
 return r
}
async function tile({x,y,z,id,size}){
 const n=2**z
 const lon=((x%n+n)%n+.5)*360/n-180,lat=Math.atan(Math.sinh(Math.PI*(1-2*(y+.5)/n)))*180/Math.PI
 const japan=(lon>129&&lon<146&&lat>30&&lat<45.7&&lon>129+(lat-34)*.88&&lon<141.5+(lat-36)*1.35&&!(lon<131&&lat>34))
 source??=get('https://tiles.openfreemap.org/planet').then(r=>r.json()).then(j=>j.tiles[0])
 const url=(await source).replace('{z}',z).replace('{x}',(x%n+n)%n).replace('{y}',y)
 let [data,height]=await Promise.all([get(url).then(r=>r.arrayBuffer()),terrain(x,y,z)])
 let layers=new VectorTile(new Pbf(new Uint8Array(data))).layers
 function each(key,cb){
  let l=layers[key]
  if(l)for(let i=0;i<l.length;i++)cb(l.feature(i),l.extent)
 }
 if(z===12){
  // Fetch the 2016 CC BY mosaic at screen scale without blocking the vector layer.
  const imagery=Promise.all([0,1,2,3].map(async i=>{
   const col=((x*2+i%2)%8192+8192)%8192,row=y*2+(i>>1)
   try{
    if(japan){
     try{
      const aerial=await get('https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/13/'+col+'/'+row+'.jpg')
      return await createImageBitmap(await aerial.blob())
     }catch{}
    }
    const r=await get('https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/13/'+row+'/'+col+'.jpg')
    return await createImageBitmap(await r.blob())
   }catch{return null}
  }))
  let R=1024,c=new OffscreenCanvas(R,R),g=c.getContext('2d')
  g.fillStyle='#96aa83';g.fillRect(0,0,R,R)
  function paint(key,color,width){
   each(key,(f,e)=>{
    if(key==='transportation'&&!drivable(f.properties))return
    const k=f.properties.class,col=typeof color==='function'?color(k):color
    if(!col)return
    g.beginPath()
    for(let ring of f.loadGeometry())ring.forEach(({x,y},i)=>g[i?'lineTo':'moveTo'](x*R/e,y*R/e))
    if(width){g.lineWidth=width(k)*R/size;g.strokeStyle=col;g.stroke()}
    else{g.fillStyle=col;g.fill('evenodd')}
   })
  }
  paint('landuse',k=>['residential','commercial','industrial','retail'].includes(k)?'#b5aaa0':null)
  paint('landcover',k=>k==='wood'?'#537c64':'#80a06b')
  paint('park','#6b9366')
  paint('water','#287e99')
  paint('waterway','#358aa1',()=>12)
  let road=k=>['motorway','trunk','primary'].includes(k)?24:['secondary','tertiary'].includes(k)?16:8
  paint('transportation','#847e7d',k=>road(k)+4)
  paint('transportation',k=>road(k)>16?'#ffe1ac':'#e3d4bd',road)
  const heights=height.grid
  let map=c.transferToImageBitmap()
  g.fillStyle='#000';g.fillRect(0,0,R,R)
  paint('water','#fff')
  const mask=c.transferToImageBitmap()
  g.drawImage(map,0,0)
  postMessage({id,map,heights,mask,japan},[map,mask,heights.buffer])
  const images=await imagery
  if(!images.some(Boolean))return
  
  images.forEach((image,i)=>{
   if(!image)return
   g.drawImage(image,i%2*R/2,(i>>1)*R/2,R/2,R/2);image.close()
  })
  const rawCanvas=new OffscreenCanvas(512,512)
  rawCanvas.getContext('2d').drawImage(c,0,0,512,512)
  const raw=rawCanvas.getContext('2d').getImageData(0,0,512,512).data
  g.globalAlpha=.5
  paint('water','#16536a')
  g.globalAlpha=.62
  paint('transportation','#35383a',k=>road(k)+4)
  g.globalAlpha=.62
  paint('transportation',k=>road(k)>16?'#87817a':'#676768',road)
  const photo=c.transferToImageBitmap()
  postMessage({id,photo,raw},[photo,raw.buffer]);return
 }
 const pos=[],attr=[],boxes=[],courts={},points=[],offsets=[]
 const district=new OffscreenCanvas(256,256).getContext('2d')
 each('landuse',(f,e)=>{
  const code=zones.indexOf(f.properties.class)
  if(code<=0||f.type!==3)return
  district.beginPath()
  for(const r of f.loadGeometry())r.forEach(({x,y},i)=>district[i?'lineTo':'moveTo'](256*x/e,256*y/e))
  district.fillStyle='rgb('+code*30+',0,0)'
  district.fill('evenodd')
 })
 const land=district.getImageData(0,0,256,256).data,runs=[]
 const sp=x===6068&&y===9295
 let museum=null
 const trees=[],homes=[],roofs=[],spans=[]
 const lanes=new OffscreenCanvas(512,512).getContext('2d')
 lanes.scale(512/size,512/size);lanes.lineCap='round';lanes.lineJoin='round'
 const onAvenue=(a,b)=>{
  if(!sp)return false
  const dx=a-1430,dz=b-1959,u=.725*dx+.689*dz,v=.725*dz-.689*dx
  return u>-920&&u<306&&v>16&&v<56
 }
 let houses=0
 let seed=(x*31+y*79)>>>0
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const shadow=new OffscreenCanvas(1024,1024),pen=shadow.getContext('2d')
 pen.scale(1024/size,1024/size)
 function tree(px,py,r){
  if(Math.hypot((x+px/size-corcovado[0]*4)*size,(y+py/size-corcovado[1]*4)*size)<45||onAvenue(px,py)||trees.length>=76000||px<0||py<0||px>=size||py>=size)return
  trees.push(px,height(px/size,py/size)+r*1.24,py,r)
  
 }
 each('landcover',(f,e)=>{
  if(f.properties.subclass!=='park'&&!['wood','forest','scrub'].includes(f.properties.class))return
  for(const ring of f.loadGeometry()){
   if(ring.length<4||trees.length>=48000)continue
   let minX=size,maxX=0,minY=size,maxY=0
   const path=new Path2D()
   for(let {x,y} of ring){
    const a=x*size/e,b=y*size/e
    path.lineTo(a,b);minX=Math.min(minX,a);maxX=Math.max(maxX,a);minY=Math.min(minY,b);maxY=Math.max(maxY,b)
   }
   path.closePath();pen.fillStyle='rgba(55,90,43,.62)';pen.fill(path)
   const forest=f.properties.class==='wood'||f.properties.class==='forest'
   let spacing=Math.max(forest?7:13,Math.sqrt((maxX-minX)*(maxY-minY)/(forest?14500:2400)))
   for(let a=minX;a<maxX;a+=spacing)for(let b=minY;b<maxY;b+=spacing){
    const tx=a+spacing*random(),ty=b+spacing*random()
    if(pen.isPointInPath(path,tx*1024/size,ty*1024/size)&&(forest||random()<.62))tree(tx,ty,forest?4+random()*4.6:2.6+random()*3)
   }
  }
 })
 // Additional forest on the steep, wooded slopes beneath the summit.
 if(Math.abs(x+.5-corcovado[0]*4)<.76&&Math.abs(y+.5-corcovado[1]*4)<.76){
  const sx=(corcovado[0]*4-x)*size,sy=(corcovado[1]*4-y)*size
  for(let i=0;i<11500;i++){
   const a=sx+random()*730-365,b=sy+random()*610-305
   const d=Math.hypot(a-sx,b-sy)
   if(d>48&&d<350&&height(a/size,b/size)>245)tree(a,b,4+random()*5)
  }
 }
 const street=network(size,leftHandTraffic(x,y))
 pen.lineJoin='round';pen.lineCap='round'
 each('transportation',(f,e)=>{
  const k=f.properties.class
  if(f.type!==2||!drivable(f.properties))return
  const width=k==='minor'?6:k==='tertiary'?8:k==='secondary'?10:13
  for(let ring of f.loadGeometry()){
   street.add(ring,size/e,width,f.properties)
   const path=new Path2D()
   for(let i=0;i<ring.length;i++){
    let a=ring[i].x*size/e,b=ring[i].y*size/e
    path.lineTo(a,b)
    if(width>=10&&i){
     let dx=a-ring[i-1].x*size/e,dy=b-ring[i-1].y*size/e,len=Math.hypot(dx,dy)
     for(let d=7;d<len;d+=15){
      let sign=random()<.5?-1:1
      if(random()<.76)tree(a-(d*dx+sign*dy*(width/2+4))/len,b-(d*dy-sign*dx*(width/2+4))/len,2.1+random()*2)
     }
    }
   }
   lanes.lineWidth=width+3;lanes.stroke(path)
   paintRoad(pen,path,width,f.properties)
  }
 })
 pen.fillStyle='rgba(12,19,36,.23)' 
 function vertex(p,h,u,shade,style){pos.push(p.x,h,p.y);attr.push(shade===2?p.x:u,shade===2?p.y:h-baseLevel,shade,style)}
 let baseLevel=0
 each('building',(f,e)=>{
  let high=+f.properties.render_height||7,low=+f.properties.render_min_height||0
  for(const [ring,...holes] of buildings(f,size/e)){
   const box=!holes.length&&rectangle(ring)
   let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity
   for(let p of ring){x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);y0=Math.min(y0,p.y);y1=Math.max(y1,p.y)}
   let cx=(x0+x1)/2,cy=(y0+y1)/2
   if(cx<0||cx>=size||cy<0||cy>=size||x1-x0<2||y1-y0<2)continue
   if(x===8296&&y===5636&&Math.hypot(cx-.425244444445*size,cy-.446529242616*size)<94)continue
   if(Math.hypot((x+cx/size-corcovado[0]*4)*size,(y+cy/size-corcovado[1]*4)*size)<55)continue
   let base=height(cx/size,cy/size),top=base+high,bottom=base+(low||-5)
   const zone=Math.round(land[4*(Math.floor(cx*256/size)+256*Math.floor(cy*256/size))]/30)
   const {small,classic,style,industrial}=design(ring,holes,high,zone)
   const finish=finishFor(f.id,(x+cx/size)*4096,(y+cy/size)*4096)
   const pigmentRGB=pigment(f.properties.colour)
   runs.push(pos.length,pigmentRGB,finish)
   if(low<4&&trees.length){
    lanes.beginPath()
    for(const r of [ring,...holes])r.forEach(({x,y},i)=>lanes[i?'lineTo':'moveTo'](x,y))
    lanes.fill('evenodd')
   }
   baseLevel=base
   if(sp&&Math.abs(cx/size-((180-46.655964)*16384/360-x))<.005&&Math.abs(cy/size-(8192*(1+Math.asinh(Math.tan(23.5615*Math.PI/180))/Math.PI)-y))<.005){
    museum=[cx,base,cy];offsets.push(points.length);boxes.push(x0,y0,x1,y1,base+25);continue
   }
   if(!low&&(!industrial||zone===2||zone===3))street.frontage(ring,base,high,zone,finish,small)
   if(high>4&&high<62){
    pen.beginPath()
    for(let i=0;i<ring.length;i++){
     const a=ring[i],b=ring[(i+1)%ring.length]
     if((b.y-a.y)*.84+(b.x-a.x)*.54>0)continue
     pen.moveTo(a.x,a.y);pen.lineTo(b.x,b.y);pen.lineTo(b.x-high*1.16,b.y+high*.74);pen.lineTo(a.x-high*1.16,a.y+high*.74);pen.closePath()
    }
    pen.fill()
   }
   if(!low&&holes.length)courts[boxes.length]=holes
   if(!low){
    offsets.push(points.length)
    for(const pt of ring)points.push(pt.x,pt.y)
    boxes.push(x0,y0,x1,y1,top)
   }
   if(box&&small&&high>7&&houses<2700&&low===0&&x1-x0<27&&y1-y0<27&&x1-x0>3&&y1-y0>3){
    houses++
    // A compact gabled house aligned to the longest edge of the measured footprint.
    const len=ring.map((a,i)=>Math.hypot(a.x-ring[(i+1)%ring.length].x,a.y-ring[(i+1)%ring.length].y))
    const k=len.indexOf(Math.max(...len)),a=ring[k],b=ring[(k+1)%ring.length]
    const co=(b.x-a.x)/len[k],si=(b.y-a.y)/len[k]
    let u=0,v=0
    for(const p of ring){
     u=Math.max(u,Math.abs((p.x-cx)*co+(p.y-cy)*si))
     v=Math.max(v,Math.abs((p.y-cy)*co-(p.x-cx)*si))
    }
    const pt=(i,j)=>({x:cx+i*co-j*si,y:cy+i*si+j*co})
    const wall=base+Math.max(3,high-1.6),peak=wall+Math.min(2.8,v*.53)
    u*=.92;v*=.92
    const pts=[pt(-u,-v),pt(u,-v),pt(u,v),pt(-u,v)]
    for(let i=0;i<4;i++){
     let a=pts[i],b=pts[(i+1)%4],s=Math.atan2(a.x-b.x,b.y-a.y)/Math.PI
     for(let j of [0,1,2,2,1,3])vertex(j%2?b:a,j<2?bottom:wall,j%2?(i%2?2*v:2*u):0,s,1+style)
     if(i%2){vertex(a,wall,0,s,1+style);vertex(b,wall,2*v,s,1+style);vertex(pt(i===1?u:-u,0),peak,v,s,1+style)}
    }
    for(let side of [-1,1]){
     const pts=[pt(-u-.38,(v+.34)*side),pt(u+.38,(v+.34)*side),pt(-u-.38,0),pt(u+.38,0)]
     for(let j of [0,1,2,2,1,3])vertex(pts[j],j<2?wall-.12:peak,j%2?2*u:0,2,1+style)
    }
    continue
   }
   if(box&&small&&high<=7&&low===0&&!pigmentRGB){
    // Store one local frame per low building and reuse the same geometry on the GPU.
    let dx=1,dy=0,longest=0
    for(let i=0;i<ring.length;i++){
     const a=ring[i],b=ring[(i+1)%ring.length],l=Math.hypot(b.x-a.x,b.y-a.y)
     if(l>longest){longest=l;dx=(b.x-a.x)/l;dy=(b.y-a.y)/l}
    }
    let u0=Infinity,v0=Infinity,u1=-Infinity,v1=-Infinity
    for(const a of ring){
     const u=a.x*dx+a.y*dy,v=-a.x*dy+a.y*dx
     u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v)
    }
    const u=(u0+u1)/2,v=(v0+v1)/2
    homes.push(u*dx-v*dy,base,u*dy+v*dx,dx,dy,(u1-u0)*.94,(v1-v0)*.94,high,style,finish)
    continue
   }
   const family=classic?2+style:small?1+style:industrial?3.95:style
   const cap=industrial?null:crownFor(ring,holes,high,classic,finish,low)
   const crown=cap?.rise||0
   if(!small&&!crown)rooftop(ring,holes,top,high,style,industrial,finish,roofs)
   const balconies=!low&&(classic||family<1&&Math.floor(family*6)===4)
   const eave=top-crown
   for(let i=0;i<ring.length;i++){
    let a=ring[i],b=ring[(i+1)%ring.length],dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy)||1
    if(balconies)balconySpan(a,b,base,high-crown,finish,classic,spans)
    let s=Math.atan2(-dx,dy)/Math.PI
    for(let j of [0,1,2,2,1,3]){
     vertex(j%2?b:a,j<2?bottom:eave,j%2?l:0,s,family)
    }
   }
   for(const hole of holes){
    for(let i=0;i<hole.length;i++){
     const a=hole[i],b=hole[(i+1)%hole.length],dx=b.x-a.x,dy=b.y-a.y
     for(const j of [0,1,2,2,1,3])vertex(j%2?b:a,j<2?bottom:top,j%2?Math.hypot(dx,dy):0,Math.atan2(-dx,dy)/Math.PI,family)
    }
   }
   const inset=cap?addCrown(ring,top,cap,style,vertex):ring
   if(!inset)continue
   const mesh=roof(inset,holes)
   for(const i of mesh.indices)vertex(mesh.points[i],top,0,2,family)
  }
 })
 const asphalt=lanes.getImageData(0,0,512,512).data
 let used=0
 for(let i=0;i<trees.length;i+=4){
  const a=trees[i],b=trees[i+2]
  if(asphalt[4*(Math.floor(a*512/size)+512*Math.floor(b*512/size))+3]>0)continue
  for(let j=0;j<4;j++)trees[used++]=trees[i+j]
 }
 trees.length=used
 const {pts,uv,tint,seed:finishes,ends}=packBlocks(pos,attr,runs,size)
 offsets.push(points.length)
 const arrays=[pts,uv,new Float32Array(boxes),new Float32Array(trees),new Float32Array(homes),tint,new Float32Array(points),new Uint32Array(offsets),finishes,new Float32Array(roofs),new Float32Array(spans),ends,...street.pack(museum)]
 const shade=shadow.transferToImageBitmap()
 const heights=height.grid
 const roads=extractRoads(layers.transportation,x,y,size,museum)
 for(const r of roads)r.stops=stopsFor(r,arrays[13])
 postMessage({id,arrays,shade,heights,museum,roads,japan,courts},[shade,heights.buffer,...arrays.map(a=>a.buffer)])
}
onmessage=({data})=>tile(data).catch(e=>{console.error(data.id,String(e));source=null;postMessage({id:data.id,error:true})})
