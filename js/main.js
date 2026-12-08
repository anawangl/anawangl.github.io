const $=(s,r=document)=>[...r.querySelectorAll(s)],$1=(s,r=document)=>r.querySelector(s);
const root=document.documentElement,S=$('.scene'),RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
const pad=n=>String(n).padStart(2,'0');

/* ───── 主题切换 + 滚动至 Stop Watching Me 自动无痕切换深色 ───── */
let userTh='',autoDark=false;
try{userTh=localStorage.th||''}catch{}
const applyTh=()=>{const isDark=autoDark||userTh==='blue';root.dataset.theme=isDark?'blue':'';$1('#th').textContent=isDark?'☀ Light':'◐ Dark'};
applyTh();
$1('#th').onclick=()=>{autoDark=false;userTh=(root.dataset.theme==='blue')?'':'blue';try{localStorage.th=userTh}catch{};applyTh()};

const darkSec=$1('#jianshi');
if(darkSec){
  new IntersectionObserver(es=>es.forEach(e=>{
    autoDark=e.isIntersecting;
    applyTh();
  }),{threshold:.18}).observe(darkSec);
}

/* ───── 素材加载 ───── */
const probe=u=>new Promise(r=>{const v=/\.(mp4|webm)$/i.test(u),e=document.createElement(v?'video':'img');
  if(v){e.muted=e.loop=e.playsInline=e.autoplay=true;e.onloadeddata=()=>r(e)}else{e.alt='';e.onload=()=>r(e)}
  e.onerror=()=>r(null);e.src=u});

async function fill(s){for(const u of s.dataset.src.split('|')){const e=await probe(u);if(e){s.replaceChildren(e);s.classList.add('ok');break}}}

async function seq(c){
  const {seq:p,cls='slot',min=4,r='16/10'}=c.dataset,mk=()=>Object.assign(document.createElement('figure'),{className:cls});
  let n=0;
  for(;;){let e=null;for(const x of['jpg','png','webp'])if(e=await probe(`${p.replace('{n}',n+1)}.${x}`))break;
    if(!e)break;n++;const f=mk();f.classList.add('ok');f.append(e);c.append(f)}
  if(!n)for(let i=1;i<=min;i++){const f=mk();f.style.setProperty('--r',r);f.innerHTML=`<span>${p.replace('{n}',i)}.jpg</span>`;c.append(f)}
}

