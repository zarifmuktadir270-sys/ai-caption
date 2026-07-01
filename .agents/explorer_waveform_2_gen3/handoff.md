# Handoff Report: Milestone 2 Concurrency Locking & Framerate Optimization (Task 3 & 5)

This report details the findings and implementation recommendations for Milestone 2, specifically addressing Task 3 (Lock Inference Concurrency) and Task 5 (Dynamic Framerate Optimization).

---

## 1. Observation

In `src/components/VideoPlayer.jsx`, the following behaviors and lines were observed:

### A. Lack of Concurrency Control
* **File & Lines**: `src/components/VideoPlayer.jsx`, lines 79-98 (`processFrame`) and lines 162-171 (`handleSeekOrUpdate`).
* **Verbatim Code**:
  ```javascript
  79:     const processFrame = async () => {
  80:       if (!active || !videoRef.current || !selfieSegmentation) return;
  81:       const video = videoRef.current;
  82: 
  83:       if (!video.paused && !video.ended) {
  84:         try {
  85:           await selfieSegmentation.send({ image: video });
  ...
  162:     const handleSeekOrUpdate = async () => {
  163:       const video = videoRef.current;
  164:       if (video && video.paused && selfieSegmentation) {
  165:         try {
  166:           await selfieSegmentation.send({ image: video });
  ```
* **Tool Command**: `view_file` on `src/components/VideoPlayer.jsx`.
* **Finding**: `selfieSegmentation.send()` is invoked asynchronously without checking if a prior inference is still running.

### B. Unnecessary Model Lifecycle Recreation
* **File & Lines**: `src/components/VideoPlayer.jsx`, lines 54-217 (the rotoscoping `useEffect` hook).
* **Verbatim Code**:
  ```javascript
  54:   // Rotoscoping (AI Subject Separation) Loop
  55:   useEffect(() => {
  ...
  217:   }, [isBehindSubjectEnabled, videoUrl, isPlaying]);
  ```
* **Finding**: The presence of `isPlaying` in the dependency array causes the entire MediaPipe model setup (`initModel`) and cleanup (`selfieSegmentation.close()`) to run whenever the play/pause state changes.

### C. Redundant Rendering Runs
* **File & Lines**: `src/components/VideoPlayer.jsx`, lines 92-96.
* **Verbatim Code**:
  ```javascript
  92:         if (video.requestVideoFrameCallback) {
  93:           frameId = video.requestVideoFrameCallback(processFrame);
  94:         } else {
  95:           frameId = requestAnimationFrame(processFrame);
  96:         }
  ```
* **Finding**: When falling back to `requestAnimationFrame`, the loop runs at screen refresh speed (60Hz to 144Hz+) and processes identical frame frames even if the video timeline has not progressed.

---

## 2. Logic Chain

1. **Premise 1**: MediaPipe's `selfieSegmentation.send()` is asynchronous, resource-heavy, and not re-entrant. Executing concurrent calls causes heavy CPU/GPU overhead, WebGL error warnings, and UI freezes.
2. **Premise 2**: From **Observation A**, `handleSeekOrUpdate` executes `selfieSegmentation.send` directly upon receiving `seeked` and `timeupdate` events without checking if a prior run is active.
3. **Premise 3**: Fast scrubbing fires dozens of these events in a short time. Therefore, overlapping `send()` calls are guaranteed to occur during scrubbing, causing the browser UI to freeze and drop below 24 FPS.
4. **Premise 4**: From **Observation B**, since `isPlaying` is in the dependency array of the rotoscoping hook, toggling play/pause forces a full model teardown and rebuild cycle. This creates huge latency (500ms to 2s lag) when starting or stopping playback.
5. **Premise 5**: From **Observation C**, without a frame timestamp verification check, `requestAnimationFrame` forces the model to process duplicate frames on fast monitors, wasting rendering resources.
6. **Conclusion**: Introducing a `useRef` lock (`isProcessingRef`) will prevent overlapping runs. Bypassing execution on busy cycles but continuing to schedule the next frame guarantees frame skipping. Removing `isPlaying` from the dependency array will maintain model persistence, and tracking the last processed time (`lastProcessedTimeRef`) will skip redundant frames.

---

## 3. Caveats

* **Scrubbing/Seeking Latency**: Since seeking frames are skipped while the lock is active, the very last seek frame might be skipped unless a retry logic (such as a `pendingSeek` flag) is utilized. The proposed retry logic resolves this.
* **Fallback Behavior**: On older browsers lacking `requestVideoFrameCallback`, the fallback to `requestAnimationFrame` depends on browser timer precision to fetch correct `video.currentTime` values.

---

## 4. Conclusion

To implement Task 3 (Lock Inference Concurrency) and Task 5 (Dynamic Framerate Optimization), we recommend modifying `src/components/VideoPlayer.jsx` to:
1. Include a local `isProcessingRef` and `lastProcessedTimeRef` ref.
2. In `processFrame`, check if `isProcessingRef.current` is false and if the current frame timestamp differs from `lastProcessedTimeRef.current` before running `.send()`. Reschedule the next frame loop unconditionally.
3. In `handleSeekOrUpdate`, implement a lock skip with a `pendingSeek` flag to execute the final frame update after the current run concludes.
4. Remove `isPlaying` from the `useEffect` dependencies and rely on existing play/pause event listeners to toggle the frame loop without tearing down the model.

---

## 5. Verification Method

### A. Manual Verification
1. Run `cmd /c "npm run dev"` to spin up the local server.
2. Load a video file and toggle "Behind Subject (AI Rotor)".
3. Verify that repeatedly pressing Play/Pause does not trigger the loading indicator or cause stuttering.
4. Scrub the progress bar rapidly. Verify that the UI remains highly responsive (>= 24 FPS) and no overlapping execution warnings appear in the console.

### B. Automated Test Command
Run the unit test suite to check that imports and exports are intact:
```bash
cmd /c "npm test"
```
Ensure build compiles correctly:
```bash
cmd /c "npm run build"
```
Ensure Playwright tests pass:
```bash
cmd /c "npx playwright test"
```
If any of these fail due to compilation errors, the verification has failed.
