/** Júpiter, Saturno, Urano, Neptuno y Titán: detalle propio de cada uno, auroras y penachos de sus lunas. */
import { NOISE } from './common'

/** Se incluye en `PLANET_FRAG`. JUPITER, SATURN, URANUS y STORMS (Neptuno) eligen qué se dibuja. */
export const GIANT = /* glsl */ `
#ifdef GAS
/** Remolino: cuánto hay que mover la muestra para que gire lo que hay en una elipse del mapa. */
vec2 whirl(vec2 uv,vec2 c,vec2 rad,float turn){
  vec2 d=uv-c;d.x=fract(d.x+.5)-.5;vec2 e=d/rad;float r=length(e);
  if(r>=1.)return vec2(0.);
  float a=turn*smoothstep(1.,.25,r),s=sin(a),k=cos(a);
  return (mat2(k,s,-s,k)*e-e)*rad;
}
/** Distancia al polo en grados y ángulo alrededor de él. */
vec2 polar(vec3 n){return vec2(acos(clamp(abs(n.y),0.,1.))*57.29578,atan(n.z,n.x));}
/** Brazos en espiral de un ciclón de radio 1. */
float cyclone(vec2 d,float spin){
  float r=length(d);if(r>1.)return 0.;
  float arms=sin(atan(d.y,d.x)*3.+log(r+.06)*7.-spin);
  return (arms*.55+(smoothstep(.0,.22,r)-1.)*1.1)*smoothstep(1.,.55,r);
}
#ifdef JUPITER
/** Ciclones polares que descubrió Juno: ocho alrededor de uno en el norte y cinco en el sur. */
vec3 jovianPoles(vec3 col,vec3 n){
  vec2 p=polar(n);if(p.x>26.)return col;
  float side=sign(n.y),count=side>0.?8.:5.,k=smoothstep(24.,12.,p.x);
  float fil=fbm(n*vec3(24.,8.,24.)+fbm(n*9.+uTime*.006,2)*1.6,4);
  vec3 c=mix(col,vec3(.36,.45,.56)*(1.+fil*.55),k*.72);
  float w=6.2831853/count,a=(floor(p.y/w)+.5)*w;
  vec2 q=p.x*vec2(cos(p.y),sin(p.y));
  float s=cyclone(q/2.7,-uTime*.12*side)+cyclone((q-7.2*vec2(cos(a),sin(a)))/2.6,-uTime*.12*side+a*3.);
  return c*(1.+s*.42*smoothstep(11.,9.,p.x));
}
#endif
#ifdef SATURN
/** Hexágono del polo norte, a 78° de latitud, y el ojo de cada polo. */
vec3 saturnPoles(vec3 col,vec3 n){
  vec2 p=polar(n);if(p.x>24.)return col;
  if(n.y>0.){
    float a=mod(p.y+uTime*.002,1.0471976)-.5235988,hex=p.x*mix(cos(a),1.,.12);
    float in0=smoothstep(12.6,11.4,hex),line=exp(-pow((hex-12.)/.42,2.)),out0=exp(-pow((hex-13.3)/.7,2.));
    float waves=sin(hex*4.2)*.5+sin(hex*9.1+1.)*.3+snoise(vec3(hex*1.8,n.xz*3.+uTime*.01))*.35;
    vec3 inner=mix(vec3(.62,.55,.36),vec3(.42,.47,.42),smoothstep(11.,3.,hex))*(1.+waves*.09);
    col=mix(col,inner,in0*.8);
    col*=1.-line*.34+out0*.16;
  }
  // Ojo del polo, con su pared de nubes.
  col*=1.-.55*exp(-pow(p.x/1.1,2.))+.22*exp(-pow((p.x-1.9)/.5,2.));
  return col;
}
#endif
#endif
`

/**
 * Auroras de Júpiter y Saturno. Las del ultravioleta y el infrarrojo son las más intensas: aquí se ven
 * en colores visibles, más altas y brillantes que las reales. `pole` es el eje magnético.
 */
