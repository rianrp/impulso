export const palette=`
uniform sampler2D aerial;
uniform vec3 region;
varying vec2 site;
vec3 roofColor(vec3 base){
 if(region.z==0.)return base;
 vec3 sampleRGB=texture2D(aerial,region.xy+site*region.z).rgb;
 float l=dot(sampleRGB,vec3(.3,.58,.12));
 float green=smoothstep(.015,.09,sampleRGB.g-sampleRGB.r);
 vec3 tone=clamp(vec3(.15+l*.86)+1.45*(sampleRGB-l),.16,.91);
 return mix(base,tone,.62*(1.-green)*smoothstep(.1,.32,l));
}
`
