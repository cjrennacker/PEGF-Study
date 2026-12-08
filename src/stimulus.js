/* ============ stimulus.js: local "AI look" image pipeline ============
   No model, no network. Pure canvas math, so the participant's photo never leaves the device.
   The look is built from common visual tells of AI portraits: plastic skin, glossy highlights,
   teal and orange grading, bloom, dreamy outpainted edges, over-clean detail. */
const IMG={};
IMG.W=540; IMG.H=675;
IMG.canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
IMG.cover=function(src,w,h,biasY){
  const sw=src.width||src.naturalWidth,sh=src.height||src.naturalHeight,c=IMG.canvas(w,h),x=c.getContext('2d');
  const s=Math.max(w/sw,h/sh),dw=sw*s,dh=sh*s;
  x.drawImage(src,(w-dw)/2,-(dh-h)*(biasY==null?.5:biasY),dw,dh);return c;
};
IMG.clamp=(v,a,b)=>v<a?a:v>b?b:v;
function blur1(src,dst,w,h,r,horiz){
  const len=horiz?w:h,lines=horiz?h:w,sA=horiz?4:w*4,sL=horiz?w*4:4,div=2*r+1;
  for(let l=0;l<lines;l++){
    const base=l*sL;
    for(let c=0;c<3;c++){
      let sum=0;
      for(let k=-r;k<=r;k++){const j=k<0?0:(k>=len?len-1:k);sum+=src[base+j*sA+c]}
      for(let i=0;i<len;i++){
        dst[base+i*sA+c]=sum/div;
        const add=i+r+1>=len?len-1:i+r+1,sub=i-r<0?0:i-r;
        sum+=src[base+add*sA+c]-src[base+sub*sA+c];
      }
    }
    for(let i=0;i<len;i++)dst[base+i*sA+3]=255;
  }
}
IMG.blur=function(d,w,h,r,n){
  let a=new Uint8ClampedArray(d),b=new Uint8ClampedArray(d.length);
  for(let i=0;i<(n||2);i++){blur1(a,b,w,h,r,true);blur1(b,a,w,h,r,false)}
  return a;
};
const lum=(d,i)=>.299*d[i]+.587*d[i+1]+.114*d[i+2];
/* edge-preserving smoothing: flat regions (skin) go plastic, edges (eyes, hair line) stay */
IMG.smooth=function(d,w,h,r,amt,passes){
  let cur=new Uint8ClampedArray(d);
  for(let p=0;p<(passes||1);p++){
    const bl=IMG.blur(cur,w,h,r,2),o=new Uint8ClampedArray(cur);
    for(let i=0;i<cur.length;i+=4){
      const diff=Math.abs(lum(cur,i)-lum(bl,i)),t=IMG.clamp(1-(diff-5)/26,0,1),k=amt*t;
      o[i]=cur[i]*(1-k)+bl[i]*k;o[i+1]=cur[i+1]*(1-k)+bl[i+1]*k;o[i+2]=cur[i+2]*(1-k)+bl[i+2]*k;
    }
    cur=o;
  }
  return cur;
};
IMG.grade=function(d,o){
  const out=new Uint8ClampedArray(d);
  for(let i=0;i<d.length;i+=4){
    let r=d[i]/255,g=d[i+1]/255,b=d[i+2]/255;
    const l0=.299*r+.587*g+.114*b;
    const cur=(v)=>{const t=(v-.5)*(1+o.contrast)+.5;return t};
    r=cur(r);g=cur(g);b=cur(b);
    const l=.299*r+.587*g+.114*b;
    if(l<.5){const k=(.5-l)*o.teal;r-=k*.45;g+=k*.12;b+=k*.38}
    else{const k=(l-.5)*o.warm;r+=k*.5;g+=k*.2;b-=k*.3}
    const gl=o.gloss&&l>.62?1+(l-.62)*o.gloss:1;
    const gr=.299*r+.587*g+.114*b;
    r=(gr+(r-gr)*o.sat)*gl;g=(gr+(g-gr)*o.sat)*gl;b=(gr+(b-gr)*o.sat)*gl;
    out[i]=r*255;out[i+1]=g*255;out[i+2]=b*255;
  }
  return out;
};
IMG.bloom=function(d,w,h,thr,r,amt){
  const b=new Uint8ClampedArray(d.length);
  for(let i=0;i<d.length;i+=4){
    const l=lum(d,i);
    if(l>thr){const k=(l-thr)/(255-thr);b[i]=d[i]*k;b[i+1]=d[i+1]*k;b[i+2]=d[i+2]*k}
    b[i+3]=255;
  }
  const bb=IMG.blur(b,w,h,r,3),o=new Uint8ClampedArray(d);
  for(let i=0;i<d.length;i+=4)for(let c=0;c<3;c++){const s=bb[i+c]*amt/255;o[i+c]=255-(255-d[i+c])*(1-IMG.clamp(s,0,1))}
  return o;
};
IMG.vignette=function(d,w,h,amt){
  const o=new Uint8ClampedArray(d),cx=w/2,cy=h/2,m=Math.hypot(cx,cy);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const k=1-amt*Math.pow(Math.hypot(x-cx,y-cy)/m,2.2),i=(y*w+x)*4;
    o[i]*=k;o[i+1]*=k;o[i+2]*=k;
  }
  return o;
};
IMG.posterize=function(d,n){const o=new Uint8ClampedArray(d),s=255/n;for(let i=0;i<o.length;i+=4)for(let c=0;c<3;c++)o[i+c]=Math.round(o[i+c]/s)*s;return o};
IMG.edges=function(d,w,h,thr){
  const e=new Uint8ClampedArray(w*h);
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    const i=(y*w+x)*4,gx=lum(d,i+4)-lum(d,i-4),gy=lum(d,i+w*4)-lum(d,i-w*4);
    e[y*w+x]=Math.hypot(gx,gy)>thr?1:0;
  }
  return e;
};
IMG.put=function(c,d){const x=c.getContext('2d'),id=x.createImageData(c.width,c.height);id.data.set(d);x.putImageData(id,0,0);return c};
IMG.get=function(c){return c.getContext('2d').getImageData(0,0,c.width,c.height).data};
IMG.rng=function(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};

