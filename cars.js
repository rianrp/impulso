import {advance} from './junctions.js'
import * as T from 'three'

const palette=[0xe6ece8,0x273845,0x8c9ca6,0xb32823,0x304f78,0xdbdfe0,0x343333,0x928372,0xf3edda,0xbdc1c5,0xcf8828,0x252836].map(v=>new T.Color(v))

function bodyGeometry(){
  // One instanced, low-poly body. Different parts share the same material.
  const vertices=[],indices=[],parts=[]
  function shell(bottom,top,y0,y1,part){
    const n=vertices.length/3
    for(const [x0,x1,w,y] of [[...bottom,y0],[...top,y1]]){
      vertices.push(x0,y,-w,x0,y,w,x1,y,w,x1,y,-w)
      parts.push(part,part,part,part)
    }
    for(const q of [[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7],[4,5,6,7]]){
      const [a,b,c,d]=q.map(i=>n+i)
      indices.push(a,b,c,a,c,d)
    }
  }
  shell([-2.15,2.15,.9],[-2.1,2.1,.88],.1,.89,0)
  shell([-1.68,1.35,.86],[-1.12,.57,.75],.89,1.48,1)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('part',new T.Float32BufferAttribute(parts,1))
  geo.setIndex(indices)
  const flat=geo.toNonIndexed()
  flat.computeVertexNormals()
  geo.dispose()
  return flat
}

function carPaint(phase){
  const m=new T.MeshLambertMaterial()
  m.onBeforeCompile=shader=>{
    shader.uniforms.uNight=phase
    shader.vertexShader='attribute float part; varying vec3 vCar; varying float vPanel;\n'+shader.vertexShader.replace('#include <color_vertex>',`
      #include <color_vertex>
      vCar = position;
      vPanel = part;
    `)
    shader.fragmentShader='uniform float uNight; varying vec3 vCar; varying float vPanel;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      if (vPanel>.5 && vCar.y<1.45) diffuseColor.rgb=vec3(.025,.052,.078);
      if (vCar.y<.21 || (abs(vCar.z)>.85 && length(vec2(abs(vCar.x)-1.39,vCar.y-.29))<.36))
        diffuseColor.rgb=vec3(.013);
      bool lamp=abs(vCar.x)>2.07 && abs(vCar.z)>.3 && vCar.y>.5 && vCar.y<.84;
      if(lamp){
        vec3 lightColor=vCar.x>0.?vec3(1.,.92,.68):vec3(1.,.018,.004);
        diffuseColor.rgb=lightColor*.65;
        totalEmissiveRadiance=lightColor*(.12+uNight*2.8);
      }
    `)
  }
  return m
}

// Sample the exact two triangles of each road-grid cell, including in the
// high-resolution Rio tiles. This keeps tyres on the road on sloping streets.
function roadY(h,n,x,z,size){
  const a=Math.max(0,Math.min(n-.00001,x*n/size))
  const b=Math.max(0,Math.min(n-.00001,z*n/size))
  const r=a%1,q=b%1,i=Math.floor(a)+Math.floor(b)*(n+1)
  return r+q<=1?h[i]*(1-r-q)+h[i+1]*r+h[i+n+1]*q:
    h[i+n+2]*(r+q-1)+h[i+1]*(1-q)+h[i+n+1]*(1-r)
}

export function addCars(tile){
  const {size,heights,roads,museum}=tile
  const n=Math.round(Math.sqrt(heights.length))-1
  const capacity=Math.min(museum?435:310,roads.reduce((sum,r)=>sum+r.count,0))
  if(capacity===0)return
  const phase={value:0}
  const mesh=new T.InstancedMesh(bodyGeometry(),carPaint(phase),capacity)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.setColorAt(0,palette[0])
  mesh.instanceColor.setUsage(T.DynamicDrawUsage)
  mesh.count=0
  mesh.frustumCulled=false
  tile.mesh.add(mesh)
  let last=-1
  const matrix=new T.Matrix4()
  const mc=Math.cos(.76),ms=Math.sin(.76)
  tile.animate=(time,p,night=0)=>{
    phase.value=night
    const px=p?(p.x-tile.left)/(tile.scale||1):size/2
    const pz=p?(p.z-tile.top)/(tile.scale||1):size/2
    const gap=Math.max(0,-px,-pz,px-size,pz-size)
    mesh.visible=gap<1350
    if(!mesh.visible||time-last<(gap>400?.12:.025)&&time>=last)return
    const dt=last<0?0:Math.max(0,time-last)
    last=time
    let count=0
    for(const road of roads){
      const {points,length,speed,dir,offset,avenue}=road
      const spacing=length/road.count
      if(road.stops?.length&&gap<400)advance(road,time,dt)
      else if(road.motion)road.motion=road.next=null
      const cycle=(road.phase+(speed*time)/length)%1
      for(let j=0;j<road.count;j++){
        const distance=road.motion?.[j]??(cycle*length+j*spacing)%length
        const at=dir===1?distance:length-distance
        if(at<2.4||length-at<2.4)continue
        let lo=0,hi=points.length/3-1
        while(hi-lo>1){
          const mid=(lo+hi)>>1
          if(points[mid*3+2]<at)lo=mid
          else hi=mid
        }
        const i=lo*3,l=points[i+5]-points[i+2]
        if(l<=0)continue
        const dx=(points[i+3]-points[i])/l*dir,dz=(points[i+4]-points[i+1])/l*dir
        const u=(at-points[i+2])*dir
        const x=points[i]+u*dx-offset*dz,z=points[i+1]+u*dz+offset*dx
        if(x<0||z<0||x>=size||z>=size||(x-px)**2+(z-pz)**2>1350**2)continue
        if(museum&&!avenue){
          const a=x-museum[0],b=z-museum[2]
          const along=a*mc+b*ms,across=b*mc-a*ms
          if(along>-925&&along<307&&across>14&&across<57)continue
        }
        const y=roadY(heights,n,x,z,size)+(avenue?.82:.13)
        if(p&&p.y-y>1650)continue
        const slope=(roadY(heights,n,x+dx*2,z+dz*2,size)-roadY(heights,n,x-dx*2,z-dz*2,size))*.25
        const flat=1/Math.sqrt(1+slope*slope),up=flat*slope
        const style=road.color+j
        const scale=style%5===0?.88:1
        matrix.set(
          dx*flat*scale,-dx*up,-dz,x,
          up*scale,flat,0,y,
          dz*flat*scale,-dz*up,dx,z,
          0,0,0,1)
        mesh.setMatrixAt(count,matrix)
        mesh.setColorAt(count,palette[style%palette.length])
        count++
        if(count===capacity)break
      }
      if(count===capacity)break
    }
    mesh.count=count
    mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true
  }
}
