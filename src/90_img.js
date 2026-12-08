/* ---------- images ---------- */
function stopCam(){if(STREAM){STREAM.getTracks().forEach(t=>t.stop());STREAM=null}}
function clearImages(){stopCam();P.srcCanvas=null;P.cutP=null;P.mask=null;P.cutCanvas=null;P.cutPrev='';P.targetUrl='';P.avatar='';Object.keys(thumbCache).forEach(k=>delete thumbCache[k])}
function standinCanvas(){
  return new Promise(res=>{
    if(!STANDIN_URL)return res(drawAvatar());
    const img=new Image();img.onload=()=>res(IMG.cover(img,540,675,.3));img.onerror=()=>res(drawAvatar());img.src=STANDIN_URL;
  });
}
async function loadManifest(){
  const M=window.PB_MANIFEST;
  if(!M&&location.protocol==='file:')return;
  try{const sj=M?M.scenes:await (await fetch(CONFIG.PHOTO_BASE+'scenes.json',{cache:'no-store'})).json();SCENES={A2:sj.A2||[],A3:sj.A3||[]}}catch(e){}
  try{
    const j=M?M.feed:await (await fetch(CONFIG.PHOTO_BASE+'feed.json',{cache:'no-store'})).json();if(j.standin)STANDIN_URL=PURL(j.standin);
    if(Array.isArray(j.feed)&&j.feed.length){
      const items=j.feed.map((p,i)=>Object.assign({id:'m'+i,name:p.name||p.handle,time:p.time||'1h',likes:p.likes||20,comments:p.comments||2,ratio:p.ratio||1.25,pal:'warm'},p,{src:p.file}));
      items.splice(Math.min(8,items.length),0,{id:'__T',slot:true});FEED_ITEMS=items;
    }
    if(P.screen==='setup')render();
  }catch(e){}
}

window.__PB={setScreen:setScreen,P:P,A:A,summary:summary,CONFIG:CONFIG,cells:cells,cut:{loadImg:loadImg,prepCut:prepCut,scenes:()=>SCENES,selfieAt:IMG.selfieAt}};
log('screen','consent');render();loadManifest();
})();

