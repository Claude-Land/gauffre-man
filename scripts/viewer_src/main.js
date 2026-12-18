import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const EXPRESSIONS = [
  { id: 'happy', label: 'Heureux', note: 'Sourire ouvert et regard brillant : la base de la communication.' },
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
  { id: 'neutral', label: 'Debout, pose neutre', note: 'Pose de référence, bras ouverts le long du corps.' },
  { id: 'running', label: 'En train de courir', note: 'Foulée dynamique, lignes de vitesse et poussière.' },
  { id: 'jumping', label: 'En train de sauter', note: 'Bras levés, jambes repliées, étincelles.' },
  { id: 'dancing', label: 'En train de danser', note: 'Déhanché, bras en mouvement et notes de musique.' },
  { id: 'thumbs_up', label: 'Pouce levé', note: 'Clin d’œil, pouce levé et étincelles.' },
  { id: 'sleeping', label: 'En train de dormir', note: 'Appuyé contre un coussin, bulle de sommeil et Zzz.' },
  { id: 'presenting', label: 'Présente un croque-monsieur', note: 'Plateau de service avec mini-croque, vapeur et drapeau.' },
  { id: 'eating', label: 'En train de manger', note: 'Mini-croque entamé, fil de fromage et miettes.' },
];

const ANIMS = [
  { id: 'idle', label: 'Respiration', frames: 32, fps: 16, durationMs: 2000, note: 'Respiration douce, léger balancement, clignement naturel.' },
  { id: 'walk', label: 'Marche', frames: 24, fps: 16, durationMs: 1500, note: 'Marche en 3/4 : pas alternés et rebond du pain.' },
  { id: 'run', label: 'Course', frames: 16, fps: 16, durationMs: 1000, note: 'Foulée ample, lignes de vitesse et poussière.' },
  { id: 'jump', label: 'Saut', frames: 24, fps: 16, durationMs: 1500, note: 'Squash, impulsion, suspension et atterrissage amorti.' },
  { id: 'dance', label: 'Danse', frames: 32, fps: 16, durationMs: 2000, note: 'Déhanché, bras alternés, notes de musique.' },
  { id: 'celebrate', label: 'Célébration', frames: 32, fps: 16, durationMs: 2000, note: 'Petits sauts, bras en triomphe et confettis.' },
  { id: 'blink', label: 'Clignement', frames: 12, fps: 12, durationMs: 1000, note: 'Clignement rapide des yeux.' },
  { id: 'sad', label: 'Tristesse', frames: 24, fps: 12, durationMs: 2000, note: 'Affaissement, larmes et petit soupir.' },
  { id: 'surprised', label: 'Surprise', frames: 16, fps: 16, durationMs: 1000, note: 'Redressement vif, point d’exclamation, goutte de sueur.' },
];

const SVGS = [
  { file: 'mascot_flat.svg', name: 'Mascotte plate', note: 'Illustration vectorielle complète' },
  { file: 'mascot_icon.svg', name: 'Icône', note: 'Icône d’application 512 px' },
  { file: 'badge_croq.svg', name: 'Badge rond', note: 'Sceau “CROQ”' },
  { file: 'logo_horizontal.svg', name: 'Logo horizontal', note: 'Marque + signature' },
  { file: 'palette.svg', name: 'Palette', note: '8 couleurs de la mascotte' },
  { file: 'pattern_gaufrier.svg', name: 'Motif gaufrier', note: 'Répétition sans couture' },
];

const $ = (sel, root = document) => root.querySelector(sel);

function el(tag, cls, html) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (html != null) n.innerHTML = html;
  return n;
}

// ------------------------------------------------------------------ Gallery tiles + lightbox
function tileMarkup(kind, item, index = 0) {
  return `<button class="tile" type="button" data-kind="${kind}" data-id="${item.id}" data-reveal style="--i:${index}" aria-label="${item.label} — voir en grand">
    <span class="tile-art"><img loading="lazy" src="./${kind}/${item.id}.webp" alt="${item.label}"></span>
    <span class="tile-foot"><span class="tile-name">${item.label}</span><span class="tile-id">${item.id}</span></span>
  </button>`;
}

