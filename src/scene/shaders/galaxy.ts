/** Galaxias en volumen. El cubo guarda, en raíz cuadrada, estrellas viejas, jóvenes, polvo y nebulosas; Z va comprimida (`uFlat`). */
export const ISLAND_FRAG = /* glsl */ `
precision highp float;precision highp sampler3D;
uniform sampler3D uVol;uniform sampler3D uFine;uniform vec3 uCam;uniform vec3 uA;uniform vec3 uB;uniform vec3 uC;uniform float uGain;uniform float uDust;uniform float uFade;uniform float uFlat;uniform vec2 uTurn;
varying vec3 vRay;
void main(){
  vec3 half3=vec3(1.,1.,uFlat),d=normalize(vRay),o=uCam,q=1./(d+vec3(equal(d,vec3(0.)))*1e-6),m=(-half3-o)*q,n=(half3-o)*q,lo=min(m,n),hi=max(m,n);
  float a=max(max(lo.x,lo.y),max(lo.z,0.)),b=min(hi.x,min(hi.y,hi.z));
  gl_FragColor=vec4(0.,0.,0.,1.);
  if(b<=a)return;
  float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),base=min(3.4/float(STEPS),(b-a)*1.7/float(STEPS)),inside=1.-step(.001,a),t=a+j*base*.7;
  vec3 sum=vec3(0.),T=vec3(1.);
  for(int i=0;i<STEPS;i++){
    vec3 p=o+d*t;p.xy=mat2(uTurn.x,-uTurn.y,uTurn.y,uTurn.x)*p.xy;
    float f1=textureLod(uFine,p*2.3,0.).r-.5,f2=textureLod(uFine,p.yzx*6.,0.).r-.5;
    vec4 v=textureLod(uVol,vec3(p.xy+vec2(f1*.012+f2*.008,f2*.012-f1*.01),p.z/uFlat)*.5+.5,0.);v*=v;
    // Pasos cortos en el plano del disco y cerca de la cámara.
    float plane=smoothstep(.12,.0,abs(p.z)-.01),dt=min(base*mix(1.5,.6,max(plane*step(.01,uFlat),smoothstep(.01,.2,v.r+v.g+v.b))),mix(9.,.008+t*.3,inside));
    float f=.5+(f1+f2)*.5;
    f=mix(f,textureLod(uFine,p.zxy*19.,0.).r,.45*smoothstep(1.3,.3,t));
    float g=.6+.8*smoothstep(.25,.8,f);
    // Al entrar, la luz difusa cercana se convierte en estrellas sueltas.
    float close=mix(1.,smoothstep(.0,.22,t)*.9+.1,inside);
    vec3 s=v.b*g*g*uDust*close*vec3(.72,1.,1.42),k=exp(-s*dt),em=(uA*v.r+uB*v.g*g+uC*v.a*g*g)*uGain*close;
    sum+=T*em*mix(vec3(dt),(1.-k)/max(s,vec3(1e-3)),step(1e-3,s));T*=k;
    if(T.g<.012)break;
    t+=dt;if(t>b)break;
  }
  float L=max(sum.r,max(sum.g,sum.b));sum*=(1.-exp(-L))/max(L,1e-4);
  gl_FragColor=vec4(sum*uFade,mix(1.,dot(T,vec3(.3,.5,.2)),uFade));
}`

