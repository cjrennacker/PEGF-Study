const {chromium}=require('/home/claude/.npm-global/lib/node_modules/playwright');
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'}).catch(()=>chromium.launch());const p=await b.newPage({viewport:{width:1130,height:1000}});
p.on('pageerror',e=>console.log('ERR',e.message));
const t=Date.now();await p.goto('http://localhost:8801/test/stim.html');await p.waitForFunction('window.done',null,{timeout:60000});console.log('ms',Date.now()-t);await p.screenshot({path:'stim.png'});await b.close()})();
