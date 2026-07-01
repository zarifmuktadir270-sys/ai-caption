# Handoff Report — Forensic Integrity Audit for Milestone 1

## 1. Observation
- **Observation A (Build Compilation)**: Executed command `cmd.exe /c "npm run build"` in `c:\Users\USER\Downloads\ai caption`. The build succeeded with:
  ```
  vite v5.4.21 building for production...
  transforming...
  ✓ 1513 modules transformed.
  rendering chunks...
  computing gzip size...
  dist/index.html                   1.23 kB │ gzip:  0.62 kB
  dist/assets/index-Cv1dO3RB.css   19.47 kB │ gzip:  4.54 kB
  dist/assets/index-DagX__fz.js   191.64 kB │ gzip: 59.75 kB
  ✓ built in 4.13s
  ```
- **Observation B (Drag-and-Drop Facade)**: In `src/components/SubtitleList.jsx` (lines 74-85), the `handleDragEnd` handler mutates a local variable and discards it without saving it back to state or invoking a context method:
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
- **Observation C (Sarvam AI Model & Modes)**: In `src/context/AppContext.jsx` (lines 211-221), the API request uses the `saarika:v2` model instead of the required `saaras:v3` model:
  ```javascript
  formData.append('model', 'saarika:v2');
  ```
  Furthermore, the language and script option controls (Bangla, English, Banglish modes) and the corresponding API modes (`transcribe`, `translate`, `translit`) are not present in the codebase.
- **Observation D (Sarvam AI Response Parsing)**: In `src/context/AppContext.jsx` (lines 232-247), the code parses word chunks under `data.chunks` instead of the required parallel lists under `data.timestamps`:
  ```javascript
  if (data.chunks && data.chunks.length > 0) { ... }
  ```
- **Observation E (Timeline Layout Collision)**: In `src/components/Timeline.jsx` (lines 144-153), the caption blocks are absolute-positioned with `left: ${x}px` inside the row container, which does not account for the `HEADER_W` (64px) wide label:
  ```javascript
  style={{ left: `${x}px`, width: `${w}px`, top: 4, bottom: 4 }}
  ```
- **Observation F (No Automated Tests)**: Searching the repository for test files only yields `test_sarvam.js` (a node script reading index.html). There are no test suites or unit tests for SRT/VTT parsing and generation.

## 2. Logic Chain
- Based on **Observation A**, the project codebase complies with basic syntax and compile-time rules.
- Based on **Observation B**, the drag-and-drop event handlers are fully declared and hooked in the JSX template, making the UI appear interactive. However, since the state setter `setCaptions` is never called in `handleDragEnd`, the reordered data is immediately discarded. This constitutes a classic "dummy/facade implementation that produces correct-looking outputs without real logic".
- Based on **Observation C** and **Observation D**, the Sarvam AI transcription integration fails to implement the `saaras:v3` model integration, translation/transliteration modes, and the required timestamps list parsing.
- Based on **Observation E**, the layout of `Timeline.jsx` is mathematically incorrect: when `x` is smaller than 64px, the block covers up the track labels (e.g. `#1`), breaking layout compliance.
- Based on **Observation F**, the verification plan requirements for unit testing have not been satisfied.
- Thus, the work product contains a facade implementation of drag-and-drop and significant requirement non-compliance.

## 3. Caveats
- No caveats. The codebase was inspected completely.

## 4. Conclusion
- The work product has an **INTEGRITY VIOLATION** verdict due to a facade implementation of subtitle segment reordering. Additionally, multiple core features (Sarvam AI model upgrades, transcription modes, correct timeline positioning, and unit tests) are missing or broken. The build setup compiles successfully, but the logic does not fulfill the milestone requirements.

## 5. Verification Method
1. View `src/components/SubtitleList.jsx` and inspect lines 74-85 to verify that `setCaptions` is not called and the drop event has no effect.
2. View `src/context/AppContext.jsx` and check lines 211-221 to verify that the `saarika:v2` model is hardcoded.
3. View `src/components/Timeline.jsx` and verify that the block's left position style is `left: ${x}px` which overlaps the track label when `x < 64`.
4. Run `cmd.exe /c "npm run build"` to verify compiling.
