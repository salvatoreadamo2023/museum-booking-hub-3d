// Shader GLSL della sala. Sono stringhe perché Three.js le passa direttamente alla scheda video.

export const VERTICE_SCHERMO = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`

// Proiezione a pavimento: caustiche, cerchi dei posti (libero/scelto/occupato) e onde quando si sceglie un posto.
export const VERTICE_PROIEZIONE = `varying vec2 vP; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xz; gl_Position=projectionMatrix*viewMatrix*w; }`

export const frammentoProiezione = (maxPosti) => `
#define MAXS ${maxPosti}
uniform float uT; uniform vec3 uCol; uniform vec4 uSpots[MAXS]; uniform int uN; uniform vec4 uRip[8]; uniform vec4 uArea; uniform vec3 uHot;
varying vec2 vP;
float caust(vec2 p, float t){ vec2 q=p; float c=0.;
  for (int n=0;n<4;n++){ float fn=float(n)+1.; q+=vec2(sin(q.y*1.3+t*.7*fn), cos(q.x*1.1-t*.6*fn))*.35; c+=abs(sin(q.x*2.)*sin(q.y*2.)); }
  c/=4.; return pow(clamp(1.-c,0.,1.),6.); }
void main(){
  vec2 q=(vP-uArea.xy)/uArea.zw; float area=smoothstep(1.,.75,length(q));
  vec3 col=uCol*caust(vP*.55+vec2(20.),uT*.35)*.4*area + uCol*.05*area;
  vec3 FREE=vec3(.75,.88,1.), SEL=vec3(.18,1.,.6), OCC=vec3(1.,.28,.36);
  for (int i=0;i<MAXS;i++){ if (i>=uN) break; vec4 s=uSpots[i]; vec2 d=vP-s.xy; float r=length(d); if (r>1.2) continue;
    float ang=atan(d.y,d.x); float st=s.z; float hv=s.w;
    if (st<.5){ float ring=smoothstep(.035,0.,abs(r-.42)); float dash=step(.45,fract(ang*3.183+uT*.15)); col+=FREE*(ring*(.45+.5*hv)*mix(.5,1.,dash) + smoothstep(.42,.0,r)*.06*(1.+3.*hv)); }
    else if (st<1.5){ float ring=smoothstep(.04,0.,abs(r-.42)); float outer=smoothstep(.025,0.,abs(r-.55))*step(.5,fract(ang*2.546-uT*.5)); float fill=smoothstep(.45,.0,r)*(.25+.12*sin(uT*3.)); col+=SEL*(ring*1.4+outer*.9+fill); }
    else { float ring=smoothstep(.03,0.,abs(r-.42)); col+=OCC*ring*.55; }
  }
  { float r=length(vP-uHot.xy); float a=atan(vP.y-uHot.y,vP.x-uHot.x);
    float petals=.5+.5*sin(a*7.+uT*.6+r*4.); float disc=smoothstep(uHot.z,uHot.z-.25,r);
    col+=uCol*disc*(.25+.55*caust(vP*1.3,uT*.6))*(.6+.4*petals)+mix(uCol,vec3(1.),.5)*smoothstep(.05,0.,abs(r-uHot.z))*.9; }
  for (int k=0;k<8;k++){ vec4 rp=uRip[k]; float age=uT-rp.z; if (age<0.||age>3.) continue; float r=length(vP-rp.xy); float R=age*3.2;
    float w=smoothstep(.22,0.,abs(r-R))*exp(-age*1.3); float sp=caust(vP*1.4,uT)*smoothstep(R,R-.8,r)*smoothstep(R-1.6,R-.8,r)*exp(-age*1.5);
    col+=(rp.w>.5?vec3(1.,.3,.4):SEL)*(w*1.3+sp*.8); }
  col=clamp(col,0.,6.); if (any(isnan(col))) col=vec3(0.);
  gl_FragColor=vec4(col,1.);
}`

// Schermo sul fondo: tre animazioni diverse, una per tema (cristalli, strati geologici, fondale marino).
// Colori morbidi e movimenti lenti, con un riflesso di vetro e una vignettatura leggera.
export const FRAMMENTO_SCHERMO = `
uniform float uT; uniform int uMode; uniform vec3 uCol; varying vec2 vUv;
vec2 h2(vec2 p){ p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))); return fract(sin(p)*43758.5453); }
float n2(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.-2.*f); return mix(mix(h2(i).x,h2(i+vec2(1,0)).x,u.x),mix(h2(i+vec2(0,1)).x,h2(i+vec2(1,1)).x,u.x),u.y); }
float fbm(vec2 p){ float v=0., a=.5; for (int i=0;i<4;i++){ v+=a*n2(p); p*=2.03; a*=.5; } return v; }
void main(){
  vec2 uv=vUv*vec2(2.6,1.); vec3 c;
  if (uMode==0){ // cristalli: sfaccettature che ruotano piano, bordi sottili e qualche scintilla
    vec2 g=floor(uv*2.4), f=fract(uv*2.4); float md=8., md2=8.; vec2 mc;
    for (int y=-1;y<=1;y++) for (int x=-1;x<=1;x++){ vec2 o=vec2(x,y), p=h2(g+o); p=.5+.4*sin(uT*.25+6.2831*p); float d=length(o+p-f); if (d<md){ md2=md; md=d; mc=g+o; } else if (d<md2) md2=d; }
    float bordo=smoothstep(.035,0.,md2-md); float tono=h2(mc).x;
    vec3 a=mix(vec3(.10,.12,.38),vec3(.30,.45,.95),tono); a=mix(a,vec3(.55,.35,.9),step(.8,tono));
    float luce=.35+.65*smoothstep(1.,.0,md)*(.6+.4*sin(uT*.5+tono*6.));
    c=mix(vec3(.02,.03,.09),a*luce,.9)+vec3(.75,.85,1.)*bordo*.55;
    float sc=pow(max(0.,sin(uT*1.3+tono*40.)),40.)*smoothstep(.15,0.,md); c+=vec3(1.)*sc*.8;
  } else if (uMode==1){ // sezione di roccia: strati morbidi che scorrono lentamente
    float x=uv.x+uT*.025;
    float y=vUv.y+.10*(fbm(vec2(x*.8,1.))-.5)+.025*sin(x*3.);
    float s=y*6.; float b=floor(s); float t=fract(s);
    vec3 pal[6]; pal[0]=vec3(.16,.13,.12); pal[1]=vec3(.38,.25,.17); pal[2]=vec3(.62,.42,.25); pal[3]=vec3(.80,.64,.42); pal[4]=vec3(.48,.50,.47); pal[5]=vec3(.88,.80,.64);
    int i=int(mod(b,6.)); vec3 a=pal[0];
    for (int k=0;k<6;k++) if (k==i) a=pal[k];
    a*=.82+.28*smoothstep(0.,.6,t)*(1.-.4*smoothstep(.75,1.,t));
    a*=.88+.24*fbm(vec2(x*9.,y*30.));
    float linea=smoothstep(.03,0.,t)*.5;
    float fossile=0.; vec2 q=fract(vec2(x*.9,y*1.5))-.5; vec2 id=floor(vec2(x*.9,y*1.5));
    if (h2(id).x>.72){ float r=length(q); float ang=atan(q.y,q.x); fossile=smoothstep(.02,0.,abs(fract(log(r+.001)*2.2-ang/6.2831)-.5)*r)*smoothstep(.22,.18,r); }
    float scan=exp(-pow((vUv.x-fract(uT*.05))*14.,2.));
    c=a*.62+vec3(1.,.95,.85)*(linea*.18+fossile*.3)+uCol*scan*.1;
  } else { // fondale marino: blu profondo, caustiche leggere, raggi dall'alto e bollicine
    vec2 p=uv*2.2; float s=0.; for (int i=0;i<3;i++){ p+=vec2(sin(p.y*1.1+uT*.3),cos(p.x*.9+uT*.25)); s+=.33*sin(p.x+p.y); }
    c=mix(vec3(.0,.04,.12),vec3(.03,.32,.55),pow(vUv.y,1.4))+vec3(.45,.85,1.)*pow(abs(s),8.)*.35*vUv.y;
    float raggi=pow(max(0.,sin(vUv.x*10.+sin(uT*.15)*1.5)),16.)*smoothstep(.2,1.,vUv.y); c+=vec3(.35,.75,1.)*raggi*.2;
    vec2 bq=vec2(uv.x*6.,vUv.y*3.-uT*.12); vec2 bi=floor(bq); vec2 bf=fract(bq)-.5;
    float bolla=step(.82,h2(bi).x)*smoothstep(.06,.03,length(bf-(h2(bi+3.)-.5)*.5)); c+=vec3(.6,.9,1.)*bolla*.45;
  }
  float riflesso=smoothstep(.0,.25,vUv.y-vUv.x*.35+.05)*smoothstep(.5,.25,vUv.y-vUv.x*.35+.05)*.05;
  float vig=smoothstep(0.,.05,vUv.x)*smoothstep(1.,.95,vUv.x)*smoothstep(0.,.07,vUv.y)*smoothstep(1.,.93,vUv.y);
  vig*=.75+.25*(1.-length(vUv-.5));
  gl_FragColor=vec4((c+riflesso)*vig*.9,1.);
}`

// Cono di luce del proiettore: più chiaro dove la superficie è vista di fronte.
export const VERTICE_CONO = `varying float vY; varying vec3 vN; varying vec3 vV; void main(){ vY=uv.y; vN=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`
export const FRAMMENTO_CONO = `uniform vec3 c; varying float vY; varying vec3 vN; varying vec3 vV; void main(){ float f=pow(abs(dot(vN,vV)),2.); float a=(.05+.1*vY)*f; gl_FragColor=vec4(mix(c,vec3(1.),.4)*a,a); }`
