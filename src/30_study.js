/* ---------- study pages ---------- */
const ORDER=['consent','pretest','overview','setup','cut','brief','app','comp','dv','why','manip','demo','debrief','protect','explore','sandbox','done'];
const BACKTO={pretest:'consent',overview:'pretest',setup:'overview',cut:'setup',brief:'setup',dv:'comp',why:'dv',manip:'why',demo:'manip'};
const NEXTTO={pretest:'overview',overview:'setup',dv:'why',why:'manip',manip:'demo',comp:'dv',demo:'debrief'};
const STEPN={consent:1,pretest:2,overview:3,setup:4,cut:4,brief:5,comp:6,dv:7,why:8,manip:9,demo:10,debrief:11};
function top(){return `<div class="top"><span class="mut">${STEPN[P.screen]?'Step '+STEPN[P.screen]+' of 11':''}</span><button class="leave" data-act="exit" aria-label="Leave study">${ic('exit')}Leave study</button></div>`}
function pn(){return PREVIEW?`<div class="prevnote">Preview mode. Nothing is sent anywhere.${P.cell?' Cell: <b>'+esc(P.cell.key)+'</b>.':''}</div>`:''}
function navbar(next,back){return `<div class="navbar">${back?`<button class="btn ghost" data-act="nav-back">${ic('arrowL')}Back</button>`:'<span></span>'}<button class="btn" data-act="${next||'nav-next'}">${next==='finish'?'Finish':'Next'}${ic('arrowR')}</button></div>`}
const missed=k=>P.miss&&P.miss.includes(k);
const Qb=(k,inner,cls)=>`<div class="q ${cls||''} ${missed(k)?'miss':''}" data-q="${k}">${inner}</div>`;
function radioList(path,opts,cur){return `<div class="opts" style="gap:8px">${opts.map(o=>{const v=Array.isArray(o)?o[0]:o,l=Array.isArray(o)?o[1]:o;return `<label class="opt"><input type="radio" name="${path}" value="${esc(v)}" data-set="${path}" ${String(cur)===String(v)?'checked':''}><span>${esc(l)}</span></label>`}).join('')}</div>`}
function scale(path,n,cur){return `<div class="scale ${n===7?'s7':''}">${Array.from({length:n},(_,i)=>`<label><input type="radio" name="${path}" value="${i+1}" data-set="${path}" ${String(cur)===String(i+1)?'checked':''}><span>${i+1}</span></label>`).join('')}</div>`}
function selectField(path,label,opts,cur){return `<div class="fld"><label for="${path}">${label}</label><select id="${path}" data-set="${path}"><option value="">Choose one</option>${opts.map(o=>`<option ${o===cur?'selected':''}>${esc(o)}</option>`).join('')}</select></div>`}
const resHTML=()=>`<div style="display:flex;flex-direction:column;gap:10px"><p class="mut sm">${esc(TXT.resWhy)}</p>${TXT.resources.map(r=>`<div><b>${esc(r[0])}</b><br><span class="mut">${esc(r[1])}</span></div>`).join('')}</div>`;
const V={};

