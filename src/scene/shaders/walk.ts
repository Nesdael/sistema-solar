/** Sombreadores de la exploración a pie. Ejes locales: x este, y cenit, z sur; la cámara está en el origen. */

export const HAZE = /* glsl */ `
uniform vec3 uSunL;uniform int uAir;uniform float uDay,uHidden,uExp;
const float D2R=.01745329;
vec3 hg(float mu,vec3 g){vec3 g2=g*g;return (1.-g2)/pow(1.+g2-2.*g*mu,vec3(1.5));}
float airmass(float s){s=max(s,0.);return 1./(s+.03*exp(-s*12.)+.012);}
/** Luz del cielo en una dirección y cuánto tapa lo que hay detrás. Aproximación, no un cálculo de dispersión. */
vec4 skyAt(vec3 d){
  vec4 o=vec4(0.);float h=max(d.y,0.),mu=dot(d,uSunL),s=asin(clamp(uSunL.y,-1.,1.))/D2R;
  if(uAir==1){
    float day=smoothstep(-7.,9.,s)*(1.-.95*uHidden),dusk=smoothstep(-18.,-2.,s)*(1.-smoothstep(4.,16.,s));
    vec2 a=normalize(d.xz+1e-5),b=normalize(uSunL.xz+1e-5);float side=.5+.5*dot(a,b);
    vec3 c=mix(vec3(.42,.58,.8),vec3(.035,.12,.42),pow(h,.42))*day*1.25;
    c+=vec3(1.,.88,.68)*(pow(max(mu,0.),900.)*3.+pow(max(mu,0.),24.)*.22)*day;
    c+=vec3(.004,.011,.045)*dusk*(1.-day)*(1.-.5*h);
    float band=dusk*exp(-pow((s+2.)/7.,2.));
    c+=mix(vec3(1.1,.2,.03),vec3(.7,.24,.16),smoothstep(0.,.35,h))*band*exp(-h*7.)*(.1+.9*pow(side,3.));
    c+=vec3(.0006,.0009,.0018);
    o=vec4(c,clamp(.85*day+.4*exp(-h*14.),0.,1.));
  }else if(uAir==2){
    float tau=.62,ms=airmass(uSunL.y),fill=1.-exp(-tau*airmass(h)*.55),tw=exp(min(uSunL.y,0.)*24.);
    vec3 through=exp(-tau*vec3(.055,.08,.11)*ms),wide=vec3(.62,.40,.235)*(.5+.22*mu+.16*mu*mu);
    vec3 near=hg(mu,vec3(.62,.72,.83))*vec3(.017,.0165,.018);
    float dim=mix(mix(.12,1.,smoothstep(-.6,1.,mu)),1.,smoothstep(0.,.35,uSunL.y));
    vec3 c=(wide*dim*mix(.4,1.,smoothstep(-.02,.4,uSunL.y))+near)*fill*through*tw*mix(2.1,1.,smoothstep(-.05,.4,uSunL.y))+vec3(.0006,.0005,.0004);
    o=vec4(c,clamp((1.-exp(-tau*airmass(h)*.5))*(.35+.65*tw)+tw*.5,0.,1.));
  }else if(uAir==3)o=vec4(mix(vec3(.6,.235,.05),vec3(.95,.46,.13),smoothstep(0.,.8,h))*(.006+uDay*.5)*(1.+.25*pow(max(mu,0.),3.)),1.);
  else if(uAir==4)o=vec4(mix(vec3(.42,.17,.035),vec3(.6,.27,.065),smoothstep(0.,.7,h))*(.004+uDay*.45)*(1.+.35*pow(max(mu,0.),4.)),1.);
  else if(uAir==5){
    float lay=.75+.25*sin(h*190.)*exp(-h*9.),b=exp(-h*13.)*lay,day=smoothstep(-14.,4.,s);
    vec3 c=vec3(.16,.32,.7)*b*day*(.05+.75*pow(max(mu,0.),10.)+.18*pow(max(mu,0.),2.));
    o=vec4(c,b*.12*day);
  }
  // Sin aire: solo el deslumbramiento de los ojos junto al Sol.
  else o=vec4(vec3(1.,.97,.92)*(pow(max(mu,0.),6000.)*.9+pow(max(mu,0.),260.)*.05)*(1.-uHidden)*step(-.01,uSunL.y),0.);
  return o;
}
vec3 tone(vec3 c){c*=uExp;c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(.4545));}
`
export const SKY_VERT = /* glsl */ `uniform vec3 uF,uR,uU;uniform vec2 uTan;varying vec3 vRay;void main(){vRay=uF+position.x*uTan.x*uR+position.y*uTan.y*uU;gl_Position=vec4(position.xy,1.,1.);}`
export const SPACE_FRAG = /* glsl */ `
precision highp float;varying vec3 vRay;uniform sampler2D uMilky;uniform mat3 uGal;uniform float uStars;
void main(){vec3 g=uGal*normalize(vRay);vec2 uv=vec2(.5-atan(g.y,g.x)/6.283185,.5+asin(clamp(g.z,-1.,1.))/3.141593);
  vec3 c=textureLod(uMilky,uv,0.).rgb;gl_FragColor=vec4(c*c*1.35*uStars,1.);}`