// ------------------------------------------------------------------ Scroll reveal
function setupReveal() {
  const nodes = Array.from(document.querySelectorAll('[data-reveal]'));
  if (!nodes.length) return;
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) {
    nodes.forEach((n) => n.classList.add('is-visible'));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  nodes.forEach((n) => io.observe(n));
}

function setupLightbox() {
  const lb = $('#lightbox');
  const img = $('#lb-img');
  const title = $('#lb-title');
  const kindEl = $('#lb-kind');
  const note = $('#lb-note');
  const dl = $('#lb-dl');
  const close = () => { lb.hidden = true; document.body.classList.remove('no-scroll'); };
  const open = (kind, id) => {
    const list = kind === 'expressions' ? EXPRESSIONS : POSES;
    const item = list.find((x) => x.id === id);
    if (!item) return;
    img.src = `./${kind}/${id}.webp`;
    img.alt = item.label;
    title.textContent = item.label;
    kindEl.textContent = kind === 'expressions' ? 'Expression' : 'Pose';
    note.textContent = item.note;
    const folder = kind === 'expressions' ? 'expressions' : 'poses';
    dl.innerHTML = `
      <a class="btn small" href="../../${folder}/${id}.png" download>Télécharger PNG 1024</a>
      <a class="btn ghost small" href="./${folder}/${id}.png" download>PNG 512</a>
      <a class="btn ghost small" href="./${folder}/${id}.webp" download>WebP 512</a>`;
    lb.hidden = false;
    document.body.classList.add('no-scroll');
  };
  document.querySelectorAll('.tile').forEach((t) => t.addEventListener('click', () => open(t.dataset.kind, t.dataset.id)));
  lb.addEventListener('click', (e) => { if (e.target === lb || e.target.closest('.lb-close')) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !lb.hidden) close(); });
}

// ------------------------------------------------------------------ 2D sprite-sheet player
function setupSpritePlayer() {
  const canvas = $('#anim-canvas');
  const ctx = canvas.getContext('2d');
  const list = $('#anim-list');
  const info = $('#anim-info');
  const frameInfo = $('#anim-frame');
  const playBtn = $('#anim-play');
  const speedGroup = $('#anim-speed');
  const dl = $('#anim-dl');
  const img = new Image();
  let meta = null;
  let current = null;
  let playing = true;
  let speed = 1;
  let cursor = 0;
  let last = null;

  ANIMS.forEach((a) => {
    const b = el('button', 'anim-btn', `<b>${a.label}</b><span>${a.id} · ${a.frames} i · ${a.fps} i/s</span>`);
    b.type = 'button';
    b.dataset.id = a.id;
    b.addEventListener('click', () => select(a.id));
    list.appendChild(b);
  });

  async function select(id) {
    const a = ANIMS.find((x) => x.id === id) || ANIMS[0];
    current = a.id;
    list.querySelectorAll('.anim-btn').forEach((b) => b.classList.toggle('active', b.dataset.id === id));
    try {
      const res = await fetch(`../spritesheets/${a.id}.json`);
      meta = await res.json();
      img.src = `../spritesheets/${meta.spriteSheet.webp}`;
      await img.decode().catch(() => {});
    } catch (e) {
      meta = null;
    }
    cursor = 0;
    last = null;
    info.innerHTML = `<b>${a.label}</b><span>${a.id} · ${a.frames} images · ${a.fps} i/s · ${(a.durationMs / 1000).toFixed(1).replace('.', ',')} s · boucle</span><p>${a.note}</p>`;
    dl.innerHTML = `<a class="btn small" href="../spritesheets/${a.id}.webp" download>Spritesheet WebP</a><a class="btn ghost small" href="../spritesheets/${a.id}.png" download>PNG</a><a class="btn ghost small" href="../spritesheets/${a.id}.json">JSON</a><a class="btn ghost small" href="../../animations/${a.id}/metadata.json">Métadonnées</a>`;
  }

  playBtn.addEventListener('click', () => {
    playing = !playing;
    playBtn.textContent = playing ? 'Pause' : 'Lecture';
    playBtn.setAttribute('aria-pressed', String(!playing));
  });
  speedGroup.querySelectorAll('.seg-btn').forEach((b) =>
    b.addEventListener('click', () => {
      speed = parseFloat(b.dataset.speed);
      speedGroup.querySelectorAll('.seg-btn').forEach((x) => x.classList.toggle('active', x === b));
    })
  );

  function draw() {
    ctx.clearRect(0, 0, 512, 512);
    if (!meta || !img.complete || !img.naturalWidth) return;
    const f = ((cursor % meta.frames) + meta.frames) % meta.frames;
    const r = meta.frameRects[Math.floor(f)];
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, r.x, r.y, r.w, r.h, 0, 0, 512, 512);
    frameInfo.textContent = `Image ${Math.floor(f) + 1} / ${meta.frames}`;
  }
  function tick(ts) {
    requestAnimationFrame(tick);
    if (last == null) last = ts;
    const dt = Math.min(0.1, (ts - last) / 1000);
    last = ts;
    if (meta && playing) cursor = (cursor + dt * meta.fps * speed) % meta.frames;
    draw();
  }
  requestAnimationFrame(tick);
  select('idle');
}

