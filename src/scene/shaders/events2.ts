/** Segunda tanda de eventos cósmicos: galaxias activas, estrellas que nacen y el Sol. Usa las funciones comunes de `events.ts`. */

/** 7 cuásar, 8 blázar. */
export const QUASAR = /* glsl */ `
void scene(){
  float on=S(.12,.42,uS),J=EV==8?1.:S(.45,.6,uS),wind=EV==7?S(.72,.95,uS):0.,flare=EV==8?1.+3.2*exp(-pow((uS-.55)/.045,2.))+1.6*exp(-pow((uS-.74)/.03,2.)):1.;
  if(EV==8)on=.6;
  float e=miss(vec3(0.)),end=1e9,rin=.045;
  vec2 hole=ball(vec3(0.),.028);if(hole.x>0.&&hole.x<1e8)end=hole.x;
  float td=abs(d.y)>1e-4?-o.y/d.y:-1.;
  vec2 b=ball(vec3(0.),1.5);b.x=max(b.x,0.);b.y=min(b.y,end);if(b.y<=b.x)return;
  float dt=(b.y-b.x)/float(STEPS),t=b.x+dt*jit;bool disc=false;
  for(int i=0;i<STEPS;i++){
    vec3 p=o+d*t;float l=length(p),r=length(p.xz);
    if(!disc&&td>0.&&td<t&&td<end){disc=true;vec3 h=o+d*td;float R=length(h.xz);
      if(R>rin&&R<.62){float a=atan(h.z,h.x),n=fbm(vec3(cos(a-uTime*.12/pow(R+.05,1.2))*R*14.,sin(a-uTime*.12/pow(R+.05,1.2))*R*14.,R*30.));
        float side=1.+.55*dot(normalize(vec3(-h.z,0.,h.x)),-d)*pow(rin/R,.3);
        vec3 c=heat(mix(3800.,17000.,pow(rin/R,.55)))*pow(rin/R,.75)*(.4+1.3*n*n)*1.5*side*side*side;float A=S(rin,.06,R)*S(.62,.4,R);
        col+=tr*c*on*A*mix(1.,1.25,flare*.2);tr*=1.-A*.85*(.3+.7*on);}}
    // Rosquilla de gas y polvo que rodea el centro.
    vec2 q=vec2(r-.98,p.y*1.15);float k=dot(q,q)/(.075+.05*S(.6,1.2,r));
    if(k<4.){float a=atan(p.z,p.x)+.25*uTime*.1/r,n=fbm(vec3(cos(a)*r,p.y*1.6,sin(a)*r)*7.5),D=exp(-k*1.7)*S(.36,.66,n+.04)*(.5+n)*(1.-.75*wind*S(.2,.7,abs(p.y)+n*.4));
      float u=D*dt*13.;vec3 lit=vec3(1.,.52,.26)*on*.95*exp(-max(0.,r-.62)*4.5)+vec3(.1,.045,.03);col+=tr*lit*u*(.25+.75*n)*.75;tr*=exp(-u);}
    // Nubes y viento cerca del centro.
    if(wind>0.){float w=wind*S(1.45,.7,l)*S(.08,.3,l)*S(.2,.65,abs(p.y)/l)*pow(ridge(vec3(p.xz*5.,p.y*2.)/(l+.25)-vec3(0.,l*3.-uTime*.35,0.)),2.);col+=tr*dt*w*vec3(.35,.6,1.)*1.5;}
    float y=abs(p.y),kn=1.;
    if(EV==8){float s=fract(y*1.7-uS*7.);kn=.55+1.9*exp(-pow((s-.5)/.13,2.));}
    col+=tr*dt*13.*J*flare*kn*jet(p,.011,EV==8?.05:.055,1.48)*vec3(.5,.62,1.);
    t+=dt;if(tr<.015)break;
  }
  float seen=EV==7?on:.5;
  col+=tr*vec3(.8,.87,1.)*seen*flare*(.5*exp(-e*e*260.)+.05/(1.+e*e*90.));
  // Con el chorro de frente, su luz lo llena todo.
  if(EV==8){float ax=pow(abs(normalize(o).y),60.);col+=ax*flare*vec3(.7,.8,1.)*(1.1*exp(-e*e*50.)+.16*exp(-e*2.4));}
}`

