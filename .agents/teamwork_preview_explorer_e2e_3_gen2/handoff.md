# E2E Test Suite Design and Codebase Analysis Handoff

This report analyzes the user requirements in `ORIGINAL_REQUEST.md`, examines the React+Vite codebase structure in `src/`, reviews the previous design report, and proposes a highly comprehensive, requirement-driven, opaque-box E2E test suite (Tiers 1-4) tailored for local, network-isolated (`CODE_ONLY`) execution.

---

## 1. Observation

### 1.1 Local Codebase & Build Validation
The application has been successfully migrated to a modern React + Vite structure. 
Running the compilation locally inside the host environment using the `cmd.exe /c` shell wrapper succeeded:
```bash
cmd.exe /c "npm run build"
```
**Compilation Output:**
```text
vite v5.4.21 building for production...
transforming...
✓ 1513 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   1.23 kB │ gzip:  0.62 kB
dist/assets/index-Cv1dO3RB.css   19.47 kB │ gzip:  4.54 kB
dist/assets/index-DagX__fz.js   191.64 kB │ gzip: 59.75 kB
✓ built in 4.04s
```

### 1.2 Structure of App Components
The codebase features a clean, decentralized component architecture in `src/`:
*   `src/context/AppContext.jsx`: Manages global state including captions, video tracks, active styling parameters, and playback state. It reads the API key from `localStorage` under the key `'sarvam_api_key'` (lines 30, 46).
*   `src/components/APIKeyPanel.jsx`: Visual panel for configuring the Sarvam API Key. Renders password input with placeholder `Enter Sarvam AI API key...` and button labeled "Save" or "Clear".
*   `src/components/VideoPlayer.jsx`: Houses the `<video>` element, standard playback controls (Play/Pause, time counters), language selection dropdown (`LANGUAGES` with codes like `bn-IN`, `hi-IN`, `en-IN`), the "Auto-Transcribe" trigger, and the subtitle styling overlay. It also defines `AnimatedWords` for word-by-word highlights during playback.
*   `src/components/SubtitleList.jsx`: The side editor panel displaying timed subtitle segments. Provides controls for inline text editing (via `<textarea>`), subtitle deletion (`Trash2`), splitting (`Split`), merging (`GitMerge`), seeking (`Clock`), dragging (`GripVertical`), and manual start/end timestamp editing (`TimeInput`).
*   `src/components/Timeline.jsx`: The visual horizontal scrollbar representing audio/video timeline segments. Renders a time ruler, playhead, and draggable subtitle blocks with left/right resize handles.
*   `src/components/StyleSelector.jsx`: Styling customizer containing controls for Font Family dropdown, Size slider, Weight chips, Text Color picker, Highlight Color picker, Animation Mode chips, Text Effect chips, Background chips, and Vertical Position slider. Shows a live preview box containing the text `"আমি বাংলায় গান গাই। I speak English too."`
*   `src/components/ExportPanel.jsx`: Controls for exporting subtitles as `.srt` or `.vtt`, saving the JSON project state, or importing files.

### 1.3 Identified Codebase Bugs & Gaps
During inspection, three critical functional bugs and one feature gap were identified in the source files:
1.  **Timeline Block Offset Bug** (`src/components/Timeline.jsx`, line 146):
    Subtitle blocks are positioned horizontally using `style={{ left: `${x}px`, ... }}` inside the track row:
    ```javascript
    const x = msToX(cap.start);
    // ...
    <div className="absolute flex items-center group" style={{ left: `${x}px`, width: `${w}px`, top: 4, bottom: 4 }}>
    ```
    However, the track row contains a label cell with a width of `HEADER_W` (`64px`) on the left:
    ```javascript
    <div className="flex-shrink-0 flex items-center justify-center bg-bg2 border-r border-borderCustom text-[10px] text-textCustom3 font-mono" style={{ width: `${HEADER_W}px`, height: '100%' }}>
    ```
    Because the block row container spans `left: 0, right: 0`, absolute blocks starting at `x` will align relative to `left: 0`. At `0ms` (where `x = 0`), the block starts at `0px` from the left edge and overlaps directly *underneath* the row label. Correct positioning should offset by `HEADER_W` (i.e. `left: ${HEADER_W + x}px`).
2.  **Timeline Ruler Markers Offset Bug** (`src/components/Timeline.jsx`, lines 106-117):
    The ruler container has `style={{ paddingLeft: `${HEADER_W}px` }}`. However, the time markers inside are `position: absolute` with `style={{ left: `${x}px` }}`:
    ```javascript
    <div className="absolute top-0 left-0 right-0 h-8 border-b border-borderCustom bg-bg2/80" style={{ paddingLeft: `${HEADER_W}px` }}>
      {Array.from({ length: numMarkers + 1 }).map((_, i) => {
        // ...
        return (
          <div key={i} className="absolute top-0 flex flex-col items-center" style={{ left: `${x}px` }}>
    ```
    Since absolute elements ignore the parent container's padding box, the markers align from `0px` rather than `64px`. This shifts the entire visual ruler timeline by `64px` to the left of the actual playhead position, which starts at `HEADER_W + msToX(currentTime)`. The markers should be offset to `left: ${HEADER_W + x}px`.
3.  **Drag Reorder State Update Bug** (`src/components/SubtitleList.jsx`, lines 74-85):
    The `handleDragEnd` function handles items drag swapping on the Subtitle List:
    ```javascript
    const handleDragEnd = () => {
      if (!dragItem.current || !dragOverItem.current || dragItem.current === dragOverItem.current) return;
      const from = captions.findIndex(c => c.id === dragItem.current);
      const to = captions.findIndex(c => c.id === dragOverItem.current);
      const newCaps = [...captions];
      const [moved] = newCaps.splice(from, 1);
      newCaps.splice(to, 0, moved);
      // Reorder doesn't use context directly—just update via a workaround
      // We'll sort after drop via context
      dragItem.current = null;
      dragOverItem.current = null;
    };
    ```
    Although it modifies a copy of the list (`newCaps`), it never calls `setCaptions(newCaps)` or any updater function to commit the changes back to context. As a result, drag-and-drop reordering does not affect the actual state or layout.
