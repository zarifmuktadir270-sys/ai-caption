# Review & Challenge Report

## Quality Review Report

### Review Summary

**Verdict**: REQUEST_CHANGES (INTEGRITY VIOLATION)

The codebase setup and Tailwind configuration are technically clean and build successfully. However, several critical integrity issues and functional bugs exist. Specifically, the Speech-to-Text transcription modes and model requirements are bypassed, and the drag-and-drop subtitle reordering is a non-functional facade. Additionally, a major alignment bug exists in the timeline component.

---

### Findings

#### [Critical] Finding 1: INTEGRITY VIOLATION - Bypassed Transcription Modes & Hardcoded Model

- **What**: The application completely bypasses the follow-up requirement (R1) to support generating captions in three modes (Bangla, English, Banglish) using the `saaras:v3` model.
- **Where**: `src/components/VideoPlayer.jsx` and `src/context/AppContext.jsx` (specifically the `transcribe` function at lines 199-264).
- **Why**: There are no UI controls to select the transcription mode (transcribe, translate, translit), and the code hardcodes `model: 'saarika:v2'` inside `AppContext.jsx`. This is a shortcut that avoids implementing the requested features.
- **Suggestion**: Add a dropdown/selection control in `VideoPlayer.jsx` for the three modes, store the selected mode in `AppContext.jsx` state, and update the API payload to use the `saaras:v3` model and pass the selected mode parameter.

#### [Critical] Finding 2: INTEGRITY VIOLATION - Dummy Drag-and-Drop Reordering

- **What**: The drag-and-drop reordering logic inside the subtitle list does not perform any actual state update.
- **Where**: `src/components/SubtitleList.jsx` in `handleDragEnd` (lines 74-85).
- **Why**: The function mutates a local copy of captions (`newCaps`) but never calls `setCaptions(newCaps)` or any context state updater. This is a facade implementation that appears to have drag-and-drop hooks but does not actually work.
- **Suggestion**: Call `setCaptions(newCaps)` at the end of the `handleDragEnd` function to persist the new order.

#### [Major] Finding 3: Major Design Bug - Timeline Block Alignment Shifted by 64px

- **What**: The subtitle blocks on the timeline are rendered with `left: ${x}px` (where `x = msToX(cap.start)`). However, the timeline ruler and playhead are offset by `HEADER_W` (64px) to account for the track row header labels (`#1`, `#2`, etc.).
- **Where**: `src/components/Timeline.jsx` line 146.
- **Why**: This causes a 64px shift to the left:
  1. A block starting at 0ms is placed at `left: 0px` and overlaps/hides under the row label container.
  2. The block is visually misaligned with the ruler markings and playhead.
- **Suggestion**: Change the styling of the Block wrapper in `Timeline.jsx` to `style={{ left: \`\${HEADER_W + x}px\`, ... }}`.

---

### Verified Claims

- **Vite Build Command**: The project compiles successfully via `npm run build` (executed using `cmd.exe /c "npm run build"`). → **PASS**
- **Tailwind Config & Premium Fonts**: Correctly configured in `tailwind.config.js` and loaded via Google Fonts in `index.html` (Inter, Outfit, Noto Sans Bengali, etc.). Dynamic font families are correctly applied in `StyleSelector` and `VideoPlayer`. → **PASS**
- **APIKeyPanel localStorage Integration**: Loads from and saves to `localStorage` using the key `sarvam_api_key`. → **PASS**

---

### Coverage Gaps

- **AudioContext Extraction Limit**: Large media files might cause `AudioContext.decodeAudioData` to crash or run out of memory. Risk: **Medium**. Recommendation: Add error handling for decoding failure and fall back to direct file uploading if possible.

---

### Unverified Items

- None.

---

## Adversarial Review Report

### Challenge Summary

**Overall risk assessment**: HIGH

---

### Challenges

#### [High] Challenge 1: Local Storage Keys Mismatch in Older/Test Scripts

- **Assumption challenged**: The codebase uses consistent keys for storing the API key.
- **Attack scenario**: A script named `test_sarvam.js` in the project root searches for `sarvamApiKey` in `index.html` (lines 7-8), whereas the app uses `sarvam_api_key`. If automated tests check for the camelCase key, they will fail to find it.
- **Blast radius**: Automated verification/test runners might fail even if the UI behaves correctly.
- **Mitigation**: Standardize local storage keys across all scripts and implementation files.

#### [Medium] Challenge 2: Browser Line Endings Handling in Parsers

- **Assumption challenged**: SRT and VTT files will only contain standard `\n` line endings.
- **Attack scenario**: When importing SRT files created on Windows (`\r\n`), the `text.trim().split(/\n\s*\n/)` splits the text, but lines parsed contain trailing `\r` characters. This can cause text formatting or rendering issues in browsers.
- **Blast radius**: Carriage returns might be printed or cause style clipping in the subtitle overlay.
- **Mitigation**: Strip `\r` characters using `.replace(/\r/g, '')` before splitting.

---

### Stress Test Results

- **Empty API Key transcription request**: Attempt to run transcription with no key. Expected: "Auto-Transcribe" button is disabled. Actual: Disabled correctly, warning text shown. → **PASS**
- **Invalid WAV conversion error**: Attempt to decode invalid audio file. Expected: Error caught gracefully. Actual: The `try/catch` in `transcribe` catches the error and displays it in the progress message. → **PASS**
