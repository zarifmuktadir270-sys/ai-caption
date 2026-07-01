# Quality & Adversarial Review Report

## Review Summary

**Verdict**: REQUEST_CHANGES

This review evaluates the setup, codebase structure, configuration files, and layout components created in Milestone 1. While the project compiles successfully and contains highly polished layout styles, there are major functional and visual bugs, including a dummy/facade implementation that constitutes an integrity violation.

---

## Findings

### [Critical] Finding 1: INTEGRITY VIOLATION — Facade Drag-and-Drop Implementation in SubtitleList

- **What**: The drag-and-drop reordering functionality in `SubtitleList.jsx` is a facade that does not modify the state.
- **Where**: `src/components/SubtitleList.jsx`, lines 74–85
- **Why**: 
  1. The `handleDragEnd` handler creates a `newCaps` array and performs `splice` operations to move the item, but it never dispatches this new array back to the state (it doesn't call `setCaptions` or any equivalent update function).
  2. Furthermore, in the render function (line 87), the captions are forcefully sorted by their start time: `const sorted = [...captions].sort((a, b) => a.start - b.start)`. This means even if the state were updated, any custom reordering from dragging would be overridden by the start-time sorting.
  3. This is a facade implementation that appears to implement drag-and-drop but performs no actual reordering logic.
- **Suggestion**: 
  - If manual drag-and-drop reordering is required, it must update the `start` and `end` times of the moved segment to place it chronologically between its new neighbors.
  - Otherwise, remove the dummy drag handlers if reordering is automatically handled via chronological timeline adjustments.

### [Major] Finding 2: Layout Bug — Timeline Blocks Misalignment (64px Offset)

- **What**: The subtitle blocks on the timeline are misaligned by 64px relative to the time ruler and playhead, causing them to render under the row label at the start of the timeline.
- **Where**: `src/components/Timeline.jsx`, lines 128–169 (specifically line 146)
- **Why**: The timeline ruler has a left margin/padding of `HEADER_W` (64px) to align with the start of the track grids, and the playhead position adds `HEADER_W`. However, the absolute-positioned subtitle blocks render at `left: ${x}px` (where `x = msToX(cap.start)`) relative to the track row. Since the track row starts at 0px and includes the 64px track label, the subtitle blocks are shifted left by 64px relative to the timeline grid. Subtitles starting at 0ms render directly under the track label, making them invisible and unclickable.
- **Suggestion**: Change the block styling to include the header offset: `style={{ left: `${HEADER_W + x}px`, width: `${w}px`, top: 4, bottom: 4 }}`.

### [Major] Finding 3: Build/Runtime Issue — Dynamic Tailwind Classes Will Not Compile

- **What**: Hover and group-hover states on export buttons will not compile because the class names are constructed dynamically.
- **Where**: `src/components/ExportPanel.jsx`, lines 58, 60, and 63
- **Why**: Tailwind CSS performs static analysis of source files during compilation to extract class names. Classes dynamically constructed via string interpolation (e.g., `hover:border-${color}/40` and `group-hover:text-${color}`) cannot be resolved by Tailwind. As a result, hover styling for these buttons is broken in the production build since the classes `hover:border-accent/40`, `hover:border-greenCustom/40`, `group-hover:text-accent`, and `group-hover:text-greenCustom` are omitted.
- **Suggestion**: Map the colors statically to full Tailwind classes:
  ```javascript
  const colorClasses = {
    accent: {
      border: 'hover:border-accent/40',
      text: 'group-hover:text-accent',
    },
    greenCustom: {
      border: 'hover:border-greenCustom/40',
      text: 'group-hover:text-greenCustom',
    }
  };
  ```

### [Minor] Finding 4: Risk of Out-of-Memory (OOM) with Large Video Files

- **What**: Loading large video files will trigger high memory utilization and potential OOM browser crashes.
- **Where**: `src/context/AppContext.jsx`, lines 206–207
- **Why**: The auto-transcription logic loads the entire video file into an `ArrayBuffer` in memory and decodes the entire audio track using `audioCtx.decodeAudioData()`. This consumes significant memory (PCM decompression expands file size greatly) and will freeze the browser main thread or crash the tab on large videos.
- **Suggestion**: Add a warning/limit on video upload size (e.g. max 50MB for client-side processing) or stream/chunk the audio decoding where possible.

---

## Verified Claims

- **Successful build verification** → Verified via executing `npm run build` using the Windows CMD shell (bypassing PowerShell script block) → **PASS** (completed in 4.15s, creating `dist` bundle without errors).
- **Vite and Tailwind configuration structure** → Verified by inspecting `vite.config.js`, `postcss.config.js`, `tailwind.config.js`, and `index.html` → **PASS** (premium Google fonts and custom theme configuration are fully declared).
- **Sarvam API Key localStorage integration** → Verified by inspecting `src/context/AppContext.jsx` and `src/components/APIKeyPanel.jsx` → **PASS** (correctly loads and saves using the item key `'sarvam_api_key'`).

---

## Coverage Gaps

- **Sarvam API Interaction Integration** — risk level: **Low** — recommendation: **Accept risk** (the API integration structure in `AppContext.jsx` is syntactically correct and aligns with Sarvam Speech-to-Text API specifications, but cannot be verified end-to-end without a valid API key).

---

## Unverified Items

- **Live Transcription Web Audio Decoding** — reason not verified: Requires uploading a real video file and executing client-side extraction in a browser environment, which cannot be automated via console commands.
