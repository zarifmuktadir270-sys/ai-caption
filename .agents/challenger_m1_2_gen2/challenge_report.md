# Challenge Report - Milestone 1 Verification

**Overall risk assessment**: MEDIUM

---

## 1. Executive Summary
We have conducted a thorough, empirical review and verification of the Milestone 1 codebase and layout shell. 
- All standard test scripts ('node test_challenger.cjs', 'node verify_milestone_1.cjs', 'npm test' / 'node run_tests.cjs', and 'npm run build') execute and pass cleanly.
- Drag-and-drop subtitle reordering works dynamically and updates context state using `setCaptions`, but exhibits critical boundary issues (e.g., negative duration, duration reduction below `MIN_DURATION_MS`, and timeline overlap bugs).
- Timeline ruler markers, playhead, and subtitle blocks align correctly using a shared `HEADER_W` offset (`64px`).
- WebVTT parsing correctly handles standard and short formats (`MM:SS.mmm`).
- Auto-transcription correctly integrates selected languages (`bn-IN`, `en-US`, `bn-IN-Latn`) and uses the `saaras:v3` model format while supporting fallbacks.

---

## 2. Key Challenges & Vulnerabilities

### [High] Challenge 1: Drag Reordering Timing Invariants Violation (Negative Durations & Overlaps)
- **Assumption challenged**: The drag reordering logic assumes that inserting a segment at a new position and updating its times using adjacent boundaries always results in a valid subtitle interval.
- **Attack scenario**: 
  1. Dragging a segment between two consecutive segments whose gap is extremely narrow (e.g., `< 4 ms`) causes the moved segment's end time to be computed as less than its start time (`start = prevCap.end + 2`, `end = nextCap.start - 2`).
  2. Dragging a segment to the very front (`to === 0`) when the first segment starts at `0 ms` forces both segments to overlap at `0 ms` and forces the moved segment's duration to shrink to `10 ms`, violating the `MIN_DURATION_MS = 200` invariant.
- **Blast radius**: Subtitle segments with negative duration or invalid timestamps will break rendering/highlighting in components and cause unexpected layout rendering (e.g. backward or invisible blocks on the timeline).
- **Mitigation**: Implement strict validation bounds in `handleDragEnd` (in `SubtitleList.jsx`) to enforce `MIN_DURATION_MS` and prevent `start >= end`. If a segment doesn't fit, clamp or shift neighboring segments, or revert the drag.

### [Medium] Challenge 2: Blocking Web Audio API Decoding & Memory Overload
- **Assumption challenged**: The app assumes it can synchronously load and decode full video files in the browser using `AudioContext.decodeAudioData` for auto-transcription.
- **Attack scenario**: A user uploads a video file larger than 100MB or longer than 10 minutes. The browser attempts to decode the entire file in-memory, causing major main-thread lag (UI freeze) or an Out-of-Memory (OOM) browser tab crash. If a video does not contain an audio track, decoding will reject and fail silently without descriptive user feedback.
- **Blast radius**: Application freezes or crashes when processing moderate to large video files.
- **Mitigation**: Use a chunked, streaming audio extractor, run decoding inside a Web Worker, or extract audio on a backend instead of decoding the full file on the main browser thread.

### [Low] Challenge 3: Inadequate Zoom Scaling on Long Timelines
- **Assumption challenged**: The timeline assumes a fixed linear zoom model (`zoom * containerW / totalDurationMs`) is suitable for all media durations.
- **Attack scenario**: When a video of longer duration (e.g., 2 hours) is loaded, the zoom factor becomes extremely small (`pxPerMs ≈ 0.0001 px/ms`). A standard 3-second caption block renders with a width of less than `1px`, making it invisible and making handles impossible to drag or click.
- **Blast radius**: Timeline interface becomes completely unusable for media files longer than a few minutes.
- **Mitigation**: Implement a logarithmic zoom or adapt the zoom slider min/max ranges dynamically based on the total media duration.

---

## 3. Stress Test Results

| Scenario | Expected Behavior | Actual Behavior | Pass/Fail |
|---|---|---|---|
| Run `node test_challenger.cjs` | All syntax and static checks pass | All checks pass | PASS |
| Run `node verify_milestone_1.cjs` | Syntax, build output, and serverless render tests pass | All checks pass | PASS |
| Run `node run_tests.cjs` (`npm test`) | Unit tests for SRT/WebVTT parsing/generation pass | All tests pass | PASS |
| Run `npm run build` (`vite build`) | Vite builds project cleanly without errors | Output bundle built successfully | PASS |
| Drag a caption between two segments with 2ms gap | Caption placed with valid start < end | Caption placed with `start: 6002`, `end: 6000` (Negative duration) | **FAIL** |
| Drag a caption to index 0 when front starts at 0ms | Caption duration stays >= 200ms without overlap | Caption overlaps at `0ms` with duration of `10ms` | **FAIL** |
| Parse short WebVTT time `01:05.200` | Parse to 65200 ms | Parsed to 65200 ms | PASS |
| Parse standard WebVTT time `00:01:05.200` | Parse to 65200 ms | Parsed to 65200 ms | PASS |

---

## 4. Unchallenged Areas
- **Video/Audio rendering performance**: Not stress-tested under different browser codecs since testing occurred in a node/mock/offline context.
- **Sarvam AI STT API limits**: Request throttling, network timeouts, and token authentication rates were not tested since the API was mocked.
