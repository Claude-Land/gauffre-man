const { launch } = require('./browser');
(async () => {
  const browser = await launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
  page.setDefaultTimeout(60000);
  const logs = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') logs.push(`[${m.type()}] ${m.text().slice(0, 200)}`); });
  page.on('pageerror', (e) => logs.push('[pageerror] ' + e.message));
  page.on('crash', () => logs.push('[crash]'));
  await page.goto('http://127.0.0.1:8123/exports/web/index.html', { waitUntil: 'load', timeout: 60000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'out/preview/viewer_top.png' });
  const basics = await page.evaluate(() => ({
    tiles: document.querySelectorAll('.tile').length,
    svgCards: document.querySelectorAll('.svg-card').length,
    fonts: document.fonts.status,
    animInfo: document.querySelector('#anim-info').innerText.replace(/\n+/g, ' | ').slice(0, 90),
  }));
  console.log('basics', JSON.stringify(basics));

  await page.locator('#expressions').scrollIntoViewIfNeeded();
  await page.waitForTimeout(700);
  await page.screenshot({ path: 'out/preview/viewer_expressions.png' });
  await page.locator('.tile[data-id="in_love"]').click();
  await page.waitForTimeout(500);
  const lb = await page.evaluate(() => ({ hidden: document.querySelector('#lightbox').hidden, title: document.querySelector('#lb-title').textContent, img: document.querySelector('#lb-img').naturalWidth, dl: document.querySelectorAll('#lb-dl a').length }));
  console.log('lightbox', JSON.stringify(lb));
  await page.screenshot({ path: 'out/preview/viewer_lightbox.png' });
  await page.keyboard.press('Escape');

  await page.locator('#poses').scrollIntoViewIfNeeded();
  await page.waitForTimeout(600);
  await page.screenshot({ path: 'out/preview/viewer_poses.png' });

  await page.locator('#animations').scrollIntoViewIfNeeded();
  await page.locator('.anim-btn[data-id="dance"]').click();
  await page.waitForTimeout(1000);
  await page.screenshot({ path: 'out/preview/viewer_animations.png' });
  console.log('anim', await page.evaluate(() => ({ info: document.querySelector('#anim-info').innerText.replace(/\n+/g, ' | ').slice(0, 100), frame: document.querySelector('#anim-frame').textContent })));

  await page.locator('#viewer3d').scrollIntoViewIfNeeded();
  try {
    await page.waitForFunction(() => window.__CROQ3D && window.__CROQ3D.ready, null, { timeout: 150000 });
  } catch (e) {
    console.log('3D WAIT FAILED', await page.evaluate(() => ({ status: document.querySelector('#three-status').textContent, state: window.__CROQ3D })));
  }
  console.log('3D', JSON.stringify(await page.evaluate(() => ({ ready: window.__CROQ3D && window.__CROQ3D.ready, clips: window.__CROQ3D && window.__CROQ3D.clips }))));
  await page.waitForTimeout(1800);
  await page.locator('#three-play').click(); // pause for a clean screenshot on software WebGL
  await page.waitForTimeout(400);
  const wrap = await page.locator('#three-wrap').boundingBox();
  await page.screenshot({ path: 'out/preview/viewer_3d_paused.png', clip: wrap });
  await page.locator('.clip-btn[data-id="celebrate"]').click();
  await page.waitForTimeout(700);
  await page.screenshot({ path: 'out/preview/viewer_3d_celebrate.png', clip: wrap });
  await page.locator('.clip-btn[data-id="dance"]').click();
  await page.waitForTimeout(700);
  await page.screenshot({ path: 'out/preview/viewer_3d_dance.png', clip: wrap });
  await page.locator('#viewer3d').screenshot({ path: 'out/preview/viewer_3d_section.png' });
  console.log('errors', JSON.stringify(logs.slice(0, 15)));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
