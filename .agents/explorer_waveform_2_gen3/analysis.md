# Milestone 2 Code Exploration: Concurrency Locking & Framerate Optimization

## Executive Summary
The current implementation of the rotoscoping feature (AI Behind Subject) in `VideoPlayer.jsx` suffers from performance degradation, potential browser freezes, and race conditions due to concurrent/overlapping `selfieSegmentation.send()` calls during scrubbing/playback and model recreation on every play/pause. To resolve this, we recommend introducing a local `useRef` lock (`isProcessingRef`) to guarantee sequential model execution, skipping frames when the model is busy, and optimizing the dependency graph to prevent rebuilding the MediaPipe model during state updates.

---

## 1. Problem Statement & Root Cause Analysis

### A. Concurrent & Overlapping Model Requests
In `src/components/VideoPlayer.jsx`, the MediaPipe selfie segmentation model's `.send()` method is asynchronous and resource-intensive. 
Currently, there is no synchronization lock to ensure that previous calls to `selfieSegmentation.send()` have finished before a new one starts. This causes overlapping requests in two scenarios:
1. **Scrubbing/Seeking when paused**: Multiple `seeked` and `timeupdate` events trigger `handleSeekOrUpdate` in rapid succession. Because there is no check, several `.send()` calls execute concurrently on the same model instance, leading to WebGL issues, heavy CPU load, and UI lag.
2. **Playback Loop**: In the frame loop (`processFrame`), if the model takes longer to run than the frame interval (e.g., >16.6ms for 60fps or >33.3ms for 30fps), the next frame callback can schedule another `.send()` call before the current one finishes, clogging the event loop.

### B. Unnecessary Model Churn on Play/Pause
The `useEffect` hook that manages the rotoscoping loop has `isPlaying` in its dependency array:
```javascript
217:   }, [isBehindSubjectEnabled, videoUrl, isPlaying]);
```
Every time the video is played or paused:
1. The cleanup function runs, which completely closes the MediaPipe model via `selfieSegmentation.close()`.
2. The hook executes again, calls `initModel()`, downloads the model script from CDN if needed, instantiates `window.SelfieSegmentation`, and sets options.
This destruction and reconstruction of the ML pipeline on every play/pause causes massive latency spikes (lag of 500ms to 2s) and makes playback extremely stuttery.

### C. Redundant Processing on High-Refresh Screens
When `video.requestVideoFrameCallback` is not supported, the code falls back to `requestAnimationFrame(processFrame)`. On modern high-refresh-rate displays (120Hz, 144Hz, etc.), `requestAnimationFrame` runs much faster than the actual video frame rate (typically 24 FPS or 30 FPS). Without tracking whether the frame content has changed, the model processes the exact same frame image multiple times, causing huge wasted CPU/GPU cycles.

---

## 2. Code Observations & Evidence Chain

### Evidence 1: Async model invocation without locks in `processFrame`
Lines 79-98 in `src/components/VideoPlayer.jsx` show:
```javascript
79:     const processFrame = async () => {
80:       if (!active || !videoRef.current || !selfieSegmentation) return;
81:       const video = videoRef.current;
82: 
83:       if (!video.paused && !video.ended) {
84:         try {
85:           await selfieSegmentation.send({ image: video });
86:         } catch (e) {
87:           console.error('Selfie Segmentation process error:', e);
88:         }
89:       }
90: 
91:       if (active) {
92:         if (video.requestVideoFrameCallback) {
93:           frameId = video.requestVideoFrameCallback(processFrame);
94:         } else {
95:           frameId = requestAnimationFrame(processFrame);
96:         }
97:       }
98:     };
```
*Reasoning*: While `await selfieSegmentation.send({ image: video })` yields execution, other events or context changes can trigger additional calls or trigger a loop restart, and there is no safeguard to detect if the model is currently active.

### Evidence 2: Overlapping event listeners during seeking/scrubbing
Lines 162-171 in `src/components/VideoPlayer.jsx` show:
```javascript
162:     const handleSeekOrUpdate = async () => {
163:       const video = videoRef.current;
164:       if (video && video.paused && selfieSegmentation) {
165:         try {
166:           await selfieSegmentation.send({ image: video });
167:         } catch (e) {
168:           // ignore transient frame capture errors
169:         }
170:       }
171:     };
```
*Reasoning*: Rapid scrubbing when paused fires `seeked` and `timeupdate` multiple times. Without a concurrency lock, multiple `send()` operations run concurrently.

