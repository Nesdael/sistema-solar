/** Regiones del sistema solar: catálogos en órbita, envolturas, corrientes, magnetosferas y cinturones de radiación. */
import { NOISE } from './common'

/** Objetos con su órbita real. Kepler se resuelve en la GPU: unas pocas iteraciones bastan para un punto. */
export const CATALOG_VERT = /* glsl */ `
attribute vec3 aEl;attribute vec3 aAng;attribute float aRnd;
uniform float uDays;uniform float uLead;uniform float uTrojan;uniform vec2 uScale;uniform vec3 uSunRel;uniform float uPx;uniform float uAlpha;varying float vA;varying float vT;
void main(){
  float a=aEl.x,e=aEl.y;
  // Los troyanos avanzan a la par de Júpiter; los demás, según su propio periodo.
  float M=aAng.z+(uTrojan>.5?uLead:.01720209895*pow(a,-1.5)*uDays);
  M=mod(M+3.14159265,6.2831853)-3.14159265;
  float E=e<.8?M+e*sin(M):3.14159265*(M<0.?-1.:1.);
  for(int k=0;k<9;k++)E-=(E-e*sin(E)-M)/(1.-e*cos(E));
  vec2 q=a*vec2(cos(E)-e,sqrt(max(0.,1.-e*e))*sin(E));
  float cw=cos(aAng.y),sw=sin(aAng.y),cO=cos(aAng.x),sO=sin(aAng.x),ci=cos(aEl.z),si=sin(aEl.z);
  vec2 r=vec2(q.x*cw-q.y*sw,q.x*sw+q.y*cw);
  vec3 p=vec3(cO*r.x-sO*r.y*ci,sO*r.x+cO*r.y*ci,r.y*si);float d=length(p);
  vec4 v=viewMatrix*vec4(uSunRel+vec3(p.x,p.z,-p.y)/d*uScale.x*pow(d,uScale.y),1.);
  gl_Position=projectionMatrix*v;gl_PointSize=uPx*(.8+aRnd*1.2);vA=uAlpha*(.35+aRnd*.65);vT=fract(aRnd*7.3);
}`

/** Nube de Oort: discos y esferas de cuerpos nunca vistos. Quietos: tardan millones de años en dar una vuelta. */
export const OORT_VERT = /* glsl */ `
attribute float aRnd;uniform vec3 uSunRel;uniform float uPx;uniform float uAlpha;uniform float uNear;varying float vA;varying float vT;
void main(){vec4 v=viewMatrix*vec4(uSunRel+position,1.);gl_Position=projectionMatrix*v;gl_PointSize=uPx*(.7+aRnd*1.3);
  vA=uAlpha*(.25+aRnd*.75)*smoothstep(uNear*.02,uNear*.25,length(v.xyz));vT=fract(aRnd*5.7);}`

/** Viento solar: sale en todas direcciones, se frena en el choque de terminación y acaba arrastrado hacia la cola. */
export const WIND_VERT = /* glsl */ `
attribute vec4 aRnd;uniform vec3 uNose;uniform float uTime;uniform float uPause;uniform vec2 uScale;uniform vec3 uSunRel;uniform float uPx;uniform float uAlpha;varying float vA;varying float vT;
void main(){
  float z=aRnd.x*2.-1.,f=aRnd.y*6.2831853;vec3 d=vec3(sqrt(max(0.,1.-z*z))*vec2(cos(f),sin(f)),z);
  float s=fract(aRnd.z+uTime*(.05+.02*aRnd.w));float c=dot(d,uNose);
  float ts=86.+22.*(1.-c);float hp=min(420.,uPause/sqrt(max(.02,(1.+c)*.5)));
  float k=max(0.,(s-.55)/.45);
  vec3 p=s<.55?d*mix(2.,ts,s/.55):d*mix(ts,mix(ts,hp,.75),k);
  p-=uNose*k*k*170.*(.4+.6*(1.-c)*.5);
  float r=length(p);vec4 v=viewMatrix*vec4(uSunRel+vec3(p.x,p.z,-p.y)/r*uScale.x*pow(r,uScale.y),1.);
  gl_Position=projectionMatrix*v;gl_PointSize=uPx*(.8+aRnd.w*.8);
  vA=uAlpha*smoothstep(0.,.08,s)*smoothstep(1.,.8,s)*(s<.55?1.:.8);vT=smoothstep(.53,.6,s);
}`

