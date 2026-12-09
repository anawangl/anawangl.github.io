const $=(s,r=document)=>[...r.querySelectorAll(s)],$1=(s,r=document)=>r.querySelector(s);
const root=document.documentElement,S=$('.scene'),RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
const pad=n=>String(n).padStart(2,'0');

/* ───── 工业草图加载界面的交互与平滑进入 ───── */
const loader=$1('#loader'),ldBar=$1('#ldBar'),ldPct=$1('#ldPct'),ldStat=$1('#ldStat'),ldReticle=$1('#ldReticle'),ldReadout=$1('#ldReadout');
let ldProgress=0,ldFinished=false;
const setLoad=p=>{
  ldProgress=Math.min(100,Math.max(ldProgress,Math.round(p)));
  if(ldBar)ldBar.style.width=ldProgress+'%';
  if(ldPct)ldPct.textContent=pad(ldProgress)+'%';
};
const closeLoader=()=>{
  if(ldFinished||!loader)return;
  ldFinished=true;setLoad(100);
  if(ldStat)ldStat.textContent='Calibration complete · Ready';
  setTimeout(()=>loader.classList.add('done'),260);
};
if(loader){
  loader.addEventListener('pointermove',e=>{
    const r=loader.getBoundingClientRect(),nx=(e.clientX-r.left)/r.width-.5,ny=(e.clientY-r.top)/r.height-.5;
    const deg=Math.round(nx*90),mm=Math.round(35+ny*30);
    if(ldReticle)ldReticle.style.transform=`rotate(${deg}deg) scale(${(1+Math.abs(ny)*.12).toFixed(2)})`;
    if(ldReadout)ldReadout.textContent=`OPTICS ${mm}MM · AXIS ${deg}° · STREAMING ARCHIVE`;
  });
  $1('#ldSkip')?.addEventListener('click',closeLoader);
  setTimeout(closeLoader,3200);
}

/* ───── 主题切换 ───── */
let userTh='',autoDark=false;
try{userTh=localStorage.th||''}catch{}
const applyTh=()=>{const isDark=autoDark||userTh==='blue';root.dataset.theme=isDark?'blue':'';$1('#th').textContent=isDark?'☀ Light':'◐ Dark'};
applyTh();
$1('#th').onclick=()=>{autoDark=false;userTh=(root.dataset.theme==='blue')?'':'blue';try{localStorage.th=userTh}catch{};applyTh()};