/* 摄影画廊 */
async function photos(){
  const D='assets/photos/',ok=/\.(jpe?g|png|webp|avif|gif)$/i;let l=[];
  try{const r=await fetch(D+'photos.json',{cache:'no-cache'});if(r.ok)l=await r.json()}catch{}
  if(!l.length)try{const r=await fetch(D);if(r.ok)l=[...(await r.text()).matchAll(/href="([^"?#]+)"/g)].map(m=>decodeURIComponent(m[1].split('/').pop()))}catch{}
  if(!l.length){const m=location.hostname.match(/^(.+)\.github\.io$/);
    if(m){const seg=location.pathname.split('/')[1],repo=seg&&!seg.includes('.')?seg:m[0];
      try{const r=await fetch(`https://api.github.com/repos/${m[1]}/${repo}/contents/assets/photos`);if(r.ok)l=(await r.json()).map(f=>f.name)}catch{}}}
  if(!l.length){
    l=[
      "Baishan 2026.jpg","Baishan 2026 sika deer.jpg","Baishan 2026 sika deer 2.jpg",
      "Busan, 2026.jpg","Busan busker, 2026.jpg","Busan street, 2026.jpg","Busan woman, 2026.jpg",
      "Fudan autumn,2026.jpg","Jeju women, 2026.jpg","Picasso, 2026.jpg",
      "Shanghai, 2026a.jpg","Shanghai, 2026b.jpg","The Lake of Heaven, 2026.jpg",
      "Wenzhou, 2026.jpg","Yanji, 2026.jpg",
      "Arashiyama, 2025.jpg","Changsha, 2025.jpg","Fudan autumn, 2025.jpg","Fudan cats, 2025.jpg",
      "Huzhou,2025.jpg","Kanagawa,2025.jpg","Kyoto, 2025c.jpg","Mount Fuji 2025.jpg",
      "Qingdao 2025.jpg","Sensoji Temple 2025.png","Tokyo street, 2025.jpg",
      "Hangzhou,2024.jpg","HongKong,2024a.jpg","HongKong, 2024b.jpg",
      "Huzhou cat, 2024.jpg","Qingdao  sunrise, 2024.jpg","Shanghai work day, 2024.jpg",
      "Cloud,2023.jpg","USST, 2023.jpg","Xihu, 2023.jpg","Yancheng, 2023.jpg",
      "Fudan Spring.jpg","Huzhou.jpg","Kyoto.jpg","the night view of Busan.jpg"
    ];
  }
  return l.filter(f=>ok.test(f));
}
async function wall(){
  const L=await photos(),h=$1('#hang');$1('#cnt').textContent=L.length;
  if(!L.length){h.innerHTML='<figure class="fr"><div class="mat"><div class="slot" style="--r:3/4"><span>assets/photos/</span></div></div><figcaption>No.00 · Awaiting Photos</figcaption></figure>'.repeat(4);return}
  L.forEach((f,i)=>{const t=f.replace(/\.[^.]+$/,'').replace(/_/g,' '),g=document.createElement('figure');
    g.className='fr';g.innerHTML='<div class="mat"><img loading="lazy" decoding="async"></div><figcaption></figcaption>';
    Object.assign($1('img',g),{src:'assets/photos/'+encodeURIComponent(f),alt:t});$1('figcaption',g).textContent=`No.${pad(i+1)} · ${t}`;h.append(g)});
}

/* 摄影画廊折叠 / 展开控制 */
const galBox=$1('#galBox'),galTog=$1('#galTog');
if(galBox&&galTog){
  galTog.onclick=()=>{
    const collapsed=galBox.classList.toggle('collapsed');
    galTog.textContent=collapsed?`Expand All ${$1('#cnt').textContent} Frames ↓`:'Collapse Gallery ↑';
  };
}

/* 03 Narrative Films 交互片单切换 */
const reelItems=$('.reel-item'),reelViews=$('.reel-view');
const setReel=i=>{
  reelItems.forEach((el,k)=>el.classList.toggle('on',k===i));
  reelViews.forEach((el,k)=>el.classList.toggle('on',k===i));
};
reelItems.forEach((el,i)=>{
  el.onclick=()=>setReel(i);
  el.onmouseenter=()=>setReel(i);
});

/* 复制邮箱按钮 */
const cpBtn=$1('#cpMail');
if(cpBtn){
  cpBtn.onclick=async()=>{
    const mail=cpBtn.dataset.mail;
    try{await navigator.clipboard.writeText(mail)}catch{}
    cpBtn.textContent='Copied ✓';
    setTimeout(()=>cpBtn.textContent='Copy Email',2000);
  };
}

function index(){
  $('[data-stack]').forEach(c=>{const k=$('.slot',c);c.style.setProperty('--n',k.length);k.forEach((e,i)=>{e.style.setProperty('--i',i);e.dataset.n=pad(i+1)})});
  $('.hs .slot').forEach((e,i)=>e.dataset.n=i+1);
}

/* ───── 滚动叙事 ───── */
const bar=$1('.bar'),G=$1('.g');
function measure(){
  $('.hs').forEach(s=>{const dx=Math.max(0,$1('.track',s).scrollWidth-innerWidth);s.style.setProperty('--dx',-dx+'px');s.style.height=dx+innerHeight*1.4+'px'});
  $('.long').forEach(s=>{const v=$1('.vp',s),i=$1('img',v);s.style.setProperty('--dy',-(i?Math.max(0,i.offsetHeight-v.clientHeight):0)+'px')});
}
function frame(){
  const h=innerHeight;bar.style.setProperty('--sp',(scrollY/Math.max(1,root.scrollHeight-h)).toFixed(4));
  S.forEach(s=>{const r=s.getBoundingClientRect();if(r.bottom<-h||r.top>2*h)return;
    const p=RM?1:Math.min(1,Math.max(0,-r.top/Math.max(1,r.height-h)));
    s.style.setProperty('--p',p.toFixed(4));s.classList.toggle('rdy',p>.33)});
}
let tk=0;const tick=()=>tk||(tk=requestAnimationFrame(()=>{tk=0;frame()}));
addEventListener('scroll',tick,{passive:true});
addEventListener('resize',()=>{measure();tick()});
new ResizeObserver(()=>{measure();tick()}).observe($1('.track'));

/* ───── 嵌入作品 ───── */
const lazy=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;const f=e.target,u=f.dataset.lazy;lazy.unobserve(f);
  fetch(u,{method:'HEAD'}).then(r=>r.ok,()=>true).then(ok=>{if(!ok)return f.remove();f.onload=()=>$1('.ph',f.parentNode)?.remove();f.src=u})}),{rootMargin:'100% 0px'});
