# Plan: South Asian Focused AI Caption and Subtitle Editor (Generation 3)

This plan details the implementation strategy for the remaining milestones, specifically focusing on the new performance sync and Higgsfield UI redesign requirements.

## Current Milestone: Milestone 2 (Waveform, Sync & Performance)
- **Objective**: Implement client-side audio extraction, custom canvas-based waveform rendering, frame-accurate caption syncing, and serialized rotoscoping model execution.
- **Tasks**:
  1. **Lock Inference Concurrency**: Enforce sequential (serialized) model execution using a locking flag in the Selfie Segmentation loop.
  2. **Smooth Subtitle Syncing**: Optimize `currentTime` update loop using `requestAnimationFrame` when playing, or throttled rendering to ensure instant caption updates without drops.
  3. **Dynamic Framerate Optimization**: Skip processing frames when the GPU/CPU is busy (e.g. if the segmentation lock is active, skip model execution for the current frame) to maintain a stable video frame rate >= 24 FPS.
  4. **Waveform Canvas**: Render the audio waveform in the timeline.
  
## Next Milestones:
- **Milestone 3: Auto-Transcription**: Secure API key storage, transcribe mode selection UI, and robust `saaras:v3` parallel list timestamps parsing.
- **Milestone 4: Interactive Timeline & Editor**: Inline editing, splitting, merging, timeline block dragging, and minimum duration collapse guards (200ms).
- **Milestone 5: Rich Caption Styling & Higgsfield UI Redesign**:
  - Apply Higgsfield-inspired pitch black (`#000000`/`#050505`) and charcoal theme.
  - Implement monochromatic white/gray hover and active states.
  - Implement word-by-word active caption animations (bounce, glow).
- **Milestone 6: Subtitle Import & Export**: SRT, VTT, and JSON project load/save.
- **Milestone 7: E2E Integration & Verification**: Run Playwright test suite and perform adversarial testing.

## Verification Checklist
- [ ] Vite compiles and builds successfully (`npm run build`).
- [ ] Playwright E2E tests pass for Milestone 2 features.
- [ ] No concurrent Selfie Segmentation requests are active.
- [ ] Video playback stays smooth (>= 24 FPS) when AI Behind Subject is active.