/* ───── 顶部铅笔手绘线条波形动效 ───── */
const wCv=$1('#waveCv');
if(wCv){
  const wCtx=wCv.getContext('2d');
  let wt=0,mx=.5,my=.5;
  $1('.wall')?.addEventListener('pointermove',e=>{mx=e.clientX/Math.max(1,innerWidth);my=e.clientY/Math.max(1,innerHeight)});
  const drawPencilWave=()=>{
    const dpr=Math.min(2,devicePixelRatio||1),w=wCv.clientWidth||900,h=wCv.clientHeight||220;
    if(wCv.width!==w*dpr||wCv.height!==h*dpr){wCv.width=w*dpr;wCv.height=h*dpr}
    wCtx.setTransform(dpr,0,0,dpr,0,0);wCtx.clearRect(0,0,w,h);
    const isDark=root.dataset.theme==='blue';
    const graphite=isDark?'rgba(228,232,239,':'rgba(34,36,40,';
    const orange=isDark?'rgba(229,181,79,':'rgba(217,123,84,';
    const hotOrange='rgba(255,90,31,';
    const midY=h*.52;

    wCtx.strokeStyle=graphite+'0.22)';wCtx.lineWidth=.8;wCtx.setLineDash([4,5]);
    wCtx.beginPath();wCtx.moveTo(0,midY);wCtx.lineTo(w,midY);wCtx.stroke();wCtx.setLineDash([]);

    const strands=[
      {amp:.40,freq:2.1,spd:1.0,phase:0,color:graphite,alpha:.78,lw:1.45,sketch:true},
      {amp:.37,freq:2.1,spd:1.0,phase:.09,color:graphite,alpha:.32,lw:.75,sketch:false},
      {amp:.31,freq:3.2,spd:-.78,phase:1.1,color:orange,alpha:.85,lw:1.35,sketch:true},
      {amp:.25,freq:4.5,spd:.62,phase:2.2,color:hotOrange,alpha:.58,lw:.95,sketch:false},
      {amp:.18,freq:1.5,spd:-.45,phase:3.4,color:graphite,alpha:.36,lw:.8,sketch:false}
    ];
    strands.forEach((st,idx)=>{
      wCtx.beginPath();wCtx.strokeStyle=st.color+st.alpha+')';wCtx.lineWidth=st.lw;wCtx.lineCap='round';
      const steps=Math.max(160,Math.floor(w/4));
      for(let s=0;s<=steps;s++){
        const u=s/steps,x=u*w,edgeEnv=Math.pow(Math.sin(u*Math.PI),1.25);
        const focus=1+.45*Math.exp(-Math.pow((u-mx)/.18,2));
        const wave=Math.sin(u*Math.PI*2*st.freq+wt*st.spd+st.phase)*Math.cos(u*Math.PI*1.4-wt*.4+my*2);
        const y=midY+wave*(h*st.amp)*edgeEnv*focus+(st.sketch?Math.sin(u*95+idx*7)*.85:0);
        s===0?wCtx.moveTo(x,y):wCtx.lineTo(x,y);
      }
      wCtx.stroke();
    });
    if(!RM){wt+=.022;requestAnimationFrame(drawPencilWave)}
  };
  drawPencilWave();
}

/* ───── 素材加载 ───── */
const probe=u=>new Promise(r=>{const v=/\.(mp4|webm)$/i.test(u),e=document.createElement(v?'video':'img');
  if(v){e.muted=e.loop=e.playsInline=e.autoplay=true;e.onloadeddata=()=>r(e)}else{e.alt='';e.onload=()=>r(e)}
  e.onerror=()=>r(null);e.src=u});

async function fill(s){for(const u of s.dataset.src.split('|')){const e=await probe(u);if(e){s.replaceChildren(e);s.classList.add('ok');
  const sh=s.closest('.r-sheet');if(sh&&e.naturalWidth&&e.naturalHeight){const ratio=(e.naturalWidth/e.naturalHeight).toFixed(3);sh.style.setProperty('--ar',ratio);sh.dataset.ar=ratio}break}}}
const firstOk=async us=>{for(const u of us)if(await probe(u))return u};
const seqUrls=async(base,max)=>{const o=[];for(let i=1;i<=max;i++){const u=await firstOk(['jpg','png','webp'].map(x=>`${base.replace('{n}',i)}.${x}`));if(!u)break;o.push(u)}return o};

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
  setLoad(18);
  const L=await photos(),h=$1('#hang');$1('#cnt').textContent=L.length;
  if(!L.length){h.innerHTML='<figure class="fr"><div class="mat"><div class="slot" style="--r:3/4"><span>assets/photos/</span></div></div><figcaption>No.00 · Awaiting Photos</figcaption></figure>'.repeat(4);closeLoader();return}
  const eagerCount=Math.min(8,L.length);let loadedEager=0;
  L.forEach((f,i)=>{
    const t=f.replace(/\.[^.]+$/,'').replace(/_/g,' '),g=document.createElement('figure');
    g.className='fr';g.innerHTML='<div class="mat"><img decoding="async"></div><figcaption></figcaption>';
    const img=$1('img',g);
    img.loading=i<eagerCount?'eager':'lazy';
    if(i<eagerCount){
      const done=()=>{loadedEager++;setLoad(25+(loadedEager/eagerCount)*70);if(ldStat)ldStat.textContent=`Calibrating frames (${loadedEager}/${eagerCount})…`;if(loadedEager>=eagerCount)closeLoader()};
      img.onload=done;img.onerror=done;
    }
    Object.assign(img,{src:'assets/photos/'+encodeURIComponent(f),alt:t});
    $1('figcaption',g).textContent=`No.${pad(i+1)} · ${t}`;
    h.append(g);
  });
}

