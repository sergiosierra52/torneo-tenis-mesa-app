import http from 'http'; import fs from 'fs';
http.createServer((q,r)=>{ if(q.method==='POST'){const n=q.url.replace(/[^\w.-]/g,'');const c=[];q.on('data',d=>c.push(d)).on('end',()=>{fs.writeFileSync('out_'+n,Buffer.concat(c));r.end('ok')});return;}
 const f=q.url.split('?')[0]==='/'?'index.html':q.url.split('?')[0].slice(1).replace(/[^\w.-]/g,''); try{r.setHeader('cache-control','no-store');r.setHeader('content-type',f.endsWith('.js')?'text/javascript':'text/html');r.end(fs.readFileSync(f))}catch{r.statusCode=404;r.end()} }).listen(4997,'127.0.0.1');
