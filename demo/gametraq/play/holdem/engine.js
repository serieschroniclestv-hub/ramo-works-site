/* U Street Hold'em engine (GameTraq, demo build).
   Pure game rules, no screen code, so the same file runs in the browser and in Node tests.
   No-limit Texas Hold'em for 2 to 9 seats: blinds, betting rounds, minimum raises,
   short all-in raises that don't reopen the betting, uncalled bets returned, side pots,
   split pots with odd chips going left of the button, and a direct 7-card hand evaluator.
   Play chips only. No real money anywhere in this file. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Holdem = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const SUITS = ['s', 'h', 'd', 'c'];
  const SUIT_SYMBOL = { s: '♠', h: '♥', d: '♦', c: '♣' };
  const RANK_LABEL = { 10: '10', 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };
  const RANK_ONE = { 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six', 7: 'seven', 8: 'eight', 9: 'nine', 10: 'ten', 11: 'jack', 12: 'queen', 13: 'king', 14: 'ace' };
  const RANK_MANY = { 2: 'twos', 3: 'threes', 4: 'fours', 5: 'fives', 6: 'sixes', 7: 'sevens', 8: 'eights', 9: 'nines', 10: 'tens', 11: 'jacks', 12: 'queens', 13: 'kings', 14: 'aces' };
  const CATEGORY = ['High card', 'Pair', 'Two pair', 'Three of a kind', 'Straight', 'Flush', 'Full house', 'Four of a kind', 'Straight flush'];

  // ---------- cards and shuffling ----------
  function rankLabel(r) { return RANK_LABEL[r] || String(r); }
  function cardText(c) { return rankLabel(c.r) + SUIT_SYMBOL[c.s]; }
  function makeDeck() { const d = []; for (const s of SUITS) for (let r = 2; r <= 14; r++) d.push({ r, s }); return d; }

  // Seeded generator for tests and replays (mulberry32).
  function seededRandom(seed) {
    let a = seed >>> 0;
    return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  // Fair random for real play: the browser's crypto generator when it has one.
  function cryptoRandom() {
    const c = typeof crypto !== 'undefined' && crypto.getRandomValues ? crypto : null;
    if (!c) return Math.random;
    const buf = new Uint32Array(1);
    return function () { c.getRandomValues(buf); return buf[0] / 4294967296; };
  }
  function shuffle(deck, rand) {
    const d = deck.slice();
    for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); const t = d[i]; d[i] = d[j]; d[j] = t; }
    return d;
  }

  // ---------- hand evaluation ----------
  // Returns { cat, tie, value, name }. Higher value wins; equal value splits.
  function scoreValue(cat, tie) { let v = cat; for (let i = 0; i < 5; i++) v = v * 15 + (tie[i] || 0); return v; }
  function made(cat, tie) { return { cat, tie, value: scoreValue(cat, tie), name: CATEGORY[cat] }; }
  function straightHigh(mask) {
    for (let h = 14; h >= 5; h--) {
      let ok = true;
      for (let k = 0; k < 5; k++) { const r = h - k === 1 ? 14 : h - k; if (!(mask & (1 << r))) { ok = false; break; } }
      if (ok) return h;
    }
    return 0;
  }
  function topRanks(counts, skip, n) {
    const out = [];
    for (let r = 14; r >= 2 && out.length < n; r--) if (counts[r] && skip.indexOf(r) < 0) out.push(r);
    return out;
  }
  function evaluate(cards) {
    const counts = new Array(15).fill(0);
    const bySuit = { s: [], h: [], d: [], c: [] };
    let mask = 0;
    for (const c of cards) { counts[c.r]++; bySuit[c.s].push(c.r); mask |= 1 << c.r; }
    let flushSuit = null;
    for (const s of SUITS) if (bySuit[s].length >= 5) flushSuit = s;
    if (flushSuit) {
      let fm = 0; for (const r of bySuit[flushSuit]) fm |= 1 << r;
      const sh = straightHigh(fm);
      if (sh) return made(8, [sh]);
    }
    const quads = [], trips = [], pairs = [];
    for (let r = 14; r >= 2; r--) {
      if (counts[r] === 4) quads.push(r); else if (counts[r] === 3) trips.push(r); else if (counts[r] === 2) pairs.push(r);
    }
    if (quads.length) return made(7, [quads[0]].concat(topRanks(counts, [quads[0]], 1)));
    if (trips.length && (trips.length > 1 || pairs.length)) return made(6, [trips[0], Math.max(trips[1] || 0, pairs[0] || 0)]);
    if (flushSuit) return made(5, bySuit[flushSuit].slice().sort((a, b) => b - a).slice(0, 5));
    const sh = straightHigh(mask);
    if (sh) return made(4, [sh]);
    if (trips.length) return made(3, [trips[0]].concat(topRanks(counts, [trips[0]], 2)));
    if (pairs.length > 1) return made(2, [pairs[0], pairs[1]].concat(topRanks(counts, [pairs[0], pairs[1]], 1)));
    if (pairs.length) return made(1, [pairs[0]].concat(topRanks(counts, [pairs[0]], 3)));
    return made(0, topRanks(counts, [], 5));
  }
  function compare(a, b) { return a.value - b.value; }

  // Plain words: "two pair, kings and sevens", "a flush, ace high".
  function describe(score) {
    const t = score.tie;
    switch (score.cat) {
      case 8: return t[0] === 14 ? 'a royal flush' : `a straight flush, ${RANK_ONE[t[0]]} high`;
      case 7: return `four ${RANK_MANY[t[0]]}`;
      case 6: return `a full house, ${RANK_MANY[t[0]]} full of ${RANK_MANY[t[1]]}`;
      case 5: return `a flush, ${RANK_ONE[t[0]]} high`;
      case 4: return `a straight, ${RANK_ONE[t[0]]} high`;
      case 3: return `three ${RANK_MANY[t[0]]}`;
      case 2: return `two pair, ${RANK_MANY[t[0]]} and ${RANK_MANY[t[1]]}`;
      case 1: return `a pair of ${RANK_MANY[t[0]]}`;
      default: return t.length ? `${RANK_ONE[t[0]]} high` : 'nothing yet';
    }
  }

  // ---------- table and hands ----------
  // players: [{ id, name, stack, isHuman? }]. Seats keep their order; clockwise is increasing index.
  function createTable(opts) {
    return {
      sb: opts.sb, bb: opts.bb, button: opts.button == null ? -1 : opts.button, handNo: 0,
      players: opts.players.map(p => Object.assign({ hole: [], bet: 0, total: 0, folded: false, allIn: false, acted: false, out: false, lastAction: '' }, p)),
      deck: [], board: [], street: 'idle', toAct: -1, currentBet: 0, minRaise: opts.bb, locked: [], result: null, log: []
    };
  }
  function inHand(p) { return !p.out && !p.folded; }
  function canAct(p) { return inHand(p) && !p.allIn; }
  function nextSeat(t, from, test) {
    const n = t.players.length;
    for (let k = 1; k <= n; k++) { const i = (from + k + n) % n; if (test(t.players[i], i)) return i; }
    return -1;
  }
  function potTotal(t) { return t.players.reduce((s, p) => s + p.total, 0); }
  function put(t, i, amount) {
    const p = t.players[i];
    const a = Math.max(0, Math.min(amount, p.stack));
    p.stack -= a; p.bet += a; p.total += a;
    if (p.stack === 0) p.allIn = true;
    return a;
  }
  function draw(t) { return t.deck.pop(); }

  // Starts the next hand. Returns false when fewer than two players have chips.
  function startHand(t, rand) {
    rand = rand || cryptoRandom();
    for (const p of t.players) {
      p.out = p.stack <= 0; p.hole = []; p.bet = 0; p.total = 0; p.folded = false; p.allIn = false; p.acted = false; p.lastAction = '';
    }
    const seated = t.players.filter(p => !p.out);
    if (seated.length < 2) { t.street = 'idle'; return false; }
    t.handNo++;
    t.button = nextSeat(t, t.button, p => !p.out);
    t.deck = shuffle(makeDeck(), rand);
    t.board = []; t.result = null; t.locked = []; t.log = [];
    t.street = 'preflop';
    let sbSeat, bbSeat;
    if (seated.length === 2) { sbSeat = t.button; bbSeat = nextSeat(t, sbSeat, p => !p.out); }
    else { sbSeat = nextSeat(t, t.button, p => !p.out); bbSeat = nextSeat(t, sbSeat, p => !p.out); }
    t.sbSeat = sbSeat; t.bbSeat = bbSeat;
    // two cards each, one at a time, starting left of the button
    for (let round = 0; round < 2; round++) {
      let i = t.button;
      for (let k = 0; k < seated.length; k++) { i = nextSeat(t, i, p => !p.out); t.players[i].hole.push(draw(t)); }
    }
    put(t, sbSeat, t.sb); t.players[sbSeat].lastAction = t.players[sbSeat].allIn ? 'all in' : '';
    put(t, bbSeat, t.bb); t.players[bbSeat].lastAction = t.players[bbSeat].allIn ? 'all in' : '';
    t.currentBet = t.bb; t.minRaise = t.bb;
    t.log.push({ type: 'blinds', sb: sbSeat, bb: bbSeat });
    t.toAct = nextSeat(t, bbSeat, canAct);
    settle(t, bbSeat);
    return true;
  }

  // What the player in a seat may do right now.
  function legal(t, i) {
    const p = t.players[i];
    const toCall = Math.min(Math.max(0, t.currentBet - p.bet), p.stack);
    const othersCanAct = t.players.some((q, j) => j !== i && canAct(q));
    const maxRaiseTo = p.bet + p.stack;
    let minRaiseTo = t.currentBet + t.minRaise;
    const canRaise = p.stack > toCall && othersCanAct && t.locked.indexOf(i) < 0;
    if (maxRaiseTo < minRaiseTo) minRaiseTo = maxRaiseTo;
    return { toCall, canCheck: toCall === 0, canRaise, minRaiseTo, maxRaiseTo, pot: potTotal(t), currentBet: t.currentBet, stack: p.stack, bet: p.bet };
  }

  // Raise-to amount for a share of the pot: call first, then add that share of the pot after the call.
  function potRaiseTo(t, i, share) {
    const L = legal(t, i);
    const raw = L.bet + L.toCall + Math.round(share * (L.pot + L.toCall));
    return Math.max(L.minRaiseTo, Math.min(L.maxRaiseTo, raw));
  }

  function needsAction(t, p) { return canAct(p) && (!p.acted || p.bet < t.currentBet); }

  // action: { type: 'fold' | 'check' | 'call' | 'raise', to?: number }
  function act(t, i, action) {
    if (t.street === 'idle' || t.street === 'done') throw new Error('No hand in play');
    if (i !== t.toAct) throw new Error('Not this seat\'s turn');
    const p = t.players[i];
    const L = legal(t, i);
    let type = action.type;
    if (type === 'check' && !L.canCheck) throw new Error('Cannot check, there is a bet');
    if (type === 'raise' && !L.canRaise) type = L.toCall ? 'call' : 'check';
    if (type === 'call' && L.toCall === 0) type = 'check';
    if (type === 'fold') { p.folded = true; p.lastAction = 'fold'; }
    else if (type === 'check') { p.lastAction = 'check'; }
    else if (type === 'call') { put(t, i, L.toCall); p.lastAction = p.allIn ? 'all in' : 'call'; }
    else if (type === 'raise') {
      const to = Math.max(L.minRaiseTo, Math.min(L.maxRaiseTo, Math.round(Number(action.to) || 0)));
      const wasBet = t.currentBet === 0;
      put(t, i, to - p.bet);
      const size = p.bet - t.currentBet;
      if (size >= t.minRaise) {
        // full raise: everyone else must act again and may re-raise
        t.minRaise = size; t.locked = [];
        for (const q of t.players) if (q !== p) q.acted = false;
      } else if (size > 0) {
        // short all-in: players who already acted must answer it but may not re-raise
        t.players.forEach((q, j) => { if (q !== p && q.acted && canAct(q)) { q.acted = false; if (t.locked.indexOf(j) < 0) t.locked.push(j); } });
      }
      t.currentBet = Math.max(t.currentBet, p.bet);
      p.lastAction = p.allIn ? 'all in' : (wasBet ? 'bet' : 'raise');
    } else throw new Error('Unknown action ' + type);
    p.acted = true;
    t.log.push({ type, seat: i, to: p.bet, street: t.street });
    settle(t, i);
    return type;
  }

  // Moves play forward after an action: next player, next street, or the end of the hand.
  function settle(t, last) {
    const live = t.players.filter(inHand);
    if (live.length === 1) return finish(t);
    const pending = t.players.some(p => needsAction(t, p));
    if (pending) { t.toAct = nextSeat(t, last, (p) => needsAction(t, p)); return; }
    nextStreet(t);
  }

  function nextStreet(t) {
    for (const p of t.players) { p.bet = 0; p.acted = false; if (p.lastAction !== 'fold' && p.lastAction !== 'all in') p.lastAction = ''; }
    t.currentBet = 0; t.minRaise = t.bb; t.locked = [];
    const order = { preflop: 'flop', flop: 'turn', turn: 'river', river: 'showdown' };
    t.street = order[t.street];
    if (t.street === 'flop') { draw(t); t.board.push(draw(t), draw(t), draw(t)); }
    else if (t.street === 'turn' || t.street === 'river') { draw(t); t.board.push(draw(t)); }
    if (t.street === 'showdown') return finish(t);
    const movers = t.players.filter(canAct).length;
    if (movers < 2) {
      // nobody left to bet against: deal the rest of the board and show down
      while (t.board.length < 5) { draw(t); t.board.push(draw(t)); }
      t.street = 'showdown';
      t.runout = true;
      return finish(t);
    }
    t.toAct = nextSeat(t, t.button, canAct);
  }

  // Pots from what each player put in. Folded chips stay in the pots they reached.
  function buildPots(players) {
    const levels = Array.from(new Set(players.filter(inHand).map(p => p.total))).filter(v => v > 0).sort((a, b) => a - b);
    const pots = []; let prev = 0;
    for (const L of levels) {
      let amount = 0;
      for (const p of players) amount += Math.max(0, Math.min(p.total, L) - prev);
      const eligible = players.map((p, i) => i).filter(i => inHand(players[i]) && players[i].total >= L);
      if (amount > 0) pots.push({ amount, eligible });
      prev = L;
    }
    let extra = 0;
    for (const p of players) extra += Math.max(0, p.total - prev);
    if (extra && pots.length) pots[pots.length - 1].amount += extra;
    return pots;
  }

  function finish(t) {
    const players = t.players;
    const won = players.map(() => 0);
    // return the part of the biggest bet nobody called
    const sorted = players.map((p, i) => ({ i, total: p.total })).sort((a, b) => b.total - a.total);
    let refund = null;
    if (sorted.length > 1 && sorted[0].total > sorted[1].total && inHand(players[sorted[0].i])) {
      const back = sorted[0].total - sorted[1].total;
      const p = players[sorted[0].i];
      p.total -= back; p.stack += back; p.bet = Math.max(0, p.bet - back);
      if (p.stack > 0) p.allIn = false;
      refund = { seat: sorted[0].i, amount: back };
    }
    const live = players.map((p, i) => i).filter(i => inHand(players[i]));
    const showdown = live.length > 1;
    const scores = {};
    if (showdown) {
      while (t.board.length < 5) { draw(t); t.board.push(draw(t)); }
      for (const i of live) scores[i] = evaluate(players[i].hole.concat(t.board));
    }
    const pots = buildPots(players);
    const potResults = [];
    for (const pot of pots) {
      let winners = pot.eligible;
      if (showdown && winners.length > 1) {
        const best = Math.max.apply(null, winners.map(i => scores[i].value));
        winners = winners.filter(i => scores[i].value === best);
      }
      const share = Math.floor(pot.amount / winners.length);
      let odd = pot.amount - share * winners.length;
      for (const i of winners) won[i] += share;
      // odd chips go to the first winner left of the button
      let i = t.button;
      while (odd > 0) { i = (i + 1) % players.length; if (winners.indexOf(i) >= 0) { won[i]++; odd--; } }
      potResults.push({ amount: pot.amount, eligible: pot.eligible, winners });
    }
    players.forEach((p, i) => { p.stack += won[i]; });
    t.street = 'done'; t.toAct = -1;
    t.result = {
      showdown, refund, pots: potResults, won,
      net: players.map((p, i) => won[i] - p.total),
      hands: Object.keys(scores).reduce((o, i) => { o[i] = { score: scores[i], words: describe(scores[i]) }; return o; }, {}),
      winners: players.map((p, i) => i).filter(i => won[i] > 0)
    };
    return t.result;
  }


  // ---------- bots ----------
  // Chen-style starting hand score, about -1 (72 offsuit) to 20 (aces).
  function chen(hole) {
    const [a, b] = hole[0].r >= hole[1].r ? hole : [hole[1], hole[0]];
    const base = { 14: 10, 13: 8, 12: 7, 11: 6 };
    let s = base[a.r] || a.r / 2;
    if (a.r === b.r) s = Math.max(5, s * 2);
    if (a.s === b.s) s += 2;
    const gap = a.r - b.r - 1;
    if (a.r !== b.r) {
      s -= gap <= 0 ? 0 : gap === 1 ? 1 : gap === 2 ? 2 : gap === 3 ? 4 : 5;
      if (gap <= 1 && a.r < 12) s += 1;
    }
    return Math.ceil(s);
  }

  // Share of the time this hand wins against `opponents` random hands, by simulation.
  function equity(hole, board, opponents, rand, trials) {
    trials = trials || 220;
    const used = hole.concat(board).map(c => c.r + c.s);
    const rest = makeDeck().filter(c => used.indexOf(c.r + c.s) < 0);
    let score = 0;
    for (let n = 0; n < trials; n++) {
      // partial shuffle: only as many cards as we need
      const need = 5 - board.length + opponents * 2;
      const d = rest.slice();
      for (let k = 0; k < need; k++) { const j = k + Math.floor(rand() * (d.length - k)); const t = d[k]; d[k] = d[j]; d[j] = t; }
      const full = board.concat(d.slice(0, 5 - board.length));
      const mine = evaluate(hole.concat(full)).value;
      let best = 0, ties = 0, lost = false;
      for (let o = 0; o < opponents; o++) {
        const off = 5 - board.length + o * 2;
        const v = evaluate([d[off], d[off + 1]].concat(full)).value;
        if (v > mine) { lost = true; break; }
        if (v === mine) ties++;
        if (v > best) best = v;
      }
      if (!lost) score += ties ? 1 / (ties + 1) : 1;
    }
    return score / trials;
  }

  // style: { tight 0..1, aggro 0..1, bluff 0..1 }. Returns an action for act().
  // bots bet round numbers (a multiple of the small blind) unless going all in
  function roundTo(L, to, unit) {
    if (to >= L.maxRaiseTo) return L.maxRaiseTo;
    const r = Math.round(to / unit) * unit;
    return Math.min(L.maxRaiseTo, Math.max(L.minRaiseTo, r));
  }

  function botDecide(t, i, style, rand) {
    rand = rand || Math.random;
    style = style || { tight: 0.5, aggro: 0.5, bluff: 0.1 };
    const p = t.players[i];
    const L = legal(t, i);
    const opponents = Math.max(1, t.players.filter((q, j) => j !== i && inHand(q)).length);
    const potOdds = L.toCall ? L.toCall / (L.pot + L.toCall) : 0;
    const noise = (rand() - 0.5) * 0.12;
    let strength;
    if (t.board.length === 0) {
      // preflop: map Chen score to a rough win share, adjusted for how many are left
      const c = chen(p.hole);
      const raw = Math.min(1, Math.max(0, (c + 1) / 21));
      strength = Math.pow(raw, 0.6 + opponents * 0.12);
    } else {
      strength = equity(p.hole, t.board, Math.min(opponents, 4), rand, 200);
    }
    strength += noise;
    const bb = t.bb;
    const big = L.toCall > p.stack * 0.5;
    const raiseBar = 0.62 + style.tight * 0.12 - style.aggro * 0.14 + opponents * 0.02;
    const callBar = potOdds + 0.03 + style.tight * 0.08 - (t.board.length === 0 && L.toCall <= bb ? 0.08 : 0);
    if (L.canRaise && strength > raiseBar && rand() < 0.55 + style.aggro * 0.4) {
      const share = strength > 0.85 ? (rand() < 0.3 ? 1 : 0.75) : (rand() < 0.5 ? 0.5 : 0.34);
      let to = potRaiseTo(t, i, share);
      if (t.board.length === 0 && L.currentBet <= bb) to = Math.max(to, Math.min(L.maxRaiseTo, bb * (2 + Math.round(rand() * 2))));
      return { type: 'raise', to: roundTo(L, to, t.sb) };
    }
    if (L.canCheck) {
      if (L.canRaise && t.board.length > 0 && rand() < style.bluff * 0.5) return { type: 'raise', to: roundTo(L, potRaiseTo(t, i, 0.34), t.sb) };
      return { type: 'check' };
    }
    if (strength >= callBar && !(big && strength < 0.55)) return { type: 'call' };
    if (L.toCall <= bb && t.board.length === 0 && rand() < 0.5 - style.tight * 0.3) return { type: 'call' };
    return { type: 'fold' };
  }

  return {
    SUITS, SUIT_SYMBOL, CATEGORY, makeDeck, shuffle, seededRandom, cryptoRandom, rankLabel, cardText,
    evaluate, compare, describe, createTable, startHand, legal, act, potRaiseTo, potTotal, buildPots, inHand, canAct, nextSeat, chen, equity, botDecide, RANK_ONE, RANK_MANY
  };
});
