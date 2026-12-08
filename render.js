const fs=require('fs'),vm=require('vm');
const html=fs.readFileSync('template.html','utf8');
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
const ctx={window:{addEventListener(){}},document:{addEventListener(){}}};
vm.createContext(ctx);
vm.runInContext(script,ctx);
if(process.argv[2]==='seed'){
 fs.writeFileSync('papers.json',vm.runInContext('JSON.stringify(Object.values(PAPERS_DATABASE))',ctx));
}else{
 ctx.papers=JSON.parse(fs.readFileSync(0,'utf8'));
 process.stdout.write(vm.runInContext('papers.map((p,i)=>renderPaper(p,i===0,i===papers.length-1,papers.length)).join("")',ctx));
}
