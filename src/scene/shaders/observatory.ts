/** Sombreadores del observatorio. Todos trabajan con la misma proyección estereográfica. */
const LENS = /* glsl */ `
uniform vec3 uF,uR,uU;uniform float uK;uniform vec2 uRes;uniform mat3 uM;
const float D2R=.017453293;
float lift(float a){return a<-2.?0.:1.02/tan((a+10.3/(a+5.11))*D2R)/60.*min(1.,a+2.);}
vec3 bend(vec3 d,float s){
  float a=asin(clamp(d.z,-1.,1.))/D2R,b=(a+s*lift(a))*D2R,h=length(d.xy);
  return h<1e-5?d:vec3(d.xy/h*cos(b),sin(b));
}`
export const FULL_VERT = /* glsl */ `void main(){gl_Position=vec4(position.xy,0.,1.);}`
const RAY = /* glsl */ `
vec3 ray(){vec2 p=(gl_FragCoord.xy-uRes*.5)/uK;float q=dot(p,p);return ((4.-q)*uF+4.*p.x*uR+4.*p.y*uU)/(4.+q);}`

/** Fondo: Vía Láctea u otro espectro, y la foto real del campo que se mira. */
export const BACK_FRAG = /* glsl */ `
precision highp float;${LENS}${RAY}
uniform sampler2D uMap,uPhoto;uniform mat3 uGal;uniform float uBand,uGain,uHas,uHalf,uHide;uniform vec3 uPc,uPr,uPu;
void main(){
  vec3 h=ray();if(uHide>.5&&h.z<-.02){gl_FragColor=vec4(0.,0.,0.,1.);return;}
  vec3 d=bend(h,-1.)*uM;vec3 g=uGal*d;
  vec3 c=textureLod(uMap,vec2(.5-atan(g.y,g.x)/6.283185,.5+asin(clamp(g.z,-1.,1.))/3.141593),0.).rgb;
  if(uBand<.5){float y=max(c.r,max(c.g,c.b));c=mix(vec3(dot(c,vec3(.3,.55,.15))),c,.9)*(.08+.6*smoothstep(0.,.5,y))*uGain;}
  else c*=.92;
  if(uHas>0.){
    vec2 q=2.*vec2(dot(d,uPr),dot(d,uPu))/(1.+dot(d,uPc))/uHalf;
    float e=max(abs(q.x),abs(q.y));
    if(e<1.&&dot(d,uPc)>0.)c=mix(c,texture2D(uPhoto,q*.5+.5).rgb,uHas*smoothstep(1.,.97,e));
  }
  gl_FragColor=vec4(c,1.);
}`

export const OSTAR_VERT = /* glsl */ `${LENS}
attribute vec2 aStar;uniform float uLimit,uPx,uFade,uHide,uTime,uSparkle;varying vec3 vC;varying float vA;
vec3 tint(float bv){
  float t=46.*(1./(.92*bv+1.7)+1./(.92*bv+.62));
  vec3 c=vec3(t<66.?1.:1.2929*pow(t-60.,-.1332),t<66.?.39*log(t)-.6318:1.1299*pow(t-60.,-.0755),t>66.?1.:t<19.?0.:.5432*log(t-10.)-1.1963);
  return mix(vec3(1.),clamp(c,0.,1.),.75);
}
void main(){
  vec3 h=bend(uM*position,1.);float c=1.+dot(h,uF),alt=max(h.z,.02);
  // Cerca del horizonte la luz cruza más aire: los astros se apagan y enrojecen.
  float air=uHide>.5?min(12.,1./alt)-1.:0.,b=uLimit-aStar.x-.2*air;
  if(c<.35||b<=0.||uFade<=0.||(uHide>.5&&h.z<0.)){gl_Position=vec4(2.);gl_PointSize=0.;vA=0.;vC=vec3(0.);return;}
  vec2 p=2.*vec2(dot(h,uR),dot(h,uU))*uK/c;
  gl_Position=vec4(p/(uRes*.5),0.,1.);
  gl_PointSize=uPx*(2.2+1.5*pow(b,.95));
  float w=1.+uSparkle*(.1+.05*min(air,5.))*sin(uTime*(7.+fract(aStar.x*91.)*6.)+position.x*900.);
  vA=min(1.,.12+.3*b)*w*uFade;vC=mix(tint(aStar.y),vec3(1.,.72,.5),min(.6,air*.05));
}`
export const OSTAR_FRAG = /* glsl */ `precision highp float;varying vec3 vC;varying float vA;
void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;float k=exp(-r*r*9.),g=(exp(-r*r*3.)-.05)*.22;gl_FragColor=vec4(mix(vC,vec3(1.),k*.7)*(k+max(g,0.))*vA,1.);}`

