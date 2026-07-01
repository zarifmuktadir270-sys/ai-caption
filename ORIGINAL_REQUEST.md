# Original User Request

## Initial Request — 2026-06-30T15:14:41Z

A premium, fully featured, and bug-free South Asian focused AI captioning and subtitle editor (inspired by kalakar.io), supporting video/audio upload, auto-transcription/translation (via Sarvam AI), interactive timeline editing, customizable subtitle styling, and SRT/VTT export.

Working directory: c:\Users\USER\Downloads\ai caption
Integrity mode: development

## Requirements

### R1. Tech Stack & Architecture
- Rebuild the application as a modern, premium-looking web application using React + Vite.
- Must run locally with `npm run dev` and compile successfully with `npm run build` without any errors.

### R2. Caption Editor & Timeline
- An interactive subtitle editor interface where users can upload video/audio files.
- Visual timeline/waveform displaying subtitle blocks synced to the playback time.
- Users must be able to edit subtitle text, adjust start/end timestamps via input fields or by dragging blocks/handles on the timeline, and split or merge subtitle segments.

### R3. Auto-Transcription (Sarvam AI)
- Integration with Sarvam AI API for transcribing and translating South Asian languages (Bangla, Hindi, English, and Hinglish).
- Provide a configuration panel where users can input and save their Sarvam AI API key securely (e.g., in localStorage).

### R4. Rich Caption Styling
- Ability to customize subtitle appearance: font size, font family (including premium Bangla/Hindi fonts), text color, outline, background highlight, and vertical positioning.
- Support for TikTok/Reels-style animations, including word-by-word highlights synced with active playback.

### R5. Subtitle Import & Export
- Export subtitles to standard formats: `.srt` and `.vtt`.
- Import existing `.srt` or `.vtt` files to edit them.
- Save and load the complete editing project (including video reference, settings, and subtitle segments) as a JSON project file.

## Verification Plan

### Automated Tests
- Verification of project build compilation: `npm run build`.
- Unit tests validating the `.srt` and `.vtt` parsing and generation logic.

### Manual Verification
- Launch local development server using `npm run dev` to verify the application loads correctly.
- Provide screenshots/run confirmation demonstrating:
  1. The main caption editor workspace.
  2. The interactive timeline adjusting a subtitle block.
  3. The caption styling customizer panel.

## Acceptance Criteria

### Technical Build & Quality
- [ ] Application builds with Vite without compilation errors or warnings.
- [ ] Subtitle editor loads and runs locally without console errors.

### Editing & Timeline Features
- [ ] Uploading an audio/video file displays the waveform/timeline accurately.
- [ ] Users can edit transcript words inline, split a subtitle block into two, and merge consecutive blocks.
- [ ] Subtitle start/end times update dynamically when handles are dragged on the timeline.

### API Integration & Styling
- [ ] Auto-transcribe requests are correctly sent to the Sarvam AI API using the configured key.
- [ ] TikTok/Reels style text highlight changes colors of words as they are spoken during playback.

### Import & Export
- [ ] Correctly exports and parses `.srt` and `.vtt` files.

## Follow-up — 2026-06-30T15:34:34Z

A premium, fully featured, and bug-free South Asian focused AI captioning and subtitle editor (inspired by kalakar.io), supporting video/audio upload, auto-transcription/translation (via Sarvam AI), interactive timeline editing, customizable subtitle styling, and SRT/VTT export.

Working directory: c:\Users\USER\Downloads\ai caption
Integrity mode: development

## Current State

The project already has a working React + Vite foundation (`npm run build` passes cleanly). The following files exist:

- `src/context/AppContext.jsx` — Global state (captions, video, style, playback, Sarvam AI transcription, SRT/VTT/JSON export, SRT/VTT/JSON import)
- `src/components/VideoPlayer.jsx` — Real `<video>` element, subtitle overlay, word-by-word animation, Sarvam AI transcription trigger
- `src/components/SubtitleList.jsx` — Inline editor, split/merge/delete, timestamp editing, drag reorder, import button
- `src/components/Timeline.jsx` — Draggable subtitle blocks, resize handles, zoom, playhead, time ruler
- `src/components/StyleSelector.jsx` — Font, size, weight, color, highlight color, animation mode, outline, background, vertical position — all connected to context with live preview
- `src/components/ExportPanel.jsx` — Real SRT, VTT, JSON export + import
- `src/components/APIKeyPanel.jsx` — Sarvam AI API key config with localStorage persistence
- `src/components/Navbar.jsx` — App header
- `src/App.jsx` — Root layout wiring all components with AppProvider