/* 摄影画廊折叠 / 展开控制 */
const galBox=$1('#galBox'),galTog=$1('#galTog');
if(galBox&&galTog){
  galTog.onclick=()=>{
    const collapsed=galBox.classList.toggle('collapsed');
    galTog.textContent=collapsed?`Expand All ${$1('#cnt').textContent} Frames ↓`:'Collapse Gallery ↑';
  };
}

/* 蓝图目录悬停实时预览 */
const idxLive=$1('#idxLive');
$('.idx a').forEach(a=>{
  a.addEventListener('mouseenter',()=>{if(idxLive&&a.dataset.note)idxLive.textContent=a.dataset.note});
  a.addEventListener('mouseleave',()=>{if(idxLive)idxLive.textContent='HOVER ITEM TO INSPECT PLATE · 01 — 03'});
});

/* ───── 03 PLATE ARCHIVE（横向图版轨道 + 线条标尺风琴 + 滚轮顺滑切换） ───── */
const VHS_WORKS=[
  {
    id:'zengjing',ar:1.78,no:'NO. 01',year:'2021',title:'Once Deeply Loved',sub:'2021 · NARRATIVE FILM',
    role:'CINEMATOGRAPHY · EDITING',badge:'16:9',type:'poster',fit:'',
    cover:'assets/zengjing/poster.jpg|assets/zengjing/poster.png',ph:'assets/zengjing/poster.jpg',
    syn:'Sweet in their student days, a young couple slowly drifts apart — too busy to talk, too tired to hold on. Heartbroken, each learns to be alone, to face life bravely and to work toward a self worth being.'
  },
  {
    id:'chanel',ar:1.78,no:'NO. 02',year:'2023',title:'Explore CHANEL',sub:'2023 · BRANDTALK EP. 1 · VIDEO SERIES',
    role:'POST-PRODUCTION · COPYWRITING & PLANNING',badge:'SERIES',type:'seq',fit:'',seqBase:'assets/chanel/{n}',seqCount:8,
    logo:'assets/chanel/logo.png|assets/chanel/logo.jpg|assets/chanel/logo.webp',
    cover:'assets/chanel/1.jpg|assets/chanel/1.png|assets/chanel/logo.png',ph:'assets/chanel/1.jpg',
    syn:'Episode one of BrandTalk, bridging luxury heritage and accessible streetwear to advocate rational consumption. Featuring an Adobe Animate opening alongside archival runway films and documentaries.'
  },
  {
    id:'liaoliao',ar:.667,no:'NO. 03',year:'2022',title:'Can We Talk for a While',sub:'2022 · NARRATIVE SHORT',
    role:'DIRECTOR · POST-PRODUCTION · EDITING',badge:'2:3',type:'poster',fit:'',
    cover:'assets/liaoliao/poster.jpg|assets/liaoliao/poster.png',ph:'assets/liaoliao/poster.jpg',
    syn:'Su Dong has just graduated with little to show for it: years of drifting, a trail of rejected applications. Then a phone call with Aunt Li turns his life around — a quiet story of a young man growing up alongside the city that took him in.'
  },
  {
    id:'cailun',ar:1.6,no:'NO. 04',year:'2018',title:'Cai Lun Makes Paper',sub:'2018 · HERITAGE FILM',
    role:'DIRECTOR · GREEN SCREEN & ENGLISH DUB',badge:'INK',type:'cailun',fit:'cailun-art',seqBase:'assets/cailun/{n}',seqCount:6,
    cover:'assets/cailun/1.jpg|assets/cailun/1.png',ph:'assets/cailun/1.jpg',
    syn:'In the Eastern Han dynasty, Cai Lun refined papermaking through repeated experiments, making paper accessible worldwide. Shot on green screen and dubbed in English to share Chinese heritage globally.'
  },
  {
    id:'gugong',ar:.67,no:'NO. 05',year:'2021',title:'Palace Museum: Floating Light',sub:'2021 · DATA JOURNALISM',
    role:'DATA STORYTELLING · VISUAL DESIGN',badge:'DATA',type:'long',fit:'',
    cover:'assets/gugong/cover.jpg|assets/gugong/cover.png|assets/gugong/long.jpg',
    longSrc:'assets/gugong/long.jpg|assets/gugong/long.png|assets/gugong/mobile.jpg|assets/gugong/mobile.png',
    ph:'assets/gugong/cover.jpg',
    syn:'An interactive data-driven long-scroll narrative tracing the architectural light, seasonal shifts, and historical memory of the Forbidden City.'
  },
  {
    id:'jianshi',ar:1.78,no:'NO. 06',year:'2021',title:'Stop Watching Me',sub:'2021 · DATA JOURNALISM',
    role:'INTERACTIVE DATA JOURNALISM · WEB DEVELOPMENT',badge:'LIVE',type:'embed',fit:'',
    url:'assets/surveillance/index.html',
    cover:'assets/surveillance/preview.jpg|assets/surveillance/preview.png',ph:'STOP WATCHING ME · LIVE',
    syn:'An interactive data journalism feature investigating personal data leaks, app permissions, and everyday algorithmic surveillance. Open the live module to interact directly inside this sheet.'
  }
];

