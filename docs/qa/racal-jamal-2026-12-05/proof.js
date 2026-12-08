// Phone-size (390x844) dark-mode tap-through of demo/racal for proof screenshots.
const { chromium } = require('playwright');
const out = '/tmp/claude-0/s/928069351357/scratchpad/shots/';
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: 'dark', hasTouch: true, isMobile: true });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.goto('file:///home/user/ramo-works-site/demo/racal/index.html');
  await p.screenshot({ path: out + '1-page.png' });
  console.log('DAYS:', await p.$$eval('.day', ds => ds.map(d => d.innerText.replace(/\n/g, ' ')).join(' | ')));

  await p.tap('#supportToggle');
  await p.tap('[data-agent="ra"]'); await p.waitForTimeout(500);
  await p.screenshot({ path: out + '0-support.png' });
  await p.tap('#popClose');
  await p.tap('#supportToggle');

  const day = (await p.$('.day.is-low')) || (await p.$('.day.is-open'));
  await day.tap();
  await p.waitForTimeout(700);
  console.log('TIMES:', await p.$eval('#timesSub', e => e.textContent), await p.$$eval('.time', t => t.map(x => x.textContent).join(',')));
  await p.screenshot({ path: out + '2-day-times.png' });

  await p.tap('.time');
  await p.waitForTimeout(600);
  await p.fill('#vName', 'Test Visitor');
  await p.fill('#vAbout', 'Demo walk-through: testing the RaCaL request flow.');
  await p.screenshot({ path: out + '3a-form.png' });
  await p.tap('.btn-orange');
  await p.waitForTimeout(700);
  console.log('DONE:', await p.$eval('#doneSub', e => e.textContent));
  await p.screenshot({ path: out + '3-submitted.png' });

  await p.tap('#seeHost');
  await p.waitForTimeout(700);
  await p.$eval('#host', e => e.scrollIntoView()); await p.waitForTimeout(300); await p.screenshot({ path: out + '4-host.png' });
  await p.$eval('#host', e => e.scrollIntoView());
  await p.evaluate(() => document.querySelector('.phone').scrollIntoView({block:'center'})); await p.waitForTimeout(300); await p.screenshot({ path: out + '4b-whatsapp-sim.png' });

  await (await p.$('.req:has-text("Test Visitor") .btn-accept')).tap();
  const dec = await p.$('.btn-decline');
  if (dec) await dec.tap();
  await p.$eval('#host', e => e.scrollIntoView());
  await p.screenshot({ path: out + '5-host-decided.png' });
  console.log('STATUSES:\n' + await p.$$eval('.req', r => r.map(x => x.querySelector('.req-name').textContent + ' => ' + ((x.querySelector('.req-status') || {}).textContent || 'pending')).join('\n')));

  await p.reload();
  console.log('DAYS AFTER RELOAD:', await p.$$eval('.day', ds => ds.map(d => d.innerText.replace(/\n/g, ' ')).join(' | ')));
  console.log('ERRORS:', JSON.stringify(errs));
  await b.close();
})();
