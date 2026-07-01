# Handoff Report: E2E Test Suite Design and Gap Analysis

This report outlines the observations, reasoning, caveats, and complete design of a comprehensive, requirement-driven, opaque-box E2E test suite (Tiers 1-4) for the South Asian Focused AI Caption and Subtitle Editor.

---

## 1. Observation

### 1.1 Local Workspace Structure and Tech Stack
The application is structured as a modern React + Vite project under `c:\Users\USER\Downloads\ai caption`. Specifically, the following files were inspected:
- `package.json`: Configured with React, Tailwind CSS, Autoprefixer, PostCSS, and Vite. Scripts include `dev`, `build`, and `preview`.
- `index.html`: Bootstraps the application through `/src/main.jsx` and imports premium Google/Noto fonts.
- `src/App.jsx`: Houses the main layout shell, navbar, API setup panel, media player, export panel, timeline, and tabbed sidebar editor.
- `src/context/AppContext.jsx`: Manages global React context (`AppProvider`) for state synchronization, caption mutations (add, update, delete, split, merge, reorder), video state, styling configurations, file imports/exports, and API calls.
- `src/components/`:
  - `APIKeyPanel.jsx`: Input for key setup with `localStorage` storage under `sarvam_api_key`.
  - `VideoPlayer.jsx`: Integrates `<video>` element, subtitle overlay, custom seek progress bar, playback controls, and language dropdown options.
  - `SubtitleList.jsx`: Renders sequential editable cards with timeline navigation, split, merge, and deletion buttons. Selection toggles `<TimeInput>` elements.
  - `Timeline.jsx`: A zoomable timeline track mapping caption blocks dynamically. Includes resize and drag move handlers.
  - `StyleSelector.jsx`: Controls font family, size range slider, weight chips, text/highlight colors, outline styles, and background types with live text preview.
  - `ExportPanel.jsx`: Exposes SRT, WebVTT, and JSON export buttons along with subtitle import files.

### 1.2 Identified Technical & Requirement Gaps
An analysis of the existing codebase against `ORIGINAL_REQUEST.md` (specifically requirements `R1. Language & Script Options` and `R2. Caption Generation & Robust Parsing` from the latest follow-up) revealed the following critical gaps:
1. **Missing Mode Controls**: The client requires three STT translation/transliteration modes for Sarvam AI (`transcribe` for Bangla Script, `translate` for English, and `translit` for Banglish). However:
   - In `VideoPlayer.jsx`, only a language dropdown (`LANGUAGES`) is available.
   - There are no controls (dropdowns, tabs, or buttons) allowing the user to select the translation/transliteration mode.
2. **Hardcoded API Parameters**:
   - In `AppContext.jsx` line 214, the model is hardcoded to `'saarika:v2'`:
     ```javascript
     formData.append('model', 'saarika:v2');
     ```
   - This violates requirement R1/R2, which mandates integrating the newer model `saaras:v3` and sending the selected mode (`transcribe` | `translate` | `translit`).
3. **Unsupported Parser Structure**:
   - Requirement R2 states: *"Parse the response's timestamps structure (which returns parallel lists start_time_seconds, `end_time_seconds`, and `words` under `timestamps`)*".
   - However, `AppContext.jsx` lines 233-247 only supports the legacy structure of `chunks` array containing objects with `text` and `timestamp` fields:
     ```javascript
     if (data.chunks && data.chunks.length > 0) {
       data.chunks.forEach((word, idx) => { ... })
     }
     ```
   - If the API returns the `saaras:v3` parallel lists (`timestamps: { start_time_seconds, end_time_seconds, words }`), the application fails to parse them, falling back to a single chunk for the entire duration on lines 248-251.

### 1.3 Available Test Infrastructure
Based on the previous E2E test track handoff:
- Node.js v24.18.0 and npm v11.16.0 are locally available.
- Playwright CLI `v1.61.1` is accessible.
- Global Playwright browser binaries are absent, but local Chrome (`chrome.exe`) and Edge (`msedge.exe`) are installed.
- Playwright can execute fully offline by specifying `channel: 'chrome'` or `channel: 'msedge'`.