/** Radiogalaxia: chorros que abren dos lóbulos enormes. */
export const LOBES = /* glsl */ `
void scene(){
  float H=.12+1.12*pow(S(.0,.85,uS*.98+.02),.8),A=S(.08,.16,uS),off=S(.9,1.,uS),e=miss(vec3(0.));
  vec2 b=ball(vec3(0.),1.6);b.x=max(b.x,0.);if(b.y<=b.x)return;
  float dt=(b.y-b.x)/float(STEPS),t=b.x+dt*jit;
  for(int i=0;i<STEPS;i++){
    vec3 p=o+d*t;float x=abs(p.x),sg=sign(p.x),bend=.035*sin(x*5.+sg)*x;vec2 c=p.yz-vec2(bend,bend*.6*sg);float r=length(c);
    // Galaxia elíptica, vista en luz visible.
    float g=length(p*vec3(1.25,1.,1.1));col+=tr*dt*vec3(1.,.8,.55)*.55*exp(-g*19.)*22.;
    // Chorro fino hasta la cabeza.
    if(x<H){float w=.007+.014*x,k=r/w;if(k<3.)col+=tr*dt*A*vec3(.62,.75,1.)*exp(-k*k)*(.45+.9*n3(vec3(x*16.-uTime*2.5*1.,sg,1.)))*.1/w*S(0.,.05,x)*(1.-.5*off);}
    // Lóbulo: el gas choca, se frena y vuelve hacia atrás.
    float u=x/H;if(u<1.12&&A>0.){
      float rl=H*(.10+.25*sin(clamp((u-.2)/.86,0.,1.)*3.14159)),q=r/max(rl,1e-3),n=fbm(vec3(p.x*4.+sg*uTime*.12,c*7.)/max(H,.3)),f=ridge(vec3(p.x*3.,c*5.)/max(H,.3)+n);
      float D=S(1.15,.55,q+(n-.5)*.7)*S(.16,.5,u)*S(1.1,.97,u+(n-.5)*.1)*(.22+1.5*f*f);
      vec3 cc=mix(vec3(.85,.2,.16),vec3(1.,.55,.2),S(.4,.95,u))*(.7+.6*n);
      col+=tr*dt*D*cc*1.5*A/max(H,.35);
      float hs=length(vec3(x-H*.985,c))/(.045+.02*H);col+=tr*dt*A*exp(-hs*hs)*vec3(1.,.86,.62)*13.*(1.-.6*off);
    }
    t+=dt;
  }
  col+=vec3(1.,.85,.65)*.35*exp(-e*e*300.);
}`

