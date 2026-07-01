const fs = require('fs');
const path = require('path');

async function testSarvam() {
  try {
    const code = fs.readFileSync('c:\\Users\\USER\\Downloads\\ai caption\\index.html', 'utf8');
    const match = code.match(/localStorage\.getItem\('sarvamApiKey'\) || '([^']+)'/);
    let apiKey = match ? match[1] : null;
    
    if (!apiKey || apiKey.length < 10) {
      // Look for the actual key in localStorage if possible, but Node can't access localStorage.
      // Let's assume the user has set it and we can just read it if it was hardcoded or we'll fake an audio.
      console.log('Cannot find API key in HTML.');
      // Actually let's just grep the html for apiKey
    }
  } catch (e) {
    console.error(e);
  }
}
testSarvam();