---

## 2. Logic Chain

1. **Requirement**: The E2E tests must verify application stability and functionality offline under `CODE_ONLY` mode.
2. **Observation**: Default Playwright runs fail due to missing browser binaries and network blocking. Local Google Chrome is installed at `C:\Program Files\Google\Chrome\Application\chrome.exe`.
3. **Deduction**: The E2E test runner must be configured with `channel: 'chrome'` in `playwright.config.js` to execute locally without downloading external packages.
4. **Requirement**: The application must transcribe uploaded files via Sarvam AI API over the internet.
5. **Observation**: Direct API queries fail or block in offline mode.
6. **Deduction**: We must intercept requests targeting `https://api.sarvam.ai/speech-to-text` using Playwright’s native `page.route` API, mock responses locally, and assert payload properties (e.g., matching the `saaras:v3` parallel array specifications).
7. **Requirement**: The E2E tests must be opaque-box, verifying user actions and rendering results.
8. **Deduction**: Playwright is the optimal tool because it runs in a real browser context, enabling accurate rendering checks (such as verifying CSS style properties on the subtitle overlay, responsive styling, active word highlights, and dragging blocks on the canvas).

---

## 3. Caveats

1. **Test Failures on Unpatched Code**: Because the current codebase does not implement mode selection or the `saaras:v3` parsing logic, the designed E2E tests covering those areas will fail. This is intended; the tests serve as a verification harness for the incoming implementation phase.
2. **Headless Web Audio Limitations**: Chrome running headlessly can sometimes block Web Audio decoding (`AudioContext.decodeAudioData`) unless initialized with user interactions or launched with `--autoplay-policy=no-user-gesture-required`.
3. **Timeline dragging coordinates**: Dragging caption blocks on the timeline requires accurate bounding box coordinates. The test script must calculate the track widths and simulate dragging movements using mouse hover and mouse drag offsets.

---

## 4. Conclusion: E2E Test Suite Design

The proposed opaque-box E2E test suite is organized into **11 Core Components** across **4 Tiers**.

### 4.1 Test Hierarchy Overview

```
E2E Test Suite
├── Tier 1: Feature Coverage (55 Cases)
│   ├── F1: Media Upload (5 Cases)
│   ├── F2: Playback & Timeline Sync (5 Cases)
│   ├── F3: Subtitle Inline Text Editing (5 Cases)
│   ├── F4: Subtitle Timing Adjustment (5 Cases)
│   ├── F5: Subtitle Split (5 Cases)
│   ├── F6: Subtitle Merge (5 Cases)
│   ├── F7: Sarvam AI API Configuration (5 Cases)
│   ├── F8: Auto-Transcription & Language Selection (5 Cases)
│   ├── F9: Rich Styling & Presets (5 Cases)
│   ├── F10: Word-by-Word Highlight Animation (5 Cases)
│   └── F11: Project Import/Export (5 Cases)
├── Tier 2: Boundary & Corner Cases (55 Cases)
│   └── Edge cases for F1-F11 (5 Cases each)
├── Tier 3: Cross-Feature Combinations (6 Cases)
│   └── Integration / Pairwise workflows
└── Tier 4: Real-World Application Scenarios (3 Cases)
    └── Complex user journeys (Creator workflow, Banglish translation loop, Manual backup)
```

---

### 4.2 Complete Test Case Catalog

#### Tier 1: Feature Coverage (55 Cases)

##### F1: Media Upload
*   **T1-F1.1: Video Upload**: Select a valid `.mp4` video. Assert the upload drop-zone hides and the `<video>` element becomes visible with the proper source URL.
*   **T1-F1.2: Audio Upload**: Select a valid `.mp3` audio. Assert that the container adjusts to render a waveform layout rather than a standard video canvas.
*   **T1-F1.3: File Details Rendering**: Upload a media file named `promo_video.mp4`. Verify the name is displayed in the UI top info banner.
*   **T1-F1.4: Drag and Drop Support**: Drag a mock file object over the drop-zone boundary. Assert the drop-zone background shifts opacity and successfully triggers media load.
*   **T1-F1.5: Unsupported Format rejection**: Attempt to upload a `.txt` or `.zip` file. Verify the drop-zone remains active and a toast warning appears.

