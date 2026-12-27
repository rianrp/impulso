// Real footprints always win. Only infer the roof above the final occupied storey.
export function crownFor(ring,holes,h,classic,seed,low=0){
 if(holes.length||h<10||h-low<6||ring.length>96)return null
 let x=0,y=0
 for(const p of ring){x+=p.x;y+=p.y}
 x/=ring.length;y/=ring.length
 let max=0,min=Infinity,radius=Infinity
 for(let i=0;i<ring.length;i++){
  const p=ring[i],q=ring[(i+1)%ring.length]
  const r=Math.hypot(p.x-x,p.y-y)
  max=Math.max(max,r);min=Math.min(min,r)
  const a=q.x-p.x,b=q.y-p.y
  const d=(a*(y-p.y)-b*(x-p.x))/(Math.hypot(a,b)||1)
  if(d<.5)return null  // centre must be inside every edge's inward half-plane
  radius=Math.min(radius,d)
 }
 const round=ring.length>=8&&min>max*.8
 const slender=h>72&&h>max*2.7
 if(round&&h>16)return {x,y,radius,rise:Math.min(radius*.57,h*.084,10),profile:seed<.35?'cone':'drum'}
 if(slender&&seed>=.18&&seed<=.38&&radius>5&&max<radius*2.25&&ring.length<=12)
  return {x,y,radius,rise:Math.min(radius*.82,h*.09),profile:'drum'}
 if(slender&&seed>.38&&max<radius*3.8){
  const spire=h>112&&seed>.79
  return {x,y,radius,rise:Math.min(radius*(spire?1.35:.64),h*.115),profile:spire?'spire':seed>.58?'step':'drum'}
 }
 if(classic)return {x,y,rise:Math.min(3.7,h*.18),profile:'mansard'}
 if(h>12&&h<32&&ring.length===4&&max<radius*1.75&&seed>.87)
  return {x,y,rise:Math.min(radius*.46,h*.16),profile:'cone'}
 return null
}
export function addCrown(ring,top,crown,style,vertex){
 const {x,y,rise,profile}=crown
 let last=ring,level=top-rise
 function tier(scale,amount,surface){
  const next=ring.map(p=>({x:x+(p.x-x)*scale,y:y+(p.y-y)*scale}))
  const upper=top-rise*(1-amount)
  for(let i=0;i<last.length;i++){
   const k=(i+1)%last.length,a=last[i],b=last[k],dx=b.x-a.x,dy=b.y-a.y
   const angle=Math.atan2(-dx,dy)/Math.PI,len=Math.hypot(dx,dy)
   for(const j of (scale?[0,1,2,2,1,3]:[0,1,2])){
    vertex((j<2?last:next)[j%2?k:i],j<2?level:upper,j%2?len:0,surface===2?2:angle,3+.78*style)
   }
  }
  last=next;level=upper
 }
 if(profile==='spire'){tier(.55,.28);tier(.23,.55);tier(0,1)}
 else if(profile==='step'){
  tier(.8,0,2);tier(.8,.48);tier(.59,.48,2);tier(.59,1)
 }else if(profile==='drum'){
  // Project a subdivided perimeter onto an inscribed circle. The outer
  // footprint and mapped height stay fixed, even on a rectangular tower.
  const circle=[]
  for(let i=0;i<ring.length;i++){
   const a=ring[i],b=ring[(i+1)%ring.length]
   const count=Math.max(1,Math.ceil(18/ring.length))
   for(let j=0;j<count;j++){
    const dx=a.x-x+(b.x-a.x)*j/count,dy=a.y-y+(b.y-a.y)*j/count
    const f=crown.radius*.88/Math.hypot(dx,dy)
    circle.push({x:x+dx*f,y:y+dy*f})
   }
  }
  // A solid slab under the circular penthouse closes the four corners.
  for(let i=0;i<ring.length;i++)
   for(const pt of [ring[i],ring[(i+1)%ring.length],{x,y}])vertex(pt,level,0,2,style)
  last=circle;ring=circle
  tier(.98,.83);tier(.78,1)
 }else if(profile==='cone')tier(0,1)
 else tier(.845,1)
 return profile==='cone'||profile==='spire'?null:last
}
