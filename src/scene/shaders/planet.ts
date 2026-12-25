import { CUT, ECLIPSE, NOISE, RELIEF } from './common'
import { CYCLONES, SUNLIGHT } from './earth'
import { GIANT } from './giants'

/**
 * Superficie planetaria. Variantes por `defines`:
 * ROCKY, EARTH, MARS, VENUS, GAS (con JUPITER, SATURN, URANUS, STORMS para Neptuno o TITAN), RINGS (sombra de
 * anillos), RELIEF (elevación medida).
 */
export const PLANET_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uMap;uniform float uTexel;uniform vec3 uSun;uniform float uTime;uniform float uDetail;uniform float uBump;uniform float uAmbient;uniform float uGain;
varying vec2 vUv;varying vec3 vN;varying vec3 vP;varying vec3 vLocal;varying vec3 vEast;varying vec3 vNorth;
#ifdef EARTH
uniform sampler2D uNight;uniform sampler2D uSpec;uniform sampler2D uClouds;uniform float uCloudShift;
uniform sampler2D uMonthA;uniform sampler2D uMonthB;uniform float uSeason;
// Cerca del suelo: nubes que se retiran y luz uniforme para leer el mapa.
uniform float uCloudK;uniform float uFlat;
#endif
#ifdef VENUS
uniform sampler2D uSurface;uniform float uRadar;uniform float uTiles;
#endif
#ifdef TITAN
// Suelo de Titán, con sus lagos, cuando se quita la bruma.
uniform sampler2D uSurface;uniform sampler2D uLakes;uniform float uClear;
#endif
#if defined(VENUS)||defined(ROCKY)||defined(GAS)
// Luz uniforme sobre un lugar elegido, para verlo también de noche.
uniform float uFlat;
#endif
#if defined(VENUS)||defined(JUPITER)
uniform float uBolts;
#endif
#ifdef SHINE
/** Luz que llega reflejada desde la Tierra: dirección e intensidad. */
uniform vec4 uShine;
#endif
#if defined(RINGS)||defined(RELIEF)||defined(URANUS)
uniform vec3 uSunLocal;
#endif
#ifdef RINGS
uniform sampler2D uRing;uniform vec2 uRingR;
#endif
${NOISE}
${ECLIPSE}
${CUT}
${RELIEF}
#ifdef EARTH
${SUNLIGHT}
${CYCLONES}
#endif
float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
${GIANT}
#if defined(VENUS)||defined(JUPITER)
float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
/** Relámpagos: un fulgor difuso bajo las nubes, sin rayo visible. Hipotéticos en Venus, reales en Júpiter. */
float bolts(vec2 uv,vec3 dir,float fine){
  vec2 q=uv*vec2(40.,20.)*fine,id=floor(q);
  float t=uTime*.55+hash(vec3(id,1.))*30.,slot=floor(t);t-=slot;
  if(hash(vec3(id,slot+7.))>.045)return 0.;
  vec2 c=.35+.3*vec2(hash(vec3(id,slot+3.)),hash(vec3(id,slot+5.)));
  vec2 p=(q-id-c)*vec2(cos((uv.y-.5)*3.14159),1.);
  float k=exp(-t*11.)+.7*step(.16,t)*exp(-(t-.16)*13.)+.4*step(.3,t)*exp(-(t-.3)*15.);
  return k*exp(-dot(p,p)*22.)*(.65+.5*snoise(dir*46.*fine+slot));
}
#endif
void main(){
  if(inCut(vP))discard;
  vec3 N=normalize(vN);vec3 V=normalize(cameraPosition-vP);vec3 L=uSun;
  vec2 uv=vUv;vec3 col;float extra=1.;

#ifdef GAS
  // Flujo zonal: dos fases mezcladas para cizallar las bandas sin deformarlas nunca del todo.
  float lat=(uv.y-.5)*3.14159;
  float wind=sin(lat*17.)*.6+sin(lat*31.+1.7)*.4;
  float edge=smoothstep(1.5,1.1,abs(lat));
  float t=uTime*.035;float f1=fract(t),f2=fract(t+.5);float w=abs(f1-.5)*2.;
  vec3 q=vLocal*vec3(5.,16.,5.);
  vec2 curl=vec2(snoise(q+vec3(0.,0.,uTime*.02)),snoise(q*1.7+vec3(9.,uTime*.015,3.)))*vec2(.0035,.0011)*edge;
#ifdef JUPITER
  // Flujo turbulento en los bordes de las bandas: remolinos que el viento estira.
  vec3 q2=vLocal*vec3(15.,46.,15.)+vec3(curl.x*160.,0.,uTime*.03);
  curl+=vec2(snoise(q2),snoise(q2.zxy+7.))*vec2(.0011,.00055)*edge;
#endif
  vec2 a=uv+vec2(wind*(f1-.5)*.02*edge,0.)+curl;vec2 b=uv+vec2(wind*(f2-.5)*.02*edge,0.)+curl*1.1;
#ifdef JUPITER
  {
    // Gran Mancha Roja: gira en sentido contrario a las agujas del reloj sin moverse del sitio.
    vec2 c=vec2(.3674,.3872),rad=vec2(.031,.032);
    vec2 d=uv-c;d.x=fract(d.x+.5)-.5;float hold=smoothstep(1.25,.8,length(d/rad));
    a=mix(a,uv+whirl(uv,c,rad,(f1-.5)*2.1),hold);b=mix(b,uv+whirl(uv,c,rad,(f2-.5)*2.1),hold);
    // Óvalos blancos del sur, cada uno con su giro.
    for(int i=0;i<5;i++){
      vec2 o=vec2(fract(.198+float(i)*.0555),.268);
      a+=whirl(uv,o,vec2(.011,.017),(f1-.5)*2.6);b+=whirl(uv,o,vec2(.011,.017),(f2-.5)*2.6);
    }
  }
#endif
  // Derivadas explícitas: evita la costura en el meridiano 180.
  vec2 dx=dFdx(uv),dy=dFdy(uv);dx.x=abs(dx.x)>.5?0.:dx.x;dy.x=abs(dy.x)>.5?0.:dy.x;
  col=mix(textureGrad(uMap,a,dx,dy).rgb,textureGrad(uMap,b,dx,dy).rgb,w);
  if(uDetail>.01){
    float n=fbm(vLocal*vec3(26.,90.,26.)+vec3(wind*uTime*.05,0.,0.),4);
    float n2=snoise(vLocal*vec3(60.,170.,60.)+n*1.5);
#ifdef JUPITER
    // Filamentos plegados sobre sí mismos, con el contraste de las propias nubes.
    float n3=fbm(vLocal*vec3(44.,120.,44.)+vec3(n,n2,-n)*1.9+vec3(0.,0.,uTime*.02),4);
    float busy=smoothstep(.05,.3,abs(col.r-col.b));
    col*=1.+uDetail*(n*.13+n3*mix(.12,.26,busy)+n2*.04)*edge;
    col=mix(col,vec3(.93,.9,.85),uDetail*smoothstep(.3,.75,n3)*.35*edge);
#else
    col*=1.+uDetail*(n*.16+n2*.05)*edge;
#endif
  }
  #ifdef JUPITER
  col=jovianPoles(col,vLocal);
  #endif
  #ifdef SATURN
  col=saturnPoles(col,vLocal);
  #endif
  #ifdef URANUS
  {
    // Bandas tenues, casquete brillante en el polo que mira al Sol y nubes altas de metano.
    float s=vLocal.y*sign(uSunLocal.y);
    col*=1.+sin(lat*13.+1.)*.018+sin(lat*29.)*.01;
    col=mix(col,vec3(.86,.95,.95),smoothstep(.62,.9,s)*.42)*(1.+.05*exp(-pow((s-.7)/.05,2.)));
    float c=fbm(vec3(vLocal.x*6.-uTime*.008,vLocal.y*40.,vLocal.z*6.),4);
    float where=exp(-pow((s-.52)/.08,2.))+.6*exp(-pow((s+.5)/.07,2.));
    col=mix(col,vec3(.97,1.,1.),smoothstep(.34,.7,c)*where*.55);
    // Una mancha oscura pequeña, como la que vio el Hubble en 2006.
    float lon=atan(vLocal.z,vLocal.x);vec2 d=vec2(mod(lon-uTime*.006-1.,6.28318)-3.14159,(asin(clamp(s,-1.,1.))-.47)*2.);
    col*=1.-.2*smoothstep(.09,.03,length(d));
  }
  #endif
  #ifdef TITAN
  float lake=0.;
  if(uClear>.001){
    vec3 g0=textureGrad(uSurface,uv,dx,dy).rgb;lake=textureGrad(uLakes,uv,dx,dy).r*uClear;
    col=mix(col,g0*1.12,uClear);
  }
  #endif
  #ifdef STORMS
  {
    float lon=atan(vLocal.z,vLocal.x);
    vec2 s1=vec2(mod(lon-uTime*.012+3.14159,6.28318)-3.14159,(lat+.96)*1.5);
    // Mancha Oscura 2, más al sur. La grande está en el mapa.
    float spot=smoothstep(.15,.04,length(s1+.012*snoise(vLocal*18.+uTime*.05)));
    col*=mix(vec3(1.),vec3(.62,.7,.8),spot*.7);
    float c=fbm(vec3(vLocal.x*5.-uTime*.01,vLocal.y*34.,vLocal.z*5.),5);
    float band=smoothstep(.75,.3,abs(lat));
    col=mix(col,vec3(.93,.97,1.),smoothstep(.2,1.,c)*band*.4);
    // Cirros que el viento, el más rápido del Sistema Solar, estira en hilos a lo largo de los paralelos.
    float run=uTime*(.05-.09*lat*lat);vec3 h=vec3(cos(lon+run),0.,sin(lon+run));
    float st=fbm(vec3(h.x*3.2,lat*26.+snoise(h*2.+lat)*.7,h.z*3.2),4)*1.25;
    float belt=exp(-pow((lat+.52)/.1,2.))+.8*exp(-pow((lat-.45)/.09,2.))+.5*exp(-pow((lat+1.18)/.07,2.));
    col=mix(col,vec3(1.),smoothstep(.12,.85,st)*belt*(.45+.55*snoise(h*1.7+vec3(0.,lat*3.,4.)))*.7);
    col=mix(col,vec3(1.),smoothstep(.05,.0,length(s1-vec2(.01,.0)))*.35);
  }
  #endif
#elif defined(VENUS)
  vec2 u1=uv+vec2(uTime*.0016,0.);vec2 dx=dFdx(uv),dy=dFdy(uv);dx.x=abs(dx.x)>.5?0.:dx.x;dy.x=abs(dy.x)>.5?0.:dy.x;
  float sw=snoise(vLocal*vec3(2.,5.,2.)+uTime*.012)*.008;
  col=textureGrad(uMap,u1+vec2(sw,sw*.4),dx,dy).rgb;
  col=mix(vec3(lum(col)),col,.8)*vec3(1.05,1.,.92);
  col=pow(col,vec3(1.55))*.98;
  vec3 radar=textureGrad(uSurface,uv,dx,dy).rgb;
  // De cerca, los huecos del mosaico toman su mismo color.
  radar=mix(radar,lum(radar)*vec3(1.22,.8,.42),uTiles);
  col=mix(col,radar*1.05,uRadar);
#else
  col=texture2D(uMap,uv).rgb;
#endif

#ifdef RELIEF
  {vec2 s=slopeAt(uv);N=normalize(N-s.x*vEast-s.y*vNorth);}
#endif
#if defined(ROCKY)||defined(MARS)
#ifndef RELIEF
  // Relieve aproximado a partir del brillo del mapa.
  if(uBump>0.){
    vec2 px=vec2(uTexel,uTexel*2.);
    float hx=lum(texture2D(uMap,uv+vec2(px.x,0.)).rgb)-lum(texture2D(uMap,uv-vec2(px.x,0.)).rgb);
    float hy=lum(texture2D(uMap,uv+vec2(0.,px.y)).rgb)-lum(texture2D(uMap,uv-vec2(0.,px.y)).rgb);
    N=normalize(N-uBump*(hx*vEast+hy*vNorth));
  }
#endif
  if(uDetail>.01){
    float n=fbm(vLocal*140.,4);
    col*=1.+n*.22*uDetail;
  }
#endif
#ifdef EARTH
  // Nieve, vegetación y hielo marino del mes: diferencia con el mapa base, en sRGB.
  vec3 month=mix(texture2D(uMonthA,uv).rgb,texture2D(uMonthB,uv).rgb,uSeason)*2.-256./255.;
  col=pow(clamp(pow(col,vec3(1./2.2))+month,0.,1.),vec3(2.2));
  float water=texture2D(uSpec,uv).r*(1.-smoothstep(.12,.4,lum(col)));
  if(water>.5){
    // Oleaje fino visible solo en el reflejo.
    vec3 wv=vec3(snoise(vLocal*420.+uTime*.15),snoise(vLocal*420.+31.-uTime*.13),0.)*uDetail*.035;
    N=normalize(N+wv.x*vEast+wv.y*vNorth);
  }
#endif

  float g=dot(normalize(vN),L);float nl=dot(N,L);float nv=max(dot(N,V),0.);
  float sh=eclipse(vP,L);
#ifdef RINGS
  // Sombra de los anillos: interseca el rayo solar con el plano ecuatorial.
  {
    vec3 p=vLocal;float ty=-p.y/(abs(uSunLocal.y)<1e-3?1e-3*sign(uSunLocal.y+1e-9):uSunLocal.y);
    if(ty>0.){
      float r=length((p+uSunLocal*ty).xz);float k=(r-uRingR.x)/(uRingR.y-uRingR.x);
      if(k>0.&&k<1.)sh*=1.-texture2D(uRing,vec2(k,.5)).a*.86;
    }
  }
#endif

  // Paso del día a la noche: con sombras del terreno, las cumbres se iluminan antes que los valles.
  float edge0=smoothstep(-.02,.05,g);
#if defined(RELIEF)&&RELIEF_STEPS>0
  if(uReliefK>0.&&g>-.2&&g<.5)edge0=mix(edge0,reliefShadow(vLocal,uv,uSunLocal),smoothstep(.5,.4,g));
#endif

#if defined(ROCKY)
  // Lommel–Seeliger mezclado con Lambert: disco plano típico de cuerpos sin aire.
  float m0=max(nl,0.)*edge0;
  float d=mix(m0,m0/(m0+nv+.05)*1.5,.45);
  vec3 lit=col*d*sh;
#ifdef SHINE
  // Eclipse total: solo llega la luz rojiza que dobla la atmósfera de la Tierra.
  lit+=col*vec3(.5,.13,.045)*max(nl,0.)*pow(1.-sh,8.);
  lit+=col*vec3(.78,.9,1.12)*max(dot(N,uShine.xyz),0.)*uShine.w*(1.-smoothstep(-.02,.12,g)*.6);
#endif
#ifdef DARK
  // Jápeto es negro como el carbón: con luz propia se aclara para distinguir el relieve.
  lit=mix(lit,col*4./(1.+3.*col),uFlat);
#else
  lit=mix(lit,col*.95,uFlat);
#endif
#elif defined(EARTH)
  float day=smoothstep(-.08,.2,g);
  float d=max(nl,0.)*mix(smoothstep(-.06,.08,g),edge0,.6);
  vec3 warm=sunlight(g);
  // Sombra que las nubes proyectan sobre el suelo.
  vec2 cs=uv+vec2(uCloudShift,0.)+vec2(dot(L,vEast),dot(L,vNorth))*.0016;
  float cl=cyclones(normalize(vLocal+uSunLocal*.004),texture2D(uClouds,cs).r,uTime)*uCloudK;
  vec3 lit=col*d*warm*(1.-cl*.42)*sh;
  vec3 H=normalize(L+V);float nh=max(dot(N,H),0.);
  float fres=pow(1.-max(dot(H,V),0.),5.);
  // Destello del mar según la pendiente de las olas (Cox y Munk): una mancha amplia y suave, no un espejo.
  float slope=(1.-nh*nh)/max(nh*nh,1e-3);
  float gust=.8+.2*snoise(vLocal*7.+vec3(0.,uTime*.01,0.));
  float spec=(exp(-slope/(.024*gust))*.2+exp(-slope/.0045)*.16)*(1.+min(fres*9.,2.2))*water*(1.-min(cl*1.5,1.)*.9);
  lit+=spec*warm*day*sh;
  vec3 night=texture2D(uNight,uv).rgb;
  float city=smoothstep(.03,.38,lum(night));
  vec3 lights=night*vec3(1.35,1.,.62)*city*3.4;
  lit+=(lights*(1.-cl*.7)+col*vec3(.05,.08,.16)*.05)*(1.-smoothstep(-.16,.05,g));
  lit=mix(lit,col*.9,uFlat);
#elif defined(MARS)
  // La atmósfera difunde algo de luz en las sombras.
  float d=max(nl,0.)*mix(edge0,smoothstep(-.05,.12,g),.25);
  // Tormentas de polvo sutiles que derivan con el viento.
  float du=fbm(vLocal*2.2+vec3(uTime*.012,0.,uTime*.008),5);
  float dust=smoothstep(.12,.62,du)*.34*(1.-smoothstep(.72,.95,abs(vLocal.y)));
  col=mix(col,vec3(.72,.43,.26),dust);
  vec3 lit=col*d*sh;
#else
  float d=pow(max(nl*.92+.08,0.),.9)*smoothstep(-.12,.16,g);
  // Oscurecimiento del limbo de una atmósfera profunda.
  d*=mix(.55,1.,pow(nv,.45));
#ifdef VENUS
  d*=mix(1.,edge0,uRadar*.8);
#endif
  vec3 lit=col*d*sh;
#endif
#ifdef GAS
  lit=mix(lit,col*mix(.52,.74,pow(nv,.5)),uFlat);
#ifdef TITAN
  // Los lagos son lisos como espejos: Cassini vio en ellos el reflejo del Sol.
  if(lake>.01){float nh=max(dot(N,normalize(L+V)),0.);lit+=vec3(1.,.8,.5)*(pow(nh,900.)*2.4+pow(nh,60.)*.12)*lake*step(0.,g)*sh;}
#endif
#ifdef JUPITER
  if(uBolts>0.&&g<0.)lit+=vec3(.8,.9,1.)*max(bolts(vUv,vLocal,3.),0.)*uBolts*smoothstep(0.,-.14,g)*smoothstep(.25,.7,abs(vLocal.y))*.9;
#endif
#endif
#ifdef VENUS
  if(uBolts>0.&&g<0.)lit+=vec3(1.,.95,.86)*max(bolts(vUv,vLocal,1.),0.)*uBolts*smoothstep(0.,-.14,g)*(1.-uRadar)*2.4;
  lit=mix(lit,col*1.05,uFlat*uRadar);
#endif
  lit+=col*uAmbient;
  gl_FragColor=vec4(lit*uGain,1.);
}`

export const CLOUDS_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uMap;uniform vec3 uSun;uniform float uShift;uniform float uTime;uniform float uDetail;uniform sampler2D uSpec;uniform float uFlash;uniform float uCloudK;
varying vec2 vUv;varying vec3 vN;varying vec3 vP;varying vec3 vLocal;varying vec3 vEast;varying vec3 vNorth;
${NOISE}
${ECLIPSE}
${CUT}
${SUNLIGHT}
${CYCLONES}
float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
/** Relámpagos dentro de las nubes: casi todos en tierra y en los trópicos, como en los mapas de satélite. */
float lightning(vec2 uv){
  vec2 q=uv*vec2(150.,75.);vec2 id=floor(q);
  float lat=abs((id.y+.5)/75.-.5)*180.;
  float t=uTime*.8+hash(vec3(id,1.))*20.;float slot=floor(t);t-=slot;
  float land=1.-textureLod(uSpec,(id+.5)/vec2(150.,75.),2.).r;
  float often=.13*(1.-smoothstep(12.,52.,lat))*mix(.12,1.,land);
  if(hash(vec3(id,slot+7.))>often)return 0.;
  vec2 c=.3+.4*vec2(hash(vec3(id,slot+3.)),hash(vec3(id,slot+5.)));
  vec2 p=(q-id-c)*vec2(cos((uv.y-.5)*3.14159),1.);
  // Un destello y su réplica.
  float k=exp(-t*16.)+.6*step(.22,t)*exp(-(t-.22)*20.);
  return k*exp(-dot(p,p)*26.);
}
void main(){
  if(inCut(vP))discard;
  vec2 uv=vUv+vec2(uShift,0.);
  float a=texture2D(uMap,uv).r;
  if(uDetail>.01)a*=1.+uDetail*.35*fbm(vLocal*90.+uTime*.01,3);
  a=cyclones(vLocal,a,uTime);
  vec3 N=normalize(vN);
  vec2 e=vec2(.0012,0.);
  float hx=texture2D(uMap,uv+e.xy).r-texture2D(uMap,uv-e.xy).r;float hy=texture2D(uMap,uv+e.yx).r-texture2D(uMap,uv-e.yx).r;
  N=normalize(N-.7*(hx*vEast+hy*vNorth));
  float g=dot(normalize(vN),uSun);float d=max(dot(N,uSun),0.)*smoothstep(-.1,.12,g);
  vec3 warm=sunlight(g+.03);
  vec3 c=vec3(.96,.98,1.)*d*warm*eclipse(vP,uSun)*1.12+vec3(.012,.016,.028);
  if(uFlash>0.&&g<-.02&&a>.2)c+=vec3(.72,.82,1.)*lightning(vUv)*uFlash*smoothstep(.2,.6,a)*smoothstep(-.02,-.14,g)*2.6;
  gl_FragColor=vec4(c,clamp(pow(a,1.4)*1.08,0.,.96)*uCloudK);
}`

