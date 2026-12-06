import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { publicRoutes } from '../../shared/route-paths.mjs';
import { validateLead } from '../../shared/lead-fields.mjs';

export async function startMockServer({dist,base,testMode=false,scenario='normal'}) {
  if(testMode!==true)throw Error('Explicit test mode required');
  dist=path.resolve(dist);
  const allowed=new Set(publicRoutes(base).map(r=>r.pathname));
  const attempts=new Map(); // Digests + fictional receipts only; no contact records.
  const metrics={posts:0,accepted:0,replays:0,rejected:0,externalEffects:0};
  let origin;
  const server=http.createServer(async(req,res)=>{
    const json=(status,value)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(value));};
    if(req.socket.remoteAddress!=='127.0.0.1'||req.headers.host!==new URL(origin).host)return json(403,{code:'LOOPBACK_ONLY'});
    const url=new URL(req.url,origin);
    if(url.pathname.startsWith('/__wasla_mock__/')) {
      if(url.pathname==='/__wasla_mock__/capability'&&req.method==='GET')return json(200,{mode:'synthetic-test-only',origin});
      if(url.pathname!=='/__wasla_mock__/requests'||req.method!=='POST')return json(404,{code:'NOT_FOUND'});
      metrics.posts++;
      if(req.headers.origin!==origin)return json(403,{code:'ORIGIN_REJECTED'});
      if(req.headers['content-type']!=='application/json')return json(415,{code:'TYPE_REJECTED'});
      let body='';
      try {
        for await(const chunk of req){body+=chunk;if(Buffer.byteLength(body)>16384)return json(413,{code:'TOO_LARGE'});}
        const input=JSON.parse(body), checked=validateLead(input,{policyVersion:'synthetic-policy-v1'});
        if(Object.keys(checked.errors).length){metrics.rejected++;return json(422,{fields:checked.errors});}
        const v=checked.value;
        if(v.name!=='Synthetic Example'||v.email!=='wasla@example.invalid'||!['Synthetic Example Co',null].includes(v.business)||![null,'+999000000000'].includes(v.phone)) {
          metrics.rejected++;return json(422,{fields:{synthetic:'synthetic'}});
        }
        const key=req.headers['idempotency-key'];
        if(!/^[a-f0-9-]{36}$/i.test(key||''))return json(422,{fields:{payload:'payload'}});
        const digest=createHash('sha256').update(JSON.stringify(v)).digest('hex');
        if(attempts.has(key)){
          const previous=attempts.get(key);
          if(previous.digest!==digest)return json(409,{code:'IDEMPOTENCY_CONFLICT'});
          metrics.replays++;return json(200,previous.receipt);
        }
        if(scenario==='unavailable')return json(503,{code:'UNAVAILABLE'});
        if(scenario==='rate')return json(429,{code:'RATE_LIMITED'});
        const receipt={mock:true,statusText:'simulated',requestReference:`DEMO-${randomUUID().toUpperCase()}`};
        attempts.set(key,{digest,receipt});metrics.accepted++;
        if(scenario==='lost-response'){req.socket.destroy();return;}
        return json(201,receipt);
      }catch {if(!res.headersSent)json(400,{code:'INVALID_JSON'});return;}
    }
    if(!['GET','HEAD'].includes(req.method))return json(405,{code:'READ_ONLY'});
    try {
      if(!url.pathname.startsWith(base))return json(404,{code:'NOT_FOUND'});
      let file=path.resolve(dist,`.${decodeURIComponent(url.pathname.slice(base.length-1))}`);
      if(!file.startsWith(dist+path.sep)&&file!==dist)return json(403,{code:'NOT_FOUND'});
      let code=200;
      if(allowed.has(url.pathname)||url.pathname===base)file=path.join(dist,'index.html');
      else if(!url.pathname.includes('/assets/')){file=path.join(dist,'index.html');code=404;}
      const content=await fs.readFile(file);
      res.writeHead(code,{'Content-Type':{'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css'}[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});
      res.end(req.method==='HEAD'?undefined:content);
    }catch {res.writeHead(404);res.end();}
  });
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
  origin=`http://127.0.0.1:${server.address().port}`;
  return {origin,metrics,close:()=>new Promise(resolve=>server.close(resolve))};
}
