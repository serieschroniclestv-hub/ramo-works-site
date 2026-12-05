// HR Record Shooter on the shared shell: proof at phone size, dark mode, real taps.
// Run from the repo root:  node demo/gametraq/play/tests/record-shooter.js   (serves the site root on :8772)
// Screenshots: demo/gametraq/play/tests/proof/record-shooter/
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../../..'), OUT = path.join(__dirname, 'proof', 'record-shooter');
fs.mkdirSync(OUT, { recursive: true });
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
const res = []; const check = (ok, n, i = '') => { res.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${i !== '' ? '  (' + i + ')' : ''}`); };

(async () => {
  await new Promise(r => server.listen(8772, r));
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: 'dark', isMobile: true, hasTouch: true });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  const shot = n => p.screenshot({ path: path.join(OUT, n + '.png') });
  await p.goto('http://localhost:8772/demo/gametraq/play/record-shooter.html');
  await p.waitForTimeout(400); await shot('0-start');
  check((await p.locator('.ov').first().innerText()).includes('FIRE'), 'Start screen explains aim + FIRE');
  await p.locator('[data-act="play"]').tap(); await p.waitForTimeout(300);

  const box = async s => p.locator(s).first().boundingBox();
  const pad = await box('.pad'), fire = await box('.firebtn');
  check(pad && pad.x + pad.width / 2 < 195, 'Aim pad bottom left', pad && Math.round(pad.x));
  check(fire && fire.x > 195 && fire.width >= 96, 'FIRE button bottom right, 96px+', fire && Math.round(fire.width) + 'px');
  check(pad && fire && pad.x + pad.width < fire.x, 'Pad and FIRE do not overlap');
  check((await p.evaluate(() => GT.lives)) === 3, '3 lives');

  // steer: drag the pad right and up, the crosshair moves that way
  const a0 = await p.evaluate(() => [st.ax, st.ay]);
  await p.mouse.move(pad.x + pad.width / 2, pad.y + pad.height / 2); await p.mouse.down();
  await p.mouse.move(pad.x + pad.width - 4, pad.y + 6, { steps: 4 }); await p.waitForTimeout(350); await p.mouse.up();
  const a1 = await p.evaluate(() => [st.ax, st.ay]);
  check(a1[0] > a0[0] + 40 && a1[1] < a0[1] - 20, 'Pad steers the crosshair (right and up)', a0.map(Math.round) + ' → ' + a1.map(Math.round));

  // a record under the crosshair + tap FIRE = shattered, +10; gold = +50
  const put = gold => p.evaluate(g => { st.recs = [{ x: st.ax, y: st.ay, vx: 0, vy: 0, g: 0, r: 44, gold: g, label: '#d21f3c', spin: 0, sp: 0 }]; st.cd = 99; }, gold);
  let s0 = await p.evaluate(() => GT.score); await put(false); await p.locator('.firebtn').tap();
  check((await p.evaluate(() => GT.score)) - s0 === 10 && (await p.evaluate(() => st.recs.length)) === 0, 'FIRE shatters a record: +10');
  await p.waitForTimeout(120); await shot('1-shatter');
  s0 = await p.evaluate(() => GT.score); await put(true); await p.locator('.firebtn').tap();
  check((await p.evaluate(() => GT.score)) - s0 === 50, 'Gold record: +50');
  await p.waitForTimeout(100); await shot('2-gold-plus-50');
  await p.evaluate(() => { st.recs = []; st.ax = 60; st.ay = 300; }); s0 = await p.evaluate(() => GT.score); await p.locator('.firebtn').tap();
  check((await p.evaluate(() => [GT.score - 0, st.combo])).join() === s0 + ',0', 'A miss scores nothing and breaks the streak');

  // a record that gets away costs a heart
  await p.evaluate(() => { st.recs = [{ x: GT.W + 60, y: 200, vx: 300, vy: 0, g: 0, r: 30, gold: false, label: '#2a5bd7', spin: 0, sp: 0 }]; });
  await p.waitForTimeout(150);
  check((await p.evaluate(() => GT.lives)) === 2, 'Escaped record costs a heart', await p.evaluate(() => GT.lives));

  // live play for a few seconds with real spawning
  await p.evaluate(() => { st.cd = 0; }); await p.waitForTimeout(1800); await shot('3-playing');
  check((await p.evaluate(() => st.recs.length)) > 0, 'Records keep launching');

  // pause (tap the score row) → resume: nothing gets away in the 1.5 s resume window
  await p.locator('.hud').tap(); await p.waitForTimeout(200);
  check(await p.evaluate(() => GT._test.state().paused), 'Tap the score row = pause'); await shot('4-paused');
  check(await p.locator('.firebtn').evaluate(e => getComputedStyle(e).visibility === 'hidden'), 'FIRE hidden on the pause card');
  await p.evaluate(() => GT.save && GT.save()); await p.reload(); await p.waitForTimeout(300);
  const resume = p.locator('[data-act="resume"]');
  check(await resume.count() === 1, 'Leaving keeps a Resume button');
  await resume.tap(); await p.waitForTimeout(100);
  await p.evaluate(() => { st.recs.push({ x: GT.W + 60, y: 200, vx: 300, vy: 0, g: 0, r: 30, gold: false, label: '#2a5bd7', spin: 0, sp: 0 }); });
  await p.waitForTimeout(150);
  check((await p.evaluate(() => GT.lives)) === 2, 'Resume window: no heart lost in the first 1.5 s', await p.evaluate(() => GT.lives));

  // landscape: pad left, FIRE right, board clear
  await p.setViewportSize({ width: 844, height: 390 }); await p.waitForTimeout(400);
  const lp = await box('.pad'), lf = await box('.firebtn');
  check(lp.x < 200 && lf.x > 600 && lf.y + lf.height <= 390, 'Landscape: pad left, FIRE right, both on screen');
  await shot('5-landscape');
  await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(200);

  // game over → top scores
  await p.evaluate(() => GT._test.kill()); await p.waitForTimeout(400);
  check(await p.evaluate(() => GT._test.state().over), 'Losing the last heart ends the game'); await shot('6-game-over');
  check(errs.length === 0, 'No page errors', errs.join(' | '));
  await b.close(); server.close();
  console.log(`\n${res.filter(Boolean).length}/${res.length} checks pass`); process.exit(res.every(Boolean) ? 0 : 1);
})().catch(e => { console.error(e); server.close(); process.exit(1); });
