# E2E Test Suite Design and Infrastructure Analysis

This report provides a comprehensive analysis of the requirements in `ORIGINAL_REQUEST.md`, evaluates the local execution environment, and proposes a 4-tier E2E test suite design. It outlines the custom test runner configuration needed to run tests locally in `CODE_ONLY` network mode.

---

## 1. Observation

### 1.1 Local Codebase & Structure
The current workspace directory contains:
*   `ORIGINAL_REQUEST.md`: Contains the application description, technical requirements, acceptance criteria, and manual/automated verification plans.
*   `index.html`: A complete, self-contained single-page application (~1708 lines, 82.5 KB) incorporating standard styling, HTML elements, an audio enhancement pipeline (using the Web Audio API offline rendering context), transcription handling logic, style configurations, text highlighting, and SRT/VTT parsing and export capabilities.
*   `test_sarvam.js`: A helper script attempting to extract the Sarvam API key from the HTML layout.
*   `.agents/`: Directory containing agent plans, progress files, and handoffs.

### 1.2 Local Tools & Environment
Using terminal checks via `cmd.exe /c` (necessary because running scripts is disabled in the default PowerShell environment), the following local tools were identified:
*   **Node.js**: v24.18.0 (installed and executable)
*   **npm & npx**: Version 11.16.0
*   **Playwright**: CLI version 1.61.1 is available globally/via cache (`npx playwright --version` returns `Version 1.61.1`).
*   **Jest**: Version 30.4.1 is available via npx cache (`npx jest --version` returns `30.4.1`).
*   **Local Browsers**: 
    *   Google Chrome is installed at `C:\Program Files\Google\Chrome\Application\chrome.exe`.
    *   Microsoft Edge is installed at `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`.
    *   The standard Playwright browser cache folder (`C:\Users\USER\AppData\Local\ms-playwright`) does not exist.
*   **Global npm packages**: None (the global directory `C:\Users\USER\AppData\Roaming\npm` does not exist).

---

## 2. Logic Chain

1.  **Requirement**: The application must run and be tested end-to-end (E2E) in `CODE_ONLY` network mode (without internet access).
2.  **Observation**: The global Playwright browser cache is empty, meaning Playwright cannot run using its default bundled browsers without downloading them, which is blocked in `CODE_ONLY` mode.
3.  **Observation**: Google Chrome and Microsoft Edge are already installed locally in standard system directories.
4.  **Deduction**: We can run E2E Playwright tests 100% offline by configuring Playwright to run with the system's local Google Chrome or Microsoft Edge binaries using the `channel: 'chrome'` or `channel: 'msedge'` launch configuration (or by manually specifying the `executablePath`).
5.  **Requirement**: The application auto-transcribes files by calling the external Sarvam AI API (`https://api.sarvam.ai/speech-to-text`). This requires internet access.
6.  **Deduction**: We can bypass the internet requirement by using Playwright's native network intercepting API (`page.route()`). This allows us to capture the API request, assert on headers (like the API key), and return a mock successful JSON response with transcription and word-level timestamps 100% locally.
7.  **Requirement**: The tests must verify the HTML structures, style changes, waveforms, timeline editing, split/merge features, file uploads, and SRT/VTT parsing.
8.  **Deduction**: Playwright is superior to Jest/JSDOM for these tests because JSDOM does not implement the Web Audio API (needed for the offline audio enhancement pipeline) or layout engine (needed to verify elements and CSS gradients/styling correctly). Playwright in a real browser (Chrome/Edge) will run the audio pipeline and render the timeline UI perfectly.

---

## 3. Caveats

*   **Vite Rebuild**: The current implementation is a single `index.html` file. The original request specifies rebuilding the application using React + Vite. The test design in this report assumes the rebuilt app will run on a local dev server (default: `http://localhost:5173`) and maintain the current DOM selectors and business logic.
*   **Web Audio API in Headless Mode**: Running Web Audio API tests in headless Chrome sometimes requires passing specific browser flags (like `--mute-audio` or `--autoplay-policy=no-user-gesture-required`) to prevent security/media blocks.
*   **Timeline Drag-and-Drop**: Testing timeline block dragging is highly dependent on how the slider/handle elements are implemented in React. Opaque-box testing will simulate dragging using mouse dispatch events or falls back to using the text inputs if dragging is not implemented.

---

## 4. Conclusion & Test Suite Design

