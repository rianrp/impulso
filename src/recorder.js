// Local WebM/MP4 recorder. The canvas receives only the scene, wind and map credits.
export function capture(notify){
 let recorder,mix,out,last=0,started=0
 const badge=document.querySelector('#recording')
 function stop(){
  if(recorder?.state==='recording')recorder.stop()
  badge.hidden=true
 }
 function toggle(sound){
  if(recorder?.state==='recording'){stop();return}
  if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream){notify('Gravação indisponível neste navegador');return}
  const canvas=document.createElement('canvas')
  const scale=Math.min(1,1920/innerWidth,1080/innerHeight)
  canvas.width=2*Math.floor(innerWidth*scale/2);canvas.height=2*Math.floor(innerHeight*scale/2)
  out=canvas.getContext('2d',{alpha:false})
  const stream=canvas.captureStream(30)
  if(sound&&sound.state==='running'){
   mix??=sound.createMediaStreamDestination()
   stream.addTrack(mix.stream.getAudioTracks()[0].clone())
  }
  const type=['video/webm;codecs=vp8,opus','video/webm','video/mp4'].find(t=>MediaRecorder.isTypeSupported(t))
  const data=[]
  try{
   recorder=new MediaRecorder(stream,{...(type?{mimeType:type}:{}),videoBitsPerSecond:7500000})
   recorder.ondataavailable=e=>{if(e.data.size)data.push(e.data)}
   recorder.onstop=()=>{
    stream.getTracks().forEach(t=>t.stop())
    if(!data.length){notify('Gravação vazia. Aguarde o áudio iniciar e tente novamente.');return}
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob(data,{type}))
    a.download='Impulso-'+Date.now()+(type?.includes('mp4')?'.mp4':'.webm')
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
    notify('Gravação finalizada')
   }
   out.fillStyle='#0b1931';out.fillRect(0,0,canvas.width,canvas.height);recorder.start(1000);last=0;started=performance.now();badge.hidden=false
  }catch{notify('Não foi possível iniciar a gravação')}
 }
 function frame(now,view,wind){
  if(!recorder||recorder.state!=='recording'||now-last<31)return
  last=now
  const {width:w,height:h}=out.canvas
  out.drawImage(view,0,0,w,h);out.drawImage(wind,0,0,w,h)
  out.fillStyle='white';out.shadowColor='black';out.shadowBlur=4
  out.textAlign='right';out.font='11px sans-serif'
  const credits=document.querySelector('footer').innerText
  const lines=credits.split(' · ');let y=h-6,row=''
  for(const line of lines.reverse()){
   if(out.measureText(line+' · '+row).width>w-15&&row){out.fillText(row,w-7,y,w-14);y-=13;row=''}
   row=line+(row?' · '+row:'')
  }
  out.fillText(row,w-7,y,w-14);out.shadowBlur=0
  const s=Math.floor((now-started)/1000)
  badge.textContent='● REC  '+Math.floor(s/60)+':'+String(s%60).padStart(2,'0')+'   ·   G para salvar'
 }
 return {toggle,frame,get mix(){return mix}}
}
