// Pause during a pending CPU move / next round, wait, resume: the pending move must fire after resume (no freeze).
const launch = require('./launch');
const BASE = 'http://127.0.0.1:8812/demo/gametraq/play/';
(async () => { const { browser, ctx } = await launch(); const out = [];
  for (const g of (process.argv.slice(2).length ? process.argv.slice(2) : ['checkers', 'tic-tac-dmv', 'record-archer', 'in-the-pocket'])) {
    const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
    const S = () => page.evaluate(() => GT._test.state());
    const sig = () => page.evaluate(() => { const c = document.querySelector('canvas'); const t = (document.querySelector('.gt-stage, main, body').innerText || '') + (c ? c.toDataURL().length + ':' + c.toDataURL().slice(-200) : '') + document.querySelectorAll('[class*=piece],[class*=cell] *').length; let h = 0; for (const ch of t) h = (h * 31 + ch.charCodeAt(0)) | 0; return h; });
    const r = { g };
    try {
      await page.goto(BASE + g + '.html'); await page.waitForTimeout(400);
      const pb = await page.locator('button[data-act="play"]').boundingBox(); await page.touchscreen.tap(pb.x + pb.width / 2, pb.y + pb.height / 2); await page.waitForTimeout(500);
      let got = false;
      const pad = await page.locator('.pad').boundingBox().catch(() => null);
      for (let i = 0; i < 80 && !got; i++) { if (g === 'record-archer' && pad) { const cx = pad.x + pad.width / 2, cy = pad.y + pad.height / 2; await page.mouse.move(cx, cy); await page.mouse.down(); await page.mouse.move(cx + (Math.random() - .5) * 20, cy + 60, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(900); } else { const x = 30 + Math.random() * 330, y = 230 + Math.random() * 520; await page.touchscreen.tap(x, y); } await page.waitForTimeout(40); const s = await S(); if (s.timers > 0 && s.running) got = true; if (s.over) { await page.click('button[data-act="again"]'); await page.waitForTimeout(400); } }
      r.pendingBeforePause = (await S()).timers;
      if (!got) throw new Error('could not catch a pending move');
      const hb = await page.$eval('.hud', e => { const r = e.getBoundingClientRect(); return [r.left + 80, r.top + 24]; }); await page.touchscreen.tap(hb[0], hb[1]); await page.waitForTimeout(150);
      const p = await S(); r.paused = p.paused; const sig0 = await sig();
      await page.waitForTimeout(2500); const p2 = await S(); r.firedWhilePaused = p2.timers < p.timers; r.stillPaused = p2.paused;
      await page.screenshot({ path: `shots/${g}-paused.png` });
      const go = await page.locator('button[data-act="go"]').boundingBox(); await page.touchscreen.tap(go.x + go.width / 2, go.y + go.height / 2);
      await page.waitForTimeout(3500); const a = await S(); r.afterResume = a; r.pendingAfterResume = a.timers; r.changed = (await sig()) !== sig0;
      await page.screenshot({ path: `shots/${g}-resumed.png` });
      r.pass = r.paused && !r.firedWhilePaused && (a.timers < r.pendingBeforePause || a.over) && (a.running || a.over) && r.changed && !errs.length;
    } catch (e) { r.err = e.message.split('\n')[0]; r.pass = false; }
    r.errs = errs; out.push(r); console.log(JSON.stringify(r)); await page.close(); }
  await browser.close(); })();