function initWorkRing(){
  const sec=$1('#shelf'),vp=$1('#ringStageWrap'),ring3d=$1('#ring3d'),sheetsBox=$1('#ringSheets');
  const cnt=$1('#plCnt'),bar=$1('#plBar'),lepNo=$1('#lepNo'),lepTitle=$1('#lepTitle'),lepMeta=$1('#lepMeta'),topBtn=$1('#ringTopView');
  const detail=$1('#vhsDetail'),grid=$1('#vdGrid'),vdMedia=$1('#vdMedia'),vdExtra=$1('#vdExtraCtrl'),card=$1('.vd-card',detail);
  if(!sec||!vp||!ring3d||!sheetsBox)return;

  const N=VHS_WORKS.length,stepAng=(Math.PI*2)/N;
  let angle=0,targetAngle=0,vel=0,prevVel=0,acc=0;
  let tilt=.2,targetTilt=.2,topMode=false;
  let isOpen=false,down=false,moved=false,sx=0,sy=0,a0=0,t0=0,lastT=performance.now(),lastActive=-1;
  let rx=520,ry=36,railY=64;

  const measureRing=()=>{
    rx=Math.min(560,Math.max(220,innerWidth*.38));
    ry=Math.min(54,Math.max(24,innerWidth*.036));
    railY=62;
    ring3d.style.setProperty('--RX',rx+'px');
    ring3d.style.setProperty('--RY',ry+'px');
    ring3d.style.setProperty('--RAIL_Y',railY+'px');
  };
  measureRing();addEventListener('resize',measureRing);

  const sheetEls=VHS_WORKS.map((w,i)=>{
    const el=document.createElement('article');
    el.className='r-sheet'+(i===0?' front':'');
    el.dataset.ar=String(w.ar||1.33);
    el.style.setProperty('--ar',String(w.ar||1.33));
    el.tabIndex=0;
    const body=w.type==='embed'
      ?`<div class="r-sheet-inner"><div class="r-sheet-art"><div class="pl-art txt"><div class="pl-txt"><small>LIVE · INTERACTIVE · ${w.year}</small><h4>STOP<br>WATCHING<br>ME</h4><p>&gt; camera ✓ mic ✓ location ✓<br>&gt; who else is looking?</p><span class="pl-cta"><i></i>Click to experience</span></div></div></div><div class="r-sheet-foot"><span>FIG.${pad(i+1)}</span><span>${w.year}</span></div></div>`
      :`<div class="r-sheet-inner"><div class="r-sheet-art ${w.fit}"><div class="slot" data-src="${w.cover}"><span class="ph">${w.ph}</span></div></div><div class="r-sheet-foot"><span>FIG.${pad(i+1)}</span><span>${w.year}</span></div></div>`;
    el.innerHTML=`
      <div class="r-sheet-hanger" aria-hidden="true"><span></span></div>
      <span class="r-sheet-no">${pad(i+1)}</span>
      <div class="r-sheet-paper">
        ${body}
        <span class="r-sheet-corner tl" aria-hidden="true"></span>
        <span class="r-sheet-corner tr" aria-hidden="true"></span>
        <span class="r-sheet-corner bl" aria-hidden="true"></span>
        <span class="r-sheet-corner br" aria-hidden="true"></span>
      </div>`;
    el.onclick=()=>{
      if(moved)return;
      const curIdx=((Math.round(-angle/stepAng)%N)+N)%N;
      if(curIdx===i)openDetail(w);
      else{
        let diff=i-curIdx;if(diff>N/2)diff-=N;if(diff<-N/2)diff+=N;
        targetAngle-=diff*stepAng;
      }
    };
    el.onkeydown=e=>{if(e.key==='Enter')openDetail(w)};
    sheetsBox.append(el);return el;
  });

  const stepBy=d=>{targetAngle=Math.round(targetAngle/stepAng)*stepAng - d*stepAng};
  $1('#plPrev').onclick=()=>stepBy(-1);
  $1('#plNext').onclick=()=>stepBy(1);
  if(topBtn){
    topBtn.onclick=()=>{
      topMode=!topMode;
      topBtn.classList.toggle('on',topMode);
      targetTilt=topMode?.75:.2;
    };
  }

  let snapTimer=0;
  vp.addEventListener('wheel',e=>{
    if(isOpen)return;
    const d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
    if(!d)return;
    e.preventDefault();
    targetAngle-=d*.0024;
    clearTimeout(snapTimer);
    snapTimer=setTimeout(()=>{targetAngle=Math.round(targetAngle/stepAng)*stepAng},160);
  },{passive:false});

  vp.addEventListener('pointerdown',e=>{
    if(e.target.closest('button'))return;
    down=true;moved=false;sx=e.clientX;sy=e.clientY;a0=targetAngle;t0=targetTilt;vp.classList.add('grab');
  });
  addEventListener('pointermove',e=>{
    if(!down)return;
    const dx=e.clientX-sx,dy=e.clientY-sy;
    if(Math.hypot(dx,dy)>6)moved=true;
    if(moved){
      targetAngle=a0+dx*.005;
      targetTilt=Math.max(.08,Math.min(.85,t0+dy*.002));
    }
  });
  addEventListener('pointerup',()=>{
    if(!down)return;down=false;vp.classList.remove('grab');
    targetAngle=Math.round(targetAngle/stepAng)*stepAng;
    setTimeout(()=>{moved=false},35);
  });

  addEventListener('keydown',e=>{
    if(!lb.hidden)return;
    if(isOpen)return e.key==='Escape'&&closeDetail();
    if(!/^Arrow(Left|Right)$/.test(e.key)||/INPUT|TEXTAREA/.test(document.activeElement.tagName))return;
    const r=sec.getBoundingClientRect();
    if(r.top<innerHeight*.7&&r.bottom>innerHeight*.3){
      if(e.key==='ArrowLeft'){e.preventDefault();stepBy(-1)}
      if(e.key==='ArrowRight'){e.preventDefault();stepBy(1)}
      if(e.key==='ArrowUp'){e.preventDefault();targetTilt=Math.min(.85,targetTilt+.12)}
      if(e.key==='ArrowDown'){e.preventDefault();targetTilt=Math.max(.08,targetTilt-.12)}
    }
  });

  let sway=0,swayVel=0,flare=0,flareVel=0;
  const tickRing=now=>{
    const dt=Math.max(1/240,Math.min(.05,(now-lastT)/1000));lastT=now;
    const nextAngle=angle+(targetAngle-angle)*(RM?1:(1-Math.exp(-8.5*dt)));
    vel=(nextAngle-angle)/dt;
    acc=Math.max(-35,Math.min(35,(vel-prevVel)/dt));
    prevVel=vel;angle=nextAngle;

    tilt+=(targetTilt-tilt)*(RM?1:(1-Math.exp(-7*dt)));

    const w0=2*Math.PI*1.15;
    swayVel+=(acc*1.6 - w0*w0*sway - 2*.42*w0*swayVel)*dt;
    sway=Math.max(-7,Math.min(7,sway+swayVel*dt));

    flareVel+=(vel*vel*7 - w0*w0*flare - 2*.65*w0*flareVel)*dt;
    flare=Math.max(0,Math.min(12,flare+flareVel*dt));

    const curRy=Math.max(18,ry*(.5+tilt*1.1));
    ring3d.style.setProperty('--RY',curRy.toFixed(1)+'px');

    let frontIdx=0,bestDepth=-1e9;
    sheetEls.forEach((el,i)=>{
      // th = PI/2 位于环轨正前方中心
      const th=angle+i*stepAng+Math.PI*.5;
      const cosA=Math.cos(th);
      const sinA=Math.sin(th);
      if(sinA>bestDepth){bestDepth=sinA;frontIdx=i}

      // 每张纸顶边直接挂在环轨椭圆 (cosA * rx, sinA * curRy) 上，且不向上抬盖顶边
      const x=cosA*rx*(1+flare*.0015);
      const y=sinA*curRy;
      const depthNorm=(sinA+1)*.5; // 0(后方) .. 1(正前方)
      const scale=.84+.16*depthNorm*(1-tilt*.05);
      const lean=-cosA*2.8 + sway*sinA*.45;

      const shHeight=Math.min(innerHeight*.35,275);
      const shRatio=parseFloat(el.dataset.ar)||1.33;
      const shWidth=shHeight*shRatio;
      el.style.marginLeft=(-shWidth*.5).toFixed(1)+'px';
      el.style.zIndex=String(10+Math.round(depthNorm*20));
      el.style.opacity=(.62+.38*depthNorm).toFixed(3);
      el.style.transform=`translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0px) scale(${scale.toFixed(3)}) rotateZ(${lean.toFixed(2)}deg)`;
      el.classList.toggle('front',i===frontIdx);
    });

    if(frontIdx!==lastActive){
      lastActive=frontIdx;
      const w=VHS_WORKS[frontIdx];
      cnt.textContent=`${pad(frontIdx+1)} / ${pad(N)}`;
      if(lepNo)lepNo.textContent=pad(frontIdx+1);
      if(lepTitle)lepTitle.textContent=w.title;
      if(lepMeta)lepMeta.textContent=`${w.year} · ${w.role}`;
    }
    const normPos=(((-angle/stepAng)%N)+N)%N;
    bar.style.setProperty('--sp',(normPos/Math.max(1,N-1)).toFixed(3));
    requestAnimationFrame(tickRing);
  };
  requestAnimationFrame(tickRing);

  async function openDetail(w){
    if(isOpen)return;isOpen=true;
    const set=(id,t)=>$1(id).textContent=t,ph=t=>`<div class="slot vd-ph" style="--r:16/9"><span>${t}</span></div>`;
    set('#vdKicker',`PLATE 03 // ${w.no} · ${w.year}`);set('#vdSub',w.sub);set('#vdTitle',w.title);set('#vdMeta',`ROLE · ${w.role}`);set('#vdSyn',w.syn);
    vdExtra.innerHTML='';vdMedia.innerHTML='';card.scrollTop=0;
    const hint=t=>vdExtra.insertAdjacentHTML('beforeend',`<span class="vhs-hint">${t}</span>`);
    let layout='wide';
    if(w.type==='long'){
      const u=await firstOk((w.longSrc||w.cover).split('|'));
      if(!u)vdMedia.innerHTML=ph(w.ph);
      else{const b=document.createElement('div');b.className='vd-scroll';b.append(Object.assign(document.createElement('img'),{alt:w.title,src:u}));vdMedia.append(b);layout='';hint('Scroll inside the frame to read the full narrative ↓')}
    }else if(w.type==='poster'){
      const u=await firstOk(w.cover.split('|')),img=Object.assign(document.createElement('img'),{alt:w.title,src:u||''});
      if(!u)vdMedia.innerHTML=ph(w.ph);
      else{img.className='vd-poster';vdMedia.append(img);await img.decode().catch(()=>0);if(img.naturalWidth<=img.naturalHeight*1.15)layout=''}
    }else if(w.type==='embed'){
      vdMedia.innerHTML=`<div class="vd-embed"><div class="vd-embed-bar"><span>LIVE // ${w.url}</span><div><button type="button" id="vdReload">Reload</button><button type="button" id="vdFs">Fullscreen ⤢</button></div></div><iframe title="${w.title}" src="${w.url}" allow="fullscreen; autoplay; camera; microphone"></iframe></div>`;
      $1('#vdReload').onclick=()=>$1('.vd-embed iframe').src=w.url;$1('#vdFs').onclick=()=>$1('.vd-embed iframe').requestFullscreen?.();
      autoDark=true;applyTh();
    }else if(w.type==='seq'){
      const urls=await seqUrls(w.seqBase,w.seqCount),logo=await firstOk(w.logo.split('|'));
      if(!urls.length)vdMedia.innerHTML=ph('assets/chanel/1.jpg');
      else{
        vdMedia.innerHTML=`<div class="cx-acc">
          <div class="vd-contact-head">${logo?`<img src="${logo}" alt="CHANEL">`:'<span>BRANDTALK · EP. 01</span>'}<span>ARCHIVE REEL · EP. 01</span></div>
          <div class="cx-rack">${urls.map((u,i)=>`<div class="cx-leaf${i===0?' on':''}" data-i="${i}">
            <img src="${u}" alt="${w.title} ${i+1}">
            <div class="cx-spine"><span>${pad(i+1)}</span><em>PLATE</em></div>
            <i></i>
          </div>`).join('')}</div>
          <div class="cx-bar"><span id="cxCount">FRAME 01 / ${pad(urls.length)}</span>
            <div><button type="button" id="cxPrev">←</button><button type="button" id="cxNext">→</button></div>
          </div>
        </div>`;
        const rack=$1('.cx-rack'),leaves=$('.cx-leaf',rack),cntEl=$1('#cxCount');
        let c=0;
        const showLeaf=i=>{
          c=(i+leaves.length)%leaves.length;
          leaves.forEach((el,k)=>{
            el.classList.toggle('on',k===c);
            const bar=$1('i',el);
            if(bar){bar.style.animation='none';bar.offsetHeight;bar.style.animation=''}
          });
          if(cntEl)cntEl.textContent=`FRAME ${pad(c+1)} / ${pad(leaves.length)}`;
        };
        leaves.forEach((el,k)=>{
          el.onclick=()=>{
            if(k===c){grp=$('img',rack);lb.classList.remove('framed');open(true);show(c)}
            else showLeaf(k);
          };
          const bar=$1('i',el);
          if(bar)bar.onanimationend=()=>{if(k===c)showLeaf(c+1)};
        });
        $1('#cxPrev').onclick=()=>showLeaf(c-1);
        $1('#cxNext').onclick=()=>showLeaf(c+1);
        hint('Click vertical strips to expand · click active frame to enlarge');
      }
    }else if(w.type==='cailun'){
      const urls=await seqUrls(w.seqBase,w.seqCount);
      if(!urls.length)vdMedia.innerHTML=ph('assets/cailun/1.jpg');
      else{
        layout='';
        vdMedia.innerHTML=`<div class="cl-view"><div class="cl-run" style="--n:${urls.length}"><div class="cl-stage"><div class="cl-stack">${urls.map((u,i)=>`<figure class="cl-sheet" style="--i:${i}" data-n="${pad(i+1)}"><img src="${u}" alt="${w.title} ${i+1}"></figure>`).join('')}</div></div></div></div>`;
        const v=$1('.cl-view'),stage=$1('.cl-stage'),st=$1('.cl-stack');
        vdExtra.append(Object.assign(document.createElement('button'),{type:'button',textContent:'Ink ⇄ Original',onclick:()=>st.classList.toggle('raw')}));
        hint('<b id="clCnt"></b> · scroll inside the frame ↓');
        v.onscroll=()=>{const p=v.scrollTop/Math.max(1,v.scrollHeight-v.clientHeight);stage.style.setProperty('--p',p.toFixed(4));
          $1('#clCnt').textContent=`FIG.${pad(Math.min(urls.length,Math.floor(p*(urls.length-.4))+1))} / ${pad(urls.length)}`};
        v.onscroll()}
    }
    grid.className='vd-grid '+layout;
    detail.classList.add('open');detail.setAttribute('aria-hidden','false');root.style.overflow='hidden';
    if(!RM){
      card.animate([{transform:'translateY(16px) rotate(-1.6deg) scale(.96)'},{transform:'none'}],{duration:460,easing:'cubic-bezier(.2,.8,.2,1)',fill:'both'});
      $('.vd-mask > *',card).forEach((el,i)=>el.animate([{transform:'translateY(110%)'},{transform:'none'}],{duration:560,delay:140+i*55,easing:'cubic-bezier(.2,.8,.2,1)',fill:'both'}))}
  }
  function closeDetail(){
    if(!isOpen)return;isOpen=false;
    detail.classList.remove('open');detail.setAttribute('aria-hidden','true');root.style.overflow='';
    card.getAnimations().forEach(a=>a.cancel());
    if(autoDark){autoDark=false;applyTh()}
    setTimeout(()=>{if(!isOpen)vdMedia.innerHTML=''},300)}
  $1('#vdClose').onclick=closeDetail;
  detail.addEventListener('click',e=>{if(e.target===detail)closeDetail()});
}
initWorkRing();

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

