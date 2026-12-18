// Static checks for the showroom, the mobile presentation and the asset library.
// No browser or network is needed: these checks guard the build before a push.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const ROOT = path.resolve(__dirname, '..');
const P = (...parts) => path.join(ROOT, ...parts);
const read = (p) => fs.readFileSync(p, 'utf8');
const exists = (p) => fs.existsSync(p);
let checks = 0;
function ok(cond, message) {
  checks++;
  assert.ok(cond, message);
}

// 1) Required deliverables
const required = [
  'package.json',
  'presentation/public/index.html',
  'presentation/public/style.css',
  'presentation/public/app.js',
  'presentation/public/assets/concept/main_character_1024.webp',
  'presentation/public/assets/concept/front_view_640.webp',
  'presentation/public/fonts/fredoka-latin-600-normal.woff2',
  'presentation/public/fonts/fredoka-latin-700-normal.woff2',
  'presentation/public/fonts/nunito-latin-600-normal.woff2',
  'presentation/public/fonts/nunito-latin-700-normal.woff2',
  'mascot/exports/web/index.html',
  'mascot/exports/web/viewer.css',
  'mascot/exports/web/viewer.js',
  'mascot/exports/manifest.json',
  'mascot/exports/3d/gaufre_monsieur.glb',
  'mascot/README.md',
  'mascot/concept/analysis.md',
  'mascot/concept/character_sheet.png',
];
for (const p of required) ok(exists(P(p)), `missing required file: ${p}`);

// 2) HTML local references resolve to real files
function checkHtmlRefs(htmlPath) {
  const html = read(htmlPath);
  const dir = path.dirname(htmlPath);
  const refs = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map((m) => m[1]);
  let count = 0;
  for (const ref of refs) {
    if (!ref || ref.startsWith('#') || /^(https?:|mailto:|data:|tel:)/.test(ref)) continue;
    const clean = ref.split('#')[0].split('?')[0];
    if (!clean || clean.endsWith('/')) continue;
    const target = path.resolve(dir, decodeURIComponent(clean));
    ok(exists(target), `${path.relative(ROOT, htmlPath)}: broken reference ${ref}`);
    count++;
  }
  return count;
}
const presentationRefs = checkHtmlRefs(P('presentation/public/index.html'));
const viewerRefs = checkHtmlRefs(P('mascot/exports/web/index.html'));
ok(presentationRefs >= 25, `presentation should reference its assets (${presentationRefs})`);
ok(viewerRefs >= 15, `viewer should reference its assets (${viewerRefs})`);

