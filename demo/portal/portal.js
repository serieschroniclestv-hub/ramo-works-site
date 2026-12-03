/* Ramo Works customer portal — one shell for every Ramo Works customer.
 *
 * Open as  /demo/portal/?c=<customer-id>   (reads customers/<customer-id>.json)
 *
 * Two modes:
 *  - Demo mode (customer "api" is null): everything runs in this browser. The assistant is a
 *    simple built-in helper so the portal can be shown and tested. Nothing is sent anywhere.
 *  - Live mode (customer "api" is set to the Ramo Works portal server): chats go to that server,
 *    which holds the AI key and the customer's connections. No key or password is ever in this file.
 *
 * Every outgoing action (email, post, website change) is a REQUEST for Ramo Works to check and send.
 */
(() => {
  'use strict';

  const $ = (s) => document.querySelector(s);
  const TABS = [
    ['chat', 'Main chat', 'i-chat'], ['feed', 'Feed', 'i-feed'], ['ideas', 'Ideas', 'i-idea'],
    ['goals', 'Goals', 'i-goal'], ['library', 'Library', 'i-lib'],
  ];
  const ICONS = { globe: 'i-globe', spark: 'i-spark', mail: 'i-mail', cal: 'i-cal', people: 'i-people', chat: 'i-chat' };
  const CONNECTOR_ICONS = { website: 'i-globe', email: 'i-mail', tiktok: 'i-spark', youtube: 'i-spark', instagram: 'i-spark', calendar: 'i-cal', drive: 'i-lib' };

  let cfg = null, db = null, live = false;
  const S = { view: 'chat', chatId: null, space: null, busy: false, abort: null, rec: null, listening: false, talk: false, query: '', liveFeed: null };

  // ---------- small helpers ----------
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2));
  const now = () => Date.now();
  const clip = (s, n) => String(s == null ? '' : s).slice(0, n);
  function h(tag, props, ...kids) {
    const e = document.createElement(tag);
    if (props) for (const [k, v] of Object.entries(props)) {
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : v);
    }
    for (const k of kids.flat()) if (k != null && k !== false) e.append(k.nodeType ? k : document.createTextNode(String(k)));
    return e;
  }
  function icon(id) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const u = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    u.setAttribute('href', '#' + id); s.append(u); s.setAttribute('aria-hidden', 'true');
    return s;
  }
  function ago(ts) {
    const d = (now() - ts) / 1000;
    if (d < 60) return 'just now';
    if (d < 3600) return Math.floor(d / 60) + 'm ago';
    if (d < 86400) return Math.floor(d / 3600) + 'h ago';
    if (d < 86400 * 7) return Math.floor(d / 86400) + 'd ago';
    return new Date(ts).toLocaleDateString();
  }
  let toastT = 0;
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 3200);
  }
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Tiny, safe markdown: paragraphs, "- " lists, **bold**, "> " quotes, https links. Input is escaped first.
  function md(text) {
    const inline = (s) => esc(s)
      .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
      .replace(/(https:\/\/[^\s<>"']+[^\s<>"'.,;:!?)])/g, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>');
    const out = [];
    for (const block of String(text).split(/\n{2,}/)) {
      const lines = block.split('\n');
      if (lines.every((l) => /^\s*[-•]\s+/.test(l))) out.push('<ul>' + lines.map((l) => '<li>' + inline(l.replace(/^\s*[-•]\s+/, '')) + '</li>').join('') + '</ul>');
      else if (lines.every((l) => /^>\s?/.test(l))) out.push('<blockquote class="draft">' + lines.map((l) => inline(l.replace(/^>\s?/, ''))).join('<br>') + '</blockquote>');
      else out.push('<p>' + lines.map(inline).join('<br>') + '</p>');
    }
    return out.join('');
  }
  const plain = (text) => String(text).replace(/\*\*/g, '').replace(/^>\s?/gm, '').replace(/https:\/\/\S+/g, 'link');

  // ---------- storage (this browser only) ----------
  const KEY = () => 'ramo_portal_' + cfg.id;
  function blank() {
    return { chats: [], ideas: [], goals: [], library: [], requests: [], spaces: [], settings: { theme: 'system', speak: false, voice: '', keepListening: true, notify: { ramo: true, feed: true, weekly: false } } };
  }
  function load() {
    let d = null;
    try { d = JSON.parse(localStorage.getItem(KEY()) || 'null'); } catch (e) { d = null; }
    const b = blank();
    if (!d || typeof d !== 'object') return b;
    for (const k of Object.keys(b)) if (k !== 'settings' && !Array.isArray(d[k])) d[k] = b[k];
    d.settings = Object.assign(b.settings, d.settings || {});
    return d;
  }
  function save() { try { localStorage.setItem(KEY(), JSON.stringify(db)); } catch (e) { /* private mode: keep going in memory */ } }
  const codeKey = () => 'ramo_portal_code_' + cfg.id;
  function getCode() { try { return localStorage.getItem(codeKey()) || ''; } catch (e) { return S.code || ''; } }
  function setCode(v) { S.code = v; try { v ? localStorage.setItem(codeKey(), v) : localStorage.removeItem(codeKey()); } catch (e) { /* memory only */ } }

  // ---------- boot ----------
  async function boot() {
    const p = new URLSearchParams(location.search);
    let id = (p.get('c') || 'sample').toLowerCase();
    if (!/^[a-z0-9][a-z0-9-]{0,59}$/.test(id)) id = 'sample';
    cfg = await fetchCustomer(id);
    if (!cfg && id !== 'sample') { cfg = await fetchCustomer('sample'); toast('That portal was not found. Showing the sample.'); }
    if (!cfg) { document.body.textContent = 'Portal could not load. Please contact Ramo Works.'; return; }
    cfg.connectors = Array.isArray(cfg.connectors) ? cfg.connectors : [];
    cfg.spaces = Array.isArray(cfg.spaces) ? cfg.spaces : [];
    cfg.assistant = cfg.assistant || { name: 'Assistant' };
    live = typeof cfg.api === 'string' && (/^https:\/\/[^\s]+$/.test(cfg.api) || /^\/[^\s/][^\s]*$/.test(cfg.api));
    db = load();
    applyBrand();
    applyTheme();
    wire();
    renderAll();
    micUi();
    if (live && !getCode()) askCode();
    if (live) refreshFeed();
  }
  async function fetchCustomer(id) {
    try {
      const r = await fetch('customers/' + id + '.json', { cache: 'no-cache' });
      if (!r.ok) return null;
      const j = await r.json();
      return j && typeof j === 'object' ? j : null;
    } catch (e) { return null; }
  }
  function applyBrand() {
    const b = cfg.brand || {};
    const ok = (c) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);
    if (ok(b.accent)) document.documentElement.style.setProperty('--accent', b.accent);
    if (ok(b.accent2)) document.documentElement.style.setProperty('--accent2', b.accent2);
    const logo = $('#logo');
    if (typeof b.logo === 'string' && (/^https:\/\/[\w\-./%]+$/.test(b.logo) || /^[\w\-/]+\.(png|jpe?g|svg|webp)$/i.test(b.logo))) logo.style.backgroundImage = 'url("' + b.logo + '")';
    else logo.textContent = clip(b.initials || cfg.name.slice(0, 2), 3).toUpperCase();
    $('#avatar').textContent = clip(cfg.assistant.name, 1).toUpperCase();
    document.title = cfg.portalName || cfg.name + ' Portal';
    $('#portalName').textContent = cfg.portalName || cfg.name;
    $('#planLine').textContent = 'Powered by Ramo Works';
    $('#asstName').textContent = cfg.assistant.name;
    $('#asstLine').textContent = cfg.assistant.tagline || 'Your Ramo Works assistant';
    const pill = $('#modePill');
    pill.textContent = live ? 'LIVE' : 'DEMO';
    pill.classList.toggle('live', live);
    pill.title = live ? 'Connected to Ramo Works' : 'Demo mode — runs in this browser only';
    $('#fine').textContent = live
      ? cfg.assistant.name + ' can make mistakes. Emails, posts and website changes go to Ramo Works to check before they go out.'
      : 'Demo mode: answers come from a simple built-in helper and stay in this browser. Ramo Works turns on the full assistant.';
  }
  function applyTheme() {
    const t = db.settings.theme;
    if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t);
    else document.documentElement.removeAttribute('data-theme');
  }

  // ---------- wiring ----------
  function wire() {
    $('#newChat').addEventListener('click', () => { newChat(); closeSide(); });
    $('#openSide').addEventListener('click', openSide);
    $('#closeSide').addEventListener('click', closeSide);
    $('#scrim').addEventListener('click', closeSide);
    $('#search').addEventListener('input', (e) => { S.query = e.target.value.trim().toLowerCase(); renderHistory(); });
    $('#addSpace').addEventListener('click', () => openAsk({
      title: 'New space', sub: 'Spaces keep chats about one thing together, like “Spring league” or “Grand opening”.',
      placeholder: 'Space name', ok: 'Create', rows: 1,
      onOk: (name) => { const n = clip(name.trim(), 40); if (!n) return; const sp = { id: 'u-' + uid().slice(0, 8), name: n, icon: 'spark', custom: true }; db.spaces.push(sp); save(); enterSpace(sp.id); },
    }));
    $('#leaveSpace').addEventListener('click', () => { S.space = null; newChat(); });
    $('#sosSide').addEventListener('click', openSOS);
    $('#sosTop').addEventListener('click', openSOS);
    $('#openSettings').addEventListener('click', () => { closeSide(); openSettings(); });
    $('#settings').addEventListener('click', (e) => { if (e.target.closest('[data-close]') || e.target === $('#settings')) $('#settings').close(); });
    $('#composer').addEventListener('submit', (e) => { e.preventDefault(); if (S.busy) stop(); else send($('#input').value); });
    const ta = $('#input');
    ta.addEventListener('input', grow);
    ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(pointer: fine)').matches) { e.preventDefault(); $('#composer').requestSubmit(); } });
    $('#micBtn').addEventListener('click', () => (S.listening ? stopListening() : listen()));
    $('#talkBtn').addEventListener('click', toggleTalk);
    $('#ideaForm').addEventListener('submit', (e) => { e.preventDefault(); const v = $('#ideaIn').value.trim(); if (!v) return; addIdea({ title: v }); $('#ideaIn').value = ''; renderIdeas(); renderTabs(); });
    $('#goalForm').addEventListener('submit', (e) => { e.preventDefault(); const v = $('#goalIn').value.trim(); if (!v) return; addGoal({ title: v }); $('#goalIn').value = ''; renderGoals(); renderTabs(); });
    $('#libForm').addEventListener('submit', (e) => { e.preventDefault(); const v = $('#libIn').value.trim(); if (!v) return; addLibrary(v); $('#libIn').value = ''; renderLibrary(); renderTabs(); });
    $('#codeForm').addEventListener('submit', () => {
      const v = $('#codeIn').value.trim(); if (v) { setCode(v); $('#codeIn').value = ''; $('#codeErr').hidden = true; refreshFeed(); }
    });
    if ('speechSynthesis' in window) speechSynthesis.addEventListener?.('voiceschanged', () => { if ($('#settings').open) openSettings(); });
  }
  function grow() { const ta = $('#input'); ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 180) + 'px'; }
  function openSide() { $('#side').classList.add('open'); $('#scrim').hidden = false; }
  function closeSide() { $('#side').classList.remove('open'); $('#scrim').hidden = true; }

  // ---------- rendering ----------
  function renderAll() { renderTabs(); renderSpaces(); renderHistory(); renderView(); }
  function counts() {
    return { chat: 0, feed: db.requests.filter((r) => r.status !== 'done').length, ideas: db.ideas.length, goals: db.goals.filter((g) => !g.done).length, library: db.library.length };
  }
  function renderTabs() {
    const c = counts();
    const side = $('#sideTabs'), bar = $('#tabbar');
    side.replaceChildren(); bar.replaceChildren();
    for (const [id, label, ic] of TABS) {
      const cur = S.view === id ? 'page' : null;
      side.append(h('button', { 'aria-current': cur, 'data-tab': id, onclick: () => { show(id); closeSide(); } }, icon(ic), label, c[id] ? h('span', { class: 'count', text: c[id] }) : null));
      bar.append(h('button', { 'aria-current': cur, 'data-tab': id, onclick: () => show(id) }, icon(ic), id === 'chat' ? 'Chat' : label));
    }
  }
  function allSpaces() { return cfg.spaces.concat(db.spaces); }
  function renderSpaces() {
    const box = $('#spaces'); box.replaceChildren();
    for (const sp of allSpaces()) {
      box.append(h('button', { class: 'space', 'aria-current': S.space === sp.id ? 'true' : null, onclick: () => { enterSpace(sp.id); closeSide(); } }, icon(ICONS[sp.icon] || 'i-spark'), sp.name));
    }
    if (!box.children.length) box.append(h('p', { class: 'empty-note', text: 'No spaces yet.' }));
  }
  function renderHistory() {
    const box = $('#history'); box.replaceChildren();
    let list = db.chats.slice().sort((a, b) => b.updated - a.updated);
    if (S.space) list = list.filter((c) => c.space === S.space);
    if (S.query) list = list.filter((c) => c.title.toLowerCase().includes(S.query) || c.messages.some((m) => String(m.content).toLowerCase().includes(S.query)));
    for (const c of list.slice(0, 200)) {
      const sp = allSpaces().find((s) => s.id === c.space);
      box.append(h('button', { class: 'hist', 'aria-current': c.id === S.chatId ? 'true' : null, onclick: () => { openChat(c.id); closeSide(); } },
        h('span', { text: c.title }), h('small', { text: (sp ? sp.name + ' · ' : '') + ago(c.updated) })));
    }
    if (!list.length) box.append(h('p', { class: 'empty-note', text: S.query ? 'No chats match.' : 'Your chats will show up here.' }));
  }
  function show(view) {
    S.view = view;
    for (const [id] of TABS) $('#view-' + id).hidden = id !== view;
    renderTabs();
    renderView();
  }
  function renderView() {
    if (S.view === 'chat') renderThread();
    if (S.view === 'feed') renderFeed();
    if (S.view === 'ideas') renderIdeas();
    if (S.view === 'goals') renderGoals();
    if (S.view === 'library') renderLibrary();
  }
  const chat = () => db.chats.find((c) => c.id === S.chatId) || null;

  function renderThread() {
    const box = $('#thread'); box.replaceChildren();
    const sp = allSpaces().find((s) => s.id === S.space);
    $('#spaceBar').hidden = !sp;
    if (sp) $('#spaceName').textContent = 'Space: ' + sp.name;
    const c = chat();
    if (!c || !c.messages.length) {
      const sugg = (Array.isArray(cfg.suggestions) ? cfg.suggestions : []).slice(0, 4);
      box.append(h('div', { class: 'hello' },
        h('button', { class: 'big-mic', 'aria-label': 'Talk to ' + cfg.assistant.name, onclick: () => { if (!S.talk) toggleTalk(); } }, icon('i-mic')),
        h('h1', { text: 'Talk to ' + cfg.assistant.name }),
        h('p', { text: cfg.assistant.greeting || 'Ask me anything.' }),
        h('div', { class: 'chips' }, sugg.map((s) => h('button', { class: 'chip', onclick: () => send(s) }, s)))));
    } else {
      for (const m of c.messages) box.append(renderMsg(m));
    }
    if (S.busy) box.append(h('div', { class: 'msg ai', id: 'typing' }, h('div', { class: 'bubble typing', 'aria-label': cfg.assistant.name + ' is thinking' }, h('i'), h('i'), h('i'))));
    renderHistory();
    requestAnimationFrame(() => { box.scrollTop = box.scrollHeight; });
    const sendBtn = $('#sendBtn');
    sendBtn.replaceChildren(icon(S.busy ? 'i-stop' : 'i-send'));
    sendBtn.setAttribute('aria-label', S.busy ? 'Stop' : 'Send');
  }
  function renderMsg(m) {
    if (m.role === 'user') return h('div', { class: 'msg me' }, h('div', { class: 'bubble', text: m.content }));
    const b = h('div', { class: 'bubble' }); b.innerHTML = md(m.content);
    const wrap = h('div', { class: 'msg ai' }, h('div', { class: 'who-line', text: cfg.assistant.name }), b);
    for (const card of m.cards || []) {
      wrap.append(h('div', { class: 'action-card' }, icon(card.icon || 'i-ramo'), h('div', null, h('b', { text: card.title }), card.body ? h('span', { text: card.body }) : null)));
    }
    if (!m.error) {
      wrap.append(h('div', { class: 'acts' },
        h('button', { onclick: () => copy(m.content) }, icon('i-copy'), 'Copy'),
        h('button', { onclick: () => speak(m.content, true) }, icon('i-speak'), 'Read aloud'),
        h('button', { onclick: () => { addIdea({ title: firstLine(m.content), note: m.content }); renderTabs(); toast('Saved to Ideas'); } }, icon('i-idea'), 'Save idea'),
        h('button', { onclick: () => { addLibrary(m.content, 'Saved answer'); renderTabs(); toast('Saved to Library'); } }, icon('i-bookmark'), 'Save')));
    }
    return wrap;
  }
  const firstLine = (t) => clip(plain(t).split('\n').find((l) => l.trim()) || 'Idea', 90);
  async function copy(t) { try { await navigator.clipboard.writeText(t); toast('Copied'); } catch (e) { toast('Copy is blocked here — press and hold to select instead.'); } }

  // ---------- chats ----------
  function newChat() { S.chatId = null; show('chat'); renderSpaces(); setTimeout(() => $('#input').focus(), 0); }
  function enterSpace(id) { S.space = id; S.chatId = null; renderSpaces(); show('chat'); }
  function openChat(id) { const c = db.chats.find((x) => x.id === id); if (!c) return; S.chatId = id; S.space = c.space || null; renderSpaces(); show('chat'); }

  async function send(raw) {
    const text = clip(String(raw || '').trim(), 8000);
    if (!text || S.busy) return;
    if (S.listening) stopListening(true);
    $('#input').value = ''; grow();
    let c = chat();
    if (!c) {
      c = { id: uid(), title: clip(text.replace(/\s+/g, ' '), 60), space: S.space, created: now(), updated: now(), messages: [] };
      db.chats.unshift(c); S.chatId = c.id;
    }
    if (S.view !== 'chat') show('chat');
    c.messages.push({ role: 'user', content: text, ts: now() });
    c.updated = now();
    save();
    S.busy = true; S.abort = new AbortController();
    renderThread();
    let res;
    try {
      res = live ? await liveReply(c, S.abort.signal) : await demoReply(text, c, S.abort.signal);
    } catch (e) {
      if (e && e.name === 'AbortError') res = null;
      else res = { reply: (e && e.userMessage) || 'Sorry, I couldn’t reach Ramo Works just now. Try again in a minute, or tap SOS if it’s urgent.', error: true };
    }
    S.busy = false; S.abort = null;
    if (res) {
      const cards = applyActions(res.actions || []);
      c.messages.push({ role: 'assistant', content: clip(res.reply || '…', 20000), ts: now(), cards, error: !!res.error });
      c.updated = now();
      save();
      renderTabs();
    }
    renderThread();
    if (res && !res.error && (db.settings.speak || S.talk)) speak(res.reply, false, () => { if (S.talk && db.settings.keepListening) listen(); });
    else if (S.talk && db.settings.keepListening) listen();
  }
  function stop() { if (S.abort) S.abort.abort(); }

  // ---------- live mode (server holds the AI key) ----------
  function apiUrl(path) { return cfg.api.replace(/\/+$/, '') + path; }
  async function call(path, opts = {}) {
    const code = getCode();
    if (!code) { askCode(); const e = new Error('no code'); e.userMessage = 'Sign in with your Ramo Works access code first.'; throw e; }
    const r = await fetch(apiUrl(path), {
      method: opts.body ? 'POST' : 'GET', signal: opts.signal,
      headers: Object.assign({ authorization: 'Bearer ' + code }, opts.body ? { 'content-type': 'application/json' } : {}),
      body: opts.body ? JSON.stringify(opts.body) : undefined,
    });
    if (r.status === 401) { setCode(''); askCode(true); const e = new Error('401'); e.userMessage = 'Your access code didn’t work. Sign in again, or tap SOS to reach Ramo.'; throw e; }
    if (r.status === 429) { const e = new Error('429'); e.userMessage = 'That’s a lot of messages at once. Give it a minute and try again.'; throw e; }
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }
  async function liveReply(c, signal) {
    const sp = allSpaces().find((s) => s.id === c.space);
    const messages = c.messages.filter((m) => !m.error && (m.role === 'user' || m.role === 'assistant')).slice(-40).map((m) => ({ role: m.role, content: m.content }));
    const j = await call('/chat', {
      signal,
      body: {
        customer: cfg.id, space: sp ? sp.name : null, messages,
        context: { goals: db.goals.slice(0, 20).map((g) => ({ title: g.title, progress: g.progress, done: !!g.done })), ideas: db.ideas.slice(0, 20).map((i) => i.title) },
      },
    });
    return { reply: String(j.reply || ''), actions: Array.isArray(j.actions) ? j.actions : [] };
  }
  function askCode(bad) { $('#codeErr').hidden = !bad; if (!$('#codeDlg').open) $('#codeDlg').showModal(); }
  async function refreshFeed() {
    if (!live || !getCode()) return;
    try { const j = await call('/feed'); S.liveFeed = Array.isArray(j.items) ? j.items : []; if (S.view === 'feed') renderFeed(); } catch (e) { /* feed is optional */ }
  }

  // ---------- actions coming back from the assistant ----------
  function applyActions(actions) {
    const cards = [];
    for (const a of actions.slice(0, 10)) {
      if (!a || typeof a !== 'object') continue;
      if (a.type === 'idea' && a.title) { addIdea(a); cards.push({ icon: 'i-idea', title: 'Saved to Ideas', body: clip(a.title, 120) }); }
      else if (a.type === 'goal' && a.title) { addGoal(a); cards.push({ icon: 'i-goal', title: 'Added to Goals', body: clip(a.title, 120) }); }
      else if (a.type === 'request' && a.title) {
        const r = addRequest(a);
        cards.push({ icon: r.kind === 'sos' ? 'i-sos' : 'i-ramo', title: r.kind === 'sos' ? 'Sent to Ramo as urgent' : 'Flagged for Ramo to check', body: r.title });
      }
    }
    return cards;
  }
  function addIdea(a) { db.ideas.unshift({ id: uid(), title: clip(a.title, 200), note: clip(a.note || '', 4000), ts: now() }); save(); }
  function addGoal(a) { db.goals.unshift({ id: uid(), title: clip(a.title, 160), target: clip(a.target || '', 80), progress: Math.max(0, Math.min(100, Number(a.progress) || 0)), done: false, ts: now() }); save(); }
  function addRequest(a) {
    const r = {
      id: clip(a.id || uid(), 64), kind: ['email', 'post', 'website', 'sos', 'connect', 'issue', 'other'].includes(a.kind) ? a.kind : 'other',
      channel: clip(a.channel || '', 40), title: clip(a.title, 160), details: clip(a.details || '', 4000), draft: clip(a.draft || '', 8000),
      status: a.status === 'done' ? 'done' : 'waiting', ts: now(),
    };
    db.requests.unshift(r); save();
    return r;
  }
  function addLibrary(text, label) {
    const t = clip(text, 8000);
    const link = /^https:\/\/\S+$/.test(t);
    db.library.unshift({ id: uid(), type: link ? 'link' : (label ? 'answer' : 'note'), title: link ? t.replace(/^https:\/\//, '').slice(0, 80) : (label || firstLine(t)), body: t, ts: now() });
    save();
  }
  // Request to Ramo made by the customer directly (SOS, ask Ramo, report an issue).
  async function sendToRamo(kind, title, details) {
    const r = addRequest({ kind, title, details });
    renderTabs();
    if (live) {
      try { const j = await call('/request', { body: { customer: cfg.id, kind, title: r.title, details: r.details } }); if (j && j.id) { r.id = clip(j.id, 64); save(); } toast(kind === 'sos' ? 'Sent to Ramo as urgent' : 'Sent to Ramo'); }
      catch (e) { toast('Saved here. It will need to be re-sent — Ramo could not be reached.'); r.unsent = true; save(); }
    } else toast(kind === 'sos' ? 'Demo: marked urgent for Ramo (saved in this browser)' : 'Demo: saved for Ramo in this browser');
    if (S.view === 'feed') renderFeed();
  }

  // ---------- Feed / Ideas / Goals / Library ----------
  function card(ic, title, body, meta, tools, extra) {
    return h('div', { class: 'card' + (extra && extra.done ? ' done' : '') }, h('div', { class: 'ic' }, icon(ic)),
      h('div', { class: 'body' }, h('b', { text: title }), body ? h('p', { text: body }) : null, extra && extra.tag ? h('span', { class: 'tag ' + extra.tag[0], text: extra.tag[1] }) : null, extra && extra.more),
      h('div', null, meta ? h('div', { class: 'meta', text: meta }) : null, tools ? h('div', { class: 'tools' }, tools) : null));
  }
  const tool = (ic, label, fn) => h('button', { class: 'mini', 'aria-label': label, title: label, onclick: fn }, icon(ic));
  function renderFeed() {
    const box = $('#feedList'); box.replaceChildren();
    for (const r of db.requests) {
      const tag = r.kind === 'sos' ? ['sos', r.status === 'done' ? 'Handled' : 'Urgent · waiting on Ramo'] : r.status === 'done' ? ['ok', 'Done'] : ['wait', 'Waiting on Ramo'];
      box.append(card(r.kind === 'sos' ? 'i-sos' : r.kind === 'email' ? 'i-mail' : r.kind === 'website' ? 'i-globe' : r.kind === 'post' ? 'i-spark' : 'i-ramo',
        r.title, r.draft || r.details, ago(r.ts),
        [tool('i-check', 'Mark done', () => { r.status = r.status === 'done' ? 'waiting' : 'done'; save(); renderFeed(); renderTabs(); })], { tag }));
    }
    const feed = live ? (S.liveFeed || []) : (Array.isArray(cfg.demoFeed) ? cfg.demoFeed : []);
    for (const f of feed.slice(0, 50)) {
      if (!f || typeof f !== 'object') continue;
      box.append(card(CONNECTOR_ICONS[f.kind] || 'i-ramo', clip(f.title, 160), clip(f.body || '', 600), clip(f.ago || (f.ts ? ago(f.ts) : ''), 20)));
    }
    const pending = cfg.connectors.filter((c) => c.status !== 'connected');
    if (pending.length) box.append(card('i-ramo', 'Connections Ramo is handling', pending.map((c) => c.label + ' — ' + statusText(c.status)).join('\n'), null, null, { tag: ['off', 'You don’t need to connect anything'] }));
    if (!box.children.length) box.append(h('p', { class: 'empty-note', text: 'Nothing yet.' }));
  }
  function renderIdeas() {
    const box = $('#ideaList'); box.replaceChildren();
    for (const i of db.ideas) {
      box.append(card('i-idea', i.title, i.note && i.note !== i.title ? clip(plain(i.note), 400) : '', ago(i.ts), [
        tool('i-chat', 'Talk it through', () => { S.chatId = null; send('Let’s work on this idea: ' + i.title); }),
        tool('i-trash', 'Delete idea', () => { db.ideas = db.ideas.filter((x) => x !== i); save(); renderIdeas(); renderTabs(); }),
      ]));
    }
    if (!db.ideas.length) box.append(h('p', { class: 'empty-note', text: 'No ideas yet. Tap “Save idea” under any answer, or add one above.' }));
  }
  function renderGoals() {
    const box = $('#goalList'); box.replaceChildren();
    for (const g of db.goals) {
      const lab = h('span', { class: 'meta', text: g.progress + '%' });
      const range = h('input', { type: 'range', min: '0', max: '100', step: '5', value: String(g.progress), 'aria-label': 'Progress for ' + g.title });
      range.addEventListener('input', () => { g.progress = Number(range.value); lab.textContent = g.progress + '%'; });
      range.addEventListener('change', () => { if (g.progress >= 100) g.done = true; save(); renderGoals(); renderTabs(); });
      box.append(card('i-goal', g.title, g.target ? 'Target: ' + g.target : '', null, [
        tool('i-check', g.done ? 'Mark not done' : 'Mark done', () => { g.done = !g.done; if (g.done) g.progress = 100; save(); renderGoals(); renderTabs(); }),
        tool('i-chat', 'Plan this goal', () => { S.chatId = null; send('Help me make a plan for this goal: ' + g.title); }),
        tool('i-trash', 'Delete goal', () => { db.goals = db.goals.filter((x) => x !== g); save(); renderGoals(); renderTabs(); }),
      ], { done: g.done, more: h('div', null, range, lab) }));
    }
    if (!db.goals.length) box.append(h('p', { class: 'empty-note', text: 'No goals yet. Add one above, or tell ' + cfg.assistant.name + ' “add a goal…”.' }));
  }
  function renderLibrary() {
    const box = $('#libList'); box.replaceChildren();
    if (cfg.website && /^https:\/\//.test(cfg.website)) {
      box.append(card('i-globe', 'Your website', cfg.website.replace(/^https:\/\//, ''), null, [h('a', { class: 'mini', href: cfg.website, target: '_blank', rel: 'noopener noreferrer', 'aria-label': 'Open website' }, icon('i-globe'))]));
    }
    for (const it of db.library) {
      const tools = [];
      if (it.type === 'link') tools.push(h('a', { class: 'mini', href: it.body, target: '_blank', rel: 'noopener noreferrer', 'aria-label': 'Open link' }, icon('i-globe')));
      else tools.push(tool('i-copy', 'Copy', () => copy(it.body)));
      tools.push(tool('i-trash', 'Delete', () => { db.library = db.library.filter((x) => x !== it); save(); renderLibrary(); renderTabs(); }));
      box.append(card(it.type === 'link' ? 'i-globe' : it.type === 'answer' ? 'i-bookmark' : 'i-lib', it.title, it.type === 'link' ? it.body : clip(plain(it.body), 500), ago(it.ts), tools));
    }
    if (!box.children.length) box.append(h('p', { class: 'empty-note', text: 'Nothing saved yet.' }));
  }

  // ---------- dialogs ----------
  let askHandler = null;
  function openAsk({ title, sub, placeholder, prefill, ok, rows, onOk }) {
    $('#askTitle').textContent = title; $('#askSub').textContent = sub || '';
    const t = $('#askText'); t.value = prefill || ''; t.placeholder = placeholder || 'What do you need?'; t.rows = rows || 4;
    $('#askOk').textContent = ok || 'Send to Ramo';
    askHandler = onOk;
    $('#askDlg').showModal();
    setTimeout(() => t.focus(), 0);
  }
  $('#askDlg').addEventListener('close', () => {
    const v = $('#askText').value.trim();
    if ($('#askDlg').returnValue === 'ok' && v && askHandler) askHandler(v);
    askHandler = null; $('#askDlg').returnValue = '';
  });
  function openSOS() {
    closeSide();
    openAsk({ title: 'SOS — get help now', sub: 'This goes straight to Ramo Works and is marked urgent.', placeholder: 'What’s wrong? (Website down, wrong post, can’t get in…)', ok: 'Send urgent', onOk: (v) => sendToRamo('sos', 'SOS: ' + clip(v, 120), v) });
  }

  function statusText(s) { return s === 'connected' ? 'Connected · managed by Ramo' : s === 'pending' ? 'Ramo is setting this up' : 'Not set up yet'; }
  function sw(checked, label, onChange) {
    const inp = h('input', { type: 'checkbox', role: 'switch', 'aria-label': label }); inp.checked = !!checked;
    inp.addEventListener('change', () => onChange(inp.checked));
    return h('label', { class: 'switch' }, inp, h('span'));
  }
  function row(title, sub, control) { return h('div', { class: 'set-row' }, h('div', { class: 'body' }, h('b', { text: title }), sub ? h('small', { text: sub }) : null), control || null); }
  function openSettings() {
    const body = $('#settingsBody'); body.replaceChildren();
    const st = db.settings;
    // Account
    body.append(h('section', { class: 'set-group' }, h('h3', { text: 'Account' }),
      row(cfg.name, (cfg.plan || 'Ramo Works') + ' · managed by Ramo Works'),
      row(live ? 'Connected to Ramo Works' : 'Demo mode', live ? 'Chats go to your Ramo Works assistant.' : 'Everything stays in this browser until Ramo Works turns on your live assistant.'),
      live ? row('Sign out', 'Removes your access code from this device', h('button', { class: 'btn ghost', onclick: () => { setCode(''); $('#settings').close(); askCode(); } }, 'Sign out')) : null));
    // Connectors
    const conn = h('section', { class: 'set-group' }, h('h3', { text: 'Connectors' }),
      row('You don’t connect anything', 'Ramo Works connects and looks after your website, email and socials for you.'));
    for (const c of cfg.connectors) {
      const tag = c.status === 'connected' ? ['ok', 'Connected'] : c.status === 'pending' ? ['wait', 'Setting up'] : ['off', 'Off'];
      conn.append(h('div', { class: 'set-row' }, h('div', { class: 'ic card-ic' }, icon(CONNECTOR_ICONS[c.id] || 'i-ramo')),
        h('div', { class: 'body' }, h('b', { text: c.label }), h('small', { text: c.status === 'connected' ? (c.detail || 'Managed by Ramo') : (c.detail ? c.detail + ' · ' : '') + statusText(c.status) })),
        c.status === 'connected' ? h('span', { class: 'tag ' + tag[0], text: tag[1] })
          : h('button', { class: 'btn ghost', onclick: () => { $('#settings').close(); openAsk({ title: 'Ask Ramo about ' + c.label, sub: 'Ramo Works will set this up and let you know.', prefill: 'Please connect my ' + c.label + '.', onOk: (v) => sendToRamo('connect', 'Connect ' + c.label, v) }); } }, 'Ask Ramo')));
    }
    body.append(conn);
    // Notifications
    const nt = st.notify;
    const setN = (k) => (v) => { nt[k] = v; save(); };
    body.append(h('section', { class: 'set-group' }, h('h3', { text: 'Notifications' }),
      row('Updates from Ramo', 'When Ramo finishes something you asked for', sw(nt.ramo, 'Updates from Ramo', setN('ramo'))),
      row('New activity', 'Emails, comments and posts in your Feed', sw(nt.feed, 'New activity', setN('feed'))),
      row('Weekly summary', 'A short recap every Monday', sw(nt.weekly, 'Weekly summary', setN('weekly')))));
    // Appearance
    const theme = h('select', { 'aria-label': 'Theme' }, ['system', 'light', 'dark'].map((t) => h('option', { value: t, text: t[0].toUpperCase() + t.slice(1) })));
    theme.value = st.theme; theme.addEventListener('change', () => { st.theme = theme.value; save(); applyTheme(); });
    body.append(h('section', { class: 'set-group' }, h('h3', { text: 'Appearance' }), row('Theme', null, theme)));
    // Voice
    const voices = ('speechSynthesis' in window ? speechSynthesis.getVoices() : []).filter((v) => /^en/i.test(v.lang));
    const vsel = h('select', { 'aria-label': 'Voice' }, h('option', { value: '', text: 'Default' }), voices.map((v) => h('option', { value: v.name, text: v.name })));
    vsel.value = st.voice || ''; vsel.addEventListener('change', () => { st.voice = vsel.value; save(); speak('Hi, this is ' + cfg.assistant.name + '.', true); });
    body.append(h('section', { class: 'set-group' }, h('h3', { text: 'Voice' }),
      row('Read replies out loud', 'Talk mode always reads replies', sw(st.speak, 'Read replies out loud', (v) => { st.speak = v; save(); })),
      row('Keep listening in Talk mode', 'After a reply, listen for your next question', sw(st.keepListening, 'Keep listening', (v) => { st.keepListening = v; save(); })),
      voices.length ? row('Voice', null, vsel) : row('Voice', 'This browser has no voices to pick from.')));
    // Data
    body.append(h('section', { class: 'set-group' }, h('h3', { text: 'Data controls' }),
      row('Download my data', 'Chats, ideas, goals and library as a file', h('button', { class: 'btn ghost', onclick: exportData }, 'Download')),
      row('Clear chat history', 'Deletes past chats on this device', h('button', { class: 'btn ghost', onclick: () => { if (confirm('Delete all past chats on this device?')) { db.chats = []; S.chatId = null; save(); renderAll(); toast('Chat history cleared'); } } }, 'Clear')),
      row('Clear everything', 'Chats, ideas, goals, library and settings on this device', h('button', { class: 'btn ghost', onclick: () => { if (confirm('Delete everything saved on this device?')) { db = blank(); S.chatId = null; S.space = null; save(); applyTheme(); renderAll(); renderSpaces(); $('#settings').close(); toast('Cleared'); } } }, 'Clear'))));
    // Help
    body.append(h('section', { class: 'set-group' }, h('h3', { text: 'Help' }),
      row('Report an issue', 'Tell Ramo Works what went wrong', h('button', { class: 'btn ghost', onclick: () => { $('#settings').close(); openAsk({ title: 'Report an issue', sub: 'Ramo Works will look into it.', onOk: (v) => sendToRamo('issue', 'Issue: ' + clip(v, 100), v) }); } }, 'Report')),
      row('SOS — get help now', 'Urgent help from Ramo Works', h('button', { class: 'btn accent', onclick: () => { $('#settings').close(); openSOS(); } }, 'SOS')),
      row('About', 'Ramo Works Portal · ' + (live ? 'live' : 'demo build'))));
    if (!$('#settings').open) $('#settings').showModal();
  }
  function exportData() {
    const blob = new Blob([JSON.stringify({ customer: cfg.id, exported: new Date().toISOString(), data: db }, null, 2)], { type: 'application/json' });
    const a = h('a', { href: URL.createObjectURL(blob), download: cfg.id + '-portal-data.json' });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  // ---------- voice ----------
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  function listen() {
    if (!SR) { toast('Voice typing isn’t available in this browser. You can type instead.'); setTalk(false); return; }
    if (S.listening || S.busy) return;
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    const rec = new SR(); S.rec = rec;
    rec.lang = navigator.language || 'en-US'; rec.interimResults = true; rec.continuous = false;
    const base = $('#input').value ? $('#input').value.trim() + ' ' : '';
    let finalText = '';
    rec.onresult = (e) => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) finalText += e.results[i][0].transcript; else interim += e.results[i][0].transcript;
      }
      $('#input').value = base + finalText + interim; grow();
    };
    rec.onerror = (e) => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { toast('Microphone is blocked. Allow it in your browser settings, or type.'); setTalk(false); } };
    rec.onend = () => {
      S.listening = false; S.rec = null; micUi();
      if (S.cancelSend) { S.cancelSend = false; return; }
      if (S.talk && finalText.trim()) send($('#input').value);
    };
    try { rec.start(); S.listening = true; micUi(); } catch (e) { S.listening = false; micUi(); }
  }
  function stopListening(cancelSend) { if (S.rec) { S.cancelSend = !!cancelSend; try { S.rec.stop(); } catch (e) { /* already stopped */ } } }
  function micUi() {
    $('#micBtn').classList.toggle('on', S.listening);
    $('#micBtn').setAttribute('aria-label', S.listening ? 'Stop listening' : 'Talk instead of typing');
    $('#talkLabel').textContent = S.talk ? (S.listening ? 'Listening…' : 'On') : 'Talk';
    $('#talkBtn').setAttribute('aria-label', S.talk ? 'Stop talking with ' + cfg.assistant.name : 'Talk to ' + cfg.assistant.name);
  }
  function setTalk(on) {
    S.talk = on; $('#talkBtn').setAttribute('aria-pressed', on ? 'true' : 'false');
    if (!on) { stopListening(true); if ('speechSynthesis' in window) speechSynthesis.cancel(); }
    micUi();
  }
  function toggleTalk() { if (S.talk) setTalk(false); else { setTalk(true); listen(); } }
  function speak(text, force, done) {
    if (!('speechSynthesis' in window)) { if (force) toast('Read aloud isn’t available in this browser.'); if (done) done(); return; }
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(clip(plain(text), 3000));
    const v = speechSynthesis.getVoices().find((x) => x.name === db.settings.voice);
    if (v) u.voice = v;
    u.onend = () => { if (done) done(); };
    u.onerror = () => { if (done) done(); };
    speechSynthesis.speak(u);
  }

  // ---------- demo assistant (runs only when no live server is set) ----------
  function wait(ms, signal) {
    return new Promise((res, rej) => {
      const t = setTimeout(res, ms);
      if (signal) signal.addEventListener('abort', () => { clearTimeout(t); rej(new DOMException('stopped', 'AbortError')); }, { once: true });
    });
  }
  async function demoReply(text, c, signal) {
    await wait(500 + Math.random() * 700, signal);
    return demoBrain(text);
  }
  const conn = (id) => cfg.connectors.find((x) => x.id === id);
  const isOn = (id) => (conn(id) || {}).status === 'connected';
  function topicOf(text) {
    const m = text.match(/\b(?:for|about|on|announcing|to announce)\s+(.{3,})$/i);
    let t = (m ? m[1] : text).replace(/[.?!]+$/, '').trim();
    return t.length > 90 ? t.slice(0, 90) + '…' : t;
  }
  const tagOf = (s) => '#' + String(s).replace(/[^a-z0-9]/gi, '');
  function demoBrain(text) {
    const t = text.toLowerCase();
    const A = cfg.assistant.name;
    const actions = [];
    const ramoNote = 'I’ve flagged it for Ramo Works to check — nothing goes out until they do. You’ll see it in your **Feed**.';

    if (/\b(sos|emergency|urgent|asap|help now|site is down|website is down|hacked)\b/.test(t)) {
      actions.push({ type: 'request', kind: 'sos', title: 'SOS: ' + clip(text, 120), details: text });
      return { reply: 'I’ve sent this to Ramo Works as **urgent**. Someone will get on it right away.\n\nIf you can, add anything else that helps — what you were doing, and what you see.', actions };
    }
    if (/waiting on ramo|what'?s waiting|what is waiting|pending|my requests|status/.test(t)) {
      const open = db.requests.filter((r) => r.status !== 'done');
      if (!open.length) return { reply: 'Nothing is waiting on Ramo right now. Ask me to draft an email, a post or a website change and I’ll queue it up.', actions };
      return { reply: 'Here’s what’s waiting on Ramo:\n\n' + open.slice(0, 8).map((r) => '- ' + r.title + ' (' + ago(r.ts) + ')').join('\n'), actions };
    }
    if (/\b(idea)\b/.test(t) && /\b(save|add|new|remember|note)\b|^idea[:\s]/.test(t)) {
      const title = clip(text.replace(/^(please\s+)?(save|add|remember|note)( this| an| a| my)?( new)? idea[:\s-]*/i, '').replace(/^idea[:\s-]*/i, '') || text, 200);
      actions.push({ type: 'idea', title });
      return { reply: 'Saved to your **Ideas**: “' + title + '”. Want me to turn it into a post, an email or a plan?', actions };
    }
    if (/\bgoal\b/.test(t) && /\b(add|set|new|make|create)\b|^goal[:\s]/.test(t)) {
      const title = clip(text.replace(/^(please\s+)?(add|set|make|create)( a| my)?( new)? goal[:\s-]*/i, '').replace(/^goal[:\s-]*/i, '') || text, 160);
      actions.push({ type: 'goal', title });
      return { reply: 'Added to your **Goals**: “' + title + '”. You can move the progress bar on the Goals tab any time. Want a week-by-week plan to get there?', actions };
    }
    const social = /tiktok/.test(t) ? 'tiktok' : /youtube|yt short|\bshorts?\b/.test(t) ? 'youtube' : /instagram|\binsta\b|\big\b|reel/.test(t) ? 'instagram' : null;
    if (social || /\b(caption|post|hashtags?|video idea)\b/.test(t)) {
      const ch = social || 'tiktok';
      const label = (conn(ch) || { label: ch[0].toUpperCase() + ch.slice(1) }).label;
      const topic = topicOf(text);
      const draft = topic[0].toUpperCase() + topic.slice(1) + ' 🔥\nCome through and bring a friend — details in bio.\n' + tagOf(cfg.name) + ' #DMV #ComeThrough';
      actions.push({ type: 'request', kind: 'post', channel: ch, title: label + ' post: ' + clip(topic, 80), draft });
      return {
        reply: 'Here’s a ' + label + ' caption:\n\n' + draft.split('\n').map((l) => '> ' + l).join('\n') + '\n\n' +
          (isOn(ch) ? ramoNote : label + ' isn’t connected yet — Ramo is setting it up. I’ve saved the draft and flagged it for Ramo so it’s ready the day it connects.') +
          '\n\nWant a shorter version, or a hook for the first 3 seconds of the video?',
        actions,
      };
    }
    if (/\b(inbox|unread|new emails?|check (my )?(email|mail))\b/.test(t)) {
      if (!isOn('email')) {
        actions.push({ type: 'request', kind: 'connect', title: 'Connect the mailbox', details: 'Customer asked to see their inbox in the portal.' });
        return { reply: 'Your inbox shows up right here the day Ramo connects the mailbox. I’ve let Ramo know you’re asking for it.\n\nUntil then, tell me what you want to send and I’ll draft it.', actions };
      }
      const s = cfg.demoStats || {};
      return { reply: 'You have **' + (s.emails || 'a few unread') + '**. From what Ramo’s connection shows, two are booking questions and one is a vendor invoice.\n\nWant me to draft replies to the booking questions?', actions };
    }
    if (/\b(email|e-mail|newsletter|member update|update (to|for) (members|everyone|customers)|reply to|write to)\b/.test(t)) {
      const topic = topicOf(text);
      const draft = 'Subject: ' + topic[0].toUpperCase() + topic.slice(1) + '\n\nHi everyone,\n\nQuick update: ' + topic + '. We’d love to see you there — reply to this email with any questions.\n\nThank you,\n' + cfg.name;
      actions.push({ type: 'request', kind: 'email', channel: 'email', title: 'Email: ' + clip(topic, 80), draft });
      return {
        reply: 'Here’s a draft:\n\n' + draft.split('\n').map((l) => '> ' + l).join('\n') + '\n\n' +
          (isOn('email') ? ramoNote : 'The mailbox isn’t connected yet, so I’ve prepared it and flagged it for Ramo to send.') + '\n\nWant it shorter, warmer or more formal?',
        actions,
      };
    }
    if (/\b(website|site|web ?page|homepage|landing page|menu page|hours|banner|link in bio)\b/.test(t)) {
      actions.push({ type: 'request', kind: 'website', channel: 'website', title: 'Website change: ' + clip(text, 100), details: text });
      return {
        reply: 'Got it — I’ve written that up as a website change for Ramo Works:\n\n> ' + clip(text, 300) + '\n\n' +
          (isOn('website') ? 'Ramo will make the change' + (cfg.website ? ' on ' + cfg.website : '') + ' and it updates here when it’s live.' : 'Your website connection is still being set up, so Ramo will make this change by hand.') +
          '\n\nAnything else to change while they’re in there?',
        actions,
      };
    }
    if (/\b(how (did|are|is)|stats|numbers|views|followers|analytics|doing|performance|traffic)\b/.test(t)) {
      const s = cfg.demoStats;
      if (!s) return { reply: 'Your numbers show up here once Ramo connects your accounts. I’ll give you a weekly recap as soon as they do.', actions };
      return { reply: 'This week so far:\n\n- TikTok: **' + s.tiktokViews + '** views\n- YouTube: **' + s.youtubeViews + '** views\n- Website: **' + s.siteVisits + '** visits\n- Email: **' + s.emails + '**\n\nYour weekend special post is doing best. Want two more ideas in that style?', actions };
    }
    if (/^(hi|hey|hello|yo|good (morning|afternoon|evening)|what'?s up|sup)\b/.test(t)) {
      return { reply: 'Hey! I’m ' + A + ', your ' + cfg.name + ' assistant. I can:\n\n- draft emails and member updates\n- write TikTok, YouTube and Instagram posts\n- line up website changes\n- keep your ideas, goals and links in one place\n\nRamo Works checks anything that goes out. What do you need today?', actions };
    }
    if (/what can you do|how does this work|help me|what do you do|features/.test(t)) {
      return { reply: 'Just talk to me like you would a person. Try:\n\n- “Draft an email about Saturday’s event”\n- “Write a TikTok caption for our new special”\n- “Change the hours on my website”\n- “Add a goal: 50 new members by June”\n- “What’s waiting on Ramo?”\n\nTap the mic to talk instead of typing, or tap **SOS** any time you need a person.', actions };
    }
    return {
      reply: 'Good question. In this demo I can only handle the basics — drafting emails, posts and website changes, and saving ideas and goals. When Ramo Works turns on your live assistant, I’ll answer anything, with your website, email and socials in view.\n\nWant me to send this question to Ramo now?',
      actions,
    };
  }

  // test hook (read-only view of state for the automated checks)
  window.RAMO_PORTAL = { state: () => ({ cfg, db, S: Object.assign({}, S, { rec: null, abort: null }), live }) };

  boot();
})();
