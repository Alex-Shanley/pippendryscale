// Frame count per set. After exporting the Higgsfield video, set this to the number of files in frames/desktop.
const COUNT=151, reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const BASE=''; // WordPress: set to the uploads URL, e.g. '/wp-content/uploads/pippin/'
const set=innerWidth<768?'mobile':'desktop';
const src=i=>`${BASE}frames/${set}/f_${String(i+1).padStart(4,'0')}.webp`;
const hasGsap=typeof gsap!=='undefined'&&typeof ScrollTrigger!=='undefined';
if(hasGsap)gsap.registerPlugin(ScrollTrigger);

// ---- hero frame sequence on canvas
const cv=document.getElementById('seq'),ctx=cv.getContext('2d'),imgs=[];let cur=-1,target=0,loaded=0;
function fit(){const d=devicePixelRatio>1?1.5:1;cv.width=innerWidth*d;cv.height=innerHeight*d;cur=-1;draw()}
function draw(){const i=Math.round(target),im=imgs[i];if(!im||!im.complete||!im.naturalWidth||cur===i)return;cur=i;
 const s=Math.max(cv.width/im.naturalWidth,cv.height/im.naturalHeight),w=im.naturalWidth*s,h=im.naturalHeight*s;
 ctx.drawImage(im,(cv.width-w)/2,(cv.height-h)/2,w,h)}
(function loop(){draw();requestAnimationFrame(loop)})();
addEventListener('resize',fit);fit();

// ---- captions: each .cap fades in after data-in and out before data-out (data-in-m / data-out-m override on the mobile video, whose beats land later)
const caps=[...document.querySelectorAll('.cap')];
function captions(p){caps.forEach(c=>{const m=set==='mobile',a=+((m&&c.dataset.inM)||c.dataset.in),b=+((m&&c.dataset.outM)||c.dataset.out),f=.07;
 const o=Math.max(0,Math.min(1,(p-a)/f+(a===0?1:0),(b-p)/f));
 c.style.opacity=o;c.style.transform=`translateY(${(1-o)*(p<a+f?40:-40)}px)`})}
captions(0);

// ---- loader
const pct=document.getElementById('loadpct'),ld=document.getElementById('loader');
let started=false;
function done(){if(started)return;started=true;ld.classList.add('done');fit();if(hasGsap&&!reduced)init();else fallback()}
setTimeout(done,8000); // never trap visitors behind the loader
const n=reduced?1:COUNT;
for(let i=0;i<n;i++){const im=new Image();im.onload=im.onerror=()=>{pct.textContent=Math.round(++loaded/n*100)+'%';if(loaded===n)done()};im.src=src(i);imgs.push(im)}

// No GSAP (blocked CDN) or reduced motion: first frame, first caption, plain panel colours.
function fallback(){target=0;cur=-1;draw();caps.forEach((c,i)=>{c.style.opacity=i===0?1:0;c.style.transform='none'});
 document.querySelectorAll('.screen').forEach(s=>s.style.background=s.dataset.bg)}
document.documentElement.classList.remove('no-js');

// ---- in-page links scroll smoothly (honours scroll-margin-top and reduced motion)
document.addEventListener('click',e=>{
 const a=e.target.closest('a[href^="#"]');if(!a||e.defaultPrevented||e.metaKey||e.ctrlKey)return;
 const el=document.querySelector(a.getAttribute('href'));if(!el)return;
 e.preventDefault();el.scrollIntoView({behavior:reduced?'auto':'smooth',block:'start'});history.pushState(null,'',a.getAttribute('href'));
});

// ---- series: photo fallback (GSAP colour wash + piece parallax)
let washOn=false;
function seriesWash(){
 if(washOn||!hasGsap||reduced)return;washOn=true;
 const series=document.getElementById('series'),wash=(bg,light)=>gsap.to(series,{backgroundColor:bg,color:light?'#161412':'#fff',duration:.8,ease:'power2.inOut',overwrite:true});
 const sts=[];
 document.querySelectorAll('.screen').forEach(s=>{
  const go=()=>wash(s.dataset.bg,s.classList.contains('light'));
  sts.push([ScrollTrigger.create({trigger:s,start:'top 85%',end:'bottom 85%',onToggle:t=>t.isActive&&go()}),go]);
  gsap.fromTo(s.querySelector('.piece'),{scale:.92,y:48},{scale:1,y:-24,ease:'none',scrollTrigger:{trigger:s,start:'top bottom',end:'bottom top',scrub:true}});
 });
 const head=()=>wash('#f4f1ec',true);
 sts.push([ScrollTrigger.create({trigger:'.series-head',start:'top 85%',end:'bottom 85%',onToggle:t=>t.isActive&&head()}),head]);
 ScrollTrigger.refresh();
 // created mid-page (e.g. after the 3D module failed): apply the wash for where we already are
 sts.forEach(([st,go])=>st.isActive&&go());
}

