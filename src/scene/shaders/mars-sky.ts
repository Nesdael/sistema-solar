/**
 * El cielo de Marte visto desde el suelo. El polvo dispersa toda la luz hacia delante, y la azul en un
 * cono más estrecho: por eso el cielo es ocre y el resplandor junto al Sol, azul. El terreno es inventado.
 */
export const MARS_SKY_VERT = /* glsl */ `
uniform mat4 uInvProj;uniform mat3 uToLocal;varying vec3 vRay;
void main(){
  // Con el plano próximo: el lejano está a distancias de galaxia y en 32 bits su división da infinito.
  vec4 p=uInvProj*vec4(position.xy,-1.,1.);
  vRay=uToLocal*(p.xyz/p.w);
  // En el plano más próximo: tapa lo demás, salvo las estrellas, que ya están dibujadas.
  gl_Position=vec4(position.xy,-1.,1.);
}`

export const MARS_SKY_FRAG = /* glsl */ `
precision highp float;
/** Ejes locales: x este, y cenit, z sur. */
uniform vec3 uSunL;uniform float uSunR;uniform float uPixel;uniform float uTau;uniform vec2 uSite;
/** Tierra, Fobos y Deimos: dirección y radio aparente. */
uniform vec4 uPts[3];
varying vec3 vRay;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vnoise(vec2 p){vec2 i=floor(p),f=p-i;f*=f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vnoise(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
/** Ruido de gradiente: sin las líneas de la cuadrícula que la luz rasante delata en el otro. */
vec2 grad(vec2 i){float a=6.2831853*hash(i);return vec2(cos(a),sin(a));}
float gnoise(vec2 p){vec2 i=floor(p),f=p-i,u=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(dot(grad(i),f),dot(grad(i+vec2(1.,0.)),f-vec2(1.,0.)),u.x),mix(dot(grad(i+vec2(0.,1.)),f-vec2(0.,1.)),dot(grad(i+1.),f-1.),u.x),u.y);}
/** Masas de aire atravesadas, con la curvatura del planeta. */
float air(float s){s=max(s,0.);return 1./(s+.03*exp(-s*12.)+.012);}
vec3 hg(float mu,vec3 g){vec3 g2=g*g;return (1.-g2)/pow(1.+g2-2.*g*mu,vec3(1.5));}

vec3 skyLight(vec3 v){
  float up=max(v.y,0.),mu=dot(v,uSunL),ms=air(uSunL.y);
  float fill=1.-exp(-uTau*air(up)*.55);
  // Bajo el horizonte, el Sol aún alumbra el polvo más alto: el crepúsculo dura más que en la Tierra.
  float tw=exp(min(uSunL.y,0.)*24.);
  vec3 through=exp(-uTau*vec3(.055,.08,.11)*ms);
  vec3 wide=vec3(.62,.40,.235)*(.5+.22*mu+.16*mu*mu);
  vec3 near=hg(mu,vec3(.62,.72,.83))*vec3(.017,.0165,.018);
  // Lejos del Sol, el ocaso apaga el cielo.
  float dim=mix(mix(.12,1.,smoothstep(-.6,1.,mu)),1.,smoothstep(0.,.35,uSunL.y));
  vec3 c=(wide*dim*mix(.4,1.,smoothstep(-.02,.4,uSunL.y))+near)*fill*through*tw;
  return c*mix(2.1,1.,smoothstep(-.05,.4,uSunL.y))+vec3(.0042,.0034,.0032)*(.4+fill);
}

const float CELL=2.4;
/** Piedra de cada casilla: centro y radio. */
vec4 rock(vec2 id){
  float k=hash(id+uSite);float r=k>.55?.05+.34*pow(hash(id*1.7+3.),5.):0.;
  vec2 c=(id+.25+.5*vec2(hash(id+11.),hash(id+23.)))*CELL;
  return vec4(c.x,r*.25,c.y,r);
}
/** Primera piedra en el camino de un rayo que va pegado al suelo. */
float rocks(vec3 o,vec3 d,float t0,int steps,out vec4 found){
  found=vec4(0.);
  vec2 dd=max(abs(d.xz),1e-5);dd=CELL/dd;
  vec2 p=(o+d*t0).xz/CELL,id=floor(p),st=sign(d.xz);
  vec2 side=((id-p)*st+st*.5+.5)*dd;float best=1e9;
  for(int i=0;i<24;i++){
    if(i>=steps)break;
    vec4 k=rock(id);
    if(k.w>0.){
      vec3 q=(o-k.xyz)*vec3(1.,1.35,1.);vec3 e=d*vec3(1.,1.35,1.);
      float a=dot(e,e),b=dot(q,e),c=dot(q,q)-k.w*k.w,h=b*b-a*c;
      if(h>0.){float t=(-b-sqrt(h))/a;if(t>t0*.5&&t<best){best=t;found=k;}}
    }
    if(best<1e8)break;
    if(side.x<side.y){side.x+=dd.x;id.x+=st.x;}else{side.y+=dd.y;id.y+=st.y;}
  }
  return best;
}
float bumps(vec2 p,float t){
  float s=gnoise(p*.17)*.75+gnoise(p*.43+9.)*.3;
  s+=gnoise(p*1.7)*.07*smoothstep(70.,12.,t);
  s+=sin(dot(p,vec2(.8,.6))*7.+gnoise(p*.5)*9.)*.014*smoothstep(16.,4.,t);
  return s+gnoise(p*8.)*.022*smoothstep(18.,3.,t);
}

void main(){
  vec3 v=normalize(vRay);
  vec3 sky=skyLight(v);
  float a=1.-exp(-uTau*air(v.y)*.5);
  a=max(a,smoothstep(.0,.07,dot(sky,vec3(.33))));
  vec3 col=sky;
  float ext=exp(-uTau*air(v.y)*.35);
  // Disco del Sol, a su tamaño real en el cielo de Marte.
  float ang=acos(clamp(dot(v,uSunL),-1.,1.));
  float disc=smoothstep(uSunR+uPixel*.7,uSunR-uPixel*.7,ang);
  col+=disc*mix(vec3(.75,.88,1.),vec3(1.,.97,.93),smoothstep(0.,.3,uSunL.y))*ext*26.;
  if(disc>.01)a=1.;
  // La Tierra como lucero y las dos lunas.
  for(int i=0;i<3;i++){
    if(uPts[i].y<-.02)continue;
    float r=uPts[i].w,q=acos(clamp(dot(v,uPts[i].xyz),-1.,1.));
    float dot0=i==0?exp(-pow(q/(uPixel*1.1),2.))*3.:smoothstep(r+uPixel,r-uPixel*.5,q)*min(1.,r*r/(uPixel*uPixel*.6))*1.1;
    col+=dot0*(i==0?vec3(.72,.86,1.):vec3(.95,.86,.76))*ext*(1.-smoothstep(.12,.5,dot(sky,vec3(.33))));
  }

  // Horizonte: cuatro líneas de cerros cada vez más cercanas.
  vec2 az=normalize(v.xz+1e-6);
  vec3 haze=skyLight(normalize(vec3(v.x,.03,v.z)));
  vec3 amb=skyLight(vec3(0.,1.,0.))*1.5+skyLight(normalize(vec3(-uSunL.x,.4,-uSunL.z)))*.6;
  // De noche, la luz justa de las estrellas para distinguir el suelo.
  amb+=vec3(.034,.033,.04)*smoothstep(.0,-.16,uSunL.y);
  vec3 beam=exp(-uTau*vec3(.2,.27,.36)*air(uSunL.y))*vec3(1.5,1.42,1.3)*smoothstep(-.012,.03,uSunL.y);
  // A mediodía la cámara cierra el diafragma.
  beam*=mix(1.,.62,smoothstep(.1,.7,uSunL.y));
  vec3 soil=vec3(.55,.30,.17);
  bool land=false;
  for(int i=0;i<4;i++){
    float k=float(i),f=3.+k*4.5;
    float e=mix(.075,.004,k/3.)*(.15+1.7*pow(fbm(az*f+uSite+k*17.),1.6))-.002;
    float edge=smoothstep(e+uPixel,e-uPixel,v.y);
    if(edge<=0.)continue;
    // Laderas: el ruido a dos lados da una pendiente aparente.
    vec2 q=vec2(atan(az.y,az.x)*f*7.,v.y*140.);
    float s=vnoise(q+k*9.)-vnoise(q+vec2(.8*sign(uSunL.x*-az.y+uSunL.z*az.x),.5)+k*9.);
    vec3 c=soil*(.86+.3*fbm(q*.5))*(beam*clamp(.35+s*1.1,0.,1.2)*.5+amb*.75);
    c=mix(c,haze,mix(.82,.22,k/3.));
    col=mix(col,c,edge);a=max(a,edge);land=true;
  }

  // Suelo plano con arena, ondas y piedras; los ojos, a 1,7 m.
  vec3 o=vec3(0.,1.7,0.);
  if(v.y<-.0015){
    float t=o.y/-v.y;vec3 p=o+v*t;vec2 xz=p.xz+uSite*50.;
    float far=1.-exp(-t/1500.);
    float eps=max(.03,t*.004),h=bumps(xz,t);
    vec3 n=normalize(vec3(h-bumps(xz+vec2(eps,0.),t),eps*1.6,h-bumps(xz+vec2(0.,eps),t)));
    vec3 base=soil*(.72+.5*fbm(xz*.05)+.16*vnoise(xz*11.)*smoothstep(20.,2.,t));
    base=mix(base,vec3(.24,.14,.10),smoothstep(.55,.72,fbm(xz*.035+20.))*.5);
    vec4 r;float tr=rocks(o,v,max(.2,(o.y-.42)/-v.y),22,r);
    if(tr<t+.05){p=o+v*tr;n=normalize((p-r.xyz)*vec3(1.,1.7,1.)+.22*(vec3(vnoise(p.xz*19.),vnoise(p.xy*19.),vnoise(p.zy*19.))-.5));base=mix(vec3(.23,.135,.095),soil*.9,.35*vnoise(p.xz*9.)+smoothstep(.5,1.,n.y)*.3);t=tr;}
    float shade=1.;
    if(uSunL.y>0.&&t<90.){vec4 q;vec3 g=p+n*.012;if(rocks(g,uSunL,.03,12,q)<1e8)shade=mix(.12,1.,smoothstep(40.,90.,t));}
    float nl=max(dot(n,uSunL),0.);
    vec3 c=base*(beam*(nl*.9+.12*smoothstep(-.1,.3,dot(n,uSunL)))*shade*1.25+amb*(.95+.5*n.y));
    c=mix(c,haze,far*.85);
    float edge=smoothstep(-.0015,-.0015-uPixel*1.5,v.y);
    col=mix(col,c,edge);a=1.;
  }
  gl_FragColor=vec4(col,clamp(a,0.,1.));
}`