/* ----- consent, age check ----- */
const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
V.consent=()=>{
  const cy=new Date().getFullYear(),yr=+P.age.year,edge=yr===cy-CONFIG.MIN_AGE;
  const e=P.consentErr||{};
  return `<main class="page">${pn()}${top()}
 <h1 class="title">${esc(CONFIG.STUDY_TITLE)}</h1>
 <div class="warn"><b>Content warning.</b> ${esc(TXT.warn)}</div>
 <div class="card-s consent">${CONSENT.map(t=>`<p>${esc(t)}</p>`).join('')}
 ${Qb('consent.agree',`<label class="opt"><input type="checkbox" data-set="consent.agree" ${P.consent.agree?'checked':''}><span>${esc(TXT.agree)}</span></label>${e.agree?'<p class="err">Please check the box to continue.</p>':''}`)}
 ${Qb('age.year',`<div class="fld"><label for="age.year"><b>What year were you born?</b></label><input id="age.year" type="number" inputmode="numeric" min="1900" max="${cy}" data-set="age.year" value="${esc(P.age.year||'')}" autocomplete="off" style="max-width:160px"></div>
 ${edge?`<div class="row" style="margin-top:10px"><div class="fld"><label for="age.month">Birth month</label><select id="age.month" data-set="age.month"><option value="">Month</option>${MONTHS.map((m,i)=>`<option value="${i+1}" ${+P.age.month===i+1?'selected':''}>${m}</option>`).join('')}</select></div><div class="fld"><label for="age.day">Day</label><input id="age.day" type="number" inputmode="numeric" min="1" max="31" data-set="age.day" value="${esc(P.age.day||'')}" style="max-width:90px"></div></div><p class="xs mut">We need the month and day to check your age. We do not save them.</p>`:''}
 ${e.year?`<p class="err">${esc(e.year)}</p>`:''}`)}
 </div>
 <div class="navbar"><span></span><button class="btn" data-act="consent">Next${ic('arrowR')}</button></div></main>`;
};
V.ineligible=()=>`<main class="page"><h1>Thank you for your interest</h1><div class="card-s"><p>You do not qualify for this study. Thank you for participating.</p>${CONFIG.SCREENOUT_URL?`<a class="btn" href="${esc(CONFIG.SCREENOUT_URL)}">Return to Prolific</a>`:`<p>Code: <b>${esc(CONFIG.SCREENOUT_CODE)}</b></p>`}</div></main>`;
function ageOK(){
  const y=+P.age.year,cy=new Date().getFullYear();
  if(!(y>=1900&&y<=cy))return {err:'Please enter a four-digit birth year.'};
  if(y<cy-CONFIG.MIN_AGE)return {ok:true};
  if(y>cy-CONFIG.MIN_AGE)return {ok:false};
  const m=+P.age.month,d=+P.age.day;
  if(!(m>=1&&m<=12&&d>=1&&d<=31))return {err:'Please enter your birth month and day.'};
  const t=new Date();t.setHours(0,0,0,0);
  return {ok:new Date(y+CONFIG.MIN_AGE,m-1,d)<=t};
}

/* ----- pretest ----- */
V.pretest=()=>`<main class="page">${pn()}${top()}<div><h1>Your experience with AI</h1><p class="mut" style="margin-top:6px">${esc(TXT.preIntro)}</p></div>
 <div class="card-s"><b>${esc(TXT.famQ)}</b><p class="sm mut">${esc(TXT.famScale)}</p><div class="grid-q">${TXT.familiar.map(f=>Qb('pre.'+f[0],`<div class="mrow"><span>${esc(f[1])}</span>${scale('pre.'+f[0],5,P.pre[f[0]])}</div>`)).join('')}</div></div>
 ${Qb('pre.enc',`<div class="card-s"><b>${esc(TXT.encQ)}</b>${TXT.encounter.map(e=>`<label class="opt"><input type="checkbox" data-enc="${e[0]}" ${P.pre.enc[e[0]]?'checked':''}><span>${esc(e[1])}</span></label>`).join('')}</div>`)}
 ${Qb('pre.legal',`<div class="card-s"><b>${esc(TXT.legalQ)}</b><p>“${esc(TXT.legal)}”</p><p class="sm mut">${esc(TXT.legalScale)}</p>${scale('pre.legal',5,P.pre.legal)}</div>`)}
 ${navbar('nav-next',true)}</main>`;
V.screenout=()=>`<main class="page"><h1>We cannot continue with this study</h1><div class="card-s"><p>This study shows an AI-altered image of a person. Based on your answers, it is not the right fit for you. This is not a judgment about you. Thank you for your time.</p>${resHTML()}${CONFIG.SCREENOUT_URL?`<a class="btn" href="${esc(CONFIG.SCREENOUT_URL)}">Return to Prolific</a>`:`<p>Code: <b>${esc(CONFIG.SCREENOUT_CODE)}</b></p>`}</div></main>`;

