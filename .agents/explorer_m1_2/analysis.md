# React + Vite + Tailwind CSS Project Initialization & Layout Shell Analysis

*Explorer 2 Analysis Report*
*Date: 2026-06-30*

---

## Executive Summary
This report analyzes the current monolithic prototype of the South Asian Focused AI Caption and Subtitle Editor (`index.html`) and designs a step-by-step setup strategy to initialize a modern, component-driven React + Vite + Tailwind CSS application. We outline the project state, details of the existing codebase logic, required configuration files, a robust proposed directory structure, and Tailwind-designed React component drafts to guide the implementation phase.

---

## 1. Current Project State & Monolithic Analysis

### A. Existing Directory Files
Currently, the root folder `c:\Users\USER\Downloads\ai caption` contains:
- `index.html` (82,548 bytes): A single-file HTML workspace containing inline Tailwind-like styles, customized dark-mode themes, and vanilla JavaScript implementing the entire application flow.
- `test_sarvam.js` (742 bytes): A small Node.js script that attempts to extract the Sarvam API key from `index.html` for testing.
- `.agents/`: Directory containing agent workspace metadata and state files.

*Note: No `package.json`, configuration files (`vite.config.js`, `tailwind.config.js`), or folder layout (`src/`, `public/`) exist in the repository root. It is currently a static HTML page.*

### B. Deep Dive into Prototype Logic (`index.html`)
The existing prototype is fully functional in vanilla JS. It includes:
1. **Audio Extraction (`extractAudio`)**: Decodes the uploaded video/audio buffer using standard `AudioContext` and re-renders a mono channel WAV at a sample rate of 16,000Hz using `OfflineAudioContext`.
2. **Audio Enhancement Pipeline (`runEnhPipeline`)**: Creates a node chain consisting of Highpass (HP), lowpass (LP), two notch filters (50Hz / 60Hz hum removal), peaking filter (presence boost), DynamicsCompressor, and output Gain. A custom manual noise gate is applied directly to the resulting PCM samples, muting any data below a noise threshold.
3. **Voice Activity Detection (VAD) Chunker (`splitVAD`)**: Computes RMS energy across 30ms frames, sets an adaptive voice activity threshold (relative to noise floor vs peak levels), and segments the audio track into speech-active chunks restricted to a maximum length of 8 seconds (ideal for STT transcription).
4. **Sarvam AI STT Client (`transcribeChunk`)**: Sends chunks to `https://api.sarvam.ai/speech-to-text` via `POST FormData` containing the WAV blob and language code, authorized by the header `api-subscription-key`.
5. **Bangla-to-Banglish Converter (`BN_TO_EN`)**: Maps transcribed Bengali words to phonetic Banglish equivalents using a static key-value JSON dictionary (e.g., `'তুমি'` $\rightarrow$ `'tumi'`).
6. **Sub-segmenter (`subSegment`)**: Splits sentences into punchy blocks containing a maximum of 4 words per caption item (TikTok/Reels style) and distributes timestamps evenly.
7. **Style Customizer (`applyCapStyle`)**: Configures typography, font sizes (14px–72px), colors, outlines ('none', 'soft', 'hard', 'outline', 'glow'), weights, custom backgrounds, and presets ('default', 'bold', 'outline', 'gradient', 'minimal', 'hormozi').
8. **Subtitle Sync (`syncCaption`)**: Tracks video HTML5 `timeupdate` events to highlight active captions and display them on the overlay.
9. **Exporters (`exportSRT`, `exportVTT`, `exportTXT`)**: Parses caption objects into SRT and VTT formats using pure JS timestamp formatters.

### C. Package Manager Recommendation
We recommend using **npm** as the package manager because the build specification in `SCOPE.md` explicitly calls for verifying that `npm run build` runs successfully.

---

## 2. Step-by-Step Setup Strategy

To transition this single-file prototype into a modular, production-ready React app, we propose the following setup sequence:

### Step 1: Backup Monolithic Files
Before making changes, rename the existing `index.html` to prevent loss of reference code.
- Backup: `index.html` $\rightarrow$ `index.html.bak` or `prototype.html`.

