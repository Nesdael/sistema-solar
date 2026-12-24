/**
 * Órbitas como cintas de grosor constante en píxeles. El borde se suaviza en el propio
 * fragmento, así que no dependen del antialiasing de la calidad elegida.
 */
export const ORBIT_VERT = /* glsl */ `
attribute vec3 aPrev;attribute vec3 aNext;attribute float aT;attribute float aSide;
uniform vec2 uRes;uniform float uHalf;varying float vT;varying vec3 vV;varying float vPx;
void main(){
  vec4 v=modelViewMatrix*vec4(position,1.);vec4 c=projectionMatrix*v;
  vec4 d=projectionMatrix*modelViewMatrix*vec4(aNext-aPrev,0.);
  // Dirección en pantalla de la tangente: también es válida si el vértice queda tras la cámara.
  vec2 s=(d.xy*c.w-c.xy*d.w)*uRes;float l=length(s);
  vec2 n=l>0.?vec2(-s.y,s.x)/l:vec2(0.,1.);
  c.xy+=n*aSide*uHalf*2./uRes*c.w;
  vT=aT;vPx=aSide*uHalf;vV=v.xyz;gl_Position=c;
}`
export const ORBIT_FRAG = /* glsl */ `
precision highp float;uniform vec3 uColor;uniform float uHead;uniform float uOpacity;uniform float uWidth;uniform float uPix;
uniform float uBase;uniform float uPast;uniform float uFuture;uniform float uArrow;uniform float uArrows;uniform float uOpen;uniform float uNearFade;varying float vT;varying vec3 vV;varying float vPx;
void main(){
  // Por píxel: en un tramo largo, los extremos quedan lejos aunque la línea roce la cámara.
  float vD=uNearFade>0.?smoothstep(uNearFade*.12,uNearFade,length(vV)):1.;
  float g=max(length(vec2(dFdx(vT),dFdy(vT))),1e-9);
  float ahead=vT-uHead;float back=-ahead;
  if(uOpen<.5){ahead=fract(ahead);back=fract(back);}
  float px=abs(vPx);float w=uWidth;
  // Las sondas aún no han recorrido lo que tienen delante; un objeto interestelar sí tiene marcado su camino.
  float a=back>=0.?uBase*(.4+.6*pow(1.-min(back,1.),3.)):uOpen>1.5?uBase*.3:0.;
  if(uPast>0.&&back>=0.&&back<uPast){a=max(a,.35+.65*(1.-back/uPast));w+=.4*uPix;}
  if(uFuture>0.&&ahead>=0.&&ahead<uFuture){
    // El paso de los trazos se duplica por tramos para medir siempre unos 10-20 px.
    float L=exp2(ceil(log2(10.*uPix*g)));
    float e=(.27-abs(fract(vT/L)-.5))*L/g;
    a=(.95-.4*ahead/uFuture)*clamp(e+.5,0.,1.);w+=.4*uPix;
  }
  a*=1.-smoothstep(w-.5,w+.5,px);
  if(uArrow>0.&&(uOpen<.5||back>0.)){
    // Puntas de flecha repartidas por la curva; avanzan con el cuerpo.
    float s=(fract(ahead*uArrows)-.5)/uArrows/g/uPix;float h=(5.-s)*.42;
    a=max(a,uArrow*step(-5.,s)*step(s,5.)*clamp((h-px/uPix)*uPix+.5,0.,1.));
  }
  a*=uOpacity*vD;if(a<.002)discard;
  gl_FragColor=vec4(uColor*a,1.);
}`

/** Banda entre la órbita y el plano de la eclíptica: hace visible la inclinación. */
export const INCLINE_VERT = /* glsl */ `
attribute float aT;attribute float aFoot;uniform float uNearFade;varying float vT;varying float vF;varying float vD;varying float vY;
void main(){vT=aT;vF=aFoot;vY=position.y;vec4 v=modelViewMatrix*vec4(position*vec3(1.,1.-aFoot,1.),1.);vD=smoothstep(uNearFade*.12,uNearFade,length(v.xyz));gl_Position=projectionMatrix*v;}`
export const INCLINE_FRAG = /* glsl */ `
precision highp float;uniform vec3 uColor;uniform float uOpacity;varying float vT;varying float vF;varying float vD;varying float vY;
void main(){
  float q=vT*72.;float g=max(length(vec2(dFdx(q),dFdy(q))),1e-6);
  float stem=(1.-smoothstep(.2,1.2,abs(fract(q)-.5)/g))*(1.-smoothstep(.08,.3,g));
  gl_FragColor=vec4(uColor*(.05+.3*stem)*(1.-vF*.45)*(vY<0.?.5:1.)*uOpacity*vD,1.);
}`

/** Eclíptica: disco tenue con radios cada 30° y borde a la distancia de Neptuno. */
export const ECLIPTIC_VERT = /* glsl */ `varying vec2 vQ;void main(){vQ=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
export const ECLIPTIC_FRAG = /* glsl */ `
precision highp float;uniform float uOpacity;varying vec2 vQ;
void main(){
  float r=length(vQ);
  float a=atan(vQ.y,vQ.x)*1.9098593;float d=abs(fract(a+.5)-.5)*r*.5235988;
  vec2 dir=vQ/max(r,1e-6);
  // Píxeles por unidad a lo ancho del radio y a lo largo, para líneas de grosor constante.
  float fr=max(fwidth(r),1e-7);float ft=max(abs(dot(vec2(-dir.y,dir.x),dFdx(vQ)))+abs(dot(vec2(-dir.y,dir.x),dFdy(vQ))),1e-7);
  float v=.010+.075*(1.-smoothstep(.2,1.2,d/ft))*smoothstep(.04,.2,r)+.12*(1.-smoothstep(.2,1.2,abs(r-1.)/fr));
  gl_FragColor=vec4(vec3(.36,.62,.9)*v*step(r,1.+fr)*uOpacity,1.);
}`

/** Perihelio (punto lleno) y afelio (anillo). */
export const APSIS_VERT = /* glsl */ `
attribute vec3 aColor;attribute float aA;attribute float aKind;uniform float uPix;varying vec3 vC;varying float vA;varying float vK;
void main(){vC=aColor;vA=aA;vK=aKind;gl_Position=aA>.003?projectionMatrix*modelViewMatrix*vec4(position,1.):vec4(2.,2.,2.,1.);gl_PointSize=13.*uPix;}`
export const APSIS_FRAG = /* glsl */ `
precision highp float;uniform float uPix;varying vec3 vC;varying float vA;varying float vK;
void main(){float r=length(gl_PointCoord-.5)*13.;float e=.6/uPix;
  float disc=1.-smoothstep(3.4-e,3.4+e,r);float ring=1.-smoothstep(.8-e,.8+e,abs(r-3.9));
  gl_FragColor=vec4(mix(vC,vec3(1.),.35)*(vK<.5?disc:ring)*vA,1.);}`
