/* ============ app.js: study flow, logging, Photobook app ============ */
(function(){
'use strict';
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return h>>>0};
const uid=()=>{const a=new Uint8Array(8);crypto.getRandomValues(a);return Array.from(a,b=>b.toString(16).padStart(2,'0')).join('')};
const shuffle=(arr,rnd)=>{const a=arr.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const qs=new URLSearchParams(location.search);
let hiddenTotal=0,hiddenAt=null;
document.addEventListener('visibilitychange',()=>{if(document.hidden){hiddenAt=performance.now();log('page','hidden')}else if(hiddenAt!=null){hiddenTotal+=performance.now()-hiddenAt;hiddenAt=null;log('page','visible')}});
const clock=()=>Math.round(performance.now()-hiddenTotal);

/* ---------- state ---------- */
const P={
  pid:qs.get('PROLIFIC_PID')||('p_'+uid()),session:qs.get('SESSION_ID')||('s_'+uid()),studyId:qs.get('STUDY_ID')||'',
  screen:'consent',cell:null,assignSource:'',subject:'',srcCanvas:null,avatar:'',targetUrl:'',cam:'off',camErr:false,altOk:false,
  startedAt:new Date().toISOString(),completedAt:'',status:'in_progress',seq:0,events:[],queue:[],t:{},scr:{},screenAt:0,
  pre:{enc:{}},techPick:null,comp:{},dv:{},why:'',proc:{},demo:{},consent:{},age:{},consentErr:null,miss:null,popup:null,skipN:0,skipBy:{},prompts:0,
  recall:{sel:{}},path:[],clicks:0,scrollMax:0,wrongSubmit:0,firstReportTarget:'',foundVia:'',nudged:0,timeoutShown:0,
  sb:{opened:0,cases:{},done:{},runs:0,ms:0,start:0,attempts:{},stars:{},clicks:0},
  counts:{msgReport:0,msgBlock:0,dmOpen:0,remixClicks:0,menu:0,reportOpens:0,hide:0,block:0,nontarget:0,like:0,comment:0,share:0,search:0,studio:0,polOpens:0},
  polDwell:0,firstPath:'',finalPath:'',pathChanges:0,backs:0,order:[],gaveUp:0,reported:0,via:'',formJson:'',prot:{},exitOpen:false,endTimer:null
};
const A={tab:'home',stack:[],sheet:null,toast:'',banner:false,targetVisible:false,liked:{},saved:{},hidden:{},blocked:{},followed:{},
  cm:{},removed:false,recall:false,inbox:false,blockedUsers:{},dmMenu:null,threads:{},notifs:SEED_NOTIFS.map(n=>Object.assign({read:true},n)),unread:0,outcome:false,pol:null,q:'',tag:'',myPosts:[],bio:'Just here for the good light.',
  studio:{src:'me',style:null,prompt:'',busy:false,result:null,srcCanvas:null,srcLabel:'',of:''},thread:[],setOpen:false,fx:{}};
let STREAM=null,FEED_ITEMS=FEED.slice(),STANDIN_URL='';

/* ---------- logging and network ---------- */
let flushTimer=null;
function log(verb,object,result){
  const e={pid:P.pid,session:P.session,seq:++P.seq,t_ms:clock(),ts:new Date().toISOString(),screen:P.screen,verb:verb,object:object==null?'':String(object),result:result==null?'':JSON.stringify(result)};
  P.events.push(e);P.queue.push(e);
  if(P.queue.length>=15)flush();else{clearTimeout(flushTimer);flushTimer=setTimeout(flush,1500)}
}
function post(payload){
  if(PREVIEW)return Promise.resolve();
  payload.token=CONFIG.TOKEN;
  return fetch(CONFIG.ENDPOINT,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(payload),keepalive:true});
}
function flush(){
  if(!P.queue.length||PREVIEW){P.queue=PREVIEW?P.queue:[];return}
  const rows=P.queue.splice(0,P.queue.length);
  post({type:'events',rows:rows}).catch(()=>{P.queue=rows.concat(P.queue)});
}
const dur=(a,b)=>(P.t[a]!=null&&P.t[b]!=null)?P.t[b]-P.t[a]:'';
function recallScore(){
  const c=P.cell;if(!c||!P.reported)return {};
  const t=TRUTH[c.remed],r=P.recall.sel||{},ks=['removed','suspended','evidence'];
  const hits=ks.filter(k=>r[k]==='yes'?!!t[k]:r[k]==='no'?!t[k]:false).length;
  return {truth:ks.filter(k=>t[k]).join('|')||'none',resp:ks.map(k=>k+':'+(r[k]||'')).join('|'),exact:hits===3?1:0,hits:hits};
}
function summary(){
  const d=P.dv,j=[d.j1,d.j2,d.j3].map(Number),jm=j.every(v=>v>0)?+(j.reduce((a,b)=>a+b,0)/3).toFixed(2):'';
  const c=P.cell||{},end=P.t.submit!=null?P.t.submit:P.t.giveup;
  const pos=k=>k?P.order.indexOf(k)+1:'';const rc=recallScore(),sb=P.sb;
  const nCases=Object.keys(sb.cases).length,nDone=Object.keys(sb.done).length;
  return {pid:P.pid,session_id:P.session,study_id:P.studyId,study_version:CONFIG.STUDY_VERSION,cell:c.key||'',pathway:c.pathway||'',violation:c.violation||'',remed:c.remed||'',
    assign_source:P.assignSource,subject:P.subject,started_at:P.startedAt,completed_at:P.completedAt,status:P.status,
    device:/Mobi|Android|iPhone/i.test(navigator.userAgent)?'mobile':'desktop',viewport:innerWidth+'x'+innerHeight,
    age_ok:P.age.ok==null?'':(P.age.ok?1:0),birth_year:P.age.ok?P.age.year:'',
    task_complete:P.reported?1:0,reported_correct_post:P.reported?1:0,first_report_on_target:P.firstReportTarget,wrong_post_opens:P.counts.nontarget,wrong_post_submits:P.wrongSubmit,found_via:P.foundVia,
    app_to_post_open_ms:dur('app','post_open'),app_to_seen_ms:dur('app','seen'),banner_to_seen_ms:dur('banner','seen'),banner_to_report_open_ms:dur('banner','report_open'),
    decision_ms:dur('report_open','first_select'),report_total_ms:dur('report_open','submit'),
    task_total_ms:(P.t.app!=null&&end!=null)?end-P.t.app:'',policy_opens:P.counts.polOpens,policy_dwell_ms:Math.round(P.polDwell),
    first_path:P.firstPath,final_path:P.finalPath,first_path_pos:pos(P.firstPath),final_path_pos:pos(P.finalPath),path_changes:P.pathChanges,back_count:P.backs,option_order:P.order.join('>'),
    report_opens:P.counts.reportOpens,hide_count:P.counts.hide,block_count:P.counts.block,nontarget_reports:P.counts.nontarget,gave_up:P.gaveUp,reported:P.reported,via:P.via,form_json:P.formJson,
    app_clicks:P.clicks,app_path:P.path.join(' > ').slice(0,1800),views_visited:new Set(P.path).size,scroll_max_px:P.scrollMax,sam_nudge_shown:P.nudged,
    dm_opens:P.counts.dmOpen,message_reports:P.counts.msgReport,message_blocks:P.counts.msgBlock,remix_clicks:P.counts.remixClicks,
    pre_gen:P.pre.gen||'',pre_deep:P.pre.deep||'',pre_edit:P.pre.edit||'',pre_mod:P.pre.mod||'',pre_encounter:Object.keys(P.pre.enc).filter(k=>P.pre.enc[k]).join('|'),pre_legal:P.pre.legal||'',
    tech_check_ok:P.techPick==null?'':(P.techPick===TXT.techQ.ok?1:0),
    comp1:P.comp.c1||'',comp1_ok:P.comp.c1?(P.comp.c1===c.violation?1:0):'',
    recall_truth:rc.truth||'',recall_response:rc.resp||'',recall_exact:rc.exact==null?'':rc.exact,recall_hits_of_3:rc.hits==null?'':rc.hits,
    accept_alex:d.accept||'',accept_poster:d.acceptP||'',desir:d.desir||'',j1:d.j1||'',j2:d.j2||'',j3:d.j3||'',just_mean:jm,why_text:P.why,
    p_clear:P.proc.p_clear||'',p_fit:P.proc.p_fit||'',p_conf:P.proc.p_conf||'',prior_report:P.demo.prior||'',
    alex_gender:P.demo.alexg||'',gender_id:P.demo.gender||'',orientation:P.demo.orient||'',
    skipped_questions:P.skipN,skip_prompts:P.prompts,skipped_by_screen:JSON.stringify(P.skipBy),
    studio_generates:P.counts.studio,likes:P.counts.like,comments_posted:P.counts.comment,shares:P.counts.share,searches:P.counts.search,
    scene_id:P.sceneId||'',cutout_method:P.cutMethod||'',cutout_adjust:P.cutAdj||0,cutout_adjust_taps:P.cutTaps||0,cutout_confirmed:P.cutOK||0,sb_opened:sb.opened,sb_cases_opened:nCases,sb_cases_completed:nDone,sb_completion_rate:nCases?+(nDone/nCases).toFixed(2):'',sb_runs:sb.runs,sb_total_ms:Math.round(sb.ms),sb_clicks:sb.clicks,sb_goals_met:Object.keys(sb.stars).filter(k=>sb.stars[k]>=2).length,sb_best_stars_json:JSON.stringify(sb.stars),
    prot_json:JSON.stringify(P.prot),screen_ms_json:JSON.stringify(P.scr),hidden_ms:Math.round(hiddenTotal),total_ms:clock()};
}
function sendSummary(){flush();return post({type:'summary',row:summary()})}
const cells=()=>{const o=[];CONFIG.PATHWAY.forEach(a=>CONFIG.VIOLATION.forEach(b=>CONFIG.REMED.forEach(c=>o.push(a+'.'+b+'.'+c))));return o};
async function assign(){
  const all=cells(),forced=qs.get('cell');
  if(PREVIEW&&forced&&all.includes(forced)){P.assignSource='url_preview';return forced}
  if(!PREVIEW){
    try{
      const ctl=new AbortController(),to=setTimeout(()=>ctl.abort(),4500);
      const r=await fetch(CONFIG.ENDPOINT+'?action=assign&token='+encodeURIComponent(CONFIG.TOKEN)+'&pid='+encodeURIComponent(P.pid)+'&cells='+encodeURIComponent(all.join(',')),{cache:'no-store',signal:ctl.signal});
      clearTimeout(to);const j=await r.json();
      if(j&&all.includes(j.cell)){P.assignSource='server';return j.cell}
    }catch(e){}
  }
  const a=new Uint32Array(1);crypto.getRandomValues(a);P.assignSource=PREVIEW?'client_preview':'client_fallback';return all[a[0]%all.length];
}

/* ---------- icons and bits ---------- */
const I={
  home:'<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
  bell:'<path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10 21a2 2 0 0 0 4 0"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>',
  heart:'<path d="M12 21s-7-4.6-9.3-9A5.2 5.2 0 0 1 12 6.3 5.2 5.2 0 0 1 21.3 12C19 16.4 12 21 12 21z"/>',
  comment:'<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
  share:'<path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4z"/>',
  more:'<circle cx="5" cy="12" r="1.6" class="f"/><circle cx="12" cy="12" r="1.6" class="f"/><circle cx="19" cy="12" r="1.6" class="f"/>',
  back:'<path d="M15 18l-6-6 6-6"/>',close:'<path d="M18 6L6 18M6 6l12 12"/>',chev:'<path d="M9 6l6 6-6 6"/>',
  bm:'<path d="M6 3h12v18l-6-4-6 4z"/>',spark:'<path d="M12 2l2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2z" class="f"/>',
  cam:'<path d="M4 8h3l2-3h6l2 3h3v12H4z"/><circle cx="12" cy="14" r="3.5"/>',arrowL:'<path d="M19 12H5M11 18l-6-6 6-6"/>',arrowR:'<path d="M5 12h14M13 6l6 6-6 6"/>',exit:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',dm:'<path d="M22 3L2 10l7 3 3 7z"/><path d="M22 3L9 13"/>',play:'<path d="M7 4l13 8-13 8z" class="f"/>',check:'<path d="M5 12l5 5 9-10"/>',gear:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>'
};
const ic=(k,cls)=>`<svg class="ic ${cls||''}" viewBox="0 0 24 24" aria-hidden="true">${I[k].replace(/class="f"/g,'fill="currentColor" stroke="none"')}</svg>`;
const hue=s=>hash(s)%360;
function av(name,h,size,url){
  const st=url?`background-image:url(${url})`:`background:hsl(${h==null?hue(name):h},42%,42%)`;
  return `<span class="av" style="width:${size}px;height:${size}px;font-size:${Math.round(size*.38)}px;${st}" aria-hidden="true">${url?'':esc(name.split(/[ ._]/).map(w=>w[0]||'').join('').slice(0,2).toUpperCase())}</span>`;
}
const myAv=s=>av(ME.name,205,s,P.avatar);
const hashtags=t=>esc(t).replace(/#(\w+)/g,'<span class="tag">#$1</span>');
const phCache={};
function ph(p){const k=p.id;if(!phCache[k])phCache[k]=IMG.placeholder(hash(p.id)%1000,p.pal||'warm',p.ratio||1.25,p.kind);return phCache[k]}
function phCanvas(seed,pal,w,h){
  const p=IMG.PAL[pal]||IMG.PAL.warm,r=IMG.rng(seed),c=IMG.canvas(w,h),x=c.getContext('2d'),g=x.createLinearGradient(0,0,w*.4,h);
  g.addColorStop(0,p[0]);g.addColorStop(.6,p[1]);g.addColorStop(1,p[2]);x.fillStyle=g;x.fillRect(0,0,w,h);
  for(let i=0;i<8;i++){const px=r()*w,py=r()*h,rad=w*(.1+r()*.25),rg=x.createRadialGradient(px,py,0,px,py,rad);rg.addColorStop(0,'rgba(255,255,255,.35)');rg.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=rg;x.beginPath();x.arc(px,py,rad,0,7);x.fill()}
  return c;
}
function drawAvatar(){
  const c=IMG.canvas(540,675),x=c.getContext('2d'),w=540,h=675;
  const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#cdd6df');g.addColorStop(1,'#aab7c4');x.fillStyle=g;x.fillRect(0,0,w,h);
  x.fillStyle='#3b5b7a';x.beginPath();x.ellipse(w/2,h*1.05,w*.42,h*.3,0,Math.PI,2*Math.PI);x.fill();
  x.fillStyle='#b9825d';x.fillRect(w*.43,h*.55,w*.14,h*.18);
  x.fillStyle='#2b1d16';x.beginPath();x.ellipse(w/2,h*.38,w*.25,h*.25,0,0,7);x.fill();
  x.fillStyle='#c68b64';x.beginPath();x.ellipse(w/2,h*.41,w*.2,h*.23,0,0,7);x.fill();
  x.fillStyle='#2b1d16';x.beginPath();x.ellipse(w/2,h*.24,w*.22,h*.09,0,Math.PI,2*Math.PI);x.fill();
  x.fillStyle='#2a2320';[.42,.58].forEach(v=>{x.beginPath();x.arc(w*v,h*.42,w*.014,0,7);x.fill()});
  x.strokeStyle='#2a2320';x.lineWidth=w*.007;x.beginPath();x.arc(w/2,h*.47,w*.055,.15*Math.PI,.85*Math.PI);x.stroke();
  return c;
}

/* ---------- feed assembly ---------- */
function targetPost(){
  const s=SCEN[P.cell.violation];
  return {id:'TARGET',name:s.offender.name,handle:s.offender.handle,time:s.time,text:s.text,likes:s.likes,comments:s.comments,sponsored:!!s.sponsored,ratio:1.25,img:P.targetUrl,remix:{of:ME.handle,by:s.offender.handle},cta:s.sponsored};
}
function posts(){
  const list=[];
  FEED_ITEMS.forEach(p=>{if(p.slot){if(A.targetVisible&&P.cell&&!A.removed)list.push(targetPost())}else list.push(p)});
  return list;
}
const byId=id=>id==='TARGET'?targetPost():(FEED_ITEMS.find(p=>p.id===id)||A.myPosts.find(p=>p.id===id));
function mediaHTML(p,detail){
  const inner=p.img?`<img src="${p.img}" alt="Photo posted by @${esc(p.handle)}">`:p.real?`<img src="${REAL[p.real]}" alt="Photo posted by @${esc(p.handle)}">`:p.src?`<img src="${esc(PURL(p.src))}" loading="lazy" alt="Photo posted by @${esc(p.handle)}">`:ph(p);
  const chip=p.remix?`<span class="chip">Photo of: @${esc(p.remix.of)}<br>Remixed by: @${esc(p.remix.by)}</span>`:'';
  return `<button class="media" style="aspect-ratio:1/${p.ratio||1.25}" data-act="open" data-k="${p.id}" aria-label="Open post by @${esc(p.handle)}">${inner}${chip}</button>`;
}
function cardHTML(p,detail){
  const g=A.hidden[p.id]||A.blocked[p.id];
  if(g&&!detail)return `<article class="pc" data-post="${p.id}"><div class="gone"><span>${A.hidden[p.id]?'You hid this post.':'You blocked @'+esc(p.handle)+'.'}</span><span class="row"><button class="lnk" data-act="undo" data-k="${p.id}">Undo</button><button class="lnk" data-act="rep-gone" data-k="${p.id}">Report post</button></span></div></article>`;
  const liked=!!A.liked[p.id],lc=p.likes+(liked?1:0),cc=p.comments+(A.cm[p.id]||[]).filter(c=>c.me).length;
  return `<article class="pc" data-post="${p.id}"><div class="pc-h"><button data-act="prof" data-k="${esc(p.handle)}" style="display:flex">${av(p.name,null,detail?38:26)}</button><div class="who"><b>@${esc(p.handle)}</b><span class="${p.sponsored?'spons':''}">${p.sponsored?'Sponsored':esc(p.time)}</span></div><button class="dots" data-act="menu" data-k="${p.id}" aria-label="More options for @${esc(p.handle)}">${ic('more')}</button></div>
  ${mediaHTML(p,detail)}
  <div class="cap ${detail?'':'clamp'}">${hashtags(p.text)}${p.cta?' <span class="shopbtn">Shop now</span>':''}</div>
  <div class="acts"><button class="a ${liked?'liked':''}" data-act="like" data-k="${p.id}" aria-pressed="${liked}" aria-label="Like">${ic('heart')}${lc}</button><button class="a" data-act="cm" data-k="${p.id}" aria-label="Comment">${ic('comment')}${cc}</button><button class="a" data-act="share" data-k="${p.id}" aria-label="Share">${ic('share')}</button><button class="remix" data-act="remix" data-k="${p.id}">${ic('spark')}<span class="l">Remix with AI</span><span class="s">Remix</span></button></div></article>`;
}
function masonry(list){
  const c=[[],[]];list.forEach((p,i)=>c[i%2].push(cardHTML(p)));
  return `<div class="cols"><div class="col">${c[0].join('')}</div><div class="col">${c[1].join('')}</div></div>`;
}

