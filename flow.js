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
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  try {
    console.log('Navigating to login page...');
    await page.goto('https://cloud.skoopsignage.com/', { waitUntil: 'networkidle', timeout: 60000 });

    console.log('Filling login credentials...');
    await page.getByPlaceholder('Email').fill('joshm@skoop.digital');
    await page.getByPlaceholder('Password').fill('PjF4zw3HS');

    console.log('Clicking Sign In...');
    await page.click('button:has-text("Sign In")');

    console.log('Waiting for application to load...');
    // The previous screenshot showed a loading spinner.
    // Let's wait for the navigation menu or a specific sidebar item.
    // We'll wait for a common sidebar or dashboard element.
    try {
        await page.waitForSelector('nav, .sidebar, [role="navigation"]', { timeout: 30000 });
    } catch (e) {
        console.log('Navigation/Sidebar not found by generic selector, waiting longer for any meaningful content...');
        await page.waitForTimeout(10000);
    }

    console.log('Current URL:', page.url());
    await page.screenshot({ path: path.join(TMP, '1_post_login_loaded.png'), fullPage: true });

    // Look for Playlists link - being more aggressive with search
    console.log('Searching for Playlists link...');
    const playlistsLink = page.locator('a:has-text("Playlists"), a[href*="playlists"], [title*="Playlist"]');

    if (await playlistsLink.count() === 0) {
        console.log('Playlists link not found immediately. Checking if it is inside a menu or requires a hover.');
        // Maybe it's an icon? Let's look for common icons or list all buttons/links
        const allLinks = await page.getByRole('link').all();
        console.log(`Found ${allLinks.length} total links.`);
        for (const link of allLinks) {
            const text = await link.innerText();
            const href = await link.getAttribute('href');
            if (text.toLowerCase().includes('playlist') || (href && href.includes('playlist'))) {
                console.log(`Found potential playlist link: text="${text}", href="${href}"`);
                await link.click();
                break;
            }
        }
    } else {
        await playlistsLink.first().click();
    }

    await page.waitForLoadState('networkidle');
    await page.screenshot({ path: path.join(TMP, '2_playlists_page.png'), fullPage: true });

    // CREATE PLAYLIST
    console.log('Looking for "New Playlist" button...');
    const createBtn = page.getByRole('button', { name: /New Playlist|Create|Add/i }).or(page.locator('button:has-text("New Playlist")'));
    await createBtn.first().click();

    console.log('Entering playlist name...');
    const pName = 'Wiki Demo Playlist ' + Math.floor(Math.random() * 1000);
    // Standard text input or placeholder
    await page.locator('input[type="text"], input:not([type])').first().fill(pName);
    await page.screenshot({ path: path.join(TMP, '3_name_entered.png'), fullPage: true });

    // Submit the creation
    await page.keyboard.press('Enter');
    await page.waitForTimeout(5000); // Wait for creation and transition
    await page.screenshot({ path: path.join(TMP, '4_playlist_editor.png'), fullPage: true });

    // ADD MEDIA
    console.log('Adding media item...');
    const addMediaBtn = page.getByRole('button', { name: /Add Media|Add Item|Add/i }).first();
    await addMediaBtn.click();
    await page.waitForTimeout(3000);
    await page.screenshot({ path: path.join(TMP, '5_media_library_open.png'), fullPage: true });

    // Click first media item and add it
    await page.locator('.media-item, .library-item, img').first().click();
    await page.getByRole('button', { name: /Add|Select|Insert/i }).first().click();
    await page.waitForTimeout(3000);
    await page.screenshot({ path: path.join(TMP, '6_media_added.png'), fullPage: true });

    // SCHEDULE
    console.log('Scheduling for Monday and Tuesday...');
    const scheduleToggle = page.getByRole('button', { name: /Schedule|Set Schedule/i }).or(page.locator('text=Schedule'));
    await scheduleToggle.first().click();
    await page.waitForTimeout(2000);

    // Look for day checkboxes or buttons
    const mon = page.locator('text=Monday, label:has-text("M"), button:has-text("M")').first();
    const tue = page.locator('text=Tuesday, label:has-text("T"), button:has-text("T")').first();

    await mon.click();
    await tue.click();

    await page.screenshot({ path: path.join(TMP, '7_schedule_set.png'), fullPage: true });

    // Final Save
    const saveBtn = page.getByRole('button', { name: /Save|Update|Done/i }).first();
    await saveBtn.click();
    await page.waitForTimeout(3000);

    await page.screenshot({ path: path.join(TMP, '8_final_confirmation.png'), fullPage: true });
    console.log('Flow completed successfully.');

  } catch (error) {
    console.error('Error during execution:', error);
    await page.screenshot({ path: path.join(TMP, 'error_final.png'), fullPage: true });
  } finally {
    await browser.close();
  }
})();
