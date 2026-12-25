/** Dibujo de cada cosa del comparador, sobre un rectángulo. `vP`: posición en radios del objeto. */
export const VS_VERT = 'uniform vec4 uN;uniform vec4 uP;varying vec2 vP;void main(){vec2 k=position.xy*.5+.5;vP=mix(uP.xy,uP.zw,k);gl_Position=vec4(mix(uN.xy,uN.zw,k),0.,1.);}'
const HEAD = `precision highp float;varying vec2 vP;uniform float uPx;uniform float uTime;uniform float uSeed;uniform float uShow;uniform vec3 uA;uniform vec3 uB;uniform vec2 uAxes;uniform vec3 uTilt;uniform sampler2D uTex;uniform sampler2D uRing;uniform float uReady;uniform vec4 uFill;
float h1(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.03+7.1;a*=.5;}return s;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
const vec3 SUN=vec3(-.52,.36,.775);
float edge(float r,float e){return clamp((e-r)/uPx+.5,0.,1.);}
vec3 face(vec2 p){return vec3(p,sqrt(max(0.,1.-dot(p,p))));}
/* uTilt: inclinación en la pantalla, inclinación hacia quien mira y giro. */
vec3 turn(vec3 n){n.xy=rot(uTilt.x)*n.xy;n.yz=rot(uTilt.y)*n.yz;n.xz=rot(uTilt.z)*n.xz;return n;}
`
const TAIL = 'void main(){vec4 c=draw(vP);gl_FragColor=vec4(pow(max(c.rgb,0.),vec3(.4545)),c.a)*uShow;}'
const LIT = 'float lit(vec3 n){return smoothstep(-.06,.9,dot(n,SUN))*1.25+.035;}'
const MAP = `${LIT}
vec4 ring(vec2 p,float front){vec2 q=rot(uTilt.x)*p;float y=q.y/sin(uTilt.y+1e-4),r=length(vec2(q.x,y));if(r<1.11||r>2.33||(front>0.?y>0.:y<0.))return vec4(0.);vec4 t=texture2D(uRing,vec2((r-1.11)/1.22,.5));float a=t.a*.95;return vec4(t.rgb*t.rgb*1.05*a,a);}
vec4 draw(vec2 p){float r=length(p);vec4 o=vec4(0.);
 if(r<1.+uPx){vec3 n=face(p),q=turn(n);vec2 uv=vec2(atan(q.x,q.z)/6.28318+.5,asin(clamp(q.y,-1.,1.))/3.14159+.5);float w=float(textureSize(uTex,0).x),lod=log2(max(1.,w*uPx/(6.28*max(.12,n.z))));
  vec3 c=mix(uA*uA,textureLod(uTex,uv,lod).rgb,uReady);
  /* Muy de cerca el mapa no da más de sí: se le añade grano. */
  if(uPx<.0012)c*=.82+.36*fbm(q*90.);
  o=vec4(c*lit(n),1.)*edge(r,1.);}
 if(uFill.w>0.){vec4 b=ring(p,-1.),f=ring(p,1.);o=o+b*(1.-o.a);o=f+o*(1.-f.a);}
 return o;}`
const STAR = `vec4 draw(vec2 p){float r=length(p);vec3 g=uA*(exp(-max(0.,r-1.)*7.)*.5+exp(-max(0.,r-1.)*2.4)*.12)*smoothstep(1.95,1.2,r)*uFill.x;if(r>1.+uPx)return vec4(g,0.);
 vec3 n=face(p),q=turn(n);float a=fbm(q*uSeed+uTime*.05),b=fbm(q*uSeed*3.1-uTime*.08+a*2.),limb=.42+.58*pow(n.z,.55);float s=smoothstep(.3,.75,a*.62+b*.45);
 vec3 c=uA*mix(.6,1.75,s)*limb+uA*uA*pow(1.-n.z,3.)*.5;c+=vec3(1.,.9,.75)*pow(s,6.)*.35*limb;return vec4(mix(g,c,edge(r,1.)),edge(r,1.));}`
