/** Mundos del laboratorio vistos de cerca: mar, anillos, luz del día y atmósfera. */
import { NOISE } from './common'

/** Densidad del anillo a `r` radios. `R`: bordes. */
const RING = /* glsl */ `
float ringBand(float r,vec2 R){float x=(r-R.x)/(R.y-R.x);if(x<0.||x>1.)return 0.;
  float f=.62+.2*sin(x*41.+sin(x*17.)*2.)+.13*sin(x*97.+1.3)+.08*sin(x*211.);f*=1.-.85*exp(-pow((x-.63)/.018,2.));f*=1.-.5*exp(-pow((x-.27)/.012,2.));
  return clamp(f,0.,1.)*smoothstep(0.,.05,x)*smoothstep(1.,.95,x);}`

export const GLOBE_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uMap;uniform sampler2D uMask;uniform sampler2D uHeight;uniform float uHas;uniform float uMars;
uniform vec2 uSpan;uniform vec2 uRing;uniform float uSea;uniform vec2 uStill;uniform float uDry;uniform float uHeat;uniform float uAir;
uniform vec3 uSun;uniform vec3 uTone;uniform vec3 uAxis;uniform vec3 uCamW;
varying vec3 vN;varying vec3 vL;varying vec3 vW;varying vec2 vUv;
${NOISE}
${RING}
vec3 ramp(float x){x=clamp(x,0.,1.);vec3 a=vec3(.05,.09,.34),b=vec3(.1,.42,.62),c=vec3(.93,.75,.28),e=vec3(.82,.18,.08);return x<.33?mix(a,b,x/.33):x<.68?mix(b,c,(x-.33)/.35):mix(c,e,(x-.68)/.32);}
void main(){
  vec3 N=normalize(vN),V=normalize(uCamW-vW);float m=max(dot(N,V),0.),s=clamp(vL.y,-1.,1.),day=dot(N,uSun),wet=0.;
  vec3 c=uHas>.5?texture2D(uMap,vUv).rgb:vec3(.2);
  float h=mix(uSpan.x,uSpan.y,texture2D(uHeight,vUv).r);
  if(uMars>.5){
    float d=uSea-h+snoise(vL*60.)*.05;wet=smoothstep(0.,.09,d);
    c=mix(c,mix(vec3(.05,.17,.2),vec3(.008,.03,.075),smoothstep(0.,3.2,d)),wet);
  }else{
    float sea=texture2D(uMask,vUv).r;wet=smoothstep(.35,.65,sea);
    if(uDry>.5){
      // Nivel del mar en esta latitud y altura del terreno, con el fondo oceánico inventado a partir de su altura media.
      float lvl=uStill.y+uStill.x*s*s,bed=-3.7+snoise(vL*3.)*1.1+snoise(vL*9.)*.5+snoise(vL*27.)*.2,near=smoothstep(.05,.95,sea),z=mix(h+.05,bed,near),d=lvl-z;
      float w=smoothstep(-.05,.12,d);
      vec3 floorC=mix(vec3(.26,.2,.14),vec3(.42,.35,.25),smoothstep(-5.5,-2.,bed)),land=mix(c,floorC,wet);
      c=mix(land,mix(vec3(.02,.09,.16),c*.5+vec3(.004,.02,.05),wet),w);wet=w;
    }
  }
  if(uHeat>.5){
    // Luz media del día en cada latitud.
    float sd=clamp(dot(uAxis,uSun),-1.,1.),cd=sqrt(1.-sd*sd),cs=sqrt(max(1.-s*s,1e-5)),x=-(s*sd)/max(cs*cd,1e-5),H=x<=-1.?3.14159:x>=1.?0.:acos(x);
    float q=(H*s*sd+cs*cd*sin(H))/3.14159;c=ramp(q/.62)*(.42+.5*dot(c,vec3(.3,.5,.2)));
  }
  float shade=1.;
  if(uRing.y>0.){float k=dot(uSun,uAxis),t=-dot(N,uAxis)/(abs(k)<1e-4?1e-4:k);if(t>0.)shade=1.-.82*ringBand(length(N+uSun*t),uRing);}
  float lit=smoothstep(-.08,.35,day)*max(day+.12,0.);
  vec3 o=c*(uTone*lit*1.55*shade+vec3(.02,.024,.036)+(uHeat>.5?.22:0.));
  // El anillo iluminado aclara un poco la noche.
  if(uRing.y>0.)o+=c*vec3(.05,.05,.055)*smoothstep(.1,-.3,day);
  o+=wet*uTone*pow(max(dot(reflect(-uSun,N),V),0.),60.)*.55*shade*step(0.,day)*(1.-uHeat);
  vec3 air=uMars>.5?vec3(.55,.36,.26):vec3(.22,.46,1.);
  o+=air*pow(1.-m,3.)*smoothstep(-.25,.5,day)*(.35+.5*min(uAir,1.6))*(uMars>.5?.5:1.);
  gl_FragColor=vec4(o,1.);
  #include <colorspace_fragment>
}`

/** Aire en el borde del mundo: un plano de cara a la cámara. */
export const AIR_FRAG = /* glsl */ `
precision highp float;uniform vec3 uColor;uniform float uAir;uniform vec3 uSunV;varying vec2 vUv;
void main(){vec2 q=(vUv*2.-1.)*1.6;float r=length(q),w=.035*uAir+.004;if(r>1.58)discard;
  float a=smoothstep(.985,1.002,r)*exp(-max(r-1.,0.)/w)+.0;vec3 n=normalize(vec3(q,.12));a*=smoothstep(-.35,.45,dot(n,uSunV));
  gl_FragColor=vec4(uColor*a*.95,1.);
  #include <colorspace_fragment>
}`

export const RING_VERT = /* glsl */ `varying vec3 vP;varying vec3 vR;void main(){vP=position;vec4 w=modelMatrix*vec4(position,1.);vR=mat3(modelMatrix)*position;gl_Position=projectionMatrix*viewMatrix*w;}`
/** El anillo, con la sombra del planeta. `uUnit`: tamaño del planeta en la escena. */
export const RING_FRAG = /* glsl */ `
precision highp float;uniform vec2 uRing;uniform vec3 uSun;uniform vec3 uTone;uniform vec3 uAxis;uniform vec3 uCamD;uniform float uUnit;varying vec3 vP;varying vec3 vR;
${RING}
void main(){float r=length(vP.xy),a=ringBand(r,uRing);if(a<.01)discard;
  vec3 p=vR/uUnit;float b=dot(p,uSun),d=length(p-uSun*b),dark=b<0.?smoothstep(.985,1.015,d):1.;
  // Por la cara sin sol se ve la luz que lo atraviesa.
  float same=sign(dot(uSun,uAxis))*sign(dot(uCamD,uAxis)),l=same>0.?1.:.34;
  vec3 c=mix(vec3(.62,.54,.45),vec3(.85,.8,.72),sin(r*23.)*.5+.5);
  gl_FragColor=vec4(c*uTone*(l*dark*1.15+.025),a*.92);
  #include <colorspace_fragment>
}`

/** Mundos inventados: continentes, agua, hielo y nubes a partir de una semilla, o bandas si es un gigante. */
export const MADE_FRAG = /* glsl */ `
precision highp float;
uniform vec3 uBody;uniform vec3 uWater;uniform float uGas;uniform float uIce;uniform float uSeed;uniform float uLevel;uniform float uAir;uniform float uTime;
uniform vec4 uLight[4];uniform vec3 uTint[4];uniform vec2 uRing;uniform vec3 uSun;uniform vec3 uAxis;uniform vec3 uCamW;uniform vec3 uColor;
varying vec3 vN;varying vec3 vL;varying vec3 vW;varying vec2 vUv;
${NOISE}
${RING}
void main(){
  vec3 N=normalize(vN),V=normalize(uCamW-vW),L=normalize(vL),o=vec3(uSeed,uSeed*.7,-uSeed);float m=max(dot(N,V),0.),wet=0.;vec3 c=uBody;
  if(uGas>.5){
    float w=snoise(vec3(L.x*2.2,L.y*5.,L.z*2.2)+o),y=L.y*(7.+mod(uSeed,5.))+w*.45,s=snoise(vec3(L.x*5.,L.y*22.,L.z*5.)+o);
    c*=.78+.3*sin(y*2.3+uSeed)+.12*sin(y*5.9)+.07*s;c=mix(c,vec3(dot(c,vec3(.33)))*1.25,.22*(.5+.5*sin(y*3.1+1.7)));
    vec3 p=normalize(vec3(cos(uSeed),-.35,sin(uSeed)));float spot=smoothstep(.17,.1,length((L-p)*vec3(1.,1.9,1.)));c=mix(c,uBody*vec3(1.1,.72,.55),spot*.65*step(.5,fract(uSeed*3.7)));
  }else{
    float h=snoise(L*1.35+o)*.55+snoise(L*3.1+o)*.27+snoise(L*7.3+o)*.13+snoise(L*17.+o)*.07,d=uLevel-h;wet=smoothstep(-.004,.012,d);
    vec3 land=uBody*(.72+.75*clamp(h-max(uLevel,-.4),0.,.7)+.22*snoise(L*11.-o));land=mix(land,uBody*vec3(1.25,1.15,.95),smoothstep(.06,.0,-d)*step(-5.,uLevel)*.6);
    c=mix(land,uWater*mix(1.7,.55,smoothstep(0.,.3,d)),wet);
    // El hielo baja desde los polos según el frío.
    float ice=smoothstep(0.,.07,abs(L.y)+snoise(L*6.+o)*.05-(1.02-1.1*uIce))*step(.001,uIce);c=mix(c,vec3(.86,.91,.96),ice*.92);wet*=1.-ice;
    float k=min(uAir,1.);if(k>.02&&uLevel>-5.||uAir>1.6){vec3 q=L*2.4+o*1.3+vec3(uTime*.006,0.,0.);float n=snoise(q+snoise(q*1.7)*.35)*.6+snoise(q*3.6)*.3,a=smoothstep(.16-.32*max(uAir-1.,0.),.62-.2*max(uAir-1.,0.),n)*k*.85;vec3 cl=uLevel>-5.?vec3(.95):mix(uBody*1.5,vec3(.9),.35);c=mix(c,cl,min(1.,a+smoothstep(1.7,2.9,uAir)*.75));wet*=1.-a;}
  }
  float shade=1.;
  if(uRing.y>0.){float k=dot(uSun,uAxis),t=-dot(N,uAxis)/(abs(k)<1e-4?1e-4:k);if(t>0.)shade=1.-.8*ringBand(length(N+uSun*t),uRing);}
  vec3 l=vec3(.05,.055,.07),g=vec3(0.);
  for(int i=0;i<4;i++){float q=dot(N,uLight[i].xyz),w=uLight[i].w*(i==0?shade:1.);l+=uTint[i]*w*smoothstep(-.06,.3,q)*max(q+.06,0.);g+=uTint[i]*w*pow(max(dot(reflect(-uLight[i].xyz,N),V),0.),50.)*step(0.,q);}
  vec3 o2=c*l*1.45+wet*g*.4;o2+=uColor*pow(1.-m,3.2)*min(uAir,1.8)*(.08+.4*dot(l,vec3(.33)));
  gl_FragColor=vec4(o2,1.);
  #include <colorspace_fragment>
}`