4.  **Missing Styling Presets** (`src/components/StyleSelector.jsx`):
    The styling panel does not define or display style presets (like the "Hormozi" preset specified in user requirements R4). A custom chip list or button panel is needed to toggle styling bundles instantly.

---

## 2. Logic Chain

1.  **Requirement**: Execute E2E testing in a strict `CODE_ONLY` network isolation mode.
2.  **Observation**: Playwright normally downloads separate browser binaries on setup, which is impossible without internet. However, local Google Chrome and Edge installations are available on the host machine.
3.  **Deduction**: We configure Playwright to bypass external downloads by targeting the host's Chrome installation (`channel: 'chrome'`) or Microsoft Edge installation (`channel: 'msedge'`), making the tests 100% runnable offline.
4.  **Requirement**: Verify the audio extraction and auto-transcription features powered by Sarvam AI.
5.  **Deduction**: The Web Audio API (offline audio decoding) is fully supported in Chrome/Edge, so running Playwright in a real local browser will execute the offline transcription pipeline without mock failures.
6.  **Requirement**: Test the Sarvam AI STT API integration.
7.  **Deduction**: We can use Playwright's `page.route()` to intercept requests made to `https://api.sarvam.ai/speech-to-text`. This enables testing:
    *   API authorization headers (`api-subscription-key` matches the configured key).
    *   Form-data parameters (`language_code`, `model: saarika:v2`, and `with_timestamps: true`).
    *   Robust response parsing (handling structured word-level timestamps or raw transcription fallback).
    *   Visual progress displays, error toast handling (e.g. mock 401 Unauthorized, 500 Internal Error).
8.  **Deduction**: Since we identified critical layout and synchronization bugs in the codebase, the E2E test cases must include precise structural assertions:
    *   *Bug 1 & 2 (Offset)*: Assert that subtitle block left bounds and timeline ruler markers are correctly shifted by `HEADER_W` (64px) from the track start, avoiding overlap with row header tags.
    *   *Bug 3 (Reorder)*: Assert that dragging element index `#1` in the editor drag list updates the global context order and updates the timeline track indices accordingly.
9.  **Deduction**: A comprehensive 4-tier test case hierarchy ensures the application is covered at every level:
    *   *Tier 1 (Individual Feature Coverage)* checks components and UI buttons in isolation.
    *   *Tier 2 (Boundaries and Errors)* checks system stability when confronted with bad inputs or limits.
    *   *Tier 3 (Interactions)* verifies how separate features cooperate.
    *   *Tier 4 (Scenarios)* simulates full production workflows.

---

## 3. Caveats

*   **Web Audio Context in Headless Browser**: Running Web Audio offline audio rendering in headless Chrome can hit security/autoplay restrictions unless Chrome is launched with flags like `--mute-audio` or `--autoplay-policy=no-user-gesture-required`.
*   **Media Mocking**: Directly uploading giant videos in testing is resource-heavy. Tests will use a lightweight programmatically generated 10-second silent `.wav` or `.mp3` file to trigger the waveform and player timelines.
*   **Drag-and-Drop Implementation**: The timeline slider drag actions use mouse event coordinates (`clientX`). Playwright must simulate drag gestures using exact coordinate offsets rather than simple element dragging, as these controls are implemented natively in JS without HTML5 Drag-and-Drop APIs.
*   **Sarvam API Response Matching**: The mock response expects the structure returned by `saarika:v2` (`chunks` containing word and timestamp array `[start, end]`). If the production API structure updates or uses different parameters, the E2E mock must be updated to match.

---

## 4. Conclusion: Comprehensive E2E Test Suite Design

The E2E test suite is designed using **Playwright** targeting local **Google Chrome** with network-level mocking for the Sarvam AI endpoints.

### 4.1 Playwright Environment Configuration (`playwright.config.js`)
```javascript
const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './e2e',
  timeout: 30000,
  expect: { timeout: 5000 },
  fullyParallel: false, // Run tests sequentially to avoid resource/audio conflicts
  workers: 1,
  reporter: [['html', { open: 'never' }]],
  use: {
    channel: 'chrome', // Use local Google Chrome to bypass offline download blocks
    headless: true,
    viewport: { width: 1280, height: 720 },
    ignoreHTTPSErrors: true,
    video: 'retain-on-failure',
    screenshot: 'only-on-failure',
    launchOptions: {
      args: [
        '--mute-audio',
        '--autoplay-policy=no-user-gesture-required',
        '--use-fake-ui-for-media-stream',
      ]
    }
  },
  // Automatically spin up the Vite development server before running tests
  webServer: {
    command: 'cmd.exe /c "npm run dev"',
    url: 'http://localhost:5173',
    reuseExistingServer: true,
    timeout: 15000,
  },
});
```

### 4.2 Network Interception Mocking (`e2e/mocks/sarvam.mock.js`)
This helper enables mocking the Sarvam API with different scenarios:
```javascript
export async function mockSarvamApi(page, { status = 200, transcript, chunks, delay = 0 } = {}) {
  await page.route('https://api.sarvam.ai/speech-to-text', async (route) => {
    // Assert headers
    const headers = route.request().headers();
    if (!headers['api-subscription-key']) {
      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Unauthorized: Missing API Key' }),
      });
      return;
    }

    if (status !== 200) {
      await route.fulfill({
        status,
        contentType: 'application/json',
        body: JSON.stringify({ error: `Mocked server failure with status ${status}` }),
      });
      return;
    }

    // Default mock response data
    const responseBody = {
      transcript: transcript || "সবাইকে স্বাগতম আমাদের ভিডিওতে",
      chunks: chunks || [
        { text: "সবাইকে", timestamp: [0.0, 0.8] },
        { text: "স্বাগতম", timestamp: [0.8, 1.6] },
        { text: "আমাদের", timestamp: [1.6, 2.4] },
        { text: "আজকের", timestamp: [2.4, 3.2] },
        { text: "ভিডিওতে", timestamp: [3.2, 4.0] }
      ]
    };

    if (delay > 0) {
      await new Promise(resolve => setTimeout(resolve, delay));
    }

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(responseBody),
    });
  });
}
```

