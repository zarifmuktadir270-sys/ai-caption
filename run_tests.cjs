const esbuild = require('esbuild');
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const testPath = path.resolve(__dirname, 'src/context/AppContext.test.js');
const bundlePath = path.resolve(__dirname, 'src/context/AppContext.test.bundle.cjs');

try {
  console.log('Bundling unit tests...');
  esbuild.buildSync({
    entryPoints: [testPath],
    outfile: bundlePath,
    bundle: true,
    platform: 'node',
    format: 'cjs',
    external: ['react', 'react-dom'],
  });

  console.log('Running unit tests bundle...');
  execSync(`node "${bundlePath}"`, { stdio: 'inherit' });
} catch (err) {
  console.error('Test execution failed:', err.message);
  process.exit(1);
} finally {
  if (fs.existsSync(bundlePath)) {
    fs.unlinkSync(bundlePath);
  }
}
