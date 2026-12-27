import {signalPeriod} from './junctions.js'
import * as T from 'three'
import {env} from './sky.js'
import {shopAtlas} from './shops.js'
export function streetMaterial(){
 const noise=new Uint8Array(256*256)
 let n=859
 for(let i=0;i<noise.length;i++){n=(Math.imul(n,1664525)+1013904223)>>>0;noise[i]=n>>>24}
 const grain=new T.DataTexture(noise,256,256,T.RedFormat)
 grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.generateMipmaps=true
 grain.minFilter=T.LinearMipmapLinearFilter;grain.magFilter=T.LinearFilter;grain.needsUpdate=true
 return new T.ShaderMaterial({side:T.DoubleSide,uniforms:{...env,shops:{value:shopAtlas()},grain:{value:grain}},
 vertexShader:`
 attribute vec4 params;
 varying vec4 v;
 varying vec3 eye;
 void main(){
  v=params;
  eye=cameraPosition-position;
  gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
 }`,
 fragmentShader:`
 varying vec4 v;
 varying vec3 eye;
 uniform sampler2D shops,grain;
 uniform float night,gold,clockT;
 uniform vec3 mist;
 vec3 store(vec2 uv,float idx){
  return texture2D(shops,(vec2(mod(idx,4.),3.-floor(idx/4.))+clamp(uv,.005,.995))*.25).rgb;
 }
 void main(){
  float kind=v.z;
  vec2 p=v.xy;
  float dist=length(eye);
  vec3 col,em=vec3(0.);
  if(kind<.5){
   float w=abs(v.w);
   float edge=w*.5-abs(p.y);
   float dirt=texture2D(grain,p*.14).r-.5;
   float coarse=texture2D(grain,p*.012).r-.5;
   col=vec3(.285,.295,.30)+(dirt*.16+coarse*.075);
   col*=.83+.17*smoothstep(.0,.48,edge);
   col*=.91+.09*smoothstep(.12,.56,abs(abs(p.y)-w*.27));
   if(w>=8.&&abs(edge-.27)<.065)col=vec3(.8,.78,.72);
   if(v.w>0.&&abs(p.y)<.078&&mod(p.x,8.)<3.6)col=vec3(.95,.79,.44);
   if(w>12.&&abs(abs(p.y)-3.15)<.063&&mod(p.x,6.)<2.6)col=vec3(.8);
  }else if(kind<1.5){
   vec2 f=abs(fract(p/vec2(1.18,.78))-.5);
   float joint=smoothstep(.475,.496,max(f.x,f.y))*(1.-smoothstep(30.,85.,dist));
   col=vec3(.71,.68,.62)*(1.-joint*.38)+.14*(texture2D(grain,p*.23).r-.5);
   if(v.w>.1)em=vec3(.56,.315,.12)*(1.-smoothstep(2.,2.+v.w,p.y))*(.68+.24*sin(p.x*2.));
   if(p.y<.18)col*=1.17;
   if(p.y>.37&&p.y<.64){
    col=vec3(.85,.64,.24)*(.8+.2*step(.55,fract(p.y*40.)));
   }
  }else if(kind<2.5){
   col=vec3(.51,.49,.46);
  }else if(kind<3.5){
   if(fract((p.y+v.w*.5)/.91)>.57)discard;
   col=vec3(.96,.95,.87)*(.87+.13*texture2D(grain,p*.18).r);
  }else if(kind<4.5){
   col=vec3(.92,.9,.81);
  }else if(kind<5.5){
   col=vec3(.15,.18,.19)*(.64+.48*p.x);
  }else if(kind<6.5){
   col=vec3(.056,.068,.079);
   float y=p.y*3.;
   float light=floor(y);
   float r=length(vec2((p.x-.5)*1.17,fract(y)-.5));
   float t=mod(clockT+max(v.w,0.),v.w<0.?${signalPeriod(true)}.:${signalPeriod(false)}.);
   float activeLamp=t<9.?0.:t<11.?1.:2.;
   vec3 bulb=light<.5?vec3(.02,1.,.52):light<1.5?vec3(1.,.68,.04):vec3(1.,.085,.025);
   if(r<.39){
    float lit=step(abs(light-activeLamp),.3);
    col=bulb*(.105+lit*1.3);
    em=lit*bulb*(1.55-r);
    if(r>.33)col*=.65;
   }
  }else if(kind<7.5){
   col=store(p,v.w);
   if(p.y>.073&&p.y<.79&&p.x>.037&&p.x<.96&&(v.w<12.||abs(p.x-.5)<.16)){
    vec3 ray=normalize(eye);
    float sky=smoothstep(-.24,.31,-ray.y+sin(ray.x*21.+ray.z*12.)*.09);
    col=mix(col,vec3(.37,.58,.74),.09+sky*.32);
    em=col*vec3(1.,.82,.56)*.8;
   }else if(p.y>.81)em=col*smoothstep(.42,.78,max(col.r,col.g))*.85;
  }else if(kind<8.5){
   col=store(vec2(.035,.93),v.w)*(.68+.35*p.y);
   if(mod(v.w,3.)<1.&&fract(p.x*14.)<.38)col=vec3(.97,.86,.68);
   em=.12*col;
  }else if(kind<9.5){
   col=vec3(.21,.2,.18)+.12*p.y;
  }else{
   col=vec3(.43,.48,.49)*(.68+.32*p.y);
  }
  if(kind>5.5&&kind<6.5)col+=em*.45;
  col=mix(col*vec3(1.,1.-gold*.16,1.-gold*.27),col*vec3(.18,.21,.32)+em,night);
  gl_FragColor=vec4(mix(col,mist,smoothstep(120.,1300.,dist)),1.);
 }`})
}
