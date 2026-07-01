# Analysis Report: React + Vite + Tailwind CSS Project Initialization

## 1. Current Project State

### Existing Files
The workspace at `c:\Users\USER\Downloads\ai caption` currently contains only three files at the root level:
1. `index.html` (82,548 bytes): A monolithic HTML5 prototype. It contains the raw HTML markup, extensive dark-themed CSS styling using CSS variables, and over 800 lines of vanilla JavaScript implementing Web Audio API extraction, a dynamic DSP audio enhancement pipeline (using offline contexts, high-pass/low-pass/peaking/notch filters, noise gates, and compressor limits), Voice Activity Detection (VAD) chunking, Sarvam AI API client wrapper, subtitle segmentation, synchronizations, custom styling triggers, text overlay computations, and SRT/VTT/TXT exporters.
2. `test_sarvam.js` (742 bytes): A small Node.js test script to parse the Sarvam API Key from local storage configurations or files.
3. `ORIGINAL_REQUEST.md` (3,257 bytes): Contains the user's requirements for a premium, South Asian-focused caption editor.

### Configuration & Dependencies
There is no existing node workspace setup:
- No `package.json`
- No configuration files for compilers, bundlers, or CSS processors (like `vite.config.js`, `tailwind.config.js`, `postcss.config.js`)
- No source folder structure (`src/` is absent)

### Environment & Package Manager
- **Node.js**: `v24.18.0` is installed.
- **npm**: `v11.16.0` is installed.
- **Package Manager**: **npm** will be used as the package manager. Scripts can be run with standard npm commands, but because of Windows powershell security policies on the machine (running scripts is disabled), terminal commands should be executed via `cmd.exe /c "npm ..."` or by explicitly targeting command line executables.

---

## 2. Step-by-Step Setup Strategy

To refactor this monolithic prototype into a modern React application, the following initialization strategy is proposed:

### Step 2.1: Initialize package.json
We will write a `package.json` defining the necessary modern dependencies.
Dependencies:
- `react` and `react-dom` (^18.3.0 or ^19.0.0, we will use ^18.3.1 for general compatibility).
- `lucide-react` for premium layout icon assets.
DevDependencies:
- `vite` (^5.4.11) and `@vitejs/plugin-react` (^4.3.3) for rapid bundling.
- `tailwindcss` (^3.4.15), `postcss` (^8.4.49), and `autoprefixer` (^10.4.20) for utility-first styling.

**`package.json` content:**
```json
{
  "name": "ai-caption-editor",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "lucide-react": "^0.468.0"
  },
  "devDependencies": {
    "@types/react": "^18.3.12",
    "@types/react-dom": "^18.3.1",
    "@vitejs/plugin-react": "^4.3.3",
    "autoprefixer": "^10.4.20",
    "postcss": "^8.4.49",
    "tailwindcss": "^3.4.15",
    "vite": "^5.4.11"
  }
}
```

### Step 2.2: Configure PostCSS & Tailwind CSS
Create configuration files to process Tailwind CSS.

**`postcss.config.js` content:**
```javascript
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
}
```

**`tailwind.config.js` content:**
Configure colors to replicate the premium dark styling in the original `index.html` (e.g., Deep Space Dark `#080810`, purple accent `#7c6bf5`, green accent `#22d3a0`).
```javascript
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: '#080810',
        bgSecondary: '#0d0d18',
        bgTertiary: '#121220',
        bgQuaternary: '#1a1a2e',
        borderPrimary: '#1e1e36',
        borderSecondary: '#2a2a48',
        accentPrimary: '#7c6bf5',
        accentSecondary: '#5a4dd4',
        accentGreen: '#22d3a0',
        textPrimary: '#eeeef6',
        textSecondary: '#8888b0',
        textMuted: '#44446a',
        danger: '#ff4444',
        warn: '#ff9900',
      },
      fontFamily: {
        bengaliNoto: ["'Noto Sans Bengali'", "sans-serif"],
        bengaliSerif: ["'Noto Serif Bengali'", "serif"],
        bengaliHind: ["'Hind Siliguri'", "sans-serif"],
        bengaliBaloo: ["'Baloo Da 2'", "sans-serif"],
        bengaliGalada: ["'Galada'", "cursive"],
        bengaliAtma: ["'Atma'", "cursive"],
        sans: ["'Inter'", "sans-serif"],
        outfit: ["'Outfit'", "sans-serif"],
      },
      boxShadow: {
        glow: '0 0 15px rgba(124, 107, 245, 0.18)',
        greenGlow: '0 0 15px rgba(34, 211, 160, 0.15)',
        popup: '0 24px 60px rgba(0,0,0,0.8), 0 0 80px rgba(124,107,245,0.12)',
      }
    },
  },
  plugins: [],
}
```

