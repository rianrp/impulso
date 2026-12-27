// Test a padded rectangle against every contour, including reentrant corners
// and holes fully enclosed by the rectangle. All coordinates are roof-local.
function supported(contours,u,v,w,d){
 let inside=false
 const l=u-w*.5-.08,r=u+w*.5+.08,b=v-d*.5-.08,t=v+d*.5+.08
 for(const ring of contours){
  for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
   const x=ring[i],y=ring[i+1],xx=ring[j],yy=ring[j+1]
   if((y>v)!==(yy>v)&&u<x+(xx-x)*(v-y)/(yy-y))inside=!inside
   if((x<l&&xx<l)||(x>r&&xx>r)||(y<b&&yy<b)||(y>t&&yy>t))continue
   // Separating axis perpendicular to the edge.
   const dx=xx-x,dy=yy-y
   if(Math.abs((x-u)*dy-(y-v)*dx)<=Math.abs(dy)*(.5*w+.08)+Math.abs(dx)*(.5*d+.08))return false
  }
 }
 return inside
}

// One 10-float record per instanced box. top is the roof's absolute elevation.
// All embellishments are inferred and stay strictly inside the mapped outline.
export function rooftop(ring,holes,top,high,style,industrial,seed,output){
 if(output.length>=36000||high<5||(!industrial&&high<10&&seed<.64)||ring.length>160)return 0
 let c=1,s=0,longest=0
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const dx=ring[i].x-ring[j].x,dy=ring[i].y-ring[j].y
  const l=dx*dx+dy*dy
  if(l>longest){longest=l;c=dx;s=dy}
 }
 if(longest<25)return 0
 c/=Math.sqrt(longest);s/=Math.sqrt(longest)
 let u0=Infinity,v0=Infinity,u1=-Infinity,v1=-Infinity
 const contours=[ring,...holes].map((r,i)=>{
  const p=[]
  for(const a of r){
   const u=c*a.x+s*a.y,v=c*a.y-s*a.x
   if(!i){u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v)}
   p.push(u,v)
  }
  return p
 })
 const width=u1-u0,depth=v1-v0,U=(u1+u0)*.5,V=(v1+v0)*.5
 if(width<5||depth<5||width*depth<92)return 0
 let tallest=0
 function place(u,v,w,h,d,kind){
  if(output.length>=36000||!supported(contours,u,v,w,d))return false
  output.push(c*u-s*v,top,s*u+c*v,c,s,w,h,d,kind,seed)
  tallest=Math.max(h,tallest)
  return true
 }
 // Industrial roofs have banks of heat exchangers and continuous vents.
 if(industrial){
  const n=Math.min(4,Math.max(1,Math.floor(width/15)))
  for(let i=0;i<n;i++){
   const u=u0+width*(i+.5)/n
   place(u,V-depth*.22,Math.min(6,width/n*.55),1.15,1.9,1)
   if(depth>20)place(u,V+depth*.22,Math.min(10,width/n*.76),.68,1.4,2)
  }
  return tallest
 }
 const tower=high>23, coreW=Math.min(tower?8.2:4.4,width*.32),coreD=Math.min(tower?6.4:3.8,depth*.34)
 const sign=seed>.5?1:-1
 let core=false
 if(tower||seed>.34){
  core=place(U+width*.14*sign,V,coreW,tower?1.25:1.2,coreD,0)
 }
 const w=Math.min(4.2,width*.22)
 for(let i=0,n=tower&&depth>13?2:1;i<n;i++){
  const v=n===1?V:V+(i-.5)*3.8
  place(U-width*.225*sign,v,w,1.1,Math.min(1.85,depth*.21),1)
 }
 // Courtyards often exclude the centre. Try the two perimeter wings.
 if(!core&&(holes.length||ring.length>5)){
  for(const side of [-1,1])place(U,V+depth*.365*side,w,.78,1.15,2)
 }
 if(tower&&ring.length===4&&width>11&&depth>11&&style>.3&&output.length<=35960){
  for(const side of [-1,1]){
   place(U,V+side*(depth*.5-.34),width-.46,.62,.21,3)
   place(U+side*(width*.5-.34),V,.21,.62,depth-.92,3)
  }
 }
 return tallest
}
