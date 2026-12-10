const $=(s,r=document)=>[...r.querySelectorAll(s)],$1=(s,r=document)=>r.querySelector(s);
const root=document.documentElement,RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
const pad=n=>String(n).padStart(2,'0');

let currentView='academic',pfInitialized=false,pfActive=false;
let wakeWave=null,wakeRing=null,wakeCursor=null,replayLoader=null,closePfOverlays=null;

/* ==========================================================================
   1. ACADEMIC VIEW CONTROLLER (Copy email, expandable cards, scroll spy)
   ========================================================================== */
const acNav=$1('#siteNav'),marginIndex=$1('#marginIndex'),currentLabel=$1('#currentSectionLabel');
const acSections=$('.ac-sec[id]'),marginLinks=$('.margin-index a');

$1('#acCopyEmail')?.addEventListener('click',function(){
  navigator.clipboard?.writeText(this.dataset.mail).then(()=>{
    const h=$1('.copy-hint',this);
    if(h){h.textContent='Copied';setTimeout(()=>h.textContent='Copy',1800)}
  }).catch(()=>{});
});

$('.collapsible-card').forEach(card=>{
  card.addEventListener('click',e=>{
    if(e.target.closest('.abstract-drawer'))return;
    card.classList.toggle('open');
  });
});

function updateAcademicScroll(){
  if(currentView!=='academic')return;
  const y=scrollY;
  acNav?.classList.toggle('scrolled',y>40);
  marginIndex?.classList.toggle('visible',y>320);
  let activeId='',activeTitle='Overview';
  acSections.forEach(sec=>{
    const top=sec.offsetTop-130,h=sec.offsetHeight;
    if(y>=top&&y<top+h){activeId=sec.id;activeTitle=sec.dataset.title}
  });
  if(innerHeight+y>=document.body.offsetHeight-40 && acSections.length){
    const last=acSections[acSections.length-1];
    activeId=last.id;activeTitle=last.dataset.title;
  }
  if(currentLabel)currentLabel.textContent=activeTitle;
  marginLinks.forEach(a=>a.classList.toggle('active',a.dataset.target===activeId));
}
addEventListener('scroll',updateAcademicScroll,{passive:true});

/* ==========================================================================
   2. PORTFOLIO SUB-PAGE ENGINE (Lazy-initialized on first entry)
   ========================================================================== */
