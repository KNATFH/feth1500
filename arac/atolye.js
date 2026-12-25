// Eşya resimlerini üreten atölye: her eşya matematikle modellenmiş 3B bir şekildir
// ve ışın izlemeyle render edilir. Oyun bunu çalıştırmaz, yalnız resim/ klasörünü kullanır.
import {SEKILLER} from "./sekiller.js";

const BAS = (T, K) => `#version 300 es
precision highp float; precision highp int;
out vec4 cikti; uniform sampler2D onceki; uniform float kare; uniform vec2 boy;
const int T=${T}; const int K=${K}; const float PI=3.14159265;
uint tohum; float rnd(){ tohum=tohum*747796405u+2891336453u; uint w=((tohum>>((tohum>>28u)+4u))^tohum)*277803737u; return float((w>>22u)^w)/4294967296.; }
float h1(float n){ return fract(sin(n*127.1)*43758.5453); }
float h3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float ns(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f);
 return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ return ns(p)*.5+ns(p*2.03+7.)*.25+ns(p*4.1+3.)*.125+ns(p*8.2)*.0625; }
// çatlak: iki gürültünün sıfır çizgisi
float catlak(vec3 p){ return abs(ns(p+.7*ns(p*1.7))-.5); }
mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
float smin(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
float smax(float a,float b,float k){ return -smin(-a,-b,k); }
float box(vec3 p,vec3 b,float r){ vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
float box2(vec2 p,vec2 b){ vec2 q=abs(p)-b; return length(max(q,0.))+min(max(q.x,q.y),0.); }
float cap(vec3 p,vec3 a,vec3 b,float r){ p-=a;b-=a; return length(p-b*clamp(dot(p,b)/dot(b,b),0.,1.))-r; }
float cap2(vec3 p,vec3 a,vec3 b,float r1,float r2){ p-=a;b-=a; float h=clamp(dot(p,b)/dot(b,b),0.,1.); return (length(p-b*h)-mix(r1,r2,h))*.9; }
float cyl(vec3 p,float h,float r,float k){ vec2 d=vec2(length(p.xz)-r,abs(p.y)-h)+k; return min(max(d.x,d.y),0.)+length(max(d,0.))-k; }
float tor(vec3 p,float R,float r){ return length(vec2(length(p.xy)-R,p.z))-r; }
float ell(vec3 p,vec3 r){ float k0=length(p/r),k1=length(p/(r*r)); return k0*(k0-1.)/max(k1,1e-4); }
float ext(float d,float z,float h,float r){ vec2 w=vec2(d,abs(z)-h)+r; return min(max(w.x,w.y),0.)+length(max(w,0.))-r; }
float koni(vec3 p,float h,float r1,float r2){ vec2 q=vec2(length(p.xz),p.y),k1=vec2(r2,h),k2=vec2(r2-r1,2.*h);
 vec2 ca=vec2(q.x-min(q.x,q.y<0.?r1:r2),abs(q.y)-h),cb=q-k1+k2*clamp(dot(k1-q,k2)/dot(k2,k2),0.,1.); return (cb.x<0.&&ca.y<0.?-1.:1.)*sqrt(min(dot(ca,ca),dot(cb,cb))); }
vec2 kat(vec2 p,float n){ float a=atan(p.y,p.x),s=2.*PI/n; a=mod(a+s*.5,s)-s*.5; return length(p)*vec2(cos(a),sin(a)); }
float tas(vec3 p,float r){ vec2 q=kat(p.xy,8.); return max(max(q.x-r,q.x*.62+p.z*.78-r*.8),max(p.z-r*.52,q.x*.6-p.z*.8-r*.82)); }
float hilal(vec2 p,float r){ return max(length(p)-r,-(length(p-vec2(r*.38,0.))-r*.8)); }
float yildiz(vec2 p,float r){ vec2 q=kat(p.yx,5.); q.y=abs(q.y); return dot(q-vec2(r,0.),normalize(vec2(.36,.93))); }
void U(inout vec2 r,float d,float m){ if(d<r.x) r=vec2(d,m); }
// malzemeler: 1 ana metal 2 süs metali 3 kabza derisi 4 taş 5 ışıyan 6 kumaş 7 ahşap 8 karanlık
// 9 kemik 10 cam 11 kağıt 12 hale 13 ip 14 sıvı 15 ten/kürk 16 bronz 17 koyu çelik 18 altın 19 beyaz 20+ düz renk
`;