/** Un agujero negro rompe una estrella. */
export const TIDAL = /* glsl */ `
const float Q=.2,TP=.34;
/** Parábola: ángulo auxiliar para un tiempo contado desde el paso más cercano. */
float barker(float t){float w=1.5*t,s=sqrt(w*w+1.),y=pow(w+s,1./3.);return y-1./y;}
vec3 orbit(float D){return vec3(Q*(1.-D*D),0.,2.*Q*D);}
void scene(){
  float T=(uS-TP)*22.,D0=barker(T),spread=.05+max(0.,T+.35)*.95,torn=S(TP-.03,TP+.05,uS),e=miss(vec3(0.)),end=1e9;
  float flare=S(.5,.68,uS)*(1.-.55*S(.82,1.,uS));
  vec2 h=ball(vec3(0.),.05);if(h.x>0.&&h.x<1e8)end=h.x;
  float z=length(cross(-o,d));if(dot(-o,d)>0.)col+=vec3(1.,.75,.5)*exp(-pow((z-.056)/.005,2.))*(.35+flare*1.5);
  vec3 s=orbit(D0);float stretch=1.+2.2*S(TP-.12,TP,uS);
  if(torn<1.){vec3 dir=normalize(orbit(D0+.02)-s),so=o-s,m=so-dir*dot(so,dir)*(1.-1./stretch),n=d-dir*dot(d,dir)*(1.-1./stretch);
    // Estrella ovalada: se estira en la dirección de su marcha.
    float a=dot(n,n),bb=dot(m,n),R=.085,q=bb*bb-a*(dot(m,m)-R*R);
    if(q>0.){float x=(-bb-sqrt(q))/a;if(x>0.&&x<end){vec3 nn=(m+n*x)/R;float mu=max(0.,-dot(nn,normalize(n)));col+=heat(5800.)*vec3(1.1,.9,.62)*(.35+.75*mu)*(.8+.4*fbm(nn*5.))*1.5*(1.-torn);tr*=torn;end=min(end,mix(x,1e9,step(.5,torn)));}}
    else col+=vec3(1.,.75,.4)*glow(s,.085)*.3*(1.-torn);}
  vec2 b=ball(vec3(0.),1.6);b.x=max(b.x,0.);
  float lo=min((-.16-o.y)/d.y,(.16-o.y)/d.y),hi=max((-.16-o.y)/d.y,(.16-o.y)/d.y);
  bool jets=uS>.6;if(!jets){b.x=max(b.x,lo);b.y=min(b.y,hi);}b.y=min(b.y,end);
  if(b.y>b.x&&uS>TP-.05){
    float dt=(b.y-b.x)/float(STEPS),t=b.x+dt*jit;
    for(int i=0;i<STEPS;i++){
      vec3 p=o+d*t;float r=length(p.xz),l=length(p);
      if(abs(p.y)<.2&&r<1.55){
        // Corriente de gas: sigue la parábola, adelantada y atrasada respecto a la estrella.
        float nu=atan(p.z,p.x),DD=tan(clamp(nu*.5,-1.5,1.5)),rp=Q*(1.+DD*DD),tt=DD+DD*DD*DD/3.-T,wd=.022+.028*min(r,1.)+.012*abs(tt);
        float k=(r-rp)/(wd*1.5),along=S(spread*1.25,spread*.35,abs(tt)),v=exp(-k*k-pow(p.y/wd,2.))*along,n=n3(vec3(tt*3.,p.y*30.,r*26.));
        col+=tr*dt*torn*v*(.35+1.1*n)*mix(vec3(1.,.72,.42),vec3(1.,.42,.2),S(0.,5.,uS*12.-4.))*9./(1.+spread*.22);
        // Lo que vuelve forma un disco.
        float a=atan(p.z,p.x)-uTime*.35/pow(r+.08,1.1),hh=.012+.09*r,sp=.5+.5*sin(a*2.+r*22.),nd=fbm(vec3(cos(a)*r*9.,sin(a)*r*9.,p.y*8.));
        float dd=S(.45,.7,uS)*S(.06,.09,r)*S(.46,.2,r)*exp(-pow(p.y/hh,2.))*(.25+.6*sp*nd+nd*nd);
        float u=dd*dt*16.;col+=tr*heat(mix(4500.,16000.,exp(-r*6.)))*u*(.35+flare*.55)*(.3+.7*exp(-r*5.));tr*=exp(-u*.8);
      }
      if(jets){col+=tr*dt*7.*S(.66,.78,uS)*(1.-.6*S(.88,1.,uS))*jet(p,.016,.06,1.3)*vec3(.55,.68,1.);}
      t+=dt;if(tr<.02)break;
    }
  }
  if(end<1e8&&end==h.x)tr=0.;
  col+=flare*vec3(.7,.82,1.)*(.22*exp(-e*e*90.)+.05*exp(-e*2.5));
}`

/** Fondo del choque de galaxias: las estrellas se dibujan aparte. */
export const CROWD = /* glsl */ `
uniform vec3 uP;uniform vec3 uQ;
void scene(){float a=miss(uP),b=miss(uQ);col+=vec3(1.,.82,.58)*(.5*exp(-a*a*900.)+.05*exp(-a*13.)+.4*exp(-b*b*900.)+.045*exp(-b*13.));tr=.75;}`
export const CROWD_VERT = /* glsl */ `
attribute vec3 aNext;attribute vec4 aInfo;uniform vec3 uCam;uniform float uMix;uniform float uPx;uniform float uDim;varying vec4 vC;
void main(){vec3 r=mix(position,aNext,uMix)-uCam;float l=length(r);vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*r,1.);gl_Position=vec4(p.xy,0.,p.w);
  float s=aInfo.w*uPx*clamp(5.2/l,1.2,9.);gl_PointSize=s;vC=vec4(aInfo.rgb,uDim*S0(l));}`.replace('S0(l)', 'smoothstep(.03,.25,l)')
export const CROWD_FRAG = /* glsl */ `precision highp float;varying vec4 vC;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;gl_FragColor=vec4(vC.rgb*vC.a*exp(-r*2.6)*.8,1.);}`