##### F2: Playback & Timeline Sync
*   **T2-F2.1: Basic Playback Toggle**: Click the Play button. Assert the play icon changes to Pause and the current playback elapsed timer increments.
*   **T2-F2.2: Subtitle-Click Seeking**: Click a subtitle block in the sidebar editor. Assert the video player `currentTime` updates to the start time of the segment.
*   **T2-F2.3: Active Highlight Sync**: Run playback. Assert that as the elapsed time enters a block's boundaries, the corresponding sidebar item gains the active styling state.
*   **T2-F2.4: Subtitle Overlay Display**: Assert that the active caption text renders on the video subtitle overlay during playback.
*   **T2-F2.5: Playhead Ruler Sync**: Verify the playhead line on the timeline component moves horizontally in sync with the video elapsed playback time.

##### F3: Subtitle Inline Text Editing
*   **T3-F3.1: Subtitle Text Change**: Modify text inside the editor textarea. Assert the updated text is immediately rendered on the video overlay.
*   **T3-F3.2: Bengali Character Input**: Enter `আমার সোনার বাংলা` in a subtitle box. Assert Noto Sans Bengali font renders the script without formatting breakages.
*   **T3-F3.3: Hindi Character Input**: Enter `नमस्ते भारत` in a subtitle box. Assert correct Unicode rendering in the editor card and overlay.
*   **T3-F3.4: English Character Input**: Enter `Welcome to our channel`. Assert clean typography rendering.
*   **T3-F3.5: Empty Text Node**: Clear a subtitle textarea. Assert that when the player plays this segment, the overlay text clears completely.

##### F4: Subtitle Timing Adjustment
*   **T4-F4.1: Start Time Input**: Click a subtitle card to select it. Modify the start time input field. Assert that the timeline block updates its horizontal position.
*   **T4-F4.2: End Time Input**: Edit the end time input field. Assert that the timeline block updates its duration width.
*   **T4-F4.3: Timeline Block Move**: Drag a block horizontally on the timeline. Assert the editor start and end inputs update dynamically.
*   **T4-F4.4: Left Handle Resize**: Drag the left handle of a block on the timeline. Assert the start time updates in the editor while the end time remains locked.
*   **T4-F4.5: Right Handle Resize**: Drag the right handle of a block. Assert the end time updates while the start time remains locked.

##### F5: Subtitle Split
*   **T5-F5.1: Segment Split Trigger**: Click the "Split" button on segment 1. Assert that the list count increments by 1.
*   **T5-F5.2: Midpoint Time Distribution**: Assert that the end time of the first split segment matches the start time of the second split segment (calculated at the midpoint).
*   **T5-F5.3: Text Split Distribution**: Assert that words are distributed evenly (first half to block A, second half to block B).
*   **T5-F5.4: Timeline Re-rendering**: Verify that two separate blocks replace the single block on the timeline track.
*   **T5-F5.5: Mid-word split selection**: Select segment containing a single word and split. Assert that segment splits time evenly, leaving one text block empty.

##### F6: Subtitle Merge
*   **T6-F6.1: Consecutive Merge**: Click "Merge" on segment 1. Assert that segment 1 and segment 2 are replaced by a single segment.
*   **T6-F6.2: Text Concatenation**: Assert the merged segment text is joined with a single spacing character.
*   **T6-F6.3: Boundary Time Merge**: Assert the new segment starts at the original segment 1 start time and ends at the original segment 2 end time.
*   **T6-F6.4: Segment Count decrement**: Assert that the subtitle segment count in the header decreases by 1.
*   **T6-F6.5: Last Block Limitation**: Inspect the last segment. Assert the "Merge" button is hidden or disabled.