/** Disco del Sol, la Luna o un planeta, con su mapa orientado como se ve desde la Tierra. */
export const DISC_VERT = /* glsl */ `uniform vec4 uBox;uniform float uAng,uSpan;uniform vec2 uRes;varying vec2 vP;
void main(){vP=position.xy*uSpan;float c=cos(uAng),s=sin(uAng);vec2 q=vP*uBox.z;q=vec2(c*q.x-s*q.y,s*q.x+c*q.y);gl_Position=vec4((uBox.xy+q)/(uRes*.5),0.,1.);}`
export const DISC_FRAG = /* glsl */ `
precision highp float;varying vec2 vP;
uniform sampler2D uMap,uRing,uSlopes;uniform float uSlope,uLod;uniform vec3 uE1,uE2,uD,uN,uX,uS;uniform float uKind,uSoft,uTotal;uniform vec4 uShade;uniform vec2 uRingR;
float ringA(float r){float k=(r-uRingR.x)/(uRingR.y-uRingR.x);return k>0.&&k<1.?texture2D(uRing,vec2(k,.5)).a:0.;}
void main(){
  float r=length(vP),a=smoothstep(1.+uSoft,1.-uSoft,r);vec3 c=vec3(0.);float o=0.;
  if(uKind>1.5){
    // Sol: borde más oscuro; en la totalidad, la corona.
    float m=sqrt(max(0.,1.-r*r));c=vec3(1.,.96,.88)*(.45+.55*m)*a;o=a;
    float t=atan(vP.y,vP.x),k=uTotal*exp(-(r-1.)*1.7)*(.8+.25*sin(t*2.+.6)+.12*sin(t*7.+2.)+.07*sin(t*13.))*step(1.-uSoft,r)*smoothstep(4.6,1.5,r);
    c+=vec3(.82,.88,1.)*k*.85+vec3(1.,.25,.3)*uTotal*exp(-abs(r-1.01)*60.)*.4;
    gl_FragColor=vec4(c,min(1.,o));return;
  }
  if(r<1.+uSoft){
    float z=sqrt(max(0.,1.-r*r));vec3 n=vP.x*uE1+vP.y*uE2-z*uD,y=cross(uN,uX);
    vec2 uv=vec2(.5+atan(dot(n,y),dot(n,uX))/6.283185,.5+asin(clamp(dot(n,uN),-1.,1.))/3.141593);
    vec3 t=textureLod(uMap,uv,uLod).rgb;
    if(uSlope>0.){
      // Relieve medido, aumentado: junto al terminador se ven los cráteres.
      vec3 e=normalize(cross(uN,n)+1e-6),k=cross(n,e);float v=clamp(uv.y*.5,.001,.499);
      vec2 g=(vec2(textureLod(uSlopes,vec2(uv.x,v+.5),uLod).r,textureLod(uSlopes,vec2(uv.x,v),uLod).r)*255.-128.)/127.*uSlope;n=normalize(n-e*g.x-k*g.y);
    }
    float l=dot(n,uS),d=uKind>.5?smoothstep(-.01,.22,l)*(.62+.38*l):max(l,0.);
    if(uKind>.5){
      float q=length(vP-uShade.xy),u=smoothstep(uShade.z*1.02,uShade.z*.97,q),p=smoothstep(uShade.w,uShade.z,q);
      c=t*1.12*d*mix(1.-.65*p,0.,u)+t*vec3(.75,.2,.07)*(.45+.55*smoothstep(0.,uShade.z,q))*u*d+t*vec3(.012,.015,.022);
    }else{
      if(uRingR.x>0.){float ns=dot(uN,uS);float s=-dot(n,uN)/(abs(ns)<1e-3?1e-3:ns);if(s>0.)d*=1.-.7*ringA(length(n+uS*s));}
      c=t*(d*1.25+.01)*(.65+.35*z);
    }
    c*=a;o=a;
  }
  if(uRingR.x>0.){
    vec3 q=vP.x*uE1+vP.y*uE2;float f=dot(uD,uN);f=abs(f)<.02?(f<0.?-.02:.02):f;
    // Punto del plano de los anillos en esta visual; s crece al alejarse del observador.
    float s=-dot(q,uN)/f;vec3 p=q+uD*s;float k=length(p),g=ringA(k);
    if(r<1.&&-s<sqrt(1.-r*r))g=0.;
    float t=dot(p,uS),dark=t<0.&&length(p-uS*t)<1.?.12:1.;
    vec3 rc=texture2D(uRing,vec2((k-uRingR.x)/(uRingR.y-uRingR.x),.5)).rgb;c=mix(c,rc*dark*1.05,g);o=max(o,g);
  }
  gl_FragColor=vec4(c,o);
}`