## Requirements

### R1. Tech Stack & Architecture
- The app uses React + Vite. It must continue to build (`npm run build`) and run (`npm run dev`) without errors.

### R2. Caption Editor & Timeline
- The existing SubtitleList and Timeline components must work correctly together — subtitle blocks in the timeline must stay in sync with the editor list; dragging a timeline block must update timestamps in the editor.
- Verify split/merge/delete all work without breaking timeline or video sync.

### R3. Auto-Transcription (Sarvam AI)
- The Sarvam AI transcription flow in VideoPlayer must handle edge cases: API errors, missing key, audio-only files, and large files (show chunking progress).
- A loading spinner and status message must be visible during transcription.

### R4. Rich Caption Styling & Animation
- The word-by-word highlight animation must visually work during playback — words change color as they're spoken.
- The style selector live preview (in black box) must reflect all style changes instantly.
- All 5 outline types (none, soft, hard, outline, glow) and 4 background types (none, dark, black, yellow) must render correctly on the video overlay.

### R5. Subtitle Import & Export
- SRT export must produce a correctly formatted `.srt` file that opens in VLC, Premiere Pro, etc.
- VTT export must produce a valid WebVTT file.
- SRT and VTT import must correctly parse files and populate the subtitle list.
- JSON project save/load must preserve both captions and style settings.

### R6. Polish & UX
- The app must look visually stunning — dark glassmorphism theme, premium typography, smooth transitions.
- Responsive layout: works at 1280px+ desktop widths.
- No console errors during normal usage (upload video, edit captions, export).

## Verification Plan

### Automated Tests
- `npm run build` must complete with exit code 0 and no errors.
- A test script must parse a sample SRT file through the import logic and verify the correct number of segments and timestamps.
- A test script must generate an SRT string from sample captions and verify the format matches the SRT spec.

### Manual Verification
- Start `npm run dev`, load the app, upload a video, confirm the subtitle overlay appears on the video during playback.
- Edit a caption text inline, then export SRT, open the file and verify the edited text appears.
- Drag a timeline block to change its start time; verify the SubtitleList timestamp updates.

## Acceptance Criteria

### Technical Build & Quality
- [ ] `npm run build` exits 0 with no errors or warnings.
- [ ] `npm run dev` starts without crashing, app loads in browser without console errors.

### Core Functionality
- [ ] Upload a video file → video plays in the player with subtitle overlay.
- [ ] Active subtitle segment highlighted in the SubtitleList with a "LIVE" badge.
- [ ] Word-by-word highlight animates during video playback.
- [ ] Dragging timeline block left/right updates the subtitle's start/end time in the editor.
- [ ] Split a subtitle → two segments appear; merge them back → one segment.

### API & Export
- [ ] Clicking "Auto-Transcribe" without an API key shows a warning; with a key, sends the request.
- [ ] Export SRT produces a valid file with correct timestamps in `HH:MM:SS,mmm --> HH:MM:SS,mmm` format.
- [ ] Import an SRT file → caption list populates correctly.
- [ ] Save Project (JSON) then reload page, import JSON → captions and styles restored.

## Follow-up — 2026-06-30T15:54:13Z

A premium, fully featured, and bug-free South Asian focused AI captioning and subtitle editor (inspired by kalakar.io) built with React + Vite, supporting video/audio upload, auto-transcription/translation (via Sarvam AI), interactive timeline editing, customizable subtitle styling, and SRT/VTT export.

Working directory: c:\Users\USER\Downloads\ai caption
Integrity mode: development

## Requirements

### R1. Language & Script Options (Bangla, English, Banglish)
- The app must support generating captions in three modes using the Sarvam AI Speech-to-Text API:
  - **Bangla (Bengali Script)**: Transcribe spoken Bangla into Bengali characters (model: `saaras:v3`, mode: `transcribe`, language: `bn-IN`).
  - **English (Translated)**: Translate spoken South Asian languages into English text (model: `saaras:v3`, mode: `translate`, language: `bn-IN` or selection).
  - **Banglish (Transliterated)**: Transcribe spoken Bangla into Roman script, e.g., "ami bhalo achi" (model: `saaras:v3`, mode: `translit`, language: `bn-IN`).