// ------------------------------------------------------------------ 3D viewer (GLB)
function setup3D() {
  const canvas = $('#three-canvas');
  const wrap = $('#three-wrap');
  const status = $('#three-status');
  const poster = $('#three-poster');
  const loadBtn = $('#three-load');
  const clipList = $('#clip-list');
  const playBtn = $('#three-play');
  const speedGroup = $('#three-speed');
  const rotateBtn = $('#three-rotate');
  const info = $('#three-info');
  const dl = $('#three-dl');
  let started = false;
  let renderer = null;
  let scene = null;
  let camera = null;
  let controls = null;
  let mixer = null;
  let model = null;
  const actions = {};
  let currentClip = null;
  let playing = true;
  let speed = 1;
  let inView = false;
  let needsRender = true;
  let settleUntil = 0;
  let prev = null;

  // Le GLB de 10,9 Mo n’est chargé qu’à l’approche de la section (ou sur clic).
  function start() {
    if (started) return;
    started = true;
    if (poster) poster.hidden = true;
    if (loadBtn) loadBtn.hidden = true;
    status.style.display = 'flex';
    status.textContent = 'Chargement du modèle 3D (croq_monsieur.glb)…';
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch (e) {
      status.textContent = 'WebGL n’est pas disponible dans ce navigateur. Utilisez les spritesheets 2D ci-dessus.';
      window.__CROQ3D = { ready: false, error: 'webgl' };
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.92;
    renderer.setClearColor(0x000000, 0);

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(24, 1, 0.1, 80);
    const target = new THREE.Vector3(0.02, 1.08, 0);
    const az = (-15 * Math.PI) / 180;
    const elv = (5 * Math.PI) / 180;
    const dist = 6.15;
    camera.position.set(target.x + dist * Math.sin(az) * Math.cos(elv), target.y + dist * Math.sin(elv), target.z + dist * Math.cos(az) * Math.cos(elv));
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.45;
    scene.add(new THREE.HemisphereLight(0xfff3e2, 0x7d3f1c, 0.48));
    const key = new THREE.DirectionalLight(0xfff0dd, 2.15);
    key.position.set(-3.3, 6.0, 5.6);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xffd4b0, 0.5);
    fill.position.set(4.4, 2.6, 4.2);
    scene.add(fill);
    const rim = new THREE.DirectionalLight(0xffe0bd, 1.35);
    rim.position.set(3.4, 4.0, -4.6);
    scene.add(rim);
    const rimLeft = new THREE.DirectionalLight(0xffd7b4, 0.55);
    rimLeft.position.set(-4.2, 2.2, -3.6);
    scene.add(rimLeft);

    controls = new OrbitControls(camera, canvas);
    controls.target.copy(target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 3.6;
    controls.maxDistance = 11;
    controls.minPolarAngle = 0.45;
    controls.maxPolarAngle = 1.72;
    controls.autoRotateSpeed = 1.1;
    controls.update();

    // Render on demand: while the 3D section is offscreen or paused, no GPU work is done.
    controls.addEventListener('change', () => { needsRender = true; settleUntil = Math.max(settleUntil, performance.now() + 450); });
    controls.addEventListener('start', () => { settleUntil = performance.now() + 1400; });

    function resize() {
      const w = Math.max(200, wrap.clientWidth);
      const h = Math.max(200, wrap.clientHeight);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      needsRender = true;
    }
    new ResizeObserver(resize).observe(wrap);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => { inView = entries.some((e) => e.isIntersecting); if (inView) needsRender = true; }, { threshold: 0.04 }).observe(wrap);
    } else {
      inView = true;
    }
    resize();

    function selectClip(name) {
      if (!actions[name]) return;
      Object.values(actions).forEach((a) => a.stop());
      const act = actions[name];
      act.reset();
      act.setEffectiveTimeScale(1);
      act.setEffectiveWeight(1);
      act.play();
      currentClip = name;
      clipList.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.id === name));
      const clip = act.getClip();
      const meta = ANIMS.find((a) => a.id === name);
      info.innerHTML = `<b>${meta ? meta.label : name}</b><span>${name} · ${meta ? meta.frames : Math.round(clip.duration * (meta ? meta.fps : 16))} images · ${meta ? meta.fps : '—'} i/s · ${clip.duration.toFixed(1).replace('.', ',')} s</span><p>${meta ? meta.note : ''}</p>`;
      needsRender = true;
    }

    function buildClipButtons(names) {
      clipList.innerHTML = '';
      names.forEach((name) => {
        const meta = ANIMS.find((a) => a.id === name);
        const b = el('button', 'clip-btn', `<b>${meta ? meta.label : name}</b><span>${name}</span>`);
        b.type = 'button';
        b.dataset.id = name;
        b.addEventListener('click', () => selectClip(name));
        clipList.appendChild(b);
      });
    }

    playBtn.addEventListener('click', () => {
      playing = !playing;
      playBtn.textContent = playing ? 'Pause' : 'Lecture';
      needsRender = true;
    });
    speedGroup.querySelectorAll('.seg-btn').forEach((b) =>
      b.addEventListener('click', () => {
        speed = parseFloat(b.dataset.speed);
        speedGroup.querySelectorAll('.seg-btn').forEach((x) => x.classList.toggle('active', x === b));
      })
    );
    rotateBtn.addEventListener('click', () => {
      controls.autoRotate = !controls.autoRotate;
      rotateBtn.classList.toggle('active', controls.autoRotate);
      needsRender = true;
    });

    const loader = new GLTFLoader();
    loader.load(
      '../3d/croq_monsieur.glb',
      (gltf) => {
        model = gltf.scene;
        scene.add(model);
        mixer = new THREE.AnimationMixer(model);
        const wanted = ['idle', 'walk', 'run', 'jump', 'dance', 'celebrate', 'blink', 'sad', 'surprised'];
        const names = [];
        gltf.animations.forEach((clip) => {
          actions[clip.name] = mixer.clipAction(clip);
          names.push(clip.name);
        });
        names.sort((a, b) => wanted.indexOf(a) - wanted.indexOf(b));
        buildClipButtons(names);
        status.style.display = 'none';
        selectClip(actions.idle ? 'idle' : names[0]);
        dl.innerHTML = `<a class="btn small" href="../3d/croq_monsieur.glb" download>Télécharger le GLB</a>`;
        needsRender = true;
        window.__CROQ3D = { ready: true, clips: names, model };
      },
      (ev) => {
        if (ev && ev.total) status.textContent = `Chargement du modèle 3D… ${Math.round((ev.loaded / ev.total) * 100)} %`;
      },
      (err) => {
        console.error(err);
        if (poster) poster.hidden = false;
        status.textContent = 'Impossible de charger le GLB. Servez le dossier mascot/ avec un serveur HTTP (voir README).';
        window.__CROQ3D = { ready: false, error: String(err && err.message ? err.message : err) };
      }
    );

    function loop(ts) {
      requestAnimationFrame(loop);
      if (prev == null) prev = ts;
      const dt = Math.min(0.05, (ts - prev) / 1000);
      prev = ts;
      if (!inView) return;
      const active = playing || needsRender || controls.autoRotate || ts < settleUntil;
      if (!active) return;
      if (mixer && playing) mixer.update(dt * speed);
      controls.update();
      renderer.render(scene, camera);
      needsRender = false;
    }
    requestAnimationFrame(loop);
    window.__CROQ3D_VIEW = { scene, camera, controls, renderer, sceneReady: true };
  }

  if (loadBtn) loadBtn.addEventListener('click', start);
  window.__CROQ3D = { ready: false, lazy: true };
  window.__CROQ3D_START = start;
  if ('IntersectionObserver' in window) {
    const trigger = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        trigger.disconnect();
        start();
      }
    }, { rootMargin: '500px 0px' });
    trigger.observe(wrap);
  } else {
    start();
  }
}

