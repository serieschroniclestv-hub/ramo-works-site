import { timingSafeEqual } from 'node:crypto';

// Operator-only smoke-test bridge. No browser credential, automatic retry, or
// general customer chat access until durable authentication and quotas exist.
const prompt = 'In one short sentence, explain why the sky looks blue. Then append the marker RW-PILOT.';
const fail = (status, error) => ({status, body:{error}});
function matches(actual, expected) {
  if (typeof actual !== 'string' || typeof expected !== 'string' || expected.length < 32) return false;
  const a = Buffer.from(actual), b = Buffer.from('Bearer ' + expected);
  return a.length === b.length && timingSafeEqual(a,b);
}
export async function runSmoke({method, authorization, contentType, body}, env=process.env, request=fetch) {
  if (method !== 'POST') return fail(405,'Method not allowed');
  if (env.VERCEL_ENV !== 'preview' || env.DES_SMOKE_ENABLED !== 'yes' || !env.OPENAI_API_KEY || !env.DES_SMOKE_TOKEN) return fail(503,'Private smoke test disabled');
  if (!matches(authorization, env.DES_SMOKE_TOKEN)) return fail(401,'Unauthorized');
  if (typeof contentType !== 'string' || contentType.split(';')[0].trim() !== 'application/json') return fail(415,'JSON required');
  if (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).length !== 1 || body.confirm !== 'RW-PILOT') return fail(400,'Explicit smoke confirmation required');
  try {
    const response = await request('https://api.openai.com/v1/responses',{
      method:'POST',
      headers:{'Content-Type':'application/json',Authorization:'Bearer '+env.OPENAI_API_KEY},
      body:JSON.stringify({model:env.OPENAI_MODEL || 'gpt-5.4-mini',input:prompt,store:false,max_output_tokens:128}),
      signal:AbortSignal.timeout(25000)
    });
    if (!response.ok) return fail(502,'Model request failed');
    const result=await response.json();
    if (result.status !== 'completed') return fail(502,'Model response incomplete');
    const reply=(result.output||[]).filter(x=>x.type==='message'&&x.role==='assistant').flatMap(x=>x.content||[]).filter(x=>x.type==='output_text').map(x=>x.text).join('\n');
    if (!reply || !/RW-PILOT/i.test(reply)) return fail(502,'Smoke marker missing');
    return {status:200,body:{reply}};
  } catch {return fail(502,'Model unavailable');}
}
export default async function handler(req,res) {
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Content-Type','application/json; charset=utf-8');
  let body=req.body;
  if(typeof body==='string'){
    if(Buffer.byteLength(body)>1024) {res.statusCode=413;return res.end(JSON.stringify({error:'Request too large'}));}
    try {body=JSON.parse(body)} catch {body=null;}
  }
  const r=await runSmoke({method:req.method,authorization:req.headers.authorization,contentType:req.headers['content-type'],body});
  res.statusCode=r.status;
  return res.end(JSON.stringify(r.body));
}
