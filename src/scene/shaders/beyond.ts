/** Escenas con sombreador de «Más allá de lo conocido». `uP` lleva los valores de los mandos. */
import type { TopicId } from '@/data/beyond'
import { GAL, wrap } from './history'

const P = 'uniform vec4 uP;\n'
/** La Vía Láctea real, para que el cielo no sea inventado. */
const MW = `vec3 milky(vec3 d){vec2 t=vec2(atan(d.z,d.x)/6.28318+.5,asin(clamp(d.y,-1.,1.))/3.14159+.5);vec3 c=textureGrad(uTex,t,vec2(.0007),vec2(.0007)).rgb;return c*c*c*1.9+sky(d)*.9;}`
/** Un cielo distinto al otro lado: nebulosa y una galaxia cercana. */
const FAR = `vec3 other(vec3 d){float n=fbm(d*2.4+3.),m=fbm(d*5.+n*2.);vec3 c=mix(vec3(.015,.02,.07),vec3(.62,.24,.14),smoothstep(.45,.85,n))*m*1.5+vec3(.05,.24,.3)*pow(m,3.)*2.2;vec3 a=normalize(vec3(-.25,.18,-1.));float z=dot(d,a);if(z>.5){vec3 u=normalize(cross(vec3(0.,1.,0.),a)),v=cross(a,u);c+=gal(vec2(dot(d,u),dot(d,v))/z/.42,.45,.5,2.,1.,0.,vec3(.55,.72,1.)).rgb*1.3;}return c+sky(d.zxy)*1.3;}`

/** Rayos de luz en el agujero de gusano de Ellis: r² = ancho² + l². */
const WORM = GAL + MW + FAR + `
vec3 scene(vec2 uv,float f){float l=uP.x,w=uP.y;vec3 d=normalize(vec3(uv*.82,-1.));d.yz=rot(uLook.y)*d.yz;d.xz=rot(uLook.x)*d.xz;
 vec3 ax=vec3(0.,0.,1.);float pl=d.z,b=length(d.xy)*sqrt(w*w+l*l);vec3 e=length(d.xy)>1e-5?normalize(vec3(d.xy,0.)):vec3(1.,0.,0.);float ph=0.;
 for(int i=0;i<150;i++){float r2=w*w+l*l;float h=.045*sqrt(r2);float k=b*b*l/(r2*r2);pl+=k*h*.5;l+=pl*h;r2=w*w+l*l;pl+=b*b*l/(r2*r2)*h*.5;ph+=b/r2*h;if(abs(l)>60.)break;}
 float s=sign(l),r=sqrt(w*w+l*l),al=ph+atan(b/r,max(1e-4,pl*s));vec3 o=ax*cos(al)+e*sin(al);
 return s>0.?milky(o):other(normalize(vec3(o.x,o.y,-o.z)));}`
/** Agujero negro (0) o blanco (1): el mismo dibujo con el tiempo al revés. */
const HOLE = MW + `vec3 scene(vec2 uv,float f){vec3 d=ray(uv,1.6),o=eye(5.);float R=.62,tc=-dot(o,d);vec3 cp=o+d*tc;float b=length(cp),w=uP.x;vec3 bd=normalize(d-cp/max(b,1e-3)*min(1.8,1.3*R*R/max(b*b*.45,.05)));vec3 c=milky(bd)*mix(1.,.75,w);
 float flow=mix(1.,-1.,step(.5,w))*uTime;
 float tp=-o.y/d.y;vec3 acc=vec3(0.);
 for(int i=0;i<2;i++){float tt=i==0?tp:0.;vec3 p;float r,a;if(i==0){if(tp<0.)continue;p=o+d*tp;}else{vec3 q=cp+normalize(vec3(0.,1.,0.)-d*d.y)*0.;p=vec3(q.x,0.,q.z);float up=length(cp);p=normalize(vec3(cp.x,cp.y*1.0,cp.z)+1e-4)*up;}
  r=length(p);a=atan(i==0?p.z:p.y,p.x);if(r>3.4||r<R)continue;float an=a+3.2*log(r)+flow*.55;float ra=log(r)*4.+flow*.8;float n=fbm(vec3(cos(an)*2.4,sin(an)*2.4,ra)),n2=noise(vec3(cos(an)*9.,sin(an)*9.,ra*4.));
  float g=smoothstep(3.3,1.,r)*smoothstep(R,R*1.35,r)*pow(n,2.)*(.6+n2)*(i==0?2.6:.75/(1.+pow((r-1.05)*3.6,2.)));acc+=mix(vec3(1.,.5,.2),vec3(.55,.75,1.),w)*g/(.5+r*.55);}
 float shade=smoothstep(R*1.05,R*1.12,b);vec3 front=acc;bool before=tp>0.&&tp<tc;c=c*mix(1.,shade,1.-w*0.);if(b<R*1.1){vec3 core=mix(vec3(0.),vec3(.9,.96,1.)*(1.2+.8*fbm(vec3(cp*4./R)+vec3(0.,0.,flow*.7)))*(1.05-.5*b/R)*2.,w);c=mix(core,c,shade);if(before)c+=front;}else c+=front;
 c+=mix(vec3(1.,.78,.5)*exp(-pow((b-R*1.14)/.03,2.))*.9,vec3(.6,.78,1.)*(.13/(.06+pow(max(b-R,0.),1.5)*2.6)),w);
 if(w>.5){float a=atan(cp.y,dot(cp,normalize(cross(d,vec3(0.,1.,0.)))));float s=noise(vec3(a*14.,b*2.-uTime*2.2,1.))*noise(vec3(a*37.,b*3.-uTime*3.1,5.));c+=vec3(.6,.76,1.)*pow(s,3.)*2.6*smoothstep(4.,R,b)*step(R,b);}
 return c;}`
