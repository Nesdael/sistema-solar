import { ECLIPSE, NOISE } from './common'

/**
 * Superficie inventada de los mundos sin cartografiar: manchas suaves, cráteres y, si se conoce, una
 * mancha de otro tono. Usa BODY_VERT.
 */
export const ICE_FRAG = /* glsl */ `
precision highp float;
uniform vec3 uLight;uniform vec3 uDark;uniform vec3 uSpot;uniform vec4 uSpotAt;uniform float uCraters;uniform float uRough;uniform float uSeed;
uniform vec3 uSun;uniform float uAmbient;uniform float uDetail;
varying vec3 vN;varying vec3 vP;varying vec3 vLocal;varying vec3 vEast;varying vec3 vNorth;
${NOISE}
${ECLIPSE}
vec3 hash3(vec3 p){p=fract(p*vec3(.1031,.103,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
/** Cuenco con borde levantado. Basta con ocho celdas: ningún cráter llega a media celda. */
float craters(vec3 p){
  vec3 b=floor(p-.5);float h=0.;
  for(int i=0;i<8;i++){
    vec3 c=b+vec3(float(i&1),float((i>>1)&1),float(i>>2));vec3 r=hash3(c+uSeed*7.);
    float R=mix(.12,.42,r.x*r.x);float d=length(p-c-.3-r*.4)/R;
    if(d<1.4)h+=R*(d<1.?(d*d-1.)*.55+.28*smoothstep(.7,1.,d):.28*(1.-smoothstep(1.,1.4,d)));
  }
  return h;
}
float height(vec3 p){
  float h=fbm(p*2.3+uSeed,5)*.06*uRough;
  if(uCraters>0.)h+=uCraters*(craters(p*3.1+uSeed)*.2+craters(p*8.3-uSeed)*.08);
  return h;
}
void main(){
  vec3 V=normalize(cameraPosition-vP),L=normalize(uSun),G=normalize(vN),N=G,p=vLocal;
  float tone=smoothstep(-.55,.6,fbm(p*1.35+uSeed*3.,5)+.35*snoise(p*vec3(1.1,3.2,1.1)-uSeed));
  vec3 col=mix(uDark,uLight,tone);
  if(uSpotAt.w>0.){float s=acos(clamp(dot(p,normalize(uSpotAt.xyz)),-1.,1.))+fbm(p*4.+uSeed,3)*.14;col=mix(uSpot,col,smoothstep(uSpotAt.w*.55,uSpotAt.w,s));}
  if(uDetail>.01){
    float e=.004,h=height(p);
    vec3 E=normalize(cross(vec3(0.,1.,0.),p)+vec3(1e-5,0.,0.)),T=cross(p,E);
    N=normalize(G-uDetail*.55*((height(p+E*e)-h)*vEast+(height(p+T*e)-h)*vNorth)/e);
    col*=1.+uDetail*clamp(h*1.6,-.22,.16);
  }
  float g=dot(G,L),nl=max(dot(N,L),0.)*smoothstep(-.02,.06,g),nv=max(dot(G,V),0.);
  float d=mix(nl,nl/(nl+nv+.05)*1.5,.45)*eclipse(vP,L);
  gl_FragColor=vec4(col*d*1.3+col*uAmbient*(.4+.6*nv),1.);
}`
