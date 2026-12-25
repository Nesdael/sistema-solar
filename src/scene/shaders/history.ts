/** Un sombreador por escena de la historia del universo. Todos comparten ruido, cámara y salida. */
import type { SceneId } from '@/data/history'

const HEAD = /* glsl */ `
precision highp float;
uniform vec2 uRes,uShift,uLook;uniform float uTime,uF,uA,uMode,uSteps;uniform sampler2D uTex,uTex2,uTex3;
float h1(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float h2(vec2 p){return h1(vec3(p,1.7));}
vec3 h3(vec3 p){return vec3(h1(p),h1(p+17.3),h1(p+41.9));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
vec3 ray(vec2 uv,float z){vec3 d=normalize(vec3(uv,-z));d.yz=rot(uLook.y)*d.yz;d.xz=rot(uLook.x)*d.xz;return d;}
vec3 eye(float r){vec3 o=vec3(0.,0.,r);o.yz=rot(uLook.y)*o.yz;o.xz=rot(uLook.x)*o.xz;return o;}
vec3 sky(vec3 d){vec3 c=vec3(0.);
 for(int k=0;k<2;k++){float s=k==0?55.:120.;vec3 p=d*s,i=floor(p),f=fract(p)-.5;float r=h1(i+float(k)*7.3);
  if(r>.955){vec3 o=h3(i)-.5;float q=length(f-o*.5),m=pow((r-.955)/.045,3.);c+=mix(vec3(1.,.82,.66),vec3(.72,.84,1.),h1(i+1.9))*smoothstep(.11,0.,q)*(.16+m*1.2);}}
 return c;}
float sph(vec3 o,vec3 d,vec3 c,float r){vec3 p=o-c;float b=dot(p,d),q=b*b-dot(p,p)+r*r;return q<0.?-1.:-b-sqrt(q);}
`
const TAIL = /* glsl */ `
void main(){vec2 uv=(gl_FragCoord.xy-.5*uRes)/(.5*uRes.y)-uShift;vec3 c=max(scene(uv,uF),0.);c=pow(1.-exp(-c*1.15),vec3(1./2.2));
 c=mix(c,c*c*(3.-2.*c),.85);float g=dot(c,vec3(.3,.59,.11));c=max(mix(vec3(g),c,1.28),0.);gl_FragColor=vec4(c+(h2(gl_FragCoord.xy)-.5)/200.,uA);}`

/** Plasma por todas partes: no hay un centro. */
const BANG = `vec3 scene(vec2 uv,float f){vec3 d=ray(uv,1.4);float z=1.+f*1.6;vec3 p=d*3.2*z;
 float w=fbm(p+vec3(0.,uTime*.25,0.)),n=fbm(p*1.7+w*3.+uTime*.12),m=pow(1.-abs(2.*fbm(p*2.6-w*2.-uTime*.1)-1.),5.);
 vec3 c=mix(vec3(1.,.5,.18),vec3(1.,.9,.72),smoothstep(.25,.7,n))*(.12+1.5*n*n)+vec3(1.,.8,.62)*m*.9;
 return c*mix(1.,.62,f)+vec3(3.)*exp(-f*26.);}`
/** Irregularidades que se estiran sin parar, con una retícula que deja ver el crecimiento. */
const INFLATION = `vec3 scene(vec2 uv,float f){uv+=uLook*vec2(-.3,.3);float s=uTime*.42+f*9.;vec3 c=vec3(0.);float sum=0.,n=0.,g=0.;
 for(int i=0;i<6;i++){float k=fract(s/6.+float(i)/6.),z=exp2((1.-k)*6.-2.),w=sin(k*3.14159);w*=w;float id=floor(s/6.+float(i)/6.)*7.+float(i)*3.;
  vec2 q=uv*z;n+=w*fbm(vec3(q*1.4,id));vec2 e=abs(fract(q*.8)-.5);g+=w*smoothstep(.03*max(z,.4),0.,min(e.x,e.y)-.0)*step(z,14.)*.5;sum+=w;}
 n/=sum;g/=sum;float v=smoothstep(.3,.68,n);
 c=mix(vec3(.05,.025,.16),vec3(.5,.24,.8),v)+vec3(1.,.62,.3)*pow(v,4.)*.9;c+=vec3(.6,.7,1.)*g*.3;c*=.7;
 return c*(1.25-.35*length(uv))+vec3(1.)*exp(-f*20.);}`