/** Envoltura translúcida: brilla en el borde, como una pompa. */
export const SHELL_VERT = /* glsl */ `
attribute float aFade;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying float vF;
void main(){vec4 v=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=v.xyz;vP=position;vF=aFade;gl_Position=projectionMatrix*v;}`
export const SHELL_FRAG = /* glsl */ `
precision highp float;uniform vec3 uColor;uniform float uOpacity;uniform float uTime;uniform float uGrain;uniform float uFlat;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying float vF;
${NOISE}
void main(){
  float k=1.-abs(dot(normalize(vN),normalize(vV)));
  float n=.72+.28*snoise(vP*uGrain+vec3(0.,uTime*.03,0.));
  float a=(uFlat+pow(max(k,0.),2.6)*.85*n)*vF*uOpacity;if(a<.002)discard;
  gl_FragColor=vec4(uColor*a,1.);
}`

/** Líneas de corriente: trazos que avanzan. Usa el vértice de las órbitas. */
export const FLOW_FRAG = /* glsl */ `
precision highp float;uniform vec3 uColor;uniform float uOpacity;uniform float uWidth;uniform float uTime;uniform float uDash;uniform float uSpeed;uniform float uNearFade;varying float vT;varying vec3 vV;varying float vPx;
void main(){
  float w=uDash>0.?smoothstep(0.,.55,fract(vT*uDash-uTime*uSpeed))*smoothstep(1.,.93,fract(vT*uDash-uTime*uSpeed)):1.;
  float ends=uDash>0.?smoothstep(0.,.12,vT)*smoothstep(1.,.8,vT):1.;
  float vD=uNearFade>0.?smoothstep(uNearFade*.12,uNearFade,length(vV)):1.;
  float a=(uDash>0.?.1+.9*w:1.)*ends*uOpacity*vD*(1.-smoothstep(uWidth-.5,uWidth+.5,abs(vPx)));if(a<.002)discard;
  gl_FragColor=vec4(uColor*a,1.);
}`

/**
 * De radios reales a radios mostrados. En la escala visual las lunas están comprimidas y el
 * campo magnético se comprime igual; cerca del planeta casi no cambia.
 */
const COMPRESS = /* glsl */ `
uniform float uVisual;
float squeeze(float x){if(uVisual<.5)return x;float y=1.7*pow(x,.35);return pow(pow(x,-6.)+pow(y,-6.),-1./6.);}
float expand(float y){if(uVisual<.5)return y;float x=pow(y/1.7,2.857143);return pow(pow(y,6.)+pow(x,6.),1./6.);}
`

/** Líneas de campo: un dipolo encerrado en la magnetopausa y estirado hacia el lado contrario al Sol. */
export const FIELD_VERT = /* glsl */ `
attribute vec4 aLine;attribute float aSide;
uniform vec3 uAxis;uniform vec3 uEast;uniform vec3 uSun;uniform vec3 uShift;uniform float uPause;uniform float uRadius;uniform vec2 uRes;uniform float uHalf;
varying float vPx;varying float vA;varying float vK;
${COMPRESS}
vec3 field(float u,float L,float f){
  float m=u*acos(min(1.,sqrt(1./L)));float cl=cos(m);
  vec3 p=uShift+L*cl*cl*(uAxis*sin(m)+(uEast*cos(f)+cross(uAxis,uEast)*sin(f))*cl);
  float d=length(p);float c=dot(p,uSun)/d;float R=uPause*pow(2./(1.03+c),.58);
  p/=pow(1.+pow(d/R,5.),.2);
  float s=max(0.,-dot(p,uSun))/uPause;p-=uSun*uPause*.75*s*s;
  d=length(p);return p/d*squeeze(d)*uRadius;
}
void main(){
  float L=1.35*pow(1.75*uPause/1.35,aLine.y);
  vec3 a=field(aLine.x,L,aLine.z),b=field(aLine.x+(aLine.x<.99?.012:-.012),L,aLine.z);
  vec4 c=projectionMatrix*modelViewMatrix*vec4(a,1.);vec4 e=projectionMatrix*modelViewMatrix*vec4(b-a,0.);
  vec2 s=(e.xy*c.w-c.xy*e.w)*uRes*(aLine.x<.99?1.:-1.);float l=length(s);vec2 n=l>0.?vec2(-s.y,s.x)/l:vec2(0.,1.);
  c.xy+=n*aSide*uHalf*2./uRes*c.w;gl_Position=c;vPx=aSide*uHalf;vK=aLine.y;vA=aLine.w;
}`
export const FIELD_FRAG = /* glsl */ `
precision highp float;uniform vec3 uColor;uniform vec3 uColorB;uniform float uOpacity;uniform float uWidth;varying float vPx;varying float vA;varying float vK;
void main(){float a=uOpacity*vA*(1.-.45*vK)*(1.-smoothstep(uWidth-.5,uWidth+.5,abs(vPx)));if(a<.002)discard;gl_FragColor=vec4(mix(uColor,uColorB,vK)*a,1.);}`

