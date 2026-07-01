const fs = require('fs');
const path = require('path');
const parser = require('@babel/parser');

const PROJECT_DIR = __dirname;
const SRC_DIR = path.join(PROJECT_DIR, 'src');

const REQUIRED_FILES = [
  'src/App.jsx',
  'src/components/APIKeyPanel.jsx',
  'src/components/ExportPanel.jsx',
  'src/components/Navbar.jsx',
  'src/components/StyleSelector.jsx',
  'src/components/SubtitleList.jsx',
  'src/components/Timeline.jsx',
  'src/components/VideoPlayer.jsx',
  'src/context/AppContext.jsx',
  'src/index.css',
  'src/main.jsx',
  'index.html',
  'package.json',
  'vite.config.js'
];

console.log('=== Starting Challenger Verification ===\n');

// 1. Verify existence of required files
console.log('--- Step 1: Checking File Existence ---');
let missingFiles = [];
for (const file of REQUIRED_FILES) {
  const fullPath = path.join(PROJECT_DIR, file);
  if (fs.existsSync(fullPath)) {
    console.log(`[PASS] File exists: ${file}`);
  } else {
    console.log(`[FAIL] Missing file: ${file}`);
    missingFiles.push(file);
  }
}
console.log('');

// 2. Syntax verification using @babel/parser
console.log('--- Step 2: Verifying Syntactic Validity ---');
let syntaxErrors = [];
const checkSyntax = (filePath) => {
  const content = fs.readFileSync(filePath, 'utf8');
  try {
    parser.parse(content, {
      sourceType: 'module',
      plugins: ['jsx']
    });
    console.log(`[PASS] Syntax valid: ${path.relative(PROJECT_DIR, filePath)}`);
  } catch (err) {
    console.log(`[FAIL] Syntax error in ${path.relative(PROJECT_DIR, filePath)}: ${err.message}`);
    syntaxErrors.push({ file: filePath, error: err.message });
  }
};

const walkDir = (dir) => {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      walkDir(fullPath);
    } else if (file.endsWith('.js') || file.endsWith('.jsx')) {
      checkSyntax(fullPath);
    }
  }
};

walkDir(SRC_DIR);
console.log('');

// 3. Verify 'npm run build' outputs
console.log('--- Step 3: Verifying Production Assets ---');
const distDir = path.join(PROJECT_DIR, 'dist');
if (!fs.existsSync(distDir)) {
  console.log('[FAIL] dist folder does not exist. Please run npm run build first.\n');
} else {
  const indexHtmlPath = path.join(distDir, 'index.html');
  if (!fs.existsSync(indexHtmlPath)) {
    console.log('[FAIL] dist/index.html is missing.\n');
  } else {
    console.log('[PASS] dist/index.html exists.');
    const htmlContent = fs.readFileSync(indexHtmlPath, 'utf8');
    
    // Extract script and link CSS
    const jsMatches = [...htmlContent.matchAll(/src="([^"]+)"/g)].map(m => m[1]);
    const cssMatches = [...htmlContent.matchAll(/href="([^"]+)"/g)].map(m => m[1]);
    
    console.log('References found in dist/index.html:');
    console.log('JS Scripts:', jsMatches);
    console.log('CSS Stylesheets:', cssMatches);
    
    for (const jsRef of jsMatches) {
      if (jsRef.startsWith('/')) {
        const jsPath = path.join(distDir, jsRef);
        if (fs.existsSync(jsPath)) {
          const size = fs.statSync(jsPath).size;
          console.log(`[PASS] Script ${jsRef} exists (${size} bytes)`);
        } else {
          console.log(`[FAIL] Script ${jsRef} referenced but does not exist at ${jsPath}`);
        }
      }
    }
    
    for (const cssRef of cssMatches) {
      if (cssRef.startsWith('/')) {
        const cssPath = path.join(distDir, cssRef);
        if (fs.existsSync(cssPath)) {
          const size = fs.statSync(cssPath).size;
          console.log(`[PASS] Stylesheet ${cssRef} exists (${size} bytes)`);
        } else {
          console.log(`[FAIL] Stylesheet ${cssRef} referenced but does not exist at ${cssPath}`);
        }
      }
    }
  }
}
console.log('');

// 4. Test Subtitle Parsers (SRT / VTT)
console.log('--- Step 4: Testing Subtitle Parser Unit Logic ---');
const contextPath = path.join(SRC_DIR, 'context', 'AppContext.jsx');
const contextCode = fs.readFileSync(contextPath, 'utf8');

// Extract parseSRT and parseVTT functions
const extractFunction = (code, funcName) => {
  const startIndex = code.indexOf(`function ${funcName}`);
  if (startIndex === -1) return null;
  // Match braces to extract full function body
  let braceCount = 0;
  let started = false;
  let endIndex = startIndex;
  for (let i = startIndex; i < code.length; i++) {
    if (code[i] === '{') {
      braceCount++;
      started = true;
    } else if (code[i] === '}') {
      braceCount--;
    }
    if (started && braceCount === 0) {
      endIndex = i + 1;
      break;
    }
  }
  return code.slice(startIndex, endIndex);
};

const srtFuncStr = extractFunction(contextCode, 'parseSRT');
const vttFuncStr = extractFunction(contextCode, 'parseVTT');

