// Duet independent play-proof of ramo-works-site PR #38 (issue 13). usage: node proof.js BASE_URL LABEL OUTDIR
// Phone 390x844, dark, touch taps. Own server, own Safari 'interrupted' emulation (per engine instance), own analyser.
const { chromium } = require('playwright'); const fs = require('fs');
const BASE = process.argv[2], LABEL = process.argv[3], OUT = process.argv[4]; fs.mkdirSync(OUT + '/shots', { recursive: true });
let pass = 0, fail = 0, n = 0; const log = [];
const ok = (name, c, d = '') => { c ? pass++ : fail++; const l = `${c ? 'PASS' : 'FAIL'} ${name}${d ? ' :: ' + d : ''}`; log.push(l); console.log(l); };
const INIT = () => {
  // catch every audio engine the game makes, and put a level meter in front of the speakers
  const Real = window.AudioContext; window.__acs = [];
  window.AudioContext = window.webkitAudioContext = class extends Real {
    constructor(...a) {
      super(...a); window.__acs.push(this); this.__an = super.createAnalyser(); this.__an.fftSize = 2048; this.__an.connect(super.destination);
      const realState = Object.getOwnPropertyDescriptor(BaseAudioContext.prototype, 'state').get; let intr = false;
      Object.defineProperty(this, 'state', { get: () => (intr && realState.call(this) === 'suspended') ? 'interrupted' : realState.call(this) });
      const realResume = this.resume.bind(this); this.resume = () => { intr = false; return realResume(); };
      this.__interrupt = async () => { intr = true; await this.suspend(); }; // what iOS does when Apple Music takes the sound
    }
    get destination() { return this.__an; }
  };
  window.__level = () => { const c = window.__acs[window.__acs.length - 1]; if (!c || c.state !== 'running') return 0; const a = new Float32Array(2048); c.__an.getFloatTimeDomainData(a); return Math.sqrt(a.reduce((s, x) => s + x * x, 0) / a.length); };
  const A = window.Audio; window.__els = []; window.Audio = function (...a) { const e = new A(...a); window.__els.push(e); return e; }; window.Audio.prototype = A.prototype;
  let hid = false;
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => hid });
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => hid ? 'hidden' : 'visible' });
  window.__away = async () => { hid = true; document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('blur'));
    for (const c of window.__acs) if (c.state === 'running') await c.__interrupt(); window.__els.forEach(e => e.pause()); };
  window.__back = () => { hid = false; document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('focus')); };
};
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  const mk = async () => { const c = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, colorScheme: 'dark' });
    await c.addInitScript(INIT); await c.route(u => !u.href.startsWith(BASE), r => r.request().url().includes('music.apple.com') ? r.fulfill({ contentType: 'text/html', body: '<title>Apple Music stub</title>' }) : r.fulfill({ status: 204, body: '' })); return c; };
  const tap = async (p, sel) => { const l = p.locator(sel).first(); await l.waitFor({ state: 'visible', timeout: 6000 }); const b = await l.boundingBox(); await p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await p.waitForTimeout(350); return b; };
  const pr = p => p.evaluate(() => GT.audio.probe);
  const peak = async (p, ms = 1500) => { let m = 0; for (let t = 0; t < ms; t += 100) { m = Math.max(m, await p.evaluate(() => window.__level())); await p.waitForTimeout(100); } return m; };
  const shot = async (p, name) => { n++; await p.screenshot({ path: `${OUT}/shots/${String(n).padStart(2, '0')}-${name}.png` }); };

  // 1) Apple Music round trip, TWICE in a row, in the 4 MJLYST-opening games
  for (const g of ['tic-tac-dmv', 'monument-skies', 'memory-match', 'langley-launch']) {
    const ctx = await mk(), p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(BASE + g + '.html'); await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); }); await p.reload(); await p.waitForTimeout(700);
    await tap(p, '[data-act="play"]'); await p.waitForTimeout(3000);
    const open = await pr(p);
    ok(`${g}: Play opens on Bah, Humbug`, open.title === 'Bah, Humbug' && open.playing, `"${open.title}" playing=${open.playing}`);
    for (const trip of [1, 2]) {
      const before = await pr(p);
      if (!(await p.locator('.sndp .np-link').first().isVisible())) await tap(p, '.mbtn');
      if (trip === 1) await shot(p, `${g}-panel`);
      const lnk = p.locator('.sndp .np-link').first(); const href = await lnk.getAttribute('href'), tgt = await lnk.getAttribute('target');
      const lb = await lnk.boundingBox();
      const [pop] = await Promise.all([ctx.waitForEvent('page', { timeout: 3000 }).catch(() => null), p.touchscreen.tap(lb.x + lb.width / 2, lb.y + lb.height / 2)]);
      if (trip === 1) ok(`${g}: Velvet Curfew link opens a new tab (game page stays loaded)`, !!pop && tgt === '_blank', `target=${tgt} href=${href}`);
      await p.evaluate(() => window.__away()); await p.waitForTimeout(1200);
      if (pop) await pop.close();
      await p.evaluate(() => window.__back()); await p.waitForTimeout(400);
      const mid = await pr(p); if (trip === 1) await shot(p, `${g}-back`);
      await tap(p, '[data-act="go"]'); await p.waitForTimeout(1200);
      const after = await pr(p), lvl = await peak(p);
      if (trip === 1) await shot(p, `${g}-after-keep-playing`);
      ok(`${g}: trip ${trip}, KEEP PLAYING brings back the same song, audible`,
        after.title === before.title && after.playing && after.ctx === 'running' && lvl > 0.005 && after.t >= before.t - 0.5,
        `engine while back=${mid.ctx} · before "${before.title}" ${before.t.toFixed(1)}s · after "${after.title}" ${after.t.toFixed(1)}s engine=${after.ctx} level=${lvl.toFixed(3)}`);
    }
    // let Bah, Humbug end for real (seek near the end, no fake 'ended'): December Different must follow
    await p.evaluate(() => { const e = window.__els[window.__els.length - 1]; e.currentTime = e.duration - 1.2; }); await p.waitForTimeout(3500);
    const nx = await pr(p), lv2 = await peak(p, 1000);
    ok(`${g}: December Different plays second, audible`, nx.title === 'December Different' && nx.playing && lv2 > 0.001, `now "${nx.title}" playing=${nx.playing} level=${lv2.toFixed(4)}`);
    const w = await p.evaluate(() => document.documentElement.scrollWidth);
    ok(`${g}: no page errors, nothing off screen`, errs.length === 0 && w <= 390, errs.join(' | ') + ` width=${w}`);
    await ctx.close();
  }

  // 1b) baseline: Bah, Humbug with no trips, peak level by position, to judge the trip-2 level fairly
  { const ctx = await mk(), p = await ctx.newPage(); await p.goto(BASE + 'tic-tac-dmv.html'); await p.waitForTimeout(700); await tap(p, '[data-act="play"]');
    const rows = []; for (let i = 0; i < 10; i++) { const lv = await peak(p, 900); rows.push(`${(await pr(p)).t.toFixed(1)}s peak ${lv.toFixed(3)}`); }
    console.log('BASELINE ' + rows.join(' | ')); log.push('BASELINE (no trips) ' + rows.join(' | ')); await ctx.close(); }

  // 2) first song for all 21 games
  const games = fs.readdirSync(process.argv[5]).filter(f => f.endsWith('.html') && f !== 'index.html').map(f => f.replace('.html', ''));
  const ctx = await mk(), openers = {};
  for (const g of games) {
    const p = await ctx.newPage(); await p.goto(BASE + g + '.html'); await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); }); await p.reload(); await p.waitForTimeout(600);
    if (!(await p.locator('[data-act="play"]').count())) { openers[g] = '(no play button)'; await p.close(); continue; }
    await tap(p, '[data-act="play"]'); await p.waitForTimeout(1000); const t = await pr(p); openers[g] = t.title || `(no song; beat=${t.beat} music=${t.music})`; await p.close();
  }
  await ctx.close();
  fs.writeFileSync(`${OUT}/openers-${LABEL}.json`, JSON.stringify(openers, null, 1));
  fs.writeFileSync(`${OUT}/results-${LABEL}.txt`, log.join('\n') + `\n\n${pass} pass, ${fail} fail\n`);
  console.log(`\n${LABEL}: ${pass} pass, ${fail} fail`); await browser.close();
})();
