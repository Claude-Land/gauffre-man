// Builds mascot/exports/manifest.json and validates the delivered library.
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const ROOT = path.resolve(__dirname, '..');
const M = path.join(ROOT, 'mascot');
const rel = (p) => path.relative(M, p).split(path.sep).join('/');
const size = (p) => fs.statSync(path.join(M, p)).size;
const exists = (p) => fs.existsSync(path.join(M, p));
const entry = (p, extra = {}) => ({ path: p, bytes: size(p), ...extra });
const kb = (p) => Math.round(size(p) / 1024);

const EXPRESSIONS = [
  ['happy', 'Heureux'], ['very_enthusiastic', 'Très enthousiaste'], ['surprised', 'Surpris'],
  ['angry', 'En colère'], ['sad', 'Triste'], ['tired', 'Fatigué'], ['proud', 'Fier'],
  ['in_love', 'Amoureux'], ['mischievous', 'Malicieux'],
];
const POSES = [
  ['neutral', 'Debout, pose neutre'], ['running', 'En train de courir'], ['jumping', 'En train de sauter'],
  ['dancing', 'En train de danser'], ['thumbs_up', 'Pouce levé'], ['sleeping', 'En train de dormir'],
  ['presenting', 'Présente un croque-monsieur'], ['eating', 'En train de manger'],
];
const ANIMS = [
  ['idle', 'Respiration', 32, 16, 2000, 8], ['walk', 'Marche', 24, 16, 1500, 8], ['run', 'Course', 16, 16, 1000, 8],
  ['jump', 'Saut', 24, 16, 1500, 8], ['dance', 'Danse', 32, 16, 2000, 8], ['celebrate', 'Célébration', 32, 16, 2000, 8],
  ['blink', 'Clignement', 12, 12, 1000, 6], ['sad', 'Tristesse', 24, 12, 2000, 8], ['surprised', 'Surprise', 16, 16, 1000, 8],
];
const CONCEPT = [
  ['main_character', 'main_character', 'Personnage principal — pose signature (clin d’œil & pouce levé)', 1600, 1024],
  ['front_view', 'front_view', 'Vue de face — pose neutre', 1200, 640],
  ['side_view', 'side_view', 'Vue de profil — pose neutre', 1200, 640],
  ['back_view', 'back_view', 'Vue de dos — pose neutre', 1200, 640],
];
const SVGS = [
  ['mascot_flat.svg', 'Mascotte plate — illustration vectorielle complète', '600 × 740'],
  ['mascot_icon.svg', 'Icône d’application / favicon', '512 × 512'],
  ['badge_croq.svg', 'Badge rond « CROQ — CROQUE-MONSIEUR »', '512 × 512'],
  ['logo_horizontal.svg', 'Logo horizontal avec signature', '1000 × 280'],
  ['palette.svg', 'Palette des 8 couleurs de la mascotte', '1120 × 460'],
  ['pattern_gaufrier.svg', 'Motif sans couture gaufrier & pain toasté', '360 × 360'],
];
const PALETTE = [
  { role: 'Pain doré', hex: '#F7BF58' }, { role: 'Croûte toastée', hex: '#C06A24' },
  { role: 'Fromage fondu', hex: '#FFC83D' }, { role: 'Jambon rose', hex: '#F58A8F' },
  { role: 'Gants crème', hex: '#FFF1DD' }, { role: 'Baskets orange', hex: '#F5A03C' },
  { role: 'Yeux & cacao', hex: '#3A1C10' }, { role: 'Joues pêche', hex: '#FF8B66' },
];

