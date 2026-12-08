/* ---------- render ---------- */
let lastView='';
function viewKey(){
  if(P.screen!=='app')return P.screen;
  const t=A.stack[A.stack.length-1];
  let v=t?(t.t==='post'?'post:'+t.id:t.t==='profile'?'profile:'+t.h:t.t==='thread'?'thread:'+t.id:'inbox'):'tab:'+A.tab;
  if(A.sheet)v+='+'+A.sheet.t+(A.sheet.t==='report'?':'+A.sheet.id+':s'+A.sheet.step:'');
  if(A.pol)v+='+guidelines';if(A.outcome)v='outcome';if(A.recall)v='recall_check';
  return v;
}
function render(){
  const y=window.scrollY;
  const body=P.screen==='app'?appHTML():(V[P.screen]?V[P.screen]():'');
  $('#root').innerHTML=body+(P.exitOpen?exitModal():'')+(P.popup?skipModal():'')+(A.timeout&&P.screen==='app'?timeoutModal():'');
  if(P.screen==='setup'&&P.cam==='live'&&STREAM){const el=$('#cam');if(el)el.srcObject=STREAM}
  if(P.screen==='app'){
    if(A.tab==='studio'&&!A.stack.length)paintStudio();
    observeTarget();
    const k=viewKey();if(k!==lastView){lastView=k;P.path.push(k);log('view',k)}
  }
  window.scrollTo(0,y);
}
const timeoutModal=()=>`<div class="ov center top"><div class="ovi"><div class="sheet pop study" role="dialog" aria-modal="true" aria-label="Still looking"><div class="sh"><span class="ib"></span><h3>Still looking?</h3><span class="ib"></span></div><div class="sb"><p>You can keep looking, or move on to the questions.</p></div><div class="sf col"><button class="btn full" data-act="to-keep">Keep looking</button><button class="btn ghost full" data-act="to-move">Move on to the questions</button></div></div></div></div>`;
let IO=null;
function observeTarget(){
  if(IO){IO.disconnect();IO=null}
  if(P.t.seen!=null||!('IntersectionObserver' in window))return;
  const el=document.querySelector('[data-post="TARGET"] .media');if(!el)return;
  IO=new IntersectionObserver(es=>{es.forEach(e=>{if(e.isIntersecting&&P.t.seen==null){markSeen('feed');IO.disconnect()}})},{threshold:.5});IO.observe(el);
}
function markSeen(how){if(P.t.seen==null){P.t.seen=clock();log('target_seen',how);if(!P.foundVia)P.foundVia=how}}
function setScreen(s){
  const now=clock();if(P.screenAt!=null&&P.screen){P.scr[P.screen]=(P.scr[P.screen]||0)+(now-P.screenAt)}
  P.screen=s;P.screenAt=now;P.miss=null;P.popup=null;log('screen',s);render();window.scrollTo(0,0);
}
function toast(t){A.toast=t;render();clearTimeout(toast.t);toast.t=setTimeout(()=>{A.toast='';render()},1700)}

/* ---------- skip logic: always allow Next, warn about unanswered questions ---------- */
function tryNext(ctx){
  const un=unanswered(ctx);P.miss=null;
  if(un.length){P.popup={n:un.length,ctx:ctx,keys:un.map(q=>q.k)};P.prompts++;log('skip_prompt',ctx,{n:un.length,keys:P.popup.keys});render();return}
  proceed(ctx);
}
function proceed(ctx){
  switch(ctx){
    case 'pretest':
      if(CONFIG.SCREEN_OUT_VICTIMIZATION&&P.pre.enc.self_victim){P.status='screened_out';P.completedAt=new Date().toISOString();log('study','screened_out');P.screen='screenout';render();sendSummary();return}
      log('pretest','submitted',{enc:P.pre.enc});setScreen('overview');return;
    case 'overview':log('tech_check',String(P.techPick===TXT.techQ.ok));setScreen('setup');return;
    case 'comp':setScreen('dv');return;
    case 'dv':setScreen('why');return;
    case 'why':setScreen('manip');return;
    case 'manip':setScreen('demo');return;
    case 'demo':log('demo','submitted');setScreen('debrief');return;
    case 'recall':{
      const rc=recallScore();log('recall_answer',rc.resp||'none',{truth:rc.truth,exact:rc.exact,hits:rc.hits});
      A.recall=false;finishTask();return;
    }
  }
}
function skipAnswer(){
  const k=P.popup.keys;P.miss=k;P.popup=null;log('skip_answer',P.screen,{n:k.length});render();
  const el=document.querySelector('.q.miss');if(el)el.scrollIntoView({block:'center',behavior:'smooth'});
}
function skipGo(){
  const ctx=P.popup.ctx,n=P.popup.n;P.skipN+=n;P.skipBy[ctx]=n;log('skip_continue',ctx,{n:n,keys:P.popup.keys});P.popup=null;P.miss=null;proceed(ctx);
}

