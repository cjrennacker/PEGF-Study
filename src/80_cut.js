/* ============ 80_cut.js: on-device person cutout and scene composite ============
   The participant's photo never leaves the device. A small segmentation model (files in vendor/selfie/,
   served from the study's own folder, Apache 2.0 license) separates the person from their own
   background. The cutout is then placed into a pre-made scene as if taken at that venue. If the model,
   the scenes or the scene list are missing, the build falls back to the procedural look in stimulus.js. */
let SCENES={A2:[],A3:[]},SEG=null;
const loadImg=u=>new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=u});
const loadScript=u=>new Promise((res,rej)=>{const s=document.createElement('script');s.src=u;s.onload=res;s.onerror=rej;document.head.appendChild(s)});
const withTimeout=(p,ms)=>Promise.race([p,new Promise((_,rej)=>setTimeout(()=>rej(new Error('timeout')),ms))]);

const VURL=n=>(window.PB_EMBED&&window.PB_EMBED['vendor/selfie/'+n])||'vendor/selfie/'+n;
async function getSeg(){
  if(SEG!==null)return SEG;
  try{
    await withTimeout(loadScript(VURL('selfie_segmentation.js')),8000);
    const s=new SelfieSegmentation({locateFile:f=>VURL((window.SEGMAP||{})[f]||f)});
    s.setOptions({modelSelection:0,selfieMode:false});
    await withTimeout(s.initialize(),12000);
    SEG=s;
  }catch(e){SEG=false}
  return SEG;
}
/* returns a Float32Array mask (0..1) at the canvas size, or null if the model is unavailable */
async function segmentMask(canvas){
  const s=await getSeg();if(!s)return null;
  return new Promise(res=>{
    let done=false;const fin=v=>{if(!done){done=true;res(v)}};
    s.onResults(r=>{
      try{
        const m=IMG.canvas(canvas.width,canvas.height),x=m.getContext('2d');x.drawImage(r.segmentationMask,0,0,m.width,m.height);
        const d=x.getImageData(0,0,m.width,m.height).data,f=new Float32Array(m.width*m.height);
        for(let i=0;i<f.length;i++)f[i]=d[i*4]/255;
        fin(f);
      }catch(e){fin(null)}
    });
    withTimeout(s.send({image:canvas}),8000).catch(()=>fin(null));
    setTimeout(()=>fin(null),9000);
  });
}
/* head-and-shoulders oval used when the model cannot run */
function ovalMask(w,h){
  const c=IMG.canvas(w,h),x=c.getContext('2d');x.fillStyle='#fff';
  x.beginPath();x.ellipse(w*.5,h*.4,w*.25,h*.25,0,0,7);x.fill();
  x.beginPath();x.ellipse(w*.5,h*1.02,w*.5,h*.4,0,0,7);x.fill();
  const d=IMG.blur(IMG.get(c),w,h,9,2),f=new Float32Array(w*h);
  for(let i=0;i<f.length;i++)f[i]=d[i*4]/255;return f;
}
const smooth01=(a,b,v)=>{const t=IMG.clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
/* box mean with edge clamping, O(n) */
function boxMean(a,w,h,r){
  const t=new Float32Array(w*h),o=new Float32Array(w*h),d=2*r+1;
  for(let y=0;y<h;y++){let s=0;const b=y*w;for(let k=-r;k<=r;k++)s+=a[b+Math.min(w-1,Math.max(0,k))];
    for(let x=0;x<w;x++){t[b+x]=s/d;s+=a[b+Math.min(w-1,x+r+1)]-a[b+Math.max(0,x-r)]}}
  for(let x=0;x<w;x++){let s=0;for(let k=-r;k<=r;k++)s+=t[Math.min(h-1,Math.max(0,k))*w+x];
    for(let y=0;y<h;y++){o[y*w+x]=s/d;s+=t[Math.min(h-1,y+r+1)*w+x]-t[Math.max(0,y-r)*w+x]}}
  return o;
}
/* guided filter (He et al.): snaps the soft mask to real edges in the photo, such as hair and shoulders */
function guidedMask(guide,p,w,h,r,eps){
  const n=w*h,mI=boxMean(guide,w,h,r),mP=boxMean(p,w,h,r),ip=new Float32Array(n),ii=new Float32Array(n);
  for(let i=0;i<n;i++){ip[i]=guide[i]*p[i];ii[i]=guide[i]*guide[i]}
  const mIP=boxMean(ip,w,h,r),mII=boxMean(ii,w,h,r),A=new Float32Array(n),B=new Float32Array(n);
  for(let i=0;i<n;i++){const v=mII[i]-mI[i]*mI[i],cv=mIP[i]-mI[i]*mP[i];A[i]=cv/(v+eps);B[i]=mP[i]-A[i]*mI[i]}
  const mA=boxMean(A,w,h,r),mB=boxMean(B,w,h,r),q=new Float32Array(n);
  for(let i=0;i<n;i++)q[i]=IMG.clamp(mA[i]*guide[i]+mB[i],0,1);
  return q;
}
/* Cutout from a mask. adj runs from -3 (looser, keeps more edge) to +3 (tighter, trims more edge). */
function makeCutout(src,mask,adj){
  const w=src.width,h=src.height,c=IMG.canvas(w,h),x=c.getContext('2d');x.drawImage(src,0,0);
  const id=x.getImageData(0,0,w,h),d=id.data;
  const gd=new Float32Array(w*h);for(let i=0;i<w*h;i++)gd[i]=(.299*d[i*4]+.587*d[i*4+1]+.114*d[i*4+2])/255;
  const gm=guidedMask(gd,mask,w,h,7,.0012);
  const g=new Uint8ClampedArray(w*h*4);for(let i=0;i<w*h;i++){const v=(gm[i]*.75+mask[i]*.25)*255;g[i*4]=g[i*4+1]=g[i*4+2]=v;g[i*4+3]=255}
  const b=IMG.blur(g,w,h,2,2),a=new Float32Array(w*h),lo=IMG.clamp(.66+.06*(adj||0),.25,.9);
  for(let i=0;i<w*h;i++)a[i]=smooth01(lo,lo+.22,b[i*4]/255);
  /* edge decontamination: colors on the soft edge come from the solid interior, so the old background cannot bleed in */
  const pm=new Uint8ClampedArray(w*h*4),wt=new Uint8ClampedArray(w*h*4);
  for(let i=0;i<w*h;i++){const k=a[i]>.97?1:0;pm[i*4]=d[i*4]*k;pm[i*4+1]=d[i*4+1]*k;pm[i*4+2]=d[i*4+2]*k;pm[i*4+3]=255;const q=k*255;wt[i*4]=wt[i*4+1]=wt[i*4+2]=q;wt[i*4+3]=255}
  const pb=IMG.blur(pm,w,h,5,2),wb=IMG.blur(wt,w,h,5,2);
  for(let i=0;i<w*h;i++){
    if(a[i]<.97){const ww=wb[i*4]/255;if(ww>.04){d[i*4]=IMG.clamp(pb[i*4]/ww,0,255);d[i*4+1]=IMG.clamp(pb[i*4+1]/ww,0,255);d[i*4+2]=IMG.clamp(pb[i*4+2]/ww,0,255)}}
    d[i*4+3]=Math.round(255*a[i]);
  }
  x.putImageData(id,0,0);return c;
}
/* Two passes (the photo and its mirror image) averaged, which steadies the model on hair and shoulders. */
async function prepMask(){
  const src=P.srcCanvas;if(!src)return null;
  let m1=null;try{m1=await segmentMask(src)}catch(e){}
  if(!m1)return null;
  try{
    const w=src.width,h=src.height,mc=IMG.canvas(w,h),x=mc.getContext('2d');x.translate(w,0);x.scale(-1,1);x.drawImage(src,0,0);
    const m2=await segmentMask(mc);
    if(m2){for(let y=0;y<h;y++)for(let xx=0;xx<w;xx++){const i=y*w+xx;m1[i]=(m1[i]+m2[y*w+(w-1-xx)])/2}}
  }catch(e){}
  return m1;
}
async function prepCut(){
  if(!P.srcCanvas)return null;
  if(!P.mask){P.mask=await prepMask();P.cutMethod=P.mask?'model':'oval'}
  const m=P.mask||ovalMask(P.srcCanvas.width,P.srcCanvas.height);
  P.cutCanvas=makeCutout(P.srcCanvas,m,P.cutAdj||0);return P.cutCanvas;
}
/* read the scene's light: which side is brighter along the horizon band, and its tint */
function sceneLight(bg){
  const w=bg.width,h=bg.height,d=IMG.get(bg);let L=0,R=0,nL=0,nR=0,hr=0,hg=0,hb=0,hn=0,lr=0,lg=0,lb=0,ln=0;
  for(let y=Math.floor(h*.15);y<h*.6;y+=3)for(let x=0;x<w;x+=3){
    const i=(y*w+x)*4,l=lum(d,i);
    if(x<w/2){L+=l;nL++}else{R+=l;nR++}
    if(l>150){hr+=d[i];hg+=d[i+1];hb+=d[i+2];hn++}
  }
  for(let y=Math.floor(h*.55);y<h;y+=4)for(let x=0;x<w;x+=4){const i=(y*w+x)*4;lr+=d[i];lg+=d[i+1];lb+=d[i+2];ln++}
  const mL=L/nL,mR=R/nR,m=(mL+mR)/2||1;
  return {dir:Math.sign(mR-mL),str:IMG.clamp(Math.abs(mR-mL)/m*2.2,.15,1),
    hi:hn>30?[hr/hn,hg/hn,hb/hn]:[255,214,160],amb:[lr/ln,lg/ln,lb/ln],lum:(.299*lr+.587*lg+.114*lb)/ln};
}
/* the composite. Person is bottom-aligned like a selfie taken in front of the venue. */
IMG.selfieAt=function(scene,cut,o){
  const W=IMG.W,H=IMG.H,r=IMG.rng(o.seed||5),c=IMG.canvas(W,H),x=c.getContext('2d');
  const bg=IMG.cover(scene,W,H,.55);
  /* mild depth of field, like portrait mode */
  IMG.put(bg,IMG.blur(IMG.get(bg),W,H,2,2));
  const lt=sceneLight(bg);
  /* adjust the cutout toward the scene: color, brightness, side light, rim */
  const cw=cut.width,ch=cut.height,cd=cut.getContext('2d').getImageData(0,0,cw,ch),p=cd.data;
  let sr=0,sg=0,sb=0,n=0;for(let i=0;i<p.length;i+=4)if(p[i+3]>200){sr+=p[i];sg+=p[i+1];sb+=p[i+2];n++}
  n=n||1;sr/=n;sg/=n;sb/=n;const lp=.299*sr+.587*sg+.114*sb||1;
  const lt2=IMG.clamp(.5*lp+.5*lt.lum*1.5,55,190),gain=lt2/lp;
  const cr=IMG.clamp(1+.45*(lt.amb[0]/(lt.amb[1]||1)-sr/(sg||1)),.88,1.14),cb=IMG.clamp(1+.45*(lt.amb[2]/(lt.amb[1]||1)-sb/(sg||1)),.88,1.14);
  const al=new Float32Array(cw*ch);for(let i=0;i<al.length;i++)al[i]=p[i*4+3]/255;
  const dd=Math.max(4,Math.round(cw*.011)),dir=lt.dir||1;
  for(let y=0;y<ch;y++)for(let xx=0;xx<cw;xx++){
    const k=y*cw+xx,i=k*4;if(al[k]<.01)continue;
    const side=1+.2*lt.str*dir*((xx/cw)-.5)*2;
    let R=p[i]*gain*cr*side,G=p[i+1]*gain*side,B=p[i+2]*gain*cb*side;
    const nx=xx+dir*dd,nb=nx>=0&&nx<cw?al[y*cw+nx]:0,rim=al[k]*(1-nb)*.16*lt.str;
    R+=lt.hi[0]*rim;G+=lt.hi[1]*rim;B+=lt.hi[2]*rim;
    p[i]=R;p[i+1]=G;p[i+2]=B;
  }
  const adj=IMG.canvas(cw,ch);adj.getContext('2d').putImageData(cd,0,0);
  /* placement */
  const s=o.ad?.68:.84,pw=W*s,ph=H*s,ox=(r()-.5)*W*(o.ad?.06:.14)+(o.ad?W*.07:0);
  x.drawImage(bg,0,0);
  x.drawImage(adj,(W-pw)/2+ox,H-ph,pw,ph);
  /* shared finish: one grain, one vignette, one tone so both layers read as a single capture */
  let d=IMG.get(c);const nz=IMG.rng((o.seed||5)+99);
  for(let i=0;i<d.length;i+=4){const g=(nz()+nz()+nz()-1.5)*9;d[i]+=g;d[i+1]+=g;d[i+2]+=g}
  d=IMG.vignette(d,W,H,.18);IMG.put(c,d);
  if(o.ad)IMG.adCopy(c);
  return c;
};
/* ad copy over a soft scrim at the top. Brand is fictional. */
IMG.adCopy=function(c){
  const W=c.width,H=c.height,x=c.getContext('2d');
  const g=x.createLinearGradient(0,0,0,H*.34);g.addColorStop(0,'rgba(255,248,236,.9)');g.addColorStop(.7,'rgba(255,248,236,.55)');g.addColorStop(1,'rgba(255,248,236,0)');
  x.fillStyle=g;x.fillRect(0,0,W,H*.34);
  x.textAlign='left';x.fillStyle='#7a3b1d';x.font='700 '+Math.round(W*.03)+'px system-ui,Arial';x.fillText('GLOWLAB  ·  Radiance Serum',W*.06,H*.062);
  x.fillStyle='#4a2511';x.font='800 '+Math.round(W*.058)+'px Georgia,serif';
  x.fillText('Skin that glows',W*.06,H*.125);x.fillText('from within.',W*.06,H*.125+W*.068);
  x.beginPath();const px=W*.06,py=H*.125+W*.068+W*.03,pw=W*.4,ph=W*.075;
  x.roundRect?x.roundRect(px,py,pw,ph,ph/2):x.rect(px,py,pw,ph);x.fill();
  x.fillStyle='#fff';x.font='700 '+Math.round(W*.033)+'px system-ui,Arial';x.fillText('30% off this week',px+W*.035,py+ph*.66);
};
/* builds the target image for this participant. Always resolves to a canvas. */
async function buildTarget(violation,seed){
  const list=SCENES[violation]||[];
  if(list.length&&P.srcCanvas){
    try{
      const file=list[hash(P.pid+'scene')%list.length];
      const scene=await loadImg(PURL('scenes/'+file));
      const cut=await (P.cutP||prepCut());
      if(cut){P.sceneId=file.replace(/\.[a-z]+$/i,'');return IMG.selfieAt(scene,cut,{seed:seed,ad:violation==='A3'})}
    }catch(e){}
  }
  P.sceneId='procedural';P.cutMethod=P.cutMethod||'none';
  return violation==='A2'?IMG.sceneA2(P.srcCanvas,seed):IMG.adA3(P.srcCanvas);
}

/* preview of the cutout over a gray checkerboard so edges are easy to judge */
function cutPreview(cut){
  const W=270,H=338,c=IMG.canvas(W,H),x=c.getContext('2d');
  for(let yy=0;yy<H;yy+=14)for(let xx=0;xx<W;xx+=14){x.fillStyle=((xx+yy)/14)%2?'#d9d9de':'#f0f0f3';x.fillRect(xx,yy,14,14)}
  x.drawImage(cut,0,0,W,H);return c.toDataURL('image/jpeg',.85);
}
async function runCut(again){
  const t0=performance.now();
  if(!again){await prepCut()}else{P.cutCanvas=makeCutout(P.srcCanvas,P.mask||ovalMask(P.srcCanvas.width,P.srcCanvas.height),P.cutAdj||0)}
  const wait=again?250:1400-(performance.now()-t0);if(wait>0)await new Promise(r=>setTimeout(r,wait));
  P.cutPrev=cutPreview(P.cutCanvas);P.cutBusy=false;if(P.screen==='cut')render();
}