function initPortfolio(){
  if(pfInitialized)return;
  pfInitialized=true;

  /* ───── 6-Fold Drafting Booklet Loader ───── */
  const loader=$1('#loader'),ldNum=$1('#ldNum'),ldBar=$1('#ldBar'),ldStat=$1('#ldStat'),ldReadout=$1('#ldReadout'),ldSvg=$1('#ldStrip');
  const LDT=[];let ldGate=true,ldShown=0,ldFinished=false,ldLabel='Archive',ldTilt=0,ldMinAt=performance.now()+1700;

  const ldTrack=(label,wt=1,slot=-1)=>{
    const t={label,wt,slot,p:0,set(p){t.p=Math.max(t.p,Math.min(1,p))},done(){t.set(1);ldLabel=label}};
    LDT.push(t);return t;
  };
  const ldRelease=()=>{ldGate=false};
  const ldTarget=()=>{
    const W=LDT.reduce((a,t)=>a+t.wt,0);if(!W)return 0;
    const v=LDT.reduce((a,t)=>a+t.wt*t.p,0)/W*100;
    return ldGate?Math.min(v,90):v;
  };

  const LDN=6,LDW=1.38,LDS=122,LDGY=278,NS='http://www.w3.org/2000/svg';
  const svgEl=(n,a,p)=>{const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);if(p)p.append(e);return e};
  let ldPan=[],ldGroundBar=null,ldDimLine=null,ldDimL=null,ldDimR=null,ldDimTxt=null,ldMidMark=null;
  if(ldSvg){
    const defs=svgEl('defs',{},ldSvg);
    const pat=svgEl('pattern',{id:'ldHatch',width:7,height:7,patternUnits:'userSpaceOnUse',patternTransform:'rotate(40)'},defs);
    svgEl('line',{x1:0,y1:0,x2:0,y2:7,stroke:'var(--ink)','stroke-width':.9,'stroke-opacity':.36},pat);
    const patAcc=svgEl('pattern',{id:'ldHatchAcc',width:7,height:7,patternUnits:'userSpaceOnUse',patternTransform:'rotate(40)'},defs);
    svgEl('line',{x1:0,y1:0,x2:0,y2:7,stroke:'var(--acc)','stroke-width':1.05,'stroke-opacity':.42},patAcc);

    svgEl('rect',{x:24,y:24,width:852,height:282,fill:'none',stroke:'var(--x)','stroke-width':1},ldSvg);
    [[24,24],[876,24],[24,306],[876,306]].forEach(([x,y])=>
      svgEl('path',{d:`M${x-9} ${y}H${x+9}M${x} ${y-9}V${y+9}`,stroke:'var(--acc)','stroke-width':1.3},ldSvg));
    svgEl('line',{x1:44,x2:856,y1:LDGY,y2:LDGY,stroke:'var(--x)','stroke-width':1,'stroke-dasharray':'4 4'},ldSvg);
    svgEl('text',{x:42,y:46,fill:'var(--ink)','fill-opacity':.55,'font-family':'var(--mono)','font-size':10,'letter-spacing':1.6},ldSvg).textContent='FIG. 00 // ACCORDION PLATE STUDY (6-FOLD)';
    svgEl('text',{x:858,y:46,'text-anchor':'end',fill:'var(--acc)','font-family':'var(--mono)','font-size':10,'letter-spacing':1.4},ldSvg).textContent='SCALE 1:1 · OBLIQUE PROJ.';

    ldGroundBar=svgEl('line',{x1:450,x2:450,y1:LDGY,y2:LDGY,stroke:'var(--ink)','stroke-width':2.4,'stroke-opacity':.2},ldSvg);
    ldDimLine=svgEl('line',{x1:450,x2:450,y1:LDGY+15,y2:LDGY+15,stroke:'var(--ink)','stroke-width':.9,'stroke-opacity':.65},ldSvg);
    ldDimL=svgEl('line',{x1:450,x2:450,y1:LDGY+10,y2:LDGY+20,stroke:'var(--ink)','stroke-width':.9},ldSvg);
    ldDimR=svgEl('line',{x1:450,x2:450,y1:LDGY+10,y2:LDGY+20,stroke:'var(--ink)','stroke-width':.9},ldSvg);
    ldDimTxt=svgEl('text',{x:450,y:LDGY+26,'text-anchor':'middle',fill:'var(--ink)','fill-opacity':.7,'font-family':'var(--mono)','font-size':9.5,'letter-spacing':1.4},ldSvg);
    ldMidMark=svgEl('rect',{x:446,y:LDGY-4,width:8,height:8,fill:'none',stroke:'var(--acc)','stroke-width':1.2},ldSvg);

    for(let i=0;i<LDN;i++){
      const g=svgEl('g',{},ldSvg);
      const shad=svgEl('polygon',{fill:'var(--ink)','fill-opacity':.05},g);
      const bg=svgEl('polygon',{fill:'var(--paper)',stroke:'var(--ink)','stroke-width':1.15,'stroke-linejoin':'round'},g);
      const fillPoly=svgEl('polygon',{fill:i%2?'url(#ldHatch)':'url(#ldHatchAcc)'},g);
      const topBar=svgEl('line',{stroke:'var(--acc)','stroke-width':1.8,'stroke-opacity':0},g);
      const diag=svgEl('line',{stroke:'var(--ink)','stroke-width':.55,'stroke-opacity':.25,'stroke-dasharray':'3 3'},g);
      const lbl=svgEl('text',{'text-anchor':'middle',fill:'var(--ink)','font-family':'var(--mono)','font-size':10,'font-weight':700,'letter-spacing':1.2},g);
      lbl.textContent=pad(i+1);
      ldPan.push({shad,bg,fillPoly,topBar,diag,lbl});
    }
  }

  const ldPaint=p=>{
    const k=p/100,deg=82-k*46,rad=deg*Math.PI/180,pageW=LDS*LDW;
    const dx=Math.cos(rad)*pageW,dz=Math.sin(rad)*pageW,totalW=dx*LDN,x0=450-totalW/2;
    const skewX=.22+ldTilt*.14,skewY=.28;

    if(ldSvg&&ldPan.length){
      let curX=x0,curZ=0;const baseY=LDGY-18;
      for(let i=0;i<LDN;i++){
        const dir=i%2?-1:1,nx=curX+dx,nz=curZ+dir*dz;
        const px0=curX+curZ*skewX,py0=baseY-curZ*skewY;
        const px1=nx+nz*skewX,py1=baseY-nz*skewY;
        const tx0=px0,ty0=py0-LDS,tx1=px1,ty1=py1-LDS;
        const slotTracks=LDT.filter(t=>t.slot===i);
        const sp=slotTracks.length?slotTracks.reduce((a,t)=>a+t.p,0)/slotTracks.length:Math.max(0,Math.min(1,(k*LDN-i*.65)/1.4));
        const P=ldPan[i];
        P.shad.setAttribute('points',`${px0.toFixed(1)},${LDGY} ${px1.toFixed(1)},${LDGY} ${(px1+28).toFixed(1)},${LDGY-14} ${(px0+28).toFixed(1)},${LDGY-14}`);
        P.bg.setAttribute('points',`${px0.toFixed(1)},${py0.toFixed(1)} ${px1.toFixed(1)},${py1.toFixed(1)} ${tx1.toFixed(1)},${ty1.toFixed(1)} ${tx0.toFixed(1)},${ty0.toFixed(1)}`);
        P.diag.setAttribute('x1',px0.toFixed(1));P.diag.setAttribute('y1',py0.toFixed(1));
        P.diag.setAttribute('x2',tx1.toFixed(1));P.diag.setAttribute('y2',ty1.toFixed(1));
        const fy0=py0-LDS*sp,fy1=py1-LDS*sp;
        P.fillPoly.setAttribute('points',`${px0.toFixed(1)},${py0.toFixed(1)} ${px1.toFixed(1)},${py1.toFixed(1)} ${px1.toFixed(1)},${fy1.toFixed(1)} ${px0.toFixed(1)},${fy0.toFixed(1)}`);
        P.topBar.setAttribute('x1',px0.toFixed(1));P.topBar.setAttribute('y1',fy0.toFixed(1));
        P.topBar.setAttribute('x2',px1.toFixed(1));P.topBar.setAttribute('y2',fy1.toFixed(1));
        P.topBar.setAttribute('stroke-opacity',sp>.02&&sp<.99?'.9':(sp>=.99?'.5':'0'));
        P.lbl.setAttribute('x',((tx0+tx1)/2).toFixed(1));
        P.lbl.setAttribute('y',(Math.min(ty0,ty1)-10).toFixed(1));
        P.lbl.setAttribute('fill',sp>=.99?'var(--acc)':'var(--ink)');
        P.lbl.setAttribute('fill-opacity',(.38+sp*.62).toFixed(2));
        curX=nx;curZ=nz;
      }
      const leftX=x0,rightX=x0+totalW;
      ldGroundBar.setAttribute('x1',leftX.toFixed(1));ldGroundBar.setAttribute('x2',rightX.toFixed(1));
      ldDimLine.setAttribute('x1',leftX.toFixed(1));ldDimLine.setAttribute('x2',rightX.toFixed(1));
      ldDimL.setAttribute('x1',leftX.toFixed(1));ldDimL.setAttribute('x2',leftX.toFixed(1));
      ldDimR.setAttribute('x1',rightX.toFixed(1));ldDimR.setAttribute('x2',rightX.toFixed(1));
      ldDimTxt.textContent=`SPAN ${Math.round(totalW)} MM · FOLD ${Math.round(deg)}°`;
      ldMidMark.setAttribute('x','446');
    }
    if(ldNum)ldNum.textContent=String(Math.min(100,Math.floor(p))).padStart(2,'0');
    if(loader)loader.style.setProperty('--p',k.toFixed(3));
    if(ldBar)ldBar.style.width=p.toFixed(1)+'%';
    if(ldReadout)ldReadout.textContent=`FOLD ${Math.round(deg)}° · ${LDT.filter(t=>t.p>=1).length}/${LDT.length} PLATES`;
    if(ldStat)ldStat.textContent=p>=100?'Booklet unfolded · Ready':`Developing · ${ldLabel}`;
  };

  const closeLoader=()=>{
    if(ldFinished||!loader)return;
    ldFinished=true;ldPaint(100);root.style.overflow='';
    loader.classList.add('done');
    setTimeout(()=>{if(ldFinished)loader.hidden=true},1400);
  };

  const ldTick=now=>{
    if(ldFinished||currentView!=='portfolio')return;
    const tg=ldTarget();
    ldShown=Math.min(tg,ldShown+Math.max(0,tg-ldShown)*.095+(tg>ldShown?.08:0));
    ldPaint(ldShown);
    const ready=!ldGate&&LDT.length>0&&LDT.every(t=>t.p>=1);
    if(ready&&now>=ldMinAt&&ldShown>=99.4)return closeLoader();
    requestAnimationFrame(ldTick);
  };

  replayLoader=()=>{
    if(!loader)return;
    if(RM){loader.hidden=true;return}
    ldFinished=false;ldShown=0;ldMinAt=performance.now()+1150;
    loader.hidden=false;loader.classList.remove('done');
    root.style.overflow='hidden';
    ldPaint(0);requestAnimationFrame(ldTick);
  };

  if(loader){
    if(RM){loader.hidden=true}
    else{
      loader.hidden=false;root.style.overflow='hidden';
      loader.addEventListener('pointermove',e=>{ldTilt=(e.clientX/Math.max(1,innerWidth)-.5)*2},{passive:true});
      $1('#ldSkip')?.addEventListener('click',closeLoader);
      setTimeout(closeLoader,14000);
      ldPaint(0);requestAnimationFrame(ldTick);
    }
  }

  /* ───── Portfolio Paper / Dark Mode Toggle ───── */
  let userTh='',autoDark=false;
  try{userTh=localStorage.th||''}catch{}
  const applyTh=()=>{
    const isDark=autoDark||userTh==='blue';
    root.dataset.theme=isDark?'blue':'';
    const b=$1('#th');if(b)b.textContent=isDark?'☀ Light':'◐ Dark';
  };
  applyTh();
  $1('#th')?.addEventListener('click',()=>{
    autoDark=false;userTh=(root.dataset.theme==='blue')?'':'blue';
    try{localStorage.th=userTh}catch{};applyTh();
  });

  /* ───── Top Pencil Harmonic Wave ───── */
  const wCv=$1('#waveCv');
  if(wCv){
    const wCtx=wCv.getContext('2d');
    let wt=0,mx=.5,my=.5,waveVis=true,waveRaf=0;
    $1('.wall')?.addEventListener('pointermove',e=>{mx=e.clientX/Math.max(1,innerWidth);my=e.clientY/Math.max(1,innerHeight)},{passive:true});
    const drawPencilWave=()=>{
      waveRaf=0;
      if(!waveVis||!pfActive)return;
      const dpr=Math.min(2,devicePixelRatio||1),w=wCv.clientWidth||900,h=wCv.clientHeight||220;
      if(wCv.width!==w*dpr||wCv.height!==h*dpr){wCv.width=w*dpr;wCv.height=h*dpr}
      wCtx.setTransform(dpr,0,0,dpr,0,0);wCtx.clearRect(0,0,w,h);
      const isDark=root.dataset.theme==='blue';
      const graphite=isDark?'rgba(228,232,239,':'rgba(34,36,40,';
      const orange=isDark?'rgba(229,181,79,':'rgba(217,123,84,';
      const midY=h*.52;

      wCtx.strokeStyle=graphite+'0.22)';wCtx.lineWidth=.8;wCtx.setLineDash([4,5]);
      wCtx.beginPath();wCtx.moveTo(0,midY);wCtx.lineTo(w,midY);wCtx.stroke();wCtx.setLineDash([]);

      [
        {amp:.40,freq:2.1,spd:1.0,phase:0,color:graphite,alpha:.78,lw:1.45,sketch:true},
        {amp:.37,freq:2.1,spd:1.0,phase:.09,color:graphite,alpha:.32,lw:.75,sketch:false},
        {amp:.31,freq:3.2,spd:-.78,phase:1.1,color:orange,alpha:.85,lw:1.35,sketch:true},
        {amp:.25,freq:4.5,spd:.62,phase:2.2,color:'rgba(255,90,31,',alpha:.58,lw:.95,sketch:false},
        {amp:.18,freq:1.5,spd:-.45,phase:3.4,color:graphite,alpha:.36,lw:.8,sketch:false}
      ].forEach((st,idx)=>{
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
      if(!RM&&waveVis&&pfActive){wt+=.022;waveRaf=requestAnimationFrame(drawPencilWave)}
    };
    new IntersectionObserver(es=>{waveVis=es[0].isIntersecting;if(waveVis&&pfActive&&!waveRaf)drawPencilWave()},{threshold:.01}).observe(wCv);
    wakeWave=()=>{if(waveVis&&!waveRaf)drawPencilWave()};
    drawPencilWave();
  }

  /* ───── Asset Helpers ───── */
  const probe=u=>new Promise(r=>{
    const e=new Image();e.alt='';e.onload=()=>r(e);e.onerror=()=>r(null);e.src=u;
  });
  async function fill(s){
    for(const u of s.dataset.src.split('|')){
      const e=await probe(u);
      if(e){s.replaceChildren(e);s.classList.add('ok');break}
    }
  }
  const firstOk=async us=>{for(const u of us)if(await probe(u))return u};
  const seqUrls=async(base,max)=>{
    const o=[];
    for(let i=1;i<=max;i++){
      const u=await firstOk(['webp','jpg','png'].map(x=>`${base.replace('{n}',i)}.${x}`));
      if(!u)break;o.push(u);
    }
    return o;
  };

  /* ───── 01 Photography Gallery ───── */
  async function photos(){
    const D='assets/photos/',ok=/\.(jpe?g|png|webp|avif|gif)$/i;let l=[];
    try{const r=await fetch(D+'photos.json',{cache:'no-cache'});if(r.ok)l=await r.json()}catch{}
    if(!l.length)try{const r=await fetch(D);if(r.ok)l=[...(await r.text()).matchAll(/href="([^"?#]+)"/g)].map(m=>decodeURIComponent(m[1].split('/').pop()))}catch{}
    if(!l.length){
      l=[
        "Baishan 2026.webp","Baishan 2026 sika deer.webp","Baishan 2026 sika deer 2.webp",
        "Busan, 2026.webp","Busan busker, 2026.webp","Busan street, 2026.webp","Busan woman, 2026.webp",
        "Fudan autumn,2026.webp","Jeju women, 2026.webp","Picasso, 2026.webp",
        "Shanghai, 2026a.webp","Shanghai, 2026b.webp","The Lake of Heaven, 2026.webp",
        "Wenzhou, 2026.webp","Yanji, 2026.webp",
        "Arashiyama, 2025.webp","Changsha, 2025.webp","Fudan autumn, 2025.webp","Fudan cats, 2025.webp",
        "Huzhou,2025.webp","Kanagawa,2025.webp","Kyoto, 2025c.webp","Mount Fuji 2025.webp",
        "Qingdao 2025.webp","Sensoji Temple 2025.webp","Tokyo street, 2025.webp",
        "Hangzhou,2024.webp","HongKong,2024a.webp","HongKong, 2024b.webp",
        "Huzhou cat, 2024.webp","Qingdao  sunrise, 2024.webp","Shanghai work day, 2024.webp",
        "Cloud,2023.webp","USST, 2023.webp","Xihu, 2023.webp","Yancheng, 2023.webp",
        "Fudan Spring.webp","Huzhou.webp","Kyoto.webp","the night view of Busan.webp"
      ];
    }
    return l.filter(f=>ok.test(f));
  }

  async function wall(){
    const tkIdx=ldTrack('Gallery index',1);
    let L=[];try{L=await photos()}catch{}
    const h=$1('#hang');$1('#cnt').textContent=L.length;
    if(!L.length){
      h.innerHTML='<figure class="fr"><div class="mat"><div class="slot" style="--r:3/4"><span>assets/photos/</span></div></div><figcaption>No.00 · Awaiting Photos</figcaption></figure>'.repeat(4);
      tkIdx.done();return;
    }
    const eagerCount=Math.min(8,L.length);
    L.forEach((f,i)=>{
      const t=f.replace(/\.[^.]+$/,'').replace(/_/g,' '),g=document.createElement('figure');
      g.className='fr';g.innerHTML='<div class="mat"><img decoding="async"></div><figcaption></figcaption>';
      const img=$1('img',g);
      img.loading=i<eagerCount?'eager':'lazy';
      const pBase=f.replace(/\.[^.]+$/,''),pCands=/\.webp$/i.test(f)?[f,pBase+'.jpg',pBase+'.png',pBase+'.JPG']:[f];
      let pStep=0;
      const tkEager=i<eagerCount?ldTrack('Frame '+pad(i+1),1):null;
      img.onload=()=>{if(tkEager)tkEager.done()};
      img.onerror=()=>{
        pStep++;
        if(pStep<pCands.length)img.src='assets/photos/'+encodeURIComponent(pCands[pStep]);
        else if(tkEager)tkEager.done();
      };
      Object.assign(img,{src:'assets/photos/'+encodeURIComponent(pCands[0]),alt:t});
      $1('figcaption',g).textContent=`No.${pad(i+1)} · ${t}`;
      h.append(g);
    });
    tkIdx.done();
    const q=L.slice(eagerCount);
    const next=()=>{
      const f=q.shift();if(!f)return;
      const pBase=f.replace(/\.[^.]+$/,''),pCands=/\.webp$/i.test(f)?[f,pBase+'.jpg',pBase+'.png']:[f];
      let step=0;const im=new Image();im.decoding='async';
      im.onload=()=>setTimeout(next,80);
      im.onerror=()=>{step++;if(step<pCands.length)im.src='assets/photos/'+encodeURIComponent(pCands[step]);else setTimeout(next,80)};
      im.src='assets/photos/'+encodeURIComponent(pCands[0]);
    };
    const go=()=>ldFinished?(next(),next(),next()):setTimeout(go,300);
    go();
  }

  /* Gallery Expand / Collapse with Staggered Reveal */
  const galBox=$1('#galBox'),galTog=$1('#galTog');
  if(galBox&&galTog){
    let galBusy=false;
    galTog.onclick=()=>{
      if(galBusy)return;
      const isCollapsed=galBox.classList.contains('collapsed'),frames=$('.fr',galBox);
      if(isCollapsed){
        galBusy=true;
        const curH=galBox.clientHeight,cutY=galBox.getBoundingClientRect().bottom-24;
        const hiddenFrames=frames.map(el=>({el,r:el.getBoundingClientRect()})).filter(({r})=>r.top>=cutY)
          .sort((a,b)=>(a.r.top-b.r.top)||(a.r.left-b.r.left)).map(x=>x.el);
        if(!RM)hiddenFrames.forEach(el=>{el.classList.remove('fr-in');el.classList.add('fr-pre')});
        galBox.style.maxHeight=curH+'px';galBox.classList.remove('collapsed');galBox.offsetHeight;
        galBox.style.maxHeight=galBox.scrollHeight+'px';galTog.textContent='Collapse Gallery ↑';
        if(!RM)requestAnimationFrame(()=>hiddenFrames.forEach((el,i)=>setTimeout(()=>{el.classList.remove('fr-pre');el.classList.add('fr-in')},Math.min(540,40+i*24))));
        const onEnd=e=>{
          if(e&&e.propertyName!=='max-height')return;
          galBox.removeEventListener('transitionend',onEnd);galBox.style.maxHeight='';galBox.classList.add('expanded');galBusy=false;
        };
        galBox.addEventListener('transitionend',onEnd);setTimeout(()=>onEnd(),900);
      }else{
        galBusy=true;galBox.classList.remove('expanded');galBox.style.maxHeight=galBox.scrollHeight+'px';galBox.offsetHeight;
        galBox.classList.add('collapsed');galBox.style.maxHeight='';galTog.textContent=`Expand All ${$1('#cnt').textContent} Frames ↓`;
        const topY=$1('#photos')?.getBoundingClientRect().top+scrollY-76;
        if(scrollY>topY+260)scrollTo({top:Math.max(0,topY),behavior:RM?'auto':'smooth'});
        setTimeout(()=>{frames.forEach(el=>el.classList.remove('fr-pre','fr-in'));galBusy=false},850);
      }
    };
  }

  /* Blueprint Index Live Note */
  const idxLive=$1('#idxLive');
  $('.idx a').forEach(a=>{
    a.addEventListener('mouseenter',()=>{if(idxLive&&a.dataset.note)idxLive.textContent=a.dataset.note});
    a.addEventListener('mouseleave',()=>{if(idxLive)idxLive.textContent='HOVER ITEM TO INSPECT PLATE · 01 — 03'});
  });

  /* ───── 03 Plate Archive Data & 3D Accordion Booklet ───── */
  const VHS_WORKS=[
    {id:'zengjing',no:'NO. 01',year:'2021',title:'Once Deeply Loved',sub:'2021 · NARRATIVE FILM',role:'CINEMATOGRAPHY · EDITING',badge:'16:9',type:'poster',zine:'assets/zine/01-once-deeply-loved.webp',cover:'assets/zengjing/poster.webp|assets/zengjing/poster.jpg|assets/zengjing/poster.png',ph:'assets/zengjing/poster.webp',syn:'Sweet in their student days, a young couple slowly drifts apart — too busy to talk, too tired to hold on. Heartbroken, each learns to be alone, to face life bravely and to work toward a self worth being.'},
    {id:'chanel',no:'NO. 02',year:'2023',title:'Explore CHANEL',sub:'2023 · BRANDTALK EP. 1 · VIDEO SERIES',role:'POST-PRODUCTION · COPYWRITING & PLANNING',badge:'SERIES',type:'seq',seqBase:'assets/chanel/{n}',seqCount:8,zine:'assets/zine/02-explore-chanel.webp',logo:'assets/chanel/logo.webp|assets/chanel/logo.png|assets/chanel/logo.jpg',cover:'assets/chanel/1.webp|assets/chanel/1.jpg|assets/chanel/1.png|assets/chanel/logo.webp',ph:'assets/chanel/1.webp',syn:'Episode one of BrandTalk, bridging luxury heritage and accessible streetwear to advocate rational consumption. Featuring an Adobe Animate opening alongside archival runway films and documentaries.'},
    {id:'liaoliao',no:'NO. 03',year:'2022',title:'Can We Talk for a While',sub:'2022 · NARRATIVE SHORT',role:'DIRECTOR · POST-PRODUCTION · EDITING',badge:'2:3',type:'poster',zine:'assets/zine/03-can-we-talk.webp',cover:'assets/liaoliao/poster.webp|assets/liaoliao/poster.jpg|assets/liaoliao/poster.png',ph:'assets/liaoliao/poster.webp',syn:'Su Dong has just graduated with little to show for it: years of drifting, a trail of rejected applications. Then a phone call with Aunt Li turns his life around — a quiet story of a young man growing up alongside the city that took him in.'},
    {id:'cailun',no:'NO. 04',year:'2018',title:'Cai Lun Makes Paper',sub:'2018 · HERITAGE FILM',role:'DIRECTOR · GREEN SCREEN & ENGLISH DUB',badge:'INK',type:'cailun',seqBase:'assets/cailun/{n}',seqCount:6,zine:'assets/zine/04-cai-lun.webp',cover:'assets/cailun/1.webp|assets/cailun/1.jpg|assets/cailun/1.png',ph:'assets/cailun/1.webp',syn:'In the Eastern Han dynasty, Cai Lun refined papermaking through repeated experiments, making paper accessible worldwide. Shot on green screen and dubbed in English to share Chinese heritage globally.'},
    {id:'gugong',no:'NO. 05',year:'2021',title:'Palace Museum: Floating Light',sub:'2021 · DATA JOURNALISM',role:'DATA STORYTELLING · VISUAL DESIGN',badge:'DATA',type:'long',zine:'assets/zine/05-floating-light.webp',cover:'assets/gugong/cover.webp|assets/gugong/cover.jpg|assets/gugong/cover.png|assets/gugong/long.webp',longSrc:'assets/gugong/long.webp|assets/gugong/long.jpg|assets/gugong/long.png|assets/gugong/mobile.webp|assets/gugong/mobile.jpg|assets/gugong/mobile.png',ph:'assets/gugong/cover.webp',syn:'An interactive data-driven long-scroll narrative tracing the architectural light, seasonal shifts, and historical memory of the Forbidden City.'},
    {id:'jianshi',no:'NO. 06',year:'2021',title:'Stop Watching Me',sub:'2021 · DATA JOURNALISM',role:'INTERACTIVE DATA JOURNALISM · WEB DEVELOPMENT',badge:'LIVE',type:'embed',zine:'assets/zine/06-privacy-leak.webp',url:'assets/surveillance/index.html',cover:'assets/surveillance/preview.webp|assets/surveillance/preview.jpg|assets/surveillance/preview.png',ph:'STOP WATCHING ME · LIVE',syn:'An interactive data journalism feature investigating personal data leaks, app permissions, and everyday algorithmic surveillance. Open the live module to interact directly inside this sheet.'}
  ];

  const loadImg=u=>new Promise(res=>{const i=new Image();i.decoding='async';i.onload=()=>res(i);i.onerror=()=>res(null);i.src=u});
  function loadZine(w,tk){
    const base=w.zine.replace(/\.(webp|png|jpe?g)$/i,''),cands=[w.zine,base+'.WEBP',base+'.png',base+'.PNG',base+'.jpg',base+'.jpeg',base+'.JPG'];
    return(async()=>{
      for(const u of cands){
        try{
          if(location.protocol==='file:'){const im=await loadImg(u);if(im){tk.done();return im}continue}
          const r=await fetch(u);if(!r.ok)continue;
          const total=+r.headers.get('content-length')||0;let blob;
          if(r.body&&total){
            const rd=r.body.getReader(),parts=[];let got=0;
            for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;tk.set(got/total*.97)}
            blob=new Blob(parts,{type:r.headers.get('content-type')||'image/png'});
          }else blob=await r.blob();
          const im=await loadImg(URL.createObjectURL(blob));
          if(im){tk.done();return im}
        }catch{}
      }
      tk.done();return null;
    })();
  }

  const PAGE_W=1380,PAGE_H=1000;
  function makeFallbackZineCanvas(w,idx){
    const cw=960,ch=700,cv=document.createElement('canvas');cv.width=cw;cv.height=ch;
    const c=cv.getContext('2d');c.fillStyle='#f3ede0';c.fillRect(0,0,cw,ch);
    c.strokeStyle='rgba(22,22,22,.1)';c.lineWidth=1;
    for(let x=0;x<cw;x+=32){c.beginPath();c.moveTo(x,0);c.lineTo(x,ch);c.stroke()}
    for(let y=0;y<ch;y+=32){c.beginPath();c.moveTo(0,y);c.lineTo(cw,y);c.stroke()}
    c.fillStyle='#d95b26';c.fillRect(76,32,110,22);
    c.fillStyle='#1b1a18';c.font='bold 42px "Courier New",monospace';c.fillText(w.title.toUpperCase().slice(0,22),76,120);
    c.font='bold 18px "Courier New",monospace';c.fillStyle='#3b3730';c.fillText(`${w.year} / ${w.role}`,76,162);
    return cv;
  }

  function drawPage(cv,w,i,img,useFallback){
    cv.width=PAGE_W;cv.height=PAGE_H;
    const c=cv.getContext('2d');c.imageSmoothingQuality='high';
    c.fillStyle='#f4f1e8';c.fillRect(0,0,PAGE_W,PAGE_H);
    let s=i*7919+17;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
    for(let k=0;k<1100;k++){
      c.fillStyle=`rgba(${110+rnd()*50|0},${95+rnd()*45|0},${70+rnd()*30|0},${(.03+rnd()*.05).toFixed(3)})`;
      c.fillRect(rnd()*PAGE_W,rnd()*PAGE_H,rnd()*2.4+.4,rnd()+.3);
    }
    const src=img||(useFallback?makeFallbackZineCanvas(w,i):null);
    if(src){
      const sw=src.naturalWidth||src.width,sh=src.naturalHeight||src.height,m=.05;
      const sc=Math.min(PAGE_W*(1-2*m)/sw,PAGE_H*(1-2*m)/sh),dw=sw*sc,dh=sh*sc;
      c.save();c.globalCompositeOperation='multiply';c.drawImage(src,(PAGE_W-dw)/2,(PAGE_H-dh)/2,dw,dh);c.restore();
    }
    let g=c.createLinearGradient(0,0,120,0);g.addColorStop(0,'rgba(50,40,28,.14)');g.addColorStop(1,'rgba(50,40,28,0)');
    c.fillStyle=g;c.fillRect(0,0,120,PAGE_H);
    g=c.createLinearGradient(PAGE_W,0,PAGE_W-120,0);g.addColorStop(0,'rgba(50,40,28,.14)');g.addColorStop(1,'rgba(50,40,28,0)');
    c.fillStyle=g;c.fillRect(PAGE_W-120,0,120,PAGE_H);
    c.fillStyle='rgba(28,26,22,.62)';c.font='600 15px "Courier New",monospace';
    c.textAlign='left';c.fillText(`PLATE 03 · ${pad(i+1)}/${pad(VHS_WORKS.length)}`,56,PAGE_H-24);
    c.textAlign='right';c.fillText(`${w.year} · ${w.badge}`,PAGE_W-56,PAGE_H-24);
  }

  const loadScript=(u,ms=7000)=>new Promise(res=>{
    const s=document.createElement('script'),t=setTimeout(()=>{s.remove();res(false)},ms);
    s.onload=()=>{clearTimeout(t);res(true)};s.onerror=()=>{clearTimeout(t);s.remove();res(false)};
    s.src=u;document.head.append(s);
  });
  async function ensureThree(){
    if(window.THREE)return true;
    if(location.protocol==='file:')return false;
    for(const u of['js/three.min.js','https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js','https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'])
      if(await loadScript(u)&&window.THREE)return true;
    return false;
  }

  function initWorkRing(){
    const sec=$1('#shelf'),vp=$1('#ringStageWrap'),canvas=$1('#zineThreeCanvas'),labelsBox=$1('#ringLabels');
    const cnt=$1('#plCnt'),bar=$1('#plBar'),lepNo=$1('#lepNo'),lepTitle=$1('#lepTitle'),lepMeta=$1('#lepMeta'),topBtn=$1('#ringTopView');
    const detail=$1('#vhsDetail'),grid=$1('#vdGrid'),vdMedia=$1('#vdMedia'),vdExtra=$1('#vdExtraCtrl'),card=$1('.vd-card',detail);
    if(!sec||!vp||!canvas)return;

    const N=VHS_WORKS.length,D2R=Math.PI/180,PH=2.1,PW=PH*1.38;
    const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),sm=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
    let fol=0,tF=0,vel=0,pitch=.12,tPitch=.12,spread=0,tSpread=0,openAmt=RM?1:0,openGoal=RM?1:0,topMode=false;
    let isOpen=false,down=false,moved=false,sx=0,sy=0,f0=0,p0=0,lastT=performance.now(),lastActive=-1,vis=false,hovered=-1,R=null,ringRaf=0;
    const hov=new Array(N).fill(0);

    const numEls=VHS_WORKS.map((_,i)=>{
      const sp=document.createElement('span');sp.className='r-num'+(i===0?' on':'');sp.textContent=pad(i+1);
      labelsBox?.append(sp);return sp;
    });

    const cue=document.createElement('button');
    cue.type='button';cue.className='open-cue';cue.innerHTML='<i></i><span></span><em>↗</em>';
    vp.append(cue);
    const cueTxt=$1('span',cue);let cueMsg='';
    cue.addEventListener('click',()=>{if(!isOpen){if(topMode)setSpread(false);else activate(Math.round(fol))}});

    const tkEngine=ldTrack('Render engine',1);
    const zines=VHS_WORKS.map((w,i)=>loadZine(w,ldTrack(`Zine ${pad(i+1)}`,2,i)));

    const layout=()=>{
      const oe=sm(0,1,openAmt);let x=0,z=0;const out=[];
      for(let i=0;i<N;i++){
        let th=5*D2R+59*D2R*sm(.15,2.6,Math.abs(i-fol));
        th+=(50*D2R-th)*spread;
        th=Math.max(2*D2R,th-hov[i]*5*D2R);
        th=88*D2R+(th-88*D2R)*oe;
        const phi=(i%2?-1:1)*th,c=Math.cos(phi),s=Math.sin(phi);
        out.push({x,z,phi,cx:x+c*PW/2,cz:z-s*PW/2});
        x+=c*PW;z-=s*PW;
      }
      return out;
    };
    const focusPoint=Lay=>{
      const a=clamp(Math.floor(fol),0,N-1),b=Math.min(N-1,a+1),fr=fol-a;
      let tx=Lay[a].cx+(Lay[b].cx-Lay[a].cx)*fr,tz=Lay[a].cz+(Lay[b].cz-Lay[a].cz)*fr,mx=0,mz=0;
      Lay.forEach(p=>{mx+=p.cx/N;mz+=p.cz/N});
      return[tx+(mx-tx)*spread,tz+(mz-tz)*spread];
    };

    const updateHud=idx=>{
      if(idx!==lastActive){
        lastActive=idx;const w=VHS_WORKS[idx];
        cnt.textContent=`${pad(idx+1)} / ${pad(N)}`;
        if(lepNo)lepNo.textContent=pad(idx+1);
        if(lepTitle)lepTitle.textContent=w.title;
        if(lepMeta)lepMeta.textContent=`${w.year} · ${w.role}`;
        numEls.forEach((el,k)=>el.classList.toggle('on',k===idx));
      }
      bar.style.setProperty('--sp',(fol/Math.max(1,N-1)).toFixed(3));
    };

    const stepBy=d=>{tF=clamp(Math.round(tF)+d,0,N-1)};
    $1('#plPrev').onclick=()=>stepBy(-1);
    $1('#plNext').onclick=()=>stepBy(1);
    const setSpread=on=>{
      topMode=on;tSpread=on?1:0;tPitch=on?.55:.12;
      if(topBtn){topBtn.classList.toggle('on',on);topBtn.textContent=on?'Focus View':'Spread View'}
    };
    if(topBtn)topBtn.onclick=()=>setSpread(!topMode);
    const activate=i=>{
      if(i<0)return;
      if(topMode){setSpread(false);tF=i;return}
      if(i===Math.round(fol))openDetail(VHS_WORKS[i]);else tF=i;
    };

    let snapTimer=0;
    vp.addEventListener('wheel',e=>{
      if(!pfActive||isOpen||Math.abs(e.deltaX)<=Math.abs(e.deltaY))return;
      e.preventDefault();
      tF=clamp(tF+e.deltaX*.0045,0,N-1);
      clearTimeout(snapTimer);snapTimer=setTimeout(()=>{tF=Math.round(tF)},160);
    },{passive:false});

    addEventListener('keydown',e=>{
      if(!pfActive||!lb.hidden)return;
      if(isOpen)return e.key==='Escape'&&closeDetail();
      if(/INPUT|TEXTAREA/.test(document.activeElement.tagName))return;
      const r=sec.getBoundingClientRect();
      if(r.top<innerHeight*.7&&r.bottom>innerHeight*.3){
        if(e.key==='ArrowLeft'){e.preventDefault();stepBy(-1)}
        if(e.key==='ArrowRight'){e.preventDefault();stepBy(1)}
        if(e.key==='ArrowUp'){e.preventDefault();tPitch=Math.min(1,tPitch+.1)}
        if(e.key==='ArrowDown'){e.preventDefault();tPitch=Math.max(-.05,tPitch-.1)}
      }
    });

    let activePid=null,dragAxis='',dragType='',dragDx=0,lastDragX=0,lastDragT=0,swipeV=0;
    let ptrX=-1,ptrY=-1,ptrDirty=false;
    const endDrag=(snap=true,isFlick=false)=>{
      if(!down)return;
      const wasMoved=moved,wasAxis=dragAxis,dxFinal=dragDx,fStart=f0,vFinal=swipeV;
      down=false;dragAxis='';dragType='';dragDx=0;swipeV=0;activePid=null;
      vp.classList.remove('grab');
      if(snap&&wasMoved&&wasAxis!=='y'){
        if(isFlick&&Math.abs(vFinal)>.32&&Math.abs(dxFinal)>22)tF=clamp(Math.round(fStart)-Math.sign(dxFinal),0,N-1);
        else tF=clamp(Math.round(tF),0,N-1);
      }
      setTimeout(()=>{moved=false},45);
    };

    vp.addEventListener('pointerdown',e=>{
      if(!pfActive||isOpen||!e.isPrimary||e.target.closest('button'))return;
      if(e.pointerType==='mouse'&&e.button!==0)return;
      down=true;moved=false;dragAxis='';dragType=e.pointerType;
      sx=e.clientX;sy=e.clientY;f0=tF;p0=tPitch;dragDx=0;lastDragX=e.clientX;lastDragT=performance.now();swipeV=0;
      activePid=e.pointerId;
    });
    vp.addEventListener('pointerleave',()=>{hovered=-1;ptrDirty=false});
    vp.addEventListener('touchmove',e=>{if(down&&dragAxis==='x'&&e.cancelable)e.preventDefault()},{passive:false});

    addEventListener('pointermove',e=>{
      if(!pfActive)return;
      if(down){
        if(e.pointerId!==activePid)return;
        if(e.pointerType==='mouse'&&e.buttons===0){endDrag(true,false);return}
        const dx=e.clientX-sx,dy=e.clientY-sy;dragDx=dx;
        const nowT=performance.now(),dtM=Math.max(4,nowT-lastDragT);
        swipeV=swipeV*.45+((e.clientX-lastDragX)/dtM)*.55;lastDragX=e.clientX;lastDragT=nowT;
        if(dragType==='touch'){
          if(!dragAxis){
            if(Math.hypot(dx,dy)<11)return;
            if(Math.abs(dy)>Math.abs(dx)*1.1){dragAxis='y';endDrag(false,false);return}
            dragAxis='x';moved=true;vp.classList.add('grab');
          }
          if(dragAxis==='x'){
            const span=Math.min(130,Math.max(85,(vp.clientWidth||375)*.28));
            tF=clamp(f0-dx/span,0,N-1);
          }
        }else{
          if(!moved&&Math.hypot(dx,dy)>6){moved=true;dragAxis='x';vp.classList.add('grab')}
          if(moved){tF=clamp(f0-dx/150,0,N-1);tPitch=clamp(p0+dy*.003,-.05,1)}
        }
      }else if(!isOpen&&e.pointerType==='mouse'){
        const over=(e.target===canvas||vp.contains(e.target))&&!e.target.closest?.('button');
        if(over){ptrX=e.clientX;ptrY=e.clientY;ptrDirty=true}else{hovered=-1;ptrDirty=false}
      }
    },{passive:true});

    addEventListener('pointerup',e=>{
      if(!down||e.pointerId!==activePid)return;
      const wasMoved=moved,wasTouch=(dragType==='touch');
      endDrag(true,wasTouch);
      if(pfActive&&!wasMoved&&!e.target.closest?.('button')&&R&&R.pickAt){
        const r=vp.getBoundingClientRect();
        if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom){
          const hit=R.pickAt(e.clientX,e.clientY);
          if(hit>=0)activate(hit);
        }
      }
    });
    vp.addEventListener('dragstart',e=>e.preventDefault());
    addEventListener('pointercancel',e=>{if(down&&e.pointerId===activePid)endDrag(true,dragType==='touch')});
    addEventListener('blur',()=>endDrag(true,false));
    document.addEventListener('visibilitychange',()=>{if(document.hidden)endDrag(true,false)});

    function makeGL(){
      const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
      renderer.setPixelRatio(Math.min(1.5,devicePixelRatio||1));
      const maxAni=renderer.capabilities.getMaxAnisotropy?renderer.capabilities.getMaxAnisotropy():1;
      const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(30,2,.1,100);

      const sc=document.createElement('canvas');sc.width=8;sc.height=64;
      const sctx=sc.getContext('2d'),sgr=sctx.createLinearGradient(0,0,0,64);
      sgr.addColorStop(0,'rgba(0,0,0,0)');sgr.addColorStop(1,'rgba(0,0,0,.46)');
      sctx.fillStyle=sgr;sctx.fillRect(0,0,8,64);
      const shadowMat=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(sc),transparent:true,depthWrite:false,side:THREE.DoubleSide});

      const pages=VHS_WORKS.map((w,i)=>{
        const cv=document.createElement('canvas');drawPage(cv,w,i,null,false);
        const tex=new THREE.CanvasTexture(cv);
        tex.anisotropy=Math.min(4,maxAni);tex.generateMipmaps=true;
        tex.minFilter=THREE.LinearMipmapLinearFilter;tex.magFilter=THREE.LinearFilter;
        const mat=new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide});
        const geo=new THREE.PlaneGeometry(PW,PH,14,1);geo.translate(PW/2,PH/2,0);
        const base=Float32Array.from(geo.attributes.position.array);
        const mesh=new THREE.Mesh(geo,mat);mesh.userData.index=i;
        const holder=new THREE.Group();holder.add(mesh);scene.add(holder);
        const sgeo=new THREE.BufferGeometry();
        sgeo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(12),3));
        sgeo.setAttribute('uv',new THREE.BufferAttribute(new Float32Array([0,0,1,0,1,1,0,1]),2));
        sgeo.setIndex([0,1,2,0,2,3]);
        const smesh=new THREE.Mesh(sgeo,shadowMat);smesh.frustumCulled=false;scene.add(smesh);
        return{cv,tex,mat,mesh,holder,base,sgeo};
      });

      const ray=new THREE.Raycaster(),ptr=new THREE.Vector2(),meshes=pages.map(p=>p.mesh),v3=new THREE.Vector3();
      const LX=-.55,LZ=.68;let cw=1200,ch=520;
      return{
        resize(){cw=vp.clientWidth||1200;ch=vp.clientHeight||520;renderer.setSize(cw,ch,false);camera.aspect=cw/ch;camera.updateProjectionMatrix()},
        pickAt(clientX,clientY){
          const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return-1;
          ptr.set(((clientX-r.left)/r.width)*2-1,-((clientY-r.top)/r.height)*2+1);
          ray.setFromCamera(ptr,camera);
          const h=ray.intersectObjects(meshes,false);return h.length?h[0].object.userData.index:-1;
        },
        setPage(i,img){const p=pages[i];drawPage(p.cv,VHS_WORKS[i],i,img,!img);p.tex.needsUpdate=true},
        draw(Lay,now){
          const t=now*.001,dark=root.dataset.theme==='blue',aspect=cw/ch,oe=sm(.4,1,openAmt);
          const[tx,tz]=focusPoint(Lay);
          const dF=Math.max(4.85,3.25/(.536*aspect)),dS=Math.max(7.9,10.6/(.536*aspect)),d=dF+(dS-dF)*spread,ty=PH*.48;
          camera.position.set(tx,ty+Math.sin(pitch)*d,tz+Math.cos(pitch)*d);camera.lookAt(tx,ty,tz);camera.updateMatrixWorld();
          const curve=clamp(vel*.035,-.28,.28);
          Lay.forEach((p,i)=>{
            const P=pages[i],c=Math.cos(p.phi),s=Math.sin(p.phi);
            P.holder.position.set(p.x,0,p.z);P.holder.rotation.y=p.phi;
            const dot=LX*s+LZ*c,sh=Math.min(1,(.77+.26*clamp(dot,0,1)+hov[i]*.05)*(dark?.9:1));
            P.mat.color.setRGB(sh,sh,sh);
            const pos=P.mesh.geometry.attributes.position,arr=pos.array,bend=.03+curve+(RM?0:Math.sin(t*1.3+i*1.7)*.012);
            for(let k=0;k<arr.length;k+=3)arr[k+2]=bend*Math.sin(Math.PI*P.base[k]/PW);
            pos.needsUpdate=true;
            const x1=p.x+c*PW,z1=p.z-s*PW,ox=.62*PH,oz=-.30*PH;
            P.sgeo.attributes.position.array.set([p.x,.003,p.z,x1,.003,z1,x1+ox,.003,z1+oz,p.x+ox,.003,p.z+oz]);
            P.sgeo.attributes.position.needsUpdate=true;
            v3.set(p.cx,PH+.14,p.cz).project(camera);
            numEls[i].style.transform=`translate(${((v3.x*.5+.5)*cw).toFixed(1)}px,${((-v3.y*.5+.5)*ch).toFixed(1)}px) translate(-50%,-100%)`;
            numEls[i].style.opacity=(oe*(i===lastActive?1:.55)).toFixed(2);
          });
          renderer.render(scene,camera);
          v3.set(tx,0,tz).project(camera);
          return[(v3.x*.5+.5)*cw,Math.min(ch-36,Math.max(48,(-v3.y*.5+.5)*ch+16))];
        }
      };
    }

    function makeCss(){
      canvas.style.display='none';labelsBox.style.display='none';
      const stage=document.createElement('div');stage.className='css-acc-stage';
      const track=document.createElement('div');track.className='css-acc-track';stage.append(track);
      vp.insertBefore(stage,labelsBox);
      const cards=VHS_WORKS.map((w,i)=>{
        const el=document.createElement('div');el.className='css-acc-card';el.dataset.index=String(i);
        el.innerHTML='<img alt="">';el.firstChild.alt=w.title;track.append(el);return el;
      });
      return{
        resize(){},
        pickAt(clientX,clientY){
          const els=document.elementsFromPoint?document.elementsFromPoint(clientX,clientY):[document.elementFromPoint(clientX,clientY)];
          for(const el of els){const card=el&&el.closest&&el.closest('.css-acc-card');if(card)return Number(card.dataset.index)}
          return-1;
        },
        setPage(i,img){cards[i].firstChild.src=img?img.src:makeFallbackZineCanvas(VHS_WORKS[i],i).toDataURL()},
        draw(Lay){
          const cw=vp.clientWidth||1200,ch=vp.clientHeight||540;
          const targetW=Math.min(cw*(cw<720?.76:.56),ch*.72*1.38,660);
          const s=Math.max(220,targetW)/PW*(1-.34*spread);
          const[tx,tz]=focusPoint(Lay),dark=root.dataset.theme==='blue';
          track.style.transform=`rotateX(${(pitch/D2R).toFixed(2)}deg) translate3d(${(-tx*s).toFixed(1)}px,0,${(-tz*s).toFixed(1)}px)`;
          Lay.forEach((p,i)=>{
            const el=cards[i],dot=-.55*Math.sin(p.phi)+.68*Math.cos(p.phi),sh=Math.min(1,(.77+.26*clamp(dot,0,1))*(dark?.9:1));
            el.style.width=(PW*s).toFixed(1)+'px';el.style.height=(PH*s).toFixed(1)+'px';el.style.marginTop=(-PH*s*.5).toFixed(1)+'px';
            el.style.transform=`translate3d(${(p.x*s).toFixed(1)}px,0,${(p.z*s).toFixed(1)}px) rotateY(${(p.phi/D2R).toFixed(2)}deg)`;
            el.style.filter=`brightness(${sh.toFixed(3)})`;
          });
          return[cw/2,Math.min(ch-36,ch*.56+PH*s*.5*Math.cos(pitch)+16)];
        }
      };
    }

    const frame=now=>{
      ringRaf=0;
      if(!pfActive)return;
      const dt=clamp((now-lastT)/1000,1/240,.05);lastT=now;
      if(vis&&R){
        if(ptrDirty&&!isOpen&&!down&&R.pickAt){
          ptrDirty=false;hovered=R.pickAt(ptrX,ptrY);
          if(!root.classList.contains('has-draft-cursor'))vp.style.cursor=hovered>=0?'pointer':'grab';
        }
        const e=k=>RM?1:1-Math.exp(-k*dt);
        const nf=fol+(tF-fol)*e(7.5);vel=RM?0:(nf-fol)/dt;fol=nf;
        pitch+=(tPitch-pitch)*e(6);spread+=(tSpread-spread)*e(4.5);openAmt+=(openGoal-openAmt)*e(1.7);
        for(let i=0;i<N;i++)hov[i]+=(((i===hovered&&!isOpen&&!down)?1:0)-hov[i])*e(9);
        const cp=R.draw(layout(),now);
        const msg=topMode?'Click a page to focus':'Click plate to view work';
        if(msg!==cueMsg){cueMsg=msg;cueTxt.textContent=msg}
        cue.classList.toggle('show',openAmt>.88&&!isOpen&&!down&&Math.abs(tF-fol)<.05);
        if(cp)cue.style.transform=`translate(${cp[0].toFixed(1)}px,${cp[1].toFixed(1)}px) translateX(-50%)`;
        updateHud(clamp(Math.round(fol),0,N-1));
      }
      ringRaf=requestAnimationFrame(frame);
    };

    wakeRing=()=>{lastT=performance.now();if(!ringRaf)ringRaf=requestAnimationFrame(frame)};

    (async()=>{
      const ok=await ensureThree();tkEngine.done();
      try{R=ok?makeGL():makeCss()}catch{R=makeCss()}
      zines.forEach((p,i)=>p.then(img=>R.setPage(i,img)));
      new ResizeObserver(()=>R.resize()).observe(vp);R.resize();
      new IntersectionObserver(es=>{vis=es[0].isIntersecting;if(vis)openGoal=1},{threshold:.15}).observe(vp);
      if(pfActive&&!ringRaf)ringRaf=requestAnimationFrame(frame);
    })();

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
        if(!urls.length)vdMedia.innerHTML=ph('assets/chanel/1.webp');
        else{
          vdMedia.innerHTML=`<div class="cx-acc"><div class="vd-contact-head">${logo?`<img src="${logo}" alt="CHANEL">`:'<span>BRANDTALK · EP. 01</span>'}<span>ARCHIVE REEL · EP. 01</span></div><div class="cx-rack">${urls.map((u,i)=>`<div class="cx-leaf${i===0?' on':''}" data-i="${i}"><img src="${u}" alt="${w.title} ${i+1}"><div class="cx-spine"><span>${pad(i+1)}</span><em>PLATE</em></div><i></i></div>`).join('')}</div><div class="cx-bar"><span id="cxCount">FRAME 01 / ${pad(urls.length)}</span><div><button type="button" id="cxPrev">←</button><button type="button" id="cxNext">→</button></div></div></div>`;
          const rack=$1('.cx-rack'),leaves=$('.cx-leaf',rack),cntEl=$1('#cxCount');let c=0;
          const showLeaf=i=>{
            c=(i+leaves.length)%leaves.length;
            leaves.forEach((el,k)=>{el.classList.toggle('on',k===c);const bar=$1('i',el);if(bar){bar.style.animation='none';bar.offsetHeight;bar.style.animation=''}});
            if(cntEl)cntEl.textContent=`FRAME ${pad(c+1)} / ${pad(leaves.length)}`;
          };
          leaves.forEach((el,k)=>{
            el.onclick=()=>{if(k===c){grp=$('img',rack);lb.classList.remove('framed');open(true);show(c)}else showLeaf(k)};
            const bar=$1('i',el);if(bar)bar.onanimationend=()=>{if(k===c)showLeaf(c+1)};
          });
          $1('#cxPrev').onclick=()=>showLeaf(c-1);$1('#cxNext').onclick=()=>showLeaf(c+1);
          hint('Click vertical strips to expand · click active frame to enlarge');
        }
      }else if(w.type==='cailun'){
        const urls=await seqUrls(w.seqBase,w.seqCount);
        if(!urls.length)vdMedia.innerHTML=ph('assets/cailun/1.webp');
        else{
          layout='';
          vdMedia.innerHTML=`<div class="cl-view"><div class="cl-run" style="--n:${urls.length}"><div class="cl-stage"><div class="cl-stack">${urls.map((u,i)=>`<figure class="cl-sheet" style="--i:${i}" data-n="${pad(i+1)}"><img src="${u}" alt="${w.title} ${i+1}"></figure>`).join('')}</div></div></div></div>`;
          const v=$1('.cl-view'),stage=$1('.cl-stage'),st=$1('.cl-stack');
          vdExtra.append(Object.assign(document.createElement('button'),{type:'button',textContent:'Ink ⇄ Original',onclick:()=>st.classList.toggle('raw')}));
          hint('<b id="clCnt"></b> · scroll inside the frame ↓');
          v.onscroll=()=>{const p=v.scrollTop/Math.max(1,v.scrollHeight-v.clientHeight);stage.style.setProperty('--p',p.toFixed(4));$1('#clCnt').textContent=`FIG.${pad(Math.min(urls.length,Math.floor(p*(urls.length-.4))+1))} / ${pad(urls.length)}`};
          v.onscroll();
        }
      }
      grid.className='vd-grid '+layout;
      detail.classList.add('open');detail.setAttribute('aria-hidden','false');root.style.overflow='hidden';
      if(!RM){
        card.animate([{transform:'translateY(16px) rotate(-1.6deg) scale(.96)'},{transform:'none'}],{duration:460,easing:'cubic-bezier(.2,.8,.2,1)',fill:'both'});
        $('.vd-mask > *',card).forEach((el,i)=>el.animate([{transform:'translateY(110%)'},{transform:'none'}],{duration:560,delay:140+i*55,easing:'cubic-bezier(.2,.8,.2,1)',fill:'both'}));
      }
    }
    function closeDetail(){
      if(!isOpen)return;isOpen=false;
      detail.classList.remove('open');detail.setAttribute('aria-hidden','true');root.style.overflow='';
      card.getAnimations().forEach(a=>a.cancel());
      if(autoDark){autoDark=false;applyTh()}
      setTimeout(()=>{if(!isOpen)vdMedia.innerHTML=''},300);
    }
    $1('#vdClose').onclick=closeDetail;
    detail.addEventListener('click',e=>{if(e.target===detail)closeDetail()});
    closePfOverlays=()=>{closeDetail();open(false)};
  }
  initWorkRing();

  /* Copy Email in Portfolio Footer */
  const cpBtn=$1('#cpMail');
  if(cpBtn)cpBtn.onclick=async()=>{try{await navigator.clipboard.writeText(cpBtn.dataset.mail)}catch{}cpBtn.textContent='Copied ✓';setTimeout(()=>cpBtn.textContent='Copy Email',2000)};

  /* Portfolio Scroll Narrative & Right Section Ruler */
  const S=$('.scene'),bar=$1('#pfProgressBar'),rail=$1('#rail'),secs=$('[data-sec]');
  function measure(){$('.long').forEach(s=>{const v=$1('.vp',s),i=$1('img',v);s.style.setProperty('--dy',-(i?Math.max(0,i.offsetHeight-v.clientHeight):0)+'px')})}
  function frame(){
    if(currentView!=='portfolio')return;
    const h=innerHeight;bar?.style.setProperty('--sp',(scrollY/Math.max(1,root.scrollHeight-h)).toFixed(4));
    S.forEach(s=>{const r=s.getBoundingClientRect();if(r.bottom<-h||r.top>2*h)return;const p=RM?1:Math.min(1,Math.max(0,-r.top/Math.max(1,r.height-h)));s.style.setProperty('--p',p.toFixed(4));s.classList.toggle('rdy',p>.33)});
  }
  let tk=0;const tick=()=>tk||(tk=requestAnimationFrame(()=>{tk=0;frame()}));
  addEventListener('scroll',tick,{passive:true});
  addEventListener('resize',()=>{if(currentView==='portfolio'){measure();tick()}});

  secs.forEach(s=>rail?.append(Object.assign(document.createElement('a'),{href:'#'+s.id})));
  const railLinks=$('a',rail);railLinks.forEach((a,i)=>a.dataset.l=secs[i].dataset.sec);
  const syncRail=()=>{
    if(currentView!=='portfolio')return;
    const mid=innerHeight*.45;let cur=secs[0]?.id||'';
    secs.forEach(s=>{const r=s.getBoundingClientRect();if(r.top<=mid&&r.bottom>80)cur=s.id});
    railLinks.forEach(a=>a.classList.toggle('on',a.hash==='#'+cur));
  };
  addEventListener('scroll',syncRail,{passive:true});syncRail();

  $('.stg').forEach(g=>[...g.children].forEach((e,i)=>{e.classList.add('rv');e.style.setProperty('--i',i)}));
  const rv=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;rv.unobserve(e.target);setTimeout(()=>e.target.classList.add('in'),(+e.target.style.getPropertyValue('--i')||0)*70)}),{threshold:.12});
  $('.rv').forEach(e=>rv.observe(e));

  /* Lightbox */
  const lb=$1('.lb'),li=$1('img',lb),lc=$1('span',lb);let grp=[],gi=0,tx=0;
  const open=b=>{lb.hidden=!b;root.style.overflow=b?'hidden':''};
  const show=i=>{gi=(i+grp.length)%grp.length;const m=grp[gi];li.src=m.currentSrc||m.src;lc.textContent=`${gi+1} / ${grp.length}${m.alt?' · '+m.alt:''}`};
  addEventListener('click',e=>{
    if(currentView!=='portfolio')return;
    const f=e.target.closest('.zoom figure'),m=f&&$1('img',f);
    if(m){grp=$('img',f.closest('.zoom'));lb.classList.toggle('framed',f.closest('.zoom').classList.contains('framed'));open(true);show(grp.indexOf(m))}
    else if(e.target.closest('.lb .x')||e.target===lb)open(false);
    else{const d=e.target.closest('.lb [data-d]');d&&show(gi+ +d.dataset.d)}
  });
  addEventListener('keydown',e=>{if(!lb.hidden){if(e.key==='Escape')open(false);if(e.key==='ArrowLeft')show(gi-1);if(e.key==='ArrowRight')show(gi+1)}});
  lb.addEventListener('touchstart',e=>tx=e.touches[0].clientX,{passive:true});
  lb.addEventListener('touchend',e=>{const d=e.changedTouches[0].clientX-tx;Math.abs(d)>50&&show(gi+(d<0?1:-1))});

  const wl=$1('.wall');
  wl?.addEventListener('pointermove',e=>{const r=wl.getBoundingClientRect();wl.style.setProperty('--mx',e.clientX-r.left+'px');wl.style.setProperty('--my',e.clientY-r.top+'px')},{passive:true});

  /* GPU-Composited Industrial Drafting Cursor (Active only in Portfolio mode) */
  (function initDraftingCursor(){
    const cv=$1('#draftCursorCv');
    if(!cv||RM||!matchMedia('(hover:hover) and (pointer:fine)').matches)return;
    const nib=document.createElement('div');nib.className='dc-nib';
    nib.innerHTML='<svg viewBox="-12 -12 24 24" aria-hidden="true"><path d="M-8 0H-2.5M2.5 0H8M0 -8V-2.5M0 2.5V8"/><circle r="2.2"/></svg>';
    const ring=document.createElement('div');ring.className='dc-ring';
    ring.innerHTML='<svg viewBox="-32 -32 64 64" aria-hidden="true"><g class="dc-ticks"><path d="M-21 0H-12M12 0H21M0 -21V-12M0 12V21"/></g><g class="dc-rot"><circle r="15"/><path class="dc-quad" d="M12 0H18M-18 0H-12M0 12V18M0 -18V-12"/></g></svg><span class="dc-tag"></span>';
    const rulerX=document.createElement('div');rulerX.className='dc-rx';
    const rulerY=document.createElement('div');rulerY.className='dc-ry';
    document.body.append(rulerX,rulerY,ring,nib);
    const tagEl=$1('.dc-tag',ring),ctx=cv.getContext('2d');
    let w=innerWidth,h=innerHeight,curRaf=0;
    const resize=()=>{w=innerWidth;h=innerHeight;cv.width=w;cv.height=h};
    resize();addEventListener('resize',resize);

    let mx=-200,my=-200,rx=-200,ry=-200,tx=-200,ty=-200,inside=false,isDown=false,hideOverIframe=false,curTag='',lastTarget=null,targetDirty=false,lastT=performance.now(),cvHasInk=false;
    const trail=[],pulses=[];
    const detectContext=el=>{
      if(!el||!el.closest)return{hot:false,tag:''};
      if(el.closest('.vd-embed iframe'))return{hot:false,tag:'HIDE'};
      if(el.closest('.lb img'))return{hot:true,tag:'FRAME'};
      if(el.closest('.open-cue'))return{hot:true,tag:'OPEN PLATE'};
      if(el.closest('#ringStageWrap'))return{hot:true,tag:el.closest('.ring-stage-wrap.grab')?'TURNING':'DRAG / CLICK'};
      if(el.closest('.fr'))return{hot:true,tag:'INSPECT'};
      if(el.closest('.idx a'))return{hot:true,tag:'JUMP'};
      if(el.closest('button,a,.ft-btn'))return{hot:true,tag:'SELECT'};
      return{hot:false,tag:''};
    };
    const setVis=show=>{
      const on=pfActive&&show&&!hideOverIframe;
      nib.classList.toggle('on',on);ring.classList.toggle('on',on);rulerX.classList.toggle('on',on);rulerY.classList.toggle('on',on);
    };
    const onMove=(clientX,clientY,target,buttons)=>{
      if(!pfActive)return;
      if(!inside){rx=tx=clientX;ry=ty=clientY;inside=true}
      mx=clientX;my=clientY;
      nib.style.transform=`translate3d(${mx}px,${my}px,0)`;
      rulerX.style.transform=`translate3d(${mx}px,0,0)`;
      rulerY.style.transform=`translate3d(0,${my}px,0)`;
      if(buttons===0&&isDown){isDown=false;nib.classList.remove('dn');ring.classList.remove('dn')}
      if(target&&target!==lastTarget){lastTarget=target;targetDirty=true}
      setVis(true);
    };
    addEventListener('pointermove',e=>{if(e.pointerType==='mouse')onMove(e.clientX,e.clientY,e.target,e.buttons)},{passive:true});
    addEventListener('mousemove',e=>{if(Math.abs(e.clientX-mx)+Math.abs(e.clientY-my)>.5)onMove(e.clientX,e.clientY,e.target,e.buttons)},{passive:true});
    addEventListener('pointerdown',e=>{
      if(!pfActive||e.pointerType!=='mouse'||hideOverIframe)return;
      isDown=true;nib.classList.add('dn');ring.classList.add('dn');
      pulses.push({x:e.clientX,y:e.clientY,t:performance.now(),ang:(Math.random()-.5)*1.2});if(pulses.length>6)pulses.shift();
    },{passive:true});
    const endDown=()=>{isDown=false;nib.classList.remove('dn');ring.classList.remove('dn')};
    addEventListener('pointerup',endDown,{passive:true});
    addEventListener('pointercancel',endDown,{passive:true});
    addEventListener('blur',()=>{inside=false;endDown();setVis(false)});
    document.addEventListener('mouseleave',()=>{inside=false;endDown();setVis(false)});

    const render=now=>{
      curRaf=0;
      if(!pfActive){setVis(false);if(cvHasInk){ctx.clearRect(0,0,w,h);cvHasInk=false}return}
      const dt=Math.min(.05,(now-lastT)/1000);lastT=now;
      if(targetDirty){
        targetDirty=false;const info=detectContext(lastTarget);
        hideOverIframe=(info.tag==='HIDE');
        root.classList.toggle('has-draft-cursor',pfActive&&!hideOverIframe);
        ring.classList.toggle('hot',info.hot);
        const nextTag=hideOverIframe?'':info.tag;
        if(nextTag!==curTag){curTag=nextTag;tagEl.textContent=curTag?`// ${curTag}`:''}
        setVis(inside);
      }
      const TRAIL_LIFE=440;
      while(trail.length&&now-trail[0].t>TRAIL_LIFE)trail.shift();
      while(pulses.length&&now-pulses[0].t>640)pulses.shift();
      if(inside&&!hideOverIframe){
        const kR=1-Math.exp(-22*dt);rx+=(mx-rx)*kR;ry+=(my-ry)*kR;
        ring.style.transform=`translate3d(${rx.toFixed(1)}px,${ry.toFixed(1)}px,0)`;
        ring.classList.toggle('flip-x',rx>w-150);ring.classList.toggle('flip-y',ry>h-50);
        const pTx=tx,pTy=ty,kT=1-Math.exp(-28*dt);tx+=(mx-tx)*kT;ty+=(my-ty)*kT;
        const step=Math.hypot(tx-pTx,ty-pTy);
        if(step>1.2){trail.push({x:tx,y:ty,t:now,spd:step/Math.max(.004,dt)});if(trail.length>42)trail.shift()}
      }
      const needDraw=(inside&&!hideOverIframe&&trail.length>2)||pulses.length>0;
      if(needDraw){
        ctx.clearRect(0,0,w,h);cvHasInk=true;
        const isDark=root.dataset.theme==='blue',inkRgb=isDark?'228,232,239':'22,22,22',accRgb=isDark?'229,181,79':'255,90,31';
        if(inside&&!hideOverIframe&&trail.length>2){
          ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
          for(let i=1;i<trail.length-1;i++){
            const p0=trail[i-1],p1=trail[i],p2=trail[i+1];
            const m0x=(p0.x+p1.x)*.5,m0y=(p0.y+p1.y)*.5,m1x=(p1.x+p2.x)*.5,m1y=(p1.y+p2.y)*.5;
            const alpha=Math.pow(Math.max(0,1-(now-p1.t)/TRAIL_LIFE),1.5)*(i/trail.length);
            ctx.beginPath();ctx.moveTo(m0x,m0y);ctx.quadraticCurveTo(p1.x,p1.y,m1x,m1y);
            ctx.strokeStyle=`rgba(${inkRgb},${(alpha*.15).toFixed(3)})`;ctx.lineWidth=.55+(i/trail.length)*.5;ctx.stroke();
            if(p1.spd>540){
              const ang=Math.atan2(m1y-m0y,m1x-m0x)+Math.PI*.5,ox=Math.cos(ang)*4.5,oy=Math.sin(ang)*4.5;
              ctx.beginPath();ctx.moveTo(m0x+ox,m0y+oy);ctx.quadraticCurveTo(p1.x+ox,p1.y+oy,m1x+ox,m1y+oy);
              ctx.strokeStyle=`rgba(${accRgb},${(alpha*.14).toFixed(3)})`;ctx.lineWidth=.55;ctx.stroke();
            }
          }
          ctx.restore();
        }
        if(pulses.length){
          pulses.forEach(p=>{
            const t=(now-p.t)/640,ease=1-Math.pow(1-t,3),alpha=Math.max(0,1-t),r1=6+ease*26;
            ctx.save();ctx.translate(p.x,p.y);ctx.setLineDash([2,3]);
            ctx.strokeStyle=`rgba(${inkRgb},${(alpha*.34).toFixed(3)})`;ctx.lineWidth=.85;ctx.beginPath();ctx.arc(0,0,r1,0,Math.PI*2);ctx.stroke();
            ctx.setLineDash([]);ctx.strokeStyle=`rgba(${accRgb},${(alpha*.8).toFixed(3)})`;ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(0,0,r1+3.5,p.ang-.55,p.ang+.55);ctx.stroke();
            ctx.strokeStyle=`rgba(${accRgb},${(alpha*.72).toFixed(3)})`;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-4,0);ctx.lineTo(4,0);ctx.moveTo(0,-4);ctx.lineTo(0,4);ctx.stroke();
            ctx.restore();
          });
        }
      }else if(cvHasInk){ctx.clearRect(0,0,w,h);cvHasInk=false}
      curRaf=requestAnimationFrame(render);
    };
    wakeCursor=()=>{
      root.classList.toggle('has-draft-cursor',pfActive&&!hideOverIframe);
      if(!curRaf)curRaf=requestAnimationFrame(render);
    };
    wakeCursor();
  })();

  Promise.all([...$('[data-src]').map(s=>{const t=ldTrack('Metaear scroll',2);return fill(s).then(t.done,t.done)}),wall().catch(()=>{})]).then(()=>{ldRelease();measure();frame()});
  measure();frame();
}

