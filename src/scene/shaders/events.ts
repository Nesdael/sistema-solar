/** Eventos cósmicos en volumen. El escenario mide 1,5 de radio; `uS` es el momento, de 0 a 1. Cada `EV` es un programa. */
import { BIRTH, CROWD, EJECTA, LOBES, PLANETS, QUASAR, STORM, TIDAL } from './events2'

const HEAD = /* glsl */ `
precision highp float;precision highp samplerCube;
uniform samplerCube uSky;uniform vec3 uCam;uniform float uS;uniform float uTime;
varying vec3 vRay;
vec3 o,d,col=vec3(0.);float tr=1.,jit;
#define S(a,b,x) smoothstep(a,b,x)
float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=p-i;f*=f*(3.-2.*f);
  return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return n3(p)*.5+n3(p*2.1+7.)*.3+n3(p*4.3+3.)*.2;}
float ridge(vec3 p){float a=1.-abs(2.*n3(p)-1.),b=1.-abs(2.*n3(p*2.2+5.)-1.);return a*a*.65+b*b*a*.5;}
vec3 heat(float T){float t=clamp(T,1000.,30000.)/100.;
  return pow(clamp(vec3(t<66.?1.:1.2929*pow(t-60.,-.1332),t<66.?.39*log(t)-.6318:1.1299*pow(t-60.,-.0755),t>66.?1.:t<19.?0.:.5432*log(t-10.)-1.1963),0.,1.),vec3(2.2));}
vec2 ball(vec3 c,float r){vec3 q=o-c;float b=dot(q,d);vec3 x=cross(q,d);float h=r*r-dot(x,x);if(h<0.)return vec2(1e9,-1e9);h=sqrt(h);return vec2(-b-h,-b+h);}
/** Distancia del rayo a un punto; enorme si queda detrás. */
float miss(vec3 c){vec3 q=c-o;return dot(q,d)<0.?length(q):length(cross(q,d));}
float glow(vec3 c,float r){float e=miss(c);return exp(-max(e-r,0.)/r*1.6)+.12/(1.+e*e/(r*r)*.6);}
/** Superficie de una estrella con granos y borde oscurecido. */
vec3 skin(vec3 p,vec3 c,float r,float T,float cell,float rough){vec3 n=(p-c)/r;float m=max(0.,-dot(n,d)),g=fbm(n*cell+uTime*.05);return heat(T*(.82+.36*g*rough+.1*m))*(.3+.7*sqrt(m))*(.6+.9*g*rough);}
/** Luz de un chorro doble a lo largo de Y. El que se acerca a la cámara se ve más brillante. */
float jet(vec3 p,float w0,float open,float len){float y=abs(p.y),w=w0+open*y,r=length(p.xz)/w;if(y>len||r>2.5)return 0.;
  float b=pow(1./(1.-.75*dot(-d,vec3(0.,sign(p.y),0.))),1.8);return exp(-r*r*1.8)*(.35+1.1*n3(vec3(p.xz/w*1.5,y*7.-uTime*5.)))*S(len,len*.7,y)*b*.06/w;}
`
const TAIL = /* glsl */ `
void main(){o=uCam;d=normalize(vRay);jit=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));scene();gl_FragColor=vec4(min(col+tr*textureCube(uSky,d).rgb,vec3(24.)),1.);}`

