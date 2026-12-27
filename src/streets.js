// The worker rasterises at roughly 1.5–2.4 metres per texel. Paint the
// aggregate colour of the curb and edge lines instead of a subpixel stripe.
// Widths are in ground metres and match the centre lines used for traffic.
const asphalt={
 motorway:'#454950',trunk:'#4a4e52',primary:'#515457',
 secondary:'#57595a',tertiary:'#606163',minor:'#696968'
}
const dirt=new Set(['unpaved','dirt','earth','ground','sand','mud','grass','gravel','fine_gravel','compacted'])
const stones=new Set(['sett','cobblestone','unhewn_cobblestone','paving_stones','bricks'])
const slabs=new Set(['concrete','concrete:plates','concrete:lanes'])

export function paintRoad(pen,path,width,properties){
 const {class:k,surface,oneway,brunnel,ramp}=properties
 const express=k==='motorway'||k==='trunk'
 const bridge=brunnel==='bridge'
 const link=ramp===1||ramp===true||ramp==='yes'
 const directed=oneway===1||oneway===-1||oneway==='yes'||oneway===true
 const rough=dirt.has(surface),stone=stones.has(surface)
 const major=width>=10&&!link&&!rough&&!stone
 const w=link?Math.min(width,6.8):width
 const bed=stone?'#877f74':slabs.has(surface)?'#888782':asphalt[k]||asphalt.minor
 function stroke(span,color){
  pen.lineWidth=span
  pen.strokeStyle=color
  pen.stroke(path)
 }
 if(rough){
  // Soft shoulders and compacted wheel tracks, no painted lane markings.
  stroke(w+2.2,'#8c8067')
  stroke(w,surface==='gravel'?'#a39b8e':'#ac9575')
  return
 }
 // Broad concrete walks on city avenues, narrow hard shoulders on ramps
 // and high-speed roads. Bridges use a darker coping instead of a sidewalk.
 const shoulder=bridge?1.9:express||link?2.4:major?4.9:k==='tertiary'?4.3:3.5
 if(bridge)stroke(w+4.6,'rgba(27,34,40,.43)')
 stroke(w+shoulder,bridge?'#838582':express||link?'#757778':stone?'#beb09c':major?'#b7b2a7':'#aba79e')
 if(!major){
  stroke(w,bed)
  return
 }
 // Blended edge paint and an interrupted divider. Do not draw a stripe
 // down a one-way centre line where the traffic model has a single lane.
 stroke(w,express?'#858789':'#808180')
 stroke(w-2.2,bed)
 if(!directed){
  pen.setLineDash(express?[8,12]:[5,8])
  stroke(1.8,express?'#9fa1a0':'#a59c81')
  pen.setLineDash([])
 }
}
