// Programas de la tarjeta gráfica: paleta de la cinta, esfera de la foto, figuras incandescentes, camino y acabado VHS
export const comun = /* glsl */`
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float ruido(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float brillo(vec3 c){ return dot(c,vec3(.30,.59,.11)); }
vec3 gris(float l){ l=smoothstep(.02,.92,l); return mix(vec3(.045,.043,.055),vec3(1.,1.,.995),l*l*.35+l*.65); }
vec3 rojo(float l){
  vec3 c=mix(vec3(.045,.03,.04),vec3(.34,.035,.02),smoothstep(.0,.2,l));
  c=mix(c,vec3(.80,.13,.08),smoothstep(.16,.42,l)); c=mix(c,vec3(1.,.42,.34),smoothstep(.42,.64,l));
  c=mix(c,vec3(1.,.80,.82),smoothstep(.62,.8,l)); return mix(c,vec3(.95,.98,1.),smoothstep(.8,.96,l)); }
vec3 tono(float l,float t){ return mix(gris(l),rojo(l),t); }`

export const esferaV = /* glsl */`
uniform sampler2D uHondo; uniform float uT,uForma; varying vec2 vUv;
void main(){ vUv=uv; vec3 d=position; float h=texture2D(uHondo,uv).r;
  float R=mix(9.5,7.2,h)+.10*sin(uT*.7+uv.x*40.)*h;
  float baja=max(-d.y,.0001); float piso=1.6/baja; R=min(R,mix(R,piso,smoothstep(.12,.3,baja)));
  R*=mix(1.6,1.,uForma);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(d*R,1.); }`
// La foto como copia de papel: plana, entera, con borde. Gris o rojo como en la cinta; recupera su color al descolgar.
export const laminaV = /* glsl */`
varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`
export const laminaF = /* glsl */`
uniform sampler2D uImg; uniform float uT,uForma,uN,uTonoBase,uVoz,uVozI,uI,uAsp,uColor,uRojo,uEpoca; uniform vec3 uTinte; varying vec2 vUv; ${comun}
void main(){
  // el borde de la copia cambia con la época
  float ep=uEpoca; float ancho=ep<.5?.075:ep<1.5?.036:ep<2.5?.048:ep<3.5?.03:.008;
  vec2 b=vec2(ancho/uAsp,ancho); float fila=floor(vUv.y*240.); float banda=smoothstep(.05,0.,abs(vUv.y-fract(uT*.07)*1.3+.15));
  vec2 q=(vUv-b)/(1.-2.*b); q.x+=(hash(vec2(fila,floor(uT*9.)))-.5)*(.0016+.008*banda)/uAsp;
  float dentro=step(0.,q.x)*step(q.x,1.)*step(0.,q.y)*step(q.y,1.);
  vec2 m=(q-.5)*vec2(uAsp,1.); vec2 medio=vec2(uAsp,1.)*.5;
  float afuera=0.;
  if(ep>1.5&&ep<2.5){ vec2 e=abs(m)-medio+.07; dentro*=step(length(max(e,0.)),.07); }                 // setenta: puntas redondeadas
  if(ep>.5&&ep<1.5){ vec2 e=vUv*vec2(uAsp,1.)*46.; float diente=.5+.5*sin(e.x*3.14159)*sin(e.y*3.14159); vec2 o=min(vUv,1.-vUv)*vec2(uAsp,1.); afuera=step(min(o.x,o.y),diente*.012); } // cincuenta: borde dentado
  if(afuera>.5) discard;
  float tn=uRojo;
  vec3 f=texture2D(uImg,clamp(q,0.,1.)).rgb; float contraste=ep<.5?.82:ep<1.5?1.35:ep<2.5?.95:ep<3.5?1.12:1.22; float l=clamp((brillo(f)-.5)*contraste+.5,0.,1.)*.82;
  if(ep<.5){ l=l*.86+.07; l+=(hash(floor(vUv*420.)+floor(uT*12.))-.5)*.14; l*=1.-.8*smoothstep(.34,.52,length((q-.5)*vec2(1.,1.06))); l+=step(.9985,hash(vec2(floor(q.x*500.),floor(uT*7.))))*.35; }  // antiguas: veladas y ovaladas
  if(ep>1.5&&ep<2.5) l=l*.9+.05;
  float mia=(uVozI<-.5)?0.:(1.-step(.5,abs(uI-uVozI)))*uVoz;
  vec3 col=mix(tono(l,tn),f*.96,max(mia*.95,uColor*.9));
  col*=1.-.28*(uVozI<-.5?0.:uVoz*(1.-mia/max(uVoz,.001)));
  col*=mix(uTinte,vec3(1.),max(tn,mia));
  col*=1.-.07*step(.5,fract(vUv.y*220.));
  vec3 papel=vec3(.80,.77,.70);
  if(ep<.5){ float r1=min(min(vUv.x*uAsp,(1.-vUv.x)*uAsp),min(vUv.y,1.-vUv.y)); papel=vec3(.13,.09,.06)*(1.+.9*smoothstep(.5,1.,sin(r1*330.)))+vec3(.3,.22,.1)*step(abs(r1-.062),.004); }  // marco de madera
  else if(ep>1.5&&ep<2.5) papel=vec3(.86,.78,.56);
  else if(ep>3.5) papel=vec3(.04);
  col=mix(papel+.2*hash(vec2(fila,floor(uT*9.)+7.))*banda,col,dentro);
  float llega=step(uForma*1.3,hash(floor(vUv*vec2(160.*uAsp,160.)))*.5+ruido(vUv*vec2(9.,5.))*.5+.02);
  col=mix(col,vec3(hash(vUv*700.+uT)*.5),llega*(1.-step(.999,uForma)));
  gl_FragColor=vec4(col,mix(tn,tn*.5,mia)); }`
