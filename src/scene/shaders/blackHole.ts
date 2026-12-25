/**
 * Trazado de rayos alrededor de un agujero negro sin rotación. Unidades: el radio del horizonte es 1.
 * Cada rayo sigue x″ = −1,5 h² x / r⁵, que da exactamente las trayectorias de la luz en la métrica de Schwarzschild.
 */
export const HOLE_FRAG = /* glsl */ `
precision highp float;precision highp samplerCube;
#define R0 32.
uniform samplerCube uSky;uniform vec3 uCam;uniform float uTime;uniform float uFall;uniform float uDark;
uniform float uLens;uniform float uDisc;uniform float uDopp;uniform float uShift;uniform float uJets;uniform float uGrid;
uniform float uTemp;uniform float uSpin;uniform vec4 uStar;uniform vec3 uStarCol;uniform vec4 uDot;uniform vec3 uDotCol;
uniform vec4 uA;uniform vec4 uB;uniform float uTwo;
varying vec3 vRay;
float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=p-i;f*=f*(3.-2.*f);
  return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 heat(float T){
  float t=clamp(T,900.,30000.)/100.;
  vec3 c=vec3(t<66.?1.:1.2929*pow(t-60.,-.1332),t<66.?.39*log(t)-.6318:1.1299*pow(t-60.,-.0755),t>66.?1.:t<19.?0.:.5432*log(t-10.)-1.1963);
  return pow(clamp(c,0.,1.),vec3(2.4))*smoothstep(700.,1700.,T);
}
/** Gas del disco: vetas que giran cada una a su ritmo. Dos fases que se relevan evitan que se enrollen sin fin. */
float streaks(float r,float a){
  float w=sqrt(.5/(r*r*r))*uSpin,s=0.;
  for(int i=0;i<2;i++){float f=fract(uTime*.045+float(i)*.5),b=a-w*(f-.5)*22.;vec3 q=vec3(cos(b)*2.1,sin(b)*2.1,r*2.6+float(i)*17.);s+=(n3(q)*.6+n3(q*vec3(2.3,2.3,2.7))*.4)*(1.-abs(2.*f-1.));}
  return s;
}
vec4 discAt(vec3 q,float lam){
  float r=length(q.xz);if(r<3.||r>15.)return vec4(0.);
  float x=pow(3./r,.75)*pow(max(1.-sqrt(2.9/r),0.),.25)/.49,n=streaks(r,atan(q.z,q.x));
  float grav=sqrt(1.-1./r),g=sqrt(1.-1.5/r)/max(.05,1.-sqrt(.5/(r*r*r))*lam)/grav;
  float k=mix(1.,g,uDopp)*mix(1.,grav,uShift);
  vec3 c=heat(uTemp*x*k)*pow(x,1.7)*pow(k,4.)*(.3+1.7*n*n)*.95;
  float a=smoothstep(3.,3.5,r)*smoothstep(15.,8.5,r)*clamp(.3+1.25*n,0.,1.);
  return vec4(c*a,a*.94);
}
vec3 skyAt(vec3 d){
  vec3 c=textureCube(uSky,d).rgb;
  if(uStar.w<1.){float k=dot(d,uStar.xyz),e=acos(clamp(k,-1.,1.)),w=acos(uStar.w);
    if(k>uStar.w)c=uStarCol*(.35+.65*sqrt(max(0.,1.-(e*e)/(w*w))))*(.9+.2*n3(d*40.));else c+=uStarCol*.3*exp(-(e-w)/max(.012,w*.16));}
  if(uGrid>.5){vec2 g=vec2(atan(d.z,d.x),asin(clamp(d.y,-1.,1.)))*(12./3.14159265),q=abs(fract(g+.5)-.5)/vec2(1.,1.);q.x*=max(.05,sqrt(max(0.,1.-d.y*d.y)));
    float l=smoothstep(.022,.007,min(q.x,q.y));c=c*.35+vec3(.13,.55,.75)*l*.8;}
  return c;
}
vec3 dotGlow(vec3 a,vec3 b){vec3 s=b-a;float z=uDot.w,k=clamp(dot(uDot.xyz-a,s)/max(dot(s,s),1e-6),0.,1.),e=length(a+s*k-uDot.xyz);return uDotCol*(exp(-e*e/(z*z))*1.6+exp(-e/z*1.1)*.22);}
float F(float s){return s-s*s*s/3.;}
/** Gira la dirección hacia el centro un ángulo pequeño: la parte de la curva que queda fuera de la esfera calculada. */
vec3 bend(vec3 v,vec3 p,float a){vec3 t=p-v*dot(p,v);float l=length(t);return l<1e-4?v:normalize(v-t/l*a);}
void main(){
  vec3 d=normalize(vRay),x=uCam;float D=length(x);vec3 up=x/D;
  if(uFall>0.){float c1=-dot(d,up);vec3 t=d+up*c1;float l=length(t),c=(c1-uFall)/(1.-uFall*c1);d=l<1e-5?-up:-up*c+t/l*sqrt(max(0.,1.-c*c));}
  vec3 v=d;float h2=0.;bool curved=uLens>.5;
  if(curved&&uTwo<.5){float c=dot(d,up);v=up*c*sqrt(max(1e-4,1.-1./D))+(d-up*c);vec3 h=cross(x,v);v/=sqrt(max(1e-4,dot(v,v)-dot(h,h)/(D*D*D)));}
  vec3 p=x;bool miss=false;
  if(D>R0){
    vec3 u=normalize(v);vec3 n=cross(p,u);float b=-dot(p,u),m=dot(n,n),k=R0*R0-m,im=1.5/max(sqrt(max(m,0.)),.5);
    if(k<0.||b<0.){miss=true;if(curved)v=bend(u,p,im*(2./3.-F(-b/D)));}
    else{float L=sqrt(k);p+=u*(b-L);if(curved){float s=length(v);v=bend(u,p,im*(F(-L/R0)-F(-b/D)))*s;}}
  }
  vec3 h=cross(p,v);h2=dot(h,h);float lam=-h.y;
  vec3 col=vec3(0.);
  // Un punto brillante fuera de la esfera calculada: basta con los tramos rectos.
  bool afar=uDot.w>0.&&dot(uDot.xyz,uDot.xyz)>R0*R0;
  if(afar&&D>R0)col+=dotGlow(x,miss?x+normalize(v)*200.:p);
 float tr=1.;bool gone=false;
  if(!miss){
    bool out1=false;
    for(int i=0;i<STEPS;i++){
      float r=length(p),near=r;
      if(uTwo>.5){float ra=length(p-uA.xyz),rb=length(p-uB.xyz);if(ra<uA.w||rb<uB.w){gone=true;break;}near=min(max(ra,uA.w*.6),max(rb,uB.w*.6));}
      else if(r<1.004){gone=true;break;}
      if(r>R0*1.001&&dot(p,v)>0.){out1=true;break;}
      float ds=clamp(near*(near<3.?STRIDE*.62:STRIDE),.012,2.4)/max(1.,length(v));
      vec3 a=vec3(0.);
      if(curved){if(uTwo>.5){vec3 e=p-uA.xyz,f=p-uB.xyz,he=cross(e,v),hf=cross(f,v);a=-1.5*(uA.w*dot(he,he)*e/pow(dot(e,e),2.5)+uB.w*dot(hf,hf)*f/pow(dot(f,f),2.5));}else a=-1.5*h2*p/pow(r*r,2.5);}
      vec3 w=v+a*ds*.5,q=p+w*ds;
      if(curved){if(uTwo>.5){vec3 e=q-uA.xyz,f=q-uB.xyz,he=cross(e,w),hf=cross(f,w);a=-1.5*(uA.w*dot(he,he)*e/pow(dot(e,e),2.5)+uB.w*dot(hf,hf)*f/pow(dot(f,f),2.5));w=normalize(w+a*ds*.5);}else w+=-1.5*h2*q/pow(dot(q,q),2.5)*ds*.5;}
      if(uDisc>.5&&p.y*q.y<0.){vec4 c=discAt(mix(p,q,p.y/(p.y-q.y)),lam);col+=tr*c.rgb;tr*=1.-c.a;}
      if(uJets>.5){
        vec3 m=(p+q)*.5;float y=abs(m.y),l=length(q-p);
        if(y>1.1){float wd=.28+.085*y,rr=length(m.xz)/wd;if(rr<2.2){float f=n3(vec3(m.xz*1.6/wd,y*.55-uTime*2.4))*.7+.45;
          // El chorro que viene hacia la cámara se ve más brillante.
          float beam=pow(1./(1.-.72*dot(normalize(v),vec3(0.,-sign(m.y),0.))),2.2);
          col+=tr*vec3(.34,.5,1.)*exp(-rr*rr*1.6)*f*l*.075*beam*smoothstep(1.1,2.2,y)*smoothstep(31.,12.,y);}}
      }
      if(uDot.w>0.&&!afar)col+=tr*dotGlow(p,q)*min(1.,length(q-p)/uDot.w);
      p=q;v=w;
      if(tr<.02)break;
    }
    if(!gone&&!out1&&tr>.02&&length(p)<4.)gone=true;
    if(curved&&!gone){vec3 u=normalize(v);float r=length(p),s=dot(p,u)/r,im=1.5/max(r*sqrt(max(0.,1.-s*s)),.5);v=bend(u,p,im*(2./3.-F(s)));}
  }
  if(afar&&!gone&&!miss)col+=tr*dotGlow(p,p+normalize(v)*200.);
  if(!gone&&tr>.01)col+=tr*skyAt(normalize(v));
  gl_FragColor=vec4(min(col,vec3(24.))*(1.-uDark),1.);
}`
export const HOLE_COPY_FRAG = /* glsl */ `precision highp float;uniform sampler2D uMap;uniform float uFade;varying vec2 vUv;void main(){gl_FragColor=vec4(texture2D(uMap,vUv).rgb,uFade);}`
