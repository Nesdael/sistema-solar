/** Fragmentos GLSL propios de la Tierra: color de la luz, huracanes y auroras. */
import { MAX_CYCLONES } from '@/engine/cyclones'
import { CUT, NOISE } from './common'

/**
 * Luz solar que llega al suelo tras cruzar el aire, relativa a la del mediodía. El azul se dispersa
 * antes que el rojo: de ahí los atardeceres. Espesores ópticos reales de Rayleigh y del ozono; el
 * camino se acorta en el horizonte para que la franja se aprecie desde el espacio.
 */
export const SUNLIGHT = /* glsl */ `
vec3 sunlight(float mu){
  float m=1./(max(mu,0.)+.055)-2.6;
  return exp(-vec3(.056,.136,.266)*max(m,0.));
}
`

/** Huracanes: sustituyen el mapa de nubes por una espiral con ojo. Necesita NOISE. */
export const CYCLONES = /* glsl */ `
uniform vec4 uStorm[${MAX_CYCLONES}];uniform float uStormK[${MAX_CYCLONES}];
float cyclones(vec3 l,float a,float time){
  for(int i=0;i<${MAX_CYCLONES};i++){
    if(uStormK[i]<.005)continue;
    vec3 c=uStorm[i].xyz;vec3 d=l-c;float R=uStorm[i].w;
    if(dot(d,d)>R*R*1.7)continue;
    vec3 e=normalize(vec3(c.z,0.,-c.x));vec3 n=cross(c,e);
    vec2 p=vec2(dot(d,e),dot(d,n))/R;float r=length(p);
    // Giran en sentido antihorario en el norte y horario en el sur; los brazos quedan atrás.
    float s=sign(c.y);float ang=atan(p.y,p.x)*s;float lr=log(r+.02);
    // El ruido gira con la tormenta y se estira a lo largo de los brazos.
    float w1=lr*3.1-time*.035;float cs=cos(w1),sn=sin(w1);vec2 q=mat2(cs,-sn*s,sn*s,cs)*p;
    float seed=float(i)*9.+R*400.;
    float n1=snoise(vec3(q*2.1,seed));float n2=snoise(vec3(q*6.5,seed+4.));float n3=snoise(vec3(p*21.,seed+time*.01));
    float turn=ang+lr*3.1-time*.035;
    float arms=.5+.5*sin(turn*2.+n1*1.3);
    float grain=n2*.6+n3*.4;
    float edge=r*(1.+n1*.22);
    float wall=smoothstep(.42,.12,edge+grain*.05);
    float band=smoothstep(1.05,.2,edge)*smoothstep(.3,.95,arms*.8+grain*.34+.12);
    float veilc=smoothstep(.85,.15,edge)*(.42+.2*grain);
    float dens=max(max(wall*(.9+.1*grain),band*(.84+grain*.2)),veilc);
    // Ojo, algo irregular, con la pared más densa alrededor.
    dens*=mix(.12,1.,smoothstep(.02,.05,r*(1.+.25*n2)));
    float area=smoothstep(1.28,.5,r+n1*.16+grain*.08)*uStormK[i];
    a=mix(a,dens,area);
  }
  return a;
}
`

/** Altura superior de la capa de auroras: 300 km. */
export const AURORA_TOP = 1.047

/**
 * Auroras boreales y australes: cortinas entre 100 y 300 km, a escala real, sumadas en capas a lo largo
 * de la mirada. Verde abajo y rojo arriba (oxígeno), con borde violeta (nitrógeno).
 */
export const AURORA_FRAG = /* glsl */ `
precision highp float;
uniform vec3 uCam;uniform vec3 uSunLocal;uniform float uTime;uniform float uOpacity;
varying vec3 vLocal;
${NOISE}
const vec3 POLE=vec3(.0482,.9868,.1545);
vec3 glow(vec3 x,float h){
  float c=dot(x,POLE);float th=acos(clamp(abs(c),0.,1.))*57.2958;
  if(th>32.||th<10.)return vec3(0.);
  float night=1.-smoothstep(-.3,-.02,dot(x,uSunLocal));
  if(night<=0.)return vec3(0.);
  vec3 e=normalize(x-POLE*c);vec3 s=uSunLocal-POLE*dot(uSunLocal,POLE);
  // El óvalo se ensancha hacia la medianoche.
  float oval=20.-3.*dot(e,s/max(length(s),.05));
  if(abs(th-oval)>7.5)return vec3(0.);
  float side=sign(c)*4.;
  float n=snoise(e*2.6+vec3(0.,uTime*.018,side));
  float fold=snoise(e*6.+vec3(uTime*.02,side,0.))+.35*snoise(e*15.+vec3(side,uTime*.03,0.));
  float f=th-oval-n*2.6-fold*.55;
  if(abs(f)>4.6)return vec3(0.);
  float g=f+1.6+n*1.6;
  float line=exp(-f*f*2.2)+.6*exp(-g*g*4.);
  float haze=.13*exp(-f*f*.16);
  // Los rayos finos solo hacen falta donde hay cortina.
  float rays=0.;
  if(line>.02){rays=.5+.5*snoise(vec3(e.xz*46.,e.y*30.+uTime*.16));rays=.25+1.1*rays*rays;}
  float patchy=smoothstep(-.35,.65,snoise(e*3.1+vec3(side,0.,uTime*.045)));
  float k=(line*rays+haze)*(.15+patchy)*night;
  vec3 col=vec3(.12,1.,.42)*exp(-pow((h-.16)/.17,2.))+vec3(.95,.12,.2)*.3*smoothstep(.2,.5,h)*exp(-max(h-.45,0.)*3.)+vec3(.5,.2,1.)*.35*exp(-h*h*260.);
  return col*k;
}
void main(){
  vec3 d=normalize(vLocal*${AURORA_TOP}-uCam);
  float b=dot(uCam,d),q=dot(uCam,uCam)-b*b;
  // Mancha fija de ruido que rompe el escalonado entre capas.
  float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  vec3 sum=vec3(0.);
  for(int i=0;i<LAYERS;i++){
    float h=(float(i)+j)/float(LAYERS);
    float R=mix(1.0157,${AURORA_TOP},h);
    float D=R*R-q;if(D<=0.)continue;D=sqrt(D);
    // Camino dentro de la capa: mayor cuanto más rasante.
    float w=min(R/D,7.);
    vec3 x=uCam+d*(-b-D);
    if(-b-D>0.)sum+=glow(x/R,h)*w;
    // La cara lejana solo se ve por encima del horizonte.
    if(q>1.)sum+=glow((uCam+d*(-b+D))/R,h)*w;
  }
  gl_FragColor=vec4(sum/float(LAYERS)*uOpacity,1.);
}`

