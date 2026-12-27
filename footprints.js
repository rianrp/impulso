import {classifyRings} from '@mapbox/vector-tile'
import earcut from 'earcut'

// The first contour is the outside wall. Subsequent contours are interior
// courtyards, not separate structures.
export function buildings(feature,scale){
 if(feature.properties.hide_3d===true||feature.properties.hide_3d===1)return []
 return classifyRings(feature.loadGeometry()).filter(p=>p[0]?.length>=4).map(group=>
  group.filter(r=>r.length>=4).map(r=>r.slice(0,-1).map(p=>({x:p.x*scale,y:p.y*scale}))))
}
export function roof(outline,holes){
 const starts=[]
 const points=outline.slice()
 for(const ring of holes){starts.push(points.length);points.push(...ring)}
 return {points,indices:earcut(points.flatMap(p=>[p.x,p.y]),starts)}
}
export function rectangle(r){
 if(r.length!==4)return false
 return r.every((a,i)=>{
  const b=r[(i+1)%4],c=r[(i+2)%4],u=b.x-a.x,v=b.y-a.y,s=c.x-b.x,t=c.y-b.y
  return Math.abs(u*s+v*t)<.035*Math.hypot(u,v)*Math.hypot(s,t)
 })
}
export function inside(points,x,y){
 let hit=false
 for(let i=0,j=points.length-1;i<points.length;j=i++){
  const a=points[i],b=points[j]
  if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)hit=!hit
 }
 return hit
}