/** 0 supernova, 1 hipernova, 2 estallido de rayos gamma. */
const DEATH = /* glsl */ `
void scene(){
  float boom=S(.275,.29,uS),k=max(0.,(uS-.28)/.72),R0=EV==0?.42:.24,R=R0+(EV==2?.7:EV==1?.92:.78)*pow(k,.55),end=1e9;
  float T=EV==0?3500.:15000.,sink=S(.16,.19,uS)*(1.-boom);
  if(boom<1.){
    vec2 b=ball(vec3(0.),R0);
    float swell=S(.2,.275,uS);
    if(b.x>0.&&b.x<1e8){vec3 p=o+d*b.x;vec3 s=skin(p,vec3(0.),R0,T*(1.+swell*.8),EV==0?4.:7.,1.)*(EV==0?mix(vec3(1.35,.62,.3),vec3(1.2),swell):vec3(1.5))*(1.+swell*1.4);
      // En el hundimiento la superficie se aclara para enseñar el centro.
      col+=s*(1.-sink*.82)*(1.-boom);tr*=mix(1.-boom,sink*.25,sink);
      float e=miss(vec3(0.)),c=mix(.13,.02,S(.17,.2,uS)),sh=mix(.03,R0,S(.205,.275,uS));
      col+=sink*(vec3(.7,.85,1.)*exp(-e*e/(c*c))*3.+vec3(1.,.55,.25)*exp(-abs(e-sh)/.018)*S(.2,.215,uS)*1.3+vec3(1.,.5,.2)*.25*S(R0,0.,e));}
    else if(b.y>1e-3&&b.y<1e8){col+=heat(T)*.25;}
    else col+=(EV==0?vec3(1.,.42,.16):heat(T))*glow(vec3(0.),R0)*.3*(1.-boom);
  }
  // Fogonazo.
  float f=boom*exp(-k*22.),e=miss(vec3(0.));
  col+=f*heat(16000.)*(3.*exp(-e*e/(R*R)*2.)+.5*exp(-e*1.6));
  if(boom<=0.&&(EV==0||uS<.2))return;
  vec2 b=ball(vec3(0.),1.55);b.x=max(b.x,0.);if(b.y<=b.x)return;
  float dt=(b.y-b.x)/float(STEPS),t=b.x+dt*jit,len=1.5*S(.2,.42,uS),pow2=EV==2?S(.2,.28,uS)*(1.-.93*S(.52,.75,uS)):S(.2,.28,uS)*(1.-S(.45,.8,uS));
  float cool=exp(-k*7.),pulse=EV==2?.45+1.3*pow(n3(vec3(uS*90.,1.,1.)),2.)*(1.-S(.5,.6,uS)):1.;
  for(int i=0;i<STEPS;i++){
    vec3 p=o+d*t;float r=length(p);
    #if EV>0
    col+=tr*dt*22.*jet(p,EV==1?.03:.016,EV==1?.13:.055,len)*pow2*pulse*(EV==2?1.6:1.)*(EV==1?vec3(.55,.7,1.):vec3(.62,.6,1.));
    #endif
    if(boom>0.&&r<R*1.15){
      vec3 q=p/R;
      #if EV==1
      q.y*=.82;q.xz*=1.12;
      #endif
      float w=fbm(q*2.6+3.),x=length(q)+(w-.5)*.42,fil=ridge(q*3.6+w*1.4);
      float shell=exp(-pow((x-.8)/.13,2.)),in1=exp(-pow((x-.45)/.28,2.));
      float den=(shell*(.05+3.2*fil*fil*fil)+in1*.8*fil*fil*fil)*S(1.12,.95,x);
      if(den>.004){
        // Al principio todo está muy caliente; después cada elemento brilla con su color.
        vec3 late=mix(vec3(1.,.2,.12),vec3(.12,.62,.72),S(.42,.62,w))+vec3(.9,.5,.15)*fil*in1;
        vec3 c=mix(late*.62,heat(mix(4200.,13000.,cool))*1.9,exp(-k*7.));
        float a=den*dt*(EV==2?2.2:5.)*mix(1.,2.1,exp(-k*5.));
        col+=tr*c*a*mix(.85,.2,S(0.,.32,k));tr*=exp(-a*(.12+.9*exp(-k*6.)));
      }
    }
    t+=dt;if(tr<.02)break;
  }
  // Lo que queda en el centro.
  float left=S(.42,.6,uS);
  #if EV==0
  col+=left*tr*vec3(.65,.82,1.)*(exp(-e*e/1.2e-4)*3.+.004/(e*e+.004)*.35);
  #else
  float z=length(vec2(length(cross(-o,d)),0.));col+=left*tr*vec3(1.,.72,.45)*exp(-pow((z-.05)/.012,2.))*1.4;if(z<.04)col*=1.-left;
  #endif
}`

