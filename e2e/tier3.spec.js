import { test, expect } from '@playwright/test';
import path from 'path';
import fs from 'fs';

test.describe('Tier 3: Cross-Feature Combinations', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:5173');
  });

  test('T3-1: Media Upload & Auto-Transcription Integration', async ({ page }) => {
    // 1. Setup API key
    await page.locator('input[type="password"]').fill('test-key-9999');
    await page.locator('button:has-text("Save")').click();

    // 2. Mock STT Endpoint
    await page.route('https://api.sarvam.ai/speech-to-text', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          transcript: "নতুন ভিডিওতে স্বাগতম",
          chunks: [
            { text: "নতুন", timestamp: [0.0, 0.5] },
            { text: "ভিডিওতে", timestamp: [0.5, 1.0] },
            { text: "স্বাগতম", timestamp: [1.0, 1.5] }
          ]
        })
      });
    });

    // 3. Upload media
    const fileInput = page.locator('input[type="file"][accept*="video"]');
    await fileInput.setInputFiles('assets/silent.wav');

    // 4. Trigger Auto-Transcribe
    await page.click('button:has-text("Auto-Transcribe")');

    // 5. Assert loading state and final population
    await expect(page.locator('button:has-text("Done!")')).toBeVisible({ timeout: 10000 });
    // Textarea count should be 1 containing the transcribed text
    await expect(page.locator('textarea').first()).toHaveValue('নতুন ভিডিওতে স্বাগতম');
  });

  test('T3-2: Text Editing, Timeline Adjustment, and Export', async ({ page }) => {
    // 1. Edit subtitle text to include Bengali Unicode
    const textarea = page.locator('textarea').first();
    await textarea.fill('বাংলা এডিটিং টেস্ট');

    // 2. Drag right handle to expand duration (resize segment 1)
    const rightHandle = page.locator('.cursor-ew-resize').nth(1);
    const box = await rightHandle.boundingBox();
    expect(box).not.toBeNull();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + 100, box.y + box.height / 2, { steps: 5 });
    await page.mouse.up();

    // 3. Export SRT
    const downloadPromise = page.waitForEvent('download');
    await page.locator('button:has-text("Export SRT")').click();
    const download = await downloadPromise;
    const downloadPath = path.join('assets', download.suggestedFilename());
    await download.saveAs(downloadPath);

    // 4. Verify exported content
    const content = fs.readFileSync(downloadPath, 'utf-8');
    expect(content).toContain('বাংলা এডিটিং টেস্ট');
    // Verify start time is 00:00:00,000
    expect(content).toContain('00:00:00,000');
    fs.unlinkSync(downloadPath);
  });

  test('T3-3: Timeline Drag, Split, and Reorder', async ({ page }) => {
    // 1. Drag timeline block 2 past block 3
    const block2 = page.locator('.cursor-grab').nth(1);
    const box = await block2.boundingBox();
    expect(box).not.toBeNull();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + 200, box.y + box.height / 2, { steps: 5 });
    await page.mouse.up();

    // 2. Split block 1
    await page.locator('button[title="Split at midpoint"]').first().click();

    // 3. Verify timeline and editor remain in sync
    const textareaCount = await page.locator('textarea').count();
    expect(textareaCount).toBe(4);
  });

  test('T3-4: Presets, Custom Styling, and Active Highlight Render', async ({ page }) => {
    await page.click('button:has-text("Design")');
    // Select styling presets
    const presetBtn = page.locator('button:has-text("Hormozi")');
    // Preset will fail to load if missing, which is expected
    await presetBtn.click();

    // Change highlight color to Cyan
    await page.locator('button[title="Cyan"]').click();

    // Verify overlay text styling changes on live preview
    const preview = page.locator('span:has-text("আমি বাংলায় গান গাই")');
    const styleAttr = await preview.getAttribute('style');
    expect(styleAttr).toContain('color: rgb(255, 255, 255)'); // white text or whatever preset sets
  });

  test('T3-5: Merge, Split, and JSON Backup Loop', async ({ page }) => {
    // 1. Split segment 1
    await page.locator('button[title="Split at midpoint"]').first().click();

    // 2. Merge segment 2 and 3
    await page.locator('button[title="Merge with next"]').nth(1).click();

    // 3. Save Project
    const downloadPromise = page.waitForEvent('download');
    await page.locator('button:has-text("Save Project")').click();
    const download = await downloadPromise;
    const downloadPath = path.join('assets', download.suggestedFilename());
    await download.saveAs(downloadPath);

    // 4. Reload page
    await page.reload();

    // 5. Import the saved JSON project file
    const fileInput = page.locator('input[type="file"][accept*=".srt"]').first();
    await fileInput.setInputFiles(downloadPath);

    // 6. Assert restored state
    const textareaCount = await page.locator('textarea').count();
    expect(textareaCount).toBe(3); // restored correctly
    fs.unlinkSync(downloadPath);
  });

  test('T3-6: Key Setup & Transcription Access Control', async ({ page }) => {
    // 1. Load page without key, upload media
    const fileInput = page.locator('input[type="file"][accept*="video"]');
    await fileInput.setInputFiles('assets/silent.wav');

    // 2. Verify warning displays and button disabled
    await expect(page.locator('text=⚠ Set Sarvam AI API key above to enable transcription')).toBeVisible();
    const transcribeBtn = page.locator('button:has-text("Auto-Transcribe")');
    const isDisabled = await transcribeBtn.getAttribute('disabled');
    expect(isDisabled).not.toBeNull();

    // 3. Save key and verify enabled
    await page.locator('input[type="password"]').fill('test-key-9999');
    await page.locator('button:has-text("Save")').click();
    const isNowDisabled = await transcribeBtn.getAttribute('disabled');
    expect(isNowDisabled).toBeNull();
  });
});