##### F7: Sarvam AI API Configuration
*   **T7-F7.1: API Key Input**: Enter an API key string and click "Save". Assert that the success message displays and input field changes layout.
*   **T7-F7.2: LocalStorage Saving**: Verify that the saved API key is stored under `sarvam_api_key` in `localStorage`.
*   **T7-F7.3: LocalStorage Load**: Refresh the application. Assert that the API key input is pre-populated with the saved key.
*   **T7-F7.4: API Key Clear**: Click "Clear" on the API key card. Assert the value is deleted from `localStorage` and the form resets.
*   **T7-F7.5: Warning Badge display**: Clear the API key. Assert the Auto-Transcribe button displays a configuration warning.

##### F8: Auto-Transcription & Language Selection
*   **T8-F8.1: Mode Dropdown Existence**: Assert that dropdowns are available to select language (`bn-IN`, `hi-IN`, `en-IN`, etc.) and translation/transliteration modes.
*   **T8-F8.2: Bangla mode parameters**: Select Bangla language and Script Mode. Trigger transcription. Assert mock API is called with `language_code: "bn-IN"` and `model: "saaras:v3"`.
*   **T8-F8.3: English translation parameters**: Select English language and Translation Mode. Assert API payload requests translated outputs.
*   **T8-F8.4: Banglish transliteration parameters**: Select Banglish script mode. Assert API payload requests transliterated outputs.
*   **T8-F8.5: Progression statuses**: Trigger transcription. Assert that labels update progressively through audio extraction, transmission, and processing steps.

##### F9: Rich Styling & Presets
*   **T9-F9.1: Font Selection**: Select "Galada" font from the dropdown. Assert style property `font-family` updates on the live preview and overlay.
*   **T9-F9.2: Size Slider**: Adjust the font size slider to `36px`. Assert that the style updates and text does not overflow.
*   **T9-F9.3: Color Customization**: Select a red color chip. Assert text color changes on the overlay.
*   **T9-F9.4: Text Effects**: Toggle outline types (soft, hard, outline, glow). Assert text shadow attributes apply to the overlay container.
*   **T9-F9.5: Alignment Slider**: Drag the vertical alignment slider to `10%` (top alignment). Assert subtitle position adjusts.

##### F10: Word-by-Word Highlight Animation
*   **T10-F10.1: Highlight Class Activation**: Play video. Assert the word currently spoken according to elapsed time gains the active highlight style.
*   **T10-F10.2: Word shadow outline**: Assert that active words display custom shadows/glow effects if set.
*   **T10-F10.3: Opacity modification**: Assert that inactive words have a reduced opacity or secondary color.
*   **T10-F10.4: Animation mode Toggle**: Toggle animation mode to "none". Assert that highlight effects are removed during playback.
*   **T10-F10.5: Scrubbing highlight update**: Pause video and scrub progress bar. Assert that the highlighted word shifts to match the scrubbed timestamp immediately.

##### F11: Project Import/Export & Subtitle Formats
*   **T11-F11.1: SRT Export**: Click "Export SRT". Assert a file download is triggered with format matching standard SRT format:
    ```
    1
    00:00:00,000 --> 00:00:03,200
    সবাইকে স্বাগতম আমাদের আজকের ভিডিওতে।
    ```
*   **T11-F11.2: VTT Export**: Click "Export VTT". Assert a file download is triggered with `WEBVTT` header.
*   **T11-F11.3: JSON Project Save**: Click "Save Project". Assert that a `.json` file is exported containing caption data and active custom styles.
*   **T11-F11.4: SRT Import parsing**: Import a valid SRT file. Assert that the editor lists segments matching the exact start/end times and captions.
*   **T11-F11.5: JSON Project Load**: Import a saved project JSON. Assert that the editor populates captions and updates styling panel sliders.

---

#### Tier 2: Boundary & Corner Cases (55 Cases)

