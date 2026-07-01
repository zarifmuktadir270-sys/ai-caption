import { test, expect } from '@playwright/test';
import path from 'path';
import fs from 'fs';

test.describe('Tier 1: Feature Coverage', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log(`[PAGE CONSOLE] ${msg.text()}`));
    // Navigate to the local application
    await page.goto('http://localhost:5173');
  });

  // F1: Media Upload (5 Cases)
  test.describe('F1: Media Upload', () => {
    test('T1-F1.1: Video Upload', async ({ page }) => {
      const fileInput = page.locator('input[type="file"][accept*="video"]');
      await fileInput.setInputFiles('assets/silent.wav');
      await expect(page.locator('text=Drop video / audio here')).toBeHidden();
      await expect(page.locator('video')).toBeVisible();
    });

    test('T1-F1.2: Audio Upload', async ({ page }) => {
      const fileInput = page.locator('input[type="file"][accept*="video"]');
      await fileInput.setInputFiles('assets/silent.wav');
      await expect(page.locator('text=Drop video / audio here')).toBeHidden();
      // Waveform container check
      await expect(page.locator('.overflow-x-auto')).toBeVisible();
    });

    test('T1-F1.3: File Details Rendering', async ({ page }) => {
      const fileInput = page.locator('input[type="file"][accept*="video"]');
      await fileInput.setInputFiles('assets/silent.wav');
      // Gaps: App does not render name. This test is designed to fail to document the gap.
      const banner = page.locator('.media-info-banner');
      await expect(banner).toBeVisible();
      await expect(banner).toContainText('silent.wav');
    });

    test('T1-F1.4: Drag and Drop Support', async ({ page }) => {
      // Simulate drag over and drop
      const dataTransfer = await page.evaluateHandle(() => {
        const dt = new DataTransfer();
        return dt;
      });
      await page.dispatchEvent('label:has-text("Drop video / audio here")', 'drop', { dataTransfer });
      // The drop-zone background shifts opacity and media loads
      await expect(page.locator('text=Drop video / audio here')).toBeHidden();
    });

    test('T1-F1.5: Unsupported Format rejection', async ({ page }) => {
      const fileInput = page.locator('input[type="file"][accept*="video"]');
      // Create empty txt file
      const txtPath = 'assets/invalid.txt';
      fs.writeFileSync(txtPath, 'invalid content');
      await fileInput.setInputFiles(txtPath);
      // Drop-zone remains active and toast appears
      await expect(page.locator('text=Drop video / audio here')).toBeVisible();
      fs.unlinkSync(txtPath);
    });
  });

  // F2: Playback & Timeline Sync (5 Cases)
  test.describe('F2: Playback & Timeline Sync', () => {
    test('T1-F2.1: Basic Playback Toggle', async ({ page }) => {
      // Load media first
      const fileInput = page.locator('input[type="file"][accept*="video"]');
      await fileInput.setInputFiles('assets/silent.wav');

      const playBtn = page.locator('button:has(svg.lucide-play), button:has(svg.lucide-pause)').first();
      await playBtn.click();
      // Assert pause icon appears
      await expect(page.locator('svg.lucide-pause')).toBeVisible();
      await page.waitForTimeout(500);
      await playBtn.click();
      await expect(page.locator('svg.lucide-play')).toBeVisible();
    });

    test('T1-F2.2: Subtitle-Click Seeking', async ({ page }) => {
      // Click jump clock icon on card 3 (start is 7000ms = 7.00s)
      await page.locator('button[title="Jump here"]').nth(2).click();
      const timeDisplay = page.locator('.text-white.text-xs.font-mono');
      // Check current time updates to 00:07
      await expect(timeDisplay).toContainText('00:07');
    });

    test('T1-F2.3: Active Highlight Sync', async ({ page }) => {
      // Seek to 4000ms
      await page.locator('button[title="Jump here"]').nth(1).click();
      const secondCard = page.locator('div.rounded-radius.border').nth(1);
      // Assert it has active highlight styling (e.g. LIVE badge or background accent)
      await expect(secondCard.locator('text=LIVE')).toBeVisible();
    });

    test('T1-F2.4: Subtitle Overlay Display', async ({ page }) => {
      // Seek to first segment
      await page.locator('button[title="Jump here"]').first().click();
      const overlay = page.locator('video + div, .absolute.left-0.right-0.flex.justify-center');
      await expect(overlay).toBeVisible();
      await expect(overlay).toContainText('সবাইকে স্বাগতম');
    });

    test('T1-F2.5: Playhead Ruler Sync', async ({ page }) => {
      // Seek to 7.0s
      await page.locator('button[title="Jump here"]').nth(2).click();
      const playhead = page.locator('.bg-accent.z-20');
      await expect(playhead).toBeVisible();
      const styleAttr = await playhead.getAttribute('style');
      expect(styleAttr).toContain('left:');
    });
  });

  // F3: Subtitle Inline Text Editing (5 Cases)
  test.describe('F3: Subtitle Inline Text Editing', () => {
    test('T1-F3.1: Subtitle Text Change', async ({ page }) => {
      const textarea = page.locator('textarea').first();
      await textarea.fill('Hello World!');
      const overlay = page.locator('video + div, .absolute.left-0.right-0.flex.justify-center');
      // Seek to first segment to check overlay updates
      await page.locator('button[title="Jump here"]').first().click();
      await expect(overlay).toContainText('Hello World!');
    });

    test('T1-F3.2: Bengali Character Input', async ({ page }) => {
      const textarea = page.locator('textarea').first();
      await textarea.fill('আমার সোনার বাংলা');
      await page.locator('button[title="Jump here"]').first().click();
      const overlay = page.locator('video + div, .absolute.left-0.right-0.flex.justify-center');
      await expect(overlay).toContainText('আমার সোনার বাংলা');
    });

    test('T1-F3.3: Hindi Character Input', async ({ page }) => {
      const textarea = page.locator('textarea').first();
      await textarea.fill('नमस्ते भारत');
      await page.locator('button[title="Jump here"]').first().click();
      const overlay = page.locator('video + div, .absolute.left-0.right-0.flex.justify-center');
      await expect(overlay).toContainText('नमस्ते भारत');
    });

    test('T1-F3.4: English Character Input', async ({ page }) => {
      const textarea = page.locator('textarea').first();
      await textarea.fill('Welcome to our channel');
      await page.locator('button[title="Jump here"]').first().click();
      const overlay = page.locator('video + div, .absolute.left-0.right-0.flex.justify-center');
      await expect(overlay).toContainText('Welcome to our channel');
    });

    test('T1-F3.5: Empty Text Node', async ({ page }) => {
      const textarea = page.locator('textarea').first();
      await textarea.fill('');
      await page.locator('button[title="Jump here"]').first().click();
      const overlay = page.locator('video + div, .absolute.left-0.right-0.flex.justify-center');
      await expect(overlay).toBeHidden();
    });
  });

  // F4: Subtitle Timing Adjustment (5 Cases)
  test.describe('F4: Subtitle Timing Adjustment', () => {
    test('T1-F4.1: Start Time Input', async ({ page }) => {
      // Click first card to select/expand it
      await page.locator('span:has-text("#1")').first().click();
      // Locate Start time button and edit it
      const startBtn = page.locator('div:has-text("Start") > button').first();
      await startBtn.click();
      const input = page.locator('div:has-text("Start") > input').first();
      await input.fill('00:01.000');
      await input.press('Enter');
      await expect(startBtn).toHaveText('00:01.000');
    });

    test('T1-F4.2: End Time Input', async ({ page }) => {
      await page.locator('span:has-text("#1")').first().click();
      const endBtn = page.locator('div:has-text("End") > button').first();
      await endBtn.click();
      const input = page.locator('div:has-text("End") > input').first();
      await input.fill('00:05.200');
      await input.press('Enter');
      await expect(endBtn).toHaveText('00:05.200');
    });

    test('T1-F4.3: Timeline Block Move', async ({ page }) => {
      // Drag a block on timeline
      const block = page.locator('.cursor-grab').first();
      const boundingBox = await block.boundingBox();
      console.log('--- TEST LOG boundingBox:', boundingBox);
      expect(boundingBox).not.toBeNull();

      await page.mouse.move(boundingBox.x + boundingBox.width / 2, boundingBox.y + boundingBox.height / 2);
      await page.mouse.down();
      await page.mouse.move(boundingBox.x + boundingBox.width / 2 + 50, boundingBox.y + boundingBox.height / 2, { steps: 5 });
      await page.mouse.up();

      // Check that start time input updated
      await page.locator('span:has-text("#1")').first().click();
      const startBtn = page.locator('div:has-text("Start") > button').first();
      await expect(startBtn).not.toHaveText('00:00.000');
    });

    test('T1-F4.4: Left Handle Resize', async ({ page }) => {
      const leftHandle = page.locator('.cursor-ew-resize').first();
      const boundingBox = await leftHandle.boundingBox();
      expect(boundingBox).not.toBeNull();

      await page.mouse.move(boundingBox.x + boundingBox.width / 2, boundingBox.y + boundingBox.height / 2);
      await page.mouse.down();
      await page.mouse.move(boundingBox.x + boundingBox.width / 2 + 20, boundingBox.y + boundingBox.height / 2, { steps: 5 });
      await page.mouse.up();

      await page.locator('span:has-text("#1")').first().click();
      const startBtn = page.locator('div:has-text("Start") > button').first();
      await expect(startBtn).not.toHaveText('00:00.000');
    });

    test('T1-F4.5: Right Handle Resize', async ({ page }) => {
      const rightHandle = page.locator('.cursor-ew-resize').nth(1);
      const boundingBox = await rightHandle.boundingBox();
      expect(boundingBox).not.toBeNull();

      await page.mouse.move(boundingBox.x + boundingBox.width / 2, boundingBox.y + boundingBox.height / 2);
      await page.mouse.down();
      await page.mouse.move(boundingBox.x + boundingBox.width / 2 + 30, boundingBox.y + boundingBox.height / 2, { steps: 5 });
      await page.mouse.up();

      await page.locator('span:has-text("#1")').first().click();
      const endBtn = page.locator('div:has-text("End") > button').first();
      await expect(endBtn).not.toHaveText('00:03.200');
    });
  });

  // F5: Subtitle Split (5 Cases)
  test.describe('F5: Subtitle Split', () => {
    test('T1-F5.1: Segment Split Trigger', async ({ page }) => {
      const beforeCount = await page.locator('textarea').count();
      await page.locator('button[title="Split at midpoint"]').first().click();
      const afterCount = await page.locator('textarea').count();
      expect(afterCount).toBe(beforeCount + 1);
    });

    test('T1-F5.2: Midpoint Time Distribution', async ({ page }) => {
      await page.locator('button[title="Split at midpoint"]').first().click();
      await page.locator('span:has-text("#1")').first().click();
      const end1 = await page.locator('div:has-text("End") > button').first().textContent();
      await page.locator('span:has-text("#2")').first().click();
      const start2 = await page.locator('div:has-text("Start") > button').first().textContent();
      expect(end1).toBe(start2); // split at midpoint
    });

    test('T1-F5.3: Text Split Distribution', async ({ page }) => {
      // Original segment 1 text: "সবাইকে স্বাগতম আমাদের আজকের ভিডিওতে।" (5 words)
      await page.locator('button[title="Split at midpoint"]').first().click();
      const text1 = await page.locator('textarea').nth(0).inputValue();
      const text2 = await page.locator('textarea').nth(1).inputValue();
      expect(text1).toBe('সবাইকে স্বাগতম আমাদের');
      expect(text2).toBe('আজকের ভিডিওতে।');
    });

    test('T1-F5.4: Timeline Re-rendering', async ({ page }) => {
      const beforeBlocks = await page.locator('.cursor-grab').count();
      await page.locator('button[title="Split at midpoint"]').first().click();
      const afterBlocks = await page.locator('.cursor-grab').count();
      expect(afterBlocks).toBe(beforeBlocks + 1);
    });

    test('T1-F5.5: Mid-word split selection', async ({ page }) => {
      const textarea = page.locator('textarea').first();
      await textarea.fill('Hello');
      await page.locator('button[title="Split at midpoint"]').first().click();
      const text1 = await page.locator('textarea').nth(0).inputValue();
      const text2 = await page.locator('textarea').nth(1).inputValue();
      expect(text1).toBe('Hello');
      expect(text2).toBe('');
    });
  });

  // F6: Subtitle Merge (5 Cases)
  test.describe('F6: Subtitle Merge', () => {
    test('T1-F6.1: Consecutive Merge', async ({ page }) => {
      const beforeCount = await page.locator('textarea').count();
      await page.locator('button[title="Merge with next"]').first().click();
      const afterCount = await page.locator('textarea').count();
      expect(afterCount).toBe(beforeCount - 1);
    });

    test('T1-F6.2: Text Concatenation', async ({ page }) => {
      const expectedText = "সবাইকে স্বাগতম আমাদের আজকের ভিডিওতে। আজকে আমরা দেখবো কিভাবে সহজে AI দিয়ে সাবটাইটেল তৈরি করা যায়।";
      await page.locator('button[title="Merge with next"]').first().click();
      const mergedText = await page.locator('textarea').first().inputValue();
      expect(mergedText.trim()).toBe(expectedText);
    });

    test('T1-F6.3: Boundary Time Merge', async ({ page }) => {
      await page.locator('span:has-text("#2")').first().click();
      const origEndVal = await page.locator('div:has-text("End") > button').first().textContent();

      await page.locator('button[title="Merge with next"]').first().click();
      await page.locator('span:has-text("#1")').first().click();
      const mergedEndVal = await page.locator('div:has-text("End") > button').first().textContent();
      expect(mergedEndVal).toBe(origEndVal);
    });

    test('T1-F6.4: Segment Count decrement', async ({ page }) => {
      const badgeBefore = await page.locator('span:has-text("3")').first().textContent();
      expect(badgeBefore).toBe('3');
      await page.locator('button[title="Merge with next"]').first().click();
      const badgeAfter = await page.locator('span:has-text("2")').first().textContent();
      expect(badgeAfter).toBe('2');
    });

    test('T1-F6.5: Last Block Limitation', async ({ page }) => {
      const lastMergeBtn = page.locator('div.rounded-radius.border').last().locator('button[title="Merge with next"]');
      await expect(lastMergeBtn).toBeHidden();
    });
  });

  // F7: Sarvam AI API Configuration (5 Cases)
  test.describe('F7: Sarvam AI API Configuration', () => {
    test('T1-F7.1: API Key Input', async ({ page }) => {
      const input = page.locator('input[type="password"]');
      await input.fill('test-key-9999');
      const saveBtn = page.locator('button:has-text("Save")');
      await saveBtn.click();
      await expect(page.locator('text=Sarvam AI API Key Configured')).toBeVisible();
    });

    test('T1-F7.2: LocalStorage Saving', async ({ page }) => {
      await page.locator('input[type="password"]').fill('test-key-9999');
      await page.locator('button:has-text("Save")').click();
      const storedKey = await page.evaluate(() => localStorage.getItem('sarvam_api_key'));
      expect(storedKey).toBe('test-key-9999');
    });

    test('T1-F7.3: LocalStorage Load', async ({ page }) => {
      await page.evaluate(() => localStorage.setItem('sarvam_api_key', 'persisted-key'));
      await page.reload();
      await expect(page.locator('text=Sarvam AI API Key Configured')).toBeVisible();
    });

    test('T1-F7.4: API Key Clear', async ({ page }) => {
      await page.locator('input[type="password"]').fill('test-key-9999');
      await page.locator('button:has-text("Save")').click();
      await page.locator('button:has-text("Clear")').click();
      const storedKey = await page.evaluate(() => localStorage.getItem('sarvam_api_key'));
      expect(storedKey).toBeNull();
      await expect(page.locator('input[type="password"]')).toHaveValue('');
    });

    test('T1-F7.5: Warning Badge display', async ({ page }) => {
      // Clear key
      await page.evaluate(() => localStorage.removeItem('sarvam_api_key'));
      await page.reload();
      // Load video to show transcribe panel
      const fileInput = page.locator('input[type="file"][accept*="video"]');
      await fileInput.setInputFiles('assets/silent.wav');
      await expect(page.locator('text=⚠ Set Sarvam AI API key above to enable transcription')).toBeVisible();
    });
  });

  // F8: Auto-Transcription & Language Selection (5 Cases)
  test.describe('F8: Auto-Transcription & Language Selection', () => {
    test.beforeEach(async ({ page }) => {
      await page.locator('input[type="password"]').fill('test-key-9999');
      await page.locator('button:has-text("Save")').click();
      const fileInput = page.locator('input[type="file"][accept*="video"]');
      await fileInput.setInputFiles('assets/silent.wav');
    });

    test('T1-F8.1: Mode Dropdown Existence', async ({ page }) => {
      // Mode dropdown is a requirement gap, check if exists
      const modeDropdown = page.locator('select#transcribe-mode');
      await expect(modeDropdown).toBeVisible();
    });

    test('T1-F8.2: Bangla mode parameters', async ({ page }) => {
      await page.route('https://api.sarvam.ai/speech-to-text', async (route) => {
        const postData = route.request().postData();
        expect(postData).toContain('language_code=bn-IN');
        expect(postData).toContain('model=saaras:v3'); // Gap: currently hardcoded to saarika:v2
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ chunks: [] }) });
      });
      await page.click('button:has-text("Auto-Transcribe")');
    });

    test('T1-F8.3: English translation parameters', async ({ page }) => {
      await page.selectOption('select', 'en-IN');
      await page.route('https://api.sarvam.ai/speech-to-text', async (route) => {
        const postData = route.request().postData();
        expect(postData).toContain('language_code=en-IN');
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ chunks: [] }) });
      });
      await page.click('button:has-text("Auto-Transcribe")');
    });

    test('T1-F8.4: Banglish transliteration parameters', async ({ page }) => {
      // Gap: no translit mode dropdown
      await page.route('https://api.sarvam.ai/speech-to-text', async (route) => {
        const postData = route.request().postData();
        expect(postData).toContain('mode=translit');
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ chunks: [] }) });
      });
      await page.click('button:has-text("Auto-Transcribe")');
    });

    test('T1-F8.5: Progression statuses', async ({ page }) => {
      await page.route('https://api.sarvam.ai/speech-to-text', async (route) => {
        await page.waitForTimeout(500);
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ chunks: [] }) });
      });
      await page.click('button:has-text("Auto-Transcribe")');
      await expect(page.locator('button:has-text("Sending to Sarvam AI...")')).toBeVisible();
    });
  });

  // F9: Rich Styling & Presets (5 Cases)
  test.describe('F9: Rich Styling & Presets', () => {
    test.beforeEach(async ({ page }) => {
      await page.click('button:has-text("Design")');
    });

    test('T1-F9.1: Font Selection', async ({ page }) => {
      await page.selectOption('select', 'Galada');
      const preview = page.locator('span:has-text("আমি বাংলায় গান গাই")');
      const styleAttr = await preview.getAttribute('style');
      expect(styleAttr).toContain('font-family: \'Galada\'');
    });

    test('T1-F9.2: Size Slider', async ({ page }) => {
      const slider = page.locator('input[type="range"]').first();
      await slider.fill('36');
      const sizeVal = page.locator('span.text-accent.w-8').first();
      await expect(sizeVal).toHaveText('36');
    });

    test('T1-F9.3: Color Customization', async ({ page }) => {
      // Red chip is title "Red"
      await page.locator('button[title="Red"]').click();
      const preview = page.locator('span:has-text("আমি বাংলায় গান গাই")');
      const styleAttr = await preview.getAttribute('style');
      expect(styleAttr).toContain('color: rgb(255, 68, 68)');
    });

    test('T1-F9.4: Text Effects', async ({ page }) => {
      await page.locator('button:has-text("glow")').click();
      const preview = page.locator('span:has-text("আমি বাংলায় গান গাই")');
      const styleAttr = await preview.getAttribute('style');
      expect(styleAttr).toContain('text-shadow: 0 0 12px');
    });

    test('T1-F9.5: Alignment Slider', async ({ page }) => {
      const slider = page.locator('input[type="range"]').last();
      await slider.fill('10');
      const verticalVal = page.locator('span.text-accent.font-mono').last();
      await expect(verticalVal).toHaveText('10%');
    });
  });

  // F10: Word-by-Word Highlight Animation (5 Cases)
  test.describe('F10: Word-by-Word Highlight Animation', () => {
    test.beforeEach(async ({ page }) => {
      const fileInput = page.locator('input[type="file"][accept*="video"]');
      await fileInput.setInputFiles('assets/silent.wav');
    });

    test('T1-F10.1: Highlight Class Activation', async ({ page }) => {
      // First card has start 0, end 3200ms
      await page.locator('button[title="Jump here"]').first().click();
      // Start playback to activate highlights
      const playBtn = page.locator('button:has(svg.lucide-play), button:has(svg.lucide-pause)').first();
      await playBtn.click();
      await page.waitForTimeout(500);
      const span = page.locator('.absolute.left-0.right-0.flex.justify-center span span').first();
      await expect(span).toBeVisible();
    });

    test('T1-F10.2: Word shadow outline', async ({ page }) => {
      await page.click('button:has-text("Design")');
      await page.locator('button:has-text("word")').click();
      await page.click('button:has-text("Editor")');

      await page.locator('button[title="Jump here"]').first().click();
      const playBtn = page.locator('button:has(svg.lucide-play), button:has(svg.lucide-pause)').first();
      await playBtn.click();
      await page.waitForTimeout(300);

      const span = page.locator('.absolute.left-0.right-0.flex.justify-center span span').first();
      const styleAttr = await span.getAttribute('style');
      expect(styleAttr).toContain('text-shadow: 0 0 20px');
    });

    test('T1-F10.3: Opacity modification', async ({ page }) => {
      await page.locator('button[title="Jump here"]').first().click();
      const playBtn = page.locator('button:has(svg.lucide-play), button:has(svg.lucide-pause)').first();
      await playBtn.click();
      await page.waitForTimeout(1000); // Wait for first word to pass
      const spans = page.locator('.absolute.left-0.right-0.flex.justify-center span span');
      const opacity = await spans.first().evaluate(el => el.style.opacity);
      expect(opacity).toBe('0.8');
    });

    test('T1-F10.4: Animation mode Toggle', async ({ page }) => {
      await page.click('button:has-text("Design")');
      await page.locator('button:has-text("none")').click();
      await page.click('button:has-text("Editor")');

      await page.locator('button[title="Jump here"]').first().click();
      const spans = page.locator('.absolute.left-0.right-0.flex.justify-center span span');
      await expect(spans).toBeHidden();
    });

    test('T1-F10.5: Scrubbing highlight update', async ({ page }) => {
      // Seek to 1.5s
      await page.click('button:has-text("Design")');
      await page.locator('button:has-text("word")').click();
      await page.click('button:has-text("Editor")');

      await page.locator('button[title="Jump here"]').first().click();
      const progressTrack = page.locator('.w-full.h-1\.5.bg-white\/20.rounded-full');
      const box = await progressTrack.boundingBox();
      expect(box).not.toBeNull();
      // Click at 50% (approx 500ms into 1s silent audio)
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      const span = page.locator('.absolute.left-0.right-0.flex.justify-center span span').nth(2);
      const styleAttr = await span.getAttribute('style');
      expect(styleAttr).toContain('color: rgb(124, 107, 245)'); // highlight color
    });
  });

  // F11: Project Import/Export & Subtitle Formats (5 Cases)
  test.describe('F11: Project Import/Export', () => {
    test('T1-F11.1: SRT Export', async ({ page }) => {
      const downloadPromise = page.waitForEvent('download');
      await page.locator('button:has-text("Export SRT")').click();
      const download = await downloadPromise;
      expect(download.suggestedFilename()).toBe('captions.srt');
    });

    test('T1-F11.2: VTT Export', async ({ page }) => {
      const downloadPromise = page.waitForEvent('download');
      await page.locator('button:has-text("Export VTT")').click();
      const download = await downloadPromise;
      expect(download.suggestedFilename()).toBe('captions.vtt');
    });

    test('T1-F11.3: JSON Project Save', async ({ page }) => {
      const downloadPromise = page.waitForEvent('download');
      await page.locator('button:has-text("Save Project")').click();
      const download = await downloadPromise;
      expect(download.suggestedFilename()).toBe('project.json');
    });

    test('T1-F11.4: SRT Import parsing', async ({ page }) => {
      const srtContent = `1\n00:00:01,000 --> 00:00:03,000\nHello Import\n\n2\n00:00:04,000 --> 00:00:06,000\nWorld Import`;
      const srtPath = 'assets/test_import.srt';
      fs.writeFileSync(srtPath, srtContent);

      const fileInput = page.locator('input[type="file"][accept*=".srt"]').first();
      await fileInput.setInputFiles(srtPath);
      await expect(page.locator('textarea').first()).toHaveValue('Hello Import');
      await expect(page.locator('textarea').nth(1)).toHaveValue('World Import');

      fs.unlinkSync(srtPath);
    });

    test('T1-F11.5: JSON Project Load', async ({ page }) => {
      const jsonContent = JSON.stringify({
        captions: [
          { id: 'import-1', start: 500, end: 1500, text: 'JSON Caption' }
        ],
        style: {
          fontFamily: 'Outfit',
          fontSize: 40,
          color: '#FFFFFF'
        }
      });
      const jsonPath = 'assets/test_import.json';
      fs.writeFileSync(jsonPath, jsonContent);

      const fileInput = page.locator('input[type="file"][accept*=".srt"]').first();
      await fileInput.setInputFiles(jsonPath);

      await expect(page.locator('textarea').first()).toHaveValue('JSON Caption');
      await page.click('button:has-text("Design")');
      const sizeVal = page.locator('span.text-accent.w-8').first();
      await expect(sizeVal).toHaveText('40');

      fs.unlinkSync(jsonPath);
    });
  });
});
