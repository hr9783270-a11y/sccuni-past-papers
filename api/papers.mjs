import handler from '../site/publisher.cjs';
export default {
  async fetch(request) {
    const headers=Object.fromEntries(request.headers.entries());
    let body;
    if(request.method==='POST'){
      if(+headers['content-length']>3500000)return new Response(JSON.stringify({error:'Upload too large. Split into smaller batches.'}),{status:413,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
      body=await request.text();
      if(new TextEncoder().encode(body).length>3500000)return new Response(JSON.stringify({error:'Upload too large. Split into smaller batches.'}),{status:413,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
    }
    let statusCode=200,responseBody='',outHeaders={};
    const res={get statusCode(){return statusCode},set statusCode(v){statusCode=v},setHeader(k,v){outHeaders[k]=v},end(v){responseBody=v}};
    await handler({method:request.method,headers,body},res);
    return new Response(responseBody,{status:statusCode,headers:outHeaders});
  }
}