/** Quarks que se juntan de tres en tres (0) o protones y neutrones que forman helio (1). */
const PARTICLES = `
vec4 ball(vec2 p,float r,vec3 col){float d=length(p);vec3 c=col*exp(-max(d-r,0.)/(r*.7))*.35;float a=0.;if(d<r){float z=sqrt(r*r-d*d)/r;c=col*(.22+.85*max(0.,dot(vec3(p/r,z),normalize(vec3(-.4,.6,.7)))))+pow(max(0.,dot(vec3(p/r,z),normalize(vec3(-.3,.5,.9)))),26.)*.5;a=1.;}return vec4(c,a);}
vec3 scene(vec2 uv,float f){vec3 fog=mix(vec3(.34,.1,.05),vec3(.1,.035,.03),f);if(uMode>.5)fog=mix(vec3(.2,.08,.04),vec3(.05,.03,.035),f);
 vec3 c=fog*(.5+1.4*fbm(vec3(uv*1.5,uTime*.1)));
 for(int i=6;i>=0;i--){float z=1.1+float(i)*.75,fade=1./(1.+float(i)*.55);vec2 q=(uv+uLook*vec2(-.25,.25)*(1.5-z*.2))*z*1.05+vec2(float(i)*3.7,float(i)*1.9)+uTime*vec2(.05,.03)*(mod(float(i),2.)*2.-1.);q=rot(float(i)*.83+.2)*q;
  vec2 ce=floor(q),l=fract(q)-.5;vec3 r=h3(vec3(ce,float(i)));if(r.x<.12)continue;
  float t=uTime*(1.2+r.y),on=smoothstep(r.z*.6,r.z*.6+.32,f);vec2 mid=(r.yz-.5)*.34*vec2(1.,1.)+.05*vec2(sin(t*.6+r.x*20.),cos(t*.5+r.y*20.));
  bool he=uMode<.5||r.x>.72;int cnt=uMode<.5?3:he?4:1;vec4 acc=vec4(0.);
  if(uMode<.5)acc.rgb+=vec3(1.,.55,.3)*exp(-dot(l-mid,l-mid)*60.)*.5*on;
  for(int k=0;k<4;k++){if(k>=cnt)break;float a=float(k)*6.2832/float(cnt)+t*(uMode<.5?1.6:.5)+r.y*9.;
   float far=.2+.12*h1(vec3(ce,float(k)+9.)),near=uMode<.5?.068:.062;float R=mix(far+.05*sin(t*2.7+float(k)*2.1),near,on);if(cnt==1)R=0.;
   vec3 col=uMode<.5?(k==0?vec3(1.,.22,.18):k==1?vec3(.25,.9,.35):vec3(.28,.45,1.)):(cnt==1||k<2?vec3(1.,.3,.2):vec3(.55,.68,.85));
   if(uMode>.5&&cnt==4)col=k==0||k==2?vec3(1.,.3,.2):vec3(.55,.68,.85);
   vec4 b=ball(l-mid-R*vec2(cos(a),sin(a)),uMode<.5?.05:.066,col);acc=vec4(mix(acc.rgb+b.rgb*(1.-b.a),b.rgb,b.a),max(acc.a,b.a));}
  if(uMode>.5&&he)acc.rgb+=vec3(1.,.9,.7)*exp(-dot(l-mid,l-mid)*40.)*2.5*smoothstep(0.,.5,on)*smoothstep(1.,.5,on);
  c=mix(c+acc.rgb*fade,acc.rgb*fade+fog*(1.-fade)*.6,acc.a);}
 return c*(1.15-.2*length(uv));}`
/** La niebla se aclara cuando los electrones quedan unidos a los núcleos. */
const ATOMS = `vec3 scene(vec2 uv,float f){float clear=smoothstep(.25,.95,f);vec3 c=mix(vec3(.95,.45,.16),vec3(.1,.035,.02),clear)*(.45+1.1*fbm(vec3(uv*1.3+uTime*.03,uTime*.08)));
 for(int i=5;i>=0;i--){float z=1.+float(i)*.7,fade=mix(exp(-float(i)*.9)*.75,1./(1.+float(i)*.4),clear);vec2 q=(uv+uLook*vec2(-.25,.25)*(1.5-z*.2))*z*.8+vec2(float(i)*2.3,float(i)*4.1)+uTime*.025*vec2(1.,-.6);q=rot(float(i)*.83+.35)*q;
  vec2 ce=floor(q),l=fract(q)-.5;vec3 r=h3(vec3(ce,float(i)+3.));vec2 m=(r.xy-.5)*.3;l-=m;float d=length(l),on=smoothstep(.2+r.z*.45,.45+r.z*.45,f);
  vec3 a=vec3(1.,.42,.25)*(smoothstep(.034,.022,d)*1.5+exp(-d*34.)*.6);
  float cl=exp(-pow((d-.17)/.07,2.))*(.6+.4*noise(vec3(l*22.,uTime*2.)));a+=vec3(.32,.62,1.)*(cl*.55+exp(-d*8.)*.16)*on;
  float t=uTime*(3.+r.x*2.);vec2 e=mix(vec2(sin(t*.7+r.x*9.),cos(t*.9+r.y*9.))*.42+.07*vec2(sin(t*3.1),cos(t*2.7)),.17*vec2(cos(t*1.6),sin(t*1.6)),on);float de=length(l-e);
  a+=vec3(.4,.72,1.)*(smoothstep(.016,.008,de)*1.6+exp(-de*45.)*.7);c+=a*fade;}
 return c;}`
/** El mapa real de Planck, visto desde dentro; empieza con el color que tenía entonces. */
const CMB = `vec3 scene(vec2 uv,float f){vec3 d=ray(uv,1.05);d.xz=rot(uTime*.02)*d.xz;vec2 t=vec2(atan(d.z,d.x)/6.28318+.5,asin(clamp(d.y,-1.,1.))/3.14159+.5);
 float v=textureGrad(uTex,t,vec2(.0006),vec2(.0006)).r;v=clamp((v-.5)*1.25+.5,0.,1.);
 vec3 a=vec3(1.,.42,.13)*(.75+.35*v),b=v<.5?mix(vec3(.01,.05,.3),vec3(.42,.6,.72),v*2.):mix(vec3(.62,.6,.42),vec3(.75,.1,.02),v*2.-1.);
 return mix(a,b*.72,smoothstep(.28,.62,f));}`
