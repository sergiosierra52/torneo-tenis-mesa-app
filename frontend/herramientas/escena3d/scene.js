const FS=`#version 300 es
precision highp float; precision highp int;
out vec4 O; uniform vec2 R; uniform vec3 ro,ta,ball; uniform float foc,gente;uniform vec2 fem; uniform vec2 off; uniform vec3 J[52];
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float cap(vec3 p,vec3 a,vec3 b,float r){vec3 q=p-a,d=b-a;float h=clamp(dot(q,d)/dot(d,d),0.,1.);return length(q-d*h)-r;}
float cone(vec3 p,vec3 a,vec3 b,float r1,float r2){vec3 q=p-a,d=b-a;float h=clamp(dot(q,d)/dot(d,d),0.,1.);return length(q-d*h)-mix(r1,r2,h);}
float ell(vec3 p,vec3 r){float k0=length(p/r),k1=length(p/(r*r));return k0*(k0-1.)/k1;}
float box(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float hash(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noi(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
void U(inout vec2 r,float d,float id){if(d<r.x)r=vec2(d,id);}
vec3 hl(int o,vec3 p){vec3 q=p-J[o+3];return vec3(dot(q,J[o+20]),dot(q,J[o+19]),dot(q,J[o+18]));}
const float HS=1.17; // la cabeza, algo más grande que la real
float tri(float x){return abs(fract(x)-.5)*2.;}
void persona(int o,vec3 p,float base,float fem,inout vec2 r){
 float bd=cap(p,vec3(J[o].x,.2,J[o].z),J[o+3],.66); if(bd>.35){r.x=min(r.x,bd);return;}
 bool F=fem>.5;
 vec3 h=hl(o,p)/HS,hs=vec3(abs(h.x),h.yz); float s,pe=1e3,lh=length(h);
 if(lh<.42){
  // cabeza: cráneo redondo, quijada fina y nariz pequeña
  s=ell(h-vec3(0,.028,-.014),vec3(.08,.09,.092));
  s=smin(s,cone(h,vec3(0,-.022,.026),vec3(0,F?-.083:-.086,.05),.064,F?.0135:.021),F?.05:.045);
  s=smin(s,ell(h-vec3(0,-.03,.0905),vec3(.0065,.011,.0095)),.016);
  s=smin(s,ell(hs-vec3(.081,-.008,-.012),vec3(.008,.023,.014)),.007);
  // pelo: casco con flequillo en picos
  float a=atan(h.x,h.z),aa=abs(a);
  float fl=.034+.03*tri(a*1.55+.18)+.012*tri(a*4.1);
  float la=F?-.062+.02*tri(a*3.):.0+.018*tri(a*4.);
  float at=F?-.05:-.056+.014*tri(a*3.);
  float bo=mix(fl,la,smoothstep(.82,.98,aa));bo=mix(bo,F?.0:.02,smoothstep(1.22,1.36,aa)*(1.-smoothstep(1.7,1.9,aa)));bo=mix(bo,at,smoothstep(1.75,2.,aa));
  float gr=.0045*sin(a*17.+h.y*22.)+.003*sin(a*31.-h.y*30.);
  pe=ell(h-vec3(0,.036,-.016),vec3(.0925,.099,.106)+gr);
  if(F){pe=smin(pe,ell(h-vec3(0,.05,.03),vec3(.082,.08,.078)+gr),.03);}
  pe=max(pe,(bo-h.y)*.72);
  if(F){ // cola de caballo
   vec3 q=h;q.x+=.012*sin(h.y*24.);float c=cone(q,vec3(0,.075,-.1),vec3(0,.078,-.145),.02,.03);
   c=smin(c,cone(q,vec3(0,.078,-.145),vec3(0,-.03,-.195),.032,.04),.03);c=smin(c,cone(q,vec3(0,-.03,-.195),vec3(.0,-.17,-.18),.039,.005),.03);
   c+=.003*sin(atan(q.x,q.z+.17)*6.+q.y*25.);pe=min(pe,c);
  } else { // mechones
   for(int k=0;k<9;k++){float f=float(k),g=f*2.4+.4,ra=.018+.0075*f;vec3 b=vec3(sin(g)*ra,.105-ra*ra*7.,cos(g)*ra-.018);vec3 d=normalize(vec3(b.x*.8+.03*sin(f*3.),.062,b.z*.7+.022));pe=smin(pe,cone(h,b-d*.02,b+d*(.034+.008*sin(f*5.)),.032,.003),.014);}
   for(int k=0;k<4;k++){float f=float(k)-1.5;pe=smin(pe,cone(h,vec3(f*.03,.03,-.09),vec3(f*.042,-.028-.01*mod(float(k),2.),-.122),.03,.003),.014);}
  }
  s*=HS;pe*=HS;
 } else s=(lh-.33)*HS;
 s=smin(s,cone(p,J[o+3]-J[o+19]*.06-J[o+18]*.022,J[o+2]-vec3(0,.03,0),F?.035:.046,F?.041:.056),.022);
 // brazos
 float bz=F?.72:.93;
 for(int k=0;k<2;k++){int i=o+4+k*3;vec3 S=J[i],E=J[i+1],H=J[i+2];vec3 f=normalize(H-E);
  float a=cone(p,S,E,.046*bz,.035*bz); a=smin(a,cap(p,mix(S,E,.4),mix(S,E,.6),.041*bz),.06);
  a=smin(a,cone(p,E,H,.034*bz,.022*bz),.03); a=smin(a,cap(p,mix(E,H,.2),mix(E,H,.4),.036*bz),.06);
  a=max(a,dot(mix(S,E,.46)-p,normalize(E-S)));
  vec3 g=k==0?J[o+23]:normalize(f+vec3(0,-.25,0)); float mz=F?.86:1.;
  a=smin(a,cap(p,H+f*.02,H+f*.062,.026*mz),.028);
  if(k==0){a=smin(a,cap(p,H+f*.05+J[o+22]*.03-g*.02,H+f*.05+J[o+22]*.03+g*.035,.0155*mz),.018);}
  else {vec3 c=normalize(cross(f,vec3(0,1,0)));for(int m=0;m<4;m++){float w=(float(m)-1.5)*.0155*mz;a=smin(a,cap(p,H+f*.066+c*w,H+f*.12+c*w*1.25-vec3(0,.026,0),.0078*mz),.01);}
   a=smin(a,cap(p,H+f*.03+c*.02,H+f*.078+c*.042,.0085*mz),.014);}
  s=min(s,a);}
 // piernas
 float pz=F?.92:1.;
 for(int k=0;k<2;k++){int i=o+10+k*4;vec3 H=J[i],K=J[i+1],A=J[i+2],T=J[i+3];vec3 fw=normalize(vec3(T.x-A.x,0.,T.z-A.z));
  float l=cone(p,H,K,.08*pz,.047*pz); l=smin(l,length(p-K-fw*.006)-.046*pz,.05);
  l=smin(l,cone(p,K,A,.044*pz,.029*pz),.05); l=smin(l,cap(p,mix(K,A,.2)-fw*.016,mix(K,A,.4)-fw*.013,.04*pz),.08);
  U(r,l,p.y<.19&&l<.02?base+7.:base+1.);
  U(r,cap(p,A,mix(A,K,.24),.037*pz),base+7.);
  // tenis: suela, puntera y caña
  vec3 q=p-A;float z=dot(q,fw),x=dot(q,vec3(fw.z,0.,-fw.x)),y=p.y;
  float an=.037+.008*smoothstep(0.,.12,z);
  float su=max(length(max(abs(vec2(x*1.,z-.042))-vec2(an-.034,.085),0.))-.036,abs(y-.016)-.012)-.004;
  float ca=smin(cone(vec3(x,y,z),vec3(0,.05,-.03),vec3(0,.034,.115),.037,.027),cap(vec3(x,y,z),vec3(0,.05,-.026),vec3(0,.098,-.008),.035),.035);ca=max(ca,.02-y);
  U(r,min(su,ca),base+4.);
 }
 U(r,s,base+1.);
 // ropa: hombre en V, mujer con cintura y cadera
 vec3 wR=J[o+24],cR=J[o+25],up=normalize(J[o+2]-J[o]),fr=normalize(cross(up,cR));
 float t=cap(p,J[o+1]-cR*(F?.062:.094),J[o+1]+cR*(F?.062:.094),F?.085:.1);
 if(F)t=smin(t,cap(p,J[o+1]+fr*.034-cR*.034-up*.012,J[o+1]+fr*.034+cR*.034-up*.012,.05),.07);
 vec3 ci=mix(J[o],J[o+1],.42),cs=mix(J[o],J[o+1],.72);
 t=smin(t,cap(p,cs-cR*(F?.046:.078),cs+cR*(F?.046:.078),F?.078:.096),.08);
 t=smin(t,cap(p,ci-cR*(F?.042:.066),ci+cR*(F?.042:.066),F?.077:.094),.12);
 t=smin(t,cap(p,J[o]-wR*(F?.064:.062)+vec3(0,.03,0),J[o]+wR*(F?.064:.062)+vec3(0,.03,0),F?.097:.098),.09);
 t=smin(t,cap(p,J[o+4]*.93+J[o+7]*.07,J[o+7]*.93+J[o+4]*.07,F?.042:.055),.07);
 for(int k=0;k<2;k++){int i=o+4+k*3;vec3 S=J[i],E=J[i+1],d=normalize(E-S);float a=cone(p,S,mix(S,E,.62),F?.044:.057,F?.053:.066);a=max(a,dot(p-mix(S,E,F?.44:.54),d));t=smin(t,a,.04);}
 t=max(t,-(length((p-J[o+2]-vec3(0,.018,0)-fr*.012)*vec3(1,.8,1))-(F?.058:.066)));
 vec3 lp=p-J[o+1];float fold=(noi(vec3(dot(lp,cR)*9.,dot(lp,up)*6.+dot(lp,cR)*7.,dot(lp,fr)*9.)+base)-.5)*.013;
 U(r,(t+fold)*.85,base+2.);
 float c=cap(p,J[o]-wR*.066-vec3(0,.03,0),J[o]+wR*.066-vec3(0,.03,0),F?.1:.104);
 float lg=F?.46:.64;
 for(int k=0;k<2;k++){int i=o+10+k*4;vec3 H=J[i],K=J[i+1],d=normalize(K-H);float a=cone(p,H,mix(H,K,.8),F?.094:.096,F?.092:.094);a=max(a,dot(p-mix(H,K,lg),d));c=smin(c,a,.04);}
 U(r,(c+fold*.9)*.85,base+3.);
 U(r,pe*.75,base+5.);
 // raqueta
 vec3 q=p-J[o+21];float n=dot(q,J[o+22]);float rr=length(q-J[o+22]*n);
 float pa=max(rr-.08,abs(n)-.0065)-.0015;U(r,pa,base+6.);
 U(r,cap(p,J[o+21]-J[o+23]*.075,J[o+21]-J[o+23]*.165,.0125),base+8.);
}
vec2 map(vec3 p){
 vec2 r=vec2(1e3,0.);
 float bt=box(p-vec3(0,.4,0),vec3(1.,.55,1.45),0.);
 if(bt<.25){
  U(r,box(p-vec3(0,.7475,0),vec3(.7625,.0125,1.37),.003),30.);
  vec3 a=vec3(abs(p.x),p.y,abs(p.z));
  float m=max(box(a-vec3(0,.705,0),vec3(.715,.03,1.32),.004),-box(a-vec3(0,.7,0),vec3(.69,.1,1.295),0.));
  m=min(m,box(a-vec3(.62,.36,1.05),vec3(.024,.345,.024),.006)); m=min(m,box(a-vec3(.62,.36,.2),vec3(.02,.345,.02),.006));
  m=min(m,box(a-vec3(.62,.2,.62),vec3(.013,.014,.43),.004)); m=min(m,box(a-vec3(0,.2,1.05),vec3(.62,.014,.013),.004));
  m=min(m,box(a-vec3(.62,.025,1.05),vec3(.035,.025,.035),.012)); m=min(m,box(a-vec3(.62,.025,.2),vec3(.035,.025,.035),.012));
  U(r,m,31.);
  U(r,min(box(a-vec3(.9,.835,0),vec3(.009,.085,.009),.003),box(a-vec3(.82,.735,0),vec3(.09,.016,.022),.004)),33.);
 } else r.x=bt;
 if(gente>.5){persona(0,p,0.,fem.x,r);persona(26,p,10.,fem.y,r);U(r,length(p-ball)-.027,32.);}
 return r;}
vec3 nor(vec3 p,float e){vec2 k=vec2(1,-1);return normalize(k.xyy*map(p+k.xyy*e).x+k.yyx*map(p+k.yyx*e).x+k.yxy*map(p+k.yxy*e).x+k.xxx*map(p+k.xxx*e).x);}
float sombra(vec3 o,vec3 d,float k){float r=1.,t=.02;for(int i=0;i<90;i++){float h=map(o+d*t).x;r=min(r,.5+.5*k*h/t);if(r<0.)break;t+=clamp(h*.6,.01,.09);if(t>2.8)break;}r=max(r,0.);return r*r*(3.-2.*r);}
float ao(vec3 p,vec3 n){float a=0.,s=1.;for(int i=0;i<6;i++){float h=.012+.055*float(i);a+=(h-map(p+n*h).x)*s;s*=.78;}return clamp(1.-1.7*a,0.,1.);}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
float red(vec3 p,out vec3 c){ // malla en z=0
 if(abs(p.x)>.9||p.y<.762||p.y>.9145)return 0.;
 if(p.y>.899){c=vec3(.95);return 1.;}
 vec2 g=abs(fract(vec2(p.x,p.y)/.019)-.5);float m=smoothstep(.36,.44,max(g.x,g.y));c=vec3(.02,.03,.05);return .3+.45*m;}
// ── PBR ── texturas procedurales pegadas a cada pieza, para que no se deslicen al moverse
float fbm(vec3 p){return noi(p)*.5+noi(p*2.03+7.)*.28+noi(p*4.1+3.)*.22;}
vec3 tors(int o,vec3 p){vec3 q=p-J[o+1],c=J[o+25],u=normalize(J[o+2]-J[o]);return vec3(dot(q,c),dot(q,u),dot(q,cross(c,u)));}
vec3 cad(int o,vec3 p){vec3 q=p-J[o],w=J[o+24];return vec3(dot(q,w),q.y,dot(q,cross(w,vec3(0,1,0))));}
float tela(vec3 q,float e){vec2 u=vec2(atan(q.x,q.z)*.13,q.y)/e;u.x+=.5*floor(mod(u.y,2.));vec2 f=fract(u)-.5;return smoothstep(.5,.12,length(f*vec2(1.,1.25)));}
// mapa de altura de cada material (metros)
float altura(float m,int o,vec3 p){
 if(m==1.)return 0.;
 if(m==2.){vec3 q=tors(o,p);return tela(q,.0062)*.00028+fbm(q*vec3(15.,7.,15.))*.016;}
 if(m==3.){vec3 q=cad(o,p);return tela(q,.0075)*.0002+fbm(q*vec3(17.,7.,17.)+4.)*.016;}
 if(m==4.)return p.y<.024?.0016*smoothstep(-.3,.3,sin(p.z*420.)):noi(p*210.)*.0007+.0011*smoothstep(.2,.8,abs(fract(p.y*52.+p.z*9.)-.5)*2.);
 if(m==5.){vec3 q=hl(o,p);return noi(q*vec3(210.,12.,150.))*.0012;}
 if(m==6.){vec3 q=p-J[o+21];vec2 g=vec2(dot(q,J[o+23]),dot(q,cross(J[o+22],J[o+23])))/.0085;return .0005*smoothstep(.42,.2,length(fract(g)-.5));}
 if(m==7.)return .0011*sin(p.y*620.);
 if(m==8.){vec3 q=p-J[o+21];return .0008*sin(dot(q,J[o+23])*520.);}
 if(m==30.)return noi(p*150.)*.00016+noi(p*46.)*.0003;
 if(m==31.||m==33.)return noi(p*vec3(260.,14.,260.))*.00025+noi(p*230.)*.0002;
 return 0.;}
vec3 relieve(float m,int o,vec3 p,vec3 n){const float e=.0012;float h=altura(m,o,p);vec3 g=vec3(altura(m,o,p+vec3(e,0,0)),altura(m,o,p+vec3(0,e,0)),altura(m,o,p+vec3(0,0,e)))-h;g/=e;return normalize(n-(g-n*dot(g,n)));}
// entorno: el coliseo con sus reflectores, más borroso cuanto más áspero es el material
vec3 entorno(vec3 d,float r){float b=.06+r*.9;
 vec3 c=mix(vec3(.035,.075,.19),vec3(.15,.16,.21),smoothstep(-b,b,d.y));c=mix(c,vec3(.05,.07,.12),smoothstep(.3,.3+b*1.5,d.y));
 c+=vec3(.22,.17,.12)*exp(-pow((d.y-.02)/(.05+r*.35),2.))*(1.-.6*r);
 vec2 q=d.xz/max(d.y,.12);float w=.09+r*.75,f=0.;for(int i=-1;i<2;i++)f+=smoothstep(.13+w,.13-w*.35,abs(q.x-float(i)*.95+.1));
 float z=mix(smoothstep(.1,.24,abs(fract(q.y*.9)-.5)),.6,clamp(r*2.2,0.,1.));
 return c+vec3(1.,.97,.9)*f*z*smoothstep(.05,.35,d.y)*2.6/(1.+r*2.6);}
float D_(float nh,float r){float a=r*r;a*=a;float d=nh*nh*(a-1.)+1.;return a/(3.14159*d*d);}
float V_(float nl,float nv,float r){float a=r*r;return .5/max(mix(2.*nl*nv,nl+nv,a),1e-4);}
vec3 F_(vec3 f0,float u){return f0+(1.-f0)*pow(1.-u,5.);}
vec3 luz(vec3 n,vec3 V,vec3 L,vec3 f0,float r){vec3 H=normalize(L+V);float nl=max(dot(n,L),0.),nv=max(dot(n,V),.03);return F_(f0,max(dot(V,H),0.))*D_(max(dot(n,H),0.),r)*V_(nl,nv,r)*nl;}
vec3 brdfAmb(vec3 f0,float r,float nv){vec4 k=r*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float a=min(k.x*k.x,exp2(-9.28*nv))*k.x+k.y;vec2 q=vec2(-1.04,1.04)*a+k.zw;return f0*q.x+q.y;}
vec3 refl(float id){float per=id>=10.&&id<20.?1.:0.,m=id<20.?id-10.*per:id;
 if(m==1.)return vec3(.4,.24,.16);if(m==2.)return per>.5?lin(vec3(.05,.62,.54)):lin(vec3(.97,.47,.08));if(m==3.)return vec3(.012,.018,.04);if(m==4.||m==7.||id==32.)return vec3(.7);if(m==5.)return vec3(.03);return vec3(.15,.05,.05);}
void main(){
 vec2 uv=(gl_FragCoord.xy+off-.5*R)/R.y; vec3 f=normalize(ta-ro),ri=normalize(cross(f,vec3(0,1,0))),u=cross(ri,f);
 vec3 rd=normalize(f*foc+uv.x*ri+uv.y*u);
 float t=1.;vec2 h;bool ok=false;float ant=1e3,bt=-1.,bi=0.,gro=2.6/(R.y*foc);float tf=rd.y<0.?-ro.y/rd.y:1e3;
 for(int i=0;i<190;i++){h=map(ro+rd*t);if(h.x<.0006*t*.5){ok=true;break;}if(bt<0.&&ant<gro*t&&h.x>ant&&bi>0.)bt=t;bi=h.y<20.&&h.y>0.?h.y:0.;ant=h.x;t+=h.x*.82;if(t>min(tf,14.))break;}
 vec3 L=normalize(vec3(-.42,1.,.38)),L2=normalize(vec3(.75,.45,-.55));
 vec3 col=vec3(0);float al=0.;
 if(ok){vec3 p=ro+rd*t;h=map(p);vec3 n=nor(p,.0012);float id=h.y;vec3 V=-rd;
  float per=id>=10.&&id<20.?1.:0.;float m=id<20.?id-10.*per:id;int o=per>.5?26:0;
  vec3 a=vec3(.5);float ro_=.6,met=0.,f0_=.04,sss=0.,felpa=0.;vec3 n0=n;n=relieve(m,o,p,n);float ma=fbm(p*9.),mi=noi(p*70.);
  float fe=per>.5?fem.y:fem.x,ani=id<20.&&m!=6.&&m!=8.?1.:0.,bri=0.;
  if(m==1.){a=per>.5?lin(vec3(.98,.80,.69)):lin(vec3(.88,.64,.49));sss=1.;ro_=.55;f0_=.02;
   vec3 q=hl(o,p)/HS;vec3 qs=vec3(abs(q.x),q.yz);
   if(length(q)<.16&&q.z>.02){
    vec3 piel=a;float sg=sign(q.x);
    a=mix(a,a*vec3(1.05,.72,.7),.45*smoothstep(.026,.006,length((qs.xy-vec2(.05,-.034))*vec2(1.,1.5))));
    // ojo grande: blanco, iris con degradado, pupila, brillos y pestañas
    vec2 e=qs.xy-vec2(.0345,-.002);vec2 ra=fe>.5?vec2(.0185,.0205):vec2(.0175,.0155);
    float d=length(e/ra);
    if(d<1.){vec3 ir=per>.5?lin(vec3(.2,.62,.5)):lin(vec3(.5,.28,.12));a=vec3(.93);
     vec2 k=e-vec2(-.0015,-.001);float di=length(k/vec2(.0118,.0155));
     a=mix(a,ir*mix(1.9,.35,smoothstep(-.013,.012,k.y)),smoothstep(1.,.93,di));a=mix(a,ir*.12,smoothstep(1.,.93,di)*smoothstep(.86,.95,di));
     a=mix(a,vec3(.01),smoothstep(.5,.42,di));a*=1.-.5*smoothstep(.006,.016,e.y);
     bri=smoothstep(.0045,.0035,length((q.xy-vec2(sg*.0345,-.002))-vec2(-.004,.0065)))+.7*smoothstep(.0026,.0018,length((q.xy-vec2(sg*.0345,-.002))-vec2(.0045,-.007)));sss=0.;}
    float pes=smoothstep(1.3,1.22,d)*smoothstep(.93,1.,d)*smoothstep(-.001,.004,e.y+e.x*.18);
    if(fe>.5)pes=max(pes,smoothstep(.0032,.002,abs(e.y-.006-(e.x-.018)*.8))*step(.014,e.x)*step(e.x,.0255));
    a=mix(a,vec3(.018,.01,.012),pes);a=mix(a,piel*.45,.6*smoothstep(1.16,1.1,d)*smoothstep(.96,1.02,d)*step(e.y,-.006));
    float ce=abs(qs.y-(fe>.5?.034:.0285)-.004*sin((qs.x-.01)*70.)+(fe>.5?0.:.004*smoothstep(.03,.012,qs.x)));
    a=mix(a,per>.5?lin(vec3(.3,.17,.1)):vec3(.02,.014,.014),smoothstep(fe>.5?.0022:.0036,fe>.5?.0012:.0024,ce)*step(.014,qs.x)*step(qs.x,.052));
    // boca
    float bo=abs(q.y+.0585-q.x*q.x*7.);a=mix(a,piel*vec3(.5,.2,.2),smoothstep(.0021,.001,bo)*step(abs(q.x),.0155));
    a=mix(a,a*vec3(1.,.72,.72),(fe>.5?.6:.15)*smoothstep(.0065,.003,abs(q.y+.062))*step(abs(q.x),.011));
    a*=1.-.25*smoothstep(.0035,.0015,length((qs.xy-vec2(.0035,-.0385))*vec2(1.,1.5)));}
  }
  if(m==2.){a=per>.5?lin(vec3(.05,.62,.54)):lin(vec3(.97,.47,.08));vec3 c=J[o+25];float lat=abs(dot(p-J[o+1],c));float band=smoothstep(.004,.0,abs(abs(dot(p-J[o+1],normalize(J[o+2]-J[o])))-.012)-.006);
   float cu=length((p-J[o+2]-vec3(0,.018,0))*vec3(1.,.8,1.));a=mix(a,vec3(.9),smoothstep(.092,.088,cu));a=mix(a,a*.35,smoothstep(.118,.13,lat)*step(dot(p-J[o+1],vec3(0,1,0)),.03));vec3 q=tors(o,p);a*=.86+.18*tela(q,.0062);a*=.9+.2*fbm(q*vec3(17.,8.,17.));ro_=.78;felpa=.5;}
  if(m==3.){a=lin(vec3(.09,.12,.2));vec3 w=J[o+24];float lat=abs(dot(p-J[o],w));a=mix(a,vec3(.75),smoothstep(.012,.008,abs(lat-.165)));vec3 q=cad(o,p);a*=.86+.18*tela(q,.0075);ro_=.62;felpa=.25;}
  if(m==4.){a=mix(vec3(.82),per>.5?lin(vec3(.05,.55,.5)):lin(vec3(.95,.42,.05)),smoothstep(.45,.6,noi(p*vec3(9.,26.,9.)+3.*per))*step(.03,p.y));ro_=.38+.2*mi;if(p.y<.024){a=vec3(.72);ro_=.85;}a*=1.-.3*ma*smoothstep(.1,.02,p.y);}
  if(m==5.){vec3 q=hl(o,p)/HS;float an=atan(q.x,q.z);float st=.5+.5*sin(an*23.+q.y*26.);a=per>.5?lin(vec3(.52,.29,.15)):lin(vec3(.16,.13,.17));a*=.72+.45*st*noi(q*vec3(90.,9.,90.))+.25*smoothstep(-.05,.1,q.y);
   if(fe>.5&&length(q-vec3(0,.075,-.112))<.031)a=per>.5?lin(vec3(.05,.62,.54)):lin(vec3(.97,.47,.08));
   bri=.0;float ar=q.y-.062-.008*tri(an*2.6)-.004*tri(an*7.);a+=a*2.2*smoothstep(.0085,.004,abs(ar))*smoothstep(.0,.35,dot(n0,L));ro_=.6;f0_=.03;}
  if(m==6.){float s=dot(p-J[o+21],J[o+22]);float rr=length(p-J[o+21]);a=s>0.?lin(vec3(.8,.06,.09)):vec3(.02);if(abs(s)<.0045&&rr>.075)a=lin(vec3(.75,.55,.33))*(.8+.35*noi(p*vec3(300.)));ro_=.42+.12*mi;f0_=.05;}
  if(m==7.){a=vec3(.74)*(.86+.14*sin(p.y*620.));ro_=.95;felpa=.3;}
  if(m==8.){vec3 q=p-J[o+21];a=lin(vec3(.68,.45,.25))*(.72+.5*noi(vec3(dot(q,J[o+23])*22.,q.xz*330.)));ro_=.5;}
  if(id==30.){a=lin(vec3(.06,.3,.72));if(n.y>.5){float b=min(.7625-abs(p.x),1.37-abs(p.z));a=mix(a,vec3(.92),smoothstep(.021,.018,b));a=mix(a,vec3(.88),smoothstep(.022,.016,abs(p.x)));}else a=lin(vec3(.05,.2,.5));a*=.86+.22*ma+.06*noi(p*300.);float ray=smoothstep(.7,.78,noi(vec3(p.x*7.+p.z*3.,0.,p.z*95.-p.x*38.)))*smoothstep(.45,.7,noi(p*4.+9.));ro_=clamp(.23+.17*ma+.16*ray,.1,1.);a*=1.+.12*ray;f0_=.045;}
  if(id==31.){a=lin(vec3(.66,.69,.74));met=1.;ro_=.27+.2*noi(p*vec3(210.,9.,210.))+.1*ma;if(p.y<.05){a=vec3(.02);met=0.;ro_=.8;}else if(p.y>.67){a=lin(vec3(.11,.16,.29));met=0.;ro_=.36+.12*mi;f0_=.05;}}
  if(id==33.){a=lin(vec3(.5,.53,.58));met=1.;ro_=.3+.16*mi;}
  if(id==32.){a=vec3(1.);ro_=.42;}
  float d=max(dot(n,L),0.),sh=sombra(p+n*.004,L,11.),A=ao(p,n);
  float wr=clamp((dot(n,L)+.35)/1.35,0.,1.);
  vec3 k=vec3(1.,.95,.87)*3.1;
  vec3 dif=k*mix(vec3(d*sh),vec3(wr*mix(sh,1.,.12))*vec3(1.05,.93,.88),sss*.6);
  dif+=vec3(.52,.62,.8)*(.55+.45*n.y)*A*1.05; dif+=vec3(.5,.36,.26)*max(-n.y*.5+.35,0.)*A*.5;
  dif+=vec3(.6,.75,1.)*max(dot(n,L2),0.)*.75*A;
  vec3 f0=mix(vec3(f0_),a,met);float nv=max(dot(n,V),.03);
  col=a*(1.-met)*dif*.5;
  if(ani>.5){float li=smoothstep(.12,.3,dot(n,L)*.6+dot(n0,L)*.4)*smoothstep(.25,.6,sh);
   vec3 som=m==1.?vec3(.78,.53,.55):vec3(.5,.5,.72);
   col=a*mix(som,vec3(1.12,1.08,1.02),li)*mix(.72,1.,A)*(m==5.?.95:.88);
   col+=a*vec3(.55,.7,1.)*smoothstep(.55,.8,1.-max(dot(n0,V),0.))*smoothstep(-.2,.5,dot(n0,L2))*.9;
   col+=bri;}
  float bl=ani>.5?(m==1.?.12:.3):1.;
  col+=bl*luz(n,V,L,f0,ro_)*k*1.57*sh+bl*luz(n,V,L2,f0,ro_)*vec3(.6,.75,1.)*1.3*A;
  col+=bl*felpa*a*pow(1.-nv,4.)*A*vec3(.8,.9,1.1);
  vec3 rr=reflect(rd,n);vec3 am=entorno(rr,ro_)*mix(1.,.12,step(rr.y,0.)*(1.-A));
  if(id==30.&&n0.y>.5){float tt=.03;vec2 hh;for(int i=0;i<60;i++){hh=map(p+n0*.004+rr*tt);if(hh.x<.003||tt>2.2)break;tt+=hh.x;}
   if(hh.x<.003)am=mix(refl(hh.y)*.75,am,smoothstep(.1,1.7,tt)*.7);}
  col+=bl*am*brdfAmb(f0,ro_,nv)*mix(A,1.,.25)*1.25;
  al=1.;t=min(t,1e3);
 } else if(tf<14.){vec3 p=ro+rd*tf;float s=sombra(p+vec3(0,.004,0),L,6.),A=ao(p,vec3(0,1,0));float q=map(p+vec3(0,.06,0)).x;
  al=clamp((1.-s)*.42+(1.-A)*.6,0.,.8);al*=smoothstep(3.6,2.4,length(p.xz*vec2(1.15,.85)));col=vec3(.012,.018,.035);t=tf;}
 if(bt>0.&&t>bt+.09){col=vec3(.035,.022,.035);al=1.;t=bt;}
 col=pow(aces(col*1.02),vec3(1./2.2));
 // red
 float tn=-ro.z/rd.z;if(tn>0.&&tn<t){vec3 c;vec3 q=ro+rd*tn;float a=red(q,c);if(a>0.){c=pow(c,vec3(1./2.2));col=c*a+col*al*(1.-a);al=a+al*(1.-a);O=vec4(col,al);return;}}
 O=vec4(col*al,al);
}`;
const V=(x,y,z)=>[x,y,z],add=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k),sub=(a,b)=>add(a,b,-1),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),len=a=>Math.sqrt(dot(a,a)),norm=a=>a.map(v=>v/len(a)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function ik(a,c,l1,l2,pole){let d=sub(c,a),L=len(d);const m=(l1+l2)*.995;if(L>m){c=add(a,d,m/L);d=sub(c,a);L=m;}const n=norm(d),x=(l1*l1-l2*l2+L*L)/(2*L),h=Math.sqrt(Math.max(l1*l1-x*x,0));const q=norm(sub(pole,n.map(v=>v*dot(pole,n))));return [add(add(a,n,x),q,h),c];}
// interpolación periódica suave (Catmull-Rom) entre claves [u, ...valores]
function clave(K,u){u=((u%1)+1)%1;const n=K.length;let i=0;while(i<n-1&&K[i+1][0]<=u)i++;const g=j=>{const k=K[((j%n)+n)%n];return [k[0]+Math.floor(j/n),...k.slice(1)]};const p0=g(i-1),p1=g(i),p2=g(i+1),p3=g(i+2),s=(u-p1[0])/(p2[0]-p1[0]);
 return p1.slice(1).map((_,k)=>{k++;const m1=(p2[k]-p0[k])/(p2[0]-p0[0])*(p2[0]-p1[0]),m2=(p3[k]-p1[k])/(p3[0]-p1[0])*(p2[0]-p1[0]);const s2=s*s,s3=s2*s;return (2*s3-3*s2+1)*p1[k]+(s3-2*s2+s)*m1+(-2*s3+3*s2)*p2[k]+(s3-s2)*m2;});}
// mano derecha x,y,z · giro del torso · desplazamiento x · altura · mano izquierda x,y,z
const GOLPE=[[0,-.36,1.06,.52, .1, .0,.0, .3,1.1,.36],[.1,-.12,1.28,.56, .42, .03,.012, .27,1.08,.26],[.32,-.24,1.08,.46, .06, .02,-.012, .24,1.07,.42],[.56,-.3,1.05,.42,-.04,-.01,.004, .25,1.08,.43],[.82,-.5,.96,.06,-.5,-.03,-.03, .3,1.16,.44]];
function persona(u,zc,dir,fem,xc){const esc=fem?.95:1.02,an=fem?.142:.176;
 const [hx,hy,hz,tw,sx,sy,lx,ly,lz]=clave(GOLPE,u);
 const pel=V(sx,.85+sy,-.03),rot=(p,c,a)=>{const q=sub(p,c),C=Math.cos(a),S=Math.sin(a);return add(c,[q[0]*C+q[2]*S,q[1],-q[0]*S+q[2]*C])};
 const ch=V(sx*1.1,1.2+sy,.085),nk=V(sx*1.15,1.405+sy,.165),hd=V(sx*1.1,1.545+sy,.225);
 const shR=rot(V(sx*1.1-an,1.35+sy,.125),ch,tw),shL=rot(V(sx*1.1+an,1.35+sy,.125),ch,tw);
 const cR=norm(sub(shR,shL)),wR=norm(rot(V(-1,0,0),V(0,0,0),tw*.4));
 const [elR,haR]=ik(shR,V(hx+sx,hy+sy,hz),.28,.25,V(-.55,-1,-.35)),[elL,haL]=ik(shL,V(lx+sx,ly+sy,lz),.28,.25,V(.55,-1,-.35));
 const hipR=add(pel,wR,.095),hipL=add(pel,wR,-.095);
 const anR=V(-.25,.085,-.1),anL=V(.25,.085,.1);
 const [knR]=ik(hipR,anR,.42,.41,V(-.25,0,1)),[knL]=ik(hipL,anL,.42,.41,V(.25,0,1));
 const toR=V(-.33,.05,.05),toL=V(.31,.05,.27);
 const hf=norm(V(-.05-tw*.1,-.16,1)),hr=norm(cross(hf,V(0,1,0))),hu=cross(hr,hf);
 const fa=norm(sub(haR,elR)),pn=norm(V(.25*tw+.12,-.18,1));let up=norm(add(add(fa.map(v=>v*.75),V(-.55,.35,0)),pn,-dot(add(fa.map(v=>v*.75),V(-.55,.35,0)),pn)));
 const grip=add(haR,fa,.05),pc=add(grip,up,.13);
 const P=[pel,ch,nk,hd,shR,elR,haR,shL,elL,haL,hipR,knR,anR,toR,hipL,knL,anL,toL].map(p=>[p[0]*dir*esc+xc,p[1]*esc,p[2]*dir*esc+zc]);
 const D=v=>[v[0]*dir,v[1],v[2]*dir];
 return [...P,D(hf),D(hu),D(hr),[pc[0]*dir*esc+xc,pc[1]*esc,pc[2]*dir*esc+zc],D(pn),D(up),D(wR),D(cR)];
}
let FIG=[0,1];
function escena(t){const A=u=>persona(u,-1.98,1,FIG[0],.2),B=u=>persona(u,1.98,-1,FIG[1],-.22);
 const a=A(t),b=B(t+.5),pa=add(A(0)[21],[0,0,.03]),pb=add(B(0)[21],[0,0,-.03]);
 const arc=(p,q,s,h)=>add(add(p,sub(q,p),s),[0,4*h*s*(1-s),0]);let ball;const bz=.86,y=.787;const med=(p,q,z)=>{const s=(z-p[2])/(q[2]-p[2]);return [p[0]+(q[0]-p[0])*s,y,z]};
 const T=t%1;const m1=med(pa,pb,bz),m2=med(pb,pa,-bz);
 if(T<.3)ball=arc(pa,m1,T/.3,.2);else if(T<.5)ball=arc(m1,pb,(T-.3)/.2,.05);else if(T<.8)ball=arc(pb,m2,(T-.5)/.3,.2);else ball=arc(m2,pa,(T-.8)/.2,.05);
 return {J:[...a,...b].flat(),ball};}
const CAM={salon:{ro:[.75,3.3,6.3],ta:[-.06,.6,.2],foc:1.78},lado:{ro:[-7.6,2.35,.9],ta:[0,.8,.04],foc:3.5},cara:{ro:[.6,1.75,-.3],ta:[.15,1.35,-1.9],foc:1.9},cara2:{ro:[-1.6,1.6,.2],ta:[-.2,1.3,1.9],foc:1.9}};
let gl,pr,cv;
function init(){cv=document.createElement('canvas');gl=cv.getContext('webgl2',{premultipliedAlpha:true,preserveDrawingBuffer:true,antialias:false});const mk=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));return o};
 pr=gl.createProgram();gl.attachShader(pr,mk(gl.VERTEX_SHADER,'#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}'));gl.attachShader(pr,mk(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr));gl.useProgram(pr);}