##### F1: Media Upload
*   **T2-F1.1: High-Resolution Media**: Upload a 4K resolution `.mp4` video. Assert the UI loads cleanly without rendering lag.
*   **T2-F1.2: Micro-Audio Clip**: Upload a 100ms WAV clip. Assert the waveform handles narrow timelines without crashing.
*   **T2-F1.3: Filename Special Characters**: Upload a video named `tést_file_%$@.mp4`. Verify the application displays the name safely.
*   **T2-F1.4: Zero-byte video file**: Upload a corrupted empty file. Assert the app fails gracefully and shows a toast warning.
*   **T2-F1.5: Audio track absence**: Upload a video that lacks an audio track. Assert the audio extraction process reports that no audio was found and prompts the user.

##### F2: Playback & Timeline Sync
*   **T2-F2.1: Out-of-bounds Seeking**: Seek playhead to 10 seconds past the video's total duration. Assert it clamps to the end.
*   **T2-F2.2: Rapid Playback Toggles**: Click Play/Pause 10 times in 1 second. Assert video state stabilizes.
*   **T2-F2.3: Zero Subtitle Window**: Play through a section of the video where no subtitles exist. Assert the overlay goes blank.
*   **T2-F2.4: Boundary Millisecond seek**: Jump to the exact boundary millisecond of segment transition. Assert that there is no duplicate rendering.
*   **T2-F2.5: Playback speed change**: Set playback rate to 2x. Assert subtitle overlays update twice as fast.

##### F3: Subtitle Inline Text Editing
*   **T3-F3.1: HTML Snippet Escaping**: Input `<script>alert(1)</script>` into subtitle text. Assert text is rendered literally.
*   **T3-F3.2: Extremely Long String**: Input 1000 characters into a single card. Assert that text wraps inside the overlay without clipping.
*   **T3-F3.3: Emojis and Complex Ligatures**: Input Bengali ligatures (`শ্রীমঙ্গলে`) and emojis. Assert layout integrity.
*   **T3-F3.4: Live Editing during playback**: Edit the text of a segment while the player is currently rendering it. Assert the text updates live on the screen.
*   **T3-F3.5: Empty Whitespaces**: Input multiple carriage returns and spaces. Verify that extra whitespaces collapse.

##### F4: Subtitle Timing Adjustment
*   **T4-F4.1: Negative Start Time**: Type `-5` in the start time input. Assert that start time clamps to `00:00.000`.
*   **T4-F4.2: End Time before Start Time**: Input end time earlier than start time. Assert that the input is rejected or end time is auto-corrected.
*   **T4-F4.3: Overlapping Timestamps**: Drag block 2 start time into block 1's duration space. Assert timeline displays overlapping rows or handles ordering.
*   **T4-F4.4: Sub-200ms Durations**: Drag handles to make a block duration 50ms. Assert the UI clamps it to `MIN_DURATION_MS` (200ms).
*   **T4-F4.5: Duration exceeding Video Length**: Drag end handle beyond video duration. Assert that it clamps to total media duration.

##### F5: Subtitle Split
*   **T5-F5.1: Split Empty Caption**: Split a caption containing only spaces. Assert two blank segments are created.
*   **T5-F5.2: Split Single Word**: Split a caption card containing only one word. Assert first card gets the word, and second card is empty.
*   **T5-F5.3: Rapid Split Click**: Click split 5 times on the same block. Assert indices and ID allocations do not collide.
*   **T5-F5.4: Split at start limit**: Split a segment right at its start boundary. Assert timing math handles the offset.
*   **T5-F5.5: Split micro-segment**: Attempt to split a 200ms segment. Assert that the operation is blocked or displays a duration limit notice.

##### F6: Subtitle Merge
*   **T6-F6.1: Merging non-consecutive segments**: Attempt to trigger merge on non-adjacent segments. Assert operation is blocked.
*   **T6-F6.2: Merging with large empty gap**: Merge segment A (ending at 5s) and segment B (starting at 15s). Assert the merged block spans from 5s to 15s.
*   **T6-F6.3: Merging empty text cards**: Merge two blank segments. Assert the single merged segment has an empty string text value.
*   **T6-F6.4: Merge all down**: Successively merge segments until only 1 remains. Assert merge is now disabled.
*   **T6-F6.5: Text Limit merge**: Merge two segments containing 200 characters each. Assert text wraps correctly.

