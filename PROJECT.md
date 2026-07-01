# Project: South Asian Focused AI Caption and Subtitle Editor

## Architecture
- **Framework**: React + Vite + Tailwind CSS
- **Core Engine**: Web Audio API for client-side audio extraction, custom VAD chunking, and wave rendering.
- **Segmentation / Rotoscoping**: MediaPipe Selfie Segmentation for "Behind Subject (AI Rotor)" feature.
- **State Management**: React AppContext for active subtitle blocks, playback sync, styling properties, and rotoscoping states.
- **API Integration**: Sarvam AI Speech-to-Text API for transcription/translation of South Asian languages (Bangla, Hindi, English, Hinglish).
- **Import/Export**: Pure JS parsers and formatters for SRT and VTT formats, plus JSON project save/load.

## Code Layout
- `src/components/`: Reusable UI components (APIKeyPanel, VideoPlayer, SubtitleList, StyleSelector, Timeline, Navbar).
- `src/context/`: Global AppContext.jsx coordinating state and handlers.
- `src/utils/`: Audio extraction, VAD, Sarvam STT client, SRT/VTT parsers.
- `src/App.jsx`: Main interface assembling player, timeline, editor, and configuration.

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|---|---|---|---|
| 1 | Setup & Build | Initialize React+Vite+Tailwind, setup routing/layout, verify build | None | DONE |
| 2 | Waveform, Sync & Performance | Waveform rendering, frame-accurate caption syncing, and serialized rotoscoping model execution | M1 | IN_PROGRESS |
| 3 | Auto-Transcription | API key config, transcribe modes selection UI, saaras:v3 parallel list timestamp parsing | M2 | PLANNED |
| 4 | Interactive Timeline & Editor | Edit text, adjust start/end timestamps via inputs, split and merge segments, timeline dragging, duration guards | M2 | PLANNED |
| 5 | Rich Caption Styling & Higgsfield UI | Fonts, colors, outlines, background highlight, word animations, and Higgsfield minimal dark UI redesign | M2, M4 | PLANNED |
| 6 | Subtitle Import/Export | SRT/VTT parsers/generators, complete JSON project save and load | M4 | PLANNED |
| 7 | E2E Integration & Verification | 100% E2E test suite pass, Phase 2 adversarial coverage hardening | M1-M6 | PLANNED |

## Interface Contracts
### Subtitle Block Model
```typescript
interface SubtitleSegment {
  id: string | number;
  start: number; // in milliseconds
  end: number;   // in milliseconds
  text: string;
}
```

### Style Properties Model
```typescript
interface SubtitleStyle {
  fontFamily: string;
  fontSize: number; // in pixels
  color: string;
  outlineType: 'none' | 'soft' | 'hard' | 'outline' | 'glow' | 'anaglyph';
  fontWeight: number;
  backgroundType: 'none' | 'dark' | 'black' | 'yellow';
  verticalPosition: number; // offset or percentage
  animationMode: 'word' | 'block' | 'none';
  highlightColor: string;
  slant: number;
  rotation: number;
  uppercase: boolean;
  bounceScale: number;
  outlineSize: number;
  outlineColor: string;
  preset: string;
}
```

### Project JSON Model
```typescript
interface ProjectFile {
  version: number;
  settings: {
    style: string;
    customStyle: SubtitleStyle;
  };
  captions: SubtitleSegment[];
}
```