async function cuadro(ctx,x,y,w,h,cam,t,gente=1,aa=2){if(!gl)init();const W=w*aa,H=h*aa;if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H;}gl.viewport(0,0,W,H);const U=n=>gl.getUniformLocation(pr,n),c=CAM[cam],e=escena(t);
 gl.uniform2f(U('R'),W,H);gl.uniform2f(U('off'),0,0);gl.uniform3fv(U('ro'),c.ro);gl.uniform3fv(U('ta'),c.ta);gl.uniform1f(U('foc'),c.foc);gl.uniform1f(U('gente'),gente);gl.uniform2f(U('fem'),...FIG);gl.uniform3fv(U('ball'),e.ball);gl.uniform3fv(U('J'),e.J);
 gl.enable(gl.SCISSOR_TEST);const T=6;for(let i=0;i<T;i++){gl.scissor(0,Math.floor(H*i/T),W,Math.ceil(H/T)+1);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLES,0,3);gl.finish();}
 ctx.imageSmoothingQuality='high';ctx.drawImage(cv,x,y,w,h);await new Promise(r=>setTimeout(r));}
async function guardar(c,n,q=.85){const b=await new Promise(r=>c.toBlob(r,n.endsWith('.png')?'image/png':'image/webp',q));await fetch('/'+n,{method:'POST',body:b});return b.size;}
async function prueba(lista,w,h,fondo='#dbe7f1',n='prueba.png'){const c=document.createElement('canvas');c.width=w*lista.length;c.height=h;const x=c.getContext('2d');x.fillStyle=fondo;x.fillRect(0,0,c.width,h);const t0=performance.now();for(let i=0;i<lista.length;i++)await cuadro(x,i*w,0,w,h,...lista[i]);return [Math.round(performance.now()-t0),await guardar(c,n)];}

async function hoja(cam,w,h,cols,filas,n,q){const c=document.createElement('canvas');c.width=w*cols;c.height=h*filas;const x=c.getContext('2d'),N=cols*filas;for(let i=0;i<N;i++)await cuadro(x,(i%cols)*w,Math.floor(i/cols)*h,w,h,cam,i/N,1,3);return guardar(c,n,q);}
async function sola(cam,w,h,n,q){const c=document.createElement('canvas');c.width=w;c.height=h;await cuadro(c.getContext('2d'),0,0,w,h,cam,0,0,3);return guardar(c,n,q);}