const KILONOVA = /* glsl */ `
void scene(){
  float M=.4,q=max(0.,1.-uS/M),sep=.05+.4*pow(q,.4),ph=62.*(1.-pow(q,.62)),r=.062,done=S(M-.004,M+.004,uS),k=max(0.,(uS-M)/(1.-M));
  vec3 a=vec3(cos(ph),0.,sin(ph))*sep;
  if(done<1.){
    for(int i=0;i<2;i++){vec3 c=i==0?a:-a;vec2 b=ball(c,r);
      if(b.x>0.&&b.x<1e8){col+=skin(o+d*b.x,c,r,19000.,5.,.35)*2.2*(1.-done);tr=done;}
      else col+=vec3(.5,.7,1.)*glow(c,r)*.4*(1.-done);}
  }
  float e=miss(vec3(0.)),f=done*exp(-k*26.);
  col+=f*vec3(.85,.92,1.)*(4.*exp(-e*e*30.)+.6*exp(-e*2.));
  vec2 b=ball(vec3(0.),1.5);b.x=max(b.x,0.);if(b.y<=b.x||tr<.01)return;
  float dt=(b.y-b.x)/float(STEPS),t=b.x+dt*jit,R=.09+1.15*pow(k,.6),tail=S(.3,.4,uS)*(1.-S(.4,.52,uS)),J=done*(1.-S(.55,.72,uS)),len=1.45*S(.41,.52,uS);
  float blue=1.-S(.5,.78,uS),red=S(.52,.8,uS),fade=1.-.72*S(.8,1.,uS);
  for(int i=0;i<STEPS;i++){
    vec3 p=o+d*t;float l=length(p);
    // Brazos de materia arrancada.
    if(tail>0.){float ang=atan(p.z,p.x)-ph,sp=cos(2.*(ang+l*9.-.6)),w=exp(-pow(p.y/(.02+.06*l),2.))*S(.9,.1,l)*S(.03,.08,l);col+=tr*dt*tail*7.*vec3(1.,.62,.35)*pow(max(sp,0.),4.)*w*(.4+n3(p*14.));}
    if(J>0.)col+=tr*dt*16.*J*jet(p,.014,.07,len)*vec3(.7,.62,1.);
    if(done>0.&&l<R*1.12){
      vec3 s=p/R;float w=fbm(s*3.),x=length(s)+(w-.5)*.35,pole=abs(p.y)/max(l,1e-3),g=.35+1.5*pow(ridge(s*3.+w),1.5);
      float body=S(1.05,.6,x)*g*g*.8;
      // Por los polos sale lo más ligero, azul; por el ecuador lo más pesado, rojo.
      vec3 c=vec3(.38,.62,1.)*(.35+S(.25,.8,pole))*blue*1.5+vec3(1.,.24,.07)*(.3+S(.75,.15,pole))*(.25+red)*1.25;
      float u=body*dt*2.6;col+=tr*c*u*fade*(.42+2.*exp(-k*9.));tr*=exp(-u*.55);
    }
    t+=dt;if(tr<.02)break;
  }
}`

