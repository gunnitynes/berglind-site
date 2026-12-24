(() => {
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)], P=window.Paper, calm=P.calm, B=document.body;
let busy=false, homeScroll=0, herePath=location.pathname; const cache=new Map(); history.scrollRestoration='manual';
const isHome=()=>$('#main').classList.contains('table');

/* ---------- the colour of the thing you chose floods the paper ---------- */
const abs=(doc,base)=>{ $$('[href],[src],[srcset]',doc).forEach(n=>{ for(const a of['href','src'])if(n.hasAttribute(a))n.setAttribute(a,new URL(n.getAttribute(a),base).href);
  if(n.hasAttribute('srcset'))n.setAttribute('srcset',n.getAttribute('srcset').split(', ').map(p=>{const[u,w]=p.split(' ');return new URL(u,base).href+' '+w}).join(', ')) }); return doc };
const get=u=>{ if(!cache.has(u))cache.set(u,fetch(u).then(r=>{if(!r.ok)throw r.status;return r.text()}).catch(e=>{cache.delete(u);throw e})); return cache.get(u).then(t=>abs(new DOMParser().parseFromString(t,'text/html'),u)) };
async function go(url,el,back){
  if(busy)return; busy=true; url=new URL(url,location.href).href.split('#')[0];
  try{
    const docP=get(url); docP.catch(()=>{}); if($('.show'))homeScroll=scrollY;
    await faceReady; const doc=await docP, d=doc.body.dataset, main=$('#main'), next=$('#main',doc), home=next.classList.contains('table'); next.classList.remove('first');
    const here=herePath, same=home&&$$('a.thing',next).some(t=>new URL(t.href).pathname===here), top=same&&next.matches('.show')?homeScroll:0, kind=kindOf(next), H=innerHeight;
    const src=el&&$('.cut',el)||null, r=(src||el||B).getBoundingClientRect(), from=el&&r.width?{x:r.left+r.width/2,y:r.top+r.height/2}:{x:innerWidth/2,y:H/2};
    const band=main.matches('.opening')&&next.matches('.show')?[el&&el.dataset.colour||'#23428f',H*.42]:null, ms=band?1500:[1150,1100,1250,1300][kind];
    // the next page lies finished under this one, and the wet edge of the paint uncovers it
    const own=next.getAttribute('style')||''; next.classList.add('uncovering'); next.style.cssText=own+`;top:${-top}px;color:${d.ink};--ink:${d.ink};--colour:${d.colour||'#fbf8f1'}`; const uncover=edge(next,kind,from,band,true), wash=edge(main,kind,from,band,false); uncover(0); B.append(next); title(next,d.colour,d.ink);
    const t=$('.served .cut',next); if(t)await Promise.race([t.decode().catch(()=>{}),new Promise(r=>setTimeout(r,500))]);
    $$('dialog[open]').forEach(x=>x.close()); P.text(null); $$('.fx,.pour').forEach(x=>x.classList.add('leaving')); main.classList.add('going');
    $('#nav').innerHTML=$('#nav',doc).innerHTML; B.classList.toggle('at-opening',next.matches('.opening'));
    if(t&&!calm)t.animate([{transform:'scale(.84)'},{transform:'none'}],{duration:ms*1.15,easing:'cubic-bezier(.2,.7,.2,1)'}); // it grows on the same clock as its colour
    await P.flood(d.colour,from.x,from.y,ms,0,kind,k=>{wash(k);uncover(k)},band,top);
    GARNISH.off(); if(!back)history.pushState({},'',url);
    document.title=doc.title; $('#menu').replaceWith($('#menu',doc)); $('meta[name=theme-color]').content=d.colour||'#fbf8f1';
    for(const k of['colour','ink'])B.dataset[k]=d[k]||''; B.style.cssText=doc.body.style.cssText;
    herePath=location.pathname; main.remove(); next.classList.remove('uncovering'); next.style.cssText=own; $('#nav').after(next); scrollTo(0,top); pointed=null; dress();
    next.tabIndex=-1; next.focus({preventScroll:true});
  }catch(e){ console.error(e); if(!back)location.href=url; else location.reload() } finally{ busy=false }
}
const kindOf=m=>m.classList.contains('table')?1:m.classList.contains('about')?3:m.classList.contains('photo')?2:0, spot=i=>{const r=i.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height}};
// a mask that follows the front of the paint: it washes one page away (or, a little behind the front, uncovers the next)
const edge=(m,kind,o,band,show)=>k=>{ const H=P.tall||innerHeight,D=Math.hypot(innerWidth,H),b=m.getBoundingClientRect(),w=band?band[1]:0,[p,q]=show?['#000','#0000']:['#0000','#000'],lag=show?w+70:0; let g;
  if(kind===1){const Y=k*(H+560+w+(show?90:0))-350-b.top-lag;g=`linear-gradient(${p} ${Y-60}px,${q} ${Y+110}px)`} else if(kind===2){const Y=H-k*(H+250+(show?90:0))+125-b.top+lag;g=`linear-gradient(${q} ${Y-60}px,${p} ${Y+80}px)`}
  else{const c=kind===3?[innerWidth/2,H/2,k*(D*.5+440)-45]:[o.x,o.y,k*(D*1.25+120)],R=c[2]-lag;g=`radial-gradient(circle at ${c[0]-b.left}px ${c[1]-b.top}px,${p} ${Math.max(0,R-90)}px,${q} ${Math.max(1,R+40)}px)`} m.style.webkitMaskImage=m.style.maskImage=g };
// arriving straight at a work: its colour spreads and uncovers it
async function firstCourse(){ const m=$('#main'),t=$('.served .cut',m),p=spot(t),k=kindOf(m),f=edge(m,k,p,null,true);
  try{await Promise.race([t.decode(),new Promise(r=>setTimeout(r,900))])}catch{} f(0); m.classList.remove('first'); t.animate([{transform:'scale(.84)'},{transform:'none'}],{duration:1400,easing:'cubic-bezier(.2,.7,.2,1)'}); await P.flood(B.dataset.colour,p.x,p.y,1200,0,k,f); m.style.webkitMaskImage=m.style.maskImage=''; dress() }

