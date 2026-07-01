# Scope: Milestone 2 — Waveform & Sync

## Objective
Implement client-side audio extraction and render a canvas-based audio waveform in the timeline component. Ensure playback progress syncs smoothly with the video player and updates the active captions in real-time.

## Work Items
1. **Audio Waveform Canvas Rendering**: Create a reusable canvas-based Waveform component (or integrate it directly in `Timeline.jsx`) that renders the extracted audio's peaks/waveform.
2. **Timeline Zoom & Scroll Integration**: The rendered waveform must resize dynamically based on the timeline zoom scale (`zoom` slider) and remain aligned with the grid/ruler, scrolling horizontally in sync.
3. **Robust Audio Extraction**: Verify client-side audio extraction in `AppContext.jsx` using `AudioContext` decoding. Implement graceful handling or downsampling if decoding large files to avoid browser crashes.
4. **Playback Playhead Sync**: Ensure the vertical playhead in `Timeline.jsx` and the video playback state are bidirectionally synced (dragging the playhead seeks in the video; playing the video sweeps the playhead smoothly).
5. **Active Caption Synchronization**: Ensure the correct caption text overlay is shown over the video player dynamically during playback according to `currentTime`.