The E2E test suite should be built using **Playwright** running against the local **Google Chrome** browser, with **Sarvam AI API calls mocked**.

### 4.1 The 11 Core Features to Test E2E
1.  **F1: Media Upload**: Upload of video and audio files, displaying waveform visualization.
2.  **F2: Playback & Timeline Sync**: active playback, visual subtitles synced with video/audio playhead.
3.  **F3: Subtitle Inline Text Editing**: Editing transcript words/subtitles manually in the list.
4.  **F4: Subtitle Timing Adjustment**: Modifying start/end times via text fields or sliding blocks.
5.  **F5: Subtitle Split**: Splitting a caption block into two separate consecutive segments.
6.  **F6: Subtitle Merge**: Concatenating two consecutive blocks into a single block.
7.  **F7: Sarvam AI API Configuration**: Storing and reading the API key from `localStorage`.
8.  **F8: Auto-Transcription & Language Selection**: Selecting languages (Bangla, Hindi, English, Banglish) and requesting speech-to-text.
9.  **F9: Rich Styling & Presets**: Customizing font, size, color, background, text shadow, and presets.
10. **F10: Word-by-Word Highlight Animation**: TikTok/Reels-style animations highlighting active words.
11. **F11: Project Import/Export**: Exporting/Importing `.srt`, `.vtt`, and JSON project files.

---

### 4.2 Four-Tier Test Case Hierarchy

#### Tier 1: Feature Coverage (55 Cases)
*   **F1: Media Upload**
    *   *T1-F1.1*: Upload a valid `.mp4` video; verify the drop-zone hides, and the video player appears with source set.
    *   *T1-F1.2*: Upload a valid `.mp3` audio; verify it is accepted and triggers the audio waveform container.
    *   *T1-F1.3*: Check that the uploaded file's name and size are displayed in the UI top panel.
    *   *T1-F1.4*: Drag and drop a media file onto the drop-zone; verify it loads correctly.
    *   *T1-F1.5*: Verify that uploading an unsupported format shows a toast error message and keeps the drop-zone active.
*   **F2: Playback & Timeline Sync**
    *   *T1-F2.1*: Start playback; verify that current playback time advances and subtitle overlay displays active captions.
    *   *T1-F2.2*: Click a caption in the list; verify the player seeks to the block's start time and resumes playback.
    *   *T1-F2.3*: Verify that as the video plays, the corresponding list item gets the `.active` class.
    *   *T1-F2.4*: Pause playback; verify that the active subtitle block remains highlighted.
    *   *T1-F2.5*: Mute/unmute playback and verify that caption styling and synchronizations are unaffected.
*   **F3: Subtitle Inline Text Editing**
    *   *T1-F3.1*: Modify a subtitle's text in the editor; verify the overlay text updates immediately.
    *   *T1-F3.2*: Input Bengali characters (বাংলা); verify proper Unicode rendering in the editor and overlay.
    *   *T1-F3.3*: Input Hindi characters (हिंदी); verify rendering.
    *   *T1-F3.4*: Input English characters; verify rendering.
    *   *T1-F3.5*: Clear all text in a subtitle block; verify the overlay remains blank when playing that segment.
*   **F4: Subtitle Timing Adjustment**
    *   *T1-F4.1*: Adjust the start time via input; verify the updated time is reflected in the timeline representation.
    *   *T1-F4.2*: Adjust the end time via input; verify the overlay duration updates accordingly.
    *   *T1-F4.3*: Increase the block duration; verify the caption stays on screen longer during playback.
    *   *T1-F4.4*: Decrease the block duration; verify the caption disappears sooner.
    *   *T1-F4.5*: Verify that modifying timestamps updates the duration badge on the block.
*   **F5: Subtitle Split**
    *   *T1-F5.1*: Click "Split" on a selected subtitle block; verify two separate blocks are created.
    *   *T1-F5.2*: Check that the text is distributed logically between the two new blocks.
    *   *T1-F5.3*: Verify the second block starts immediately after the first block ends.
    *   *T1-F5.4*: Verify that the caption count in the header increases by 1.
    *   *T1-F5.5*: Verify that the new blocks are sequentially editable.
