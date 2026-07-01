const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  page.on('console', msg => {
    console.log(`[BROWSER CONSOLE] ${msg.text()}`);
  });

  await page.goto('http://localhost:5173');
  await page.waitForTimeout(1000);

  console.log('--- Locating block ---');
  const block = page.locator('.cursor-grab').first();
  const boundingBox = await block.boundingBox();
  console.log('Bounding box:', boundingBox);

  if (!boundingBox) {
    console.log('Block not found or has no bounding box');
    await browser.close();
    return;
  }

  console.log('--- Simulating drag ---');
  await page.mouse.move(boundingBox.x + boundingBox.width / 2, boundingBox.y + boundingBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(boundingBox.x + boundingBox.width / 2 + 50, boundingBox.y + boundingBox.height / 2, { steps: 5 });
  await page.mouse.up();

  await page.waitForTimeout(500);

  // Read dragLog from localStorage
  const dragLog = await page.evaluate(() => localStorage.getItem('dragLog'));
  console.log('Drag Log from localStorage:', dragLog);

  await browser.close();
})();