/** Gas frío (0) y después las primeras estrellas dentro de él (1). */
const GAS = `
float dens(vec3 p){float n=fbm(p*1.1),r=1.-abs(2.*fbm(p*.8+7.)-1.);return pow(smoothstep(.5,1.02,n*.5+r*r*.62),1.6)*2.2;}
vec3 star(int i){vec3 r=h3(vec3(float(i)*3.7,1.3,8.1));return (r-.5)*vec3(5.6,3.2,4.);}
vec3 scene(vec2 uv,float f){vec3 d=ray(uv,1.7),o=eye(5.2)+vec3(uTime*.02,0.,0.);vec3 c=vec3(0.);float T=1.,dt=7./uSteps,t=1.6+dt*h2(gl_FragCoord.xy);float k=uMode<.5?mix(.25,1.,f):1.;
 for(float i=0.;i<64.;i++){if(i>=uSteps)break;vec3 p=o+d*t;float g=dens(p)*k;vec3 e=mix(vec3(.022,.03,.06),vec3(.11,.055,.035),min(g,1.));
  if(uMode>.5){float hole=0.;for(int j=0;j<9;j++){float on=smoothstep(float(j)*.085,float(j)*.085+.2,f);if(on<=0.)continue;vec3 q=p-star(j);float L=dot(q,q),R=.95*on;hole=max(hole,smoothstep(R,R*.55,sqrt(L)));e+=vec3(.12,.2,.52)*on*.16/(.08+L);}g*=1.-hole*.8;}
  c+=T*e*g*dt*(uMode<.5?.42:.6);T*=exp(-g*dt*.75);t+=dt;}
 if(uMode>.5)for(int j=0;j<9;j++){float on=smoothstep(float(j)*.085,float(j)*.085+.05,f);if(on<=0.)continue;vec3 q=star(j)-o;float a=dot(q,d);if(a<0.)continue;float r=length(q-d*a)/a;vec2 s=uv;
  c+=vec3(.62,.78,1.)*on*(exp(-r*r*26000.)*6.+.000055/(r*r+.00003)*(.85+.15*sin(uTime*3.+float(j)*2.)))*(1.+3.*exp(-pow((f-float(j)*.085-.05)*22.,2.)));}
 return c;}`
export const GAL = `
vec4 gal(vec2 p,float tilt,float pa,float seed,float arms,float clump,vec3 young){p=rot(pa)*p;p.y/=tilt;float r=length(p);if(r>1.5)return vec4(0.);float a=atan(p.y,p.x);
 float sp=.5+.5*cos(a*2.-log(r+.06)*6.*arms-uTime*.03+seed+1.6*(noise(vec3(p*3.,seed+2.))-.5)),n=fbm(vec3(p*5.,seed)),n2=fbm(vec3(p*13.,seed+4.));
 float disc=exp(-r*3.6)*smoothstep(1.5,.7,r),arm=mix(1.,pow(sp,3.)*2.6+.07,arms*smoothstep(.06,.25,r));float kn=pow(n2*1.55,5.);
 float ir=mix(1.,smoothstep(.36,.68,n)*2.1,clump);vec3 c=mix(vec3(1.,.78,.5),young,smoothstep(.04,.42,r))*disc*arm*ir*(.45+n)*1.9;
 c+=vec3(1.,.4,.45)*kn*arm*disc*.55+young*pow(n2*1.45,8.)*disc*arm*2.2;c+=vec3(1.,.82,.58)*exp(-r*r*70.)*1.5*(1.-clump*.6);
 float dust=smoothstep(.5,.72,fbm(vec3(p*7.+2.,seed+9.)))*smoothstep(.05,.2,r)*arms*.65;return vec4(c*(1.-dust),1.);}`
/** Galaxias pequeñas que se acercan y se unen. */
const FIRST_GAL = GAL + `vec3 scene(vec2 uv,float f){vec3 c=sky(ray(uv,1.6))*.12;vec2 o=uLook*vec2(-.35,.35);
 for(int i=0;i<34;i++){vec3 r=h3(vec3(float(i),4.,2.));vec2 p=(r.xy-.5)*vec2(5.4,3.2)+o*.3;float s=.016+.03*r.z*r.z,d=length(uv-p);float on=smoothstep(r.z*.6,r.z*.6+.2,f+.2);c+=mix(vec3(1.,.5,.3),vec3(.6,.75,1.),r.x)*exp(-d*d/(s*s))*.5*on;}
 for(int i=0;i<7;i++){vec3 r=h3(vec3(float(i)+2.,9.,5.));float a=float(i)*.9+r.x,R=(.95+.5*r.y)*mix(1.,.16,smoothstep(0.,1.,f)*(.7+.3*r.z));vec2 p=vec2(cos(a+f*2.2),sin(a+f*2.2)*.62)*R+o;float s=.26+.2*r.z;
  c+=gal((uv-p)/s,.55+.4*r.x,r.y*6.+uTime*.02,float(i)*3.1,.25*f,1.,vec3(.5,.68,1.)).rgb*(.65+.5*f);}
 return c;}`
