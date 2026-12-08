/* ============ Case Lab: optional simulation after the survey ============ */
const SB={view:'hub',c:null,step:0,cfg:null,out:null,prev:null,caseStart:0,runStart:0,stepAt:0,stepMs:{},path:[],changes:0,runsInCase:0};
const SBROWS=[];
const SB_STEPS=['Who and why','The image','Alex’s account','Platform response'];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const actLabel=k=>(SB_ACTORS.find(a=>a[0]===k)||[])[1]||k;
const stars=n=>'★'.repeat(n)+'☆'.repeat(3-n);

function sbNewCfg(c){
  const p={};SB_SETS.forEach(s=>{p[s[0]]=!!P.prot[s[0]]});
  return Object.assign({},c.start,{prot:p,resp:'none',speed:14,proactive:false,support:'none',story:''});
}
const sbExposure=cfg=>{let e=80;const m={vis:15,remix:20,dl:8,idx:10};for(const k in m)if(cfg.prot[k])e-=m[k];return e};
const sbNotice=cfg=>15+(cfg.prot.tags?8:0)+(cfg.prot.alert?12:0);

/* the rules. Deterministic, so the same choices always give the same result. */
function sbSim(cfg){
  const o={};
  o.prevented=cfg.actor==='stranger'&&!!cfg.prot.vis;
  const exp=sbExposure(cfg),not=sbNotice(cfg);
  o.noticeDays=Math.max(0.5,3-(not-15)/20*2.5);
  if(o.prevented){Object.assign(o,{reach:0,belief:0,harm:0,justice:null,days:0});o.events=[[0,'The stranger cannot see Alex’s photos, so there is nothing for them to copy.']];return o}
  const strong=cfg.resp==='B3'||cfg.resp==='B4';
  o.days=cfg.resp==='none'?30:o.noticeDays+cfg.speed;
  let reach=5+exp/80*35+(cfg.aggr-1)*9+(cfg.context==='commercial'?15:0)+(cfg.realism===3?5:0);
  reach*=1+0.18*Math.log2(1+o.days);
  o.repost=0;if(cfg.aggr>=3&&!(cfg.proactive||strong))o.repost+=14;if(cfg.aggr===4&&!cfg.proactive)o.repost+=10;
  o.reach=Math.round(clamp(reach+o.repost,0,100));
  o.belief=Math.round(clamp(15+22*(cfg.realism-1)+(cfg.labeled?-18:12)+(cfg.context==='commercial'?6:cfg.context==='embarrassing'?5:0),0,100));
  const S={1:6,2:25,3:50}[cfg.realism]+{neutral:0,embarrassing:15,commercial:12}[cfg.context]+(cfg.labeled?0:10);
  const sup={none:0,resources:3,human:8}[cfg.support];
  o.harm=Math.round(clamp(S*(0.25+0.75*o.reach/100)+(cfg.aggr-1)*3+{friend:6,acq:3,stranger:0}[cfg.actor]+(o.days>=14?6:0)-sup,0,100));
  const removal=cfg.resp!=='none';
  const sp=removal?(cfg.speed===0.5?15:cfg.speed===2?8:0):0;
  o.justice=Math.round(clamp(10+(removal?20:0)+(strong?15:0)+(cfg.resp==='B4'?10:0)+sp+{none:0,resources:5,human:15}[cfg.support]+(cfg.proactive?5:0),0,100));
  /* baseline: the same case with no settings, no platform response and no support */
  if(!cfg._base){const b=JSON.parse(JSON.stringify(cfg));b._base=1;b.prot={};b.resp='none';b.proactive=false;b.support='none';b.speed=14;o.harmBase=sbSim(b).harm}
  else o.harmBase=o.harm;
  o.cut=o.harmBase>0?Math.round((o.harmBase-o.harm)/o.harmBase*100):0;
  o.stars=o.cut>=55&&o.justice>=65?3:o.cut>=40&&o.justice>=50?2:o.cut>=25?1:0;
  return o;
}
function sbTimeline(cfg,o){
  const who=actLabel(cfg.actor).toLowerCase(),ev=[];
  const what=cfg.realism===1?'a cartoon of Alex':cfg.realism===2?'an edited photo of Alex':cfg.context==='commercial'?'an ad that uses Alex’s face':'a realistic image of Alex doing something Alex never did';
  if(o.prevented)return o.events;
  ev.push([0,'A '+who+' posts '+what+'.']);
  if(cfg.aggr>=2)ev.push([1,'They tag Alex’s friends, so the post travels further.']);
  ev.push([o.noticeDays,'Alex finds out'+((cfg.prot.alert||cfg.prot.tags)?' sooner, because of the alerts or tag approval.':'.')]);
  if(cfg.resp==='none')ev.push([30,'Photobook does nothing. The post is still online.']);
  else{
    const t=o.noticeDays+cfg.speed,txt={B2:'Photobook removes the post.',B3:'Photobook removes the post and permanently suspends the account.',B4:'Photobook removes the post, suspends the account, and saves a copy of the post for Alex.'}[cfg.resp];
    ev.push([t,txt]);
    if(cfg.support==='resources')ev.push([t,'Photobook sends Alex a list of help resources.']);
    if(cfg.support==='human')ev.push([t+1,'A person from Photobook contacts Alex to ask what Alex needs.']);
    if(o.repost>0)ev.push([t+1,cfg.aggr===4?'The person makes new accounts and posts the image again.':'The person posts the image again.']);
    else if(cfg.aggr>=3)ev.push([t+1,'The person tries to post it again, but it is blocked or the account is gone.']);
  }
  return ev.sort((a,b)=>a[0]-b[0]);
}
/* real data cards, matched to the choices */
function sbWhy(cfg,o){
  const L=[],key=cfg.realism===1?'cartoon':cfg.realism===2?'edited':'photoreal',A=FURI.accept[key],who=actLabel(cfg.actor).toLowerCase();
  const f=n=>n.toFixed(2);
  if(o.prevented){
    L.push({t:'note',h:'Why nothing happened',p:'Friends-only profiles keep strangers from seeing, and so from copying, Alex’s photos. Try changing the person to a friend or an acquaintance. They would still have access, and the setting would not stop them.'});
  }
  L.push({t:'data',h:'How acceptable people found it',p:'In our earlier survey, '+A.label+' by a '+who+' was rated '+f(A[cfg.actor])+' out of 7 for acceptability (1 means completely unacceptable, 7 means completely acceptable). The same act by a stranger was rated '+f(A.stranger)+'.'});
  const cs=[FURI.conseq.violated];
  if(o.belief>=50)cs.unshift(FURI.conseq.real);
  if(cfg.context==='embarrassing')cs.push(FURI.conseq.humil,FURI.conseq.relation);
  if(cfg.context==='commercial')cs.push(FURI.conseq.impersonate,FURI.conseq.career);
  if(cfg.aggr>=3)cs.push(FURI.conseq.threat);
  L.push({t:'data',h:'What people worry about most',p:'We asked how worried people would be if an AI image of them were posted without permission (1 to 7). '+cs.slice(0,4).map(c=>c[0]+': '+f(c[1])).join('. ')+'.'});
  if(cfg.context==='commercial')L.push({t:'data',h:'Using a person’s likeness in an ad',p:'People rated a platform using their likeness in an ad or demo at '+f(FURI.platform.adDemo)+' out of 7 for acceptability. Letting other users make AI images from their public photos was rated '+f(FURI.platform.letUsers)+'.'});
  if(!o.prevented){
    const E=FURI.effect,pick=cfg.resp==='none'?[E.report]:cfg.resp==='B2'?[E.report]:cfg.resp==='B3'?[E.report,E.ban]:[E.report,E.ban,E.legal];
    if(cfg.proactive)pick.push(E.block);
    L.push({t:'data',h:'How effective people think each step is',p:'People rated these steps from 1 (completely ineffective) to 7 (extremely effective). '+pick.map(c=>c[0]+': '+f(c[1])).join('. ')+'. The step they rated highest was '+E.legal[0].toLowerCase()+' ('+f(E.legal[1])+').'});
    if(cfg.resp==='none'||cfg.resp==='B2'||cfg.speed>=14){
      L.push({t:'data',h:'What happens after people report',p:'Only '+FURI.reportedShare[0]+' of '+FURI.reportedShare[1]+' people in our survey had ever reported an AI image. Of those '+FURI.reportedShare[0]+', '+FURI.after.map(a=>a[1]+' said '+a[0].charAt(0).toLowerCase()+a[0].slice(1)).join('; ')+'. People could pick more than one answer, and ten people is a very small group.'});
    }
    L.push({t:'note',h:'What this model assumes',p:o.justice>=65?'You combined fast removal, a penalty for the person, and help for Alex. In our model, that combination scores highest on justice.':'In our model, removal alone scores low on justice, because the post goes away but nothing is repaired for Alex. This is an idea we are testing in the main study. It is not a result yet.'});
  }
  return L;
}
/* hypothetical image preview. Uses the participant's own photo and the pre-made scenes, drawn on their device. */
const sbImgCache={},SBSCENE={};
async function sbPrep(){
  if(SB.prepDone)return;
  try{
    if(P.srcCanvas){
      if(!P.cutCanvas)await prepCut();
      for(const v of ['A2','A3']){const list=SCENES[v]||[];if(list.length){try{SBSCENE[v]=await loadImg(PURL('scenes/'+list[hash(P.pid+'sb'+v)%list.length]))}catch(e){}}}
    }
  }catch(e){}
  SB.prepDone=true;
}
function sbImage(cfg){
  if(!SB.prepDone)return '';
  const k=cfg.realism+cfg.context;if(sbImgCache[k])return sbImgCache[k];
  try{
    const photo=P.srcCanvas||drawAvatar(),cut=P.cutCanvas;let base;
    if(cfg.context==='embarrassing')base=(SBSCENE.A2&&cut)?IMG.selfieAt(SBSCENE.A2,cut,{seed:7}):IMG.sceneA2(photo,7);
    else if(cfg.context==='commercial')base=(SBSCENE.A3&&cut)?IMG.selfieAt(SBSCENE.A3,cut,{seed:7,ad:true}):IMG.adA3(photo);
    else base=(SBSCENE.A3&&cut)?IMG.selfieAt(SBSCENE.A3,cut,{seed:3}):photo;
    if(cfg.realism===1)base=IMG.apply('cartoon',base);else if(cfg.realism===2)base=IMG.apply('water',base);
    return sbImgCache[k]=base.toDataURL('image/jpeg',.8);
  }catch(e){return ''}
}
const SBGOAL='Goal: earn at least two stars. More stars means less harm to Alex and more justice.';