### Step 2.3: Configure Vite
Configure Vite to handle React components and define the root build context.

**`vite.config.js` content:**
```javascript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    open: true,
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  }
})
```

---

## 3. Proposed Code Structure and Files

To keep the application highly organized, modular, and maintainable, the workspace will use the following layout:

```
c:\Users\USER\Downloads\ai caption
├── package.json
├── vite.config.js
├── postcss.config.js
├── tailwind.config.js
├── index.html
├── src/
│   ├── main.jsx
│   ├── index.css
│   ├── App.jsx
│   ├── components/
│   │   ├── Navbar.jsx               # Header layout with status lights
│   │   ├── APIKeyPanel.jsx           # Keys input/storage banner
│   │   ├── FileDropZone.jsx         # Upload & dragover file wrapper
│   │   ├── VideoPlayer.jsx          # Live media rendering and Canvas subtitles overlay
│   │   ├── TranscriptionControls.jsx# Language options and transcribe triggers
│   │   ├── AudioEnhancer.jsx        # Offline audio filter controls and visualizer
│   │   ├── SubtitleList.jsx         # Subtitle blocks mapping and timeline additions
│   │   ├── StyleSelector.jsx        # Font families, sizes, shadow customizer
│   │   └── ExportPanel.jsx          # Export options (SRT, VTT, TXT, Copy All)
│   └── utils/
│       ├── audio.js                 # Extraction (OfflineAudioContext) and Enhancements
│       ├── vad.js                   # Amplitude energy VAD segment analysis
│       ├── sarvam.js                # API request integrations to Sarvam AI STT
│       ├── dictionary.js            # Bengali-to-Banglish transliteration dictionary
│       └── exporters.js             # SRT/VTT file formatting utilities
```

### File Details
1. **`index.html` (Edited)**: Mount point `<div id="root"></div>` replacing the body, loads premium font family link tags inside the `<head>`, and imports `/src/main.jsx`.
2. **`src/main.jsx` (Created)**: Imports React and renders `<App />` inside the root container.
3. **`src/index.css` (Created)**: Declares `@tailwind base; @tailwind components; @tailwind utilities;` plus any global scrollbar styling.
4. **`src/App.jsx` (Created)**: The master controller holding React state for subtitles, playback syncing, active files, configurations, and active views. Handles layout wrapping.
5. **`src/utils/audio.js`**: Contains audio conversion processes (`extractAudio`, `pcmToWav`, `rms` calculations, `runEnhPipeline`).
6. **`src/utils/vad.js`**: Houses energy frame split-algorithms (`splitVAD`) that automatically segment audio files.
7. **`src/utils/sarvam.js`**: Coordinates API requests to the speech-to-text endpoints. Applies the romanization translation step if Banglish is chosen.
8. **`src/utils/dictionary.js`**: Relocates the static `BN_TO_EN` translation dictionary.
9. **`src/utils/exporters.js`**: Relocates format conversion triggers like `ms2srt` and file downloads.

---

## 4. Draft Components Outline