export const esferaF = /* glsl */`
uniform sampler2D uFoto,uMasc; uniform float uT,uForma,uN,uTonoBase,uVoz,uVozI,uFx; varying vec2 vUv; ${comun}
void main(){
  vec2 uv=vUv; float c=texture2D(uMasc,uv).r;
  float fila=floor(uv.y*420.); float t=floor(uT*12.);
  float tir=(ruido(vec2(fila*.07,uT*.6))-.5)*.05+(hash(vec2(fila,t))-.5)*.006*uFx;
  uv.x+=tir*(1.-c)*(1.-c);
  float z=fract(vUv.x-.5+.5/uN)*uN; float k=floor(z); float tn=uN<1.5?uTonoBase:mod(k+uTonoBase,2.);
  vec3 f=texture2D(uFoto,uv,(1.-c)*3.2).rgb; float l=brillo(f);
  l=clamp((l-.5)*1.22+.5,0.,1.); 
  float respira=.03*sin(uT*.9+vUv.x*30.+vUv.y*11.); l+=respira*l*c;
  vec2 g=vec2(vUv.x*2200.,vUv.y*900.); float nv=hash(floor(vec2(g.x*.28,g.y))+t*7.1);
  float olvido=1.-c; l=mix(l,l*.62+.02,olvido);
  l+=olvido*(pow(nv,7.)*.75*(.25+l)+(nv-.5)*.10)*mix(.5,1.,uFx);
  float llega=smoothstep(uForma*1.25-.25,uForma*1.25,hash(floor(vec2(g.x*.035+hash(vec2(floor(g.y),1.))*9.,g.y)))*.45+ruido(vUv*vec2(24.,9.))*.55);
  l=mix(l,hash(floor(g*vec2(.5,1.))+t)*.62,llega*(1.-step(.999,uForma)));
  vec3 col=tono(l,tn);
  float mia=(uVozI<-.5)?0.:(1.-step(.5,abs(k-uVozI)))*uVoz; col=mix(col,mix(f*1.12,col,.22),mia*c*.9); 
  col*=1.-.35*(uVozI<-.5?0.:uVoz*(1.-mia/max(uVoz,.001)));
  gl_FragColor=vec4(col,mix(tn,tn*.5,mia)); }`

