/** Estrellas y planetas de otros sistemas. Los planetas son una recreación: su aspecto real no se conoce. */
import { NOISE } from './common'

export const STAR_BODY_VERT = /* glsl */ `
varying vec3 vL;varying vec3 vN;varying vec3 vP;
void main(){vL=position;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`
/** `uCell`: tamaño de las celdas de convección, enormes en las gigantes. `uSpot`: manchas. `uGlow`: 1 si solo se ve como un punto. */
export const STAR_BODY_FRAG = /* glsl */ `
precision highp float;uniform float uTime;uniform vec3 uTint;uniform float uCell;uniform float uSpot;uniform float uRough;uniform float uGlow;varying vec3 vL;varying vec3 vN;varying vec3 vP;
${NOISE}
void main(){
  vec3 p=normalize(vL);float t=uTime*.03;
  vec3 w=vec3(fbm(p*uCell*.5+t,3),fbm(p*uCell*.5+7.-t,3),fbm(p*uCell*.5+19.+t*.7,3));
  float big=fbm(p*uCell+w*1.4+t,OCT),fine=fbm(p*uCell*5.+w*3.-t*2.,3);
  float h=.5+big*.62*uRough+fine*.2*uRough;
  float spot=smoothstep(.34,.6,fbm(p*vec3(2.2,3.4,2.2)+41.+t*.1,3))*smoothstep(.95,.5,abs(p.y))*uSpot;
  float cool=1.-uTint.b;vec3 deep=uTint*uTint*mix(vec3(.8,.8,.85),vec3(.5,.26,.16),cool),hot=mix(uTint,vec3(1.),mix(.2,.1,cool));
  vec3 c=mix(deep,uTint,smoothstep(.12,.52,h));c=mix(c,hot,smoothstep(.5,.95,h));
  c*=1.-spot*.72;
  float mu=max(dot(normalize(vN),normalize(cameraPosition-vP)),0.);
  // Oscurecimiento del limbo: el borde se ve más frío.
  c*=mix(vec3(.3,.22,.18)+uTint*.12,vec3(1.08),pow(mu,.55));c+=uTint*pow(1.-mu,4.)*.35;
  c=mix(c,hot*1.25,uGlow);
  gl_FragColor=vec4(c*mix(mix(1.4,.62,smoothstep(0.,.6,cool)),2.2,uGlow),1.);
}`

/** Halo que mira siempre a la cámara. `uR`: radio de la estrella dentro del cuadrado; `uPoint`: 1 cuando es un punto. */
export const STAR_HALO_VERT = /* glsl */ `
varying vec2 vQ;
void main(){vQ=position.xy;vec4 c=viewMatrix*vec4(modelMatrix[3].xyz,1.);c.xy+=position.xy*length(modelMatrix[0].xyz);gl_Position=projectionMatrix*c;}`
export const STAR_HALO_FRAG = /* glsl */ `
precision highp float;uniform float uTime;uniform vec3 uTint;uniform float uR;uniform float uPoint;uniform float uGain;uniform float uWind;varying vec2 vQ;
${NOISE}
void main(){
  float d=length(vQ);if(d>1.)discard;
  float x=max(d-uR,0.)/max(1.-uR,.001);vec2 n=vQ/max(d,1e-4);
  float edge=pow(1.-x,2.)*smoothstep(uR*.9,uR*1.015,d);
  float str=.55+.45*snoise(vec3(n*2.4,uTime*.02))+uWind*.7*fbm(vec3(n*3.,x*5.-uTime*.12),4);
  float disc=(exp(-x*mix(9.,4.,uWind))*.62+exp(-x*3.)*.1*str)*edge;
  float point=(exp(-d*d*260.)*1.8+exp(-d*9.)*.42)*(1.-d);
  gl_FragColor=vec4(mix(uTint,vec3(1.),uPoint*exp(-d*d*320.)*.7)*mix(disc,point,uPoint)*uGain,1.);
}`