const DUST_TO = /* glsl */ `
float dustTo(vec3 p,vec3 r,float d){
  float tau=0.,run=min(d,1.);
  for(int i=0;i<8;i++){vec3 q=p-r/d*run*(float(i)+.6)/8.;q.xy=mat2(uTurn.x,-uTurn.y,uTurn.y,uTurn.x)*q.xy;q.z/=uFlat;vec3 k=step(abs(q),vec3(1.));float v=textureLod(uVol,q*.5+.5,0.).b;tau+=v*v*k.x*k.y*k.z;}
  return exp(-tau*run*uDust*.1);
}`
/** Estrellas representativas. `aKind`: 0 gira según su distancia al centro, 1 con los brazos, 2 cúmulo globular. */
export const ISLAND_STAR_VERT = /* glsl */ `
precision highp sampler3D;
attribute vec3 aCol;attribute vec2 aInfo;uniform sampler3D uVol;uniform vec3 uCam;uniform mat3 uToScene;uniform float uPx;uniform float uFade;uniform float uDust;uniform float uFlat;uniform vec2 uTurn;uniform float uTime;varying vec3 vC;
${DUST_TO}
void main(){
  vec3 p=position;
  // Velocidad casi igual a todas las distancias: las de dentro dan la vuelta antes.
  if(aInfo.y<1.5){float w=aInfo.y<.5?uTime*.5/max(length(p.xy),.09):0.;vec2 c=aInfo.y<.5?vec2(cos(w),sin(w)):uTurn;p.xy=mat2(c.x,c.y,-c.y,c.x)*p.xy;}
  vec3 r=p-uCam;float d=max(length(r),1e-4);
  vec4 g=projectionMatrix*vec4(mat3(viewMatrix)*(uToScene*(r/d)),1.);gl_Position=g.xyww;
  float k=clamp(1.5/d,.12,9.);
  gl_PointSize=uPx*clamp((1.1+aInfo.x*4.)*sqrt(k),1.1,9.);
  vC=aCol*dustTo(p,r,d)*(.1+aInfo.x*1.5)*clamp(k,.1,3.)*uFade*smoothstep(.0,.01,d);
}`

/** Al entrar: estrellas generadas alrededor de la cámara, repetidas en una celda y tan juntas como indique el cubo. */
export const ISLAND_NEAR_VERT = /* glsl */ `
precision highp sampler3D;
attribute vec4 aSeed;uniform sampler3D uVol;uniform vec3 uCam;uniform vec3 uA;uniform vec3 uB;uniform mat3 uToScene;uniform float uPx;uniform float uFade;uniform float uDust;uniform float uFlat;uniform vec2 uTurn;varying vec3 vC;
${DUST_TO}
void main(){
  // Dos celdas, una grande y otra pequeña, para que siempre haya estrellas cerca.
  float side=aSeed.w<.5?.05:.24;
  vec3 r=(fract(position-uCam/side)-.5)*side,p=uCam+r;float d=max(length(r),1e-6);
  vec3 q=p;q.xy=mat2(uTurn.x,-uTurn.y,uTurn.y,uTurn.x)*q.xy;q.z/=uFlat;
  vec4 v=textureLod(uVol,q*.5+.5,0.);v*=v;vec3 k3=step(abs(q),vec3(1.));
  float rho=(v.r+v.g*1.6)*k3.x*k3.y*k3.z,on=smoothstep(aSeed.x*aSeed.x*.22,aSeed.x*aSeed.x*.22+.02,rho);
  vec4 g=projectionMatrix*vec4(mat3(viewMatrix)*(uToScene*(r/d)),1.);gl_Position=on>.01?g.xyww:vec4(2.,2.,2.,1.);
  float x=d/side,lum=pow(aSeed.y,7.);
  gl_PointSize=uPx*clamp((1.+lum*3.)*(1.+.12/max(x,.03)),1.1,8.);
  vec3 c=mix(uA,uB,step(aSeed.z,v.g*1.6/max(rho,1e-4)));
  vC=mix(c,vec3(1.),.25)*on*(.14+lum*1.1)*(1.+.05/max(x*x,.004)*.4)*smoothstep(.5,.3,x)*smoothstep(.0,.03,x)*uFade*dustTo(p,r,d);
}`
export const ISLAND_DOT_FRAG = /* glsl */ `
precision highp float;varying vec3 vC;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(min(vC,vec3(3.))*exp(-r*r*3.5)*smoothstep(1.,.75,r),1.);}`