### Step 2: Initialize Node Project & Dependencies
Create a `package.json` in the root and run `npm install`.

#### `package.json` Content:
```json
{
  "name": "south-asian-ai-caption-editor",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "lucide-react": "^0.436.0",
    "zustand": "^4.5.5"
  },
  "devDependencies": {
    "@types/react": "^18.3.3",
    "@types/react-dom": "^18.3.0",
    "@vitejs/plugin-react": "^4.3.1",
    "autoprefixer": "^10.4.20",
    "postcss": "^8.4.45",
    "tailwindcss": "^3.4.10",
    "vite": "^5.4.2"
  }
}
```

### Step 3: Tailwind and PostCSS Configurations
Tailwind v3 is utilized to match the existing utility classes. Create `postcss.config.js` and `tailwind.config.js` in the root.

#### `postcss.config.js`:
```javascript
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
}
```

#### `tailwind.config.js`:
Custom theme values map directly to the CSS colors used in the prototype.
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
        background: {
          DEFAULT: '#080810',
          panel: '#0d0d18',
          card: '#121220',
          hover: '#1a1a2e',
          active: '#21213a',
        },
        border: {
          DEFAULT: '#1e1e36',
          muted: '#2a2a48',
        },
        accent: {
          DEFAULT: '#7c6bf5',
          dark: '#5a4dd4',
        },
        success: '#22d3a0',
        danger: '#ff4444',
        warn: '#ff9900',
        text: {
          primary: '#eeeef6',
          secondary: '#8888b0',
          muted: '#44446a',
        }
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        outfit: ['Outfit', 'sans-serif'],
        bengali: ['Noto Sans Bengali', 'Hind Siliguri', 'sans-serif'],
      },
      borderRadius: {
        'panel': '12px',
        'element': '8px',
      }
    },
  },
  plugins: [],
}
```

### Step 4: Configure Vite Configuration
Create `vite.config.js` in the root directory to handle React compilation and module aliases.

#### `vite.config.js`:
```javascript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
})
```

### Step 5: Establish Vite Root Entrypoint
Create a clean root `index.html` pointing to `/src/main.jsx`.

#### `index.html`:
```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>CaptionAI — South Asian AI Caption & Subtitle Editor</title>
    <meta name="description" content="AI-powered caption generator for Bangla, Banglish, Hindi and English videos. Powered by Sarvam AI." />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@400;500;600;700;800&family=Noto+Serif+Bengali:wght@400;600;700&family=Hind+Siliguri:wght@400;500;600;700&family=Galada&family=Atma:wght@400;500;600;700&family=Baloo+Da+2:wght@400;500;600;700;800&family=Inter:wght@300;400;500;600;700&family=Outfit:wght@400;600;700;800&display=swap" rel="stylesheet" />
  </head>
  <body class="bg-background text-text-primary min-h-screen overflow-x-hidden antialiased">
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
```

### Step 6: Create CSS Entrypoint
In `src/index.css`, import Tailwind directives and standard custom styles (such as custom scrollbar overrides).
```css
@tailwind base;
@tailwind components;
@tailwind utilities;

