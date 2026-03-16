const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const browser = await chromium.launch({headless: true, args: ['--no-sandbox']});
  const page = await browser.newPage();
  await page.goto('https://cloud.skoopsignage.com/login');
  const html = await page.content();
  fs.writeFileSync('.tmp/login_page.html', html);
  await browser.close();
})();
