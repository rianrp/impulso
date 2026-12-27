import * as T from 'three'
import {corcovado,surfaceHeight} from './terrain.js'
export {surfaceHeight}

// Original, simplified landmark geometry in metres. The mesh faces east.
// Build as a single draw per material to keep the fly-by inexpensive.
function monument(){
 const root=new T.Group()
 root.name='Corcovado'
 root.rotation.y=1.49
 let pos=[],colors=[]
 const color=new T.Color()
 function add(geometry,c,x=0,y=0,z=0,rot=0){
  geometry.rotateZ(rot).translate(x,y,z)
  const p=geometry.attributes.position,index=geometry.index
  color.setHex(c)
  for(let i=0;i<(index?index.count:p.count);i++){
   const k=index?index.getX(i):i
   pos.push(p.getX(k),p.getY(k),p.getZ(k));colors.push(color.r,color.g,color.b)
  }
  geometry.dispose()
 }
 function flush(emissive){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.computeVertexNormals()
  const m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.94,emissive})
  root.add(new T.Mesh(g,m));pos=[];colors=[]
 }
 const box=(x,y,z,w,h,d,col,rot=0)=>add(new T.BoxGeometry(w,h,d),col,x,y,z,rot)
 const ell=(x,y,z,a,b,c,col,rot=0)=>add(new T.SphereGeometry(1,12,10).scale(a,b,c),col,x,y,z,rot)
 const cylinder=(x,y,z,r1,r2,h,col)=>add(new T.CylinderGeometry(r1,r2,h,16),col,x,y,z)
 const stone=0xcad0c8,linen=0xb8c5c0,shadow=0x85908d,edge=0xe4e6db
 // Platform, balustrade, stairs and chapel.
 cylinder(0,-5,0,13,15,9.4,0x766e61)
 cylinder(0,-.22,0,13.5,13.5,.48,0xc3b6a0)
 box(0,-2.2,12,13,1.4,12,0x70685e)
 for(let i=0;i<14;i++)box(0,-.94-i*.13,8+i*.58,12,1.8,.62,0xbdb29e)
 for(let s of [-1,1]){
  box(s*5.9,-.62,12, .38,1.14,9,0xafa597)
  for(let j=0;j<23;j++){
   const a=(.16+j/23*.84)*Math.PI*s
   box(12.9*Math.sin(a),.5,12.9*Math.cos(a),.13,1,.13,0xdad6c7)
  }
 }
 cylinder(0,.43,0,6.6,7.2,.86,0xb5ada0)
 cylinder(0,3.92,0,5.15,5.9,6.22,0x746d65)
 cylinder(0,7.4,0,5.88,5.62,.8,0x9c9283)
 cylinder(0,7.91,0,5.1,5.15,.25,edge)
 box(0,2.5,5.52,2.24,3.3,.22,0x302e2d)
 ell(0,4.14,5.47,1.12,1.08,.18,0x383432)
 flush(0x15100d)
 // Long tapered robe, shallow fluting and the diagonal border of the mantle.
 const robe=[[8,4.65,3.2],[9,4.7,3.15],[14,3.99,2.71],[22,3.32,2.37],[27,3.68,2.4],[30.5,4.22,2.63],[31.8,3.52,2.24],[33,1.58,1.55]]
 const points=[],indices=[]
 for(let k=0;k<robe.length;k++){
  const [y,rx,rz]=robe[k]
  for(let i=0;i<40;i++){
   const a=i*Math.PI/20,r=i%2?.95:1.025
   points.push(rx*Math.sin(a)*r,y,rz*Math.cos(a)*r)
   if(k){
    const p=(k-1)*40+i,q=(k-1)*40+(i+1)%40
    indices.push(p,q,p+40,p+40,q,q+40)
   }
  }
 }
 const dress=new T.BufferGeometry()
 dress.setAttribute('position',new T.Float32BufferAttribute(points,3));dress.setIndex(indices);add(dress,stone)
 box(-.65,25,2.43,.47,14,.28,linen,-.35)
 box(-2.4,15.6,2.34,.51,14.8,.47,linen,.055)
 // Sleeves are extruded in profile so the arms read clearly from both sides.
 for(const s of [-1,1]){
  const shape=new T.Shape()
  for(const [i,[x,y]] of [[2.3,32.42],[7.4,31.62],[13,31.24],[13.3,27.31],[10.8,27.08],[6.3,25.94],[3.07,23.3]].entries()){
   if(!i)shape.moveTo(x*s,y);else shape.lineTo(x*s,y)
  }
  shape.closePath()
  add(new T.ExtrudeGeometry(shape,{depth:2.3,bevelSize:.28,bevelThickness:.37,bevelSegments:2}),stone,0,0,-1.15)
  box(12.7*s,29.36,0,.55,4.49,3.03,linen,.08*s)
  box(8.12*s,30.66,1.53,8.3,.23,.2,edge,-.085*s)
  box(8.74*s,28.12,1.54,7.34,.23,.24,linen,.14*s)
  ell(s*13.95,30.49,.12,1.49,.71,.55,stone,.075*s)
  for(let j=0;j<4;j++)ell(s*(15.03-j*.08),30.97-.29*j,.12,1-.03*j,.16,.31,edge,.08*s)
  ell(s*14.45,31.19,.23,.61,.24,.32,stone,.44*s)
  ell(s*1.3,8.4,2.34,1.05,.5,1.75,edge)
 }
 // Neck, hair, head, lowered brow and beard.
 cylinder(0,33.01,0,1.32,1.55,2.17,linen)
 ell(0,35.58,-.25,1.89,2.48,1.63,shadow)
 ell(0,35.48,.52,1.5,2.03,1.37,stone)
 for(const s of [-1,1]){
  ell(1.45*s,35.06,.01,.52,2.08,1.03,shadow,.12*s)
  box(.61*s,35.71,1.68,.85,.21,.32,linen,.12*s)
  box(.61*s,35.46,1.76,.77,.1,.1,shadow,.1*s)
 }
 ell(0,35.16,1.91,.24,.62,.33,edge)
 ell(0,33.96,1.14,1.03,1.07,.76,shadow)
 ell(0,34.49,1.76,.68,.16,.15,linen)
 ell(0,37.15,.29,1.5,.86,1.24,linen)
 flush(0x96978d)
 return root
}
export function addRio(tile){
 const f=2**(tile.z-12),u=corcovado[0]*f-((tile.x%(4096*f)+4096*f)%(4096*f)),v=corcovado[1]*f-tile.y
 if(u<0||u>=1||v<0||v>=1)return
 const x=u*tile.size,z=v*tile.size,y=surfaceHeight(tile.heights,u,v)
 if(tile.z===12){
  const sculpture=monument()
  sculpture.position.set(x,y,z)
  tile.mesh.add(sculpture)
 }else if(tile.arrays){
  const prev=tile.arrays[2],boxes=new Float32Array(prev.length+10)
  boxes.set(prev);boxes.set([x-5,z-5,x+5,z+5,y+38,x-3,z-16,x+3,z+16,y+32],prev.length)
  tile.arrays[2]=boxes
 }
}
