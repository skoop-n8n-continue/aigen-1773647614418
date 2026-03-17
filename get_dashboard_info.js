const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const TMP = path.join(process.cwd(), '.tmp');
if (!fs.existsSync(TMP)) fs.mkdirSync(TMP, { recursive: true });

(async () => {
  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--no-zygote'],
  });
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await context.newPage();

  try {
    console.log('Navigating to login page...');
    await page.goto('https://cloud.skoopsignage.com/', { waitUntil: 'networkidle' });

    console.log('Filling login credentials...');
    await page.getByPlaceholder('Email').fill('joshm@skoop.digital');
    await page.getByPlaceholder('Password').fill('PjF4zw3HS');

    console.log('Clicking Sign In...');
    // Try multiple selectors for the Sign In button
    const signInButton = page.locator('button:has-text("Sign In"), [role="button"]:has-text("Sign In"), div:has-text("Sign In"), span:has-text("Sign In")').first();
    await signInButton.click();

    console.log('Waiting for dashboard to load...');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(5000); // Extra wait for dynamic content

    await page.screenshot({ path: path.join(TMP, 'dashboard.png'), fullPage: true });
    console.log('Dashboard screenshot saved.');

    // List all links to find "Playlists"
    const links = await page.$$eval('a', (els) => els.map(el => ({ text: el.innerText, href: el.href })));
    console.log('Links found:', JSON.stringify(links, null, 2));

    // List all buttons to find "Create Playlist"
    const buttons = await page.$$eval('button, [role="button"], div[class*="button"]', (els) => els.map(el => ({ text: el.innerText, class: el.className })));
    console.log('Buttons found:', JSON.stringify(buttons.slice(0, 20), null, 2)); // Limit output

  } catch (err) {
    console.error('Error:', err);
    await page.screenshot({ path: path.join(TMP, 'error_dashboard.png') });
  } finally {
    await browser.close();
  }
})();
