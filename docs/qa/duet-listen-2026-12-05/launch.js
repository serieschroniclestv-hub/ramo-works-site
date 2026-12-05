const chromium = require('@sparticuz/chromium');
const { chromium: pw } = require('playwright-core');
module.exports = async function launch() {
  const args = chromium.args.filter(a => !/single-process|no-zygote/.test(a)).concat(['--autoplay-policy=no-user-gesture-required']);
  const browser = await pw.launch({ executablePath: await chromium.executablePath(), args, headless: true });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, colorScheme: 'dark',
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' });
  return { browser, ctx };
};