/** Red de filamentos y huecos: las aristas de un reparto del espacio en celdas. */
const WEB = `
vec2 cell(vec3 p){vec3 i=floor(p),f=fract(p);float a=9.,b=9.,e=9.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(x,y,z),r=g+h3(i+g)*.9-f;float d=dot(r,r);if(d<a){e=b;b=a;a=d;}else if(d<b){e=b;b=d;}else if(d<e)e=d;}return vec2(sqrt(b)-sqrt(a),sqrt(e)-sqrt(a));}
vec3 scene(vec2 uv,float f){vec3 d=ray(uv,1.5),o=vec3(uTime*.035,.4,-uTime*.05)+eye(1.5);vec3 c=vec3(0.);float n=min(uSteps,34.),dt=4.6/n,t=.25+dt*h2(gl_FragCoord.xy),w=mix(.34,.12,smoothstep(0.,1.,f));
 for(float i=0.;i<34.;i++){if(i>=n)break;vec3 p=o+d*t;p+=.16*vec3(noise(p*3.1),noise(p*3.1+7.),noise(p*3.1+15.));vec2 e=cell(p);float fil=exp(-e.y/w)*exp(-e.x/(w*1.3)),kn=pow(fil,3.);
  float g=noise(p*26.);c+=(vec3(.24,.17,.62)*fil+vec3(1.,.72,.42)*kn*(.6+3.2*pow(g,5.)))*dt*exp(-t*.42)*mix(.55,1.6,f);t+=dt;}
 return c*c*1.5+c*.18;}`
const MILKY = GAL + `vec3 scene(vec2 uv,float f){vec3 c=sky(ray(uv,1.6))*.35;vec2 p=uv/1.28;float tilt=clamp(.55+uLook.y*.5,.16,1.);
 float g=smoothstep(0.,.75,f);c+=gal(p,tilt,-.35+uLook.x,1.4,g,1.-g,vec3(.52,.7,1.)).rgb*1.25;
 for(int i=0;i<4;i++){vec3 r=h3(vec3(float(i),2.,6.));float a=float(i)*1.7+f*2.6+r.x,R=mix(1.5,.12,smoothstep(0.,.45+r.z*.4,f));vec2 q=vec2(cos(a),sin(a)*.6)*R;float on=1.-smoothstep(.35+r.z*.35,.55+r.z*.4,f);if(on>0.)c+=gal((uv-q)/.24,.7,r.y*6.,float(i)+4.,0.,1.,vec3(.6,.74,1.)).rgb*on;}
 return c;}`
/** El disco del que salieron los planetas. */
const DISC = `vec3 scene(vec2 uv,float f){vec3 d=ray(uv,1.7),o=eye(4.4);vec3 c=sky(d)*.8;
 float b=length(cross(o,d));float tp=-o.y/d.y;if(tp>0.){vec3 p=o+d*tp;float r=length(p.xz),a=atan(p.z,p.x);
  if(r<3.2){float an=a+uTime*.35/pow(max(r,.2),1.5);float n=fbm(vec3(cos(an)*r*3.,sin(an)*r*3.,2.)),band=fbm(vec3(r*9.,cos(an)*.5,sin(an)*.5));
   float den=smoothstep(3.1,1.6,r)*smoothstep(.2,.36,r)*(.35+.9*n)*mix(1.,.45+band,.7);
   for(int i=0;i<6;i++){float R=.42+.36*float(i)+.03*float(i*i),w=.03+.012*float(i),on=smoothstep(.15+.08*float(i),.55+.07*float(i),f);den*=1.-.9*on*exp(-pow((r-R)/w,2.));}
   vec3 col=mix(vec3(1.,.72,.42),vec3(.4,.2,.13),smoothstep(.2,2.3,r));float al=clamp(den*1.5,0.,.95);c=mix(c,col*den*(1.5/(.35+r)),al);
   for(int i=0;i<6;i++){float R=.42+.36*float(i)+.03*float(i*i),on=smoothstep(.3+.08*float(i),.7+.05*float(i),f),q=float(i)*2.1-uTime*.35/pow(R,1.5);float s=.022+.011*float(i==3||i==4?3:i>4?2:1);vec3 e=p-vec3(cos(q)*R,0.,sin(q)*R);c+=vec3(1.,.86,.66)*on*(smoothstep(s,s*.55,length(e))*.9+exp(-length(e)*24.)*.35);}}}
 float r=b;c+=vec3(1.,.78,.45)*(smoothstep(.17,.14,r)*3.+.026/(.012+r*r))*mix(.6,1.,f);return c;}`