(async () => {
  const manifest = {
    name: 'Croq’ Monsieur',
    slug: 'croq-monsieur',
    version: '1.0.0',
    generatedAt: new Date().toISOString(),
    language: 'fr',
    summary:
      'Bibliothèque d’assets d’une mascotte croque-monsieur 3D cartoon : pain de mie toasté à deux lobes, marques de gaufrier peu profondes, jambon et fromage fondant, gants crème et baskets orange. Tous les assets proviennent du même modèle 3D procédural (Three.js).',
    pipeline: {
      model: 'Three.js 0.170 — modèle procédural construit en code (src/character.js)',
      rendering: 'Chromium headless (Playwright) + WebGL SwiftShader, tone mapping ACES, alpha transparent',
      postProcessing: 'Sharp — PNG RGBA sans perte (compression 9, effort 10), WebP qualité 86–90',
      sheets: 'HTML/CSS + Fredoka & Nunito, capture Chromium 2400–2560 px',
      sourceRoot: 'src/, scripts/',
    },
    character: {
      name: 'Croq’ Monsieur',
      tagline: 'Un vrai croque-monsieur devenu mascotte.',
      palette: PALETTE,
      features: [
        'Pain de mie à deux lobes, croûte dorée, mie claire et poreuse',
        'Marques carrées de gaufrier nettes mais peu profondes (quadrillage 4 × 5)',
        'Jambon rose et fromage fondu visibles entre les deux tranches, bords ondulés',
        'Un fromage coulant au coin inférieur droit',
        'Grands yeux noirs brillants, sourcils mobiles, joues pêche, 8 bouches',
        'Gants crème à revers et baskets orange à embout crème, lacets et liserés',
        'Proportions cartoon : pain ≈ 2/3 de la hauteur, jambes courtes, gants et chaussures surdimensionnés',
      ],
    },
    concept: {
      sheet: { ...entry('concept/character_sheet.png', { webp: 'concept/character_sheet.webp', format: 'PNG RGBA', width: 2400, height: 1600 }), role: 'Planche de personnage : personnage principal, face/profil/dos, fiche et palette' },
      analysis: entry('concept/analysis.md', { role: 'Analyse de la référence, direction artistique, limites' }),
      views: CONCEPT.map(([dir, name, role, w, h]) => ({
        id: name,
        role,
        full: entry(`concept/${dir}/${name}.png`, { format: 'PNG RGBA transparent', width: w, height: h }),
        web: {
          png: entry(`exports/web/concept/${name}_${name === 'main_character' ? 1024 : 640}.png`),
          webp: entry(`exports/web/concept/${name}_${name === 'main_character' ? 1024 : 640}.webp`),
          webp512: entry(`exports/web/concept/${name}_512.webp`),
        },
      })),
    },
    expressions: EXPRESSIONS.map(([id, label]) => ({
      id, label,
      png1024: entry(`expressions/${id}.png`, { format: 'PNG RGBA transparent', width: 1024, height: 1024 }),
      web: {
        png512: entry(`exports/web/expressions/${id}.png`),
        webp512: entry(`exports/web/expressions/${id}.webp`),
      },
    })),
    poses: POSES.map(([id, label]) => ({
      id, label,
      png1024: entry(`poses/${id}.png`, { format: 'PNG RGBA transparent', width: 1024, height: 1024 }),
      web: {
        png512: entry(`exports/web/poses/${id}.png`),
        webp512: entry(`exports/web/poses/${id}.webp`),
      },
    })),
    animations: ANIMS.map(([id, labelFr, frames, fps, durationMs, columns]) => {
      const meta = JSON.parse(fs.readFileSync(path.join(M, 'animations', id, 'metadata.json'), 'utf8'));
      const sheet = JSON.parse(fs.readFileSync(path.join(M, 'exports/spritesheets', id + '.json'), 'utf8'));
      return {
        id, labelFr, fps, frames, durationMs, loop: true,
        description: meta.description,
        frameSize: { width: 512, height: 512 },
        framesFolder: `animations/${id}/`,
        metadata: `animations/${id}/metadata.json`,
        frameBytesTotal: meta.files.reduce((s, f) => s + size(`animations/${id}/${f}`), 0),
        spritesheet: {
          png: entry(`exports/spritesheets/${id}.png`, { format: 'PNG RGBA transparent', width: sheet.size.width, height: sheet.size.height }),
          webp: entry(`exports/spritesheets/${id}.webp`, { format: 'WebP alpha', width: sheet.size.width, height: sheet.size.height }),
          json: entry(`exports/spritesheets/${id}.json`, { format: 'JSON — cellules 256 × 256, grille ' + columns + ' colonnes' }),
          columns, rows: sheet.rows, cellSize: sheet.cellSize, frameRects: sheet.frameRects,
        },
      };
    }),
    svg: SVGS.map(([file, role, viewBox]) => entry(`exports/svg/${file}`, { role, viewBox, format: 'SVG 1.1 (textes en tracés)' })),
    sheets: [
      { ...entry('concept/character_sheet.png'), webp: 'concept/character_sheet.webp', role: 'Planche de personnage 2400 × 1600' },
      { ...entry('exports/sheets/expressions_sheet.png'), webp: 'exports/sheets/expressions_sheet.webp', role: 'Planche des 9 expressions 2400 × 1900' },
      { ...entry('exports/sheets/poses_sheet.png'), webp: 'exports/sheets/poses_sheet.webp', role: 'Planche des 8 poses 2560 × 1640' },
      { ...entry('exports/sheets/animations_sheet.png'), webp: 'exports/sheets/animations_sheet.webp', role: 'Planche des 9 animations 2400 × 1900' },
    ],
    web: {
      entry: 'exports/web/index.html',
      description: 'Viewer autonome : galerie d’expressions et de poses, lecteur de spritesheets 2D, viewer 3D GLB interactif, kit SVG.',
      files: ['exports/web/index.html', 'exports/web/viewer.css', 'exports/web/viewer.js'].map((p) => entry(p)),
      fonts: [
        'fredoka-latin-500-normal.woff2', 'fredoka-latin-600-normal.woff2', 'fredoka-latin-700-normal.woff2',
        'nunito-latin-400-normal.woff2', 'nunito-latin-600-normal.woff2', 'nunito-latin-700-normal.woff2',
      ].map((f) => entry(`exports/web/fonts/${f}`, { license: 'SIL Open Font License 1.1' })),
      serve: 'python3 -m http.server 8080 --directory mascot → http://localhost:8080/exports/web/index.html',
    },
    model3d: null,
    documentation: {
      readme: entry('README.md'),
      analysis: entry('concept/analysis.md'),
      manifest: 'exports/manifest.json',
    },
    limitations: [
      'Le modèle est procédural (Three.js) : aucun fichier .blend ni rig skinné n’est fourni ; le GLB est une hiérarchie de nœuds avec pistes de transformation cuites.',
      'Le GLB pèse 10,9 Mo (9 clips, 141 maillages, 8 textures 512 px) : pour un web léger, utiliser les spritesheets ou compresser le GLB (Draco/KTX2).',
      'Les 9 expressions et 8 poses ne sont pas des clips GLB : elles existent en PNG/WebP et peuvent être régénérées via src/state.js.',
      'glTF n’a pas de piste de visibilité : les accessoires cachés sont à l’échelle 0 et animés en échelle.',
      'Les PNG transparents contiennent une tache de contact douce, pas une ombre portée sur décor.',
      'Les SVG sont des interprétations vectorielles plates (textes convertis en tracés), pas une vectorisation du rendu 3D.',
      'Pas de GIF/APNG/WebM : séquences PNG 512 et spritesheets PNG/WebP + JSON fournies.',
      'Rendu hors écran logiciel (chromium headless + SwiftShader) : régénération complète en plusieurs minutes, sans GPU requis.',
    ],
  };

  // ---- 3D GLB facts
  const glbPath = path.join(M, 'exports/3d/croq_monsieur.glb');
  const buf = fs.readFileSync(glbPath);
  const jsonLen = buf.readUInt32LE(12);
  const gj = JSON.parse(buf.slice(20, 20 + jsonLen).toString('utf8'));
  manifest.model3d = {
    ...entry('exports/3d/croq_monsieur.glb', { format: 'glTF 2.0 binaire (GLB)', bytes: buf.length }),
    scenes: gj.scenes.length,
    nodes: gj.nodes.length,
    meshes: gj.meshes.length,
    materials: gj.materials.length,
    embeddedTextures: gj.images.length,
    clips: gj.animations.map((a) => {
      const meta = ANIMS.find((x) => x[0] === a.name);
      const propRe = /spark|confetti|note|zzz|heart|exclaim|sweat|icon|star|dust|speed|plate|pillow|prop/i;
      const propsChannels = a.channels.filter((c) => propRe.test(gj.nodes[c.target.node].name || '')).length;
      return {
        name: a.name,
        labelFr: meta ? meta[1] : a.name,
        frames: meta ? meta[2] : null,
        fps: meta ? meta[3] : null,
        duration: meta ? +(meta[4] / 1000).toFixed(2) : null,
        loop: true,
        channels: a.channels.length,
        propChannels: propsChannels,
      };
    }),
    viewer: 'exports/web/index.html#viewer3d',
    note: 'Accessoires animés par échelle (0 = masqué). Ombres non incluses ; la tache de contact est intégrée à la scène (ContactBlob).',
  };
  delete manifest.model3d.meshes;

  // ---- Validation of required deliverables
  const required = [
    'README.md', 'concept/analysis.md', 'concept/character_sheet.png',
    'concept/main_character/main_character.png', 'concept/front_view/front_view.png',
    'concept/side_view/side_view.png', 'concept/back_view/back_view.png',
    'exports/3d/croq_monsieur.glb', 'exports/web/index.html', 'exports/web/viewer.css', 'exports/web/viewer.js',
  ];
  for (const [id] of EXPRESSIONS) required.push(`expressions/${id}.png`, `exports/web/expressions/${id}.webp`, `exports/web/expressions/${id}.png`);
  for (const [id] of POSES) required.push(`poses/${id}.png`, `exports/web/poses/${id}.webp`, `exports/web/poses/${id}.png`);
  for (const [id, , frames] of ANIMS) {
    required.push(`animations/${id}/metadata.json`, `animations/${id}/frame_00.png`, `animations/${id}/frame_${String(frames - 1).padStart(2, '0')}.png`);
    required.push(`exports/spritesheets/${id}.png`, `exports/spritesheets/${id}.webp`, `exports/spritesheets/${id}.json`);
  }
  for (const [f] of SVGS) required.push(`exports/svg/${f}`);
  for (const p of ['exports/sheets/expressions_sheet.png', 'exports/sheets/poses_sheet.png', 'exports/sheets/animations_sheet.png']) required.push(p);

  const missing = required.filter((p) => !exists(p));
  if (missing.length) {
    console.error('MISSING FILES:\n' + missing.join('\n'));
    process.exit(1);
  }

  // ---- Image dimension / alpha checks on key files
  const dimChecks = [
    ['concept/main_character/main_character.png', 1600, 1600],
    ['concept/front_view/front_view.png', 1200, 1200],
    ['concept/side_view/side_view.png', 1200, 1200],
    ['concept/back_view/back_view.png', 1200, 1200],
    ['exports/web/concept/main_character_1024.webp', 1024, 1024],
    ['exports/web/expressions/happy.png', 512, 512],
    ['exports/web/expressions/mischievous.webp', 512, 512],
    ['exports/web/poses/neutral.png', 512, 512],
    ['exports/sheets/expressions_sheet.png', 2400, 1900],
    ['exports/sheets/poses_sheet.png', 2560, 1640],
    ['exports/sheets/animations_sheet.png', 2400, 1900],
  ];
  for (const [id] of EXPRESSIONS) dimChecks.push([`expressions/${id}.png`, 1024, 1024]);
  for (const [id] of POSES) dimChecks.push([`poses/${id}.png`, 1024, 1024]);
  for (const [id, , frames, fps, , cols] of ANIMS) {
    dimChecks.push([`animations/${id}/frame_00.png`, 512, 512]);
    dimChecks.push([`exports/spritesheets/${id}.png`, cols * 256, Math.ceil(frames / cols) * 256]);
  }
  const problems = [];
  for (const [p, w, h] of dimChecks) {
    const m = await sharp(path.join(M, p)).metadata();
    if (m.width !== w || m.height !== h) problems.push(`${p}: ${m.width}×${m.height} (attendu ${w}×${h})`);
    if (p.startsWith('expressions/') || p.startsWith('poses/') || p.startsWith('animations/') || p.startsWith('concept/')) {
      if (!m.hasAlpha) problems.push(`${p}: pas de canal alpha`);
    }
  }
  // JSON validity
  for (const [id] of ANIMS) {
    JSON.parse(fs.readFileSync(path.join(M, 'animations', id, 'metadata.json'), 'utf8'));
    JSON.parse(fs.readFileSync(path.join(M, 'exports/spritesheets', id + '.json'), 'utf8'));
  }
  if (problems.length) {
    console.error('PROBLEMS:\n' + problems.join('\n'));
    process.exit(1);
  }

  // ---- Inventory
  const inventory = [];
  (function walk(dir) {
    for (const name of fs.readdirSync(dir)) {
      const full = path.join(dir, name);
      const st = fs.statSync(full);
      if (st.isDirectory()) walk(full);
      else if (rel(full) !== 'exports/manifest.json') inventory.push({ path: rel(full), bytes: st.size });
    }
  })(M);
  inventory.sort((a, b) => a.path.localeCompare(b.path));
  const byFolder = {};
  for (const f of inventory) {
    const folder = f.path.includes('/') ? f.path.split('/')[0] : '(racine)';
    byFolder[folder] = byFolder[folder] || { files: 0, bytes: 0 };
    byFolder[folder].files++;
    byFolder[folder].bytes += f.bytes;
  }
  const inventoryBytes = inventory.reduce((s, f) => s + f.bytes, 0);
  manifest.totals = {
    files: inventory.length + 1,
    bytes: 0,
    manifestBytes: 0,
    byFolder,
    imageCounts: {
      conceptPng: 4, conceptSheet: 1, expressions: 9, poses: 8, animationFrames: 212,
      spritesheets: 9, svg: 6, sheets: 4,
    },
  };
  manifest.files = inventory;
  const manifestPath = path.join(M, 'exports/manifest.json');
  let txt = '';
  for (let i = 0; i < 3; i++) {
    manifest.totals.manifestBytes = Buffer.byteLength(txt) || 1;
    manifest.totals.bytes = inventoryBytes + manifest.totals.manifestBytes;
    txt = JSON.stringify(manifest, null, 2) + '\n';
  }
  manifest.totals.manifestBytes = Buffer.byteLength(txt);
  manifest.totals.bytes = inventoryBytes + manifest.totals.manifestBytes;
  fs.writeFileSync(manifestPath, txt);
  console.log('manifest written:', (fs.statSync(manifestPath).size / 1024).toFixed(0) + ' Ko');
  console.log('validated', required.length, 'required files,', dimChecks.length, 'image dimensions,', inventory.length + 1, 'files total,', (manifest.totals.bytes / 1024 / 1024).toFixed(1), 'Mo');
  console.log('by folder:', JSON.stringify(byFolder));
})().catch((e) => { console.error(e); process.exit(1); });
