// Coming soon cards: phone dark-mode screenshots of the 1-on-1 list in both demo copies, then tap a soon card, Checkers and Pool.
const launch = require('./launch'); const ROOT = 'http://127.0.0.1:8812';
const res = [];
async function openList(page, path) {
  await page.goto(ROOT + path); await page.waitForTimeout(1200);
  const nt = page.locator('button:has-text("No thanks")').first(); if (await nt.isVisible().catch(() => false)) await nt.click();
  if (!(await page.locator('#gd-duels').isVisible().catch(() => false))) { // DC Stories: open GameTraq the way a phone reader does
    const tile = page.locator('a.vtile[href="#games"]').first(); await tile.scrollIntoViewIfNeeded(); await tile.tap(); // the GameTraq tile on the page
    await page.waitForTimeout(1200);
  }
  await page.locator('#gd-duels').scrollIntoViewIfNeeded(); await page.waitForTimeout(400);
}
(async () => { const { browser, ctx } = await launch();
  for (const [tag, path] of [['gametraq', '/demo/gametraq/'], ['dcstories', '/demo/dcstories-explore/']]) {
    const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
    await openList(page, path);
    await page.locator('#gd-duels').evaluate(e => e.scrollIntoView({ block: 'start' })); await page.waitForTimeout(400);
    await page.screenshot({ path: `../shots/soon-${tag}-list.png` });
    const cards = await page.$$eval('#gd-duels .gd-duel', els => els.map(e => ({ name: e.querySelector('b').textContent, tag: e.tagName, href: e.getAttribute('href'), go: e.querySelector('.du-go').textContent.trim() })));
    const before = page.url(); await page.locator('#gd-duels .gd-soon').first().tap(); await page.waitForTimeout(600);
    const soonTapStays = page.url() === before && !(await page.locator('#gd-join').evaluate(e => e.matches(':target')).catch(() => false));
    const lands = {};
    for (const nm of ['Checkers', 'Pool']) {
      await openList(page, path);
      const c = page.locator('#gd-duels a.gd-duel', { hasText: nm }).first();
      await Promise.all([page.waitForURL(/play\//, { timeout: 8000 }).catch(() => {}), c.tap()]); await page.waitForTimeout(1500);
      lands[nm] = { url: page.url().replace(ROOT, ''), playBtn: await page.locator('[data-act="play"]').count() };
      await page.screenshot({ path: `../shots/soon-${tag}-${nm.toLowerCase()}-lands.png` });
    }
    const r = { tag, cards, soonTapStays, lands, errs };
    r.pass = cards.filter(c => ['Tonk', 'Spades', 'Chess', 'Dominoes'].includes(c.name)).length === 4
      && cards.filter(c => ['Tonk', 'Spades', 'Chess', 'Dominoes'].includes(c.name)).every(c => c.tag === 'DIV' && !c.href && c.go === 'Coming soon')
      && cards.filter(c => /Checkers|Pool/.test(c.name)).every(c => c.tag === 'A' && /play\//.test(c.href) && /Play now/.test(c.go))
      && soonTapStays && Object.values(lands).every(l => /gametraq\/play\/(checkers|corner-pocket)\.html$/.test(l.url) && l.playBtn >= 1);
    res.push(r); console.log(JSON.stringify(r)); await page.close(); }
  require('fs').writeFileSync('soon-results.json', JSON.stringify(res, null, 1)); await browser.close(); })();