export const VEIL_FRAG = /* glsl */ `precision highp float;varying vec3 vRay;${HAZE}
void main(){vec4 s=skyAt(normalize(vRay));gl_FragColor=vec4(tone(s.rgb),s.a);}`

export const STAR_VERT = /* glsl */ `
attribute vec2 aStar;uniform mat3 uM;uniform float uPx,uLimit,uTwinkle,uTime;varying vec3 vC;varying float vS;
void main(){
  vec3 d=uM*position;gl_Position=projectionMatrix*viewMatrix*vec4(d*1000.,1.);gl_Position.z=gl_Position.w*.99999;
  float b=clamp((uLimit-aStar.x)/7.,0.,1.);if(b<=0.)gl_Position=vec4(2.,2.,2.,1.);
  float t=clamp(aStar.y*.55+.2,0.,1.);vC=mix(mix(vec3(.65,.78,1.),vec3(1.,.98,.95),smoothstep(0.,.45,t)),vec3(1.,.72,.45),smoothstep(.55,1.,t));
  float tw=1.+uTwinkle*.35*sin(uTime*7.+position.x*900.+position.y*500.);
  vS=(.12+1.6*b*b)*tw;gl_PointSize=uPx*(1.7+3.2*b*b*b);
}`
export const STAR_FRAG = /* glsl */ `precision highp float;varying vec3 vC;varying float vS;void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);gl_FragColor=vec4(vC*vS*exp(-r*3.2)*step(r,1.),1.);}`

/** Disco de un astro sobre el cielo; usa el mismo dibujo que el observatorio. */
export const GDISC_VERT = /* glsl */ `
uniform vec3 uE1,uE2,uD;uniform float uSpan,uTanR;varying vec2 vP;
void main(){vP=position.xy*uSpan;gl_Position=projectionMatrix*viewMatrix*vec4((uD+(vP.x*uE1+vP.y*uE2)*uTanR)*1000.,1.);gl_Position.z=gl_Position.w*.99999;}`

