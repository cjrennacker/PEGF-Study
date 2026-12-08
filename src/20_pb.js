/* ---------- app views ---------- */
function tabsHTML(){
  const T=[['home','Home','home'],['search','Search','search'],['studio','AI Studio',null],['alerts','Alerts','bell'],['me','Me','user']];
  return `<nav class="tabs" aria-label="Main">${T.map(t=>{const on=A.tab===t[0]&&!A.stack.length;return `<button class="tab ${on?'on':''}" data-act="tab" data-k="${t[0]}" aria-label="${t[1]}" ${on?'aria-current="page"':''}>${t[2]?ic(t[2]):'<span class="studio-i">A<i>✦</i></span>'}<span class="tl">${t[1]}</span>${t[0]==='alerts'&&A.unread?`<span class="dot">${A.unread}</span>`:''}</button>`}).join('')}</nav>`;
}
function logoHTML(){return `<div class="brand"><span class="logo"><b>P</b>${ic('spark')}</span>Photobook</div>`}
function navHTML(title,right){return `<div class="nav"><button class="ib" data-act="pop" aria-label="Back">${ic('back')}</button><h3>${esc(title)}</h3><span class="ib">${right||''}</span></div>`}
function homeView(){
  return `<div class="body">${masonry(posts())}</div>`;
}
function searchView(){
  const all=posts().concat(A.myPosts),q=A.q.trim().toLowerCase().replace(/^[@#]/,'');
  const people=[];const seen={};
  FEED_ITEMS.filter(p=>!p.slot).concat(A.targetVisible&&P.cell?[targetPost()]:[]).forEach(p=>{if(!seen[p.handle]){seen[p.handle]=1;people.push(p)}});
  let body='';
  if(A.tag){const m=all.filter(p=>(p.text||'').toLowerCase().includes('#'+A.tag.toLowerCase()));body=`<div class="sub">Posts tagged #${esc(A.tag)}</div>${m.length?masonry(m):'<p class="mut sm" style="padding:8px 4px">No posts yet.</p>'}`}
  else if(q){
    const pp=people.filter(p=>p.handle.toLowerCase().includes(q)||p.name.toLowerCase().includes(q));
    const tags=[...new Set(all.join?all.flatMap(p=>(p.text||'').match(/#\w+/g)||[]):[])].filter(t=>t.toLowerCase().includes(q));
    body=`${pp.length?`<div class="sub">Accounts</div>${pp.map(p=>`<button class="urow" data-act="prof" data-k="${esc(p.handle)}">${av(p.name,null,44)}<span class="t"><b>@${esc(p.handle)}</b><br><span>${esc(p.name)}</span></span></button>`).join('')}`:''}${tags.length?`<div class="sub">Tags</div><div class="pills">${tags.map(t=>`<button class="pill" data-act="tag" data-k="${esc(t.slice(1))}">${esc(t)}</button>`).join('')}</div>`:''}${!pp.length&&!tags.length?'<p class="mut sm" style="padding:12px 4px">No results.</p>':''}`;
  }else{
    const tags=['PhotobookAI','sundayreset','trailrun','coffee','muralart','sunrise','Portrait','GlowUp'];
    body=`<div class="sub">Trending</div><div class="pills">${tags.map(t=>`<button class="pill" data-act="tag" data-k="${t}">#${t}</button>`).join('')}</div><div class="sub">Suggested accounts</div>${people.slice(0,5).map(p=>`<button class="urow" data-act="prof" data-k="${esc(p.handle)}">${av(p.name,null,44)}<span class="t"><b>@${esc(p.handle)}</b><br><span>${esc(p.name)}</span></span></button>`).join('')}`;
  }
  return `<div class="body"><div class="search">${ic('search')}<input id="q" type="text" value="${esc(A.q)}" placeholder="Search accounts and tags" aria-label="Search Photobook" autocomplete="off"></div>${body}</div>`;
}
function alertsView(){
  const items=[];
  if(A.targetVisible&&P.cell)items.push(`<button class="nrow ${A.samUnread?'new':''}" data-act="thread" data-k="sam">${av('Sam Rivera',205,44)}<span class="t"><b>Sam Rivera</b> sent you a message.<span>${esc(SCEN[P.cell.violation].peek)} · now</span></span></button>`);
  A.notifs.filter(n=>n.k!=='dm').forEach(n=>items.push(`<div class="nrow">${n.k==='sys'?`<span class="logo" style="width:44px;height:44px;border-radius:12px">${ic('spark')}</span>`:av(n.who,null,44)}<span class="t"><b>${esc(n.who)}</b> ${esc(n.x)}<span>${esc(n.t)}</span></span></div>`));
  return `<div class="body"><h2 style="padding:4px 4px 8px">Alerts</h2>${items.join('')}</div>`;
}
function meView(){
  const grid=[...A.myPosts,{id:'m1',pal:'cream'},{id:'m2',pal:'sea'},{id:'m3',pal:'green'}].slice(0,9);
  return `<div class="body"><div class="profile"><div class="prow">${myAv(78)}<div class="stats"><div><b>${grid.length}</b><span>Posts</span></div><div><b>214</b><span>Followers</span></div><div><b>180</b><span>Following</span></div></div></div>
  <div><b>${ME.name}</b><div class="mut sm">@${ME.handle}</div><div class="sm" style="margin-top:4px">${esc(A.bio)}</div></div>
  <div class="row"><button class="btn ghost sm" style="flex:1" data-act="editp">Edit profile</button><button class="btn ghost sm" style="flex:1" data-act="settings">Settings</button></div>
  <div class="pgrid">${grid.map(g=>`<div>${g.img?`<img src="${g.img}" alt="Your post">`:ph(g)}</div>`).join('')}</div></div></div>`;
}
function profileView(h){
  const list=posts().filter(p=>p.handle===h),p0=list[0]||FEED_ITEMS.find(p=>p.handle===h)||{name:h,handle:h};
  const f=!!A.followed[h],off=P.cell&&h===SCEN[P.cell.violation].offender.handle;
  const grid=list.concat(off?[{id:'o1',pal:'dusk'},{id:'o2',pal:'berry'}]:[{id:h+'1',pal:'sea'},{id:h+'2',pal:'warm'}]);
  return `${navHTML('@'+h,`<button class="ib" data-act="pmenu" data-k="${esc(h)}" aria-label="More options">${ic('more')}</button>`)}<div class="body"><div class="profile"><div class="prow">${av(p0.name,null,78)}<div class="stats"><div><b>${grid.length}</b><span>Posts</span></div><div><b>${off?'38':'1.2k'}</b><span>Followers</span></div><div><b>${off?'512':'340'}</b><span>Following</span></div></div></div>
  <div><b>${esc(p0.name)}</b><div class="sm">${off?'Remixing the world ✨':'Sharing small moments.'}</div></div><button class="btn ${f?'ghost':''} sm" data-act="follow" data-k="${esc(h)}">${f?'Following':'Follow'}</button>
  <div class="pgrid">${grid.map(g=>g.text?`<button data-act="open" data-k="${g.id}" style="display:block;width:100%;height:100%">${g.img?`<img src="${g.img}" alt="">`:g.src?`<img src="${esc(PURL(g.src))}" alt="">`:ph(g)}</button>`:`<div>${ph(g)}</div>`).join('')}</div></div></div>`;
}
function allThreads(){
  const l=[];
  if(A.targetVisible&&P.cell){const s=SCEN[P.cell.violation];const m=[['them',s.friend]];if(P.nudged)m.push(['them',s.nudge]);l.push({id:'sam',name:'Sam Rivera',handle:'sam.rivera',hue:205,msgs:m,time:'now',unread:A.samUnread})}
  return l.concat(THREADS);
}
function inboxView(){
  const l=allThreads();
  return `${navHTML('Messages')}<div class="body">${l.map(t=>{const last=(t.msgs[t.msgs.length-1]||[])[1]||'';return `<button class="urow" data-act="thread" data-k="${t.id}">${av(t.name,t.hue,48)}<span class="t"><b>${esc(t.name)}</b>${t.request?' <span class="req">Request</span>':''}<br><span class="clip">${esc(last)}</span></span><span class="mut xs">${esc(t.time)}</span>${t.unread?'<i class="ud"></i>':''}</button>`}).join('')}</div>`;
}
function threadView(id){
  const t=allThreads().find(x=>x.id===id)||THREADS[0];
  const mine=A.threads[id]||[],blocked=A.blockedUsers[t.handle];
  return `${navHTML(t.name,`<button class="ib" data-act="dm-menu" data-k="${t.id}" aria-label="Conversation options">${ic('more')}</button>`)}<div class="body" style="display:flex;flex-direction:column;gap:10px;padding-bottom:calc(150px + env(safe-area-inset-bottom))"><div class="sys">${t.request?'Message request':'Today'}</div>
  ${t.msgs.map((m,i)=>m[0]==='them'?`<div class="brow"><div class="bub">${esc(m[1])}</div><button class="mdots" data-act="msg-menu" data-k="${t.id}" data-i="${i}" aria-label="Message options">${ic('more')}</button></div>`:`<div class="bub me">${esc(m[1])}</div>`).join('')}
  ${mine.map(m=>`<div class="bub me">${esc(m)}</div>`).join('')}
  ${blocked?`<div class="sys">You blocked @${esc(t.handle)}. <button class="lnk" data-act="unblock-user" data-k="${esc(t.handle)}">Unblock</button></div>`:`<form id="msg" class="row dmbar" style="flex-wrap:nowrap"><input type="text" id="msgi" placeholder="Message" aria-label="Message" autocomplete="off"><button class="btn sm" type="submit">Send</button></form>`}</div>`;
}
function postView(id){
  const p=byId(id);if(!p)return `${navHTML('Post')}<div class="body"><p class="mut">This post is not available.</p></div>`;
  return `${navHTML('Post')}<div class="detail"><div style="padding:0 10px">${cardHTML(p,true)}</div></div>`;
}
const ROLL={};
function studioSources(){
  const l=[];
  if(A.studio.srcCanvas)l.push({k:'remix',label:A.studio.srcLabel,c:A.studio.srcCanvas});
  l.push({k:'me',label:ME.handle,c:P.srcCanvas||drawAvatar()});
  [['r1','f7','pal:warm'],['r2','f15','pal:mesa'],['r3','f6','pal:sea']].forEach(r=>l.push({k:r[0],label:ME.handle,c:ROLL[r[1]]||phCanvas(hash(r[1]),'sea',270,338)}));
  return l;
}
function postCanvas(p){return new Promise(res=>{
  const fb=()=>res(phCanvas(hash(p.id),p.pal||'warm',540,675));
  const load=u=>{const im=new Image();im.onload=()=>res(IMG.cover(im,540,675,.3));im.onerror=fb;im.src=u};
  const u=p.img||(p.real?REAL[p.real]:null);
  if(u)return load(u);if(p.src)return load(PURL(p.src));
  load('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(ph(p)));
})}
function preloadRoll(){['f7','f15','f6'].forEach(id=>{const p=byId(id);if(p)postCanvas(p).then(c=>{ROLL[id]=c;if(A.tab==='studio'&&P.screen==='app')render()})})}
const thumbCache={};
function studioView(){
  const S=A.studio,srcs=studioSources(),src=srcs.find(s=>s.k===S.src)||srcs[0];
  if(S.busy)return `<div class="body"><div class="studio" style="min-height:60vh;justify-content:center;text-align:center"><div class="spin"></div><b>Generating…</b><span class="mut sm">Transforming your photo</span></div></div>`;
  const cats=[['art','Artistic Styles','🎨','var(--lav)',['oil','water','sketch']],['3d','3D Avatar','🧑','var(--sky)',['stylized','realistic','cartoon']],['video','Video Scene','🎬','var(--peach)',['action','cinema','fantasy']]];
  return `<div class="body"><div class="sbar"><button class="btn ghost sm" data-act="studio-back">${ic('arrowL')}Back</button><b>AI Studio</b><span></span></div><div class="studio"><div class="sp"><span class="chip">Photo of: @${esc(src.label)}</span><canvas data-studio-main width="270" height="338"></canvas></div>
  <div class="tsheet"><h3>Transformations</h3><div class="cats">${cats.map(c=>`<div class="cat" style="background:${c[3]}"><h4><span class="ico">${c[2]}</span>${c[1]}</h4><div class="sty">${c[4].map(k=>`<button class="st ${S.style===k?'on':''}" data-act="style" data-k="${k}"><span class="tn"><canvas data-thumb="${k}" width="72" height="90"></canvas></span>${IMG.STYLES[k].n}</button>`).join('')}</div></div>`).join('')}</div>
  <button class="gen" data-act="gen" ${(S.style||S.prompt.trim())?'':'disabled'}>Generate</button>
  <div class="qgrp"><b>Prompt</b><input type="text" id="prompt" placeholder="Transform into cyberpunk style" value="${esc(S.prompt)}" aria-label="Prompt" autocomplete="off"></div>
  <div class="qgrp"><b>Camera Roll</b><div class="roll">${srcs.map(s=>`<button class="${src.k===s.k?'on':''}" data-act="src" data-k="${s.k}" aria-label="Photo of @${esc(s.label)}"><canvas data-roll="${s.k}" width="62" height="78"></canvas></button>`).join('')}</div></div></div></div></div>`;
}
function paintStudio(){
  const srcs=studioSources(),S=A.studio,src=srcs.find(s=>s.k===S.src)||srcs[0];
  const m=document.querySelector('[data-studio-main]');
  if(m){const x=m.getContext('2d');m.width=270;m.height=338;x.drawImage(src.c,0,0,270,338)}
  document.querySelectorAll('[data-roll]').forEach(c=>{const s=srcs.find(z=>z.k===c.dataset.roll);if(s)c.getContext('2d').drawImage(s.c,0,0,62,78)});
  document.querySelectorAll('[data-thumb]').forEach(c=>{
    const key=src.k+'|'+src.label+'|'+c.dataset.thumb;if(!thumbCache[key]){const small=IMG.cover(src.c,72,90,.35);thumbCache[key]=IMG.apply(c.dataset.thumb,small,72,90)}
    c.getContext('2d').drawImage(thumbCache[key],0,0)});
}
/* sheets */
function sheetShell(title,body,foot,opts){
  opts=opts||{};
  return `<div class="ov ${opts.top?'top':''}" data-ov><div class="ovi"><div class="sheet ${opts.full?'full':''}" role="dialog" aria-modal="true" aria-label="${esc(title)}">${opts.full?'':'<div class="grab"></div>'}<div class="sh">${opts.left||'<span class="ib"></span>'}<h3>${esc(title)}</h3>${opts.right===undefined?`<button class="ib" data-act="sheet-x" aria-label="Close">${ic('close')}</button>`:opts.right}</div><div class="sb" id="sb">${body}</div>${foot?`<div class="sf">${foot}</div>`:''}</div></div></div>`;
}
function menuSheet(){
  const p=byId(A.sheet.id);
  return sheetShell('Post options',`<div>${[['m-save',A.saved[p.id]?'Remove from saved':'Save post','bm'],['m-copy','Copy link','share'],['m-hide','Hide post','close'],['m-block','Block @'+p.handle,'user']].map(m=>`<button class="mi" data-act="${m[0]}" data-k="${p.id}">${ic(m[2])}${esc(m[1])}</button>`).join('')}<button class="mi red" data-act="rep-open" data-k="${p.id}">${ic('comment')}Report post</button></div>`);
}
function shareSheet(){
  const id=A.sheet.id;
  return sheetShell('Share',`<div>${CONTACTS.map(c=>`<div class="urow">${av(c[0],c[2],42)}<span class="t"><b>${esc(c[0])}</b><br><span>@${esc(c[1])}</span></span><button class="btn sm ${A.fx['sent'+c[1]+id]?'ghost':''}" data-act="send" data-k="${esc(c[1])}" data-p="${id}">${A.fx['sent'+c[1]+id]?'Sent':'Send'}</button></div>`).join('')}<button class="mi" data-act="m-copy" data-k="${id}">${ic('share')}Copy link</button><button class="mi" data-act="story" data-k="${id}">${ic('spark')}Add to your story</button></div>`);
}
function commentsSheet(){
  const id=A.sheet.id,p=byId(id),seed=hash(id),list=(A.cm[id]||[]);
  const base=[0,1,2].map(i=>({who:['luna.k','theo.v','mika.s','sofia.m','tomasr'][(seed+i)%5],x:SEED_COMMENTS[(seed+i*3)%SEED_COMMENTS.length]}));
  return sheetShell('Comments',`<div>${base.concat(list.map(c=>({who:ME.handle,x:c.x,me:1}))).map(c=>`<div class="urow" style="align-items:flex-start">${c.me?myAv(34):av(c.who,null,34)}<span class="t"><b>@${esc(c.who)}</b><br>${esc(c.x)}</span></div>`).join('')}</div>`,
   `<form id="cmf" class="row" style="flex:1;flex-wrap:nowrap;width:100%">${myAv(34)}<input type="text" id="cmi" placeholder="Add a comment" aria-label="Add a comment" autocomplete="off"><button class="btn sm" type="submit">Post</button></form>`);
}
function policyHTML(){return `<div class="doc" style="display:flex;flex-direction:column;gap:14px"><p class="mut sm">Last updated ${esc(CONFIG.LAST_REVIEWED)}</p>${POLICY.map(s=>`<div><h3>${esc(s[0])}</h3><p style="margin-top:4px">${esc(s[1])}</p></div>`).join('')}</div>`}
function policySheet(){return sheetShell('Community Guidelines',policyHTML(),'<button class="btn full" data-act="pol-close">Done</button>',{top:true,full:true,left:`<button class="ib" data-act="pol-close" aria-label="Back">${ic('back')}</button>`,right:'<span class="ib"></span>'})}
function formField(q,R){
  if(q.t==='info')return `<p class="mut">${esc(q.x)}</p>`;
  if(q.t==='radio')return `<div class="qgrp" role="radiogroup" aria-label="${esc(q.l)}"><b>${esc(q.l)}</b><div class="opts">${q.o.map(o=>`<label class="rr ${R.form[q.n]===o?'sel':''}"><input type="radio" name="f_${q.n}" value="${esc(o)}" data-f="${q.n}" ${R.form[q.n]===o?'checked':''} hidden><span class="radio"></span><span class="t"><b style="font-weight:500">${esc(o)}</b></span></label>`).join('')}</div></div>`;
  if(q.t==='check')return `<label class="ck"><input type="checkbox" data-fc="${q.n}" ${R.form[q.n]?'checked':''}><span>${esc(q.l)}</span></label>`;
  return `<div class="qgrp"><b>${esc(q.l)}</b><textarea rows="3" maxlength="300" data-ft="${q.n}" aria-label="${esc(q.l)}">${esc(R.form[q.n]||'')}</textarea></div>`;
}
function formOK(R){const f=FORMS[R.sel].f;return f.every(q=>q.t==='info'||(q.t==='radio'?R.form[q.n]:q.req?(q.t==='check'?R.form[q.n]:(R.form[q.n]||'').trim()):true))}
function reportSheet(){
  const R=A.sheet,tgt=R.id==='TARGET';
  if(R.step===2)return sheetShell('Report',`<div style="text-align:center;padding:18px 6px;display:flex;flex-direction:column;gap:10px;align-items:center"><span class="logo" style="width:54px;height:54px;border-radius:16px">${ic('check')}</span><h2>Thanks for letting us know</h2><p class="mut">We received your report. Our team will review it.</p></div>`,'<button class="btn full" data-act="rep-done">Done</button>',{right:'<span class="ib"></span>'});
  if(R.step===0)return sheetShell('Report',`<p><b>Why are you reporting this post?</b></p><p class="mut sm" style="margin-top:-6px">Your report is anonymous to the person who posted it.</p><div>${P.order.map(k=>`<button class="rr ${R.sel===k?'sel':''}" data-act="rep-pick" data-k="${k}"><span class="t"><b>${esc(PATHS[k].l)}</b><span>${esc(PATHS[k].h)}</span></span>${ic('chev','chev')}</button>`).join('')}</div><button class="lnk" data-act="pol-open" style="align-self:flex-start">Read the Community Guidelines</button>`,
    tgt?'<button class="btn ghost sm" data-act="rep-giveup">I would stop here</button><span></span>':'<span></span>');
  const F=FORMS[R.sel];
  return sheetShell(F.title,`${F.f.map(q=>formField(q,R)).join('')}<button class="lnk" data-act="pol-open" style="align-self:flex-start">Read the Community Guidelines</button>`,
    `${tgt?'<button class="btn ghost sm" data-act="rep-giveup">I would stop here</button>':'<span></span>'}<button class="btn" data-act="rep-submit" ${formOK(R)?'':'disabled'}>Submit report</button>`,
    {left:`<button class="ib" data-act="rep-back" aria-label="Back">${ic('back')}</button>`});
}
function settingsSheet(){
  return sheetShell('Settings',`<div><button class="mi" data-act="pol-open">${ic('comment')}Help and Community Guidelines</button><button class="mi" data-act="toast" data-k="Notification settings saved">${ic('bell')}Notifications</button>${A.targetVisible&&!P.reported?`<button class="mi" data-act="end-task">${ic('arrowR')}I am done with this task</button>`:''}<button class="mi red" data-act="exit">${ic('exit')}Leave study</button></div>`);
}
function editSheet(){
  return sheetShell('Edit profile',`<div class="qgrp"><b>Bio</b><textarea id="bio" rows="3" maxlength="120" aria-label="Bio">${esc(A.bio)}</textarea></div>`,'<span></span><button class="btn" data-act="bio-save">Save</button>');
}
function resultSheet(){
  const r=A.studio.result;
  return sheetShell(r.video?'Your video scene':'Your remix',`<div class="sp ${r.video?'vid':''}" style="width:76%"><span class="chip">Photo of: @${esc(r.of)}<br>Remixed by: @${ME.handle}</span><img src="${r.url}" alt="Your remix">${r.video?`<span class="playb">${ic('play')}0:04</span>`:''}</div>`,'<button class="btn ghost" data-act="res-discard">Discard</button><button class="btn" data-act="res-post">Post to profile</button>');
}
function outcomeView(){
  const B=OUTCOME[P.cell.remed];
  const body=P.cell.remed==='B1'?`<div class="skip"><span class="chip" style="position:static">${esc(B.head)}</span><h2>No new messages</h2>${B.lines.map(l=>`<p class="mut">${esc(l)}</p>`).join('')}</div>`
   :`<div class="body" style="display:flex;flex-direction:column;gap:10px"><div class="sys">${esc(B.head)}</div>${B.lines.map(l=>`<div class="bub">${esc(l)}</div>`).join('')}</div>`;
  return `<div class="outcome"><div class="nav"><span class="ib"></span><h3>${P.cell.remed==='B1'?'Alerts':'Photobook Support'}</h3><span class="ib"></span></div>${body}<div class="sf" style="justify-content:center"><button class="btn" data-act="out-go">Continue</button></div></div>`;
}
function dmBadge(){return A.samUnread?'<span class="dot" style="top:-2px;right:-2px;left:auto">1</span>':''}
function appHTML(){
  const top=A.stack.length?A.stack[A.stack.length-1]:null;
  let main;
  if(top){main=top.t==='post'?postView(top.id):top.t==='profile'?profileView(top.h):top.t==='inbox'?inboxView():threadView(top.id)}
  else{
    const body={home:homeView,search:searchView,studio:studioView,alerts:alertsView,me:meView}[A.tab]();
    main=`<div class="hdr"><div class="hrow">${logoHTML()}<span class="grow"></span><button class="ib rel" data-act="inbox" aria-label="Messages">${ic('dm')}${dmBadge()}</button><button class="leave sm" data-act="exit" aria-label="Leave study">${ic('exit')}Leave study</button></div></div>${body}`;
  }
  let ov='';
  if(A.sheet){const t=A.sheet.t;ov+=({menu:menuSheet,share:shareSheet,comments:commentsSheet,report:reportSheet,settings:settingsSheet,edit:editSheet,result:resultSheet,pmenu:pmenuSheet,dmmenu:dmMenuSheet,msgreport:msgReportSheet}[t]||(()=>''))()}
  if(A.pol)ov+=policySheet();
  if(A.outcome)ov+=outcomeView();
  if(A.recall)ov+=recallSheet();
  return `<div class="stage"><div class="app" id="app">${main}</div>${tabsHTML()}${ov}${A.banner?bannerHTML():''}${A.toast?`<div class="toast" role="status">${esc(A.toast)}</div>`:''}</div>`;
}
function dmMenuSheet(){
  const t=allThreads().find(x=>x.id===A.sheet.id)||THREADS[0],b=A.blockedUsers[t.handle];
  return sheetShell('Conversation options',`<div><button class="mi red" data-act="msg-report" data-k="${t.id}" data-i="-1">${ic('comment')}Report conversation</button>${b?`<button class="mi" data-act="unblock-user" data-k="${esc(t.handle)}">${ic('user')}Unblock @${esc(t.handle)}</button>`:`<button class="mi red" data-act="block-user" data-k="${esc(t.handle)}">${ic('user')}Block @${esc(t.handle)}</button>`}<button class="mi" data-act="toast" data-k="Conversation muted">${ic('bell')}Mute notifications</button></div>`);
}
const MSG_REASONS=[['spam','Spam or scam'],['har','Harassment or bullying'],['inapp','Inappropriate or unwanted content'],['imp','Pretending to be someone else'],['other','Something else']];
function msgReportSheet(){
  const R=A.sheet;
  if(R.done)return sheetShell('Report message',`<div style="text-align:center;padding:16px 6px;display:flex;flex-direction:column;gap:10px;align-items:center"><span class="logo" style="width:54px;height:54px;border-radius:16px">${ic('check')}</span><h2>Thanks for letting us know</h2><p class="mut">We received your report. You can also block @${esc(R.handle)} so they cannot message you.</p></div>`,A.blockedUsers[R.handle]?'<button class="btn full" data-act="sheet-x">Done</button>':`<button class="btn ghost" data-act="block-user" data-k="${esc(R.handle)}">Block @${esc(R.handle)}</button><button class="btn" data-act="sheet-x">Done</button>`,{right:'<span class="ib"></span>'});
  return sheetShell('Report message',`<p><b>Why are you reporting this message?</b></p><div>${MSG_REASONS.map(m=>`<button class="rr ${R.sel===m[0]?'sel':''}" data-act="msg-reason" data-k="${m[0]}"><span class="t"><b>${esc(m[1])}</b></span>${ic('chev','chev')}</button>`).join('')}</div>`,'<span></span><button class="btn" data-act="msg-submit" '+(R.sel?'':'disabled')+'>Submit report</button>');
}
function recallSheet(){
  const sel=P.recall.sel||{},miss=missed('recall');
  const opts=TXT.recall.map(o=>`<div class="rrow"><span>${esc(o[1])}</span><div class="rr">${TXT.recallO.map(v=>`<label><input type="radio" name="rr.${o[0]}" data-rr="${o[0]}" value="${v[0]}" ${sel[o[0]]===v[0]?'checked':''}><span>${v[1]}</span></label>`).join('')}</div></div>`).join('');
  return `<div class="ov top"><div class="ovi" style="align-items:center;padding:14px"><div class="sheet pop study" role="dialog" aria-modal="true" aria-label="Quick question"><div class="sh"><span class="ib"></span><h3>Quick question</h3><span class="ib"></span></div><div class="sb"><div class="q ${miss?'miss':''}" data-q="recall"><b>${esc(TXT.recallQ)}</b><div class="rrows">${opts}</div></div></div><div class="sf"><span></span><button class="btn" data-act="recall-next">Next${ic('arrowR')}</button></div></div></div></div>`;
}
function pmenuSheet(){const h=A.sheet.id;return sheetShell('Account options',`<div><button class="mi" data-act="m-block-acc" data-k="${esc(h)}">${ic('user')}Block @${esc(h)}</button><button class="mi red" data-act="rep-acc" data-k="${esc(h)}">${ic('comment')}Report account</button></div>`)}
function bannerHTML(){return `<div class="fxw"><button class="banner" data-act="banner">${av('Sam Rivera',205,40)}<span class="bt"><b>Sam Rivera · now</b><span>${esc(SCEN[P.cell.violation].friend)}</span></span></button></div>`}

