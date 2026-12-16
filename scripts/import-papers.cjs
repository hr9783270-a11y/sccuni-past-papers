'use strict';
const fs=require('node:fs'),path=require('node:path'),yauzl=require('yauzl');
const m=require('../site/model.cjs');
const root=path.resolve(__dirname,'..'),inbox=path.join(root,'incoming-papers'),dest=path.join(root,'data','papers');
const maxFile=5*1024*1024,maxTotal=100*1024*1024,maxEntries=2000;
const replace=process.argv.includes('--replace');
const ids=p=>[p.boardId,p.classKey,p.subject,p.year,p.session||'annual',p.group].map(x=>String(x).trim().toLowerCase()).join('|');
const canonical=x=>JSON.stringify(x,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a.localeCompare(b))):v);
function readZip(file,accept){
 return new Promise((resolve,reject)=>{
  yauzl.open(file,{lazyEntries:true,validateEntrySizes:true},(err,z)=>{
   if(err)return reject(err);
   let count=0,bytes=0,finished=false;
   const fail=e=>{if(finished)return;finished=true;z.close();reject(e)};
   z.on('error',fail);z.on('end',()=>{if(!finished){finished=true;resolve(count)}});
   z.on('entry',e=>{
    const name=e.fileName;
    if(!/\.json$/i.test(name)||name.startsWith('__MACOSX/')||path.posix.basename(name).startsWith('._'))return z.readEntry();
    if(++count>maxEntries||e.uncompressedSize>maxFile||(bytes+=e.uncompressedSize)>maxTotal)return fail(Error('ZIP exceeds import limits. Split it into smaller archives.'));
    z.openReadStream(e,(err,s)=>{
     if(err)return fail(err);
     let chunks=[],size=0;
     s.on('data',b=>{size+=b.length;if(size>maxFile){s.destroy();fail(Error('JSON entry exceeds 5 MB'));return}chunks.push(b)});
     s.on('error',fail);s.on('end',()=>{if(finished)return;try{accept(Buffer.concat(chunks).toString('utf8'),path.basename(file)+' / '+name);z.readEntry()}catch(err){fail(err)}});
    })
   });z.readEntry();
  })
 })
}
async function main(){
 fs.mkdirSync(inbox,{recursive:true});fs.mkdirSync(dest,{recursive:true});
 let items=fs.readdirSync(inbox,{withFileTypes:true}).filter(e=>e.isFile()&&!e.name.startsWith('.')&&/\.(json|zip)$/i.test(e.name)).map(e=>e.name).sort(),found=new Map,issues=[];
 if(!items.length){console.log('No files in incoming-papers. Copy your JSON files or ZIP archives there first.');return;}
 function accept(raw,label){try{
  let data=JSON.parse(raw.replace(/^\uFEFF/,'')),list=m.adapt(data);if(!list.length)throw Error('No paper records found.');
  for(const p of list){let err=m.errors(p);if(err.length){issues.push(label+' ['+(p.id||'unknown ID')+']: '+err.join('; '));continue}
   let n=m.normalize(p),previous=found.get(n.id);
   if(previous&&canonical(previous)!==canonical(n)){issues.push(label+': conflicting records share ID '+n.id);continue}
   found.set(n.id,n);
  }
 }catch(e){issues.push(label+': '+e.message)}}
 for(const name of items){const f=path.join(inbox,name);try{if(/\.zip$/i.test(name)){const count=await readZip(f,accept);if(!count)issues.push(name+': no JSON files found in archive')}else{if(fs.statSync(f).size>maxFile)throw Error('File exceeds 5 MB');accept(fs.readFileSync(f,'utf8'),name)}}catch(e){issues.push(name+': '+e.message)}}
 const existing=m.records(root),byId=new Map(existing.map(p=>[p.id,p])),byMeta=new Map(existing.map(p=>[ids(p),p.id])),writes=[];let unchanged=0;
 for(const [id,p] of found){
  const e=byId.get(id),other=byMeta.get(ids(p));
  if(other&&other!==id){issues.push(id+': same paper/group already exists as '+other+'. Use its existing ID.');continue}
  if(e&&canonical(m.normalize(e))===canonical(p)){unchanged++;continue}
  if(e&&!replace){issues.push(id+': existing record differs. If this is an intentional update, run npm run import -- --replace.');continue}
  if(e&&ids(e)!==ids(p)){issues.push(id+': identifier belongs to a different board/class/subject/year/session/group. Use a new unique ID.');continue}
  byMeta.set(ids(p),id);writes.push(p)
 }
 if(issues.length){console.error('Nothing imported. Fix the following '+issues.length+' issue(s):\n'+issues.map(x=>' - '+x).join('\n'));process.exitCode=1;return}
 for(const p of writes){let target=path.join(dest,p.id+'.json'),tmp=target+'.tmp';fs.writeFileSync(tmp,JSON.stringify(p,null,2)+'\n');fs.renameSync(tmp,target)}
 console.log('Imported '+writes.length+' records; '+unchanged+' unchanged. Files are saved in data/papers/.');
 console.log('Preview locally or commit and push data/papers/ through GitHub Desktop. Vercel builds the public site after your push.');
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