export const giantAurora = (p: { pole: [number, number, number]; oval: number; width: number; top: number; low: [number, number, number]; high: [number, number, number] }): string => /* glsl */ `
precision highp float;
uniform vec3 uCam;uniform vec3 uSunLocal;uniform float uTime;uniform float uOpacity;
varying vec3 vLocal;
${NOISE}
const vec3 POLE=vec3(${p.pole.map((x) => x.toFixed(4)).join(',')});
vec3 glow(vec3 x,float h){
  float c=dot(x,POLE),th=acos(clamp(abs(c),0.,1.))*57.29578,f=th-${p.oval.toFixed(1)};
  if(abs(f)>7.)return vec3(0.);
  vec3 e=normalize(x-POLE*c);float side=sign(c)*4.;
  f-=snoise(e*2.2+vec3(0.,uTime*.02,side))*1.5+snoise(e*7.+vec3(uTime*.03,side,0.))*.4;
  float w=${p.width.toFixed(2)};
  float line=exp(-f*f/(w*w))+.4*exp(-pow((f+2.1)/(w*.6),2.))*smoothstep(-.2,.6,snoise(e*3.+vec3(side,uTime*.04,1.)));
  float rays=.55+.6*snoise(vec3(e.xz*34.,uTime*.22+side));
  float patchy=.45+.75*smoothstep(-.4,.7,snoise(e*2.6+vec3(side,0.,uTime*.06)));
  float night=mix(1.,.16,smoothstep(-.12,.25,dot(x,uSunLocal)));
  vec3 col=mix(vec3(${p.low.join(',')}),vec3(${p.high.join(',')}),smoothstep(.1,.7,h))*exp(-h*2.6);
  return col*(line*max(rays,.12)+.1*exp(-f*f/9.))*patchy*night;
}
void main(){
  vec3 d=normalize(vLocal*${p.top}-uCam);
  float b=dot(uCam,d),q=dot(uCam,uCam)-b*b,j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  vec3 sum=vec3(0.);
  for(int i=0;i<LAYERS;i++){
    float h=(float(i)+j)/float(LAYERS),R=mix(1.002,${p.top},h),D=R*R-q;if(D<=0.)continue;D=sqrt(D);
    float w=min(R/D,6.);
    if(-b-D>0.)sum+=glow((uCam+d*(-b-D))/R,h)*w;
    if(q>1.)sum+=glow((uCam+d*(-b+D))/R,h)*w;
  }
  gl_FragColor=vec4(sum/float(LAYERS)*uOpacity,1.);
}`

/**
 * Penachos: un rectángulo por cada uno, de pie sobre la superficie y girado hacia la cámara.
 * aDir: dirección local; aSize: altura, media anchura, densidad y semilla; aKind: 0 paraguas, 1 chorro, 2 con viento.
 */