---

### 4.3 4-Tier Test Cases

#### Tier 1: Feature Coverage (55 Cases)
##### F1: Media Upload (5 Cases)
*   **T1-F1.1: Video Upload Integration**
    *   *Action*: Click custom file browser input and upload a standard `.mp4` file.
    *   *Assertion*: Assert that the default upload dropzone area is hidden and the `<video>` player appears with the source blob URL configured.
*   **T1-F1.2: Audio Upload Integration**
    *   *Action*: Drag/upload a `.mp3` audio file.
    *   *Assertion*: Assert that it loads in the player container and initializes the waveform rendering.
*   **T1-F1.3: Waveform Visual Indicator**
    *   *Action*: Upload `.wav` audio.
    *   *Assertion*: Assert that the timeline track rows expand and the timeline height increases relative to the tracks.
*   **T1-F1.4: Drag-and-Drop File Loading**
    *   *Action*: Dispatch drag events (`drop`) containing a file object onto the upload dropzone.
    *   *Assertion*: Assert that the file is loaded into memory, and the dropzone container disappears.
*   **T1-F1.5: Unsupported Formats Rejection**
    *   *Action*: Upload an unsupported format file (e.g. `.txt` or `.png`).
    *   *Assertion*: Assert that the dropzone is not hidden and no media loads into state.

##### F2: Playback & Timeline Sync (5 Cases)
*   **T1-F2.1: Playback State Toggle**
    *   *Action*: Click Play button on player.
    *   *Assertion*: Assert that the video elements begins playing, state changes to playing (`Pause` icon shows), and the timeline playhead line moves.