*   **F6: Subtitle Merge**
    *   *T1-F6.1*: Select two consecutive blocks and click "Merge"; verify they combine into one.
    *   *T1-F6.2*: Verify the merged block has the text of both blocks joined by a space.
    *   *T1-F6.3*: Verify the merged block's start time equals the first block's start time.
    *   *T1-F6.4*: Verify the merged block's end time equals the second block's end time.
    *   *T1-F6.5*: Verify that the total caption count in the header decreases by 1.
*   **F7: Sarvam AI API Configuration**
    *   *T1-F7.1*: Enter a key, click Save, and verify the UI shows the "saved" visual state.
    *   *T1-F7.2*: Verify the key is successfully saved to `localStorage` under `captionai_key`.
    *   *T1-F7.3*: Refresh the page; verify the key is read from `localStorage` and populates the input.
    *   *T1-F7.4*: Clear the input, save, and verify it is removed from `localStorage`.
    *   *T1-F7.5*: Verify the "Generate" button shows a warning toast if no key is configured.
*   **F8: Auto-Transcription & Language Selection**
    *   *T1-F8.1*: Select Bangla (bn-IN), trigger generate, and verify the network request uses `language_code: "bn-IN"`.
    *   *T1-F8.2*: Select Hindi (hi-IN) and verify the request uses `language_code: "hi-IN"`.
    *   *T1-F8.3*: Select English (en-IN) and verify the request uses `language_code: "en-IN"`.
    *   *T1-F8.4*: Select Banglish and verify Bengali words translate/transliterate via the dictionary (e.g., "তুমি" -> "tumi").
    *   *T1-F8.5*: Trigger transcription and verify that progress overlay steps (1 to 4) update dynamically.
*   **F9: Rich Styling & Presets**
    *   *T1-F9.1*: Click "Hormozi" preset; verify the text transforms to uppercase and the background turns yellow.
    *   *T1-F9.2*: Adjust font-size slider; verify the overlay text style `font-size` updates in real-time.
    *   *T1-F9.3*: Select a font (e.g., "Galada"); verify the overlay text style `font-family` matches.
    *   *T1-F9.4*: Select a custom text color from the picker; verify the overlay text color changes.
    *   *T1-F9.5*: Toggle background to "Solid Black"; verify the overlay text has a black background color.
*   **F10: Word-by-Word Highlight Animation**
    *   *T1-F10.1*: Verify that during playback, the active word in the overlay has a highlighting style.
    *   *T1-F10.2*: Verify that inactive words in the current caption block have lower opacity/secondary color.
    *   *T1-F10.3*: Check that the highlight transitions from word to word as the playback time reaches each word's start time.
    *   *T1-F10.4*: Seek to the middle of a block; verify that the correct word highlight is immediately active.
    *   *T1-F10.5*: Pause the player; verify the word highlight remains statically on the paused word.
*   **F11: Project Import/Export & Subtitle Formats**
    *   *T1-F11.1*: Export subtitles to SRT; verify a file download is triggered and its content matches the SRT specification.
    *   *T1-F11.2*: Export subtitles to VTT; verify a file download is triggered with `WEBVTT` header.
    *   *T1-F11.3*: Click "Copy All"; verify the concatenated plain text is copied to the clipboard.
    *   *T1-F11.4*: Import a valid `.srt` file; verify the caption list is loaded and timestamps are correct.
    *   *T1-F11.5*: Import a valid `.vtt` file; verify the captions parse and populate the list.

#### Tier 2: Boundary & Corner Cases (55 Cases)
*   **F1: Media Upload**
    *   *T2-F1.1*: Upload an extremely small media file (e.g., 50ms audio clip) and verify the app handles short waveforms.
    *   *T2-F1.2*: Upload a large media file (e.g., 100MB) and verify the audio decoding does not crash the tab.
    *   *T2-F1.3*: Upload a file with multiple spaces and special characters in its name (e.g. `a  b!@#.mp4`) and verify clean rendering.
    *   *T2-F1.4*: Upload a media file that contains corrupted headers and verify the system shows an error toast.
    *   *T2-F1.5*: Upload a video file that does not have an audio track; verify that it uses the video stream or fails gracefully.
*   **F2: Playback & Timeline Sync**
    *   *T2-F2.1*: Seek to a timestamp where no subtitles exist; verify the overlay hides and no list item is active.
    *   *T2-F2.2*: Seek to exact boundary milliseconds (e.g., end time of block 1, start of block 2) and verify smooth transition.
    *   *T2-F2.3*: Rapidly seek back and forth repeatedly; verify that timeline state remains synchronized without crashing.
    *   *T2-F2.4*: Play the media file to the end; verify player stops and highlight remains on the final block.
    *   *T2-F2.5*: Set playback rate to 2.0x; verify that caption synchronizations update twice as fast and remain synced.
