'use strict';
// Ramo Works analytics collector. No dependencies. Node 18+.
// POST /collect      text/plain JSON {v:1, events:[...]} from demo/assets/rw-analytics.js
// GET  /report.json  summary for Omar's report page; needs header x-report-key = RW_REPORT_KEY
// GET  /site/<product>.json  ONE customer's own summary (e.g. bbb) for their portal; needs header
//                            x-site-key = that product's key from RW_SITE_KEYS. Never returns another product.
// GET  /health       ok
// Env: PORT (8787), DATA_DIR (./data), RW_REPORT_KEY (required for reports, never in code),
//      RW_SITE_KEYS (per-customer portal keys, "bbb=<long random>,other=<long random>", never in code),
//      ALLOWED_ORIGINS (comma list allowed to read reports; default https://ramoworks.com)
// Stores behavior events only, one JSON line each. IP addresses are never written.
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const PORT = Number(process.env.PORT || 8787);
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(__dirname, 'data'));
const FILE = path.join(DATA_DIR, 'events.jsonl');
const KEY = process.env.RW_REPORT_KEY || '';
const ORIGINS = (process.env.ALLOWED_ORIGINS || 'https://ramoworks.com').split(',').map(s => s.trim()).filter(Boolean);
fs.mkdirSync(DATA_DIR, { recursive: true });

const str = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
function clean(e) {
  if (!e || typeof e !== 'object') return null;
  const ev = { ts: str(e.ts, 30), product: str(e.product, 24), page: str(e.page, 120), event: str(e.event, 32),
    label: str(e.label, 80), ref: str(e.ref, 40).toLowerCase().replace(/[^a-z0-9_-]/g, ''), session: str(e.session, 24) };
  if (!ev.event || !ev.session || isNaN(Date.parse(ev.ts))) return null;
  if (Math.abs(Date.parse(ev.ts) - Date.now()) > 2 * 864e5) ev.ts = new Date().toISOString();
  if (typeof e.seconds === 'number' && isFinite(e.seconds)) ev.seconds = Math.max(0, Math.min(3600, Math.round(e.seconds)));
  return ev;
}

// In-memory rate limit only (the address is never stored).
const hits = new Map();
function limited(req) {
  const k = req.socket.remoteAddress || '?', now = Date.now(), h = hits.get(k) || { n: 0, t: now };
  if (now - h.t > 60000) { h.n = 0; h.t = now; }
  h.n++; hits.set(k, h); if (hits.size > 5000) hits.clear();
  return h.n > 120;
}

function summarize(rows) {
  const out = {};
  const P = p => out[p] || (out[p] = { sessions: new Set(), pageviews: 0, clicks: 0, seconds: 0, byDay: {}, byPage: {}, topClicks: {}, refs: {},
    funnel: { pageviews: 0, day_picked: 0, time_picked: 0, request_submitted: 0, request_accepted: 0, request_declined: 0 }, games: {} });
  for (const e of rows) {
    const s = P(e.product || 'site'), day = e.ts.slice(0, 10), tag = e.ref || '(no tag)';
    const r = s.refs[tag] || (s.refs[tag] = { sessions: new Set(), first: e.ts, last: e.ts, pageviews: 0, clicks: 0, seconds: 0, pages: {}, clicksOn: {}, games: {} });
    s.sessions.add(e.session); r.sessions.add(e.session);
    if (e.ts < r.first) r.first = e.ts; if (e.ts > r.last) r.last = e.ts;
    (s.byDay[day] || (s.byDay[day] = new Set())).add(e.session);
    if (e.event === 'pageview') { s.pageviews++; r.pageviews++; s.byPage[e.page] = (s.byPage[e.page] || 0) + 1; r.pages[e.page] = (r.pages[e.page] || 0) + 1;
      if (/^\/demo\/racal\/?$/.test(e.page)) s.funnel.pageviews++; }
    else if (e.event === 'click') { s.clicks++; r.clicks++; if (e.label) { s.topClicks[e.label] = (s.topClicks[e.label] || 0) + 1; r.clicksOn[e.label] = (r.clicksOn[e.label] || 0) + 1; } }
    else if (e.event === 'time') { s.seconds += e.seconds || 0; r.seconds += e.seconds || 0; }
    else if (e.event in s.funnel) s.funnel[e.event]++;
    if (e.event === 'game_opened' || e.event === 'game_played') {
      const g = s.games[e.label] || (s.games[e.label] = { opened: 0, played: 0 }); e.event === 'game_opened' ? g.opened++ : g.played++;
      const rg = r.games[e.label] || (r.games[e.label] = { opened: 0, played: 0 }); e.event === 'game_opened' ? rg.opened++ : rg.played++;
    }
  }
  const top = (o, n) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n);
  for (const s of Object.values(out)) {
    s.sessions = s.sessions.size; for (const d in s.byDay) s.byDay[d] = s.byDay[d].size;
    s.topClicks = top(s.topClicks, 15); s.byPage = top(s.byPage, 30);
    for (const r of Object.values(s.refs)) { r.sessions = r.sessions.size; r.pages = top(r.pages, 10); r.clicksOn = top(r.clicksOn, 8); }
  }
  return out;
}

