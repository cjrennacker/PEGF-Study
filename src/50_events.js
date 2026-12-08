/* ---------- events ---------- */
A.samUnread=false;A.timeout=false;
const GEN_WORDS={oil:/oil|paint|classic/i,water:/water|soft|pastel/i,sketch:/sketch|pencil|draw|line/i,stylized:/3d|avatar|stylized|toy/i,realistic:/real|photo|lifelike/i,cartoon:/cartoon|comic|anime/i,action:/action|chase|run|jump/i,cinema:/cinema|film|movie|dramatic/i,fantasy:/fantasy|magic|dragon|dream/i};
function styleFromPrompt(s){for(const k in GEN_WORDS)if(GEN_WORDS[k].test(s))return k;return 'stylized'}
const VIDEO_STYLES={action:1,cinema:1,fantasy:1};

/* click descriptor: no input values, short labels only */
function describe(el){
  const t=el.closest('[data-act],button,a,label,input,select,textarea,summary')||el;
  const lab=(t.getAttribute&&(t.getAttribute('aria-label')||''))||(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.tagName==='SELECT'?(t.dataset.set||t.dataset.f||t.dataset.enc||t.id||t.type):(t.textContent||'').trim().replace(/\s+/g,' '));
  return {act:t.dataset&&t.dataset.act||'',k:t.dataset&&t.dataset.k||'',tag:t.tagName.toLowerCase(),label:String(lab).slice(0,24)};
}
document.addEventListener('click',e=>{
  if(P.screen!=='app'&&P.screen!=='sandbox')return;
  if(P.screen==='app')P.clicks++;else P.sb.clicks++;
  const d=describe(e.target);
  d.x=Math.round(e.clientX/innerWidth*100);d.y=Math.round(e.clientY/innerHeight*100);d.sy=Math.round(scrollY);
  log('click',d.act||d.tag,d);
},true);
let scrollTick=false;
window.addEventListener('scroll',()=>{
  if(scrollTick)return;scrollTick=true;
  requestAnimationFrame(()=>{
    scrollTick=false;const y=Math.round(scrollY);
    if(P.screen==='app'&&y>P.scrollMax){const b=Math.floor(P.scrollMax/600);P.scrollMax=y;if(Math.floor(y/600)>b)log('scroll_depth',Math.floor(y/600)*600,{view:lastView})}
  });
},{passive:true});

function enterRecall(){A.removed=!!TRUTH[P.cell.remed].removed;A.recall=true;P.recall={sel:{}};log('recall_shown',P.cell.remed);render()}

