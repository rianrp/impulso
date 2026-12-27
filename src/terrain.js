// Terrarium DEMs. A tile's buildings, roads, vegetation and collision tests
// sample the same triangle mesh used for the ground, including on steep slopes.
const demCache=new Map(), terrainCache=new Map()
const wrap=(n,m)=>((n%m)+m)%m
const clamp=x=>Math.min(1,Math.max(0,x))
function ease(x){x=clamp(x);return x*x*(3-2*x)}
function memo(cache,key,max,make){
 if(!cache.has(key)){
  if(cache.size>=max)cache.delete(cache.keys().next().value)
  cache.set(key,make().catch(error=>{cache.delete(key);throw error}))
 }
 return cache.get(key)
}
function dem(x,y,z){
 x=wrap(x,2**z); y=Math.min(2**z-1,Math.max(0,y))
 return memo(demCache,[x,y,z].join('/'),32,async()=>{
  const url='https://s3.amazonaws.com/elevation-tiles-prod/terrarium/'+z+'/'+x+'/'+y+'.png'
  const response=await fetch(url,{signal:AbortSignal.timeout(8500)})
  if(!response.ok)throw Error('Terrarium '+response.status)
  const img=await createImageBitmap(await response.blob(),{colorSpaceConversion:'none'})
  const ctx=new OffscreenCanvas(256,256).getContext('2d')
  ctx.drawImage(img,0,0);img.close()
  const bytes=ctx.getImageData(0,0,256,256).data
  const data=new Float32Array(65536)
  for(let i=0,j=0;i<data.length;i++,j+=4)data[i]=Math.max(0,bytes[j]*256+bytes[j+1]+bytes[j+2]/256-32768)
  // The z10 coastal raster has corrupt samples by Vidigal. In particular
  // pixel (3,63) reads 2948 m. Repair in the shared source, before any
  // adjacent ground tiles take their border samples from this buffer.
  if(z===10&&(x===389||x===388)&&y===579){
   const west=x===388
   const repair=await Promise.all([2316,2317].map(row=>dem(west?1555:1556,row,12).catch(()=>null)))
   for(let j=58;j<=67;j++)for(let i=west?-5:0;i<=(west?-1:8);i++){
    const src=repair[j>>6]
    const fallback=Math.max(0,330-(j-58)*43-Math.abs(i)*37)
    data[j*256+wrap(i,256)]=src?src[(j%64)*1024+wrap(i*4,256)]:fallback
   }
  }
  return data
 })
}
export function surfaceHeight(grid,u,v){
 const side=Math.sqrt(grid.length),n=side-1,a=clamp(u)*n,b=clamp(v)*n
 const i=Math.min(n-1,Math.floor(a)),j=Math.min(n-1,Math.floor(b))
 const r=a-i,q=b-j,k=i+side*j
 return r+q<=1
  ?grid[k]*(1-r-q)+grid[k+1]*r+grid[k+side]*q
  :grid[k+side+1]*(r+q-1)+grid[k+1]*(1-q)+grid[k+side]*(1-r)
}
function geo(lat,lon){
 return [(180+lon)*4096/360,2048*(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)]
}
export const corcovado=geo(-22.95191749,-43.21045697)
const sugar=geo(-22.94948712,-43.15615833)
const urca=geo(-22.95082086,-43.16398501)
const meters=40075016.686*Math.cos(22.95*Math.PI/180)/4096
// The satellite grid rounds away the steep summit walls. Reconstruct just
// their caps from the measured summit elevations, fading out to the DEM.
function summit(x,y,base){
 let dx=(x-corcovado[0])*meters,dz=(y-corcovado[1])*meters
 if(Math.abs(dx)<440&&Math.abs(dz)<400){
  const a=dx*.90+dz*.436,b=dz*.90-dx*.436
  const d=Math.hypot(a/(a<0?400:240),b/(b>0?155:300))
  const top=710-235*Math.pow(Math.max(0,d-.14),1.24)
  const blend=ease((1-d)/.62)
  base+=Math.max(0,top-base)*blend
 }
 dx=(x-sugar[0])*meters;dz=(y-sugar[1])*meters
 const r=Math.hypot((dx*.89-dz*.456)/228,(dz*.89+dx*.456)/151)
 if(r<1){
  const cap=396-241*Math.pow(Math.max(0,r-.18),1.83)
  base+=Math.max(0,cap-base)*ease((1-r)/.44)
 }
 const d=Math.hypot((x-urca[0])*meters/147,(y-urca[1])*meters/119)
 if(d<1)base+=Math.max(0,227-85*d*d-base)*ease((1-d)/.65)
 return base
}
function groundTile(x,y){
 x=wrap(x,4096)
 return memo(terrainCache,x+'/'+y,26,async()=>{
  const i=Math.floor(x/4),j=Math.floor(y/4),ox=(x%4)*64,oy=(y%4)*64
  const fine=x===1556&&y===2316
  const grids=await Promise.all([
   dem(i,j,10),
   ox===192?dem(i+1,j,10):null,
   oy===192?dem(i,j+1,10):null,
   ox===192&&oy===192?dem(i+1,j+1,10):null,
   fine?dem(x,y,12).catch(()=>null):null
  ])
  // Read the one-pixel border from the adjoining tile, never duplicate
  // pixel 255. Neighbors then share identical elevations at their edge.
  const coarse=new Float32Array(65*65)
  for(let b=0;b<=64;b++)for(let a=0;a<=64;a++){
   const col=ox+a,row=oy+b
   coarse[b*65+a]=grids[(col>>8)+2*(row>>8)][(col&255)+256*(row&255)]
  }
  if(!fine)return coarse
  const grid=new Float32Array(257*257),high=grids[4]
  for(let b=0;b<=256;b++)for(let a=0;a<=256;a++){
   const u=a/256,v=b/256
   let h=surfaceHeight(coarse,u,v)
   if(high&&a<256&&b<256){
    const weight=ease(Math.min(a,b,256-a,256-b)/6)
    h+=(high[b*256+a]-h)*weight
   }
   grid[b*257+a]=h+(summit(x+u,y+v,h)-h)*ease(Math.min(a,b,256-a,256-b)/3)
  }
  // The bathymetric grid rises above the water along Copacabana.
  // Taper those cells and the beach down to sea level without flattening the hills.
  const shore=[[147,207],[152,198],[159,187],[164,179],[168,175],[172,171],[178,165],[184,162],[190,160],[196,158]]
  for(let j=1;j<shore.length;j++){
   const [y0,x0]=shore[j-1],[y1,x1]=shore[j]
   for(let y=y0;y<y1;y++){
    const edge=x0+(x1-x0)*(y-y0)/(y1-y0)
    for(let x=Math.floor(edge)-3;x<235;x++){
     const w=ease((x-edge+3)/3)*ease(Math.min(y-147,196-y,235-x)/5)
     grid[y*257+x]*=1-w
    }
   }
  }
  return grid
 })
}
export async function terrain(x,y,z){
 const factor=2**(z-12),col=Math.floor(x/factor),row=Math.floor(y/factor)
 const whole=await groundTile(col,row)
 const edge=Math.sqrt(whole.length),n=(edge-1)/factor
 const start=(x-col*factor)*n+(y-row*factor)*n*edge
 // Slice even the full tile because its buffer is transferred to the UI.
 const grid=new Float32Array((n+1)**2)
 for(let i=0;i<=n;i++){
  const k=start+i*edge
  grid.set(whole.subarray(k,k+n+1),i*(n+1))
 }
 const sample=(u,v)=>surfaceHeight(grid,u,v)
 sample.grid=grid
 return sample
}
