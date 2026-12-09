// GameTraq: music must come back after the Apple Music link (issue 13, Omar's real-phone bug, 2026-12-09).
// Phone 390x844, dark, touch taps, an analyser on the speaker output (so "audible" is real signal).
// Usage: node proof.js /path/to/repo-root [away|openers|all]
// No web server: the test browser reads the site files straight from that folder (served as http://gt.test).
//
// Chromium has no 'interrupted' audio state, so this script copies what iPhone Safari does when another app
// (Apple Music) takes the sound: the page goes hidden, the audio engine is frozen and reports 'interrupted'
// until the page asks it to resume, and the song player is paused. Case B also empties the song player,
// case C drops and reloads the whole page. Then the player taps KEEP PLAYING / RESUME, like Omar did.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const DIR = path.resolve(process.argv[2] || path.join(__dirname, '../../..'));
const ROOT = 'http://gt.test/demo/gametraq/play/';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.webp': 'image/webp' };
const fromDisk = async r => {
  const u = new URL(r.request().url()); let f = path.join(DIR, decodeURIComponent(u.pathname));
  if (!f.startsWith(DIR)) return r.fulfill({ status: 403, body: '' });
  try { if (fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); } catch (e) { return r.fulfill({ status: 404, body: '' }); }
  const body = fs.readFileSync(f), range = r.request().headers()['range'], type = TYPES[path.extname(f)] || 'application/octet-stream';
  if (range) { const [a, b] = range.replace('bytes=', '').split('-'); const s = +a, e = b ? +b : body.length - 1;
    return r.fulfill({ status: 206, headers: { 'content-type': type, 'accept-ranges': 'bytes', 'content-range': `bytes ${s}-${e}/${body.length}` }, body: body.subarray(s, e + 1) }); }
  return r.fulfill({ status: 200, headers: { 'content-type': type, 'accept-ranges': 'bytes', 'access-control-allow-origin': '*' }, body });
};
const ONLY = process.argv[3] || 'all';
let pass = 0, fail = 0, n = 0; const log = [];
const ok = (name, c, d = '') => { c ? pass++ : fail++; const l = `${c ? 'PASS' : 'FAIL'} ${name}${d ? ' :: ' + d : ''}`; log.push(l); console.log(l); };
const INIT = () => {
  // analyser on everything going to the speakers
  const orig = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (dst, ...r) {
    if (dst instanceof AudioDestinationNode) { const c = dst.context; if (!c.__an) { c.__an = c.createAnalyser(); c.__an.fftSize = 2048; window.__ctx = c; } orig.call(this, c.__an); }
    return orig.call(this, dst, ...r);
  };
  window.__level = () => { const c = window.__ctx; if (!c) return 0; const a = new Float32Array(c.__an.fftSize); c.__an.getFloatTimeDomainData(a); return Math.sqrt(a.reduce((s, x) => s + x * x, 0) / a.length); };
  // keep hold of the song players the game makes
  const A = window.Audio; window.__els = [];
  window.Audio = function (...a) { const e = new A(...a); window.__els.push(e); return e; }; window.Audio.prototype = A.prototype;
  // Safari's 'interrupted' state
  const B = window.BaseAudioContext || window.AudioContext, sd = Object.getOwnPropertyDescriptor(B.prototype, 'state');
  Object.defineProperty(B.prototype, 'state', { configurable: true, get() { const s = sd.get.call(this); return this.__intr && s === 'suspended' ? 'interrupted' : s; } });
  const P = AudioContext.prototype.resume ? AudioContext.prototype : B.prototype, res = P.resume;
  P.resume = function () { this.__intr = false; return res.call(this); };
  // page hidden / visible
  let H = false;
  Object.defineProperty(Document.prototype, 'hidden', { configurable: true, get: () => H });
  Object.defineProperty(Document.prototype, 'visibilityState', { configurable: true, get: () => H ? 'hidden' : 'visible' });
  window.__hide = async (empty) => {
    H = true; document.dispatchEvent(new Event('visibilitychange'));
    const c = window.__ctx; if (c) { c.__intr = true; await c.suspend(); }
    window.__els.forEach(e => { e.pause(); if (empty) { e.removeAttribute('src'); e.load(); } });
  };
  window.__show = () => { H = false; document.dispatchEvent(new Event('visibilitychange')); };
};
(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const mk = async () => { const c = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, colorScheme: 'dark' }); await c.addInitScript(INIT); await c.route('http://gt.test/**', fromDisk); await c.route(/^https?:\/\/(?!music\.apple\.com|gt\.test)/, r => r.fulfill({ status: 204, body: '' })); await c.route('https://music.apple.com/**', r => r.fulfill({ contentType: 'text/html', body: '<title>Apple Music stub</title>' })); return c; };
  const peak = async (p, ms = 2000) => { let m = 0; for (let t = 0; t < ms; t += 100) { m = Math.max(m, await p.evaluate(() => window.__level())); await p.waitForTimeout(100); } return m; };
  const tapOn = async (page, sel) => { const l = page.locator(sel).first(); await l.waitFor({ state: 'visible', timeout: 6000 }); const b = await l.boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(400); return b; };
  const probe = p => p.evaluate(() => GT.audio.probe);

  if (ONLY === 'all' || ONLY === 'away') for (const game of ['memory-match', 'tic-tac-dmv']) {
    for (const [cs, label] of [['A', 'engine interrupted'], ['B', 'engine interrupted + song player emptied'], ['C', 'page dropped and reloaded']]) {
      const ctx = await mk(); const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
      const shot = async name => { n++; await page.screenshot({ path: `${__dirname}/shots/${String(n).padStart(2, '0')}-${game}-${cs}-${name}.png` }); };
      await page.goto(ROOT + game + '.html'); await page.waitForTimeout(800);
      await tapOn(page, '[data-act="play"]'); await page.waitForTimeout(4500);
      const before = await probe(page);
      // tap the Velvet Curfew link in the ♪ panel, like Omar
      await tapOn(page, '.mbtn'); await shot('sound-panel');
      const lb = await page.locator('.sndp .np-link').boundingBox();
      const [pop] = await Promise.all([ctx.waitForEvent('page', { timeout: 4000 }).catch(() => null), page.touchscreen.tap(lb.x + lb.width / 2, lb.y + lb.height / 2)]);
      if (cs === 'C') {
        await page.evaluate(() => window.__hide(false));
        await page.goto('https://music.apple.com/us/album/velvet-curfew/6807357832'); await page.waitForTimeout(500);
        await page.goBack(); await page.waitForTimeout(1200);
        await shot('back-in-game');
        await tapOn(page, '[data-act="resume"]');
      } else {
        await page.evaluate(e => window.__hide(e), cs === 'B'); await page.waitForTimeout(1500);
        if (pop) await pop.close();
        await page.evaluate(() => window.__show()); await page.waitForTimeout(400);
        await shot('back-paused');
        await tapOn(page, '[data-act="go"]');
      }
      await page.waitForTimeout(1500);
      const after = await probe(page), lvl = await peak(page);
      await shot('after-play');
      ok(`${game} [${cs}: ${label}]: same song plays again after coming back`,
        // engine must be 'running': a frozen engine keeps showing its last level, so level alone can't prove sound
        after.title === before.title && after.playing && after.ctx === 'running' && lvl > 0.005 && after.t >= before.t - 1,
        `before "${before.title}" ${before.t.toFixed(1)}s · after "${after.title}" ${after.t.toFixed(1)}s playing=${after.playing} engine=${after.ctx} level=${lvl.toFixed(4)}${pop ? '' : ' · (no new tab)'}`);
      ok(`${game} [${cs}]: no page errors`, errs.length === 0, errs.join(' | '));
      await ctx.close();
    }
  }

  if (ONLY === 'all' || ONLY === 'openers') {
    // first song + second song for every game page
    const ctx = await mk(); const games = ['bar-trivia', 'breakout', 'build-the-block', 'checkers', 'corner-pocket', 'cross-mass', 'dc-rat-race', 'dc-stories-maze', 'in-the-pocket', 'langley-launch', 'memory-match', 'monument-skies', 'rat-leap', 'record-archer', 'record-shooter', 'sign-match', 'snake', 'street-racer', 'tic-tac-dmv', 'wheelie-city', 'word-hunt'];
    const out = {};
    for (const g of games) {
      const page = await ctx.newPage(); await page.goto(ROOT + g + '.html'); await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); }); await page.reload(); await page.waitForTimeout(700);
      if (await page.locator('[data-act="play"]').count() === 0) { out[g] = '(no play button)'; await page.close(); continue; }
      await tapOn(page, '[data-act="play"]'); await page.waitForTimeout(1200);
      const first = (await probe(page)).title;
      await page.evaluate(() => window.__els.forEach(e => e.dispatchEvent(new Event('ended')))); await page.waitForTimeout(800);
      out[g] = first + ' -> ' + (await probe(page)).title; await page.close();
    }
    console.log('OPENERS ' + JSON.stringify(out));
    await ctx.close();
  }
  console.log(`\n${pass} pass, ${fail} fail`);
  require('fs').writeFileSync(`${__dirname}/results${ONLY === 'all' ? '' : '-' + ONLY}.txt`, log.join('\n') + `\n\n${pass} pass, ${fail} fail\n`);
  await browser.close();
})();
