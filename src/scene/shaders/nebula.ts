/** Nebulosas en volumen: se recorre la línea de visión sumando la luz del gas y restando la que tapa el polvo. */
export const NEB_VERT = /* glsl */ `
varying vec3 vRay;uniform mat3 uToLocal;uniform mat4 uInvProj;
void main(){vec4 v=uInvProj*vec4(position.xy,-1.,1.);vRay=uToLocal*(transpose(mat3(viewMatrix))*(v.xyz/v.w));gl_Position=vec4(position.xy,1.,1.);}`
export const NEB_FRAG = /* glsl */ `
precision highp float;precision highp sampler3D;
uniform sampler3D uVol;uniform sampler3D uFine;uniform vec3 uCam;uniform vec3 uA;uniform vec3 uB;uniform vec3 uC;uniform float uGain;uniform float uDust;uniform float uFade;
varying vec3 vRay;
void main(){
  vec3 d=normalize(vRay),o=uCam,q=1./(d+vec3(equal(d,vec3(0.)))*1e-6),m=(-1.-o)*q,n=(1.-o)*q,lo=min(m,n),hi=max(m,n);
  float a=max(max(lo.x,lo.y),max(lo.z,0.)),b=min(hi.x,min(hi.y,hi.z));
  gl_FragColor=vec4(0.,0.,0.,1.);
  if(b<=a)return;
  // El punto de partida cambia de un píxel a otro para que no se vean los cortes.
  float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),base=3.3/float(STEPS),t=a+j*mix(.02,base*.8,step(.001,a));
  vec3 sum=vec3(0.),T=vec3(1.);
  for(int i=0;i<STEPS;i++){
    vec3 p=o+d*t;
    // El ruido fino retuerce el gas: da hilos y bordes que no caben en el cubo.
    float f1=textureLod(uFine,p*1.7,0.).r-.5,f2=textureLod(uFine,p.yzx*4.3,0.).r-.5;
    vec4 v=textureLod(uVol,(p+vec3(f1*.05+f2*.025,f2*.035-f1*.05,f1*.03+f2*.03))*.5+.5,0.);v*=v;
    // El gas se apaga antes de las caras del cubo: si no, desde dentro se vería la arista.
    vec3 e=abs(p);v.rgb*=smoothstep(1.,.74,max(e.x,max(e.y,e.z)));
    float dense=max(v.r+v.g*.6,v.b);
    // Pasos cortos donde hay materia y cerca de la cámara; largos en el vacío.
    float dt=min(base*mix(1.7,.62+.45*min(t,2.)*(1.-step(.001,a)),smoothstep(.004,.16,dense)),.016+(t-a*step(.001,a))*mix(.22,.35,step(.001,a))+a);
    if(dense>.002){
      float f=.5+(f1+f2)*.5;
      // De cerca se añade detalle más pequeño.
      f=mix(f,textureLod(uFine,p.zxy*11.,0.).r,.4*smoothstep(1.1,.25,t));
      // Desde dentro el gas cercano se separa en jirones, con huecos entre ellos.
      float in1=(1.-step(.001,a))*smoothstep(1.5,.3,t);
      vec3 g=v.rgb*mix(.7+.6*smoothstep(.25,.8,f),.16+1.5*smoothstep(.36,.7,f),in1);g.b=smoothstep(.05,.75,g.b);
      // Lo que rodea a la cámara se aclara: si no, dentro solo se vería un color liso.
      g*=max(step(.001,a),smoothstep(.0,.42,t)*.9+.02);
      float light=.07+.93*v.a;
      vec3 s=g.b*uDust*vec3(.72,1.,1.4)+g.r*.25,k=exp(-s*dt);
      vec3 em=(uA*g.r+uB*g.g+uC*g.b*.9)*light*uGain;
      sum+=T*em*(1.-k)/max(s,vec3(1e-3))*step(1e-3,s)+T*em*dt*(1.-step(1e-3,s));T*=k;
      if(T.g<.015)break;
    }
    t+=dt;if(t>b)break;
  }
  // Lo más brillante se comprime sin perder el color.
  float L=max(sum.r,max(sum.g,sum.b));sum*=(1.-exp(-L))/max(L,1e-4);
  gl_FragColor=vec4(sum*uFade,mix(1.,dot(T,vec3(.3,.5,.2)),uFade));
}`

/** Lleva a la pantalla lo calculado a menor resolución. El canal alfa dice cuánto se ve de lo de detrás. */
export const NEB_COPY_VERT = /* glsl */ `varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,1.,1.);}`
export const NEB_COPY_FRAG = /* glsl */ `precision highp float;uniform sampler2D uMap;varying vec2 vUv;void main(){
  // Media de cuatro muestras vecinas: borra la trama que deja el punto de partida de cada píxel.
  vec2 o=.8/vec2(textureSize(uMap,0));
  gl_FragColor=.25*(texture2D(uMap,vUv+o)+texture2D(uMap,vUv-o)+texture2D(uMap,vUv+vec2(o.x,-o.y))+texture2D(uMap,vUv+vec2(-o.x,o.y)));
}`

/** Estrellas de dentro, apagadas por el polvo que tienen delante. */
export const NEB_STAR_VERT = /* glsl */ `
precision highp sampler3D;
attribute vec3 aCol;attribute float aSize;uniform sampler3D uVol;uniform vec3 uCam;uniform mat3 uToScene;uniform float uPx;uniform float uFade;uniform float uDust;varying vec3 vC;
void main(){
  vec3 r=position-uCam;float d=max(length(r),1e-4);
  vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*(uToScene*(r/d)),1.);gl_Position=p.xyww;
  float tau=0.,run=min(d,2.);
  for(int i=0;i<10;i++){vec3 q=position-r/d*run*(float(i)+.6)/10.;vec3 in3=step(abs(q),vec3(1.));float v=textureLod(uVol,q*.5+.5,0.).b;tau+=v*v*in3.x*in3.y*in3.z;}
  float k=clamp(1.6/d,.25,4.);
  gl_PointSize=uPx*clamp((4.+aSize*9.)*sqrt(k),3.,60.);
  vC=aCol*exp(-tau*run*uDust*.07)*(.7+aSize*1.5)*clamp(k,.4,1.6)*uFade*smoothstep(.0,.03,d);
}`
export const NEB_STAR_FRAG = /* glsl */ `
precision highp float;varying vec3 vC;
void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4((vC*exp(-r*r*5.)*.3+(vC*.6+.4*max(vC.r,vC.b))*exp(-r*r*40.)*5.)*smoothstep(1.,.7,r),1.);}`

/** Desde lejos, una mancha tenue en su sitio. */
export const NEB_FAR_VERT = /* glsl */ `
attribute vec3 aCol;attribute vec2 aInfo;uniform vec3 uCam;uniform mat3 uToScene;uniform float uPx;uniform float uFocal;uniform float uFade;uniform vec2 uSkip;varying vec3 vC;
void main(){
  vec3 r=position-uCam;float d=max(length(r),1e-4),px=aInfo.x/d*uFocal*2.;
  vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*(uToScene*(r/d)),1.);gl_Position=p.xyww;
  gl_PointSize=uPx*clamp(px,2.6,70.);
  vC=aCol*uFade*mix(.55,.3,smoothstep(3.,30.,px))*(abs(aInfo.y-uSkip.x)<.5?1.-uSkip.y:1.)*smoothstep(400.,90.,px);
}`
export const NEB_FAR_FRAG = /* glsl */ `
precision highp float;varying vec3 vC;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC*exp(-r*r*3.2)*smoothstep(1.,.8,r),1.);}`
