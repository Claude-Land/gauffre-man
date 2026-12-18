/* Gaufre Monsieur — présentation mobile (diaporama autonome, lecture automatique) */
(() => {
  'use strict';

  const ANIMS = [
    { id: 'idle', name: 'Respiration', frames: 32, fps: 16, dur: 2000, cols: 8, desc: 'Respiration douce, léger balancement, clignement naturel et étincelles discrètes.' },
    { id: 'walk', name: 'Marche', frames: 24, fps: 16, dur: 1500, cols: 8, desc: 'Marche en 3/4 : pas alternés, rebond de la gaufre et balancement des bras.' },
    { id: 'run', name: 'Course', frames: 16, fps: 16, dur: 1000, cols: 8, desc: 'Course énergique avec foulée ample, lignes de vitesse et poussière.' },
    { id: 'jump', name: 'Saut', frames: 24, fps: 16, dur: 1500, cols: 8, desc: 'Squash d’appel, impulsion, suspension jambes repliées puis atterrissage amorti.' },
    { id: 'dance', name: 'Danse', frames: 32, fps: 16, dur: 2000, cols: 8, desc: 'Danse joyeuse : déhanché, bras alternés, notes de musique et étincelles.' },
    { id: 'celebrate', name: 'Célébration', frames: 32, fps: 16, dur: 2000, cols: 8, desc: 'Célébration : petits sauts, bras en triomphe, confettis et étincelles.' },
    { id: 'blink', name: 'Clignement', frames: 12, fps: 12, dur: 1000, cols: 6, desc: 'Clignement des yeux rapide, avec micro-mouvement des sourcils.' },
    { id: 'sad', name: 'Tristesse', frames: 24, fps: 12, dur: 2000, cols: 8, desc: 'Affaissement du corps, regard humide, larmes qui coulent et petit soupir.' },
    { id: 'surprised', name: 'Surprise', frames: 16, fps: 16, dur: 1000, cols: 8, desc: 'Réaction de surprise : redressement vif, bras écartés, point d’exclamation et goutte de sueur.' }
  ];
  const CYCLE = ['dance', 'celebrate', 'jump', 'walk', 'run', 'idle', 'blink', 'sad', 'surprised']; // ordre de la lecture auto
  const ANIM_SLIDE = 4;
  const DURATIONS = [5500, 8000, 9000, 9000, 14000, 9000, 8000]; // ms par vignette (total ≈ 62 s)
  const ANIM_CYCLE_MS = 3600; // durée d’affichage de chaque animation en lecture auto

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const deck = $('#deck');
  const slides = $$('.slide', deck);
  const N = slides.length;
  const progress = $('#progress');
  const curEl = $('#cur');
  const totalEl = $('#total');
  const btnPrev = $('#btnPrev');
  const btnNext = $('#btnNext');
  const btnPlay = $('#btnPlay');
  const btnReplay = $('#btnReplay');
  const chipsEl = $('#chips');
  const canvas = $('#animCanvas');
  const actx = canvas.getContext('2d');
  const reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ---------- Polices (FontFace JS, pas de @font-face CSS) ---------- */
  const FONTS = [
    ['Fredoka', 'fonts/fredoka-latin-600-normal.woff2', { weight: '600' }],
    ['Fredoka', 'fonts/fredoka-latin-700-normal.woff2', { weight: '700' }],
    ['Nunito', 'fonts/nunito-latin-600-normal.woff2', { weight: '600' }],
    ['Nunito', 'fonts/nunito-latin-700-normal.woff2', { weight: '700' }]
  ];
  if (window.FontFace) {
    FONTS.forEach(([family, url, desc]) => {
      try {
        const face = new FontFace(family, `url("${url}")`, desc);
        face.load().then((f) => document.fonts.add(f)).catch(() => {});
      } catch (e) { /* la police système prend le relais */ }
    });
  }

  /* ---------- Barre de progression (7 segments cliquables) ---------- */
  const segs = slides.map((s, k) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'seg';
    b.setAttribute('aria-label', `Diapositive ${k + 1} sur ${N} : ${s.dataset.title || ''}`);
    b.append(document.createElement('i'));
    b.addEventListener('click', () => go(k));
    progress.append(b);
    return b;
  });
  if (totalEl) totalEl.textContent = String(N);

  /* ---------- Minutage et lecture ---------- */
  let idx = -1;
  let playing = false;
  let tStart = 0;
  let tElapsed = 0;
  let doneAll = false;
  const now = () => performance.now();

  function updatePlayBtn() {
    const pauseIc = $('.ic-pause', btnPlay);
    const playIc = $('.ic-play', btnPlay);
    pauseIc.toggleAttribute('hidden', !playing);
    playIc.toggleAttribute('hidden', playing);
    btnPlay.setAttribute('aria-label', playing ? 'Mettre en pause' : 'Lancer la lecture');
  }

  function show(i, { auto = false } = {}) {
    i = Math.max(0, Math.min(N - 1, i));
    idx = i;
    tElapsed = 0;
    tStart = now();
    doneAll = false;
    slides.forEach((s, k) => {
      if (k === i) {
        s.classList.remove('in');
        void s.offsetWidth;
        s.classList.add('in');
        s.removeAttribute('aria-hidden');
      } else {
        s.classList.remove('in');
        s.setAttribute('aria-hidden', 'true');
      }
    });
    segs.forEach((b, k) => {
      b.style.setProperty('--p', k < i ? '1' : '0');
      if (k === i) b.setAttribute('aria-current', 'step');
      else b.removeAttribute('aria-current');
    });
    curEl.textContent = String(i + 1);
    btnPrev.disabled = i === 0;
    btnNext.disabled = i === N - 1;
    playing = auto;
    if (i === ANIM_SLIDE) {
      animLocked = false;
      setAnim(CYCLE[0]);
      startAnim();
    } else {
      stopAnim();
    }
    if (i === ANIM_SLIDE - 1) ANIMS.forEach((a) => ensureAnimImg(a.id));
    updatePlayBtn();
  }

  function go(i) { show(i, { auto: false }); } // navigation manuelle : met la lecture en pause
  function next() { if (idx < N - 1) go(idx + 1); }
  function prev() { if (idx > 0) go(idx - 1); }

  function pauseIfPlaying() {
    if (!playing) return;
    tElapsed += now() - tStart;
    playing = false;
    updatePlayBtn();
  }

  function togglePlay() {
    if (playing) { pauseIfPlaying(); return; }
    if (doneAll) { show(0, { auto: true }); return; }
    tStart = now();
    playing = true;
    updatePlayBtn();
  }

  function tick(ts) {
    if (playing && idx >= 0) {
      const e = tElapsed + (ts - tStart);
      const dur = DURATIONS[idx] || 8000;
      if (idx === ANIM_SLIDE && !animLocked) {
        const id = CYCLE[Math.floor(e / ANIM_CYCLE_MS) % CYCLE.length];
        if (id !== animId) setAnim(id);
      }
      segs[idx].style.setProperty('--p', Math.min(1, e / dur).toFixed(4));
      if (e >= dur) {
        if (idx < N - 1) { show(idx + 1, { auto: true }); }
        else { tElapsed = dur; playing = false; doneAll = true; updatePlayBtn(); }
      }
    }
    requestAnimationFrame(tick);
  }

  /* ---------- Animations : lecture des spritesheets 2D (cellules 256 px) ---------- */
  const animImgs = {};
  let animId = '';
  let animLocked = false;
  let animRunning = false;

  function ensureAnimImg(id) {
    if (animImgs[id]) return animImgs[id];
    const img = new Image();
    img.decoding = 'async';
    img.src = `assets/spritesheets/${id}.webp`;
    animImgs[id] = img;
    return img;
  }

  function fmtSeconds(ms) {
    return ms >= 1000 ? `${(ms / 1000).toFixed(1).replace('.', ',')} s` : `${ms} ms`;
  }

  function setAnim(id) {
    const a = ANIMS.find((x) => x.id === id) || ANIMS[0];
    animId = a.id;
    $('#animName').textContent = a.name;
    $('#animMeta').textContent = `${a.frames} images · ${a.fps} i/s · ${fmtSeconds(a.dur)}`;
    $('#animDesc').textContent = a.desc;
    canvas.setAttribute('aria-label', `Aperçu de l’animation ${a.name}`);
    $$('.chip', chipsEl).forEach((c) => {
      const on = c.dataset.id === a.id;
      c.classList.toggle('active', on);
      c.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    ensureAnimImg(a.id);
  }

  ANIMS.forEach((a) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.dataset.id = a.id;
    b.textContent = a.name;
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-selected', 'false');
    b.addEventListener('click', () => {
      animLocked = true;
      setAnim(a.id);
      pauseIfPlaying();
    });
    chipsEl.append(b);
  });

  function startAnim() {
    if (animRunning) return;
    animRunning = true;
    requestAnimationFrame(drawAnim);
  }
  function stopAnim() { animRunning = false; }

  function drawAnim(ts) {
    if (!animRunning) return;
    const a = ANIMS.find((x) => x.id === animId);
    const img = a && animImgs[a.id];
    if (img && img.complete && img.naturalWidth > 0) {
      const f = Math.floor((ts / 1000) * a.fps) % a.frames;
      const sx = (f % a.cols) * 256;
      const sy = Math.floor(f / a.cols) * 256;
      actx.clearRect(0, 0, 256, 256);
      actx.imageSmoothingEnabled = true;
      actx.imageSmoothingQuality = 'high';
      actx.drawImage(img, sx, sy, 256, 256, 0, 0, 256, 256);
    }
    requestAnimationFrame(drawAnim);
  }

  /* ---------- Commandes ---------- */
  btnPrev.addEventListener('click', prev);
  btnNext.addEventListener('click', next);
  btnPlay.addEventListener('click', togglePlay);
  btnReplay.addEventListener('click', () => show(0, { auto: true }));

  /* ---------- Gestes : glissement horizontal + appui sur les bords ---------- */
  let ptr = null;
  deck.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.target.closest('button, a')) return;
    ptr = { id: e.pointerId, x: e.clientX, y: e.clientY, t: now() };
  });
  deck.addEventListener('pointerup', (e) => {
    if (!ptr || e.pointerId !== ptr.id) return;
    const dx = e.clientX - ptr.x;
    const dy = e.clientY - ptr.y;
    const dt = now() - ptr.t;
    ptr = null;
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.15) {
      if (dx < 0) next(); else prev();
      return;
    }
    if (Math.abs(dx) < 10 && Math.abs(dy) < 10 && dt < 450) {
      const r = deck.getBoundingClientRect();
      const rel = (e.clientX - r.left) / r.width;
      if (rel > 0.68) next();
      else if (rel < 0.32) prev();
    }
  });
  deck.addEventListener('pointercancel', () => { ptr = null; });

  /* ---------- Clavier (ordinateur) ---------- */
  window.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const onControl = !!(e.target && e.target.closest && e.target.closest('button, a'));
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); next(); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); prev(); }
    else if (e.key === ' ' && !onControl) { e.preventDefault(); togglePlay(); }
    else if (e.key === 'Home') { e.preventDefault(); go(0); }
    else if (e.key === 'End') { e.preventDefault(); go(N - 1); }
  });

  /* ---------- Onglet caché : on met la lecture en pause ---------- */
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pauseIfPlaying();
  });

  /* ---------- Démarrage ---------- */
  show(0, { auto: !reduceMotion });
  requestAnimationFrame(tick);
})();
