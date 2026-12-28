/** Más allá del sistema solar. Todo se coloca respecto a la cámara y se pinta en el fondo, sin profundidad. */

/** Vía Láctea en volumen: se recorre la línea de visión dentro del disco sumando luz y restando la que tapa el polvo. */
export const GALAXY_VERT = /* glsl */ `
varying vec3 vRay;uniform mat3 uToGal;uniform mat4 uInvProj;
void main(){vec4 v=uInvProj*vec4(position.xy,-1.,1.);vRay=uToGal*(transpose(mat3(viewMatrix))*(v.xyz/v.w));gl_Position=vec4(position.xy,1.,1.);}`
export const GALAXY_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uGalaxy;uniform vec3 uCam;uniform float uFade;uniform vec2 uBar;
varying vec3 vRay;
const float R=17.,H=1.7;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){
  vec3 d=normalize(vRay),o=uCam;
  // Corte del rayo con el cilindro que contiene el disco.
  float dz=abs(d.z)<1e-5?1e-5:d.z,t0=(-H-o.z)/dz,t1=(H-o.z)/dz,a=min(t0,t1),b=max(t0,t1);
  float A=max(dot(d.xy,d.xy),1e-8),B=dot(o.xy,d.xy),C=dot(o.xy,o.xy)-R*R,D=B*B-A*C;
  if(D<0.)discard;
  D=sqrt(D);a=max(max(a,(-B-D)/A),0.);b=min(b,(-B+D)/A);
  if(b<=a)discard;
  float n=float(STEPS),L=b-a,j=hash(gl_FragCoord.xy);
  vec3 sum=vec3(0.),T=vec3(1.);
  // Los pasos se juntan cerca del plano, donde está casi todo.
  float mid=clamp(-o.z/dz,a,b);
  // Casi en el mismo plano, el cruce salta de un extremo al otro: se reparte desde el principio para que no se vea una raya.
  mid=mix(mid,a,max(smoothstep(3.,8.,mid-a),smoothstep(.3,.08,abs(o.z))));
  float prev=a;
  for(int i=0;i<STEPS;i++){
    float x=(float(i)+j)/n,s=x*2.-1.;
    float w=s<0.?mid-(mid-a)*pow(-s,1.7):mid+(b-mid)*pow(s,1.7);
    float dt=max(w-prev,0.);prev=w;
    vec3 p=o+d*w;float z=abs(p.z);
    vec4 m=textureLod(uGalaxy,p.xy/(2.*R)+.5,0.);m*=m;
    float thin=exp(-z/.11),old=exp(-z/.34);
    // Bulbo alargado con forma de cacahuete, visto de canto.
    vec2 q=vec2(dot(p.xy,uBar),dot(p.xy,vec2(-uBar.y,uBar.x)));
    float e=length(vec3(q.x/1.75,q.y/.8,z/(.55+.22*smoothstep(0.,1.6,abs(q.x))))),bul=exp(-e*1.9)*1.5;
    vec3 em=vec3(1.,.8,.55)*(m.r*old*1.25+bul)+vec3(.55,.72,1.)*m.g*thin*2.4+vec3(1.,.3,.42)*m.a*thin*2.2;
    vec3 ext=vec3(.75,1.05,1.5)*m.b*exp(-z/.09)*3.4;
    sum+=T*em*dt;T*=exp(-ext*dt);
    if(T.g<.02)break;
  }
  gl_FragColor=vec4(sum*uFade,1.);
}`

/** Estrellas representativas del disco. */
export const DISC_STAR_VERT = /* glsl */ `
attribute vec4 aCol;uniform vec3 uCam;uniform mat3 uToScene;uniform float uPx;uniform float uFade;uniform float uDist;varying vec3 vC;
void main(){
  vec3 r=position*UNIT-uCam;float d=max(length(r),.02);
  vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*(uToScene*(r/d)),1.);gl_Position=p.xyww;
  float a=aCol.a*aCol.a;
  gl_PointSize=uPx*clamp(1.1+a*1.6*uDist/d,1.,3.2);
  vC=aCol.rgb*aCol.rgb*(.05+a*.5)*clamp(uDist/d,.25,1.8)*uFade*smoothstep(.05,.5,d);
}`
export const DOT_FRAG = /* glsl */ `
precision highp float;varying vec3 vC;
void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC*exp(-r*r*3.),1.);}`

/** Disco de una galaxia espiral cercana, con el mapa de la nuestra. */
export const SPIRAL_VERT = /* glsl */ `
uniform vec3 uRel;uniform mat3 uAxes;uniform mat3 uToScene;varying vec2 vP;
void main(){vP=position.xy;vec3 r=uRel+uAxes*position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*(uToScene*r),1.);gl_Position=p.xyww;}`
export const SPIRAL_FRAG = /* glsl */ `
precision highp float;uniform sampler2D uGalaxy;uniform float uFade;uniform float uYoung;varying vec2 vP;
void main(){
  float r=length(vP);if(r>1.)discard;
  vec4 m=texture2D(uGalaxy,vP*.5+.5);m*=m;
  // Sin barra: el centro se dibuja como un bulbo redondo.
  float c=smoothstep(.12,.3,r);m.b*=c;
  vec3 em=vec3(1.,.8,.55)*(m.r*mix(.25,1.,c)+exp(-r*17.)*1.3*(1.3-uYoung))+vec3(.55,.72,1.)*m.g*(.35+uYoung)+vec3(1.,.3,.42)*m.a*uYoung;
  gl_FragColor=vec4(em*exp(-vec3(.75,1.05,1.5)*m.b*1.6)*1.5*uFade*smoothstep(1.,.8,r),1.);
}`

/** Galaxias reales: un punto a lo lejos y una mancha con su forma al acercarse. */
export const GALAXIES_VERT = /* glsl */ `
attribute vec2 aKind;uniform vec3 uCam;uniform mat3 uToScene;uniform float uPx;uniform float uFade;uniform float uDist;uniform float uFocal;uniform vec4 uHide;uniform vec4 uVoid;uniform float uClear;
#ifdef GROW
uniform float uGrow;
#else
#define uGrow 1.
#endif
varying vec3 vC;varying float vS;varying vec3 vE;
void main(){
  vec3 r=position*SCALE-uCam;float d=max(length(r),1e-3);
  vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*(uToScene*(r/d)),1.);gl_Position=p.xyww;
  // Luminosidad y tipo morfológico del catálogo; tamaño según la luminosidad.
  float L=aKind.x*6.+7.,T=aKind.y*12.7,spiral=smoothstep(-1.,2.,T);
  float size=uGrow*.006*pow(10.,(L-10.)*.42),px=size/d*uFocal;
  float seed=fract(sin(dot(position.xy,vec2(12.9,78.2)))*43758.5);
  vS=smoothstep(3.,9.,px);
  gl_PointSize=uPx*clamp(px*2.4,1.35+.9*smoothstep(10.,11.4,L),110.);
  vE=vec3(cos(seed*6.283),sin(seed*6.283),mix(.75,.25+.7*fract(seed*7.3),spiral));
  float bright=clamp(pow(10.,(L-10.6)*.38),.16,1.6)*clamp(pow(uDist/d,1.15),.03,1.5);
  vC=mix(vec3(1.,.76,.5),vec3(.66,.8,1.),spiral*.85)*bright*uFade*mix(.62,.5,vS);
  // La que se dibuja en volumen no se repite: está en la misma dirección desde aquí, aunque el catálogo le dé otra distancia.
  float far=length(position)*SCALE,own=length(uHide.xyz);
  if(uHide.w>0.&&dot(position*SCALE,uHide.xyz)>.99997*far*own&&far>own*.5&&far<own*1.9)vC*=1.-uHide.w;
  // Al visitar el vacío se atenúa lo que queda delante y detrás: si no, parecería lleno.
  vec3 toVoid=uVoid.xyz-uCam,ax=normalize(toVoid);float off=length(r-ax*dot(r,ax)),wide=uVoid.w*max(dot(r,ax),0.)/length(toVoid);
  float clear=1.-.9*uClear*smoothstep(wide*1.02,wide*.9,off)*smoothstep(uVoid.w*.98,uVoid.w*1.02,length(r-toVoid));
  vC*=clear;
}`
export const GALAXIES_FRAG = /* glsl */ `
precision highp float;varying vec3 vC;varying float vS;varying vec3 vE;
void main(){
  vec2 q=(gl_PointCoord-.5)*2.;float r=length(q),far=exp(-r*r*3.);
  vec2 e=vec2(dot(q,vE.xy),dot(q,vec2(-vE.y,vE.x))/vE.z);float s=length(e),near=(exp(-s*4.2)*1.2+exp(-s*22.))*smoothstep(1.,.75,r);
  gl_FragColor=vec4(vC*mix(far,near,vS),1.);
}`

/** Red cósmica: el mismo cubo repetido alrededor, sin la parte que ya cubre el catálogo real. */
export const WEB_VERT = /* glsl */ `
attribute vec3 aCell;attribute vec4 aPt;uniform vec3 uCam;uniform mat3 uToScene;uniform float uPx;uniform float uFade;uniform float uDist;uniform float uInner;uniform vec4 uVoid;uniform float uClear;varying vec3 vC;
void main(){
  vec3 q=(aPt.xyz+aCell)*SIDE;float o=length(q);
  vec3 r=q-uCam;float d=max(length(r),1.);
  vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*(uToScene*(r/d)),1.);gl_Position=p.xyww;
  float a=smoothstep(SIDE,SIDE*.72,o)*smoothstep(uInner*.75,uInner*1.25,o);
  a*=smoothstep(.12,.75,aPt.w)+.03;
  // El vacío de Boötes es real: la red generada le deja su hueco.
  a*=smoothstep(uVoid.w*.8,uVoid.w*1.05,length(q-uVoid.xyz));
  // Al visitar el vacío se atenúa lo que queda delante y detrás: si no, parecería lleno.
  vec3 toVoid=uVoid.xyz-uCam,ax=normalize(toVoid);float off=length(r-ax*dot(r,ax)),wide=uVoid.w*max(dot(r,ax),0.)/length(toVoid);
  float clear=1.-.9*uClear*smoothstep(wide*1.02,wide*.9,off)*smoothstep(uVoid.w*.98,uVoid.w*1.02,length(r-toVoid));
  a*=clear;
  if(a<.01)gl_Position=vec4(2.,2.,2.,1.);
  gl_PointSize=uPx*clamp(1.5*uDist/d,1.,2.4);
  vC=mix(vec3(.42,.5,1.),vec3(1.,.8,.7),smoothstep(.45,1.,aPt.w))*a*clamp(pow(uDist/d,1.6),.04,1.4)*.2*uFade;
}`

/** Cuásares reales, en miles de megapársecs. */
export const QUASAR_VERT = /* glsl */ `
uniform vec3 uCam;uniform mat3 uToScene;uniform float uPx;uniform float uFade;varying vec3 vC;
void main(){
  vec3 q=position*SCALE,r=q-uCam;float d=max(length(r),1.);
  vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*(uToScene*(r/d)),1.);gl_Position=p.xyww;
  gl_PointSize=uPx*1.7;
  // Más lejos, más atrás en el tiempo: de azulado a rojizo.
  vC=mix(vec3(.62,.8,1.),vec3(1.,.55,.36),smoothstep(2000.,8500.,length(q)))*.34*uFade;
}`

/** Fondo cósmico de microondas: la cáscara más lejana que se puede ver. */
export const CMB_VERT = /* glsl */ `
uniform vec3 uCam;uniform mat3 uToScene;varying vec3 vN;varying vec3 vR;
void main(){vN=position;vR=position-uCam;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*(uToScene*vR),1.);gl_Position=p.xyww;}`
export const CMB_FRAG = /* glsl */ `
precision highp float;uniform sampler2D uCmb;uniform float uFade;varying vec3 vN;varying vec3 vR;
void main(){
  vec3 n=normalize(vN);float t=texture2D(uCmb,vec2(atan(n.y,n.x)/6.2831853+.5,.5+asin(clamp(n.z,-1.,1.))/3.14159265)).r;
  t=smoothstep(.22,.78,t);
  vec3 c=t<.5?mix(vec3(.02,.07,.32),vec3(.2,.42,.55),t*2.):mix(vec3(.2,.42,.55),vec3(.95,.42,.12),t*2.-1.);
  float f=abs(dot(n,normalize(vR)));
  // Translúcida de frente y más densa en el borde, para que se vea lo que hay dentro.
  gl_FragColor=vec4(c*uFade*(gl_FrontFacing?.1+.75*pow(1.-f,2.5):.2),1.);
}`

/** Límite aproximado de una región: solo se insinúa el borde. */
export const SHELL_FRAG = /* glsl */ `
precision highp float;uniform float uFade;varying vec3 vN;varying vec3 vR;
void main(){float f=pow(1.-abs(dot(normalize(vN),normalize(vR))),3.);gl_FragColor=vec4(vec3(.32,.5,.95)*f*.2*uFade,1.);}`
export const SHELL_VERT = /* glsl */ `
uniform vec3 uCam;uniform vec3 uAt;uniform vec3 uSize;uniform mat3 uToScene;varying vec3 vN;varying vec3 vR;
void main(){vN=position/uSize;vR=uAt+position*uSize-uCam;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*(uToScene*vR),1.);gl_Position=p.xyww;}`
