## Forensic Audit Report

**Work Product**: Milestone 1 Setup & Build
**Profile**: General Project
**Verdict**: INTEGRITY VIOLATION

### Phase Results
- **Hardcoded output detection**: PASS — No hardcoded test verification strings or fabricated success outputs were found in the codebase.
- **Facade detection**: FAIL — The drag-and-drop subtitle segment reordering in `src/components/SubtitleList.jsx` is a facade/dummy implementation. It marks components as draggable and hooks event handlers (`onDragStart`, `onDragEnter`, `onDragEnd`), but `handleDragEnd` mutates a local variable and never calls the state setter or context updater, rendering the functionality non-functional despite appearing implemented.
- **Pre-populated artifact detection**: PASS — No pre-populated build or test execution logs existed prior to auditing.
- **Build and run**: PASS — The React+Vite project compiles successfully using `cmd.exe /c "npm run build"`.
- **Requirements Compliance**: FAIL — Multiple core requirements from the user request are missing or incorrect:
  1. The Sarvam AI model used is `saarika:v2` instead of the required `saaras:v3` model.
  2. The transcription parser does not support the parallel list structure (`start_time_seconds`, `end_time_seconds`, `words` under `timestamps`) required for `saaras:v3`.
  3. The three translation/transliteration modes (Bangla, English, Banglish) and their user selection controls are not implemented.
  4. In `src/components/Timeline.jsx`, the timeline blocks overlap the row labels when they start near `0ms` due to absolute positioning starting at `left: 0` instead of offsetting by `HEADER_W` (64px).
  5. There are no automated unit tests for SRT/VTT parsing and generation in the workspace.

### Evidence

#### Evidence 1: Facade Drag-and-Drop Implementation in `src/components/SubtitleList.jsx`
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
*Note: `newCaps` is mutated but never set to state (e.g. `setCaptions(newCaps)`), nor is any context function called to apply the reordering.*

#### Evidence 2: Deprecated Sarvam Model & Missing Modes in `src/context/AppContext.jsx`
```javascript
      formData.append('file', wavBlob, 'audio.wav');
      formData.append('language_code', language);
      formData.append('model', 'saarika:v2');
      formData.append('with_timestamps', 'true');
```
*Note: Request specifies `saaras:v3` and translation/transliteration modes, which are absent.*

#### Evidence 3: Timeline Block Positioning Bug in `src/components/Timeline.jsx`
```javascript
              <div
                key={cap.id}
                className="absolute flex items-center"
                style={{ top: `${32 + idx * TRACK_HEIGHT}px`, height: `${TRACK_HEIGHT}px`, left: 0, right: 0 }}
              >
                {/* Row label */}
                <div className="flex-shrink-0 flex items-center justify-center bg-bg2 border-r border-borderCustom text-[10px] text-textCustom3 font-mono"
                  style={{ width: `${HEADER_W}px`, height: '100%' }}>
                  #{idx + 1}
                </div>

                {/* Block */}
                <div
                  className="absolute flex items-center group"
                  style={{ left: `${x}px`, width: `${w}px`, top: 4, bottom: 4 }}
                >
```
*Note: The block container is absolute positioned relative to its row wrapper (`left: 0, right: 0`). The block's left style is `left: ${x}px`. At `x = 0`, it overlaps the row label (width `HEADER_W = 64px`). It should be `left: ${HEADER_W + x}px`.*
