// GameTraq listen test: measures the actual audio signal leaving the page (analyser on the speaker output).
const launch = require('./launch');
const BASE = 'http://127.0.0.1:8812/demo/gametraq/play/';
const HOOK = `(() => {
  const oc = AudioNode.prototype.connect; window.__an = null;
  AudioNode.prototype.connect = function (d, ...r) {
    if (d instanceof AudioDestinationNode) { const c = this.context; if (!c.__an) { c.__an = c.createAnalyser(); c.__an.fftSize = 2048; oc.call(c.__an, d); window.__an = c.__an; } return oc.call(this, c.__an, ...r); }
    return oc.call(this, d, ...r); };
  window.__lv = []; const buf = new Float32Array(2048);
  setInterval(() => { const a = window.__an; if (!a) return; a.getFloatTimeDomainData(buf); let s = 0, p = 0; for (const v of buf) { s += v * v; p = Math.max(p, Math.abs(v)); } window.__lv.push([performance.now(), Math.sqrt(s / buf.length), p]); if (window.__lv.length > 600) window.__lv.shift(); }, 25);
  window.__fx = [];
})();`;
const db = x => x > 0 ? (20 * Math.log10(x)).toFixed(1) + ' dB' : 'silent';
module.exports = { BASE, HOOK, db };
if (require.main === module) (async () => {
  const only = process.argv.slice(2);
  const GAMES = only.length ? only : ['breakout','monument-skies','street-racer','snake','memory-match','in-the-pocket','checkers','tic-tac-dmv','record-archer','wheelie-city','cross-mass','langley-launch','rat-leap','dc-rat-race','dc-stories-maze','corner-pocket','word-hunt','sign-match','build-the-block','bar-trivia'];
  const { browser, ctx } = await launch(); await ctx.addInitScript(HOOK);
  const rows = []; let fails = 0;
  for (const g of GAMES) {
    const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
    const win = async ms => { const t0 = await page.evaluate(() => performance.now()); await page.waitForTimeout(ms); return page.evaluate(t0 => { const w = window.__lv.filter(x => x[0] >= t0); return { rms: w.length ? Math.sqrt(w.reduce((a, x) => a + x[1] * x[1], 0) / w.length) : 0, peak: Math.max(0, ...w.map(x => x[2])), n: w.length }; }, t0); };
    const tapEl = async sel => { const el = page.locator(sel).first(); await el.evaluate(n => n.scrollIntoView({ block: 'center' })); await page.waitForTimeout(150); const b = await el.boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); };
    const play = async n => { for (let i = 0; i < n; i++) { const x = 40 + Math.random() * 310, y = 200 + Math.random() * 560; await page.touchscreen.tap(x, y); await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 40, y - 30, { steps: 3 }); await page.mouse.up(); await page.waitForTimeout(90); } await page.evaluate(() => window.GT_TEST_PLAY && window.GT_TEST_PLAY()); };
    const r = { game: g };
    try {
      await page.goto(BASE + g + '.html'); await page.waitForTimeout(500);
      await page.evaluate(() => { const o = GT.audio.sfx.bind(GT.audio); GT.audio.sfx = n => { window.__fx.push(n); return o(n); }; const od = GT.audio.drum.bind(GT.audio); GT.audio.drum = (n, v) => { window.__fx.push('drum:' + n); return od(n, v); }; });
      r.beforePlay = (await win(500)).rms; // must be silent before the Play tap
      await tapEl('button[data-act="play"]'); await page.waitForTimeout(1800);
      const p1 = await page.evaluate(() => GT._test.audio()); await page.waitForTimeout(1500); const p2 = await page.evaluate(() => GT._test.audio());
      r.song = p1.title || (p1.beat ? 'go-go beat' : '-'); r.ctx = p1.ctx; r.advancing = p2.t > p1.t + 0.8;
      r.music = await win(1500);   // music only (no input yet)
      await page.screenshot({ path: `shots/${g}-1music.png` });
      const during = async fn => { const t0 = await page.evaluate(() => performance.now()); await fn(); await page.waitForTimeout(600); return page.evaluate(t0 => { const w = window.__lv.filter(x => x[0] >= t0); return { rms: w.length ? Math.sqrt(w.reduce((a, x) => a + x[1] * x[1], 0) / w.length) : 0, peak: Math.max(0, ...w.map(x => x[2])) }; }, t0); };
      const setVol = async (m, e) => { if ((await page.evaluate(() => GT._test.state())).over) { await page.click('button[data-act="again"]'); await page.waitForTimeout(500); } await tapEl('.mbtn'); await page.waitForTimeout(250); if (!(await page.locator('.sndp').isVisible())) throw new Error('sound panel did not open'); if (m != null) await page.locator('#gtVm').fill(String(m)); if (e != null) await page.locator('#gtVs').fill(String(e)); await page.waitForTimeout(150); return page.locator('.sndp').isVisible(); };
      // B: effects only (music slider 0, effects 80): play and listen for effects over silence
      const panel = await setVol(0, 80); await page.screenshot({ path: `shots/${g}-2panel.png` }); await tapEl('#gtSndX');
      await page.evaluate(() => { window.__fx.length = 0; });
      const quiet = await during(() => page.waitForTimeout(400)); r.quietFx = await page.evaluate(() => window.__fx.slice()); r.quietMusic = await page.evaluate(() => GT._test.audio());
      const fxOnly = await during(() => play(10)); r.fx = [...new Set(await page.evaluate(() => window.__fx))]; r.fxOnly = fxOnly; r.musicOffQuiet = quiet; r.st = await page.evaluate(() => GT._test.state());
      // C: everything off: both sliders 0, keep playing
      if (r.st.over) { await tapEl('button[data-act="again"]').catch(() => {}); await page.waitForTimeout(600); }
      await setVol(null, 0); await tapEl('#gtSndX');
      await page.evaluate(() => { window.__fx.length = 0; });
      r.allOff = await during(() => play(8)); r.offFx = (await page.evaluate(() => window.__fx)).length;
      if (g === 'in-the-pocket') { // drum pads: which slider controls them?
        await page.evaluate(() => { GT.audio.setMusic(0); GT.audio.setSfx(0.8); });
        r.drumEffectsOnly = (await during(() => page.evaluate(() => { GT.audio.drum('snare'); GT.audio.drum('kick'); }))).peak;
        await page.evaluate(() => { GT.audio.setMusic(0.25); GT.audio.setSfx(0); });
        r.drumMusicOnly = (await during(() => page.evaluate(() => { GT.audio.drum('snare'); GT.audio.drum('kick'); }))).peak;
      }
      // restore music 25 / effects 80 for the next game (stored per device)
      await page.evaluate(() => { GT.audio.setMusic(0.25); GT.audio.setSfx(0.8); });
      r.panel = panel; r.errs = errs.slice(0, 3);
      const ok = r.beforePlay < 1e-4 && (g === 'in-the-pocket' || (r.advancing && r.music.rms > 1e-3)) && r.allOff.peak < 1e-4 && panel && r.musicOffQuiet.peak < 1e-4 && (r.fx.length === 0 || r.fxOnly.peak > 1e-3);
      if (!ok && r.musicOffQuiet.peak >= 1e-4 && r.quietFx.length && !r.quietMusic.playing && !r.quietMusic.beat && r.allOff.peak < 1e-4 && panel && (g === 'in-the-pocket' || (r.advancing && r.music.rms > 1e-3))) { r.note = 'sound in the quiet window came from game effects ' + r.quietFx.join(',') + ', music stopped'; r.pass = true; } else r.pass = ok; if (!r.pass) fails++;
    } catch (e) { r.err = e.message.split('\n')[0]; r.pass = false; fails++; }
    rows.push(r); await page.close();
    console.log(JSON.stringify({ g: r.game, pass: r.pass, song: r.song, ctx: r.ctx, adv: r.advancing, pre: db(r.beforePlay), music: r.music && db(r.music.rms), fx: r.fx, musicOffQuiet: r.musicOffQuiet && db(r.musicOffQuiet.peak), fxOnlyPeak: r.fxOnly && db(r.fxOnly.peak), allOffPeak: r.allOff && db(r.allOff.peak), offFx: r.offFx, drumFxOnly: r.drumEffectsOnly != null ? db(r.drumEffectsOnly) : undefined, drumMusicOnly: r.drumMusicOnly != null ? db(r.drumMusicOnly) : undefined, err: r.err, note: r.note, errs: r.errs }));
  }
  require('fs').writeFileSync('listen-results.json', JSON.stringify(rows, null, 1));
  console.log(`\n${rows.length - fails}/${rows.length} pass`); await browser.close();
})();
