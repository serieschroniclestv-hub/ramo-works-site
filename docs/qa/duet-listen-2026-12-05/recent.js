// Recently Played: play, SAVE & LEAVE, check where you land, open the library, tap the Recently Played card, confirm same spot.
const launch = require('./launch');
const ROOT = 'http://127.0.0.1:8812';
const tap = async (page, sel) => { const l = page.locator(sel).first(); await l.scrollIntoViewIfNeeded(); await l.evaluate(e => e.scrollIntoView({ block: 'center' })); await page.waitForTimeout(350); const b = await l.boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); };
(async () => { const { browser, ctx } = await launch(); const out = [];
  for (const g of ['snake', 'checkers', 'breakout']) {
    const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message)); const r = { g };
    try {
      await page.goto(ROOT + '/demo/gametraq/play/' + g + '.html'); await page.waitForTimeout(400);
      await tap(page, 'button[data-act="play"]'); await page.waitForTimeout(600);
      for (let i = 0; i < 25; i++) { const x = 40 + Math.random() * 310, y = 260 + Math.random() * 460; await page.touchscreen.tap(x, y); await page.waitForTimeout(120); const s = await page.evaluate(() => GT._test.state()); if (s.over) break; }
      let s = await page.evaluate(() => GT._test.state()); if (s.over) throw new Error('game ended before save');
      const hb = await page.$eval('.hud', e => { const r = e.getBoundingClientRect(); return [r.left + 80, r.top + 24]; }); await page.touchscreen.tap(hb[0], hb[1]); await page.waitForTimeout(300);
      s = await page.evaluate(() => GT._test.state()); r.scoreAtLeave = s.score;
      const saved = await page.evaluate(k => localStorage.getItem(k), 'gt_save_' + g);
      await page.screenshot({ path: `shots/${g}-before-leave.png` });
      await tap(page, 'button[data-act="leave"]'); await page.waitForLoadState('load'); await page.waitForTimeout(800);
      r.landedOn = new URL(page.url()).pathname;
      r.homeShowsSavedGame = await page.evaluate(() => { const row = document.getElementById('saveRow'); return !!(row && !row.hidden && row.textContent.trim()); });
      r.homeJumpBackIn = await page.evaluate(() => { const a = document.querySelector('.gd-continue .gd-playbtn'); return a ? a.getAttribute('href') : null; });
      r.homeLinksToLibrary = await page.evaluate(() => [...document.querySelectorAll('a[href]')].some(a => /play\/(index\.html)?$/.test(a.getAttribute('href'))));
      await page.goto(ROOT + '/demo/gametraq/play/index.html'); await page.waitForTimeout(500);
      const first = await page.$eval('#recent a', a => ({ href: a.getAttribute('href'), chip: (a.querySelector('em') || {}).textContent || '' })).catch(() => null);
      r.recentFirst = first;
      await page.screenshot({ path: `shots/${g}-library-recent.png` });
      await tap(page, '#recent a'); await page.waitForLoadState('load'); await page.waitForTimeout(900);
      r.openedUrl = page.url().replace(ROOT, '');
      const s2 = await page.evaluate(() => GT._test.state()); r.onOpen = { paused: s2.paused, score: s2.score };
      const saved2 = await page.evaluate(k => localStorage.getItem(k), 'gt_save_' + g);
      r.sameSpot = !!saved && !!saved2 && JSON.parse(saved).state && JSON.stringify(JSON.parse(saved).state) === JSON.stringify(JSON.parse(saved2).state);
      await page.screenshot({ path: `shots/${g}-resumed-from-recent.png` });
      await tap(page, 'button[data-act="go"]'); await page.waitForTimeout(800);
      const s3 = await page.evaluate(() => GT._test.state()); r.afterKeepPlaying = { running: s3.running, paused: s3.paused, score: s3.score };
      r.pass = r.recentFirst && r.recentFirst.href === g + '.html?resume=1' && /RESUME/.test(r.recentFirst.chip) && s2.paused && s2.score === r.scoreAtLeave && r.sameSpot && s3.running && !s3.paused && !errs.length;
    } catch (e) { r.err = e.message.split('\n')[0]; r.pass = false; }
    r.errs = errs; out.push(r); console.log(JSON.stringify(r)); await page.close(); }
  require('fs').writeFileSync('recent-results.json', JSON.stringify(out, null, 1)); await browser.close(); })();