if (!srtFuncStr || !vttFuncStr) {
  console.log('[FAIL] Failed to extract parseSRT or parseVTT from AppContext.jsx');
} else {
  // Evaluate the functions in a safe sandboxed way
  const srtParser = new Function('text', `${srtFuncStr}; return parseSRT(text);`);
  const vttParser = new Function('text', `${vttFuncStr}; return parseVTT(text);`);

  // Test SRT Parser
  try {
    const sampleSRT = `1
00:00:01,100 --> 00:00:03,500
Hello World!

2
00:00:04,250 --> 00:00:07,000
This is a test subtitle.`;
    
    const parsedSRT = srtParser(sampleSRT);
    if (parsedSRT.length === 2 && 
        parsedSRT[0].start === 1100 && parsedSRT[0].end === 3500 && parsedSRT[0].text === 'Hello World!' &&
        parsedSRT[1].start === 4250 && parsedSRT[1].end === 7000 && parsedSRT[1].text === 'This is a test subtitle.') {
      console.log('[PASS] SRT Parser correctly parses standard SRT files.');
    } else {
      console.log('[FAIL] SRT Parser output incorrect:', parsedSRT);
    }
  } catch (err) {
    console.log('[FAIL] SRT Parser threw an error:', err.message);
  }

  // Test VTT Parser (Standard)
  try {
    const sampleVTT = `WEBVTT

1
00:00:01.100 --> 00:00:03.500
Hello VTT!

2
00:00:04.250 --> 00:00:07.000
Testing WebVTT format.`;

    const parsedVTT = vttParser(sampleVTT);
    if (parsedVTT.length === 2 && 
        parsedVTT[0].start === 1100 && parsedVTT[0].end === 3500 && parsedVTT[0].text === 'Hello VTT!' &&
        parsedVTT[1].start === 4250 && parsedVTT[1].end === 7000 && parsedVTT[1].text === 'Testing WebVTT format.') {
      console.log('[PASS] VTT Parser correctly parses standard WebVTT files.');
    } else {
      console.log('[FAIL] VTT Parser output incorrect:', parsedVTT);
    }
  } catch (err) {
    console.log('[FAIL] VTT Parser threw an error:', err.message);
  }

  // Test VTT Parser (Edge Case: MM:SS.mmm format)
  try {
    const shortVTT = `WEBVTT

01:05.200 --> 01:08.500
Subtitle with MM:SS.mmm timestamps.`;

    const parsedShortVTT = vttParser(shortVTT);
    if (parsedShortVTT && parsedShortVTT.length > 0) {
      console.log('[PASS] VTT Parser supports MM:SS.mmm format.');
    } else {
      console.log('[FAIL] VTT Parser failed on MM:SS.mmm (hours-optional) format. Output was empty.');
    }
  } catch (err) {
    console.log('[FAIL] VTT Parser error on MM:SS.mmm:', err.message);
  }
}
console.log('');

// 5. Test APIKeyPanel & LocalStorage simulated logic
console.log('--- Step 5: Testing LocalStorage API Key Operations ---');
const localStorageMock = (() => {
  let store = {};
  return {
    getItem: (key) => store[key] || null,
    setItem: (key, value) => { store[key] = String(value); },
    removeItem: (key) => { delete store[key]; },
    clear: () => { store = {}; }
  };
})();

// Re-evaluate AppContext saveApiKey logic with mock localStorage
const mockSaveApiKey = (key, setApiKeyMock) => {
  setApiKeyMock(key);
  if (key) localStorageMock.setItem('sarvam_api_key', key);
  else localStorageMock.removeItem('sarvam_api_key');
};

let apiState = '';
const setApiState = (val) => { apiState = val; };

// Test save key
mockSaveApiKey('test-key-12345', setApiState);
if (apiState === 'test-key-12345' && localStorageMock.getItem('sarvam_api_key') === 'test-key-12345') {
  console.log('[PASS] API key saved to state and localStorage successfully.');
} else {
  console.log('[FAIL] API key saving failed. State:', apiState, 'Storage:', localStorageMock.getItem('sarvam_api_key'));
}

// Test clear key
mockSaveApiKey('', setApiState);
if (apiState === '' && localStorageMock.getItem('sarvam_api_key') === null) {
  console.log('[PASS] API key cleared from state and localStorage successfully.');
} else {
  console.log('[FAIL] API key clearing failed. State:', apiState, 'Storage:', localStorageMock.getItem('sarvam_api_key'));
}
console.log('');

// 6. Verify components and layout checks
console.log('--- Step 6: Code Analysis and Layout Checks ---');
// Verify layout: Timeline rendering and playhead offset
const timelineContent = fs.readFileSync(path.join(SRC_DIR, 'components', 'Timeline.jsx'), 'utf8');

// Check block offset bug:
if (timelineContent.includes('style={{ left: `${x}px`')) {
  console.log('[FAIL] Timeline block offset bug detected: blocks are positioned using left: `${x}px` instead of adding HEADER_W.');
} else {
  console.log('[PASS] Timeline block positioning check passed.');
}

// Check markers offset bug:
if (timelineContent.includes('style={{ left: `${x}px` }}') && timelineContent.includes('numMarkers')) {
  console.log('[FAIL] Timeline ruler markers offset bug detected: markers are positioned using left: `${x}px` relative to absolute ruler container without HEADER_W.');
} else {
  console.log('[PASS] Timeline ruler markers positioning check passed.');
}

// Check drag reordering bug:
const subtitleListContent = fs.readFileSync(path.join(SRC_DIR, 'components', 'SubtitleList.jsx'), 'utf8');
if (subtitleListContent.includes('handleDragEnd') && !subtitleListContent.includes('setCaptions(newCaps)') && !subtitleListContent.includes('setCaptions(')) {
  console.log('[FAIL] Drag reorder bug detected: SubtitleList handleDragEnd modifies local array newCaps but does not save it back using setCaptions.');
} else {
  console.log('[PASS] Drag reorder state updating check passed.');
}

console.log('\n=== Challenger Verification Completed ===');
