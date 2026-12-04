// Run: node --test demo/gametraq/play/holdem/tests/
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../engine.js');

// "Ks Kh 7d 7c 2s" style helper
function cards(str) {
  return str.trim().split(/\s+/).map(t => {
    const s = t.slice(-1), r = t.slice(0, -1);
    const map = { A: 14, K: 13, Q: 12, J: 11, T: 10 };
    return { r: map[r] || Number(r), s };
  });
}
const ev = s => H.evaluate(cards(s));

// brute force: best five of seven by checking all 21 combos with a separate 5-card scorer
function score5(c) {
  const rs = c.map(x => x.r).sort((a, b) => b - a);
  const flush = c.every(x => x.s === c[0].s);
  const uniq = [...new Set(rs)];
  let straight = 0;
  if (uniq.length === 5) {
    if (rs[0] - rs[4] === 4) straight = rs[0];
    else if (rs.join() === '14,5,4,3,2') straight = 5;
  }
  const cnt = {}; rs.forEach(r => cnt[r] = (cnt[r] || 0) + 1);
  const groups = Object.keys(cnt).map(Number).sort((a, b) => cnt[b] - cnt[a] || b - a);
  const shape = groups.map(g => cnt[g]).join('');
  let cat, tie;
  if (straight && flush) { cat = 8; tie = [straight]; }
  else if (shape === '41') { cat = 7; tie = groups; }
  else if (shape === '32') { cat = 6; tie = groups; }
  else if (flush) { cat = 5; tie = rs; }
  else if (straight) { cat = 4; tie = [straight]; }
  else if (shape === '311') { cat = 3; tie = groups; }
  else if (shape === '221') { cat = 2; tie = groups; }
  else if (shape === '2111') { cat = 1; tie = groups; }
  else { cat = 0; tie = rs; }
  let v = cat; for (let i = 0; i < 5; i++) v = v * 15 + (tie[i] || 0);
  return v;
}
function brute7(c) {
  let best = -1;
  for (let a = 0; a < 7; a++) for (let b = a + 1; b < 7; b++) {
    const five = c.filter((_, i) => i !== a && i !== b);
    best = Math.max(best, score5(five));
  }
  return best;
}

test('hand categories', () => {
  assert.equal(ev('As Ks Qs Js Ts 2h 3d').cat, 8);
  assert.equal(ev('9h 9d 9s 9c 2h 3d 4c').cat, 7);
  assert.equal(ev('9h 9d 9s 4c 4h 3d 2c').cat, 6);
  assert.equal(ev('2h 7h 9h Jh Kh 3d 4c').cat, 5);
  assert.equal(ev('5h 6d 7s 8c 9h 2d 2c').cat, 4);
  assert.equal(ev('7h 7d 7s Kc 2h 3d 9c').cat, 3);
  assert.equal(ev('Kh Kd 7s 7c 2h 3d 9c').cat, 2);
  assert.equal(ev('Kh Kd 7s 4c 2h 3d 9c').cat, 1);
  assert.equal(ev('Kh Jd 7s 4c 2h 3d 9c').cat, 0);
});

test('wheel straight is five high and loses to six high', () => {
  const wheel = ev('Ah 2d 3s 4c 5h Kd Kc');
  assert.equal(wheel.cat, 4);
  assert.deepEqual(wheel.tie, [5]);
  assert.ok(H.compare(ev('2d 3s 4c 5h 6h Kd Kc'), wheel) > 0);
  const steelWheel = ev('Ah 2h 3h 4h 5h Kd Kc');
  assert.equal(steelWheel.cat, 8);
  assert.deepEqual(steelWheel.tie, [5]);
});

