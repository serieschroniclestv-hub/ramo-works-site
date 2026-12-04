// Run with Node 22+ after starting the private preview in OpenAI mode.
// No secrets in this script. The preview process reads its server environment.
// Exactly one paid request, only when the operator explicitly opts in.
import assert from 'node:assert/strict';
if (process.env.GUIDE_PROVIDER !== 'openai' || process.env.CONFIRM_PAID_TEST !== 'yes') {
  console.error('Start the private preview with GUIDE_PROVIDER=openai. Set CONFIRM_PAID_TEST=yes to authorize a single API request.');
  process.exit(2);
}
const origin = 'http://127.0.0.1:' + (process.env.PORT || '8173');
const messages = [{role:'user', content:'In one short sentence, explain why the sky looks blue. Then append the marker RW-PILOT.'}];
try {
  const res = await fetch(origin + '/guide/chat', {
    method:'POST', headers:{Origin:origin,'Content-Type':'application/json'},
    body:JSON.stringify({messages}), signal:AbortSignal.timeout(45000)
  });
  if (!res.ok) throw new Error('Preview returned HTTP ' + res.status + '. Check server configuration, model access and API billing; do not log credentials.');
  const data = await res.json();
  assert.equal(typeof data.reply, 'string');
  assert.ok(data.reply.trim().length > 0, 'Empty reply');
  assert.match(data.reply, /RW-PILOT/i, 'Expected pilot marker missing');
  console.log('PASS: Private preview returned a response to an open-ended test question:', data.reply);
} catch (err) {
  console.error('FAIL:', err.message);
  process.exitCode = 1;
}
