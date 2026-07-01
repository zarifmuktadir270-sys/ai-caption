# Original User Request

## Initial Request — 2026-06-30T15:54:13Z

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