### Evidence 3: State variables from AppContext
In `src/context/AppContext.jsx`, we see the following state variables:
```javascript
48:   const [isBehindSubjectEnabled, setIsBehindSubjectEnabled] = useState(false);
49:   const [isRotorLoading, setIsRotorLoading] = useState(false);
```
These control loading status and active status, but do not provide a frame-by-frame execution lock.

---

## 3. Recommended Implementation Strategy

To address the observed issues, we propose four main modifications:
1. **Local Concurrency Lock (`isProcessingRef`)**: Track model execution state without causing React re-renders.
2. **Sequential Model Scrubbing (`pendingSeek` flags)**: Ensure the final scrubbed frame is always processed and rendered, avoiding stale canvas outlines.
3. **Model Persistence**: Remove `isPlaying` from the `useEffect` dependencies, relying on video play/pause event listeners to start/stop the animation loop while keeping the model instance alive.
4. **Frame Change Guard (`lastProcessedTimeRef`)**: Prevent redundant processing of identical frame times on high refresh-rate monitors.

### Proposed Code Structure

Here is how the modified `useEffect` for the rotoscoping loop in `src/components/VideoPlayer.jsx` should look:

```javascript
  // Local flags for concurrency and frame tracking
  const isProcessingRef = useRef(false);
  const lastProcessedTimeRef = useRef(-1);

  // Rotoscoping (AI Subject Separation) Loop
  useEffect(() => {
    if (!isBehindSubjectEnabled || !videoUrl || !videoRef.current) {
      if (canvasRef.current) {
        const ctx = canvasRef.current.getContext('2d');
        ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      }
      return;
    }

    let active = true;
    let selfieSegmentation = null;
    let frameId = null;
    let pendingSeek = false;

    const loadScript = () => {
      if (window.SelfieSegmentation) return Promise.resolve(true);
      return new Promise((resolve) => {
        const script = document.createElement('script');
        script.src = 'https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation/selfie_segmentation.js';
        script.crossOrigin = 'anonymous';
        script.onload = () => resolve(true);
        script.onerror = () => resolve(false);
        document.head.appendChild(script);
      });
    };

    const processFrame = async () => {
      if (!active || !videoRef.current || !selfieSegmentation) return;
      const video = videoRef.current;

      if (!video.paused && !video.ended) {
        const currentVideoTime = video.currentTime;
        // Optimization: Only process if the video timestamp has advanced
        if (currentVideoTime !== lastProcessedTimeRef.current) {
          // Lock check: Skip frame if model is already busy
          if (!isProcessingRef.current) {
            isProcessingRef.current = true;
            lastProcessedTimeRef.current = currentVideoTime;
            try {
              await selfieSegmentation.send({ image: video });
            } catch (e) {
              console.error('Selfie Segmentation process error:', e);
            } finally {
              isProcessingRef.current = false;
            }
          }
        }
      }

      // Always reschedule processFrame so the main rendering loop remains responsive (>= 24 FPS)
      if (active) {
        if (video.requestVideoFrameCallback) {
          frameId = video.requestVideoFrameCallback(processFrame);
        } else {
          frameId = requestAnimationFrame(processFrame);
        }
      }
    };

    const initModel = async () => {
      setIsRotorLoading(true);
      const scriptLoaded = await loadScript();
      if (!scriptLoaded || !active) {
        setIsRotorLoading(false);
        return;
      }

      try {
        selfieSegmentation = new window.SelfieSegmentation({
          locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation/${file}`
        });

        selfieSegmentation.setOptions({
          modelSelection: 1, // landscape model
        });

        selfieSegmentation.onResults((results) => {
          if (!active || !canvasRef.current) return;
          const canvas = canvasRef.current;
          const video = videoRef.current;
          if (!video) return;

          if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
          }

          const ctx = canvas.getContext('2d');
          ctx.save();
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(results.segmentationMask, 0, 0, canvas.width, canvas.height);
          ctx.globalCompositeOperation = 'source-in';
          ctx.drawImage(results.image, 0, 0, canvas.width, canvas.height);
          ctx.restore();
        });

        setIsRotorLoading(false);

        // Run frame process loop if video is already playing
        if (!videoRef.current.paused && !videoRef.current.ended) {
          if (videoRef.current.requestVideoFrameCallback) {
            frameId = videoRef.current.requestVideoFrameCallback(processFrame);
          } else {
            frameId = requestAnimationFrame(processFrame);
          }
        }
      } catch (err) {
        console.error('Selfie Segmentation initialization failed:', err);
        setIsRotorLoading(false);
      }
    };

    initModel();

    // Trigger update on seek when video is paused
    const handleSeekOrUpdate = async () => {
      const video = videoRef.current;
      if (video && video.paused && selfieSegmentation) {
        // If the model is busy, mark as pending and skip this event
        if (isProcessingRef.current) {
          pendingSeek = true;
          return;
        }

        isProcessingRef.current = true;
        pendingSeek = false;
        try {
          await selfieSegmentation.send({ image: video });
        } catch (e) {
          // ignore transient frame capture errors
        } finally {
          isProcessingRef.current = false;
          // If a new seek occurred while processing, re-run immediately to draw the final state
          if (pendingSeek && active) {
            handleSeekOrUpdate();
          }
        }
      }
    };

    const video = videoRef.current;
    const onPlay = () => {
      if (selfieSegmentation && !frameId) {
        if (video.requestVideoFrameCallback) {
          frameId = video.requestVideoFrameCallback(processFrame);
        } else {
          frameId = requestAnimationFrame(processFrame);
        }
      }
    };

    const onPause = () => {
      if (frameId) {
        if (video.cancelVideoFrameCallback) {
          video.cancelVideoFrameCallback(frameId);
        } else {
          cancelAnimationFrame(frameId);
        }
        frameId = null;
      }
    };

    video.addEventListener('play', onPlay);
    video.addEventListener('pause', onPause);
    video.addEventListener('seeked', handleSeekOrUpdate);
    video.addEventListener('timeupdate', handleSeekOrUpdate);

    return () => {
      active = false;
      isProcessingRef.current = false;
      lastProcessedTimeRef.current = -1;

      video.removeEventListener('play', onPlay);
      video.removeEventListener('pause', onPause);
      video.removeEventListener('seeked', handleSeekOrUpdate);
      video.removeEventListener('timeupdate', handleSeekOrUpdate);
      
      if (frameId) {
        if (video.cancelVideoFrameCallback) {
          video.cancelVideoFrameCallback(frameId);
        } else {
          cancelAnimationFrame(frameId);
        }
      }
      if (selfieSegmentation) {
        selfieSegmentation.close();
      }
    };
  }, [isBehindSubjectEnabled, videoUrl]); // Omitted isPlaying dependency to persist model
```

---

## 4. Verification Methods

### Manual Verification
1. **Concurrency Lock Check**:
   - Run the app using `npm run dev`.
   - Enable "Behind Subject (AI Rotor)".
   - Open browser developer tools and check for any console errors during playback and fast scrubbing.
   - Verify that there are zero concurrent execution warnings or context losses.
2. **UI Responsiveness & Framerate**:
   - Open Chrome DevTools > Rendering > Frame Rendering Stats.
   - Start video playback with "Behind Subject (AI Rotor)" enabled.
   - Verify that the framerate does not dip below 24 FPS and that there are no lag spikes or frame drops during UI state transitions.
   - Pause the video and scrub the playhead rapidly. Verify that the app handles scrubbing without UI freezes.
3. **Play/Pause Transition**:
   - Click Play and Pause repeatedly.
   - Verify that the "Loading AI..." loader does not re-appear and there are no pauses/stuttering on play/pause actions, indicating that the MediaPipe model is persisting rather than being recreated.

### Automated Test Verification
Run the E2E test suite to verify that the application has not regressed on any key functionalities:
```bash
cmd /c "npm test"
```
And to run the Playwright E2E suite:
```bash
cmd /c "npx playwright test"
```
Ensure that existing tests continue to build and compile successfully.