export const WORLD_VERT = /* glsl */ `
varying vec3 vL;varying vec3 vN;varying vec3 vP;
void main(){vL=position;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`
/** `GROUP` separa el programa en cuatro (roca o hielo, océano, lava y gas): entero tardaba más de diez segundos en compilar. `uKind`: 0 roca, 1 océano, 2 lava, 3 hielo, 4 Neptuno, 5 gigante, 6 gigante ardiente. */
export const WORLD_FRAG = /* glsl */ `
precision highp float;uniform float uKind;uniform float uSeed;uniform float uTime;uniform float uHeat;uniform vec3 uA;uniform vec3 uB;uniform vec3 uSun;uniform vec3 uSunL;uniform vec3 uLight;uniform vec3 uSun2;uniform vec3 uLight2;uniform vec3 uEmber;varying vec3 vL;varying vec3 vN;varying vec3 vP;
${NOISE}
float ridge(vec3 p){return 1.-abs(snoise(p));}
void main(){
  vec3 p=normalize(vL),n=normalize(vN),v=normalize(cameraPosition-vP),q=p+uSeed;
  vec3 c,glow=vec3(0.);float air=.25,rough=1.,spec=0.;vec3 rim=vec3(.6,.75,1.);
#if GROUP==0
  {
    bool ice=uKind>1.;
    vec3 w=vec3(fbm(q*1.7,3),fbm(q*1.7+9.,3),fbm(q*1.7+23.,3));
    float h=fbm(q*2.1+w*.8,OCT)+.25*fbm(q*9.,3);
    c=mix(uA,uB,smoothstep(-.42,.5,h));
    c*=.82+.3*fbm(q*22.,3)*.6;
    if(ice){float k=pow(ridge(q*2.6+w*1.2),9.)+.6*pow(ridge(q*6.+w*2.),12.);c=mix(c,uA*vec3(.62,.5,.42),clamp(k,0.,1.)*.75);spec=.15;}
    // Relieve: se inclina la normal con la pendiente del terreno.
    vec3 g=vec3(fbm(q*6.+vec3(.03,0.,0.),3),fbm(q*6.+vec3(0.,.03,0.),3),fbm(q*6.+vec3(0.,0.,.03),3))-fbm(q*6.,3);
    n=normalize(n-(g-n*dot(g,n))*2.2);air=.12;rim=mix(uB,vec3(.7,.8,1.),.5);
  }
#elif GROUP==1
  {
    vec3 w=vec3(fbm(q*2.+uTime*.004,3),fbm(q*2.+5.,3),fbm(q*2.+13.-uTime*.004,3));
    float cloud=smoothstep(-.08,.5,fbm(q*vec3(2.,4.6,2.)+w*.75,OCT)+.12);
    c=mix(mix(uA,uB,smoothstep(-.4,.5,w.x)*.55),vec3(.86,.89,.92),cloud*.88);spec=(1.-cloud)*.7;air=.7;rim=vec3(.45,.7,1.);
  }
#elif GROUP==2
  {
    float sub=dot(p,uSunL),n1=ridge(q*3.2+fbm(q*2.,3)),n2=ridge(q*8.+fbm(q*4.,3)*1.5);
    float melt=smoothstep(.25,.95,sub+.22*fbm(q*3.,4));
    c=mix(uA,uB,smoothstep(-.4,.5,fbm(q*5.,4)));
    float crack=pow(n1,14.)*.9+pow(n2,18.)*.6;
    float crust=smoothstep(.1,.45,fbm(q*6.+uTime*.006,4));
    glow=uEmber*(crack*mix(.5,1.5,smoothstep(-1.,.4,sub))+melt*mix(1.05,.3,crust))*1.5;air=.05;
  }
#else
  {
    float lat=p.y+.05*fbm(q*vec3(2.,5.,2.),4);
    float bands=uKind<4.5?5.:9.,b=fbm(vec3(lat*bands,uSeed,uSeed*.7),3)+.22*fbm(vec3(p.x*3.,lat*bands*2.,p.z*3.)+uSeed+uTime*.004,4);
    c=mix(uA,uB,smoothstep(-.45,.5,b*(uKind<4.5?.45:.72)));
    vec3 o=normalize(vec3(cos(uSeed),-.35,sin(uSeed)));float e=length((p-o)*vec3(1.,1.9,1.));
    if(uKind>4.5&&uKind<5.5)c=mix(c,uB*1.15,smoothstep(.3,.12,e)*.6);
    air=.45;rim=mix(uB,vec3(.75,.85,1.),.4);
    if(uKind>5.5){
      // El punto más caliente se desplaza hacia el este, arrastrado por el viento.
      vec3 east=normalize(cross(vec3(0.,1.,0.),uSunL)+1e-4);float s=dot(p,normalize(uSunL+east*.35));
      float heat=mix(.07,1.,smoothstep(-.3,1.,s))*(.75+.5*fbm(vec3(lat*8.,q.xz*2.),4));
      glow=uEmber*heat*uHeat;rim=mix(uEmber,vec3(1.),.2);
    }
  }
#endif
  float mu=dot(n,uSun),ed=dot(normalize(vN),uSun),day=max(mu,0.)*smoothstep(-.02,.12,ed);
  if(uKind>3.5||uKind>.5&&uKind<1.5)day=max(smoothstep(-.12,1.,ed),0.);
  float fres=pow(1.-max(dot(normalize(vN),v),0.),3.);
  float mu2=max(dot(n,uSun2),0.);
  vec3 l=uLight*day+uLight2*mu2;
  c=c*l+c*.006;
  c+=uLight*spec*pow(max(dot(n,normalize(uSun+v)),0.),60.)*step(0.,ed);
  c+=rim*fres*air*(uLight*smoothstep(-.2,.6,ed)+uLight2*mu2);
  gl_FragColor=vec4(c*1.25+glow,1.);
}`