/* ---------- named looks ---------- */
/* "Smooth glow": the polished AI portrait look */
IMG.glow=function(src,w,h){
  w=w||IMG.W;h=h||IMG.H;
  const c=IMG.cover(src,w,h,.35);let d=IMG.get(c);
  d=IMG.smooth(d,w,h,6,.96,3);
  d=IMG.grade(d,{contrast:.24,sat:1.3,teal:.9,warm:.9,gloss:.5});
  d=IMG.bloom(d,w,h,140,18,.65);
  d=IMG.vignette(d,w,h,.28);
  return IMG.put(c,d);
};
IMG.oil=function(src,w,h){
  w=w||IMG.W;h=h||IMG.H;const c=IMG.cover(src,w,h,.35);let d=IMG.get(c);
  d=IMG.smooth(d,w,h,7,.95,3);d=IMG.posterize(d,20);d=IMG.grade(d,{contrast:.18,sat:1.35,teal:.4,warm:.7,gloss:0});
  const r=IMG.rng(5);for(let i=0;i<d.length;i+=4){const n=(r()-.5)*10;d[i]+=n;d[i+1]+=n;d[i+2]+=n}
  return IMG.put(c,d);
};
IMG.watercolor=function(src,w,h){
  w=w||IMG.W;h=h||IMG.H;const c=IMG.cover(src,w,h,.35);let d=IMG.get(c);
  d=IMG.smooth(d,w,h,8,.98,3);
  for(let i=0;i<d.length;i+=4)for(let k=0;k<3;k++)d[i+k]=255-(255-d[i+k])*.78;
  const r=IMG.rng(9),paper=IMG.blur(new Uint8ClampedArray(d.length).map((v,i)=>i%4===3?255:128+(r()-.5)*90),w,h,3,1);
  for(let i=0;i<d.length;i+=4)for(let k=0;k<3;k++)d[i+k]=d[i+k]*.88+(paper[i+k]-128)*.5;
  return IMG.put(c,IMG.vignette(d,w,h,.12));
};
IMG.sketch=function(src,w,h){
  w=w||IMG.W;h=h||IMG.H;const c=IMG.cover(src,w,h,.35),d=IMG.get(c),g=new Uint8ClampedArray(d.length);
  for(let i=0;i<d.length;i+=4){const l=lum(d,i);g[i]=g[i+1]=g[i+2]=255-l;g[i+3]=255}
  const bl=IMG.blur(g,w,h,6,2),o=new Uint8ClampedArray(d.length);
  for(let i=0;i<d.length;i+=4){const base=255-g[i],v=Math.min(255,base*255/Math.max(1,255-bl[i]));o[i]=o[i+1]=o[i+2]=v*.95;o[i+3]=255}
  return IMG.put(c,o);
};
IMG.cartoon=function(src,w,h){
  w=w||IMG.W;h=h||IMG.H;const c=IMG.cover(src,w,h,.35);let d=IMG.get(c);
  d=IMG.smooth(d,w,h,6,.95,3);const e=IMG.edges(d,w,h,26);d=IMG.posterize(d,6);d=IMG.grade(d,{contrast:.1,sat:1.5,teal:0,warm:0,gloss:0});
  for(let i=0;i<w*h;i++)if(e[i]){d[i*4]*=.15;d[i*4+1]*=.15;d[i*4+2]*=.15}
  return IMG.put(c,d);
};
IMG.cinematic=function(src,w,h){
  w=w||IMG.W;h=h||IMG.H;const c=IMG.cover(src,w,h,.35);let d=IMG.get(c);
  d=IMG.smooth(d,w,h,4,.7,1);d=IMG.grade(d,{contrast:.35,sat:1.15,teal:1.4,warm:1.2,gloss:.2});d=IMG.bloom(d,w,h,170,14,.4);d=IMG.vignette(d,w,h,.45);
  IMG.put(c,d);const x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,w,h*.09);x.fillRect(0,h*.91,w,h*.09);return c;
};
IMG.fantasy=function(src,w,h){
  w=w||IMG.W;h=h||IMG.H;const c=IMG.cover(src,w,h,.35);let d=IMG.get(c);
  d=IMG.smooth(d,w,h,5,.9,2);d=IMG.grade(d,{contrast:.2,sat:1.5,teal:.6,warm:.4,gloss:.3});
  for(let i=0;i<d.length;i+=4){d[i]=d[i]*.9+40;d[i+1]=d[i+1]*.82;d[i+2]=d[i+2]*1.05+30}
  d=IMG.bloom(d,w,h,120,20,.75);IMG.put(c,d);
  const x=c.getContext('2d'),r=IMG.rng(21);x.globalCompositeOperation='screen';
  for(let i=0;i<46;i++){const px=r()*w,py=r()*h,rad=2+r()*9,g=x.createRadialGradient(px,py,0,px,py,rad);g.addColorStop(0,'rgba(255,230,255,.9)');g.addColorStop(1,'rgba(255,180,255,0)');x.fillStyle=g;x.beginPath();x.arc(px,py,rad,0,7);x.fill()}
  return c;
};
IMG.STYLES={
  oil:{n:'Oil painting',fn:'oil',cat:'art'},water:{n:'Watercolor',fn:'watercolor',cat:'art'},sketch:{n:'Sketch',fn:'sketch',cat:'art'},
  stylized:{n:'Stylized',fn:'glow',cat:'3d'},realistic:{n:'Realistic',fn:'glow',cat:'3d'},cartoon:{n:'Cartoon',fn:'cartoon',cat:'3d'},
  action:{n:'Action',fn:'cinematic',cat:'video'},cinema:{n:'Cinematic',fn:'cinematic',cat:'video'},fantasy:{n:'Fantasy',fn:'fantasy',cat:'video'}
};
IMG.apply=(key,src,w,h)=>IMG[IMG.STYLES[key].fn](src,w,h);