addEventListener('popstate',()=>go(location.href,null,true));
document.addEventListener('click',e=>{
  const t=e.target, a=t.closest('a[href]');
  const burger=t.closest('#burger'),drop=$('#drop'); if(drop&&(burger||!drop.hidden)){ drop.hidden=!burger||!drop.hidden; $('#burger').setAttribute('aria-expanded',!drop.hidden); if(burger)return }
  if(t.closest('#openmenu,[data-do=index]'))return openMenu(''); if(t.closest('#fresh,[data-do=fresh]'))return fresh();
  const ing=t.closest('[data-ingredient]'); if(ing)return openMenu(ing.dataset.ingredient);
  const tag=t.closest('[data-tag]'); if(tag)return filter(tag.dataset.tag);
  if(t.closest('[data-close]')||t.id==='menu')return t.closest('dialog').close();
  const st=t.closest('[data-step]'); if(st)return look(+st.dataset.step);
  if(!a)return; if(a.classList.contains('print')&&!e.metaKey&&!e.ctrlKey){e.preventDefault();shown=$$('.print');n=shown.indexOf(a);look(0);return $('#look').showModal()}
  if(e.metaKey||e.ctrlKey||e.shiftKey||e.button||a.origin!==location.origin||a.target)return;
  e.preventDefault(); if(moved){moved=false;return} if(byFinger&&a.matches('.show .thing')&&before!==a){pick(a);return} if(a.href===location.href)return $$('dialog[open]').forEach(x=>x.close()); go(a.href,a) });
document.addEventListener('pointerover',e=>{const a=e.target.closest&&e.target.closest('a.thing,#menu li a');if(a&&a.origin===location.origin)get(a.href.split('#')[0]).catch(()=>{})});