/** 4 púlsar, 5 magnetar. */
const FIELD = /* glsl */ `
void scene(){
  float r=EV==4?.09:.12,turn=uS*(EV==4?8.:5.)*6.2831853,tilt=EV==4?.7:.45;
  vec3 m=vec3(sin(tilt)*cos(turn),cos(tilt),sin(tilt)*sin(turn)),u=normalize(cross(m,vec3(0.,0.,1.)+m.zxy*.01)),w=cross(m,u);
  float flare=EV==5?S(.335,.345,uS)*exp(-max(0.,uS-.345)*55.):0.,tail=EV==5?S(.345,.38,uS)*exp(-max(0.,uS-.38)*5.):0.;
  float twist=EV==5?mix(2.6,.6,S(.33,.4,uS))*S(-.2,.3,uS):0.,end=1e9,beam=EV==4?.12+.88*S(.24,.34,uS):0.;
  vec2 b=ball(vec3(0.),r);
  float e=miss(vec3(0.));
  if(b.x>0.&&b.x<1e8){vec3 p=o+d*b.x;float cap=abs(dot(p/r,m));end=b.x;
    col+=skin(p,vec3(0.),r,EV==4?16000.:9000.,6.,.4)*1.5+vec3(.6,.8,1.)*S(.93,.98,cap)*2.;
    #if EV==5
    // Grietas de la corteza que se encienden con la llamarada.
    float g=S(.82,.97,1.-abs(2.*n3(p/r*3.5)-1.));col+=vec3(1.,.55,.3)*g*(.25*S(.1,.33,uS)+3.*flare+tail)*1.2;
    #endif
  }else col+=vec3(.5,.7,1.)*glow(vec3(0.),r)*.42;
  col+=flare*vec3(.85,.88,1.)*(4.*exp(-e*e*18.)+1.*exp(-e*2.2));
  vec2 v=ball(vec3(0.),1.5);v.x=max(v.x,0.);v.y=min(v.y,end);
  if(v.y>v.x){
    float dt=(v.y-v.x)/float(STEPS),t=v.x+dt*jit;
    for(int i=0;i<STEPS;i++){
      vec3 p=o+d*t;float l=length(p),c=dot(p,m)/l,s2=max(1.-c*c,1e-3),L=l/s2;
      // Líneas de un imán: r = L·sen²θ.
      float phi=atan(dot(p,u),dot(p,w))+twist*c*S(1.4,.2,L),line=0.;
      if(L<1.8)for(int j=0;j<4;j++){float Lk=j==0?.28:j==1?.5:j==2?.85:1.35,wd=.035*Lk+dt*.35;line+=exp(-pow((L-Lk)/wd,2.))*(.03/wd);}
      line*=.1+pow(.5+.5*cos(phi*8.),7.);
      col+=dt*line*(EV==4?vec3(.2,.5,1.)*1.7*(1.-.45*S(.24,.4,uS)):mix(vec3(.5,.35,1.),vec3(1.,.5,.6),S(.05,.33,uS)*(1.-S(.4,.6,uS)))*(2.+4.*flare))*S(1.5,.7,l);
      #if EV==4
      float th=acos(min(abs(c),1.)),bw=.085;
      col+=dt*beam*vec3(.55,.75,1.)*exp(-th*th/(bw*bw))*(.8+.5*n3(vec3(phi,l*9.-uTime*6.,1.)))*1.5/(.25+l)*S(1.5,.9,l)*S(r*.9,r*1.5,l);
      #else
      // Bola de fuego atrapada a un lado de la estrella.
      vec3 fp=u*(r*1.5);float fr=length(p-fp)/(.13+.05*tail);
      col+=dt*tail*vec3(1.,.5,.22)*exp(-fr*fr*1.6)*(1.+1.6*n3(p*22.+uTime))*9.;
      float sh=abs(l-(r+max(0.,uS-.345)*9.))/.05;col+=dt*S(.345,.35,uS)*(1.-S(.4,.5,uS))*vec3(.6,.6,1.)*exp(-sh*sh)*.7;
      #endif
      t+=dt;
    }
  }
  #if EV==4
  // El haz pasa por la cámara: un pulso.
  float hit=pow(max(abs(dot(normalize(o),m)),0.),220.)*beam;col+=hit*vec3(.75,.87,1.)*(2.5*exp(-e*e*40.)+.3*exp(-e*2.));
  #endif
}`

