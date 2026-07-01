# Analysis Report: React + Vite + Tailwind CSS Project Setup & Architecture

## 1. Current Project State
The project workspace contains a functional single-file HTML/CSS/JS prototype that serves as our baseline.

### Existing Files
1. **`index.html` (82.5 KB, 1,708 lines)**:
   - A single-page application prototype.
   - Contains extensive inline styling implementing a dark workspace layout inspired by kalakar.io.
   - Contains Google Fonts links for Bengali and Latin scripts (`Noto Sans Bengali`, `Hind Siliguri`, `Baloo Da 2`, `Galada`, `Atma`, `Inter`, `Outfit`, etc.).
   - Contains a `<script>` block containing state variables, event handlers, and core application logic.
2. **`test_sarvam.js` (742 B, 21 lines)**:
   - Node script designed to parse `index.html` to extract hardcoded API keys.
3. **`.agents/` (Directory)**:
   - Agent folders containing original requests, plans, progress, and briefings.

### Current Dependencies and Build Tools
- There is currently **no package.json** or build configuration file in the project root.
- The environment has **Node.js v24.18.0** and **NPM 11.16.0** installed.
- There is a PowerShell script execution restriction on this system, meaning running powershell commands like `npm` directly yields errors, but executing `npm.cmd` runs successfully.

---

## 2. Step-by-Step Setup Strategy
To initialize the React + Vite + Tailwind CSS project cleanly without breaking the existing files, we will perform the setup using NPM.

### Step 1: Back up the Prototype
Rename the original `index.html` to `index_prototype.html` to preserve it as a reference for components, logic, and style classes.

### Step 2: Initialize package.json
Create a root-level `package.json` specifying the required dependencies for React, Vite, and Tailwind CSS.
```json
{
  "name": "ai-caption-editor",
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
    "react-dom": "^18.3.1"
  },
  "devDependencies": {
    "@types/react": "^18.3.3",
    "@types/react-dom": "^18.3.0",
    "@vitejs/plugin-react": "^4.3.1",
    "autoprefixer": "^10.4.19",
    "postcss": "^8.4.38",
    "tailwindcss": "^3.4.4",
    "vite": "^5.3.1"
  }
}
```

### Step 3: Configure Tailwind CSS and PostCSS
Create `postcss.config.js` and `tailwind.config.js` in the project root.

**`postcss.config.js`:**
```javascript
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
}
```