test('kickers decide pairs, trips and high cards', () => {
  assert.ok(H.compare(ev('Ah Ad Ks 7c 4h 3d 2c'), ev('Ah Ad Qs Jc 4h 3d 2c')) > 0);
  assert.ok(H.compare(ev('Kh Kd 7s 7c Ah 3d 2c'), ev('Kh Kd 7s 7c Qh Jd 2c')) > 0);
  // board plays: same best five splits
  assert.equal(H.compare(ev('2h 3d As Ks Qs Js Ts'), ev('4h 5d As Ks Qs Js Ts')), 0);
  // three pair: best two pairs plus best kicker
  const tp = ev('Kh Kd 7s 7c 4h 4d 2c');
  assert.deepEqual(tp.tie, [13, 7, 4]);
  // two trips make a full house with the higher trips
  const fh = ev('9h 9d 9s 4c 4h 4d 2c');
  assert.equal(fh.cat, 6);
  assert.deepEqual(fh.tie, [9, 4]);
  // flush uses top five of six suited cards
  assert.deepEqual(ev('2h 4h 7h 9h Jh Kh 3d').tie, [13, 11, 9, 7, 4]);
});

test('evaluator matches brute force on 20,000 random hands', () => {
  const rand = H.seededRandom(12345);
  for (let n = 0; n < 20000; n++) {
    const seven = H.shuffle(H.makeDeck(), rand).slice(0, 7);
    assert.equal(H.evaluate(seven).value, brute7(seven), seven.map(H.cardText).join(' '));
  }
});

test('plain words for hands', () => {
  assert.equal(H.describe(ev('Kh Kd 7s 7c 2h')), 'two pair, kings and sevens');
  assert.equal(H.describe(ev('As Ks Qs Js Ts')), 'a royal flush');
  assert.equal(H.describe(ev('9h 9d 9s 4c 4h')), 'a full house, nines full of fours');
  assert.equal(H.describe(ev('Ah 2d 3s 4c 5h')), 'a straight, five high');
});

// ---------- betting ----------
function table(stacks, opts) {
  opts = opts || {};
  const t = H.createTable({ sb: opts.sb || 25, bb: opts.bb || 50, button: opts.button == null ? -1 : opts.button,
    players: stacks.map((s, i) => ({ id: 'p' + i, name: 'P' + i, stack: s })) });
  H.startHand(t, H.seededRandom(opts.seed || 7));
  return t;
}
const chips = t => t.players.reduce((s, p) => s + p.stack + (t.street === 'done' ? 0 : p.total), 0);

test('blinds and first to act, 4 players', () => {
  const t = table([1000, 1000, 1000, 1000]);
  assert.equal(t.button, 0);
  assert.equal(t.sbSeat, 1); assert.equal(t.bbSeat, 2);
  assert.equal(t.players[1].bet, 25); assert.equal(t.players[2].bet, 50);
  assert.equal(t.toAct, 3);
  t.players.forEach(p => assert.equal(p.hole.length, 2));
});

test('heads up: button posts small blind and acts first before the flop, last after', () => {
  const t = table([1000, 1000]);
  assert.equal(t.button, 0);
  assert.equal(t.sbSeat, 0); assert.equal(t.bbSeat, 1);
  assert.equal(t.toAct, 0);
  H.act(t, 0, { type: 'call' });
  assert.equal(t.toAct, 1, 'big blind gets the option');
  H.act(t, 1, { type: 'check' });
  assert.equal(t.street, 'flop');
  assert.equal(t.board.length, 3);
  assert.equal(t.toAct, 1, 'big blind acts first after the flop');
});

test('minimum raise follows the last full raise', () => {
  const t = table([5000, 5000, 5000, 5000]);
  let L = H.legal(t, 3);
  assert.equal(L.toCall, 50); assert.equal(L.minRaiseTo, 100);
  H.act(t, 3, { type: 'raise', to: 200 }); // raise of 150
  L = H.legal(t, 0);
  assert.equal(L.toCall, 200); assert.equal(L.minRaiseTo, 350);
  // asking for less than the minimum is lifted to the minimum
  H.act(t, 0, { type: 'raise', to: 250 });
  assert.equal(t.players[0].bet, 350);
  assert.equal(t.currentBet, 350);
});