*   **F3: Subtitle Inline Text Editing**
    *   *T2-F3.1*: Enter a single block with over 500 characters; verify that text wraps correctly and does not overflow the player box.
    *   *T2-F3.2*: Input HTML/JS code snippets (e.g. `<script>console.log(1)</script>`); verify they are rendered as text (escaped).
    *   *T2-F3.3*: Enter emojis and surrogate pair characters (e.g. 🙋🏽‍♂️); verify they render without layout breaking.
    *   *T2-F3.4*: Edit a caption's text while the video is playing and active on that block; verify the overlay updates live.
    *   *T2-F3.5*: Paste text with multiple carriage returns/newlines; verify that they render as spacing in the overlay.
*   **F4: Subtitle Timing Adjustment**
    *   *T2-F4.1*: Adjust the end time to be earlier than the start time; verify it auto-adjusts or displays a validation toast.
    *   *T2-F4.2*: Drag/input the start time of the first block to a negative value; verify it clamps to `00:00.000`.
    *   *T2-F4.3*: Overlap timestamps (e.g., Block 1 end = 5s, Block 2 start = 4s); verify the UI handles overlapping blocks gracefully.
    *   *T2-F4.4*: Set the start time past the video's total duration; verify it clamps to the media's end time.
    *   *T2-F4.5*: Adjust duration of a block to 0ms; verify it resolves to a minimum duration (e.g., 100ms) or warns the user.
*   **F5: Subtitle Split**
    *   *T2-F5.1*: Attempt to split a block that has no text; verify two empty blocks are created.
    *   *T2-F5.2*: Split a block that has only a single word; verify one block receives the word and the other is empty.
    *   *T2-F5.3*: Split a block with a duration of 100ms; verify it splits into two 50ms blocks or handles the limit.
    *   *T2-F5.4*: Split a block at the exact beginning of its start time (offset 0); verify the time allocation is correct.
    *   *T2-F5.5*: Perform 10 splits in rapid succession on the same block; verify list remains ordered and index handles are intact.
*   **F6: Subtitle Merge**
    *   *T2-F6.1*: Attempt to merge two non-consecutive blocks; verify the action is disabled or prevented.
    *   *T2-F6.2*: Merge blocks separated by a large time gap (e.g., 10s); verify the merged block covers the gap.
    *   *T2-F6.3*: Merge blocks when one is empty; verify text combines without double spacing.
    *   *T2-F6.4*: Attempt to merge when there is only a single block in the project; verify the button is disabled.
    *   *T2-F6.5*: Merge two blocks with a total combined text length exceeding 300 characters; verify text wraps gracefully.
*   **F7: Sarvam AI API Configuration**
    *   *T2-F7.1*: Input a key with leading/trailing spaces; verify the spaces are trimmed upon saving.
    *   *T2-F7.2*: Disable localStorage writing in browser settings; verify the application shows a clean error but stays interactive.
    *   *T2-F7.3*: Input a key of extreme length (e.g., 10 KB of text); verify if it saves or clamps.
    *   *T2-F7.4*: Modify the API key in localStorage manually via page script; verify the configuration UI updates.
    *   *T2-F7.5*: Click Save with an empty string; verify it clears the key and changes the visual state to "unsaved".
*   **F8: Auto-Transcription & Language Selection**
    *   *T2-F8.1*: Mock a 500 error from the Sarvam API; verify the transcription overlay closes and a helpful error toast is shown.
    *   *T2-F8.2*: Mock a 401 Unauthorized response; verify the error directs the user to check their API key.
    *   *T2-F8.3*: Mock a response where no speech is detected; verify it displays "No speech detected" instead of stalling.
    *   *T2-F8.4*: Test transcription with a silent video; verify it doesn't create empty subtitle blocks.
    *   *T2-F8.5*: Mock a slow network response (10s latency); verify the progress bar increases gradually and doesn't time out.
