/* Interior del coliseo: gradas curvas con público, valla luminosa y reflectores */
const FC=`#version 300 es
precision highp float; out vec4 O; uniform vec2 R;
const float R0=21.,D=.95,HR=.52;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float cap(vec3 p,vec3 a,vec3 b,float r){vec3 q=p-a,d=b-a;float h=clamp(dot(q,d)/dot(d,d),0.,1.);return length(q-d*h)-r;}
float alt(float k){if(k<0.)return 0.;if(k<10.)return 1.5+k*HR;if(k<12.)return 1.5+10.*HR;return 1.5+10.*HR+2.1+(k-12.)*HR*1.15;}
vec2 pol(vec3 p){vec2 q=p.xz*vec2(.6,1.);return vec2(length(q),atan(q.x,-q.y));}
const float PAS=.2094;
float pasillo(float a){return abs(mod(a+PAS*.5,PAS)-PAS*.5);}
// id: 1 cemento 2 persona(ropa) 3 piel 4 pelo 5 piso 6 valla 7 baranda
vec3 map(vec3 p){vec2 c=pol(p);float k=floor((c.x-R0)/D);vec3 r=vec3(1e3,0.,0.);
 if(k<0.){r=vec3(min(p.y,1e3),5.,0.);float w=max(R0-c.x,0.);if(p.y<1.5){if(w<r.x)r=vec3(w,6.,0.);}else{float d=length(vec2(w,p.y-1.5));if(d<r.x)r=vec3(d,6.,0.);}return r;}
 k=min(k,24.);float h=alt(k),hn=alt(k+1.);r=vec3(p.y-h,1.,k);float w=R0+(k+1.)*D-c.x;if(k<24.){float d=p.y<hn?w:length(vec2(w,p.y-hn));if(d<r.x)r=vec3(d,1.,k);}
 if(k>=10.&&k<12.)return r;
 float rm=R0+(k+.55)*D,an=.62/rm;float i=floor(c.y/an);
 for(int m=-1;m<=1;m++){float ii=i+float(m);float ca=(ii+.5)*an;float hs=h1(vec2(ii+3.,k*7.+1.));if(hs<.07||pasillo(ca)*rm<.72)continue;
  float h2=h1(vec2(ii*3.1,k+9.)),h3=h1(vec2(ii+17.,k*2.3));
  vec3 q=vec3((c.y-ca)*rm+(h2-.5)*.1,p.y-h-(h3-.5)*.1,-(c.x-rm));bool pie=h3>.9;if(pie)q.y-=.32;
  float t=cap(q,vec3(-.1,.62,0),vec3(.1,.62,0),.13);t=min(t,cap(q,vec3(0,.3,0),vec3(0,.6,0),.18));
  t=min(t,cap(q,vec3(-.1,.28,.05),vec3(-.12,.25,.4),.09));t=min(t,cap(q,vec3(.1,.28,.05),vec3(.12,.25,.4),.09));
  if(pie){t=min(t,cap(q,vec3(-.12,.25,0),vec3(-.12,-.3,0),.09));t=min(t,cap(q,vec3(.12,.25,0),vec3(.12,-.3,0),.09));}
  float b=1e3;if(h2>.72){b=min(cap(q,vec3(-.22,.66,0),vec3(-.32,1.05,.08),.05),cap(q,vec3(.22,.66,0),vec3(.32,1.05,.08),.05));}else b=min(cap(q,vec3(-.23,.62,0),vec3(-.14,.36,.28),.055),cap(q,vec3(.23,.62,0),vec3(.14,.36,.28),.055));
  float ca2=length((q-vec3(0,.93,.03))*vec3(1.12,.92,1.))-.115;float pe=length((q-vec3(0,.965,-.015))*vec3(1.05,1.,1.))-.125;pe=max(pe,q.z-.07-.6*(q.y-.99));
  float s=ii+100.*k;if(t<r.x)r=vec3(t,2.,s);if(min(b,ca2)<r.x)r=vec3(min(b,ca2),3.,s);if(pe<r.x)r=vec3(pe,4.,s);}
 if(k>=12.&&k<13.){float d=length(vec2(c.x-(R0+12.*D+.08),p.y-h-.95))-.035;if(d<r.x)r=vec3(d,7.,0.);}
 return r;}
vec3 nor(vec3 p){vec2 k=vec2(1,-1);float e=.01;return normalize(k.xyy*map(p+k.xyy*e).x+k.yyx*map(p+k.yyx*e).x+k.yxy*map(p+k.yxy*e).x+k.xxx*map(p+k.xxx*e).x);}
float som(vec3 o,vec3 d){float t=.06,r=1.;for(int i=0;i<30;i++){float h=map(o+d*t).x;r=min(r,6.*h/t);if(r<.02)break;t+=clamp(h*.6,.04,.4);if(t>5.)break;}return clamp(r,0.,1.);}
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
float no(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);float z=i.z*17.3;
 float a=mix(mix(h1(i.xy+z),h1(i.xy+vec2(1,0)+z),f.x),mix(h1(i.xy+vec2(0,1)+z),h1(i.xy+vec2(1,1)+z),f.x),f.y);z+=17.3;
 return mix(a,mix(mix(h1(i.xy+z),h1(i.xy+vec2(1,0)+z),f.x),mix(h1(i.xy+vec2(0,1)+z),h1(i.xy+vec2(1,1)+z),f.x),f.y),f.z);}
float fb(vec3 p){return no(p)*.5+no(p*2.1+5.)*.3+no(p*4.3+9.)*.2;}
// PBR: relieve y rugosidad de cemento y piso vinílico
float alto(float m,vec3 p){return m==1.?fb(p*5.)*.05+no(p*21.)*.012:m==5.?no(vec3(p.xz*9.,1.))*.004+no(vec3(p.xz*1.3,4.))*.02:m==2.?fb(p*11.)*.03:0.;}
vec3 relieve(float m,vec3 p,vec3 n){float e=.02,h=alto(m,p);vec3 g=(vec3(alto(m,p+vec3(e,0,0)),alto(m,p+vec3(0,e,0)),alto(m,p+vec3(0,0,e)))-h)/e;return normalize(n-(g-n*dot(g,n)));}
float ggx(vec3 n,vec3 V,vec3 L,float r){vec3 H=normalize(L+V);float a=r*r,nl=max(dot(n,L),0.),nv=max(dot(n,V),.03),nh=max(dot(n,H),0.);float d=nh*nh*(a*a-1.)+1.;return a*a/(3.14159*d*d)*.5/max(mix(2.*nl*nv,nl+nv,a),1e-3)*nl;}
vec3 material(vec3 h,vec3 p,out float em){vec2 c=pol(p);vec3 a=vec3(.2);em=0.;float h2=h1(vec2(h.z*.37,h.z*1.7));
  if(h.y==1.){a=lin(vec3(.24,.28,.38));if(pasillo(c.y)*c.x<.55)a=lin(vec3(.4,.43,.5));if(h.z>=10.&&h.z<12.)a=lin(vec3(.17,.21,.32));}
  if(h.y==2.){float g=h1(vec2(fract(h.z*.618034),fract(h.z*.0713)+3.7));a=g<.16?lin(vec3(.4,.44,.52)):g<.26?lin(vec3(.93,.36,.04)):g<.46?lin(vec3(.12,.36,.8)):g<.62?lin(vec3(.88,.88,.9)):g<.74?lin(vec3(.07,.6,.53)):g<.84?lin(vec3(.75,.12,.18)):g<.93?lin(vec3(.16,.18,.24)):lin(vec3(.9,.78,.25));}
  if(h.y==2.)a=mix(a,vec3(dot(a,vec3(.3,.6,.1))),.22);
  if(h.y==3.)a=mix(lin(vec3(.45,.29,.2)),lin(vec3(.88,.67,.54)),h2);
  if(h.y==4.)a=mix(lin(vec3(.06,.045,.04)),lin(vec3(.4,.25,.13)),h2*h2*h2);
  if(h.y==5.){a=lin(vec3(.13,.19,.31));}
  if(h.y==6.){a=lin(vec3(.05,.08,.15));if(p.y>.3&&p.y<1.25){float x=c.y*c.x/3.2;float z=fract(x);float al=step(.5,fract(x*.5));vec3 k=mix(lin(vec3(.05,.27,.85)),lin(vec3(.98,.5,.08)),al);float q=abs(z-.5);float bol=smoothstep(.17,.15,length(vec2((z-.5)*3.2,p.y-.78)*vec2(1.,1.))*.55);k=mix(k,vec3(.95),bol);a=k*.6;em=.5*smoothstep(.49,.48,q);}else if(p.y>1.4)a=vec3(.7);}
  if(h.y==7.)a=vec3(.6);
 return a;}
void main(){vec2 uv=(gl_FragCoord.xy-.5*R)/R.y;vec3 ro=vec3(0,6.4,9.),ta=vec3(0,6.1,-20.);vec3 f=normalize(ta-ro),ri=normalize(cross(f,vec3(0,1,0))),u=cross(ri,f);vec3 rd=normalize(f*1.3+uv.x*ri+uv.y*u);
 float t=.5;vec3 h;bool ok=false;for(int i=0;i<420;i++){vec3 p=ro+rd*t;if(p.y>24.)break;h=map(p);if(h.x<.0012*t){ok=true;break;}t+=min(h.x*.5,.6);if(t>95.)break;}
 vec3 col=vec3(0);
 if(ok){vec3 p=ro+rd*t;h=map(p);vec3 n=nor(p);vec2 c=pol(p);vec3 L=normalize(vec3(p.x*-.35,16.,-p.z*.6+3.)-vec3(0,p.y,0));
  float s=som(p+n*.03,L);float em;vec3 a=material(h,p,em);vec3 n0=n;n=relieve(h.y,p,n);if(h.y==1.)a*=.62+.7*fb(p*4.);if(h.y==5.)a*=.9+.2*fb(vec3(p.xz*.9,2.));
  float dif=max(dot(n,L),0.)*s;float al=h.y==5.||h.y==6.?1.:clamp(.54-(p.y-1.)*.028,.13,.52);
  col=a*(dif*2.1*al*vec3(1.,.96,.9)+vec3(.2,.27,.42)*(.6+.4*n.y)*al)+a*em;
  if(h.y==5.){float q=length(p.xz*vec2(.6,1.)-vec2(0.,-2.))/21.;col*=mix(1.25,.5,q*q);
   // piso brillante: refleja la valla, las gradas y los reflectores
   vec3 am=vec3(0);for(int j=0;j<8;j++){vec3 w=vec3(h1(gl_FragCoord.xy*.013+float(j)),h1(gl_FragCoord.yx*.017+float(j)*3.),h1(gl_FragCoord.xy*.011+float(j)*7.))-.5;
    float ru=.05+.07*fb(vec3(p.xz*.7,8.));vec3 d=normalize(reflect(rd,n)+w*ru*vec3(1.,2.2,1.));d.y=abs(d.y);float tt=.1;vec3 hh=vec3(1e3),pp=p;for(int i=0;i<90;i++){pp=p+n0*.03+d*tt;hh=map(pp);if(hh.x<.02||tt>60.||pp.y>20.)break;tt+=min(hh.x*.6,1.2);}
    if(hh.x<.02){float e2;vec3 b=material(hh,pp,e2);am+=b*(.34+e2*1.3);}else am+=vec3(.02,.03,.06);}
   float fr=.05+.95*pow(1.-max(dot(n0,-rd),0.),5.);col+=am/8.*fr*1.5;}
  if(h.y==1.||h.y==7.||h.y==6.)col+=vec3(1.,.96,.9)*ggx(n,-rd,L,h.y==7.?.25:.5)*.12*s*al;
  col=mix(col,vec3(.018,.03,.06),1.-exp(-t*.012));
 } else {col=mix(vec3(.012,.02,.042),vec3(.004,.007,.016),clamp(uv.y*1.6,0.,1.));
  if(rd.y>0.){vec3 p=ro+rd*((19.-ro.y)/rd.y);if(length(p.xz)<80.){vec2 g=vec2(mod(p.x+3.5,7.)-3.5,mod(p.z+2.5,5.)-2.5);
   float tr=smoothstep(.16,.1,abs(g.y))+smoothstep(.1,.06,abs(g.x));col+=vec3(.03,.045,.07)*min(tr,1.);
   vec2 l=abs(vec2(mod(p.x+1.75,3.5)-1.75,g.y));float lam=smoothstep(.75,.7,l.x)*smoothstep(.3,.26,l.y)*step(length(p.xz*vec2(.55,1.)),34.);col+=vec3(1.,.97,.9)*lam*3.;}}
 }
 col=col*(2.51*col+.03)/(col*(2.43*col+.59)+.14);O=vec4(pow(clamp(col,0.,1.),vec3(1./2.2)),1.);}`;
