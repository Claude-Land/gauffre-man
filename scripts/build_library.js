// Post-processes raw renders into the final mascot/ asset library:
// optimized RGBA PNGs, WebP derivatives, animation frames, spritesheets + JSON, metadata.
const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const RAW = path.join(ROOT, 'out', 'raw');
const OUT = path.join(ROOT, 'mascot');

const EXPRESSIONS = [
  { id: 'happy', label: 'Heureux', note: 'Sourire ouvert, regard brillant : la base de la communication.' },
  { id: 'very_enthusiastic', label: 'Très enthousiaste', note: 'Bouche grande ouverte, yeux pétillants, joues plus roses.' },
  { id: 'surprised', label: 'Surpris', note: 'Yeux ronds, bouche en O et point d’exclamation.' },
  { id: 'angry', label: 'En colère', note: 'Sourcils froncés, bouche serrée et marque de colère.' },
  { id: 'sad', label: 'Triste', note: 'Regard tombant, bouche en berne et larmes.' },
  { id: 'tired', label: 'Fatigué', note: 'Paupières lourdes, bouche pincée et petits Zzz.' },
  { id: 'proud', label: 'Fier', note: 'Yeux fermés en arc, sourire confiant, joues douces.' },
  { id: 'in_love', label: 'Amoureux', note: 'Yeux en cœurs et cœurs flottants.' },
  { id: 'mischievous', label: 'Malicieux', note: 'Regard en coin, sourcil levé et petit sourire en coin.' },
];

const POSES = [
  { id: 'neutral', label: 'Debout, pose neutre', shot: 'pose', note: 'Pose de référence, bras ouverts le long du corps.' },
  { id: 'running', label: 'En train de courir', shot: 'pose', note: 'Foulée dynamique, lignes de vitesse et poussière.' },
  { id: 'jumping', label: 'En train de sauter', shot: 'pose', note: 'Bras levés, jambes repliées, étincelles.' },
  { id: 'dancing', label: 'En train de danser', shot: 'pose', note: 'Déhanché, bras en mouvement et notes de musique.' },
  { id: 'thumbs_up', label: 'Pouce levé', shot: 'pose', note: 'Clinch d’œil, pouce levé et étincelles.' },
  { id: 'sleeping', label: 'En train de dormir', shot: 'poseSleep', note: 'Appuyé contre un coussin, bulle de sommeil et Zzz.' },
  { id: 'presenting', label: 'Présente un croque-monsieur', shot: 'posePresent', note: 'Plateau de service avec mini-croque, vapeur et drapeau.' },
  { id: 'eating', label: 'En train de manger', shot: 'pose', note: 'Mini-croque entamé, fil de fromage et miettes.' },
];

const ANIMS = [
  {
    id: 'idle', label: 'Idle', labelFr: 'Respiration', frames: 32, fps: 16, durationMs: 2000, loop: true, columns: 8,
    desc: 'Respiration douce, léger balancement, clignement naturel et étincelles discrètes.',
  },
  {
    id: 'walk', label: 'Walk', labelFr: 'Marche', frames: 24, fps: 16, durationMs: 1500, loop: true, columns: 8,
    desc: 'Marche en 3/4 : pas alternés, rebond du pain et balancement des bras.',
  },
  {
    id: 'run', label: 'Run', labelFr: 'Course', frames: 16, fps: 16, durationMs: 1000, loop: true, columns: 8,
    desc: 'Course énergique avec foulée ample, lignes de vitesse et poussière.',
  },
  {
    id: 'jump', label: 'Jump', labelFr: 'Saut', frames: 24, fps: 16, durationMs: 1500, loop: true, columns: 8,
    desc: 'Squash d’appel, impulsion, suspension jambes repliées puis atterrissage amorti.',
  },
  {
    id: 'dance', label: 'Dance', labelFr: 'Danse', frames: 32, fps: 16, durationMs: 2000, loop: true, columns: 8,
    desc: 'Danse joyeuse : déhanché, bras alternés, notes de musique et étincelles.',
  },
  {
    id: 'celebrate', label: 'Celebrate', labelFr: 'Célébration', frames: 32, fps: 16, durationMs: 2000, loop: true, columns: 8,
    desc: 'Célébration : petits sauts, bras en triomphe, confettis et étincelles.',
  },
  {
    id: 'blink', label: 'Blink', labelFr: 'Clignement', frames: 12, fps: 12, durationMs: 1000, loop: true, columns: 6,
    desc: 'Clignement des yeux rapide, avec micro-mouvement des sourcils.',
  },
  {
    id: 'sad', label: 'Sad', labelFr: 'Tristesse', frames: 24, fps: 12, durationMs: 2000, loop: true, columns: 8,
    desc: 'Affaissement du corps, regard humide, larmes qui coulent et petit soupir.',
  },
  {
    id: 'surprised', label: 'Surprised', labelFr: 'Surprise', frames: 16, fps: 16, durationMs: 1000, loop: true, columns: 8,
    desc: 'Réaction de surprise : redressement vif, bras écartés, point d’exclamation et goutte de sueur.',
  },
];