const WORLD = `${LIT}
vec4 draw(vec2 p){float r=length(p);if(r>1.+uPx)return vec4(0.);vec3 n=face(p),q=turn(n);float k;
 #ifdef GAS
 float w=fbm(vec3(q.x*2.,q.y*7.,q.z*2.)+uSeed);k=fbm(vec3(uSeed,q.y*9.+w*1.4,uSeed*2.))*.7+.3*fbm(vec3(q.xz*4.,q.y*22.)+uSeed);k=smoothstep(.28,.68,k);
 #else
 float m=fbm(q*2.3+uSeed);k=smoothstep(.38,.62,m+.25*(fbm(q*9.+uSeed)-.5));float cr=0.;for(int i=0;i<3;i++){float s=5.+float(i)*6.;vec3 g=q*s+uSeed,f=floor(g);float d=length(fract(g)-.5-(h1(f)-.5)*.5);cr+=(smoothstep(.34,.28,d)-smoothstep(.27,.12,d)*1.3)*.13*step(.55,h1(f+3.));}
 #endif
 vec3 c=mix(uA*uA,uB*uB,k);
 #ifndef GAS
 c*=.75+.5*fbm(q*22.)+cr;
 #endif
 return vec4(c*lit(n)*1.15,1.)*edge(r,1.);}`
const ROCK = `${LIT}
float high(vec3 q){float h=fbm(q*1.4+uSeed)*.34+fbm(q*4.+uSeed)*.09;for(int i=0;i<3;i++){vec3 c=normalize(vec3(h1(vec3(float(i),uSeed,1.)),h1(vec3(float(i),uSeed,2.)),h1(vec3(float(i),uSeed,3.)))-.5);float d=length(q-c)/(.28+.1*float(i));h-=.05*smoothstep(1.,.3,d);h+=.02*smoothstep(.22,0.,abs(d-1.));}return h-.2;}
vec4 draw(vec2 p){vec3 a=vec3(uAxes.x,uAxes.y,uAxes.y),o=vec3(p,2.5),q;float t=0.,d=1.;
 for(int i=0;i<44;i++){q=o-vec3(0.,0.,t);vec3 e=turn(q)/a;float l=length(e);d=(l-1.-high(e/max(l,1e-3)))*min(a.x,a.y)*.6;if(d<.002||t>5.)break;t+=d;}
 if(d>.02)return vec4(0.);vec3 e=turn(q)/a,m=normalize(e);float h=high(m),k=.02;vec3 u=normalize(cross(m,vec3(.3,1.,.2))),v=cross(m,u);vec3 n=normalize(m-(u*(high(normalize(m+u*k))-h)+v*(high(normalize(m+v*k))-h))/k*.8);
 vec3 s=turn(SUN);float li=smoothstep(-.05,.95,dot(n,s))*1.3+.03;return vec4(uA*uA*(.6+.8*fbm(m*14.+uSeed))*li,1.)*clamp((.02-d)*60.,0.,1.);}`
const HOLE = `vec4 disc(vec2 p,float front){vec2 q=rot(-.18)*p;float y=q.y/.2;if(front>0.?y>0.:y<0.)return vec4(0.);float r=length(vec2(q.x,y));if(r<1.22||r>2.1)return vec4(0.);float a=atan(y,q.x)-uTime*.9/pow(r,1.5),n=fbm(vec3(cos(a)*r*2.2,sin(a)*r*2.2,r*5.));
 float s=smoothstep(1.22,1.34,r)*smoothstep(2.1,1.45,r),dop=pow(1.-.42*q.x/r,3.);vec3 c=mix(vec3(1.,.36,.08),vec3(1.,.86,.62),smoothstep(1.9,1.25,r))*(.35+1.5*n)*dop*1.5;return vec4(c*s,s*.92);}
vec4 draw(vec2 p){float r=length(p);vec4 o=disc(p,-1.);float halo=exp(-abs(r-1.13)*22.)*(1.-.35*p.x/max(r,.1))*(.7+.5*fbm(vec3(p*4.,uTime*.2)));vec3 g=vec3(1.,.62,.3)*halo*1.25+vec3(1.,.93,.8)*exp(-abs(r-1.035)*90.)*.9;
 float in_=edge(r,1.);o=vec4(o.rgb*(1.-in_)+g*(1.-in_),max(o.a*(1.-in_),in_));vec4 f=disc(p,1.);return f+o*(1.-f.a);}`