export const figuraV = /* glsl */`
#ifdef CORRE
uniform float uDist,uLargo;
#endif
varying vec3 vN,vP;
void main(){ vec4 p=vec4(position,1.); vec3 n=normal;
#ifdef USE_INSTANCING
  p=instanceMatrix*p; n=mat3(instanceMatrix)*n;
#endif
#ifdef CORRE
  float z0=instanceMatrix[3].z; float z=mod(z0+uDist,uLargo)-uLargo*.86; p.z+=z-z0;
#endif
  vec4 w=modelMatrix*p; vP=w.xyz; vN=normalize(mat3(modelMatrix)*n); gl_Position=projectionMatrix*viewMatrix*w; }`
export const figuraF = /* glsl */`
uniform float uCalor,uTono,uTonoForz,uEncendido,uBrillo,uLejos; uniform vec3 uLuz; varying vec3 vN,vP; ${comun}
void main(){ vec3 v=normalize(cameraPosition-vP),n=normalize(vN); if(dot(n,v)<0.)n=-n;
  float dif=max(dot(n,normalize(uLuz)),0.); float borde=pow(1.-max(dot(n,v),0.),2.6); vec3 h=normalize(normalize(uLuz)+v);
  float esp=pow(max(dot(n,h),0.),46.)+.55*pow(max(dot(n,normalize(vec3(-.7,.5,.2)+v)),0.),22.);
  float l=uCalor*(.42+.62*dif)+borde*(.16+.22*uCalor)+esp*uBrillo; l=mix(l,.72+.4*dif,uEncendido);
  l*=1.-uLejos*smoothstep(12.,70.,length(cameraPosition-vP));
  float t=uTonoForz>-.5?uTonoForz:uTono; gl_FragColor=vec4(tono(clamp(l,0.,1.),t),t); }`

export const caminoV = /* glsl */`varying vec3 vP; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`
export const caminoF = /* glsl */`
uniform float uDist,uAsfalto,uTonoForz,uCielo,uT; varying vec3 vP; ${comun}
void main(){ float x=vP.x,z=vP.z-uDist; float d=length(vP.xz);
  float tierra=.20+.16*ruido(vec2(x*1.3,z*.5))+.12*ruido(vec2(x*7.,z*2.5));
  float huella=exp(-pow((abs(x)-.75)*3.2,2.)); float pasto=smoothstep(1.7,2.6,abs(x)+.6*ruido(vec2(z*.6,1.)));
  float a=mix(tierra+.26*huella,.09+.22*hash(floor(vec2(x*30.,z*9.)))*ruido(vec2(x*3.,z*.8)),pasto);
  float via=.17+.05*ruido(vec2(x*9.,z*1.2)); float an=.004*d;
  via+=.9*(1.-smoothstep(.05,.075+an,abs(abs(x-2.1)-.13))); via+=.85*(1.-smoothstep(.06,.09+an,abs(x+1.75)))*step(.45,fract(z*.09)); via+=.85*(1.-smoothstep(.06,.09+an,abs(x-5.95)));
  float bor=smoothstep(6.3,6.8,abs(x-2.1)); via=mix(via,.07+.16*ruido(vec2(x*5.,z*.8)),bor);
  float l=mix(a,via,uAsfalto);
  float faro=exp(-pow(x/(2.6+max(-vP.z,0.)*.22),2.))*smoothstep(1.,-7.,vP.z)*exp(vP.z*.022);
  l*=mix(.30+.5*uCielo,1.,0.)+mix(2.1,5.2,uAsfalto)*faro; l=mix(l,uCielo,smoothstep(28.,150.,d));
  float t=max(uTonoForz,0.); gl_FragColor=vec4(tono(clamp(l,0.,1.),t),t); }`
