/** Dispersión volumétrica radial y destello de lente sutil cuando el Sol está en cuadro. */
import { BlendFunction, Effect, EffectAttribute } from 'postprocessing'
import * as THREE from 'three'

const FRAG = /* glsl */ `
uniform vec2 uSun;uniform float uVis;uniform float uFar;uniform float uShafts;
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float ghost(vec2 uv,vec2 c,float r,float soft){return smoothstep(r,r*soft,length(uv-c));}
void mainImage(const in vec4 inputColor,const in vec2 uv,out vec4 outputColor){
  vec3 col=inputColor.rgb;
  if(uShafts>.001){
    // Rayos crepusculares: los planetas que tapan el Sol recortan la luz.
    vec2 d=(uSun-uv)/float(SAMPLES)*.9;vec2 p=uv+d*hash(uv*917.);float w=1.;vec3 s=vec3(0.);
    for(int i=0;i<SAMPLES;i++){vec3 c=min(texture2D(inputBuffer,clamp(p,0.,1.)).rgb,vec3(4.));float l=max(max(c.r,c.g)-.95,0.);s+=c*l*w;w*=.95;p+=d;}
    vec2 k=(uv-uSun)*vec2(aspect,1.);
    col+=s/float(SAMPLES)*.42*uShafts*exp(-length(k)*2.2);
  }
  if(uVis>.001){
    vec2 a=vec2(aspect,1.);vec2 q=(uv-.5)*a,s=(uSun-.5)*a,k=q-s;float r=length(k);
    float an=atan(k.y,k.x);
    float star=pow(abs(sin(an*3.+.4)),26.)*.05/(r*9.+.35);
    float streak=exp(-abs(k.y)*150.)*exp(-abs(k.x)*2.4)*.16;
    vec3 f=vec3(1.,.86,.66)*star*exp(-r*3.)+vec3(.42,.62,1.)*streak;
    // A distancias reales el disco es subpíxel: se representa como una estrella deslumbrante.
    f+=vec3(1.,.92,.78)*(exp(-r*170.)*7.+exp(-r*34.)*.55)*uFar;
    f+=vec3(.16,.3,.5)*ghost(q,-s*.42,.045,.35)*.055;
    f+=vec3(.45,.26,.12)*ghost(q,-s*.85,.09,.8)*.03;
    f+=vec3(.12,.36,.32)*ghost(q,s*.36,.024,.5)*.06;
    f+=vec3(.26,.18,.42)*(ghost(q,-s*1.25,.15,.93)-ghost(q,-s*1.25,.138,.93))*.05;
    col+=f*uVis;
  }
  outputColor=vec4(col,inputColor.a);
}`

export class SunFlareEffect extends Effect {
  constructor(samples: number) {
    super('SunFlareEffect', FRAG, {
      blendFunction: BlendFunction.NORMAL,
      attributes: EffectAttribute.CONVOLUTION,
      defines: new Map([['SAMPLES', String(samples)]]),
      uniforms: new Map<string, THREE.Uniform>([['uSun', new THREE.Uniform(new THREE.Vector2(0.5, 0.5))], ['uVis', new THREE.Uniform(0)], ['uFar', new THREE.Uniform(0)], ['uShafts', new THREE.Uniform(0)]]),
    })
  }
}
