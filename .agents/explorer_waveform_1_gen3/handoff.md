# Handoff Report: Milestone 2, Task 2 (Waveform Canvas)

## 1. Observation
- **Timeline State**: Checked `src/components/Timeline.jsx`. On lines 8-9, the context values are extracted:
  ```javascript
  const { captions, updateCaption, currentTime, duration, seek } = useApp();
  ```
  We observed that the timeline currently lacks background canvas rendering for audio waveform visualization.
- **Audio Extraction Clue**: Checked `src/context/AppContext.jsx`. On lines 186-196, under the `transcribe` function, the code shows how audio is extracted and decoded from the raw file:
  ```javascript
  const audioCtx = new AudioContext();
  const arrayBuffer = await videoFile.arrayBuffer();
  const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
  ```
- **Test Integrity**: Executed the unit tests directly via command:
  ```powershell
  node run_tests.cjs
  ```
  Resulting output:
  ```
  Bundling unit tests...
  Running unit tests bundle...
  --- Running SRT / VTT Parser & Generator Unit Tests ---
  [PASS] SRT Parser unit test
  [PASS] VTT Parser unit test
  [PASS] SRT Generator unit test
  [PASS] VTT Generator unit test
  --- All Unit Tests Passed Successfully ---
  ```
- **Build Verification**: Executed a production build using Vite:
  ```powershell
  node node_modules/vite/bin/vite.js build
  ```
  Resulting output:
  ```
  vite v5.4.21 building for production...
  transforming...
  ✓ 1513 modules transformed.
  rendering chunks...
  computing gzip size...
  dist/index.html                   1.30 kB │ gzip:  0.64 kB
  dist/assets/index-Bh9f-Fe1.css   21.41 kB │ gzip:  4.75 kB
  dist/assets/index-CPY7sdj9.js   207.98 kB │ gzip: 63.64 kB
  ✓ built in 4.87s
  ```

---

## 2. Logic Chain
- **A. Context Audio Peak Caching**: Audio decoding using `AudioContext.decodeAudioData` is a CPU and memory intensive task. Performing decoding multiple times if the timeline component unmounts is a performance bottleneck. Therefore, we should extract the audio track once when the video file changes, downsample it to a fixed array of peak amplitudes (e.g. 8000 points), and cache it in the `AppContext` state (`peaks`, `isDecodingPeaks`).
- **B. Backing Store Resolution**: Standard canvas drawing can look blurry on high-DPI displays. Therefore, the implementation must multiply the canvas width and height by `window.devicePixelRatio` and call `ctx.scale(dpr, dpr)` prior to rendering.
- **C. Background Placement**: Subtitles must remain readable on top of the waveform. Therefore, the canvas needs to be absolute-positioned with `left: 64px` (matching the timeline row header width), `top: 32px` (matching the time ruler height), and a lower `zIndex: 0` underneath the tracks.
- **D. Scrubbing Precision**: Simple ruler click scrubs can feel clunky if the mouse is dragged out of the ruler boundaries. Therefore, we should implement window-level event listeners for `mousemove` and `mouseup` triggered on ruler `mousedown`.
- **E. Rendering Isolation**: The `currentTime` changes frequently during video playback, triggering continuous timeline re-renders. If the entire timeline re-evaluates all subtitle elements and redraws the canvas on each tick, frame drops occur. Therefore, we must split the `Timeline` into smaller components (`TimelineRuler`, `TimelineTracks`, `WaveformCanvas`, `Playhead`) and wrap the first three in `React.memo` so that playhead updates only redraw the playhead element itself.

---

## 3. Caveats
- **Memory Consumption**: Loading the raw media file as an `ArrayBuffer` in memory for `decodeAudioData` is unavoidable without external native dependencies (which are prohibited by network constraints). For files larger than 100MB, this could lead to spikes in browser memory usage.
- **Timeline Length Cappings**: Extremely long media (e.g., hours) with large zoom values could attempt to allocate canvases exceeding the browser's max texture dimensions. The current zoom slider max of `5x` keeps this within safe limits for typical user videos (under 15 minutes).

---

## 4. Conclusion
We conclude that the codebase is ready for the implementation of the Milestone 2 Task 2 Waveform Canvas. The recommended strategy is:
1. Update `src/context/AppContext.jsx` to perform single-run audio peak extraction and expose `peaks` and `isDecodingPeaks`.
2. Add a memoized `<WaveformCanvas>` inside `src/components/Timeline.jsx` which renders the peaks centered vertically using a high-DPI-scaled context.
3. Split `src/components/Timeline.jsx` into memoized subcomponents to prevent timeline updates from lagging.
4. Implement window-level drag scrubbing on the time ruler and automatic view centering/scrolling during playback.

---

## 5. Verification Method
- **Verify Unit Tests**: Run `node run_tests.cjs` to confirm existing test cases pass.
- **Verify Build Output**: Run `node node_modules/vite/bin/vite.js build` to guarantee compilation is successful.
- **Invalidation Condition**: If the production build fails, or if unit tests fail to pass, the codebase has been broken.
