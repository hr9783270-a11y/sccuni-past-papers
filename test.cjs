const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),model=require('./site/model.cjs'),render=require('./site/exam.cjs');
const seed=require('./papers.json');
test('24 provided papers pass schema and render',()=>{assert.equal(seed.length,24);for(const p of seed){assert.deepEqual(model.errors(p),[]);assert.match(render(p),/paper-page/)}});
test('review imports are blocked, not published',()=>{let list=model.adapt(require('./data/in-review.json'));assert.ok(list.length>0);assert.ok(list.every(p=>model.errors(p).length>0))});
test('wrapper and array input',()=>{let p=seed[0];assert.equal(model.adapt([p])[0].id,p.id);assert.equal(model.adapt({...p,groups:[{group:p.group,papers:[p]}]})[0].id,p.id)});
test('malicious tags are escaped',()=>{assert.equal(model.rich('<img src=x onerror=alert(1)>'),'&lt;img src=x onerror=alert(1)&gt;');assert.equal(model.rich('<sup>2</sup>'),'<sup>2</sup>');assert.ok(model.errors({...seed[0],id:'../../attack'}).length)});
test('all paper links have canonical pages with indexed content',()=>{const sitemap=fs.readFileSync('dist/sitemap.xml','utf8');for(const p of seed){const href=model.href(p);const page=fs.readFileSync('dist'+href+'index.html','utf8');assert.ok(page.includes('<link rel="canonical"'));assert.ok(page.includes('LearningResource'));assert.ok(page.includes('paper-page'));assert.ok(sitemap.includes(href));}assert.ok(!sitemap.includes('/studio/'));if(!model.records().some(p=>p.classKey==='10th'&&!model.errors(p).length))assert.ok(!sitemap.includes('10th-class/</loc>'));});
test('authenticated studio validation and local publication generate a new page',async()=>{
 const handler=require('./site/publisher.cjs'),testId='qa-upload-test-'+Date.now(),p={...seed[0],id:testId,boardId:'qa-test-board',boardName:'QA Test Board',year:2099};
 process.env.ADMIN_PASSWORD='local-test-password-123';process.env.LOCAL_STUDIO='1';process.env.SKIP_PDF='1';
 async function invoke(method,body,auth=true){let result={},res={setHeader(){},end(s){result=JSON.parse(s)},statusCode:200};await handler({method,headers:auth?{authorization:'Bearer '+process.env.ADMIN_PASSWORD}:{},body},res);return {status:res.statusCode,...result}}
 try{
  assert.equal((await invoke('GET',undefined,false)).status,401);
  const catalog=await invoke('GET');assert.equal(catalog.papers.length,model.records().length);assert.equal(catalog.pending.length,model.adapt(require('./data/in-review.json')).length);
  const v=await invoke('POST',{action:'validate',papers:[p]});assert.equal(v.status,200);assert.deepEqual(v.records[0].errors,[]);
  assert.equal((await invoke('POST',{action:'publish',papers:[{...p,reviewRequired:true}]})).status,422);
  const result=await invoke('POST',{action:'publish',papers:[p]});assert.equal(result.status,200);assert.equal(result.published,1);assert.ok(fs.existsSync('dist'+model.href(p)+'index.html'));
 }finally{fs.rmSync('data/papers/'+testId+'.json',{force:true});require('node:child_process').execFileSync(process.execPath,['build.cjs']);delete process.env.ADMIN_PASSWORD;delete process.env.LOCAL_STUDIO;delete process.env.SKIP_PDF}
});