/** Disco donde nacen planetas. */
export const PLANETS = /* glsl */ `
vec3 seat(int i){float r=i==0?.36:i==1?.66:1.02,a=uS*(i==0?26.:i==1?11.:6.)+float(i)*2.1;return vec3(cos(a)*r,0.,sin(a)*r);}
void scene(){
  float gap=S(.2,.58,uS),clean=S(.78,.97,uS),e=miss(vec3(0.)),end=1e9;
  vec2 st=ball(vec3(0.),.07);
  for(int i=0;i<3;i++){vec3 c=seat(i);float r=(i==0?.016:i==1?.034:.027)*S(.3,.75,uS)+1e-4;vec2 b=ball(c,r);
    if(b.x>0.&&b.x<end){end=b.x;vec3 n=(o+d*b.x-c)/r;float l=max(0.,dot(n,-normalize(c)))*.95+.05;vec3 base=i==0?vec3(.62,.4,.28):i==1?mix(vec3(.85,.66,.46),vec3(.6,.38,.24),S(.35,.65,n3(vec3(n.y*9.,n.y*3.,1.)))):vec3(.42,.62,.85);col=base*l*1.3+vec3(1.,.4,.18)*(1.-S(.6,.95,uS))*.35;tr=0.;}}
  if(st.x>0.&&st.x<end){end=st.x;col=skin(o+d*st.x,vec3(0.),.07,5000.,5.,.8)*vec3(1.5,1.2,.85);tr=0.;}
  vec3 back=col;float opaque=tr;col=vec3(0.);tr=1.;
  vec2 b=ball(vec3(0.),1.45);float lo=min((-.3-o.y)/d.y,(.3-o.y)/d.y),hi=max((-.3-o.y)/d.y,(.3-o.y)/d.y);b.x=max(max(b.x,0.),lo);b.y=min(min(b.y,hi),end);
  if(b.y>b.x&&clean<1.){
    float sa[3];for(int j=0;j<3;j++){vec3 c=seat(j);sa[j]=atan(c.z,c.x);}
    float dt=(b.y-b.x)/float(STEPS),t=b.x+dt*jit;
    for(int i=0;i<STEPS;i++){
      vec3 p=o+d*t;float r=length(p.xz),h=.012+.075*r*sqrt(r)*mix(1.4,1.,uS);
      if(r>.09&&r<1.42&&abs(p.y)<h*2.3){
        float pa=atan(p.z,p.x),a=pa+2.2*uS*7./pow(r+.12,1.5)*.35,n=fbm(vec3(cos(a)*r*6.,sin(a)*r*6.,p.y*9.)),g=1.,w=0.;
        for(int j=0;j<3;j++){float R=j==0?.36:j==1?.66:1.02,W=j==0?.045:j==1?.085:.075,x=(r-R)/W;g*=1.-.965*gap*exp(-x*x*x*x);
          // Estela en espiral que deja cada planeta.
          float da=pa-sa[j];da=mod(da+3.14159,6.28318)-3.14159;w+=gap*exp(-pow((r-R*exp(-da*.22))/.02,2.))*exp(-abs(da)*1.1);}
        float ring=.72+.28*sin(r*62.),D=exp(-r*1.15)*g*S(1.35,1.02,r+n*.12)*S(.09,.16,r+clean*.0)*(.12+1.55*n*n)*mix(1.,ring,gap*.8)*1.25+w*.35;
        D*=exp(-pow(p.y/h,2.))*(1.-S(-.05,.25,clean*1.5-r*.35));
        float u=D*dt/h*.9,lit=.1+.75*exp(-r*1.7)+.22*S(0.,1.,abs(p.y)/h);
        vec3 c=mix(vec3(1.,.62,.32),vec3(.62,.36,.24),S(.1,1.1,r));col+=tr*c*lit*u*1.5;tr*=exp(-u*1.25);
      }
      t+=dt;if(tr<.02)break;
    }
  }
  col+=tr*back;tr*=opaque;
  if(opaque>0.||st.x<=end)col+=tr*vec3(1.,.78,.5)*glow(vec3(0.),.07)*.55;
}`

