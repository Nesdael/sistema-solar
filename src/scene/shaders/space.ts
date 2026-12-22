import { NOISE } from './common'

/** Cielo: Vía Láctea en coordenadas galácticas más nebulosas procedurales tenues. */
export const SKY_VERT = /* glsl */ `
varying vec3 vD;
void main(){vD=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}`
export const SKY_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uMap;uniform mat3 uGal;uniform float uDim;
varying vec3 vD;
${NOISE}
void main(){
  vec3 d=normalize(vD);vec3 g=uGal*d;
  float l=atan(g.y,g.x),b=asin(clamp(g.z,-1.,1.));
  // Vista desde dentro: la longitud galáctica crece hacia la izquierda.
  vec3 c=textureLod(uMap,vec2(.5-l/6.283185,.5+b/3.141593),0.).rgb;
  c=pow(c,vec3(1.1))*3.4;
  float band=exp(-pow(b*3.2,2.));
  vec3 q=g*2.1;q+=vec3(fbm(q+3.,OCT),fbm(q+11.,OCT),fbm(q+23.,OCT))*.7;
  float n=fbm(q,OCT)*.5+.5;float f=fbm(g*5.+n*2.,OCT)*.5+.5;
  float cloud=smoothstep(.52,.95,n*.72+f*.36)*(.25+band);
  vec3 neb=mix(vec3(.05,.09,.19),vec3(.17,.07,.13),smoothstep(.3,.8,f));
  neb=mix(neb,vec3(.03,.13,.15),smoothstep(.55,.9,fbm(g*1.7+40.,OCT)*.5+.5));
  c+=neb*cloud*.13;
  gl_FragColor=vec4(c*uDim,1.);
}`

export const STAR_VERT = /* glsl */ `
attribute float aMag;attribute vec3 aColor;attribute float aDepth;
uniform vec3 uCamWorld;uniform float uPx;uniform float uTime;uniform float uDim;
varying vec3 vC;varying float vA;
void main(){
  // Las estrellas de catálogo están en el infinito; las de relleno tienen paralaje sutil.
  vec3 d=aDepth>0.?normalize(position*aDepth-uCamWorld):position;
  vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*d,1.);gl_Position=p.xyww;
  float f=pow(2.512,-(aMag-2.2));
  float s=clamp(1.15+pow(f,.36)*1.7,1.1,7.);
  gl_PointSize=s*uPx;
  float tw=1.+.1*sin(uTime*1.7+position.x*900.+position.y*500.);
  vA=clamp(pow(f,.5)*1.1,.08,1.7)*tw*uDim;vC=aColor;
}`
export const STAR_FRAG = /* glsl */ `
precision highp float;varying vec3 vC;varying float vA;
void main(){float r=length(gl_PointCoord-.5)*2.;float k=exp(-r*r*4.5);if(k<.02)discard;gl_FragColor=vec4(mix(vC,vec3(1.),k*k*.5)*vA*k*1.6,1.);}`

/** Polvo cósmico: cubo de partículas que se repite alrededor de la cámara. */
export const DUST_VERT = /* glsl */ `
uniform vec3 uCamWorld;uniform float uSize;uniform float uPx;uniform float uTime;varying float vA;
attribute float aSeed;
void main(){
  vec3 q=position*uSize+vec3(sin(uTime*.05+aSeed*6.),cos(uTime*.04+aSeed*9.),sin(uTime*.03+aSeed*4.))*uSize*.01;
  vec3 r=mod(q-uCamWorld+uSize*.5,uSize)-uSize*.5;
  float d=length(r)/uSize;
  vA=smoothstep(.5,.25,d)*smoothstep(.02,.1,d)*(.25+.75*aSeed);
  gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*r,1.);
  gl_PointSize=clamp(uPx*(.35+aSeed)*.55/max(d,.05)*.35,.8,3.2);
}`
export const DUST_FRAG = /* glsl */ `
precision highp float;varying float vA;uniform float uOpacity;
void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(.62,.72,.9)*vA*uOpacity*smoothstep(1.,.0,r),1.);}`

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
precision highp float;uniform float uTime;uniform float uDetail;uniform float uGain;varying vec3 vL;varying vec3 vN;varying vec3 vP;
${NOISE}
uniform float uCut;uniform vec3 uCutX;uniform vec3 uCutZ;uniform vec3 uCenter;
void main(){
  if(uCut>0.){vec3 d=vP-uCenter;if(abs(atan(dot(d,uCutZ),dot(d,uCutX)))<uCut*.5)discard;}
  vec3 p=normalize(vL);float t=uTime*.03;
  vec3 w=vec3(fbm(p*2.2+t,OCT),fbm(p*2.2+7.-t,OCT),fbm(p*2.2+19.+t*.7,OCT));
  float big=fbm(p*3.+w*1.4+t*.4,OCT);
  float fil=1.-abs(snoise(p*6.+w*2.2-t*.6));
  float gran=fbm(p*24.+w*3.+vec3(t*3.),OCT);
  float fine=uDetail>.01?snoise(p*90.+w*6.+t*8.)*uDetail:0.;
  float spots=smoothstep(.36,.62,fbm(p*vec3(2.4,4.,2.4)+31.+t*.08,3))*smoothstep(.75,.25,abs(p.y));
  float h=.52+big*.42+pow(max(fil,0.),5.)*.28+gran*.2+fine*.09-spots*.62;
  vec3 c=mix(vec3(.38,.035,.002),vec3(1.,.26,.025),smoothstep(.0,.45,h));
  c=mix(c,vec3(1.,.58,.13),smoothstep(.38,.72,h));c=mix(c,vec3(1.,.9,.6),smoothstep(.7,1.15,h));
  vec3 V=normalize(cameraPosition-vP);float mu=max(dot(normalize(vN),V),0.);
  // Oscurecimiento del limbo y borde cromosférico.
  c*=mix(.5,1.12,pow(mu,.55));c+=vec3(1.,.28,.05)*pow(1.-mu,3.5)*.7;
  gl_FragColor=vec4(c*uGain,1.);
}`