export const PLUME_VERT = /* glsl */ `
attribute vec3 aDir;attribute vec4 aSize;attribute vec3 aColor;attribute float aKind;
uniform vec3 uCam;varying vec2 vQ;varying vec3 vL;varying vec3 vC;varying float vK;varying float vSeed;varying float vKind;
void main(){
  vec3 to=normalize(uCam-aDir),side=cross(aDir,to);float edge=length(side);
  // Con viento, el plano es siempre el mismo: hacia el este.
  side=aKind>1.5?normalize(cross(vec3(0.,1.,0.),aDir)):edge>1e-3?side/edge:vec3(1.,0.,0.);
  vQ=vec2(position.x*2.,position.y+.5);
  float x=aKind>1.5?position.x+.42:position.x*2.;
  vL=aDir*(.998+vQ.y*aSize.x)+side*x*aSize.y;
  // La cola es ancha: se tiende hacia un lado para que también se vea desde arriba.
  if(aKind>1.5)vL+=cross(aDir,side)*vQ.y*aSize.x*1.7;
  vC=aColor;vKind=aKind;vSeed=aSize.w;
  // Desde arriba el rectángulo se vería de canto.
  vK=aSize.z*(aKind>1.5?1.:smoothstep(.12,.45,edge));
  gl_Position=projectionMatrix*modelViewMatrix*vec4(vL,1.);
}`
export const PLUME_FRAG = /* glsl */ `
precision highp float;
uniform vec3 uCam;uniform vec3 uSunLocal;uniform float uTime;
varying vec2 vQ;varying vec3 vL;varying vec3 vC;varying float vK;varying float vSeed;varying float vKind;
${NOISE}
void main(){
  float x=vQ.x,y=vQ.y,a=0.,t=uTime;
  if(vKind<.5){
    // Paraguas: el gas sube, se abre y cae por trayectorias balísticas.
    float e=y+x*x*.92,r=length(vec2(x,y));
    float n=.72+.5*snoise(vec3(x/(.25+y)*3.4,r*3.6-t*.16,vSeed));
    float shell=exp(-pow((e-.88)/.075,2.))*.95+exp(-pow((e-.76)/.16,2.))*.3;
    a=shell*n+smoothstep(.98,.2,e)*.16*n+exp(-pow(x/(.045+.13*y),2.))*(1.-y)*.95;
    a*=smoothstep(1.,.86,abs(x))*smoothstep(1.,.93,y);
  }else if(vKind<1.5){
    // Chorro: hielo expulsado a más de 1000 km/h que se abre poco.
    float w=.05+.42*y,q=x/w;
    float n=.7+.45*snoise(vec3(q*1.3,y*5.-t*.42,vSeed))+.2*snoise(vec3(q*3.,y*13.-t*.8,vSeed+4.));
    a=exp(-q*q*1.4)*pow(1.-y,1.7)*n*(.3+.09/(w+.02));
  }else{
    // Columna oscura que, al llegar arriba, el viento arrastra hacia un lado.
    float u=x*.5+.42,col=exp(-pow(u/.024,2.))*smoothstep(.86,.7,y);
    float h=.7+.05*snoise(vec3(u*5.-t*.05,vSeed,0.)),w=.07+.3*max(u,0.);
    float n=.65+.5*snoise(vec3(u*9.-t*.09,y*7.,vSeed));
    a=col*1.2+step(0.,u)*exp(-pow((y-h)/w,2.))*smoothstep(.95,.4,u)*n*1.4;
  }
  a=clamp(a*vK,0.,1.);if(a<.004)discard;
  // Sigue iluminado hasta que entra en la sombra de su mundo.
  float b=dot(vL,uSunLocal),sun=b<0.?smoothstep(.985,1.02,length(vL-uSunLocal*b)):1.;
  float mu=max(dot(normalize(vL-uCam),uSunLocal),0.);
  // Partículas diminutas: brillan mucho más a contraluz.
  vec3 c=vC*sun*(vKind>1.5?1.:.6+2.4*pow(mu,4.));
  gl_FragColor=vec4(c*a,vKind>1.5?a*.9:a*.22);
}`

/** Focos de lava: disco tendido sobre el suelo, casi invisible de día. */
export const HOT_VERT = /* glsl */ `
attribute vec3 aDir;attribute float aHeat;uniform float uSize;varying vec2 vQ;varying float vH;varying vec3 vN;
void main(){
  vec3 e=normalize(cross(vec3(0.,1.,0.),aDir)),n=cross(aDir,e);
  vQ=position.xy*2.;vH=aHeat;vN=aDir;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(aDir*1.003+(e*vQ.x+n*vQ.y)*uSize*(.6+aHeat*.5),1.);
}`
export const HOT_FRAG = /* glsl */ `
precision highp float;uniform vec3 uSunLocal;uniform float uTime;varying vec2 vQ;varying float vH;varying vec3 vN;
${NOISE}
void main(){
  float r=length(vQ);if(r>1.)discard;
  float night=mix(1.,.05,smoothstep(-.16,.1,dot(vN,uSunLocal)));
  float n=.75+.35*snoise(vec3(vQ*2.6,uTime*.12+vN.x*40.));
  vec3 c=vec3(1.,.62,.26)*exp(-r*r*46.)*2.4+vec3(1.,.24,.05)*exp(-r*r*9.)*.55*n;
  gl_FragColor=vec4(c*vH*night,1.);
}`
