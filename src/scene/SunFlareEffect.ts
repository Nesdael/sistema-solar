/** Distorsión térmica junto al limbo, dispersión volumétrica radial y destello de lente. */
import { BlendFunction, Effect, EffectAttribute } from 'postprocessing'
import * as THREE from 'three'

const FRAG = /* glsl */ `
uniform vec2 uSun;uniform float uVis;uniform float uFar;uniform float uTight;uniform float uShafts;uniform float uRad;uniform float uHeat;uniform float uClock;uniform float uWarp;
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float ghost(vec2 uv,vec2 c,float r,float soft){return smoothstep(r,r*soft,length(uv-c));}
float vnoise(vec2 p){vec2 i=floor(p),f=p-i;f*=f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y)-.5;}
void mainImage(const in vec4 inputColor,const in vec2 uv,out vec4 outputColor){
  vec3 col=inputColor.rgb;
  if(uWarp>.004){
    // En pleno viaje la imagen se curva hacia fuera y los bordes separan los colores.
    vec2 c=uv-.5;vec2 o=c*dot(c,c)*uWarp*.34;
    col=vec3(texture2D(inputBuffer,uv-o*1.12).r,texture2D(inputBuffer,uv-o).g,texture2D(inputBuffer,uv-o*.88).b);
  }
  if(uHeat>.001){
    // Aire no hay: imita la convección del plasma, más intensa justo sobre el limbo.
    vec2 k=(uv-uSun)*vec2(aspect,1.)/uRad;float r=length(k);
    float band=r<1.?mix(.12,1.,smoothstep(.85,1.,r)):exp(-(r-1.)*4.5);
    if(band>.02){
      vec2 q=k*19.-k/max(r,.01)*uClock*1.3;
      vec2 o=vec2(vnoise(q)+.5*vnoise(q*2.3+7.),vnoise(q+31.)+.5*vnoise(q*2.3+53.));
      col=texture2D(inputBuffer,clamp(uv+o*uRad*.009*band*uHeat/vec2(aspect,1.),0.,1.)).rgb;
    }
  }
  if(uShafts>.001){
    // Rayos crepusculares: los planetas que tapan el Sol recortan la luz.
    vec2 d=(uSun-uv)/float(SAMPLES)*.9;vec2 p=uv+d*hash(uv*917.);float w=1.;vec3 s=vec3(0.);
    for(int i=0;i<SAMPLES;i++){vec3 c=min(texture2D(inputBuffer,clamp(p,0.,1.)).rgb,vec3(4.));float l=max(max(c.r,c.g)-.95,0.)*step(length((p-uSun)*vec2(aspect,1.)),uRad*1.04);s+=c*l*w;w*=.95;p+=d;}
    vec2 k=(uv-uSun)*vec2(aspect,1.);
    col+=s/float(SAMPLES)*.42*uShafts*exp(-length(k)*clamp(.42/uRad,2.4,10.));
  }
  if(uVis>.001){
    vec2 a=vec2(aspect,1.);vec2 q=(uv-.5)*a,s=(uSun-.5)*a,k=q-s;float r=length(k);
    float an=atan(k.y,k.x);
    float star=pow(abs(sin(an*3.+.4)),26.)*.05/(r*9.+.35)*(1.-.75*uTight);
    float streak=exp(-abs(k.y)*190.)*exp(-abs(k.x)*10.)*.09;
    vec3 f=vec3(1.,.86,.66)*star*exp(-r*7.)+vec3(.42,.62,1.)*streak;
    // A distancias reales el disco es subpíxel: se representa como una estrella deslumbrante.
    f+=vec3(1.,.92,.78)*(exp(-r*170.*(1.+uTight))*7.+exp(-r*34.*(1.+3.*uTight))*.55)*uFar;
    // Con el Sol centrado los reflejos caerían sobre él y sus planetas.
    float off=smoothstep(.12,.4,length(s));
    f+=off*vec3(.16,.3,.5)*ghost(q,-s*.42,.045,.35)*.055;
    f+=off*vec3(.45,.26,.12)*ghost(q,-s*.85,.09,.8)*.03;
    f+=off*vec3(.12,.36,.32)*ghost(q,s*.36,.024,.5)*.06;
    f+=off*vec3(.26,.18,.42)*(ghost(q,-s*1.25,.15,.93)-ghost(q,-s*1.25,.138,.93))*.05;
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
      uniforms: new Map<string, THREE.Uniform>([['uSun', new THREE.Uniform(new THREE.Vector2(0.5, 0.5))], ['uVis', new THREE.Uniform(0)], ['uWarp', new THREE.Uniform(0)], ['uFar', new THREE.Uniform(0)], ['uTight', new THREE.Uniform(0)], ['uShafts', new THREE.Uniform(0)], ['uRad', new THREE.Uniform(0.05)], ['uHeat', new THREE.Uniform(0)], ['uClock', new THREE.Uniform(0)]]),
    })
  }
}
