// Private operator preview. See README.md for provider settings.
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {CLIENT_PROFILE as profile} from './profile.js';
import {attachmentNote, MAX_CHAT_BYTES, responsesInput, validAttachment} from './api/guide-chat.mjs';
const host='127.0.0.1', port=Number(process.env.PORT || 8173);
const origin='http://'+host+':'+port;
const assets=new Map([['/','index.html'],...['index.html','portal.js','api.js','guide.mjs','profile.js','portal.css','support-ray.webp','support-mo.webp'].map(x=>['/'+x,x])]);
const provider = process.env.GUIDE_PROVIDER || 'ollama';
if (!['ollama', 'openai'].includes(provider)) throw new Error('Unknown GUIDE_PROVIDER');

async function generateReply(instructions, conversation, attachment) {
  const messages = conversation.map(({role, content}) => ({role, content}));
  const options = {method: 'POST', signal: AbortSignal.timeout(40000)};
  if (provider === 'openai') {
    const response = await fetch('https://api.openai.com/v1/responses', {
      ...options,
      headers: {'Content-Type': 'application/json', Authorization: 'Bearer ' + process.env.OPENAI_API_KEY},
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || 'gpt-5.4-mini',
        instructions, input: responsesInput(messages, attachment), store: false, max_output_tokens: 800
      })
    });
    if (!response.ok) throw new Error('OpenAI unavailable');
    const result = await response.json();
    if (result.status !== 'completed') throw new Error('Incomplete response');
    return (result.output || [])
      .filter(item => item.type === 'message' && item.role === 'assistant')
      .flatMap(item => item.content || [])
      .filter(part => part.type === 'output_text' || part.type === 'refusal')
      .map(part => part.text || part.refusal)
      .join('\n');
  }

  if (attachment) {
    messages.at(-1).content += '\n' + attachmentNote(attachment);
    messages.at(-1).images = [attachment.image.split(',')[1]];
  }
  const response = await fetch('http://127.0.0.1:11434/api/chat', {
    ...options,
    headers: {'Content-Type':'application/json'},
    body: JSON.stringify({model: process.env.OLLAMA_MODEL, stream: false,
      messages: [{role: 'system', content: instructions}, ...messages]})
  });
  if (!response.ok) throw new Error('Ollama unavailable');
  return (await response.json()).message?.content;
}

let active=false;
http.createServer(async(req,res)=>{
  const json=(code,value)=>{res.writeHead(code,{'content-type':'application/json','cache-control':'no-store'});res.end(JSON.stringify(value))};
  if(req.headers.host!==host+':'+port)return json(403,{error:'Local access only'});
  const file=assets.get(req.url);
  if(req.method==='GET' && file){
    try{
      const bytes=await readFile(new URL(file,import.meta.url));
      const ext = file.split('.').at(-1);
      const mediaTypes = {html:'text/html', css:'text/css', webp:'image/webp'};
      res.setHeader('content-type',mediaTypes[ext] || 'text/javascript');
      return res.end(bytes);
    }catch{return json(404,{error:'File unavailable'})}
  }
  if(req.url!=='/guide/chat'||req.method!=='POST')return json(404,{error:'Unknown route'});
  if(req.headers.origin!==origin||req.headers['content-type']!=='application/json')return json(403,{error:'Origin refused'});
  if(provider==='ollama' && !process.env.OLLAMA_MODEL)return json(503,{error:'Configure an installed local model'});
  if(provider==='openai' && !process.env.OPENAI_API_KEY)return json(503,{error:'Configure the server API key'});
  if(active)return json(429,{error:'Model busy'});
  active=true;
  try{
    let size=0;const chunks=[];
    for await(const chunk of req){size+=chunk.length;if(size>MAX_CHAT_BYTES)return json(413,{error:'Request too large'});chunks.push(chunk)}
    let body;try{body=JSON.parse(Buffer.concat(chunks).toString())}catch{return json(400,{error:'Invalid request'})}
    if(!Array.isArray(body?.messages)||!body.messages.length||body.messages.length>12)return json(400,{error:'Invalid conversation'});
    const messages=body.messages;
    if(messages.at(-1)?.role!=='user'||messages.some(m=>!m||!['assistant','user'].includes(m.role)||typeof m.content!=='string'))return json(400,{error:'Invalid message'});
    if(body.attachment!==undefined&&!validAttachment(body.attachment))return json(400,{error:'Invalid attachment'});
    const system="You are the Melanin Pickleball portal guide. Answer conversationally using verified website facts below. For unknown details say what is missing. You can draft content; you have no external tools, billing, account data, or posting access. Never claim delivery or execution. Explain when to ask Omar for a quote. Website facts: "+JSON.stringify(profile);
    const reply=await generateReply(system, messages, body.attachment);
    if(typeof reply!=='string'||!reply.trim())throw new Error('Empty reply');
    json(200,{reply});
  }catch{json(503,{error:'Model unavailable'})}finally{active=false}
}).listen(port,host);
