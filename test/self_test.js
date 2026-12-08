// End to end with a real face upload (test/face_test.jpg, local only). Checks scene composite appears in the feed.
const {chromium}=require('/home/claude/.npm-global/lib/node_modules/playwright');
(async()=>{
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true});const p=await ctx.newPage();const errs=[];
p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))errs.push(m.text())});
const cell=process.argv[2]||'direct.A2.B2';
await p.goto((process.env.PBURL||'http://localhost:8801/index.html')+'?cell='+cell);
await p.fill('[data-set="age.year"]','1990');await p.check('[data-set="consent.agree"]');await p.click('[data-act=consent]');
await p.waitForSelector('text=Your experience with AI');
for(const k of ['gen','deep','edit','mod'])await p.check(`input[name="pre.${k}"][value="3"]`);await p.check('[data-enc="none"]');await p.check('input[name="pre.legal"][value="3"]');
await p.click('[data-act=nav-next]');await p.locator('input[name="techPick"]').first().check();await p.click('[data-act=nav-next]');await p.click('[data-act=nav-next]').catch(()=>{});
await p.locator('input[value="self"]').check();
await p.setInputFiles('#file','test/face_test.jpg');await p.waitForSelector('#alt');await p.check('#alt');
await p.click('[data-act=setup-go]');await p.waitForSelector('[data-act=cut-ok]:not([disabled])',{timeout:30000});await p.screenshot({path:'test/self_cut.png'});await p.click('[data-act=cut-adj][data-k="1"]');await p.waitForSelector('[data-act=cut-ok]:not([disabled])');await p.click('[data-act=cut-ok]');await p.waitForSelector('text=Your scenario and your task');await p.screenshot({path:'test/self_brief.png'});await p.click('[data-act=brief-go]');await p.waitForSelector('.tabs');
await p.waitForTimeout(9400);await p.waitForSelector('[data-post=TARGET]',{state:'attached'});
await p.locator('[data-post=TARGET]').scrollIntoViewIfNeeded();await p.waitForTimeout(500);
await p.screenshot({path:'test/self_'+cell.replace(/\./g,'_')+'.png'});
await p.evaluate(()=>window.__PB.setScreen('explore'));await p.click('[data-act=sb-open]');await p.click('[data-act=sb-case][data-k=scene]');await p.waitForTimeout(800);await p.screenshot({path:'test/self_lab0.png'});
for(let i=0;i<3;i++)await p.click('[data-act=sb-next]');await p.click('[data-act=sb-next]');await p.waitForSelector('[data-act=sb-finish]');await p.waitForTimeout(800);await p.screenshot({path:'test/self_labres.png'});
const imgs=await p.evaluate(()=>[...document.querySelectorAll('.feed img, img')].filter(i=>i.complete&&i.naturalWidth>50).length);console.log('loaded imgs',imgs);
const s=await p.evaluate(()=>{const x=window.__PB.summary();return [x.scene_id,x.cutout_method]});
console.log(cell,'scene',s[0],'cutout',s[1],'ERRORS',errs);await b.close()})();