const LIGHT = /* glsl */ `
uniform vec3 uBeam,uAmb,uShine,uShineL,uLampC;uniform float uFog,uLamp,uR;uniform vec3 uCam;
uniform sampler2D uNear,uFar,uGrain,uDepth;uniform vec4 uNearAt,uFarAt;uniform mat4 uSunMat;uniform float uSunMap,uMarch;
/** Sombra del relieve: se sigue el rayo hacia el Sol sobre dos mapas de alturas. */
float reliefShade(vec3 p){
  if(uSunL.y<-.03)return 0.;
  if(uMarch<.5)return smoothstep(-.012,.012,uSunL.y);
  vec2 w=p.xz+uCam.xz;float y=p.y+uCam.y,s=1.,d=length(p.xz);
  bool in0=all(lessThan(abs(w-uNearAt.xy),vec2(uNearAt.z*.46)));
  float t=in0?14.+d*.03:700.,k=in0?1.62:1.42;
  for(int i=0;i<16;i++){
    vec2 q=w+uSunL.xz*t;vec2 a=(q-uNearAt.xy)/uNearAt.z+.5,b=(q-uFarAt.xy)/uFarAt.z+.5;
    if(any(greaterThan(abs(b-.5),vec2(.5))))break;
    bool n=all(lessThan(abs(a-.5),vec2(.49)));
    float h=n?textureLod(uNear,a,0.).r:textureLod(uFar,b,0.).r-50.;
    float ray=y+uSunL.y*t+t*t*(1.-uSunL.y*uSunL.y)/(2.*uR);
    s=min(s,.5+(ray-h+(n?.6:25.))/t*42.);if(s<=0.)break;t*=k;
  }
  return clamp(s,0.,1.);
}
float rockShade(vec3 p){
  if(uSunMap<.5)return 1.;
  vec4 q=uSunMat*vec4(p,1.);vec3 c=q.xyz*.5+.5;
  float e=max(abs(q.x),abs(q.y));if(e>1.||c.z>1.)return 1.;
  float s=0.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)s+=step(c.z-.0004,textureLod(uDepth,c.xy+vec2(x,y)/2048.,0.).r);
  return mix(s/9.,1.,smoothstep(.8,1.,e));
}
vec3 lit(vec3 base,vec3 n,vec3 p,float gloss){
  float dist=length(p),sh=reliefShade(p);if(dist<90.)sh*=rockShade(p+n*.02);
  vec3 v=-p/dist,hv=normalize(v+uSunL);float nl=max(dot(n,uSunL),0.);
  // El polvo devuelve la luz hacia el Sol: sin aire, el suelo no se oscurece tanto en los bordes.
  float lun=uAir==0?mix(nl,nl/(nl+max(dot(n,v),.05)+.001)*1.1,.45*(1.-smoothstep(.12,.45,base.g))):nl;
  vec3 c=base*(uBeam*lun*sh+uAmb*(.62+.38*n.y)+uShine*max(dot(n,uShineL),0.));
  c+=uBeam*sh*nl*gloss*(pow(max(dot(n,hv),0.),60.)*.9+pow(max(dot(n,hv),0.),9.)*.07);
  if(uLamp>.0){float l=max(dot(n,v),0.)/(1.+dist*dist*.02)*exp(-dist*.03);c+=base*uLampC*uLamp*l;}
  if(uFog>0.){float f=1.-exp(-dist*uFog);vec3 dir=p/dist;dir.y=max(dir.y,.015);c=mix(c,min(skyAt(normalize(dir)).rgb,vec3(1.15)),f);}
  return c;
}
`
export const LAND_VERT = /* glsl */ `
attribute vec4 aData;uniform float uR,uSplit;uniform vec3 uCam;varying vec3 vP,vN;varying vec2 vW;varying float vMark,vH;
void main(){
  vec4 w=modelMatrix*vec4(position,1.);float d=length(w.xyz),k=smoothstep(aData.z*uSplit*1.5,aData.z*uSplit*1.98,d);
  w.y+=(aData.x-position.y)*k;vH=w.y+uCam.y;w.y-=dot(w.xz,w.xz)/(2.*uR);
  vP=w.xyz;vN=normal;vMark=aData.y;vW=w.xz+mod(uCam.xz,4096.);
  gl_Position=projectionMatrix*viewMatrix*w;
}`
export const LAND_FRAG = /* glsl */ `
precision highp float;varying vec3 vP,vN;varying vec2 vW;varying float vMark,vH;
${HAZE}${LIGHT}
uniform vec3 uLow,uHigh,uSteep,uMark;uniform float uGloss,uGlow,uLevel,uSpanH,uGrit,uTime,uSnow;
void main(){
  float d=length(vP);vec3 n=normalize(vN);
  vec4 a=texture2D(uGrain,vW/4096.*3.),b=texture2D(uGrain,vW/64.),c=texture2D(uGrain,vW/8.+.37),e=texture2D(uGrain,vW/1.6);
  float f1=smoothstep(900.,60.,d),f2=smoothstep(90.,8.,d),f3=smoothstep(18.,1.5,d);
  // En las paredes el grano se proyecta de lado, para que no se estire.
  float wall=smoothstep(.2,.42,1.-vN.y);if(wall>0.){vec2 q=vec2(vW.x+vW.y,vH);b=mix(b,texture2D(uGrain,q/64.),wall);c=mix(c,texture2D(uGrain,q/8.),wall);e=mix(e,texture2D(uGrain,q/1.6),wall);}
  // Relieve fino, con las pendientes guardadas en el grano.
  vec2 g=(a.yz-.5)*.22+(b.yz-.5)*.5*f1+(c.yz-.5)*.75*f2+(e.yz-.5)*.7*f3;
  float steep=1.-n.y;n=normalize(n+vec3(-g.x,0.,-g.y)*uGrit);
  float mottled=a.x*.5+b.x*.3*f1+c.x*.25*f2;
  float up=uSnow>.5?smoothstep(.0,.35,(vH-90.)/900.+(a.x-.5)*.5):smoothstep(.2,.8,vH/uSpanH*.5+.25+(a.x-.5)*1.3);
  vec3 base=mix(uLow,uHigh,up);
  base=mix(base,uSteep,smoothstep(.09,.3,steep+(b.x-.5)*.1*f1+(a.x-.5)*.06));
  base=mix(base,uMark,vMark*(.55+.45*b.x));
  base*=.72+.55*mottled+.35*(e.x-.5)*f3;
  float wet=uLevel>-1e5?smoothstep(uLevel+1.6,uLevel+.1,vH):0.;base*=1.-.5*wet;
  vec3 col=lit(base,n,vP,uGloss*(.4+.6*b.x)+wet*.5);
  if(uGlow>0.)col+=vec3(1.,.22,.02)*uGlow*pow(vMark,3.)*b.x;
  gl_FragColor=vec4(tone(col),1.);
}`