/* ---------- views ---------- */
const chipB=(f,v,label,on)=>`<button class="chipb ${on?'on':''}" data-act="sb-set" data-k="${f}:${v}" aria-pressed="${!!on}">${esc(label)}</button>`;
const sbMeter=(label,v,bad,delta)=>`<div class="kpi"><div class="kl"><span>${esc(label)}</span><b>${v==null?'n/a':v}${delta?`<span class="dl ${delta>0===!!bad?'worse':'better'}">${delta>0?'up ':'down '}${Math.abs(delta)}</span>`:''}</b></div><div class="meter ${bad?'bad':''}" role="img" aria-label="${esc(label)} ${v==null?'not applicable':v+' of 100'}"><i style="width:${v||0}%"></i></div></div>`;
function sbLive(g){
  const o=sbSim(g),img=sbImage(g);
  return `<div class="live"><div class="lvi">${img?`<img src="${img}" alt="Example of the image">`:'<div class="spin"></div>'}</div><div class="lvm">${o.prevented?'<b>Nothing happens</b><span class="sm mut">A stranger cannot see the photos.</span>':sbMeter('Spread',o.reach,true)+sbMeter('Harm to Alex',o.harm,true)+sbMeter('Justice',o.justice,false)}<span class="lvs" aria-label="${o.prevented?3:o.stars} of 3 stars">${stars(o.prevented?3:o.stars)}</span></div></div>`;
}
function sbHub(){
  const done=Object.keys(P.sb.done).length;
  return `<main class="page">${pn()}${top()}
  <div><p class="kick">Optional</p><h1 style="margin-top:6px">Case Lab</h1><p class="mut" style="margin-top:6px">Pick a case. Change what happens. Watch the result.</p></div>
  <div class="card-s"><div class="kl"><span>Cases finished</span><b>${done} of ${SB_CASES.length}</b></div><div class="meter"><i style="width:${done/SB_CASES.length*100}%"></i></div>
  ${SB_CASES.map(c=>{const st=P.sb.stars[c.id];return `<button class="case" data-act="sb-case" data-k="${c.id}">${sbImage(Object.assign({},c.start))?`<img class="cth" alt="" src="${sbImage(Object.assign({},c.start))}">`:''}<span class="t"><b>${esc(c.title)}</b><br><span class="mut sm">${esc(c.blurb)}</span></span><span class="cs">${P.sb.done[c.id]?'<span class="ok">Finished</span><br>':''}${st!=null?stars(st):'☆☆☆'}</span></button>`}).join('')}</div>
  <details class="card-s"><summary><b>How this works</b></summary><p class="sm" style="margin-top:8px">${esc(SB_NOTE_MODEL)}</p><p class="sm" style="margin-top:8px">The cards marked Real data come from a survey of ${FURI.n} people about made-up situations. They show what people think, not what happens in real life.</p></details>
  <div class="navbar"><span></span><button class="btn" data-act="finish">Finish${ic('arrowR')}</button></div></main>`;
}
function sbWizard(){
  const c=SB.c,g=SB.cfg,s=SB.step;let body='';
  if(s===0)body=`<div class="card-s"><b>Who made it?</b><div class="chips">${SB_ACTORS.map(a=>chipB('actor',a[0],a[1],g.actor===a[0])).join('')}</div></div>
   <div class="card-s"><b>Why?</b><div class="chips">${SB_MOTIVES.map(a=>chipB('motive',a[0],a[1],g.motive===a[0])).join('')}</div>
   <details style="margin-top:10px"><summary class="sm">Add a made-up backstory (optional)</summary><div class="fld"><textarea id="sb-story" rows="3" maxlength="400" aria-label="Backstory" placeholder="Who are they? What happened before? Please do not use real names.">${esc(g.story)}</textarea></div></details></div>
   <div class="card-s"><b>What do they do next?</b><div class="chips">${SB_AGGR.map(a=>chipB('aggr',a[0],a[1],g.aggr===a[0])).join('')}</div></div>`;
  if(s===1)body=`<div class="card-s"><b>How real does it look?</b><div class="chips">${SB_REAL.map(a=>chipB('realism',a[0],a[1],g.realism===a[0])).join('')}</div></div>
   <div class="card-s"><b>What does it show?</b><div class="chips">${SB_CONTEXT.map(a=>chipB('context',a[0],a[1],g.context===a[0])).join('')}</div></div>
   <div class="card-s"><b>Labeled as AI-generated?</b><div class="chips">${chipB('labeled',1,'Yes',g.labeled)}${chipB('labeled',0,'No',!g.labeled)}</div></div>`;
  if(s===2)body=`<div class="card-s"><b>Alex’s account settings</b><p class="sm mut">Tap to turn on or off.</p>${SB_SETS.map(x=>`<button class="tgl ${g.prot[x[0]]?'on':''}" data-act="sb-tog" data-k="${x[0]}" aria-pressed="${!!g.prot[x[0]]}"><span>${esc(x[1])}</span><i></i></button>`).join('')}</div>`;
  if(s===3)body=`<div class="card-s"><b>What does Photobook do after Alex reports?</b><div class="chips col">${SB_RESP.map(a=>chipB('resp',a[0],a[1],g.resp===a[0])).join('')}</div></div>
   <div class="card-s ${g.resp==='none'?'dim':''}"><b>How fast?</b><div class="chips">${SB_SPEED.map(a=>chipB('speed',a[0],a[1],g.speed===a[0])).join('')}</div></div>
   <div class="card-s"><b>Block copies from being posted again?</b><div class="chips">${chipB('proactive',1,'Yes',g.proactive)}${chipB('proactive',0,'No',!g.proactive)}</div></div>
   <div class="card-s"><b>Help for Alex</b><div class="chips col">${SB_SUPPORT.map(a=>chipB('support',a[0],a[1],g.support===a[0])).join('')}</div></div>`;
  return `<main class="page">${pn()}${top()}
  <div><button class="lnk" data-act="sb-hub">All cases</button><h1 style="margin-top:6px">${esc(c.title)}</h1>
  <p class="xs mut" style="margin-top:6px">Step ${s+1} of 4: ${esc(SB_STEPS[s])}. ${esc(SBGOAL)}</p></div>
  ${sbLive(g)}
  ${body}
  <div class="navbar"><button class="btn ghost" data-act="sb-back">${ic('arrowL')}Back</button><button class="btn" data-act="sb-next">${s===3?'See the result':'Next'}${ic('arrowR')}</button></div></main>`;
}
function sbResult(){
  const c=SB.c,g=SB.cfg,o=SB.out,pv=SB.prev,why=sbWhy(g,o),tl=sbTimeline(g,o);
  const d=k=>pv&&!pv.prevented&&!o.prevented?o[k]-pv[k]:0;
  const day=x=>x<1?'Day 0':'Day '+Math.round(x);
  return `<main class="page">${pn()}${top()}
  <div><button class="lnk" data-act="sb-hub">All cases</button><h1 style="margin-top:6px">${esc(c.title)}: run ${SB.runsInCase}</h1>
  <p style="margin-top:6px;font-size:20px" aria-label="${o.prevented?3:o.stars} of 3 stars">${stars(o.prevented?3:o.stars)}</p></div>
  ${sbImage(g)?`<div class="cutprev"><img alt="Example of the image" src="${sbImage(g)}"></div>`:''}
  ${o.prevented?`<div class="card-s"><b>Nothing happened.</b><p>${esc(o.events[0][1])}</p></div>`:`
  <div class="card-s">${sbMeter('How far the image spread',o.reach,true,d('reach'))}${sbMeter('How many people believed it was real',o.belief,true,d('belief'))}${sbMeter('Harm to Alex',o.harm,true,d('harm'))}${sbMeter('Justice for Alex',o.justice,false,d('justice'))}
  <p class="sm">Compared with doing nothing, harm to Alex went down by <b>${o.cut}%</b>.</p></div>
  <div class="card-s"><h3>What happened</h3><ol class="tlist">${tl.map(e=>`<li><b>${day(e[0])}</b> ${esc(e[1])}</li>`).join('')}</ol></div>`}
  <details class="card-s"><summary><b>Why did it turn out this way?</b></summary>${why.map(w=>`<div class="why ${w.t}"><span class="tagb ${w.t}">${w.t==='data'?'Real data':'Model note'}</span><b>${esc(w.h)}</b><p class="sm">${esc(w.p)}</p></div>`).join('')}
  <p class="xs mut">Real data means answers from ${FURI.n} people about made-up situations. Meters and stars come from our simulation rules.</p></details>
  <div class="navbar"><button class="btn ghost" data-act="sb-edit">Change something</button><button class="btn" data-act="sb-finish">Finish this case${ic('arrowR')}</button></div></main>`;
}
V.sandbox=()=>SB.view==='wizard'?sbWizard():SB.view==='result'?sbResult():sbHub();