- Provide user-friendly selection controls (dropdowns or buttons) to choose these modes before starting transcription.

### R2. Caption Generation & Robust Parsing
- Fix the transcription flow to ensure captions generate correctly.
- Integrate the Sarvam AI `saaras:v3` model.
- Parse the response's `timestamps` structure (which returns parallel lists `start_time_seconds`, `end_time_seconds`, and `words` under `timestamps`) and reconstruct proper timed caption blocks (grouping words into readable, synced phrase segments).
- Ensure robust handling of browser-based audio extraction. If direct `AudioContext` decoding fails or the file is large, implement direct chunking or handle audio extraction cleanly without crashing.
- Show loading animations with progressive status messages during transcription.

### R3. Premium Apple-Like UI Design
- Redesign the user interface to align with premium, refined Apple-like aesthetics:
  - Clean, spacious, layout with high-quality dark/light glassmorphism.
  - Vibrant, harmonious color choices (avoiding generic primary colors).
  - Clean borders, modern typography (such as Inter, Outfit, and polished Noto Sans Bengali/Hindi fonts).
  - Smooth hover states, transition effects, and micro-animations on interactive elements.

### R4. Caption Timeline & Style Selector
- Provide a synchronized timeline/waveform editor allowing users to drag/resize caption blocks to change start and end times.
- Ensure split/merge/delete caption operations work flawlessly and update the timeline and video overlays in real-time.
- The TikTok/Reels style active word highlight animation must work smoothly, changing individual word colors as they are spoken.

## Acceptance Criteria

### Technical & Build
- [ ] The project compiles successfully with `npm run build` with zero errors.
- [ ] No React console errors occur during normal operation (uploading media, setting API key, transcribing, styling, exporting).

### Core Features
- [ ] Auto-transcription successfully connects to Sarvam AI using the configured API key and chosen language mode (Bangla, English, Banglish).
- [ ] Word-level timestamps from `saaras:v3` response are correctly parsed into timed captions.
- [ ] The timeline blocks sync seamlessly with the caption text editor (dragging blocks updates editor, editing text shows on timeline).
- [ ] TikTok/Reels style text highlight changes colors of words as they are spoken during playback.
- [ ] Subtitle project files (JSON) and output files (SRT, VTT) export and import correctly.

## Follow-up — 2026-07-01T12:24:03Z

Resolve performance sync issues to achieve ultra-stable, frame-accurate second-by-second caption display in sync with video, and apply an Ultra-minimal Dark (Higgsfield-inspired) design.

Working directory: c:\Users\USER\Downloads\ai caption
Integrity mode: development

## Requirements

### R1. Stable Frame-Accurate Caption Sync
- **Lock Inference Concurrency**: Modify the rotoscoping render loop to enforce sequential (serialized) model execution (using a locking flag to prevent concurrent active Selfie Segmentation requests).
- **Smooth Subtitle Syncing**: Ensure that subtitle text updates instantly in sync with the current video timestamp under all playback and scrub conditions without stuttering or dropping frames.
- **Dynamic Framerate Optimization**: Skip processing frames when the GPU/CPU is busy, rendering background/foreground composites at a stable frame rate without blocking React state or main thread execution.

### R2. Ultra-minimal Dark "Higgsfield" UI Redesign
- **Color Scheme**: Set backgrounds to deep space black (`#000000` / `#050505`) and panel cards to monochromatic charcoal with subtle ash gray borders.
- **Glassmorphic Elements**: Use clean borders, subtle gradients, and backdrop blur cards.
- **Layout Styling**: Align the timeline, editor tabs, and video player container to match a premium professional video editor tool layout, utilizing high contrast white and gray typography.

## Acceptance Criteria

### Performance & Stability
- [ ] No multiple concurrent MediaPipe Selfie Segmentation inferences are run (verified via single-frame serialization lock).
- [ ] Subtitle text changes accurately on the exact second matched to subtitle start/end parameters.
- [ ] Video playback frame rate remains smooth and does not drop below 24 FPS during rotoscoping.

### UI & Styling
- [ ] Background uses pitch black (`#000000` / `#050505`) with charcoal card elements.
- [ ] Active and hover states use monochromatic white and ash gray accents instead of bright colors.
- [ ] Elements use clean borders and layout styling matches a premium dark UI.
