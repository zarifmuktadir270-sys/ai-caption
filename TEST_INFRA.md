# Test Infrastructure: E2E Test Suite Specification

This document details the test philosophy, architecture, feature coverage, and verification results of the South Asian Focused AI Caption and Subtitle Editor E2E Test Suite.

---

## 1. Test Philosophy
- **Opaque-Box E2E Testing**: Verify the application solely from the perspective of an end-user interacting with the DOM elements (buttons, inputs, sliders, video elements) and observing rendering outcomes (active classes, canvas timelines, text overlays).
- **Hermetic & Offline-Isolated**: Running in strict network-isolated (`CODE_ONLY`) mode. All external network boundaries, particularly the Sarvam AI STT API, are intercepted at the HTTP client level and mocked programmatically.
- **Spec-Driven Verification**: Test cases are designed according to the requirements specifications. Consequently, tests act as a specification harness; areas where the codebase deviates from the requirements will result in test failures.
- **Genuine Execution**: Zero hardcoded test results or fake implementations. All tests run against a live local dev server using real system Chrome.

---

## 2. Feature Inventory
The test suite covers 11 core features:
1. **F1: Media Upload**: Drag-and-drop or browsing local MP4/WAV files.
2. **F2: Playback & Timeline Sync**: Seeking video, playing/pausing, and observing playhead progression.
3. **F3: Subtitle Inline Text Editing**: Typing text (Bangla, Hindi, English) in textareas and observing overlay updates.
4. **F4: Subtitle Timing Adjustment**: Changing start/end timestamps via inputs or dragging timeline blocks.
5. **F5: Subtitle Split**: Dividing segments at midpoints with correct text/time distribution.
6. **F6: Subtitle Merge**: Concatenating consecutive segments and updating timing ranges.
7. **F7: Sarvam AI API Configuration**: Storing and clearing keys in localStorage securely.
8. **F8: Auto-Transcription & Language Selection**: Running STT requests and selecting languages.
9. **F9: Rich Styling & Presets**: Changing fonts, size ranges, colors, effects, and presets.
10. **F10: Word-by-Word Highlight Animation**: Synchronizing active word highlight classes during playback.
11. **F11: Project Import/Export**: Formats including SRT, WebVTT, and JSON project load/save.

---

## 3. Test Architecture
- **Runner**: Playwright v1.61.1.
- **Browser Channel**: System Google Chrome (`channel: 'chrome'`).
- **Dev Server**: Vite development server running on `http://localhost:5173`.
- **Assets**: A programmatically generated 1-second silent WAV file at `assets/silent.wav` used to trigger audio decoding pipelines.
- **Mock boundary**: Requests to `https://api.sarvam.ai/speech-to-text` are routed and mocked with both `saarika:v2` chunks format and `saaras:v3` parallel lists format.

---

## 4. Test Scenarios (4 Tiers)
- **Tier 1 (Feature Coverage)**: 55 cases verifying happy path operations (5 tests per feature).
- **Tier 2 (Boundary & Corner Cases)**: 55 cases checking error handling, limits, clamping, and inputs (5 tests per feature).
- **Tier 3 (Cross-Feature Combinations)**: 6 integration scenarios verifying multi-module coordination.
- **Tier 4 (Real-World Application Scenarios)**: 3 complete user journeys (Creator Auto-captioning, Review/Correction flow, Manual restoration).

---

## 5. Coverage Thresholds & Codebase Gaps
Because the current application has some bugs and incomplete features, the E2E test suite acts as an active bug detector. The following tests are expected to fail:
1. **T1-F1.3 (File Details Rendering)**: The app does not display the filename in the UI.
2. **T1-F8.1, T1-F8.4, T2-F9.5, T3-4, T4-Scenario 1 & 2**: Selectors for mode dropdowns (`select#transcribe-mode`), "Hormozi" preset chips, or `saaras:v3` parallel timestamp parsing do not exist in the codebase.
3. **T2-F4.5 (Duration Resize Handle Collapse Guard)**: Resizing timeline handles does not prevent collapse below `MIN_DURATION_MS` correctly.
4. **T2-F9.4**: Color hex fallback validation fails since invalid states crash or render nothing.