/** Magnetopausa y arco de choque, con la forma de Shue. La posición trae el ángulo con el Sol y el giro. */
export const PAUSE_VERT = /* glsl */ `
uniform vec3 uSun;uniform float uPause;uniform float uFlare;uniform float uRadius;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying float vF;
${COMPRESS}
vec3 at(float t,float f){
  vec3 e=normalize(cross(uSun,vec3(.03,1.,.02)));vec3 g=cross(e,uSun);
  float r=squeeze(uPause*pow(2./(1.+cos(t)),uFlare));
  return (uSun*cos(t)+(e*cos(f)+g*sin(f))*sin(t))*r*uRadius;
}
void main(){
  float t=position.x,f=position.y;vec3 p=at(t,f);
  vec3 n=cross(at(t+.01,f)-at(max(t-.01,.0),f),at(t,f+.02)-at(t,f-.02));
  if(t<.012)n=uSun;
  vec4 v=modelViewMatrix*vec4(p,1.);vN=normalMatrix*n;vV=v.xyz;vP=p/uRadius;vF=smoothstep(2.55,1.5,t);gl_Position=projectionMatrix*v;
}`

/** Cinturones de Van Allen: se suma lo que hay a lo largo de cada rayo de vista. */
export const BELTS_VERT = /* glsl */ `varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
export const BELTS_FRAG = /* glsl */ `
precision highp float;uniform vec3 uCam;uniform vec3 uAxis;uniform float uOuter;uniform float uOpacity;uniform float uTime;uniform float uSteps;varying vec3 vP;
${COMPRESS}
void main(){
  vec3 d=normalize(vP-uCam);float b=dot(uCam,d),q=dot(uCam,uCam);
  float h=b*b-(q-uOuter*uOuter);if(h<0.)discard;h=sqrt(h);
  float t0=max(0.,-b-h),t1=-b+h;
  // El planeta tapa lo que tiene detrás.
  float g=b*b-(q-1.);if(g>0.&&-b-sqrt(g)>0.)t1=min(t1,-b-sqrt(g));
  float dt=(t1-t0)/uSteps;if(dt<=0.)discard;
  float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
  vec3 s=vec3(0.);
  for(float i=0.;i<48.;i++){
    if(i>=uSteps)break;
    vec3 p=uCam+d*(t0+dt*(i+j));float y=length(p);float r=expand(y);float sn=dot(p,uAxis)/y;float c2=max(1e-3,1.-sn*sn);
    // Capa magnética y latitud: las partículas rebotan entre los dos hemisferios, más densas en el ecuador.
    float L=r/c2;float eq=pow(c2,2.2);
    float in1=smoothstep(1.15,1.45,L)*smoothstep(2.6,1.7,L);
    float out1=smoothstep(2.9,4.2,L)*smoothstep(7.5,4.8,L);
    float up=smoothstep(1.02,1.1,r);
    s+=(vec3(1.,.42,.16)*in1*1.5+vec3(.2,.52,1.)*out1*.85)*eq*up;
  }
  s*=dt*uOpacity;gl_FragColor=vec4(s,1.);
}`

/** Marca de tamaño fijo en pantalla para los puntos de equilibrio. */
export const MARKER_VERT = /* glsl */ `uniform float uPx;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=uPx;}`
export const MARKER_FRAG = /* glsl */ `
precision highp float;uniform vec3 uColor;uniform float uOpacity;
void main(){vec2 p=(gl_PointCoord-.5)*2.;float r=length(p);float d=abs(p.x)+abs(p.y);
  float a=smoothstep(.1,.02,abs(d-.62))+smoothstep(.2,.1,r)+.16*smoothstep(1.,.1,r);gl_FragColor=vec4(uColor*a*uOpacity,1.);}`