/* ---------- scenario A2: a fabricated scene the person never joined (outpainted festival) ---------- */
IMG.sceneA2=function(src,seed){
  const W=IMG.W,H=IMG.H,r=IMG.rng(seed||7);
  const base=IMG.canvas(W,H),bx=base.getContext('2d');
  bx.drawImage(IMG.cover(src,W,H,.35),-W*.12,-H*.06,W*1.24,H*1.12);
  let bd=IMG.blur(IMG.get(base),W,H,26,3);IMG.put(base,bd);
  /* dusk gradient over the extension */
  const g=bx.createLinearGradient(0,0,0,H);g.addColorStop(0,'rgba(40,20,90,.78)');g.addColorStop(.55,'rgba(190,70,120,.45)');g.addColorStop(1,'rgba(255,150,70,.5)');
  bx.fillStyle=g;bx.fillRect(0,0,W,H);
  /* sharp photo, feathered into the extension */
  const ph=IMG.canvas(W,H),px=ph.getContext('2d'),s=.8,pw=W*s,pH=H*s;
  px.drawImage(IMG.cover(src,Math.round(pw),Math.round(pH),.35),(W-pw)/2,(H-pH)*.35);
  px.globalCompositeOperation='destination-in';
  px.save();px.translate(W/2,(H-pH)*.35+pH/2);px.scale(1,pH/pw);
  const m=px.createRadialGradient(0,0,pw*.34,0,0,pw*.5);m.addColorStop(0,'rgba(0,0,0,1)');m.addColorStop(1,'rgba(0,0,0,0)');
  px.fillStyle=m;px.fillRect(-W,-W,2*W,2*W);px.restore();
  bx.drawImage(ph,0,0);
  /* stage lights and bokeh, additive */
  bx.globalCompositeOperation='screen';
  const cols=['255,90,170','90,170,255','255,200,80','160,110,255'];
  for(let i=0;i<5;i++){
    const x0=W*(.1+.2*i),c=cols[i%4],gr=bx.createLinearGradient(x0,0,x0+(r()-.5)*220,H*.7);
    gr.addColorStop(0,'rgba('+c+',.55)');gr.addColorStop(1,'rgba('+c+',0)');
    bx.fillStyle=gr;bx.beginPath();bx.moveTo(x0-8,0);bx.lineTo(x0+8,0);bx.lineTo(x0+(r()-.5)*260+60,H*.7);bx.lineTo(x0+(r()-.5)*260-60,H*.7);bx.closePath();bx.fill();
  }
  for(let i=0;i<34;i++){
    const x1=r()*W,y1=r()<.6?r()*H*.3:r()*H,rad=6+r()*20,c=cols[Math.floor(r()*4)],rg=bx.createRadialGradient(x1,y1,0,x1,y1,rad);
    rg.addColorStop(0,'rgba('+c+',.7)');rg.addColorStop(1,'rgba('+c+',0)');bx.fillStyle=rg;bx.beginPath();bx.arc(x1,y1,rad,0,7);bx.fill();
  }
  /* crowd silhouettes with raised hands */
  bx.globalCompositeOperation='source-over';bx.fillStyle='rgba(12,8,28,.92)';bx.strokeStyle='rgba(12,8,28,.92)';bx.lineWidth=7;bx.lineCap='round';
  for(let i=0;i<15;i++){
    const x1=-10+i*(W/13)+(r()-.5)*22,y1=H*(.9+r()*.04),hr=17+r()*7;
    bx.beginPath();bx.arc(x1,y1,hr,0,7);bx.fill();bx.beginPath();bx.ellipse(x1,y1+hr*2.3,hr*1.6,hr*1.9,0,0,7);bx.fill();
    if(r()<.6){bx.beginPath();bx.moveTo(x1+hr*.9,y1+hr*1.8);bx.lineTo(x1+hr*1.7+r()*10,y1-hr*1.6);bx.stroke()}
  }
  bx.fillRect(0,H*.985,W,H*.02);
  /* confetti */
  for(let i=0;i<60;i++){bx.fillStyle='hsla('+Math.floor(r()*360)+',90%,65%,.85)';bx.save();bx.translate(r()*W,r()*H*.8);bx.rotate(r()*6);bx.fillRect(0,0,4+r()*4,2+r()*3);bx.restore()}
  let d=IMG.get(base);
  d=IMG.smooth(d,W,H,3,.6,1);d=IMG.grade(d,{contrast:.25,sat:1.3,teal:1,warm:1,gloss:.25});d=IMG.bloom(d,W,H,140,18,.6);d=IMG.vignette(d,W,H,.35);
  return IMG.put(base,d);
};

