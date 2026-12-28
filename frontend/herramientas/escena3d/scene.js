const FS=`#version 300 es
precision highp float; precision highp int;
out vec4 O; uniform vec2 R; uniform vec3 ro,ta,ball; uniform float foc,gente; uniform vec2 off; uniform vec3 J[52];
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
void persona(int o,vec3 p,float base,inout vec2 r){
 float bd=cap(p,vec3(J[o].x,.2,J[o].z),J[o+3],.62); if(bd>.35){r.x=min(r.x,bd);return;}
 bool B=o>0;
 // cabeza
 vec3 h=hl(o,p);
 float s=ell(h-vec3(0,.025,-.012),vec3(.076,.097,.096));
 s=smin(s,ell(h-vec3(0,-.045,.022),vec3(.054,.062,.062)),.05);
 s=smin(s,ell(h-vec3(0,-.092,.052),vec3(.022,.016,.018)),.03);
 s=smin(s,cone(h,vec3(0,.018,.088),vec3(0,-.02,.108),.007,.012),.016);
 vec3 hs=vec3(abs(h.x),h.yz);
 s=smin(s,ell(hs-vec3(.033,-.018,.066),vec3(.022,.018,.018)),.02);
 s=smin(s,ell(hs-vec3(.026,.03,.08),vec3(.022,.006,.008)),.012);
 s=max(s,-(length(hs-vec3(.03,.012,.099))-.014));
 s=min(s,length(hs-vec3(.029,.012,.077))-.0135);
 s=smin(s,ell(h-vec3(0,-.053,.082),vec3(.02,.008,.012)),.01);
 s=smin(s,ell(hs-vec3(.079,-.002,-.008),vec3(.009,.027,.017)),.008);
 s=smin(s,cone(p,J[o+3]-J[o+19]*.055-J[o+18]*.02,J[o+2]-vec3(0,.03,0),.047,.056),.03);
 // brazos
 float bz=B?.82:.92;
 for(int k=0;k<2;k++){int i=o+4+k*3;vec3 S=J[i],E=J[i+1],H=J[i+2];vec3 f=normalize(H-E);
  float a=cone(p,S,E,.047*bz,.036*bz); a=smin(a,cap(p,mix(S,E,.35),mix(S,E,.6),.044*bz),.05);
  a=smin(a,cone(p,E,H,.036*bz,.023*bz),.03); a=smin(a,cap(p,mix(E,H,.18),mix(E,H,.42),.038*bz),.05);
  a=max(a,dot(mix(S,E,.46)-p,normalize(E-S)));
  vec3 g=k==0?J[o+23]:normalize(f+vec3(0,-.25,0));
  a=smin(a,cap(p,H+f*.02,H+f*.065,.028*bz),.03);
  if(k==0){a=smin(a,cap(p,H+f*.05+J[o+22]*.03-g*.02,H+f*.05+J[o+22]*.03+g*.035,.017),.02);}
  else {vec3 c=normalize(cross(f,vec3(0,1,0)));for(int m=0;m<4;m++){float w=(float(m)-1.5)*.017;a=smin(a,cap(p,H+f*.07+c*w,H+f*.125+c*w*1.25-vec3(0,.028,0),.0085),.012);}
   a=smin(a,cap(p,H+f*.03+c*.02,H+f*.08+c*.045,.0095),.015);}
  s=min(s,a);}
 // piernas
 for(int k=0;k<2;k++){int i=o+10+k*4;vec3 H=J[i],K=J[i+1],A=J[i+2],T=J[i+3];vec3 fw=normalize(vec3(T.x-A.x,0.,T.z-A.z));
  float l=cone(p,H,K,.085*bz,.052*bz); l=smin(l,length(p-K-fw*.012)-.05*bz,.03);
  l=smin(l,cone(p,K,A,.047*bz,.032*bz),.04); l=smin(l,cap(p,mix(K,A,.18)-fw*.022,mix(K,A,.42)-fw*.018,.044*bz),.06);
  U(r,l,p.y<.19&&l<.02?base+7.:base+1.);
  // media y zapatilla
  U(r,cap(p,A+vec3(0,.0,0),mix(A,K,.24),.041*bz),base+7.);
  vec3 q=p-A;float z=dot(q,fw),x=dot(q,vec3(fw.z,0.,-fw.x)),y=p.y;
  float sh=ell(vec3(x,y-.05,z-.045),vec3(.046,.05,.135)); sh=smin(sh,cap(vec3(x,y,z),vec3(0,.055,-.02),vec3(0,.1,-.005),.043),.05); sh=max(sh,-y+.004);
  U(r,sh,base+4.);
 }
 U(r,s,base+1.);
 // ropa
 vec3 wR=J[o+24],cR=J[o+25];
 float w=B?.88:1.;
 float t=cap(p,J[o+1]-cR*.085*w,J[o+1]+cR*.085*w,.108*w);
 t=smin(t,cap(p,mix(J[o],J[o+1],.45)-cR*.06*w,mix(J[o],J[o+1],.45)+cR*.06*w,.1*w),.12);
 t=smin(t,cap(p,J[o]-wR*.07*w+vec3(0,.035,0),J[o]+wR*.07*w+vec3(0,.035,0),.112*w),.1);
 t=smin(t,cap(p,J[o+4]*.93+J[o+7]*.07,J[o+7]*.93+J[o+4]*.07,.053*w),.08);
 for(int k=0;k<2;k++){int i=o+4+k*3;vec3 S=J[i],E=J[i+1],d=normalize(E-S);float a=cone(p,S,mix(S,E,.62),.058*w,.064*w);a=max(a,dot(p-mix(S,E,.56),d));t=smin(t,a,.05);}
 t=max(t,-(length((p-J[o+2]-vec3(0,.015,0))*vec3(1,.8,1))-.066));
 float fold=(noi(p*vec3(13.,7.,13.)+base)-.5)*.013+(noi(p*vec3(31.,14.,31.))-.5)*.004;
 U(r,(t+fold)*.85,base+2.);
 float c=cap(p,J[o]-wR*.07*w-vec3(0,.03,0),J[o]+wR*.07*w-vec3(0,.03,0),.112*w);
 for(int k=0;k<2;k++){int i=o+10+k*4;vec3 H=J[i],K=J[i+1],d=normalize(K-H);float a=cone(p,H,mix(H,K,.8),.1*w,.098*w);a=max(a,dot(p-mix(H,K,.66),d));c=smin(c,a,.045);}
 U(r,(c+fold*1.1)*.85,base+3.);
 // pelo
 float pe=ell(h-vec3(0,.036,-.018),vec3(.084,.1,.1));
 float cara=max(h.z-.048-.25*max(h.y-.06,0.)*0.,0.);
 float corte=dot(h-vec3(0,.068,.075),normalize(vec3(0,-.62,1.)));
 pe=max(pe,corte); pe=max(pe,-(h.y+.05-smoothstep(.03,-.06,h.z)*(B?.05:.012)));
 pe=max(pe,-(ell(hs-vec3(.085,-.012,.03),vec3(.03,.05,.042))));
 pe+=(noi(h*vec3(120.,34.,60.))-.5)*.007;
 if(B){float co=cap(p,J[o+3]-J[o+18]*.105+J[o+19]*.045,J[o+3]-J[o+18]*.13+J[o+19]*.03,.03);co=smin(co,cone(p,J[o+3]-J[o+18]*.14+J[o+19]*.02,J[o+3]-J[o+18]*.165-J[o+19]*.13+J[o+20]*.02,.034,.012),.03);co+=(noi(h*vec3(110.,22.,70.))-.5)*.008;pe=smin(pe,co,.02);}
 U(r,pe*.8,base+5.);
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
 if(gente>.5){persona(0,p,0.,r);persona(26,p,10.,r);U(r,length(p-ball)-.027,32.);}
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
void main(){
 vec2 uv=(gl_FragCoord.xy+off-.5*R)/R.y; vec3 f=normalize(ta-ro),ri=normalize(cross(f,vec3(0,1,0))),u=cross(ri,f);
 vec3 rd=normalize(f*foc+uv.x*ri+uv.y*u);
 float t=1.;vec2 h;bool ok=false;float tf=rd.y<0.?-ro.y/rd.y:1e3;
 for(int i=0;i<190;i++){h=map(ro+rd*t);if(h.x<.0006*t*.5){ok=true;break;}t+=h.x*.82;if(t>min(tf,14.))break;}
 vec3 L=normalize(vec3(-.42,1.,.38)),L2=normalize(vec3(.75,.45,-.55));
 vec3 col=vec3(0);float al=0.;
 if(ok){vec3 p=ro+rd*t;h=map(p);vec3 n=nor(p,.0012);float id=h.y;vec3 V=-rd;
  float per=id>=10.&&id<20.?1.:0.;float m=id<20.?id-10.*per:id;int o=per>.5?26:0;
  vec3 a=vec3(.5);float ro_=.6,sp=.25,sss=0.;
  if(m==1.){a=per>.5?lin(vec3(.86,.63,.5)):lin(vec3(.66,.43,.31));a*=.94+.12*noi(p*60.);sss=1.;ro_=.58;sp=.2;
   vec3 q=hl(o,p);vec3 qs=vec3(abs(q.x),q.yz);
   if(length(q)<.16&&q.z>.03){
    float e=length((qs-vec3(.029,.012,.088)).xy/vec2(.0138,.0056));
    if(e<1.){a=vec3(.55);float ir=length(qs.xy-vec2(.029,.0125));a=mix(a,per>.5?vec3(.08,.05,.03):vec3(.05,.025,.015),smoothstep(.0072,.0058,ir));a=mix(a,vec3(.004),smoothstep(.0034,.0026,ir));sp=.5;ro_=.2;sss=0.;}
    else a*=1.-.55*smoothstep(1.3,1.,e);
    float ce=length((qs-vec3(.031,.034+.12*(.03-qs.x)*-.3,.09)).xy/vec2(.02,.0045));a=mix(a,vec3(.03,.018,.012),.85*smoothstep(1.15,.7,ce));
    float bo=length((q-vec3(0,-.053,.09)).xy/vec2(.022,.0075));a=mix(a,a*vec3(1.,.55,.52),.8*smoothstep(1.15,.7,bo));a*=1.-.5*smoothstep(.0022,.0008,abs(q.y+.053))*step(abs(q.x),.02);
    a=mix(a,a*vec3(1.12,.86,.82),.5*smoothstep(.035,.0,length(qs-vec3(.04,-.022,.075))));}
  }
  if(m==2.){a=per>.5?lin(vec3(.05,.62,.54)):lin(vec3(.97,.47,.08));vec3 c=J[o+25];float lat=abs(dot(p-J[o+1],c));float band=smoothstep(.004,.0,abs(abs(dot(p-J[o+1],normalize(J[o+2]-J[o])))-.012)-.006);
   a=mix(a,vec3(.85),.0*band);a=mix(a,a*.35,smoothstep(.118,.13,lat)*step(dot(p-J[o+1],vec3(0,1,0)),.03));a*=.92+.16*noi(p*vec3(300.));ro_=.85;sp=.08;}
  if(m==3.){a=lin(vec3(.09,.12,.2));vec3 w=J[o+24];float lat=abs(dot(p-J[o],w));a=mix(a,vec3(.75),smoothstep(.012,.008,abs(lat-.165)));a*=.9+.2*noi(p*300.);ro_=.8;sp=.1;}
  if(m==4.){a=mix(vec3(.82),per>.5?lin(vec3(.05,.55,.5)):lin(vec3(.95,.42,.05)),smoothstep(.45,.6,noi(p*vec3(9.,26.,9.)+3.*per))*step(.03,p.y));if(p.y<.022)a=vec3(.9);ro_=.5;}
  if(m==5.){vec3 q=hl(o,p);float st=noi(q*vec3(260.,30.,90.));a=(per>.5?lin(vec3(.36,.2,.11)):lin(vec3(.11,.08,.07)))*(.6+.8*st);ro_=.6;sp=.14;}
  if(m==6.){float s=dot(p-J[o+21],J[o+22]);float rr=length(p-J[o+21]);a=s>0.?lin(vec3(.8,.06,.09)):vec3(.02);if(abs(s)<.0045&&rr>.075)a=lin(vec3(.75,.55,.33));ro_=.5;sp=.4;}
  if(m==7.){a=vec3(.8);ro_=.9;sp=.05;}
  if(m==8.){a=lin(vec3(.7,.48,.28));}
  if(id==30.){a=lin(vec3(.06,.3,.72));if(n.y>.5){float b=min(.7625-abs(p.x),1.37-abs(p.z));a=mix(a,vec3(.92),smoothstep(.021,.018,b));a=mix(a,vec3(.88),smoothstep(.0135,.0105,abs(p.x)));}else a=lin(vec3(.05,.2,.5));a*=.97+.06*noi(p*400.);ro_=.28;sp=.5;}
  if(id==31.){a=lin(vec3(.2,.23,.29));ro_=.35;sp=.7;if(p.y<.05)a=vec3(.015);}
  if(id==33.){a=lin(vec3(.12,.14,.18));sp=.5;}
  if(id==32.){a=vec3(1.);ro_=.4;}
  float d=max(dot(n,L),0.),sh=sombra(p+n*.004,L,11.),A=ao(p,n);
  float wr=clamp((dot(n,L)+.35)/1.35,0.,1.);
  vec3 k=vec3(1.,.95,.87)*3.1;
  vec3 dif=k*mix(vec3(d*sh),vec3(wr*mix(sh,1.,.12))*vec3(1.05,.93,.88),sss*.6);
  dif+=vec3(.52,.62,.8)*(.55+.45*n.y)*A*1.05; dif+=vec3(.5,.36,.26)*max(-n.y*.5+.35,0.)*A*.5;
  dif+=vec3(.6,.75,1.)*max(dot(n,L2),0.)*.75*A;
  col=a*dif*.5;
  vec3 H=normalize(L+V);float g=exp2(10.*(1.-ro_)+1.);float fr=.04+.96*pow(1.-max(dot(n,V),0.),5.);
  col+=k*sp*pow(max(dot(n,H),0.),g)*(g+8.)/60.*d*sh*.35;
  col+=vec3(.6,.75,1.)*fr*sp*A*.9*(.5+.5*reflect(rd,n).y);
  if(id==30.&&n.y>.5){vec3 rr=reflect(rd,n);float s=0.;float tt=.03;vec2 hh;for(int i=0;i<50;i++){hh=map(p+n*.004+rr*tt);if(hh.x<.003){s=1.;break;}tt+=hh.x;if(tt>2.)break;}col*=1.-.3*s*smoothstep(1.4,.0,tt);col+=vec3(.6,.72,.95)*.05*(1.-s);}
  al=1.;t=min(t,1e3);
 } else if(tf<14.){vec3 p=ro+rd*tf;float s=sombra(p+vec3(0,.004,0),L,6.),A=ao(p,vec3(0,1,0));float q=map(p+vec3(0,.06,0)).x;
  al=clamp((1.-s)*.42+(1.-A)*.6,0.,.8);al*=smoothstep(3.6,2.4,length(p.xz*vec2(1.15,.85)));col=vec3(.012,.018,.035);t=tf;}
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
function persona(u,zc,dir,esc,xc){
 const [hx,hy,hz,tw,sx,sy,lx,ly,lz]=clave(GOLPE,u);
 const pel=V(sx,.85+sy,-.03),rot=(p,c,a)=>{const q=sub(p,c),C=Math.cos(a),S=Math.sin(a);return add(c,[q[0]*C+q[2]*S,q[1],-q[0]*S+q[2]*C])};
 const ch=V(sx*1.1,1.2+sy,.085),nk=V(sx*1.15,1.405+sy,.165),hd=V(sx*1.1,1.545+sy,.225);
 const shR=rot(V(sx*1.1-.168,1.35+sy,.125),ch,tw),shL=rot(V(sx*1.1+.168,1.35+sy,.125),ch,tw);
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
function escena(t){const A=u=>persona(u,-1.98,1,1,.2),B=u=>persona(u,1.98,-1,.96,-.22);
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
 gl.uniform2f(U('R'),W,H);gl.uniform2f(U('off'),0,0);gl.uniform3fv(U('ro'),c.ro);gl.uniform3fv(U('ta'),c.ta);gl.uniform1f(U('foc'),c.foc);gl.uniform1f(U('gente'),gente);gl.uniform3fv(U('ball'),e.ball);gl.uniform3fv(U('J'),e.J);
 gl.enable(gl.SCISSOR_TEST);const T=6;for(let i=0;i<T;i++){gl.scissor(0,Math.floor(H*i/T),W,Math.ceil(H/T)+1);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLES,0,3);gl.finish();}
 ctx.imageSmoothingQuality='high';ctx.drawImage(cv,x,y,w,h);await new Promise(r=>setTimeout(r));}
async function guardar(c,n,q=.85){const b=await new Promise(r=>c.toBlob(r,n.endsWith('.png')?'image/png':'image/webp',q));await fetch('/'+n,{method:'POST',body:b});return b.size;}
async function prueba(lista,w,h,fondo='#dbe7f1',n='prueba.png'){const c=document.createElement('canvas');c.width=w*lista.length;c.height=h;const x=c.getContext('2d');x.fillStyle=fondo;x.fillRect(0,0,c.width,h);const t0=performance.now();for(let i=0;i<lista.length;i++)await cuadro(x,i*w,0,w,h,...lista[i]);return [Math.round(performance.now()-t0),await guardar(c,n)];}

async function hoja(cam,w,h,cols,filas,n,q){const c=document.createElement('canvas');c.width=w*cols;c.height=h*filas;const x=c.getContext('2d'),N=cols*filas;for(let i=0;i<N;i++)await cuadro(x,(i%cols)*w,Math.floor(i/cols)*h,w,h,cam,i/N,1,3);return guardar(c,n,q);}
async function sola(cam,w,h,n,q){const c=document.createElement('canvas');c.width=w;c.height=h;await cuadro(c.getContext('2d'),0,0,w,h,cam,0,0,3);return guardar(c,n,q);}
