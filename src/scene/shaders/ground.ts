/** Sombreadores de lo que se dibuja sobre los mundos: imágenes de satélite, fronteras, retícula y satélites artificiales. */
import { SUNLIGHT } from './earth'

/** Acerca la profundidad a la cámara sin mover el dibujo: así el relieve aumentado no lo tapa. */
const PULL = /* glsl */ `
uniform float uPull;
vec4 pulled(vec4 v){
  vec4 c=projectionMatrix*v;vec4 p=projectionMatrix*vec4(v.xyz*(1.-min(uPull/length(v.xyz),.7)),1.);
  c.z=p.z/p.w*c.w;return c;
}`

export const GROUND_VERT = /* glsl */ `
varying vec2 vUv;varying float vSun;varying vec3 vDir;uniform vec3 uSunLocal;
${PULL}
void main(){
  vUv=uv;vDir=normal;vSun=dot(normal,uSunLocal);
  gl_Position=pulled(modelViewMatrix*vec4(position,1.));
}`
/** De lejos sigue el día y la noche; de cerca, luz uniforme para que siempre se vea el lugar. */
export const GROUND_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uMap;uniform float uAlpha;uniform float uFlat;uniform vec4 uTint;
varying vec2 vUv;varying float vSun;varying vec3 vDir;
#ifdef HUE
uniform sampler2D uBase;
#endif
${SUNLIGHT}
void main(){
  // uTint.w aclara los tonos oscuros sin quemar los claros.
  vec4 t=texture2D(uMap,vUv);
  // Los huecos del mosaico son negros: al interpolar oscurecerían sus bordes.
  vec3 c=t.rgb/max(t.a,.25)*uTint.xyz;c*=uTint.w/(1.+(uTint.w-1.)*c);
#ifdef HUE
  // Mosaico en blanco y negro: el color, y nada más, sale del mapa general.
  vec3 n=normalize(vDir);vec3 b=textureLod(uBase,vec2(atan(n.z,-n.x)/6.2831853,asin(clamp(n.y,-1.,1.))/3.1415927+.5),3.).rgb;
  c*=b/max(dot(b,vec3(.299,.587,.114)),.02);
#endif
#ifdef AIR
  vec3 sun=sunlight(vSun);
#else
  vec3 sun=vec3(1.);
#endif
  vec3 day=c*max(vSun,0.)*smoothstep(-.06,.08,vSun)*sun*1.32+c*.006;
  gl_FragColor=vec4(mix(day,c*1.12,uFlat),uAlpha*t.a);
}`

/** Líneas de grosor fijo en píxeles: cada tramo es un rectángulo orientado hacia la cámara. */
export const LINE_VERT = /* glsl */ `
attribute vec3 aA;attribute vec3 aB;attribute vec3 aK;
uniform vec2 uView;uniform float uWidth;uniform vec3 uCam;
varying float vSide;varying float vFace;varying float vDash;varying float vK;
${PULL}
void main(){
  vec4 va=modelViewMatrix*vec4(aA,1.),vb=modelViewMatrix*vec4(aB,1.);
  vec4 ca=projectionMatrix*va,cb=projectionMatrix*vb;
  vec3 p=mix(aA,aB,position.x);vec4 c=pulled(mix(va,vb,position.x));
  // Un extremo detrás de la cámara daría una dirección sin sentido.
  vec2 d=(cb.xy/max(cb.w,1e-6)-ca.xy/max(ca.w,1e-6))*uView;
  d=length(d)>1e-4?normalize(d):vec2(1.,0.);
  float w=uWidth*.5+1.;
  c.xy+=(vec2(-d.y,d.x)*position.y+d*(position.x*2.-1.)*.35)*w*2./uView*c.w;
  vSide=position.y*w;vFace=dot(p,normalize(uCam-p));vK=aK.x;
  // Trazos solo donde se piden; su longitud va en grados.
  vDash=aK.y>0.?mix(aK.y,aK.z,position.x):-1.;
  gl_Position=ca.w<1e-6||cb.w<1e-6?vec4(2.,2.,2.,1.):c;
}`
export const LINE_FRAG = /* glsl */ `
precision highp float;
uniform vec3 uColor;uniform float uOpacity;uniform float uWidth;uniform float uDash;
varying float vSide;varying float vFace;varying float vDash;varying float vK;
void main(){
  float a=smoothstep(uWidth*.5+.75,uWidth*.5-.75,abs(vSide))*smoothstep(0.,.16,vFace)*vK*uOpacity;
  if(vDash>=0.)a*=smoothstep(.42,.5,abs(fract(vDash/uDash)-.5)*2.);
  if(a<.004)discard;
  gl_FragColor=vec4(uColor,a);
}`

/** Satélites artificiales: puntos que avanzan por su órbita entre un cálculo y el siguiente. */
export const SAT_VERT = /* glsl */ `
attribute vec3 aVel;attribute vec3 aColor;attribute float aTime;attribute float aOn;
uniform float uNow;uniform float uPx;uniform vec3 uSunLocal;
varying vec3 vC;
void main(){
  float r=length(position),w=length(aVel)/r,t=(uNow-aTime)*w;
  vec3 p=position*cos(t)+aVel/max(w,1e-9)*sin(t);
  // En la sombra de la Tierra apenas se ven.
  float b=dot(p,uSunLocal);float shade=b<0.?smoothstep(.96,1.02,length(p-uSunLocal*b)):1.;
  vC=aColor*mix(.4,1.5,shade);
  gl_Position=aOn>.5?projectionMatrix*modelViewMatrix*vec4(p,1.):vec4(2.,2.,2.,1.);
  gl_PointSize=uPx;
}`
export const SAT_FRAG = /* glsl */ `
precision highp float;uniform float uOpacity;varying vec3 vC;
void main(){
  float r=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.45,r);
  if(a<.01)discard;gl_FragColor=vec4(vC*(1.+smoothstep(.5,0.,r)),a*uOpacity);
}`
