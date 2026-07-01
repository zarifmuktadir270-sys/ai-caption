## Challenge Summary

**Overall risk assessment**: LOW

The refactored Milestone 1 codebase and layout shell exhibit strong architectural structure, precise layout alignment, and solid unit test coverage. The critical layout bugs (e.g. Timeline block and marker offset displacement) have been correctly fixed. Drag reordering dynamically resolves spaces and prevents overlap. WebVTT parsing handles standard and short hours-optional formats. Transcription API integration uses the correct model configurations.

A few potential edge-case vulnerabilities and robustness improvements have been identified.

---

## Challenges

### [Low] Challenge 1: WebVTT Parser Millisecond Dependency

- **Assumption challenged**: Subtitle files always contain milliseconds (e.g. `MM:SS.mmm` or `HH:MM:SS.mmm`).
- **Attack scenario**: An imported WebVTT file has cues with timestamps omitting milliseconds (e.g., `01:05 --> 01:08`).
- **Blast radius**: The regex `((?:\d+:)?\d+:\d+[.,]\d+)` in `parseVTT` fails to match the cue pattern, skipping the subtitle line completely during import.
- **Mitigation**: Relax the regex in `parseVTT` to make the decimal millisecond portion optional: `((?:\d+:)?\d+:\d+(?:[.,]\d+)?)`.

### [Low] Challenge 2: Drag Reordering Time Inversion under Extremely Tight Spaces

- **Assumption challenged**: The space between adjacent cues is wide enough to fit the dragged block, or the fallback offsets preserve positive duration.
- **Attack scenario**: Dragging a cue between two cues that are extremely close (e.g., `prevCap.end = 4000` and `nextCap.start = 4002`). The algorithm executes the fallback branch:
  ```javascript
  moved.start = prevCap.end + 2; // 4002
  moved.end = nextCap.start - 2; // 4000
  ```
- **Blast radius**: `moved.end` becomes smaller than `moved.start`, leading to time inversion (negative duration) for the dragged caption. This breaks active cue indexing and timeline rendering.
- **Mitigation**: Add a safety assertion/clamp in the reorder handler to ensure that `moved.end` is always at least `moved.start + MIN_DURATION_MS` (e.g. 200ms).

### [Medium] Challenge 3: In-Browser Video/Audio Decoding Memory Pressure

- **Assumption challenged**: Browsers can reliably decode full audio channels of uploaded video files in memory.
- **Attack scenario**: A user uploads a long, high-bitrate video file (e.g., a 1-hour 1080p MP4, >500MB) to transcribe. The app calls `audioCtx.decodeAudioData(arrayBuffer)` on the full array buffer.
- **Blast radius**: The browser tab crashes due to Out of Memory (OOM), or the decoding fails due to format constraints, blocking transcription.
- **Mitigation**: Limit the file size allowed for local transcription decoding, or delegate video-to-audio extraction to a backend or optimized worker rather than decoding the entire raw audio buffer into memory.

---

## Stress Test Results

- **Run unit tests bundle (`npm test`)** → Bundled unit tests execute and pass → All 4 tests (SRT parser/generator, VTT parser/generator) passed → **PASS**
- **Verify full app structure (`node verify_milestone_1.cjs`)** → Renders the React tree and validates required layout selectors → All markup checks and components compile and render successfully → **PASS**
- **Verify static checks (`node test_challenger.cjs`)** → Validates syntax, output assets, local storage operations, and checks for offset alignment bugs → No offset displacement or drag-state bugs detected → **PASS**
- **Short WebVTT Parsing (`MM:SS.mmm`)** → Parse time formats without hour indicator (e.g., `01:05.200`) → Correctly matches regex and translates to 65200ms → **PASS**
- **Drag Reordering Timing Constraints** → Dragging first item to last and middle position → Timestamps and durations adjust dynamically without overlap → **PASS**
- **Timeline Alignment (Ruler vs Playhead vs Block)** → Verify all elements align to same baseline coordinate system → All components use relative offsets based on `HEADER_W` → **PASS**

---

## Unchallenged Areas

- **Audio/Video Playback Performance** — Browser audio decoding performance under low-power environments was not tested due to headless execution constraints.
- **Production Asset CSS Purging** — Clean build assets check verified existence but did not test dynamic styles that might be purged by Tailwind CSS.
