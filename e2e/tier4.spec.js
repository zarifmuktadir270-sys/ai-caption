import { test, expect } from '@playwright/test';
import path from 'path';
import fs from 'fs';

test.describe('Tier 4: Real-World Application Scenarios (User Journeys)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:5173');
  });

  test('Scenario 1: Creator Auto-transcription & Subtitle Styling Journey', async ({ page }) => {
    // 1. Enter Sarvam AI API Key
    await page.locator('input[type="password"]').fill('test-key-9999');
    await page.locator('button:has-text("Save")').click();

    // 2. Mock STT Endpoint for saaras:v3 parallel lists structure
    await page.route('https://api.sarvam.ai/speech-to-text', async (route) => {
      const requestHeaders = route.request().headers();
      expect(requestHeaders['api-subscription-key']).toBe('test-key-9999');

      const mockResponse = {
        model: "saaras:v3",
        timestamps: {
          start_time_seconds: [0.0, 1.5, 3.0],
          end_time_seconds: [1.4, 2.9, 4.5],
          words: ["সবাইকে", "আজকের", "স্বাগতম"]
        }
      };

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockResponse)
      });
    });

    // 3. Upload video
    const fileInput = page.locator('input[type="file"][accept*="video"]');
    await fileInput.setInputFiles('assets/silent.wav');

    // 4. Select Bangla language
    await page.selectOption('select', 'bn-IN');

    // 5. Select Bangla script mode (Gap: missing dropdown, should fail here if dropdown not present)
    const modeDropdown = page.locator('select#transcribe-mode');
    await modeDropdown.selectOption('transcribe');

    // 6. Click Auto-Transcribe
    await page.click('button:has-text("Auto-Transcribe")');

    // 7. Wait for completion and assert segments list is populated
    await expect(page.locator('button:has-text("Done!")')).toBeVisible({ timeout: 10000 });
    const countBadge = page.locator('span:has-text("3")'); // expecting 3 words parsed
    await expect(countBadge).toBeVisible();

    // 8. Open Design tab and apply style properties
    await page.click('button:has-text("Design")');
    await page.selectOption('select', 'Mitra One');
    await page.locator('input[type="range"]').first().fill('32');
    await page.locator('button[title="Yellow"]').click();
    await page.locator('button:has-text("dark")').click();
    await page.locator('button:has-text("glow")').click();

    // 9. Play video to preview
    await page.click('button:has-text("Editor")');
    const playBtn = page.locator('button:has(svg.lucide-play), button:has(svg.lucide-pause)').first();
    await playBtn.click();
    await page.waitForTimeout(500);

    // 10. Export SRT
    const downloadPromise = page.waitForEvent('download');
    await page.locator('button:has-text("Export SRT")').click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('captions.srt');
  });

  test('Scenario 2: Transliterated "Banglish" Review and Correction Flow', async ({ page }) => {
    // 1. Enter Sarvam AI API Key
    await page.locator('input[type="password"]').fill('test-key-9999');
    await page.locator('button:has-text("Save")').click();

    // 2. Upload video
    const fileInput = page.locator('input[type="file"][accept*="video"]');
    await fileInput.setInputFiles('assets/silent.wav');

    // 3. Select Banglish mode and transcribe
    // Gap: mode select missing, expects translit mode
    const modeDropdown = page.locator('select#transcribe-mode');
    await modeDropdown.selectOption('translit');

    await page.route('https://api.sarvam.ai/speech-to-text', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          transcript: "ami bhalo achi",
          chunks: [
            { text: "ami", timestamp: [0.0, 0.5] },
            { text: "bhalo", timestamp: [0.5, 1.0] },
            { text: "achi", timestamp: [1.0, 1.5] }
          ]
        })
      });
    });

    await page.click('button:has-text("Auto-Transcribe")');
    await expect(page.locator('button:has-text("Done!")')).toBeVisible({ timeout: 10000 });

    // 4. Correct text inline
    const textarea = page.locator('textarea').first();
    await textarea.fill('ami bhalo achhi');

    // 5. Drag the block 200ms to the right
    const block = page.locator('.cursor-grab').first();
    const box = await block.boundingBox();
    expect(box).not.toBeNull();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 50, box.y + box.height / 2, { steps: 5 });
    await page.mouse.up();

    // 6. Export VTT
    const downloadPromise = page.waitForEvent('download');
    await page.locator('button:has-text("Export VTT")').click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('captions.vtt');
  });

  test('Scenario 3: Manual Project Restoration and Recovery Loop', async ({ page }) => {
    // 1. Upload audio track (silent.wav) without API key
    const fileInput = page.locator('input[type="file"][accept*="video"]');
    await fileInput.setInputFiles('assets/silent.wav');

    // 2. Add three blank segments manually
    const addBtn = page.locator('button:has-text("Add")');
    await addBtn.click();
    await addBtn.click();
    await addBtn.click();

    // 3. Edit text and timestamps via inputs
    await page.locator('textarea').first().fill('Segment A');
    await page.locator('span:has-text("#1")').first().click();
    const startBtn = page.locator('div:has-text("Start") > button').first();
    await startBtn.click();
    const startInput = page.locator('div:has-text("Start") > input').first();
    await startInput.fill('00:00.500');
    await startInput.press('Enter');

    // 4. Change styling parameters
    await page.click('button:has-text("Design")');
    await page.selectOption('select', 'Outfit');
    await page.locator('input[type="range"]').first().fill('28');
    await page.locator('button[title="Cyan"]').click();
    await page.locator('button:has-text("block")').click();

    // 5. Save Project
    const downloadPromise = page.waitForEvent('download');
    await page.locator('button:has-text("Save Project")').click();
    const download = await downloadPromise;
    const downloadPath = path.join('assets', download.suggestedFilename());
    await download.saveAs(downloadPath);

    // 6. Reset workspace by removing media
    await page.click('button[title="Remove video"]').click();
    await expect(page.locator('text=Drop video / audio here')).toBeVisible();

    // 7. Re-import saved JSON project
    const importInput = page.locator('input[type="file"][accept*=".srt"]').first();
    await importInput.setInputFiles(downloadPath);

    // 8. Assert restored media layout and styling
    await expect(page.locator('.overflow-x-auto')).toBeVisible();
    await page.click('button:has-text("Design")');
    await expect(page.locator('span.text-accent.w-8').first()).toHaveText('28');

    fs.unlinkSync(downloadPath);
  });
});
