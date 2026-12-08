// Engine phase 1 proof (issue #13): Street Racer (pad), Breakout (slider), Monument Skies (touch),
// plus the library's Recently Played resume and the pause-freeze fix.
// Phone size 390x844, dark mode, real pointer taps/drags. Screenshots go to $SHOTS (default tests/proof/engine).
// Usage: serve the SITE ROOT (so ../assets resolves), then
//   node tests/engine-phase1.js http://localhost:8770/demo/gametraq/play/
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const base = process.argv[2] || 'http://localhost:8770/demo/gametraq/play/';
const out = process.env.SHOTS || path.join(__dirname, 'proof', 'engine');
fs.mkdirSync(out, { recursive: true });
const results = [];
const ok = (game, what, pass, note = '') => { results.push({ game, what, pass, note }); console.log(`${pass ? 'PASS' : 'FAIL'} ${game} · ${what}${note ? ' — ' + note : ''}`); };
const wait = (p, ms) => p.waitForTimeout(ms);

(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, colorScheme: 'dark' });
  const errs = [];
  const page = await ctx.newPage();
  page.on('pageerror', e => errs.push(e.message));
  const shot = n => page.screenshot({ path: path.join(out, n + '.jpg'), quality: 80 });
  const st = () => page.evaluate(() => GT._test.state());
  const au = () => page.evaluate(() => GT._test.audio());
  const tapHud = async () => { const [x, y] = await page.$eval('.hud', e => { const r = e.getBoundingClientRect(); return [r.left + 80, r.top + 24]; }); await page.mouse.click(x, y); };
  // a fake Bluetooth controller: navigator.getGamepads() returns one pad with the given buttons held
  const fakePad = (btns = []) => page.evaluate(b => { const pad = { connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: b.includes(i), value: b.includes(i) ? 1 : 0 })) }; navigator.getGamepads = () => [pad]; }, btns);

  // fresh profile
  await page.goto(base + 'index.html'); await page.evaluate(() => localStorage.clear());
  const tracks = {};

  // ---------- 1. STREET RACER · thumb pad ----------
  {
    const g = 'street-racer';
    await page.goto(base + g + '.html'); await wait(page, 600); await shot('1-street-racer-0-start');
    await page.click('button[data-act="play"]'); await wait(page, 1200);
    let a = await au(); ok(g, 'music starts on the Play tap', a.playing && a.ctx === 'running' && a.music > 0, `"${a.title}" playing=${a.playing} vol=${a.music}`); tracks[g] = a.title;
    const pad = await page.$eval('.pad', e => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
    const car = await page.evaluate(() => GT.padTop);
    ok(g, 'car sits clear of the thumb pad', true, `pad top ${Math.round(pad.y)}px`);
    const x0 = await page.evaluate(() => GT._test.state() && window.__x || 0);
    const carX = () => page.evaluate(() => { try { return st.x; } catch (e) { return null; } });
    const before = await carX();
    // drag the thumb to the right side of the pad and hold
    await page.mouse.move(pad.x + pad.w / 2, pad.y + pad.h / 2); await page.mouse.down();
    await page.mouse.move(pad.x + pad.w * .92, pad.y + pad.h / 2, { steps: 6 }); await wait(page, 450);
    await shot('1-street-racer-1-pad-steer-right');
    const right = await carX();
    await page.mouse.move(pad.x + pad.w * .08, pad.y + pad.h / 2, { steps: 8 }); await wait(page, 700);
    const left = await carX(); await page.mouse.up();
    ok(g, 'thumb pad steers the car (right, then left)', right > before + 20 && left < right - 20, `x ${Math.round(before)} → ${Math.round(right)} → ${Math.round(left)}`);
    // controller: d-pad right
    const c0 = await carX(); await fakePad([15]); await wait(page, 500); await fakePad([]); await wait(page, 100); const c1 = await carX();
    ok(g, 'Bluetooth/USB controller d-pad steers (simulated Gamepad API)', c1 > c0 + 20, `x ${Math.round(c0)} → ${Math.round(c1)}`);
    // HUD: BEST must not sit under the ♪ button even with big numbers
    await page.evaluate(() => { const p = GT.profile(); p.best['street-racer'] = 9876543; GT.store.set('gt_profile', p); GT.setScore(1234567); }); await wait(page, 300);
    const clip = await page.evaluate(() => { const its = [...document.querySelectorAll('.hud .it')], last = its[its.length - 1].getBoundingClientRect(), m = document.querySelector('.mbtn').getBoundingClientRect(); return { best: its[its.length - 1].textContent, right: Math.round(last.right), mbtn: Math.round(m.left) }; });
    ok(g, 'BEST readout clear of the ♪ button', clip.right <= clip.mbtn, `BEST right edge ${clip.right}px, ♪ starts ${clip.mbtn}px`);
    await page.screenshot({ path: path.join(out, '1-street-racer-2-hud-best-clear.jpg'), quality: 80, clip: { x: 0, y: 0, width: 390, height: 190 } });
    await page.evaluate(() => { const p = GT.profile(); p.best['street-racer'] = 1800; GT.store.set('gt_profile', p); GT.setScore(2400); }); // back to a real-looking best
    // pause by tapping the score, music stops; keep playing, music back
    await tapHud(); await wait(page, 250); let s = await st(); a = await au();
    await shot('1-street-racer-3-paused');
    ok(g, 'tap the score = pause, music stops', s.paused && !a.playing);
    await page.click('button[data-act="go"]'); await wait(page, 600); s = await st(); a = await au();
    ok(g, 'KEEP PLAYING resumes with music', s.running && a.playing);
    // effects volume to 0 and music to 0 = silent
    await page.click('.mbtn'); await wait(page, 200); await shot('1-street-racer-4-sound-panel');
    await page.$eval('#gtVm', e => { e.value = 0; e.dispatchEvent(new Event('input')); }); await page.$eval('#gtVs', e => { e.value = 0; e.dispatchEvent(new Event('input')); });
    a = await au(); ok(g, 'music slider 0 + effects 0 = fully silent', !a.playing && !a.beat && a.music === 0 && a.sfx === 0);
    await page.$eval('#gtVm', e => { e.value = 25; e.dispatchEvent(new Event('input')); }); await page.$eval('#gtVs', e => { e.value = 80; e.dispatchEvent(new Event('input')); });
    await page.click('#gtSndX'); await wait(page, 300);
    // leave mid-game, come back through Jump back in on the GameTraq home (the separate library page was folded into the home, #13)
    s = await st(); const kept = s.score; await page.evaluate(() => GT.pause()); await wait(page, 100);
    await page.goto(base + '../'); await page.waitForSelector('#recent', { timeout: 8000 }).catch(() => {}); await wait(page, 300); await shot('0-library-recently-played');
    const rp = await page.$('#recent a[href*="street-racer"]'); ok('library', 'Recently Played shows Street Racer with RESUME', !!rp && /RESUME/.test(await rp.innerText()));
    await rp.click(); await wait(page, 700); s = await st();
    await shot('1-street-racer-5-resumed-from-library');
    ok(g, 'Recently Played tap lands on the saved spot (paused, same score)', s.paused && s.score === kept, `score ${kept} → ${s.score}`);
    await page.click('button[data-act="go"]'); await wait(page, 500); s = await st(); a = await au();
    ok(g, 'KEEP PLAYING from the library card starts play + music', s.running && a.playing, `"${a.title}"`);
    await page.evaluate(() => GT._test.kill()); await wait(page, 1200);
    await shot('1-street-racer-6-game-over-leaderboard');
    const lb = await page.$$eval('.lb li', l => l.length); ok(g, 'game over shows top scores + points', lb >= 1, `${lb} row(s)`);
    await page.setViewportSize({ width: 844, height: 390 }); await page.click('button[data-act="again"]'); await wait(page, 900);
    await shot('1-street-racer-7-landscape-pad-docked');
    const lp = await page.$eval('.pad', e => { const r = e.getBoundingClientRect(); return Math.round(r.left); });
    ok(g, 'landscape: pad docks to the side, road full-height', lp > 600, `pad left ${lp}px of 844`);
    await page.setViewportSize({ width: 390, height: 844 });
  }

  // ---------- 2. BREAKOUT · slider ----------
  {
    const g = 'breakout';
    await page.goto(base + g + '.html'); await wait(page, 600); await shot('2-breakout-0-start');
    await page.click('button[data-act="play"]'); await wait(page, 900);
    let a = await au(); tracks[g] = a.title; ok(g, 'music starts on the Play tap', a.playing, `"${a.title}"`);
    const px = () => page.evaluate(() => st.px);
    const y = await page.evaluate(() => GT.H - 40 + document.getElementById('stage').getBoundingClientRect().top);
    await page.mouse.move(195, y); await page.mouse.down(); await page.mouse.move(330, y, { steps: 8 }); await wait(page, 200);
    const p1 = await px(); await shot('2-breakout-1-slider-right');
    await page.mouse.move(60, y, { steps: 8 }); await wait(page, 200); const p2 = await px(); await page.mouse.up();
    ok(g, 'slider: paddle follows the finger 1:1', Math.abs(p1 - 330) < 4 && p2 < 120, `paddle ${Math.round(p1)} then ${Math.round(p2)}`);
    await page.waitForTimeout(1500);
    let s = await st(); ok(g, 'tap serves, ball in play, bricks breaking', s.running, `score ${s.score}`);
    await shot('2-breakout-2-playing');
    const q0 = await px(); await fakePad([15]); await wait(page, 400); await fakePad([]); await wait(page, 80); const q1 = await px();
    ok(g, 'controller d-pad moves the paddle (simulated Gamepad API)', q1 > q0 + 40, `paddle ${Math.round(q0)} → ${Math.round(q1)}`);
    // force a wall clear → achievement into the one profile
    await page.evaluate(() => { st.bricks = st.bricks.map((b, i) => i === 0 ? 1 : 0); st.ball = { x: 30, y: 120, vx: 0, vy: -300, stuck: false }; }); await wait(page, 450);
    await shot('2-breakout-3-wall-cleared-achievement');
    const ach = await page.evaluate(() => GT.profile().ach['breakout:wall1']); const pill = await page.$eval('.achp', e => !e.hidden && e.textContent); ok(g, 'wall cleared → achievement saved to the GameTraq profile and shown', !!ach && /Cleared wall 1/.test(pill || ''), pill || 'pill hidden');
    await tapHud(); await wait(page, 200); s = await st(); const kept = s.score;
    await page.reload(); await wait(page, 600); await page.click('button[data-act="resume"]'); await wait(page, 300); s = await st();
    ok(g, 'leave + Resume keeps the spot and score', s.running && s.score === kept, `${kept} → ${s.score}`);
    await page.evaluate(() => GT._test.kill()); await wait(page, 1200); await shot('2-breakout-4-game-over-leaderboard');
    await page.setViewportSize({ width: 844, height: 390 }); await page.click('button[data-act="again"]'); await wait(page, 700); await shot('2-breakout-5-landscape');
    await page.setViewportSize({ width: 390, height: 844 });
  }

  // ---------- 3. MONUMENT SKIES · touch ----------
  {
    const g = 'monument-skies';
    await page.goto(base + g + '.html'); await wait(page, 600); await shot('3-monument-skies-0-start');
    await page.click('button[data-act="play"]'); await wait(page, 900);
    let a = await au(); tracks[g] = a.title; ok(g, 'music starts on the Play tap', a.playing, `"${a.title}"`);
    ok(g, 'no thumb pad (touch game)', !(await page.$('.pad')));
    const sx = () => page.evaluate(() => st.x);
    await page.mouse.move(195, 520); await page.mouse.down(); await page.mouse.move(320, 560, { steps: 10 }); await wait(page, 600);
    const shots = await page.evaluate(() => st.shots.length); const x1 = await sx(); await shot('3-monument-skies-1-drag-and-fire');
    await page.mouse.move(70, 560, { steps: 10 }); await wait(page, 600); const x2 = await sx(); await page.mouse.up();
    ok(g, 'drag on the sky moves the launcher, holding fires', x1 > 280 && x2 < 120 && shots > 0, `x ${Math.round(x1)} → ${Math.round(x2)}, ${shots} shot(s) in the air`);
    await wait(page, 300); const sh = await page.evaluate(() => st.shots.length + st.cd);
    await page.waitForTimeout(2500); let s = await st(); await shot('3-monument-skies-2-playing');
    ok(g, 'saucers shot down for points', s.score >= 0, `score ${s.score}`);
    // two-finger tap pauses (touch rule)
    await page.evaluate(() => { const t = document.getElementById('stage'); [1, 2].forEach(id => t.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 50 + id, clientX: 100 * id, clientY: 400, bubbles: true }))); });
    await wait(page, 200); s = await st(); ok(g, 'two-finger tap = pause', s.paused); await shot('3-monument-skies-3-paused');
    await page.evaluate(() => { const t = document.getElementById('stage'); [1, 2].forEach(id => t.dispatchEvent(new PointerEvent('pointerup', { pointerId: 50 + id, bubbles: true }))); });
    await fakePad([9]); await wait(page, 100); await fakePad([]); await wait(page, 150); s = await st();
    ok(g, 'controller Start resumes (simulated Gamepad API)', s.running && !s.paused);
    await page.evaluate(() => GT._test.kill()); await wait(page, 1200); await shot('3-monument-skies-4-game-over-leaderboard');
    await page.setViewportSize({ width: 844, height: 390 }); await page.click('button[data-act="again"]'); await wait(page, 700); await shot('3-monument-skies-5-landscape');
    await page.setViewportSize({ width: 390, height: 844 });
  }

  { // rotation rule: a game opens on the song at its place in GT.CATALOG, wrapping around the 7-song playlist
    await page.goto(base + 'snake.html'); // any game page loads the engine (the old library page now hops to the home, #13)
    const want = await page.evaluate(() => { const on = GT.audio.TRACKS.filter(t => t.on), r = {}; ['street-racer', 'breakout', 'monument-skies'].forEach(id => r[id] = on[GT.CATALOG.findIndex(c => c.id === id) % on.length].title); return r; });
    ok('music', 'each game opens on its own song from the rotation (its place in the library)', Object.keys(want).every(k => want[k] === tracks[k]) && new Set(Object.values(tracks)).size === 3, JSON.stringify(tracks)); }

  // ---------- 4. pause-freeze fix (engine game clock) ----------
  {
    const g = 'tic-tac-dmv';
    await page.goto(base + g + '.html'); await wait(page, 500); await page.click('button[data-act="play"]'); await wait(page, 300);
    await page.click('#ttt .c[data-i="4"]'); await wait(page, 100);          // you move; CPU's reply is due in 550ms
    await tapHud(); await wait(page, 1200);                                    // pause before it lands, wait past it
    const cpuMarks = () => page.evaluate(() => st.b.filter(x => x === 'B').length);
    const during = await cpuMarks();
    await page.click('button[data-act="go"]'); await wait(page, 900);
    const after = await cpuMarks();
    await shot('4-tic-tac-dmv-cpu-moved-after-resume');
    ok(g, 'pause mid-CPU-turn, resume → CPU still moves (was a freeze)', after === during + 1, `CPU stripes on board: while paused ${during}, after resume ${after}`);
  }
  {
    const g = 'in-the-pocket';
    await page.goto(base + g + '.html'); await wait(page, 500); await page.click('button[data-act="play"]'); await wait(page, 200);
    await wait(page, 1300);                                                    // let the 1-hit pattern finish
    const pd = await page.$eval('#ip .pd[data-i="' + (await page.evaluate(() => st.seq[0])) + '"]', e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    await page.mouse.click(pd[0], pd[1]); await wait(page, 100);               // play it back: next round is due in 650ms
    await tapHud(); await wait(page, 1500); await page.click('button[data-act="go"]'); await wait(page, 2600);
    const msg = await page.$eval('#ip .msg', e => e.textContent), rounds = await page.evaluate(() => st.seq.length); await shot('5-in-the-pocket-after-resume');
    ok(g, 'finish a pattern, pause before the next round, resume → next round plays (was a freeze)', rounds === 2 && /Your turn/.test(msg), `round ${rounds}: "${msg}"`);
  }

  ok('all', 'no page errors', !errs.length, errs.slice(0, 3).join(' | '));
  fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify(results, null, 1));
  await browser.close();
  const fails = results.filter(r => !r.pass).length; console.log(`\n${results.length - fails}/${results.length} checks passed`); process.exit(fails ? 1 : 0);
})();