/* ───── 滚动叙事 ───── */
const bar=$1('.bar');
function measure(){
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

/* ───── 章节标尺 + 入场动画 ───── */
const rail=$1('#rail'),secs=$('[data-sec]');
secs.forEach(s=>rail.append(Object.assign(document.createElement('a'),{href:'#'+s.id})));
const railLinks=$('a',rail);
railLinks.forEach((a,i)=>a.dataset.l=secs[i].dataset.sec);
const syncRail=()=>{
  const mid=innerHeight*.45;let cur=secs[0]?.id||'';
  secs.forEach(s=>{const r=s.getBoundingClientRect();if(r.top<=mid&&r.bottom>80)cur=s.id});
  railLinks.forEach(a=>a.classList.toggle('on',a.hash==='#'+cur));
};
addEventListener('scroll',syncRail,{passive:true});
syncRail();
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
  if(lb.hidden)return;
  if(e.key==='Escape')open(false);if(e.key==='ArrowLeft')show(gi-1);if(e.key==='ArrowRight')show(gi+1)});
lb.addEventListener('touchstart',e=>tx=e.touches[0].clientX,{passive:true});
lb.addEventListener('touchend',e=>{const d=e.changedTouches[0].clientX-tx;Math.abs(d)>50&&show(gi+(d<0?1:-1))});

/* ───── 画廊射灯（完整保留，未改动） ───── */
const wl=$1('.wall');
wl.addEventListener('pointermove',e=>{const r=wl.getBoundingClientRect();wl.style.setProperty('--mx',e.clientX-r.left+'px');wl.style.setProperty('--my',e.clientY-r.top+'px')});

/* ───── 启动 ───── */
Promise.all([...$('[data-src]').map(fill),wall()]).then(()=>{measure();frame()});
measure();frame();