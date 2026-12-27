// Infer a facade family from geometry and mapped land use. No country or tile IDs.
export const zones=['','residential','commercial','retail','industrial','school','hospital','university']
function area(ring){
 let n=0
 for(let i=0,j=ring.length-1;i<ring.length;j=i++)n+=ring[j].x*ring[i].y-ring[i].x*ring[j].y
 return Math.abs(n)*.5
}
export function design(ring,holes,h,zone){
 const footprint=area(ring)-holes.reduce((sum,r)=>sum+area(r),0)
 let perimeter=0
 for(let i=0;i<ring.length;i++){
  const a=ring[i],b=ring[(i+1)%ring.length]
  perimeter+=Math.hypot(a.x-b.x,a.y-b.y)
 }
 const compact=Math.min(1,16*footprint/(perimeter*perimeter||1))
 const small=h<=11&&footprint<350&&zone<2
 const industrial=(zone===4||footprint>1900&&!holes.length)&&h<=18
 const classic=h>10&&h<34&&zone<2&&(holes.length>0||compact<.62)
 const kind=industrial?5:zone>=5?2:zone===2||zone===3||h>72?(compact>.72?0:1):
  h>19?(zone===1||footprint<510?4:2):compact<.66?3:5
 const amount=.08+.48*compact+.36*Math.min(1,Math.sqrt(footprint)/45)
 return {small,classic,industrial,style:small?(.05+.52*compact**3+.35*Math.min(1,footprint/330)):(kind+amount)/6}
}
export function pigment(value){
 const hex=String(value??'').replace(/^#/,'')
 if(!/^(?:[a-f\d]{3}|[a-f\d]{6})$/i.test(hex))return 0
 return parseInt(hex.length===3?hex.split('').map(s=>s+s).join(''):hex,16)||0x010101
}

// Derive repeatable surface finishes without changing a building's structure.
export function finishFor(id,x,y){
 let h=(Number(id)||Math.imul(Math.round(x),73856093)^Math.imul(Math.round(y),19349663))>>>0
 h=Math.imul(h^(h>>>16),0x7feb352d)
 h=Math.imul(h^(h>>>15),0x846ca68b)
 return ((h^(h>>>16))>>>24)/255
}

// Balcony spans are aligned to full window bays on long exterior walls.
export function balconySpan(a,b,base,h,seed,classic,out){
 const dx=b.x-a.x,dz=b.y-a.y,len=Math.hypot(dx,dz)
 const bay=classic?2.8:2.65+.87*seed
 if(len<bay*3||len>85||h<10||out.length>=36000)return
 const cells=Math.floor(len/bay),n=classic?Math.min(7,cells-1):Math.min(3,cells-1)
 const start=Math.floor((cells-n)*seed)
 const t=(start+n*.5)*bay/len
 out.push(a.x+dx*t,base,a.y+dz*t,dx/len,dz/len,n*bay-.28,h,classic?1:0,seed)
}