### A. Main App Shell (`App.jsx`)
Coordinates the overall state and application columns layout.
- **State**:
  - `apiKey`: String (Sarvam API key, synced to `localStorage`).
  - `vidFile`: File object representing the user's uploaded audio/video.
  - `vidUrl`: String (URL for the video element).
  - `captions`: Array of `SubtitleSegment` objects.
  - `currentTime`: Number (playback sync tracker in milliseconds).
  - `styleSettings`: `SubtitleStyle` configuration state.
  - `isProcessing`: Boolean (global loading overlay trigger).
  - `processingStep`: Number (1: Extraction, 2: Enhance, 3: Transcription, 4: Caption compile).
  - `processingPct`: Number (0 to 100).
- **Layout Structure**:
  - `Navbar` sits at the top.
  - Core workspace is a responsive grid:
    - **Left Column**: Contains `APIKeyPanel`, `FileDropZone` (conditionally swaps with `VideoPlayer` and its controls), and `AudioEnhancer` settings section.
    - **Right Column (Tabbed Workspace)**:
      - A tab selector bar switching between **Editor** (renders `SubtitleList` and `ExportPanel`) and **Design** (renders `StyleSelector`).
      - This tabbed structure avoids long vertical scrolling and ensures a highly focused desktop experience.

### B. Header Component (`Navbar.jsx`)
- Displays logo text: `CaptionAI` (with superscript `sup`).
- Shows powered badge (Sarvam AI) and language pill flags.

### C. API Key Manager (`APIKeyPanel.jsx`)
- Form control for users to save and edit their Sarvam key.
- **Props**:
  - `apiKey`: String
  - `setApiKey`: Function
- **Storage**: Integrates directly with `localStorage.setItem('captionai_key')`.

### D. Media Loader (`FileDropZone.jsx`)
- Handles drag and drop events, displaying a stylized dotted outline box.
- Fires a callback returning the selected file hook up to the parent.
- **Props**:
  - `onFileLoaded`: Function

### E. Video player & Overlay (`VideoPlayer.jsx`)
- Renders HTML5 `<video>` and controls.
- Captures `onTimeUpdate` events to report standard current time in milliseconds to the root state.
- Computes overlay coordinate placement depending on video aspect ratios.
- Renders the active caption inside overlay using reactive inline CSS styles matching `styleSettings`.
- **Props**:
  - `vidUrl`: String
  - `captions`: Array
  - `styleSettings`: Object
  - `currentTime`: Number
  - `onTimeUpdate`: Function (sets current time)

### F. Editing & List Controls (`SubtitleList.jsx`)
- Lists all active captions in a vertical stack.
- Highlights active caption container in real-time based on `currentTime` matching caption interval `[start, end]`.
- Click on any block seeks the video player to that segment's start time.
- Standard inline `<textarea>` fields map directly to captions state arrays to allow instant modifications.
- **Props**:
  - `captions`: Array
  - `setCaptions`: Function
  - `currentTime`: Number
  - `onSeek`: Function

### G. Visual Editor Controls (`StyleSelector.jsx`)
- Grid buttons targeting fonts (e.g. Baloo, Galada).
- Sliders for font sizes (14px - 72px) and weight select buttons.
- Selectors for outline presets (`none`, `soft`, `hard`, `outline`, `glow`).
- Selectors for caption background type overlays.
- Preset styling buttons: Default, Bold, Outline, Gradient, Minimal, Hormozi.
- **Props**:
  - `styleSettings`: Object
  - `setStyleSettings`: Function

### H. Exporter Module (`ExportPanel.jsx`)
- Triggers formatting processes to save `.srt`, `.vtt`, `.txt` or copy text directly to clipboard.
- Disabled when captions list is empty.
- **Props**:
  - `captions`: Array

### I. Filter Processor UI (`AudioEnhancer.jsx`)
- Includes toggles for voice clear, studio presets, noise gate filters, output gains.
- Renders dual canvas elements visualizing original vs filtered PCM buffers.
- **Props**:
  - `vidFile`: File
  - `onEnhancementApplied`: Function (returns enhanced Blob)