const WAVES = /* glsl */ `
#define M .7
float phase(float s){return 46.*(1.-pow(max(0.,1.-s/M),.62));}
float height(vec2 p){
  float r=length(p),s=uS-r*.085,a=atan(p.y,p.x);
  if(s<-.02)return 0.;
  float q=max(0.,1.-s/M),amp=s<M?.026/pow(max(q,.03),.27):.067*exp(-(s-M)*60.);
  return amp*cos(2.*a-2.*phase(max(s,0.))-(s>M?(s-M)*260.:0.))*S(.1,.4,r)/(.55+r*.55)*S(1.55,1.25,r)-.07*exp(-r*r*14.);
}
void scene(){
  float q=max(0.,1.-uS/M),sep=.04+.17*pow(q,.35),ph=phase(uS),one=S(M-.004,M+.004,uS),end=1e9;
  vec3 a=vec3(cos(ph),0.,sin(ph))*sep;
  for(int i=0;i<2;i++){vec3 c=(i==0?a:-a)*(1.-one)+vec3(0.,.06,0.);float r=mix(.05,.066,one);vec2 b=ball(c,r);
    if(b.x>0.&&b.x<end)end=b.x;
    float z=length(cross(c-o,d));if(dot(c-o,d)>0.)col+=vec3(1.,.72,.45)*exp(-pow((z-r*1.12)/(r*.1),2.))*.9;}
  // Superficie: se busca dónde la cruza el rayo.
  vec2 lim=ball(vec3(0.),1.56);lim.x=max(lim.x,0.);
  float A=.24,t0=(A-o.y)/d.y,t1=(-A-o.y)/d.y;lim.x=max(lim.x,min(t0,t1));lim.y=min(lim.y,max(t0,t1));
  if(lim.y>lim.x){
    float dt=(lim.y-lim.x)/float(STEPS),t=lim.x+dt*jit*.5,g0=0.;
    for(int i=0;i<=STEPS;i++){
      vec3 p=o+d*t;float g=p.y-height(p.xz);
      if(i>0&&g*g0<0.){
        float x=t-dt*abs(g)/(abs(g)+abs(g0));if(x>end)break;
        p=o+d*x;float r=length(p.xz),h=height(p.xz),fw=.0035+x*.0016/max(.25,abs(d.y)+.2);
        if(r<1.55){
          vec2 e=vec2(.012,0.);vec3 n=normalize(vec3(h-height(p.xz+e.xy),.012,h-height(p.xz+e.yx)));
          vec2 c=abs(fract(p.xz*8.+.5)-.5)/8.;float grid=S(fw*1.6,fw*.4,min(c.x,c.y));
          float v=clamp(h*13.+(r<.35?.0:0.),-1.,1.),k=S(1.55,1.2,r);
          vec3 base=mix(vec3(.05,.16,.42),vec3(.42,.12,.5),.5-.5*v)*(.25+abs(v)*1.2);
          vec3 s=base*(.5+.8*max(0.,dot(n,normalize(vec3(.4,.7,.3)))))+vec3(.25,.75,1.)*grid*(.3+.8*abs(v))+vec3(.6,.85,1.)*pow(max(0.,dot(reflect(d,n),normalize(vec3(.3,.8,-.4)))),24.)*.35;
          col+=tr*s*k*.85;tr*=1.-.62*k;
        }
      }
      g0=g;t+=dt;
    }
  }
  if(end<1e8){tr=0.;}
  float f=exp(-abs(uS-M)*70.);col+=f*vec3(.6,.75,1.)*.8*exp(-miss(vec3(0.))*5.);
}`
export const EVENT_FRAG: readonly string[] = [DEATH, DEATH, DEATH, KILONOVA, FIELD, FIELD, WAVES, QUASAR, QUASAR, LOBES, TIDAL, CROWD, PLANETS, BIRTH, EJECTA, STORM].map((body) => HEAD + body + TAIL)