const SON = `
vec3 nor(vec3 p){ vec3 n=vec3(0.); for(int i=min(0,int(kare));i<4;i++){ vec3 e=.5773*(2.*vec3((((i+3)>>1)&1),((i>>1)&1),(i&1))-1.); n+=e*map(p+e*.0012).x; } return normalize(n); }
float kutu(vec3 d,vec3 c,vec3 sag,vec2 b,float s){ c=normalize(c); float t=dot(d,c); if(t<.02) return 0.; vec3 u=normalize(cross(sag,c)),v=cross(c,u); vec2 q=abs(vec2(dot(d,v),dot(d,u))/t)-b; return smoothstep(s,-s,max(q.x,q.y)); }
vec3 ton(){ return T==5?vec3(.75,.25,.9):T==6?vec3(.42,.2,1.):T==7?vec3(1.,.36,.08):T==8?vec3(1.,.14,.25):T==9?vec3(.45,.6,1.):T==4?vec3(1.,.62,.3):T==3?vec3(.45,.7,1.):vec3(.8,.75,.65); }
vec3 env(vec3 d){
 vec3 c=mix(vec3(.05,.052,.06),vec3(.2,.21,.24),smoothstep(-.6,1.,d.y));
 c+=vec3(1.,.93,.82)*9.*kutu(d,vec3(-.55,.85,.62),vec3(1,0,0),vec2(.42,.3),.09);
 c+=vec3(.72,.85,1.)*3.6*kutu(d,vec3(1.,.15,.35),vec3(0,1,0),vec2(.75,.13),.08);
 c+=vec3(1.,.95,.9)*2.6*kutu(d,vec3(-1.,-.1,.25),vec3(0,1,0),vec2(.7,.09),.07);
 c+=mix(vec3(1.),ton(),.6)*7.*kutu(d,vec3(.35,.6,-.9),vec3(1,0,0),vec2(.6,.25),.12);
 c+=ton()*1.1*smoothstep(-.1,-1.,d.y); return c; }
struct Mal{ vec3 r; float m; float p; vec3 i; float cam; vec3 em; };
float rune(vec2 p){ vec2 c=floor(p),f=fract(p)-.5; float h=h1(c.x*7.+c.y*31.),d=abs(f.x); d=min(d,abs(f.y*.8+f.x*(h>.5?1.:-1.)*.9+(h-.5)*.5)); d=max(d,max(abs(f.x)-.3,abs(f.y)-.38)); return d; }
Mal mal(int id,vec3 p,inout vec3 n,vec3 v){
 Mal m=Mal(vec3(.5),0.,.5,vec3(0.),0.,vec3(0.)); float f=fbm(p*5.); float bump=0.; vec3 bs=vec3(30.);
 int S=T; if(K==24){ if(id==7) id=18; else if(id==17){ m=Mal(vec3(.42,.012,.03),1.,.22,vec3(0),0.,vec3(0)); id=99; bump=.03; } } if(id==16){S=1;id=1;} if(id==17){m=Mal(vec3(.2,.21,.23),1.,.32,vec3(0),0.,vec3(0));bump=.06;}
 if(id==18||(id==2&&(T==4||T==5||T==7))){ m=Mal(vec3(1.,.7,.28),1.,T==5?.3:.16,vec3(0),0.,vec3(0)); m.r*=mix(.45,1.,smoothstep(.3,.5,f)); bump=.05; }
 else if(id==1||id==2){
  if(S==0){ float r=smoothstep(.36,.52,f+.12*ns(p*22.)); if(id==2) r=max(r,.55); m.r=mix(vec3(.36,.35,.34),mix(vec3(.33,.12,.04),vec3(.14,.06,.035),ns(p*9.)),r); m.m=1.-r; m.p=mix(.42,.95,r); bump=.35*r+.1; bs=vec3(24.); }
  if(S==1){ float r=smoothstep(.45,.6,f+.1*ns(p*17.)); m.r=mix(vec3(.62,.38,.2)*(id==2?.75:1.),vec3(.13,.34,.28),r); m.m=1.-r; m.p=mix(.3,.9,r); bump=.12+.2*r; }
  if(S==2){ m.r=id==2?vec3(.42,.31,.17):vec3(.4,.41,.43); m.m=1.; m.p=.36; bs=vec3(6.,90.,6.); bump=.05; }
  if(S==3){ m.r=id==2?vec3(.45,.55,.72):vec3(.93,.94,.97); m.m=1.; m.p=.1; bump=.012; }
  if(S==4){ m.r=vec3(1.,.69,.24); m.m=1.; m.p=.15; bs=vec3(13.); bump=.1; }
  if(S==5){ float r=ns(p*vec3(3,5,3)+2.*f); m.r=mix(vec3(.015,.15,.1),vec3(.12,.42,.3),smoothstep(.3,.75,r)); m.r=mix(m.r,vec3(.55,.68,.5),smoothstep(.028,.0,catlak(p*3.))*.6); m.p=.16; float k=rune(p.xy*vec2(6.5,5.)+.5); m.em=vec3(1.,.1,1.25)*2.6*smoothstep(.045,.015,k)*step(.7,h1(floor(p.y*5.+.5)*3.+floor(p.x*6.5+.5))); }
  if(S==6){ if(id==2) m=Mal(vec3(.3,.2,.5),1.,.2,vec3(0),0.,vec3(0)); else { m.r=vec3(.012,.01,.02); m.p=.07; m.em=vec3(.36,.07,1.)*3.2*smoothstep(.022,.004,catlak(p*3.2)); } bump=.03; }
  if(S==7){ m.r=vec3(.13,.1,.09); m.m=1.; m.p=.36; float k=catlak(p*3.); m.em=mix(vec3(1.,.13,.01),vec3(1.,.62,.12),smoothstep(.02,.0,k))*3.6*smoothstep(.055,.008,k); bump=.16; bs=vec3(16.); }
  if(S==8){ if(id==2) m=Mal(vec3(.95,.86,.8),1.,.1,vec3(0),0.,vec3(0)); else m=Mal(vec3(1.),0.,.02,vec3(.12,2.3,1.6),1.,vec3(.16,.004,.02)); }
  if(S==9){ if(id==2) m=Mal(vec3(1.,.83,.5),1.,.08,vec3(0),0.,vec3(0)); else { float a=1.-abs(dot(n,v)); m.r=.62+.38*cos(6.283*(a*.9+p.y*.35+vec3(0.,.33,.67))); m.m=1.; m.p=.06; } }
 }
 if(id==3){ vec3 c=T==0?vec3(.11,.075,.05):T==1?vec3(.17,.09,.045):T==2?vec3(.2,.1,.045):T==3?vec3(.03,.06,.18):T==4?vec3(.3,.015,.02):T==5?vec3(.09,.06,.05):T==9?vec3(.02,.03,.13):vec3(.03,.02,.025); m.r=c*(.6+f); m.p=.5; bump=.18; bs=vec3(34.); if(T==9){ m.p=.12; m.em=vec3(.7,.85,1.)*8.*step(.93,h3(floor(p*17.)))*smoothstep(.3,.1,length(fract(p*17.)-.5)); } }
 if(id==4){ vec3 a=T==3?vec3(3.6,1.6,.15):T==4||T==8?vec3(.15,3.8,3.2):T==5?vec3(.5,3.4,.4):T==6?vec3(1.2,3.2,.1):T==7?vec3(.05,1.2,4.):T==9?vec3(2.2,.7,.02):vec3(2.6,1.2,2.6); m=Mal(vec3(1.),0.,.01,a*1.5,1.,exp(-a*1.1)*.55); }
 if(id==5||id==12){ m.r=vec3(0); m.p=1.; m.em=(T==5?vec3(1.,.2,1.3):T==6?vec3(.42,.12,1.3):T==7?mix(vec3(1.2,.13,.01),vec3(1.2,.5,.06),smoothstep(.3,.65,f)):T==8?vec3(1.4,.2,.35):T==9?vec3(.5,.8,1.4):vec3(1.3,.75,.3))*(id==5?(T==7?1.7:T==5?2.:3.):2.2); }
 if(id==6){ vec3 c=T==0?vec3(.2,.1,.08):T==1?vec3(.28,.17,.08):T==2?vec3(.04,.2,.07):T==3?vec3(.04,.1,.4):T==4?vec3(.5,.02,.03):T==5?vec3(.35,.05,.4):T==6?vec3(.1,.03,.25):vec3(.6,.06,.02); m.r=c*(.65+.7*f); m.p=.85; bump=.16; bs=vec3(60.); }
 if(id==7){ float g=ns(vec3(p.x*16.,p.y*2.2,p.z*16.)+3.*f); m.r=mix(vec3(.11,.055,.028),T==0?vec3(.2,.14,.1):T==1?vec3(.27,.14,.065):vec3(.36,.18,.075),g); m.p=.5; bump=.16; bs=vec3(26.,4.,26.); if(T>5&&T!=8) m.r*=.25; }
 if(id==8){ m.r=vec3(.008); m.p=.9; }
 if(id==9){ m.r=mix(vec3(.5,.4,.26),vec3(.85,.76,.6),smoothstep(.25,.6,f)); m.p=.4; bump=.06; if(T==0) m.r*=.55; if(T>=6){ m.r=vec3(.03,.025,.04); m.p=.2; } }
 if(id==10) m=Mal(vec3(1.),0.,.01,vec3(.5,.25,.4),1.,vec3(0));
 if(id==11){ m.r=vec3(.66,.52,.32)*(.55+.8*f); m.p=.9; bump=.12; }
 if(id==13){ m.r=vec3(.62,.55,.42); m.p=.8; if(T>=5) m.em=ton()*2.4; }
 if(id==14){ m.r=vec3(.05,.4,.12); m.p=.1; m.em=vec3(.03,.45,.12)*1.3*(.5+f); }
 if(id==15){ m.r=vec3(.5,.42,.34)*(.4+f*1.3); m.p=.95; bump=.6; bs=vec3(40.,14.,40.); }
 if(id==19){ m.r=vec3(.8,.78,.72)*(.8+.4*f); m.p=.75; bump=.1; }
 if(id==20){ m.r=vec3(.52,.03,.025)*(.7+.6*f); m.p=.6; bump=.1; }
 if(id==21){ m.r=vec3(.42,.24,.14)*(.85+.3*f); m.p=.55; }
 if(id==22){ m.r=vec3(.17,.17,.19)*(.7+.7*f); m.p=.75; bump=.3; bs=vec3(18.); }
 if(id==23){ m.r=vec3(.42,.035,.025)*(.6+.8*f); m.p=.3; bump=.25; bs=vec3(20.); }
 if(id==24){ m.r=vec3(.03,.09,.3)*(.7+.6*f); m.p=.6; bump=.1; }
 if(id==25){ m.r=vec3(1.,.42,.08); m.m=.6; m.p=.3; m.em=vec3(1.,.2,.02)*.9*(.3+f); bump=.2; }
 if(id==26){ m.r=vec3(.16,.075,.035)*(.6+.8*f); m.p=.5; bump=.12; bs=vec3(50.,14.,50.); }
 if(id==27){ m.r=vec3(0); m.em=vec3(1.4,.65,.15)*6.; m.p=1.; }
 if(id==28){ m.r=vec3(.05,.23,.1)*(.7+.6*f); m.p=.7; bump=.12; }
 if(id==29){ m.r=mix(vec3(.1,.25,.42),vec3(.42,.68,.85),smoothstep(.25,.7,f)); m.p=.28; bump=.22; bs=vec3(17.); }
 if(id==30){ m.r=vec3(0); m.em=vec3(.35,1.1,1.6)*5.; m.p=1.; }
 if(bump>0.){ vec3 q=p*bs; float a=ns(q); n=normalize(n-bump*vec3(ns(q+vec3(.35,0,0))-a,ns(q+vec3(0,.35,0))-a,ns(q+vec3(0,0,.35))-a)*2.6); }
 m.p=max(m.p,.02); return m; }
vec3 yari(vec3 n){ float a=6.2831853*rnd(),z=2.*rnd()-1.; return normalize(n+vec3(sqrt(1.-z*z)*vec2(cos(a),sin(a)),z)*.999); }
vec3 ggx(vec3 n,float r){ float a=r*r,u=rnd(),f=6.2831853*rnd(),c=sqrt((1.-u)/(1.+(a*a-1.)*u)),s=sqrt(max(0.,1.-c*c)); vec3 t=normalize(abs(n.y)<.9?cross(n,vec3(0,1,0)):cross(n,vec3(1,0,0))); return normalize(t*cos(f)*s+cross(n,t)*sin(f)*s+n*c); }
void main(){
 ivec2 px=ivec2(gl_FragCoord.xy); tohum=uint(px.x)*1973u+uint(px.y)*9277u+uint(kare)*26699u+1u; rnd();
 vec4 top=texelFetch(onceki,px,0);
 for(int s=0;s<2;s++){
  vec2 uv=(gl_FragCoord.xy+vec2(rnd(),rnd())-.5)/boy*2.-1.;
  vec3 ro=vec3(0.,0.,6.2),rd=normalize(vec3(uv*1.17,-6.2)),L=vec3(0.),th=vec3(1.); float A=0.; float yon=1.;
  ro+=rd*4.4;
  for(int b=0;b<8;b++){
   float t=0.; vec2 h=vec2(1.); bool vur=false;
   for(int i=0;i<150;i++){ h=map(ro+rd*t); h.x*=yon; if(h.x<.0006){vur=true;break;} t+=h.x*.85; if(t>5.) break; }
   if(!vur){ if(b>0) L+=min(th*env(rd),vec3(b>1?5.:12.)); break; }
   if(b==0) A=1.;
   vec3 p=ro+rd*t,n=nor(p)*yon; vec3 g=n; vec3 q=yerel(p); Mal m=mal(int(h.y+.5),q,n,-rd);
   if(yon<0.) th*=exp(-m.i*t);
   L+=min(th*m.em,vec3(14.));
   if(m.cam>.5){ float c=max(dot(-rd,n),0.),e=yon>0.?1./1.55:1.55; float F=.046+.954*pow(1.-c,5.); vec3 k=refract(rd,n,e);
     if(k==vec3(0.)||rnd()<F){ rd=reflect(rd,n); ro=p+n*.003; } else { rd=k; ro=p-n*.004; yon=-yon; } continue; }
   yon=1.;
   vec3 hh=ggx(n,m.p); float c=max(dot(-rd,hh),0.); vec3 F0=mix(vec3(.045),m.r,m.m),F=F0+(max(vec3(1.-m.p),F0)-F0)*pow(1.-c,5.);
   float P=m.m>.99?1.:clamp(max(F.r,max(F.g,F.b)),.12,.95);
   if(rnd()<P){ rd=reflect(rd,hh); if(dot(rd,g)<.0) break; th*=F/P; } else { rd=yari(n); if(dot(rd,g)<.0) rd=reflect(rd,g); th*=m.r*(1.-m.m)*(1.-F)/(1.-P); }
   ro=p+g*.004; if(max(th.r,max(th.g,th.b))<.02) break;
  }
  if(any(isnan(L))||any(isinf(L))) L=vec3(0.);
  top+=vec4(L,A);
 }
 cikti=top; }`;

