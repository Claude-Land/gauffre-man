const { launch } = require('./browser');
(async () => {
  const browser = await launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
  page.setDefaultTimeout(60000);
  const logs = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') logs.push(`[${m.type()}] ${m.text().slice(0, 200)}`); });
  page.on('pageerror', (e) => logs.push('[pageerror] ' + e.message));
  await page.goto('http://127.0.0.1:8123/exports/web/index.html', { waitUntil: 'load', timeout: 60000 });
  await page.locator('#viewer3d').scrollIntoViewIfNeeded();
  await page.waitForFunction(() => window.__CROQ3D && window.__CROQ3D.ready, null, { timeout: 150000 });
  await page.waitForFunction(() => document.fonts.status === 'loaded', null, { timeout: 20000 }).catch(() => {});
  const wrap = await page.locator('#three-wrap').boundingBox();
  // let idle play, then pause and capture
  await page.waitForTimeout(1200);
  await page.locator('#three-play').click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'out/preview/v3_idle.png', clip: wrap });
  // play, switch to dance, let it run, pause, capture
  await page.locator('#three-play').click();
  await page.locator('.clip-btn[data-id="dance"]').click();
  await page.waitForTimeout(700);
  await page.locator('#three-play').click();
  await page.waitForTimeout(350);
  await page.screenshot({ path: 'out/preview/v3_dance.png', clip: wrap });
  await page.locator('#three-play').click();
  await page.locator('.clip-btn[data-id="celebrate"]').click();
  await page.waitForTimeout(850);
  await page.locator('#three-play').click();
  await page.waitForTimeout(350);
  await page.screenshot({ path: 'out/preview/v3_celebrate.png', clip: wrap });
  await page.locator('#three-play').click();
  await page.locator('.clip-btn[data-id="jump"]').click();
  await page.waitForTimeout(520);
  await page.locator('#three-play').click();
  await page.waitForTimeout(350);
  await page.screenshot({ path: 'out/preview/v3_jump.png', clip: wrap });
  // drag to orbit while paused (should re-render)
  const cx = wrap.x + wrap.width * 0.5, cy = wrap.y + wrap.height * 0.55;
  await page.mouse.move(cx, cy); await page.mouse.down(); await page.mouse.move(cx + 160, cy - 30, { steps: 10 }); await page.mouse.up();
  await page.waitForTimeout(600);
  await page.screenshot({ path: 'out/preview/v3_orbit.png', clip: wrap });
  await page.locator('#viewer3d').screenshot({ path: 'out/preview/v3_section.png' });
  console.log('errors', JSON.stringify(logs.slice(0, 10)));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
