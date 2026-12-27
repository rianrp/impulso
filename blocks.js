// Sort contiguous triangle runs in the worker. Typed-array views share the
// transferred buffers on the main thread, with independent frustum bounds.
export function packBlocks(pos,attr,runs,size){
 const n=pos.length/3,pts=new Float32Array(pos.length),uv=new Int16Array(n*4)
 const tint=new Uint8Array(pos.length),seed=new Uint8Array(n),grid=n>75000?3:1
 const cells=Array.from({length:grid*grid},()=>[])
 for(let i=0;i<runs.length;i+=3){
  const offset=runs[i]
  if(offset===(runs[i+3]??pos.length))continue
  const index=p=>Math.min(grid-1,Math.max(0,Math.floor(p*grid/size)))
  cells[index(pos[offset])+grid*index(pos[offset+2])].push(i)
 }
 let cursor=0
 const ends=[]
 for(const cell of cells){
  const begin=cursor
  for(const i of cell){
   const rgb=runs[i+1],finish=Math.round(255*runs[i+2]),end=runs[i+3]??pos.length
   for(let j=runs[i];j<end;j+=3){
    const p=cursor*3,t=cursor*4,k=j/3*4
    pts[p]=pos[j];pts[p+1]=pos[j+1];pts[p+2]=pos[j+2]
    uv[t]=Math.round(attr[k]*8);uv[t+1]=Math.round(attr[k+1]*8)
    uv[t+2]=Math.round(attr[k+2]*12000);uv[t+3]=Math.round(attr[k+3]*8000)
    if(rgb){tint[p]=rgb>>16;tint[p+1]=rgb>>8;tint[p+2]=rgb}
    seed[cursor++]=finish
   }
  }
  if(cursor!==begin)ends.push(cursor)
 }
 return {pts,uv,tint,seed,ends:new Uint32Array(ends)}
}