*   **F9: Rich Styling & Presets**
    *   *T2-F9.1*: Select a style preset, modify font size to 72px, then select another preset; verify styles update or reset properly.
    *   *T2-F9.2*: Set font size to the absolute minimum (14px) and maximum (72px); verify no UI overlap occurs.
    *   *T2-F9.3*: Input a custom RGB/HEX code that is invalid (e.g. `#GGGGGG`); verify the default color is fallback.
    *   *T2-F9.4*: Render complex Bengali ligature characters (e.g., "শ্রীমঙ্গলে") across different fonts; check for visual clipping.
    *   *T2-F9.5*: Change style options while audio playing at 2x speed; verify zero audio stutter or playback disruption.
*   **F10: Word-by-Word Highlight Animation**
    *   *T2-F10.1*: Highlight a caption containing words that are hyphenated or contain punctuation; verify highlight splits correctly.
    *   *T2-F10.2*: Play in fast-forward mode (e.g., 2.0x playback rate); verify the highlights remain in sync with the audio.
    *   *T2-F10.3*: Pause the video on the exact millisecond of a word transition; verify no flicker between highlighted words.
    *   *T2-F10.4*: Play a block containing extremely long words; verify highlights match the text layout.
    *   *T2-F10.5*: Run with no timestamps available in the API response; verify it falls back to highlighting the entire line smoothly.
*   **F11: Project Import/Export & Subtitle Formats**
    *   *T2-F11.1*: Import an SRT file containing malformed timestamp formatting; verify the parser handles the error gracefully.
    *   *T2-F11.2*: Save/load a project file containing non-ASCII characters (e.g. Bengali script); verify Unicode preservation.
    *   *T2-F11.3*: Export a project containing 0 subtitle blocks; verify the action is disabled.
    *   *T2-F11.4*: Import an extremely large project (e.g., 1000 blocks); verify the editor lists them smoothly.
    *   *T2-F11.5*: Import a VTT file that lacks indices; verify it is parsed correctly by timestamp matching.

#### Tier 3: Cross-Feature Combinations (Pairwise)
1.  **F1 (Media Upload) + F8 (Auto-Transcription)**: Upload a video in a specific format (e.g., `.wav` audio), choose Banglish, run auto-transcription, and verify that the audio decoding works and the translation/transliteration process converts Bangla words (e.g. "ভালো" -> "bhalo") in the resulting subtitle list.
2.  **F3 (Inline Edit) + F11 (Project Export)**: Edit subtitle block texts to contain emojis, Bengali words, and HTML characters, and then export to SRT/VTT. Verify that the file encoding is strictly UTF-8 and the characters are preserved.
3.  **F4 (Timing Adjustment) + F2 (Timeline Sync)**: Adjust the start/end times of a block so that it overlaps with the next block, start playback, and verify that Playwright asserts correct UI overlay behavior (no crash, handles overlapping times).
4.  **F7 (API Config) + F8 (Auto-Transcription)**: Attempt to transcribe with an invalid saved API key (assert failure/toast), update to a valid mock API key, and re-trigger transcription (assert success) without refreshing the page.
5.  **F9 (Style Editor) + F10 (Highlight Animation)**: Set caption style to the "Hormozi" preset (which overrides color, text transform to uppercase, and sets background to yellow), play the video, and verify the word-by-word animation highlights individual words by shifting styles.
6.  **F5/F6 (Split/Merge) + F11 (Project Save/Load)**: Split a block, merge the next two blocks, and save the editing project as a JSON project file. Clear the editor, then import the JSON file and verify the split and merged subtitles and timestamps match the state before export.

#### Tier 4: Real-World Application Scenarios (E2E User Journeys)
1.  **Scenario 1: End-to-End Creator Captioning Workflow**
    *   User inputs and saves a mock Sarvam AI API key.
    *   User uploads a Bengali video file (MP4).
    *   The app extracts audio, applies audio enhancement (Voice Clear), and queries the Sarvam AI STT API.
    *   Captions are successfully loaded and synced to the timeline.
    *   User styles subtitles using the "Bold" preset, changes text color to Yellow, and scales the size to 40px.
    *   User runs playback to verify synced display.
    *   User exports the final caption file to `.srt` format.
2.  **Scenario 2: The Bangla-to-Banglish Video Editing Process**
    *   User saves their Sarvam API key.
    *   User uploads a video file, changes language selection to "Banglish", and triggers transcription.
    *   The backend responds with Bengali words, which the frontend converts to Banglish using the internal dictionary.
    *   User reviews the timeline and manually fixes three translations.
    *   User exports the subtitles to `.vtt` format and copies the transcript text.
