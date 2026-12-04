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
  message(who,body,actions=[]) { data.thread.push({who,body,actions});save() },
  drafts: kind => data.drafts.filter(d => d.kind===kind),
  draft(kind,body) {data.drafts.push({kind,body});save()}
};
