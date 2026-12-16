'use strict';
const crypto=require('crypto'),fs=require('fs'),path=require('path');
const {adapt,errors,normalize,records,metadata}=require('./model.cjs');
const ROOT=path.resolve(__dirname,'..');
const repo=()=>process.env.GITHUB_REPOSITORY||'hr9783270-a11y/sccuni-past-papers';
const branch=()=>process.env.GITHUB_BRANCH||'main';
const digest=x=>crypto.createHash('sha256').update(String(x)).digest();
// Temporary reviewer credential; only its digest is stored. ADMIN_PASSWORD overrides it.
const REVIEW_HASH=Buffer.from('5b660626bf5d171d8987176fbca62aba1e0669475f06b0a797cf5a40deb693ce','hex');
function authorized(req){const secret=process.env.ADMIN_PASSWORD;if(secret&&secret.length<12)return false;const token=(req.headers.authorization||'').replace(/^Bearer /i,'');return crypto.timingSafeEqual(digest(token),secret?digest(secret):REVIEW_HASH);}
async function github(endpoint,method='GET',body){const res=await fetch('https://api.github.com/repos/'+repo()+endpoint,{method,headers:{Authorization:'Bearer '+process.env.GITHUB_TOKEN,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});let v=await res.json();if(!res.ok)throw Error('GitHub '+res.status+': '+(v.message||'Request failed'));return v}
function inspect(input){const ps=adapt(input);if(ps.length>80)throw Error('Maximum 80 groups per batch. Split large imports.');return ps.map(p=>({...metadata(p),paper:p}))}
async function publish(ps){
 if(!process.env.GITHUB_TOKEN)throw Error('GITHUB_TOKEN is not configured. Add a fine-grained token in Vercel before publishing.');
 const ref=await github('/git/ref/heads/'+encodeURIComponent(branch()));
 const head=await github('/git/commits/'+ref.object.sha);
 const tree=await github('/git/trees','POST',{base_tree:head.tree.sha,tree:ps.map(p=>({path:'data/papers/'+p.id+'.json',mode:'100644',type:'blob',content:JSON.stringify(p,null,2)+'\n'}))});
 const commit=await github('/git/commits','POST',{message:'Publish '+ps.length+' exam paper record'+(ps.length===1?'':'s')+' from Sccuni Studio',tree:tree.sha,parents:[head.sha]});
 await github('/git/refs/heads/'+encodeURIComponent(branch()),'PATCH',{sha:commit.sha,force:false});
 return {commit:commit.sha,url:'https://github.com/'+repo()+'/commit/'+commit.sha,notice:'Saved to GitHub. Vercel will rebuild when connected to this branch.'}
}
async function handler(req,res){
 const send=(status,obj)=>{res.statusCode=status;res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.end(JSON.stringify(obj))};
 if(process.env.ADMIN_PASSWORD&&process.env.ADMIN_PASSWORD.length<12)return send(503,{error:'Studio is not configured. Set ADMIN_PASSWORD (12+ characters) in the server environment.'});
 if(!authorized(req))return send(401,{error:'Incorrect studio password.'});
 try{
  if(req.method==='GET'){let pending=[];const draft=path.join(ROOT,'data/in-review.json');if(fs.existsSync(draft)){try{pending=inspect(JSON.parse(fs.readFileSync(draft,'utf8')))}catch{}}return send(200,{papers:records(ROOT).map(metadata),pending,mode:process.env.LOCAL_STUDIO==='1'?'local':process.env.GITHUB_TOKEN?'github':'preview',repo:repo(),branch:branch()})}
  if(req.method!=='POST')return send(405,{error:'Method not allowed.'});
  let body=req.body;
  if(body===undefined){let chunks=[],len=0;for await(const chunk of req){len+=chunk.length;if(len>3500000)return send(413,{error:'Upload is too large. Split into smaller batches.'});chunks.push(chunk)}body=Buffer.concat(chunks).toString('utf8')}
  if(typeof body==='string')body=JSON.parse(body);
  if(!body||!Array.isArray(body.papers)||body.papers.length===0)return send(400,{error:'Choose at least one JSON paper.'});
  const reviewed=inspect(body.papers);
  if(body.action==='validate')return send(200,{records:reviewed});
  if(body.action!=='publish')return send(400,{error:'Unknown action.'});
  if(reviewed.some(r=>r.errors.length))return send(422,{error:'Some records require review. Nothing was published.',records:reviewed});
  if(new Set(reviewed.map(p=>p.id)).size!==reviewed.length)return send(422,{error:'Duplicate paper IDs in this batch.'});
  const normalized=reviewed.map(x=>normalize(x.paper));
  // Do not create duplicate records for a board/class/subject/year/session/group identity.
  const idkey=p=>[p.boardId,p.classKey,p.subject,p.year,p.session||'annual',p.group].map(x=>String(x).trim().toLowerCase()).join('|');
  const known=new Map(records(ROOT).map(p=>[idkey(p),p.id]));
  for(let p of normalized){const existing=known.get(idkey(p));if(existing&&existing!==p.id)return send(409,{error:'A paper with this metadata already exists as '+existing+'. Use that ID to replace it.'});known.set(idkey(p),p.id)}
  if(process.env.LOCAL_STUDIO==='1'){
   const dir=path.join(ROOT,'data/papers');fs.mkdirSync(dir,{recursive:true});for(const p of normalized)fs.writeFileSync(path.join(dir,p.id+'.json'),JSON.stringify(p,null,2)+'\n');
   require('child_process').execFileSync(process.execPath,[path.join(ROOT,'build.cjs')],{cwd:ROOT});if(process.env.SKIP_PDF!=='1')require('child_process').execFileSync(process.execPath,[path.join(ROOT,'site/pdf.cjs')],{cwd:ROOT});
   return send(200,{published:normalized.length,notice:'Saved locally and rebuilt. Commit data/papers/ to GitHub to deploy.'});
  }
  const result=await publish(normalized);return send(200,{published:normalized.length,...result});
 }catch(e){return send(400,{error:e.message||'Request failed.'})}
}
module.exports=handler;module.exports.inspect=inspect;module.exports.authorized=authorized;