/** Planetas: 0 Tierra fundida, 1 choque y Luna, 2 la Tierra que cambia, 3 asteroide, 4 hoy (con mapas reales), 5 gigante roja. */
const PLANET = `
const vec3 SUN=vec3(-.72,.34,.6);
float land(vec3 n,float s){vec3 w=n+.22*vec3(noise(n*3.+s),noise(n*3.+s+5.),noise(n*3.+s+9.));return fbm(w*1.5+s)+.35*fbm(w*5.5+s*2.)-.02;}
vec3 lava(vec3 n,float hot){float a=fbm(n*3.+uTime*.012),b=1.-abs(2.*fbm(n*5.+a*2.)-1.);float crack=pow(b,mix(9.,2.2,hot));return mix(vec3(.05,.035,.03)*(.5+a),vec3(1.7,.5,.09),clamp(crack+hot*.35*a,0.,1.))+vec3(1.,.75,.3)*pow(crack,4.)*.8;}
vec3 scene(vec2 uv,float f){vec3 d=ray(uv,1.9),o=eye(3.9);vec3 S=normalize(SUN);vec3 c=sky(d);float R=1.;vec3 P=vec3(0.);
 if(uMode>4.5){vec3 g=vec3(0.,.1,-9.);float rr=mix(2.2,5.2,smoothstep(0.,1.,f)),t=sph(o,d,g,rr),b=length(cross(g-o,d));vec3 hot=mix(vec3(1.,.72,.36),vec3(1.,.28,.08),f);
  c+=hot*(exp(-max(b-rr,0.)*1.5)*.5+.35*rr/(1.+pow(max(b-rr,0.),2.)));if(t>0.){vec3 n=normalize(o+d*t-g);float mu=max(0.,-dot(n,d)),q=fbm(n*3.+uTime*.02);c=hot*(.4+.6*pow(mu,.6))*(.45+1.1*q)*1.5;}
  S=normalize(vec3(.35,.25,-1.));P=vec3(.35,-.3,1.);R=.42;}
 float t=sph(o,d,P,R),b=length(cross(P-o,d));vec3 air=vec3(.28,.52,1.);float am=1.;
 if(uMode<1.5)am=0.;if(uMode>1.5&&uMode<2.5)air=mix(vec3(.95,.5,.24),air,smoothstep(.05,.3,f));if(uMode>4.5){am=.35;air=vec3(1.,.5,.25);}
 if(uMode>2.5&&uMode<3.5)air=mix(air,vec3(.6,.34,.2),smoothstep(.55,.8,f));
 float td=dot(P-o,d);vec3 cp=normalize(o+d*td-P);if(t<0.)c+=air*am*exp(-(b-R)/(R*.045))*smoothstep(-.35,.5,dot(cp,S))*.75;
 if(t>0.){vec3 n=normalize(o+d*t-P);vec3 m=n;m.xz=rot(uTime*.02)*m.xz;float dl=dot(n,S),day=smoothstep(-.08,.25,dl)*max(dl,0.),mu=max(0.,-dot(n,d));vec3 s=vec3(.2);vec3 glow=vec3(0.);float spec=0.;
  if(uMode<.5){float hot=mix(1.,.45,f);vec3 l=lava(m,hot);glow=l*.62;s=vec3(.1);
   for(int i=0;i<7;i++){float k=fract(uTime*.16+float(i)*.37),id=floor(uTime*.16+float(i)*.37);vec3 q=normalize(h3(vec3(id,float(i),3.))-.5);float a=distance(m,q);glow+=vec3(1.,.72,.4)*(exp(-a*a*260.)*exp(-k*7.)*7.+exp(-pow((a-k*.4)/.02,2.))*exp(-k*6.)*1.6);}}
  else if(uMode<1.5){float hit=smoothstep(.3,.36,f);vec3 l=lava(m,mix(.25,1.,hit)*mix(1.,.6,smoothstep(.6,1.,f)));vec3 q=normalize(vec3(.75,.25,.6));glow=l*mix(.28,.75,hit)+vec3(1.,.8,.5)*exp(-pow(distance(n,q),2.)*mix(60.,3.,smoothstep(.33,.5,f)))*3.*hit*(1.-smoothstep(.45,.9,f));s=vec3(.14,.11,.1);}
  else if(uMode<2.5){float h=land(m,3.+floor(f*3.)*0.),L=smoothstep(.66,.7,h+.05*f);float ice=smoothstep(.34,.42,f)*smoothstep(.6,.5,f),cap=smoothstep(mix(.86,.05,ice),mix(.92,.2,ice),abs(m.y)+.12*(fbm(m*6.)-.5));
   vec3 sea=mix(vec3(.05,.16,.12),vec3(.012,.07,.2),smoothstep(.05,.3,f)),gr=mix(vec3(.3,.17,.1),vec3(.05,.095,.03),smoothstep(.66,.85,f)*smoothstep(.75,.35,abs(m.y)));s=mix(sea,gr*(.7+h*.6),L);s=mix(s,vec3(.8,.86,.92),cap);spec=(1.-L)*(1.-cap);
   float cl=smoothstep(.52,.75,fbm(m*vec3(2.6,5.,2.6)+vec3(uTime*.02,0.,4.)));s=mix(s,vec3(.92),cl*.8);spec*=1.-cl;float haze=1.-smoothstep(.02,.26,f);s=mix(s,vec3(.62,.34,.16),haze*.72);}
  else if(uMode<3.5){float h=land(m,7.),L=smoothstep(.62,.66,h);s=mix(vec3(.012,.07,.19),mix(vec3(.045,.085,.025),vec3(.24,.19,.11),smoothstep(.68,.9,h)),L);spec=1.-L;float cl=smoothstep(.54,.76,fbm(m*vec3(2.6,5.,2.6)+vec3(uTime*.02,0.,4.)));s=mix(s,vec3(.92),cl*.8);
   vec3 q=normalize(vec3(-.12,.22,.95));float a=distance(n,q),k=max(0.,f-.4),du=smoothstep(k*5.,k*3.2,a+.25*(fbm(m*5.)-.5))*step(.4,f);s=mix(s,vec3(.12,.085,.07)*(.6+fbm(m*7.)),du*.93);spec*=1.-du;
   glow+=step(.4,f)*(vec3(1.,.85,.6)*exp(-a*a*900.*max(.03,1.-k*7.))*exp(-k*13.)*12.+vec3(1.,.42,.12)*exp(-a*a*90.)*exp(-k*6.)*1.4+vec3(1.,.6,.3)*exp(-pow((a-k*3.4)/.03,2.))*exp(-k*10.));day*=mix(1.,.5,smoothstep(.55,.85,f));}
  else if(uMode<4.5){vec2 u=vec2(atan(m.z,-m.x)/6.28318,asin(clamp(m.y,-1.,1.))/3.14159+.5);vec2 dx=vec2(.0012),dy=vec2(.0012);s=pow(textureGrad(uTex,u,dx,dy).rgb,vec3(2.2))*1.15;float cl=textureGrad(uTex3,u+vec2(uTime*.0006,0.),dx,dy).r;s=mix(s,vec3(.9),cl*.85);
   glow=pow(textureGrad(uTex2,u,dx,dy).rgb,vec3(1.8))*vec3(1.,.8,.5)*2.2*smoothstep(.1,-.15,dl)*(1.-cl*.7);spec=smoothstep(.06,.02,s.r)*(1.-cl);}
  else{float h=land(m,3.);s=mix(vec3(.16,.1,.07),vec3(.24,.17,.12),h);glow=lava(m,.12)*.22*f;}
  c=s*day*2.1+glow;c+=vec3(1.,.9,.75)*pow(max(0.,dot(reflect(d,n),S)),60.)*spec*.7;c+=air*am*pow(1.-mu,2.6)*smoothstep(-.25,.4,dl)*.75;}
 if(uMode<.5){for(int i=0;i<10;i++){float k=fract(uTime*.16+float(i)*.37),id=floor(uTime*.16+float(i)*.37);if(i>6)break;vec3 q=normalize(h3(vec3(id,float(i),3.))-.5);q.xz=rot(-uTime*.02)*q.xz;}}
 if(uMode>.5&&uMode<1.5){vec3 dir=normalize(vec3(.75,.25,.6));float k=smoothstep(0.,.33,f);vec3 q=dir*mix(4.2,1.25,k*k)+vec3(0.,(1.-k)*.5,0.);float h=sph(o,d,q,.5);
  if(f<.345&&h>0.&&(t<0.||h<t)){vec3 n=normalize(o+d*h-q);c=vec3(.42,.3,.22)*(.4+fbm(n*4.))*max(0.,dot(n,S))*1.7+lava(n,.1)*.25;}
  float e=smoothstep(.33,.44,f);if(e>0.){float tp=-(o.y)/d.y;vec3 p=o+d*tp;float r=length(p.xz);if(tp>0.&&(t<0.||tp<t)){float an=atan(p.z,p.x)+uTime*.5/pow(max(r,.5),1.5);float n2=fbm(vec3(cos(an)*r*4.,sin(an)*r*4.,1.)),gr=pow(noise(vec3(cos(an)*r*22.,sin(an)*r*22.,4.)),5.);
    float den=smoothstep(1.1,1.3,r)*smoothstep(1.05+e*1.25,1.+e*.6,r)*(n2*n2*1.1+gr*2.6)*(1.-smoothstep(.62,.98,f)*.85);c=mix(c,mix(vec3(1.,.45,.15),vec3(.5,.42,.36),smoothstep(.45,.75,f))*1.1,clamp(den,0.,.9));}
   float g=smoothstep(.58,.95,f);if(g>0.){float a=uTime*.16+.6;vec3 mq=vec3(cos(a),.03,sin(a))*2.05;float mr=.27*g,mh=sph(o,d,mq,mr);if(mh>0.&&(t<0.||mh<t)){vec3 n=normalize(o+d*mh-mq);c=mix(lava(n,.5)*.7,vec3(.42,.41,.39)*(.5+fbm(n*5.))*max(.02,dot(n,S))*1.8,smoothstep(.75,1.,f));}}
   c+=vec3(1.,.85,.6)*exp(-pow((f-.35)*26.,2.))*2.2*exp(-length(uv)*.6);}}
 if(uMode>2.5&&uMode<3.5&&f<.41){float k=f/.4;vec3 q=normalize(vec3(-.12,.22,.95)),a=q*mix(2.6,1.,k)+vec3(1.4,.9,0.)*(1.-k);vec3 v=a-o;float z=dot(v,d);if(z>0.&&(t<0.||z<t+.2)){float r=length(v-d*z);c+=vec3(.8,.74,.66)*smoothstep(.02,.012,r)+vec3(1.,.6,.25)*exp(-r*60.)*smoothstep(.75,1.,k)*2.;
   vec3 tr=normalize(vec3(1.4,.9,0.)+q*1.6);for(int i=1;i<9;i++){vec3 w=v+tr*float(i)*.045;float zz=dot(w,d);c+=vec3(1.,.5,.2)*exp(-length(w-d*zz)*90.)*.35*smoothstep(.8,1.,k)/float(i);}}}
 return c;}`