export const cieloF = /* glsl */`
uniform float uCielo,uTonoForz,uFin,uT; varying vec3 vP; ${comun}
void main(){ vec3 d=normalize(vP-cameraPosition); float t=max(uTonoForz,0.);
  float l=uCielo*(.92+.25*ruido(d.xy*vec2(3.,14.)+uT*.05)); l+=.05*exp(-abs(d.y)*14.);
  float r=length(vec2(d.x,d.y-.07)); if(d.z<0.) l+=smoothstep(.02+uFin*1.3,uFin*.9,r)*step(.001,uFin)*1.4;
  float g=step(.9985,hash(floor(d.xy*vec2(260.,420.)))); l+=g*.6*step(.02,d.y)*(1.-smoothstep(.1,.3,uCielo));
  gl_FragColor=vec4(tono(clamp(l,0.,1.),t),t); }`

export const motasV = /* glsl */`
attribute vec3 semilla; uniform sampler2D uFoto,uMasc; uniform float uT,uForma,uPx,uN,uTonoBase; varying float vL,vT;
void main(){ vec3 d=normalize(position); vec2 u=vec2(.5+atan(d.x,-d.z)/6.2831853,.5+asin(clamp(d.y,-1.,1.))/3.14159265);
  float c=texture2D(uMasc,u).r; vec3 f=textureLod(uFoto,u,5.).rgb; float l=dot(f,vec3(.3,.59,.11));
  float k=floor(fract(u.x-.5+.5/uN)*uN); vT=uN<1.5?uTonoBase:mod(k+uTonoBase,2.);
  float r=mix(2.6,6.,semilla.x); r=min(r,d.y<-.15?1.5/-d.y:9.);
  vec3 p=d*r; p+=vec3(sin(uT*.21+semilla.y*40.),sin(uT*.17+semilla.z*50.)*.6,cos(uT*.19+semilla.x*60.))*(.22+(1.-uForma)*2.4*semilla.y);
  float tit=pow(.5+.5*sin(uT*(1.+semilla.z*3.)+semilla.y*90.),5.);
  vL=(.10+.9*l)*tit*mix(1.,.16,c)+(1.-uForma)*.35*semilla.z;
  vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=uPx*(.5+semilla.y*1.5)*(.35+vL)*7./-m.z; }`
export const motasF = /* glsl */`varying float vL,vT; void main(){ vec2 p=gl_PointCoord-.5; float a=exp(-dot(p,p)*90.)+.65*exp(-abs(p.y)*70.)*exp(-abs(p.x)*9.)*smoothstep(.5,.3,abs(p.x)); a*=vL; gl_FragColor=vec4(mix(vec3(1.),vec3(1.,.62,.55),vT)*a,0.); }`

