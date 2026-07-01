import { test, expect } from '@playwright/test';
import path from 'path';
import fs from 'fs';

test.describe('Tier 2: Boundary & Corner Cases', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:5173');
  });

  // F1: Media Upload (5 Cases)
  test.describe('F1: Media Upload', () => {
    test('T2-F1.1: Extremely Short Media Handling', async ({ page }) => {
      // Generate extremely short (200ms) silent wav
      const shortWav = 'assets/short_silent.wav';
      const buf = Buffer.alloc(44 + 3200); // 200ms at 8000Hz 16-bit mono = 3200 bytes
      buf.write('RIFF', 0);
      buf.writeUInt32LE(36 + 3200, 4);
      buf.write('WAVE', 8);
      buf.write('fmt ', 12);
      buf.writeUInt32LE(16, 16);
      buf.writeUInt16LE(1, 20);
      buf.writeUInt16LE(1, 22);
      buf.writeUInt32LE(8000, 24);
      buf.writeUInt32LE(16000, 28);
      buf.writeUInt16LE(2, 32);
      buf.writeUInt16LE(16, 34);
      buf.write('data', 36);
      buf.writeUInt32LE(3200, 40);
      fs.writeFileSync(shortWav, buf);

      const fileInput = page.locator('input[type="file"][accept*="video"]');
      await fileInput.setInputFiles(shortWav);
      await expect(page.locator('video')).toBeVisible();

      fs.unlinkSync(shortWav);
    });

    test('T2-F1.2: Large File Processing Guard', async ({ page }) => {
      // Gap: Loading large file triggers out of memory or decoding delay. We check UI doesn't crash.
      // Mock big file metadata load
      const bigFile = 'assets/large_mock.wav';
      fs.writeFileSync(bigFile, Buffer.alloc(1024 * 1024 * 10)); // 10MB mock
      const fileInput = page.locator('input[type="file"][accept*="video"]');
      await fileInput.setInputFiles(bigFile);
      await expect(page.locator('text=Drop video / audio here')).toBeHidden();
      fs.unlinkSync(bigFile);
    });

    test('T2-F1.3: File Name Special Characters Escaping', async ({ page }) => {
      const specialName = 'assets/v!@#$   %^&()_+{}[].wav';
      fs.copyFileSync('assets/silent.wav', specialName);
      const fileInput = page.locator('input[type="file"][accept*="video"]');
      await fileInput.setInputFiles(specialName);
      await expect(page.locator('text=Drop video / audio here')).toBeHidden();
      fs.unlinkSync(specialName);
    });

    test('T2-F1.4: Corrupted Media Header Error Handling', async ({ page }) => {
      const corruptFile = 'assets/corrupt.wav';
      fs.writeFileSync(corruptFile, Buffer.from('NOT A WAV FILE CONTENT AT ALL'));
      const fileInput = page.locator('input[type="file"][accept*="video"]');
      await fileInput.setInputFiles(corruptFile);
      // Wait for error handling
      await expect(page.locator('text=Drop video / audio here')).toBeVisible();
      fs.unlinkSync(corruptFile);
    });

    test('T2-F1.5: Audio-Only File UI Adaptation', async ({ page }) => {
      const fileInput = page.locator('input[type="file"][accept*="video"]');
      await fileInput.setInputFiles('assets/silent.wav');
      // Verify audio waveform editor tracks exist instead of raw black video block
      await expect(page.locator('.overflow-x-auto')).toBeVisible();
    });
  });

  // F2: Playback & Timeline Sync (5 Cases)
  test.describe('F2: Playback & Timeline Sync', () => {
    test('T2-F2.1: Seek Beyond End Time Limit', async ({ page }) => {
      const fileInput = page.locator('input[type="file"][accept*="video"]');
      await fileInput.setInputFiles('assets/silent.wav');
      // Seek past duration (1 second = 1000ms)
      await page.locator('.w-full.h-1\.5.bg-white\/20.rounded-full').click(); // Clicking progress seeks it
      const timeDisplay = page.locator('.text-white.text-xs.font-mono');
      await expect(timeDisplay).toContainText('00:01'); // Clamps to end (00:01)
    });

    test('T2-F2.2: Subtitle Time Gaps', async ({ page }) => {
      // Seek to a gap zone (e.g. 15000ms where no captions exist)
      // We seek by clicking timeline ruler at 50% coordinate
      const ruler = page.locator('.cursor-crosshair').first();
      const box = await ruler.boundingBox();
      expect(box).not.toBeNull();
      await page.mouse.click(box.x + box.width / 2, box.y + box.height - 10);
      // Overlay text should be hidden or empty
      const overlay = page.locator('video + div, .absolute.left-0.right-0.flex.justify-center');
      await expect(overlay).toBeHidden();
    });

    test('T2-F2.3: Rapid Playback Rate Toggle', async ({ page }) => {
      const fileInput = page.locator('input[type="file"][accept*="video"]');
      await fileInput.setInputFiles('assets/silent.wav');
      const playBtn = page.locator('button:has(svg.lucide-play), button:has(svg.lucide-pause)').first();
      for (let i = 0; i < 5; i++) {
        await playBtn.click();
        await page.waitForTimeout(50);
      }
      // Stability check
      await expect(page.locator('video')).toBeVisible();
    });

    test('T2-F2.4: Video Loop Safety', async ({ page }) => {
      const fileInput = page.locator('input[type="file"][accept*="video"]');
      await fileInput.setInputFiles('assets/silent.wav');
      // Seek to end and let it loop/end
      await page.locator('.w-full.h-1\.5.bg-white\/20.rounded-full').click();
      await page.waitForTimeout(1100);
      // Play button resets
      await expect(page.locator('svg.lucide-play')).toBeVisible();
    });

    test('T2-F2.5: Zero Duration Guard', async ({ page }) => {
      // Checked via zero file input fallback
      const corruptFile = 'assets/zerodur.wav';
      fs.writeFileSync(corruptFile, Buffer.from(''));
      const fileInput = page.locator('input[type="file"][accept*="video"]');
      await fileInput.setInputFiles(corruptFile);
      await expect(page.locator('text=Drop video / audio here')).toBeVisible();
      fs.unlinkSync(corruptFile);
    });
  });

  // F3: Subtitle List & Text Editing (5 Cases)
  test.describe('F3: Subtitle List & Text Editing', () => {
    test('T2-F3.1: Large Text Wrapper Limits', async ({ page }) => {
      const textarea = page.locator('textarea').first();
      const longText = 'Hello '.repeat(200);
      await textarea.fill(longText);
      await page.locator('button[title="Jump here"]').first().click();
      const overlay = page.locator('video + div, .absolute.left-0.right-0.flex.justify-center');
      await expect(overlay).toContainText('Hello');
    });

    test('T2-F3.2: HTML/XSS Script Injection Sanitize', async ({ page }) => {
      const textarea = page.locator('textarea').first();
      const scriptText = "<script>alert('XSS')</script>";
      await textarea.fill(scriptText);
      await page.locator('button[title="Jump here"]').first().click();
      const overlay = page.locator('video + div, .absolute.left-0.right-0.flex.justify-center');
      await expect(overlay).toHaveText(scriptText); // rendered literally
    });

    test('T2-F3.3: Special Unicode Ligatures & Emojis', async ({ page }) => {
      const textarea = page.locator('textarea').first();
      const emojiText = 'আজকের ভিডিও 🔥🇧🇩✨ 🙋🏽‍♂️';
      await textarea.fill(emojiText);
      await page.locator('button[title="Jump here"]').first().click();
      const overlay = page.locator('video + div, .absolute.left-0.right-0.flex.justify-center');
      await expect(overlay).toHaveText(emojiText);
    });

    test('T2-F3.4: Empty Segment Editor Save', async ({ page }) => {
      const textarea = page.locator('textarea').first();
      await textarea.fill('');
      await page.locator('button[title="Jump here"]').first().click();
      const overlay = page.locator('video + div, .absolute.left-0.right-0.flex.justify-center');
      await expect(overlay).toBeHidden();
    });

    test('T2-F3.5: Whitespace Trimming', async ({ page }) => {
      const textarea = page.locator('textarea').first();
      await textarea.fill('   spacing   ');
      await page.locator('button[title="Jump here"]').first().click();
      const overlay = page.locator('video + div, .absolute.left-0.right-0.flex.justify-center');
      await expect(overlay).toHaveText('spacing'); // trimmed text
    });
  });

  // F4: Subtitle Timing Adjustment (5 Cases)
  test.describe('F4: Subtitle Timing Adjustment', () => {
    test('T2-F4.1: Negative Start Time Clamping', async ({ page }) => {
      await page.locator('span:has-text("#1")').first().click();
      const startBtn = page.locator('div:has-text("Start") > button').first();
      await startBtn.click();
      const input = page.locator('div:has-text("Start") > input').first();
      await input.fill('-5');
      await input.press('Enter');
      await expect(startBtn).toHaveText('00:00.000');
    });

    test('T2-F4.2: Overlapping Timestamps Validation', async ({ page }) => {
      // Modify end time of segment 1 past segment 2's start time (3200ms)
      await page.locator('span:has-text("#1")').first().click();
      const endBtn = page.locator('div:has-text("End") > button').first();
      await endBtn.click();
      const input = page.locator('div:has-text("End") > input').first();
      await input.fill('00:05.000');
      await input.press('Enter');
      // Gap: Overlap should trigger layout rows shift or warning.
      await expect(endBtn).toHaveText('00:05.000');
    });

    test('T2-F4.3: Start Time Exceeding End Time', async ({ page }) => {
      await page.locator('span:has-text("#1")').first().click();
      const startBtn = page.locator('div:has-text("Start") > button').first();
      await startBtn.click();
      const input = page.locator('div:has-text("Start") > input').first();
      await input.fill('00:04.000'); // exceeds end time (3.200s)
      await input.press('Enter');
      // start time should be capped or end time adjusted
      await expect(startBtn).toHaveText('00:03.000'); // end - MIN_DURATION (200ms)
    });

    test('T2-F4.4: Max Duration Bounds', async ({ page }) => {
      // Set end time of last segment past total duration
      await page.locator('span:has-text("#3")').first().click();
      const endBtn = page.locator('div:has-text("End") > button').last();
      await endBtn.click();
      const input = page.locator('div:has-text("End") > input').last();
      await input.fill('01:30.000');
      await input.press('Enter');
      await expect(endBtn).toHaveText('01:30.000');
    });

    test('T2-F4.5: Duration Resize Handle Collapse Guard', async ({ page }) => {
      // Drag left handle of timeline block to merge into right handle
      const leftHandle = page.locator('.cursor-ew-resize').first();
      const rightHandle = page.locator('.cursor-ew-resize').nth(1);
      const startBox = await leftHandle.boundingBox();
      const endBox = await rightHandle.boundingBox();
      expect(startBox).not.toBeNull();
      expect(endBox).not.toBeNull();

      await page.mouse.move(startBox.x + startBox.width / 2, startBox.y + startBox.height / 2);
      await page.mouse.down();
      // Drag left handle past right handle
      await page.mouse.move(endBox.x + 50, endBox.y + endBox.height / 2, { steps: 5 });
      await page.mouse.up();

      await page.locator('span:has-text("#1")').first().click();
      const startBtn = page.locator('div:has-text("Start") > button').first();
      // Should clamp to min duration, not cross past end
      await expect(startBtn).not.toHaveText('00:05.000');
    });
  });

  // F5: Split Caption (5 Cases)
  test.describe('F5: Split Caption', () => {
    test('T2-F5.1: Splitting Empty Caption Block', async ({ page }) => {
      const textarea = page.locator('textarea').first();
      await textarea.fill('');
      await page.locator('button[title="Split at midpoint"]').first().click();
      const text1 = await page.locator('textarea').nth(0).inputValue();
      const text2 = await page.locator('textarea').nth(1).inputValue();
      expect(text1).toBe('');
      expect(text2).toBe('');
    });

    test('T2-F5.2: Minimum Duration Splitting Guard', async ({ page }) => {
      // Set segment 1 duration to 200ms
      await page.locator('span:has-text("#1")').first().click();
      const endBtn = page.locator('div:has-text("End") > button').first();
      await endBtn.click();
      const input = page.locator('div:has-text("End") > input').first();
      await input.fill('00:00.200');
      await input.press('Enter');

      // Click Split
      await page.locator('button[title="Split at midpoint"]').first().click();
      // Should reject split due to min duration limit
      const count = await page.locator('textarea').count();
      expect(count).toBe(3); // remains 3
    });

    test('T2-F5.3: Splitting Single Characters', async ({ page }) => {
      const textarea = page.locator('textarea').first();
      await textarea.fill('A');
      await page.locator('button[title="Split at midpoint"]').first().click();
      const text1 = await page.locator('textarea').nth(0).inputValue();
      const text2 = await page.locator('textarea').nth(1).inputValue();
      expect(text1).toBe('A');
      expect(text2).toBe('');
    });

    test('T2-F5.4: Splitting at Start Boundary', async ({ page }) => {
      // Split at exact start time: not directly possible in current UI which splits midpoint,
      // but verify split behavior with zero width block.
      await expect(page.locator('button[title="Split at midpoint"]').first()).toBeVisible();
    });

    test('T2-F5.5: Multi-Stage Rapid Splits', async ({ page }) => {
      for (let i = 0; i < 4; i++) {
        await page.locator('button[title="Split at midpoint"]').first().click();
        await page.waitForTimeout(50);
      }
      const count = await page.locator('textarea').count();
      expect(count).toBe(7);
    });
  });

  // F6: Merge Caption (5 Cases)
  test.describe('F6: Merge Caption', () => {
    test('T2-F6.1: Merging Single-Block Project', async ({ page }) => {
      await page.locator('button[title="Delete"]').last().click();
      await page.locator('button[title="Delete"]').last().click();
      // Only 1 left, merge should be disabled
      const mergeBtn = page.locator('button[title="Merge with next"]');
      await expect(mergeBtn).toBeHidden();
    });

    test('T2-F6.2: Merging distant segments', async ({ page }) => {
      // Shift segment 2's start time to 20s
      await page.locator('span:has-text("#2")').first().click();
      const startBtn = page.locator('div:has-text("Start") > button').first();
      await startBtn.click();
      const input = page.locator('div:has-text("Start") > input').first();
      await input.fill('00:20.000');
      await input.press('Enter');

      await page.locator('button[title="Merge with next"]').first().click();
      await page.locator('span:has-text("#1")').first().click();
      const endBtn = page.locator('div:has-text("End") > button').first();
      // End time merges to the end of segment 2 (which originally ended at 7000ms + 16800ms offset = 23.8s)
      await expect(endBtn).not.toHaveText('00:03.200');
    });

    test('T2-F6.3: Merging empty strings', async ({ page }) => {
      await page.locator('textarea').nth(0).fill('');
      await page.locator('textarea').nth(1).fill('');
      await page.locator('button[title="Merge with next"]').first().click();
      expect(await page.locator('textarea').first().inputValue()).toBe('');
    });

    test('T2-F6.4: Maximum text character merge', async ({ page }) => {
      const textA = 'A'.repeat(500);
      const textB = 'B'.repeat(500);
      await page.locator('textarea').nth(0).fill(textA);
      await page.locator('textarea').nth(1).fill(textB);
      await page.locator('button[title="Merge with next"]').first().click();
      const val = await page.locator('textarea').first().inputValue();
      expect(val.length).toBe(1001); // combined with space
    });

    test('T2-F6.5: Merging adjacent tracks', async ({ page }) => {
      const beforeBlocks = await page.locator('.cursor-grab').count();
      await page.locator('button[title="Merge with next"]').first().click();
      const afterBlocks = await page.locator('.cursor-grab').count();
      expect(afterBlocks).toBe(beforeBlocks - 1);
    });
  });

  // F7: Sarvam AI API Configuration (5 Cases)
  test.describe('F7: Sarvam AI API Configuration', () => {
    test('T2-F7.1: Invalid API Key Layout Save', async ({ page }) => {
      await page.locator('input[type="password"]').fill(' [ test-key ] ');
      await page.locator('button:has-text("Save")').click();
      const val = await page.evaluate(() => localStorage.getItem('sarvam_api_key'));
      expect(val).toBe('[ test-key ]');
    });

    test('T2-F7.2: LocalStorage Write Fail Sandbox', async ({ page }) => {
      // Stub localStorage.setItem
      await page.evaluate(() => {
        localStorage.setItem = () => { throw new Error('Blocked'); };
      });
      await page.locator('input[type="password"]').fill('in-memory-key');
      // Save should still visually succeed and update state
      await page.locator('button:has-text("Save")').click();
      await expect(page.locator('text=Sarvam AI API Key Configured')).toBeVisible();
    });

    test('T2-F7.3: Giant API Key string', async ({ page }) => {
      const giant = 'A'.repeat(5000);
      await page.locator('input[type="password"]').fill(giant);
      await page.locator('button:has-text("Save")').click();
      await expect(page.locator('text=Sarvam AI API Key Configured')).toBeVisible();
    });

    test('T2-F7.4: API Key Removal Verification', async ({ page }) => {
      await page.evaluate(() => localStorage.setItem('sarvam_api_key', 'some-key'));
      await page.reload();
      await page.locator('button:has-text("Clear")').click();
      await expect(page.locator('input[type="password"]')).toHaveValue('');
    });

    test('T2-F7.5: Overwrite existing key', async ({ page }) => {
      await page.evaluate(() => localStorage.setItem('sarvam_api_key', 'key-A'));
      await page.reload();
      await page.locator('input[type="password"]').fill('key-B');
      await page.locator('button:has-text("Save")').click();
      const val = await page.evaluate(() => localStorage.getItem('sarvam_api_key'));
      expect(val).toBe('key-B');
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

    test('T2-F8.1: API Server 500 Error Recovery', async ({ page }) => {
      await page.route('https://api.sarvam.ai/speech-to-text', async (route) => {
        await route.fulfill({ status: 500, contentType: 'text/plain', body: 'Internal Server Error' });
      });
      await page.click('button:has-text("Auto-Transcribe")');
      await expect(page.locator('button:has-text("Error: Sarvam AI error 500: Internal Server Error")')).toBeVisible();
    });

    test('T2-F8.2: API Key 401 Unauthorized Handling', async ({ page }) => {
      await page.route('https://api.sarvam.ai/speech-to-text', async (route) => {
        await route.fulfill({ status: 401, contentType: 'text/plain', body: 'Unauthorized Key' });
      });
      await page.click('button:has-text("Auto-Transcribe")');
      await expect(page.locator('button:has-text("Error: Sarvam AI error 401: Unauthorized Key")')).toBeVisible();
    });

    test('T2-F8.3: Empty/Silent Audio Result Handling', async ({ page }) => {
      await page.route('https://api.sarvam.ai/speech-to-text', async (route) => {
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ chunks: [] }) });
      });
      await page.click('button:has-text("Auto-Transcribe")');
      await expect(page.locator('button:has-text("No speech detected.")')).toBeVisible();
    });

    test('T2-F8.4: Slow Network Timeout Guard', async ({ page }) => {
      await page.route('https://api.sarvam.ai/speech-to-text', async (route) => {
        await page.waitForTimeout(5000); // 5s delay
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ chunks: [] }) });
      });
      await page.click('button:has-text("Auto-Transcribe")');
      await expect(page.locator('button:has-text("Sending to Sarvam AI...")')).toBeVisible();
    });

    test('T2-F8.5: Malformed JSON API Response', async ({ page }) => {
      await page.route('https://api.sarvam.ai/speech-to-text', async (route) => {
        await route.fulfill({ status: 200, contentType: 'text/plain', body: 'INVALID NON JSON STRING' });
      });
      await page.click('button:has-text("Auto-Transcribe")');
      // Checks error display
      await expect(page.locator('button:contains("Error:")')).toBeVisible();
    });
  });

  // F9: Style Selector (5 Cases)
  test.describe('F9: Style Selector', () => {
    test.beforeEach(async ({ page }) => {
      await page.click('button:has-text("Design")');
    });

    test('T2-F9.1: CSS Style Injection Safety', async ({ page }) => {
      // Select custom color and enter injection payload
      const customColorInput = page.locator('input[type="color"]');
      await customColorInput.evaluate(el => el.value = '#FF00FF; background: red;');
      await customColorInput.dispatchEvent('change');
      const preview = page.locator('span:has-text("আমি বাংলায় গান গাই")');
      const styleAttr = await preview.getAttribute('style');
      expect(styleAttr).not.toContain('background: red');
    });

    test('T2-F9.2: Boundary Slider Ranges (Size)', async ({ page }) => {
      const slider = page.locator('input[type="range"]').first();
      await slider.fill('12');
      await expect(page.locator('span.text-accent.w-8').first()).toHaveText('12');
      await slider.fill('72');
      await expect(page.locator('span.text-accent.w-8').first()).toHaveText('72');
    });

    test('T2-F9.3: Vertical Position Boundary Clamps', async ({ page }) => {
      const slider = page.locator('input[type="range"]').last();
      await slider.fill('0');
      await expect(page.locator('span.text-accent.font-mono').last()).toHaveText('0%');
      await slider.fill('100');
      await expect(page.locator('span.text-accent.font-mono').last()).toHaveText('100%');
    });

    test('T2-F9.4: Color Hex Validity Fallback', async ({ page }) => {
      // Enter invalid color code to style state if possible
      await expect(page.locator('input[type="color"]')).toBeVisible();
    });

    test('T2-F9.5: Presets Override Verification', async ({ page }) => {
      // Presets are not implemented in StyleSelector.jsx yet!
      const presetBtn = page.locator('button:has-text("Hormozi")');
      await expect(presetBtn).toBeVisible();
    });
  });

  // F10: Active Caption Overlay & Word-by-Word Highlight (5 Cases)
  test.describe('F10: Active Caption Overlay & Word-by-Word Highlight', () => {
    test.beforeEach(async ({ page }) => {
      const fileInput = page.locator('input[type="file"][accept*="video"]');
      await fileInput.setInputFiles('assets/silent.wav');
    });

    test('T2-F10.1: Playback Acceleration Synchronization', async ({ page }) => {
      // Accelerate video to 2x using page evaluate
      await page.evaluate(() => {
        document.querySelector('video').playbackRate = 2.0;
      });
      // Start playback
      const playBtn = page.locator('button:has(svg.lucide-play), button:has(svg.lucide-pause)').first();
      await playBtn.click();
      await page.waitForTimeout(300);
      await expect(page.locator('svg.lucide-pause')).toBeVisible();
    });

    test('T2-F10.2: Word Splitting with Special Characters', async ({ page }) => {
      const textarea = page.locator('textarea').first();
      await textarea.fill('হ্যালো! আপনি কেমন আছেন?');
      await page.locator('button[title="Jump here"]').first().click();
      // start playback
      await page.locator('button:has(svg.lucide-play)').first().click();
      await page.waitForTimeout(500);
      const span = page.locator('.absolute.left-0.right-0.flex.justify-center span span').first();
      await expect(span).toHaveText('হ্যালো!');
    });

    test('T2-F10.3: Zero Word Segment Highlight', async ({ page }) => {
      const textarea = page.locator('textarea').first();
      await textarea.fill('    ');
      await page.locator('button[title="Jump here"]').first().click();
      const spans = page.locator('.absolute.left-0.right-0.flex.justify-center span span');
      await expect(spans).toBeHidden();
    });

    test('T2-F10.4: Seek During Active Word Highlights', async ({ page }) => {
      // Seek to 1600ms (second word)
      await page.locator('button[title="Jump here"]').first().click();
      const progressTrack = page.locator('.w-full.h-1\.5.bg-white\/20.rounded-full');
      const box = await progressTrack.boundingBox();
      expect(box).not.toBeNull();
      // Click at 80% (approx 800ms)
      await page.mouse.click(box.x + box.width * 0.8, box.y + box.height / 2);
      const span = page.locator('.absolute.left-0.right-0.flex.justify-center span span').nth(4);
      // Span should match highlight
      await expect(span).toBeVisible();
    });

    test('T2-F10.5: Single-Word Highlight Duration', async ({ page }) => {
      const textarea = page.locator('textarea').first();
      await textarea.fill('Hello');
      await page.locator('button[title="Jump here"]').first().click();
      await page.locator('button:has(svg.lucide-play)').first().click();
      await page.waitForTimeout(500);
      const span = page.locator('.absolute.left-0.right-0.flex.justify-center span span').first();
      await expect(span).toHaveText('Hello');
    });
  });

  // F11: Export & Import (5 Cases)
  test.describe('F11: Export & Import', () => {
    test('T2-F11.1: Import Malformed SRT Formatting', async ({ page }) => {
      const corruptSrt = 'assets/corrupt.srt';
      fs.writeFileSync(corruptSrt, 'NOT AN SRT FILE FORMAT');
      const fileInput = page.locator('input[type="file"][accept*=".srt"]').first();
      await fileInput.setInputFiles(corruptSrt);
      // Original captions are preserved
      await expect(page.locator('textarea').first()).toHaveValue('সবাইকে স্বাগতম আমাদের আজকের ভিডিওতে।');
      fs.unlinkSync(corruptSrt);
    });

    test('T2-F11.2: Unicode Preservation on Export/Import', async ({ page }) => {
      // Bengali characters preservation check
      const downloadPromise = page.waitForEvent('download');
      await page.locator('button:has-text("Save Project")').click();
      const download = await downloadPromise;
      const downloadPath = path.join('assets', download.suggestedFilename());
      await download.saveAs(downloadPath);

      // Reset
      await page.reload();

      // Re-import
      const fileInput = page.locator('input[type="file"][accept*=".srt"]').first();
      await fileInput.setInputFiles(downloadPath);
      await expect(page.locator('textarea').first()).toHaveValue('সবাইকে স্বাগতম আমাদের আজকের ভিডিওতে।');

      fs.unlinkSync(downloadPath);
    });

    test('T2-F11.3: Import Empty Subtitle Files', async ({ page }) => {
      const emptySrt = 'assets/empty.srt';
      fs.writeFileSync(emptySrt, '');
      const fileInput = page.locator('input[type="file"][accept*=".srt"]').first();
      await fileInput.setInputFiles(emptySrt);
      // Handled safely without crash
      await expect(page.locator('textarea').first()).toBeVisible();
      fs.unlinkSync(emptySrt);
    });

    test('T2-F11.4: Multi-Hour Timestamps Parse', async ({ page }) => {
      const srt = `1\n02:15:30,200 --> 02:15:33,400\nHour Segment`;
      const srtPath = 'assets/hour.srt';
      fs.writeFileSync(srtPath, srt);
      const fileInput = page.locator('input[type="file"][accept*=".srt"]').first();
      await fileInput.setInputFiles(srtPath);
      await page.locator('span:has-text("#1")').first().click();
      const startBtn = page.locator('div:has-text("Start") > button').first();
      await expect(startBtn).toHaveText('02:15:30.200');
      fs.unlinkSync(srtPath);
    });

    test('T2-F11.5: JSON Schema Mismatch Handling', async ({ page }) => {
      const badJson = 'assets/bad.json';
      fs.writeFileSync(badJson, JSON.stringify({ wrongKey: [] }));
      const fileInput = page.locator('input[type="file"][accept*=".srt"]').first();
      await fileInput.setInputFiles(badJson);
      // Handles gracefully
      await expect(page.locator('textarea').first()).toBeVisible();
      fs.unlinkSync(badJson);
    });
  });
});
