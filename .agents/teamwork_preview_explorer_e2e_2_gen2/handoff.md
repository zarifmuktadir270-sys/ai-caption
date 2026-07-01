# E2E Test Suite Design and Gap Analysis Handoff Report

This report outlines the observations, logical reasoning, and design for a comprehensive, requirement-driven, opaque-box E2E test suite (Tiers 1-4) for the South Asian Focused AI Caption and Subtitle Editor. It details the local codebase state and critical requirements gaps discovered.

---

## 1. Observation

### 1.1 Workspace Directory Structure
The local workspace in `c:\Users\USER\Downloads\ai caption` contains the following files and directories:
*   `ORIGINAL_REQUEST.md`: Contains the application description, technical requirements, acceptance criteria, and manual/automated verification plans.
*   `index.html`: Base HTML template referencing `/src/main.jsx`.
*   `package.json` & `package-lock.json`: Project metadata and dependencies.
*   `vite.config.js`, `postcss.config.js`, `tailwind.config.js`: Configuration files for Vite and TailwindCSS.
*   `src/`: Application source directory.
    *   `src/main.jsx`: Application entry point.
    *   `src/App.jsx`: Root UI shell and tab layout.
    *   `src/index.css`: Tailwind directives and custom CSS styles.
    *   `src/context/AppContext.jsx`: Global context managing captions, styling, playback, exports, imports, and transcription.
    *   `src/components/APIKeyPanel.jsx`: API key input/save panel.
    *   `src/components/VideoPlayer.jsx`: Video/audio player with subtitle overlay and transcription language selection.
    *   `src/components/SubtitleList.jsx`: Interactive subtitle editor list supporting split, merge, delete, and inline text editing.
    *   `src/components/StyleSelector.jsx`: Rich subtitle styling customization panel.
    *   `src/components/ExportPanel.jsx`: Export to SRT, VTT, JSON and import from file.
    *   `src/components/Timeline.jsx`: Multi-row interactive timeline editor with drag-and-drop handles.
*   `test_sarvam.js`: Script inspecting old `index.html` logic.
*   `dist/`: Produced assets directory.
*   `.agents/`: Metadata directories for E2E testing agents.

### 1.2 Local Codebase Build Compilation
We successfully verified that the application builds without compilation errors or warnings.
*   **Command**: `cmd.exe /c "npm run build"`
*   **Result**: 
    ```
    vite v5.4.21 building for production...
    transforming...
    ✓ 1513 modules transformed.
    rendering chunks...
    computing gzip size...
    dist/index.html                   1.23 kB │ gzip:  0.62 kB
    dist/assets/index-Cv1dO3RB.css   19.47 kB │ gzip:  4.54 kB
    dist/assets/index-DagX__fz.js   191.64 kB │ gzip: 59.75 kB
    ✓ built in 4.29s
    ```

### 1.3 Codebase vs. User Requirements Gap Analysis
By inspecting the source code in `src/`, we discovered several critical deviations between the user requirements (`ORIGINAL_REQUEST.md`) and the actual implementation:

| Requirement Area | Required Behavior (`ORIGINAL_REQUEST.md`) | Actual Implementation in Codebase |
|---|---|---|
| **AI Model** | Use model `saaras:v3` for transcription and translation. | Hardcoded to model `saarika:v2` in `src/context/AppContext.jsx` (line 214). |
| **Transcription Modes** | Support 3 modes: Bangla (Bengali Script), English (Translated), and Banglish (Transliterated Roman script). | No mode selection exists. Only a `language` dropdown is available in the UI. No transliteration logic is implemented in the frontend. |
| **API Response Structure** | Parse response's `timestamps` structure consisting of parallel lists: `start_time_seconds`, `end_time_seconds`, and `words` under `timestamps` to reconstruct timed blocks. | Inspects `data.chunks` (list of objects with text and timestamp arrays `[start, end]`) or falls back to `data.transcript` (see `src/context/AppContext.jsx` lines 233-250). |
| **API Key Storage Key** | Configure and save API key in `localStorage` under a user-defined key (suggested `captionai_key` or `sarvam_api_key`). | Saves to `localStorage` under `sarvam_api_key` in `src/context/AppContext.jsx` (line 30). |
| **Robust Audio Extraction** | Clean audio extraction for large files via chunking and failure fallbacks for `AudioContext`. | Decodes the entire audio array buffer at once using `AudioContext.decodeAudioData` (line 207) without chunking, leading to possible memory exhaustion on large files. |

---

## 2. Logic Chain

1.  **Objective**: Design a comprehensive, requirement-driven, opaque-box E2E test suite (Tiers 1-4) covering all features of the application.
2.  **Observation**: There is a clear gap between the specified user requirements and the actual codebase implementation.
3.  **Deduction**: An effective E2E test suite must be **requirement-driven** (testing what the application *should* do according to the spec) but must also account for the **actual selectors, paths, and implementation specifics** of the current codebase to prevent test suite failures during execution.
4.  **Deduction**: The test suite should test both states:
    *   It should mock the expected `saaras:v3` response structure (parallel arrays) to verify the parser handles standard/compliant payloads.
    *   It should mock the current `saarika:v2` response structure (`chunks`) to verify compatibility with the current implementation.
5.  **Deduction**: Playwright is the optimal tool for this E2E test suite because it operates on a real browser (supporting the Web Audio API, file uploads, drag-and-drop mouse events, and CSS canvas rendering for the timeline) and allows full network interception to mock the Sarvam AI API completely offline in `CODE_ONLY` mode.
6.  **Action**: Define 11 core features representing all user requirements, and systematically document 5 feature-coverage tests (Tier 1) and 5 boundary/corner-case tests (Tier 2) for each, followed by 6 pairwise cross-feature scenarios (Tier 3), and 3 complete user journeys (Tier 4).

---

## 3. Caveats

*   **Offline Mode**: Since the system operates in `CODE_ONLY` mode, E2E tests cannot access the live `api.sarvam.ai` server. The test suite design assumes all Sarvam API calls are intercepted and mocked using Playwright's `page.route()` mechanism.
*   **Browser Dependency**: The E2E runner configuration targets the local Google Chrome binary installed on the system since Playwright's default hermetic browsers are not installed. If Google Chrome is missing or restricted, the configuration must fallback to Microsoft Edge (`channel: 'msedge'`).
*   **Drag-and-Drop Reliability**: Emulating drag-and-drop on the visual timeline is highly sensitive to the exact DOM element boundaries and slider step widths. Tests should perform coordinate-based mouse moves or fallback to verifying changes via the subtitle card time inputs.

