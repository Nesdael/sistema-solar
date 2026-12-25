/** Todo lo que se ve en la vida de una estrella, en un solo trazado de rayos: gas, disco, estrella y restos. */
export const LIFE_FRAG = /* glsl */ `
precision highp float;
uniform vec2 uRes;uniform vec3 uEye;uniform mat3 uCam;uniform float uTan,uTime,uR,uF,uGrain,uGlow,uSteps;
uniform float uStar,uCloud,uDisc,uShell,uBlast,uBeam,uHole,uWind;uniform vec3 uColor;
uniform vec2 uShift;
float h1(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*noise(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s;}
vec3 sky(vec3 d){vec3 c=vec3(0.);
 for(int k=0;k<2;k++){float s=k==0?60.:130.;vec3 p=d*s,i=floor(p),f=fract(p)-.5;float r=h1(i+float(k)*7.3);
  if(r>.965){vec3 o=vec3(h1(i+3.1),h1(i+5.7),h1(i+9.2))-.5;float q=length(f-o*.5);float m=pow((r-.965)/.035,3.);c+=mix(vec3(1.,.82,.66),vec3(.72,.84,1.),h1(i+1.9))*smoothstep(.11,.0,q)*(.15+m*1.1);}}
 float g=fbm(d*2.6+4.);c+=vec3(.0035,.004,.0075)*smoothstep(.4,.8,g);return c;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
/* Color (rgb) y opacidad (a) por unidad de longitud. */
vec4 gas(vec3 p){vec4 o=vec4(0.);float r=length(p);
 if(uCloud>.001){float k=mix(1.,.3,smoothstep(0.,1.,uF));vec3 q=p/k;q.xz=rot(uF*1.4/(.5+length(q.xz)))*q.xz;
  float n=fbm(q*.75+vec3(0.,uTime*.012,0.)),e=length(q*vec3(1.,1.15,1.))+(n-.5)*3.2;float d=smoothstep(3.9,1.2,e)*smoothstep(.3,.62,n+.22*smoothstep(3.,0.,length(q)));
  float core=exp(-r*r/(k*k*.5))*uF*uF;
  vec3 c=mix(vec3(.16,.085,.06),vec3(.34,.2,.17),n)+vec3(.05,.07,.13)*smoothstep(1.,3.6,length(q));
  o+=vec4(c*d*.55+vec3(1.,.42,.16)*core*2.2,d*(1.1+uF*1.6))*uCloud;}
 if(uDisc>.001){float R=length(p.xz),H=.05+.085*R;float a=atan(p.z,p.x);
  if(R<3.6&&abs(p.y)<H*3.5){float sw=noise(vec3(cos(a+R*2.4-uTime*.35/(.3+R))*R*2.2,R*3.,sin(a+R*2.4-uTime*.35/(.3+R))*R*2.2));
   float d=exp(-p.y*p.y/(H*H))*smoothstep(3.5,1.8,R)*smoothstep(uR*.95,uR*1.5,R)*(.35+sw);vec3 c=mix(vec3(1.,.62,.3),vec3(.42,.2,.12),smoothstep(.4,2.6,R));
   o+=vec4(c*d*(1.5/(.4+R)),d*1.7)*uDisc;}
  float j=exp(-dot(p.xz,p.xz)/(.006+.012*abs(p.y)))*smoothstep(uR*.6,uR*1.3,abs(p.y))*smoothstep(4.4,1.,abs(p.y))*(.5+noise(vec3(p.xz*3.,p.y*4.-uTime*2.5*sign(p.y))));
  o+=vec4(vec3(.42,.68,1.)*j*1.1,0.)*uDisc*smoothstep(.35,.8,uDisc);}
 if(uShell>.001){float s=.55+uF*2.7;float w=.75+.45*abs(normalize(p).y);float n=fbm(p*2.1/s+5.),e=r/(s*w);
  float in1=smoothstep(.95,.7,e)*smoothstep(.1,.62,e),ring=exp(-pow((e-.95+(n-.5)*.24)/.085,2.)),halo=smoothstep(1.7,1.,e)*smoothstep(.9,1.1,e)*n;
  float f=1./(.35+uF*1.6);
  o+=vec4((vec3(.03,.42,.4)*in1*.34*(.2+1.5*n)+vec3(.8,.13,.08)*ring*(.05+2.2*n*n)+vec3(.5,.13,.18)*halo*.16)*f,ring*.1)*uShell;}
 if(uWind>.001){float n=fbm(p*1.6-normalize(p+1e-4)*uTime*.16);float d=smoothstep(4.2,uR,r)*smoothstep(.42,.75,n)*step(uR,r);o+=vec4(uColor*d*.16,d*.05)*uWind;}
 if(uBlast>.001){float s=.25+3.6*pow(uF,.45);float n=fbm(p*3./s+2.),n2=fbm(p*7./s)*1.15;float e=r/s+(n-.5)*.42;
  float sh=exp(-pow((e-.86)/.1,2.)),fill=smoothstep(.95,.2,e);vec3 hot=mix(vec3(1.,.95,.86),vec3(1.,.42,.16),smoothstep(0.,.4,uF)),cool=mix(vec3(.9,.3,.16),vec3(.22,.5,.75),smoothstep(.35,.75,n2));
  float g=1./(.06+uF*2.2);o+=vec4(hot*fill*(.1+1.6*n*n)*g*.32*(1.-uF*.75)+cool*sh*(.02+5.*n*n2*n2)*min(g,2.6)*.7,sh*.12+fill*.5*(1.-uF))*uBlast;}
 return o;}
void main(){
 vec2 uv=(gl_FragCoord.xy-.5*uRes)/(.5*uRes.y)-uShift;vec3 rd=normalize(uCam*vec3(uv*uTan,-1.)),ro=uEye;
 float tc=-dot(ro,rd);vec3 cp=ro+rd*tc;float b=length(cp);vec3 col;
 vec3 back=rd;float dark=1.;
 if(uHole>.001){float rs=uR;back=normalize(rd-cp/max(b,1e-4)*min(1.8,2.*rs/max(b,rs*.4))*uHole);dark=mix(1.,smoothstep(2.56*rs,2.64*rs,b),uHole);}
 col=sky(back)*dark;
 if(uHole>.001)col+=vec3(.85,.9,1.)*exp(-pow((b-2.66*uR)/(.045*uR),2.))*.5*uHole;
 float ts=1e9;vec3 surf=vec3(0.);
 if(uStar>.001){
  if(b<uR){float t=tc-sqrt(uR*uR-b*b);ts=t;vec3 n=(ro+rd*t)/uR;float mu=max(0.,-dot(n,rd));
   vec3 q=n;q.xz=rot(uTime*.03)*q.xz;float g=uGrain;float c1=fbm(q*g+vec3(0.,uTime*.05,0.)),c2=noise(q*g*3.3+uTime*.09);
   float cell=.72+.5*c1+.12*c2;if(g<9.)cell=mix(cell,smoothstep(.2,.75,c1)*1.25+.28,.6);
   float limb=.38+.62*pow(mu,.6);surf=uColor*limb*cell*1.02;
   surf*=1.-.35*smoothstep(.7,.78,fbm(q*5.1+11.))*step(9.,g)*step(g,18.);}
  float d=max(0.,b-uR);col+=uColor*(exp(-d/(uR*.1+.02))*.34+uGlow*.016/(.03+d*d*1.6))*uStar*step(0.,tc);}
 vec4 acc=vec4(0.);
 if(uCloud+uDisc+uShell+uWind+uBlast>.001){float R=4.6;if(b<R){float hl=sqrt(R*R-b*b),t0=max(0.,tc-hl),t1=tc+hl;float dt=(t1-t0)/uSteps;float t=t0+dt*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.067,.0058))));
   for(float i=0.;i<96.;i++){if(i>=uSteps||t>ts||acc.a>.98)break;vec4 g=gas(ro+rd*t);float a=1.-exp(-g.a*dt);acc.rgb+=(1.-acc.a)*g.rgb*dt;acc.a+=(1.-acc.a)*a;t+=dt;}}}
 if(ts<1e8)col=mix(col,surf,uStar);
 col=col*(1.-acc.a)+acc.rgb;
 if(uBeam>.001){float ph=uTime*2.6;vec3 ax=normalize(vec3(sin(.5)*cos(ph),cos(.5),sin(.5)*sin(ph)));
  float dn=dot(rd,ax),de=dot(ro,ax),k=1.-dn*dn;float s=k>1e-4?(de-dn*dot(ro,rd))/k:0.;float tr=dot(ax*s-ro,rd);float d=length(ro+rd*tr-ax*s);
  float w=.02+.07*abs(s);col+=vec3(.5,.68,1.)*exp(-d*d/(w*w))*smoothstep(4.5,.3,abs(s))*.75*uBeam;
  vec3 e=normalize(cp);float m=abs(dot(normalize(cross(ax,rd)),e));float L=b/max(.05,pow(max(.02,m),2.));col+=vec3(.2,.32,.7)*.1*uBeam*smoothstep(.5,0.,abs(fract(L*1.4)-.5)*2.)*smoothstep(3.,.2,b);}
 col+=vec3(1.,.95,.9)*uBlast*exp(-uF*46.)*1.6*exp(-b*.35);
 col=1.-exp(-col*1.5);gl_FragColor=vec4(pow(col,vec3(1./2.2))+(h1(vec3(gl_FragCoord.xy,1.))-.5)/255.,1.);
}`