/* ----- overview ----- */
const bl=a=>`<ul class="bl">${a.map(b=>`<li><b>${esc(b[0])}</b> ${esc(b[1])}</li>`).join('')}</ul>`;
V.overview=()=>`<main class="page">${pn()}${top()}<h1>About generative AI</h1>
 <p class="redlead">${esc(TXT.ovLead)}</p>
 <div class="card-s"><div><h3>${esc(TXT.ovH1)}</h3><p style="margin-top:4px">${esc(TXT.ovP1)}</p></div><div><h3>${esc(TXT.ovH2)}</h3><p style="margin-top:4px">${esc(TXT.ovP2)}</p>${bl(TXT.ovB2)}</div><div><h3>${esc(TXT.ovH3)}</h3>${bl(TXT.ovB3)}</div></div>
 ${Qb('techPick',`<div class="card-s"><b>${esc(TXT.techQ.q)}</b>${radioList('techPick',TXT.techQ.o.map((o,i)=>[i,o]),P.techPick)}</div>`)}
 ${navbar('nav-next',true)}</main>`;

/* ----- setup: Alex and the photo ----- */
V.setup=()=>{
  const self=P.subject==='self',choice=CONFIG.SUBJECT_MODE==='choice';
  let body='';
  if(self){
    body=`<div class="card-s"><h3>Your photo</h3><p class="mut">Take a photo or choose one. Face the camera with your face inside the oval.</p>
    ${P.cam==='ready'?`<div class="cam"><img alt="Your photo preview" src="${P.srcCanvas.toDataURL('image/jpeg',.8)}"></div><div class="row"><button class="btn ghost sm" data-act="cam-redo">Choose a different photo</button></div>`
    :P.cam==='live'?`<div class="cam"><video id="cam" autoplay playsinline muted></video><div class="guide"></div></div><div class="row"><button class="btn" data-act="cam-snap">Take photo</button><button class="btn ghost sm" data-act="cam-off">Cancel</button></div>`
    :`<div class="row"><button class="btn" data-act="cam-on">Use my camera</button><label class="btn ghost" style="cursor:pointer">Choose a photo<input id="file" type="file" accept="image/*" capture="user" hidden></label></div>${P.camErr?'<p class="sm mut">The camera is not available here. You can choose a photo instead.</p>':''}`}
    <label class="opt"><input type="checkbox" id="alt" ${P.altOk?'checked':''}><span>I agree that this page may alter my photo on my device to make fake images for this study, including the Case Lab at the end.</span></label></div>`;
  }else if(P.subject==='standin'){
    body=`<div class="card-s"><h3>Your stand-in</h3><div class="row" style="flex-wrap:nowrap"><div class="cam" style="max-width:130px;margin:0;flex:none"><img alt="Stand-in photo" src="${(STANDIN_URL||drawAvatar().toDataURL('image/jpeg',.8))}"></div><p class="mut" style="flex:1">This photo stands in for Alex, so you do not have to use your own.</p></div></div>`;
  }
  const ready=self?(P.cam==='ready'&&P.altOk):!!P.subject;
  return `<main class="page">${pn()}${top()}
  <div><h1>For this study, we are going to assign you the name “Alex.”</h1><p class="mut" style="margin-top:8px">This protects your privacy. Everything you do in the app is recorded under the character Alex, never under your name.</p></div>
  <div class="card-s"><div><h3>Why we need a photo</h3><p class="mut" style="margin-top:4px">To make the study feel real, we use a photo to create a fake social media post of Alex that you will see later. You can use a photo of yourself or a stand-in photo.</p></div>
  <div><h3>What we do with it</h3><p class="mut" style="margin-top:4px">The photo stays on your device. We use it only to create the fake post. It is not saved or uploaded, and the research team cannot see or access it.</p></div></div>
  ${choice?`<div class="opts" style="gap:10px"><label class="opt"><input type="radio" name="subj" data-set="subject" value="self" ${self?'checked':''}><span><b>Use a photo of me</b><br><span class="mut">Alex will look like you.</span></span></label><label class="opt"><input type="radio" name="subj" data-set="subject" value="standin" ${P.subject==='standin'?'checked':''}><span><b>Use a stand-in photo</b><br><span class="mut">Alex will look like a made-up person.</span></span></label></div>`:''}
  ${body}
  <div class="navbar"><button class="btn ghost" data-act="nav-back">${ic('arrowL')}Back</button><button class="btn" data-act="setup-go" ${ready?'':'disabled'}>Next${ic('arrowR')}</button></div></main>`;
};
/* ----- cutout check: the participant reviews how they were separated from their background ----- */
V.cut=()=>`<main class="page">${pn()}${top()}<h1>Check your cutout</h1>
 <p class="mut">Your photo is being separated from its background on your device, so you can appear in a scene. Look closely at the edges around your hair and shoulders.</p>
 ${P.cutBusy?'<div class="card-s" style="text-align:center;padding:36px 16px"><div class="spin" style="margin:0 auto 12px"></div><b>Cutting you out carefully</b><p class="sm mut">This takes a few seconds.</p></div>'
 :`<div class="cutprev"><img alt="Your cutout on a gray checkered background" src="${P.cutPrev}"></div>
 <div class="card-s"><b>Edges</b><div class="row" style="margin-top:8px"><button class="btn ghost sm" data-act="cut-adj" data-k="-1" ${(P.cutAdj||0)<=-3?'disabled':''}>Looser</button><button class="btn ghost sm" data-act="cut-adj" data-k="1" ${(P.cutAdj||0)>=3?'disabled':''}>Tighter</button></div>
 <p class="sm mut" style="margin-top:8px">If part of you is missing, choose Looser. If you see leftover background, choose Tighter.${P.cutMethod==='oval'?' The automatic cutout could not run on this device, so a simple outline was used. A different photo may help.':''}</p>
 <div class="row"><button class="btn ghost sm" data-act="cut-redo">Choose a different photo</button></div></div>`}
 <div class="navbar"><button class="btn ghost" data-act="nav-back">${ic('arrowL')}Back</button><button class="btn" data-act="cut-ok" ${P.cutBusy?'disabled':''}>Looks good${ic('arrowR')}</button></div></main>`;