/* ---------- app actions ---------- */
function push(v){A.stack.push(Object.assign({scroll:window.scrollY},v));render();window.scrollTo(0,0)}
function pop(){const v=A.stack.pop();render();window.scrollTo(0,v&&v.scroll||0)}
function openPost(id,from){
  if(id==='TARGET'){if(P.t.post_open==null){P.t.post_open=clock();if(!P.foundVia)P.foundVia=from||'feed'}markSeen(from||'open')}
  log('post_open',id,{from:from||''});push({t:'post',id:id});
}
function openReport(id,via){
  if(P.firstReportTarget==='')P.firstReportTarget=id==='TARGET'?1:0;
  if(id==='TARGET'){P.counts.reportOpens++;if(P.t.report_open==null){P.t.report_open=clock();P.via=via||'menu'}}
  else P.counts.nontarget++;
  A.sheet={t:'report',id:id,step:0,sel:null,form:{}};log('report_open',id,{via:via||'menu'});render();
}
function endPolicy(){if(A.pol){const d=clock()-A.pol.at;P.polDwell+=d;log('policy_close',A.pol.from,{dwell_ms:d});A.pol=null}}
async function startTask(){
  if(P.building)return;P.building=true;
  const c=P.cell,rnd=IMG.rng(hash(P.pid+P.session));
  const base=shuffle(MENU[c.pathway].filter(k=>k!=='like'),rnd);
  if(c.pathway==='direct'){const at=CONFIG.DIRECT_POSITION==='first'?0:Math.floor(rnd()*(base.length+1));base.splice(at,0,'like')}
  P.order=base.concat(['other']);
  const seed=hash(P.pid)%9973;
  P.targetUrl=(await buildTarget(c.violation,seed)).toDataURL('image/jpeg',.88);P.building=false;
  P.avatar=IMG.cover(P.srcCanvas,120,120,.3).toDataURL('image/jpeg',.8);
  A.targetVisible=false;A.removed=false;A.recall=false;P.t.app=clock();lastView='';P.path=[];
  log('app_enter','photobook',{order:P.order,cell:c.key});
  setScreen('app');preloadRoll();
  clearTimeout(startTask.t);startTask.t=setTimeout(()=>{
    if(P.screen!=='app')return;
    A.targetVisible=true;A.banner=true;A.unread=1;A.samUnread=true;P.t.banner=clock();log('banner_shown','dm');render();
    setTimeout(()=>{if(A.banner){A.banner=false;log('banner_timeout','dm');render()}},9000);
    clearTimeout(startTask.n);startTask.n=setTimeout(()=>{
      if(P.screen==='app'&&!P.reported&&P.t.post_open==null&&!P.gaveUp){P.nudged=1;A.samUnread=true;A.unread=Math.max(1,A.unread);A.banner=true;log('nudge_shown','dm');render();setTimeout(()=>{if(A.banner){A.banner=false;render()}},9000)}
    },CONFIG.NUDGE_MS);
    clearTimeout(startTask.o);startTask.o=setTimeout(()=>{
      if(P.screen==='app'&&!P.reported&&!P.gaveUp){A.timeout=true;P.timeoutShown=1;log('timeout_prompt','app');render()}
    },CONFIG.TASK_TIMEOUT_MS);
  },CONFIG.BANNER_DELAY_MS);
}
function finishTask(){
  clearTimeout(startTask.t);clearTimeout(startTask.n);clearTimeout(startTask.o);endPolicy();
  log('task_end','photobook',{reported:P.reported,gave_up:P.gaveUp});
  A.sheet=null;A.outcome=false;A.recall=false;A.timeout=false;A.stack=[];sendSummary();setScreen('comp');
}
function giveUpTask(why){
  P.gaveUp=1;P.t.giveup=clock();P.status='task_not_completed';log('task_giveup',why,{ms:dur('app','giveup')});A.sheet=null;finishTask();
}
function readNotif(){A.notifs.forEach(n=>n.read=true);A.unread=0}
