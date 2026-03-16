const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const TMP = path.join(process.cwd(), '.tmp');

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
    
    // Take a screenshot of the login page to confirm selectors
    await page.screenshot({ path: path.join(TMP, 'login_page.png') });
    console.log('Login page screenshot saved.');

    console.log('Logging in...');
    // Looking at common patterns, but I'll check the page content if this fails
    await page.fill('input[type="email"], input[name="email"], input[name="username"], input[placeholder*="Email"], input[placeholder*="Username"]', 'joshm@skoop.digital');
    await page.fill('input[type="password"], input[name="password"], input[placeholder*="Password"]', 'PjF4zw3HS');
    
    // Try to find the login button
    const loginButton = page.locator('button:has-text("Login"), button:has-text("Sign In"), input[type="submit"]');
    await loginButton.click();

    await page.waitForTimeout(5000); // Wait for navigation/loading
    await page.screenshot({ path: path.join(TMP, 'after_login.png'), fullPage: true });
    console.log('After login screenshot saved.');
    
    // Save the HTML to inspect structure
    const html = await page.content();
    fs.writeFileSync(path.join(TMP, 'logged_in.html'), html);

  } catch (err) {
    console.error('Error:', err);
  } finally {
    await browser.close();
  }
})();