/**
 * Dispersión de Rayleigh (aire) y de Mie (aerosoles), con absorción del ozono, integrada en espacio
 * local, donde el planeta es la esfera unidad. Los espesores ópticos verticales son los reales; la altura de
 * escala está aumentada para que la capa se vea a tamaño de pantalla.
 */
export const AIR_FRAG = /* glsl */ `
precision highp float;
uniform vec3 uCam;uniform vec3 uSunLocal;uniform float uTop;uniform float uH;uniform float uGain;uniform float uAir;
varying vec3 vPos;varying vec3 vW;
${CUT}
const vec3 RAY=vec3(.046,.108,.265);const vec3 OZONE=vec3(.01,.028,.0013);const float MIE=.03;
vec2 hit(vec3 o,vec3 d,float r){float b=dot(o,d),c=dot(o,o)-r*r,h=b*b-c;if(h<0.)return vec2(1e9,-1e9);h=sqrt(h);return vec2(-b-h,-b+h);}
/** Masa de aire hacia el Sol (aproximación de Schüler a la función de Chapman): crece al pasar rozando el planeta. */
float airmass(float r,float mu){
  float X=r/uH,c=sqrt(X*1.5708);
  float up=exp(-(r-1.)/uH)*c/((c-1.)*abs(mu)+1.);
  if(mu>=0.)return up;
  float g=r*sqrt(max(1.-mu*mu,0.));
  return 2.*exp(min((1.-g)/uH,9.))*sqrt(g/uH*1.5708)-up;
}
void main(){
  if(inCut(vW))discard;
  vec3 p0=vPos*uTop;vec3 d=normalize(p0-uCam);vec2 a=hit(uCam,d,uTop);
  if(a.y<0.||a.x>1e8)discard;
  float t0=max(a.x,0.),t1=a.y;vec2 g=hit(uCam,d,1.);float veil=1.;
  if(g.x>0.&&g.x<1e8){t1=min(t1,g.x);veil=mix(.36,1.,pow(1.-clamp(-dot(uCam+d*g.x,d),0.,1.),2.6));}
  float ds=(t1-t0)/float(STEPS);vec3 sumR=vec3(0.),sumM=vec3(0.),tw=vec3(0.);float od=0.;
  for(int i=0;i<STEPS;i++){
    vec3 x=uCam+d*(t0+(float(i)+.5)*ds);float r=length(x);
    float rho=exp(-max(r-1.,0.)/uH)*ds/uH;od+=rho*.5;
    float mu=dot(x/r,uSunLocal);
    vec3 view=exp(-(RAY+OZONE+MIE)*od);
    vec3 T=view*exp(-(RAY+OZONE+MIE)*max(airmass(r,mu),0.));
    sumR+=T*rho;sumM+=T*rho*exp(-max(r-1.,0.)/uH*2.);
    // Segundo rebote: el azul que queda en el crepúsculo.
    tw+=view*rho*smoothstep(-.2,.12,mu);
    od+=rho*.5;
  }
  float mu=dot(d,uSunLocal);float gm=.76;
  float pr=.75*(1.+mu*mu);float pm=(1.-gm*gm)/pow(1.+gm*gm-2.*gm*mu,1.5);
  vec3 c=RAY*sumR*pr+MIE*sumM*min(pm,14.)+RAY*vec3(.5,.8,1.)*tw*.07;
  // A contraluz, los rebotes sucesivos encienden el borde.
  float fwd=max(mu,0.);c*=1.+5.*pow(fwd,5.);c+=tw*vec3(.05,.085,.16)*(pow(fwd,24.)*12.+pow(fwd,5.)*1.6);
  float al=1.-exp(-dot(RAY+OZONE+MIE,vec3(.3333))*od);
  gl_FragColor=vec4(c*uGain,clamp(al,0.,1.)*.85)*veil*uAir;
}`
