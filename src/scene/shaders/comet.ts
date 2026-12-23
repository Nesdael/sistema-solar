/** Cometas: coma, chorros y colas. */
import { NOISE } from './common'

/** Resplandor de gas y polvo alrededor del núcleo, siempre de cara a la cámara. */
export const COMA_FRAG = /* glsl */ `
precision highp float;uniform vec3 uColor;uniform float uAct;uniform float uSize;uniform float uClose;uniform float uTime;varying vec2 vQ;
${NOISE}
void main(){
  float r=length(vQ)/uSize;if(r>1.)discard;
  // De lejos, un punto brillante; de cerca, una bruma que deja ver el núcleo.
  float core=exp(-r*9.)*1.5+.022/(r*r+.02);
  float haze=.034*exp(-r*3.)*(1.+.25*snoise(vec3(vQ*.35,uTime*.05)));
  float g=mix(core,haze,uClose)*smoothstep(1.,.35,r);
  vec3 c=mix(uColor,vec3(1.,.96,.88),(1.-uClose)*exp(-r*14.));
  gl_FragColor=vec4(c*g*uAct,1.);
}`

const POINT = /* glsl */ `
attribute vec4 aRnd;uniform vec3 uAnti;uniform float uLen;uniform float uTime;uniform float uFocal;uniform float uAct;uniform float uClose;varying float vA;
/** Tamaño real en pantalla; los granos que no llegan a un píxel y medio se atenúan en vez de crecer. */
float dot_(vec4 v,float size,float most){float s=size*length(modelMatrix[0].xyz)*uFocal/max(-v.z,1e-9);float k=clamp(s,1.5,most);gl_PointSize=k;return min(1.,(s*s)/(k*k));}
`
/**
 * Cola de polvo. Cada grano salió del núcleo hace un tiempo y la luz lo empuja según su tamaño, así que
 * se abre en abanico y se queda atrás (Finson y Probstein, 1968).
 */
export const DUST_VERT = /* glsl */ `${POINT}
uniform vec3 uBack;uniform float uCurve;
void main(){
  float age=sqrt(fract(aRnd.x+uTime*.004));
  // El polvo no sale de forma continua: las rachas dejan franjas.
  age=mix(age,(floor(age*17.)+.5)/17.,.55*smoothstep(.25,.7,age));
  float push=mix(.16,1.,pow(aRnd.w,.8));float a=6.28318*aRnd.y;
  vec3 up=normalize(cross(uAnti,uBack));
  float x=push*age*age,lag=push*age*age*age*uCurve;
  float w=(.006+.045*age)*sqrt(aRnd.z);
  vec3 p=(uAnti*(x+w*.4*cos(a))+uBack*(lag+w*cos(a))+up*w*sin(a)*.8)*uLen;
  vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;
  // Los granos gruesos, menos empujados, quedan en el borde de atrás y brillan más.
  vA=dot_(v,uLen*(.014+.075*age),150.)*uAct*pow(1.-age,1.6)*(1.2-.6*push)*(1.-.8*uClose)*smoothstep(0.,.05,age)*smoothstep(.0,.06,-v.z/(uLen*length(modelMatrix[0].xyz)));
}`
/** Colas rectas: iones arrastrados por el viento solar y, en algunos cometas, átomos de sodio. Una cinta siempre de cara a la cámara. */
export const ION_VERT = /* glsl */ `
attribute vec2 aAt;uniform vec3 uAnti;uniform float uLen;uniform float uWide;varying vec2 vAt;varying float vFade;
void main(){
  float t=aAt.x;vec4 v=modelViewMatrix*vec4(uAnti*t*uLen,1.);vec3 axis=normalize((modelViewMatrix*vec4(uAnti,0.)).xyz);
  float size=uLen*length(modelMatrix[0].xyz);vec3 side=cross(axis,normalize(v.xyz));float s=length(side);
  v.xyz+=side/max(s,1e-4)*aAt.y*uWide*(.04+pow(t,.75))*size;
  // Vista de punta no hay cinta que enseñar.
  vFade=smoothstep(.02,.25,s)*smoothstep(0.,.05,-v.z/size);vAt=aAt;gl_Position=projectionMatrix*v;
}`
export const ION_FRAG = /* glsl */ `
precision highp float;uniform vec3 uColor;uniform float uGain;uniform float uAct;uniform float uTime;uniform float uRays;varying vec2 vAt;varying float vFade;
${NOISE}
void main(){
  float t=vAt.x,x=vAt.y;
  // Los rayos nacen juntos y ondulan más cuanto más lejos.
  float bend=(snoise(vec3(t*3.-uTime*.05,.3,uTime*.02))*.22+snoise(vec3(t*8.-uTime*.11,4.,0.))*.07)*t*uRays;
  float y=x+bend;
  float rays=.5+.5*snoise(vec3(y*5.5,t*1.3-uTime*.06,2.))+.35*snoise(vec3(y*13.,t*2.4-uTime*.12,7.));
  float knots=.8+.35*snoise(vec3(y*1.5,t*6.-uTime*.2,11.));
  float body=exp(-y*y*5.)*mix(1.,max(0.,rays)*knots,uRays*smoothstep(.02,.2,t));
  float a=body*pow(max(0.,1.-t),1.5)*smoothstep(0.,.02,t)*(1.-smoothstep(.75,1.,abs(x)));
  gl_FragColor=vec4(uColor*a*uGain*uAct*vFade,1.);
}`
export const TAIL_FRAG = /* glsl */ `
precision highp float;uniform vec3 uColor;uniform float uGain;varying float vA;
void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;gl_FragColor=vec4(uColor*vA*uGain*(exp(-r*r*3.)-.05),1.);}`

/** Chorros que brotan de la cara iluminada del núcleo; solo se ven de cerca. */
export const JET_VERT = /* glsl */ `
attribute vec4 aRnd;uniform vec3 uAnti;uniform float uTime;uniform float uPx;uniform float uAct;varying float vA;
vec3 spot(float k){return normalize(fract(sin(vec3(k,k+3.1,k+7.7)*vec3(12.9898,78.233,37.719))*43758.5453)-.5);}
void main(){
  float t=fract(aRnd.x+uTime*(.03+.04*aRnd.w));
  vec3 d=spot(floor(aRnd.y*14.));float lit=smoothstep(-.1,.5,dot(d,-uAnti));
  vec3 j=fract(aRnd.zwx*vec3(7.7,13.1,23.7))-.5;d=normalize(d+j*.28);
  vec3 p=d*(.85+t*7.)+uAnti*t*t*4.5;
  vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;
  gl_PointSize=clamp(uPx*(1.4+7.*t),1.,18.);vA=lit*uAct*pow(1.-t,2.2)*smoothstep(0.,.05,t);
}`
