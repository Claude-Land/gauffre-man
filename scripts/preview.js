// Quick visual test: renders key states into out/preview for inspection.
const path = require('path');
const fs = require('fs');
const { launch, openRenderPage, snap } = require('./browser');

const SHOT_BY_POSE = {
  neutral: 'pose',
  hero: 'hero',
  running: 'pose',
  jumping: 'pose',
  dancing: 'pose',
  thumbs_up: 'pose',
  sleeping: 'poseSleep',
  presenting: 'posePresent',
  eating: 'pose',
};

(async () => {
  const outDir = path.resolve(__dirname, '..', 'out', 'preview');
  fs.mkdirSync(outDir, { recursive: true });
  const mode = process.argv[2] || 'basic';
  const modes = mode.split(',');
  const on = (n) => modes.includes(n) || modes.includes('all');
  const browser = await launch();
  const page = await openRenderPage(browser);
  page._logs.length = 0;

  if (on('basic') || on('stills')) {
    const jobs = [
      ['hero', `window.CROQ.stage.S.applyHero(); window.CROQ.stage.setShot(window.CROQ.SHOTS.hero);`],
      ['neutral', `window.CROQ.stage.S.applyExpressionAsset('happy'); window.CROQ.stage.setShot(window.CROQ.SHOTS.pose);`],
      ['front', `window.CROQ.stage.S.applyPose('neutral'); window.CROQ.stage.setShot(window.CROQ.SHOTS.front);`],
      ['side', `window.CROQ.stage.S.applyPose('neutral'); window.CROQ.stage.setShot(window.CROQ.SHOTS.side);`],
      ['back', `window.CROQ.stage.S.applyPose('neutral'); window.CROQ.stage.setShot(window.CROQ.SHOTS.back);`],
    ];
    for (const [name, code] of jobs) {
      await page.evaluate(code);
      await snap(page, path.join(outDir, `${name}.png`));
      console.log('saved', name);
    }
  }

  if (on('expressions') || on('stills')) {
    const names = await page.evaluate(() => window.CROQ.EXPRESSIONS_META.map((e) => e.id));
    for (const name of names) {
      await page.evaluate((n) => {
        window.CROQ.stage.S.applyExpressionAsset(n);
        window.CROQ.stage.setShot(window.CROQ.SHOTS.portrait);
      }, name);
      await snap(page, path.join(outDir, `expr_${name}.png`));
      console.log('saved expr', name);
    }
  }

  if (on('poses') || on('stills')) {
    const names = await page.evaluate(() => window.CROQ.POSES_META.map((p) => p.id));
    for (const name of names) {
      await page.evaluate(
        ({ n, shot }) => {
          window.CROQ.stage.S.applyPose(n);
          window.CROQ.stage.setShot(window.CROQ.SHOTS[shot]);
        },
        { n: name, shot: SHOT_BY_POSE[name] || 'pose' }
      );
      await snap(page, path.join(outDir, `pose_${name}.png`));
      console.log('saved pose', name);
    }
  }

  if (on('anims')) {
    const allAnims = await page.evaluate(() => window.CROQ.ANIMATIONS_META);
    const only = (process.env.ANIM_FILTER || '').split(',').filter(Boolean);
    const anims = only.length ? allAnims.filter((a) => only.includes(a.id)) : allAnims;
    for (const a of anims) {
      for (let i = 0; i < a.frames; i++) {
        await page.evaluate(
          ({ id, t }) => {
            window.CROQ.stage.S.applyAnimation(id, t);
            window.CROQ.stage.setShot(window.CROQ.SHOTS.portrait);
          },
          { id: a.id, t: i / a.frames }
        );
        await snap(page, path.join(outDir, `anim_${a.id}_${String(i).padStart(2, '0')}.png`));
      }
      console.log('saved anim', a.id);
    }
  }

  if (on('animtest') || on('anims')) {
    const allAnims = await page.evaluate(() => window.CROQ.ANIMATIONS_META);
    const only = (process.env.ANIM_FILTER || '').split(',').filter(Boolean);
    const anims = only.length ? allAnims.filter((a) => only.includes(a.id)) : allAnims;
    await page.evaluate(() => window.CROQ.stage.resize(512, 512, 1));
    if (on('animtest')) {
      for (const a of anims) {
        const sampleIdx = [0, 0.18, 0.36, 0.55, 0.74, 0.9].map((f) => Math.round(f * a.frames) % a.frames);
        for (let k = 0; k < sampleIdx.length; k++) {
          await page.evaluate(
            ({ id, t }) => {
              window.CROQ.stage.S.applyAnimation(id, t);
              window.CROQ.stage.animShot(id);
            },
            { id: a.id, t: sampleIdx[k] / a.frames }
          );
          await snap(page, path.join(outDir, `animtest_${a.id}_${k}.png`));
        }
        console.log('animtest', a.id);
      }
    }
  }

  const errs = page._logs.filter((l) => l.includes('error') || l.includes('pageerror'));
  if (errs.length) console.log('LOGS:\n' + errs.slice(0, 20).join('\n'));
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