// ---- series: scroll-driven 3D vessel (needs WebGL, ES module import maps, and motion allowed)
const can3D=!reduced&&!!window.HTMLScriptElement&&HTMLScriptElement.supports&&HTMLScriptElement.supports('importmap')&&(()=>{try{const c=document.createElement('canvas');return !!(c.getContext('webgl2')||c.getContext('webgl'))}catch(e){return false}})();
// practice scene: one step at a time while the vessel is thrown (0–⅓), incised (⅓–⅔) and glazed (⅔–1)
const practiceEl=document.querySelector('.practice'),steps=[...practiceEl.querySelectorAll('.process li')];
let stepNow=-1;
function practiceStep(p){
 practiceEl.style.setProperty('--p',p.toFixed(4));
 const k=p<0.33?0:p<0.66?1:2;if(k===stepNow)return;stepNow=k;
 steps.forEach((li,i)=>{li.classList.toggle('active',i===k);li.setAttribute('aria-hidden',i===k?'false':'true')});
}
if(can3D){
 document.documentElement.classList.add('three-on');practiceStep(0);
 const seriesEl=document.getElementById('series');
 const go=()=>import('./series3d.js').then(m=>{
   m.start({series:seriesEl,screens:[...seriesEl.querySelectorAll('.screen')],onBg:c=>{const hex='#'+c.getHexString();seriesEl.style.backgroundColor=hex;seriesEl.style.color=contrast(hex,'#ffffff')>=4.5?'#fff':'#161412'},
    practice:practiceEl,onPractice:practiceStep});
 }).catch(err=>{ // CDN blocked or WebGL failed: back to the photos
   console.warn('3D series unavailable, using photos',err);document.documentElement.classList.remove('three-on');steps.forEach(li=>li.removeAttribute('aria-hidden'));document.querySelector('.series-gl')?.remove();if(started)seriesWash();
 });
 // lazy: fetch three.js only when #series is about a screen away, so the hero loads first
 const lazy=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){lazy.disconnect();go()}},{rootMargin:'120% 0px'});
 lazy.observe(seriesEl);
}

function init(){
 ScrollTrigger.create({trigger:'.hero',start:'top top',end:'bottom bottom',scrub:true,onUpdate:s=>{target=s.progress*(COUNT-1);captions(s.progress)}});
 // With the 3D vessel, series3d.js drives the background; otherwise the photo pieces get the GSAP wash.
 if(!document.documentElement.classList.contains('three-on'))seriesWash();
 // Counters run once, the first time they come into view.
 if(!retroPin)document.querySelectorAll('[data-n]').forEach(el=>{const v={n:0};el.textContent='0';
  gsap.to(v,{n:+el.dataset.n,duration:1.6,ease:'power3.out',scrollTrigger:{trigger:el,start:'top 85%',once:true},onUpdate:()=>el.textContent=Math.round(v.n)})});
}

// ---- retrospective: pinned; the portrait grows from its frame to full screen, the copy turns white
// over it and the counters climb with scroll (never back down). Off with reduced motion.
const retroPin=!reduced;
if(retroPin){
 document.documentElement.classList.add('retro-pin');
 const sec=document.getElementById('retrospective'),stage=sec.querySelector('.retro-stage'),fig=sec.querySelector('.portrait'),copy=sec.querySelector('.retro-copy');
 const nums=[...sec.querySelectorAll('[data-n]')];nums.forEach(n=>n.textContent='0');
 const clamp=x=>Math.min(1,Math.max(0,x)),sm=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)},io=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,L=(a,b,t)=>a+(b-a)*t;
 let best=0,queued=false;
 const update=()=>{queued=false;
  const W=innerWidth,H=innerHeight,r=sec.getBoundingClientRect(),p=clamp(-r.top/Math.max(1,r.height-H));
  const mob=W<768,fh=mob?H*.28:Math.min(W*.425*1.25,H*.8);
  const f=mob?{l:W*.05,t:H*.09,w:W*.9,h:fh}:{l:W*.05,t:(H-fh)/2,w:W*.425,h:fh};
  const e=io(sm(.04,.42,p));
  fig.style.left=L(f.l,0,e)+'px';fig.style.top=L(f.t,0,e)+'px';fig.style.width=L(f.w,W,e)+'px';fig.style.height=L(f.h,H,e)+'px';fig.style.borderRadius=L(6,0,e)+'px';
  // the copy and shade follow how much of the copy the growing image actually covers
  const fx=L(f.l,0,e)+L(f.w,W,e),fy=L(f.t,0,e)+L(f.h,H,e),cr=copy.getBoundingClientRect();
  const cover=mob?clamp((fy-cr.top)/cr.height):clamp((fx-cr.left)/cr.width);
  const shade=sm(.02,.5,cover),w=sm(.12,.55,cover);
  stage.style.setProperty('--shade',shade.toFixed(3));
  const c=Math.round(L(22,255,w)),c2=Math.round(L(20,255,w)),c3=Math.round(L(18,255,w));copy.style.setProperty('--copy',`rgb(${c},${c2},${c3})`);
  best=Math.max(best,sm(.45,.78,p));const k=1-Math.pow(1-best,3);nums.forEach(n=>n.textContent=Math.round(+n.dataset.n*k));
  const dark=shade>.55;sec.dataset.nav=dark?'dark':'light';if(dark)sec.dataset.tint='#1c1816';else delete sec.dataset.tint;
  navTone();
 };
 const req=()=>{if(!queued){queued=true;requestAnimationFrame(update)}};
 addEventListener('scroll',req,{passive:true});addEventListener('resize',req);req(); // first run next frame, after the nav code below is ready
}

