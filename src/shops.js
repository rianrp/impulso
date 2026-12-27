import * as T from 'three'

// Original storefronts, rendered once into a shared atlas. Names are fictional.
const shops=[
 ['MOKA','COFFEE HOUSE','#17493f','#ffefca'],['LUME','STUDIO','#ac4526','#fff1c9'],
 ['FLORA','BOTANICA','#314931','#ffebb8'],['FORMA','DESIGN','#e0b47b','#22201d'],
 ['NORI','RAMEN','#821f20','#fff1d8'],['VIA  ·  27','MARKET','#132c49','#f3e5bc'],
 ['SOLE','GELATO','#e9ae9e','#522421'],['MOTION','CYCLES','#12282c','#f8c350'],
 ['PÃO','PADARIA','#994725','#ffebc1'],['OAK','BOOKS','#312426','#efc98b'],
 ['HALO','OPTICS','#efebe0','#193139'],['ZINCO','BAR','#1e2833','#f5b156']
]
export function shopAtlas(){
 const c=document.createElement('canvas');c.width=2048;c.height=1024
 const g=c.getContext('2d')
 const rect=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)}
 function label(text,x,y,font,col){
  g.fillStyle=col;g.font=font;g.textAlign='center';g.fillText(text,x,y)
 }
 for(let i=0;i<16;i++){
  const lobby=i>=12
  const [title,sub,bg,ink]=shops[i%12]
  g.save();g.translate(i%4*512,(i>>2)*256);g.beginPath();g.rect(0,0,512,256);g.clip()
  let state=i+12
  const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
  const wall=lobby?['#c4b9a7','#9a7e64','#545b63','#a99c91'][i-12]:bg
  rect(0,0,512,256,wall)
  for(let n=0;n<500;n++)rect(rand()*512,rand()*256,1,2,'#0000000b')
  const start=lobby?165:14,end=lobby?347:498
  rect(start-5,47,end-start+10,201,'#282929')
  const interior=g.createLinearGradient(0,54,0,244)
  interior.addColorStop(0,'#171e24');interior.addColorStop(.5,lobby?'#434340':'#a3754f');interior.addColorStop(1,'#2b2522')
  rect(start,51,end-start,191,interior)
  if(!lobby){
   for(let q of [33,345]){
    if(i===2){
     for(let k=0;k<7;k++){
      const x=q+18* k,y=219-23*rand()
      rect(x,y,14,19,'#b7693d')
      for(let n=0;n<25;n++){
       g.beginPath();g.ellipse(x+7+rand()*23-12,y-rand()*56,5,12,rand()*2-1,0,Math.PI*2)
       g.fillStyle=rand()<.5?'#4b7741':'#819642';g.fill()
      }
     }
    }else if(i===8||i===6){
     rect(q,113,132,115,'#38302a')
     for(const y of [144,177,210]){
      for(let x=q+16;x<q+130;x+=25){
       g.beginPath();g.ellipse(x,y-10,12,i===8?7:10,0,0,Math.PI*2)
       g.fillStyle=i===8?'#d58a35':['#ffb698','#98bc83','#ffe2a1','#a36144'][Math.floor(rand()*4)];g.fill()
       if(i===8)for(let a=-5;a<=5;a+=5)rect(x+a,y-16,2,7,'#ffdd91')
      }
      rect(q,y,132,4,'#f4d9a2')
     }
    }else if(i===1||i===3){
     rect(q,93,132,137,'#eee1c5')
     rect(q+14,101,104,81,'#231c1c')
     rect(q+17,104,98,75,'#fcf1d3')
     g.beginPath();g.arc(q+66,139,30,0,Math.PI*2);g.fillStyle=i===1?'#c64924':'#264745';g.fill()
     for(let j=0;j<6;j++)rect(q+22+j*9,135+j*6,67,3,'#251c19')
     rect(q+4,194,124,34,'#6c4b39')
    }else if([0,4,11].includes(i)){
     rect(q,100,132,63,'#272425')
     label(title,q+66,121,'italic 16px Georgia','#ffdfb1')
     for(let j=0;j<4;j++)rect(q+13,129+j*8,74+rand()*28,2,'#dbbb8f')
     rect(q,180,132,46,'#59331f');rect(q,176,132,6,'#ffdb97')
     for(let x=q+16;x<q+132;x+=38){
      rect(x,163,14,13,'#ffeedc');rect(x-6,204,26,6,'#17191a');rect(x+5,210,5,22,'#1e1e20')
     }
    }else{
     rect(q,96,132,109,'#352620')
     for(let y of [127,159,191]){
      for(let x=q+4;x<q+123;){
       const w=4+rand()*12,h=8+rand()*19
       rect(x,y-h,w,h,['#ad6642','#bda980','#dba759','#944530','#536f6a','#e7d5a9'][Math.floor(rand()*6)])
       rect(x,y-h,w,3,'#ffefb969');x+=w+2
      }
      rect(q,y,132,4,'#bc9265')
     }
    }
   }
   for(let x of [80,143,368,433]){
    rect(x-1,51,2,26,'#211e19')
    rect(x-8,77,16,7,'#ffde99')
    const light=g.createRadialGradient(x,85,1,x,85,36)
    light.addColorStop(0,'#fff1b98a');light.addColorStop(1,'#ffeeaa00')
    rect(x-36,51,72,72,light)
   }
   rect(0,0,512,48,bg);rect(0,44,512,2,ink)
   label(title,256,32,'bold 31px Georgia',ink)
   label(sub,415,27,'bold 11px sans-serif',ink)
   for(let k=0;k<3;k++)rect(84+k*8,15-k*3,4,17+k*3,ink)
  }else{
   for(let x=0;x<512;x+=37)if(x<start||x>end)rect(x,0,2,256,'#00000024')
   rect(222,74,68,134,'#735139')
   rect(120,92,27,55,'#343539');rect(125,97,17,17,'#b4c3bd')
   for(let y=117;y<140;y+=6)rect(125,y,17,2,'#d6c6a5')
   label(String(35+i*13),256,34,'500 25px sans-serif','#fff0cf')
   for(const x of [75,431]){rect(x,65,10,35,'#302e2b');rect(x+1,70,8,25,'#fff3c3')}
  }
  for(const x of [193,256,319])rect(x-3,53,6,191,'#1d2529')
  for(const x of [244,266])rect(x,147,3,44,'#e6d6ac')
  if(!lobby)for(const x of [14,103,406,493])rect(x,51,5,193,'#20262b')
  rect(start,88,end-start,4,'#242528')
  rect(0,240,512,16,'#615f58');rect(0,240,512,3,'#ccc2a8')
  g.restore()
 }
 const tex=new T.CanvasTexture(c)
 tex.anisotropy=4
 return tex
}