const CONCEPT = [
  { raw: 'concept/main_character.png', dir: 'concept/main_character', name: 'main_character', size: 1600, web: 1024, label: 'Personnage principal' },
  { raw: 'concept/front_view.png', dir: 'concept/front_view', name: 'front_view', size: 1200, web: 640, label: 'Vue de face' },
  { raw: 'concept/side_view.png', dir: 'concept/side_view', name: 'side_view', size: 1200, web: 640, label: 'Vue de profil' },
  { raw: 'concept/back_view.png', dir: 'concept/back_view', name: 'back_view', size: 1200, web: 640, label: 'Vue de dos' },
];

const pngOpts = { compressionLevel: 9, adaptiveFiltering: true, effort: 10 };

function ensureDir(p) {
  fs.mkdirSync(p, { recursive: true });
}

async function optPng(src, dest, width) {
  ensureDir(path.dirname(dest));
  let pipe = sharp(src).ensureAlpha();
  if (width) pipe = pipe.resize(width, width, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } });
  await pipe.png(pngOpts).toFile(dest);
}

async function webp(src, dest, width, quality = 88) {
  ensureDir(path.dirname(dest));
  let pipe = sharp(src).ensureAlpha();
  if (width) pipe = pipe.resize(width, width, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } });
  await pipe.webp({ quality, alphaQuality: 92, effort: 6 }).toFile(dest);
}

async function buildConcept() {
  for (const c of CONCEPT) {
    const dest = path.join(OUT, c.dir, `${c.name}.png`);
    await optPng(path.join(RAW, c.raw), dest);
    const webBase = `concept/${c.name}`;
    await webp(path.join(RAW, c.raw), path.join(OUT, 'exports/web', `${webBase}_${c.web}.webp`), c.web, 90);
    await optPng(path.join(RAW, c.raw), path.join(OUT, 'exports/web', `${webBase}_${c.web}.png`), c.web);
    await webp(path.join(RAW, c.raw), path.join(OUT, 'exports/web', `${webBase}_512.webp`), 512, 88);
    console.log('concept', c.name);
  }
}

async function buildExpressions() {
  for (const e of EXPRESSIONS) {
    const raw = path.join(RAW, 'expressions', `${e.id}.png`);
    await optPng(raw, path.join(OUT, 'expressions', `${e.id}.png`));
    await webp(raw, path.join(OUT, 'exports/web/expressions', `${e.id}.webp`), 512);
    await optPng(raw, path.join(OUT, 'exports/web/expressions', `${e.id}.png`), 512);
    console.log('expression', e.id);
  }
}

