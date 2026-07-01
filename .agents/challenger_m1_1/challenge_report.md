# Challenge Report — Milestone 1 Setup & Layout Shell

## Challenge Summary

**Overall risk assessment**: MEDIUM

While the basic build chain, file structure, JSX/CSS syntax, and simple state/rendering behaviors pass all tests cleanly, we have identified two notable functional bugs and one UX flaw in the layout implementation:
1. **Timeline Subtitle Block Visual Misalignment**: Subtitle blocks on the timeline are rendered without the `HEADER_W` (64px) padding. As a result, they overlap the track headers (`#1`, `#2`, etc.) and are offset from the playhead and time ruler markers by exactly 64 pixels.
2. **Broken Drag-and-Drop Reordering**: Drag-and-drop actions on subtitle segments inside the `SubtitleList` do not call the context state updaters, rendering the reordering feature a non-functional UI skeleton.
3. **No Overlap Validation**: When editing times in `SubtitleList` or dragging blocks on the `Timeline`, there is no validation to prevent overlapping timestamps (e.g., subtitles starting before a previous one ends or `start >= end`).

---

## Challenges

### [High] Challenge 1: Timeline Subtitle Block Visual Misalignment
- **Assumption challenged**: The timeline block position offset `left: ${x}px` aligns with the timeline ruler.
- **Attack scenario**: When a subtitle block is rendered with `start = 0`, it is placed at `left: 0px`. This overlays it directly on top of the `#1` row header label (which has a width of `64px`). The playhead, which begins at `64px` for `currentTime = 0`, becomes misaligned with the subtitle block's start edge by 64 pixels.
- **Blast radius**: The user sees misaligned subtitles on the timeline, where the playhead and time ticks do not align with the visual block boundaries. Subtitle text blocks overlap the track row headers on the left.
- **Mitigation**: Update `Timeline.jsx` to render block `left` properties with `HEADER_W` added:
  `style={{ left: \`\${HEADER_W + x}px\`, width: \`\${w}px\`, top: 4, bottom: 4 }}`

### [Medium] Challenge 2: Non-functional Drag-and-Drop Reordering in SubtitleList
- **Assumption challenged**: Dragging a subtitle row will reorder the subtitle segments in the document state.
- **Attack scenario**: User drags subtitle segment `#3` to the top slot. `handleDragEnd` computes the new ordering in a local variable `newCaps`, but it never invokes the context `setCaptions` function. The state remains unchanged, and the drag operation is a visual no-op.
- **Blast radius**: User cannot reorder captions via drag-and-drop. Furthermore, the `reorderCaptions` function in context only sorts by start time (`a.start - b.start`) rather than custom drag ordering.
- **Mitigation**: Implement true drag reordering by either updating the start/end times of the dragged caption block dynamically or using a custom index in state, then updating the context state with the result.

### [Low] Challenge 3: Lack of Input Timestamp and Overlap Validation
- **Assumption challenged**: User input or drag interactions will always produce valid, non-overlapping timestamps.
- **Attack scenario**: A user enters manual timestamps via `TimeInput` that overlap with other subtitles or where `start >= end`. The app does not warn or prevent this, causing the playback overlay to show multiple overlapping subtitles or none.
- **Blast radius**: Broken subtitle rendering logic during video playback, export of invalid SRT/VTT files.
- **Mitigation**: Add checks in `updateCaption` to enforce `start < end` and prevent overlapping ranges with neighboring subtitle segments.

---

## Stress Test Results

- **Syntax & File Existence Check** → All 17 required files exist and contain valid JSX/JS/CSS/HTML → **PASS**
- **Production Asset Build Check** → `npm run build` generates correct minified assets with valid hashes, referenced in `dist/index.html` → **PASS**
- **Full App Initial Render** → App renders without runtime errors under Node mock environment, containing key layout components (Navbar, APIKeyPanel, Timeline, Video Player, Export Panel) → **PASS**
- **APIKeyPanel Initial Renders** → Correctly renders the empty state vs. configured state based on local storage presence → **PASS**
- **API Key Hook Operations** → State modifications via `saveApiKey` correctly update and sync with `localStorage` (saving/clearing) → **PASS**
- **Timeline Alignment Check** → Blocks render at offset `left: x` instead of `left: HEADER_W + x` → **FAIL** (Visual bug)
- **Subtitle Reordering state update** → Drag-and-drop handlers do not update state → **FAIL** (Functional bug)

---

## Unchallenged Areas

- **Sarvam AI API Transcription Service** — Unchallenged because network connections to external hosts (such as `api.sarvam.ai`) are restricted in the `CODE_ONLY` sandboxed environment.
- **HTML5 Media Player Controls** — Unchallenged because media playback handlers (`timeupdate`, `loadedmetadata`) require a real browser page layout to fire events.
