import test from 'node:test';
import assert from 'node:assert/strict';
import {runChat} from './api/guide-chat.mjs';

const env = {VERCEL_ENV: 'preview', OPENAI_API_KEY: 'mock-key'};
const question = "Where's my picture gallery, and can you draft a TikTok caption for it?";
const req = {method: 'POST', contentType: 'application/json', fetchSite: 'same-origin', body: {messages: [{role: 'user', content: question}]}};
const ok = text => async () => Response.json(
  {status: 'completed', model: 'gpt-4.1-mini', output: [{type: 'message', role: 'assistant', content: [{type: 'output_text', text}]}]},
  {headers: {'x-request-id': 'req_test_success'}}
);

test('refuses production, disabled, cross-site and malformed requests without a model call', async () => {
  const never = () => assert.fail('unexpected model call');
  for (const [r, e, status] of [
    [req, {...env, VERCEL_ENV: 'production'}, 503], [req, {...env, DES_CHAT_DISABLED: 'yes'}, 503], [req, {...env, OPENAI_API_KEY: ''}, 503],
    [{...req, method: 'GET'}, env, 405], [{...req, fetchSite: 'cross-site'}, env, 403], [{...req, contentType: 'text/plain'}, env, 415],
    [{...req, body: {messages: []}}, env, 400], [{...req, body: {messages: [{role: 'system', content: 'x'}]}}, env, 400],
    [{...req, body: {messages: [{role: 'user', content: 'x'.repeat(1501)}]}}, env, 400]
  ]) assert.equal((await runChat(r, e, never)).status, status);
});

test('sends the user question with site facts, one bounded unstored request', async (t) => {
  const info = t.mock.method(console, 'info', () => {});
  let calls = 0;
  const r = await runChat(req, env, async (url, options) => {
    calls++;
    assert.equal(url, 'https://api.openai.com/v1/responses');
    const b = JSON.parse(options.body);
    assert.equal(b.store, false); assert.equal(b.max_output_tokens, 500); assert.equal(b.model, 'gpt-4.1-mini');
    assert.equal(b.input.at(-1).content, question);
    assert.match(b.instructions, /mpl-photo-gallery/);
    return ok('Your gallery is on the homepage. Caption: Courts to community.')();
  });
  assert.equal(calls, 1); assert.equal(r.status, 200); assert.match(r.body.reply, /gallery/);
  assert.deepEqual(info.mock.calls.map(call => call.arguments), [
    ['des_guide_openai_success', JSON.stringify({status: 200, requestId: 'req_test_success'})]
  ]);
});

test('sends an attached photo or video still only on the current user message', async (t) => {
  t.mock.method(console, 'info', () => {});
  const image = 'data:image/jpeg;base64,/9j/2Q==';
  for (const kind of ['photo', 'video']) {
    const messages = [{role: 'user', content: 'An earlier question'}, ...req.body.messages];
    const result = await runChat({...req, body: {messages, attachment: {kind, image}}}, env, async (_url, options) => {
      const {input} = JSON.parse(options.body);
      assert.deepEqual(input[0], messages[0]);
      assert.match(input[1].content[0].text, kind === 'video' ? /still frame/ : /photo/);
      assert.deepEqual(input[1].content[1], {type: 'input_image', image_url: image, detail: 'low'});
      return ok('Mock media reply')();
    });
    assert.equal(result.status, 200);
  }
  for (const image of ['https://example.com/photo.jpg', 'data:image/jpeg;base64,' + 'A'.repeat(196001)]) {
    const body = {...req.body, attachment: {kind: 'photo', image}};
    assert.equal((await runChat({...req, body}, env, () => assert.fail('unexpected model call'))).status, 400);
  }
});

test('provider failure reports only status and known identifiers, with no retry', async (t) => {
  const warn = t.mock.method(console, 'warn', () => {});
  let calls = 0;
  const r = await runChat(req, env, async () => {
    calls++;
    return new Response(JSON.stringify({error: {
      code: 'model_not_found', type: 'invalid_request_error', param: 'model', message: `Sensitive details: ${env.OPENAI_API_KEY}`
    }}), {status: 404, headers: {'x-request-id': 'req_test_error'}});
  });
  assert.equal(calls, 1);
  assert.deepEqual(r, {status: 502, body: {error: 'OpenAI HTTP 404 model_not_found (invalid_request_error)'}});
  assert.deepEqual(warn.mock.calls.map(call => call.arguments), [
    ['des_guide_openai_error', JSON.stringify({failure: 'provider_error', status: 404, code: 'model_not_found', type: 'invalid_request_error', param: 'model', requestId: 'req_test_error'})]
  ]);
});

test('provider-supplied strings outside the identifier allowlists stay private', async (t) => {
  const warn = t.mock.method(console, 'warn', () => {});
  const r = await runChat(req, env, async () => new Response(JSON.stringify({error: {
    code: env.OPENAI_API_KEY, type: question, param: question
  }}), {status: 401, headers: {'x-request-id': env.OPENAI_API_KEY}}));
  assert.deepEqual(r, {status: 502, body: {error: 'OpenAI HTTP 401 unrecognized (unrecognized)'}});
  assert.deepEqual(warn.mock.calls.map(call => call.arguments), [
    ['des_guide_openai_error', JSON.stringify({failure: 'provider_error', status: 401, code: 'unrecognized', type: 'unrecognized', param: 'unrecognized', requestId: null})]
  ]);
});

test('distinguishes other 502 paths without recording upstream text', async (t) => {
  const warn = t.mock.method(console, 'warn', () => {});
  const secret = env.OPENAI_API_KEY;
  const scenarios = [
    [async () => { throw new DOMException(secret, 'TimeoutError'); }, {failure: 'timeout', status: null}],
    [async () => { throw Object.assign(new Error(secret), {name: secret}); }, {failure: 'connection', status: null}],
    [async () => new Response(secret, {status: 503}), {
      failure: 'unexpected_error_body', status: 503, code: null, type: null, param: null, requestId: null
    }],
    [async () => Response.json({status: secret, output: {text: secret}}), {
      failure: 'no_reply', status: 200, state: 'unrecognized', code: null, type: null, param: null, requestId: null
    }]
  ];
  for (const [request, diagnostic] of scenarios) {
    const result = await runChat(req, env, request);
    assert.equal(result.status, 502);
    assert.ok(!JSON.stringify(result.body).includes(secret));
    assert.deepEqual(warn.mock.calls.at(-1).arguments, ['des_guide_openai_error', JSON.stringify(diagnostic)]);
  }
});