const GOSTER = `#version 300 es
precision highp float; out vec4 c; uniform sampler2D onceki; uniform float say;
void main(){ vec4 t=vec4(0.); ivec2 p=ivec2(gl_FragCoord.xy)*2; for(int i=0;i<4;i++) t+=texelFetch(onceki,p+ivec2(i&1,i>>1),0);
 t/=say*4.; float a=t.a; vec3 r=a>0.?t.rgb/a:vec3(0.); r*=.82; r=(r*(2.51*r+.03))/(r*(2.43*r+.59)+.14); r=pow(clamp(r,0.,1.),vec3(1./2.2)); c=vec4(r*a,a); }`;

const tuval = document.createElement("canvas");
const gl = tuval.getContext("webgl2", {premultipliedAlpha: true, preserveDrawingBuffer: true, alpha: true});
gl.getExtension("EXT_color_buffer_float");
const VS = "#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}";
function program(fs) {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) {
    const g = gl.createShader(t);
    gl.shaderSource(g, s); gl.compileShader(g); gl.attachShader(p, g);
    if (!gl.getShaderParameter(g, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(g));
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
  return p;
}
gl.bindVertexArray(gl.createVertexArray());
const goster = program(GOSTER);
let hedefler = null, hBoy = 0;
function hazirla(b) {
  if (hBoy === b) return;
  hBoy = b;
  hedefler = [0, 1].map(() => {
    const t = gl.createTexture(), f = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, b, b);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return {t, f};
  });
}
// T: nadirlik, K: eşya türü, boy: çıkan resmin kenarı, ornek: piksel başına ışın
export async function render(T, K, boy = 320, ornek = 240) {
  const p = program(BAS(T, K) + SEKILLER(K) + SON), b = boy * 2;
  hazirla(b);
  tuval.width = tuval.height = boy;
  for (const h of hedefler) { gl.bindFramebuffer(gl.FRAMEBUFFER, h.f); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
  const n = Math.ceil(ornek / 2);
  const y = (x, ad) => gl.getUniformLocation(x, ad), son = new Float32Array(4);
  for (let i = 0; i < n; i++) {
    gl.useProgram(p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, hedefler[1].f);
    gl.viewport(0, 0, b, b);
    gl.bindTexture(gl.TEXTURE_2D, hedefler[0].t);
    gl.uniform1f(y(p, "kare"), i); gl.uniform2f(y(p, "boy"), b, b);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    hedefler.reverse();
    if (i % 8 === 7) { gl.bindFramebuffer(gl.FRAMEBUFFER, hedefler[0].f); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, son); await new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }); }
  }
  gl.useProgram(goster);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, boy, boy);
  gl.bindTexture(gl.TEXTURE_2D, hedefler[0].t);
  gl.uniform1f(y(goster, "say"), n * 2);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.deleteProgram(p);
  return tuval;
}
// Yalnız bu bilgisayarda çalışan küçük kayıt sunucusuna yazar (arac/Yukle.java)
export async function kaydet(ad, T, K, boy, ornek) {
  const t = await render(T, K, boy, ornek);
  const b = await new Promise(r => t.toBlob(r, "image/webp", 0.88));
  const c = await fetch("http://127.0.0.1:8124/" + ad, {method: "POST", body: new Blob([b], {type: "text/plain"})});
  if (!c.ok) throw Error(ad + " " + c.status);
  return b.size;
}
