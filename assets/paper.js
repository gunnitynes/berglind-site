/* Watercolour paper. Pigment is really wet: it spreads, gathers at its edges and dries.
   One simulation covers the whole page, so paint scrolls with the things lying on it. */
(() => {
const cv=document.getElementById('paper'), calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const gl=cv.getContext('webgl2',{antialias:false,alpha:false}); const fl=gl&&(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float'));
const hex=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16)/255), K=h=>hex(h).map(v=>-Math.log(Math.max(.035,v)));
const PAPER={c:null,b:0}; let bare=null,coming,corner=[0,0],glass=null,look=[0,0],name={a:0,go:0,r:[0,0,1,1]},pools=[],A=PAPER,B=null,flood=null,vw=innerWidth,vh=innerHeight,dpr=1,q=[],wet=0;
const api=window.Paper={ok:!!gl,calm,
 // the sheet hangs in the corner of a room: two walls that meet in the middle of the screen. s: a point on the screen, p: the same point on the wall
 fold(on){corner[1]=on?1:0},
 // R: how much bigger things are at the edge of the screen than in the corner; S: their size at the edge; T: how steeply the walls run away. K: how many screens wide the two walls are together
 room(scroll=scrollY){ const ph=vw<700,R=ph?2:2.5,S=ph?1.45:1.55,T=ph?.55:.48,h=vw/2,a=(R-1)/h,m0=S/R,A=T*m0,K=1/(T*S),cx=K*h,E=vh*.45; return{R,cx,h,E,W:vw,H:vh,A,B:a*A,m0,S,K,wide:K*vw,scroll,wall:(x,y)=>{const d=Math.abs(x-h),m=1+a*d;return[cx+Math.sign(x-h)*d/(A*m),scroll+E+(y-E)/(m0*m)]},screen:(x,y)=>{const u=Math.abs(x-cx),w=Math.max(.05,1-u*a*A);return[h+Math.sign(x-cx)*u*A/w,E+m0*(y-scroll-E)/w]}} },
 // colour floods the sheet from a point on the screen; no colour = clean water
 // kind: 0 blooms from a point, 1 runs down in streams, 2 rises like a tide, 3 a blot on folded paper
 flood(color,x,y,ms=1150,r0=0,kind=0,each=null,band=null,to=null){ // to: how far down the next page will stand, so that its wash lies still when the page lands
  // band: [colour, width] of a wash that passes over and leaves clean paper behind it
  B={c:color,b:1e6}; if(!gl||calm){A=B;B=null;wake();return Promise.resolve()}
  return new Promise(done=>{ let e=false; const f=flood={to,x,y:y+scrollY,r0,kind,each,band,t0:performance.now(),ms,k:0,s:scrollY}; f.end=()=>{if(e)return;e=true;land();A={c:color,b:1e6};B=null;flood=null;wake();done()}; setTimeout(f.end,ms+500); wake() }) },
 // the page is ready: how far down does its wash reach
 // a pool of colour swells round whatever at() points to: [x,y,r] on the page
 hover(at,color){ pools.forEach(p=>p.go=0); if(at){ pools.push({at,c:K(color),r:0,go:1}); if(pools.length>3)pools.shift() } wake() },
 // the shape of the brushed letters: a pool of colour that reaches them leaves them the white of the paper
 text(c,x,y,w,h){ if(!gl)return; if(!c){name.go=0;wake();return} gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,name.t||(name.t=gl.createTexture()));gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,10241,9987);gl.texParameteri(gl.TEXTURE_2D,10240,9729);gl.texParameteri(gl.TEXTURE_2D,10242,33071);gl.texParameteri(gl.TEXTURE_2D,10243,33071);gl.activeTexture(gl.TEXTURE0);name.r=[x,y,w,h];name.a=0;name.go=1;wake() },
 // the title of a work is masked off: the wash flows round it and the letters stay bare paper. It belongs to the page that is on its way (set() or the end of a flood makes it the current one)
 // photo: [image, x, y, w, h] - then the letters are not bare paper but a window onto that picture
 sign(c,x,y,w,h,photo){ if(!gl)return; if(!c){coming=null;return} const t=gl.createTexture(); gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,10241,9987);gl.texParameteri(gl.TEXTURE_2D,10240,9729);gl.texParameteri(gl.TEXTURE_2D,10242,33071);gl.texParameteri(gl.TEXTURE_2D,10243,33071);gl.activeTexture(gl.TEXTURE0); if(coming&&coming!==bare)gl.deleteTexture(coming.t); const s=coming={t,r:[x,y,w,h]}; if(photo){ const[i,...r]=photo,up=()=>{ gl.activeTexture(gl.TEXTURE4); if(!glass){glass=gl.createTexture()} gl.bindTexture(gl.TEXTURE_2D,glass);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,i);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,10241,9987);gl.texParameteri(gl.TEXTURE_2D,10242,33648);gl.texParameteri(gl.TEXTURE_2D,10243,33648);gl.activeTexture(gl.TEXTURE0);s.g=r;wake() }; i.complete&&i.naturalWidth?up():i.addEventListener('load',up,{once:true}) } wake() },
 glance(x,y){ if(bare&&bare.g){look=[x,y];wake()} },
 poolSize:()=>pools.length?pools[pools.length-1].r:0, get wet(){return !!(gl&&fl)},
 set(color,bottom){ land(); pools=[]; A={c:color||null,b:color?bottom:0}; B=null; flood=null; alloc(); wake() },
 paint(x,y,r,color,amt=.8,water=1){ if(gl&&fl){q.push([x,y,r,K(color),amt,water]);wake()} } };