export const CORONA_VERT = /* glsl */ `
varying vec2 vQ;uniform float uSize;
void main(){vQ=position.xy*uSize;vec4 c=viewMatrix*vec4(modelMatrix[3].xyz,1.);float s=length(modelMatrix[0].xyz);c.xy+=position.xy*uSize*s;gl_Position=projectionMatrix*c;}`
export const CORONA_FRAG = /* glsl */ `
precision highp float;uniform float uTime;uniform float uSize;uniform float uGain;varying vec2 vQ;
${NOISE}
void main(){
  float r=length(vQ);if(r>uSize||r<.55)discard;
  vec2 d=vQ/r;float t=uTime*.05;
  // Turbulencia térmica: el brillo ondula al alejarse de la superficie.
  float heat=snoise(vec3(d*3.5,r*1.6-t*2.5))*.5+snoise(vec3(d*8.,r*3.-t*4.))*.25;
  float str=fbm(vec3(d*2.6,t*.35),4)*.5+.5;float rays=pow(max(snoise(vec3(d*7.,t*.5+r*.12))*.5+.5,0.),2.);
  float x=max(r-1.,0.);
  float glow=exp(-x*3.4)*.95+exp(-x*1.1)*.22*(.55+str)+.035/(.2+x*x);
  glow*=1.+heat*.24;glow+=rays*exp(-x*1.7)*.24*str;
  glow*=smoothstep(uSize,uSize*.4,r)*smoothstep(.9,1.02,r);
  vec3 c=mix(vec3(1.,.36,.1),vec3(1.,.8,.52),exp(-x*2.2));
  gl_FragColor=vec4(c*glow*uGain,1.);
}`

export const PROM_VERT = /* glsl */ `
varying vec2 vU;varying vec3 vL;uniform float uTime;uniform float uSeed;
void main(){vU=uv;vL=position;float k=.5+.5*sin(uTime*.12+uSeed*7.);vec3 p=normalize(position)*(1.+(length(position)-1.)*mix(.7,1.12,k));gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`
export const PROM_FRAG = /* glsl */ `
precision highp float;uniform float uTime;uniform float uSeed;varying vec2 vU;varying vec3 vL;
${NOISE}
void main(){
  float n=fbm(vec3(vU.x*9.-uTime*.22,vU.y*3.,uSeed*10.+uTime*.05)+vL*3.,4)*.5+.5;
  float life=.45+.55*smoothstep(-.3,.6,sin(uTime*.07+uSeed*20.));
  float a=smoothstep(.4,.78,n)*life*smoothstep(0.,.04,vU.x)*smoothstep(1.,.96,vU.x);
  gl_FragColor=vec4(mix(vec3(1.,.16,.03),vec3(1.,.55,.2),n)*a*1.5,1.);
}`

export const SPARK_VERT = /* glsl */ `
attribute float aSeed;uniform float uTime;uniform float uPx;varying float vA;
void main(){
  float t=fract(uTime*(.02+aSeed*.035)+aSeed*17.);vec3 d=normalize(position);
  vec3 sw=cross(d,vec3(0.,1.,0.))*sin(aSeed*40.+t*3.)*.12*t;
  vec4 v=modelViewMatrix*vec4(d*(1.01+t*(1.1+aSeed*1.6))+sw,1.);
  vA=smoothstep(0.,.06,t)*pow(1.-t,2.2);gl_Position=projectionMatrix*v;
  gl_PointSize=clamp(uPx*(1.+aSeed*1.4)*(1.-t*.5),1.,5.);
}`
export const SPARK_FRAG = /* glsl */ `
precision highp float;varying float vA;
void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.,.6,.26)*vA*smoothstep(1.,0.,r)*.8,1.);}`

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
export const ORBIT_VERT = /* glsl */ `
attribute float aT;varying float vT;varying float vD;uniform float uNearFade;
void main(){vT=aT;vec4 v=modelViewMatrix*vec4(position,1.);vD=uNearFade>0.?smoothstep(uNearFade*.12,uNearFade,length(v.xyz)):1.;gl_Position=projectionMatrix*v;}`
export const ORBIT_FRAG = /* glsl */ `
precision highp float;uniform vec3 uColor;uniform float uHead;uniform float uOpacity;varying float vT;varying float vD;
void main(){float d=fract(uHead-vT);gl_FragColor=vec4(uColor*(.17+.83*pow(1.-d,3.5))*uOpacity*vD,1.);}`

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