// Load the brand fonts through the FontFace API (fetch + ArrayBuffer).
// This works from any static server and avoids browser quirks with remote @font-face.
const FONT_SPECS = [
  ['Fredoka', 500, 'fredoka-latin-500-normal.woff2'],
  ['Fredoka', 600, 'fredoka-latin-600-normal.woff2'],
  ['Fredoka', 700, 'fredoka-latin-700-normal.woff2'],
  ['Nunito', 400, 'nunito-latin-400-normal.woff2'],
  ['Nunito', 600, 'nunito-latin-600-normal.woff2'],
  ['Nunito', 700, 'nunito-latin-700-normal.woff2'],
];
async function loadFonts() {
  await Promise.all(
    FONT_SPECS.map(async ([family, weight, file]) => {
      try {
        const res = await fetch(`./fonts/${file}`);
        if (!res.ok) return;
        const buf = await res.arrayBuffer();
        const face = new FontFace(family, buf, { weight: String(weight), style: 'normal' });
        await face.load();
        document.fonts.add(face);
      } catch (e) {
        console.warn('[fonts]', file, e && e.message ? e.message : e);
      }
    })
  );
}

// ------------------------------------------------------------------ Boot
function init() {
  document.documentElement.classList.add('js');
  loadFonts();
  const expGrid = $('#expressions-grid');
  EXPRESSIONS.forEach((e, i) => expGrid.insertAdjacentHTML('beforeend', tileMarkup('expressions', e, i)));
  const poseGrid = $('#poses-grid');
  POSES.forEach((p, i) => poseGrid.insertAdjacentHTML('beforeend', tileMarkup('poses', p, i)));
  const svgGrid = $('#svg-grid');
  SVGS.forEach((s, i) => {
    svgGrid.insertAdjacentHTML(
      'beforeend',
      `<a class="svg-card" href="../svg/${s.file}" target="_blank" rel="noopener" data-reveal style="--i:${i}">
        <span class="svg-art"><img loading="lazy" src="../svg/${s.file}" alt="${s.name}"></span>
        <span class="svg-foot"><b>${s.name}</b><span>${s.note} · ${s.file}</span></span>
      </a>`
    );
  });
  setupLightbox();
  setupSpritePlayer();
  setup3D();
  setupReveal();
  const y = $('#year');
  if (y) y.textContent = new Date().getFullYear();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