const GALAXY = `vec4 draw(vec2 p){vec2 q=rot(uTilt.x)*p;
 #if KIND==2
 float r=length(q*vec2(1.,1.35));vec3 c=vec3(1.,.8,.56)*(exp(-r*5.5)*2.2+exp(-r*2.2)*.42)*smoothstep(1.,.35,r);c*=.94+.12*noise(vec3(q*180.,1.));return vec4(c,min(.9,dot(c,vec3(.6))));
 #elif KIND==3
 float r=length(q*vec2(1.,1.25)),n=fbm(vec3(q*3.2,uSeed)),m=fbm(vec3(q*9.,uSeed+4.));float d=smoothstep(1.,.2,r+(.5-n)*.7);vec3 c=mix(vec3(1.,.82,.62),vec3(.55,.72,1.),smoothstep(.35,.65,n))*d*(.15+n*m*3.2);c+=vec3(1.,.32,.45)*pow(m*1.5,7.)*d*.8+vec3(.7,.85,1.)*pow(noise(vec3(q*60.,2.)),14.)*d*2.;return vec4(c,min(.9,dot(c,vec3(.5))));
 #else
 q.y/=.5;float r=length(q);if(r>1.05)return vec4(0.);float turn_=uTime*.02,a=atan(q.y,q.x)+turn_;vec2 w=rot(-turn_)*q;float n=fbm(vec3(w*4.5,uSeed)),n2=fbm(vec3(w*14.,uSeed+3.));
 float bar=0.,in_=.1;
 #if KIND==1
 vec2 b=rot(.6)*w;bar=exp(-pow(abs(b.x)/.3,4.)-pow(b.y/.075,2.));in_=.26;
 #endif
 float ph=a*2.-log(r+.05)*5.4+(n-.5)*2.4+1.2,arm=pow(.5+.5*cos(ph),2.6),arm2=pow(.5+.5*cos(ph*2.+1.3),4.)*.45,on=smoothstep(in_*.7,in_*1.5,r);
 float d=exp(-r*2.5)*smoothstep(1.,.62,r+.12*(n-.5));float lane=smoothstep(.3,.95,.5+.5*cos(ph+1.05))*smoothstep(.36,.62,n2)*on;
 vec3 c=mix(vec3(1.,.8,.56),vec3(.5,.68,1.),smoothstep(.12,.55,r))*d*mix(1.,arm+arm2+.16,on)*(.35+n*1.4)*2.1;c+=vec3(1.,.8,.52)*(exp(-r*r*62.)*2.4+bar*.75);
 c*=1.-.72*lane;c+=vec3(1.,.3,.42)*pow(n2*1.52,7.)*arm*d*on*.9+vec3(.75,.86,1.)*pow(noise(vec3(w*85.,5.)),16.)*arm*d*on*5.;return vec4(c,min(.92,dot(c,vec3(.7))));
 #endif
 }`
/* Silueta de pie, con los brazos algo separados; de la cabeza a los pies mide 2. */
const PERSON = `float cap(vec2 p,vec2 a,vec2 b,float r1,float r2){vec2 d=b-a;float k=clamp(dot(p-a,d)/dot(d,d),0.,1.);return length(p-a-d*k)-mix(r1,r2,k);}
float sm(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
vec4 draw(vec2 p){p.x=abs(p.x);float d=length((p-vec2(0.,.86))*vec2(1.12,1.))-.135;d=sm(d,cap(p,vec2(0.,.72),vec2(0.,.6),.055,.07),.04);d=sm(d,cap(p,vec2(.1,.52),vec2(.05,.08),.12,.11),.08);d=sm(d,cap(p,vec2(.2,.54),vec2(.3,.1),.058,.046),.05);d=sm(d,cap(p,vec2(.3,.1),vec2(.33,-.14),.045,.035),.03);d=sm(d,cap(p,vec2(.09,-.02),vec2(.11,-.5),.1,.068),.05);d=sm(d,cap(p,vec2(.11,-.5),vec2(.12,-.94),.066,.042),.03);d=sm(d,cap(p,vec2(.12,-.955),vec2(.18,-.965),.036,.028),.03);
 float a=clamp(-d/uPx+.5,0.,1.);vec3 c=uA*uA*(.3+.75*smoothstep(-.09,0.,d)+.15*p.y);return vec4(c*a+uA*exp(-max(d,0.)*22.)*.12,a);}`