/** Células con membrana en el agua, algunas dividiéndose, junto a una fuente caliente. */
const LIFE = `vec3 scene(vec2 uv,float f){vec2 o=uLook*vec2(-.3,.3);vec3 c=mix(vec3(.004,.03,.045),vec3(.02,.13,.15),smoothstep(-1.2,1.3,uv.y));
 c+=vec3(.05,.16,.15)*pow(fbm(vec3(uv.x*2.2+uv.y*.4,uTime*.05,2.)),3.)*smoothstep(-.6,1.2,uv.y)*2.;
 vec2 v=uv-vec2(.55,-1.);float pl=fbm(vec3(v.x*3.5,v.y*1.6-uTime*.35,1.));c+=vec3(1.,.42,.14)*exp(-dot(v,v)*3.)*.5+vec3(.24,.2,.16)*smoothstep(.55,0.,abs(v.x+(pl-.5)*.5*v.y)-v.y*.12)*pl*smoothstep(1.9,.1,v.y)*.55;
 for(int i=4;i>=0;i--){float z=1.15+float(i)*.7,fade=1./(1.+float(i)*.6),bl=.012+.02*abs(float(i)-1.);vec2 q=(uv+o*(1.3-z*.2))*z*.92+vec2(float(i)*5.1,float(i)*2.3-uTime*.022*(1.+float(i)*.2));q=rot(float(i)*.71+.3)*q;vec2 ce=floor(q),l=fract(q)-.5;vec3 r=h3(vec3(ce,float(i)+1.));
  if(r.x>mix(.25,.9,smoothstep(0.,.7,f)))continue;l-=(r.yz-.5)*.3;l=rot(r.y*6.+uTime*.06*(r.z-.5))*l;float dv=smoothstep(.45,.95,fract(uTime*.035+r.z))*smoothstep(.35,.6,f),R=.13+.07*r.y;float wob=.012*sin(atan(l.y,l.x)*3.+uTime*1.1+r.x*9.);
  float A=length(l-vec2(R*.8*dv,0.))-R*(1.-.2*dv),B=length(l+vec2(R*.8*dv,0.))-R*(1.-.2*dv),h=clamp(.5+.5*(B-A)/.06,0.,1.),D=mix(B,A,h)-.06*h*(1.-h)+wob;
  float in1=smoothstep(bl,-bl,D),mem=exp(-pow(D/(.012+bl*.6),2.)),gr=pow(noise(vec3(l*48.,r.x*30.)),3.);vec3 col=mix(vec3(.2,.72,.52),vec3(.55,.78,.35),r.z);
  c=mix(c,c*.6+col*(.07+.3*gr),in1*fade)+col*mem*.6*fade;float nu=min(length(l-vec2(R*.8*dv,.02)),length(l+vec2(R*.8*dv,-.02)));c+=vec3(.75,.95,.6)*exp(-pow(nu/(R*.32),2.))*.24*in1*fade;}
 for(int i=0;i<2;i++){vec2 q=uv*(9.+float(i)*7.)+vec2(uTime*.1,uTime*.22);vec2 ce=floor(q);vec3 r=h3(vec3(ce,20.+float(i)));c+=vec3(.5,.75,.65)*smoothstep(.09,.02,length(fract(q)-r.xy))*.22*step(.6,r.z);}
 return c;}`
