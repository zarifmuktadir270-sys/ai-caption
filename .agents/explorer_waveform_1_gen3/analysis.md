# Milestone 2 Technical Analysis: Waveform, Sync & Performance

## 1. Executive Summary
This analysis outlines the implementation plan for Milestone 2 (Waveform, Sync & Performance), with a focus on Task 2 (Waveform Canvas). By analyzing the existing components (`Timeline.jsx`, `AppContext.jsx`, and `VideoPlayer.jsx`), we have designed a performant, modular approach to extract audio waveform peaks, render them onto a dynamic HTML5 canvas in the background of subtitle tracks, scrub the timeline via time-ruler dragging, and synchronize playhead tracking with automatic scrolling.

To avoid performance bottlenecks during playback (where high-frequency `currentTime` updates trigger React rerenders), we recommend a component-splitting architecture. Splitting the timeline into separate memoized components ensures that the canvas and track blocks do not undergo DOM reconciliation or redraw on every playhead tick, resulting in a smooth 60 FPS user experience.

---

## 2. Codebase Review & Current Architecture
The current React application integrates video rendering with subtitle time-blocking:

### A. `src/context/AppContext.jsx`
- Manages global state including:
  - `videoFile` (File object) and `videoUrl` (blob URL).
  - `currentTime` (playback progress in milliseconds).
  - `duration` (total length of video/audio in milliseconds).
  - `isPlaying` (boolean state).
  - `videoRef` (reference to the HTML video element).
- Exposes control functions: `loadVideo`, `removeVideo`, `seek`, `togglePlay`.
- Contains helper functions (e.g., `audioBufferToWavBlob`) that demonstrate decoding video files using the Web Audio API (`AudioContext.decodeAudioData`).

### B. `src/components/VideoPlayer.jsx`
- Listens to video element events (`timeupdate`, `loadedmetadata`, `play`, `pause`, `ended`) and syncs them back to the global context state (`setCurrentTime`, `setDuration`, `setIsPlaying`).
- Uses `useApp()` to coordinate playback.
- Displays standard controls (play, pause, timeline scrubbing, upload area).

### C. `src/components/Timeline.jsx`
- Renders the subtitle timeline, ruler, and playhead.
- Implements drag-to-move and drag-to-resize handlers for subtitle blocks.
- Calculates pixel scaling dynamically:
  ```javascript
  const pxPerMs = zoom * containerW / totalDurationMs;
  ```
- Lacks any background audio waveform rendering.
- Re-renders entirely whenever `currentTime` changes because it reads `currentTime` directly from the context.

---

## 3. Waveform Audio Extraction Strategy
To render a waveform, we must extract amplitude values (peaks) from the audio track of the loaded file.

### A. Extraction Mechanism
The `AudioContext.decodeAudioData` API is used to decode the entire file in the browser. Since this operation is CPU-heavy, it should be done once when `videoFile` is loaded, and the result cached in `AppContext.jsx`.

### B. Downsampling to Peaks
Directly storing or rendering millions of audio samples causes memory bloat and slow redraws. Instead, we downsample the audio buffer to a fixed resolution (e.g., 8,000 peak values), storing only the maximum absolute amplitude for each segment.

### C. Context State Addition
We propose adding two states to `AppContext.jsx`:
- `peaks`: Array of floats `[0.0, 1.0]` representing normalized amplitudes.
- `isDecodingPeaks`: Boolean indicating if decoding is currently in progress.

#### Proposed Extraction Code in `AppContext.jsx`:
```javascript
const [peaks, setPeaks] = useState([]);
const [isDecodingPeaks, setIsDecodingPeaks] = useState(false);

useEffect(() => {
  if (!videoFile) {
    setPeaks([]);
    return;
  }

  let active = true;
  const extractPeaks = async () => {
    setIsDecodingPeaks(true);
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const arrayBuffer = await videoFile.arrayBuffer();
      const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
      
      if (!active) return;

      const channelData = audioBuffer.getChannelData(0); // Mono channel 0
      const numPeaks = 8000;
      const step = Math.ceil(channelData.length / numPeaks);
      const extracted = [];

      for (let i = 0; i < numPeaks; i++) {
        let max = 0;
        const start = i * step;
        const end = Math.min(start + step, channelData.length);
        for (let j = start; j < end; j++) {
          const val = Math.abs(channelData[j]);
          if (val > max) max = val;
        }
        extracted.push(max);
      }

      // Normalize peaks to [0, 1] range
      const maxVal = Math.max(...extracted) || 1;
      const normalized = extracted.map(v => v / maxVal);

      if (active) setPeaks(normalized);
    } catch (err) {
      console.error('Failed to decode audio for waveform:', err);
    } finally {
      if (active) setIsDecodingPeaks(false);
    }
  };

  extractPeaks();
  return () => {
    active = false;
  };
}, [videoFile]);
```

---

## 4. Canvas Rendering Implementation
In `Timeline.jsx`, we draw the waveform onto a canvas. To prevent blurriness on Retina/High-DPI screens, the canvas backing store size must be scaled by `window.devicePixelRatio`.

### A. Position and Sizing
The canvas should span the entire scrollable tracks area behind the subtitle rows:
- `left`: `HEADER_W` (64px)
- `top`: `32px` (below the time ruler)
- `width`: `msToX(totalDurationMs)` px
- `height`: `TRACK_HEIGHT * Math.max(sorted.length, 1)` px
- `zIndex`: `0` (so text blocks render on top)