/* ==========================================================================
   3. PRIMARY VIEW SWITCHER (Academic Profile <-> Creative Portfolio)
   ========================================================================== */
const acView=$1('#academicView'),pfView=$1('#portfolioView');
const tabAc=$1('#tabAcademic'),tabPf=$1('#tabPortfolio');

function switchView(view,targetHash='',pushHash=true){
  const toPf=(view==='portfolio');
  currentView=toPf?'portfolio':'academic';
  pfActive=toPf;

  document.body.classList.toggle('mode-portfolio',toPf);
  document.body.classList.toggle('mode-academic',!toPf);
  if(acView)acView.hidden=toPf;
  if(pfView)pfView.hidden=!toPf;

  tabAc?.classList.toggle('active',!toPf);tabAc?.setAttribute('aria-selected',String(!toPf));
  tabPf?.classList.toggle('active',toPf);tabPf?.setAttribute('aria-selected',String(toPf));
  document.title=toPf?'Lin Wang (Ana) — Portfolio':'Lin Wang (Ana) — Academic Homepage';

  if(toPf){
    const firstBoot=!pfInitialized;
    initPortfolio();
    if(!firstBoot&&replayLoader)replayLoader();
    wakeWave?.();wakeRing?.();wakeCursor?.();
    if(pushHash)history.replaceState(null,'',targetHash||'#portfolio');
  }else{
    closePfOverlays?.();
    root.classList.remove('has-draft-cursor');
    root.style.overflow='';
    const ld=$1('#loader');if(ld)ld.hidden=true;
    if(pushHash)history.replaceState(null,'',targetHash||location.pathname+location.search);
    updateAcademicScroll();
  }

  if(targetHash&&targetHash!=='#portfolio'&&targetHash!=='#overview'){
    requestAnimationFrame(()=>{
      const el=$1(targetHash);
      if(el)el.scrollIntoView({behavior:RM?'auto':'smooth'});
    });
  }else{
    scrollTo(0,0);
  }
}

/* Bind Top Tabs & Any [data-switch-view] Buttons */
[tabAc,tabPf].forEach(btn=>btn?.addEventListener('click',()=>switchView(btn.dataset.view)));
document.addEventListener('click',e=>{
  const sw=e.target.closest('[data-switch-view]');
  if(sw)switchView(sw.dataset.switchView);
});

/* Boot from URL Hash (#portfolio, #photos, #metaear, #shelf -> Portfolio; otherwise Academic) */
const PF_HASHES=new Set(['#portfolio','#photos','#index','#metaear','#shelf']);
const initHash=location.hash;
if(PF_HASHES.has(initHash)||new URLSearchParams(location.search).get('view')==='portfolio'){
  switchView('portfolio',initHash,false);
}else{
  switchView('academic',initHash,false);
}

addEventListener('hashchange',()=>{
  const h=location.hash;
  if(PF_HASHES.has(h)&&currentView!=='portfolio')switchView('portfolio',h,false);
  else if(!PF_HASHES.has(h)&&h&&currentView!=='academic')switchView('academic',h,false);
});