test('short all-in raise does not reopen raising for players who already acted', () => {
  // seats: 0 button, 1 sb, 2 bb, 3 utg (short)
  const t = H.createTable({ sb: 25, bb: 50, players: [5000, 5000, 5000, 5000].map((s, i) => ({ id: i, name: 'P' + i, stack: s })) });
  H.startHand(t, H.seededRandom(3));
  // move to the flop with everyone in
  H.act(t, 3, { type: 'call' }); H.act(t, 0, { type: 'call' }); H.act(t, 1, { type: 'call' }); H.act(t, 2, { type: 'check' });
  assert.equal(t.street, 'flop');
  t.players[0].stack = 150; // button is now short
  H.act(t, 1, { type: 'raise', to: 100 }); // bet 100
  H.act(t, 2, { type: 'call' });
  H.act(t, 3, { type: 'call' });
  H.act(t, 0, { type: 'raise', to: 150 }); // all in for 150, a raise of only 50
  assert.equal(t.players[0].allIn, true);
  assert.equal(t.toAct, 1);
  const L = H.legal(t, 1);
  assert.equal(L.toCall, 50);
  assert.equal(L.canRaise, false, 'already acted, so only call or fold');
  H.act(t, 1, { type: 'raise', to: 999 }); // treated as a call
  assert.equal(t.players[1].bet, 150);
});

test('uncalled bet comes back and the pot goes to the last player', () => {
  const t = table([1000, 1000, 1000]);
  // button 0, sb 1, bb 2; seat 0 acts first
  H.act(t, 0, { type: 'raise', to: 300 });
  H.act(t, 1, { type: 'fold' });
  H.act(t, 2, { type: 'fold' });
  assert.equal(t.street, 'done');
  assert.equal(t.result.showdown, false);
  assert.deepEqual(t.result.refund, { seat: 0, amount: 250 });
  assert.equal(t.players[0].stack, 1075);
  assert.equal(t.players[1].stack, 975);
  assert.equal(t.players[2].stack, 950);
});

test('side pots: short stack can only win what it matched', () => {
  const t = H.createTable({ sb: 25, bb: 50, players: [
    { id: 'a', name: 'A', stack: 100 }, { id: 'b', name: 'B', stack: 500 }, { id: 'c', name: 'C', stack: 500 }] });
  H.startHand(t, H.seededRandom(1));
  // force the cards: A best, B second, C worst
  t.players[0].hole = cards('As Ah'); t.players[1].hole = cards('Ks Kh'); t.players[2].hole = cards('7d 2c');
  t.deck = H.shuffle(H.makeDeck().filter(c => !t.players.some(p => p.hole.some(h => h.r === c.r && h.s === c.s))), H.seededRandom(2));
  t.deck = t.deck.filter(c => c.r !== 14 && c.r !== 13 && c.r !== 7 && c.r !== 2);
  H.act(t, 0, { type: 'raise', to: 100 }); // all in
  H.act(t, 1, { type: 'raise', to: 500 }); // all in
  H.act(t, 2, { type: 'call' });            // all in
  assert.equal(t.street, 'done');
  assert.equal(t.board.length, 5);
  const [main, side] = t.result.pots;
  assert.equal(main.amount, 300); assert.deepEqual(main.winners, [0]);
  assert.equal(side.amount, 800); assert.deepEqual(side.winners, [1]);
  assert.equal(t.players[0].stack, 300);
  assert.equal(t.players[1].stack, 800);
  assert.equal(t.players[2].stack, 0);
});