/** Órbitas, zona habitable y disco de polvo, en el plano del sistema. */
export const FLAT_VERT = /* glsl */ `varying vec2 vQ;void main(){vQ=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
export const ZONE_FRAG = /* glsl */ `
precision highp float;uniform vec2 uIn;uniform float uA;varying vec2 vQ;
void main(){float r=length(vQ);float w=uIn.y-uIn.x;float k=smoothstep(uIn.x,uIn.x+w*.12,r)*smoothstep(uIn.y,uIn.y-w*.22,r);if(k<.004)discard;
float e=exp(-pow((r-uIn.x)/(w*.03),2.))+exp(-pow((r-uIn.y)/(w*.03),2.));gl_FragColor=vec4(vec3(.12,.62,.42)*(k*.055+e*.06)*uA,1.);}`
export const DISC_FRAG = /* glsl */ `
precision highp float;uniform float uTime;uniform float uA;varying vec2 vQ;
${NOISE}
float gap(float r,float at,float w){return 1.-.82*exp(-pow((r-at)/w,2.));}
void main(){
  // Radios de los surcos medidos por ALMA en HL Tauri, en UA: 13, 32, 42, 50, 64, 74 y 91.
  float r=length(vQ)*110.;if(r>110.)discard;
  float k=exp(-r/46.)*1.5*smoothstep(110.,92.,r)*smoothstep(.4,3.,r);
  k*=gap(r,13.2,2.6)*gap(r,32.3,3.)*gap(r,42.,1.6)*gap(r,50.,1.6)*gap(r,64.2,2.2)*gap(r,73.7,2.6)*gap(r,91.,3.);
  float a=atan(vQ.y,vQ.x);k*=1.+.09*fbm(vec3(cos(a)*3.,sin(a)*3.,r*.15),3);
  gl_FragColor=vec4(mix(vec3(1.,.72,.36),vec3(.85,.3,.1),smoothstep(0.,85.,r))*k*uA,1.);
}`