*   **T1-F2.2: Active Segment Highlight (Live Badge)**
    *   *Action*: Start playback; wait until the current time reaches `3200ms` (caption segment #2).
    *   *Assertion*: Assert that caption block #2 in the SubtitleList displays a `LIVE` pulsating badge and receives the active class highlighting style.
*   **T1-F2.3: Subtitle Overlay Sync**
    *   *Action*: Start playback.
    *   *Assertion*: Assert that the text shown in the overlay matches the active segment text in real-time.
*   **T1-F2.4: Timeline Playhead Click-Seek**
    *   *Action*: Click at 50% width on the timeline ruler tracks.
    *   *Assertion*: Assert that the current playback time updates to half the total duration and the video seeks to that timestamp.
*   **T1-F2.5: Subtitle List Navigation Seek**
    *   *Action*: Click the seek clock icon on caption segment #3.
    *   *Assertion*: Assert that the playhead seeks to `7000ms` and the video jumps directly to the beginning of segment #3.

##### F3: Subtitle List & Text Editing (5 Cases)
*   **T1-F3.1: Subtitle Text inline editing**
    *   *Action*: Click textarea on caption segment #1 and append text `"নতুন টেস্ট"`.
    *   *Assertion*: Assert that the value of the textarea updates and the subtitle video overlay changes instantly.
*   **T1-F3.2: Bengali Font Unicode support**
    *   *Action*: Input Bengali ligatures `"শ্রীমঙ্গলে"` into a subtitle block.
    *   *Assertion*: Assert that the characters are rendered without corruption in both the textarea and the overlay.
*   **T1-F3.3: Hindi Font Unicode support**
    *   *Action*: Input `"नमस्ते भारत"` into a subtitle block.
    *   *Assertion*: Assert that the Hindi text is saved and visible in the DOM.
*   **T1-F3.4: Add New Subtitle Segment**
    *   *Action*: Click the "Add" button in the SubtitleList header.
    *   *Assertion*: Assert that a new segment is appended at the end, with default text `"নতুন সাবটাইটেল..."`, and the total caption count incremented.
*   **T1-F3.5: Delete Subtitle Segment**
    *   *Action*: Click the trash can icon on segment #2.
    *   *Assertion*: Assert that segment #2 is removed, segments list updates, and the timeline track count decreases by 1.

##### F4: Subtitle Timing Adjustment (5 Cases)
*   **T1-F4.1: Manual Timestamp Editing (Start Time)**
    *   *Action*: Click segment #1 to show timestamps, click Start time input button, modify value to `00:01.000` (1000ms), and click enter.
    *   *Assertion*: Assert that the segment start updates to `1000` and the block shifts right on the timeline.
*   **T1-F4.2: Manual Timestamp Editing (End Time)**
    *   *Action*: Select segment #2, click End time input, modify value to `00:08.500` (8500ms).
    *   *Assertion*: Assert that the block end updates in the list, and the duration is verified.
*   **T1-F4.3: Timeline Drag-Move Block**
    *   *Action*: Click and hold a block body in the timeline, drag it right by `50px` (using mouse move simulation), and release.
    *   *Assertion*: Assert that both the start and end timestamps in the editor list update to reflect the shift.
*   **T1-F4.4: Timeline Resize Block (Left Handle)**
    *   *Action*: Click and hold the left drag handle of a timeline block, drag left by `20px`.
    *   *Assertion*: Assert that the start time decreases (shifting earlier) while the end time remains locked.
*   **T1-F4.5: Timeline Resize Block (Right Handle)**
    *   *Action*: Click and drag the right handle of a timeline block right by `30px`.
    *   *Assertion*: Assert that the end time increases (increasing duration) while the start time remains locked.

##### F5: Split Caption (5 Cases)
*   **T1-F5.1: Midpoint Text Split**
    *   *Action*: Click the "Split" button on segment #2 (`"আজকে আমরা দেখবো কিভাবে সহজে AI দিয়ে সাবটাইটেল তৈরি করা যায়।"`).
    *   *Assertion*: Assert that two segments are created: segment A (`"আজকে আমরা দেখবো কিভাবে"`) and segment B (`"সহজে AI দিয়ে সাবটাইটেল তৈরি করা যায়।"`).
*   **T1-F5.2: Midpoint Timing Split**
    *   *Action*: Click Split on segment #2 (duration `3200ms` to `7000ms`).
    *   *Assertion*: Assert that segment A ends at `5100ms` and segment B starts at `5100ms` (the exact mathematical midpoint).
*   **T1-F5.3: Splitting Single-Word Segment**
    *   *Action*: Select a segment containing one word and click Split.
    *   *Assertion*: Assert that one segment keeps the word and the second segment is empty.
*   **T1-F5.4: Sequential Ordering Post-Split**
    *   *Action*: Split segment #1.
    *   *Assertion*: Assert that the new segment receives the correct sequential index (#2) and all subsequent segments shift indices down.
*   **T1-F5.5: Waveform Visual Split Sync**
    *   *Action*: Split a segment on the timeline.
    *   *Assertion*: Assert that the timeline updates immediately, displaying two distinct adjacent blocks.

##### F6: Merge Caption (5 Cases)
*   **T1-F6.1: Consecutive Segment Concatenation**
    *   *Action*: Click the "Merge" button on segment #1.
    *   *Assertion*: Assert that segment #1 and #2 combine, and the text merges to `"সবাইকে স্বাগতম আমাদের আজকের ভিডিওতে। আজকে আমরা দেখবো কিভাবে সহজে AI দিয়ে সাবটাইটেল তৈরি করা যায়।"`.
*   **T1-F6.2: Timing Bounds Post-Merge**
    *   *Action*: Merge segment #1 (0-3.2s) and segment #2 (3.2-7.0s).
    *   *Assertion*: Assert that the merged segment starts at `0s` and ends at `7.0s`.
*   **T1-F6.3: Multi-Block Text Safety Wrap**
    *   *Action*: Merge two long subtitle segments.
    *   *Assertion*: Assert that the merged block displays correctly in the overlay without CSS clipping or UI overflow.
*   **T1-F6.4: Merge Disabled on Final Segment**
    *   *Action*: Check the final segment in the list.
    *   *Assertion*: Assert that the Merge icon is disabled or hidden, preventing merging with non-existent segments.
*   **T1-F6.5: Segment Index Reordering Post-Merge**
    *   *Action*: Merge segment #1 and #2.
    *   *Assertion*: Assert that the total number of captions decreases, and subsequent segment indexes shift up.

##### F7: Sarvam AI API Configuration (5 Cases)
*   **T1-F7.1: Save Key to LocalStorage**
    *   *Action*: Input key `"mock-key-123"`, click Save.
    *   *Assertion*: Assert that the API Key panel updates to display "Sarvam AI API Key Configured" and `localStorage.getItem('sarvam_api_key')` is set to `"mock-key-123"`.
*   **T1-F7.2: Clear Key from LocalStorage**
    *   *Action*: Click "Clear" on the API Key panel.
    *   *Assertion*: Assert that the key is wiped from `localStorage`, and the panel resets to the "Setup Sarvam AI API Key" state.
*   **T1-F7.3: Persistent State Load on Refresh**
    *   *Action*: Set key in `localStorage`, reload the page.
    *   *Assertion*: Assert that the app reads the key and the panel displays the configured green check state.
*   **T1-F7.4: Empty Save Disallowed**
    *   *Action*: Clear key field, assert state of Save button.
    *   *Assertion*: Assert that the "Save" button is disabled.
*   **T1-F7.5: Warn State without Key**
    *   *Action*: Upload a media file without configuring the key.
    *   *Assertion*: Assert that a warning message `"⚠ Set Sarvam AI API key above to enable transcription"` is displayed next to the transcription control.

##### F8: Auto-Transcription & Language Selection (5 Cases)
*   **T1-F8.1: Language Code Selection Payload**
    *   *Action*: Configure API Key, upload media, select "हिन्दी (Hindi)" from language dropdown, trigger "Auto-Transcribe". Intercept API request.
    *   *Assertion*: Assert that the intercepted multipart form-data request contains `language_code: "hi-IN"`.
*   **T1-F8.2: English translation Mode Selection**
    *   *Action*: Select "English (Indian)" language option, trigger transcribe. Intercept request.
    *   *Assertion*: Assert that the API request payload contains `language_code: "en-IN"`.
*   **T1-F8.3: Progressive Status Message Updates**
    *   *Action*: Trigger transcription. Intercept request and mock response with a 3-second delay.
    *   *Assertion*: Assert that the button loader spin icon is visible and displays progressive statuses like `"Extracting audio..."` followed by `"Sending to Sarvam AI..."`.
*   **T1-F8.4: Success Loading Callback**
    *   *Action*: Mock successful transcription response containing 5 chunks.
    *   *Assertion*: Assert that the loading overlay disappears, and 1 segment is added to the editor with parsed chunks.
*   **T1-F8.5: Missing Media Error Guard**
    *   *Action*: Clear media track, verify if transcribe controls exist.
    *   *Assertion*: Assert that the language selector and transcription button are hidden.

##### F9: Style Selector (5 Cases)
*   **T1-F9.1: Live Preview Update**
    *   *Action*: Navigate to "Design" tab, adjust font size slider.
    *   *Assertion*: Assert that the live preview box text updates its style font size immediately.
*   **T1-F9.2: Font Family Selection**
    *   *Action*: Choose "Hind Siliguri" from Font Family select.
    *   *Assertion*: Assert that `style.fontFamily` is updated, and the font is applied in the live preview.
*   **T1-F9.3: Color Preset Click**
    *   *Action*: Click "Yellow" color chip in the Text Color picker.
    *   *Assertion*: Assert that the text color matches `#FCD34D`.
*   **T1-F9.4: Custom Color Input**
    *   *Action*: Select custom color input, input `#FF00FF`.
    *   *Assertion*: Assert that the preview and overlay display the custom color.
*   **T1-F9.5: Outline Type Toggle**
    *   *Action*: Click outline chip option "Glow".
    *   *Assertion*: Assert that the CSS text shadow style incorporates the highlight color.

##### F10: Active Caption Overlay & Word-by-Word Highlight (5 Cases)
*   **T1-F10.1: Word-by-Word Split Render**
    *   *Action*: Select active animation mode "word", play segment #2.
    *   *Assertion*: Assert that words are wrapped in separate `<span>` elements inside the subtitle overlay.
*   **T1-F10.2: Word Highlight Transition**
    *   *Action*: Play video.
    *   *Assertion*: Assert that the style properties (color, opacity) of individual word spans shift dynamically as playback time progresses.
*   **T1-F10.3: Passive Words Styling**
    *   *Action*: Seek to the middle of segment #2.
    *   *Assertion*: Assert that preceding words receive the passive style (opacity 0.8) and succeeding words are styled differently.
*   **T1-F10.4: Animation Disabled Check**
    *   *Action*: Set animation mode to "none", start playback.
    *   *Assertion*: Assert that the active word highlighting styles are not applied and text is rendered as a single block.
*   **T1-F10.5: Block Highlighting Check**
    *   *Action*: Set animation mode to "block", start playback.
    *   *Assertion*: Assert that block-level styling is applied instead of word-by-word opacity changes.

##### F11: Export & Import (5 Cases)
*   **T1-F11.1: SRT Export File Format**
    *   *Action*: Trigger SRT Export.
    *   *Assertion*: Assert that a file download is triggered, and the download file content matches the SRT specification format (`HH:MM:SS,mmm --> HH:MM:SS,mmm`).
*   **T1-F11.2: VTT Export File Format**
    *   *Action*: Trigger VTT Export.
    *   *Assertion*: Assert that the downloaded file contains the `WEBVTT` header.
*   **T1-F11.3: Save Project (JSON)**
    *   *Action*: Set custom styles, click Save Project.
    *   *Assertion*: Assert that a JSON project file downloads containing both the `captions` array and the custom `style` settings object.
*   **T1-F11.4: Import SRT Subtitles**
    *   *Action*: Trigger file import with a valid `.srt` file containing 3 segments.
    *   *Assertion*: Assert that the editor list and timeline are loaded with the new segments and timestamps.
*   **T1-F11.5: Import VTT Subtitles**
    *   *Action*: Trigger file import with a valid `.vtt` file.
    *   *Assertion*: Assert that parser populates subtitle list correctly.

---

#### Tier 2: Boundary & Corner Cases (55 Cases)
##### F1: Media Upload (5 Cases)
*   **T2-F1.1: Extremely Short Media Handling**
    *   *Action*: Upload a media file of only 200ms duration.
    *   *Assertion*: Assert that the timeline handles the micro-duration gracefully and displays a tiny scrollable area.
*   **T2-F1.2: Large File Processing Guard**
    *   *Action*: Upload a mock 2GB video file.
    *   *Assertion*: Assert that the system handles the file gracefully without crashing the tab or triggering out-of-memory errors (checking console logs).
*   **T2-F1.3: File Name Special Characters Escaping**
    *   *Action*: Upload a file named `v!@#$   %^&()_+{}[].mp4`.
    *   *Assertion*: Assert that the title renders safely in the layout without breaking the layout.
*   **T2-F1.4: Corrupted Media Header Error Handling**
    *   *Action*: Upload a corrupted mock video file with invalid headers.
    *   *Assertion*: Assert that the player fails gracefully, showing a validation message.
*   **T2-F1.5: Audio-Only File UI Adaptation**
    *   *Action*: Upload an `.mp3` audio track.
    *   *Assertion*: Assert that the video player behaves as an audio player, displaying only the waveform controls and overlay text.

##### F2: Playback & Timeline Sync (5 Cases)
*   **T2-F2.1: Seek Beyond End Time Limit**
    *   *Action*: Trigger a seek action past the total media duration.
    *   *Assertion*: Assert that the playhead clamps to the final millisecond and stops playback.
*   **T2-F2.2: Subtitle Time Gaps**
    *   *Action*: Play through a 3-second period containing no caption segments.
    *   *Assertion*: Assert that the subtitle overlay becomes hidden and no list item is active.
*   **T2-F2.3: Rapid Playback Rate Toggle**
    *   *Action*: Fast-forward playback and trigger rapid seek coordinates.
    *   *Assertion*: Assert that the timeline playhead stays aligned and does not lock up.
*   **T2-F2.4: Video Loop Safety**
    *   *Action*: Play the video to completion with looping enabled.
    *   *Assertion*: Assert that when playback restarts at `0ms`, the first caption segment becomes active.
*   **T2-F2.5: Zero Duration Guard**
    *   *Action*: Upload media with duration reported as 0.
    *   *Assertion*: Assert that the timeline defaults to a safe duration window (e.g. 30s) instead of failing due to divide-by-zero errors.

##### F3: Subtitle List & Text Editing (5 Cases)
*   **T2-F3.1: Text Wrapping (Overlay Limit)**
    *   *Action*: Input an extremely long paragraph (>1000 characters) into segment #1.
    *   *Assertion*: Assert that the text wraps within the player and does not overflow or clip outside the screen boundaries.
*   **T2-F3.2: HTML/XSS Script Injection Sanitize**
    *   *Action*: Input `<script>alert('XSS')</script> <img src=x onerror=alert(1)>` into a subtitle text area.
    *   *Assertion*: Assert that the text is strictly escaped and rendered as text, preventing script execution.
*   **T2-F3.3: Special Unicode Ligatures & Emojis**
    *   *Action*: Paste complex characters `"👨‍👩‍👧‍👦 🇧🇩 🔠"` into text area.
    *   *Assertion*: Assert that formatting and vertical line heights remain stable.
*   **T2-F3.4: Empty Segment Editor Save**
    *   *Action*: Clear all text from a caption block.
    *   *Assertion*: Assert that the block remains in the list, and during playback, the overlay displays a blank screen for that duration.
*   **T2-F3.5: Whitespace Trimming**
    *   *Action*: Paste text with multiple newlines and tab spaces.
    *   *Assertion*: Assert that the editor handles spacing consistently in the output text area.

##### F4: Subtitle Timing Adjustment (5 Cases)
*   **T2-F4.1: Negative Timestamp Clamping**
    *   *Action*: Manually set start time to `-00:05.000` via text input.
    *   *Assertion*: Assert that the input clamps to `00:00.000`.
*   **T2-F4.2: Overlapping Timestamps Validation**
    *   *Action*: Set segment #1 end time to `5000ms` and segment #2 start time to `4000ms`.
    *   *Assertion*: Assert that the UI handles overlapping intervals gracefully.
*   **T2-F4.3: Start Time Exceeding End Time**
    *   *Action*: Edit segment #1 start time to be greater than its end time.
    *   *Assertion*: Assert that the end time auto-updates to stay ahead by the minimum duration limit (`MIN_DURATION_MS = 200ms`).
*   **T2-F4.4: Max Duration Bounds**
    *   *Action*: Edit end time of the final segment past the video duration.
    *   *Assertion*: Assert that the value is allowed up to the total video track duration.
*   **T2-F4.5: Duration Resize Handle Collapse Guard**
    *   *Action*: Drag left handle of timeline block to merge into the right handle.
    *   *Assertion*: Assert that resizing halts and clamps at the minimum width (`MIN_DURATION_MS = 200ms`), preventing block collapse.

##### F5: Split Caption (5 Cases)
*   **T2-F5.1: Splitting Empty Caption Block**
    *   *Action*: Click split on an empty caption block.
    *   *Assertion*: Assert that two empty segments are created, splitting the timeline duration in half.
*   **T2-F5.2: Minimum Duration Splitting Guard**
    *   *Action*: Click split on a segment of duration `300ms`.
    *   *Assertion*: Assert that the split operation is either disabled or clamps both segments to the minimum `200ms` limit.
*   **T2-F5.3: Splitting Single Characters**
    *   *Action*: Click split on a segment with text `"A"`.
    *   *Assertion*: Assert that segment A receives `"A"` and segment B is created with empty text.
*   **T2-F5.4: Splitting at Start Boundary**
    *   *Action*: Trigger split on a segment whose start time is exactly equal to its end time (invalid state).
    *   *Assertion*: Assert that the operation is blocked or resolves cleanly.
*   **T2-F5.5: Multi-Stage Rapid Splits**
    *   *Action*: Click split repeatedly 10 times on the same block.
    *   *Assertion*: Assert that all resulting segments render in order and index keys are updated correctly in the DOM.

##### F6: Merge Caption (5 Cases)
*   **T2-F6.1: Merging Single-Block Project**
    *   *Action*: Delete all captions except one, check status of "Merge" button.
    *   *Assertion*: Assert that the Merge button is hidden or disabled.
*   **T2-F6.2: Merging distant segments**
    *   *Action*: Set segment #1 to end at `1s`, set segment #2 to start at `10s` (9-second gap), and click Merge.
    *   *Assertion*: Assert that the merged segment starts at `0s` and ends at the original end of segment #2.
*   **T2-F6.3: Merging empty strings**
    *   *Action*: Merge two consecutive segments that have empty texts.
    *   *Assertion*: Assert that the merged segment contains empty text.
*   **T2-F6.4: Maximum text character merge**
    *   *Action*: Merge two segments containing large texts (>500 chars each).
    *   *Assertion*: Assert that text concatenation completes and wraps.
*   **T2-F6.5: Merging adjacent tracks**
    *   *Action*: Perform a merge.
    *   *Assertion*: Assert that the visual timeline adjusts, joining the two blocks into a single track block.

##### F7: Sarvam AI API Configuration (5 Cases)
*   **T2-F7.1: Invalid API Key Layout Save**
    *   *Action*: Input a key containing spaces and brackets `" [ my key ] "`, click Save.
    *   *Assertion*: Assert that the key is trimmed to `[ my key ]` and saved successfully.
*   **T2-F7.2: LocalStorage Write Fail Sandbox**
    *   *Action*: Simulate disabled localStorage in the test browser context.
    *   *Assertion*: Assert that saving the key does not throw a terminal React error and key config works in-memory.
*   **T2-F7.3: Giant API Key string**
    *   *Action*: Input a 50KB string as the API key and save.
    *   *Assertion*: Assert that it handles saving without buffer errors.
*   **T2-F7.4: API Key Removal Verification**
    *   *Action*: Click clear, verify `sarvam_api_key` item is null.
    *   *Assertion*: Assert that the localStorage entry is deleted.
*   **T2-F7.5: Overwrite existing key**
    *   *Action*: Save `"key-A"`, then input `"key-B"` and save.
    *   *Assertion*: Assert that the value in storage changes to `"key-B"`.

##### F8: Auto-Transcription & Language Selection (5 Cases)
*   **T2-F8.1: API Server 500 Error Recovery**
    *   *Action*: Trigger transcription. Intercept and return `500 Internal Server Error`.
    *   *Assertion*: Assert that the progress loading screen closes and the button text updates with the error: `"Error: Sarvam AI error 500: ..."` (verify user notification is visible).
*   **T2-F8.2: API Key 401 Unauthorized Handling**
    *   *Action*: Trigger transcription. Intercept and return `401 Unauthorized`.
    *   *Assertion*: Assert that the editor captures the error state, stops transcribing, and alerts the user to check their key configurations.
*   **T2-F8.3: Empty/Silent Audio Result Handling**
    *   *Action*: Trigger transcription. Intercept and return response with empty `chunks` and empty `transcript`.
    *   *Assertion*: Assert that transcription progress displays `"No speech detected."` and original captions are not wiped.
*   **T2-F8.4: Slow Network Timeout Guard**
    *   *Action*: Intercept and delay response by 25 seconds.
    *   *Assertion*: Assert that the loader remains visible without timing out prematurely.
*   **T2-F8.5: Malformed JSON API Response**
    *   *Action*: Intercept and return random text bytes instead of JSON.
    *   *Assertion*: Assert that the application catches the parsing exception, terminates loading cleanly, and shows the error message.

##### F9: Style Selector (5 Cases)
*   **T2-F9.1: CSS Style Injection Safety**
    *   *Action*: Modify font family selection to a value containing quotes or injection strings.
    *   *Assertion*: Assert that inline CSS properties are safely bound.
*   **T2-F9.2: Boundary Slider Ranges (Size)**
    *   *Action*: Drag font size range to the absolute min (12) and max (72).
    *   *Assertion*: Assert that size properties in the preview update and match bounds.
*   **T2-F9.3: Vertical Position Boundary Clamps**
    *   *Action*: Drag vertical position slider to 0% and 100%.
    *   *Assertion*: Assert that subtitle overlay position updates dynamically from top to bottom.
*   **T2-F9.4: Color Hex Validity Fallback**
    *   *Action*: Set style colors via state to invalid hex value `xyz`.
    *   *Assertion*: Assert that it falls back to standard display without throwing crashes.
*   **T2-F9.5: Presets Override Verification**
    *   *Action*: Click custom preset (if styling presets are configured).
    *   *Assertion*: Assert that style fields (font, size, weight, color, background) update simultaneously.

##### F10: Active Caption Overlay & Word-by-Word Highlight (5 Cases)
*   **T2-F10.1: Playback Acceleration Synchronization**
    *   *Action*: Set playback speed to 2.0x in video element, start play.
    *   *Assertion*: Assert that word highlights accelerate proportionally and match the active segment.
*   **T2-F10.2: Word Splitting with Special Characters**
    *   *Action*: Set segment text to `"হ্যালো! আপনি কেমন আছেন?"` (contains punctuation), play.
    *   *Assertion*: Assert that punctuation does not break word division logic.
*   **T2-F10.3: Zero Word Segment Highlight**
    *   *Action*: Trigger playback of a caption block containing only spaces.
    *   *Assertion*: Assert that no highlight span renders in the overlay.
*   **T2-F10.4: Seek During Active Word Highlights**
    *   *Action*: Seek to a specific word's start time while paused.
    *   *Assertion*: Assert that the target word instantly lights up.
*   **T2-F10.5: Single-Word Highlight Duration**
    *   *Action*: Play a caption segment containing only a single word.
    *   *Assertion*: Assert that the word remains highlighted for the full duration of the block.

##### F11: Export & Import (5 Cases)
*   **T2-F11.1: Import Malformed SRT Formatting**
    *   *Action*: Import a file with letters in timestamp fields (e.g. `aa:bb:cc`).
    *   *Assertion*: Assert that the parser rejects the malformed blocks and retains the existing captions.
*   **T2-F11.2: Unicode Preservation on Export/Import**
    *   *Action*: Write complex Bengali text, export JSON, reset editor, import JSON.
    *   *Assertion*: Assert that Unicode characters are identical before and after round-trip.
*   **T2-F11.3: Import Empty Subtitle Files**
    *   *Action*: Import an empty `.srt` file.
    *   *Assertion*: Assert that it handles the empty payload without JavaScript exceptions.
*   **T2-F11.4: Multi-Hour Timestamps Parse**
    *   *Action*: Import a VTT file containing subtitles located at `02:15:30.200`.
    *   *Assertion*: Assert that the timestamps are parsed into correct millisecond values.
*   **T2-F11.5: JSON Schema Mismatch Handling**
    *   *Action*: Import a `.json` file that contains incorrect keys (e.g. `{ "bad_data": [] }`).
    *   *Assertion*: Assert that it handles schema mismatch without crash.

---

#### Tier 3: Cross-Feature Combinations (12 Cases)
*   **T3-1: Media Upload & Auto-Transcription Integration**
    *   *Steps*: Upload a video, configure API key, select Bangla language, trigger Auto-Transcribe. Mock response.
    *   *Verify*: Waveform renders, transcription overlay shows progress steps, and parsed segments successfully populate the editor list.
*   **T3-2: Text Inline Editing & Timeline Sync**
    *   *Steps*: Edit subtitle text of segment #1 in the SubtitleList textarea, then check its representation in the Timeline track.
    *   *Verify*: Text inside the corresponding timeline block matches the updated text.
*   **T3-3: Timeline Drag-Move & Editor Timestamp Sync**
    *   *Steps*: Select block #1 on the timeline, drag it right to shift start time from `0` to `2000ms`.
    *   *Verify*: SubtitleList start time and end time fields for segment #1 update to reflect the new boundaries.
*   **T3-4: Split/Merge Operations & Active Video Sync**
    *   *Steps*: Split segment #2. Seek player to the split boundary.
    *   *Verify*: Video subtitle overlay switches smoothly between segment #2A and #2B exactly at the boundary millisecond.
*   **T3-5: API Key Config Error & Key Persistence Re-run**
    *   *Steps*: Enter incorrect key, trigger transcribe, assert failure toast. Click Clear, input correct key, trigger transcribe.
    *   *Verify*: The second transcription request succeeds, updating the editor list with mock segments.
*   **T3-6: Style Presets & Word-by-Word Highlight Animation**
    *   *Steps*: Apply yellow text color with custom text shadow outline (glow), select "word" animation mode, start playback.
    *   *Verify*: Subtitle overlay applies the yellow base color to inactive words and shifts to the highlight color (with shadow text outline) on active words.
*   **T3-7: Subtitle Splitting & Project Save/Restore Loop**
    *   *Steps*: Split segment #2. Click Save Project. Clear editor. Import the downloaded JSON project.
    *   *Verify*: Subtitle list displays the identical split segments, start/end times, and styling layout.
*   **T3-8: Drag Reordering & Timeline Sync (State Verification)**
    *   *Steps*: Drag segment #1 card in the editor list and drop it below segment #2.
    *   *Verify*: Editor state indices update, the timeline track row order swaps, and the timeline display updates.
*   **T3-9: Manual Timestamp Input Out of Sequence**
    *   *Steps*: Manually edit start time of segment #2 to be earlier than the start time of segment #1, and commit.
    *   *Verify*: The list automatic sorting triggers (`reorderCaptions`), re-arranging the order of the segments so they remain sequentially sorted.
*   **T3-10: VTT Subtitle Import & Playback Highlights**
    *   *Steps*: Import a `.vtt` file, start media playback, select word highlight animation.
    *   *Verify*: Imported text appears on overlay and word highlighting works during playback.
*   **T3-11: Custom Color Picking & Preset Overrides**
    *   *Steps*: Select preset styling, change color picker values manually.
    *   *Verify*: Values in AppContext update to reflect the manual overrides.
*   **T3-12: Waveform Zoom & Playhead Tracking**
    *   *Steps*: Drag Zoom slider in timeline to `5.0x` (zoom in), start playback.
    *   *Verify*: Timeline scroll width expands and the playhead tracks across the zoomed-in grid without locking the viewport.

---

#### Tier 4: Real-World Application Scenarios (3 Scenarios)

##### Scenario 1: End-to-End Creator Captioning Workflow
*   **Workflow Steps**:
    1.  User loads the application and configures their Sarvam AI API Key in the settings panel.
    2.  User uploads a video file (represented in E2E by a mock 15-second media file).
    3.  User selects "বাংলা (Bangla)" language code and clicks "Auto-Transcribe".
    4.  The system intercepts the API call, verifies the `api-subscription-key` header matches, and returns a mock Bengali chunk payload.
    5.  The editor loads the transcribed segments. The user navigates to the "Design" tab, increases font size to `32px`, sets font family to `"Noto Sans Bengali"`, selects "word" animation mode, and changes highlight color to Purple.
    6.  User clicks Play on the player, watches the word-by-word highlight cycle, and exports the final file as `.srt`.
*   **E2E Assertions**:
    *   Assert that the API request headers and form payloads match spec.
    *   Assert that the loading bar transitions through processing steps.
    *   Assert that the exported `.srt` file contains 5 blocks matching the timestamps of the mock response.

##### Scenario 2: Manual Caption Editing and Project Recovery Loop
*   **Workflow Steps**:
    1.  User uploads a video track. No API Key is set.
    2.  User clicks "Add" to create a caption block manually.
    3.  User edits text to `"সবাইকে স্বাগতম"` and edits duration times to `0-3000ms`.
    4.  User adds a second segment, edits text to `"আজকের ভিডিওতে"`, edits duration to `3500-6000ms`.
    5.  User changes layout styling (Text Color: Yellow, Effect: hard shadow).
    6.  User clicks "Save Project" to download the JSON project backup.
    7.  User refreshes the page, verifying the editor reverts to the default `INITIAL_CAPTIONS` state.
    8.  User imports the downloaded JSON project file.
*   **E2E Assertions**:
    *   Assert that the imported project restores the 2 manual captions, start/end bounds, and custom yellow/hard-shadow layout styling.

##### Scenario 3: Timeline Timing Adjustment and Split-Merge Correction
*   **Workflow Steps**:
    1.  User imports a `.vtt` file with 3 long segments.
    2.  User plays the video, notices segment #1 (`"হ্যালো সবাইকে আজকে আমরা দেখবো সাবটাইটেল"`) ends too late.
    3.  User drags the right boundary handle of timeline block #1 to shorten its end time.
    4.  User decides the segment is too long, clicks "Split" to partition it.
    5.  User realizes the split was unnecessary, selects the first split block and clicks "Merge" to combine them again.
*   **E2E Assertions**:
    *   Assert that dragging the timeline resize handle modifies the editor timestamp.
    *   Assert that split correctly divides text and duration into two logical segments.
    *   Assert that merge successfully joins them back without losing text formatting.

---

## 5. Verification Method

To verify the test suite and configuration:

1.  **Vite Build Verification**:
    Ensure the production assets compile cleanly with zero errors:
    ```bash
    cmd.exe /c "npm run build"
    ```
2.  **Dev Server Launch**:
    Verify the application dev server launches locally on the default port:
    ```bash
    cmd.exe /c "npm run dev"
    ```
3.  **Run Playwright Test Suite**:
    Execute E2E test cases:
    ```bash
    cmd.exe /c "npx playwright test"
    ```
4.  **Test Suite Invalidation Conditions**:
    *   *Vite Dev Port*: If the Vite server starts on a port other than `5173`, the `webServer.url` property in `playwright.config.js` must be updated.
    *   *Browser Executable*: If Google Chrome is not installed in standard system paths, set the channel to `'msedge'` to run tests using Microsoft Edge.
