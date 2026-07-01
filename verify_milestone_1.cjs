const fs = require('fs');
const path = require('path');
const esbuild = require('esbuild');
const { execSync } = require('child_process');

console.log('=== STARTING MILESTONE 1 VERIFICATION ===\n');

// 1. Verify existence and syntax of all files
const REQUIRED_FILES = [
  'package.json',
  'tailwind.config.js',
  'postcss.config.js',
  'vite.config.js',
  'index.html',
  'src/main.jsx',
  'src/App.jsx',
  'src/index.css',
  'src/context/AppContext.jsx',
  'src/components/APIKeyPanel.jsx',
  'src/components/ExportPanel.jsx',
  'src/components/Navbar.jsx',
  'src/components/StyleSelector.jsx',
  'src/components/SubtitleList.jsx',
  'src/components/Timeline.jsx',
  'src/components/VideoPlayer.jsx',
];

let fileErrors = 0;
console.log('--- Checking File Existence & Syntax ---');
REQUIRED_FILES.forEach(file => {
  const filePath = path.resolve(__dirname, file);
  if (!fs.existsSync(filePath)) {
    console.error(`[FAIL] File does not exist: ${file}`);
    fileErrors++;
    return;
  }

  // Syntax check for JS/JSX
  if (file.endsWith('.js') || file.endsWith('.jsx')) {
    try {
      const code = fs.readFileSync(filePath, 'utf8');
      esbuild.transformSync(code, {
        loader: file.endsWith('.jsx') ? 'jsx' : 'js',
        jsx: 'automatic',
      });
      console.log(`[PASS] Syntax valid: ${file}`);
    } catch (err) {
      console.error(`[FAIL] Syntax error in ${file}:`, err.message);
      fileErrors++;
    }
  } else if (file.endsWith('.css')) {
    // Basic CSS check (not empty, parses cleanly)
    const code = fs.readFileSync(filePath, 'utf8');
    if (code.trim().length === 0) {
      console.error(`[FAIL] CSS file is empty: ${file}`);
      fileErrors++;
    } else {
      console.log(`[PASS] CSS valid: ${file}`);
    }
  } else if (file.endsWith('.html')) {
    const code = fs.readFileSync(filePath, 'utf8');
    if (!code.includes('<div id="root">') || !code.includes('src="/src/main.jsx"')) {
      console.error(`[FAIL] index.html missing root div or entry script`);
      fileErrors++;
    } else {
      console.log(`[PASS] HTML valid: ${file}`);
    }
  } else {
    console.log(`[PASS] Exists: ${file}`);
  }
});

// 2. Build assets check
console.log('\n--- Checking Build Output Assets ---');
const distPath = path.resolve(__dirname, 'dist');
if (!fs.existsSync(distPath)) {
  console.error('[FAIL] dist folder does not exist. Please run npm run build first.');
  process.exit(1);
}

const distHtmlPath = path.join(distPath, 'index.html');
if (!fs.existsSync(distHtmlPath)) {
  console.error('[FAIL] dist/index.html does not exist.');
  process.exit(1);
}

const htmlContent = fs.readFileSync(distHtmlPath, 'utf8');
const assetsDir = path.join(distPath, 'assets');
if (!fs.existsSync(assetsDir)) {
  console.error('[FAIL] dist/assets folder does not exist.');
  process.exit(1);
}

const assets = fs.readdirSync(assetsDir);
const jsFiles = assets.filter(f => f.endsWith('.js'));
const cssFiles = assets.filter(f => f.endsWith('.css'));

console.log(`Found ${jsFiles.length} JS asset(s) and ${cssFiles.length} CSS asset(s) in dist/assets:`);
jsFiles.forEach(f => console.log(`  - JS: ${f}`));
cssFiles.forEach(f => console.log(`  - CSS: ${f}`));

if (jsFiles.length === 0) {
  console.error('[FAIL] No JS assets found in dist/assets');
  process.exit(1);
}
if (cssFiles.length === 0) {
  console.error('[FAIL] No CSS assets found in dist/assets');
  process.exit(1);
}

// Check that dist/index.html correctly references them
let assetRefsValid = true;
jsFiles.forEach(f => {
  if (!htmlContent.includes(f)) {
    console.error(`[FAIL] dist/index.html does not reference ${f}`);
    assetRefsValid = false;
  }
});
cssFiles.forEach(f => {
  if (!htmlContent.includes(f)) {
    console.error(`[FAIL] dist/index.html does not reference ${f}`);
    assetRefsValid = false;
  }
});
if (assetRefsValid) {
  console.log('[PASS] dist/index.html correctly references all production assets.');
}