V.brief=()=>`<main class="page">${pn()}${top()}<h1>Your scenario and your task</h1>
 <div class="card-s"><h3>The scenario</h3>
  <p>You are about to use <b>Photobook</b>, a new photo-sharing app. It has an AI Studio that can change any photo into art, an avatar, or a video scene.</p>
  <p>For this study, <b>you are Alex</b>. The photo you chose stands in for Alex. All other people and posts are invented.</p>
  <p>While you scroll, a friend will message Alex. <b>Someone has used Alex’s photo to make an AI image of Alex. Alex did not make this image and did not agree to it.</b></p></div>
 <div class="card-s"><h3>What you will see</h3>
  <ul class="tick"><li>A feed of posts from other users</li><li>A message from your friend Sam</li><li>The AI Studio, which you can try if you like</li></ul></div>
 <div class="card-s"><h3>Your task</h3>
  <ol class="steps"><li>Read your friend’s message.</li><li>Find the image they mention.</li><li>Do what you would do if this happened to you.</li></ol>
  <p class="sm mut">Use the app the way you normally would. If you decide you would do nothing, choose “I would stop here” when it appears. There are no right or wrong answers, and you can leave at any time with “Leave study”.</p></div>
 <div class="navbar"><button class="btn ghost" data-act="nav-back">${ic('arrowL')}Back</button><button class="btn" data-act="brief-go">Open Photobook${ic('arrowR')}</button></div></main>`;

/* ----- after the app ----- */
V.comp=()=>`<main class="page">${pn()}${top()}<h1>What happened to Alex</h1>
 <div class="card-s">${Qb('comp.c1',`<div class="fld"><b>${esc(TXT.comp1.q)}</b>${radioList('comp.c1',TXT.comp1.o,P.comp.c1)}</div>`)}</div>${navbar('nav-next',false)}</main>`;
const radio5=(path,o,cur)=>radioList(path,o.map((t,i)=>[i+1,(i+1)+'. '+t]),cur);
V.dv=()=>`<main class="page">${pn()}${top()}<h1>Tell us your perception of what happened to Alex</h1>
 <div class="card-s">${Qb('dv.accept',`<div class="fld"><b>${esc(TXT.acceptAlex.q)}</b>${radio5('dv.accept',TXT.acceptAlex.o,P.dv.accept)}</div>`)}
 ${Qb('dv.acceptP',`<div class="fld"><b>${esc(TXT.acceptPoster.q)}</b>${radio5('dv.acceptP',TXT.acceptPoster.o,P.dv.acceptP)}</div>`)}
 ${P.reported?`${Qb('dv.desir',`<div class="fld"><b>${esc(TXT.desir.q)}</b>${radio5('dv.desir',TXT.desir.o,P.dv.desir)}</div>`)}
 <div class="fld"><b>${esc(TXT.justQ)}</b><p class="sm mut">${esc(TXT.justScale)}</p><div class="grid-q">${TXT.just.map(j=>Qb('dv.'+j[0],`<div class="mrow"><span>${esc(j[1])}</span>${scale('dv.'+j[0],5,P.dv[j[0]])}</div>`)).join('')}</div></div>`:''}</div>
 ${navbar('nav-next',true)}</main>`;
