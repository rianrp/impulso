import * as T from 'three'
import {surfaceHeight} from './terrain.js'

// All dimensions are in metres. Straight lattice segments follow the curved
// envelope defined by the deck heights and the changing width of each pier.
export function paris(tile){
 if(tile.z!==14||tile.x!==8296||tile.y!==5636)return
 const u=.425244444445,v=.446529242616
 const tower=new T.Group()
 const x=u*tile.size,z=v*tile.size,y=surfaceHeight(tile.heights,u,v)
 tower.position.set(x,y,z)
 tower.rotation.y=-.65
 tile.mesh.add(tower)
 const parts=[],temp=new T.Object3D(),axis=new T.Vector3(0,1,0)
 const pt=(...p)=>new T.Vector3(...p)
 function beam(a,b,w,d=w,color=0x63432f){
  const line=b.clone().sub(a)
  temp.position.lerpVectors(a,b,.5)
  temp.scale.set(w,line.length()+.08,d)
  temp.quaternion.setFromUnitVectors(axis,line.normalize())
  temp.updateMatrix()
  parts.push([temp.matrix.clone(),color])
 }
 function slab(x,y,z,w,h,d,c){
  beam(pt(x,y-h/2,z),pt(x,y+h/2,z),w,d,c)
 }
 const bronze=0x896147,iron=0x4e362b,rim=0xae8154
 const rows=[[0,54,8.5],[14,47,8],[29,40.6,7.3],[43,35,6.6],[57,30.5,6],[72,25,5.4],[86,21,4.8],[101,17.7,4.3],[115,14.6,4],[132,11.9,3.45],[150,9.3,3],[169,7.6,2.45],[192,6,1.9],[218,5,1.5],[244,4,1.2],[272,3.3,1]]
 const signs=[-1,1]
 for(const a of signs)for(const b of signs){
  slab(a*54,1,b*54,18,7,18,0xa4957e)
  for(let i=1;i<rows.length;i++){
   const at=(k,r,s)=>{
    const [h,c,w]=rows[k]
    return pt(a*(c+w*r),h,b*(c+w*s))
   }
   for(const r of signs)for(const s of signs){
    const A=at(i-1,r,s),B=at(i,r,s)
    const w=rows[i][2]
    beam(A,B,Math.max(.46,w*.24),Math.max(.46,w*.24),bronze)
    const C=at(i-1,s,-r),D=at(i,s,-r)
    const count=i>9?4:2
    for(let n=0;n<count;n++){
     const left=f=>A.clone().lerp(B,f/count),right=f=>C.clone().lerp(D,f/count)
     const thick=Math.max(.16,w*.057)
     beam(left(n),right(n),thick*1.28)
     beam(left(n),right(n+1),thick)
     beam(right(n),left(n+1),thick)
    }
   }
  }
 }
 for(const face of [0,1])for(const side of signs){
  const cross=(x,h,r)=>face?pt(r*side,h,x):pt(x,h,r*side)
  let prev
  for(let j=-18;j<=18;j++){
   const t=j/18,h=7+40*Math.sqrt(1-t*t)
   const a=cross(52*t,h,54-h*.41)
   if(prev)beam(prev,a,1.9,2.3,bronze)
   if(j%2===0&&Math.abs(t)<.7)beam(a,cross(52*t,57,30),.55)
   prev=a
  }
  for(let k=8;k<15;k++){
   const [a,r]=rows[k],[b,s]=rows[k+1]
   for(const dir of signs)beam(cross(dir*r,a,r),cross(-dir*s,b,s),.62)
   beam(cross(-r,a,r),cross(r,a,r),.83)
  }
 }
 for(const [h,w] of [[57,71],[115,40],[275,18]]){
  slab(0,h,0,w,4,w,iron)
  slab(0,h+3.7,0,w*.86,4,w*.86,0x39393a)
  for(const dh of [-2,1.8,6])slab(0,h+dh,0,w*(dh===6?.92:1.03),.8,w*(dh===6?.92:1.03),rim)
  for(const a of signs)for(let j=-9;j<=9;j++){
   slab(w*j*.045,h+4,a*w*.435,.44,4,.44,rim)
   slab(a*w*.435,h+4,w*j*.045,.44,4,.44,rim)
  }
 }
 for(const [h,r,l] of [[286,10,11],[296,6,10],[309,2.6,16],[323.5,1,13]])slab(0,h,0,r,l,r,bronze)
 const mat=new T.MeshStandardMaterial({roughness:.65,metalness:.22})
 const mesh=new T.InstancedMesh(new T.BoxGeometry(),mat,parts.length)
 parts.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(c))})
 mesh.castShadow=true;tower.add(mesh)
 tile.tower=mat
 const boxes=[...tile.arrays[2]]
 for(const [h,c,w] of rows)for(const a of signs)for(const b of signs){
  const p=pt(a*c,0,b*c).applyQuaternion(tower.quaternion).add(tower.position)
  boxes.push(p.x-w,p.z-w,p.x+w,p.z+w,y+h+6)
 }
 boxes.push(x-4,z-4,x+4,z+4,y+330)
 tile.arrays[2]=new Float32Array(boxes)
}
