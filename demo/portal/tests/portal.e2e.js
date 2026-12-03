// Browser check for the Ramo Works portal.  Run from the repo root:
//   python3 -m http.server 8766 &   node demo/portal/tests/portal.e2e.js
// Optional: SHOTS=/some/folder saves screenshots.
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8766/demo/portal/';
const SHOTS = process.env.SHOTS;
let failures = 0;
const ok = (cond, msg) => { if (!cond) { failures++; console.log('  FAIL', msg); } else console.log('  ok  ', msg); };

async function fresh(browser, size, customer = 'sample') {
  const ctx = await browser.newContext({ viewport: size, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/fonts\.g/.test(m.text())) errors.push(m.text()); });
  page.on('dialog', (d) => d.accept());
  await page.goto(BASE + '?c=' + customer);
  await page.waitForSelector('.hello h1');
  return { ctx, page, errors };
}
const lastReply = (page) => page.locator('.msg.ai .bubble').last().innerText();
async function say(page, text) {
  const n = await page.locator('.msg.ai').count();
  await page.fill('#input', text);
  await page.click('#sendBtn');
  await page.waitForFunction((n) => document.querySelectorAll('.msg.ai').length > n && !document.getElementById('typing'), n, { timeout: 8000 });
}
async function tab(page, id) {
  const phone = await page.locator('#tabbar').isVisible();
  await page.click((phone ? '#tabbar' : '#sideTabs') + ` [data-tab="${id}"]`);
}