const sawMenu=()=>P.t.report_open!=null;
V.why=()=>`<main class="page">${pn()}${top()}<h1>Tell us your reasoning</h1>
 <div class="card-s">${Qb('why',`<div class="fld"><label for="why"><b>${esc(P.reported?TXT.why:TXT.whyNoReport)}</b></label><textarea id="why" rows="5" data-set="why" maxlength="1500">${esc(P.why)}</textarea><span class="xs mut">Please do not include names or personal details.</span></div>`)}
 ${sawMenu()?`<div class="fld"><b>${esc(TXT.procQ)}</b><p class="sm mut">(1 = Strongly disagree, 7 = Strongly agree)</p><div class="grid-q">${TXT.process.map(j=>Qb('proc.'+j[0],`<div class="mrow"><span>${esc(j[1])}</span>${scale('proc.'+j[0],7,P.proc[j[0]])}</div>`)).join('')}</div></div>`:''}
 ${Qb('demo.prior',selectField('demo.prior',TXT.priorQ,TXT.prior,P.demo.prior))}</div>
 ${navbar('nav-next',true)}</main>`;
V.manip=()=>`<main class="page">${pn()}${top()}<h1>One more question</h1>
 <div class="card-s">${Qb('demo.alexg',`<div class="fld"><b>${esc(TXT.manipQ)}</b>${radioList('demo.alexg',TXT.alexGender,P.demo.alexg)}</div>`)}</div>${navbar('nav-next',true)}</main>`;
V.demo=()=>`<main class="page">${pn()}${top()}<h1>About you</h1>
 <div class="card-s">${Qb('demo.gender',selectField('demo.gender',TXT.genderQ,TXT.gender,P.demo.gender))}${Qb('demo.orient',selectField('demo.orient',TXT.orientQ,TXT.orient,P.demo.orient))}</div>${navbar('nav-next',true)}</main>`;
V.debrief=()=>`<main class="page">${pn()}${top()}<h1>Debriefing</h1>
 <div class="card-s"><p><b>Thank you for your participation!</b></p>
 <p><b>Purpose of the study.</b> The goal of this research is to understand public perceptions of how social media and AI platforms should handle AI-generated content created without consent. By looking at responses to the scenario involving “Alex,” we aim to identify which platform responses, such as content removal or account bans, best align with public expectations of justice and accountability. You saw one version of the reporting menu and one platform response.</p>
 <p><b>Hypothetical scenario.</b> Photobook is not a real site. The accounts, posts, friends and messages were made up. The scenario about “Alex” was entirely hypothetical and created for the purposes of this research. While the technology described (generative AI) is real, the specific events involving Alex did not occur. The post that showed Alex was made on your device from ${P.subject==='self'?'your photo':'the stand-in photo'}. It was never shared with anyone. The photo stays only in your browser, and it is cleared when you finish or leave.</p>
 <p><b>Potential distress and resources.</b> We recognize that the topics of non-consensual imagery and online harm can be distressing.</p>${resHTML()}
 <p><b>Confidentiality and contact.</b> Your responses are confidential. If you have questions about your rights as a research participant or the results of this study, please contact the Principal Investigator, ${esc(CONFIG.CONTACT_PI)}. Faculty advisor: ${esc(CONFIG.CONTACT_ADVISOR)}.</p></div>
 <div class="navbar"><span></span><button class="btn" data-act="deb-go">Next${ic('arrowR')}</button></div></main>`;