##### F7: Sarvam AI API Configuration
*   **T7-F7.1: Key containing whitespaces**: Input a key with leading/trailing spaces. Assert that the key is auto-trimmed.
*   **T7-F7.2: Disabled LocalStorage**: Mock disabled storage access. Assert that the app fails gracefully and operates in-memory.
*   **T7-F7.3: Excessively long key**: Input a 5KB key. Verify storage and layout boundaries are not broken.
*   **T7-F7.4: Manual LocalStorage alteration**: Directly change the key in `localStorage` programmatically. Assert UI reflects the change on refresh.
*   **T7-F7.5: Null/Empty Save**: Save with empty values. Assert key setup card resets.

##### F8: Auto-Transcription & Language Selection
*   **T8-F8.1: API 401 Unauthorized**: Mock a 401 response from Sarvam AI. Assert the app highlights the API key configuration panel.
*   **T8-F8.2: API 500 Internal Error**: Mock a 500 server error. Assert that the loader closes and a toast display shows the error message.
*   **T8-F8.3: No Speech detected**: Mock an API response containing no transcription data. Assert status displays "No speech detected" and does not hang.
*   **T8-F8.4: Large file progress chunking**: Mock a slow response. Assert progressive statuses (audio processing) animate.
*   **T8-F8.5: Audio extraction crash**: Mock Web Audio decoder failure. Assert fallback extraction or a clean error message.

##### F9: Rich Styling & Presets
*   **T9-F9.1: Preset overriding custom styling**: Choose a style preset after custom tuning. Assert custom settings are overridden.
*   **T9-F9.2: Color Code Validation**: Input invalid Hex color (`#GGGGGG`) via color input. Assert style fallback matches defaults.
*   **T9-F9.3: Outline and background overlay conflict**: Set yellow background with soft outline text effect. Assert font color automatically shifts to black.
*   **T9-F9.4: Extreme font size constraints**: Set font size to 72px. Assert that the overlay wraps text cleanly.
*   **T9-F9.5: Style changes during playback**: Rapidly shift font properties while the media plays. Assert zero playback stutter.

##### F10: Word-by-Word Highlight Animation
*   **T10-F10.1: Special punctuation highlight**: Highlight words containing punctuation (e.g. `আমার, সোনার!`). Assert highlights split words properly.
*   **T10-F10.2: Word sync under 2x speed**: Run play rate at 2.0x. Assert highlight tracks words precisely.
*   **T10-F10.3: Zero Word Timestamps**: Mock API response with empty word timestamps. Assert highlight falls back to line-by-line display.
*   **T10-F10.4: Extremely long words**: Render multi-syllable long words. Assert highlight boundaries match.
*   **T10-F10.5: Playback pause on transition**: Pause precisely on word transition boundary. Assert highlight displays stable state.

##### F11: Project Import/Export & Subtitle Formats
*   **T11-F11.1: Malformed SRT file**: Import an SRT file with incorrect indices. Assert that the parser recovers and constructs valid indices.
*   **T11-F11.2: VTT file without indices**: Import a WebVTT file that lacks segment numbers. Assert timestamps are mapped correctly.
*   **T11-F11.3: Unicode preservation**: Export and import files containing complex South Asian ligatures. Assert characters remain intact.
*   **T11-F11.4: Import empty file**: Upload an empty `.srt` file. Assert that the editor handles it without crashing.
*   **T11-F11.5: Project JSON version mismatch**: Import an outdated JSON project schema. Assert that the app handles parsing errors.

---

#### Tier 3: Cross-Feature Combinations (Pairwise)

*   **T3-1: Media Upload & Auto-Transcription Integration**:
    - Upload audio-only `.mp3` file, save mock key, select `Bangla` script mode, click Auto-Transcribe.
    - Assert that API call contains binary file data, correct language code (`bn-IN`), model (`saaras:v3`), and mode.
    - Verify that loader animates and results successfully populate the subtitle list and timeline.