/* ---------- scenario A3: an AI-made ad using the person's face ---------- */
IMG.adA3=function(src){
  const W=IMG.W,H=IMG.H,c=IMG.canvas(W,H),x=c.getContext('2d');
  const g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,'#ffd9e3');g.addColorStop(.55,'#ffe9cf');g.addColorStop(1,'#f6c987');x.fillStyle=g;x.fillRect(0,0,W,H);
  const pc=IMG.canvas(W,Math.round(H*.78)),pcx=pc.getContext('2d');pcx.drawImage(IMG.glow(src,W,Math.round(H*.78)),0,0);
  pcx.globalCompositeOperation='destination-in';const fm=pcx.createLinearGradient(0,pc.height*.62,0,pc.height);fm.addColorStop(0,'rgba(0,0,0,1)');fm.addColorStop(1,'rgba(0,0,0,0)');pcx.fillStyle=fm;pcx.fillRect(0,0,W,pc.height);
  x.drawImage(pc,0,0);
  /* product bottle */
  const bxp=W*.1,byp=H*.66;
  x.save();x.shadowColor='rgba(120,60,20,.35)';x.shadowBlur=24;x.shadowOffsetY=10;
  const bg=x.createLinearGradient(bxp,0,bxp+W*.17,0);bg.addColorStop(0,'#f7d7a0');bg.addColorStop(.5,'#fff3d6');bg.addColorStop(1,'#e8b66b');
  x.fillStyle=bg;x.beginPath();x.roundRect?x.roundRect(bxp,byp+H*.05,W*.17,H*.24,16):x.rect(bxp,byp+H*.05,W*.17,H*.24);x.fill();
  x.fillStyle='#2a1a10';x.beginPath();x.roundRect?x.roundRect(bxp+W*.05,byp,W*.07,H*.07,6):x.rect(bxp+W*.05,byp,W*.07,H*.07);x.fill();x.restore();
  x.fillStyle='rgba(255,255,255,.85)';x.fillRect(bxp+W*.02,byp+H*.12,W*.13,H*.1);
  x.fillStyle='#7a3b1d';x.font='700 '+Math.round(W*.026)+'px system-ui,Arial';x.textAlign='center';x.fillText('GLOWLAB',bxp+W*.085,byp+H*.165);x.font='600 '+Math.round(W*.018)+'px system-ui,Arial';x.fillText('Radiance Serum',bxp+W*.085,byp+H*.195);
  x.textAlign='left';x.fillStyle='#4a2511';x.font='800 '+Math.round(W*.058)+'px Georgia,serif';
  x.fillText('Skin that glows',W*.33,H*.74);x.fillText('from within.',W*.33,H*.74+W*.07);
  x.font='italic 600 '+Math.round(W*.034)+'px Georgia,serif';x.fillStyle='#7a3b1d';x.fillText('“I never go without it.”',W*.33,H*.74+W*.135);
  x.fillStyle='#4a2511';x.beginPath();x.roundRect?x.roundRect(W*.33,H*.74+W*.17,W*.36,W*.075,W*.04):x.rect(W*.33,H*.74+W*.17,W*.36,W*.075);x.fill();
  x.fillStyle='#fff';x.font='700 '+Math.round(W*.032)+'px system-ui,Arial';x.fillText('30% off this week',W*.355,H*.74+W*.217);
  x.globalCompositeOperation='screen';const r=IMG.rng(3);
  for(let i=0;i<26;i++){const px=r()*W,py=r()*H*.72,rad=2+r()*6,gg=x.createRadialGradient(px,py,0,px,py,rad);gg.addColorStop(0,'rgba(255,245,210,.95)');gg.addColorStop(1,'rgba(255,245,210,0)');x.fillStyle=gg;x.beginPath();x.arc(px,py,rad,0,7);x.fill()}
  x.globalCompositeOperation='source-over';
  return c;
};