/** Burbujas que nacen y crecen en un espacio que se estira. */
const BUBBLES = `vec3 scene(vec2 uv,float f){float g=uP.x*.01,s=uTime*mix(.03,.16,g);uv+=uLook*vec2(-.3,.3);vec3 c=vec3(.035,.018,.06)*(.6+fbm(vec3(uv*exp2(-fract(s)*1.),s*.2)*3.))+vec3(.2,.1,.32)*pow(fbm(vec3(uv*2.4,uTime*.05)),4.);
 for(int i=0;i<7;i++){float k=fract(s*.42+float(i)/7.),id=floor(s*.42+float(i)/7.)*7.+float(i),z=exp2((1.-k)*4.2-1.1),vis=smoothstep(0.,.18,k)*smoothstep(1.,.86,k);vec2 q=rot(id*1.9)*uv*z+h3(vec3(id,2.,5.)).xy*9.;vec2 ce=floor(q);
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 e=ce+vec2(x,y);vec3 r=h3(vec3(e,id));if(r.x<mix(.12,.5,g))continue;float grow=smoothstep(0.,1.,k*1.5+r.y*.6-.15),R=grow*mix(.62,.27,g)*(.65+.35*r.z);if(R<.01)continue;vec2 l=q-e-.5-(r.yz-.5)*.45;float d=length(l)/R;if(d>1.25)continue;
   vec3 hue=.5+.5*cos(6.283*(r.y+vec3(0.,.33,.62)));hue=mix(vec3(dot(hue,vec3(.33))),hue,.36)*.8;float zz=sqrt(max(0.,1.-d*d));vec3 n=vec3(l/R,zz);
   if(d<1.){float ne=fbm(n*2.6+r*20.);vec2 w=l/R*(6.+3.*r.x);w+=w*(1.-zz)*.6;vec2 wc=floor(w);float st=h1(vec3(wc,id+3.));float sp=st>.62?smoothstep(.3,0.,length(fract(w)-.5-(h3(vec3(wc,1.)).xy-.5)*.5)):0.;vec3 in1=hue*(.05+.55*pow(ne,2.6)*2.)+mix(vec3(1.,.9,.75),hue+.3,.4)*sp*.8;in1+=hue*pow(1.-zz,3.)*1.15+vec3(1.)*pow(max(0.,dot(n,normalize(vec3(-.5,.6,.65)))),50.)*.45;c=mix(c,in1,vis);}
   c+=hue*exp(-abs(d-1.)*26.)*.4*vis;}}
 return c;}`
