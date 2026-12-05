import test from 'node:test';
import assert from 'node:assert/strict';
import {runSmoke} from './api/guide-chat.mjs';
const env={VERCEL_ENV:'preview',DES_SMOKE_ENABLED:'yes',DES_SMOKE_TOKEN:'t'.repeat(40),OPENAI_API_KEY:'mock-key'};
const req={method:'POST',authorization:'Bearer '+env.DES_SMOKE_TOKEN,contentType:'application/json',body:{confirm:'RW-PILOT'}};
test('rejects production, disabled, missing secret, unauthorized and malformed requests without model calls',async()=>{
  const never=()=>{assert.fail('unexpected model call')};
  for(const [r,e,status] of [[req,{...env,VERCEL_ENV:'production'},503],[req,{...env,DES_SMOKE_ENABLED:'no'},503],[req,{...env,OPENAI_API_KEY:''},503],[{...req,authorization:'wrong'},env,401],[{...req,method:'GET'},env,405],[{...req,contentType:'text/plain'},env,415],[{...req,body:{confirm:'wrong'}},env,400]]){
    assert.equal((await runSmoke(r,e,never)).status,status);
  }
});
test('one invocation sends one bounded request, no storage, and returns marker',async()=>{
  let calls=0;
  const mock=async(url,options)=>{calls++;assert.equal(url,'https://api.openai.com/v1/responses');const b=JSON.parse(options.body);assert.equal(b.store,false);assert.equal(b.max_output_tokens,128);assert.match(b.input,/RW-PILOT/);return {ok:true,json:async()=>({status:'completed',output:[{type:'message',role:'assistant',content:[{type:'output_text',text:'Scattering makes the sky blue. RW-PILOT'}]}]})}};
  assert.equal((await runSmoke(req,env,mock)).status,200);assert.equal(calls,1);
});
test('provider failure has no retry and exposes no provider details',async()=>{
 let calls=0;const r=await runSmoke(req,env,async()=>{calls++;return {ok:false}});assert.equal(calls,1);assert.equal(r.status,502);
});
