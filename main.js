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

function init(){
 ScrollTrigger.create({trigger:'.hero',start:'top top',end:'bottom bottom',scrub:true,onUpdate:s=>{target=s.progress*(COUNT-1);captions(s.progress)}});
 const series=document.getElementById('series');
 document.querySelectorAll('.screen').forEach(s=>{
  ScrollTrigger.create({trigger:s,start:'top 55%',end:'bottom 55%',onToggle:t=>t.isActive&&gsap.to(series,{backgroundColor:s.dataset.bg,color:s.classList.contains('light')?'#1a1817':'#fff',duration:.9,ease:'power3.out'})});
  gsap.fromTo(s.querySelector('.piece'),{scale:.86,y:80,rotate:s.classList.contains('flip')?2:-2},{scale:1,y:-40,rotate:0,ease:'none',scrollTrigger:{trigger:s,start:'top bottom',end:'bottom top',scrub:true}});
  gsap.from(s.querySelector('h2'),{xPercent:-12,opacity:0,duration:1.1,ease:'power3.out',scrollTrigger:{trigger:s,start:'top 60%'}});
 });
 ScrollTrigger.create({trigger:'.series-head',start:'top 80%',onEnter:()=>gsap.to(series,{backgroundColor:'#efece7',color:'#1a1817',duration:.6}),onEnterBack:()=>gsap.to(series,{backgroundColor:'#efece7',color:'#1a1817',duration:.6})});
 document.querySelectorAll('[data-n]').forEach(el=>{const v={n:0};el.textContent='0';gsap.to(v,{n:+el.dataset.n,duration:1.6,ease:'power3.out',scrollTrigger:{trigger:el,start:'top 85%'},onUpdate:()=>el.textContent=Math.round(v.n)})});
 gsap.from('.wordmark',{yPercent:60,opacity:0,ease:'none',scrollTrigger:{trigger:'footer',start:'top bottom',end:'bottom bottom',scrub:true}});
}

// ---- lazy-load photos
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){const u=e.target.dataset.img;const t=new Image();t.onload=()=>e.target.style.backgroundImage=`url(${u})`;t.src=BASE+u;io.unobserve(e.target)}}),{rootMargin:'400px'});
document.querySelectorAll('[data-img]').forEach(el=>io.observe(el));

// ---- glaze swatches, sampled from the photos (python3 sample_colors.py)
[['#d34243','Breakaway red'],['#f67825','Ochre'],['#ce8d57','Escarpment'],['#8e1620','Tanami'],['#c15a53','Desert'],['#3e8a7c','Kimberley teal'],['#c9b25c','Citrus'],['#e6c985','Pakistan'],['#b87271','Dusk'],['#5e4258','Lustre'],['#2a2a2e','Charcoal'],['#e9e6e1','Porcelain']]
.forEach(([h,name])=>{const d=document.createElement('div');d.className='sw';d.style.background=h;d.title=name+' '+h;d.textContent=name;
 if(['#e6c985','#e9e6e1','#c9b25c'].includes(h))d.style.color='#1a1817';document.getElementById('swatches').append(d)});

document.getElementById('nl').addEventListener('submit',e=>{e.preventDefault();document.getElementById('nlmsg').textContent='Thank you — you’re on the list.';e.target.reset()});

// ---- nav: dark text over light sections
const nav=document.querySelector('.nav'),lights=[...document.querySelectorAll('[data-nav="dark"]')];
function navTone(){const y=nav.offsetHeight/2;nav.classList.toggle('dark',lights.some(el=>{const r=el.getBoundingClientRect();return r.top<=y&&r.bottom>y}))}
addEventListener('scroll',navTone,{passive:true});navTone();