test('split pot gives the odd chip to the first winner left of the button', () => {
  const pots = H.buildPots([{ total: 51, folded: false }, { total: 51, folded: false }, { total: 3, folded: true }]);
  assert.equal(pots.length, 1); assert.equal(pots[0].amount, 105);
  const t = H.createTable({ sb: 1, bb: 2, button: 1, players: [{ id: 0, name: 'A', stack: 100 }, { id: 1, name: 'B', stack: 100 }, { id: 2, name: 'C', stack: 100 }] });
  H.startHand(t, H.seededRandom(9)); // button moves to seat 2, sb 0, bb 1
  assert.equal(t.button, 2);
  t.players[0].hole = cards('2c 3d'); t.players[1].hole = cards('2d 3c'); t.players[2].hole = cards('4h 6s');
  t.deck = cards('8c 8d 9h 9s Kd Kh 5c 6c Js Ts').concat(cards('Jc 9c')).reverse(); // burns and board
  H.act(t, 2, { type: 'raise', to: 5 });
  H.act(t, 0, { type: 'call' });
  H.act(t, 1, { type: 'call' });
  // everyone checks down
  while (t.street !== 'done') H.act(t, t.toAct, { type: 'check' });
  const before = 100 - 5;
  // seats 0 and 1 tie unless seat 2 wins; check the chips add up and any split is fair
  assert.equal(chips(t), 300);
  const won = t.result.won;
  if (t.result.pots[0].winners.length === 2) {
    assert.equal(Math.abs(won[0] - won[1]) <= 1, true);
    if (won[0] !== won[1]) assert.ok(won[0] > won[1], 'seat 0 is first left of the button');
  }
  assert.ok(t.players.every(p => p.stack >= 0));
  void before;
});

test('odd chip rule on a forced tie', () => {
  const t = H.createTable({ sb: 1, bb: 2, button: 1, players: [{ id: 0, name: 'A', stack: 100 }, { id: 1, name: 'B', stack: 100 }, { id: 2, name: 'C', stack: 100 }] });
  H.startHand(t, H.seededRandom(9));
  // board makes a royal flush, everyone ties; C folds after putting in 1 extra
  t.players.forEach(p => { p.hole = cards('2c 3d'); });
  t.deck = cards('As Ks Qs Js Ts 4h 4d 4c').reverse();
  H.act(t, 2, { type: 'raise', to: 5 });
  H.act(t, 0, { type: 'call' });
  H.act(t, 1, { type: 'raise', to: 10 });
  H.act(t, 2, { type: 'fold' });
  H.act(t, 0, { type: 'call' });
  while (t.street !== 'done') H.act(t, t.toAct, { type: 'check' });
  // pot 10 + 10 + 5 = 25, split between seats 0 and 1: 13 to seat 0 (first left of button 2), 12 to seat 1
  assert.equal(t.result.won[0], 13);
  assert.equal(t.result.won[1], 12);
  assert.equal(chips(t), 300);
});

test('quick picks match the approved mockup: pot 1,200, call 300', () => {
  const t = H.createTable({ sb: 25, bb: 50, players: [0, 1, 2].map(i => ({ id: i, name: 'P' + i, stack: 5000 })) });
  H.startHand(t, H.seededRandom(4));
  // set up the spot directly: someone bet 300 into 900, you have nothing in this round
  t.street = 'river'; t.board = cards('Kd 7h 2c 9s Jd');
  t.players.forEach(p => { p.bet = 0; p.total = 300; p.acted = false; });
  t.players[1].bet = 300; t.players[1].total = 600; t.players[1].acted = true;
  t.currentBet = 300; t.minRaise = 300; t.toAct = 0;
  t.players[0].stack = 4850; t.players[2].folded = true;
  assert.equal(H.potTotal(t), 1200);
  const L = H.legal(t, 0);
  assert.equal(L.toCall, 300); assert.equal(L.minRaiseTo, 600); assert.equal(L.maxRaiseTo, 4850);
  assert.equal(H.potRaiseTo(t, 0, 1 / 3), 800);
  assert.equal(H.potRaiseTo(t, 0, 1 / 2), 1050);
  assert.equal(H.potRaiseTo(t, 0, 1), 1800);
});

test('everyone all in before the flop runs out the board', () => {
  const t = table([300, 300, 300]);
  H.act(t, 0, { type: 'raise', to: 300 });
  H.act(t, 1, { type: 'call' });
  H.act(t, 2, { type: 'call' });
  assert.equal(t.street, 'done');
  assert.equal(t.board.length, 5);
  assert.equal(chips(t), 900);
});