export const ROCK_VERT = /* glsl */ `
uniform float uR,uReach;varying vec3 vP,vN,vL;varying float vK;
void main(){
  vec4 w=instanceMatrix*vec4(position,1.);vec3 o=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
  mat3 m=mat3(instanceMatrix);vec3 q=vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]));
  vN=normalize(m*(normal/q));w=modelMatrix*w;
  // Encogen al borde de su zona, para no aparecer de golpe.
  float s=length(m[0]),reach=s>.5?uReach*8.5:uReach;w.xyz=mix(o,w.xyz,smoothstep(reach,reach*.72,length(o.xz)));
  w.y-=dot(w.xz,w.xz)/(2.*uR);vP=w.xyz;vL=position*s*1.7+o*.0;vK=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9,78.2)))*43758.5);
  gl_Position=projectionMatrix*viewMatrix*w;
}`
export const ROCK_FRAG = /* glsl */ `
precision highp float;varying vec3 vP,vN,vL;varying float vK;
${HAZE}${LIGHT}
uniform vec3 uColor,uLow;uniform float uGloss;
void main(){
  vec3 n=normalize(vN),w=abs(n);w/=w.x+w.y+w.z;float f=smoothstep(40.,3.,length(vP));
  vec4 a=texture2D(uGrain,vL.zy*.45)*w.x+texture2D(uGrain,vL.xz*.45)*w.y+texture2D(uGrain,vL.xy*.45)*w.z;
  vec3 t=normalize(vec3(n.y,-n.x,.001)+.0001),b=cross(n,t);n=normalize(n+(t*(a.y-.5)+b*(a.z-.5))*.9*f);
  // Algo de polvo del suelo encima.
  vec3 c=mix(uColor*(.7+.6*vK),uLow,smoothstep(.55,.95,n.y)*.45)*(.65+.7*a.x);
  gl_FragColor=vec4(tone(lit(c,n,vP,uGloss)),1.);
}`
export const CAST_VERT = /* glsl */ `void main(){gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);}`
export const CAST_FRAG = /* glsl */ `void main(){gl_FragColor=vec4(1.);}`

export const LIQUID_VERT = /* glsl */ `uniform float uR,uLevelY;uniform vec3 uCam;varying vec3 vP;varying vec2 vW;
void main(){vec3 p=vec3(position.x,uLevelY-dot(position.xz,position.xz)/(2.*uR),position.z);vP=p;vW=p.xz+mod(uCam.xz,4096.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`
export const LIQUID_FRAG = /* glsl */ `
precision highp float;varying vec3 vP;varying vec2 vW;${HAZE}${LIGHT}
uniform int uKindL;uniform float uTime;
void main(){
  float d=length(vP);vec3 v=vP/d;
  if(uKindL==2){
    vec4 a=texture2D(uGrain,vW/128.+uTime*.0004),b=texture2D(uGrain,vW/18.-uTime*.0009);
    float crack=pow(1.-abs(a.x*2.-1.),7.)+.45*pow(1.-abs(b.x*2.-1.),12.)*smoothstep(220.,20.,d),pulse=.75+.25*sin(uTime*.35+a.w*18.);
    vec3 c=vec3(.022,.018,.016)*(uBeam*max(uSunL.y,0.)+uAmb)+(vec3(1.,.2,.015)*crack*2.2+vec3(1.,.65,.15)*pow(crack,3.)*2.)*pulse/uExp;
    gl_FragColor=vec4(tone(c),1.);return;
  }
  float w=uKindL==0?1.:.1,fade=1./(1.+d*.012);
  vec2 g=(texture2D(uGrain,vW/16.+uTime*vec2(.012,.02)).yz-.5)*.5+(texture2D(uGrain,vW/64.-uTime*vec2(.009,.004)).yz-.5)*.8+(texture2D(uGrain,vW/4.+uTime*vec2(-.05,.03)).yz-.5)*.25*fade;
  vec3 n=normalize(vec3(-g.x*w*(.25+.75*fade),1.,-g.y*w*(.25+.75*fade)));
  float fr=.02+.98*pow(1.-max(dot(n,-v),0.),5.);vec3 r=reflect(v,n);r.y=abs(r.y);
  vec3 body=uKindL==0?vec3(.006,.03,.045):vec3(.02,.009,.003);
  vec3 c=body*(uBeam*max(uSunL.y,0.)*.6+uAmb)+skyAt(r).rgb*fr;
  c+=uBeam*pow(max(dot(r,uSunL),0.),uKindL==0?420.:900.)*(uAir==4?.0:5.)*fr*3.;
  if(uFog>0.){vec3 q=v;q.y=max(q.y,.015);c=mix(c,skyAt(normalize(q)).rgb,1.-exp(-d*uFog));}
  gl_FragColor=vec4(tone(c),1.);
}`

