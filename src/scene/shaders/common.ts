/** Fragmentos GLSL compartidos. */

/** Ruido simplex 3D — Ian McEwan / Stefan Gustavson (licencia MIT, webgl-noise). */
export const NOISE = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;}
vec4 mod289(vec4 x){return x-floor(x*(1./289.))*289.;}
vec4 permute(vec4 x){return mod289(((x*34.)+10.)*x);}
float snoise(vec3 v){
  const vec2 C=vec2(1./6.,1./3.);const vec4 D=vec4(0.,.5,1.,2.);
  vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.-g;
  vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));
  vec3 ns=.142857142857*D.wyz-D.xzx;
  vec4 j=p-49.*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.*x_);
  vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.+1.;vec4 s1=floor(b1)*2.+1.;vec4 sh=-step(h,vec4(0.));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=1.79284291400159-.85373472095314*vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(.5-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.);m=m*m;
  return 105.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
float fbm(vec3 p,int oct){float a=.5,s=0.;for(int i=0;i<8;i++){if(i>=oct)break;s+=a*snoise(p);p=p*2.03+17.1;a*=.5;}return s;}
`

/** Sombras de eclipse: esferas ocultadoras con penumbra. */
export const ECLIPSE = /* glsl */ `
uniform vec4 uOcc[4];uniform float uPen[4];uniform int uOccN;
float eclipse(vec3 p,vec3 L){
  float s=1.;
  for(int i=0;i<4;i++){
    if(i>=uOccN)break;
    vec3 d=uOcc[i].xyz-p;float t=dot(d,L);
    if(t<=0.)continue;
    float m=length(d-L*t);
    s*=mix(.015,1.,smoothstep(uOcc[i].w-uPen[i],uOcc[i].w+uPen[i],m));
  }
  return s;
}
`

/** Relieve medido (scripts/build-relief.mjs). Con RELIEF, la malla se deforma y el terreno proyecta sombra. */
const RELIEF_HEIGHT = /* glsl */ `
#ifdef RELIEF
uniform sampler2D uHeight;uniform vec2 uHeightR;uniform float uReliefK;
float heightAt(vec2 uv,float lod){return mix(uHeightR.x,uHeightR.y,textureLod(uHeight,uv,lod).r)*uReliefK;}
#endif
`
export const RELIEF = /* glsl */ `
${RELIEF_HEIGHT}
#ifdef RELIEF
uniform sampler2D uSlopes;uniform float uSlopeMax;
/** Pendientes este y norte, guardadas en la mitad superior e inferior del mismo mapa. */
vec2 slopeAt(vec2 uv){
  float v=clamp(uv.y,.002,.998)*.5;
  return (vec2(texture2D(uSlopes,vec2(uv.x,v+.5)).r,texture2D(uSlopes,vec2(uv.x,v)).r)*255.-128.)/127.*uSlopeMax*uReliefK;
}
#if RELIEF_STEPS>0
/** Sombra del terreno: sigue el rayo hacia el Sol y compara su altura con la del suelo, con la curvatura incluida. */
float reliefShadow(vec3 n,vec2 uv,vec3 L){
  // Entre los vértices de una malla sencilla, n queda por debajo de la esfera.
  vec3 p=normalize(n)*(1.+heightAt(uv,0.)+.00015);float t=.005,k=1.;
  float grow=pow(36.,1./float(RELIEF_STEPS));
  for(int i=0;i<RELIEF_STEPS;i++){
    vec3 q=p+L*t;float r=length(q);q/=r;
    vec2 u=vec2(atan(q.z,-q.x)/6.2831853,asin(clamp(q.y,-1.,1.))/3.1415927+.5);
    k=min(k,(r-1.-heightAt(u,0.))/t*28.);
    if(k<=0.||r>1.+uHeightR.y*uReliefK)break;
    t*=grow;
  }
  return clamp(k,0.,1.);
}
#endif
#endif
`

export const BODY_VERT = /* glsl */ `
${RELIEF_HEIGHT}
varying vec2 vUv;varying vec3 vN;varying vec3 vP;varying vec3 vLocal;varying vec3 vEast;varying vec3 vNorth;
void main(){
  vUv=uv;vLocal=normalize(position);
  mat3 nm=transpose(inverse(mat3(modelMatrix)));
  vN=normalize(nm*normal);
  vec3 e=cross(vec3(0.,1.,0.),vLocal);e=length(e)>1e-4?normalize(e):vec3(1.,0.,0.);
  vEast=normalize(mat3(modelMatrix)*e);vNorth=normalize(cross(vN,vEast));
  vec3 pos=position;
#ifdef RELIEF
  pos*=1.+heightAt(uv,1.);
#endif
  vec4 w=modelMatrix*vec4(pos,1.);vP=w.xyz;
  gl_Position=projectionMatrix*viewMatrix*w;
}`

/** Corte de rayos X: descarta una cuña alrededor del eje local del corte. */
export const CUT = /* glsl */ `
uniform float uCut;uniform vec3 uCutX;uniform vec3 uCutY;uniform vec3 uCutZ;uniform vec3 uCenter;
bool inCut(vec3 p){
  if(uCut<=0.)return false;
  vec3 d=p-uCenter;
  return abs(atan(dot(d,uCutZ),dot(d,uCutX)))<uCut*.5;
}
`
