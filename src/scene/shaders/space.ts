import { NOISE } from './common'

/** Cielo: Vía Láctea y nebulosas reales, en coordenadas galácticas (ver scripts/build-sky.mjs). */
export const SKY_VERT = /* glsl */ `
varying vec3 vD;
void main(){vD=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}`
export const SKY_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uMap;uniform mat3 uGal;uniform float uDim;
varying vec3 vD;
void main(){
  vec3 g=uGal*normalize(vD);
  float l=atan(g.y,g.x),b=asin(clamp(g.z,-1.,1.));
  // Vista desde dentro: la longitud galáctica crece hacia la izquierda.
  vec3 c=textureLod(uMap,vec2(.5-l/6.283185,.5+b/3.141593),0.).rgb;
  // Junto a los polos de la proyección el mapa se estira: allí solo queda el fondo.
  c*=smoothstep(1.565,1.46,abs(b));
  // Más contraste que en el mapa: nubes de polvo profundas y cielo oscuro lejos del plano.
  float y=max(c.r,max(c.g,c.b));
  c=mix(vec3(dot(c,vec3(.3,.55,.15))),c,1.12)*(.1+.14*smoothstep(0.,.3,y));
  gl_FragColor=vec4(max(c,0.)*uDim,1.);
}`

/** Catálogo real. Están tan lejos que moverse por el sistema solar no cambia su posición. */
export const STAR_VERT = /* glsl */ `
attribute float aMag;attribute vec3 aColor;
uniform float uPx;uniform float uDim;
varying vec3 vC;varying float vA;varying float vK;
void main(){
  vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;
  float f=pow(2.512,-(aMag-2.2));
  float s=clamp(1.5+pow(f,.36)*3.4,1.6,16.);
  gl_PointSize=s*uPx;
  // En las brillantes, un núcleo pequeño y un halo tenue; en las débiles, un solo punto.
  vK=smoothstep(3.,9.,s);
  vA=clamp(pow(f,.5)*1.45,.05,1.7)*uDim;vC=aColor;
}`
export const STAR_FRAG = /* glsl */ `
precision highp float;varying vec3 vC;varying float vA;varying float vK;
void main(){
  float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;
  float core=exp(-r*r*mix(4.,26.,vK)),halo=pow(1.-r,3.)*.2*vK;
  gl_FragColor=vec4((mix(vC,vec3(1.),core*core*.55)*core*1.6+vC*halo)*vA,1.);
}`

/** Polvo cercano: cubo de partículas que se repite alrededor de la cámara. */
export const DUST_VERT = /* glsl */ `
uniform vec3 uCamWorld;uniform float uSize;uniform float uPx;uniform float uTime;uniform vec4 uFocus;varying float vA;
attribute float aSeed;
void main(){
  vec3 q=position*uSize+vec3(sin(uTime*.05+aSeed*6.),cos(uTime*.04+aSeed*9.),sin(uTime*.03+aSeed*4.))*uSize*.01;
  vec3 r=mod(q-uCamWorld+uSize*.5,uSize)-uSize*.5;
  float d=length(r)/uSize;
  vA=smoothstep(.5,.3,d)*smoothstep(.06,.16,d)*(.2+.8*aSeed*aSeed);
  // Delante del mundo enfocado parecerían estrellas vistas a través de él.
  vec3 n=normalize(r);float t=dot(uFocus.xyz,n);
  if(t>0.&&length(uFocus.xyz-n*t)<uFocus.w*1.1)vA=0.;
  gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*r,1.);
  gl_PointSize=uPx*clamp((.5+aSeed)*.17/max(d,.05),1.,1.7);
}`
export const DUST_FRAG = /* glsl */ `
precision highp float;varying float vA;uniform float uOpacity;
void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(.66,.72,.84)*vA*uOpacity*exp(-r*r*3.5),1.);}`

/** Punto que señala un planeta demasiado pequeño para verse. */
export const BEACON_VERT = /* glsl */ `
attribute float aA;attribute float aSize;attribute vec3 aColor;uniform float uPx;varying float vA;varying vec3 vC;
void main(){vA=aA;vC=aColor;gl_Position=aA>.01?projectionMatrix*viewMatrix*vec4(position,1.):vec4(2.,2.,2.,1.);gl_PointSize=(aSize+1.5)*uPx;}`
export const BEACON_FRAG = /* glsl */ `
precision highp float;varying float vA;varying vec3 vC;
void main(){float r=length(gl_PointCoord-.5)*2.;float k=smoothstep(1.,.62,r);if(k*vA<.02)discard;gl_FragColor=vec4(vC*mix(.45,.85,smoothstep(.75,.2,r)),k*vA);}`

/** Estelas del viaje espacial, en espacio de cámara. */
export const WARP_VERT = /* glsl */ `
attribute float aEnd;attribute float aSeed;uniform float uTime;uniform float uWarp;varying float vA;varying float vS;
void main(){
  float z=mod(position.z+uTime*(30.+aSeed*50.),100.);
  float len=(3.+aSeed*16.)*uWarp;
  vec3 p=vec3(position.xy,-100.+z-aEnd*len);
  vA=smoothstep(0.,25.,z)*smoothstep(100.,82.,z)*uWarp*(1.-aEnd);vS=aSeed;
  vec4 c=projectionMatrix*vec4(p,1.);c.z=c.w*.0;gl_Position=c;
}`
export const WARP_FRAG = /* glsl */ `
precision highp float;varying float vA;varying float vS;
void main(){gl_FragColor=vec4(mix(vec3(.55,.75,1.),vec3(1.,.96,.9),vS)*vA*1.1,1.);}`

/** Superficie del Sol: granulación, manchas y filamentos en movimiento. */
export const SUN_VERT = /* glsl */ `
varying vec3 vL;varying vec3 vN;varying vec3 vP;
void main(){vL=position;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`
export const SUN_FRAG = /* glsl */ `
precision highp float;uniform float uTime;uniform float uDetail;uniform float uGran;uniform float uGain;uniform float uStar;uniform vec4 uFlash;varying vec3 vL;varying vec3 vN;varying vec3 vP;
${NOISE}
uniform float uCut;uniform vec3 uCutX;uniform vec3 uCutZ;uniform vec3 uCenter;
vec3 hash3(vec3 p){return fract(sin(vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))))*43758.5453);}
// Granos de convección: 1 en el centro del gránulo, 0 en los canales oscuros que lo rodean.
float granules(vec3 p,float t){
  vec3 i=floor(p-.5),f=p-i;float a=9.,b=9.;
  for(int k=0;k<8;k++){
    vec3 o=vec3(float(k&1),float((k>>1)&1),float((k>>2)&1));
    vec3 r=o+.5+.29*sin(t+6.2831*hash3(i+o))-f;float d=dot(r,r);
    if(d<a){b=a;a=d;}else if(d<b)b=d;
  }
  return smoothstep(-.08,.5,sqrt(b)-sqrt(a));
}
void main(){
  if(uCut>0.){vec3 d=vP-uCenter;if(abs(atan(dot(d,uCutZ),dot(d,uCutX)))<uCut*.5)discard;}
  vec3 p=normalize(vL);float t=uTime*.03;
  vec3 w=vec3(fbm(p*2.2+t,3),fbm(p*2.2+7.-t,3),fbm(p*2.2+19.+t*.7,3));
  float big=fbm(p*3.+w*1.4+t*.4,OCT);
  float fil=1.-abs(snoise(p*6.+w*2.2-t*.6));
  float mid=fbm(p*17.+w*2.5+vec3(t*2.),OCT);
  // Regiones activas en dos franjas de latitud: penumbra, umbra y fáculas brillantes alrededor.
  float act=fbm(p*vec3(2.6,4.4,2.6)+31.+t*.08,3)+mid*.07;
  act*=smoothstep(.72,.45,abs(p.y))*smoothstep(.02,.14,abs(p.y));
  float pen=smoothstep(.33,.4,act),umb=smoothstep(.42,.5,act),fac=smoothstep(.16,.33,act)*(1.-pen);
  // Filamentos: plasma más frío suspendido sobre el disco.
  float cold=pow(max(1.-abs(snoise(p*1.9+w*.8+50.)),0.),22.)*smoothstep(.0,.4,snoise(p*3.1+70.+t*.2));
  float h=.5+big*.42+pow(max(fil,0.),5.)*.2+mid*.26+fac*(.12+mid*.35);
  if(uGran>.01){
    vec3 q=p+w*.012;
    float g=granules(q*34.,t*9.);
    if(uDetail>.01)g=mix(g,g*.55+.5*granules(q*105.+3.,t*16.),uDetail);
    h+=(g-.62)*.27*uGran*(1.-umb*.8);
  }
  h=mix(h,h*.62-.02,pen);h=mix(h,h*.3-.12,umb);h-=cold*.34;
  vec3 c=mix(vec3(.1,.012,.002),vec3(.72,.11,.008),smoothstep(-.05,.34,h));
  c=mix(c,vec3(1.,.34,.04),smoothstep(.28,.56,h));c=mix(c,vec3(1.,.62,.2),smoothstep(.52,.86,h));c=mix(c,vec3(1.,.88,.58),smoothstep(.84,1.25,h));
  // De lejos no se distinguen detalles: solo una estrella blanca y cálida.
  c=mix(c,vec3(1.,.8,.5)*(.86+h*.24),uStar);
  vec3 V=normalize(cameraPosition-vP);float mu=max(dot(normalize(vN),V),0.);
  // Oscurecimiento del limbo y borde cromosférico.
  c*=mix(.42,1.1,pow(mu,.6));c+=vec3(1.,.26,.05)*pow(1.-mu,4.)*.6;
  if(uFlash.w>.001){float k=1.-dot(p,uFlash.xyz);c+=vec3(1.,.66,.34)*uFlash.w*(exp(-k*900.)*3.+exp(-k*160.)*(.55+mid*.9));}
  gl_FragColor=vec4(c*uGain,1.);
}`

export const CORONA_VERT = /* glsl */ `
varying vec2 vQ;uniform float uSize;
void main(){vQ=position.xy*uSize;vec4 c=viewMatrix*vec4(modelMatrix[3].xyz,1.);float s=length(modelMatrix[0].xyz);c.xy+=position.xy*uSize*s;gl_Position=projectionMatrix*c;}`
export const CORONA_FRAG = /* glsl */ `
precision highp float;uniform float uTime;uniform float uSize;uniform float uGain;uniform float uStar;varying vec2 vQ;
${NOISE}
void main(){
  float r=length(vQ);if(r>uSize||r<.55)discard;
  vec2 d=vQ/r;float t=uTime*.05;
  // Turbulencia térmica: el brillo ondula al alejarse de la superficie.
  float heat=snoise(vec3(d*3.5,r*1.6-t*2.5))*.5+snoise(vec3(d*8.,r*3.-t*4.))*.25;
  float str=fbm(vec3(d*2.6,t*.35),4)*.5+.5;float rays=pow(max(snoise(vec3(d*7.,t*.5+r*.12))*.5+.5,0.),2.);
  float x=max(r-1.,0.);
  float glow=exp(-x*mix(5.2,3.6,uStar))*.72+exp(-x*1.5)*.13*(.4+str*1.2)+.006/(.2+x*x);
  // Chorros coronales: alargados y con huecos entre ellos.
  glow*=1.+heat*.24;glow+=rays*exp(-x*1.25)*.3*str*(1.-uStar*.6);
  glow*=smoothstep(uSize,uSize*.4,r)*smoothstep(.9,1.02,r);
  vec3 c=mix(vec3(1.,.44,.2),vec3(1.,.76,.46),exp(-x*2.2));
  gl_FragColor=vec4(c*glow*uGain,1.);
}`

export const PROM_VERT = /* glsl */ `
varying vec2 vU;varying vec3 vL;varying float vF;uniform float uTime;uniform float uSeed;uniform float uGrow;
void main(){vU=uv;vL=position;float k=.5+.5*sin(uTime*.12+uSeed*7.);vec3 p=normalize(position)*(1.+(length(position)-1.)*mix(.7,1.12,k)*uGrow);vec4 v=modelViewMatrix*vec4(p,1.);vF=abs(dot(normalize(normalMatrix*normal),normalize(v.xyz)));gl_Position=projectionMatrix*v;}`
export const PROM_FRAG = /* glsl */ `
precision highp float;uniform float uTime;uniform float uSeed;uniform float uPower;varying vec2 vU;varying vec3 vL;varying float vF;
${NOISE}
void main(){
  float n=fbm(vec3(vU.x*9.-uTime*.22,vU.y*3.,uSeed*10.+uTime*.05)+vL*3.,4)*.5+.5;
  float life=.45+.55*smoothstep(-.3,.6,sin(uTime*.07+uSeed*20.));
  float a=smoothstep(.4,.78,n)*life*smoothstep(0.,.04,vU.x)*smoothstep(1.,.96,vU.x);
  gl_FragColor=vec4(mix(vec3(1.,.16,.03),vec3(1.,.55,.2),n)*a*vF*vF*2.4*uPower,1.);
}`

export const SPARK_VERT = /* glsl */ `
attribute float aSeed;uniform float uTime;uniform float uPx;uniform float uFade;varying float vA;
void main(){
  float t=fract(uTime*(.02+aSeed*.035)+aSeed*17.);vec3 d=normalize(position);
  vec3 sw=cross(d,vec3(0.,1.,0.))*sin(aSeed*40.+t*3.)*.12*t;
  vec4 v=modelViewMatrix*vec4(d*(1.01+t*(1.1+aSeed*1.6))+sw,1.);
  vA=smoothstep(0.,.06,t)*pow(1.-t,2.2)*uFade;gl_Position=projectionMatrix*v;
  gl_PointSize=clamp(uPx*(1.+aSeed*1.4)*(1.-t*.5),1.,5.);
}`
export const SPARK_FRAG = /* glsl */ `
precision highp float;varying float vA;
void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.,.6,.26)*vA*smoothstep(1.,0.,r)*.8,1.);}`

/** Material expulsado en una erupción: parte escapa y parte vuelve a caer. */
export const EJECTA_VERT = /* glsl */ `
attribute vec4 aRnd;uniform float uAge;uniform float uPx;varying float vA;varying float vK;
void main(){
  float t=(uAge-aRnd.x*.3)/(1.-aRnd.x*.3);
  float v=.16+pow(aRnd.y,2.2)*.62;float back=step(aRnd.y,.55);
  float r=1.+max(v*t*1.6-back*v*t*t*1.75,-.05);
  float an=aRnd.z*6.28318+t*1.4;float w=(.02+.3*sqrt(aRnd.w))*(.3+t)*(.75+.25*sin(aRnd.y*30.));
  vec3 p=normalize(vec3(1.,cos(an)*w,sin(an)*w*.7))*r;
  vec4 c=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*c;
  vA=step(0.,t)*smoothstep(0.,.04,t)*pow(max(1.-t,0.),1.4)*step(1.,r);vK=t;
  gl_PointSize=uPx*(1.3+aRnd.w*2.2);
}`
export const EJECTA_FRAG = /* glsl */ `
precision highp float;varying float vA;varying float vK;
void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(mix(vec3(1.,.68,.34),vec3(1.,.2,.05),smoothstep(0.,.6,vK))*vA*smoothstep(1.,0.,r)*.55,1.);}`

/**
 * Cinturones: cada partícula resuelve su órbita kepleriana en la GPU
 * (aproximación de primer orden en la excentricidad).
 */
export const ORBIT_GLSL = /* glsl */ `
uniform float uDays;uniform vec2 uScale;uniform vec3 uSunRel;
vec3 orbit(vec4 el,float phase){
  float M=phase+.01720209895*pow(el.x,-1.5)*uDays;
  float v=M+2.*el.y*sin(M);float r=el.x*(1.-el.y*cos(M));
  float u=v+el.w;float s=sin(u);
  float O=el.w*2.7+phase*1.3;
  vec3 e=vec3(cos(O)*cos(u)-sin(O)*s*cos(el.z),sin(O)*cos(u)+cos(O)*s*cos(el.z),s*sin(el.z));
  return vec3(e.x,e.z,-e.y)*uScale.x*pow(r,uScale.y);
}`
export const BELT_VERT = /* glsl */ `
attribute vec4 aEl;attribute vec4 aRnd;uniform float uTime;uniform float uRock;uniform float uFade;
varying vec3 vN;varying vec3 vP;varying float vT;varying float vFade;
${ORBIT_GLSL}
mat3 rot(vec3 a,float t){float c=cos(t),s=sin(t);vec3 k=a*(1.-c);return mat3(a.x*k.x+c,a.y*k.x+a.z*s,a.z*k.x-a.y*s,a.x*k.y-a.z*s,a.y*k.y+c,a.z*k.y+a.x*s,a.x*k.z+a.y*s,a.y*k.z-a.x*s,a.z*k.z+c);}
void main(){
  vec3 ax=normalize(aRnd.xyz-.5+1e-3);mat3 R=rot(ax,uTime*(.1+aRnd.w*.5)+aRnd.x*6.);
  vec3 c=uSunRel+orbit(aEl,aRnd.y*6.28318);
  float s=uRock*(.35+pow(aRnd.w,5.)*2.6);
  vec3 p=c+R*(position*vec3(1.,.6+aRnd.x*.5,.7+aRnd.z*.4))*s;
  vN=R*normal;vP=p;vT=aRnd.z;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);vFade=uFade;
}`
export const BELT_FRAG = /* glsl */ `
precision highp float;uniform vec3 uSunRel;varying vec3 vN;varying vec3 vP;varying float vT;varying float vFade;
${NOISE}
void main(){vec3 L=normalize(uSunRel-vP);float d=max(dot(normalize(vN),L),0.);
  vec3 c=mix(vec3(.3,.27,.24),vec3(.46,.38,.3),vT);gl_FragColor=vec4(c*(d*1.25+.02)*vFade,1.);}`
export const BELT_POINT_VERT = /* glsl */ `
attribute vec4 aEl;attribute vec4 aRnd;uniform float uPx;uniform float uAlpha;varying float vA;varying float vT;
${ORBIT_GLSL}
void main(){vec4 v=viewMatrix*vec4(uSunRel+orbit(aEl,aRnd.y*6.28318),1.);gl_Position=projectionMatrix*v;gl_PointSize=uPx*(.8+aRnd.w*1.3);vA=uAlpha*(.25+aRnd.w*.75);vT=aRnd.z;}`
export const BELT_POINT_FRAG = /* glsl */ `
precision highp float;uniform vec3 uColA;uniform vec3 uColB;varying float vA;varying float vT;
void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(mix(uColA,uColB,vT)*vA*smoothstep(1.,.2,r),1.);}`

/** Fragmentos de hielo y roca junto a los anillos, en espacio local del planeta. */
export const RING_ROCK_VERT = /* glsl */ `
attribute vec4 aRnd;uniform vec3 uCam;uniform float uCell;uniform float uRock;uniform vec2 uR;uniform sampler2D uRing;uniform float uTime;
varying vec3 vN;varying float vF;varying vec3 vL;varying float vB;varying vec3 vO;
void main(){
  vec2 o=mod(aRnd.xy*uCell-uCam.xz+uCell*.5,uCell)-uCell*.5;
  vec3 c=vec3(uCam.x+o.x,(aRnd.z-.5)*uCell*.035,uCam.z+o.y);
  float r=length(c.xz);float k=(r-uR.x)/(uR.y-uR.x);
  float dens=(k>0.&&k<1.)?textureLod(uRing,vec2(k,.5),0.).a:0.;
  float keep=step(fract(aRnd.w*7.31),dens);
  // Giro propio alrededor de un eje cualquiera.
  vec3 u=normalize(fract(aRnd.yzw*17.3)-.5+1e-3);float a=uTime*(aRnd.w-.5)*.7+aRnd.x*30.;float cs=cos(a),sn=sin(a);vec3 h=u*(1.-cs);
  mat3 R=mat3(u.x*h.x+cs,u.y*h.x+u.z*sn,u.z*h.x-u.y*sn,u.x*h.y-u.z*sn,u.y*h.y+cs,u.z*h.y+u.x*sn,u.x*h.z+u.y*sn,u.y*h.z-u.x*sn,u.z*h.z+cs);
  // Muchos fragmentos pequeños y pocos grandes, como en los anillos reales.
  float s=uRock*(.12+pow(fract(aRnd.w*5.77),9.)*1.7)*keep;
  vec3 q=position*vec3(1.,.55+fract(aRnd.x*9.1)*.4,.65+fract(aRnd.y*7.7)*.35);
  vec3 p=c+R*q*s;vL=p;vN=R*normal;vB=.6+aRnd.y*.55;vO=position*1.7+aRnd.xyz*40.;
  vF=smoothstep(.5,.32,length(o)/uCell);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`
export const RING_ROCK_FRAG = /* glsl */ `
precision highp float;uniform vec3 uSunLocal;uniform float uOpacity;varying vec3 vN;varying float vF;varying vec3 vL;varying float vB;varying vec3 vO;
${NOISE}
void main(){
  float a=vF*uOpacity;if(a<.02)discard;
  float n1=snoise(vO),n2=snoise(vO*2.7+5.),n3=snoise(vO*6.1);
  vec3 N=normalize(vN+vec3(n1,n2,snoise(vO.zxy*2.1))*.38+vec3(n3,-n3,n2)*.14);
  float d=max(dot(N,uSunLocal),0.);
  float b=dot(vL,uSunLocal);float m=length(vL-uSunLocal*b);float sh=b<0.?smoothstep(.95,1.02,m):1.;
  gl_FragColor=vec4(mix(vec3(.62,.54,.45),vec3(.86,.85,.82),smoothstep(-.5,.6,n2+n3*.4))*vB*(d*1.05+.05)*sh,a);
}`

/** Cola de cometa: partículas en dirección antisolar (iones) o rezagadas (polvo). */
export const TAIL_VERT = /* glsl */ `
attribute vec4 aRnd;uniform vec3 uAnti;uniform vec3 uBack;uniform float uLen;uniform float uDust;uniform float uTime;uniform float uPx;uniform float uAct;varying float vA;
void main(){
  float t=fract(aRnd.x+uTime*(.015+.02*aRnd.w)*(uDust>.5?.5:1.));
  float s=t*uLen;float w=(uDust>.5?.17:.035)*uLen*pow(t,.8)+.002*uLen;
  vec3 side=normalize(cross(uAnti,vec3(.13,.97,.2)));vec3 up=cross(side,uAnti);
  float an=aRnd.y*6.28318;float rr=sqrt(aRnd.z)*w;
  vec3 p=uAnti*s+(side*cos(an)+up*sin(an))*rr+uBack*uDust*pow(t,1.7)*uLen*.42;
  p+=side*sin(t*14.-uTime*.6)*w*.18*(1.-uDust);
  vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;
  gl_PointSize=clamp(uPx*(2.+4.*t),1.,10.);
  vA=pow(1.-t,1.7)*smoothstep(0.,.02,t)*uAct*(1.-aRnd.z*.55);
}`
export const TAIL_FRAG = /* glsl */ `
precision highp float;uniform vec3 uColor;uniform float uFade;varying float vA;
void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(uColor*vA*exp(-r*r*3.)*uFade,1.);}`
export const COMA_FRAG = /* glsl */ `
precision highp float;uniform vec3 uColor;uniform float uAct;uniform float uSize;varying vec2 vQ;
void main(){float r=length(vQ)/uSize;float g=exp(-r*7.)*1.1+.02/(r*r+.03)*smoothstep(1.,.3,r);gl_FragColor=vec4(uColor*g*uAct*smoothstep(1.,.5,r),1.);}`

/** Línea orbital con estela: más brillante justo detrás del cuerpo. */
/** Caras del corte de rayos X. */
export const LAYER_VERT = /* glsl */ `varying vec2 vQ;varying vec3 vP;void main(){vQ=position.xy;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`
export const LAYER_FRAG = /* glsl */ `
precision highp float;uniform float uR[6];uniform vec3 uC[6];uniform float uG[6];uniform int uN;uniform int uSel;uniform float uTime;uniform float uOpen;varying vec2 vQ;varying vec3 vP;
${NOISE}
void main(){
  float r=length(vQ);if(r>1.||r>uOpen*1.6)discard;
  int k=0;float inner=0.;
  for(int i=0;i<6;i++){if(i>=uN)break;if(r<=uR[i]){k=i;break;}inner=uR[i];}
  vec3 c=vec3(0.);float g=0.;float outer=1.;
  for(int i=0;i<6;i++){if(i==k){c=uC[i];g=uG[i];outer=uR[i];}}
  float u=(r-inner)/max(outer-inner,1e-4);
  float n=fbm(vec3(vQ*(5.+g*3.),uTime*.04*(.3+g)),5);float n2=fbm(vec3(vQ*22.,uTime*.02),4);
  vec3 col=c*(.82+n*.34+n2*.18)*(1.-u*.24);
  col*=.55+g*1.5;
  float fw=fwidth(r)*1.4;
  float line=smoothstep(fw,0.,abs(r-outer))*.55*step(outer,.995);
  col+=c*line;
  if(uSel>=0){if(uSel==k)col=col*1.35+vec3(.02,.09,.11);else col*=.34;}
  gl_FragColor=vec4(col,1.);
}`