/** Una hoguera en la sabana, con la Vía Láctea encima. */
const FIRE = `float ridge(float x,float s,float k){return .16*noise(vec3(x*1.4+s,s,1.))*k+.05*noise(vec3(x*5.+s,s,2.))*k;}
vec3 scene(vec2 uv,float f){float px=uLook.x*.5;vec3 d=ray(uv+vec2(0.,.55),1.5);d.xy=rot(uTime*.004)*d.xy;vec3 c=sky(d)*2.4+sky(d.zxy*1.7)*exp(-3.*abs(dot(d,vec3(.72,.55,.42))))*1.2;float bw=dot(d,normalize(vec3(.72,.55,.42))),n=fbm(d*5.),mw=exp(-bw*bw*11.);
 c+=mix(vec3(.17,.18,.27),vec3(.42,.34,.27),n)*mw*(.1+.42*n)*(1.-.6*smoothstep(.42,.75,fbm(d*6.+3.))*exp(-bw*bw*110.));c+=vec3(.03,.022,.035)*exp(-max(uv.y+.42,0.)*3.);
 float a=-.4+ridge(uv.x+px*.4,3.,1.);if(uv.y<a)c=vec3(.012,.013,.022);a=-.56+ridge(uv.x+px*.7,9.,.7);float y=uv.y;
 vec2 tr=uv-vec2(-.95+px*.75,-.5);float trunk=step(abs(tr.x+.05*sin(tr.y*7.)),.016+.02*max(0.,-tr.y+.05))*step(-.2,tr.y)*step(tr.y,.42);vec2 cr=(tr-vec2(0.,.46))/vec2(.46,.1);float crown=step(length(cr)+.5*(fbm(vec3(tr*13.,3.))-.5),1.);
 if(trunk+crown>.5)c=vec3(.006,.006,.009);
 vec2 fi=uv-vec2(.08+px,-.72);float fl=.85+.15*noise(vec3(uTime*7.,1.,2.));
 if(y<a){float gr=fbm(vec3(uv.x*8.,uv.y*22.,1.));c=vec3(.008,.008,.01)+vec3(1.,.42,.12)*(.06+.5*gr)*fl*.5/(1.+dot(fi*vec2(3.2,8.),fi*vec2(3.2,8.)));}
 for(int i=0;i<6;i++){float s=float(i),x=(s-2.5)*.17+(s>2.5?.09:-.09);vec2 p=(fi-vec2(x,-.03-.02*mod(s,2.)))/(.85+.2*h1(vec3(s,1.,4.)));float bd=length((p-vec2(0.,.055))/vec2(.042,.075)),hd=length(p-vec2(sign(-x)*.008,.152))/.026,lg=length((p-vec2(sign(-x)*.035,.008))/vec2(.055,.022));
  float m=min(bd,min(hd,lg));if(m<1.){float side=smoothstep(.2,1.,m)*smoothstep(-.3,.8,-sign(x)*(p.x)/.04);c=vec3(.01,.008,.008)+vec3(1.,.42,.13)*side*.55*fl;}}
 for(int i=0;i<4;i++){float s=float(i);vec2 p=fi-vec2((s-1.5)*.022,-.01);float h=.12+.05*noise(vec3(uTime*3.,s*7.,1.));p.x+=.028*(noise(vec3(p.y*18.-uTime*5.,s,2.))-.5)*smoothstep(0.,.1,p.y);float w=.024*(1.-p.y/h);if(p.y>0.&&p.y<h)c+=mix(vec3(1.3,.75,.25),vec3(1.1,.25,.05),p.y/h)*smoothstep(w,0.,abs(p.x))*1.1;}
 c+=vec3(1.,.42,.13)*exp(-length(fi-vec2(0.,.05))*6.)*.42*fl;
 for(int i=0;i<16;i++){float s=float(i),k=fract(uTime*.18+h1(vec3(s,3.,1.)));vec2 p=fi-vec2(.05*sin(s*4.+k*6.)+.03*(h1(vec3(s,1.,1.))-.5),.1+k*.75);c+=vec3(1.,.5,.15)*smoothstep(.006,.002,length(p))*(1.-k)*1.5;}
 return c;}`