test('blind bigger than a stack puts that player all in', () => {
  const t = H.createTable({ sb: 25, bb: 50, players: [{ id: 0, name: 'A', stack: 1000 }, { id: 1, name: 'B', stack: 1000 }, { id: 2, name: 'C', stack: 30 }] });
  H.startHand(t, H.seededRandom(5)); // button 0, sb 1, bb 2 (30 only)
  assert.equal(t.players[2].bet, 30);
  assert.equal(t.players[2].allIn, true);
  assert.equal(H.legal(t, 0).toCall, 50, 'the bet to match is still the big blind');
});

test('bots play 300 full hands without breaking the chip count or the rules', () => {
  const rand = H.seededRandom(2024);
  const styles = [{ tight: .2, aggro: .8, bluff: .3 }, { tight: .8, aggro: .2, bluff: 0 }, { tight: .5, aggro: .5, bluff: .1 }];
  const t = H.createTable({ sb: 25, bb: 50, players: [0, 1, 2, 3, 4, 5].map(i => ({ id: i, name: 'B' + i, stack: 2000 })) });
  const total = 12000;
  let hands = 0;
  for (let h = 0; h < 300; h++) {
    t.players.forEach(p => { if (p.stack === 0) p.stack = 2000; });
    const start = t.players.reduce((s, p) => s + p.stack, 0);
    if (!H.startHand(t, rand)) break;
    let guard = 0;
    while (t.street !== 'done') {
      const i = t.toAct;
      assert.ok(i >= 0 && H.canAct(t.players[i]), 'someone must be able to act');
      const d = H.botDecide(t, i, styles[i % 3], rand);
      if (d.type === 'raise') {
        const L = H.legal(t, i);
        assert.ok(d.to % 25 === 0 || d.to === L.maxRaiseTo || d.to === L.minRaiseTo, 'bots raise in round numbers, got ' + d.to);
      }
      H.act(t, i, d);
      assert.ok(++guard < 200, 'betting must end');
    }
    const end = t.players.reduce((s, p) => s + p.stack, 0);
    assert.equal(end, start, 'no chips made or lost in hand ' + h);
    assert.ok(t.players.every(p => p.stack >= 0));
    hands++;
  }
  assert.equal(hands, 300);
  void total;
});

test('equity: aces beat a random hand about 85 percent of the time', () => {
  const e = H.equity(cards('As Ah'), [], 1, H.seededRandom(11), 3000);
  assert.ok(e > 0.8 && e < 0.9, String(e));
});

// Reported from the live game: king three of different suits on A8K83 was called three kings.
test('one king in the hand and one on the board is two pair, not three kings', () => {
  const hole = cards('Kh 3d'), board = cards('Ah 8h Ks 8s 3h');
  const mine = H.evaluate(hole.concat(board));
  assert.equal(H.describe(mine), 'two pair, kings and eights');
  // the other hand at that table, kings in the hole, makes the full house
  assert.equal(H.describe(H.evaluate(cards('Kd Kc').concat(board))), 'a full house, kings full of eights');
  // a hole card is never counted twice: the same seven cards in any order give the same hand
  assert.equal(H.evaluate(board.concat(hole)).value, mine.value);
  assert.equal(H.evaluate(hole.concat(board).reverse()).value, mine.value);
});

test('words for each street use only the cards dealt so far', () => {
  const hole = cards('Kh 3d'), board = cards('Ah 8h Ks 8s 3h');
  assert.equal(H.describe(H.evaluate(hole.concat(board.slice(0, 3)))), 'a pair of kings');
  assert.equal(H.describe(H.evaluate(hole.concat(board.slice(0, 4)))), 'two pair, kings and eights');
  assert.equal(H.describe(H.evaluate(hole.concat(board))), 'two pair, kings and eights');
});
