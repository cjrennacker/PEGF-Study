// Composites test_face.jpg (local only, never shipped) into every scene and saves PNGs to test/scenes_out/
const {chromium}=require('/home/claude/.npm-global/lib/node_modules/playwright');
const fs=require('fs');fs.mkdirSync('test/scenes_out',{recursive:true});
(async()=>{
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:390,height:844}});const errs=[];
p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://localhost:8801/index.html?cell=direct.A2.B2');await p.waitForTimeout(1200);
const face='data:image/jpeg;base64,'+fs.readFileSync('test/face_test.jpg').toString('base64');
const r=await p.evaluate(async(face)=>{
  const {loadImg,prepCut,scenes,selfieAt}=__PB.cut,P=__PB.P,SCENES=scenes();const t0=performance.now();
  const im=await loadImg(face);P.srcCanvas=IMG.cover(im,540,675,.3);P.pid='tst';
  const cut=await prepCut();const tcut=Math.round(performance.now()-t0);
  const out={method:P.cutMethod,tcut,imgs:{}};
  window.__cut=cut;
  for(const v of ['A2','A3'])for(const f of SCENES[v]){
    const sc=await loadImg('photos/scenes/'+f);
    out.imgs[f]=selfieAt(sc,cut,{seed:7,ad:v==='A3'}).toDataURL('image/jpeg',.9);
  }
  out.cutPng=cut.toDataURL('image/png');
  out.scenes=JSON.stringify(SCENES);
  return out;
},face);
console.log('method',r.method,'ms',r.tcut,'scenes',r.scenes.length);
for(const [f,u] of Object.entries(r.imgs))fs.writeFileSync('test/scenes_out/'+f.replace('.jpg','')+'_c.jpg',Buffer.from(u.split(',')[1],'base64'));
fs.writeFileSync('test/scenes_out/cutout.png',Buffer.from(r.cutPng.split(',')[1],'base64'));
console.log('ERRORS',errs);await b.close()})();
