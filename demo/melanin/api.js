import {CLIENT_PROFILE as profile} from './profile.js';
// Browser-only demo adapter. All providers use the same connection and request interface.
const key = 'ramoworks.demo.' + profile.id;
let data = {thread:[], drafts:[], requests:[]};
try {
  const saved = JSON.parse(sessionStorage.getItem(key));
  if (saved && Object.keys(data).every(k => Array.isArray(saved[k]))) data = saved;
} catch {}
function save() { try {sessionStorage.setItem(key, JSON.stringify(data))} catch {} }
export const api = {
  pages: () => profile.pages.filter(p => /^https:\/\//.test(p.url)),
  connections: () => Object.entries(profile.connections).map(([id,name]) => ({id,name,status:'Needs connecting',requested:data.requests.includes(id)})),
  request(id) { if (Object.hasOwn(profile.connections,id) && !data.requests.includes(id)) {data.requests.push(id);save()} },
  thread: () => data.thread,
  message(who,body,actions=[],attachment) { data.thread.push({who,body,actions,attachment});save() },
  drafts: kind => data.drafts.filter(d => d.kind===kind),
  draft(kind,body) {data.drafts.push({kind,body});save()}
};

// Same-origin model route: /api/guide-chat on the Vercel preview, /guide/chat on the local preview.mjs server.
const route = location.hostname === '127.0.0.1' ? './guide/chat' : '/api/guide-chat';
export async function askModel(messages, attachment) {
  const response = await fetch(route, {
    method:'POST', headers:{'Content-Type':'application/json'},
    body:JSON.stringify({messages,attachment}), signal:AbortSignal.timeout(45000)
  });
  if (!response.ok) throw new Error('Guide unavailable');
  const {reply} = await response.json();
  if (typeof reply !== 'string' || !reply.trim()) throw new Error('Empty reply');
  return reply;
}