export const PLUME_VERT = /* glsl */ `uniform vec3 uAt;uniform vec2 uSize;uniform float uR;varying vec2 vQ;varying vec3 vP;
void main(){vec3 side=normalize(vec3(-uAt.z,0.,uAt.x));vQ=position.xy;vec3 p=uAt+side*position.x*uSize.x*.5+vec3(0.,(position.y*.5+.5)*uSize.y,0.);p.y-=dot(uAt.xz,uAt.xz)/(2.*uR);vP=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`
export const PLUME_FRAG = /* glsl */ `precision highp float;varying vec2 vQ;varying vec3 vP;${HAZE}
uniform sampler2D uGrain;uniform float uTime,uAsh,uSeed;uniform vec3 uBeam;
void main(){
  float y=vQ.y*.5+.5,x=vQ.x;float wide=uAsh>.5?.12+.88*sqrt(max(0.,1.-pow(y*1.05-.12,2.)))*smoothstep(0.,.5,y):.035+.8*y;
  if(uAsh<.5)x+=y*(fract(uSeed*7.3)-.5)*.5;
  float q=abs(x)/wide,n=texture2D(uGrain,vec2(x/(wide*1.6)+uSeed,y*.35-uTime*.018)).x*.6+texture2D(uGrain,vec2(x/wide*1.3+uSeed*3.,y*1.1-uTime*.05)).x*.4;
  float a=smoothstep(1.,.1,q)*(.35+1.1*n);
  a*=uAsh>.5?smoothstep(1.,.75,y)*.32*(.4+smoothstep(.35,.95,y)):smoothstep(1.,.05,y)*exp(-y*2.6)*(.25+1.1*texture2D(uGrain,vec2(uSeed+x/wide*.45,y*.12-uTime*.01)).w)+exp(-y*22.)*.35;
  float mu=max(dot(normalize(vP),uSunL),0.),sun=smoothstep(-.12,.0,uSunL.y+y*.12);
  vec3 c=(uAsh>.5?vec3(.55,.6,.75):vec3(.3,.35,.4))*(.18+.35*pow(mu,3.)+2.2*pow(mu,24.))*length(uBeam)*sun;
  gl_FragColor=vec4(tone(c*a),1.);
}`