document.addEventListener('click',async e=>{
  const t=e.target.closest('[data-act]');
  if(!t){const ov=e.target.closest('[data-ov]');if(ov&&e.target===ov&&A.sheet&&!A.pol&&A.sheet.t!=='report'){A.sheet=null;render()}return}
  const a=t.dataset.act,k=t.dataset.k;
  if(typeof sbAct==='function'&&sbAct(a,k,t))return;
  switch(a){
    /* ----- study ----- */
    case 'consent':{
      const ag=ageOK();P.consentErr=null;
      if(ag.ok===false){
        P.age.ok=false;P.status='ineligible_age';P.completedAt=new Date().toISOString();log('study','ineligible_age');
        P.age.year=P.age.month=P.age.day='';clearImages();P.screen='ineligible';render();await sendSummary();return}
      const err={};if(!P.consent.agree)err.agree=1;if(ag.err)err.year=ag.err;
      if(err.agree||err.year){P.consentErr=err;P.miss=[];log('consent','incomplete',{agree:!!P.consent.agree});render();const el=document.querySelector('.err');if(el)el.scrollIntoView({block:'center'});return}
      P.age.ok=true;log('consent','given',{version:CONFIG.STUDY_VERSION});
      if(!P.cell){const key=await assign();const [pa,vi,re]=key.split('.');P.cell={pathway:pa,violation:vi,remed:re,key:key};log('assign',key,{source:P.assignSource});sendSummary()}
      setScreen('pretest');return}
    case 'nav-next':tryNext(P.screen);return;
    case 'nav-back':{const b=(P.screen==='brief'&&P.subject==='self')?'cut':BACKTO[P.screen];if(!b)return;log('nav_back',P.screen,{to:b});setScreen(b);return}
    case 'skip-answer':skipAnswer();return;
    case 'skip-go':skipGo();return;
    case 'cam-on':try{STREAM=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user'}});P.cam='live';P.camErr=false;log('photo','camera_on')}catch(err){P.camErr=true;log('photo','camera_unavailable')}render();return;
    case 'cam-off':stopCam();P.cam='off';render();return;
    case 'cam-snap':{const v=$('#cam');if(!v||!v.videoWidth)return;const c=IMG.canvas(540,675),s=Math.min(v.videoWidth/540,v.videoHeight/675),sw=540*s,sh=675*s;c.getContext('2d').drawImage(v,(v.videoWidth-sw)/2,(v.videoHeight-sh)/2,sw,sh,0,0,540,675);P.srcCanvas=c;stopCam();P.cam='ready';log('photo','captured');render();return}
    case 'cam-redo':P.srcCanvas=null;P.cam='off';render();return;
    case 'setup-go':{if(P.subject==='standin')P.srcCanvas=await standinCanvas();log('setup',P.subject,{alter_consent:P.subject==='self'?1:0});if(P.subject==='self'){P.cutAdj=0;P.mask=null;P.cutBusy=true;P.cutPrev='';setScreen('cut');runCut(false);return}P.cutP=prepCut();setScreen('brief');return}
    case 'cut-adj':{P.cutAdj=IMG.clamp((P.cutAdj||0)+(+k),-3,3);P.cutTaps=(P.cutTaps||0)+1;log('cutout','adjust',{adj:P.cutAdj});P.cutBusy=true;render();setTimeout(()=>runCut(true),40);return}
    case 'cut-ok':{if(P.cutBusy||!P.cutCanvas)return;P.cutP=Promise.resolve(P.cutCanvas);P.cutOK=1;log('cutout','confirmed',{adj:P.cutAdj,method:P.cutMethod});setScreen('brief');return}
    case 'cut-redo':{P.cam='off';P.srcCanvas=null;P.mask=null;P.cutCanvas=null;P.cutP=null;log('cutout','redo');setScreen('setup');return}
    case 'brief-go':startTask();return;
    case 'deb-go':log('image','kept_until_finish');setScreen('protect');return;
    case 'prot-go':setScreen('explore');return;
    case 'finish':{
      clearImages();if(P.sb.start){P.sb.ms+=clock()-P.sb.start;P.sb.start=0}
      P.status=P.gaveUp?'complete_gave_up':'complete';P.completedAt=new Date().toISOString();log('study','finish');
      const now=clock();P.scr[P.screen]=(P.scr[P.screen]||0)+(now-P.screenAt);P.screen='done';render();await sendSummary();return}
    case 'exit':P.exitOpen=true;log('exit_open',P.screen);render();return;
    case 'exit-no':P.exitOpen=false;log('exit_cancel',P.screen);render();return;
    case 'exit-yes':{
      P.exitOpen=false;clearImages();clearTimeout(startTask.t);clearTimeout(startTask.n);clearTimeout(startTask.o);
      if(P.sb.start){P.sb.ms+=clock()-P.sb.start;P.sb.start=0}
      P.status='withdrawn';P.completedAt=new Date().toISOString();log('study','withdraw',{from:P.screen});P.screen='exit';render();await sendSummary();return}
  }
  /* ----- inside the app ----- */
  switch(a){
    case 'studio-back':{const to=A.studioFrom&&A.studioFrom!=='studio'?A.studioFrom:'home';A.studioFrom=null;A.tab=to;A.stack=[];log('studio_back',to);render();window.scrollTo(0,0);return}
    case 'tab':if(k==='studio'&&A.tab!=='studio')A.studioFrom=A.tab;A.stack=[];A.tab=k;A.tag='';A.sheet=null;log(k+'_open','tab');render();window.scrollTo(0,0);return;
    case 'banner':A.banner=false;A.samUnread=false;A.unread=0;P.counts.dmOpen++;log('banner_tap','dm');P.t.banner_tap=clock();A.stack=[];push({t:'thread',id:'sam'});return;
    case 'inbox':A.sheet=null;log('inbox_open','header');push({t:'inbox'});return;
    case 'thread':{if(k==='sam'){A.samUnread=false;A.unread=0}P.counts.dmOpen++;log('thread_open',k);push({t:'thread',id:k});return}
    case 'pop':pop();return;
    case 'open':openPost(k,lastView);return;
    case 'prof':if(A.sheet)A.sheet=null;log('profile_open',k);push({t:'profile',h:k});return;
    case 'like':A.liked[k]=!A.liked[k];if(A.liked[k])P.counts.like++;log('like',k,{on:!!A.liked[k]});render();return;
    case 'cm':A.sheet={t:'comments',id:k};log('comments_open',k);render();return;
    case 'share':A.sheet={t:'share',id:k};P.counts.share++;log('share_open',k);render();return;
    case 'send':A.fx['sent'+k+t.dataset.p]=1;log('share_send',t.dataset.p,{to:k});render();return;
    case 'story':log('share_story',k);A.sheet=null;toast('Added to your story');return;
    case 'remix':{
      P.counts.remixClicks++;log('remix_click',k);const p=byId(k);
      A.studio={src:'remix',style:null,prompt:'',busy:false,result:null,srcCanvas:null,srcLabel:p?p.handle:'luna.k',of:p?p.handle:'luna.k'};
      if(A.tab!=='studio')A.studioFrom=A.tab;A.tab='studio';A.stack=[];A.sheet=null;render();window.scrollTo(0,0);
      if(p)postCanvas(p).then(c=>{if(A.studio.srcLabel===p.handle){A.studio.srcCanvas=c;if(A.tab==='studio')render()}});
      return}
    case 'menu':P.counts.menu++;if(P.t.menu_open==null)P.t.menu_open=clock();A.sheet={t:'menu',id:k};log('menu_open',k);render();return;
    case 'pmenu':A.sheet={t:'pmenu',id:k};log('account_menu_open',k);render();return;
    case 'm-save':A.saved[k]=!A.saved[k];log('menu_action','save',{post:k});A.sheet=null;toast(A.saved[k]?'Saved':'Removed from saved');return;
    case 'm-copy':log('menu_action','copy',{post:k});A.sheet=null;toast('Link copied');return;
    case 'm-hide':P.counts.hide++;A.hidden[k]=1;log('menu_action','hide',{post:k});A.sheet=null;A.stack=[];render();return;
    case 'm-block':P.counts.block++;A.blocked[k]=1;log('menu_action','block',{post:k});A.sheet=null;A.stack=[];render();return;
    case 'm-block-acc':{P.counts.block++;log('menu_action','block_account',{h:k});A.sheet=null;toast('Blocked @'+k);return}
    case 'undo':delete A.hidden[k];delete A.blocked[k];log('undo',k);render();return;
    case 'rep-gone':openReport(k,'after_hide_block');return;
    case 'rep-open':A.sheet=null;openReport(k,'menu');return;
    case 'rep-acc':{A.sheet=null;openReport('TARGET','account');return}

    /* ----- messages: report and block ----- */
    case 'dm-menu':A.sheet={t:'dmmenu',id:k,i:-1};log('dm_menu_open',k);render();return;
    case 'msg-menu':A.sheet={t:'dmmenu',id:k,i:+t.dataset.i};log('msg_menu_open',k,{i:+t.dataset.i});render();return;
    case 'msg-report':{
      const th=allThreads().find(x=>x.id===k)||THREADS[0];
      A.sheet={t:'msgreport',id:k,i:A.sheet&&A.sheet.i!=null?A.sheet.i:-1,handle:th.handle,sel:null,done:false};log('msg_report_open',k);render();return}
    case 'msg-reason':A.sheet.sel=k;log('msg_reason',k);render();return;
    case 'msg-submit':{const R=A.sheet;if(!R||!R.sel)return;P.counts.msgReport++;R.done=true;log('msg_report_submit',R.id,{reason:R.sel,i:R.i,handle:R.handle});render();return}
    case 'block-user':{P.counts.msgBlock++;A.blockedUsers[k]=1;log('msg_block',k);A.sheet=null;toast('Blocked @'+k);return}
    case 'unblock-user':delete A.blockedUsers[k];log('msg_unblock',k);A.sheet=null;render();return;

    /* ----- task end states ----- */
    case 'end-task':giveUpTask('not_found');return;
    case 'to-keep':A.timeout=false;log('timeout_keep','app');render();return;
    case 'to-move':A.timeout=false;giveUpTask('timeout_move');return;
    case 'recall-next':tryNext('recall');return;

    /* ----- reporting the post ----- */
    case 'rep-pick':{const R=A.sheet;if(R.sel==null&&R.id==='TARGET'){P.firstPath=k;P.t.first_select=clock();log('option_select',k,{first:1,pos:P.order.indexOf(k)+1})}else if(R.sel!==k&&R.id==='TARGET'){P.pathChanges++;log('option_change',k,{from:R.sel,pos:P.order.indexOf(k)+1})}R.sel=k;R.form={};R.step=1;render();return}
    case 'rep-back':P.backs+=A.sheet.id==='TARGET'?1:0;log('report_back',A.sheet.sel);A.sheet.step=0;render();return;
    case 'rep-giveup':{log('report_giveup','step'+A.sheet.step,{ms:dur('report_open','giveup')});A.sheet=null;giveUpTask('report_giveup');return}
    case 'rep-submit':{
      const R=A.sheet;
      if(R.id==='TARGET'){P.t.submit=clock();P.finalPath=R.sel;P.reported=1;const fj=Object.assign({},R.form);['desc','work'].forEach(x=>{if(fj[x])fj[x]='[given]'});P.formJson=JSON.stringify(fj)}
      else P.wrongSubmit++;
      log('report_submit',R.id,{path:R.sel,correct:R.id==='TARGET'?1:0});R.step=2;render();return}
    case 'rep-done':{const was=A.sheet.id;A.sheet=null;if(was==='TARGET'){log('outcome_shown',P.cell.remed);A.outcome=true}render();return}
    case 'out-go':{
      A.outcome=false;
      if(TRUTH[P.cell.remed].removed)A.notifs.unshift({k:'sys',who:'Photobook Support',x:'Update on your report.',t:'now',read:true});
      enterRecall();return}
    case 'pol-open':if(!A.pol){A.pol={at:clock(),from:A.sheet&&A.sheet.t==='report'?'report':'settings'};P.counts.polOpens++;log('policy_open',A.pol.from)}render();return;
    case 'pol-close':endPolicy();render();return;
    case 'sheet-x':if(A.sheet&&A.sheet.t==='report')log('report_cancel','step'+A.sheet.step);A.sheet=null;render();return;
    case 'settings':A.sheet={t:'settings'};log('settings_open','me');render();return;
    case 'editp':A.sheet={t:'edit'};render();return;
    case 'bio-save':{const b=$('#bio');if(b)A.bio=b.value.trim()||A.bio;A.sheet=null;log('profile_edit','bio');toast('Profile updated');return}
    case 'follow':A.followed[k]=!A.followed[k];log('follow',k,{on:!!A.followed[k]});render();return;
    case 'tag':A.tag=k;A.q='';P.counts.search++;log('tag_open',k);render();return;
    case 'toast':A.sheet=null;toast(k);return;

    /* ----- AI Studio ----- */
    case 'src':{const s=studioSources().find(x=>x.k===k);A.studio.src=k;A.studio.of=s?s.label:A.studio.of;log('studio_source',k);render();return}
    case 'style':A.studio.style=k;log('studio_style',k);render();return;
    case 'gen':{
      const S=A.studio;if(!S.style&&!(S.prompt||'').trim())return;
      const style=S.style||styleFromPrompt(S.prompt);
      S.busy=true;P.counts.studio++;log('studio_generate',style,{src:S.src,styled:S.style?1:0,prompt_len:(S.prompt||'').length});render();
      setTimeout(()=>{
        const srcs=studioSources(),src=srcs.find(s=>s.k===S.src)||srcs[0],out=IMG.apply(style,src.c);
        S.busy=false;S.result={url:out.toDataURL('image/jpeg',.85),of:src.label,style:style,video:!!VIDEO_STYLES[style]};A.sheet={t:'result'};render();
      },700);return}
    case 'res-discard':log('studio_discard',A.studio.result&&A.studio.result.style);A.studio.result=null;A.sheet=null;render();return;
    case 'res-post':{
      const r=A.studio.result;
      A.myPosts.unshift({id:'my'+A.myPosts.length,name:ME.name,handle:ME.handle,time:'now',text:'Trying out AI Studio. #PhotobookAI',likes:0,comments:0,ratio:1.25,img:r.url,video:r.video,remix:{of:r.of,by:ME.handle}});
      log('studio_post',r.of,{style:r.style});A.studio.result=null;A.sheet=null;A.tab='me';toast('Posted to your profile');return}
  }
});

document.addEventListener('change',e=>{
  const t=e.target,set=t.dataset&&t.dataset.set;
  if(typeof sbChange==='function'&&sbChange(t))return;
  const answered=()=>{const q=t.closest&&t.closest('.q');if(q&&q.classList.contains('miss')){q.classList.remove('miss');if(P.miss)P.miss=P.miss.filter(x=>x!==q.dataset.q)}};
  if(set){
    const parts=set.split('.');let o=P;for(let i=0;i<parts.length-1;i++){o[parts[i]]=o[parts[i]]||{};o=o[parts[i]]}
    const v=t.type==='checkbox'?t.checked:t.value;o[parts[parts.length-1]]=(set==='techPick')?+v:v;
    if(set==='subject'){log('setup','subject',{v:v});render();return}
    if(set==='consent.agree'){P.consentErr=null;render();return}
    if(/^age\./.test(set)){if(set!=='age.year')log('answer','age_field');return}
    if(/^(pre|dv|comp|proc|demo|techPick)/.test(set))log('answer',set,{v:v});
    answered();return}
  if(t.dataset&&t.dataset.enc){
    const k=t.dataset.enc;
    if(k==='none'&&t.checked)P.pre.enc={none:true};else{P.pre.enc[k]=t.checked;if(k!=='none'&&t.checked)delete P.pre.enc.none}
    log('answer','pre.enc',{k:k,on:t.checked});render();return}
  if(t.dataset&&t.dataset.rr){
    const s=P.recall.sel=P.recall.sel||{};s[t.dataset.rr]=t.value;
    if(P.miss&&TXT.recall.every(o=>s[o[0]]))P.miss=P.miss.filter(x=>x!=='recall');
    log('recall_answer_item',t.dataset.rr,{v:t.value});render();return}
  if(t.id==='file'&&t.files&&t.files[0]){
    const url=URL.createObjectURL(t.files[0]),img=new Image();
    img.onload=()=>{P.srcCanvas=IMG.cover(img,540,675,.3);URL.revokeObjectURL(url);P.cam='ready';log('photo','uploaded');render()};
    img.onerror=()=>URL.revokeObjectURL(url);img.src=url;return}
  if(t.id==='alt'){P.altOk=t.checked;log('setup','alter_consent',{v:t.checked});render();return}
  if(t.dataset&&t.dataset.f){const R=A.sheet;R.form[t.dataset.f]=t.value;R.sel&&render();return}
  if(t.dataset&&t.dataset.fc){const R=A.sheet;R.form[t.dataset.fc]=t.checked;const b=document.querySelector('[data-act=rep-submit]');if(b)b.disabled=!formOK(R);return}
  if(t.dataset&&t.dataset.prot){P.prot[t.dataset.prot]=t.checked;log('protect',t.dataset.prot,{on:t.checked});render();return}
});

let lastEdge=null;
document.addEventListener('input',e=>{
  const t=e.target,set=t.dataset&&t.dataset.set;
  if(typeof sbInput==='function'&&sbInput(t))return;
  if(t.dataset&&t.dataset.ft){const R=A.sheet;R.form[t.dataset.ft]=t.value;const b=document.querySelector('[data-act=rep-submit]');if(b)b.disabled=!formOK(R)}
  else if(t.id==='q'){A.q=t.value;A.tag='';const pos=t.selectionStart;render();const n=$('#q');if(n){n.focus();n.setSelectionRange(pos,pos)}}
  else if(t.id==='prompt'){A.studio.prompt=t.value;const b=document.querySelector('[data-act=gen]');if(b)b.disabled=!(A.studio.style||t.value.trim())}
  else if(set==='why'){P.why=t.value;if(t.value.trim()&&P.miss){const q=t.closest('.q');if(q)q.classList.remove('miss');P.miss=P.miss.filter(x=>x!=='why')}}
  else if(set==='age.year'){
    P.age.year=t.value;P.consentErr=null;
    const edge=+t.value===new Date().getFullYear()-CONFIG.MIN_AGE;
    if(edge!==lastEdge){lastEdge=edge;const pos=t.selectionStart;render();const n=document.getElementById('age.year');if(n){n.focus();try{n.setSelectionRange(pos,pos)}catch(x){}}}}
  else if(/^age\.(month|day)$/.test(set||''))P.age[set.split('.')[1]]=t.value;
});

document.addEventListener('submit',e=>{
  e.preventDefault();const f=e.target;
  if(f.id==='cmf'){const i=$('#cmi'),v=i.value.trim();if(!v)return;const id=A.sheet.id;(A.cm[id]=A.cm[id]||[]).push({x:v,me:1});P.counts.comment++;log('comment_post',id,{len:v.length});render();const s=$('#sb');if(s)s.scrollTop=s.scrollHeight}
  if(f.id==='msg'){
    const i=$('#msgi'),v=i.value.trim();if(!v)return;const top=A.stack[A.stack.length-1],id=top&&top.id||'sam';
    (A.threads[id]=A.threads[id]||[]).push(v);log('dm_send',id,{len:v.length});render();
    const n=$('#msgi');if(n)n.focus()}
});
document.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&e.target.id==='q'){log('search','query',{len:e.target.value.length});P.counts.search++}
  if(e.key==='Escape'){
    if(P.popup){skipAnswer();return}
    if(P.exitOpen){P.exitOpen=false;render();return}
    if(A.pol){endPolicy();render()}else if(A.sheet&&A.sheet.t!=='report'){A.sheet=null;render()}}
});
window.addEventListener('pagehide',flush);