/** Una nube se encoge y enciende una estrella. */
export const BIRTH = /* glsl */ `
void scene(){
  float f=S(0.,.42,uS),clear=S(.6,.92,uS),J=S(.4,.5,uS)*(1.-S(.74,.88,uS)),lamp=S(.26,.5,uS),e=miss(vec3(0.)),end=1e9,rs=mix(.03,.062,S(.45,.9,uS));
  vec2 st=ball(vec3(0.),rs);if(st.x>0.&&st.x<1e8)end=st.x;
  vec2 b=ball(vec3(0.),1.55);b.x=max(b.x,0.);b.y=min(b.y,end);if(b.y<=b.x)return;
  float dt=(b.y-b.x)/float(STEPS),t=b.x+dt*jit,R=mix(1.35,.8,f);
  vec3 star=mix(vec3(1.,.42,.16),vec3(1.,.86,.62),S(.5,.9,uS));
  for(int i=0;i<STEPS;i++){
    vec3 p=o+d*t;float l=length(p),r=length(p.xz);
    float sw=f*1.6*exp(-l*2.2),c=cos(sw),s=sin(sw);vec3 q=vec3(p.x*c-p.z*s,p.y,p.x*s+p.z*c)/R;
    if(l<min(1.5,1.36*R)){
      float w=.65*n3(q*2.4+11.)+.35*n3(q*5.1+3.),lim=S(1.12,.35,l/R+(w-.5)*.6)*(1.-clear*S(1.5,.1,l-.35+w*.4)),n=lim>.004?fbm(q*4.6+w*1.8):0.,core=exp(-l*l/(.02+.3*(1.-f)))*f*2.2;
      float D=(S(.40,.72,n)*S(1.12,.35,l/R+(w-.5)*.6)*(1.05-.35*f)+core);
      // Los chorros y la luz de la estrella abren la nube por los polos.
      float cone=S(.62,.2,r/(abs(p.y)+.06));D*=1.-.93*cone*S(.42,.56,uS);D*=1.-clear*S(1.5,.1,l-.35+w*.4);
      float u=D*dt*7.5;vec3 cold=mix(vec3(.05,.06,.12),vec3(.42,.26,.18),S(.35,.7,n))*.4,rim=vec3(.3,.42,.62)*.26*S(.55,1.2,l/R);
      vec3 hot=star*lamp*(.035/(l*l+.03)+.45*cone*exp(-l*1.6));col+=tr*(cold+rim+hot)*u*1.15;tr*=exp(-u);
    }
    // Disco alrededor de la estrella.
    float h=.008+.07*r;if(r<.42&&r>.05){float dd=S(.3,.5,uS)*exp(-pow(p.y/h,2.))*S(.42,.2,r)*(.6+.6*n3(vec3(r*40.,1.,1.))),u=dd*dt*13.;col+=tr*star*u*(.12+.05/(r+.04));tr*=exp(-u*1.6);}
    col+=tr*dt*13.*J*jet(p,.01,.035,1.4)*vec3(1.,.5,.42);
    // Nudos donde el chorro choca con el gas.
    float ky=abs(p.y)-1.25*S(.42,.62,uS),kk=(r*r+ky*ky)/.007;col+=tr*dt*J*exp(-kk)*vec3(.45,.85,1.)*8.;
    t+=dt;if(tr<.012)break;
  }
  if(end<1e8){col+=tr*skin(o+d*end,vec3(0.),rs,mix(3000.,5600.,S(.5,.9,uS)),5.,.7)*vec3(1.5,1.25,.95)*lamp;tr=0.;}
  else col+=tr*star*lamp*glow(vec3(0.),rs)*.8;
}`

