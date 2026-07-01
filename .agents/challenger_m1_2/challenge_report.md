# Challenge Report — Milestone 1 Setup and Layout Shell

## Challenge Summary

**Overall risk assessment**: HIGH

Several critical functional and visual layout bugs were identified during the empirical review of the Milestone 1 codebase. These bugs prevent key features (like subtitle drag-and-drop reordering, WebVTT import, timeline alignment, and merging) from working correctly.

---

## Challenges

### [Critical] Challenge 1: Timeline Rendering Alignment & Offset Mismatch
- **Assumption challenged**: The timeline playhead, time markers, and subtitle blocks align to the same time coordinates.
- **Attack scenario**: The playhead at `0s` is positioned at `HEADER_W` (64px) from the container's left edge. However, the timeline block container positions subtitle blocks at `left: ${x}px` (where `x = msToX(start)`), without adding `HEADER_W`. The ruler markers are also placed at `left: ${x}px` relative to the ruler container's left edge (which starts at 0).
- **Blast radius**: The playhead, time ruler markers, and subtitle blocks are visually misaligned by 64px. Subtitle blocks starting at `0s` render under/behind the track's Row Label (which is 64px wide).
- **Mitigation**: 
  1. Position timeline blocks at `left: ${HEADER_W + x}px`.
  2. Shift the ruler container or shift ruler markers by adding `HEADER_W`.

### [High] Challenge 2: Broken Subtitle Drag Reordering
- **Assumption challenged**: Dragging a subtitle row in the list to reorder them updates the React state.
- **Attack scenario**: User drags subtitle segment #2 above segment #1.
- **Blast radius**: `handleDragEnd` in `SubtitleList.jsx` reorders a local clone of the array (`newCaps`) but never calls `setCaptions` or any context state updater to save it. The drag operation completes but does not update the UI or state.
- **Mitigation**: Update `handleDragEnd` to call `setCaptions(newCaps)`.

### [Medium] Challenge 3: WebVTT Parser Fails on Standard `MM:SS.mmm` Format
- **Assumption challenged**: The WebVTT parser can parse any valid WebVTT format timestamps.
- **Attack scenario**: User imports a WebVTT file where hours are omitted (e.g. `01:05.200 --> 01:08.500`), which is standard for short media files.
- **Blast radius**: The regex strictly expects two colons (`(\d+):(\d+):(\d+)[.](\d+)`). It fails to match, skipping all subtitle blocks, resulting in an empty captions list.
- **Mitigation**: Update the regex in `parseVTT` inside `src/context/AppContext.jsx` to make the hours group optional: `/(?:(\d+):)?(\d+):(\d+)[.](\d+)\s*-->\s*(?:(\d+):)?(\d+):(\d+)[.](\d+)/`.

### [Medium] Challenge 4: Out-of-Order Segment Merging Bug
- **Assumption challenged**: The `captions` state array is always sorted chronologically, or index-based mutations map correctly to the visually rendered items.
- **Attack scenario**: The user updates segment times such that chronological order differs from creation order. They click "Merge with next" on the list (which displays sorted items).
- **Blast radius**: `mergeCaption` in `AppContext.jsx` matches the index in the *unsorted* state array (`prev`). It merges the clicked segment with the one that was created next in the state array, which might be an entirely different caption visually.
- **Mitigation**: Sort the state array chronologically inside `AppContext.jsx` mutators, or change `mergeCaption` to find the chronologically next sibling by ID.

### [Medium] Challenge 5: Lack of Input Timestamp Chronology Validation
- **Assumption challenged**: Users will only input logical timestamps where start < end.
- **Attack scenario**: User sets a start time that is greater than the end time in the input boxes.
- **Blast radius**: The state updates without validation. A negative duration segment is created. This renders with a minimum width fallback of 20px on the timeline, but breaks the word-by-word highlight animations.
- **Mitigation**: Add validation in `updateCaption` or `TimeInput` to ensure `start < end`.

---

## Stress Test Results

- **VTT Parser test with MM:SS.mmm format** → Expect parser to read short WebVTT formats → Actually returned `[]` (empty list) → **FAIL**
- **Timeline block positioning check** → Expect blocks to align with playhead by shifting by `HEADER_W` → Actually positioned at `left: ${x}px` (overlapping with row label) → **FAIL**
- **Timeline ruler markers positioning check** → Expect markers to align with playhead → Actually positioned at `left: ${x}px` (out of alignment) → **FAIL**
- **Drag reorder state update check** → Expect `handleDragEnd` to call `setCaptions` → Actually discarded the reordered list without updating state → **FAIL**

---

## Unchallenged Areas

- **AudioContext decode memory pressure** — Out of scope for code-only validation, but flagged as a potential OOM failure mode for large files.
- **Vite compilation** — Checked via `npm run build` and passed cleanly with no warnings.