function readAll() {
  if (!fs.existsSync(FILE)) return [];
  return fs.readFileSync(FILE, 'utf8').split('\n').filter(Boolean).map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
}
function same(k, want) {
  if (!want || typeof k !== 'string') return false;
  const a = Buffer.from(k), b = Buffer.from(want); return a.length === b.length && crypto.timingSafeEqual(a, b);
}
const keyOk = k => same(k, KEY);
// Per-customer keys: each portal can only ever open its own product's numbers.
function siteKeys(raw) {
  const m = {};
  String(raw || '').split(',').forEach(pair => { const i = pair.indexOf('='); if (i < 1) return;
    const prod = pair.slice(0, i).trim(), key = pair.slice(i + 1).trim();
    if (/^[a-z0-9_-]{1,24}$/.test(prod) && key.length >= 16) m[prod] = key; });
  return m;
}
const SITE_KEYS = siteKeys(process.env.RW_SITE_KEYS);
// One product, plus the daily series a portal chart needs (visits = sessions per day).
function siteReport(rows, product, since) {
  const mine = rows.filter(r => (r.product || 'site') === product && (!since || r.ts >= since));
  const s = summarize(mine)[product] || { sessions: 0, pageviews: 0, clicks: 0, seconds: 0, byDay: {}, byPage: [], topClicks: [], refs: {}, games: {} };
  delete s.funnel;
  const first = mine.length ? mine.reduce((a, r) => r.ts < a ? r.ts : a, mine[0].ts) : null;
  const last = mine.length ? mine.reduce((a, r) => r.ts > a ? r.ts : a, mine[0].ts) : null;
  return { product, generated: new Date().toISOString(), since: since || null, first, last, events: mine.length, summary: s };
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x'), origin = req.headers.origin;
  const send = (code, body, type = 'application/json') => { res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }); res.end(typeof body === 'string' ? body : JSON.stringify(body)); };
  if (origin && ORIGINS.includes(origin)) { res.setHeader('Access-Control-Allow-Origin', origin); res.setHeader('Vary', 'Origin'); }
  if (req.method === 'OPTIONS') { res.setHeader('Access-Control-Allow-Methods', 'GET, POST'); res.setHeader('Access-Control-Allow-Headers', 'x-report-key, x-site-key, content-type'); res.setHeader('Access-Control-Max-Age', '600'); return send(204, ''); }
  if (url.pathname === '/health') return send(200, { ok: true });
  if (url.pathname === '/collect' && req.method === 'POST') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    if (limited(req)) return send(429, { error: 'slow down' });
    let body = '', size = 0;
    req.on('data', c => { size += c.length; if (size > 65536) { req.destroy(); return; } body += c; });
    req.on('end', () => {
      let data; try { data = JSON.parse(body); } catch { return send(400, { error: 'bad json' }); }
      const evs = (Array.isArray(data && data.events) ? data.events : []).slice(0, 100).map(clean).filter(Boolean);
      if (evs.length) fs.appendFileSync(FILE, evs.map(e => JSON.stringify(e)).join('\n') + '\n');
      send(200, { ok: true, stored: evs.length });
    });
    return;
  }
  if (url.pathname === '/report.json' && req.method === 'GET') {
    if (!KEY) return send(503, { error: 'Reports are off: RW_REPORT_KEY is not set on the server.' });
    if (!keyOk(req.headers['x-report-key'])) return send(401, { error: 'Wrong report key.' });
    const rows = readAll(), since = url.searchParams.get('since');
    return send(200, { generated: new Date().toISOString(), events: rows.length, products: summarize(since ? rows.filter(r => r.ts >= since) : rows) });
  }
  const site = url.pathname.match(/^\/site\/([a-z0-9_-]{1,24})\.json$/);
  if (site && req.method === 'GET') {
    const want = SITE_KEYS[site[1]];
    if (!want) return send(503, { error: 'Live analytics is not switched on for this site yet.' });
    if (!same(req.headers['x-site-key'], want)) return send(401, { error: 'Wrong analytics key.' });
    return send(200, siteReport(readAll(), site[1], url.searchParams.get('since')));
  }
  send(404, { error: 'not found' });
});
if (require.main === module) server.listen(PORT, () => console.log('rw-analytics collector on :' + PORT + (KEY ? '' : ' (reports off: set RW_REPORT_KEY)')));
module.exports = { server, summarize, clean, siteKeys, siteReport };
