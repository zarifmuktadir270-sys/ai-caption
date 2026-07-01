# Project: South Asian Focused AI Caption and Subtitle Editor

## Architecture
- **Framework**: React + Vite + Tailwind CSS (modern, premium-looking dark-mode UI inspired by kalakar.io).
- **Core Engine**: Web Audio API for client-side audio extraction, custom VAD chunking, and wave rendering.
- **State Management**: Simple React state / context or Zustand for active subtitle blocks, playback sync, and styling properties.
- **API Integration**: Sarvam AI Speech-to-Text API for transcription/translation of South Asian languages (Bangla, Hindi, English, Hinglish).
- **Import/Export**: Pure JS parsers and formatters for SRT and VTT formats, plus JSON project save/load.

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|---|---|---|---|
| 1 | Setup & Build | Initialize React+Vite+Tailwind, setup routing/layout, verify build | None | IN_PROGRESS (c6649d40-0ad6-4185-954b-d17337261ec0) |
| 2 | Waveform & Sync | Client-side audio extraction, canvas-based timeline waveform, playback progress sync | M1 | PLANNED |
| 3 | Auto-Transcription | API key configuration panel, language selector, VAD chunker logic, Sarvam AI API integration | M2 | PLANNED |
| 4 | Interactive Timeline & Editor | Edit text, adjust start/end timestamps via inputs, split and merge segments, timeline dragging | M2, M3 | PLANNED |
| 5 | Rich Caption Styling | Fonts, colors, outlines, background highlight, vertical positioning, TikTok/Reels style word-by-word highlights | M2, M4 | PLANNED |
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
  outlineType: 'none' | 'soft' | 'hard' | 'outline' | 'glow';
  fontWeight: number;
  backgroundType: 'none' | 'dark' | 'black' | 'yellow';
  verticalPosition: number; // offset or percentage
}
```

### Project JSON Model
```typescript
interface ProjectFile {
  version: string;
  videoReference: string; // name / url
  settings: {
    style: string; // default, bold, etc.
    customStyle: SubtitleStyle;
  };
  captions: SubtitleSegment[];
}
```

### Audio Processor output
- Output of `extractAudio`: `Promise<Blob>` (WAV format, 16000Hz mono).
- VAD chunker input: `Blob` (WAV). Output: `Array<{ blob: Blob, start: number, end: number }>` where each segment is <= 8 seconds.

## Code Layout
- `src/components/`: Reusable UI components (APIKeyPanel, VideoPlayer, SubtitleList, StyleSelector, Timeline).
- `src/utils/`: Audio extraction, VAD, Sarvam STT client, SRT/VTT parsers.
- `src/App.jsx`: Main interface assembling player, timeline, editor, and configuration.
