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

  const logs = { console: [], errors: [], network: [] };
  page.on('console', msg => logs.console.push({ type: msg.type(), text: msg.text() }));
  page.on('pageerror', err => logs.errors.push({ message: err.message, stack: err.stack }));
  page.on('requestfailed', req => logs.network.push({ url: req.url(), failure: req.failure()?.errorText }));

  try {
    console.log('Navigating to login page...');
    await page.goto('https://cloud.skoopsignage.com/', { waitUntil: 'networkidle', timeout: 60000 });

    console.log('Filling login credentials...');
    await page.fill('input[name="username"]', 'joshm@skoop.digital');
    await page.fill('input[name="password"]', 'PjF4zw3HS');

    console.log('Clicking login button...');
    await page.click('button[type="submit"]');

    console.log('Waiting for navigation to dashboard...');
    await page.waitForURL('**/dashboard**', { timeout: 30000 });
    await page.waitForLoadState('networkidle');

    console.log('Taking dashboard screenshot...');
    await page.screenshot({ path: path.join(TMP, '1_dashboard.png'), fullPage: true });

    // Explore for Playlists link
    const playlistsLink = await page.getByRole('link', { name: /Playlist/i });
    if (await playlistsLink.isVisible()) {
        console.log('Playlists link found.');
    } else {
        console.log('Playlists link not found directly, checking sidebar or menu.');
    }

  } catch (error) {
    console.error('Error during execution:', error);
    await page.screenshot({ path: path.join(TMP, 'error_login.png'), fullPage: true });
  } finally {
    fs.writeFileSync(path.join(TMP, 'browser-logs-login.json'), JSON.stringify(logs, null, 2));
    await browser.close();
  }
})();
