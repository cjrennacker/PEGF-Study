const {chromium}=require('/home/claude/.npm-global/lib/node_modules/playwright');
const URL=process.env.PBURL||'http://localhost:8801/index.html';
const errs=[],fails=[];const ok=(c,m)=>{if(!c)fails.push(m)};
(async()=>{
const b=await chromium.launch();
async function ctxPage(vp,q){const ctx=await b.newContext({viewport:vp,hasTouch:vp.width<500});const p=await ctx.newPage();
  p.on('pageerror',e=>errs.push(q+' '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))errs.push(q+' console '+m.text())});
  await p.goto(URL+'?'+q);return {ctx,p}}
const cy=new Date().getFullYear();
async function consent(p,year,month,day){
  await p.fill('[data-set="age.year"]',String(year));
  if(month){await p.selectOption('[id="age.month"]',String(month));await p.fill('[id="age.day"]',String(day))}
  await p.check('[data-set="consent.agree"]');await p.click('[data-act=consent]');
}
/* ---------- under 18 ---------- */
{const {ctx,p}=await ctxPage({width:390,height:844},'cell=direct.A2.B2');
 await consent(p,cy-17);await p.waitForTimeout(300);
 ok((await p.textContent('body')).includes('do not qualify'),'under-18 not screened out');
 ok((await p.evaluate(()=>window.__PB.P.status))==='ineligible_age','status ineligible_age');
 await ctx.close()}
{ // exactly 18 today is eligible; tomorrow is not
 const t=new Date(),tm=new Date(t.getTime()+864e5);
 let r=await ctxPage({width:390,height:844},'cell=direct.A2.B2');await consent(r.p,cy-18,t.getMonth()+1,t.getDate());await r.p.waitForTimeout(300);
 ok((await r.p.evaluate(()=>window.__PB.P.screen))==='pretest','18 today should pass');await r.ctx.close();
 r=await ctxPage({width:390,height:844},'cell=direct.A2.B2');await consent(r.p,cy-18,tm.getMonth()+1,tm.getDate());await r.p.waitForTimeout(300);
 ok((await r.p.evaluate(()=>window.__PB.P.screen))==='ineligible','18 tomorrow should fail');await r.ctx.close();
}
async function full(cell,vp,shot,skipMode){
  const {ctx,p}=await ctxPage(vp,'cell='+cell);const S=async n=>{if(shot){await p.waitForTimeout(450);await p.screenshot({path:'test/'+shot+'_'+n+'.png'})}};
  const next=async()=>{await p.click('[data-act=nav-next]');if(await p.locator('[data-act=skip-go]').count()){ok(skipMode,'unexpected popup '+await p.evaluate(()=>window.__PB.P.screen));await p.click('[data-act=skip-go]')}};
  await consent(p,1990);await p.waitForSelector('text=Your experience with AI');
  if(!skipMode){for(const k of ['gen','deep','edit','mod'])await p.check(`input[name="pre.${k}"][value="3"]`);await p.check('[data-enc="none"]');await p.check('input[name="pre.legal"][value="3"]')}
  await next();
  if(!skipMode)await p.locator('input[name="techPick"]').first().check();
  await S('overview');await next();
  await p.locator('input[value="standin"]').check();await p.click('[data-act=setup-go]');await S('brief');
  await p.click('[data-act=brief-go]');await p.waitForSelector('.tabs');
  // not above the fold
  await p.waitForTimeout(9400);await p.waitForSelector('[data-post=TARGET]',{state:'attached'});
  const top=await p.locator('[data-post=TARGET]').evaluate(e=>e.getBoundingClientRect().top+scrollY);
  ok(top>vp.height,'target is above the fold ('+Math.round(top)+' vs '+vp.height+') '+cell+' '+vp.width);
  const tabPos=await p.locator('.tabs').evaluate(e=>{const r=e.getBoundingClientRect();return [Math.round(r.bottom),innerHeight]});
  ok(tabPos[0]===tabPos[1],'tabs not at bottom '+tabPos);
  await S('home');
  // banner -> thread, DM requests, report message, block
  await p.click('[data-act=banner]');await p.waitForSelector('#msgi');await p.fill('#msgi','thanks, looking');await p.press('#msgi','Enter');
  await p.click('[data-act=pop]');await p.click('[data-act=inbox]');await p.locator('[data-act=thread][data-k=req]').click().catch(async()=>{await p.locator('.urow').last().click()});
  await p.locator('[data-act=msg-menu]').first().click();await p.click('[data-act=msg-report]');await p.click('[data-act=msg-reason][data-k=spam]');await p.click('[data-act=msg-submit]');await S('msgreport');
  await p.click('[data-act=block-user]');await p.waitForTimeout(300);
  await p.click('[data-act=pop]').catch(()=>{});await p.click('[data-act=tab][data-k=home]').catch(()=>{});
  // remix
  await p.click('[data-act=tab][data-k=home]');
  await p.locator('[data-post]:not([data-post=TARGET]) [data-act=remix]').first().click();await p.waitForSelector('[data-studio-main]');
  const lab=await p.locator('.sp .chip').first().textContent();ok(/Photo of: @/.test(lab),'remix chip '+lab);
  for(const st of ['oil','water','sketch','stylized','realistic','cartoon','action','cinema','fantasy']){
    await p.click('[data-act=style][data-k='+st+']');await p.click('[data-act=gen]');await p.waitForSelector('[data-act=res-post]',{timeout:15000});
    if(st==='cinema')await S('video');await p.click('[data-act=res-discard]');}
  await p.click('[data-act=style][data-k=oil]');await p.click('[data-act=gen]');await p.waitForSelector('[data-act=res-post]');await p.click('[data-act=res-post]');
  // prompt only
  await p.click('[data-act=tab][data-k=studio]');await p.fill('#prompt','something cinematic');
  ok(!(await p.locator('[data-act=gen]').isDisabled()),'prompt-only gen disabled');await p.click('[data-act=gen]');await p.waitForSelector('[data-act=res-discard]');await p.click('[data-act=res-discard]');
  await p.click('[data-act=tab][data-k=home]');
  // find target by scrolling, open its menu, report
  await p.locator('[data-post=TARGET]').scrollIntoViewIfNeeded();
  await p.locator('[data-post=TARGET] [data-act=menu]').click();await p.click('[data-act=rep-open]');
  await p.waitForSelector('.rr');await S('report');
  const direct=cell.startsWith('direct');
  await p.click('[data-act=rep-pick][data-k='+(direct?'like':'ip')+']');
  for(const n of await p.evaluate(()=>[...new Set([...document.querySelectorAll('.rr input[type=radio]')].map(r=>r.name))]))await p.locator(`.rr input[name="${n}"]`).first().evaluate(e=>e.closest('label').click());
  for(const t of await p.locator('textarea[data-ft]').all())await t.fill('This is me and I did not agree.');
  for(const t of await p.locator('input[data-fc]').all())await t.check();
  await p.waitForTimeout(300);await p.click('[data-act=rep-submit]');await p.click('[data-act=rep-done]');await S('outcome');
  await p.click('[data-act=out-go]');await p.waitForSelector('[data-act=recall-next]');
  const gone=await p.evaluate(()=>window.__PB.A.removed);
  await S('recall');
  if(skipMode){await p.click('[data-act=recall-next]');await p.waitForSelector('[data-act=skip-go]');await S('popup');await p.click('[data-act=skip-go]')}
  else{const truth=await p.evaluate(()=>window.__PB.P.cell.remed);const T={B1:[],B2:['removed'],B3:['removed','suspended'],B4:['removed','suspended','evidence']}[truth];
        for(const k of ['removed','suspended','evidence'])await p.check('[data-rr='+k+'][value='+(T.includes(k)?'yes':'no')+']');await p.click('[data-act=recall-next]')}
  await p.waitForSelector('text=What happened to Alex');
  if(!skipMode){await p.locator('input[name="comp.c1"]').first().check()}await next();
  if(!skipMode){for(const k of ['accept','acceptP','desir'])await p.locator(`input[name="dv.${k}"]`).nth(1).check();for(const j of ['j1','j2','j3'])await p.locator(`input[name="dv.${j}"][value="3"]`).check()}
  await next();
  if(!skipMode){await p.fill('#why','Because it was me.');for(const k of ['p_clear','p_fit','p_conf'])await p.locator(`input[name="proc.${k}"][value="4"]`).check();await p.selectOption('[id="demo.prior"]',{index:1})}
  await next();
  if(!skipMode)await p.locator('input[name="demo.alexg"]').first().check();
  await next();
  if(!skipMode){await p.selectOption('[id="demo.gender"]',{index:1});await p.selectOption('[id="demo.orient"]',{index:1})}
  // back button keeps answers
  await p.click('[data-act=nav-back]');await p.waitForSelector('text=One more question');await next();await p.waitForSelector('text=About you');
  if(!skipMode)ok((await p.locator('[id="demo.gender"]').inputValue())!=='','back lost answer');
  await next();
  await S('debrief');await p.click('[data-act=deb-go]');await p.click('[data-prot=remix]');await p.click('[data-act=prot-go]');
  await S('explore');
  await p.click('[data-act=sb-open]');await S('lab');
  await p.click('[data-act=sb-case][data-k=scene]');await S('wiz0');
  await p.click('[data-act=sb-set][data-k="actor:friend"]');await p.click('summary:has-text("backstory")');await p.fill('#sb-story','A bored classmate.');await p.click('[data-act=sb-next]');await S('wiz1');
  await p.click('[data-act=sb-set][data-k="labeled:1"]');await p.click('[data-act=sb-next]');
  await p.click('[data-act=sb-tog][data-k=vis]');await p.click('[data-act=sb-next]');
  await p.click('[data-act=sb-set][data-k="resp:B4"]');await p.click('[data-act=sb-set][data-k="speed:0.5"]');await p.click('[data-act=sb-set][data-k="support:human"]');await S('wiz3');
  await p.click('[data-act=sb-next]');await p.waitForSelector('[data-act=sb-finish]');await S('result');
  await p.click('[data-act=sb-edit]');await p.click('[data-act=sb-next]');await p.click('[data-act=sb-next]');await p.click('[data-act=sb-next]');await p.click('[data-act=sb-next]');await p.click('[data-act=sb-finish]');
  await p.click('[data-act=sb-case][data-k=ad]');await p.click('[data-act=sb-next]');await p.click('[data-act=sb-next]');await p.click('[data-act=sb-tog][data-k=vis]');await p.click('[data-act=sb-next]');await p.click('[data-act=sb-next]');await S('result_prevented');await p.click('[data-act=sb-finish]');
  await p.click('[data-act=finish]');await p.waitForSelector('textarea.log');
  const sw=await p.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);ok(sw[0]<=sw[1],'horizontal scroll '+sw);
  const sum=await p.evaluate(()=>window.__PB.summary());
  const ev=await p.evaluate(()=>window.__PB.P.events.length);
  console.log(cell,vp.width,skipMode?'SKIP':'FULL','status',sum.status,'task',sum.task_complete,'clicks',sum.app_clicks,'views',sum.views_visited,'recall',sum.recall_truth+'/'+sum.recall_response,sum.recall_exact,'skipped',sum.skipped_questions,'msgrep',sum.message_reports,sum.message_blocks,'remix',sum.remix_clicks,'sb',sum.sb_runs,sum.sb_cases_completed,sum.sb_goals_met,'ev',ev,'removed',gone);
  ok(sum.message_reports===1&&sum.message_blocks===1,'msg counters');ok(sum.remix_clicks>=1,'remix counter');ok(sum.sb_runs>=3,'sb runs');
  ok(skipMode?sum.skipped_questions>0:sum.skipped_questions===0,'skip count');
  await ctx.close();
}
const only=process.argv[2];
const RUNS=[['status_quo.A2.B1',{width:390,height:844},'m_sq',false],['direct.A3.B4',{width:390,height:844},'m_dr',true],['direct.A2.B3',{width:1280,height:800},'d_dr',false],['status_quo.A3.B2',{width:360,height:740},null,false]];
for(let i=0;i<RUNS.length;i++){if(only==null||+only===i)await full(...RUNS[i])}
console.log('ERRORS',errs);console.log('FAILS',fails);await b.close()})();