### B. Optimized Rendering Hook
We redraw the canvas ONLY when the dimensions or peaks change. We use fixed bar width and gap spacing for a modern, clean waveform aesthetic.

#### Code Snippet (Waveform Canvas Component):
```javascript
import React, { useRef, useEffect } from 'react';

export const WaveformCanvas = React.memo(({ peaks, zoom, totalDurationMs, pxPerMs, trackHeight, numTracks }) => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !peaks || peaks.length === 0) return;

    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const cssWidth = totalDurationMs * pxPerMs;
    const cssHeight = trackHeight * Math.max(numTracks, 1);

    // Set physical and display sizes
    canvas.width = cssWidth * dpr;
    canvas.height = cssHeight * dpr;
    ctx.scale(dpr, dpr);

    // Clear background
    ctx.clearRect(0, 0, cssWidth, cssHeight);

    // Styling configurations
    const barWidth = 2;
    const gap = 1;
    const step = barWidth + gap;
    const totalBars = Math.floor(cssWidth / step);

    ctx.fillStyle = 'rgba(124, 107, 245, 0.35)'; // Accent translucent purple
    const midY = cssHeight / 2;

    for (let i = 0; i < totalBars; i++) {
      const peakIndex = Math.floor((i / totalBars) * peaks.length);
      const peakValue = peaks[peakIndex] || 0;

      const barHeight = peakValue * cssHeight * 0.75; // Padding 75%
      const x = i * step;
      const y = midY - barHeight / 2;

      ctx.fillRect(x, y, barWidth, barHeight);
    }
  }, [peaks, zoom, totalDurationMs, pxPerMs, trackHeight, numTracks]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute pointer-events-none"
      style={{
        left: '64px', // HEADER_W
        top: '32px',
        width: `${totalDurationMs * pxPerMs}px`,
        height: `${trackHeight * Math.max(numTracks, 1)}px`,
        zIndex: 0,
      }}
    />
  );
});
```

---

## 5. Playhead Sync & Scrubbing
Scrubbing and playhead sync are critical for alignment. We detail two advanced mechanisms:

### A. Window-Level Drag Scrubbing
Scrubbing by clicking and dragging on the time ruler should capture mouse movements anywhere on the window. This prevents scrubbing from failing if the user moves the cursor outside the time ruler during a drag.

#### Code Snippet for Time Ruler:
```javascript
const handleRulerMouseDown = useCallback((e) => {
  e.preventDefault();
  const rect = e.currentTarget.getBoundingClientRect();
  const getMsFromEvent = (moveEvent) => {
    const x = moveEvent.clientX - rect.left - HEADER_W;
    return Math.round(xToMs(Math.max(0, x)));
  };

  seek(getMsFromEvent(e));

  const handleMouseMove = (moveEvent) => {
    seek(getMsFromEvent(moveEvent));
  };

  const handleMouseUp = () => {
    window.removeEventListener('mousemove', handleMouseMove);
    window.removeEventListener('mouseup', handleMouseUp);
  };

  window.addEventListener('mousemove', handleMouseMove);
  window.addEventListener('mouseup', handleMouseUp);
}, [seek, xToMs]);
```

### B. Auto-Scrolling During Playback
When the playhead moves past the visible viewport, the container should auto-scroll forward to keep the playhead in sight. To avoid interfering with subtitle dragging, auto-scroll is disabled if the user is dragging.

```javascript
useEffect(() => {
  if (!isPlaying || dragging || !containerRef.current) return;

  const container = containerRef.current;
  const playheadX = msToX(currentTime);
  const scrollLeft = container.scrollLeft;
  const viewportWidth = container.clientWidth - HEADER_W;

  const rightBoundary = scrollLeft + viewportWidth * 0.85; // Scroll trigger at 85% width
  const leftBoundary = scrollLeft;

  if (playheadX > rightBoundary) {
    container.scrollLeft = playheadX - viewportWidth * 0.2; // Reposition playhead to 20% width
  } else if (playheadX < leftBoundary) {
    container.scrollLeft = playheadX - viewportWidth * 0.2;
  }
}, [currentTime, isPlaying, dragging, zoom, pxPerMs]);
```

---

## 6. React Performance Optimization Strategy
React components re-render by default when any state in the context changes. Because `currentTime` updates dozens of times per second during playback, the entire `Timeline.jsx` component would recalculate and re-evaluate virtual DOM trees for every subtitle block and time marker.

### A. The Performance Bottleneck
Redrawing the waveform canvas or rebuilding hundreds of subtitle DOM nodes 60 times a second leads to micro-stuttering, particularly on low-end systems or mobile devices.

### B. Solution: Component Decomposition & Memoization
We propose splitting `Timeline.jsx` into nested, memoized components:

1. **`TimelineRuler`**:
   - Renders time labels and marker ticks.
   - Memoized. Only updates when `zoom`, `totalDurationMs`, or `pxPerMs` change.
2. **`TimelineTracks`**:
   - Renders row identifiers and the draggable/resizable subtitle block tracks.
   - Memoized. Only updates when `captions` data change or when a drag starts/ends.
3. **`WaveformCanvas`**:
   - Renders the audio peaks canvas.
   - Memoized. Only updates when `peaks`, `zoom`, or layout height change.
4. **`Playhead`**:
   - Renders the single vertical playhead line.
   - Receives `currentTime` and `pxPerMs`. Re-renders on every tick, which is fast and lightweight because its DOM footprint is minimal (one `div`).

By applying `React.memo` to the first three sub-components, we isolate the expensive UI elements from the high-frequency playhead ticks.