// ---- images: warm placeholder until loaded, then fade in
document.querySelectorAll('.media img').forEach(img=>{
 const on=()=>img.classList.add('loaded');
 if(img.complete&&img.naturalWidth)on();else{img.addEventListener('load',on,{once:true});img.addEventListener('error',on,{once:true})}
});

// ---- glaze swatches, sampled from the photos (python3 sample_colors.py)
[['#d34243','Breakaway red'],['#f67825','Ochre'],['#ce8d57','Escarpment'],['#8e1620','Tanami'],['#c15a53','Desert'],['#33766a','Kimberley teal'],['#c9b25c','Citrus'],['#e6c985','Pakistan'],['#b87271','Dusk'],['#5e4258','Lustre'],['#2a2a2e','Charcoal'],['#e9e6e1','Porcelain']]
.forEach(([h,name])=>{const d=document.createElement('div');d.className='sw';d.style.background=h;d.title=name+' '+h;d.textContent=name;
 if(contrast(h,'#ffffff')<4.5)d.style.color='#161412';document.getElementById('swatches').append(d)});

document.getElementById('nl').addEventListener('submit',e=>{e.preventDefault();document.getElementById('nlmsg').textContent='Thank you — you’re on the list.';e.target.reset()});

// ---- contrast helpers (WCAG relative luminance)
function lum(hex){const c=hex.replace('#','').match(/../g).map(x=>{x=parseInt(x,16)/255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4});return .2126*c[0]+.7152*c[1]+.0722*c[2]}
function contrast(a,b){const [x,y]=[lum(a),lum(b)].sort((m,n)=>n-m);return (x+.05)/(y+.05)}
function rgba(hex,a){const [r,g,b]=hex.replace('#','').match(/../g).map(x=>parseInt(x,16));return `rgba(${r},${g},${b},${a})`}

// ---- nav: transparent over the hero, then a blurred bar tinted to the section under it.
// White text is used on a tint only if it reaches 4.5:1; otherwise the bar switches to ink text.
const nav=document.querySelector('.nav'),zones=[...document.querySelectorAll('[data-nav]')];
function navTone(){
 const y=nav.offsetHeight/2;let z=null;
 for(const el of zones){const r=el.getBoundingClientRect();if(r.top<=y&&r.bottom>y)z=el} // last match = innermost
 if(!z||z.dataset.nav==='hero'){nav.dataset.mode='hero';return}
 const tint=z.dataset.tint;
 if(!tint){nav.dataset.mode='light';return}
 nav.style.setProperty('--tint',rgba(tint,.92));
 nav.dataset.mode=(z.dataset.nav==='dark'&&contrast(tint,'#ffffff')>=4.5)?'dark':'tint-light';
}
addEventListener('scroll',navTone,{passive:true});addEventListener('resize',navTone);navTone();

// ---- mobile menu: full-screen overlay, Esc closes, focus kept inside while open
const menu=document.getElementById('menu'),mbtn=document.querySelector('.menu-btn'),mlabel=mbtn.querySelector('.menu-label');
let closeTimer;
function openMenu(){clearTimeout(closeTimer);menu.hidden=false;document.body.classList.add('menu-open');mbtn.setAttribute('aria-expanded','true');mlabel.textContent='Close';
 requestAnimationFrame(()=>requestAnimationFrame(()=>menu.classList.add('open')));menu.querySelector('a').focus({preventScroll:true})}
function closeMenu(refocus=true){if(menu.hidden)return;menu.classList.remove('open');document.body.classList.remove('menu-open');mbtn.setAttribute('aria-expanded','false');mlabel.textContent='Menu';
 closeTimer=setTimeout(()=>{menu.hidden=true},reduced?0:350);if(refocus)mbtn.focus({preventScroll:true});navTone()}
mbtn.addEventListener('click',()=>mbtn.getAttribute('aria-expanded')==='true'?closeMenu():openMenu());
menu.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>closeMenu(false)));
addEventListener('keydown',e=>{
 if(menu.hidden)return;
 if(e.key==='Escape'){closeMenu();return}
 if(e.key==='Tab'){const f=[mbtn,...menu.querySelectorAll('a')],i=f.indexOf(document.activeElement);
  if(e.shiftKey&&i<=0){e.preventDefault();f[f.length-1].focus()}else if(!e.shiftKey&&i===f.length-1){e.preventDefault();f[0].focus()}}
});
matchMedia('(min-width:768px)').addEventListener('change',e=>e.matches&&closeMenu(false));
