// Private operator preview: OLLAMA_MODEL=<installed model> node preview.mjs
// Open http://127.0.0.1:8173. Ollama must already be running on loopback.
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {CLIENT_PROFILE as profile} from './profile.js';
const host='127.0.0.1', port=Number(process.env.PORT || 8173);
const origin='http://'+host+':'+port;
const assets=new Map([['/','index.html'],...['index.html','portal.js','api.js','guide.mjs','profile.js','portal.css'].map(x=>['/'+x,x])]);
let active=false;
http.createServer(async(req,res)=>{
  const json=(code,value)=>{res.writeHead(code,{'content-type':'application/json','cache-control':'no-store'});res.end(JSON.stringify(value))};
  if(req.headers.host!==host+':'+port)return json(403,{error:'Local access only'});
  const file=assets.get(req.url);
  if(req.method==='GET' && file){
    try{
      const bytes=await readFile(new URL(file,import.meta.url));
      res.setHeader('content-type',file.endsWith('.html')?'text/html':file.endsWith('.css')?'text/css':'text/javascript');
      return res.end(bytes);
    }catch{return json(404,{error:'File unavailable'})}
  }
  if(req.url!=='/guide/chat'||req.method!=='POST')return json(404,{error:'Unknown route'});
  if(req.headers.origin!==origin||req.headers['content-type']!=='application/json')return json(403,{error:'Origin refused'});
  if(!process.env.OLLAMA_MODEL)return json(503,{error:'Configure an installed local model'});
  if(active)return json(429,{error:'Model busy'});
  active=true;
  try{
    let size=0;const chunks=[];
    for await(const chunk of req){size+=chunk.length;if(size>65536)return json(413,{error:'Request too large'});chunks.push(chunk)}
    let body;try{body=JSON.parse(Buffer.concat(chunks).toString())}catch{return json(400,{error:'Invalid request'})}
    if(!Array.isArray(body?.messages)||!body.messages.length||body.messages.length>12)return json(400,{error:'Invalid conversation'});
    const messages=body.messages;
    if(messages.at(-1)?.role!=='user'||messages.some(m=>!m||!['assistant','user'].includes(m.role)||typeof m.content!=='string'))return json(400,{error:'Invalid message'});
    const system="You are the Melanin Pickleball portal guide. Answer conversationally using verified website facts below. For unknown details say what is missing. You can draft content; you have no external tools, billing, account data, or posting access. Never claim delivery or execution. Explain when to ask Omar for a quote. Website facts: "+JSON.stringify(profile);
    const upstream=await fetch('http://127.0.0.1:11434/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({model:process.env.OLLAMA_MODEL,stream:false,messages:[{role:'system',content:system},...messages]}),signal:AbortSignal.timeout(40000)});
    if(!upstream.ok)throw new Error();
    const result=await upstream.json();if(!result.message?.content?.trim())throw new Error();
    json(200,{reply:result.message.content});
  }catch{json(503,{error:'Model unavailable'})}finally{active=false}
}).listen(port,host);