function land(){ corner[0]=corner[1]; if(coming===undefined||coming===bare)return; if(bare)gl.deleteTexture(bare.t); bare=coming; coming=undefined }
if(!gl){cv.remove();return}
const N=`float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}`;
const H=`#version 300 es
precision highp float;out vec4 o;`;
const prog=fs=>{const P=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,`#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0,1);}`],[gl.FRAGMENT_SHADER,H+fs]]){const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(x));gl.attachShader(P,x)}gl.bindAttribLocation(P,0,'a');gl.linkProgram(P);const c={};return{P,u:n=>c[n]??(c[n]=gl.getUniformLocation(P,n))}};
const SIM=prog(N+`uniform sampler2D T;uniform vec2 S;uniform float px;uniform int n;uniform vec4 sp[20];uniform vec4 sk[20];
void main(){ vec2 f=gl_FragCoord.xy,t=1./S,u=f*t; vec2 pg=f*px; vec4 c=texture(T,u),r=texture(T,u+vec2(t.x,0)),l=texture(T,u-vec2(t.x,0)),d=texture(T,u+vec2(0,t.y)),e=texture(T,u-vec2(0,t.y));
 float g=ns(pg*.055)*.6+ns(pg*.19)*.4; float w=c.a; vec4 av=(r+l+d+e)*.25; vec2 gw=vec2(r.a-l.a,d.a-e.a);
 vec2 v=-gw*5.*smoothstep(.02,.4,w); vec3 k=texture(T,u-v*t).rgb; k=mix(k,av.rgb,clamp(w,0.,1.)*.20*(.35+g));
 float nw=mix(w,av.a,.24*smoothstep(.22,.62,g)+.03); nw=max(0.,nw*.988-.0009);
 for(int i=0;i<n;i++){ float R=sp[i].z; float q=distance(pg,sp[i].xy); if(q<R*1.8){ float m=smoothstep(R*1.02,R*.86,q+(fb(pg/max(R,26.)*1.7+(R<40.?vec2(0):sp[i].xy*.013))-.47)*R*(R<40.?.55:.95)); vec3 kk=sk[i].rgb*sp[i].w; float full=dot(k,vec3(1))/max(.05,dot(kk,vec3(1))); k+=kk*m*max(0.,1.-full*.8); nw=max(nw,m*sk[i].a); } }
 o=vec4(k,nw); }`);