// 3) CSS url() references resolve
function checkCssRefs(cssPath) {
  const css = read(cssPath);
  const dir = path.dirname(cssPath);
  for (const m of css.matchAll(/url\((['"]?)([^'")]+)\1\)/g)) {
    const ref = m[2];
    if (/^(https?:|data:)/.test(ref)) continue;
    const target = path.resolve(dir, ref.split('#')[0].split('?')[0]);
    ok(exists(target), `${path.relative(ROOT, cssPath)}: broken url(${ref})`);
  }
}
checkCssRefs(P('presentation/public/style.css'));
checkCssRefs(P('mascot/exports/web/viewer.css'));

// 4) JavaScript syntax
for (const p of ['presentation/public/app.js', 'mascot/exports/web/viewer.js', 'scripts/build.js', 'scripts/test.js']) {
  const code = read(P(p));
  new vm.Script(code, { filename: p });
  ok(code.length > 100, `${p} looks empty`);
}

// 5) Mobile presentation structure
const presHtml = read(P('presentation/public/index.html'));
const presCss = read(P('presentation/public/style.css'));
const presJs = read(P('presentation/public/app.js'));
ok((presHtml.match(/<section class="slide/g) || []).length === 7, 'presentation must keep 7 slides');
ok((presHtml.match(/class="tile reveal"/g) || []).length === 17, 'presentation must keep 9 expressions + 8 poses');
ok((presHtml.match(/assets\/expressions\//g) || []).length === 10, 'presentation must show 9 expressions + final art');
ok((presHtml.match(/assets\/poses\//g) || []).length === 8, 'presentation must show 8 poses');
for (const id of ['deck', 'progress', 'animCanvas', 'animName', 'animMeta', 'animDesc', 'chips', 'btnPrev', 'btnNext', 'btnPlay', 'btnReplay', 'cur', 'total']) {
  ok(presHtml.includes(`id="${id}"`), `presentation missing #${id}`);
}
ok((presJs.match(/\{ id: '/g) || []).length >= 9, 'presentation must keep the 9 animation definitions');
ok(presCss.includes('#FFF6E9') && presCss.includes('#5C3317') && presCss.includes('#F5A623') && presCss.includes('#E5484D'), 'presentation CSS must use the new palette');
ok(presCss.includes('@media (prefers-reduced-motion:reduce)'), 'presentation must respect reduced motion');

// 6) Asset library showroom structure
const viewerHtml = read(P('mascot/exports/web/index.html'));
const viewerCss = read(P('mascot/exports/web/viewer.css'));
const viewerJs = read(P('mascot/exports/web/viewer.js'));
for (const id of ['expressions-grid', 'poses-grid', 'anim-canvas', 'anim-play', 'anim-speed', 'anim-info', 'anim-dl', 'anim-list', 'three-wrap', 'three-canvas', 'three-status', 'three-load', 'three-play', 'three-speed', 'three-rotate', 'three-info', 'clip-list', 'three-dl', 'svg-grid', 'lightbox', 'lb-img', 'lb-title', 'lb-note', 'lb-dl']) {
  ok(viewerHtml.includes(`id="${id}"`), `showroom missing #${id}`);
}
ok(viewerCss.includes('#FFF6E9') && viewerCss.includes('#5C3317') && viewerCss.includes('#F5A623') && viewerCss.includes('#E5484D'), 'showroom CSS must use the new palette');
ok(viewerCss.includes('[data-reveal]'), 'showroom must keep scroll reveal styles');
ok(viewerJs.includes('__CROQ3D_START') && viewerJs.includes('IntersectionObserver'), 'showroom must lazy-load the 3D viewer');
ok(viewerJs.includes('data-reveal'), 'showroom must reveal generated cards on scroll');
ok(viewerJs.length > 100000, 'viewer bundle looks too small');
ok(/Gaufre Monsieur/.test(presHtml) && !/Croq/i.test(presHtml), 'presentation must use the Gaufre Monsieur name');
ok(/Gaufre Monsieur/.test(viewerHtml) && !/Croq/i.test(viewerHtml), 'showroom must use the Gaufre Monsieur name');

// 7) Manifest and asset inventory
const manifest = JSON.parse(read(P('mascot/exports/manifest.json')));
ok(manifest.expressions.length === 9, 'manifest must list 9 expressions');
ok(manifest.poses.length === 8, 'manifest must list 8 poses');
ok(manifest.animations.length === 9, 'manifest must list 9 animations');
ok(manifest.model3d && manifest.model3d.clips.length === 9, 'manifest must list 9 3D clips');
ok(manifest.totals.files >= 300, 'manifest must keep the full library inventory');
for (const f of manifest.files) {
  ok(exists(P('mascot', f.path)), `manifest file missing: ${f.path}`);
}
for (const e of manifest.expressions) {
  ok(exists(P('mascot', e.png1024.path)), `missing expression PNG: ${e.id}`);
  ok(exists(P('mascot', e.web.webp512.path)), `missing expression WebP: ${e.id}`);
}
for (const p of manifest.poses) {
  ok(exists(P('mascot', p.png1024.path)), `missing pose PNG: ${p.id}`);
  ok(exists(P('mascot', p.web.webp512.path)), `missing pose WebP: ${p.id}`);
}
for (const a of manifest.animations) {
  ok(exists(P('mascot', a.spritesheet.webp.path)), `missing spritesheet WebP: ${a.id}`);
  ok(exists(P('mascot', a.spritesheet.json.path)), `missing spritesheet JSON: ${a.id}`);
}

// 8) Package scripts
const pkg = JSON.parse(read(P('package.json')));
ok(pkg.scripts && pkg.scripts.build, 'package.json must define a build script');
ok(pkg.scripts && pkg.scripts.test, 'package.json must define a test script');

console.log(`OK — ${checks} checks passed`);
console.log(`presentation: ${presentationRefs} local references · showroom: ${viewerRefs} local references · library: ${manifest.totals.files} files`);