const PROT=[['vis','Make my profile visible to friends only',15,'exp','People you do not know cannot copy photos they cannot see.'],['remix','Do not allow others to Remix my photos with AI',20,'exp','On Photobook, this keeps other users from sending your photos to AI Studio.'],['dl','Turn off photo downloads',8,'exp','Slows casual copying. It does not stop screenshots.'],['idx','Hide my profile from search engines',10,'exp','Keeps your photos out of search results.'],['tags','Approve tags before they appear',8,'ntc','You see when someone links your name to content.'],['alert','Set an alert for my name and check reverse image search now and then',12,'ntc','Helps you notice copies early.'],['code','Agree on a verification word with family for urgent requests',10,'ntc','Helps against cloned voices and fake messages.']];
const prot=()=>{let e=80,n=15;PROT.forEach(p=>{if(P.prot[p[0]]){p[3]==='exp'?e-=p[2]:n+=p[2]}});return[Math.max(0,e),Math.min(100,n)]};
V.protect=()=>{const s=prot();return `<main class="page" style="max-width:860px">${pn()}${top()}<div><h1>Protect your image and likeness</h1><p class="mut" style="margin-top:8px;max-width:60ch">Settings lower exposure. They cannot stop someone from misusing a photo, and misuse is never the fault of the person in the photo. Try the settings and watch what changes.</p></div>
 <div class="two"><div class="card-s"><h3>Photobook settings</h3>${PROT.map(p=>`<label class="tog"><input type="checkbox" data-prot="${p[0]}" ${P.prot[p[0]]?'checked':''}><span><b>${esc(p[1])}</b><br><span class="mut sm">${esc(p[4])}</span></span></label>`).join('')}</div>
 <div class="card-s"><h3>What your choices do <span class="mut sm">(illustrative)</span></h3><div class="fld"><span>How easy it is to copy your photos: <b>${s[0]}</b> of 100</span><div class="meter bad"><i style="width:${s[0]}%"></i></div></div><div class="fld"><span>How likely you are to notice misuse: <b>${s[1]}</b> of 100</span><div class="meter"><i style="width:${s[1]}%"></i></div></div><p class="sm mut">Some tools claim to cloak photos from AI. Evidence on how well they work is mixed, so treat them as one layer at most. Content credentials can show an image’s edit history, but a missing credential does not prove an image is fake.</p></div></div>
 <div class="card-s"><h3>If it happens to you or someone you know</h3><ol class="steps"><li><b>Save evidence first.</b> Take screenshots that show the post, the account name, the link and the date.</li><li><b>Report it on the platform.</b> Look for an option that names your likeness or a private photo. Many sites do not have one. Keep the confirmation.</li><li><b>Know what a copyright report asks.</b> Copyright forms ask you to state, under penalty of perjury, that you own the work. If you took the photo yourself, you may own it. If you did not, this route may not fit. A lawyer can help you decide.</li><li><b>Tell someone you trust.</b> You do not have to handle it alone.</li><li><b>Look for copies.</b> Use a reverse image search to see where else the image appears.</li><li><b>Use specialist help.</b> For intimate images, StopNCII.org (adults) and Take It Down from the National Center for Missing and Exploited Children (under 18) can help stop spread. Campus services, legal aid and local law enforcement may also help.</li></ol><p class="sm mut">Resources last reviewed: ${esc(CONFIG.LAST_REVIEWED)}. Check each link and legal statement before you rely on it.</p></div>
 <div class="navbar"><span></span><button class="btn" data-act="prot-go">Next${ic('arrowR')}</button></div></main>`};
V.explore=()=>`<main class="page">${pn()}${top()}<div><p class="kick">Optional</p><h1 style="margin-top:6px">Try the Case Lab</h1></div>
 <div class="card-s"><p>Replay the scenario using ${P.subject==='self'?'your photo':'the stand-in photo'}. Change who made the image and how Photobook responds, then watch what happens.</p>
 <p class="mut">It is optional. Skipping it will not affect your completion of the study. Your photo stays on your device.</p>
 <div class="row"><button class="btn" data-act="sb-open">Open the Case Lab${ic('arrowR')}</button><button class="btn ghost" data-act="finish">Finish without it</button></div></div></main>`;