::-webkit-scrollbar {
  width: 5px;
  height: 5px;
}
::-webkit-scrollbar-track {
  background: transparent;
}
::-webkit-scrollbar-thumb {
  background: #2a2a48;
  border-radius: 99px;
}
::-webkit-scrollbar-thumb:hover {
  background: #7c6bf5;
}
```

---

## 3. Proposed Code Directory Structure

To keep code modular and clean, we propose segregating UI parts from helper libraries:

```
c:\Users\USER\Downloads\ai caption\
├── .agents/                    # Agent planning metadata (readonly to project code)
├── public/                     # Static assets (favicons, demo assets)
├── src/
│   ├── components/             # Reusable UI component modules
│   │   ├── Header.jsx          # Top branding & lang badge indicator
│   │   ├── APIKeyPanel.jsx     # Sarvam API Key setup banner
│   │   ├── VideoPlayer.jsx     # Video area, timeline, overlay text
│   │   ├── AudioEnhancer.jsx   # Collapsible controls + wave canvases
│   │   ├── SubtitleList.jsx    # Right-side editor and scrolling item list
│   │   ├── StyleSelector.jsx   # Typography settings and presets
│   │   ├── ExportPanel.jsx     # SRT, VTT, TXT downloads
│   │   └── LoadingOverlay.jsx  # Processing blocker screen
│   ├── store/                  # Zustand global state store
│   │   └── useProjectStore.js  # App-wide react hooks for core editor data
│   ├── utils/                  # Isolated JavaScript helper libraries
│   │   ├── audioExtractor.js   # Offline mono WAV audio grabber
│   │   ├── audioFilters.js     # Web Audio API filter pipeline execution
│   │   ├── vadChunker.js       # RMS audio silence frame splitter
│   │   ├── sarvamApi.js        # Speech-to-Text API client fetch wraps
│   │   ├── banglishTranslator.js # Bengali to English transliteration map
│   │   ├── subSegmenter.js     # Splits segments into max 4-word subtitles
│   │   └── exporters.js        # File downloader and text format stringers
│   ├── App.jsx                 # Application workspace container & layout shell
│   ├── index.css               # Base Tailwind imports and global resets
│   └── main.jsx                # React root hook binder
├── index.html                  # Root template compiled by Vite
├── package.json                # Project dependencies and script triggers
├── postcss.config.js           # PostCSS Tailwind auto-prefix binder
├── tailwind.config.js          # Project theme setup configuration
└── vite.config.js              # Vite compiler config & path alias loader
```

### Layout Shell and Workspace Tabs Design
The app implements a 2-column workspace layout modeled after modern design standards.
- **Top Header**: Hosts the application logo, South Asian language support badge, and "Powered by Sarvam AI" label.
- **API Key Panel**: Positioned prominently below the header (collapsible once saved).
- **Left Column**: Contains the **Video Player & Subtitle Canvas Overlay**, the media control actions (Generate, Reset, Lang Selector), and a collapsible **Audio Enhancement Panel** showing two canvas visualizers (Original Wave vs. Enhanced Wave).
- **Right Column**: Contains a tabbed card structure to switch between editing, styling, and exports.
  - **Tab 1: Editor & Exports** (Default): Hosts the editable caption timeline list (`SubtitleList`) and the `ExportPanel` buttons.
  - **Tab 2: Typography & Style**: Houses style presets, font pickers, size sliders, shadows, weights, and background colors.
  - **Tab 3: Workspace Info**: Holds statistics, language auto-detection logs, and details.

---

## 4. Draft Components Outline (Tailwind Design)

To expedite the implementation phase, we provide React + Tailwind JSX templates representing the core layouts.

### A. Zustand State Store (`src/store/useProjectStore.js`)
We use a centralized Zustand store for application state (API keys, media buffers, current subtitle list, rendering properties).

```javascript
import { create } from 'zustand';

