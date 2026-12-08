// Reads the mock endpoint dump and checks what was sent. Usage: node test/payload_check.js
const http=require('http');
http.get('http://localhost:8802/dump',r=>{let b='';r.on('data',c=>b+=c);r.on('end',()=>{
  const d=JSON.parse(b),s=JSON.stringify(d.posts);
  const types={};d.posts.forEach(p=>types[p.type]=(types[p.type]||0)+1);
  const sb=d.posts.filter(p=>p.type==='rows');
  console.log('posts',d.posts.length,JSON.stringify(types),'assigns',d.assigns);
  console.log('data:image in payloads:',/data:image/.test(s),' base64 blobs over 2kB:',(s.match(/[A-Za-z0-9+\/]{2000,}/g)||[]).length);
  console.log('sandbox rows',sb.length,'row types',[...new Set(sb.map(p=>p.rows[0].row_type))].join(','),'sheet',[...new Set(sb.map(p=>p.sheet))].join(','));
  const sums=d.posts.filter(p=>p.type==='summary');const last=sums[sums.length-1];
  console.log('last summary keys',last?Object.keys(last.row).length:0,'status',last&&last.row.status,'birth_year',last&&last.row.birth_year,'sb_runs',last&&last.row.sb_runs);
  console.log('token sent:',d.posts.every(p=>p.token));
})});
