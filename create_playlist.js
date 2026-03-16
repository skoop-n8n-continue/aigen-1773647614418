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
    console.log('Logging in...');
    await page.goto('https://cloud.skoopsignage.com/login', { waitUntil: 'networkidle' });

    await page.getByPlaceholder('Email').fill('joshm@skoop.digital');
    await page.getByPlaceholder('Password').fill('PjF4zw3HS');
    await page.click('button:has-text("Sign In")');

    await page.waitForURL('**/screens**', { waitUntil: 'networkidle', timeout: 30000 });
    console.log('Logged in.');

    console.log('Navigating to Playlists...');
    await page.goto('https://cloud.skoopsignage.com/playlists', { waitUntil: 'networkidle' });
    await page.waitForTimeout(5000);

    console.log('Opening the playlist...');
    // Click the first row which should be our new playlist
    const firstRow = page.locator('div[role="row"], .MuiTableRow-root').first();
    await firstRow.click({ force: true });

    await page.waitForURL(/\/playlists\/\d+/, { waitUntil: 'networkidle', timeout: 15000 });
    console.log('Editor opened.');
    await page.waitForTimeout(5000);
    await page.screenshot({ path: path.join(TMP, '3_playlist_editor_open.png'), fullPage: true });

    console.log('Opening Media Library...');
    // Look for Media in the right sidebar
    await page.click('text=Media', { force: true });
    await page.waitForTimeout(5000);
    await page.screenshot({ path: path.join(TMP, '4_media_library_open.png'), fullPage: true });

    console.log('Adding media item...');
    // Click first media item img
    const firstMedia = page.locator('.MuiGrid-item img, img').first();
    await firstMedia.click({ force: true });
    await page.waitForTimeout(1000);

    // Look for Add/Insert/Ok button anywhere
    const addBtn = page.locator('button:has-text("Add"), button:has-text("Insert"), button:has-text("Select"), button:has-text("Ok")').filter({ visible: true }).first();
    if (await addBtn.isVisible()) {
        await addBtn.click();
        console.log('Clicked Add button.');
    } else {
        console.log('No visible Add button, trying Enter...');
        await page.keyboard.press('Enter');
    }

    await page.waitForTimeout(5000);
    await page.screenshot({ path: path.join(TMP, '5_media_added.png'), fullPage: true });

    console.log('Scheduling...');
    // Calendar icon
    const calendarIcon = page.locator('[data-testid="CalendarTodayIcon"]').first();
    await calendarIcon.click({ force: true });
    await page.waitForTimeout(3000);
    await page.screenshot({ path: path.join(TMP, '6_schedule_settings.png'), fullPage: true });

    // Mon/Tue
    const mon = page.locator('button:has-text("M"), span:has-text("M")').first();
    const tue = page.locator('button:has-text("T"), span:has-text("T")').first();
    await mon.click();
    await page.waitForTimeout(500);
    await tue.click();

    await page.waitForTimeout(2000);
    await page.screenshot({ path: path.join(TMP, '7_scheduled.png'), fullPage: true });

    await page.click('button:has-text("Ok"), button:has-text("Save"), button:has-text("Apply")');
    await page.waitForTimeout(3000);

    console.log('Saving playlist...');
    const finalSave = page.locator('button:has-text("Save"), button:has-text("Finish"), button:has-text("Published")').first();
    if (await finalSave.isVisible()) {
        await finalSave.click();
        await page.waitForTimeout(3000);
    }

    await page.screenshot({ path: path.join(TMP, '8_final.png'), fullPage: true });
    console.log('Process complete.');

  } catch (err) {
    console.error('Error:', err);
    await page.screenshot({ path: path.join(TMP, 'error_state.png'), fullPage: true });
  } finally {
    await browser.close();
  }
})();