/** Una estrella y tres capas de paneles que la rodean. */
const DYSON = `vec3 shell(vec3 p,float R,float k,out float a){vec3 n=p/R;n.xy=rot(k*1.1)*n.xy;n.yz=rot(k*.7+.3)*n.yz;n.xz=rot(uTime*(.05+.02*k)*(mod(k,2.)*2.-1.))*n.xz;float la=asin(clamp(n.y,-1.,1.)),row=floor(la*13.),cnt=max(3.,floor(cos((row+.5)/13.)*62.)),lo=atan(n.z,n.x)/6.28318*cnt+h1(vec3(row,k,1.));vec2 q=vec2(fract(lo),fract(la*13.))-.5;float id=h1(vec3(mod(floor(lo),cnt),row,k+2.));
 float on=step(id,uP.x*.01);float m=max(abs(q.x)*1.06,abs(q.y));a=on*smoothstep(.47,.44,m);float cell=max(abs(fract(q.x*4.)-.5),abs(fract(q.y*4.)-.5));return vec3(.02,.03,.055)+vec3(.05,.09,.17)*smoothstep(.42,.5,cell)+vec3(.24,.2,.13)*smoothstep(.38,.45,m)*.7;}
vec3 scene(vec2 uv,float f){vec3 d=ray(uv,1.65),o=eye(5.);vec3 c=sky(d);float heat=uP.z,cov=uP.x*.01,au=uP.y;float S=.42*pow(au,-.3),b=length(cross(o,d)),ts=sph(o,d,vec3(0.),S);
 vec3 sun=mix(vec3(1.,.82,.5),vec3(.9,.35,.12),heat);vec3 glow=sun*(.05/(.02+pow(max(b-S,0.),2.)*2.2)+exp(-max(b-S,0.)*5.)*.4)*mix(1.-.85*cov,.35,heat);
 vec3 body=vec3(0.);if(ts>0.){vec3 n=(o+d*ts)/S;float mu=max(0.,-dot(n,d));body=sun*(.5+.5*mu)*(.75+.6*fbm(n*9.+uTime*.05))*mix(2.2,.9,heat);}
 vec3 hot=mix(vec3(.32,.06,.03),vec3(1.,.42,.12),clamp(1.3-au*.4,0.,1.));float t=max(0.,cov*1.2);
 for(int i=2;i>=0;i--){float R=1.35+float(i)*.17;float q=b*b-R*R;if(q>0.)continue;float h=sqrt(-q),mid=-dot(o,d),a;vec3 p=o+d*(mid+h);vec3 s=shell(p,R,float(i),a);vec3 lit=mix(s*2.+vec3(1.,.72,.38)*.32*(s.r+.12)*6.,hot*(.7+.3*noise(p*7.)),heat);c=mix(c,lit,a);}
 c+=glow;if(ts>0.)c=body+glow*.3;
 for(int i=0;i<3;i++){float R=1.35+float(i)*.17;float q=b*b-R*R;if(q>0.)continue;float h=sqrt(-q),mid=-dot(o,d),a;vec3 p=o+d*(mid-h);vec3 s=shell(p,R,float(i),a);float rim=pow(b/R,4.);vec3 dk=mix(s*.55+vec3(1.,.7,.35)*rim*.1,hot*(.62+.4*noise(p*7.+3.)),heat);c=mix(c,dk,a);}
 return c;}`
/** El cielo desde una nave muy rápida: aberración y efecto Doppler exactos; colores aproximados. */
const FAST = MW + `vec3 tint(vec3 c,float D){float s=log(D);vec3 k=vec3(exp(-s*.55),1.,exp(s*.6));k/=dot(k,vec3(.33));return c*k;}
vec3 scene(vec2 uv,float f){float b=uP.x;vec3 d=ray(uv,.95);vec3 ax=vec3(0.,0.,-1.);float cs=dot(d,ax),ct=(cs-b)/(1.-b*cs),g=1./sqrt(1.-b*b),D=1./(g*(1.-b*cs));vec3 e=d-ax*cs;float el=length(e);vec3 r=el>1e-5?ax*ct+e/el*sqrt(max(0.,1.-ct*ct)):ax*sign(ct);
 vec3 s=milky(r)*.8+sky(r.yzx)*1.6;float gain=clamp(pow(D,1.7),.0,9.);vec3 c=tint(s,clamp(D,.12,9.))*gain;c+=vec3(.55,.7,1.)*pow(max(0.,cs),mix(20.,900.,b))*smoothstep(.6,1.,b)*.35;return c;}`

export const BEYOND_FRAG: Partial<Record<TopicId, string>> = { 'white-holes': wrap(P + HOLE), wormholes: wrap(P + WORM), multiverse: wrap(P + BUBBLES), dyson: wrap(P + DYSON), travel: wrap(P + FAST) }
export const NEEDS_SKY: readonly TopicId[] = ['white-holes', 'wormholes', 'travel']
