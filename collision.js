// One tile, one grid. Only test contours that overlap the player's cell.
const count=32
export function collisionGrid(boxes,size){
 const cells=Array.from({length:count*count},()=>[])
 const cell=v=>Math.max(0,Math.min(count-1,Math.floor(v*count/size)))
 for(let i=0;i<boxes.length;i+=5){
  for(let a=cell(boxes[i]);a<=cell(boxes[i+2]);a++)
   for(let b=cell(boxes[i+1]);b<=cell(boxes[i+3]);b++)cells[a+count*b].push(i)
 }
 return (x,y)=>cells[cell(x)+count*cell(y)]
}
export function covers(points,start,end,x,y){
 if(start===end)return true // Special landmark uses its own box.
 let hit=false
 for(let i=start,j=end-2;i<end;j=i,i+=2){
  const ax=points[j],ay=points[j+1],bx=points[i],by=points[i+1]
  if((ay>y)!==(by>y)&&x<ax+(bx-ax)*(y-ay)/(by-ay))hit=!hit
 }
 return hit
}