(async () => {
  const browser = await chromium.launch();
  for (const [name, size] of [['phone', { width: 390, height: 844 }], ['desktop', { width: 1280, height: 800 }]]) {
    console.log('— sample portal,', name);
    const { ctx, page, errors } = await fresh(browser, size);
    ok((await page.textContent('.hello h1')) === 'Talk to Ava', 'greeting shows the assistant name');
    ok((await page.textContent('#modePill')) === 'DEMO', 'demo badge shows');
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/portal-${name}-start.png` });

    await page.click('.chip >> nth=0');
    await page.waitForSelector('.action-card');
    ok(/caption/i.test(await lastReply(page)), 'suggestion chip gets a caption draft');
    ok(/Flagged for Ramo/.test(await page.textContent('.action-card')), 'draft is flagged for Ramo, not sent');

    await say(page, 'add a goal: 50 new members by June');
    await say(page, 'save idea: rooftop listening night');
    await say(page, '<img src=x onerror="window.__x=1"> what is the meaning of life?');
    ok(!(await page.evaluate(() => window.__x)), 'typed HTML is shown as text, never run');
    ok(await page.locator('.msg.me .bubble', { hasText: '<img src=x' }).count() === 1, 'typed HTML appears literally');
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/portal-${name}-chat.png` });

    // Stop a reply mid-way
    const before = await page.locator('.msg.ai').count();
    await page.fill('#input', 'how are my numbers');
    await page.click('#sendBtn'); await page.click('#sendBtn');
    await page.waitForTimeout(1500);
    ok(await page.locator('.msg.ai').count() === before, 'Stop cancels the reply');

    await tab(page, 'goals');
    ok(await page.locator('#goalList .card', { hasText: '50 new members by June' }).count() === 1, 'goal from chat lands in Goals');
    await tab(page, 'ideas');
    ok(await page.locator('#ideaList .card', { hasText: 'rooftop listening night' }).count() === 1, 'idea from chat lands in Ideas');
    await tab(page, 'library');
    await page.fill('#libIn', 'https://example.com/press'); await page.click('#libForm button');
    ok(await page.locator('#libList a[href="https://example.com/press"]').count() === 1, 'link saved to Library');

    // SOS
    if (name === 'phone') await page.click('#sosTop'); else await page.click('#sosSide');
    await page.fill('#askText', 'Website shows an error');
    await page.click('#askOk');
    await tab(page, 'feed');
    ok(await page.locator('#feedList .tag.sos').count() === 1, 'SOS shows as urgent in Feed');
    ok(await page.locator('#feedList .card', { hasText: 'TikTok' }).count() >= 1, 'flagged post is waiting in Feed');
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/portal-${name}-feed.png` });

    // History survives a reload
    await page.reload(); await page.waitForSelector('.hello');
    if (name === 'phone') await page.click('#openSide');
    ok(await page.locator('#history .hist').count() === 1, 'past chat is kept after reload');
    await page.click('#history .hist');
    ok(await page.locator('.msg.me').count() >= 4, 'opening a past chat brings back its messages');

    // Spaces
    if (name === 'phone') await page.click('#openSide');
    await page.click('#spaces .space >> nth=1');
    ok(/Space: Social/.test(await page.textContent('#spaceBar')), 'entering a space shows it');
    await say(page, 'hello');
    if (name === 'phone') await page.click('#openSide');
    ok(await page.locator('#history .hist').count() === 1, 'space shows only its own chats');
    if (name === 'phone') await page.click('#closeSide');
    await page.click('#leaveSpace');

    // Settings
    if (name === 'phone') await page.click('#openSide');
    await page.click('#openSettings');
    ok(await page.locator('#settingsBody .set-row', { hasText: 'TikTok' }).count() === 1, 'connectors listed in Settings');
    ok(await page.locator('#settingsBody', { hasText: 'You don’t connect anything' }).count() === 1, 'settings say Ramo manages connections');
    await page.selectOption('#settingsBody select[aria-label="Theme"]', 'dark');
    ok(await page.evaluate(() => document.documentElement.dataset.theme) === 'dark', 'dark theme applies');
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/portal-${name}-settings.png` });
    await page.click('#settings [data-close]');
    ok(!(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)), 'no sideways scroll');
    ok(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
    await ctx.close();
  }

  console.log('— Melanin portal');
  {
    const { ctx, page, errors } = await fresh(browser, { width: 390, height: 844 }, 'melanin-pickleball');
    ok((await page.textContent('.hello h1')) === 'Talk to Des', 'Des is the assistant');
    ok((await page.textContent('#portalName')) === 'Melanin Portal', 'portal name from config');
    await say(page, 'check my inbox');
    ok(/mailbox/i.test(await lastReply(page)), 'explains the mailbox is being connected');
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/portal-melanin.png` });
    ok(errors.length === 0, 'no page errors');
    await ctx.close();
  }

  console.log('— bad customer id falls back to sample');
  {
    const { ctx, page } = await fresh(browser, { width: 800, height: 700 }, '..%2F..%2Fsecrets');
    ok((await page.textContent('#portalName')) === 'Sample Co. Portal', 'unknown id shows the sample');
    await ctx.close();
  }

  console.log('— live mode (server faked in the browser)');
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
    const calls = [];
    await page.route('**/customers/sample.json', async (route) => {
      const r = await route.fetch(); const j = await r.json(); j.api = '/portal-api'; route.fulfill({ json: j });
    });
    await page.route('**/portal-api/**', async (route) => {
      const req = route.request(); const auth = req.headers().authorization;
      calls.push({ url: req.url(), auth, body: req.postDataJSON() });
      if (auth !== 'Bearer good-code') return route.fulfill({ status: 401, json: { error: 'sign in' } });
      if (req.url().endsWith('/feed')) return route.fulfill({ json: { items: [{ kind: 'email', title: 'From the server', body: 'feed item' }] } });
      return route.fulfill({ json: { reply: 'Live answer <script>window.__y=1</script> [x](javascript:alert(1))', actions: [{ type: 'goal', title: 'Server goal' }, { type: 'bogus' }] } });
    });
    await page.goto(BASE + '?c=sample');
    await page.waitForSelector('#codeDlg[open]');
    ok(true, 'asks for the access code');
    await page.fill('#codeIn', 'wrong-code'); await page.click('#codeForm button[value=ok]');
    await page.waitForSelector('#codeDlg[open]');
    ok(await page.isVisible('#codeErr'), 'a bad code is rejected and asked again');
    await page.fill('#codeIn', 'good-code'); await page.click('#codeForm button[value=ok]');
    await say(page, 'what is new?');
    ok(/Live answer/.test(await lastReply(page)), 'reply comes from the server');
    ok(!(await page.evaluate(() => window.__y)) && (await page.locator('.msg.ai script, .msg.ai a[href^="javascript"]').count()) === 0, 'server text cannot run code');
    const chatCall = calls.filter((c) => c.url.endsWith('/chat')).at(-1);
    ok(chatCall && chatCall.body.customer === 'sample' && chatCall.body.messages.at(-1).content === 'what is new?', 'chat sent with history');
    ok(!JSON.stringify(chatCall.body).includes('good-code'), 'code only travels in the header');
    ok((await page.textContent('#modePill')) === 'LIVE', 'live badge shows');
    await page.click('#sideTabs [data-tab="goals"]');
    ok(await page.locator('#goalList .card', { hasText: 'Server goal' }).count() === 1, 'server actions are applied; unknown ones ignored');
    await page.click('#sideTabs [data-tab="feed"]');
    await page.waitForSelector('#feedList .card >> text=From the server');
    ok(true, 'feed comes from the server');
    ok(errors.length === 0, 'no page errors');
    await ctx.close();
  }

  await browser.close();
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll portal checks passed');
  process.exit(failures ? 1 : 0);
})();