*   **T3-2: Text Editing, Timeline Adjustment, and Export**:
    - Edit caption text to include Bengali Unicode, select segment on timeline, drag right handle to expand duration.
    - Export file as `.srt`.
    - Read file, verify modified text and updated end timestamp match the timeline and list states.
*   **T3-3: Timeline Drag, Split, and Reorder**:
    - Drag block 1 end past block 2 start time (overlap), click "Split" on block 1, and drag block 2 manually.
    - Assert that timeline and editor coordinates remain in sync and that indices are sorted chronologically.
*   **T3-4: Presets, Custom Styling, and Active Highlight Render**:
    - Select style preset "Hormozi", change highlight color to cyan, toggle animation mode to "word", play media.
    - Verify overlay text has black font, yellow background, and active spoken words render in cyan with a glow effect.
*   **T3-5: Merge, Split, and JSON Backup Loop**:
    - Split segment 1, merge segment 2 and 3, export JSON project file.
    - Reload page (resetting app state), import the JSON project file.
    - Assert that segments list, positions, and design styles match the state before reload.
*   **T3-6: Key Setup & Transcription Access Control**:
    - Load page without key: verify Auto-Transcribe button is disabled or triggers a warning.
    - Save key: verify button enables. Clear key during transcription: verify loader cancels or behaves cleanly.

---

#### Tier 4: Real-World Application Scenarios (E2E User Journeys)

*   **Scenario 1: Creator Auto-transcription & Subtitle Styling Journey**
    1. A creator opens the application and inputs their Sarvam AI API Key in the setup panel.
    2. They upload an `.mp4` video. The upload container hides, rendering the player.
    3. They select "বাংলা (Bangla)" from the language selector and choose the "Bangla (Bengali Script)" translation mode.
    4. They click "Auto-Transcribe". The loader animates through progressive statuses.
    5. The mock response containing `saaras:v3` timestamps parallel arrays is parsed, populating the subtitle list and timeline.
    6. They open the "Design" tab, select the "Mitra One" font family, increase size to 32px, text color to Yellow, background color to "dark", and outline type to "glow".
    7. They play the video to preview. They verify the subtitle overlay bottom positioning.
    8. They click "Export SRT". A download is triggered containing valid SRT segments.

*   **Scenario 2: Transliterated "Banglish" Review and Correction Flow**
    1. A user uploads a video and saves their Sarvam API key.
    2. They select the "Banglish (Transliterated)" script option and trigger transcription.
    3. The application queries Sarvam STT. The mock response returns transliterated Roman script (e.g. `ami bhalo achi`).
    4. During playback, the user hears a mispronounced word. They pause playback.
    5. They select the segment card. The start/end inputs appear. They manually correct the spelling in the textarea to `ami bhalo achhi`.
    6. They notice the timing is slightly off. They grab the block on the timeline and drag it 200ms to the right. The start and end time inputs on the card update instantly.
    7. They click "Export VTT" to export the final transliterated subtitles.

*   **Scenario 3: Manual Project Restoration and Recovery Loop**
    1. A user uploads an `.mp3` audio track. They have no API key configured.
    2. They click the "Add" button three times to create blank segments manually.
    3. They edit the segment text contents, manually setting the start/end timestamps via inputs to align with the narration.
    4. They change styling parameters: font "Outfit", size "28px", color "#22d3ee" (Cyan), and animation mode to "block".
    5. They click "Save Project". A JSON project file downloads.
    6. They click the "Remove Video" button to reset the workspace.
    7. They import the saved project JSON file.
    8. The application automatically restores the audio layout, populated text segments, modified boundaries, and styling selections.

---

### 4.3 Proposed Playwright E2E Implementation Sketches

To guide the implementer, below is the configuration and mock structure.

#### `playwright.config.js`
```javascript
const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './e2e',
  timeout: 30000,
  expect: { timeout: 5000 },
  fullyParallel: false, // Sequential execution prevents media decoding locks
  use: {
    channel: 'chrome', // Use local system browser offline
    headless: true,
    viewport: { width: 1280, height: 720 },
    launchOptions: {
      args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required']
    }
  },
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173',
    reuseExistingServer: true,
    timeout: 15000,
  },
});
```

