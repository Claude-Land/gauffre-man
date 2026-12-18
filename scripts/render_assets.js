// Renders the raw high-quality PNGs from the single 3D model.
// Usage: node scripts/render_assets.js concept,expressions,poses,anims,glb
// Env: ANIM_FILTER=idle,walk  SKIP_EXISTING=1
const path = require('path');
const fs = require('fs');
const { launch, openRenderPage } = require('./browser');

const ROOT = path.resolve(__dirname, '..');
const RAW = path.join(ROOT, 'out', 'raw');

const SHOT_BY_POSE = {
  neutral: 'pose',
  running: 'pose',
  jumping: 'pose',
  dancing: 'pose',
  thumbs_up: 'pose',
  sleeping: 'poseSleep',
  presenting: 'posePresent',
  eating: 'pose',
};

const groups = (process.argv[2] || 'concept,expressions,poses,anims').split(',');
const skipExisting = process.env.SKIP_EXISTING === '1';

function writeFileMaybe(file, buf) {
  if (skipExisting && fs.existsSync(file)) return false;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, buf);
  return true;
}

async function snap(page, file) {
  if (skipExisting && fs.existsSync(file)) return false;
  const dataUrl = await page.evaluate(() => window.CROQ.stage.snap());
  return writeFileMaybe(file, Buffer.from(dataUrl.split(',')[1], 'base64'));
}

(async () => {
  fs.mkdirSync(RAW, { recursive: true });
  const browser = await launch();
  const page = await openRenderPage(browser);
  page._logs.length = 0;

  if (groups.includes('concept')) {
    await page.evaluate(() => {
      const C = window.CROQ;
      C.stage.resize(1600, 1600, 1);
      C.stage.S.applyHero();
      C.stage.setShot(C.SHOTS.hero);
    });
    await snap(page, path.join(RAW, 'concept', 'main_character.png'));
    console.log('rendered main_character 1600');

    await page.evaluate(() => window.CROQ.stage.resize(1200, 1200, 1));
    for (const [shot, file] of [
      ['front', 'front_view'],
      ['side', 'side_view'],
      ['back', 'back_view'],
    ]) {
      await page.evaluate(
        ({ s }) => {
          const C = window.CROQ;
          C.stage.S.applyPose('neutral');
          C.stage.setShot(C.SHOTS[s]);
        },
        { s: shot }
      );
      await snap(page, path.join(RAW, 'concept', `${file}.png`));
      console.log('rendered', file, 1200);
    }
  }

  if (groups.includes('expressions')) {
    await page.evaluate(() => window.CROQ.stage.resize(1024, 1024, 1));
    const names = await page.evaluate(() => window.CROQ.EXPRESSIONS_META.map((e) => e.id));
    for (const n of names) {
      await page.evaluate((name) => {
        const C = window.CROQ;
        C.stage.S.applyExpressionAsset(name);
        C.stage.setShot(C.SHOTS.portrait);
      }, n);
      const did = await snap(page, path.join(RAW, 'expressions', `${n}.png`));
      console.log('rendered expression', n, did ? '' : '(kept)');
    }
  }

  if (groups.includes('poses')) {
    await page.evaluate(() => window.CROQ.stage.resize(1024, 1024, 1));
    const allPoses = await page.evaluate(() => window.CROQ.POSES_META.map((p) => p.id));
    const onlyPoses = (process.env.POSE_FILTER || '').split(',').filter(Boolean);
    const names = onlyPoses.length ? allPoses.filter((p) => onlyPoses.includes(p)) : allPoses;
    for (const n of names) {
      await page.evaluate(
        ({ name, shot }) => {
          const C = window.CROQ;
          C.stage.S.applyPose(name);
          C.stage.setShot(C.SHOTS[shot]);
        },
        { name: n, shot: SHOT_BY_POSE[n] || 'pose' }
      );
      const did = await snap(page, path.join(RAW, 'poses', `${n}.png`));
      console.log('rendered pose', n, did ? '' : '(kept)');
    }
  }

  if (groups.includes('anims')) {
    await page.evaluate(() => window.CROQ.stage.resize(512, 512, 1));
    const all = await page.evaluate(() => window.CROQ.ANIMATIONS_META);
    const only = (process.env.ANIM_FILTER || '').split(',').filter(Boolean);
    const anims = only.length ? all.filter((a) => only.includes(a.id)) : all;
    const t0 = Date.now();
    for (const a of anims) {
      for (let i = 0; i < a.frames; i++) {
        const file = path.join(RAW, 'animations', a.id, `frame_${String(i).padStart(2, '0')}.png`);
        if (skipExisting && fs.existsSync(file)) continue;
        await page.evaluate(
          ({ id, t }) => {
            const C = window.CROQ;
            C.stage.S.applyAnimation(id, t);
            C.stage.animShot(id);
          },
          { id: a.id, t: i / a.frames }
        );
        await snap(page, file);
      }
      console.log('rendered anim', a.id, a.frames, 'frames', ((Date.now() - t0) / 1000).toFixed(0) + 's');
    }
  }

  if (groups.includes('glb')) {
    await page.evaluate(() => window.CROQ.stage.resize(512, 512, 1));
    const t0 = Date.now();
    const res = await page.evaluate(() => window.CROQ.exportGLB());
    const out = path.join(ROOT, 'mascot', 'exports', '3d', 'gaufre_monsieur.glb');
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, Buffer.from(res.base64, 'base64'));
    console.log('GLB written:', out, (res.bytes / 1024 / 1024).toFixed(2), 'MB in', ((Date.now() - t0) / 1000).toFixed(1) + 's');
    console.log(JSON.stringify(res.clips));
  }

  const errs = page._logs.filter((l) => l.includes('error') || l.includes('pageerror'));
  if (errs.length) console.log('PAGE ERRORS:\n' + errs.slice(0, 15).join('\n'));
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