/** Segunda capa de nubes de Venus: rota a otra velocidad. */
export const VENUS_HAZE_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uMap;uniform vec3 uSun;uniform float uTime;uniform float uOpacity;
varying vec2 vUv;varying vec3 vN;varying vec3 vP;varying vec3 vLocal;varying vec3 vEast;varying vec3 vNorth;
${NOISE}
${CUT}
void main(){
  if(inCut(vP))discard;
  float lat=abs(vLocal.y);
  vec2 uv=vUv*vec2(1.,1.)+vec2(uTime*.0034-lat*.05,0.);
  vec2 dx=dFdx(vUv),dy=dFdy(vUv);dx.x=abs(dx.x)>.5?0.:dx.x;dy.x=abs(dy.x)>.5?0.:dy.x;
  float a=textureGrad(uMap,uv,dx,dy).r;
  float n=fbm(vLocal*vec3(3.,9.,3.)+vec3(uTime*.02,0.,0.),4);
  float d=smoothstep(-.12,.9,dot(normalize(vN),uSun));
  gl_FragColor=vec4(vec3(1.,.93,.76)*d,smoothstep(.62,.95,a+n*.22)*.42*uOpacity);
}`

/**
 * Dispersión atmosférica de un solo rebote integrada en espacio local, donde el
 * planeta es la esfera unidad.
 */
export const ATMO_VERT = /* glsl */ `
varying vec3 vPos;varying vec3 vW;
void main(){vPos=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`
export const ATMO_FRAG = /* glsl */ `
precision highp float;
uniform vec3 uCam;uniform vec3 uSunLocal;uniform vec3 uBeta;uniform float uMie;uniform float uTop;uniform float uInner;uniform float uH;uniform float uGain;uniform vec3 uSun;uniform float uAir;
varying vec3 vPos;varying vec3 vW;
${CUT}
vec2 hit(vec3 o,vec3 d,float r){float b=dot(o,d),c=dot(o,o)-r*r,h=b*b-c;if(h<0.)return vec2(1e9,-1e9);h=sqrt(h);return vec2(-b-h,-b+h);}
void main(){
  if(inCut(vW))discard;
  vec3 p0=vPos*uInner;
  vec3 d=normalize(p0-uCam);vec2 a=hit(uCam,d,uTop);
  if(a.y<0.||a.x>1e8)discard;
  float t0=max(a.x,0.),t1=a.y;vec2 g=hit(uCam,d,1.);
  // Sobre el disco la bruma se atenúa: protagonista en el limbo, discreta en el centro.
  float veil=1.;
  if(g.x>0.&&g.x<1e8){t1=min(t1,g.x);veil=mix(.42,1.,pow(1.-clamp(-dot(uCam+d*g.x,d),0.,1.),2.5));}
  float ds=(t1-t0)/float(STEPS);vec3 sum=vec3(0.),sumM=vec3(0.);float od=0.;
  for(int i=0;i<STEPS;i++){
    vec3 x=uCam+d*(t0+(float(i)+.5)*ds);float r=length(x);
    float rho=exp(-max(r-1.,0.)/uH);od+=rho*ds;
    float mu=dot(x/r,uSunLocal);
    // Aproximación del camino óptico solar y sombra del planeta.
    float sun=rho*uH/(max(mu,0.)+.12+.25*uH);
    float lit=smoothstep(-.18,.04,mu);
    vec3 T=exp(-uBeta*(od+sun)-uMie*.6*(od+sun));
    sum+=T*rho*ds*lit;sumM+=T*rho*ds*lit;
  }
  float mu=dot(d,uSunLocal);
  float pr=.75*(1.+mu*mu);float gm=.76;
  float pm=.25*(1.-gm*gm)/pow(1.+gm*gm-2.*gm*mu,1.5);
#ifdef DUST
  // Polvo de Marte: ocre en general y azul hacia el Sol, porque dispersa el azul en un cono más estrecho.
  vec3 gs=vec3(.62,.72,.84),gg=gs*gs;
  vec3 fwd=.25*(1.-gg)/pow(1.+gg-2.*gs*mu,vec3(1.5));
  vec3 c=sum*uBeta*pr+sumM*uMie*(pm*vec3(1.,.72,.48)*.55+fwd*vec3(.30,.42,.60));
#else
  vec3 c=sum*uBeta*pr+sumM*uMie*pm*vec3(1.,.95,.88);
#endif
  float al=1.-exp(-(dot(uBeta,vec3(.333))+uMie)*od);
  // A contraluz el limbo se enciende.
  c*=1.+3.2*pow(max(mu,0.),5.);
  gl_FragColor=vec4(c*uGain,clamp(al,0.,1.)*.85)*veil*uAir;
}`

export const RING_VERT = /* glsl */ `
varying vec3 vL;varying vec3 vP;
void main(){vL=position;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`

/** Anillos de Saturno con sombra del planeta, retrodispersión y grano cercano. */
export const RING_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uRing;uniform vec2 uR;uniform vec3 uSunLocal;uniform vec3 uCam;uniform vec3 uSquash;uniform float uNear;
varying vec3 vL;varying vec3 vP;
${NOISE}
${ECLIPSE}
uniform vec3 uSun;
void main(){
  float r=length(vL.xz);float k=(r-uR.x)/(uR.y-uR.x);
  if(k<0.||k>1.)discard;
  vec4 t=texture2D(uRing,vec2(k,.5));
  float fine=snoise(vec3(k*900.,0.,1.))*.5+snoise(vec3(k*2600.,3.,0.))*.35;
  t.a*=1.+fine*.14;
  // Sombra del planeta (elipsoide).
  vec3 p=vL/uSquash,L=normalize(uSunLocal/uSquash);
  float b=dot(p,L);float m=length(p-L*b);
  float sh=b<0.?smoothstep(.97,1.02,m):1.;
  vec3 V=normalize(uCam-vL);
  float same=sign(V.y)*sign(uSunLocal.y);
  float lit=same>0.?1.:mix(.55,.12,t.a);
  float fwd=pow(max(dot(-V,uSunLocal),0.),6.);
  float back=pow(max(dot(V,uSunLocal),0.),8.);
  float gain=lit*(1.45+back*.55)+fwd*(1.-t.a)*1.6;
  vec3 c=mix(vec3(dot(t.rgb,vec3(.333))),t.rgb,mix(1.15,.5,uNear))*vec3(1.1,1.,.86)*1.9;
  gl_FragColor=vec4(c*gain*sh*eclipse(vP,uSun)+t.rgb*.004,clamp(t.a*(1.-uNear*.45),0.,1.));
}`

/** Anillos estrechos (Urano, Neptuno, Júpiter) a partir de radios medidos. */
export const NARROW_RING_FRAG = /* glsl */ `
precision highp float;
uniform float uRad[10];uniform float uWid[10];uniform float uAl[10];uniform int uN;uniform vec3 uColor;uniform vec3 uSunLocal;uniform float uPx;
varying vec3 vL;varying vec3 vP;
void main(){
  float r=length(vL.xz);float a=0.;
  float fw=max(fwidth(r),1e-5);
  for(int i=0;i<10;i++){if(i>=uN)break;float w=max(uWid[i],fw*.7);a+=uAl[i]*min(1.,uWid[i]/w*1.6)*exp(-pow((r-uRad[i])/w,2.));}
  if(a<.003)discard;
  float b=dot(vL,uSunLocal);float m=length(vL-uSunLocal*b);
  float sh=b<0.?smoothstep(.97,1.02,m):1.;
  gl_FragColor=vec4(uColor*sh,min(a,1.));
}`

/**
 * Exosfera de Mercurio: átomos de sodio arrancados del suelo, que la luz del Sol empuja en una cola.
 * Es real, pero invisible a simple vista: el brillo está muy aumentado y la cola, acortada.
 */
export const EXO_FRAG = /* glsl */ `
precision highp float;
uniform vec3 uCam;uniform vec3 uSunLocal;uniform float uGain;
varying vec3 vPos;varying vec3 vW;
${CUT}
const float SIZE=17.;const float LEN=15.;const float WIDE=3.4;
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){
  if(inCut(vW))discard;
  vec3 o=uCam,d=normalize(vPos*SIZE-uCam),T=-uSunLocal;
  float b=dot(o,d),h=b*b-dot(o,o)+1.,stop=1e9;bool solid=false;
  if(h>0.&&-b-sqrt(h)>0.){stop=-b-sqrt(h);solid=true;}
  // Halo pegado al planeta, más denso del lado del Sol.
  float tc=max(-b,0.);vec3 q=o+d*min(tc,stop);float r=length(q);
  float head=exp(-max(r-1.,0.)/.16)*(solid?.16:.5)*(.62+.38*dot(q/r,uSunLocal));
  head+=exp(-max(r-1.,0.)/.6)*(solid?.02:.055);
  // Cola: el rayo se recorta con un cilindro alrededor del eje opuesto al Sol.
  float od=dot(o,T),dd=dot(d,T);vec3 op=o-T*od,dp=d-T*dd;
  float A=max(dot(dp,dp),1e-6),B=dot(op,dp),C=dot(op,op)-WIDE*WIDE,D=B*B-A*C,tail=0.;
  if(D>0.){
    D=sqrt(D);float t0=max((-B-D)/A,0.),t1=min((-B+D)/A,stop);
    float s0=(-.2-od)/(abs(dd)<1e-4?1e-4:dd),s1=(LEN-od)/(abs(dd)<1e-4?1e-4:dd);
    t0=max(t0,min(s0,s1));t1=min(t1,max(s0,s1));
    if(t1>t0){
      float ds=(t1-t0)/22.,t=t0+ds*hash(gl_FragCoord.xy);
      for(int i=0;i<22;i++,t+=ds){
        vec3 p=o+d*t;float x=dot(p,T),rho=length(p-T*x),w=.95+.1*max(x,0.);
        // En la sombra del planeta los átomos no brillan.
        float dark=mix(.3,1.,smoothstep(.8,1.12,rho));
        tail+=exp(-rho*rho/(w*w))/(w*w)*exp(-max(x,0.)/5.)*smoothstep(-.2,.8,x)*smoothstep(LEN,LEN*.6,x)*dark*ds;
      }
    }
  }
  gl_FragColor=vec4(vec3(1.,.62,.2)*(head+tail*.13)*uGain,1.);
}`