/** Erupción y eyección en el Sol. */
export const EJECTA = /* glsl */ `
const vec3 E=vec3(.9285,.2785,.2458);const vec3 C=vec3(-.62,-.2,0.);const float R=.46;
void scene(){
  vec3 side=normalize(cross(E,vec3(0.,1.,0.))),up=cross(side,E),foot=C+E*R;
  float fl=S(.3,.325,uS)*exp(-max(0.,uS-.325)*9.),k=max(0.,(uS-.31)/.69),lift=1.28*pow(k,.9),load=S(0.,.28,uS),end=1e9;
  vec2 s=ball(C,R);float e=miss(foot);
  if(s.x>0.&&s.x<1e8){end=s.x;vec3 p=o+d*s.x,n=(p-C)/R;float m=max(0.,-dot(n,d)),g=fbm(n*22.+uTime*.06),g2=fbm(n*6.+3.),lat=length(cross(n,E));
    col+=mix(vec3(.55,.09,.01),vec3(1.,.5,.13),S(.25,.85,g*.8+g2*.4))*(.25+.7*sqrt(m))*.85;
    // Manchas y región activa.
    vec2 q=vec2(dot(n,side),dot(n,up));if(dot(n,E)>0.){float a=min(length((q-vec2(.1,.02))*vec2(1.,1.3)),length((q+vec2(.1,.03))*vec2(1.,1.2)))+(g-.5)*.05;col*=mix(.12,1.,S(.03,.07,a));col+=vec3(1.,.75,.4)*S(.34,.05,lat)*g*(.35*load+.2);
      // Dos cintas brillantes que se separan durante la erupción.
      float rb=.03+.13*S(.31,.6,uS),x=abs(abs(q.y)-rb);col+=vec3(1.,.95,.85)*fl*4.*exp(-x*x*2600.)*S(.24,.12,abs(q.x));}
    tr=0.;}
  else{float z=miss(C);col+=vec3(1.,.42,.12)*(.4*exp(-(z-R)*22.)+.06*exp(-(z-R)*3.5));}
  col+=fl*vec3(.95,.95,1.)*(1.3*exp(-e*e*260.)+.16*exp(-e*6.));
  vec2 b=ball(vec3(0.),1.6);b.x=max(b.x,0.);b.y=min(b.y,end);if(b.y<=b.x)return;
  float dt=(b.y-b.x)/float(STEPS),t=b.x+dt*jit,tr2=1.;
  for(int i=0;i<STEPS;i++){
    vec3 p=o+d*t,q=p-C;float l=length(q);vec3 n=q/l;
    // Rayos de la corona.
    float st=n3(n*5.+2.);col+=dt*vec3(.75,.62,.5)*.5*exp(-(l-R)*4.2)*st*st*S(R,R+.02,l);
    vec3 a=p-foot;float x=dot(a,side),y=dot(a,E),z=dot(a,up);
    if(y>-.03){
      // Arcos de gas sujetos por el campo.
      float r=length(vec2(x,y)),arc=0.;for(int j=0;j<4;j++){float Rj=.07+.035*float(j),w=.009+dt*.25;arc+=exp(-pow((r-Rj-.02*sin(z*30.+float(j))) /w,2.))*(.011/w);}
      col+=dt*arc*exp(-z*z*110.)*vec3(1.,.55,.25)*(9.*load+12.*fl)*(1.-.5*S(.4,.9,uS));
      if(k>0.){
        // La burbuja sigue unida al Sol por dos patas.
        float cy=.06+lift,rad=.06+.44*lift,yy=(y-cy)/(rad*.92),xx=x/rad,zz=z/(rad*.8),m=length(vec3(xx,yy,zz)),nn=fbm(p*6.-E*lift*4.),f=ridge(p*7.-E*lift*5.+nn);
        float shell=exp(-pow((m-1.+(nn-.5)*.28)/.12,2.))*S(-1.25,.1,yy)*(.3+1.4*f*f),leg=exp(-pow((abs(x)-rad*.82*S(-.02,cy,y))/(.025+.05*lift),2.)-z*z/(.004+.03*lift))*S(cy,cy*.4,y);
        float core=exp(-pow(length(vec3(xx*.8,yy+.28,zz*1.5))/.36,2.))*f*f*3.2,fade=1./(1.+lift*2.6);
        col+=dt*fade*(vec3(1.,.72,.48)*shell*6.+vec3(1.,.36,.13)*core*8.5+vec3(1.,.55,.3)*leg*nn*4.)*S(0.,.06,k);
      }
    }
    t+=dt;
  }
}`