async function coliseo(w,h,aa,n,q){const c=document.createElement('canvas');c.width=w*aa;c.height=h*aa;const g=c.getContext('webgl2',{preserveDrawingBuffer:true});const mk=(t,s)=>{const o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(o));return o};
 const p=g.createProgram();g.attachShader(p,mk(g.VERTEX_SHADER,'#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}'));g.attachShader(p,mk(g.FRAGMENT_SHADER,FC));g.linkProgram(p);g.useProgram(p);g.viewport(0,0,c.width,c.height);g.uniform2f(g.getUniformLocation(p,'R'),c.width,c.height);
 g.enable(g.SCISSOR_TEST);const T=24;for(let i=0;i<T;i++){g.scissor(0,Math.floor(c.height*i/T),c.width,Math.ceil(c.height/T)+1);g.drawArrays(g.TRIANGLES,0,3);g.finish();await new Promise(r=>setTimeout(r));}
 const o=document.createElement('canvas');o.width=w;o.height=h;const x=o.getContext('2d');x.imageSmoothingQuality='high';x.filter=`blur(${w/1500}px)`;x.drawImage(c,0,0,w,h);x.filter='none';
 // resplandor de los reflectores
 const b=document.createElement('canvas');b.width=w;b.height=h;const y=b.getContext('2d');y.filter=`brightness(.55) contrast(3) blur(${w/90}px)`;y.drawImage(o,0,0);x.globalCompositeOperation='lighter';x.globalAlpha=.55;x.drawImage(b,0,0);x.globalAlpha=1;
 const v=x.createRadialGradient(w/2,h*.6,h*.4,w/2,h*.6,w*.62);x.globalCompositeOperation='source-over';v.addColorStop(0,'rgba(4,8,18,0)');v.addColorStop(1,'rgba(4,8,18,.6)');x.fillStyle=v;x.fillRect(0,0,w,h);
 const px=o.getContext('2d').getImageData(w/2,h-2,1,1).data;return [await guardar(o,n,q),[...px]];}