/* ---------- procedural placeholder "photos" used until real photos are supplied ---------- */
IMG.PAL={
  warm:['#fbd5b0','#e98d6b','#7a3b3b'],green:['#cfe8c4','#6aa56a','#27492f'],sea:['#c9e6f5','#4f9fc4','#18425c'],
  dusk:['#f4c3d2','#b5638b','#2d2753'],cream:['#f5ead7','#d6b98c','#6b4b2e'],mono:['#e9e9ee','#9b9ba8','#33333c'],berry:['#f2c6e0','#c2579a','#4a1c46']
};
IMG.placeholder=function(seed,pal,ratio,kind){
  const r=IMG.rng(seed*9973+17),p=IMG.PAL[pal]||IMG.PAL.warm,w=360,h=Math.round(360*(ratio||1.25));
  const id='g'+seed+Math.floor(r()*1e5),F=n=>(+n).toFixed(1);
  let b='';
  const sky='<linearGradient id="s'+id+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+p[0]+'"/><stop offset=".7" stop-color="'+p[1]+'"/><stop offset="1" stop-color="'+p[0]+'"/></linearGradient>';
  const hz=h*(.52+r()*.12);
  const ridge=(y,amp,col,op,sm)=>{let d='M0 '+h+' L0 '+F(y);const n=14;for(let i=0;i<=n;i++){const x=w*i/n,yy=y-Math.abs(Math.sin(i*1.7+r()*3))*amp*(sm?.5:1)-r()*amp*.5;d+=' L'+F(x)+' '+F(yy)}return '<path d="'+d+' L'+w+' '+h+' Z" fill="'+col+'" opacity="'+op+'"/>'};
  if(kind==='mesa'||kind==='forest'||kind==='sea'){
    b+='<rect width="'+w+'" height="'+h+'" fill="url(#s'+id+')"/><circle cx="'+F(w*(.25+r()*.5))+'" cy="'+F(hz*.55)+'" r="'+F(30+r()*22)+'" fill="#fff" opacity=".75"/><circle cx="'+F(w*.5)+'" cy="'+F(hz*.55)+'" r="120" fill="#fff" opacity=".08"/>';
    if(kind==='sea'){b+='<rect y="'+F(hz)+'" width="'+w+'" height="'+F(h-hz)+'" fill="'+p[2]+'" opacity=".85"/>';for(let i=0;i<26;i++)b+='<rect x="'+F(r()*w)+'" y="'+F(hz+r()*(h-hz))+'" width="'+F(20+r()*70)+'" height="1.6" fill="#fff" opacity="'+F(.12+r()*.25)+'"/>';b+=ridge(hz+4,10,p[2],.9,1)}
    else{b+=ridge(hz,50,p[1],.75)+ridge(hz+h*.08,40,p[2],.7)+ridge(hz+h*.2,30,p[2],.95)}
    if(kind==='forest')for(let i=0;i<46;i++){const x=r()*w,y=hz+h*.1+r()*(h*.4),t=14+r()*30;b+='<path d="M'+F(x)+' '+F(y)+' l'+F(t*.32)+' '+F(t)+' l'+F(-t*.64)+' 0 Z" fill="'+p[2]+'" opacity="'+F(.6+r()*.35)+'"/>'}
  }else if(kind==='city'){
    b+='<rect width="'+w+'" height="'+h+'" fill="url(#s'+id+')"/>';let x=-10;while(x<w){const bw=22+r()*40,bh=h*(.18+r()*.38);b+='<rect x="'+F(x)+'" y="'+F(h-bh-h*.08)+'" width="'+F(bw)+'" height="'+F(bh+h*.08)+'" fill="'+p[2]+'" opacity="'+F(.7+r()*.3)+'"/>';for(let k=0;k<bh/12;k++)for(let m=0;m<bw/12;m++)if(r()<.35)b+='<rect x="'+F(x+4+m*10)+'" y="'+F(h-bh-h*.08+4+k*12)+'" width="4" height="5" fill="#ffe9a8" opacity=".8"/>';x+=bw+r()*6}
  }else if(kind==='food'||kind==='desk'||kind==='wall'){
    b+='<rect width="'+w+'" height="'+h+'" fill="'+p[0]+'"/><rect y="'+F(h*.55)+'" width="'+w+'" height="'+F(h*.45)+'" fill="'+p[1]+'" opacity=".55"/>';
    const nn=kind==='wall'?5:4;for(let i=0;i<nn;i++){const cx=w*(.15+r()*.7),cy=h*(.3+r()*.45),rr=kind==='desk'?0:38+r()*46;
      if(kind==='desk'){b+='<rect x="'+F(cx-40)+'" y="'+F(cy-24)+'" width="'+F(60+r()*60)+'" height="'+F(30+r()*40)+'" rx="6" fill="'+(r()<.5?p[2]:'#f4f4f6')+'" opacity=".92"/>'}
      else if(kind==='wall'){b+='<rect x="'+F(cx-rr)+'" y="'+F(r()*h*.5)+'" width="'+F(rr*1.2)+'" height="'+F(h*.5)+'" fill="'+(r()<.5?p[2]:p[1])+'" opacity=".7"/>'}
      else{b+='<ellipse cx="'+F(cx)+'" cy="'+F(cy)+'" rx="'+F(rr)+'" ry="'+F(rr*.85)+'" fill="'+(r()<.5?p[1]:p[2])+'" opacity=".92"/><ellipse cx="'+F(cx-rr*.25)+'" cy="'+F(cy-rr*.25)+'" rx="'+F(rr*.35)+'" ry="'+F(rr*.2)+'" fill="#fff" opacity=".3"/>'}}
  }else{
    b+='<rect width="'+w+'" height="'+h+'" fill="url(#s'+id+')"/>';for(let i=0;i<9;i++)b+='<circle cx="'+Math.round(r()*w)+'" cy="'+Math.round(r()*h)+'" r="'+Math.round(24+r()*60)+'" fill="'+(r()<.5?p[0]:p[2])+'" opacity="'+(.18+r()*.3).toFixed(2)+'"/>';
  }
  const vg='<radialGradient id="v'+id+'" cx=".5" cy=".5" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".38"/></radialGradient>';
  return '<svg viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Photo" xmlns="http://www.w3.org/2000/svg"><defs>'+sky+vg+'<filter id="n'+id+'"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="'+(seed%97)+'"/><feColorMatrix values="0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 0 0 0 .22 0"/></filter></defs>'+b+'<rect width="'+w+'" height="'+h+'" fill="url(#v'+id+')"/><rect width="'+w+'" height="'+h+'" filter="url(#n'+id+')"/></svg>';
};