/** Galaxias que se alejan, estrellas que se apagan y un último agujero negro. */
const END = GAL + `vec3 scene(vec2 uv,float f){float go=smoothstep(0.,.42,f),die=smoothstep(.3,.62,f);vec3 c=vec3(0.);vec2 o=uLook*vec2(-.3,.3);
 for(int i=0;i<30;i++){vec3 r=h3(vec3(float(i),7.,3.));float z=1.+go*(2.+7.*r.z);vec2 p=(r.xy-.5)*vec2(4.4,2.7)*(1.+go*1.4*r.z)+o*.4;float s=(.06+.12*r.z*r.z)/z,v=max(0.,1.-go*(.8+.6*r.x));if(v<=0.)continue;vec2 q=(uv-p)/s;if(dot(q,q)>2.2)continue;c+=gal(q,.35+.6*r.x,r.y*6.,float(i),1.,0.,mix(vec3(.6,.76,1.),vec3(1.,.35,.2),go)).rgb*v*mix(vec3(1.),vec3(1.,.42,.25),go);}
 float h=smoothstep(.5,.66,f);vec2 q=(uv-o)/.95;c+=gal(q,.55,-.4,2.6,.7*(1.-go*.6),0.,mix(vec3(.55,.72,1.),vec3(1.,.42,.2),smoothstep(.1,.45,f))).rgb*(1.-die)*mix(1.,.6,go)*(1.-.0*h);
 vec3 dd=ray(uv,1.5);vec3 p=dd*42.,i0=floor(p),fr=fract(p)-.5;float r=h1(i0);if(r>.94)c+=vec3(1.,.24,.08)*smoothstep(.13,0.,length(fr-(h3(i0)-.5)*.5))*.8*die*(1.-smoothstep(.55+.15*h1(i0+3.),.75+.12*h1(i0+3.),f));
 float R=.2*(1.-smoothstep(.72,.97,f)),b=length(uv-o);if(h>0.&&R>.001){c*=smoothstep(R*.96,R*1.03,b);c+=vec3(1.,.72,.45)*(exp(-pow((b-R*1.07)/(.012+R*.05),2.))*.6+exp(-max(b-R,0.)*9.)*.05*smoothstep(R*.97,R*1.03,b))*h;}
 c+=vec3(.75,.85,1.)*exp(-b*b*30.)*exp(-pow((f-.965)*70.,2.))*3.;return c;}`

export const wrap = (body: string): string => HEAD + body + TAIL
/** Programa y variante de cada escena. */
export const SCENES: Record<SceneId, { frag: string; mode: number; /** Mirada inicial. */ look?: [number, number] }> = {
  bang: { frag: wrap(BANG), mode: 0 }, inflation: { frag: wrap(INFLATION), mode: 0 }, particles: { frag: wrap(PARTICLES), mode: 0 }, nuclei: { frag: wrap(PARTICLES), mode: 1 }, atoms: { frag: wrap(ATOMS), mode: 0 }, cmb: { frag: wrap(CMB), mode: 0 },
  dark: { frag: wrap(GAS), mode: 0 }, firstStars: { frag: wrap(GAS), mode: 1 }, firstGalaxies: { frag: wrap(FIRST_GAL), mode: 0 }, web: { frag: wrap(WEB), mode: 0 }, milkyWay: { frag: wrap(MILKY), mode: 0 }, disc: { frag: wrap(DISC), mode: 0, look: [0.3, -0.5] },
  molten: { frag: wrap(PLANET), mode: 0 }, impact: { frag: wrap(PLANET), mode: 1, look: [0.1, -0.3] }, life: { frag: wrap(LIFE), mode: 0 }, evolution: { frag: wrap(PLANET), mode: 2 }, asteroid: { frag: wrap(PLANET), mode: 3 }, humans: { frag: wrap(FIRE), mode: 0 }, today: { frag: wrap(PLANET), mode: 4 }, sun: { frag: wrap(PLANET), mode: 5 }, future: { frag: wrap(END), mode: 0 },
}
