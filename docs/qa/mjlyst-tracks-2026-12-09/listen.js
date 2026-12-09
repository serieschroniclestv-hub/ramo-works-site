// GameTraq MJLYST tracks listen check (issue 13). Phone 390x844, dark, touch taps.
// An analyser is tapped onto every connection into the speakers, so "audible" means real signal, not just a flag.
const { chromium } = require('playwright');
const BASE = 'http://127.0.0.1:8833/demo/gametraq/play/';
let pass = 0, fail = 0, n = 0; const log = [];
const ok = (name, c, d = '') => { c ? pass++ : fail++; const l = `${c ? 'PASS' : 'FAIL'} ${name}${d ? ' :: ' + d : ''}`; log.push(l); console.log(l); };
const TAP = () => {
  const orig = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (dst, ...r) {
    if (dst instanceof AudioDestinationNode) { const c = dst.context; if (!c.__an) { c.__an = c.createAnalyser(); c.__an.fftSize = 2048; window.__ctx = c; } orig.call(this, c.__an); }
    return orig.call(this, dst, ...r);
  };
  window.__level = () => { const c = window.__ctx; if (!c) return 0; const a = new Float32Array(c.__an.fftSize); c.__an.getFloatTimeDomainData(a); return Math.sqrt(a.reduce((s, x) => s + x * x, 0) / a.length); };
};
(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, colorScheme: 'dark' });
  await ctx.addInitScript(TAP);
  // music.apple.com is blocked from the build container, so the album page is stubbed: this proves the tap opens a new tab
  // at the exact album URL. The real hand-off to the Apple Music app needs a real iPhone.
  await ctx.route('https://music.apple.com/**', r => r.fulfill({ contentType: 'text/html', body: '<title>Apple Music stub</title>' }));
  const peak = async (p, ms = 2500) => { let m = 0; for (let t = 0; t < ms; t += 100) { m = Math.max(m, await p.evaluate(() => window.__level())); await p.waitForTimeout(100); } return m; };
  for (const [game, want] of [['memory-match', 'Bah, Humbug'], ['tic-tac-dmv', 'December Different']]) {
    const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
    const shot = async name => { n++; await page.screenshot({ path: `shots/${String(n).padStart(2, '0')}-${game}-${name}.png` }); };
    const tap = async (sel, name) => { const l = page.locator(sel).first(); await l.waitFor({ state: 'visible', timeout: 6000 }); const b = await l.boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(400); if (name) await shot(name); };
    await page.goto(BASE + game + '.html'); await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(800);
    await shot('start');
    const before = await page.evaluate(() => GT.audio ? GT.audio.probe : null) || {};
    const lvl0 = await peak(page, 1500);
    ok(`${game}: silent before Play`, !before.playing && lvl0 < 0.001, `playing=${before.playing} level=${lvl0.toFixed(4)}`);
    await tap('[data-act="play"]'); await page.waitForTimeout(1500);
    const pr = await page.evaluate(() => GT.audio.probe);
    ok(`${game}: first song on Play is "${want}"`, pr.title === want, pr.title);
    const lvl1 = await peak(page);
    ok(`${game}: music audible after Play`, pr.playing && lvl1 > 0.005, `playing=${pr.playing} t=${pr.t.toFixed(1)}s level=${lvl1.toFixed(4)}`);
    const card = await page.locator('.npcard').innerText();
    await shot('now-playing-card');
    ok(`${game}: Now Playing card credits MJLYST`, card.includes(want) && card.includes('MJLYST') && !card.includes('Various Artists'), card.replace(/\s+/g, ' '));
    await tap('.mbtn', 'sound-panel');
    const a = page.locator('.sndp .np-link'); const href = await a.getAttribute('href'); const box = await a.boundingBox();
    ok(`${game}: ♪ panel shows MJLYST + Apple Music album link`, (await page.locator('#gtNpBy').innerText()).includes('MJLYST') && href === 'https://music.apple.com/us/album/velvet-curfew/6807357832' && (await a.getAttribute('target')) === '_blank', `${href} · ${Math.round(box.height)}px tall`);
    const [pop] = await Promise.all([ctx.waitForEvent('page', { timeout: 4000 }).catch(() => null), page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2)]);
    ok(`${game}: tapping the link opens the album URL in a new tab, game kept`, !!pop && /music\.apple\.com\/us\/album\/velvet-curfew\/6807357832/.test(pop.url()) && /\.html/.test(page.url()), pop ? pop.url() : 'no new tab');
    if (pop) await pop.close();
    // both sliders to 0 -> total silence
    await page.evaluate(() => { for (const id of ['gtVm', 'gtVs']) { const i = document.getElementById(id); i.value = 0; i.dispatchEvent(new Event('input', { bubbles: true })); } });
    await page.waitForTimeout(600); await shot('sliders-zero');
    const lvl2 = await peak(page, 2000);
    ok(`${game}: Music 0 + Effects 0 = total silence`, lvl2 < 0.001, `level=${lvl2.toFixed(4)}`);
    ok(`${game}: no page errors`, errs.length === 0, errs.join(' | '));
    await page.close();
  }
  // a non-MJLYST track keeps "Various Artists"
  const page = await ctx.newPage(); await page.goto(BASE + 'word-hunt.html'); await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(800);
  const b = await page.locator('[data-act="play"]').boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(1500);
  const t = await page.evaluate(() => GT.audio.probe.title), c = await page.locator('.npcard').innerText();
  n++; await page.screenshot({ path: `shots/${String(n).padStart(2, '0')}-word-hunt-various-artists.png` });
  ok('Omar\'s own tracks still say "Various Artists", no artist link', !/MJLYST/.test(c) && c.includes('Various Artists') && await page.locator('.np-link').count() === 0, `${t} · ${c.replace(/\s+/g, ' ')}`);
  ok('playlist is 11 tracks, MJLYST 1st and 2nd', await page.evaluate(() => GT.audio.TRACKS.length === 11 && GT.audio.TRACKS[0].artist === 'MJLYST' && GT.audio.TRACKS[1].artist === 'MJLYST'));
  console.log(`\n${pass} pass, ${fail} fail`);
  require('fs').writeFileSync('results.txt', log.join('\n') + `\n\n${pass} pass, ${fail} fail\n`);
  await browser.close();
})().catch(e => { console.error('CRASH', e.message); process.exit(1); });