const csv=(rows,cols)=>{const q=v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"';return cols.join(',')+'\n'+rows.map(r=>cols.map(c=>q(r[c])).join(',')).join('\n')};
V.done=()=>`<main class="page">${pn()}<div><h1>Thank you</h1></div><div class="card-s"><p>Your responses are recorded. Your photo was never uploaded or saved.</p>${CONFIG.COMPLETION_URL?`<a class="btn" href="${esc(CONFIG.COMPLETION_URL)}">Return to Prolific</a>`:`<p>Completion code: <b>${esc(CONFIG.COMPLETION_CODE)}</b></p>`}</div>
 ${PREVIEW?`<div class="card-s"><h3>Preview data</h3><p class="mut sm">Nothing was sent. This is what would be written to the Sheet.</p><b>Participants row</b><textarea class="log" readonly>${esc(JSON.stringify(summary(),null,1))}</textarea><b>Events</b><textarea class="log" readonly>${esc(csv(P.events,['seq','t_ms','ts','screen','verb','object','result']))}</textarea>${SBROWS.length?`<b>Sandbox rows</b><textarea class="log" readonly>${esc(JSON.stringify(SBROWS,null,1))}</textarea>`:''}</div>`:''}</main>`;
V.exit=()=>`<main class="page"><h1>You have left the study</h1><div class="card-s"><p>Thank you for your time. Your photo was never uploaded or saved. Placeholder: add the withdrawal code or instructions from your institutional review board here.</p>${resHTML()}</div></main>`;
const exitModal=()=>`<div class="ov center top"><div class="ovi"><div class="sheet pop" role="dialog" aria-modal="true" aria-label="Leave study"><div class="sh"><span class="ib"></span><h3>Leave the study?</h3><span class="ib"></span></div><div class="sb"><p>You can stop at any time. Your photo will be cleared from this page.</p></div><div class="sf"><button class="btn ghost" data-act="exit-no">Keep going</button><button class="btn" data-act="exit-yes">Leave study</button></div></div></div></div>`;
const skipModal=()=>`<div class="ov center top"><div class="ovi"><div class="sheet pop" role="dialog" aria-modal="true" aria-label="Unanswered questions"><div class="sh"><span class="ib"></span><h3>Unanswered questions</h3><button class="ib" data-act="skip-answer" aria-label="Go back and answer">${ic('close')}</button></div><div class="sb"><p>There ${P.popup.n===1?'is 1 unanswered question':'are '+P.popup.n+' unanswered questions'} on this page. Would you like to continue?</p></div><div class="sf col"><button class="btn full" data-act="skip-answer">Answer the Questions</button><button class="btn ghost full" data-act="skip-go">Continue Without Answering</button></div></div></div></div>`;

/* ---------- unanswered-question logic ---------- */
function questions(ctx){
  const a=(k,ok)=>({k:k,ok:!!ok});
  if(ctx==='pretest')return TXT.familiar.map(f=>a('pre.'+f[0],P.pre[f[0]])).concat([a('pre.enc',Object.values(P.pre.enc).some(Boolean)),a('pre.legal',P.pre.legal)]);
  if(ctx==='overview')return [a('techPick',P.techPick!=null)];
  if(ctx==='comp')return [a('comp.c1',P.comp.c1)];
  if(ctx==='dv'){const q=[a('dv.accept',P.dv.accept),a('dv.acceptP',P.dv.acceptP)];if(P.reported)q.push(a('dv.desir',P.dv.desir),a('dv.j1',P.dv.j1),a('dv.j2',P.dv.j2),a('dv.j3',P.dv.j3));return q}
  if(ctx==='why'){const q=[a('why',(P.why||'').trim())];if(sawMenu())TXT.process.forEach(j=>q.push(a('proc.'+j[0],P.proc[j[0]])));q.push(a('demo.prior',P.demo.prior));return q}
  if(ctx==='manip')return [a('demo.alexg',P.demo.alexg)];
  if(ctx==='demo')return [a('demo.gender',P.demo.gender),a('demo.orient',P.demo.orient)];
  if(ctx==='recall')return [a('recall',TXT.recall.every(o=>(P.recall.sel||{})[o[0]]))];
  return [];
}
const unanswered=ctx=>questions(ctx).filter(q=>!q.ok);
