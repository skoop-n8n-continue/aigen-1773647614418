const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

(async () => {
  const TMP = path.join(process.cwd(), '.tmp');
  if (!fs.existsSync(TMP)) fs.mkdirSync(TMP, { recursive: true });

  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--no-zygote'],
  });
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await context.newPage();

  try {
    console.log('Navigating to login page...');
    await page.goto('https://cloud.skoopsignage.com/', { waitUntil: 'networkidle', timeout: 60000 });

    console.log('Taking login page screenshot...');
    await page.screenshot({ path: path.join(TMP, '0_login_page.png'), fullPage: true });

    const inputs = await page.$$eval('input', (els) => els.map(el => ({
        name: el.getAttribute('name'),
        id: el.getAttribute('id'),
        placeholder: el.getAttribute('placeholder'),
        type: el.getAttribute('type')
    })));
    console.log('Available inputs:', JSON.stringify(inputs, null, 2));

  } catch (error) {
    console.error('Error during execution:', error);
  } finally {
    await browser.close();
  }
})();