const SHOW=prog(N+`uniform sampler2D T;uniform vec2 R,S;uniform vec2 cn;uniform vec3 rm,ra;uniform float dpr,scr,px,kf,fs;uniform vec3 A,B;uniform float Ab,Bb;uniform vec2 F;uniform float fr;uniform int fm;uniform float bw;uniform float to;uniform vec3 bc;uniform sampler2D N;uniform vec4 nr;uniform float na;uniform vec3 hv[3],hc[3];
uniform sampler2D W0,W1,G;uniform vec4 g0,g1;uniform vec2 lk;
vec3 seen(vec4 r,vec2 p){ vec2 q=(p-r.xy)/r.zw; q=(q-.5)*.94+.5+lk; vec3 c=textureLod(G,q,0.).rgb; float l=dot(c,vec3(.3,.6,.1)); c=pow(c,vec3(.78)); return -log(clamp(mix(c,vec3(1.),.08+.42*pow(1.-l,2.)),.04,.99)); } // the photograph as pigment
uniform vec4 w0,w1;
vec2 letters(sampler2D t,vec4 r,vec2 p){ if(r.z<=0.)return vec2(0); vec2 q=(p+vec2(fb(p/34.)-.47,fb(p/34.+5.)-.47)*7.+vec2(ns(p/5.)-.5,ns(p/5.+4.)-.5)*1.8-r.xy)/r.zw; if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)return vec2(0); return vec2(smoothstep(.36,.64,textureLod(t,q,0.).r),textureLod(t,q,3.6).r); } // x: bare paper, y: how near a letter is
vec3 wash(vec3 k,float d,vec2 p){ // one layer of paint, d = distance in from its edge
 float a=smoothstep(0.,2.2,d); d=clamp(d,0.,400.); float den=.82+.62*(fb(p/460.+3.+fb(p/300.)*.8)-.47)+.26*(fb(p/95.)-.47); float bl=fb(p/240.+20.); den+=.16*smoothstep(.045,.0,abs(bl-.56))-.10*smoothstep(.56,.66,bl); den*=1.+.42*exp(-d/7.)+.16*exp(-d/38.); return k*den*a; }
float front(vec2 s,vec2 p,vec2 V,float rag){
 if(fm==1){ float c=fb(vec2(s.x/210.,2.))-.47,st=pow(ns(vec2(s.x/27.,7.)),4.)*1.25+pow(ns(vec2(s.x/64.,31.)),3.)*.7; return kf*(V.y+560.+bw)-350.+c*250.+st*(Bb>0.||bw>0.?330.:120.)*sin(kf*3.1416)-s.y+rag*.35; }
 if(fm==2){ float w=sin(s.x/170.+kf*7.)*24.+sin(s.x/61.-kf*11.)*8.+(fb(vec2(s.x/120.,kf*2.6))-.47)*95.; return s.y-V.y+kf*(V.y+250.)-125.+w+rag*.35; }
 if(fm==3){ vec2 q=vec2(abs(s.x-.5*V.x),s.y-.5*V.y); float n=(fb(q/165.+vec2(4.,9.))-.47)*600.+(fb(q/44.+11.)-.47)*110.; return kf*(length(V)*.5+440.)-45.-length(q*vec2(1.,.85))+n*min(1.,kf*2.4); }
 float far=length(V)*1.25+120.; return mix(fr,far,kf)-distance(p,F)+rag*(1.+kf*2.5); }
vec2 onwall(vec2 s,float sc){ float d=abs(s.x-rm.x),m=1.+(rm.z-1.)*d/rm.x; return vec2(ra.z+sign(s.x-rm.x)*d/(ra.x*m),sc+rm.y+(s.y-rm.y)/(ra.y*m)); }
float light(vec2 s,vec2 p){ float x=s.x-rm.x,d=abs(x),l=x<0.?1.-.035*exp(-d/(rm.x*.30)):.935+.045*smoothstep(0.,rm.x,d); l*=1.-.10*exp(-d/(rm.x*.07))-.11*exp(-d/(rm.x*.40)); l*=1.-.12*exp(-d*d/2.2);
 // the walls are papered with big sheets of the same paper; where two meet there is a fine shadow
 float w=ra.z*(rm.x<350.?1.6:.4),h=rm.x*(rm.x<350.?1.5:.70),u=abs(p.x-ra.z),wob=(fb(p/38.)-.47)*3.2; float a=mod(u+w*.5,w)-w*.5+wob; if(u<w*.5||u>ra.z*1.2)a=99.; float c=floor(u/w),b=mod(p.y+c*h*.5+h*.5,h)-h*.5+wob; float M=ra.y*(1.+(rm.z-1.)*d/rm.x); a*=M*.8;b*=M; l*=1.-.062*exp(-a*a/1.3)-.028*exp(-max(0.,a)/7.)*step(0.,a)*step(a,60.)-.062*exp(-b*b/1.3)-.028*exp(-max(0.,b)/7.)*step(0.,b)*step(b,60.); return l; }
void main(){ vec2 s=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)/dpr,V=R/dpr,ps=s+vec2(0,scr),p=cn.x>0.?onwall(s,scr):ps; float li=cn.x>0.?light(s,p):1.; float gr=ns(p*.42)*.55+ns(p*.95+9.)*.45, big=fb(p/70.), rag=(big-.47)*46.+(fb(p/15.)-.47)*9.;
 vec3 k=vec3(0); float in_=1e5,cov=0.;
 if(Ab>0.){ float d=min(min(p.x,V.x-p.x),min(p.y,Ab-p.y))-12.+rag*.45; if(Ab-p.y<140.)d=min(d,Ab-p.y-20.+rag*1.6); k=wash(A,d,p); }
 vec2 wv=vec2(fb(p/60.)-.47,fb(p/60.+7.)-.47)*px*2.4+vec2(ns(p/6.)-.5,ns(p/6.+4.)-.5)*px*.9; vec2 u=(p+wv)/(S*px); vec4 c=texture(T,u); vec2 t=1.4/S; vec3 gx=texture(T,u+vec2(t.x,0)).rgb-texture(T,u-vec2(t.x,0)).rgb,gy=texture(T,u+vec2(0,t.y)).rgb-texture(T,u-vec2(0,t.y)).rgb;
 vec2 l0=letters(W0,w0,p); k*=(1.+.8*l0.y*(1.-l0.x))*(1.-.982*l0.x); if(g0.z>0.)k=mix(k,seen(g0,p),l0.x); vec3 pk=c.rgb*(1.+min(.8,(length(gx)+length(gy))*.55)); if(w0.z>0.){vec2 e=abs(p-w0.xy-w0.zw*.5)-w0.zw*.5;pk*=mix(smoothstep(42.,80.,max(e.x,e.y)),1.,l0.x);} k+=pk;
 float m=0.; vec2 q=(p+wv-nr.xy)/nr.zw; if(na>0.&&q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.)m=smoothstep(.35,.65,texture(N,q).r)*na*.97;
 for(int i=0;i<3;i++)if(hv[i].z>1.){ float d=hv[i].z-distance(p,hv[i].xy)+rag*min(1.5,hv[i].z/70.); float a=smoothstep(0.,2.5,d); if(a>0.)k=mix(k,wash(hc[i],d,p)*(1.-m),a); }
 if(kf>=0.){ float d=front(s,ps,V,rag); float a=smoothstep(0.,2.5,d); vec2 p2=cn.y>0.?onwall(s,to):s+vec2(0,to); li=mix(li,cn.y>0.?light(s,p2):1.,a); float rg2=(fb(p2/70.)-.47)*46.+(fb(p2/15.)-.47)*9.; if(d>0.)gr=ns(p2*.42)*.55+ns(p2*.95+9.)*.45; float dd=min(d,min(min(p2.x,V.x-p2.x),p2.y)-12.+rg2*.45); vec2 l1=letters(W1,w1,p2); vec3 nk=Bb>0.?wash(B,dd,p2)*(1.-m)*(1.+.8*l1.y*(1.-l1.x))*(1.-.982*l1.x):vec3(0); if(g1.z>0.)nk=mix(nk,seen(g1,p2)*smoothstep(0.,3.,dd),l1.x); if(bw>0.){ float e=bw-(kf*(V.y+560.+bw)-350.-s.y)+(fb(vec2(s.x/150.,21.))-.47)*170.+(fb(vec2(s.x/38.,5.))-.47)*46.; nk=wash(bc,min(dd,e),p)*smoothstep(0.,2.5,e)*(1.-m); } nk+=mix(k,vec3(0),1.)*0.; k=mix(k,nk,a); if(Bb<=0.&&bw<=0.)k+=vec3(.10,.07,.05)*exp(-abs(d)/9.)*a; }
 k*=1.+(gr-.5)*.42; vec3 paper=vec3(.988,.980,.962)-(gr-.5)*.026; vec3 col=paper*exp(-k)*mix(vec3(1.),vec3(li,pow(li,1.04),pow(li,1.12)),1.); o=vec4(col,1); }`);
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
let tx=[],sw=1,sh=1,px=3; const tri=()=>gl.drawArrays(gl.TRIANGLES,0,3);
function mk(w,h){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);for(const[a,b]of[[10241,9729],[10240,9729],[10242,33071],[10243,33071]])gl.texParameteri(gl.TEXTURE_2D,a,b);gl.texImage2D(gl.TEXTURE_2D,0,fl?gl.RGBA16F:gl.RGBA8,w,h,0,gl.RGBA,fl?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,null);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.bindFramebuffer(gl.FRAMEBUFFER,null);return{t,f}}
function alloc(){ tx.forEach(o=>{gl.deleteTexture(o.t);gl.deleteFramebuffer(o.f)}); const dh=Math.max(vh,document.documentElement.scrollHeight); px=Math.max(vw<700?1.5:2.4,dh/4096); sw=Math.ceil(vw*(corner[0]?api.room().K:1)/px); sh=Math.ceil(dh/px); tx=[mk(sw,sh),mk(sw,sh)]; wet=0; }
function size(){vw=document.documentElement.clientWidth||innerWidth;vh=innerHeight;dpr=Math.min(devicePixelRatio||1,1.5)*(vw*vh>2.2e6?.8:1);cv.width=innerWidth*dpr;cv.height=vh*dpr}
function step(){ const b=q.splice(0,20); if(b.length)wet=260; if(wet<=0)return; wet--; gl.useProgram(SIM.P); gl.bindFramebuffer(gl.FRAMEBUFFER,tx[1].f); gl.viewport(0,0,sw,sh); gl.bindTexture(gl.TEXTURE_2D,tx[0].t); gl.uniform2f(SIM.u('S'),sw,sh); gl.uniform1f(SIM.u('px'),px); gl.uniform1i(SIM.u('n'),b.length);
 if(b.length){gl.uniform4fv(SIM.u('sp'),new Float32Array(b.flatMap(s=>[s[0],s[1],s[2],s[4]])));gl.uniform4fv(SIM.u('sk'),new Float32Array(b.flatMap(s=>[...s[3],s[5]])))} tri(); tx.reverse(); }
