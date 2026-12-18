// Shared Playwright launcher for the locally extracted Chromium headless shell.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

function findExecutable() {
  const dir = path.join(process.env.HOME, '.cache', 'ms-playwright');
  const entries = fs.readdirSync(dir).filter((x) => x.startsWith('chromium_headless_shell'));
  if (!entries.length) throw new Error('No Playwright headless shell found');
  entries.sort();
  return path.join(dir, entries[entries.length - 1], 'chrome-linux', 'headless_shell');
}

function libPath() {
  const root = path.resolve(__dirname, '..', '.apt', 'sysroot');
  return [
    path.join(root, 'usr', 'lib', 'x86_64-linux-gnu'),
    path.join(root, 'lib', 'x86_64-linux-gnu'),
    process.env.LD_LIBRARY_PATH || '',
  ].filter(Boolean).join(':');
}

async function launch() {
  process.env.LD_LIBRARY_PATH = libPath();
  return chromium.launch({
    executablePath: findExecutable(),
    args: [
      '--no-sandbox',
      '--disable-dev-shm-usage',
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist',
      '--force-color-profile=srgb',
      '--hide-scrollbars',
      '--font-render-hinting=none',
    ],
  });
}

async function openRenderPage(browser, viewport = { width: 1024, height: 1024 }) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
  const logs = [];
  page.on('console', (m) => logs.push(`[${m.type()}] ${m.text()}`));
  page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
  const url = 'file://' + path.resolve(__dirname, '..', 'src', 'render-page.html');
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 180000 });
  try {
    await page.waitForFunction(() => window.CROQ && window.CROQ.ready, null, { timeout: 180000 });
  } catch (e) {
    console.error('Page logs before failure:\n' + logs.join('\n'));
    throw e;
  }
  page._logs = logs;
  return page;
}

async function snap(page, savePath) {
  const dataUrl = await page.evaluate(() => window.CROQ.stage.snap());
  const b64 = dataUrl.split(',')[1];
  fs.mkdirSync(path.dirname(savePath), { recursive: true });
  fs.writeFileSync(savePath, Buffer.from(b64, 'base64'));
}

module.exports = { launch, openRenderPage, snap };
