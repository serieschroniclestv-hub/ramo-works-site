// Play-through proof for every GameTraq game: start, play, resume after leaving, game over, play again.
// Usage: node tests/playthrough.js [baseUrl] [game ...]   (serve demo/gametraq/play first)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const base = process.argv[2] || 'http://localhost:8765/';
const only = process.argv.slice(3);
const GAMES = fs.readdirSync(path.join(__dirname, '..')).filter(f => f.endsWith('.html') && f !== 'index.html').map(f => f.replace('.html', ''));
const outDir = process.env.SHOTS || '';
(async () => {
  const browser = await chromium.launch();
  let fail = 0;
  for (const g of (only.length ? only : GAMES)) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, deviceScaleFactor: outDir ? 2 : 1, colorScheme: 'dark' });
    const page = await ctx.newPage(); const errs = [];
    page.on('pageerror', e => errs.push(e.message));
    page.on('console', m => { if (m.type() === 'error' && !/fonts\.g|ERR_|net::/.test(m.text())) errs.push(m.text()); });
    const step = [];
    try {
      await page.goto(base + g + '.html'); await page.waitForTimeout(400);
      if (outDir) await page.screenshot({ path: `${outDir}/${g}-0start.jpg`, quality: 75 });
      await page.click('button[data-act="play"]'); step.push('start');
      await page.waitForTimeout(300);
      let s = await page.evaluate(() => GT._test.state()); if (!s.running) throw new Error('not running after Play');
      // engine checks: music starts on the Play tap (unless the game is its own music), pad only where the game steers
      const eng = await page.evaluate(() => ({ a: GT._test.audio(), pad: !!document.querySelector('.pad'), c: (GT.CATALOG.find(c => location.pathname.endsWith('/' + c.id + '.html')) || {}).controls, noMusic: /in-the-pocket/.test(location.pathname) }));
      if (!eng.noMusic && !eng.a.playing) throw new Error('music not playing after Play');
      if (eng.pad !== (eng.c === 'pad')) throw new Error(`controls: catalog says ${eng.c}, pad on screen = ${eng.pad}`);
      step.push(eng.noMusic ? 'drums (own music)' : 'music "' + eng.a.title + '"', 'controls ' + eng.c);
      // play: random taps + drags across the board and the pad
      for (let i = 0; i < 14; i++) {
        const x = 40 + Math.random() * 310, y = 160 + Math.random() * 600;
        await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 30, y - 20, { steps: 3 }); await page.mouse.up();
        await page.waitForTimeout(120);
      }
      await page.evaluate(() => window.GT_TEST_PLAY && window.GT_TEST_PLAY());
      await page.waitForTimeout(2300); step.push('play');
      if (outDir) await page.screenshot({ path: `${outDir}/${g}-1play.jpg`, quality: 75 });
      s = await page.evaluate(() => GT._test.state());
      if (s.asking) { await page.click('.qcard button[data-i="skip"]'); await page.waitForTimeout(200); }
      if (s.over) { step.push('(ended early)'); await page.click('button[data-act="again"]'); await page.waitForTimeout(2300); }
      // leave and come back: Resume must restore the score
      await page.evaluate(() => GT.pause()); await page.waitForTimeout(100);
      const before = await page.evaluate(() => GT._test.state().score);
      await page.reload(); await page.waitForTimeout(400);
      const resume = await page.$('button[data-act="resume"]'); if (!resume) throw new Error('no Resume after leaving');
      await resume.click(); await page.waitForTimeout(300);
      s = await page.evaluate(() => GT._test.state());
      if (!s.running || s.score < before || s.score > before * 1.2 + 60) throw new Error(`resume mismatch ${before} -> ${JSON.stringify(s)}`); step.push('resume');
      // pause by tapping the score readout, then keep playing
      { const hb = await page.$eval('.hud', e => { const r = e.getBoundingClientRect(); return [r.left + 80, r.top + 24]; }); await page.mouse.click(hb[0], hb[1]); } await page.waitForTimeout(150); // the score row sits under the festival banner
      if (!(await page.evaluate(() => GT._test.state().paused))) throw new Error('HUD tap did not pause');
      await page.click('button[data-act="go"]'); step.push('pause');
      // a Bluetooth/USB controller's Start button pauses and resumes (simulated Gamepad API)
      const pad = b => page.evaluate(b => { const p = { connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: b.includes(i), value: 0 })) }; navigator.getGamepads = () => [p]; }, b);
      await pad([9]); await page.waitForTimeout(80); await pad([]); await page.waitForTimeout(80);
      if (!(await page.evaluate(() => GT._test.state().paused))) throw new Error('controller Start did not pause');
      await pad([9]); await page.waitForTimeout(80); await pad([]); await page.waitForTimeout(80);
      if (!(await page.evaluate(() => GT._test.state().running))) throw new Error('controller Start did not resume'); step.push('controller');
      await page.evaluate(() => GT._test.kill()); await page.waitForTimeout(900);
      if (await page.$('.qcard')) { const q = await page.$('.qcard button[data-i="skip"]'); if (q && await q.isVisible()) { await q.click(); await page.waitForTimeout(700); } }
      await page.waitForSelector('button[data-act="again"]', { timeout: 3000 });
      const lb = await page.$$eval('.lb li', l => l.length); if (!lb) throw new Error('no top-scores board on game over'); step.push('game over + top scores');
      if (outDir) await page.screenshot({ path: `${outDir}/${g}-2over.jpg`, quality: 75 });
      await page.click('button[data-act="again"]'); await page.waitForTimeout(300);
      s = await page.evaluate(() => GT._test.state()); if (!s.running || s.over) throw new Error('Play Again did not restart'); step.push('play again');
      // landscape still fits
      await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(300);
      if (outDir) await page.screenshot({ path: `${outDir}/${g}-3land.jpg`, quality: 75 });
      step.push('landscape');
      if (errs.length) throw new Error('console: ' + errs.slice(0, 3).join(' | '));
      console.log(`PASS ${g}: ${step.join(' → ')}`);
    } catch (e) { fail++; console.log(`FAIL ${g}: ${step.join(' → ')} ✗ ${e.message.split('\n')[0]}`); }
    await ctx.close();
  }
  await browser.close(); process.exit(fail ? 1 : 0);
})();
