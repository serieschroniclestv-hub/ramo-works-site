import {CLIENT_PROFILE as profile} from '../profile.js';

// Portal chat route for the PROTECTED Vercel preview only. Vercel deployment
// protection (sign-in) is the access gate; this route also refuses to run
// outside a preview deployment, bounds every request, and never retries.
const QUESTION_WORDS = 1500, MAX_MESSAGES = 12, MAX_OUTPUT = 500;
export const MAX_CHAT_BYTES = 384 * 1024;
const INSTRUCTIONS = [
  'You are the AI guide inside the Melanin Pickleball customer portal, a Ramo Works customer demo for Des.',
  'Answer briefly and warmly, in plain language suited to a phone screen.',
  'Use only the verified website facts below for claims about the site. If a service is not listed, say it is not connected yet.',
  'You may describe a photo or video still the user attaches. A video still does not show motion or provide audio.',
  'You can draft captions, posts, emails and briefs. You cannot post, publish, charge, or change any account; say the user copies the draft or asks Omar.',
  'When asked where something is on the website, give the page name and its exact URL.',
  'Verified website facts: ' + JSON.stringify({name: profile.name, website: profile.website, brand: profile.brand, photos: profile.photos, pages: profile.pages})
].join('\n');

const fail = (status, error) => ({status, body: {error}});
// Only record known identifiers. Provider-controlled text can include secrets or user content.
const PROVIDER_CODES = new Set([
  'account_deactivated', 'billing_hard_limit_reached', 'context_length_exceeded', 'insufficient_permissions',
  'insufficient_quota', 'invalid_api_key', 'invalid_json', 'invalid_type', 'invalid_value',
  'missing_required_parameter', 'model_not_found', 'organization_deactivated', 'project_archived',
  'rate_limit_exceeded', 'server_error', 'unsupported_parameter', 'unsupported_value'
]);
const PROVIDER_TYPES = new Set([
  'access_terminated', 'authentication_error', 'insufficient_quota', 'invalid_request_error',
  'permission_error', 'rate_limit_error', 'requests', 'server_error', 'tokens'
]);
const PROVIDER_PARAMS = new Set(['input', 'instructions', 'max_output_tokens', 'model', 'store']);
const PROVIDER_STATES = new Set(['cancelled', 'completed', 'failed', 'in_progress', 'incomplete', 'queued']);

function safeIdentifier(value, allowed) {
  return allowed.has(value) ? value : value == null ? null : 'unrecognized';
}

function openAIError(result) {
  const error = result?.error;
  return {
    code: safeIdentifier(error?.code, PROVIDER_CODES),
    type: safeIdentifier(error?.type, PROVIDER_TYPES),
    param: safeIdentifier(error?.param, PROVIDER_PARAMS)
  };
}

let served = 0;

export function validAttachment(attachment) {
  return ['photo', 'video'].includes(attachment?.kind) &&
    typeof attachment.image === 'string' && attachment.image.length <= 196000 &&
    /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(attachment.image);
}

export function attachmentNote(attachment) {
  return attachment.kind === 'video' ? 'The attachment is one still frame from the video.' : 'The attachment is a photo.';
}

export function responsesInput(messages, attachment) {
  return messages.map(({role, content}, index) => ({
    role,
    content: attachment && index === messages.length - 1 ? [
      {type: 'input_text', text: content + '\n' + attachmentNote(attachment)},
      {type: 'input_image', image_url: attachment.image, detail: 'low'}
    ] : content
  }));
}

export async function runChat({method, contentType, fetchSite, body}, env = process.env, request = fetch) {
  if (method !== 'POST') return fail(405, 'Method not allowed');
  if (env.VERCEL_ENV !== 'preview' || env.DES_CHAT_DISABLED === 'yes' || !env.OPENAI_API_KEY) return fail(503, 'Portal AI is disabled on this deployment');
  if (fetchSite && fetchSite !== 'same-origin') return fail(403, 'Same-origin requests only');
  if (typeof contentType !== 'string' || contentType.split(';')[0].trim() !== 'application/json') return fail(415, 'JSON required');
  const messages = body?.messages;
  if (!Array.isArray(messages) || !messages.length || messages.length > MAX_MESSAGES) return fail(400, 'Invalid conversation');
  if (messages.some(m => !m || !['user', 'assistant'].includes(m.role) || typeof m.content !== 'string' || m.content.length > 4000)) return fail(400, 'Invalid message');
  if (messages.at(-1).role !== 'user' || messages.at(-1).content.length > QUESTION_WORDS) return fail(400, 'Invalid question');
  const attachment = body.attachment;
  if (attachment !== undefined && !validAttachment(attachment)) return fail(400, 'Invalid attachment');
  if (served >= Number(env.DES_CHAT_LIMIT || 200)) return fail(429, 'Demo AI limit reached for this server instance');
  served++;
  let response;
  try {
    response = await request('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: {'Content-Type': 'application/json', Authorization: 'Bearer ' + env.OPENAI_API_KEY},
      body: JSON.stringify({model: env.OPENAI_MODEL || 'gpt-4.1-mini', instructions: INSTRUCTIONS, input: responsesInput(messages, attachment), store: false, max_output_tokens: MAX_OUTPUT}),
      signal: AbortSignal.timeout(25000)
    });
  } catch (err) {
    const failure = err?.name === 'TimeoutError' ? 'timeout' : 'connection';
    console.warn('des_guide_openai_error', JSON.stringify({failure, status: null}));
    return fail(502, 'Model unreachable');
  }
  const responseRequestId = response.headers?.get?.('x-request-id');
  const requestId = typeof responseRequestId === 'string' && /^req_[A-Za-z0-9_-]{1,96}$/.test(responseRequestId)
    ? responseRequestId : null;
  let result;
  try { result = await response.json(); } catch { result = null; }
  if (!response.ok) {
    const {code, type, param} = openAIError(result);
    const failure = result?.error ? 'provider_error' : 'unexpected_error_body';
    console.warn('des_guide_openai_error', JSON.stringify({failure, status: response.status, code, type, param, requestId}));
    return fail(502, `OpenAI HTTP ${response.status}${code ? ' ' + code : ''}${type ? ' (' + type + ')' : ''}`);
  }
  const output = Array.isArray(result?.output) ? result.output : [];
  const reply = output.filter(x => x?.type === 'message' && x.role === 'assistant')
    .flatMap(x => Array.isArray(x.content) ? x.content : [])
    .filter(x => x?.type === 'output_text' && typeof x.text === 'string')
    .map(x => x.text).join('\n').trim();
  if (!reply) {
    const state = safeIdentifier(result?.status, PROVIDER_STATES);
    console.warn('des_guide_openai_error', JSON.stringify({
      failure: 'no_reply', status: response.status, state, ...openAIError(result), requestId
    }));
    return fail(502, 'Model returned no text');
  }
  console.info('des_guide_openai_success', JSON.stringify({status: response.status, requestId}));
  return {status: 200, body: {reply, model: result.model}};
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  let body = req.body;
  if (typeof body === 'string') {
    if (Buffer.byteLength(body) > MAX_CHAT_BYTES) { res.statusCode = 413; return res.end(JSON.stringify({error: 'Request too large'})); }
    try { body = JSON.parse(body); } catch { body = null; }
  }
  const r = await runChat({method: req.method, contentType: req.headers['content-type'], fetchSite: req.headers['sec-fetch-site'], body});
  res.statusCode = r.status;
  return res.end(JSON.stringify(r.body));
}