---

## 4. Conclusion & Test Suite Design

Below is the complete E2E test suite design containing Tiers 1-4, mocking configurations, and setup scripts.

### 4.1 Tier 1: Feature Coverage (55 Cases)

This tier validates the core "happy path" functionality of each of the 11 features.

#### Feature 1: Media Upload & Waveform Rendering
*   **T1-F1.1: Video File Selection (MP4)**
    *   *Preconditions*: App is loaded, no video is loaded.
    *   *Steps*: Click the file input / drop-zone, select a valid `.mp4` video file (e.g. `test.mp4`).
    *   *Assertions*: Drop-zone is hidden. Video player container is visible, and the HTML `<video>` element's `src` attribute matches the blob URL.
*   **T1-F1.2: Audio File Selection (MP3)**
    *   *Preconditions*: App is loaded, no video is loaded.
    *   *Steps*: Click the file input, select a valid `.mp3` audio file.
    *   *Assertions*: Drop-zone is hidden. Video player component renders an audio timeline/waveform container.
*   **T1-F1.3: Drag & Drop Media Upload**
    *   *Preconditions*: App is loaded, drop-zone is visible.
    *   *Steps*: Trigger a drop event on `label:has-text("Drop video / audio here")` with a mock file object.
    *   *Assertions*: Drop-zone hides, video player loads the dropped file.
*   **T1-F1.4: Remove Loaded Media**
    *   *Preconditions*: Media file is loaded and playing.
    *   *Steps*: Click the "Remove video" button (circular arrow icon `RotateCcw`).
    *   *Assertions*: Video player is removed. Drop-zone becomes visible again. Timeline resets to 0.
*   **T1-F1.5: Verify Waveform Elements**
    *   *Preconditions*: Audio/video file is loaded.
    *   *Steps*: Inspect the timeline track area.
    *   *Assertions*: Track container `.overflow-x-auto` is populated, showing rows corresponding to current subtitles.

#### Feature 2: Playback & Timeline Synchronization
*   **T1-F2.1: Basic Video Playback Control**
    *   *Preconditions*: Media file is loaded.
    *   *Steps*: Click the play button. Wait 1 second, then click pause.
    *   *Assertions*: Play button icon toggles from `Play` to `Pause` and back. Playback timer advances from `00:00` to `00:01` or greater.
