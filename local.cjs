'use strict';
const http=require('http'),fs=require('fs'),path=require('path'),cp=require('child_process');
if(!process.env.ADMIN_PASSWORD||process.env.ADMIN_PASSWORD.length<12){console.error('Set ADMIN_PASSWORD (at least 12 characters) before starting.');process.exit(1)}
process.env.LOCAL_STUDIO='1';const app=require('./site/publisher.cjs'),root=path.join(__dirname,'dist');cp.execFileSync(process.execPath,[path.join(__dirname,'build.cjs')],{stdio:'inherit'});cp.execFileSync(process.execPath,[path.join(__dirname,'site/pdf.cjs')],{stdio:'inherit'});
http.createServer((req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;if(pathname.replace(/\/$/,'')==='/api/papers')return app(req,res);
 let name=path.resolve(root,'.'+decodeURIComponent(pathname));if(name!==root&&!name.startsWith(root+path.sep)){res.writeHead(403);return res.end()}
 if(fs.existsSync(name)&&fs.statSync(name).isDirectory())name=path.join(name,'index.html');if(!fs.existsSync(name)){res.statusCode=404;name=path.join(root,'404.html')}
 const types={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.xml':'application/xml','.txt':'text/plain','.pdf':'application/pdf','.ttf':'font/ttf','.woff2':'font/woff2'};res.setHeader('Content-Type',types[path.extname(name)]||'application/octet-stream');fs.createReadStream(name).pipe(res);
}).listen(8765,'127.0.0.1',()=>console.log('Studio http://127.0.0.1:8765/studio/'));
