// Roads follow the same OpenMapTiles paths and widths as the drawn pavement.
// Coordinates in a tile are east (+x), south (+z). Oneway paths keep their order.
import {corcovado} from './terrain.js'
export function drivable(p){
  return Object.hasOwn(classes,p.class)&&p.brunnel!=='tunnel'&&!(p.layer<0)
    &&!['no','private','destination','customers','restricted',0].includes(p.access)
    &&!['footway','steps','pedestrian','cycleway','path','track','sidewalk','service','bridleway','living_street'].includes(p.subclass)
    &&p.motor_vehicle!=='no'&&p.motorcar!=='no'&&p.vehicle!=='no'&&p.construction==null
}
const classes = {
  motorway: [23, 60, 2.65], trunk: [18, 62, 2.65], primary: [13, 59, 2.45],
  secondary: [11, 81, 2.1], tertiary: [9, 105, 1.8], minor: [7, 190, 1.3],
}

export function leftHandTraffic(x,y) {
  const lon=((x+.5)/16384*360%360+360)%360-180
  const lat=Math.atan(Math.sinh(Math.PI*(1-(y+.5)/8192)))*180/Math.PI
  // Geographic approximations for popular destinations. One-way streets
  // always use the vector data rather than this regional default.
  return (lon>=129 && lon<146.1 && lat>=30 && lat<45.7 && (lat<34 || lon>132.1))
    || (lon>=122.8 && lon<131.5 && lat>=24 && lat<30)
    || (lon>=-11 && lon<2 && lat>50 && lat<59)
    || (lon>=112 && lon<180 && lat>-48 && lat<-10)
    || (lon>70 && lon<89 && lat>6 && lat<32)
    || (lon>99 && lon<105 && lat>1 && lat<19)
}

// Compact cumulative distances let the render thread interpolate motion
// around curves without re-reading the vector geometry or measuring lengths.
export function extractRoads(layer,x,y,size,museum) {
  const routes=[]
  const side=leftHandTraffic(x,y)?-1:1
  let seed=((x*1597334677)^y)>>>0
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  function add(points,speed,density,offset,dir,priority,avenue=false) {
    const length=points[points.length-1]
    const count=Math.max(1,Math.round(length/density))
    routes.push({points,length,count,speed,offset,dir,avenue,
      phase:random(),color:Math.floor(random()*32),rank:priority+random()})
  }
  if(museum) {
    const [cx,,cz]=museum,c=Math.cos(.76),s=Math.sin(.76)
    for(const dir of [-1,1])for(let lane=0;lane<4;lane++){
      const v=36+dir*(3.4+lane*3.2)
      const points=new Float32Array([
        cx-920*c-v*s,cz-920*s+v*c,0,
        cx+302*c-v*s,cz+302*s+v*c,1222
      ])
      add(points,13.3-lane*1.5,60+lane*9,0,dir,12,true)
    }
  }
  for(let i=0;i<(layer?.length||0);i++){
    const f=layer.feature(i),p=f.properties,style=classes[p.class]
    if(f.type!==2||!drivable(p))continue
    const [speed,density,offset]=style,scale=size/layer.extent
    const oneWay=p.oneway===1||p.oneway===-1||p.oneway==='yes'
    for(const line of f.loadGeometry()){
      if(line.length<2)continue
      // Exclude entire motor routes crossing the summit pedestrian precinct.
      let blocked=false
      const cx=(corcovado[0]*4-x)*size,cy=(corcovado[1]*4-y)*size
      if(cx>-400&&cx<size+400&&cy>-400&&cy<size+400){
       for(let j=1;j<line.length;j++){
        const a=line[j-1],b=line[j],dx=(b.x-a.x)*scale,dy=(b.y-a.y)*scale
        const u=cx-a.x*scale,v=cy-a.y*scale
        const k=Math.min(1,Math.max(0,(u*dx+v*dy)/(dx*dx+dy*dy||1)))
        if(Math.hypot(u-dx*k,v-dy*k)<340){blocked=true;break}
       }
      }
      if(blocked)continue
      let points=[],total=0
      for(const vertex of line){
        const a=vertex.x*scale,b=vertex.y*scale,n=points.length
        if(n){
          const step=Math.hypot(a-points[n-3],b-points[n-2])
          if(step<.25)continue
          total+=step
        }
        points.push(a,b,total)
      }
      if(total<45||total<density*random())continue
      const path=Float32Array.from(points)
      const priority=Math.min(2,total/600)*.55+offset*.28
      if(oneWay)add(path,speed,density,0,p.oneway===-1?-1:1,priority)
      else{
        add(path,speed,density,offset*side,1,priority)
        add(path,speed,density,offset*side,-1,priority)
      }
    }
  }
  routes.sort((a,b)=>b.rank-a.rank)
  // Avoid spending update time on an unbounded number of tiny streets.
  return routes.slice(0,370)
}