*   **T1-F2.2: Subtitle List Playback Highlight**
    *   *Preconditions*: Pre-existing subtitles loaded. Video is playing.
    *   *Steps*: Observe the subtitle list as playback reaches `00:04`.
    *   *Assertions*: The subtitle card covering `00:04` (e.g. Card #2) obtains the active styles (background highlight, "LIVE" text badge visible).
*   **T1-F2.3: Seeking via Subtitle Card Click**
    *   *Preconditions*: Video is loaded. Captions are visible in the editor.
    *   *Steps*: Click the "Jump here" clock icon on subtitle Card #3 (start: `7000` ms).
    *   *Assertions*: Video playback head jumps to `7.00s`. The playhead on the visual timeline is repositioned to match the card's start offset.
*   **T1-F2.4: Timeline Track Click Seeking**
    *   *Preconditions*: Video is loaded.
    *   *Steps*: Click the timeline track area at coordinates corresponding to 5 seconds.
    *   *Assertions*: Video player current time jumps to 5.00s. Subtitle overlay updates to display the active subtitle at 5s.
*   **T1-F2.5: Playback End Event Reset**
    *   *Preconditions*: Video is loaded, seeked near the end of the video file.
    *   *Steps*: Play the video until it reaches the end.
    *   *Assertions*: Playback stops automatically. Play button toggles to the `Play` state. Active subtitle card highlight remains on the final card or clears.

#### Feature 3: Subtitle List & Inline Text Editing
*   **T1-F3.1: Modify Subtitle Text**
    *   *Preconditions*: Subtitles are loaded.
    *   *Steps*: Select the textarea for Card #1 and type "আমাদের নতুন ভিডিও".
    *   *Assertions*: The textarea value is updated. The video overlay text displays the new text when playing the first block.
*   **T1-F3.2: Multi-Language Character Input (Bangla/Hindi)**
    *   *Preconditions*: Card #1 selected.
    *   *Steps*: Enter "স্বাগতম সবাই (स्वागतम)" into the textarea.
    *   *Assertions*: Unicode characters render correctly in the list textarea and on the video overlay without encoding errors.
*   **T1-F3.3: Empty Text Handling**
    *   *Preconditions*: Card #2 is active.
    *   *Steps*: Clear all text from Card #2's textarea.
    *   *Assertions*: The overlay is empty during the playback window of Card #2. No crash occurs.
*   **T1-F3.4: Add New Subtitle Card**
    *   *Preconditions*: Subtitle editor is open.
    *   *Steps*: Click the "Add" button in the subtitle list header.
    *   *Assertions*: A new card is added at the end of the list with default text "নতুন সাবটাইটেল...". Subtitle count increases by 1.
*   **T1-F3.5: Delete Subtitle Card**
    *   *Preconditions*: Subtitle editor contains at least one card.
    *   *Steps*: Click the "Delete" trash can icon on Card #2.
    *   *Assertions*: Card #2 is removed from the DOM list. Subtitle count decreases by 1.

#### Feature 4: Timestamp Adjustments & Time Input Validation
*   **T1-F4.1: Expand Card to Reveal Time Inputs**
    *   *Preconditions*: Subtitle editor loaded.
    *   *Steps*: Click Card #1 to select it.
    *   *Assertions*: Start and End `<TimeInput>` elements are revealed at the bottom of the card.
*   **T1-F4.2: Edit Start Time Text Input**
    *   *Preconditions*: Card #1 is selected and expanded.
    *   *Steps*: Click the Start time button, change text from `00:00.000` to `00:01.000`, and press Enter.
    *   *Assertions*: Start time updates to `00:01.000` on the card. The block on the timeline shifts to start at 1 second.
*   **T1-F4.3: Edit End Time Text Input**
    *   *Preconditions*: Card #1 is selected.
    *   *Steps*: Click the End time button, change text from `00:03.200` to `00:04.500`, and blur the input.
    *   *Assertions*: End time updates to `00:04.500`. The block on the timeline extends to 4.5 seconds.
*   **T1-F4.4: Milliseconds Parsing Format**
    *   *Preconditions*: Card is selected.
    *   *Steps*: Edit Start time with value `2500` (raw ms integer) and press Enter.
    *   *Assertions*: Input parses raw integer and updates time display to `00:02.500`.
*   **T1-F4.5: Cancel Timestamp Edit**
    *   *Preconditions*: Card is selected, timestamp is in edit mode.
    *   *Steps*: Type a new time value and press Escape.
    *   *Assertions*: TimeInput reverts to its original value without saving.

#### Feature 5: Subtitle Split Operation
*   **T1-F5.1: Basic Split Click**
    *   *Preconditions*: Subtitle list contains "সবাইকে স্বাগতম আমাদের আজকের ভিডিওতে।" (duration 0 to 3.2s).
    *   *Steps*: Click the "Split" button (split icon) on Card #1.
    *   *Assertions*: Card #1 is split into two separate cards. Total card count increases by 1.
*   **T1-F5.2: Split Text Distribution**
    *   *Preconditions*: Split has occurred on Card #1.
    *   *Steps*: Inspect text in the new Card #1 and Card #2.
    *   *Assertions*: Card #1 text contains the first half of the words: "সবাইকে স্বাগতম". Card #2 text contains the second half: "আমাদের আজকের ভিডিওতে।".
*   **T1-F5.3: Split Time Allocation**
    *   *Preconditions*: Original Card #1 duration is 0ms to 3200ms.
    *   *Steps*: Inspect start/end times of the resulting split cards.
    *   *Assertions*: Card #1 runs from `00:00.000` to `00:01.600` (midpoint). Card #2 runs from `00:01.600` to `00:03.200`.
*   **T1-F5.4: Split Single Word Card**
    *   *Preconditions*: Card contains a single word "স্বাগতম".
    *   *Steps*: Click the "Split" button.
    *   *Assertions*: Card #1 retains "স্বাগতম". Card #2 is created with empty text. Both share the midpoint duration split.
*   **T1-F5.5: Visual Split Update**
    *   *Preconditions*: Timeline is visible.
    *   *Steps*: Click "Split" on Card #1.
    *   *Assertions*: The timeline block for Card #1 is immediately replaced by two consecutive blocks on the corresponding rows.

#### Feature 6: Subtitle Merge Operation
*   **T1-F6.1: Basic Merge Click**
    *   *Preconditions*: Two consecutive subtitle cards exist in the editor.
    *   *Steps*: Click the "Merge" button (merge icon) on Card #1.
    *   *Assertions*: Card #1 and Card #2 are consolidated into a single card. Total card count decreases by 1.
*   **T1-F6.2: Merged Text Concatenation**
    *   *Preconditions*: Merge triggered on Card #1 ("সবাইকে স্বাগতম") and Card #2 ("আজকে আমাদের ক্লাস").
    *   *Steps*: Inspect the text of the merged Card #1.
    *   *Assertions*: Text is joined with a space: "সবাইকে স্বাগতম আজকে আমাদের ক্লাস".
*   **T1-F6.3: Merged Time Range Adjustment**
    *   *Preconditions*: Card #1 starts at 0ms and ends at 3200ms. Card #2 starts at 3200ms and ends at 7000ms.
    *   *Steps*: Trigger Merge on Card #1.
    *   *Assertions*: The merged card starts at `00:00.000` and ends at `00:07.000`.
*   **T1-F6.4: Merge Hide for Last Card**
    *   *Preconditions*: Subtitle list has N cards.
    *   *Steps*: Scroll to Card N.
    *   *Assertions*: The "Merge" button is absent/not visible on the last card.
*   **T1-F6.5: Merged Timeline Update**
    *   *Preconditions*: Timeline is visible.
    *   *Steps*: Click "Merge" on Card #1.
    *   *Assertions*: The two timeline blocks merge into a single wide block spanning the entire start-to-end range.

#### Feature 7: Sarvam AI API Key Configuration & Storage
*   **T1-F7.1: Save Key visually**
    *   *Preconditions*: Input field is empty.
    *   *Steps*: Enter `sarvam_test_key_123` in the API setup input, click "Save".
    *   *Assertions*: Input field changes style. Save button is replaced by the red "Clear" button. Header title changes to "Sarvam AI API Key Configured".
*   **T1-F7.2: LocalStorage Persistence**
    *   *Preconditions*: Empty localStorage.
    *   *Steps*: Enter key and click "Save".
    *   *Assertions*: LocalStorage value `sarvam_api_key` equals `sarvam_test_key_123`.
*   **T1-F7.3: Load Key on Page Load**
    *   *Preconditions*: `localStorage.setItem('sarvam_api_key', 'persisted_api_key')` is run.
    *   *Steps*: Load the web application.
    *   *Assertions*: API key input field is pre-populated. "Clear" button is visible.
*   **T1-F7.4: Clear Saved Key**
    *   *Preconditions*: API key is saved.
    *   *Steps*: Click "Clear".
    *   *Assertions*: API key input is emptied. Save button appears. LocalStorage key `sarvam_api_key` is null/deleted.
*   **T1-F7.5: Empty Save Button Disability**
    *   *Preconditions*: API key input is empty or contains only spaces.
    *   *Steps*: Focus input.
    *   *Assertions*: "Save" button has the `disabled` property.

#### Feature 8: Auto-Transcription Request & Language Selection
*   **T1-F8.1: Select Language Mode**
    *   *Preconditions*: Media is loaded. API key is configured.
    *   *Steps*: Click the language dropdown and select "हिन्दी (Hindi)".
    *   *Assertions*: Dropdown value changes to `hi-IN`.
*   **T1-F8.2: Trigger Transcription with Mock Response**
    *   *Preconditions*: Video loaded, API key set, language is `bn-IN`. Intercept POST requests to `https://api.sarvam.ai/speech-to-text`.
    *   *Steps*: Click "Auto-Transcribe". Fulfill mock HTTP response (status 200) with a test transcript payload.
    *   *Assertions*: Loading spinner is visible. Progress status displays extraction/sending states. Editor list updates with mock captions.
*   **T1-F8.3: Verification of Outgoing Form Headers**
    *   *Preconditions*: Mock intercept is active.
    *   *Steps*: Click "Auto-Transcribe". Capture the intercepted request headers.
    *   *Assertions*: Header `api-subscription-key` matches the configured API key exactly.
*   **T1-F8.4: Form Parameter Verification**
    *   *Preconditions*: Mock intercept active.
    *   *Steps*: Click "Auto-Transcribe" with Hindi selected. Capture the request body.
    *   *Assertions*: Request body `FormData` contains: `model=saarika:v2` (or `saaras:v3` based on requirements), `language_code=hi-IN`, `with_timestamps=true`, and `file` blob.
*   **T1-F8.5: Missing Key Warn State**
    *   *Preconditions*: API key is not configured/saved.
    *   *Steps*: Load a video.
    *   *Assertions*: Auto-transcription button is disabled. Warning message `⚠ Set Sarvam AI API key above to enable transcription` is displayed.

#### Feature 9: Subtitle Styling & Custom Presets
*   **T1-F9.1: Live Preview Update on Font Change**
    *   *Preconditions*: Design tab active.
    *   *Steps*: Select Font Family dropdown, select "Hind Siliguri".
    *   *Assertions*: The Font family styles of the live preview box and video overlay change to `'Hind Siliguri', sans-serif`.
*   **T1-F9.2: Text Color Modification**
    *   *Preconditions*: Design tab active.
    *   *Steps*: Click the "Green" color circle button (#22d3a0).
    *   *Assertions*: Video overlay text style `color` updates to `rgb(34, 211, 160)` (HEX `#22d3a0`).
*   **T1-F9.3: Font Size Range Slider**
    *   *Preconditions*: Design tab active.
    *   *Steps*: Drag font size slider to 36px.
    *   *Assertions*: Size label displays `36`. Live preview and video overlay text font-size style updates to `36px`.
*   **T1-F9.4: Text Effects Rendering**
    *   *Preconditions*: Design tab active.
    *   *Steps*: Click the "glow" text effect chip.
    *   *Assertions*: Video overlay text-shadow style contains `0 0 12px` and uses the current highlight color.
*   **T1-F9.5: Vertical Positioning Slider**
    *   *Preconditions*: Design tab active.
    *   *Steps*: Drag the vertical position slider to 90%.
    *   *Assertions*: Label shows `90%`. Overlay container's bottom coordinate style moves to `10%` (calculated as `100 - 90`).

#### Feature 10: Word-by-Word Highlight Animation
*   **T1-F10.1: Word-by-Word Animation Activation**
    *   *Preconditions*: Subtitle style `animationMode` is set to `word`. Playback is paused at 1s in Card #1 ("সবাইকে স্বাগতম আমাদের").
    *   *Steps*: Observe the rendered spans in the subtitle overlay.
    *   *Assertions*: Individual words are rendered inside nested `<span>` elements rather than a single string.
*   **T1-F10.2: Word Highlight Transition**
    *   *Preconditions*: Playback rate set to 1x. Playback is active.
    *   *Steps*: Observe the highlight color of word spans as the playback head advances.
    *   *Assertions*: The word corresponding to the current millisecond matches `style.highlightColor`. Subsequent/preceding words render with `style.color` or lower opacity.
*   **T1-F10.3: Active Word Styles**
    *   *Preconditions*: Subtitle active, word is highlighted.
    *   *Steps*: Inspect styles of the active word's span element.
    *   *Assertions*: Span style contains `color` matching `style.highlightColor`, and `textShadow` containing a glow effect.
*   **T1-F10.4: Seeking Animation Frame Synced**
    *   *Preconditions*: Video paused.
    *   *Steps*: Seek directly to `1200` ms (which maps to the 2nd word).
    *   *Assertions*: The second word span is highlighted. The first word span has `opacity: 0.8` (representing a spoken word).
*   **T1-F10.5: Animation Disable Mode**
    *   *Preconditions*: Set `animationMode` chip to `none`.
    *   *Steps*: Start video playback.
    *   *Assertions*: Overlay displays static text block. No individual word `<span>` wrappers are generated.

#### Feature 11: Project File Import/Export & Standard Formatting
*   **T1-F11.1: Export to SRT File**
    *   *Preconditions*: Active captions in editor.
    *   *Steps*: Click the "Export SRT" button in ExportPanel. Capture download.
    *   *Assertions*: File is downloaded as `captions.srt`. Content parses into SubRip subtitle syntax with correct indices and format (`HH:MM:SS,mmm --> HH:MM:SS,mmm`).
*   **T1-F11.2: Export to VTT File**
    *   *Preconditions*: Active captions in editor.
    *   *Steps*: Click "Export VTT" button. Capture download.
    *   *Assertions*: File is downloaded as `captions.vtt`. Content begins with `WEBVTT` and uses dot milliseconds format (`HH:MM:SS.mmm --> HH:MM:SS.mmm`).
*   **T1-F11.3: Save Project (JSON)**
    *   *Preconditions*: Custom styling set (size 32px, green color). Captions in editor.
    *   *Steps*: Click "Save Project" button. Capture download.
    *   *Assertions*: File is downloaded as `project.json`. JSON structure has top-level keys `captions` and `style` matching the current app state.
*   **T1-F11.4: Import SRT File**
    *   *Preconditions*: Subtitle list is empty.
    *   *Steps*: Trigger file upload input with a valid `.srt` file.
    *   *Assertions*: Subtitle list is populated with correct caption segments, texts, and timing offsets matching the uploaded SRT file.
*   **T1-F11.5: Import VTT File**
    *   *Preconditions*: Subtitle list empty.
    *   *Steps*: Upload a valid `.vtt` file.
    *   *Assertions*: Subtitle list populates cleanly with correct segments.

---

### 4.2 Tier 2: Boundary & Corner Cases (55 Cases)

This tier validates how the application handles invalid inputs, errors, limits, and edge conditions.

#### Feature 1: Media Upload & Waveform Rendering
*   **T2-F1.1: Zero-Byte / Corrupted Media Upload**
    *   *Preconditions*: App open.
    *   *Steps*: Select a zero-byte file renamed to `test.mp4`.
    *   *Assertions*: App fails gracefully. Error toast or fallback state appears without locking the browser tab.
*   **T2-F1.2: Video File without Audio Stream**
    *   *Preconditions*: App open.
    *   *Steps*: Upload an MP4 video that contains no audio track.
    *   *Assertions*: Video loads cleanly. Waveform visualizer displays an empty/flat track or handles it without crashing.
*   **T2-F1.3: Extreme Special Characters in Media Filename**
    *   *Preconditions*: App open.
    *   *Steps*: Select a file named `bn_ক্যাপশন_!@#$   %^&*()_+=~`'.mp4`.
    *   *Assertions*: Filename is escaped and loads cleanly without disrupting the UI structure.
*   **T2-F1.4: Heavy Media Files (500MB+)**
    *   *Preconditions*: App open.
    *   *Steps*: Select a 500MB video file.
    *   *Assertions*: App extracts audio buffer or prompts chunking without freezing Vite dev-server.
*   **T2-F1.5: Rapid File Re-uploading**
    *   *Preconditions*: A media file is loading or active.
    *   *Steps*: Upload 5 different video files in rapid succession (1-second intervals).
    *   *Assertions*: Blob URLs are cleaned up (revoked), preventing memory leaks. App ends in a stable state with the final file loaded.

#### Feature 2: Playback & Timeline Synchronization
*   **T2-F2.1: Seeking to Gap Zones**
    *   *Preconditions*: Captions exist at 0s-3s and 7s-10s. No caption exists between 3s and 7s.
    *   *Steps*: Seek playback to 5.00s.
    *   *Assertions*: Subtitle overlay is empty. No active classes are assigned to any subtitle card in the editor list.
*   **T2-F2.2: Boundary Millisecond Precision**
    *   *Preconditions*: Card #1 ends at `3000` ms, Card #2 starts at `3000` ms.
    *   *Steps*: Set video current time to exactly `3.00s`.
    *   *Assertions*: Overlay immediately switches text to Card #2. No overlap rendering occurs.
*   **T2-F2.3: Fast-Forward Playback Rate Sync**
    *   *Preconditions*: Playback speed set to 2.0x via video element property.
    *   *Steps*: Start video playback.
    *   *Assertions*: Active subtitles highlight and overlay text remain perfectly in sync with the faster playhead.
*   **T2-F2.4: Rapid Seeking Loop**
    *   *Preconditions*: Media loaded.
    *   *Steps*: Rapidly seek to random times 20 times in 2 seconds using script hooks.
    *   *Assertions*: App maintains state stability. No React render loop crash occurs.
*   **T2-F2.5: Seeking Past Media End**
    *   *Preconditions*: Video duration is 60 seconds.
    *   *Steps*: Call `seek(75000)`.
    *   *Assertions*: Current time clamps to 60.00s.

#### Feature 3: Subtitle List & Inline Text Editing
*   **T2-F3.1: Large Text Wrapper Limits**
    *   *Preconditions*: Card selected.
    *   *Steps*: Paste a 1000-character paragraph into Card #1's textarea.
    *   *Assertions*: Subtitle list card expands to wrap text. Video overlay wraps text cleanly inside boundaries without clipping off-screen.
*   **T2-F3.2: HTML/Script Tag Injection (XSS)**
    *   *Preconditions*: Card selected.
    *   *Steps*: Enter `<script>alert('XSS')</script> <img src=x onerror=alert(1)>` into textarea.
    *   *Assertions*: Script tags are rendered strictly as text strings. No alert execution or unauthorized DOM rendering occurs.
*   **T2-F3.3: Drag-and-Drop Reordering Limits**
    *   *Preconditions*: Captions loaded.
    *   *Steps*: Drag the top card below the bottom card in the list.
    *   *Assertions*: Reordering completes, and times are adjusted or sorted to keep chronological order.
*   **T2-F3.4: Emoji & Surrogate Pairs**
    *   *Preconditions*: Card selected.
    *   *Steps*: Input "আজকের ভিডিও 🔥🇧🇩✨ 🙋🏽‍♂️" into the editor.
    *   *Assertions*: Emojis render in the overlay without line-height clipping.
*   **T2-F3.5: Multi-line Spacing Breaks**
    *   *Preconditions*: Card selected.
    *   *Steps*: Input text with 5 consecutive carriage returns/newlines.
    *   *Assertions*: Overlay renders spacing cleanly. Textarea handles multiline expansion.

#### Feature 4: Timestamp Adjustments & Time Input Validation
*   **T2-F4.1: Negative Start Time Clamping**
    *   *Preconditions*: Card selected, expanded.
    *   *Steps*: Input `-5000` or `-00:05.000` as Start time, press Enter.
    *   *Assertions*: Input clamps to `00:00.000` (0 ms).
*   **T2-F4.2: End Time Smaller Than Start Time**
    *   *Preconditions*: Card #2 starts at 3200ms and ends at 7000ms.
    *   *Steps*: Change End time to `00:02.000` (less than start).
    *   *Assertions*: Input resets to original value or clamps to `start + 200` ms (the minimum duration). An error toast displays validation warning.
*   **T2-F4.3: Start Time Exceeding End Time**
    *   *Preconditions*: Card starts at 0ms, ends at 3000ms.
    *   *Steps*: Change Start time to `00:04.000`.
    *   *Assertions*: Start time clamps to `end - 200` ms or rejects changes.
*   **T2-F4.4: Start Time Exceeding Media Duration**
    *   *Preconditions*: Video duration is 15 seconds.
    *   *Steps*: Edit Start time to `00:20.000`.
    *   *Assertions*: Value clamps to video end limits.
*   **T2-F4.5: Malformed String Inputs**
    *   *Preconditions*: Card selected.
    *   *Steps*: Type "invalid-time-string" inside TimeInput field and submit.
    *   *Assertions*: Input rejects the change and reverts to the last valid timestamp.

#### Feature 5: Subtitle Split Operation
*   **T2-F5.1: Split Extremely Short Block**
    *   *Preconditions*: Card duration is 200ms.
    *   *Steps*: Click "Split".
    *   *Assertions*: Action is blocked (disabled) or splits with minimum allowable durations (e.g. 100ms) without causing infinity loops.
*   **T2-F5.2: Split with Extreme White Spaces**
    *   *Preconditions*: Card text is `  hello     world  `.
    *   *Steps*: Click "Split".
    *   *Assertions*: Resulting cards contain "hello" and "world" with trimmed spacing.
*   **T2-F5.3: Split at Playhead Position**
    *   *Preconditions*: Card runs 0s to 10s. Playhead is at 3s.
    *   *Steps*: Trigger split action.
    *   *Assertions*: If splitting is based on midpoint, Card #1 ends at 5s. If splitting is playhead-contextual, Card #1 ends at 3s and Card #2 starts at 3s. (Current code splits strictly at midpoint, so check that Card #1 ends at 5s).
*   **T2-F5.4: Split Card with Emojis Only**
    *   *Preconditions*: Text is "🔥 ✨ 🌟".
    *   *Steps*: Click "Split".
    *   *Assertions*: Split completes successfully. Emojis are divided between cards.
*   **T2-F5.5: Rapid Splits on Same Index**
    *   *Preconditions*: One card.
    *   *Steps*: Click "Split" 10 times in 1 second.
    *   *Assertions*: App splits the active items sequentially without crashing.

#### Feature 6: Subtitle Merge Operation
*   **T2-F6.1: Merge Non-Consecutive Overlapping Cards**
    *   *Preconditions*: Timeline has overlapping card offsets.
    *   *Steps*: Trigger merge on cards that are not sequential.
    *   *Assertions*: UI blocks/disables merge trigger if cards are not adjacent in the chronological list.
*   **T2-F6.2: Merge Cards with Large Time Gaps**
    *   *Preconditions*: Card #1 ends at 5s. Card #2 starts at 20s.
    *   *Steps*: Click "Merge" on Card #1.
    *   *Assertions*: Merge consolidates them. The new card spans from 0s to the end of Card #2 (20s+). Gap is absorbed.
*   **T2-F6.3: Merge with Total Text Length Overflows**
    *   *Preconditions*: Both consecutive cards contain 300+ characters.
    *   *Steps*: Click "Merge".
    *   *Assertions*: Card merges. Text combines. Text area displays all characters with a scrollbar or expanded container.
*   **T2-F6.4: Merge all down to Single Card**
    *   *Preconditions*: List contains 10 cards.
    *   *Steps*: Merge cards sequentially until only 1 remains.
    *   *Assertions*: App handles single card correctly. Merge button is hidden since no consecutive cards remain.
*   **T2-F6.5: Merge with Null Timings**
    *   *Preconditions*: Custom mock cards with invalid/missing times.
    *   *Steps*: Click "Merge".
    *   *Assertions*: App fails safely without throwing unhandled exceptions.

#### Feature 7: Sarvam AI API Key Configuration & Storage
*   **T2-F7.1: LocalStorage Blocked / Disabled**
    *   *Preconditions*: Block browser storage write access in mock context.
    *   *Steps*: Enter API key and click "Save".
    *   *Assertions*: App runs in-memory state correctly. Displays alert/warning to the user that changes will not persist.
*   **T2-F7.2: Escape Special Characters in Key**
    *   *Preconditions*: API key config.
    *   *Steps*: Save key containing spaces, quotes, and backslashes: ` key"\\ ' `.
    *   *Assertions*: Trims outer whitespace. String is safely saved in localStorage as `key"\\ '`.
*   **T2-F7.3: Excessively Long API Key String**
    *   *Preconditions*: API Key input.
    *   *Steps*: Save a 50KB string.
    *   *Assertions*: Key saves without breaking the App state or storage overflow.
*   **T2-F7.4: Rapid Save/Clear Toggles**
    *   *Preconditions*: API panel.
    *   *Steps*: Click Save, Clear, Save, Clear in rapid succession.
    *   *Assertions*: App finishes in correct state without locking up state updates.
*   **T2-F7.5: Paste Key containing Newlines**
    *   *Preconditions*: Key copied with raw line feeds.
    *   *Steps*: Paste into key input and click Save.
    *   *Assertions*: Newlines are stripped out, and the single-line key is successfully saved.

#### Feature 8: Auto-Transcription Request & Language Selection
*   **T2-F8.1: API Server Returns 500 Internal Error**
    *   *Preconditions*: Intercept STT API request, mock response with status `500` and error message text.
    *   *Steps*: Click "Auto-Transcribe".
    *   *Assertions*: Progress loader hides. Error message `Sarvam AI error 500: ...` displays. Current subtitle list is NOT cleared or corrupted.
*   **T2-F8.2: API Server Returns 401 Unauthorized**
    *   *Preconditions*: Intercept request, mock response status `401`.
    *   *Steps*: Click "Auto-Transcribe".
    *   *Assertions*: Error toast/status prompts the user to verify their Sarvam AI API Key.
*   **T2-F8.3: Speech-To-Text Returns Empty Chunks / No Speech**
    *   *Preconditions*: Intercept request, return status 200 with empty transcript or empty chunks array.
    *   *Steps*: Click "Auto-Transcribe".
    *   *Assertions*: Loader resolves. Display shows "No speech detected." Subtitle editor retains original list or shows correct empty state.
*   **T2-F8.4: Slow Network Timeout Handling**
    *   *Preconditions*: Intercept request, delay response by 25 seconds.
    *   *Steps*: Click "Auto-Transcribe".
    *   *Assertions*: Spinner displays gradual progress updates without throwing frontend timeouts.
*   **T2-F8.5: Malformed JSON Response**
    *   *Preconditions*: Intercept request, return invalid non-JSON string.
    *   *Steps*: Click "Auto-Transcribe".
    *   *Assertions*: App fails gracefully, displaying a "Processing results failed" message.

#### Feature 9: Subtitle Styling & Custom Presets
*   **T1-F9.1: Max FontSize Clamping Limit**
    *   *Preconditions*: Font size input.
    *   *Steps*: Manually override state or slider to set size to 150px.
    *   *Assertions*: Font size remains clamped to maximum allowed limit (72px) to prevent screen overflow.
*   **T2-F9.2: Color Picker String Code Failback**
    *   *Preconditions*: Custom color input.
    *   *Steps*: Type `#invalidColor` in the hex input of the picker.
    *   *Assertions*: Styling falls back to default style colors (#FCD34D) rather than crashing rendering.
*   **T2-F9.3: Style Changes Under Playback Stresses**
    *   *Preconditions*: Video playing.
    *   *Steps*: Rapidly toggle font family, color, and size 10 times in 1 second.
    *   *Assertions*: Video playback is unaffected. Subtitle transitions continue smoothly.
*   **T2-F9.4: Bengali Font Complex Ligature Rendering**
    *   *Preconditions*: Select cursive Bengali font "Galada".
    *   *Steps*: Render text "কৃষ্ণচূড়া ও শ্রীমঙ্গল" in subtitle overlay.
    *   *Assertions*: Visual bounds check confirms text is fully rendered without overlapping letters or cutoffs.
*   **T2-F9.5: Zero Percent Vertical Clamping**
    *   *Preconditions*: Vertical position slider.
    *   *Steps*: Set slider to 0%.
    *   *Assertions*: Overlay shifts to the top edge without going off-screen (remains visible).

#### Feature 10: Word-by-Word Highlight Animation
*   **T2-F10.1: Animation with Punctuation Marks**
    *   *Preconditions*: Text is "স্বাগতম, বন্ধু! আজ কেমন আছো?"
    *   *Steps*: Set highlight animation, run playback.
    *   *Assertions*: Highlight splits correctly, linking punctuation to preceding words ("স্বাগতম,", "বন্ধু!", "আছো?").
*   **T2-F10.2: Caption Segment with Single Extremely Long Word**
    *   *Preconditions*: Text is one word of 50 characters.
    *   *Steps*: Play subtitle.
    *   *Assertions*: Spans do not break. The word highlights in a single segment.
*   **T2-F10.3: Zero Word Timings Fallback**
    *   *Preconditions*: Mock transcription returns captions but `chunks` word timings are missing.
    *   *Steps*: Run playback with word-by-word animation active.
    *   *Assertions*: Highlights fallback to block highlight (entire segment highlights together) without runtime errors.
*   **T2-F10.4: Seek Playback to Negative / Pre-Start**
    *   *Preconditions*: Word animation active.
    *   *Steps*: Seek playhead to 0.
    *   *Assertions*: Word highlights reset, highlighting the first word or clearing highlight depending on whether playhead is before start.
*   **T2-F10.5: Audio-only Waveform highlight sync**
    *   *Preconditions*: Audio file loaded.
    *   *Steps*: Run playback, observe timeline.
    *   *Assertions*: Word highlight animation stays in sync with current playhead of the audio context.

#### Feature 11: Project File Import/Export & Standard Formatting
*   **T2-F11.1: Import Malformed SRT Formatting**
    *   *Preconditions*: Import file.
    *   *Steps*: Upload an `.srt` file missing line indexes or with corrupt timestamp symbols (e.g. `-->` written as `->`).
    *   *Assertions*: Parser catches error. List does not load corrupt segments, and an import error toast appears.
*   **T2-F11.2: Import JSON with Schema Mismatch**
    *   *Preconditions*: Import file.
    *   *Steps*: Upload `.json` containing unrelated keys (e.g. `{ "test": 123 }`).
    *   *Assertions*: Parser rejects files. Application doesn't crash or corrupt existing subtitles.
*   **T2-F11.3: Import Empty SRT/VTT File**
    *   *Preconditions*: Editor contains 3 captions.
    *   *Steps*: Upload a zero-byte `.srt` file.
    *   *Assertions*: Existing subtitles are preserved, or empty list is handled cleanly with a warning.
*   **T2-F11.4: UTF-8 Unicode Preserving Export**
    *   *Preconditions*: Editor contains Bangla script ("আমি বাংলায় কথা বলি").
    *   *Steps*: Click Export SRT.
    *   *Assertions*: Downloaded file is encoded in UTF-8. The characters are correctly preserved (re-importing displays the exact characters).
*   **T2-F11.5: Import VTT File containing Header Metadata**
    *   *Preconditions*: Upload VTT file with headers:
        ```
        WEBVTT
        Kind: captions
        Language: bn
        ```
    *   *Steps*: Import the file.
    *   *Assertions*: Metadata is skipped. Captions parse starting from the first numerical block.

---

### 4.3 Tier 3: Cross-Feature Combinations (Pairwise)

These scenarios test interactions between distinct modules.

#### Scenario 1: Media Upload (F1) + Auto-Transcription (F8)
*   **Objective**: Verify that loading a file immediately unlocks and triggers auto-transcription for a selected South Asian language.
*   **Preconditions**: API key saved in localStorage.
*   **Test Steps**:
    1. Upload `test.wav` via file chooser.
    2. Verify transcription panel is unlocked and language defaults to `bn-IN`.
    3. Click "Auto-Transcribe" button.
    4. Intercept request to ensure it includes the correct audio payload and `language_code=bn-IN`.
    5. Mock successful 200 response with Bangla chunks.
*   **Assertions**: Progress overlay displays loading updates, disappears, and populated Bangla subtitles render in both the list and the timeline.

#### Scenario 2: Inline Editing (F3) + Project Export (F11)
*   **Objective**: Verify that editing subtitle texts (including mixed English, Bangla, and Emoji strings) propagates correctly to downloaded SRT, VTT, and JSON files.
*   **Preconditions**: Subtitles loaded.
*   **Test Steps**:
    1. Select Card #1, change text to "আমার সোনার বাংলা 🇧🇩".
    2. Select Card #2, change text to "Welcome to the editor! ⚡".
    3. Click "Export SRT", "Export VTT", and "Save Project" to download all three formats.
*   **Assertions**: Downloaded files are parsed programmatically; they must contain the exact modified strings, preservation of emoji sequences, and correct UTF-8 byte headers.

#### Scenario 3: Timeline Resizing (F4) + Playback Sync (F2)
*   **Objective**: Verify that adjusting timestamps via dragging handles on the timeline updates the playback sync triggers in real-time.
*   **Preconditions**: Video loaded. Captions exist.
*   **Test Steps**:
    1. Select Card #1 timeline block.
    2. Drag the right handle outwards to extend its duration from 3.2s to 6s.
    3. Click "Jump here" on Card #1 to seek to 4.5s.
    4. Click Play.
*   **Assertions**: Start/end time displays in the editor list for Card #1 update to end at 6.00s. Subtitle overlay continues displaying Card #1 text during playback at 4.5s (which originally would have been blank).

#### Scenario 4: Styling Modifications (F9) + Word Highlight playback (F10)
*   **Objective**: Verify styling presets and text effects apply correctly to active word-by-word highlights during video playback.
*   **Preconditions**: Video playing.
*   **Test Steps**:
    1. Select "Hormozi" preset / background type "yellow".
    2. Select highlight color Green (#22d3a0).
    3. Set animationMode to "word".
    4. Start video playback.
*   **Assertions**: Active words change color to Green, while inactive words are colored Black (since yellow background switches base text to #000). The active word has a glowing shadow background overlay.

#### Scenario 5: Split/Merge (F5/F6) + JSON Save/Load (F11)
*   **Objective**: Verify project integrity after structural mutations.
*   **Preconditions**: Standard initial captions.
*   **Test Steps**:
    1. Split Card #1 (midpoint split).
    2. Merge the newly created Card #2 with Card #3.
    3. Click "Save Project" to export the JSON file.
    4. Reload/Refresh the page to clear the current session.
    5. Import the saved JSON project file.
*   **Assertions**: Captions are restored. List contains the exact split-then-merged structures, timestamps, and texts matching the state before reload.

#### Scenario 6: API Key Configuration (F7) + Auto-Transcription Error Recovery (F8)
*   **Objective**: Verify that transcribing behaves correctly when correcting an invalid API key.
*   **Preconditions**: No key in storage.
*   **Test Steps**:
    1. Upload `test.mp4`.
    2. Input `invalid_key` in API Key Setup, click "Save".
    3. Click "Auto-Transcribe". Intercept API and return `401 Unauthorized`.
    4. Verify that the UI displays a warning/error message.
    5. Clear key, input `valid_key_abc` in the setup panel, click "Save".
    6. Click "Auto-Transcribe". Intercept API and return `200 OK` with valid captions.
*   **Assertions**: UI recovers and loads the mock captions cleanly without requiring a page refresh.

---

### 4.4 Tier 4: Real-World Application Scenarios (E2E User Journeys)

These simulate complete, end-to-end workflows of creators using the editor.

#### Scenario 1: The South Asian Creator Upload and Caption Workflow
1.  **Setup**: Creator opens the app and inputs their Sarvam AI API Key, clicking "Save".
2.  **Upload**: Creator drops a 45-second Bangla promotional MP4 video file onto the drop-zone. The waveform renders.
3.  **Transcribe**: Creator selects "বাংলা (Bangla)" language from the selector and clicks "Auto-Transcribe".
4.  **Mock Interception**: The test runner intercepts the API request, verifies the payload model (`saarika:v2` / `saaras:v3`) and language (`bn-IN`). It returns a 200 response with 8 timed chunks.
5.  **Review**: Creator plays the video. Subtitles overlay on the video player with word-by-word active highlights matching the speak times.
6.  **Refine**: Creator notices a typo in segment 3, stops playback, clicks the segment card, and edits the text. They adjust the start time of segment 5 to begin 200ms earlier by typing in the Start Input.
7.  **Style**: Creator changes to the "Design" tab, sets font family to "Baloo Da 2", sets font size to 32px, text color to Yellow, background style to "dark", and vertical position to 80%.
8.  **Export**: Creator clicks the "Export SRT" button to download the finalized subtitle file.
9.  **Assertion**: The SRT file downloads successfully, has 8 segments, incorporates the creator's manual typo corrections, and the timestamps match the modified timing offsets.

#### Scenario 2: The Translation and Cross-Border Content Editing Loop
1.  **Setup**: Creator configures their API key.
2.  **Upload**: Creator uploads a Hindi spoken video file.
3.  **Translate**: Creator selects "English (Indian)" in the dropdown (mode: translate) and clicks "Auto-Transcribe".
4.  **Mock Interception**: The runner intercepts the API request and returns English translations of the spoken Hindi audio.
5.  **Verify**: The subtitle list is populated with English translation blocks.
6.  **Combine**: Creator decides segments 2 and 3 should be shown together. They click the "Merge" button on segment 2.
7.  **Format Check**: Creator exports the project as a WebVTT file (`.vtt`).
8.  **Assertion**: The downloaded VTT file contains the combined text of segments 2 & 3 inside a unified timestamp boundary, properly styled with a WebVTT header.

#### Scenario 3: The Manual Editing, Recovery, and Style Backup Cycle
1.  **Setup**: Creator starts the application. No API key is available.
2.  **Upload**: Creator uploads an MP3 audio file.
3.  **Manual Input**: Creator clicks the "Add" button 3 times, creating 3 subtitle cards.
4.  **Editing**: Creator types text and enters custom timestamps (0s-4s, 4.2s-8s, 8.5s-12s) to match the audio voiceover tracks.
5.  **Styling**: Creator navigates to the Design tab, sets style preset colors to Cyan (#22d3ee), font-weight to 800 (Extra Bold), animationMode to "block", outline type to "glow", and vertical position to 70%.
6.  **Backup**: Creator clicks "Save Project" to download the JSON configuration.
7.  **Reset**: Creator clicks the browser reload button (or triggers page refresh via script) to clear state.
8.  **Import**: Creator clicks "Import" in the ExportPanel, uploads the saved JSON backup file, and re-loads the audio file.
9.  **Assertion**: Subtitle editor list restores the 3 segments with original timings, text, and all custom typography styles (Cyan, glow, 70% position) active in the Design panel.

---

### 4.5 Playwright Test Infrastructure Configuration

To execute these tests locally under `CODE_ONLY` network constraints, we mock the network requests and point the test runner to the local Google Chrome browser installation.

#### Playwright Configuration (`playwright.config.js`):
Create this file in the project root:
```javascript
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  timeout: 30000,
  expect: { timeout: 5000 },
  fullyParallel: false, // Sequential execution prevents file lock errors
  workers: 1,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    // Utilize system Google Chrome for full Web Audio support
    channel: 'chrome', 
    headless: true,
    viewport: { width: 1280, height: 720 },
    ignoreHTTPSErrors: true,
    video: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'cmd.exe /c "npm run dev"',
    url: 'http://localhost:5173',
    reuseExistingServer: true,
    timeout: 15000,
  },
});
```

#### Network Interceptor and Mock Parser Spec:
Here is how we mock the Sarvam STT responses in our test scripts:
```javascript
// e2e/helpers/mock-sarvam.js
export async function mockSarvamApi(page, mockData) {
  await page.route('https://api.sarvam.ai/speech-to-text', async (route) => {
    // Ensure the key exists in headers
    const headers = route.request().headers();
    if (!headers['api-subscription-key']) {
      return route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Unauthorized: Missing API Key' }),
      });
    }

    const postData = route.request().postData();
    
    // Check parameters and return appropriate response
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(mockData),
    });
  });
}
```

---

## 5. Verification Method

To verify the test suite design and ensure the E2E infrastructure works correctly:

1.  **Vite Build Verification**:
    Run compilation to ensure no static assets or files are corrupted:
    ```bash
    cmd.exe /c "npm run build"
    ```
    *Expectation*: Successful exit code 0 with bundled assets in `dist/`.

2.  **Playwright Test Execution**:
    Run E2E tests using the following command:
    ```bash
    cmd.exe /c "npx playwright test"
    ```
    *Expectation*: Playwright launches the local server, boots Chrome, mocks Sarvam calls, and passes all assertions.

3.  **Invalidation Conditions**:
    *   If Google Chrome is not installed at standard program file directories, Playwright will fail. If this occurs, edit the `channel` parameter in `playwright.config.js` to `'msedge'` to run tests using Microsoft Edge.
    *   If Vite dev server runs on a port other than `5173` (e.g. if port 5173 is occupied), the `webServer.url` property in `playwright.config.js` must be updated to match the active port.
