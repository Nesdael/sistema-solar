import { ECLIPSE, NOISE } from './common'

/** Asteroides: malla con la forma medida más grano, rocas y cráteres generados en tres dimensiones. */
export const ROCK_VERT = /* glsl */ `
varying vec3 vN;varying vec3 vP;varying vec3 vLocal;
void main(){
  vLocal=position;vN=normalize(mat3(modelMatrix)*normal);
  vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;
  gl_Position=projectionMatrix*viewMatrix*w;
}`
export const ROCK_FRAG = /* glsl */ `
precision highp float;
uniform vec3 uLight;uniform vec3 uDark;uniform float uBoulders;uniform float uCraters;uniform float uMetal;uniform float uSeed;
uniform vec3 uSun;uniform float uAmbient;uniform float uDetail;uniform float uClose;uniform mat3 uTurn;
varying vec3 vN;varying vec3 vP;varying vec3 vLocal;
${NOISE}
${ECLIPSE}
vec3 hash3(vec3 p){p=fract(p*vec3(.1031,.103,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
/** Rocas sueltas: bloques de tamaño variado, con la cara de arriba cortada en plano. Ninguna llega a media celda, así que bastan ocho vecinas. */
float boulders(vec3 p){
  vec3 b=floor(p-.5);float h=0.;
  for(int i=0;i<8;i++){
    vec3 c=b+vec3(float(i&1),float((i>>1)&1),float(i>>2));vec3 r=hash3(c+uSeed*5.);
    float R=mix(.12,.44,r.x*r.x);vec3 d=(p-c-.3-r.yzx*.4)*(.8+.5*r);d=reflect(d,normalize(r-.501));
    vec3 q=d*d;float k=1.-max(dot(d,d),1.9*max(q.x,max(q.y,q.z)))/(R*R);
    if(k>0.)h=max(h,min(R*sqrt(k),R*.62+dot(d,r-.5)*1.1));
  }
  return h;
}
float craters(vec3 p){
  vec3 b=floor(p-.5);float h=0.;
  for(int i=0;i<8;i++){
    vec3 c=b+vec3(float(i&1),float((i>>1)&1),float(i>>2));vec3 r=hash3(c+uSeed*9.);
    float R=mix(.1,.42,r.x*r.x);float d=length(p-c-.3-r*.4)/R;
    if(d<1.4)h+=R*(d<1.?(d*d-1.)*.5+.22*smoothstep(.7,1.,d):.22*(1.-smoothstep(1.,1.4,d)));
  }
  return h;
}
float height(vec3 p){
  float h=fbm(p*3.1+uSeed,3)*.05;
  if(uCraters>0.)h+=uCraters*craters(p*4.1+uSeed)*.16;
  if(uBoulders>0.){h+=uBoulders*boulders(p*9.+uSeed)*.05;if(uClose>.01)h+=uClose*uBoulders*boulders(p*27.-uSeed)*.02;}
  if(uClose>.01)h+=uClose*(fbm(p*42.,3)*.005+uBoulders*boulders(p*76.+uSeed)*.007);
  return h;
}
void main(){
  vec3 V=normalize(cameraPosition-vP),L=normalize(uSun),G=normalize(vN),N=G,p=vLocal;
  float tone=smoothstep(-.6,.6,fbm(p*1.7+uSeed*2.,4));
  vec3 col=mix(uDark,uLight,tone);
  if(uDetail>.01){
    float e=mix(.012,.0025,uClose),h=height(p);
    vec3 g=vec3(height(p+vec3(e,0.,0.))-h,height(p+vec3(0.,e,0.))-h,height(p+vec3(0.,0.,e))-h)/e;
    g=uTurn*g;g-=G*dot(g,G);
    N=normalize(G-uDetail*.8*g);
    col*=1.+uDetail*clamp(h*3.,-.2,.2);
    col*=1.+uDetail*.12*snoise(p*31.);
  }
  float g0=dot(G,L),nl=max(dot(N,L),0.)*smoothstep(-.02,.08,g0),nv=max(dot(G,V),0.);
  float sh=eclipse(vP,L),d=mix(nl,nl/(nl+nv+.05)*1.5,.5)*sh;
  vec3 c=col*d*1.35+col*uAmbient*(.4+.6*nv);
  if(uMetal>0.){float s=pow(max(dot(N,normalize(L+V)),0.),18.);c+=uMetal*uLight*s*nl*sh*.8;}
  gl_FragColor=vec4(c,1.);
}`

/** Restos lanzados por DART. Cada grano sale en línea recta y la luz del Sol empuja más a los más finos. */
export const EJECTA_VERT = /* glsl */ `
attribute vec3 aDir;attribute vec4 aRnd;uniform float uT;uniform float uPx;uniform vec3 uAnti;uniform float uKm;varying float vA;
void main(){
  float speed=aRnd.x,acc=aRnd.y;
  vec3 p=position+(aDir*speed*uT+uAnti*.5*acc*uT*uT)*.001;
  vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;
  gl_PointSize=clamp(uPx*(.7+1.5*aRnd.z*aRnd.z),1.,6.);
  // La nube se va aclarando al extenderse; los granos lentos duran más.
  vA=(.35+.65*aRnd.w)*smoothstep(0.,.05,uT)*exp(-uT/(40.+9000./(.02+speed)));
}`
export const EJECTA_FRAG = /* glsl */ `
precision highp float;uniform vec3 uColor;uniform float uGain;varying float vA;
void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(uColor*vA*uGain*exp(-r*r*2.5),1.);}`
