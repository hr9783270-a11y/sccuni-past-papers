'use strict';
const fs=require('fs'),path=require('path'),http=require('http');
const dist=path.resolve(__dirname,'../dist'),manifest=JSON.parse(fs.readFileSync(path.join(dist,'pdf-manifest.json'),'utf8'));
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'application/javascript','.woff2':'font/woff2','.pdf':'application/pdf'};
async function main(){
 const puppeteer=(await import('puppeteer-core')).default;
 let executablePath=process.env.CHROME_PATH,args=['--no-proxy-server'];
 if(!executablePath&&process.platform!=='linux'){const roots=[process.env.PROGRAMFILES,process.env['PROGRAMFILES(X86)'],process.env.LOCALAPPDATA].filter(Boolean);const candidates=process.platform==='win32'?roots.flatMap(r=>[path.join(r,'Google','Chrome','Application','chrome.exe'),path.join(r,'Microsoft','Edge','Application','msedge.exe')]):['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'];executablePath=candidates.find(f=>fs.existsSync(f));if(!executablePath)throw Error('Install Chrome or Edge, or set CHROME_PATH to your browser executable.');}
 if(!executablePath){const chromium=(await import('@sparticuz/chromium')).default;executablePath=await chromium.executablePath();args=[...chromium.args,...args];}
 const server=http.createServer((req,res)=>{try{const uri=new URL(req.url,'http://localhost').pathname,p=path.resolve(dist,'.'+decodeURIComponent(uri));if(p!==dist&&!p.startsWith(dist+path.sep)){res.writeHead(403);return res.end()}let f=fs.statSync(p).isDirectory()?path.join(p,'index.html'):p;res.setHeader('Content-Type',types[path.extname(f)]||'application/octet-stream');res.setHeader('Cache-Control','public, max-age=31536000, immutable');fs.createReadStream(f).pipe(res)}catch{res.writeHead(404);res.end()}});
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
 let browser;
 try{
  browser=await puppeteer.launch({args,executablePath,headless:true});
  const page=await browser.newPage();await page.setViewport({width:1600,height:1000,deviceScaleFactor:1});
  let index=0;for(const item of manifest){
   const response=await page.goto('http://127.0.0.1:'+server.address().port+item.route,{waitUntil:'networkidle0',timeout:60000});if(!response?.ok())throw Error('Page not found: '+item.route);
   const sheets=await page.evaluate(async()=>{await document.fonts.load('24px "Jameel Noori Nastaleeq Regular"','اردو');await document.fonts.ready;if(!document.fonts.check('24px "Jameel Noori Nastaleeq Regular"','اردو'))throw Error('Urdu font failed to load');window.prepareExamPrint?.();return [...document.querySelectorAll('.paper-page')].map(p=>({height:p.scrollHeight,scale:p.style.getPropertyValue('--print-scale')}))});
   if(!sheets.length)throw Error('No exam sheets: '+item.route);
   const pdf=await page.pdf({path:path.join(dist,item.file),format:'A4',printBackground:true,preferCSSPageSize:true,displayHeaderFooter:false,waitForFonts:true,timeout:60000});
   const count=(Buffer.from(pdf).toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length;if(count!==sheets.length)throw Error(item.file+' expected '+sheets.length+' pages, got '+count);
   console.log('PDF '+(++index)+'/'+manifest.length+': '+item.file+' ('+sheets.length+' sheets)');
  }
 }finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve))}
}
main().catch(e=>{console.error(e);process.exitCode=1});
