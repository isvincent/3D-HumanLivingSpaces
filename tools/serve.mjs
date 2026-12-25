// 簡易本機伺服器：node tools/serve.mjs [port]
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),port=+process.argv[2]||5320;
const T={html:'text/html;charset=utf-8',js:'text/javascript;charset=utf-8',css:'text/css;charset=utf-8',json:'application/json',webmanifest:'application/manifest+json',svg:'image/svg+xml',png:'image/png',jpg:'image/jpeg',woff2:'font/woff2',wasm:'application/wasm',md:'text/plain;charset=utf-8'};
http.createServer((q,s)=>{
  let p=decodeURIComponent(new URL(q.url,'http://x').pathname);if(p.endsWith('/'))p+='index.html';
  const f=path.join(root,p);if(!f.startsWith(root)){s.writeHead(403);return s.end();}
  fs.readFile(f,(e,b)=>{if(e){s.writeHead(404);return s.end('404');}s.writeHead(200,{'Content-Type':T[f.split('.').pop()]||'application/octet-stream','Cache-Control':'no-store'});s.end(b);});
}).listen(port,'127.0.0.1',()=>console.log(`http://localhost:${port}/`));
