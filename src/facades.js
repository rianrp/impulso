import {palette} from './palette.js'

// The wall's local coordinates are measured in metres. Keep tiny ornaments
// out of the far field and soften repeating patterns at grazing angles.
export const facadeShader=`
 ${palette}
 varying vec3 paint,eyeLocal;
 varying vec4 v;
 varying float dist,finish;
 uniform vec3 solar,mist;
 uniform float night,gold;

 float roomSeed(vec2 p){
  vec3 h=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  h+=dot(h,h.yzx+33.33);
  return fract((h.x+h.y)*h.z);
 }
 float rect(vec2 d,vec2 halfSize,vec2 aa){
  vec2 inside=1.-smoothstep(halfSize-aa,halfSize+aa,abs(d));
  return inside.x*inside.y;
 }

 // A slab intersection against a virtual room plus an interior plane for
 // furniture. Both projections track the eye, without extra meshes.
 vec3 interior(vec2 start,vec2 slope,float seed,bool shop){
  vec2 span=mix(-.5-start,.5-start,step(vec2(0.),slope));
  vec2 limits=abs(span)/max(abs(slope),vec2(.0001));
  float t=min(1.,min(limits.x,limits.y));
  vec2 wall=start+t*slope;
  vec3 surface=mix(vec3(.78,.72,.62),vec3(.58,.69,.74),seed);
  if(t>=1.){
   vec2 frame=abs(wall-vec2(.17-seed*.34,.07));
   if(frame.x<.19&&frame.y<.13)surface*=max(frame.x/.19,frame.y/.13)>.84?.27:.54;
   if(abs(wall.x-.31)<.082&&wall.y<.28)surface*=.42+.17*step(.9,fract(wall.y*8.));
  }else if(limits.x<limits.y){
   surface*=.63+.3*t;
  }else if(wall.y<0.){
   surface=vec3(.39,.29,.22)*(.8+.2*step(.04,fract(wall.x*8.)));
  }else{
   surface=vec3(.72,.70,.67);
   if(abs(wall.x)<.17&&abs(t-.54)<.095)surface=vec3(1.48,1.36,1.19);
  }
  surface*=.74+.26*smoothstep(-.5,.14,wall.y);
  vec2 desk=start+slope*.56;
  if(t>.56){
   if(shop){
    if(desk.y<.23&&abs(desk.x)<.44)
     surface*=.25+.54*step(.19,fract(desk.y*5.))*step(.15,fract(desk.x*9.+seed));
   }else if(abs(desk.x+.1)<.28&&desk.y<-.17){
    surface*=desk.y<-.26?.41:.63;
   }else if(abs(desk.x-.31)<.077&&desk.y<-.065)surface*=.32;
  }
  return surface;
 }

 void main(){
  float a=fract(v.w),kind=floor(a*6.);
  bool house=v.w>=1.&&v.w<2.,classic=v.w>=2.&&v.w<3.;
  bool shed=v.w>3.9,slope=v.w>=3.&&!shed;
  bool tower=v.w<1.&&kind<2.;
  bool brick=v.w<1.&&kind==3.;
  bool flats=v.w<1.&&kind==4.;
  bool shop=!house&&!shed&&v.y>=0.&&v.y<3.4;
  vec2 pixel=max(fwidth(v.xy),vec2(.001));
  float footprint=max(pixel.x,pixel.y);
  float closeUp=(1.-smoothstep(65.,145.,dist))*(1.-smoothstep(.12,.48,footprint));
  float detail=1.-smoothstep(.35,1.45,footprint);
  // Preserve the floor rhythm at distance even where oblique horizontal
  // edges become subpixel. Use a low-frequency reflection instead of rooms.
  vec3 horizon=vec3(0.);
  float blend=0.;
  if(dist>405.&&v.z<1.5&&!slope&&!shed){
   float level=house?3.:classic?3.32:tower?3.85:3.26;
   float horizontal=1.-smoothstep(.48,level*1.05,pixel.y);
   float vertical=1.-smoothstep(.45,2.85,pixel.x);
   vec2 f=fract(vec2(v.x/(tower?2.1:2.95),(v.y-3.4)/level));
   float line=(smoothstep(.055,.28,f.y)-smoothstep(.78,.97,f.y));
   float bay=smoothstep(.04,.27,f.x)-smoothstep(.74,.94,f.x);
   float glazing=mix(tower?.8:.59,line,horizontal)*mix(tower?.9:.56,bay,vertical*(tower?.42:1.));
   vec2 n=vec2(cos(v.z*3.14159),sin(v.z*3.14159));
   float lit=max(0.,dot(n,solar.xz));
   vec3 cladding=tower?mix(vec3(.22,.29,.35),vec3(.68,.68,.66),finish):
    brick?vec3(.67,.39,.26):mix(vec3(.64,.62,.57),vec3(.96,.9,.8),finish);
   if(dot(paint,paint)>0.)cladding=mix(cladding,paint,.88);
   vec3 sky=mix(vec3(.11,.175,.24),vec3(.47,.64,.76),clamp(.22+v.y*.002+n.x*.15+finish*.22,0.,1.));
   vec3 facade=mix(cladding*(.68+.43*lit),sky*(tower?1.:.62),glazing);
   facade*=1.-.12*horizontal*step(.9,f.y);
   vec3 lights=vec3(.99,.69,.37)*glazing*step(.70,roomSeed(floor(v.xy/vec2(3.,level))+finish))*mix(.22,.85,horizontal);
   facade=mix(facade*vec3(1.,1.-gold*.17,1.-gold*.32),facade*vec3(.13,.185,.29)+lights,night);
   float haze=1.-exp(-pow(dist*.00033,1.55));
   horizon=mix(facade,mist,haze);
   blend=smoothstep(405.,595.,dist);
   if(dist>=595.){gl_FragColor=vec4(horizon,1.);return;}
  }
  vec3 col,emission=vec3(0.);
  if(v.z>1.5){
   vec3 stone=mix(vec3(.41,.43,.44),vec3(.78,.745,.68),finish);
   if(classic)stone=mix(vec3(.24,.27,.31),vec3(.54,.54,.55),finish);
   if(house)stone=mix(vec3(.20,.24,.29),vec3(.68,.36,.23),finish);
   col=roofColor(stone);
   if(detail>.01){
    vec2 seam=abs(fract(v.xy/(house?vec2(.4,.27):vec2(4.,6.)))-.5);
    float pattern=1.-.085*step(.464,max(seam.x,seam.y));
    if(shed){
     vec2 strip=fract(v.xy/vec2(4.,14.));
     pattern*=.81+.19*smoothstep(.0,.12,strip.x);
     if(strip.y>.68&&strip.y<.82&&strip.x>.1)col=mix(col,vec3(.42,.59,.67),detail);
    }else if(house)pattern=mix(1.,pattern,closeUp);
    col*=mix(1.,pattern,detail);
   }
  }else{
   vec2 n=vec2(cos(v.z*3.14159),sin(v.z*3.14159));
   float sun=max(0.,dot(n,solar.xz));
   float shade=.665+.475*sun;
   if(slope){
    col=vec3(.34,.38,.43)*shade*(1.-detail*.15*step(.89,fract(v.x*1.4)));
    if(fract(v.x/4.)<.26&&fract(v.y/3.)<.53)col*=.45;
   }else if(shed){
    col=vec3(.74,.755,.76)*shade*(1.-closeUp*.19*step(.78,fract(v.x*2.)));
    if(dot(paint,paint)>0.)col=mix(col,paint*shade,.86);
    if(v.y<3.7&&mod(v.x,12.)<4.)col=vec3(.29,.33,.36)*(.88+.12*closeUp*fract(v.y*4.));
    if(v.y>4.&&v.y<5.1&&fract(v.x/3.)>.07){col=vec3(.2,.28,.32);emission=vec3(.28,.32,.37);}
   }else{
    float level=house?3.:classic?3.32:tower?3.85:3.26;
    float width=classic?2.8:tower?1.62+.68*finish:2.65+finish*.87;
    vec2 size=shop?vec2(4.3,3.4):vec2(width,level);
    vec2 grid=vec2(v.x,shop||house?v.y:v.y-3.4)/size;
    vec2 cell=floor(grid),q=fract(grid)-.5;
    vec2 aa=clamp(pixel*.52/size,.001,.43);
    float seed=roomSeed(cell+vec2(finish*139.,v.z*41.));
    vec3 wall=mix(vec3(.66,.655,.61),vec3(.93,.88,.79),finish);
    vec2 opening=vec2(.327,.268);
    if(classic||house){
     wall=classic?mix(vec3(.76,.69,.59),vec3(.98,.94,.85),finish):mix(vec3(.64,.51,.43),vec3(.96,.9,.78),finish);
     opening=classic?vec2(.218,.341):vec2(.246,.258);
    }else if(tower){
     wall=mix(vec3(.105,.155,.19),vec3(.59,.61,.63),finish);
     opening=vec2(.465,.389);
     if(kind==1.&&mod(cell.x,3.)==0.)opening.x=.34;
    }else if(brick){
     wall=mix(vec3(.48,.25,.19),vec3(.82,.54,.39),finish);
     opening=vec2(.226,.288);
    }else if(flats){
     opening=vec2(.355,.385);
    }else if(kind==2.)opening=vec2(.454,.307);
    if(dot(paint,paint)>0.)wall=mix(wall,paint,.88);
    if(shop){wall*=.62;opening=vec2(.435,.361);q.y+=.09;}
    float visibility=rect(q,opening,aa);
    if(v.y<0.)visibility=0.;
    float coverage=opening.x*opening.y*4.;
    visibility=mix(coverage,visibility,detail);
    wall*=shade;
    float light=step(shop?.11:tower?.54:.66,seed);
    vec3 lit=mix(vec3(1.,.68,.36),vec3(.66,.82,1.),tower?.8*finish:step(.87,fract(seed*41.))*.76);
    vec3 glass=mix(vec3(.105,.158,.199),vec3(.34,.48,.57),clamp(.13+v.y*.005+seed*.14,0.,1.));
    float interiorLight=.68+.21*seed;
    if(detail>.02){
     // Raised stone bands, sills, recessed reveals and brick bonds.
     vec2 edge=opening-abs(q);
     float reveal=rect(q,opening+.031,aa)-visibility;
     wall*=1.-.42*detail*reveal;
     if(!tower&&abs(q.x)<opening.x+.05&&abs(q.y+opening.y+.034)<.022)wall*=1.+.19*detail;
     if(classic||flats||kind==2.)wall*=1.-.235*detail*step(.4,q.y);
     if(brick&&footprint<.135){
      vec2 joint=v.xy/vec2(.29,.105);
      joint.x+=mod(floor(joint.y),2.)*.5;
      float mortar=step(.93,max(fract(joint.x),fract(joint.y)));
      wall*=1.+(1.-smoothstep(.035,.135,footprint))*(mortar*.22-.09*roomSeed(floor(joint)));
     }
     if(visibility>.01){
      vec3 eye=normalize(eyeLocal);
      float ndv=abs(dot(eye.xz,n));
      vec3 reflected=reflect(-eye,vec3(n.x,0.,n.y));
      float sky=smoothstep(-.17,.25,reflected.y+clamp(v.y*.001,0.,.2));
      vec3 envColor=mix(vec3(.13,.21,.27),mix(vec3(.68,.8,.88),vec3(.21,.51,.76),smoothstep(.13,.92,reflected.y)),sky);
      float sparkle=pow(max(0.,dot(reflected,solar)),145.);
      envColor+=vec3(1.,.88,.7)*sparkle*.9;
      vec3 room=vec3(.25,.25,.224);
      vec2 pane=q/(2.*opening);
      if(closeUp>.01){
       vec2 ray=-vec2(dot(eye.xz,vec2(-n.y,n.x)),eye.y)*3.1/(max(ndv,.035)*size*opening*2.);
       vec3 projected=interior(pane,ray,seed,shop);
       if(!shop&&!tower&&abs(pane.x)>.48-.23*fract(seed*23.))
        projected=vec3(.81,.74,.63)*(.86+.14*cos(pane.x*110.));
       room=mix(room,projected,closeUp);
       interiorLight=mix(interiorLight,dot(projected,vec3(.39,.53,.28))*1.36,closeUp);
      }
      float fresnel=pow(1.-ndv,3.);
      float reflection=mix(shop?.43:tower?.78:.57,.98,fresnel);
      vec3 panel=mix(room*(.31+seed*.25),envColor*(.71+.21*seed),reflection);
      glass=mix(glass,panel,detail);
      float frame=1.-smoothstep(.007-aa.x,.017+aa.x,abs(q.x));
      if(shop||classic)frame=max(frame,1.-smoothstep(.008-aa.y,.018+aa.y,abs(q.y-.15)));
      frame*=1.-smoothstep(.055,.31,footprint);
      glass=mix(glass,classic?wall*.89:vec3(.12,.15,.16),frame);
      interiorLight*=1.-frame;
     }
     if((flats||(classic&&mod(cell.y,3.)==1.))&&!shop&&q.y<-.17){
      float rail=max(step(.957,abs(q.y+.333)*6.),step(.84,fract(v.x*5.4))*(1.-smoothstep(.04,.22,footprint)));
      glass=mix(glass,vec3(.095,.11,.12),rail*.87);
      interiorLight*=1.-rail*.89;
     }
     if(shop&&q.y>.295){
      vec3 signColor=mix(vec3(.055,.175,.172),vec3(.44,.155,.084),finish);
      wall=mix(wall,signColor,.88);
      if(abs(q.x)<.31&&abs(q.y-.413)<.036&&fract(q.x*19.)>.23){
       wall=mix(wall,vec3(.96,.87,.71),closeUp);
       emission=vec3(.86,.68,.43)*closeUp;
      }
     }
    }
    col=mix(wall,glass,visibility)*(.8+.2*smoothstep(0.,28.,v.y));
    emission+=lit*visibility*interiorLight*mix(.29,light,detail);
   }
  }
  col*=mix(vec3(1.),vec3(1.,.83,.68),gold);
  col=mix(col,col*vec3(.13,.185,.29)+emission,night);
  col=mix(col,mist,1.-exp(-pow(dist*.00033,1.55)));
  gl_FragColor=vec4(mix(col,horizon,blend),1.);
 }
`