$('[data-lazy]').forEach(f=>lazy.observe(f));
const live=v=>G.classList.toggle('live',v);
$1('.go',G).onclick=()=>live(true);$1('.out',G).onclick=()=>live(false);
$1('.fs',G).onclick=()=>$1('iframe',G)?.requestFullscreen?.();

/* ───── 蔡伦造纸：墨稿 ⇄ 原片 ───── */
$1('.tog').onclick=()=>$1('.e').classList.toggle('raw');

/* ───── 章节标尺 + 入场动画 ───── */
const rail=$1('#rail'),secs=$('[data-sec]');
secs.forEach(s=>rail.append(Object.assign(document.createElement('a'),{href:'#'+s.id})));
$('a',rail).forEach((a,i)=>a.dataset.l=secs[i].dataset.sec);
const act=new IntersectionObserver(es=>es.forEach(e=>e.isIntersecting&&$('a',rail).forEach(a=>a.classList.toggle('on',a.hash==='#'+e.target.id))),{rootMargin:'-45% 0px -45% 0px'});
secs.forEach(s=>act.observe(s));
$('.stg').forEach(g=>[...g.children].forEach((e,i)=>{e.classList.add('rv');e.style.setProperty('--i',i)}));
const rv=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;rv.unobserve(e.target);setTimeout(()=>e.target.classList.add('in'),(+e.target.style.getPropertyValue('--i')||0)*70)}),{threshold:.12});
$('.rv').forEach(e=>rv.observe(e));

/* ───── 灯箱 ───── */
const lb=$1('.lb'),li=$1('img',lb),lc=$1('span',lb);let grp=[],gi=0,tx=0;
const open=b=>{lb.hidden=!b;root.style.overflow=b?'hidden':''};
const show=i=>{gi=(i+grp.length)%grp.length;const m=grp[gi];li.src=m.currentSrc||m.src;lc.textContent=`${gi+1} / ${grp.length}${m.alt?' · '+m.alt:''}`};
addEventListener('click',e=>{
  const f=e.target.closest('.zoom figure'),m=f&&$1('img',f);
  if(m){grp=$('img',f.closest('.zoom'));lb.classList.toggle('framed',f.closest('.zoom').classList.contains('framed'));open(true);show(grp.indexOf(m))}
  else if(e.target.closest('.lb .x')||e.target===lb)open(false);
  else{const d=e.target.closest('.lb [data-d]');d&&show(gi+ +d.dataset.d)}});
addEventListener('keydown',e=>{
  if(lb.hidden)return e.key==='Escape'&&live(false);
  if(e.key==='Escape')open(false);if(e.key==='ArrowLeft')show(gi-1);if(e.key==='ArrowRight')show(gi+1)});
lb.addEventListener('touchstart',e=>tx=e.touches[0].clientX,{passive:true});
lb.addEventListener('touchend',e=>{const d=e.changedTouches[0].clientX-tx;Math.abs(d)>50&&show(gi+(d<0?1:-1))});

/* ───── 画廊射灯（完整保留，未改动） ───── */
const wl=$1('.wall');
wl.addEventListener('pointermove',e=>{const r=wl.getBoundingClientRect();wl.style.setProperty('--mx',e.clientX-r.left+'px');wl.style.setProperty('--my',e.clientY-r.top+'px')});

/* ───── 启动 ───── */
Promise.all([...$('[data-src]').map(fill),...$('.seq').map(seq),wall()]).then(()=>{index();measure();frame()});
measure();frame();