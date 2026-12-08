// Fails if any file in photos/feed is not listed in photos/feed.json or credits.csv, or if a face_test file exists.
const fs=require('fs');const j=JSON.parse(fs.readFileSync('photos/feed.json'));
const listed=new Set(j.feed.map(p=>p.file).concat(j.standin?[j.standin]:[]));
const cred=fs.readFileSync('photos/credits.csv','utf8');
let bad=0;
for(const f of fs.readdirSync('photos/feed')){const r='feed/'+f;if(!listed.has(r)){console.log('NOT IN MANIFEST',r);bad++}if(!cred.includes(r)){console.log('NO CREDIT',r);bad++}if(/face_test/.test(f)){console.log('TEST FACE',f);bad++}}
const sc=JSON.parse(fs.readFileSync('photos/scenes.json'));const sl=new Set([].concat(sc.A2,sc.A3));
for(const f of fs.readdirSync('photos/scenes')){if(!sl.has(f)){console.log('SCENE NOT IN scenes.json',f);bad++}}
for(const f of sl){if(!fs.existsSync('photos/scenes/'+f)){console.log('MISSING SCENE',f);bad++}}
console.log(bad?'FAIL':'OK',listed.size,'files');process.exit(bad?1:0);
