'use strict';
const fs=require('fs'),path=require('path');
const classes=['9th','10th','11th','12th'];
const classLabel=k=>({9:'9th Class (SSC-I)',10:'10th Class (SSC-II)',11:'11th Class (1st Year / HSSC-I)',12:'12th Class (2nd Year / HSSC-II)'}[parseInt(k)]||k);
const slug=s=>String(s??'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rich=s=>esc(s).replace(/&lt;(\/?(?:b|strong|i|em|sup|sub)|br\s*\/?|\/span)&gt;/gi,'<$1>').replace(/&lt;span class=&quot;frac&quot;&gt;/gi,'<span class="frac">');
const section=(p,k)=>p[k]||{};
const key=p=>[p.classKey+'-class',slug(p.subject),slug(p.boardId),String(p.year),slug(p.session||'annual')].join('/');
const href=p=>'/past-papers/'+key(p)+'/';
const legacy=p=>[p.boardId,p.classKey,p.subject,p.year,p.session||'annual'].map(slug).join('-');
const isObject=v=>v&&typeof v==='object'&&!Array.isArray(v);
function flags(x){if(!x||typeof x!=='object')return false;if(x.reviewRequired===true||(Array.isArray(x.flags)&&x.flags.includes('reviewRequired')))return true;return Object.values(x).some(flags)}
function adapt(input){
 const arr=Array.isArray(input)?input:input?.papers||[input];
 return arr.flatMap(w=>{
  if(!isObject(w))throw Error('Every paper must be a JSON object.');
  if(!Array.isArray(w.groups))return [w];
  // Support year bundles containing full records and paired English/Urdu variants.
  if(w.groups.every(g=>Array.isArray(g.papers)))return w.groups.flatMap(g=>g.papers.map(p=>({...w,...g,...p,groups:undefined,papers:undefined})));
  const grouped=new Map;
  for(const g of w.groups){let k=g.group||'Group I';if(!grouped.has(k))grouped.set(k,[]);grouped.get(k).push(g)}
  return [...grouped].map(([group,list])=>{
   let en=list.find(g=>g.medium==='en')||list[0],ur=list.find(g=>g.medium==='ur');
   let merge=(a,b)=>{if(Array.isArray(a))return a.map((v,i)=>merge(v,Array.isArray(b)?b.find(z=>z?.no!=null&&v?.no===z.no)||b[i]:undefined));if(isObject(a)){let x={...a};for(let [k,v] of Object.entries(a))if(typeof v==='object'&&v!==null)x[k]=merge(v,b?.[k]);if(b&&typeof b==='object'){for(const [k,v] of Object.entries(b))if((k==='ur'||k.endsWith('Ur'))&&!x[k])x[k]=v; if(!x.ur&&b.en&&'en'in x)x.ur=b.en}return x}return a};
   return {...w,...en,groups:undefined,medium:undefined,group,id:slug([w.id||[w.classKey,w.boardId,w.subject,w.year,w.session||'annual'].join('-'),group].join('-')),objective:merge(en.objective||{},ur?.objective),subjective:merge(en.subjective||{},ur?.subjective),reviewRequired:flags(w)||flags(en)||flags(ur)};
  });
 });
}
function errors(p){
 let e=[];if(!isObject(p))return ['Not a paper object'];
 for(let k of ['id','boardId','boardName','classKey','subject','group'])if(typeof p[k]!=='string'||!p[k].trim())e.push(k+' is required');
 if(!/^[a-zA-Z0-9_-]{1,160}$/.test(p.id||''))e.push('ID must use letters, numbers, hyphens or underscores');
 if(!classes.includes(p.classKey))e.push('Class must be 9th, 10th, 11th or 12th');
 if(!Number.isInteger(+p.year)||+p.year<1900||+p.year>2100)e.push('Year is invalid');
 if(!slug(p.boardId)||!slug(p.subject)||!slug(p.session||'annual'))e.push('Board, subject or session has no valid slug');
 const o=section(p,'objective'),s=section(p,'subjective'),q=Array.isArray(o.mcqs)?o.mcqs:[],sq=Array.isArray(s.shortQuestions)?s.shortQuestions:[],lq=Array.isArray(s.longQuestions)?s.longQuestions:[];
 if(!Number.isFinite(+o.maxMarks)||+o.maxMarks<=0)e.push('Objective marks missing');
 if(!Number.isFinite(+s.maxMarks)||+s.maxMarks<=0)e.push('Subjective marks missing');
 if(!q.length||q.some(m=>!m?.no||!String(m.en||m.ur||'').trim()||!Array.isArray(m.options)||m.options.length<2||m.options.some(z=>!String(z?.en||z?.ur||'').trim())))e.push('Objective questions/options incomplete');
 if(new Set(q.map(m=>String(m?.no))).size!==q.length)e.push('Duplicate MCQ numbers');
 if(!sq.length&&!lq.length)e.push('Subjective questions missing');
 if([...sq,...lq].some(v=>!Array.isArray(v?.parts)||!v.parts.length||v.parts.some(z=>!String(z?.en||z?.ur||z?.arabicText||'').trim())))e.push('Subjective parts incomplete');
 if(p.practical&&(!Array.isArray(p.practical.questions)||p.practical.questions.some(v=>!Array.isArray(v.parts))))e.push('Practical questions invalid');
 if(flags(p))e.push('Marked review required');
 return [...new Set(e)];
}
function normalize(p){return {...p,year:+p.year,session:p.session||'annual',classLabel:p.classLabel||classLabel(p.classKey),objective:{...p.objective,mcqs:p.objective.mcqs.map(m=>({...m,en:m.en||'',ur:m.ur||'',options:m.options.map(z=>({...z,en:z.en||'',ur:z.ur||''}))}))}}}
function records(root=process.cwd()){
 const all=JSON.parse(fs.readFileSync(path.join(root,'papers.json'),'utf8')),map=new Map(all.map(p=>[p.id,p]));
 const dir=path.join(root,'data','papers');if(fs.existsSync(dir))for(const file of fs.readdirSync(dir).sort())if(file.endsWith('.json')){const p=JSON.parse(fs.readFileSync(path.join(dir,file),'utf8'));map.set(p.id,p)}
 return [...map.values()];
}
function metadata(p){return {id:p.id,boardId:p.boardId,boardName:p.boardName,classKey:p.classKey,subject:p.subject,year:+p.year,group:p.group,session:p.session||'annual',href:href(p),errors:errors(p),paperCode:p.paperCode||'',objective:p.objective?.mcqs?.length||0}}
module.exports={classes,classLabel,slug,esc,rich,key,href,legacy,adapt,errors,normalize,records,metadata};