export const useProjectStore = create((set, get) => ({
  apiKey: localStorage.getItem('captionai_key') || '',
  setApiKey: (key) => {
    localStorage.setItem('captionai_key', key);
    set({ apiKey: key });
  },

  // Media file information
  mediaFile: null,
  mediaUrl: null,
  mediaDuration: 0,
  currentTime: 0, // milliseconds
  isPlaying: false,
  setMediaFile: (file) => {
    const url = file ? URL.createObjectURL(file) : null;
    set({ mediaFile: file, mediaUrl: url, captions: [], currentCaptionIdx: -1 });
  },
  setCurrentTime: (time) => set({ currentTime: time }),
  setIsPlaying: (isPlaying) => set({ isPlaying }),

  // Subtitles
  captions: [],
  currentCaptionIdx: -1,
  setCaptions: (captions) => set({ captions }),
  updateCaptionText: (index, text) => set((state) => {
    const next = [...state.captions];
    next[index] = { ...next[index], text };
    return { captions: next };
  }),
  addCaption: () => set((state) => {
    const last = state.captions.length ? state.captions[state.captions.length - 1].end : 0;
    const item = { id: Date.now(), start: last, end: last + 3000, text: 'New caption…' };
    return { captions: [...state.captions, item] };
  }),
  clearCaptions: () => set({ captions: [], currentCaptionIdx: -1 }),

  // Styling Model
  subtitleStyle: {
    fontFamily: "'Noto Sans Bengali','Noto Sans','Inter',sans-serif",
    fontSize: 32,
    color: '#ffffff',
    outlineType: 'hard', // none, soft, hard, outline, glow
    fontWeight: 800,
    backgroundType: 'none', // none, dark, black, yellow
    verticalPosition: 5, // bottom offset
  },
  stylePreset: 'default',
  setStylePreset: (preset) => set((state) => {
    const sizes = { default: 32, bold: 38, outline: 34, gradient: 38, minimal: 28, hormozi: 42 };
    const weights = { default: 800, bold: 900, outline: 800, gradient: 900, minimal: 600, hormozi: 900 };
    const shadows = { default: 'hard', bold: 'hard', outline: 'outline', gradient: 'soft', minimal: 'soft', hormozi: 'none' };
    const bgType = preset === 'hormozi' ? 'yellow' : state.subtitleStyle.backgroundType;

    return {
      stylePreset: preset,
      subtitleStyle: {
        ...state.subtitleStyle,
        fontSize: sizes[preset] || 32,
        fontWeight: weights[preset] || 800,
        outlineType: shadows[preset] || 'hard',
        backgroundType: bgType,
      }
    };
  }),
  updateStyle: (updates) => set((state) => ({
    subtitleStyle: { ...state.subtitleStyle, ...updates }
  })),

  // Pipeline Status
  processing: false,
  processingStep: 1,
  processingStatus: '',
  processingProgress: 0,
  selectedLanguage: 'auto',
  setSelectedLanguage: (lang) => set({ selectedLanguage: lang }),
}));
```

### B. Header Component (`src/components/Header.jsx`)
```jsx
import React from 'react';

export default function Header() {
  return (
    <header className="sticky top-0 z-[200] h-14 bg-background/88 backdrop-blur-2xl border-b border-border flex items-center justify-between px-7">
      <div className="font-outfit text-lg font-extrabold bg-gradient-to-r from-accent to-success bg-clip-text text-transparent tracking-tight">
        Caption<sup className="text-[9px] font-bold tracking-wider px-1.5 py-0.5 ml-1 rounded-full border border-accent/40 bg-accent/18 text-accent select-none">AI</sup>
      </div>
      <div className="flex items-center gap-3">
        <span className="text-xs font-semibold px-2.5 py-1 rounded-full border border-success/30 bg-success/15 text-success">
          🇧🇩 Bangla · Banglish · Hindi
        </span>
        <span className="text-xs text-text-muted">Powered by Sarvam AI</span>
      </div>
    </header>
  );
}
```

### C. API Key Setup Panel (`src/components/APIKeyPanel.jsx`)
```jsx
import React, { useState } from 'react';
import { useProjectStore } from '../store/useProjectStore';
import { Key, CheckCircle } from 'lucide-react';

export default function APIKeyPanel() {
  const { apiKey, setApiKey } = useProjectStore();
  const [inputVal, setInputVal] = useState(apiKey);
  const [isSaved, setIsSaved] = useState(!!apiKey);

  const handleSave = () => {
    if (!inputVal.trim()) return;
    setApiKey(inputVal.trim());
    setIsSaved(true);
  };

  return (
    <div className={`flex items-center gap-3.5 flex-wrap rounded-panel border p-4.5 mb-5 transition-all duration-200 ${
      isSaved 
        ? 'border-success/35 bg-success/5' 
        : 'border-accent/20 bg-gradient-to-r from-accent/7 to-success/5'
    }`}>
      <div className="text-2xl flex-shrink-0 select-none">
        {isSaved ? <CheckCircle className="text-success h-6 w-6" /> : <Key className="text-accent h-6 w-6" />}
      </div>
      <div className="flex-1 min-w-[180px]">
        <h3 className="text-xs font-semibold mb-0.5">Sarvam AI API Key</h3>
        <p className="text-xs text-text-secondary">
          Get a free transcription key at{' '}
          <a href="https://dashboard.sarvam.ai" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
            dashboard.sarvam.ai
          </a>
        </p>
      </div>
      <div className="flex gap-2 flex-[2] min-w-[260px]">
        <input
          type="password"
          value={inputVal}
          onChange={(e) => {
            setInputVal(e.target.value);
            setIsSaved(false);
          }}
          placeholder="Paste your Sarvam API key…"
          className="flex-1 bg-background-hover border border-border-muted text-text-primary text-xs px-3 py-2 rounded-element outline-none focus:border-accent transition-colors"
        />
        <button onClick={handleSave} className="px-4 py-2 bg-gradient-to-r from-accent to-accent-dark hover:opacity-90 rounded-element text-xs font-semibold text-white select-none transition-all active:scale-[0.98]">
          Save
        </button>
      </div>
    </div>
  );
}
```

### D. Video Player Component (`src/components/VideoPlayer.jsx`)
Features interactive subtitle styling overlays mapped directly to custom styling parameters from store state.

```jsx
import React, { useRef, useEffect } from 'react';
import { useProjectStore } from '../store/useProjectStore';

