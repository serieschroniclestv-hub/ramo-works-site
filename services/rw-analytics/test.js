'use strict';
const test = require('node:test'), assert = require('node:assert');
const { clean, summarize } = require('./server.js');
const ev = (o) => clean(Object.assign({ ts: new Date().toISOString(), product: 'gametraq', page: '/demo/gametraq/', event: 'pageview', label: '', ref: 'shalu', session: 's1' }, o));
test('clean drops bad events and never keeps extra fields', () => {
  assert.equal(clean({ event: 'x' }), null);
  const e = ev({ email: 'a@b.c', ip: '1.2.3.4', ref: 'Sha Lu!' });
  assert.equal(e.email, undefined); assert.equal(e.ip, undefined); assert.equal(e.ref, 'shalu');
});
test('summarize counts per ref, games and the RaCaL funnel', () => {
  const s = summarize([ev(), ev({ event: 'click', label: 'Play Snake' }), ev({ event: 'game_opened', label: 'snake' }), ev({ event: 'game_played', label: 'snake' }), ev({ event: 'time', seconds: 30 }),
    ev({ product: 'racal', page: '/demo/racal/', session: 's2', ref: '' }), ev({ product: 'racal', event: 'day_picked', session: 's2', ref: '' })]);
  assert.equal(s.gametraq.sessions, 1); assert.equal(s.gametraq.refs.shalu.clicks, 1); assert.equal(s.gametraq.seconds, 30);
  assert.deepEqual(s.gametraq.games.snake, { opened: 1, played: 1 });
  assert.equal(s.racal.funnel.pageviews, 1); assert.equal(s.racal.funnel.day_picked, 1); assert.ok(s.racal.refs['(no tag)']);
});