/** Dentro de un planeta gigante: nubes en capas recorridas paso a paso. */
export const DIVE_FRAG = /* glsl */ `
precision highp float;varying vec3 vRay;
uniform sampler2D uGrain,uRing;uniform vec3 uSunL,uSky,uDeep,uPole;uniform vec4 uDeck[3];uniform vec3 uTint[3];uniform int uCount;
uniform vec3 uAt;uniform float uP,uKm,uTime,uExp,uSunR,uRings,uSteps,uDust;
float noise3(vec3 p){vec2 a=p.xz+vec2(p.y*.37,p.y*.61);float i=floor(p.y),f=fract(p.y);f=f*f*(3.-2.*f);
  return mix(textureLod(uGrain,(p.xz+i*vec2(37.,17.))/64.,0.).x,textureLod(uGrain,(p.xz+(i+1.)*vec2(37.,17.))/64.,0.).x,f);}
/** Densidad de nube en un punto (km) y color de su capa. */
float cloud(vec3 p,bool fine,out vec3 tint){
  float best=0.;tint=vec3(1.);
  for(int i=0;i<3;i++){
    if(i>=uCount)break;
    vec4 k=uDeck[i];float y=(p.y-k.x)/k.y;if(y<-.75||y>1.6)continue;
    vec2 w=p.xz+vec2(uTime*k.z,0.);
    float big=textureLod(uGrain,w/vec2(900.,420.)+float(i)*.31,0.).x,mid=textureLod(uGrain,w/210.+float(i)*.17,0.).x;
    float top=(big*1.5+mid*.7-.62)*1.25,d=smoothstep(top,top-.42,y)*smoothstep(-.75,-.45,y)*smoothstep(k.w-.12,k.w+.2,big*.6+mid*.4);
    if(d>0.){float e=noise3(vec3(w.x*.16,p.y*.42,w.y*.16))*.65;if(fine)e+=noise3(vec3(w.x*.6,p.y*1.4,w.y*.6))*.35;else e+=.17;d=clamp(d*1.45-e*1.05,0.,1.);}
    if(d>best){best=d;tint=uTint[i];}
  }
  return best;
}
float pressure(float y){return uP*exp((uAt.y-y)/max(18.,uDust));}
void main(){
  vec3 v=normalize(vRay),light=vec3(1.,.96,.9),dummy;float mu=dot(v,uSunL),day=smoothstep(-.16,.12,uSunL.y);
  float deepK=1.-exp(-uP*.13);
  vec3 up=mix(uSky*(.12+.6*pow(1.-max(v.y,0.),4.)),uDeep*.9,deepK),down=mix(uSky*.4+uDeep*.6,uDeep*.3,deepK);
  vec3 air=mix(down,up,smoothstep(-.45,.35,v.y))*day*(1.-.55*deepK);
  air+=light*(pow(max(mu,0.),8.)*.1+pow(max(mu,0.),90.)*.4)*day*exp(-uP*.35);
  vec3 col=air*mix(.35,1.,smoothstep(.0,.3,uP));
  col=mix(col*.55,col,exp(-max(v.y,0.)*1.2*exp(-uP*2.)));
  float disc=smoothstep(uSunR*1.3,uSunR*.8,acos(clamp(mu,-1.,1.)))*exp(-uP*1.1);col+=light*disc*14.*day;
  if(uRings>.5&&v.y>.0){float q=dot(v,uPole);if(abs(q)>1e-3){float s=-uPole.y/q;if(s>0.){float r=length(vec3(0.,1.,0.)+v*s),k=(r-1.1757)/(2.4067-1.1757);if(k>0.&&k<1.){vec4 t=textureLod(uRing,vec2(k,.5),0.);col=mix(col,t.rgb*t.rgb*1.1*day+air*.3,t.a*.7*exp(-uP*1.5));}}}}
  float t=.05,T=1.;vec3 sum=vec3(0.);float jit=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
  float dt=.35;t+=dt*jit;
  for(int i=0;i<90;i++){
    if(float(i)>=uSteps||T<.02||t>620.)break;
    vec3 p=uAt+v*t;p.y+=dot(v.xz,v.xz)*t*t/(2.*uKm);vec3 tint;float d=cloud(p,t<160.,tint);
    if(d>.01){
      float pr=pressure(p.y),sh=0.;vec3 q;for(int j=1;j<4;j++){float s=float(j*j)*2.4;sh+=cloud(p+uSunL*s,false,q)*s*.6;}
      float beam=(exp(-sh*.42)+.16*exp(-sh*.07))*exp(-pr*.16/max(uSunL.y,.22)),hg=.6+.8*pow(max(mu,0.),6.);
      vec3 c=tint*tint*(light*beam*hg*1.7+mix(uSky,uDeep,1.-exp(-pr*.2))*(.12+.3*exp(-sh*.12))*exp(-pr*.05))*day;
      float far=1.-exp(-t/(uDust*13.));c=mix(c,air,far);
      float a=1.-exp(-d*dt*.75);sum+=c*a*T;T*=1.-a;
    }
    dt=max(.32,t*.045)*(d>.01?.75:1.15);t+=dt;
  }
  col=col*T+sum+vec3(.0015);
  col*=uExp;col=col*(2.51*col+.03)/(col*(2.43*col+.59)+.14);gl_FragColor=vec4(pow(clamp(col,0.,1.),vec3(.4545)),1.);
}`