// 3. Dynamic Rendering Tests using test_runner.jsx bundle
console.log('\n--- Creating Dynamic Tests ---');
const testRunnerCode = `
import React from 'react';
import ReactDOMServer from 'react-dom/server';
import App from './src/App.jsx';
import APIKeyPanel from './src/components/APIKeyPanel.jsx';
import { AppProvider, useApp } from './src/context/AppContext.jsx';

// Setup Mock globals
const mockLocalStorage = {
  store: {},
  getItem(key) { return this.store[key] || null; },
  setItem(key, val) { this.store[key] = String(val); },
  removeItem(key) { delete this.store[key]; },
  clear() { this.store = {}; }
};

global.localStorage = mockLocalStorage;
global.window = {
  localStorage: mockLocalStorage,
  addEventListener() {},
  removeEventListener() {},
};
global.document = {
  addEventListener() {},
  removeEventListener() {},
};
global.URL = {
  createObjectURL() { return 'blob:http://localhost/mock-url'; },
  revokeObjectURL() {}
};

function runTests() {
  console.log('\\n[TEST SUITE] Starting React rendering tests...');

  // Test 1: Render full App layout
  try {
    const html = ReactDOMServer.renderToString(<App />);
    console.log('[PASS] Full App renders successfully without errors.');
    
    // Check main layout sections in rendered HTML
    const checks = [
      { name: 'Navbar logo', keyword: 'CaptionAI' },
      { name: 'Beta badge', keyword: 'Beta' },
      { name: 'API Key section title', keyword: 'Setup Sarvam AI API Key' },
      { name: 'Video dropzone text', keyword: 'Drop video / audio here' },
      { name: 'Export panel title', keyword: 'Export &amp; Import' },
      { name: 'Timeline ruler', keyword: 'Timeline' }
    ];

    checks.forEach(c => {
      if (html.includes(c.keyword)) {
        console.log(\`  - Verified: \${c.name}\`);
      } else {
        throw new Error(\`Missing layout element: \${c.name} (keyword: \${c.keyword})\`);
      }
    });
  } catch (err) {
    console.error('[FAIL] Test 1 (Full App Render):', err.message);
    process.exit(1);
  }

  // Test 2: APIKeyPanel - Empty state
  try {
    localStorage.clear();
    const html = ReactDOMServer.renderToString(
      <AppProvider>
        <APIKeyPanel />
      </AppProvider>
    );
    if (!html.includes('Setup Sarvam AI API Key') || html.includes('Sarvam AI API Key Configured')) {
      throw new Error('APIKeyPanel did not render Setup state correctly when local storage is empty.');
    }
    console.log('[PASS] APIKeyPanel renders Setup state when API key is empty.');
  } catch (err) {
    console.error('[FAIL] Test 2 (APIKeyPanel Empty):', err.message);
    process.exit(1);
  }

  // Test 3: APIKeyPanel - Configured state
  try {
    localStorage.setItem('sarvam_api_key', 'test_sec_key_12345');
    const html = ReactDOMServer.renderToString(
      <AppProvider>
        <APIKeyPanel />
      </AppProvider>
    );
    if (!html.includes('Sarvam AI API Key Configured') || html.includes('Setup Sarvam AI API Key')) {
      throw new Error('APIKeyPanel did not render Configured state when local storage contains a key.');
    }
    console.log('[PASS] APIKeyPanel renders Configured state when API key is present.');
  } catch (err) {
    console.error('[FAIL] Test 3 (APIKeyPanel Configured):', err.message);
    process.exit(1);
  }

  // Test 4: Save API Key and Clear API Key operations
  try {
    localStorage.clear();
    let savedKeyVal = '';
    
    // Component to test hook callbacks
    function TestHookComponent() {
      const { apiKey, saveApiKey } = useApp();
      
      // Save key
      saveApiKey('new_saved_key_abc');
      const hasSaved = localStorage.getItem('sarvam_api_key') === 'new_saved_key_abc';
      
      // Clear key
      saveApiKey('');
      const hasCleared = localStorage.getItem('sarvam_api_key') === null;
      
      if (hasSaved && hasCleared) {
        savedKeyVal = 'OK';
      } else {
        savedKeyVal = 'Failed: saved=' + hasSaved + ', cleared=' + hasCleared;
      }
      
      return <div>Hook OK</div>;
    }

    ReactDOMServer.renderToString(
      <AppProvider>
        <TestHookComponent />
      </AppProvider>
    );

    if (savedKeyVal !== 'OK') {
      throw new Error('API Key operations test hook failed: ' + savedKeyVal);
    }
    console.log('[PASS] API Key save and clear local storage operations validated.');
  } catch (err) {
    console.error('[FAIL] Test 4 (API Key Hooks):', err.message);
    process.exit(1);
  }

  console.log('[SUCCESS] All React rendering tests passed successfully.\\n');
}

runTests();
`;

const tempRunnerPath = path.resolve(__dirname, 'test_runner.jsx');
const tempBundlePath = path.resolve(__dirname, 'test_runner.bundle.cjs');

try {
  fs.writeFileSync(tempRunnerPath, testRunnerCode, 'utf8');

  // Bundle the test runner
  esbuild.buildSync({
    entryPoints: [tempRunnerPath],
    outfile: tempBundlePath,
    bundle: true,
    platform: 'node',
    format: 'cjs',
    external: ['react', 'react-dom'], // Use local react from node_modules
  });

  // Run the bundle
  execSync(`node "${tempBundlePath}"`, { stdio: 'inherit' });
} catch (err) {
  console.error('[FAIL] Error compiling or executing tests:', err.message);
  fileErrors++;
} finally {
  // Clean up
  try {
    if (fs.existsSync(tempRunnerPath)) fs.unlinkSync(tempRunnerPath);
    if (fs.existsSync(tempBundlePath)) fs.unlinkSync(tempBundlePath);
  } catch (e) {
    // Ignore cleanup errors
  }
}

if (fileErrors > 0) {
  console.log(`=== VERIFICATION FAILED WITH ${fileErrors} ERRORS ===`);
  process.exit(1);
} else {
  console.log('=== VERIFICATION COMPLETED SUCCESSFULLY ===');
}