**`tailwind.config.js`:**
We map the existing CSS custom variables from the prototype's `:root` styling directly into Tailwind configuration colors and styles:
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
        bg1: '#0d0d18',
        bg2: '#121220',
        bg3: '#1a1a2e',
        bg4: '#21213a',
        borderCustom: '#1e1e36',
        borderCustom2: '#2a2a48',
        accentCustom: '#7c6bf5',
        accentCustom2: '#5a4dd4',
        greenCustom: '#22d3a0',
        dangerCustom: '#f44',
        warnCustom: '#f90',
        textCustom: '#eeeef6',
        textCustom2: '#8888b0',
        textCustom3: '#44446a',
      },
      borderRadius: {
        'custom-lg': '12px',
        'custom-md': '8px',
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        outfit: ['Outfit', 'sans-serif'],
        bengali: ['Noto Sans Bengali', 'Hind Siliguri', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
```

### Step 4: Configure Vite
Create `vite.config.js` in the project root.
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
    sourcemap: true,
  }
})
```

### Step 5: Install Dependencies
Run:
```powershell
npm.cmd install
```

---

## 3. Proposed Code Structure
The application will be organized modularly. We will migrate the styling classes, utilities, and components into dedicated files.

```
ai caption/
├── index_prototype.html       # Backed up prototype
├── index.html                 # Vite HTML entry point
├── package.json               # Package configuration
├── tailwind.config.js         # Tailwind settings
├── postcss.config.js          # PostCSS configuration
├── vite.config.js             # Vite compilation configuration
├── src/
│   ├── main.jsx               # App mounting script
│   ├── index.css              # Global styles (Tailwind directives + Font imports)
│   ├── App.jsx                # Layout Shell with Tab navigation
│   ├── context/
│   │   └── AppContext.jsx     # Shared state context (captions, active indices, video states)
│   ├── components/            # Visual and editing panels
│   │   ├── Header.jsx         # App title, powered-by indicators
│   │   ├── APIKeyPanel.jsx    # Key setup and localStorage caching
│   │   ├── VideoPlayer.jsx    # Media drop zone, HTML5 video player, and captions overlay
│   │   ├── CaptionList.jsx    # Caption segments list with textarea editing
│   │   ├── StyleSelector.jsx  # Style editor (presets, size, color, weights, shadows, bg)
│   │   ├── AudioEnhancer.jsx  # OfflineAudioContext controls and presets
│   │   └── ExportControls.jsx # SRT/VTT/TXT export triggers
│   └── utils/                 # Extracted modules from prototype script
│       ├── audioExtractor.js  # extractAudio & pcmToWav conversion
│       ├── audioEnhance.js    # runEnhPipeline, presets configuration, and rms level calculator
│       ├── vadChunker.js      # splitVAD chunking logic
│       ├── sarvamClient.js    # transcribeChunk and transcribeAudio integrations
│       └── converters.js      # Bengali-to-Banglish dictionary mapping and format exporters
```

---

## 4. Draft Components Outline

### A. Layout Shell & Routing structure (`src/App.jsx`)
Defines the main viewport. It provides a tab bar or routing structure to switch between panels for space-restricted views, while displaying a multi-column dashboard on large viewports.
```jsx
import React, { useState } from 'react';
import Header from './components/Header';
import APIKeyPanel from './components/APIKeyPanel';
import VideoPlayer from './components/VideoPlayer';
import CaptionList from './components/CaptionList';
import StyleSelector from './components/StyleSelector';
import AudioEnhancer from './components/AudioEnhancer';
import ExportControls from './components/ExportControls';
import { AppProvider } from './context/AppContext';

export default function App() {
  const [activeTab, setActiveTab] = useState('editor'); // 'editor', 'styles', 'export'

  return (
    <AppProvider>
      <div className="min-h-screen bg-bg text-textCustom font-sans flex flex-col">
        <Header />
        <main className="max-w-[1360px] mx-auto w-full p-6 flex flex-col gap-6">
          <APIKeyPanel />
          
          {/* Tab Navigation for Mobile & Responsive layouts */}
          <div className="flex md:hidden border-b border-borderCustom gap-2 mb-2">
            <button 
              className={`pb-2 px-4 font-semibold text-sm ${activeTab === 'editor' ? 'border-b-2 border-accentCustom text-accentCustom' : 'text-textCustom2'}`}
              onClick={() => setActiveTab('editor')}
            >
              Workspace
            </button>
            <button 
              className={`pb-2 px-4 font-semibold text-sm ${activeTab === 'styles' ? 'border-b-2 border-accentCustom text-accentCustom' : 'text-textCustom2'}`}
              onClick={() => setActiveTab('styles')}
            >
              Style Customizer
            </button>
          </div>

          {/* Desktop/Tablet Grid Dashboard */}
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-5 items-start">
            {/* Left Column: Video and Media Processing */}
            <div className="flex flex-col gap-5">
              <VideoPlayer />
              <AudioEnhancer />
            </div>

            {/* Right Column: Editing Panels */}
            <div className="flex flex-col gap-5 border border-borderCustom rounded-custom-lg bg-bg1 overflow-hidden">
              {/* Tab views or sidebar depending on responsive mode */}
              <div className="hidden md:block">
                <CaptionList />
                <hr className="border-borderCustom my-0" />
                <StyleSelector />
                <hr className="border-borderCustom my-0" />
                <ExportControls />
              </div>

              <div className="md:hidden">
                {activeTab === 'editor' && <CaptionList />}
                {activeTab === 'styles' && <StyleSelector />}
                {activeTab === 'editor' && (
                  <>
                    <hr className="border-borderCustom my-0" />
                    <ExportControls />
                  </>
                )}
              </div>
            </div>
          </div>
        </main>
      </div>
    </AppProvider>
  );
}
```

### B. State Management Context (`src/context/AppContext.jsx`)
Centralizes application state to prevent deep prop drilling between panels (e.g. seeking video on subtitle selection, changing fonts).
```jsx
import React, { createContext, useState, useEffect, useRef } from 'react';

export const AppContext = createContext();

export function AppProvider({ children }) {
  const [apiKey, setApiKey] = useState('');
  const [videoFile, setVideoFile] = useState(null);
  const [videoUrl, setVideoUrl] = useState('');
  const [captions, setCaptions] = useState([]);
  const [currentCaptionIndex, setCurrentCaptionIndex] = useState(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [selectedLanguage, setSelectedLanguage] = useState('auto');
  
  // Customization Styles
  const [captionStyle, setCaptionStyle] = useState('default');
  const [captionColor, setCaptionColor] = useState('#ffffff');
  const [captionFontIndex, setCaptionFontIndex] = useState(0);
  const [captionFontSize, setCaptionFontSize] = useState(32);
  const [captionShadow, setCaptionShadow] = useState('none');
  const [captionWeight, setCaptionWeight] = useState(800);
  const [captionBg, setCaptionBg] = useState('none');

  // Audio Processing State
  const [enhancementBlob, setEnhancementBlob] = useState(null);
  const [isEnhanceEnabled, setIsEnhanceEnabled] = useState(false);
  const [selectedPreset, setSelectedPreset] = useState('voice');
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingProgress, setProcessingProgress] = useState(0);
  const [processingStatus, setProcessingStatus] = useState('');

  const videoRef = useRef(null);

  // Load API Key on launch
  useEffect(() => {
    const stored = localStorage.getItem('captionai_key');
    if (stored) setApiKey(stored);
  }, []);

  const saveApiKey = (key) => {
    setApiKey(key);
    localStorage.setItem('captionai_key', key);
  };

  const seekTo = (ms) => {
    if (videoRef.current) {
      videoRef.current.currentTime = ms / 1000;
      videoRef.current.play().catch(() => {});
    }
  };

  return (
    <AppContext.Provider value={{
      apiKey, saveApiKey,
      videoFile, setVideoFile,
      videoUrl, setVideoUrl,
      captions, setCaptions,
      currentCaptionIndex, setCurrentCaptionIndex,
      isPlaying, setIsPlaying,
      currentTime, setCurrentTime,
      selectedLanguage, setSelectedLanguage,
      
      captionStyle, setCaptionStyle,
      captionColor, setCaptionColor,
      captionFontIndex, setCaptionFontIndex,
      captionFontSize, setCaptionFontSize,
      captionShadow, setCaptionShadow,
      captionWeight, setCaptionWeight,
      captionBg, setCaptionBg,

      enhancementBlob, setEnhancementBlob,
      isEnhanceEnabled, setIsEnhanceEnabled,
      selectedPreset, setSelectedPreset,
      isProcessing, setIsProcessing,
      processingProgress, setProcessingProgress,
      processingStatus, setProcessingStatus,

      videoRef, seekTo
    }}>
      {children}
    </AppContext.Provider>
  );
}
```

### C. Major Sub-Panels Outlines
1. **`APIKeyPanel`**:
   - Matches the orange/green gradient banner.
   - Text input (`type="password"`), "Save" button. Reads and writes from context.
2. **`VideoPlayer`**:
   - Integrates HTML5 drag-and-drop file picker.
   - Displays file name and size metadata.
   - Video player with active overlay mirroring the React style classes built from state (shadows, fonts, weights, sizes).
   - Syncs active caption index on `timeupdate` by scanning the segment list.
3. **`CaptionList`**:
   - Header with count badges and manual "+ Add" / "Clear" buttons.
   - Map of textareas bound to segments.
   - Triggers `seekTo(start)` on click, highlights active rows using green-glow transitions.
4. **`StyleSelector`**:
   - Contains a grid of presets (Default, Bold, Outline, Gradient, Minimal, Hormozi).
   - Contains font-family previews rendering "অ".
   - Contains text color picking presets and HTML5 color pickers.
   - Outline / weight / background styling buttons.
5. **`AudioEnhancer`**:
   - Collapsible panel controlling presets (Voice Clear, Studio, Phone Call, etc.).
   - Frequency ranges, presence gains, dynamic compression limits.
   - Original/Enhanced canvas waveform drawer placeholders.
6. **`ExportControls`**:
   - Handles generation formatting for SRT, VTT, and plain text.