3.  **Scenario 3: The Manual Editing and Recovery Loop**
    *   User uploads an audio file (MP3).
    *   No API key is configured. User manually adds 4 captions.
    *   User manually inputs text and sets start/end timings to match audio narration.
    *   User styles the captions with a solid black background and a soft shadow.
    *   User exports the project as a JSON file.
    *   User clicks "Reset", verifying all states clear.
    *   User imports the JSON project file and verifies the audio track, custom styles, timings, and text blocks restore.

---

## 5. Offline Test Runner Proposal

### 5.1 Playwright Local Integration
To execute E2E tests locally under `CODE_ONLY` network constraints, we will configure Playwright to bypass external downloads and use the locally-available Google Chrome browser.

#### Playwright Configuration (`playwright.config.js`):
```javascript
const { defineConfig, devices } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './e2e',
  timeout: 30000,
  expect: { timeout: 5000 },
  fullyParallel: false, // Sequential to prevent resource contention
  reporter: 'html',
  use: {
    // Crucial: Use the locally-installed Google Chrome instead of downloading custom Chromium
    channel: 'chrome', 
    headless: true,
    viewport: { width: 1280, height: 720 },
    ignoreHTTPSErrors: true,
    video: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  // Automatically start the local development server (Vite)
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173',
    reuseExistingServer: true,
    timeout: 10000,
  },
});
```

### 5.2 Intercepting and Mocking the Sarvam AI STT API
Within the tests, the network request is intercepted. Here is an example of an E2E test file (`e2e/transcribe.spec.js`):
```javascript
const { test, expect } = require('@playwright/test');
const path = require('path');

test.describe('Sarvam AI Auto-Transcription E2E tests', () => {
  test('should successfully load audio, mock Sarvam API, and render captions', async ({ page }) => {
    // 1. Mock the Sarvam API call offline
    await page.route('https://api.sarvam.ai/speech-to-text', async (route) => {
      const responseBody = {
        transcript: "তুমি কেমন আছো",
        timestamps: {
          words: ["তুমি", "কেমন", "আছো"]
        }
      };
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(responseBody),
      });
    });

    // 2. Load the application
    await page.goto('http://localhost:5173');

    // 3. Configure API Key
    await page.fill('#api-key-input', 'mock-sarvam-api-key-12345');
    await page.click('button:has-text("Save")');
    await expect(page.locator('#api-setup')).toHaveClass(/saved/);

    // 4. Upload mock media file
    const fileChooserPromise = page.waitForEvent('filechooser');
    await page.click('#drop-zone');
    const fileChooser = await fileChooserPromise;
    
    // Use a lightweight test WAV file
    const testFilePath = path.join(__dirname, 'assets/test.wav');
    await fileChooser.setFiles(testFilePath);

    // 5. Trigger Caption Generation
    await page.click('#transcribe-btn');

    // 6. Verify processing overlays and eventual transcription
    await expect(page.locator('#proc-overlay')).toHaveClass(/on/);
    await expect(page.locator('#proc-overlay')).not.toHaveClass(/on/, { timeout: 15000 });

    // 7. Verify captions list is populated
    await expect(page.locator('#cap-count')).toHaveText('1');
    await expect(page.locator('textarea.cap-edit')).toHaveValue('তুমি কেমন আছো');
  });
});
```

### 5.3 Execution Scripts (`package.json`)
The following scripts should be added to the project's `package.json` to allow developers to run tests easily:
```json
"scripts": {
  "dev": "vite",
  "build": "vite build",
  "test:e2e": "npx playwright test",
  "test:e2e:ui": "npx playwright test --ui"
}
```

---

## 6. Verification Method

To verify the test suite infrastructure:
1.  **Build Check**: Compile the project locally to ensure no bundler errors:
    ```bash
    cmd.exe /c "npm run build"
    ```
2.  **Run E2E Suite**: Execute the Playwright tests (with mock API and local Chrome channel):
    ```bash
    cmd.exe /c "npx playwright test"
    ```
3.  **Invalidation Conditions**:
    *   If Google Chrome is not installed at the standard path or if local group policies block execution of Chrome from Node, the runner will fail with an executable path error. In this case, change the channel in `playwright.config.js` to `'msedge'` to run via Microsoft Edge.
    *   If the local development server is running on a port other than `5173`, the `webServer.url` property in `playwright.config.js` must be updated to match the dev port.