export default function VideoPlayer() {
  const videoRef = useRef(null);
  const { 
    mediaUrl, 
    captions, 
    currentCaptionIdx, 
    setCurrentTime, 
    setIsPlaying,
    subtitleStyle,
    stylePreset
  } = useProjectStore();

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const onTimeUpdate = () => {
      setCurrentTime(video.currentTime * 1000);
    };
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);

    video.addEventListener('timeupdate', onTimeUpdate);
    video.addEventListener('play', onPlay);
    video.addEventListener('pause', onPause);
    return () => {
      video.removeEventListener('timeupdate', onTimeUpdate);
      video.removeEventListener('play', onPlay);
      video.removeEventListener('pause', onPause);
    };
  }, [mediaUrl, setCurrentTime, setIsPlaying]);

  // Find active caption content
  const activeCaption = captions[currentCaptionIdx];
  const capText = activeCaption ? activeCaption.text : '';

  // Inline styling builder reflecting subtitleStyle configuration
  const getOverlayStyle = () => {
    const { fontFamily, fontSize, color, outlineType, fontWeight, backgroundType, verticalPosition } = subtitleStyle;
    let style = {
      fontFamily,
      fontSize: `${fontSize}px`,
      fontWeight,
      bottom: `${verticalPosition}%`,
    };

    // Preset color mapping (handles gradient/special text fills)
    if (stylePreset === 'gradient') {
      style.backgroundImage = 'linear-gradient(135deg,#00e5a0 0%,#00b0ff 50%,#a855f7 100%)';
      style.webkitBackgroundClip = 'text';
      style.webkitTextFillColor = 'transparent';
      style.backgroundClip = 'text';
    } else if (stylePreset === 'hormozi') {
      style.webkitTextFillColor = '#000000';
      style.color = '#000000';
      style.textTransform = 'uppercase';
      style.letterSpacing = '1px';
    } else {
      style.webkitTextFillColor = color;
      style.color = color;
    }

    // Shadow & Outline
    const shadows = {
      none: 'none',
      soft: '0 2px 8px rgba(0,0,0,0.6)',
      hard: '0 0 8px rgba(0,0,0,0.95), 1px 1px 0 #000, -1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000',
      outline: '-2px -2px 0 #000, 2px -2px 0 #000, -2px 2px 0 #000, 2px 2px 0 #000',
      glow: `0 0 20px ${color}, 0 0 40px ${color}88`,
    };
    style.textShadow = stylePreset === 'hormozi' ? 'none' : (shadows[outlineType] || 'none');

    // Stroke Outline presets
    if (stylePreset === 'bold') {
      style.webkitTextStroke = '1px rgba(0,0,0,0.5)';
    } else if (stylePreset === 'outline') {
      style.webkitTextStroke = '2px #000000';
    }

    // Background Highlight
    const backgrounds = {
      none: 'transparent',
      dark: 'rgba(0,0,0,0.55)',
      black: 'rgba(0,0,0,0.9)',
      yellow: '#ffdd00',
    };
    style.backgroundColor = backgrounds[backgroundType] || 'transparent';
    style.borderRadius = backgroundType !== 'none' ? '6px' : '0px';

    return style;
  };

  if (!mediaUrl) return null;

  return (
    <div className="p-3.5 bg-background-panel border border-border rounded-panel overflow-hidden mb-4">
      <div className="relative bg-black rounded-element overflow-hidden aspect-video w-full flex items-center justify-center">
        <video 
          ref={videoRef}
          src={mediaUrl} 
          controls 
          className="w-full h-full object-contain"
        />
        {/* Caption Overlay rendering engine */}
        {capText && (
          <div className="absolute left-0 right-0 top-0 bottom-0 pointer-events-none flex items-end justify-center pb-8 px-4">
            <span 
              style={getOverlayStyle()}
              className="text-center font-bold break-words px-5 py-2 leading-snug animate-[capIn_0.16s_cubic-bezier(0.22,1,0.36,1)_forwards]"
            >
              {capText}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
```

### E. Subtitle Editor List (`src/components/SubtitleList.jsx`)
Contains the scrollable list of subtitle frames and manual segment triggers.

```jsx
import React from 'react';
import { useProjectStore } from '../store/useProjectStore';
import { Plus, Trash2 } from 'lucide-react';

export default function SubtitleList() {
  const { captions, currentCaptionIdx, updateCaptionText, addCaption, clearCaptions } = useProjectStore();

  const formatMs = (ms) => {
    const s = ms / 1000;
    const m = Math.floor(s / 60);
    const sec = (s % 60).toFixed(1);
    return `${m}:${sec.padStart(4, '0')}`;
  };

  return (
    <div className="flex flex-col h-full">
      <div className="p-3 border-b border-border flex items-center justify-between gap-1.5 bg-background-panel">
        <button 
          onClick={addCaption} 
          className="inline-flex items-center gap-1 px-3 py-1.5 border border-border bg-background-hover hover:bg-background-active rounded-element text-xs text-text-primary transition-colors"
        >
          <Plus className="h-3.5 w-3.5" /> Add Frame
        </button>
        {captions.length > 0 && (
          <button 
            onClick={clearCaptions}
            className="inline-flex items-center gap-1 px-3 py-1.5 border border-danger/35 bg-danger/10 hover:bg-danger/20 text-danger rounded-element text-xs transition-colors"
          >
            <Trash2 className="h-3.5 w-3.5" /> Clear All
          </button>
        )}
      </div>

      <div className="flex-1 max-h-[350px] overflow-y-auto p-2.5 space-y-1.5 scrollbar-thin">
        {captions.length === 0 ? (
          <div className="text-center py-8 text-text-muted text-xs">
            <div className="text-3xl mb-2">💬</div>
            <div>No captions loaded.</div>
            <div className="mt-1 opacity-70">Generate with Sarvam AI or add manual frames.</div>
          </div>
        ) : (
          captions.map((cap, idx) => (
            <div 
              key={cap.id || idx}
              className={`grid grid-cols-[70px_1fr] gap-2 p-2 rounded-element border transition-all duration-150 items-start ${
                currentCaptionIdx === idx 
                  ? 'border-accent bg-accent/15' 
                  : 'border-border bg-background-panel hover:bg-background-card'
              }`}
            >
              <div className="text-[10px] font-mono text-text-muted mt-1 select-none">
                {formatMs(cap.start)}
                <br />
                {formatMs(cap.end)}
              </div>
              <textarea
                value={cap.text}
                onChange={(e) => updateCaptionText(idx, e.target.value)}
                rows={2}
                className="text-xs leading-normal bg-transparent border-none outline-none resize-none text-text-primary w-full p-0 focus:ring-0"
                placeholder="Caption text..."
              />
            </div>
          ))
        )}
      </div>
    </div>
  );
}
```

### F. Typography Customizer (`src/components/StyleSelector.jsx`)
```jsx
import React from 'react';
import { useProjectStore } from '../store/useProjectStore';

const FONTS = [
  { name: 'Noto Sans Bengali', family: "'Noto Sans Bengali', 'Noto Sans', sans-serif" },
  { name: 'Hind Siliguri', family: "'Hind Siliguri', sans-serif" },
  { name: 'Baloo Da 2', family: "'Baloo Da 2', sans-serif" },
  { name: 'Noto Serif Bengali', family: "'Noto Serif Bengali', serif" },
  { name: 'Galada Cursive', family: "'Galada', cursive" },
  { name: 'Atma Bold', family: "'Atma', cursive" }
];

const PRESETS = ['default', 'bold', 'outline', 'gradient', 'minimal', 'hormozi'];
const SHADOWS = ['none', 'soft', 'hard', 'outline', 'glow'];
const BACKGROUNDS = ['none', 'dark', 'black', 'yellow'];

export default function StyleSelector() {
  const { subtitleStyle, stylePreset, setStylePreset, updateStyle } = useProjectStore();

  return (
    <div className="space-y-4 text-xs divide-y divide-border select-none">
      {/* Preset Grids */}
      <div className="pt-2">
        <h4 className="font-bold text-text-muted text-[10px] uppercase tracking-wider mb-2">Style Presets</h4>
        <div className="grid grid-cols-3 gap-1.5">
          {PRESETS.map((preset) => (
            <button
              key={preset}
              onClick={() => setStylePreset(preset)}
              className={`py-1.5 px-2 text-center rounded-element font-semibold capitalize border transition-all ${
                stylePreset === preset 
                  ? 'border-accent bg-accent/15 text-accent' 
                  : 'border-border bg-background-hover hover:border-border-muted text-text-secondary'
              }`}
            >
              {preset}
            </button>
          ))}
        </div>
      </div>

      {/* Font Family Selection */}
      <div className="pt-3">
        <h4 className="font-bold text-text-muted text-[10px] uppercase tracking-wider mb-2">Bangla / Latin Fonts</h4>
        <div className="grid grid-cols-2 gap-1.5">
          {FONTS.map((font) => (
            <button
              key={font.name}
              onClick={() => updateStyle({ fontFamily: font.family })}
              className={`p-2 text-left rounded-element border transition-all ${
                subtitleStyle.fontFamily === font.family 
                  ? 'border-accent bg-accent/15 text-accent' 
                  : 'border-border bg-background-hover hover:border-border-muted text-text-secondary'
              }`}
            >
              <span className="block text-base leading-none mb-1" style={{ fontFamily: font.family }}>অ</span>
              <span className="block text-[10px] leading-tight opacity-75">{font.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Font Size controls */}
      <div className="pt-3">
        <div className="flex justify-between items-center mb-1">
          <h4 className="font-bold text-text-muted text-[10px] uppercase tracking-wider">Font Size</h4>
          <span className="text-accent font-semibold">{subtitleStyle.fontSize}px</span>
        </div>
        <input
          type="range"
          min="14"
          max="72"
          value={subtitleStyle.fontSize}
          onChange={(e) => updateStyle({ fontSize: parseInt(e.target.value) })}
          className="w-full h-1 bg-background-active rounded-lg appearance-none cursor-pointer accent-accent"
        />
      </div>

      {/* Background Highlight toggle */}
      <div className="pt-3">
        <h4 className="font-bold text-text-muted text-[10px] uppercase tracking-wider mb-2">Background Box</h4>
        <div className="grid grid-cols-4 gap-1">
          {BACKGROUNDS.map((bg) => (
            <button
              key={bg}
              onClick={() => updateStyle({ backgroundType: bg })}
              className={`py-1 rounded-element text-center capitalize border transition-all ${
                subtitleStyle.backgroundType === bg 
                  ? 'border-accent bg-accent/15 text-accent' 
                  : 'border-border bg-background-hover text-text-secondary'
              }`}
            >
              {bg}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
```

### G. Workspace Container Wrapper (`src/App.jsx`)
Combines UI widgets using responsive grid configurations and toggle tabs.

```jsx
import React, { useState } from 'react';
import Header from './components/Header';
import APIKeyPanel from './components/APIKeyPanel';
import VideoPlayer from './components/VideoPlayer';
import SubtitleList from './components/SubtitleList';
import StyleSelector from './components/StyleSelector';
import ExportPanel from './components/ExportPanel';
import { useProjectStore } from './store/useProjectStore';

export default function App() {
  const { mediaFile, setMediaFile, captions } = useProjectStore();
  const [activeTab, setActiveTab] = useState('editor'); // editor | style

  const handleFileChange = (e) => {
    if (e.target.files?.[0]) {
      setMediaFile(e.target.files[0]);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-background text-text-primary">
      <Header />
      
      <main className="max-w-[1360px] mx-auto w-full px-5 py-6">
        <APIKeyPanel />

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-5 items-start">
          
          {/* LEFT SIDE: Media Loading / Display Area */}
          <div>
            {!mediaFile ? (
              <div 
                onClick={() => document.getElementById('media-upload').click()}
                className="border-2 border-dashed border-border-muted hover:border-accent bg-background-card hover:bg-accent/5 rounded-panel py-16 px-6 text-center cursor-pointer transition-all duration-300"
              >
                <div className="text-5xl mb-4 select-none">🎬</div>
                <h3 className="text-base font-bold mb-1">Drag and drop your video/audio file here</h3>
                <p className="text-xs text-text-secondary mb-4">WAV, MP3, MP4, MOV, MKV files are supported</p>
                <button className="px-5 py-2.5 bg-gradient-to-r from-accent to-accent-dark text-white rounded-element font-bold text-xs select-none">
                  Choose File
                </button>
                <input 
                  type="file" 
                  id="media-upload" 
                  accept="video/*,audio/*" 
                  className="hidden" 
                  onChange={handleFileChange}
                />
              </div>
            ) : (
              <>
                <VideoPlayer />
                
                {/* File Details & Setup controls */}
                <div className="flex items-center justify-between p-3.5 rounded-panel border border-border bg-background-panel text-xs mb-4">
                  <div className="truncate font-medium text-text-secondary">
                    🎥 {mediaFile.name} ({(mediaFile.size / (1024 * 1024)).toFixed(1)} MB)
                  </div>
                  <button 
                    onClick={() => setMediaFile(null)}
                    className="text-text-muted hover:text-danger hover:underline transition-colors"
                  >
                    Remove File
                  </button>
                </div>
              </>
            )}
          </div>

          {/* RIGHT SIDE: Subtitles / Style Panel Tabs */}
          {mediaFile && (
            <div className="border border-border bg-background-panel rounded-panel overflow-hidden">
              <div className="flex border-b border-border bg-background-card text-xs">
                <button
                  onClick={() => setActiveTab('editor')}
                  className={`flex-1 py-3 text-center font-bold tracking-wide uppercase transition-colors border-b-2 ${
                    activeTab === 'editor' 
                      ? 'border-accent text-accent' 
                      : 'border-transparent text-text-secondary hover:text-text-primary'
                  }`}
                >
                  Editor
                </button>
                <button
                  onClick={() => setActiveTab('style')}
                  className={`flex-1 py-3 text-center font-bold tracking-wide uppercase transition-colors border-b-2 ${
                    activeTab === 'style' 
                      ? 'border-accent text-accent' 
                      : 'border-transparent text-text-secondary hover:text-text-primary'
                  }`}
                >
                  Styles
                </button>
              </div>

              <div className="p-4 bg-background-panel">
                {activeTab === 'editor' && (
                  <div className="space-y-4">
                    <SubtitleList />
                    {captions.length > 0 && <ExportPanel />}
                  </div>
                )}
                {activeTab === 'style' && <StyleSelector />}
              </div>
            </div>
          )}
          
        </div>
      </main>
    </div>
  );
}
```

---

## 5. Summary and Next Steps

This design provides a clear path for the Implementer agent. By adopting a unified Zustand store model, all user configurations (like font selections, background highlight choices, and active editor segments) will interact dynamically in a modern React interface.

### Summary of Key Recommendations:
1. **Backup Existing Prototype**: Backup `index.html` $\rightarrow$ `prototype.html` before overwrite.
2. **Setup Tailwind & Vite Configurations**: Run Vite setup, Tailwind imports, and match the custom color schemes inside `tailwind.config.js`.
3. **Establish Zustand State Store**: Coordinates UI overlays with reactive updates without causing global Context re-render problems.
4. **Implement 2-Column Tabs Layout**: Segregates video workspace controls from textual customizers for simplified user control.