#### Mocking the `saaras:v3` API Payload (`e2e/transcribe.spec.js`)
```javascript
const { test, expect } = require('@playwright/test');
const path = require('path');

test.describe('Sarvam AI E2E Transcription and Parsing', () => {
  test('should successfully handle saaras:v3 parallel timestamps structure', async ({ page }) => {
    // Intercept and mock Sarvam STT endpoint
    await page.route('https://api.sarvam.ai/speech-to-text', async (route) => {
      const requestHeaders = route.request().headers();
      // Assert API key header propagation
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
        body: JSON.stringify(mockResponse),
      });
    });

    await page.goto('http://localhost:5173');

    // 1. Enter key
    await page.fill('input[type="password"]', 'test-key-9999');
    await page.click('button:has-text("Save")');

    // 2. Upload dummy media file
    const fileChooserPromise = page.waitForEvent('filechooser');
    await page.click('label:has-text("Drop video / audio here")');
    const fileChooser = await fileChooserPromise;
    await fileChooser.setFiles(path.join(__dirname, 'assets/dummy_audio.mp3'));

    // 3. Select Language & Mode
    // Note: Once the implementation adds mode select, we select:
    // await page.selectOption('select#transcribe-mode', 'transcribe');
    await page.selectOption('select', 'bn-IN'); // current language select

    // 4. Run transcribe
    await page.click('button:has-text("Auto-Transcribe")');

    // Assert loader and processing display
    await expect(page.locator('button:has-text("Processing results...")')).toBeVisible();
    await expect(page.locator('button:has-text("Auto-Transcribe")')).toBeVisible({ timeout: 10000 });

    // Assert segments list updates from parallel timestamps response
    const countBadge = page.locator('span:has-text("3")'); // Expecting 3 words parsed
    await expect(countBadge).toBeVisible();
  });
});
```

#### Simulating Timeline Block Dragging (`e2e/timeline.spec.js`)
```javascript
const { test, expect } = require('@playwright/test');

test('should update start/end times when dragging timeline blocks', async ({ page }) => {
  await page.goto('http://localhost:5173');

  // Locate the block body for segment #1
  const block = page.locator('.cursor-grab').first();
  const boundingBox = await block.boundingBox();
  expect(boundingBox).not.toBeNull();

  // Drag the entire block 100px to the right to update start/end times
  await page.mouse.move(boundingBox.x + boundingBox.width / 2, boundingBox.y + boundingBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(boundingBox.x + boundingBox.width / 2 + 100, boundingBox.y + boundingBox.height / 2, { steps: 10 });
  await page.mouse.up();

  // Click card to check timing fields
  await page.locator('textarea').first().click();
  // Expect value inputs to have updated dynamically
  const startInput = page.locator('button.font-mono').first();
  await expect(startInput).not.toHaveText('00:00.000');
});
```

---

## 5. Verification Method

To verify the E2E test runner configuration locally:

1. **Verify Development Build Compilation**:
   Run the Vite build command to ensure the React bundle compiles without warnings or module resolution errors:
   ```powershell
   cmd.exe /c "npm run build"
   ```
   *Expected outcome*: Output compiles successfully into `/dist` directory, exiting with status 0.

2. **Verify Playwright Test Suite Runner Execution**:
   Place the test files in `/e2e` directory and run Playwright:
   ```powershell
   cmd.exe /c "npx playwright test"
   ```
   *Expected outcome*: Playwright launches system Chrome, connects to the Vite dev server, intercepts requests, and completes test assertions.

3. **Invalidation Conditions**:
   - If Google Chrome is not installed at the default system path, the runner will throw an executable not found error. Solution: adjust `playwright.config.js` channel property to `'msedge'` to run via Edge.
   - If the Vite dev port changes from `5173` dynamically, the tests will fail to connect. Solution: lock the port in `vite.config.js` or update the `webServer.url` field in the Playwright config.