function show(t){ let kf=-1; if(flood){const x=Math.min(1,(t-flood.t0)/flood.ms);kf=.5-.5*Math.cos(Math.PI*x);kf=Math.max(0,kf)}
 gl.useProgram(SHOW.P);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,cv.width,cv.height);gl.bindTexture(gl.TEXTURE_2D,tx[0].t);const u=SHOW.u;gl.uniform2f(u('R'),cv.width,cv.height);gl.uniform2f(u('S'),sw,sh);gl.uniform1f(u('dpr'),dpr);gl.uniform2f(u('cn'),...corner);{const m=api.room();gl.uniform3f(u('rm'),m.h,m.E,m.R);gl.uniform3f(u('ra'),m.A,m.m0,m.cx)}gl.uniform1f(u('scr'),scrollY);gl.uniform1f(u('px'),px);gl.uniform1f(u('kf'),kf);gl.uniform1f(u('to'),flood&&flood.to!==null?flood.to:scrollY);
 gl.uniform3fv(u('A'),A.c?K(A.c):[0,0,0]);gl.uniform1f(u('Ab'),A.c?A.b:0);gl.uniform3fv(u('B'),B&&B.c?K(B.c):[0,0,0]);gl.uniform1f(u('Bb'),B&&B.c?1:0);gl.uniform2f(u('F'),flood?flood.x:0,flood?flood.y:0);gl.uniform1f(u('fr'),flood?flood.r0:0);gl.uniform1i(u('fm'),flood?flood.kind:0);gl.uniform1f(u('bw'),flood&&flood.band?flood.band[1]:0);gl.uniform3fv(u('bc'),flood&&flood.band?K(flood.band[0]):[0,0,0]);if(flood&&flood.each)flood.each(kf); const hv=new Float32Array(9),hc=new Float32Array(9); pools.forEach((o,i)=>{const[x,y,r]=o.at();hv.set([x,y,o.r],i*3);hc.set(o.c,i*3);o.R=r}); gl.uniform1i(u('N'),1);gl.uniform1i(u('W0'),2);gl.uniform1i(u('G'),4);gl.uniform4fv(u('g0'),bare&&bare.g||[0,0,0,0]);gl.uniform4fv(u('g1'),coming&&coming.g||[0,0,0,0]);gl.uniform2f(u('lk'),...look);if(glass){gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,glass)}gl.uniform1i(u('W1'),3);gl.uniform4fv(u('w0'),bare?bare.r:[0,0,0,0]);gl.uniform4fv(u('w1'),coming?coming.r:[0,0,0,0]);if(bare){gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,bare.t)}if(coming){gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,coming.t)}gl.activeTexture(gl.TEXTURE0);gl.uniform4fv(u('nr'),name.r);gl.uniform1f(u('na'),name.a);gl.uniform3fv(u('hv'),hv);gl.uniform3fv(u('hc'),hc);tri(); if(flood&&kf>=1)flood.end(); }
let on=false;function wake(){if(!on){on=true;requestAnimationFrame(loop)}}
let lt=0;function loop(t){on=false; const n=Math.min(6,Math.max(1,(t-lt)/16.7));lt=t; let grow=false; if(name.a!==name.go){const v=(name.go?.03:.035)*n;name.a=calm?name.go:name.go?Math.min(1,name.a+v):Math.max(0,name.a-v);grow=true} for(const p of pools){const g=p.go*(p.R||p.at()[2]),v=(g-p.r)*(calm?1:1-Math.pow(p.go?.90:.84,n));p.r+=v;if(Math.abs(v)>.05||p.go)grow=true} pools=pools.filter(p=>p.go||p.r>2); step(); if(q.length>24)step();if(wet>120)step();show(t);if(flood||wet>0||q.length||grow)wake()}
api.resize=()=>{size();alloc();wake()}; api.dry=()=>{while(q.length||wet>0)step();show(performance.now())};
addEventListener('scroll',wake,{passive:true});cv.addEventListener('webglcontextlost',()=>cv.remove());size();alloc();wake();
})();
