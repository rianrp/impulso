import * as T from 'three'
import {env} from './sky.js'

// Shared, mipmapped vector noise (128 KiB before mip levels). Integer UV scales
// keep details attached to the terrain when a long flight recentres the world.
const grain=(()=>{
 const data=new Uint8Array(256*256*2)
 let state=5721
 for(let i=0;i<data.length;i++){
  state=(Math.imul(state,1664525)+1013904223)>>>0
  data[i]=state>>>24
 }
 const tex=new T.DataTexture(data,256,256,T.RGFormat)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.generateMipmaps=true
 tex.minFilter=T.LinearMipmapLinearFilter
 tex.magFilter=T.LinearFilter
 tex.needsUpdate=true
 return tex
})()

const surface=`
 varying vec3 seaPoint;
 uniform sampler2D water,terrainGrain;
 uniform vec3 solar,lunar,mist;
 uniform float night,gold,clockT;

 vec2 sampleGrain(vec2 uv,float level){
  return textureLod(terrainGrain,uv,max(0.,level)).rg-.5;
 }
`
export function ocean(material,mask){
 const water=new T.Texture(mask)
 water.needsUpdate=true
 material.userData.water=water
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,env,{water:{value:water},terrainGrain:{value:grain}})
  shader.vertexShader='varying vec3 seaPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
  seaPoint=(modelMatrix*vec4(position,1.)).xyz;
  #include <project_vertex>`)
  shader.fragmentShader=surface+shader.fragmentShader.replace('#include <opaque_fragment>',`
   float sea=texture2D(water,vMapUv).r;
   vec3 deltaSea=cameraPosition-seaPoint;
   float rangeSea=length(deltaSea);
   vec2 footprintSea=fwidth(vMapUv)*256.;
   float mipSea=log2(max(.00001,max(footprintSea.x,footprintSea.y)));
   if(sea<.98 && rangeSea<520.){
    // Mottling, small clumps and aggregate. Foliage gets more tint than paving.
    vec2 patches=sampleGrain(vMapUv*8.,mipSea+3.);
    vec2 grit=sampleGrain(vMapUv*64.+patches*.007,mipSea+6.);
    float weight=1.-smoothstep(100.,520.,rangeSea);
    float green=smoothstep(.0,.09,diffuseColor.g-max(diffuseColor.b,diffuseColor.r));
    float contrast=patches.r*.22+grit.g*.31;
    if(rangeSea<120.){
     vec2 sand=sampleGrain(vMapUv*512.+grit*.014,mipSea+9.);
     contrast+=(sand.r*.54+sand.g*.16)*(1.-smoothstep(40.,120.,rangeSea));
    }
    outgoingLight*=1.+weight*(vec3(contrast)+green*vec3(.42,.19,-.11)*(patches.g+grit.r*.57));
   }
   if(sea>.02){
    vec3 eye=deltaSea/max(rangeSea,.01);
    vec2 wave=vec2(0.);
    float coastal=1.-smoothstep(330.,1850.,rangeSea);
    float band=0.;
    if(rangeSea<1850.){
     // Broad swells advect the ripples. Independent currents avoid lockstep motion.
     vec2 current=clockT*vec2(-.00069,.00031);
     vec2 wind=sampleGrain(vMapUv*2.+current,mipSea+1.);
     vec2 uv=vMapUv+wind*.00016;
     vec2 swell=sampleGrain(uv*8.+current*2.3,mipSea+3.);
     wave=.126*wind+.19*swell;
     band=wind.x+wind.y*.52;
     if(rangeSea<680.){
      vec2 ripples=sampleGrain(uv*32.+current.yx*5.5+swell*.005,mipSea+5.);
      wave+=.167*ripples*(1.-smoothstep(240.,680.,rangeSea));
      if(rangeSea<145.){
       vec2 capillary=sampleGrain(uv*128.+current*9.4+ripples*.006,mipSea+7.);
       wave+=.11*capillary*(1.-smoothstep(55.,145.,rangeSea));
      }
     }
     wave*=coastal;
    }
    vec3 nSea=normalize(vec3(wave.x,1.,wave.y));
    vec3 refl=reflect(-eye,nSea);
    float fres=.065+.89*pow(1.-clamp(dot(eye,nSea),0.,1.),4.);
    float rim=1.-smoothstep(.08,.94,sea);
    vec3 deep=mix(vec3(.006,.096,.145),vec3(.035,.29,.26),rim);
    deep*=1.+band*coastal*.32+wave.x*.88+wave.y*.45;
    deep*=mix(vec3(1.),vec3(.026,.057,.105),night)*(1.-gold*.49);
    vec3 zen=mix(vec3(.10,.43,.79),vec3(.21,.31,.55),gold);
    vec3 skyColor=mix(mist,mix(zen,vec3(.008,.018,.064),night),1.-exp(-max(refl.y,0.)*4.5));
    float beam=clamp(dot(refl,solar),0.,1.);
    skyColor+=vec3(.37,.17,.03)*pow(beam,10.)*(1.-night);
    vec3 body=mix(deep,skyColor*skyColor,fres);
    vec3 sunlight=mix(vec3(1.,.91,.65),vec3(1.,.45,.13),gold);
    float glint=.26*pow(beam,90.)+2.6*pow(beam,930.);
    body+=glint*sunlight*(1.-night)*smoothstep(-.05,.08,solar.y);
    body+=night*vec3(.27,.36,.58)*pow(clamp(dot(refl,lunar),0.,1.),250.)*smoothstep(-.05,.08,lunar.y);
    outgoingLight=mix(outgoingLight,body,sea);
   }
   #include <opaque_fragment>`)
 }
}