/** La nube llega a la Tierra. */
export const STORM = /* glsl */ `
uniform sampler2D uEarth;
const vec3 W=vec3(.32,0.,0.);const float R=.15;
void scene(){
  float front=mix(-1.75,1.9,S(.1,.62,uS)),hit=S(.36,.47,uS)*(1.-.8*S(.85,1.,uS)),aur=S(.42,.6,uS)*(1.-.55*S(.88,1.,uS)),end=1e9;
  vec3 sun=vec3(-1.,0.,0.);vec2 s=ball(W,R);
  float g=max(0.,dot(d,sun));col+=vec3(1.,.9,.72)*(exp((g-1.)*5200.)*9.+.35*exp((g-1.)*90.)+.07*exp((g-1.)*9.));
  vec3 ax=normalize(vec3(-.32,.95,.05)),mg=normalize(vec3(-.42,.9,.1));
  if(s.x>0.&&s.x<1e8){end=s.x;vec3 p=o+d*s.x,n=(p-W)/R,x=normalize(cross(vec3(0.,0.,1.),ax)),z=cross(x,ax);float la=asin(clamp(dot(n,ax),-1.,1.)),lo=atan(-dot(n,z),dot(n,x))-uS*2.;
    vec3 map=textureLod(uEarth,vec2(fract(lo/6.28318+.5),.5+la/3.14159),0.).rgb;float l=dot(n,sun),m=max(0.,-dot(n,d));
    col=map*map*(S(-.08,.5,l)*1.9+.012)+vec3(.2,.45,1.)*pow(1.-m,3.)*(S(-.2,.6,l)*.9+.05);
    tr=0.;}
  else{float z=miss(W);col+=vec3(.25,.5,1.)*exp(-(z-R)*90.)*.5;}
  vec2 b=ball(vec3(0.),1.6);b.x=max(b.x,0.);b.y=min(b.y,end);
  if(b.y>b.x){
    float dt=(b.y-b.x)/float(STEPS),t=b.x+dt*jit;
    for(int i=0;i<STEPS;i++){
      vec3 p=o+d*t,q=p-W;float l=length(q),r=length(q.yz);
      // Frontera del campo: aplastada hacia el Sol y con una cola larga detrás.
      float nose=mix(.42,.27,hit),edge=-nose+r*r/(nose*mix(2.1,1.5,hit)),sd=(q.x-edge)/(1.+r*2.2);
      col+=dt*vec3(.3,.55,1.)*exp(-pow(sd/(.022+dt*.3),2.))*(.7+3.4*hit)*S(1.35,.3,length(p))*.6;
      // Líneas del campo, comprimidas de día y estiradas de noche.
      if(sd>0.&&l>R){vec3 w=q;w.x=q.x<0.?q.x*mix(1.,1.45,hit):q.x*mix(.62,.42,hit);float a=length(w),c=dot(w,mg)/a,L=a/max(1.-c*c,1e-3),f=0.;
        for(int j=0;j<3;j++){float Lj=j==0?.24:j==1?.34:.5,wd=.03*Lj+dt*.3;f+=exp(-pow((L-Lj)/wd,2.))*(.02/wd);}
        vec3 u=normalize(cross(mg,vec3(0.,0.,1.))),v=cross(mg,u);float ph=atan(dot(w,u),dot(w,v));col+=dt*f*(.12+pow(.5+.5*cos(ph*8.),6.))*mix(vec3(.25,.5,1.),vec3(.75,.45,1.),hit)*1.9;}
      // Nube de plasma que envuelve el campo sin entrar.
      // El frente llega curvado y deshilachado, y se aparta un poco al chocar con el campo.
      float fx=p.x+dot(p.yz,p.yz)*.34+(fbm(vec3(p.x*1.6-front,p.y*2.6,p.z*2.6))-.5)*.62;
      float lead=exp(-pow((fx-front)/.13,2.)),body=S(front,front-.3,fx)*S(front-1.5,front-.6,fx)*.72;
      float out1=S(.02,-.05,sd)*S(1.55,1.,length(p));
      if(out1*(lead+body)>.004){float n=fbm(vec3(p.x*3.4-uTime*.25-uS*6.,p.yz*4.)),D=(lead*1.5+body*n*n*2.2)*out1;
      col+=dt*D*mix(vec3(1.,.5,.22),vec3(1.,.72,.45),n)*(.3+1.4*n*n)*.5;}
      // Viento solar de siempre.
      if(out1>.01)col+=dt*out1*pow(n3(vec3(p.x*2.-uTime*.8,p.yz*16.)),6.)*vec3(.9,.7,.5)*.16;
      // Auroras: un anillo alrededor de cada polo magnético, más ancho cuanto más fuerte es la tormenta.
      if(l<R*1.35){float c=abs(dot(q/l,mg)),lat=cos(mix(.32,.62,aur)),hh=(l-R)/R,cu=n3(vec3(q*70.+uTime*.4));float ring=exp(-pow((c-lat)/.045,2.));
        col+=dt*ring*(.25+.75*cu)*(vec3(.18,1.,.45)*exp(-pow((hh-.05)/.045,2.))+vec3(1.,.18,.35)*exp(-pow((hh-.16)/.07,2.))*.75)*(1.5+40.*aur);}
      t+=dt;
    }
  }
}`
