# Scope: Milestone 2 (Waveform, Sync & Performance)

## Architecture
- Canvas-based audio waveform visualization synchronized with playback time.
- MediaPipe Selfie Segmentation for subject extraction ("AI Rotor").
- Optimizations for frame-accurate syncing and serialized inference execution.

## Milestones & Tasks
- **Task 1: Media Details & UI Setup**:
  - Implement a media info banner with class `.media-info-banner` displaying the current filename (required by test T1-F1.3).
  - Support drag-and-drop file loads correctly.
- **Task 2: Waveform Canvas**:
  - Render a visual waveform dynamically when audio/video is loaded.
  - Draw timeline markers and keep playhead in sync with `currentTime`.
- **Task 3: Lock Inference Concurrency**:
  - Prevent concurrent/overlapping `selfieSegmentation.send()` requests in `VideoPlayer.jsx`. Use a local lock (like a `useRef` boolean flag) so that model execution is sequential.
- **Task 4: Smooth Subtitle Syncing**:
  - Keep subtitles in frame-accurate sync with video time under all scrub and playback states.
  - Ensure seeking beyond duration clamps `currentTime` correctly (required by T2-F2.1).
  - Ensure subtitle overlays are hidden when current time falls within time gaps (required by T2-F2.2).
- **Task 5: Dynamic Framerate Optimization**:
  - Skip processing frames if the segmentation model is busy or lock is active, ensuring the main rendering loop runs at a stable framerate (>= 24 FPS) without blocking React state or freezing the UI.

## Interface Contracts
- AppContext `currentTime` state must update in sync with video playback.
- Subtitle overlays must render the correct segment matching `currentTime`.
- Target files for changes: `src/components/VideoPlayer.jsx`, `src/components/Timeline.jsx`, `src/context/AppContext.jsx`.
