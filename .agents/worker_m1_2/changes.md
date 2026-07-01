# Change Log - Milestone 1 Bugs and Features Fixes

## Files Modified

### 1. `src/components/SubtitleList.jsx`
- Replaced the drag-and-drop facade with genuine reordering logic.
- Adjusted the start/end times of the dragged subtitle segment to place it chronologically between its new neighbors at the dropped position.
- Retained the `sorted` structure by calling the context updater `setCaptions` with the newly reordered array.

### 2. `src/components/Timeline.jsx`
- Fixed the subtitle block absolute left layout style by adding the `HEADER_W` offset (64px): `left: ${HEADER_W + x}px`.
- Fixed the time ruler markers absolute left layout style by adding the `HEADER_W` offset: `left: ${HEADER_W + x}px`.
- Aligned playhead, ruler markers, and blocks correctly.

### 3. `src/components/ExportPanel.jsx`
- Replaced dynamic/interpolated Tailwind CSS classes (e.g. `hover:border-${color}/40`, `group-hover:text-${color}`) with static, fully compiled string properties on the actions array (`borderHoverClass` and `textHoverClass`).
- Ensured correct compilation and styling under production builds.

### 4. `src/context/AppContext.jsx`
- Upgraded the Sarvam STT model from `saarika:v2` to `saaras:v3`.
- Updated the response parsing logic to parse `data.timestamps` with parallel list structures: `words`, `start_time_seconds`, and `end_time_seconds`.
- Extracted and modularized `generateSRT`, `generateVTT`, `formatSRTTime`, and `formatVTTTime` for clean testing.
- Upgraded the VTT parser `parseVTT` to support optional hour component in timestamps (e.g., `MM:SS.mmm` format).
- Exported parsing and generation functions from the context file.

### 5. `src/components/VideoPlayer.jsx`
- Replaced the multi-language dropdown list with a dropdown containing the three specific STT modes requested: Bangla transcribe (`bn-IN`), English translate (`en-US`), and Banglish translit (`bn-IN-Latn`).
- Configured options to update the context `language` state.

### 6. `package.json`
- Added `"test": "node run_tests.cjs"` in the `scripts` section to easily run the unit tests.

### 7. `src/context/AppContext.test.js`
- Created automated unit tests that verify SRT parsing, VTT parsing (standard and hours-optional format), SRT generation, and VTT generation.

### 8. `run_tests.cjs`
- Created a transpilation and execution runner using `esbuild` to bundle and run `src/context/AppContext.test.js` under Node.js.