export const plano = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`
export const estelaF = `uniform sampler2D uA,uB; uniform float uK; varying vec2 vUv; void main(){ vec4 a=texture2D(uA,vUv),b=texture2D(uB,vUv+vec2(.0015,0.)); gl_FragColor=vec4(max(a.rgb,b.rgb*uK),mix(a.a,b.a,uK*.4)); }`
export const cubo360F = `uniform samplerCube uCubo; uniform float uGiro; varying vec2 vUv; void main(){ float a=(vUv.x-.5)*6.2831853+uGiro,l=(vUv.y-.5)*3.14159265; gl_FragColor=textureCube(uCubo,vec3(sin(a)*cos(l),sin(l),-cos(a)*cos(l))); }`
export const borronF = /* glsl */`
uniform sampler2D uA; uniform vec2 uD; uniform float uUmbral; uniform vec2 uCorte; varying vec2 vUv;
vec4 m(vec2 u){ if(uCorte.x>.5) u.x=vUv.x<.5?min(u.x,.496):max(u.x,.504); if(uCorte.y>.5) u.y=vUv.y<.5?min(u.y,.496):max(u.y,.504); vec4 c=texture2D(uA,u); if(uUmbral>0.){ float l=dot(c.rgb,vec3(.3,.59,.11)); c.rgb=vec3(smoothstep(uUmbral,1.,l)); c.a*=c.r; } return c; }
void main(){ vec4 s=m(vUv)*.2; for(int i=1;i<=5;i++){ float f=float(i); float w=.2*exp(-f*f*.09); s+=(m(vUv+uD*f)+m(vUv-uD*f))*w*.72; } gl_FragColor=s*.62; }`
// Televisor de tubo, último paso: curvatura, líneas, color corrido, borde oscuro y brillo suave (en ese orden)
export const crtF = /* glsl */`
uniform sampler2D uA,uH; uniform vec2 uCurva; uniform float uT; varying vec2 vUv;
void main(){
  vec2 c=vUv*2.-1.; c*=1.+uCurva*(c.yx*c.yx); vec2 u=c*.5+.5;                      // 1. barril
  if(u.x<0.||u.x>1.||u.y<0.||u.y>1.){ gl_FragColor=vec4(0.,0.,0.,1.); return; }
  float linea=1.-.2*(.5+.5*cos(gl_FragCoord.y*2.0944));                             // 2. líneas (cada 3 píxeles)
  vec2 d=(u-.5)*.0032;                                                              // 3. color corrido
  vec3 col=vec3(texture2D(uA,u+d).r,texture2D(uA,u).g,texture2D(uA,u-d).b)*linea;
  col*=mix(1.,pow(clamp(16.*u.x*u.y*(1.-u.x)*(1.-u.y),0.,1.),.22),.75);             // 4. viñeta
  col+=texture2D(uH,u).r*vec3(.10,.09,.09);                                         // 5. brillo
  gl_FragColor=vec4(col*1.07+.006*sin(uT*37.),1.); }`
export const cintaF = /* glsl */`
uniform sampler2D uA,uH1,uH2; uniform float uT,uNieve,uBlanco,uBarrido,uFx,uVin; uniform vec2 uRes,uCorte; uniform vec3 uReg; uniform float uRegK; uniform vec4 uClima; uniform vec2 uCl2; uniform float uAgua; varying vec2 vUv; ${comun}
vec3 lee(vec2 u){ if(uCorte.x>.5) u.x=vUv.x<.5?min(u.x,.499):max(u.x,.501); return texture2D(uA,u).rgb; }
void main(){ vec2 u=vUv; float t=floor(uT*mix(8.,18.,uFx)); vec2 px=vec2(u.x*uRes.x/uRes.y,u.y)*480.; float fila=floor(px.y);
  u.x+=(ruido(vec2(fila*.06,uT*2.))-.5)*.0022*uFx+(hash(vec2(fila,t))-.5)*.0009;
  float banda=smoothstep(.03,0.,abs(vUv.y-fract(uT*.043)*1.3+.15)); u.x+=banda*(hash(vec2(fila,t+3.))-.5)*.010*uFx;
  u+=vec2(sin(vUv.y*13.+uT*2.1),sin(vUv.x*10.+uT*1.6))*.009*uAgua; // nadar: la imagen ondula
  vec3 c;
  if(uBarrido>.004){ c=vec3(0.); float s=0.; for(int i=0;i<18;i++){ float f=(float(i)/17.-.5); float w=1.-abs(f); c+=lee(vec2(clamp(u.x+f*uBarrido*(.55+.5*hash(vec2(fila,t))),.001,.999),u.y))*w; s+=w; } c/=s; c=mix(c,c*1.5,uBarrido); }
  else { float o=.0013; vec3 a=lee(u-vec2(o,0.)),b=lee(u),d=lee(u+vec2(o,0.)); c=vec3(a.r*.6+b.r*.4,(a.g+b.g*2.+d.g)*.25,d.b*.6+b.b*.4); }
  vec4 h=texture2D(uH1,vUv)*.75+texture2D(uH2,vUv)*1.15; float tn=clamp(h.a/max(h.r,.02),0.,1.);
  c+=h.r*mix(vec3(.50,.50,.52),vec3(.78,.16,.09),tn);
  float l=brillo(c), osc=1.-smoothstep(.05,.42,l);
  float man=ruido(floor(px*vec2(.22,.45))*vec2(1.,1.)+t*13.7); c+=osc*(smoothstep(.60,.95,man)*vec3(.045,.03,.17)+smoothstep(.72,.98,ruido(floor(px*vec2(.3,.5))+t*5.1+90.))*vec3(.02,.07,.03));
  c+=(hash(floor(px*1.25)+t*1.7)-.5)*mix(.055,.11,osc)*mix(.6,1.,uFx);
  c*=1.-.045*step(.5,fract(px.y*.5))-.02;
  float raya=step(.9986,hash(vec2(floor(px.y*.7),t+11.)))*step(hash(vec2(t,4.)),u.x)*step(u.x,hash(vec2(t,4.))+.10); c+=raya*.6*uFx;
  float ray2=(1.-smoothstep(0.,.0012,abs(vUv.x-hash(vec2(floor(uT*.7),2.)))))*step(.72,hash(vec2(floor(uT*.7),5.)))*.16; c+=ray2*uFx;
  float n=hash(floor(px*vec2(.7,1.))+t*3.3); vec3 nieve=mix(vec3(.10,.10,.20),vec3(.72,.76,.98),n*n*1.15); nieve*=.75+.5*smoothstep(.2,.0,abs(vUv.x-fract(uT*.6))); c=mix(c,nieve,uNieve*.42);
  float bl=smoothstep(uBlanco*.75-.08,uBlanco*.75-.14,abs(vUv.y-.5))*step(.01,uBlanco); c=mix(c,vec3(1.,.995,.98),bl);
  vec2 q=vUv-.5; c=mix(c,c*uReg,uRegK*.5);
  c=clamp((c-.46)*1.16+.46,0.,1.); c*=1.-.2*smoothstep(.66,.9,ruido(vUv*vec2(4.,3.)+floor(uT*5.)*.41)); c+=(hash(floor(px*1.1)+t*2.3)-.5)*.07;
  // clima: nubes que pasan, niebla en el horizonte, lluvia en velo, viento en partículas, noche y sol. Suave: no tapa la foto.
  float nub=uClima.x, llu=uClima.y, nie=uClima.z, vie=uClima.w, noc=uCl2.x, sol=uCl2.y;
  c*=1.-nub*(.10+.16*ruido(vec2(vUv.x*3.,vUv.y*1.5)+vec2(uT*.004,0.)));
  float cl_franja=exp(-pow((vUv.y-.5)/.22,2.)); c=mix(c,vec3(.6,.6,.64)*(.55+.45*brillo(c)),nie*cl_franja*.45);
  float cl_col=floor(px.x*.35); float cl_cae=fract(vUv.y+uT*(.5+hash(vec2(cl_col,7.))*.8)+hash(vec2(cl_col,1.)));
  c+=smoothstep(.985,1.,cl_cae)*step(hash(vec2(cl_col,floor(uT*1.5))),llu*.6)*llu*.2;
  c+=smoothstep(.78,1.,ruido(vec2(px.y*.02,px.x*.004-uT*3.)))*vie*.09;
  c=mix(c,c*vec3(.55,.66,1.1)+vec3(0.,0.,.03),noc*.6); c*=1.+sol*.035;
  // bajo el agua: azul, reflejos que se mueven y burbujas que suben
  c=mix(c,c*vec3(.45,.82,1.08)+vec3(0.,.035,.09),uAgua);
  c+=pow(ruido(vec2(vUv.x*9.+uT*.5,vUv.y*7.-uT*.35))*ruido(vec2(vUv.x*6.-uT*.4,vUv.y*11.)),2.)*.35*uAgua;
  vec2 ag=vec2(px.x+sin(px.y*.03+uT*2.)*5.,px.y-uT*80.); vec2 celda=floor(ag/52.); float azar=hash(celda);
  float aro=abs(length(mod(ag,52.)-26.-(vec2(hash(celda+2.),hash(celda+5.))-.5)*24.)-(3.+azar*7.));
  c+=(1.-smoothstep(.6,1.8,aro))*step(.84,azar)*.55*uAgua;
  c*=1.-uVin*dot(q,q)*.62; c=max(c,vec3(.062,.058,.072)+.022*(hash(px+t)-.5)); gl_FragColor=vec4(c,1.); }`
