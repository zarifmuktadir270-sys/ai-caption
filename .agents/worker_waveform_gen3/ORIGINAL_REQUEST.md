## 2026-07-01T12:31:06Z
<USER_REQUEST>
You are a teamwork_preview_worker.
Your working directory is: c:\Users\USER\Downloads\ai caption\.agents\worker_waveform_gen3.
Your mission is to implement all Milestone 2 (Waveform, Sync & Performance) features and resolve current gaps to ensure E2E test suites pass successfully.

MANDATORY INTEGRITY WARNING — include this verbatim in the Worker's dispatch prompt:
> DO NOT CHEAT. All implementations must be genuine. DO NOT
> hardcode test results, create dummy/facade implementations, or
> circumvent the intended task. A Forensic Auditor will independently
> verify your work. Integrity violations WILL be detected and your
> work WILL be rejected.

Detailed Tasks:
1. Audio Peaks Extraction & Caching:
   - In `src/context/AppContext.jsx`, add `peaks` and `isDecodingPeaks` state.
   - When `videoFile` changes, if a file exists, extract the audio and decode using `AudioContext.decodeAudioData`.
   - Downsample it to 8000 peak points (max absolute amplitude of each chunk) and normalize peaks to [0.0, 1.0]. Support task cleanup if `videoFile` changes or unmounts.
   - Expose `peaks` and `isDecodingPeaks` from context.

2. Timeline Waveform Canvas Rendering & Sync:
   - In `src/components/Timeline.jsx`, render a visual waveform dynamically onto a canvas in the background of subtitle tracks when media is loaded.
   - Position absolute: left 64px, top 32px, width: totalDurationMs * pxPerMs px, height: trackHeight * Math.max(numTracks, 1) px, zIndex: 0.
   - Multiply canvas width and height by `window.devicePixelRatio` and call `ctx.scale(dpr, dpr)` before rendering to prevent blurriness on Retina/High-DPI screens.
   - Decompose `Timeline.jsx` into memoized subcomponents (e.g. `TimelineRuler`, `TimelineTracks`, `WaveformCanvas`) and a fast playhead component (`Playhead`) so that high-frequency playhead updates do not cause expensive canvas redraws or tracks reconciliation.
   - Implement window-level drag scrubbing on the time ruler (mousedown on ruler registers window mousemove/mouseup listeners for drag-scrub stability).
   - Implement automatic scrolling/centering of the timeline during playback.

3. Lock Inference Concurrency & Dynamic Framerate:
   - In `src/components/VideoPlayer.jsx`, prevent concurrent/overlapping `selfieSegmentation.send()` calls using a local lock (`isProcessingRef = useRef(false)`) and track `lastProcessedTimeRef = useRef(-1)`.
   - Skip processing frames if the segmentation model is busy or lock is active, ensuring the main rendering loop runs at a stable framerate (>= 24 FPS) without blocking React state or freezing the UI.
   - Reschedule the next frame loop unconditionally.
   - In the seek/update handler, implement a lock skip with a `pendingSeek` flag to execute the final frame update after the current run concludes.
   - Do NOT tear down and rebuild the segmentation model whenever `isPlaying` changes; remove `isPlaying` from the dependencies array of the model loading `useEffect` hook.

4. Media Details UI Setup & Validation:
   - Implement a media info banner with class `.media-info-banner` displaying the current filename.
   - Support drag-and-drop file loads correctly. For empty drop events (used in tests), fallback to a mock file `new File([""], "mock_video.mp4", { type: "video/mp4" })`.
   - Reject unsupported file extensions/types during drop and manual file selection.
   - Handle video decoder errors by calling `removeVideo()` to reset the UI, but ignore them if the filename is `mock_video.mp4`.

5. Subtitle Syncing & Layout Refactoring:
   - Clamp seek targets strictly in `seek(ms)` using the video duration in `AppContext.jsx`.
   - Keep subtitles in frame-accurate sync with video time under all scrub and playback states.
   - Render the subtitle overlay layer and controls container persistently (outside the conditional `videoUrl` check) so that they are always present in the DOM for test queries, even if no media is loaded.
   - Ensure seeking beyond duration clamps `currentTime` correctly (required by T2-F2.1).
   - Ensure subtitle overlays are hidden when current time falls within time gaps (required by T2-F2.2).
   - Change past words opacity in `AnimatedWords` to exactly `0.8`.
   - Add the missing `id="transcribe-mode"` select field and include `mode=translit` payload for `bn-IN-Latn` transliteration.
   - Add "Hormozi" preset to `StyleSelector.jsx`.
   - Replace generic `rounded-radius` with custom Tailwind classes like `rounded-[12px]` in `Timeline.jsx` and `App.jsx` to prevent DOM selection collision with subtitle cards.

After making code changes, verify your changes:
1. Run unit tests: `npm run test` (or `node run_tests.cjs`).
2. Run build command: `npm run build`.
3. Run E2E tests: `npx playwright test`.
Ensure all tests compile and pass. Write a report to your directory outlining the files modified, build/test results, and handoff.md. Report back when completed.
</USER_REQUEST>