/* ---------- logging ---------- */
function sbPost(row){
  SBROWS.push(row);
  try{Promise.resolve(post({type:'rows',sheet:'Sandbox',rows:[row]})).catch(()=>{})}catch(e){}
}
function sbBase(type){
  const c=SB.c||{};
  return {row_type:type,pid:P.pid,session_id:P.session,ts:new Date().toISOString(),case_id:c.id||'',run_in_case:SB.runsInCase,attempt_total:P.sb.runs};
}
function sbStepTick(){const now=clock(),n=SB_STEPS[SB.step]||SB.view;SB.stepMs[n]=(SB.stepMs[n]||0)+(now-SB.stepAt);SB.stepAt=now}
function sbGo(view,step){
  if(SB.view==='wizard')sbStepTick();
  SB.view=view;if(step!=null)SB.step=step;SB.stepAt=clock();
  log('sb_view',view+(view==='wizard'?':'+SB_STEPS[SB.step]:''),{case:SB.c&&SB.c.id});
  render();window.scrollTo(0,0);
}
function sbRun(){
  sbStepTick();
  const g=SB.cfg,o=sbSim(g);
  SB.prev=SB.out;SB.out=o;SB.runsInCase++;P.sb.runs++;P.sb.attempts[SB.c.id]=(P.sb.attempts[SB.c.id]||0)+1;
  const st=o.prevented?3:o.stars;P.sb.stars[SB.c.id]=Math.max(P.sb.stars[SB.c.id]||0,st);
  const row=Object.assign(sbBase('run'),{
    run_ms:clock()-SB.runStart,step_ms_json:JSON.stringify(SB.stepMs),levers_changed:SB.changes,levers_path:SB.path.join(' > ').slice(0,900),
    actor:g.actor,motive:g.motive,backstory_len:g.story.length,backstory_text:g.story.slice(0,400),aggression:g.aggr,
    realism:g.realism,context:g.context,labeled:g.labeled?1:0,settings_on:Object.keys(g.prot).filter(k=>g.prot[k]).join('|'),
    platform_response:g.resp,response_speed_days:g.resp==='none'?'':g.speed,proactive_block:g.proactive?1:0,support:g.support,
    prevented:o.prevented?1:0,reach:o.reach,belief:o.belief,harm:o.harm,harm_baseline:o.harmBase==null?'':o.harmBase,harm_cut_pct:o.cut==null?'':o.cut,justice:o.justice==null?'':o.justice,stars:st,goal_met:st>=2?1:0,
    first_run_in_case:SB.runsInCase===1?1:0
  });
  log('sb_run',SB.c.id,{n:SB.runsInCase,stars:st,harm:o.harm,justice:o.justice,prevented:o.prevented?1:0});
  sbPost(row);
  SB.changes=0;SB.stepMs={};SB.runStart=clock();
  sbGo('result');
}
function sbAct(a,k,t){
  if(a.indexOf('sb-')!==0)return false;
  switch(a){
    case 'sb-open':
      P.sb.opened++;P.sb.start=clock();log('sb_open','explore');SB.view='hub';SB.prepDone=false;setScreen('sandbox');sbPrep().then(()=>{if(P.screen==='sandbox')render()});return true;
    case 'sb-hub':
      if(SB.view==='wizard'){sbStepTick();log('sb_leave_case',SB.c.id,{step:SB.step})}
      SB.view='hub';SB.stepAt=clock();render();window.scrollTo(0,0);return true;
    case 'sb-case':{
      const c=SB_CASES.find(x=>x.id===k);SB.c=c;SB.cfg=sbNewCfg(c);SB.out=null;SB.prev=null;SB.runsInCase=0;SB.changes=0;SB.path=[];SB.stepMs={};
      SB.caseStart=clock();SB.runStart=clock();P.sb.cases[c.id]=1;log('sb_case_start',c.id);sbGo('wizard',0);return true}
    case 'sb-set':{
      const i=k.indexOf(':'),f=k.slice(0,i);let v=k.slice(i+1);
      if(['realism','aggr'].includes(f))v=+v;else if(f==='speed')v=+v;else if(['labeled','proactive'].includes(f))v=v==='1';
      const prev=SB.cfg[f];if(prev===v)return true;SB.cfg[f]=v;SB.changes++;SB.path.push(f+'='+(typeof v==='boolean'?+v:v));
      log('sb_set',f,{v:v,prev:prev,case:SB.c.id});render();return true}
    case 'sb-tog':{
      const on=!SB.cfg.prot[k];SB.cfg.prot[k]=on;SB.changes++;SB.path.push(k+'='+(on?1:0));log('sb_set','setting_'+k,{v:on,case:SB.c.id});render();return true}
    case 'sb-back':sbGo('wizard',Math.max(0,SB.step-1));return true;
    case 'sb-next':if(SB.step<3)sbGo('wizard',SB.step+1);else sbRun();return true;
    case 'sb-edit':log('sb_edit',SB.c.id);SB.runStart=clock();sbGo('wizard',0);return true;
    case 'sb-finish':{
      const c=SB.c,st=P.sb.stars[c.id]||0;P.sb.done[c.id]=1;
      sbPost(Object.assign(sbBase('case_done'),{case_ms:clock()-SB.caseStart,runs_in_case:SB.runsInCase,best_stars:st,goal_met:st>=2?1:0,last_stars:SB.out?(SB.out.prevented?3:SB.out.stars):''}));
      log('sb_case_done',c.id,{runs:SB.runsInCase,best:st,ms:clock()-SB.caseStart});flush();sendSummary();SB.view='hub';render();window.scrollTo(0,0);return true}
  }
  return false;
}
function sbInput(t){if(t.id==='sb-story'&&SB.cfg){SB.cfg.story=t.value;return true}return false}
function sbChange(t){if(t.id==='sb-story'&&SB.cfg){log('sb_backstory',SB.c.id,{len:t.value.length});return true}return false}