const ORBITS = `float line(float r,float a){return clamp(1.4-abs(r-a)/uPx,0.,1.);}
vec4 draw(vec2 p){float r=length(p);vec3 c=vec3(0.);c+=vec3(.75,.68,.62)*line(r,.0129)*.5+vec3(.9,.75,.45)*line(r,.02405)*.5+vec3(.31,.61,.91)*line(r,.03326)*.7+vec3(.85,.44,.29)*line(r,.05067)*.6+vec3(.85,.69,.55)*line(r,.173)*.7+vec3(.9,.81,.6)*line(r,.3171)*.7+vec3(.65,.88,.9)*line(r,.6381)*.75+vec3(.43,.64,.91)*line(r,1.);
 c+=vec3(1.,.8,.45)*(exp(-r*r/(uPx*uPx*9.))*1.6+exp(-r*26.)*.35);return vec4(c,0.)+vec4(vec3(.05,.09,.16)*smoothstep(1.,.2,r)*.25,.0);}`
/* Una bola rellena de bolas a su tamaño verdadero: el rayo recorre celda a celda hasta dar con una. uFill: radio de la pequeña, nivel. */
const FILL = `${LIT}
const mat3 M=mat3(.8018,.5345,-.2673,-.4313,.8210,.3741,.4138,-.1848,.8914);
vec4 draw(vec2 p){float r=length(p);if(r>1.+uPx)return vec4(0.);vec3 n=face(p);float s=uFill.x,c=2.*s,rim=pow(1.-n.z,2.5);vec4 glass=vec4(uB*uB*(.05+.55*rim),.1+.35*rim)*edge(r,1.);
 vec3 o=M*(n*1.0001),d=M*vec3(0.,0.,-1.),up=M*vec3(0.,1.,0.),g=o/c,cell=floor(g),st=sign(d),dd=abs(1./d),side=(st*(cell-g)+st*.5+.5)*dd;float far=2.*n.z/c;
 float fine=smoothstep(1.1,.5,s/uPx);
 for(int i=0;i<150;i++){vec3 m=(cell+.5)*c;float lm=length(m);if(lm<1.-s*.55&&dot(m,up)<uFill.y){vec3 k=o-m;float b=dot(k,d),q=dot(k,k)-s*s*.985,h=b*b-q;if(h>0.){vec3 hit=o+d*(-b-sqrt(h)),w=normalize(hit-m)*M;float j=h1(cell+.7);vec3 a=mix(uA*uA*(.62+.76*j),uA*uA,fine);
    float whole=lit(normalize(hit)*M),li=mix(lit(w)*(.45+.55*whole),whole*.8,fine);vec3 col=a*li*1.15;return vec4(mix(col,glass.rgb,rim*.4),1.)*edge(r,1.);}}
  if(min(side.x,min(side.y,side.z))>far)break;vec3 mk=step(side.xyz,side.yzx)*step(side.xyz,side.zxy);side+=mk*dd;cell+=mk*st;}
 return glass;}`
/** Fondo: estrellas lejanas, siempre iguales. */
export const VS_SKY = `precision highp float;varying vec2 vP;uniform vec2 uShift;float h(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
void main(){vec3 c=mix(vec3(.0006,.0011,.003),vec3(.0014,.0024,.0062),smoothstep(-1.,1.,vP.y));for(int i=0;i<2;i++){float s=i==0?16.:34.;vec2 g=vP*s+uShift*(i==0?1.:.5),f=floor(g);float k=h(f+float(i)*9.);if(k>.72){vec2 o=vec2(h(f+3.),h(f+7.))*.7+.15;float d=length(fract(g)-o)*(900./s);c+=mix(vec3(1.,.86,.72),vec3(.74,.85,1.),h(f+5.))*exp(-d*d*(i==0?.32:.7))*pow((k-.72)*3.57,4.)*.9;}}gl_FragColor=vec4(pow(c,vec3(.4545)),1.);}`
const wrap = (body: string, def = ''): string => def + HEAD + body + TAIL
export const VS_FRAG = {
  map: wrap(MAP), star: wrap(STAR), world: wrap(WORLD), gas: wrap(WORLD, '#define GAS\n'), rock: wrap(ROCK), hole: wrap(HOLE), spiral: wrap(GALAXY, '#define KIND 0\n'), barred: wrap(GALAXY, '#define KIND 1\n'), smooth: wrap(GALAXY, '#define KIND 2\n'), messy: wrap(GALAXY, '#define KIND 3\n'), person: wrap(PERSON), orbits: wrap(ORBITS), fill: wrap(FILL),
} as const
