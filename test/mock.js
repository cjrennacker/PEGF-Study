const http=require('http'),fs=require('fs');
const posts=[];let assigns=0;
http.createServer((q,r)=>{
  r.setHeader('Access-Control-Allow-Origin','*');
  if(q.method==='POST'){let b='';q.on('data',c=>b+=c);q.on('end',()=>{posts.push(JSON.parse(b));r.end('{"ok":true}')});return}
  if(q.url.includes('assign')){assigns++;r.setHeader('Content-Type','application/json');return r.end(JSON.stringify({ok:true,cell:'direct.A3.B4'}))}
  if(q.url==='/dump'){return r.end(JSON.stringify({posts,assigns}))}
  r.end('{"ok":true}')}).listen(8802);