/** Aire: día, crepúsculo, claro de luna y luces de las ciudades. Es una aproximación, no un cálculo de dispersión. */
export const AIR_FRAG = /* glsl */ `
precision highp float;${LENS}${RAY}
uniform vec3 uSun,uMoon;uniform float uMoonLit,uTown,uDark,uGround,uAir;
float hash(float n){return fract(sin(n)*43758.5453);}
float wave(float x,float n){x*=n/6.283185;float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(hash(mod(i,n)),hash(mod(i+1.,n)),f);}
void main(){
  vec3 d=ray();float h=max(d.z,0.),s=asin(clamp(uSun.z,-1.,1.))/D2R,az=atan(d.x,d.y)+3.141593;
  float day=smoothstep(-7.,9.,s)*(1.-.93*uDark),dusk=smoothstep(-18.,-2.,s)*(1.-smoothstep(4.,16.,s)),g=dot(d,uSun);
  vec2 a=normalize(d.xy+1e-5),b=normalize(uSun.xy+1e-5);float side=.5+.5*dot(a,b);
  vec3 c=mix(vec3(.6,.75,.92),vec3(.1,.27,.62),pow(h,.42))*day;
  c+=vec3(1.,.93,.78)*(pow(max(g,0.),900.)*1.2+pow(max(g,0.),24.)*.28)*day*(1.-uDark);
  c+=vec3(.035,.07,.17)*dusk*(1.-day)*(1.-.5*h);
  float band=dusk*exp(-pow((s+2.)/7.,2.));
  c+=mix(vec3(.95,.36,.1),vec3(.9,.5,.42),smoothstep(0.,.35,h))*band*exp(-h*7.)*(.12+.88*pow(side,3.))*.95;
  c+=vec3(.5,.22,.16)*uDark*exp(-h*9.)*.8;
  float night=1.-day;
  c+=vec3(.005,.008,.014)*night;
  float m=max(uMoon.z,0.)*uMoonLit;
  c+=(vec3(.028,.042,.075)+vec3(.1,.11,.13)*pow(max(dot(d,uMoon),0.),60.))*m*night;
  c+=vec3(.2,.145,.09)*pow(uTown,1.7)*(.22+.78*exp(-h*3.6))*night;
  float o=clamp(.75*day+.4*exp(-h*14.),0.,1.);
  // Fuera de la luz visible no se dibuja el aire: esos telescopios están en el espacio.
  c*=uAir;o*=uAir;
  if(uGround>.5){
    float top=.006+.016*wave(az,14.)+.009*wave(az,61.)+.003*wave(az,230.),w=fwidth(d.z)+1e-5,k=smoothstep(top+w,top-w,d.z);
    vec3 e=mix(vec3(.006,.008,.012)+vec3(.03,.024,.018)*pow(uTown,2.),vec3(.13,.15,.11),day)*(1.+.25*wave(az,500.)*day)+vec3(.1,.05,.03)*band*.3+vec3(.01,.013,.02)*m*night;
    e*=mix(1.,.45,smoothstep(0.,-.6,d.z));
    c=mix(c,e,k);o=mix(o,1.,k);
  }else if(d.z<0.){float k=exp(d.z*18.);c*=k;o*=k;}
  gl_FragColor=vec4(c,o);
}`