/* ---------- menu ---------- */
function filter(tag){ $$('#menu [data-tag]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tag===tag)); $$('#menu li').forEach(l=>l.hidden=!!tag&&!l.dataset.tags.split('|').includes(tag)) }
function openMenu(tag){ filter(tag); const m=$('#menu'); m.showModal(); m.scrollTop=0 }

/* ---------- a closer look ---------- */
let shown=[],n=0; function look(s){ n=(n+s+shown.length)%shown.length; const i=$('#look img'); i.src=shown[n].href; i.alt=$('img',shown[n]).alt; $('#look p').textContent=(shown[n].dataset.caption?shown[n].dataset.caption+'   ':'')+`${n+1} / ${shown.length}` }
addEventListener('keydown',e=>{ if(e.key==='Escape'&&$('#drop')&&!$('#drop').hidden)$('#burger').click(); if($('#look').open){ if(e.key==='ArrowRight')look(1); if(e.key==='ArrowLeft')look(-1) } });
let sx=null; $('#look').addEventListener('pointerdown',e=>sx=e.clientX); $('#look').addEventListener('pointerup',e=>{ if(sx!==null&&Math.abs(e.clientX-sx)>50)look(e.clientX<sx?1:-1); sx=null });

/* ---------- the table: everything lies in its own wet paint, and paints when you drag it ---------- */
const mid=c=>{const r=c.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2+scrollY,Math.min(r.width,r.height*1.4)]};
let eye; function puddles(){ eye&&eye.disconnect(); eye=new IntersectionObserver(l=>{ let n=0; l.forEach(e=>{ if(!e.isIntersecting)return; eye.unobserve(e.target); puddle(e.target,n++*70) }) },{rootMargin:'0px 0px -6% 0px'}); $$('a.thing').forEach(t=>eye.observe(t)) }
function puddle(t,wait=0){ const [x,y,w]=mid($('.cut',t)),c=t.dataset.colour,s=parseInt(t.getAttribute('href').length)*1.7,near=innerWidth<700?.25:1,x1=x+Math.sin(s)*w*.14*near,y1=y+Math.cos(s)*w*.10*near,x2=x+Math.sin(s*2.1)*w*.36,y2=y+Math.cos(s*1.3)*w*.30;
  if(calm){P.paint(x1,y1,w*.43,c,.72);P.paint(x2,y2,w*.18,c,.5);return}
  // the colour soaks out from under the work instead of being there at once
  const ms=1500+500*Math.abs(Math.sin(s*3)); let t0=0,seen=0; const grow=now=>{ if(!t.isConnected||busy)return; t0=t0||now+wait; const k=Math.min(1,(now-t0)/ms); if(k>=0&&(now-seen>30||k===1)){ seen=now; P.paint(x1,y1,w*.43*(.26+.74*(1-(1-k)**2.2)),c,.58); if(k>.35)P.paint(x2,y2,w*.18*(1-(1-(k-.35)/.65)**2.4),c,.42) } if(k<1)requestAnimationFrame(grow) }; requestAnimationFrame(grow) }
// the paint swells round the thing you point at
let dip='#23428f', pointed=null; const point=(t,small)=>{ if(t===pointed||busy)return; pointed=t; const c=t&&$('.cut',t); P.hover(t&&(()=>{const[x,y]=mid(c);return[x,y,small?innerWidth*.40:Math.max(innerWidth*.27,innerHeight*.56)]}),t&&t.dataset.colour); if(t)dip=t.dataset.colour };
document.addEventListener('pointerover',e=>{ if(e.pointerType==='mouse'&&!held){point(e.target.closest('.opening a.thing')); const d=e.target.closest('.show a.thing'); if(d)dip=d.dataset.colour} }); document.addEventListener('pointerleave',()=>point(null));
document.addEventListener('focusin',e=>{ if(e.target.matches('.opening a.thing:focus-visible'))point(e.target) });
let held=null,moved=false,stroke=null;
const at=(t,k)=>parseFloat(t.style.getPropertyValue(k))||0, put=(t,x,y)=>{t.style.setProperty('--dx',x+'px');t.style.setProperty('--dy',y+'px')};
/* A finger does two jobs: up and down it scrolls the page, sideways it plays. Whoever wants to play in any direction holds still for a moment first.
   armed: this touch is play. The opening does not scroll, so there every touch is play. */
let armed=false,wait=0,press=null;
// with a finger the first tap picks a work up: it can now be moved any way, at once. The second tap opens it
let picked=null,before=null,byFinger=false,pile=[]; const ontop=t=>{ pile=[t,...pile.filter(o=>o!==t)].slice(0,12); pile.forEach((o,i)=>{o.dataset.z??=o.style.zIndex;o.style.zIndex=18-i}) }; // what was moved last lies on top
 const pick=t=>{ if(t===picked)return; picked&&picked.classList.remove('picked'); picked=t; if(!t)named(null); if(t){ontop(t);t.classList.add('picked');named(t);hint(null);dragme(t)} };
function dragme(t){ try{ if(localStorage.dragged)return; localStorage.dragged=1 }catch{ if(dragme.done)return; dragme.done=1 } if(moved)return; const d=document.createElement('span'); d.className='dragme'; d.textContent='Drag me'; t.append(d); const off=()=>{d.classList.add('gone');setTimeout(()=>d.remove(),400);removeEventListener('pointermove',mv)},mv=()=>{if(moved)off()}; addEventListener('pointermove',mv); setTimeout(off,5000) } const fits=()=>$('.opening')&&document.documentElement.scrollHeight<=innerHeight+90;
const arm=()=>{ clearTimeout(wait); armed=true; hint(null); if(held)held.t.classList.add('held') };
document.addEventListener('pointerdown',e=>{ moved=false; if(e.button||!e.isPrimary)return; const soft=e.pointerType==='touch',t=e.target.closest('.table .thing'); clearTimeout(wait); armed=!soft; press=null; byFinger=soft; before=picked; if(soft&&picked&&t!==picked&&!e.target.closest('.tip'))pick(null);
  if(soft){ played=performance.now(); if(!e.target.closest('.show,.opening,.work .hero')||e.target.closest('button,#nav'))return; press=[e.clientX,e.clientY]; if(t&&t===picked)armed=true; else wait=setTimeout(arm,230) }
  if(t){ sliding.delete(t); if(soft){dip=t.dataset.colour;if(t.closest('.opening'))point(t)} else if(t.closest('.show')){t.classList.add('hush');const back=()=>{if(held&&held.t===t)return;t.classList.remove('hush');t.removeEventListener('pointerleave',back)};t.addEventListener('pointerleave',back)}held={t,x:e.clientX,y:e.clientY,dx:at(t,'--dx'),dy:at(t,'--dy'),v:[]} }
  else if((e.target.closest('.show')||soft&&e.target.closest('.opening'))&&!e.target.closest('button,a')){ stroke=[e.clientX,e.clientY+scrollY]; if(soft){if($('.opening')){const r=RUN[Math.random()*3|0];dip=r[Math.random()*r.length|0]}} else P.paint(...stroke,innerWidth*.011,dip,.8)} });
document.addEventListener('pointermove',e=>{
  if(!e.isPrimary)return; if(press&&!armed){ const a=Math.abs(e.clientX-press[0]),b=Math.abs(e.clientY-press[1]); if(Math.hypot(a,b)<7)return; if(a>b||fits())arm(); else {clearTimeout(wait);return} }
  if(stroke){ const big=e.pointerType==='touch'?Math.max(innerWidth,1000):innerWidth,x=e.clientX,y=e.clientY+scrollY,d=Math.hypot(x-stroke[0],y-stroke[1]),r=big*Math.max(.0055,.0125-d*.00007),N=Math.ceil(d/(r*.6)); for(let i=1;i<=N;i++)P.paint(stroke[0]+(x-stroke[0])*i/N,stroke[1]+(y-stroke[1])*i/N,r,dip,.72,.8); if(N)stroke=[x,y]; return }
  if(!held)return; const a=e.clientX-held.x,b=e.clientY-held.y; if(!moved&&Math.hypot(a,b)<7)return; if(!moved&&held.t.closest('.show'))ontop(held.t); moved=true; held.t.classList.add('held'); if(byFinger&&held.t.closest('.show'))pick(held.t); put(held.t,held.dx+a,held.dy+b); held.v.push([e.timeStamp,e.clientX,e.clientY]); if(held.v.length>6)held.v.shift(); trail(held.t) });
document.addEventListener('touchmove',e=>{ if(armed&&press&&e.touches.length<2&&e.cancelable)e.preventDefault() },{passive:false});
document.addEventListener('contextmenu',e=>{ if(press)e.preventDefault() });
const last=new WeakMap(); function trail(t){ const [x,y,w]=mid($('.cut',t)),q=last.get(t); if(!q||Math.hypot(x-q[0],y-q[1])>w*.10){last.set(t,[x,y]);P.paint(x,y,w*(.20+Math.random()*.10),t.dataset.colour,.62)} }
const drop=e=>{ if(!e.isPrimary)return; clearTimeout(wait); press=stroke=null; if(e.pointerType==='touch')setTimeout(()=>{if(!press&&!busy)point(null)},500); if(!held)return; const{t,v}=held; t.classList.remove('held'); held=null; if(!moved&&byFinger&&e.type==='pointerup'&&t.closest('.show'))pick(t); if(moved){ const a=v[0],b=v[v.length-1],dt=b&&b[0]-a[0]; if(!calm&&$('.show')&&dt>0&&e.timeStamp-b[0]<60)slide(t,(b[1]-a[1])/dt*16,(b[2]-a[2])/dt*16); else puddle(t) } setTimeout(()=>moved=false,0) }; addEventListener('pointerup',drop); addEventListener('pointercancel',drop);
document.addEventListener('click',e=>{ if(!matchMedia('(hover:hover)').matches&&e.target.closest('.show')&&!e.target.closest('a,button')){const all=$$('.show .thing');P.paint(e.clientX,e.clientY+scrollY,innerWidth*(.05+Math.random()*.05),all[Math.random()*all.length|0].dataset.colour,.8)} });
// let go in mid-movement and it slides on over the wet paper, knocking the others along
const sliding=new Map(); let going=0; const cap=v=>Math.max(-46,Math.min(46,v));
function slide(t,vx,vy){ sliding.set(t,[cap(vx),cap(vy)]); if(!going){going=performance.now();requestAnimationFrame(glide)} }
let grav=null; function glide(now){ const n=Math.min(3,(now-going)/16.7||1); going=now; const all=$$('.show .thing').map(t=>{const[x,y,w]=mid($('.cut',t));return{t,x,y,r:w*.5}}), W=innerWidth,top=grav?scrollY+60:70,H=grav?scrollY+innerHeight-10:document.documentElement.scrollHeight;
  for(const o of all){ if(grav&&!(held&&held.t===o.t)&&o.y>top-o.r&&o.y<H+o.r&&!sliding.has(o.t))sliding.set(o.t,[0,0]); const v=sliding.get(o.t); if(!v)continue; if(grav){v[0]+=grav[0]*n;v[1]+=grav[1]*n} put(o.t,at(o.t,'--dx')+v[0]*n,at(o.t,'--dy')+v[1]*n); if((o.x<o.r&&v[0]<0)||(o.x>W-o.r&&v[0]>0))v[0]*=-.6; if((o.y<o.r+top&&v[1]<0)||(o.y>H-o.r&&v[1]>0))v[1]*=-.6;
    if(grav){const e=Math.max(0,o.r-o.x)-Math.max(0,o.x-W+o.r),u=Math.max(0,o.r+top-o.y)-Math.max(0,o.y-H+o.r);if(e||u)put(o.t,at(o.t,'--dx')+e*.35,at(o.t,'--dy')+u*.35)} // the edge of the screen holds
    for(const p of all){ if(p===o||held&&held.t===p.t)continue; const dx=p.x-o.x,dy=p.y-o.y,D=Math.hypot(dx,dy)||1,lap=(o.r+p.r)*.8-D; if(grav&&lap>0){v[0]-=dx/D*lap*.02;v[1]-=dy/D*lap*.02} const hit=(v[0]*dx+v[1]*dy)/D; if(D<(o.r+p.r)*.86&&hit>.6){const q=sliding.get(p.t)||[0,0];sliding.set(p.t,[q[0]+dx/D*hit*.8,q[1]+dy/D*hit*.8]);v[0]-=dx/D*hit*.8;v[1]-=dy/D*hit*.8} }
    const f=.945**n; v[0]*=f;v[1]*=f; trail(o.t); if(!grav&&Math.hypot(...v)<.35){sliding.delete(o.t);puddle(o.t)} }
  if(sliding.size&&!busy)requestAnimationFrame(glide); else going=0 }
const tidy=()=>{ sliding.clear(); held=stroke=press=null; clearTimeout(wait); pick(null) };
// clean paper, everything back in its place
function fresh(){ tidy(); $$('.show .thing[data-z]').forEach(o=>o.style.zIndex=o.dataset.z); pile=[]; $$('.show .thing').forEach(t=>{t.classList.add('home-again');put(t,0,0);last.delete(t)}); P.text(null); P.flood('',innerWidth*.5,innerHeight*.4,900).then(()=>{$$('.show .thing').forEach(t=>t.classList.remove('home-again'));dress()}) }
document.addEventListener('dragstart',e=>{if(e.target.closest('.thing'))e.preventDefault()});

/* ---------- the works float: one very slow current carries them all the same way; what leaves on one side comes back in on the other ---------- */
let floats=[],floating=0,ft=0; function drift(){ cancelAnimationFrame(floating); floats=[]; const pace=B.dataset.drift===undefined?1:+B.dataset.drift, show=$('.show'); if(calm||!pace||!show||innerWidth<700)return; // on a phone they stay in the middle of their colour until somebody moves them
  const small=false, size=()=>{for(const o of floats){const c=$('.cut',o.t);o.l=o.t.offsetLeft+(c.offsetParent===o.t?c.offsetLeft:c.offsetLeft-o.t.offsetLeft);o.w=c.offsetWidth}};
  floats=$$('.show a.thing').map((t,i)=>{ const h=k=>{const v=Math.sin(i*12.9898+k*78.233)*43758.5453;return v-Math.floor(v)}; return{t,v:(small?1.7:3.1)*(.82+.36*h(1))*pace,s:small?0:(h(2)-.42)*.16,x:0,y:0,go:0} }); size();
  ft=0; let seen=0; const f=now=>{ if(!$('.show')||busy)return; const n=ft?Math.min(.05,(now-ft)/1000):0; ft=now; if(now-seen>1500){seen=now;size()} const W=show.clientWidth;
   for(const o of floats){ const mine=held&&held.t===o.t||sliding.has(o.t); o.go+=((mine||o.t.matches(':hover,:focus-visible')?0:1)-o.go)*Math.min(1,n*(o.go>.5?5:1.2)); if(o.go<.004)continue; const d=o.v*n*o.go; o.x+=d; o.y+=d*o.s; const at0=o.l+at(o.t,'--dx')+o.x; if(!mine&&at0>W+12){o.x-=W+o.w+24;o.y=0} o.t.style.setProperty('--fx',o.x.toFixed(2)+'px'); o.t.style.setProperty('--fy',o.y.toFixed(2)+'px'); o.d=(o.d||0)+d; if(o.d>o.w*.10){o.d=0;const[x,y,w]=mid($('.cut',o.t));if(x>w*.2&&x<W-w*.1)P.paint(x,y,w*.24,o.t.dataset.colour,.4)} }
   floating=requestAnimationFrame(f) }; floating=requestAnimationFrame(f) }

/* ---------- on a phone ---------- */
const finger=!matchMedia('(hover:hover)').matches; let played=0,tilting=false,flat=null,ghost=0,tipped=false;
// the name of a work shows only while it is picked up
let tag=null; function named(t){ if(t===tag)return; tag&&tag.classList.remove('named'); tag=t; if(!t)return; const p=$('.plate',t); if(p){p.style.setProperty('--in','0px');const q=p.getBoundingClientRect(),W=document.documentElement.clientWidth;p.style.setProperty('--in',Math.round(Math.max(0,10-q.left)-Math.max(0,q.right-W+10))+'px')} t.classList.add('named') }
// a line at the foot of the screen; it leaves as soon as somebody plays
function hint(text,button,act){ const o=$('.tip'); if(o&&(text||!o.dataset.stay)){o.classList.add('gone');setTimeout(()=>o.remove(),500)} if(!text)return; const d=document.createElement('div'); d.className='tip'; d.append(text); if(button){const b=document.createElement('button');b.textContent=button;b.onclick=act;d.append(b);d.dataset.stay=1} else setTimeout(()=>{d.classList.add('gone');setTimeout(()=>d.remove(),500)},7000); B.append(d) }
if(P.ask)hint('Movement is switched off on this device.','Turn it on',()=>{try{localStorage.motion='on'}catch{} location.reload()});
// tilt the phone and the works slide over the paper
const nod=e=>{ if(e.beta===null)return; const a=screen.orientation?screen.orientation.angle:window.orientation||0,[x,y]=a===90?[e.beta,-e.gamma]:a===270||a===-90?[-e.beta,e.gamma]:[e.gamma,e.beta]; flat=flat||[x,y]; flat[0]+=(x-flat[0])*.003;flat[1]+=(y-flat[1])*.003; // however you hold it, that soon counts as level
  const f=v=>Math.sign(v)*Math.min(26,Math.max(0,Math.abs(v)-3.5))*.034,g=[f(x-flat[0]),f(y-flat[1])]; grav=$('.show')&&!busy&&(g[0]||g[1])?g:null; if(grav&&!going){going=performance.now();requestAnimationFrame(glide)} };
async function tilt(b){ if(tilting){tilting=false;grav=flat=null;removeEventListener('deviceorientation',nod)} else { try{ if(DeviceOrientationEvent.requestPermission&&await DeviceOrientationEvent.requestPermission()!=='granted')throw 0 }catch{ hint('This phone does not let the page feel how it is tilted.');return } tilting=true;flat=null;addEventListener('deviceorientation',nod);hint('Tilt the phone and the works slide.') } b.setAttribute('aria-pressed',tilting) }
// nobody is touching: a finger of its own goes over the title now and then, and everything there answers it
function stray(){ cancelAnimationFrame(ghost); if(!finger||calm)return; const m=$('#main');
  if($('.opening')){ m.style.touchAction=fits()?'pinch-zoom':'' }
  if($('.show')){ const p=$('.tools p'),row=innerWidth<=700&&$('#nav .corner')||$('.tools'); if(window.DeviceOrientationEvent&&row&&!$('#tilt')){const b=document.createElement('button');b.id='tilt';if(row.matches('.corner')){b.setAttribute('aria-label','Tilt');b.innerHTML='<svg viewBox="0 0 32 32" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="11" y="7" width="10" height="18" rx="2" transform="rotate(24 16 16)"/><path d="M4.5 13.5a12 12 0 0 1 5-7.4M27.500 18.500a12 12 0 0 1-5 7.400"/></svg>'}else b.textContent='Tilt';b.setAttribute('aria-pressed',tilting);b.onclick=()=>tilt(b);row.matches('.corner')?row.prepend(b):row.append(b)} if(p&&!tipped&&!$('.tip')){tipped=true;setTimeout(()=>{if($('.show')&&!armed)hint(p.textContent)},2400)} }
  if(sheet&&sheet.m===m){ const k=sheet,s0=performance.now()+2600; let n=0; const w=k.w/k.d,h=k.h/k.d,f=now=>{ if(sheet!==k||busy||!m.isConnected||n>2)return; const t=(now-s0-n*11000)/3800; if(t>1){n++} else if(t>0&&!press&&performance.now()-played>4000&&scrollY<innerHeight*.5){ const y=k.y+h*(.5+.36*Math.sin(t*9+n*2))-scrollY,x=k.x+w*(n%2?1-t:t); dispatchEvent(new PointerEvent('pointermove',{clientX:x,clientY:y,pointerId:900+n,pointerType:'touch'})) } ghost=requestAnimationFrame(f) }; ghost=requestAnimationFrame(f) } }

/* ---------- set the page ---------- */
let laid=0; function lay(){ const pr=$('.prints'), h=document.documentElement.scrollHeight; laid=h; P.set(B.dataset.colour,foot()); puddles(); sized.disconnect(); $$('.hero,.words').forEach(x=>sized.observe(x)) }
const foot=()=>{const pr=$('.prints');return pr?pr.offsetTop+($('.photo,.about')?Math.min(innerHeight*.26,240):-30):0}, sized=new ResizeObserver(()=>{if(!busy)P.end(foot())});
/* ---------- words painted by hand: every letter is a few strokes of a wet brush ---------- */
const L=(a,b,c,d)=>k=>[a+(c-a)*k,b+(d-b)*k,Math.hypot(c-a,d-b)], O=(x,y,rx,ry,a,b)=>k=>{const t=(a+(b-a)*k)*Math.PI/180;return[x+Math.cos(t)*rx,y+Math.sin(t)*ry,Math.abs(b-a)/57.3*(rx+ry)/2]}, V=L(0,0,0,1);
const ABC={B:[.58,V,O(0,.25,.5,.25,-90,90),O(0,.74,.58,.26,-90,90)],E:[.52,V,L(0,0,.5,0),L(0,.5,.42,.48),L(0,1,.52,1)],R:[.56,V,O(0,.27,.53,.27,-90,90),L(.14,.55,.56,1)],G:[.8,O(.42,.5,.42,.5,-48,-358),L(.84,.56,.52,.56)],L:[.48,V,L(0,1,.48,1)],I:[0,V],N:[.62,L(0,1,0,0),L(0,0,.62,1),L(.62,1,.62,0)],D:[.66,V,O(0,.5,.66,.5,-90,90)],A:[.72,L(.36,0,0,1),L(.36,0,.72,1),L(.15,.66,.57,.66)],T:[.66,L(0,0,.66,0),L(.33,0,.33,1)],Y:[.68,L(0,0,.34,.52),L(.68,0,.34,.52),L(.34,.52,.34,1)],V:[.7,L(0,0,.35,1),L(.35,1,.7,0)],'Ó':[.84,O(.42,.5,.42,.5,-90,270),L(.42,-.19,.55,-.31)],X:[.68,L(0,0,.68,1),L(.68,0,0,1)],H:[.64,V,L(0,.5,.64,.48),L(.64,0,.64,1)],O:[.84,O(.42,.5,.42,.5,-90,270)],S:[.56,O(.28,.25,.27,.25,-35,-270),O(.28,.75,.29,.25,-90,145)],C:[.74,O(.42,.5,.42,.5,-48,-312)],F:[.5,V,L(0,0,.5,0),L(0,.5,.4,.48)],J:[.5,L(.5,0,.5,.72),O(.25,.72,.25,.28,0,170)],K:[.6,V,L(.58,0,.02,.56),L(.2,.42,.6,1)],M:[.8,L(0,1,.06,0),L(.06,0,.4,.72),L(.4,.72,.74,0),L(.74,0,.8,1)],P:[.54,V,O(0,.28,.53,.28,-90,90)],Q:[.84,O(.42,.5,.42,.5,-90,270),L(.52,.72,.86,1.05)],U:[.64,L(0,0,0,.68),O(.32,.68,.32,.32,180,0),L(.64,0,.64,.68)],W:[1,L(0,0,.25,1),L(.25,1,.5,.2),L(.5,.2,.75,1),L(.75,1,1,0)],Z:[.6,L(0,0,.6,0),L(.6,0,0,1),L(0,1,.6,1)],'Æ':[1,L(.5,0,0,1),L(.52,0,.52,1),L(.18,.64,.5,.64),L(.52,0,.98,0),L(.52,.5,.9,.49),L(.52,1,1,1)],'Ð':[.66,V,O(0,.5,.66,.5,-90,90),L(-.16,.5,.28,.5)],'Þ':[.54,V,O(0,.5,.52,.25,-90,90)],' ':[.06],'1':[.3,L(0,.18,.26,0),L(.26,0,.26,1)],'2':[.56,O(.28,.28,.27,.28,190,395),L(.52,.45,0,1),L(0,1,.56,1)],'3':[.54,O(.26,.25,.26,.25,-150,90),O(.26,.75,.28,.25,-90,150)],'4':[.6,L(.42,0,0,.66),L(0,.66,.6,.66),L(.42,0,.42,1)],'5':[.54,L(.06,0,.5,0),L(.06,0,.04,.44),O(.25,.7,.28,.3,-130,140)],'6':[.56,L(.42,0,.05,.58),O(.28,.7,.28,.3,-90,270)],'7':[.56,L(0,0,.56,0),L(.56,0,.18,1)],'8':[.56,O(.28,.25,.24,.25,90,450),O(.28,.75,.28,.25,-90,270)],'9':[.56,O(.28,.3,.28,.3,-90,270),L(.54,.36,.16,1)],'-':[.4,L(0,.52,.4,.5)],'.':[.06,O(.03,.97,.02,.02,0,360)]};
ABC['0']=ABC.O; ABC['–']=ABC['-']; ABC['Ö']=[.84,O(.42,.5,.42,.5,-90,270),O(.27,-.2,.02,.02,0,360),O(.57,-.2,.02,.02,0,360)]; for(const[a,b,c]of[['Á','A',.34],['É','E',.2],['Í','I',-.04],['Ú','U',.28],['Ý','Y',.3]])ABC[a]=[...ABC[b],L(c,-.19,c+.13,-.31)];
const spell=s=>[...s.toUpperCase().replace(/\s+/g,' ').trim()].map(c=>ABC[c]?c:ABC[c.normalize('NFD')[0]]?c.normalize('NFD')[0]:'').join(''), wide=(w,gap=.54)=>[...w].reduce((s,c)=>s+ABC[c][0]+gap,0);
// the colours run into each other along a word, wet in wet
const RUN=[['#a5352b','#c2477a','#7b3f8c','#23428f','#1f7a96'],['#2f6650','#8d9a2a','#dc9a24'],['#dc9a24','#cf6a3a','#b03038','#bd3f78','#5d3b90','#23428f']];
const hue=(a,k)=>{ const q=Math.max(0,Math.min(.9999,k))*(a.length-1),i=q|0,f=q-i,h=(s,j)=>parseInt(s.substr(1+2*j,2),16); return '#'+[0,1,2].map(j=>Math.round(h(a[i],j)*(1-f)+h(a[i+1],j)*f).toString(16).padStart(2,'0')).join('') };
// rows: [word, x, y, width, height, colours, from, to] in pixels; all letters start together and the paint leaks down through them
let sign; function brush(rows,dur,fat,drips){ cancelAnimationFrame(sign); let n=0; const jobs=[];
  // how wet paint comes down: it gathers, lets go, hangs a moment, runs on. Returns when (0..1) it reaches a depth (0..1); never twice the same
  const flow=(slowStart,brake,rough=1)=>{ const M=22,t=[0]; let s=1+(Math.random()-.4)*rough,hang=0; for(let i=0;i<M;i++){ s+=(1.1+(Math.random()-.5)*1.5*rough-s)*.45; if(rough===1&&!hang&&Math.random()<.10)hang=2; const v=i/M,sp=s*(hang?(hang--,.22):1)*(slowStart?.42+1.25*v:1)*(1-brake*v*v); t.push(t[i]+1/Math.max(.1,sp)) } return d=>{ const x=Math.max(0,Math.min(.9999,d))*M,i=x|0; return (t[i]+(t[i+1]-t[i])*(x-i))/t[M] } };
  rows.forEach(([w,x,y,span,sy,run,c0=0,c1=1],row)=>{ const gap=.54,tot=[...w].reduce((s,c)=>s+ABC[c][0],0)+gap*(w.length-1),R=Math.min(span/(tot+.24),sy)*fat,sx=(span-2*R)/tot; let X=x+R;
    [...w].forEach(c=>{ const tilt=Math.sin(n*2.7+1)*.05,lift=Math.sin(n*1.9)*sy*.03; const feet=[],fall=flow(1,0),start=dur*.34*Math.random()**1.4,took=dur*(.46+.62*Math.random()); ABC[c].slice(1).forEach((f,si)=>{ const own=flow(1,0),late=si?dur*.07*Math.random():0; const len=f(0)[2]*(sx+sy)/2,N=Math.max(3,Math.ceil(len/(R*.5))); for(let k=0;k<=N;k++){ const[a,b]=f(k/N),px=(a-ABC[c][0]/2)*sx,py=(b-.5)*sy,[a2,b2]=f(Math.min(1,k/N+.02)),[a1,b1]=f(Math.max(0,k/N-.02)),up=Math.abs((b2-b1)*sy)/(Math.hypot((a2-a1)*sx,(b2-b1)*sy)||1),X0=X+ABC[c][0]/2*sx+px-py*tilt,Y0=y+sy/2+lift+py+px*tilt,v=Math.max(0,(Y0-y+sy*.12)/(sy*1.12)); const at=start+late+took*(.72*fall(v)+.28*own(v))+dur*.20*(k/N)*(1-up)**2; if(v>.93)feet.push([X0,Y0,at]); jobs.push([at,X0,Y0,R*(innerWidth<700?1.02+.30*up:.72+.62*up**1.5)*(1+.10*Math.sin(k*.35+n*2)),hue(run,c0+(c1-c0)*(X0-x)/span),.60+.24*Math.sin(k*.21+n*1.7)]) } });
      // where a stroke ends the paint keeps running, thinner and slower, and stops in a bead
      const h=k=>{const v=Math.sin(n*12.9898+row*4.1+k*78.233)*43758.5453;return v-Math.floor(v)}, p=feet.length&&feet[h(1)*feet.length|0], low=row===rows.length-1;
      if(p&&drips&&!(c==='E'&&!low)&&h(2)<(low?.86:.62)){ const room=innerHeight-p[1],D=drips==='far'&&low?room*(.10+.92*h(3)**1.15):sy*(low?.14+.55*h(3):.14+.26*h(3)),r=Math.max(R*(.26+.12*h(4)),innerWidth<700?2.6:4),N=Math.ceil(D/(r*.36)),t0=p[2]+dur*.25*h(5),T=(drips==='far'&&low?900+5200*h(6)*(.3+.7*D/room):450+1900*h(6)),run2=flow(0,.5,.12);
        for(let k=1;k<=N;k++){const q=k/N;jobs.push([t0+T*run2(q),p[0]+Math.sin(k*.05+n)*r*.5,p[1]+R*.6+D*q,r*(k>N-4?1.3:1.12-.3*q),hue(run,c0+(c1-c0)*(p[0]-x)/span),.74,.2])} }
      X+=(ABC[c][0]+gap)*sx; n++ }) });
  const pad=30,x0=Math.min(...rows.map(r=>r[1]))-pad,y0=Math.min(...rows.map(r=>r[2]-r[4]*.45))-pad,x1=Math.max(...rows.map(r=>r[1]+r[3]))+pad,y1=jobs.reduce((a,j)=>Math.max(a,j[2]),0)+pad,c=document.createElement('canvas'),g=c.getContext('2d'),d=Math.min(1.5,devicePixelRatio||1);
  c.width=(x1-x0)*d;c.height=(y1-y0)*d;g.fillStyle='#000';g.fillRect(0,0,c.width,c.height);g.scale(d,d);g.translate(-x0,-y0);g.fillStyle='#fff';for(const[,x,y,r]of jobs){g.beginPath();g.arc(x,y,r*.96,0,7);g.fill()} P.text(c,x0,y0,x1-x0,y1-y0);
  jobs.sort((a,b)=>a[0]-b[0]); let k=0,t0; const f=t=>{ t0=t0||t; while(k<jobs.length&&(calm||jobs[k][0]<t-t0)){const[,x,y,r,c,a,w=.75]=jobs[k++];P.paint(x,y,r,c,a,w)} if(k<jobs.length)sign=requestAnimationFrame(f) }; sign=requestAnimationFrame(f) }
function letter(){ const W=document.documentElement.clientWidth,H=innerHeight,ph=W<700,m=W*(ph?.05:.04),full=W-2*m;
  const says=spell($('#main h1').textContent); if(!says)return;
  // any other name: one word to a line on a phone, the best two or three lines on a wide screen
  if($('.opening')&&says!=='BERGLIND ERNA TRYGGVADÓTTIR'){ const ws=says.split(' '); let best=null;
    for(let n=1;n<=Math.min(ph?5:3,ws.length);n++){ const goal=wide(says)/n,lines=['']; for(const w of ws){const l=lines[lines.length-1]; if(l&&lines.length<n&&wide(l)+wide(w)/2>goal)lines.push(w); else lines[lines.length-1]=l?l+' '+w:w}
      const t=Math.min(W*(ph?.215:.125),H*(ph?.108:.205),H*(ph?.5:.46)/(lines.length*1.44),full/Math.max(...lines.map(l=>wide(l)))); if(!best||t>best.t*1.04)best={t,lines} }
    const{t,lines}=best; brush(lines.map((l,i)=>[l,m,(ph?56:Math.max(84,H*.112))+i*t*1.44,wide(l)*t*.98,t,RUN[i%3]]),1200,.116,'far') }
  else if($('.opening')){ if(ph){const t=Math.min(W*.215,H*.108),p=t*1.34,y=56;brush([['BERGLIND',m,y,full,t,RUN[0]],['ERNA',W*.26,y+p,W*.69,t,RUN[1]],['TRYGGVA',m,y+2*p,full,t,RUN[2],0,.5],['DÓTTIR',W*.17,y+3*p,W*.78,t,RUN[2],.5,1]],1150,.115,'far')}
    else{const t=Math.min(W*.125,H*.205),y=Math.max(84,H*.112);brush([['BERGLIND',m,y,full*.595,t,RUN[0]],['ERNA',m+full*.665,y,full*.335,t,RUN[1]],['TRYGGVADÓTTIR',m,y+t*1.47,full,t*.92,RUN[2]]],1250,.118,'far')} }
  else { const run=[...RUN[2]].reverse(),y=ph?72:W*.028+72,room=ph?full:W*.56,ws=says.split(' '); let two=null; if(wide(says)>15&&ws.length>1){let cut=1,low=1e9;for(let i=1;i<ws.length;i++){const d=Math.abs(wide(ws.slice(0,i).join(' '))-wide(ws.slice(i).join(' ')));if(d<low){low=d;cut=i}}two=[ws.slice(0,cut).join(' '),ws.slice(cut).join(' ')]}
    const lines=two||[says],t=Math.min((ph?W*.15:W*.082)*(two?.58:1),room/Math.max(...lines.map(l=>wide(l)))*1.45); brush(lines.map((l,i)=>[l,m,y+i*t*1.42,Math.min(room,wide(l)*t*.89),t,run]),950,ph?.105:.094,ph?null:'near') } }
/* ---------- titles of the works: a poster in bare paper. The letters are masked off, the wash flows round them, and the thing itself lies on top ---------- */
let sheet=null; const cx=document.createElement('canvas').getContext('2d'),FACE='"League Gothic"',faceReady=Promise.race([document.fonts.load('40px '+FACE,'AÐÞ').catch(()=>{}),new Promise(r=>setTimeout(r,1500))]);
// every line is set in the size that fills the measure; of all ways to break the title, take the one that covers the most paper
function compose(text,W,H){ let words=(text.trim()||'·').toUpperCase().replace(/(^|\s)(\d+) /g,'$1$2\u00a0').split(/ +/); while(words.length>12)words=words.reduce((a,w,i)=>(i%2?a[a.length-1]+=' '+w:a.push(w),a),[]); const n=words.length; cx.font='400 200px '+FACE; let best=null;
  for(let b=0;b<1<<(n-1);b++){ const L=[[words[0]]]; for(let i=1;i<n;i++)b>>(i-1)&1?L.push([words[i]]):L[L.length-1].push(words[i]); if(L.length>7)continue;
    const R=L.map(l=>{const t=l.join(' '),m=cx.measureText(t);return{t,x:m.actualBoundingBoxLeft/200,w:(m.actualBoundingBoxLeft+m.actualBoundingBoxRight)/200,a:m.actualBoundingBoxAscent/200,d:Math.max(0,m.actualBoundingBoxDescent)/200}}); R.forEach(r=>r.s=W/r.w);
    let h=0; R.forEach((r,i)=>{ if(i)h+=.085*Math.min(r.s,R[i-1].s); h+=r.a*r.s; r.y=h; if(i<R.length-1||r.d>.1)h+=r.d*r.s }); const k=Math.min(1,H/h),z=R.map(r=>r.s),q=Math.max(...z)/Math.min(...z),score=k*k*h/H/(1+.3*Math.max(0,q-1.9)); if(!best||score>best.score)best={R,k,h:h*k,w:W*k,score} }
  best.R.forEach(r=>{r.s*=best.k;r.y*=best.k}); return best }
function title(m,colour,dark){ sheet=P.words=null; const h=$('.hero h1',m),s=h&&$('.script',h); if(!s||h.closest('.quiet')){P.sign(null);return} const text=s.textContent.trim(),ph=innerWidth<700,vw=document.documentElement.clientWidth,H=innerHeight,mx=vw*(ph?.055:.04);
  h.setAttribute('aria-label',[...h.children].map(x=>x.textContent).join(', '));
  if(colour&&dark.toLowerCase()!=='#fdfaf4'){const c=[1,3,5].map(i=>parseInt(colour.substr(i,2),16)),mm=Math.max(...c),mn=Math.min(...c)*.62;h.style.color=`rgb(${c.map(v=>Math.round((v-mn)/(mm-mn||1)*58+4))})`}
  const top=ph?92:104,mirror=$('.o-mirrorphoto',m),foot=mirror?(ph?40:56):h.offsetHeight+(ph?34:52),room=H-top-foot,sv=$('.served',m),ar=parseFloat(sv.style.getPropertyValue('--ar'))||1,wide=ar>2.3;
  // title and thing share the sheet without lying on each other: try the thing beside and under titles of several sizes, and take the pair that fills the paper best
  const w0=wide?vw*.86:Math.min(vw*(ph?.72:.44),H*(ph?.37:.6)*ar),d=Math.min(1.5,devicePixelRatio||1),pad=16,st=8,lo=document.createElement('canvas'),lg=lo.getContext('2d',{willReadFrequently:true}),full=vw-2*mx,bot=H-(ph?foot-4:34);
  const draw=(g,k,T)=>{g.setTransform(1,0,0,1,0,0);g.fillStyle='#000';g.fillRect(0,0,1e5,1e5);g.scale(k,k);g.fillStyle='#fff';T.R.forEach(r=>{g.font=`400 ${r.s}px ${FACE}`;g.fillText(r.t,pad+r.x*r.s,pad+r.y)})};
  let best=null; for(const[f,q]of mirror?[[1,ph?.8:1]]:ph||wide?[[1,.42],[1,.5],[1,.56],[1,.62],[1,.68],[1,.76]]:[[.54,1],[.6,1],[.66,1],[.72,1],[.78,1],[1,.42],[1,.5],[1,.58],[1,.66]]){
    const T=compose(text,full*f,room*q),x0=mx,y0=top+(q<1&&!mirror?(ph?Math.max(0,room*(q-.42)*.12):0):(room-T.h)*(ph?.22:.5)); if(mirror){best={T,x0,y0,pos:[vw/2,H/2],w:w0};break}
    lo.width=Math.ceil((T.w+2*pad)/st);lo.height=Math.ceil((T.h+2*pad)/st);draw(lg,1/st,T); const D=lg.getImageData(0,0,lo.width,lo.height).data,W1=lo.width+1,I=new Float64Array(W1*(lo.height+1)); for(let y=0;y<lo.height;y++){let r=0;for(let x=0;x<lo.width;x++){r+=D[(y*lo.width+x)*4]>110;I[(y+1)*W1+x+1]=I[y*W1+x+1]+r}} // summed areas: how many letter dots lie in a rectangle
    const all=I[I.length-1]||1,at=(x,y)=>I[Math.max(0,Math.min(lo.height,Math.round((y-y0+pad)/st)))*W1+Math.max(0,Math.min(lo.width,Math.round((x-x0+pad)/st)))],a=T.w*T.h/(full*room);
    for(let z=1;z>=.44;z-=.07){ const w=w0*z,h=w/ar,u=w*.45,v=h*.45,xm=wide?vw*.02:mx*.6; for(let X=xm+w/2;X<=vw-xm-w/2+1;X+=vw/48)for(let Y=top+h/2;Y<=bot-h/2+1;Y+=H/48){
      const n=(at(X+u,Y+v)-at(X-u,Y+v)-at(X+u,Y-v)+at(X-u,Y-v))/all; if(n>.02)continue; const score=Math.sqrt(a)+.62*Math.sqrt(w*h/(full*room))-n*3-.05*Math.abs(X-vw*.62)/vw-(f<1?.10*Math.abs(Y-y0-T.h/2)/H:.12*Math.max(0,Y-h/2-y0-T.h-H*.05)/H); if(!best||score>best.score)best={T,x0,y0,pos:[X,Y],w,score} } } }
  if(!best){const T=compose(text,full,room*.6);best={T,x0:mx,y0:top,pos:[vw/2,bot-w0*.25/ar],w:w0*.5}} // hardly any room: the thing at the foot, small
  if(!mirror){ const b=best,hh=b.w/ar/2,a=Math.min(b.y0,b.pos[1]-hh)-top,z=bot-Math.max(b.y0+b.T.h,b.pos[1]+hh),q=Math.min((z-a)*(ph?.42:.5),top+room-b.y0-b.T.h); b.y0+=q;b.pos[1]+=q } // the two of them in the middle of the sheet
  const{T,x0,y0,pos,w}=best,c=document.createElement('canvas'),g=c.getContext('2d'); c.width=(T.w+2*pad)*d;c.height=(T.h+2*pad)*d; draw(g,d,T);
  const o=$('.hero',m).getBoundingClientRect(),mt=m.getBoundingClientRect(); sv.style.setProperty('--ox',pos[0]-o.left+'px');sv.style.setProperty('--oy',pos[1]-(o.top-mt.top)+'px');sv.style.setProperty('--ow',w+'px');
  $('.hero',m).style.setProperty('--ly',y0+T.h+(ph?16:20)-(o.top-mt.top)+'px'); P.sign(c,x0-pad,y0-pad,T.w+2*pad,T.h+2*pad);
  const far=c=>{const q=[1,3,5].map(i=>parseInt(c.substr(i,2),16)),k=[1,3,5].map(i=>parseInt((colour||'#ffffff').substr(i,2),16));return Math.hypot(...q.map((v,i)=>v-k[i]))};
  P.words={c,x:x0-pad,y:y0-pad,w:T.w+2*pad,h:T.h+2*pad}; // for the effects, which keep off the letters
  sheet={m,g,d,x:x0-pad,y:y0-pad,r:Math.min(30,Math.max(9,T.R.reduce((s,r)=>s+r.s,0)/T.R.length*.085)),w:c.width,h:c.height,col:[...RUN[0],...RUN[1]].filter(c=>far(c)>95)} }
// the mouse is a wet brush: wherever it crosses a letter, the bare paper drinks colour
let was=null,wasId; const wet=e=>{ const k=sheet; if(e.pointerId!==wasId)was=null; wasId=e.pointerId; if(!k||busy||!k.m.isConnected||scrollY>innerHeight){was=null;return} const x=e.clientX,y=e.clientY+scrollY,a=was||[x,y],l=Math.hypot(x-a[0],y-a[1]),n=Math.max(1,Math.min(14,Math.ceil(l/(k.r*.42))));
  for(let i=1;i<=n;i++){ const X=a[0]+(x-a[0])*i/n,Y=a[1]+(y-a[1])*i/n,u=(X-k.x)*k.d,v=(Y-k.y)*k.d; if(u<0||v<0||u>=k.w||v>=k.h||k.g.getImageData(u|0,v|0,1,1).data[0]<100)continue; P.paint(X,Y,k.r*(1+.16*Math.sin((X+Y)*.03)+.08*Math.random()),hue(k.col,Math.min(.99,Math.max(0,u/k.w+.12*Math.sin(Y*.02)))),e.type==='pointerdown'?.6:.30,1) } was=[x,y] }; addEventListener('pointermove',wet,{passive:true}); addEventListener('pointerdown',e=>{if(e.pointerType==='touch')wet(e)},{passive:true});
document.documentElement.classList.toggle('painted',P.wet);

let wish=0;function dress(){ const m=$('#main'),g=m.dataset.garnish; B.classList.toggle('at-opening',!!$('.opening')); tidy(); lay(); drift(); cancelAnimationFrame(sign); stray(); if(isHome()&&P.wet)letter(); const turn=++wish,play=()=>{ if(turn===wish&&$('#main')===m&&GARNISH[g])try{GARNISH[g](m)}catch(e){console.error(e)} }; if(g)GARNISH[g]?play():GARNISH.fetch().then(play,()=>{}) }
let rt,rw=innerWidth,rh=innerHeight; addEventListener('resize',()=>{ if(innerWidth===rw&&Math.abs(innerHeight-rh)<rh*.25)return; rw=innerWidth;rh=innerHeight; clearTimeout(rt);rt=setTimeout(()=>{P.resize();GARNISH.off();$$('.fx,.pour,.hint,.dollop').forEach(x=>x.remove());title($('#main'),B.dataset.colour,B.dataset.ink);dress()},250)});
$$('link[rel=icon]').forEach(l=>l.href=l.href); Promise.all([document.fonts.ready,faceReady]).then(()=>isHome()||calm||!P.ok||!$('.served')?(title($('#main'),B.dataset.colour,B.dataset.ink),$('#main').classList.remove('first'),dress()):(title($('#main'),B.dataset.colour,B.dataset.ink),firstCourse()));
})();
