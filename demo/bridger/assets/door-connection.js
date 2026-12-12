/* Same-origin demo relay. Badge verification and the door log stay on the device. */
(function () {
  'use strict';

  const prefix = 'bsc.v1.';
  const queuedEvent = 'relay.event.';
  const queuedSeen = 'relay.seen.';
  const endpoint = '/api/bridger-demo/v1/door';
  const enabled = Boolean(document.querySelector('meta[name="bridger-demo-relay"][content="enabled"]'));
  const demoMembers = {
    K7Q2: { nick: 'Mom', color: '#ff6b9a', sym: 'heart' },
    R4T9: { nick: 'Grandpa', color: '#38bdf8', sym: 'rocket' },
    L2M8: { nick: 'Ms. Lee', color: '#facc15', sym: 'star' },
    P6W3: { nick: 'Leo', color: '#4ade80', sym: 'bolt' },
  };
  const eventKinds = ['cleared', 'not', 'wait', 'wrong'];
  const eventName = 'bridger-door-update';
  let received = enabled ? read('relay.snapshot', []) : [];
  let online = false;
  let busy = false;
  let timer;

  function read(key, fallback) {
    try { return JSON.parse(localStorage.getItem(prefix + key)) ?? fallback; }
    catch (error) { return fallback; }
  }

  function write(key, value) {
    try { localStorage.setItem(prefix + key, JSON.stringify(value)); }
    catch (error) { }
  }

  function keys(startsWith) {
    try {
      const start = prefix + startsWith;
      return Object.keys(localStorage).filter(key => key.startsWith(start)).map(key => key.slice(prefix.length));
    } catch (error) { return []; }
  }

  function forget(key) {
    try { localStorage.removeItem(prefix + key); }
    catch (error) { }
  }

  function notify() {
    window.dispatchEvent(new Event(eventName));
  }

  function makeId() {
    return Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');
  }

  function record(event) {
    if (!enabled || !eventKinds.includes(event.kind)) return;
    if (event.member === null && event.kind !== 'wrong') return;
    if (event.member !== null && !Object.hasOwn(demoMembers, event.member)) return;
    const { id, kind, member, t, dir, how } = event;
    write(queuedEvent + id, { id, kind, member, t, dir, how });
    schedule(0);
  }

  function describe(event) {
    const name = demoMembers[event.member]?.nick;
    if (event.kind === 'cleared') {
      const direction = event.dir === 'in' ? 'checked in' : 'checked out';
      return `Bridger CLEARED ${name} (${direction}${event.how === 'manual' ? ', picked by hand' : ''}).`;
    }
    if (event.kind === 'not') return `Bridger said NOT CLEARED for ${name}.`;
    if (event.kind === 'wait') return `${name} was waiting. The door said PLEASE WAIT.`;
    return 'A badge that does not open this door was shown.';
  }

  function activity() {
    const local = read('log', []);
    if (!enabled) return local;
    const shared = new Map(received.map(event => [event.id, {
      ...event,
      attention: event.kind !== 'cleared',
      text: describe(event),
    }]));
    const items = local.map(event => {
      const remote = shared.get(event.id);
      shared.delete(event.id);
      return remote ? { ...event, seen: remote.seen || event.seen } : event;
    });
    return items.concat(Array.from(shared.values())).sort((a, b) => b.t - a.t);
  }

  function roster() {
    const local = read('members', []);
    if (!enabled || !received.length) return local;
    const events = activity();
    return Object.entries(demoMembers).map(([id, member]) => {
      const last = events.find(event => event.kind === 'cleared' && event.member === id);
      return { ...member, inside: last ? last.dir === 'in' : local.find(item => item.id === id)?.inside };
    });
  }

  function seedMembers() {
    return Object.entries(demoMembers).map(([id, member]) => ({ id, ...member, inside: false }));
  }

  function markSeen() {
    const pending = activity().filter(event => event.attention && !event.seen);
    const ids = new Set(pending.map(event => event.id));
    if (enabled) {
      for (const { id } of pending) {
        if (id) write(queuedSeen + id, true);
      }
    }
    const local = read('log', []);
    if (local.some(event => event.attention && !event.seen && ids.has(event.id))) {
      write('log', local.map(event => event.attention && ids.has(event.id) ? { ...event, seen: true } : event));
    }
    notify();
    schedule(0);
  }

  function schedule(delay) {
    if (!enabled || busy) return;
    clearTimeout(timer);
    timer = setTimeout(sync, delay);
  }

  async function sync() {
    busy = true;
    const events = keys(queuedEvent).map(key => read(key, null)).filter(Boolean)
      .sort((a, b) => a.t - b.t).slice(0, 100);
    const known = new Set(received.map(event => event.id));
    for (const event of events) known.add(event.id);
    const seen = keys(queuedSeen).map(key => key.slice(queuedSeen.length))
      .filter(id => known.has(id)).slice(0, 100);
    const writing = events.length > 0 || seen.length > 0;
    const headers = { 'X-Bridger-Demo': '1' };
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4500);
    const options = { headers, cache: 'no-store', signal: controller.signal };
    if (writing) {
      headers['Content-Type'] = 'application/json';
      options.method = 'POST';
      options.body = JSON.stringify({ events, seen });
    }

    const wasOnline = online;
    try {
      const response = await fetch(endpoint, options);
      if (!response.ok) throw new Error('Demo door relay unavailable');
      const snapshot = await response.json();
      if (snapshot.version !== 1 || !Array.isArray(snapshot.events)) throw new Error('Unexpected demo door response');
      online = true;
      for (const { id } of events) forget(queuedEvent + id);
      for (const id of seen) forget(queuedSeen + id);
      const changed = JSON.stringify(received) !== JSON.stringify(snapshot.events);
      if (changed) {
        received = snapshot.events;
        write('relay.snapshot', received);
      }
      if (changed || writing || !wasOnline) notify();
    } catch (error) {
      online = false;
      if (wasOnline) notify();
    } finally {
      clearTimeout(timeout);
      busy = false;
      schedule(online ? 1500 : 3500);
    }
  }

  if (enabled) {
    window.addEventListener('online', () => schedule(0));
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) schedule(0);
    });
    schedule(0);
  }

  window.BridgerDoor = {
    activity, enabled, eventName, makeId, markSeen, record, roster, seedMembers,
    isOnline: () => online,
    hasPending: () => enabled && (keys(queuedEvent).length > 0 || keys(queuedSeen).length > 0),
  };
}());
