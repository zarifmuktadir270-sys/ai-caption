# Handoff Report — Milestone 1 Setup and Layout Shell

## 1. Observation

- **Vite Build**: Successfully built the application.
  - Command: `npm.cmd run build`
  - Output:
    ```
    dist/index.html                   1.23 kB │ gzip:  0.62 kB
    dist/assets/index-Cv1dO3RB.css   19.47 kB │ gzip:  4.54 kB
    dist/assets/index-DagX__fz.js   191.64 kB │ gzip: 59.75 kB
    ✓ built in 4.26s
    ```
- **Syntax Check**: All JS/JSX source files in `src/` are syntactically valid and compile successfully under Babel.
- **WebVTT Parsing**:
  - File: `src/context/AppContext.jsx` (lines 320-334)
  - Code:
    ```javascript
    const timeLine = lines[i]?.match(/(\d+):(\d+):(\d+)[.](\d+)\s*-->\s*(\d+):(\d+):(\d+)[.](\d+)/);
    ```
  - Result: Standard WebVTT files using hours-optional format `MM:SS.mmm` fail to parse.
- **Timeline Layout Offsets**:
  - File: `src/components/Timeline.jsx` (lines 149-166)
  - Code:
    ```javascript
    {/* Block */}
    <div
      className="absolute flex items-center group"
      style={{ left: `${x}px`, width: `${w}px`, top: 4, bottom: 4 }}
    >
    ```
  - Result: Blocks are not offset by `HEADER_W` (64px), causing overlap with track labels and alignment mismatch with the playhead.
- **Timeline Ruler Markers**:
  - File: `src/components/Timeline.jsx` (lines 111-114)
  - Code:
    ```javascript
    <div key={i} className="absolute top-0 flex flex-col items-center" style={{ left: `${x}px` }}>
    ```
  - Result: Time markers are not offset by `HEADER_W` (64px) from the left, leading to visual misalignment.
- **Drag Reordering state updates**:
  - File: `src/components/SubtitleList.jsx` (lines 74-85)
  - Code:
    ```javascript
    const handleDragEnd = () => {
      if (!dragItem.current || !dragOverItem.current || dragItem.current === dragOverItem.current) return;
      const from = captions.findIndex(c => c.id === dragItem.current);
      const to = captions.findIndex(c => c.id === dragOverItem.current);
      const newCaps = [...captions];
      const [moved] = newCaps.splice(from, 1);
      newCaps.splice(to, 0, moved);
      // Reorder doesn't use context directly—just update via a workaround
      // We'll sort after drop via context
      dragItem.current = null;
      dragOverItem.current = null;
    };
    ```
  - Result: The mutated clone `newCaps` is discarded; no state updates occur.

---

## 2. Logic Chain

1. **VTT Parsing Limitation**: Since WebVTT allows `MM:SS.mmm` and the regex expects `HH:MM:SS.mmm`, any timestamp without the hours segment will return `null` match, meaning standard short-duration VTT files are completely ignored.
2. **Timeline Blocks and Markers Misalignment**:
   - The playhead is offset by `HEADER_W` (64px) via `left: ${HEADER_W + msToX(currentTime)}px`.
   - The blocks and markers are positioned using `left: ${x}px` without the `HEADER_W` offset.
   - Consequently, blocks and markers are shifted left by 64px relative to the playhead, placing the start of the timeline (0s) under the row label.
3. **Reordering Failure**: Since `handleDragEnd` does not call `setCaptions`, the state changes are never saved or applied, rendering drag-reorder useless.

---

## 3. Caveats

- We did not mock actual video decoding OOM scenarios, but analysis shows large video decoding via `AudioContext` could trigger OOM in memory-restricted environments.
- External network requests to `api.sarvam.ai` were not simulated with live keys due to code-only restrictions, but API parameters were statically checked and are correct for the `speech-to-text` endpoint.

---

## 4. Conclusion

The Milestone 1 workspace compiles and sets up local storage keys correctly. However, it contains multiple critical layout offset bugs in `Timeline.jsx`, a broken drag-reorder handler in `SubtitleList.jsx`, and a limited WebVTT regex parser in `AppContext.jsx`. These must be addressed to ensure a fully functional layout shell.

---

## 5. Verification Method

To verify these findings, run the custom verification script from the project root:
```powershell
node test_challenger.cjs
```
- **Expected Output**:
  - `[FAIL] VTT Parser failed on MM:SS.mmm (hours-optional) format. Output was empty.`
  - `[FAIL] Timeline block offset bug detected: blocks are positioned using left: \`\${x}px\` instead of adding HEADER_W.`
  - `[FAIL] Timeline ruler markers offset bug detected: markers are positioned using left: \`\${x}px\` relative to absolute ruler container without HEADER_W.`
  - `[FAIL] Drag reorder bug detected: SubtitleList handleDragEnd modifies local array newCaps but does not save it back using setCaptions.`