async function buildPoses() {
  const only = (process.env.POSE_FILTER || '').split(',').filter(Boolean);
  for (const p of POSES) {
    if (only.length && !only.includes(p.id)) continue;
    const raw = path.join(RAW, 'poses', `${p.id}.png`);
    await optPng(raw, path.join(OUT, 'poses', `${p.id}.png`));
    await webp(raw, path.join(OUT, 'exports/web/poses', `${p.id}.webp`), 512);
    await optPng(raw, path.join(OUT, 'exports/web/poses', `${p.id}.png`), 512);
    console.log('pose', p.id);
  }
}

async function buildAnimations() {
  const cell = 256;
  const only = (process.env.ANIM_FILTER || '').split(',').filter(Boolean);
  for (const a of ANIMS) {
    if (only.length && !only.includes(a.id)) continue;
    const rawDir = path.join(RAW, 'animations', a.id);
    const frameDir = path.join(OUT, 'animations', a.id);
    ensureDir(frameDir);
    const files = [];
    const thumbs = [];
    for (let i = 0; i < a.frames; i++) {
      const name = `frame_${String(i).padStart(2, '0')}.png`;
      const raw = path.join(rawDir, name);
      if (!fs.existsSync(raw)) throw new Error(`Missing raw frame: ${raw}`);
      const dest = path.join(frameDir, name);
      await optPng(raw, dest);
      files.push(name);
      const thumb = await sharp(raw).resize(cell, cell, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png({ compressionLevel: 9, effort: 4 }).toBuffer();
      thumbs.push(thumb);
    }
    const metadata = {
      id: a.id,
      label: a.label,
      labelFr: a.labelFr,
      description: a.desc,
      fps: a.fps,
      frames: a.frames,
      durationMs: a.durationMs,
      loop: a.loop,
      frameSize: { width: 512, height: 512 },
      background: 'transparent',
      files,
    };
    fs.writeFileSync(path.join(frameDir, 'metadata.json'), JSON.stringify(metadata, null, 2) + '\n');

    // ---- Sprite sheet (256 px cells)
    const cols = a.columns;
    const rows = Math.ceil(a.frames / cols);
    const W = cols * cell;
    const H = rows * cell;
    const composites = thumbs.map((buf, i) => ({ input: buf, left: (i % cols) * cell, top: Math.floor(i / cols) * cell }));
    const sheetPng = path.join(OUT, 'exports/spritesheets', `${a.id}.png`);
    const sheetWebp = path.join(OUT, 'exports/spritesheets', `${a.id}.webp`);
    ensureDir(path.dirname(sheetPng));
    const sheet = sharp({ create: { width: W, height: H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(composites);
    await sheet.clone().png({ compressionLevel: 9, adaptiveFiltering: true, effort: 6 }).toFile(sheetPng);
    await sheet.clone().webp({ quality: 88, alphaQuality: 92, effort: 6 }).toFile(sheetWebp);
    const rects = [];
    for (let i = 0; i < a.frames; i++) rects.push({ x: (i % cols) * cell, y: Math.floor(i / cols) * cell, w: cell, h: cell });
    const sheetMeta = {
      animation: a.id,
      labelFr: a.labelFr,
      fps: a.fps,
      frames: a.frames,
      durationMs: a.durationMs,
      loop: a.loop,
      columns: cols,
      rows,
      cellSize: { width: cell, height: cell },
      size: { width: W, height: H },
      spriteSheet: { png: `${a.id}.png`, webp: `${a.id}.webp` },
      frameRects: rects,
    };
    fs.writeFileSync(path.join(OUT, 'exports/spritesheets', `${a.id}.json`), JSON.stringify(sheetMeta, null, 2) + '\n');
    console.log('animation', a.id, `${a.frames}f -> sheet ${W}x${H}`);
  }
}

(async () => {
  const which = (process.argv[2] || 'concept,expressions,poses,anims').split(',');
  if (which.includes('concept')) await buildConcept();
  if (which.includes('expressions')) await buildExpressions();
  if (which.includes('poses')) await buildPoses();
  if (which.includes('anims')) await buildAnimations();
  console.log('library build done');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
