/** Estrellas de un cúmulo: `uRel` es la cámara respecto a su centro, en pársecs. */
export const CLUSTER_VERT = /* glsl */ `
attribute vec3 aCol;attribute float aLum;uniform vec3 uRel;uniform mat3 uToScene;uniform float uPx;uniform float uFade;uniform float uView;uniform float uDense;varying vec3 vC;
void main(){
  vec3 r=position-uRel;float d=max(length(r),1e-5);
  vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*(uToScene*(r/d)),1.);gl_Position=p.xyww;
  float k=clamp(uView/d,.3,14.);
  gl_PointSize=uPx*clamp((1.15+aLum*6.)*pow(k,.42),1.15,20.);
  vC=aCol*(uDense+aLum*2.1)*clamp(pow(k,.6),.35,2.)*uFade*smoothstep(0.,.004*uView,d);
}`
export const CLUSTER_FRAG = /* glsl */ `
precision highp float;varying vec3 vC;
void main(){float r=length(gl_PointCoord-.5)*2.;vec3 c=min(vC,vec3(4.));gl_FragColor=vec4((c*exp(-r*r*4.5)*.75+mix(c,vec3(max(c.r,c.b)),.35)*.6*exp(-r*r*30.))*smoothstep(1.,.72,r),1.);}`
