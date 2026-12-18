import * as THREE from 'three';
import { getBreadContour, WAFFLE_GRID } from './bread.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function canvasTexture(canvas, { srgb = true, repeat = false, anisotropy = 8 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function addNoise(ctx, w, h, rnd, amp = 20, alpha = 128) {
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rnd() - 0.5) * amp * 2;
    d[i] = Math.max(0, Math.min(255, d[i] + n));
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n));
  }
  ctx.putImageData(img, 0, 0);
}

function blob(ctx, x, y, r, color, alpha = 0.5, blur = 0) {
  ctx.save();
  if (blur > 0) ctx.filter = `blur(${blur}px)`;
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

/* ------------------------------------------------------------------ */
/* Waffle face texture : golden crust, 4 × 4 deep pockets              */
/* ------------------------------------------------------------------ */
function getGridPx(P) {
  const p0 = P(WAFFLE_GRID.xMin, WAFFLE_GRID.yMin);
  const p1 = P(WAFFLE_GRID.xMax, WAFFLE_GRID.yMax);
  const xL = WAFFLE_GRID.xLines.map((x) => P(x, 0)[0]);
  const yL = WAFFLE_GRID.yLines.map((y) => P(0, y)[1]).sort((a, b) => a - b);
  return { x0: p0[0], x1: p1[0], y0: Math.min(p0[1], p1[1]), y1: Math.max(p0[1], p1[1]), xL, yL };
}

function makeWaffleFace() {
  const contour = getBreadContour(280);
  const b = contour.bounds;
  const W = 1024;
  const H = 1024;
  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d');
  const rnd = mulberry32(9173);
  const sx = (W * 0.84) / (b.xMax - b.xMin);
  const sy = (H * 0.84) / (b.yMax - b.yMin);
  const cx = W / 2;
  const cy = H / 2;
  const mx = (b.xMin + b.xMax) / 2;
  const my = (b.yMin + b.yMax) / 2;
  const P = (x, y) => [cx + (x - mx) * sx, cy - (y - my) * sy];

  const sil = new Path2D();
  contour.pts.forEach((pt, i) => {
    const [x, y] = P(pt.x, pt.y);
    if (i === 0) sil.moveTo(x, y);
    else sil.lineTo(x, y);
  });
  sil.closePath();

  // Side/crust colour outside the silhouette (seen on the bevel edge)
  ctx.fillStyle = '#8b3f14';
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.clip(sil);

  // Golden waffle base
  const base = ctx.createRadialGradient(W * 0.5, H * 0.44, 30, W * 0.5, H * 0.5, W * 0.68);
  base.addColorStop(0.0, '#ffcc70');
  base.addColorStop(0.35, '#f0a83e');
  base.addColorStop(0.72, '#dd892a');
  base.addColorStop(1.0, '#c76d1f');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, W, H);

  // Toasted mottling
  ctx.save();
  ctx.filter = 'blur(18px)';
  for (let i = 0; i < 26; i++) {
    const x = rnd() * W;
    const y = rnd() * H;
    const r = 35 + rnd() * 90;
    blob(ctx, x, y, r, rnd() < 0.5 ? '#a94f18' : '#ffe0a0', 0.16 + rnd() * 0.12, 0);
  }
  ctx.restore();

  const g = getGridPx(P);
  const colW = (g.x1 - g.x0) / WAFFLE_GRID.cols;
  const rowH = (g.y1 - g.y0) / WAFFLE_GRID.rows;
  const pocketInset = Math.min(colW, rowH) * 0.118;
  const pocketR = Math.min(colW, rowH) * 0.16;

  // 4 × 4 recessed pockets
  for (let iy = 0; iy < WAFFLE_GRID.rows; iy++) {
    for (let ix = 0; ix < WAFFLE_GRID.cols; ix++) {
      const px = g.xL[ix] + pocketInset;
      const py = g.yL[iy] + pocketInset;
      const pw = g.xL[ix + 1] - g.xL[ix] - pocketInset * 2;
      const ph = g.yL[iy + 1] - g.yL[iy] - pocketInset * 2;

      ctx.save();
      roundRect(ctx, px, py, pw, ph, pocketR);
      ctx.shadowColor = 'rgba(57, 22, 4, 0.5)';
      ctx.shadowBlur = 20;
      ctx.shadowOffsetY = 6;
      const pg = ctx.createLinearGradient(px, py, px + pw, py + ph);
      pg.addColorStop(0.0, '#6f2e0c');
      pg.addColorStop(0.28, '#8a3b11');
      pg.addColorStop(0.62, '#a85217');
      pg.addColorStop(0.86, '#c16a1f');
      pg.addColorStop(1.0, '#d17c28');
      ctx.fillStyle = pg;
      ctx.fill();
      ctx.restore();

      // Inner shading : deep top-left, light bottom-right catch
      ctx.save();
      roundRect(ctx, px, py, pw, ph, pocketR);
      ctx.clip();
      const shade = ctx.createLinearGradient(px, py, px + pw, py + ph);
      shade.addColorStop(0.0, 'rgba(47, 17, 3, 0.72)');
      shade.addColorStop(0.35, 'rgba(69, 27, 5, 0.3)');
      shade.addColorStop(0.62, 'rgba(255, 196, 104, 0.04)');
      shade.addColorStop(0.86, 'rgba(255, 210, 130, 0.3)');
      shade.addColorStop(1.0, 'rgba(255, 226, 160, 0.36)');
      ctx.fillStyle = shade;
      ctx.fillRect(px, py, pw, ph);

      // Soft inner glow near the bottom edge
      const glow = ctx.createRadialGradient(px + pw * 0.72, py + ph * 0.82, 4, px + pw * 0.72, py + ph * 0.82, pw * 0.55);
      glow.addColorStop(0, 'rgba(255, 205, 120, 0.25)');
      glow.addColorStop(1, 'rgba(255, 205, 120, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(px, py, pw, ph);

      // Blisters and pores inside the pocket
      for (let k = 0; k < 18; k++) {
        const bx = px + rnd() * pw;
        const by = py + rnd() * ph;
        const r = 1.2 + rnd() * rnd() * 5.2;
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(rnd() * Math.PI);
        ctx.beginPath();
        ctx.ellipse(0, 0, r, r * 0.62, 0, 0, Math.PI * 2);
        ctx.fillStyle = rnd() < 0.7 ? `rgba(48, 18, 4, ${0.14 + rnd() * 0.26})` : `rgba(255, 214, 140, ${0.12 + rnd() * 0.22})`;
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      // Crisp rim highlight (bottom-right) and dark rim (top-left)
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      roundRect(ctx, px, py, pw, ph, pocketR);
      ctx.strokeStyle = 'rgba(65, 24, 4, 0.55)';
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(px + pocketR, py + ph - 3);
      ctx.lineTo(px + pw - pocketR, py + ph - 3);
      ctx.quadraticCurveTo(px + pw - 3, py + ph - 3, px + pw - 3, py + ph - pocketR);
      ctx.strokeStyle = 'rgba(255, 218, 142, 0.5)';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();
    }
  }

  // Raised golden grid ridges
  const drawRidge = (x1, y1, x2, y2, w) => {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // shadow under the ridge
    ctx.filter = 'blur(5px)';
    ctx.strokeStyle = 'rgba(72, 30, 6, 0.42)';
    ctx.lineWidth = w + 10;
    ctx.beginPath();
    ctx.moveTo(x1 + 2, y1 + 3);
    ctx.lineTo(x2 + 2, y2 + 3);
    ctx.stroke();
    ctx.filter = 'none';
    // main ridge
    const gr = ctx.createLinearGradient(x1 - w, y1 - w, x2 + w, y2 + w);
    gr.addColorStop(0.0, '#ffbc60');
    gr.addColorStop(0.35, '#f3a746');
    gr.addColorStop(0.75, '#df8c30');
    gr.addColorStop(1.0, '#c97824');
    ctx.strokeStyle = gr;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    // hot highlight
    ctx.strokeStyle = 'rgba(255, 224, 158, 0.62)';
    ctx.lineWidth = Math.max(2, w * 0.22);
    ctx.beginPath();
    ctx.moveTo(x1 - 1, y1 - 3);
    ctx.lineTo(x2 - 1, y2 - 3);
    ctx.stroke();
    ctx.restore();
  };

  const ridgeW = Math.min(colW, rowH) * 0.185;
  // outer border ridge (wider, it is the crispy edge of the waffle)
  drawRidge(g.x0, g.y0, g.x1, g.y0, ridgeW * 1.25);
  drawRidge(g.x0, g.y1, g.x1, g.y1, ridgeW * 1.25);
  drawRidge(g.x0, g.y0, g.x0, g.y1, ridgeW * 1.25);
  drawRidge(g.x1, g.y0, g.x1, g.y1, ridgeW * 1.25);
  // inner ridges
  for (let i = 1; i < WAFFLE_GRID.xLines.length - 1; i++) {
    drawRidge(g.xL[i], g.y0, g.xL[i], g.y1, ridgeW);
  }
  for (let i = 1; i < WAFFLE_GRID.yLines.length - 1; i++) {
    drawRidge(g.x0, g.yL[i], g.x1, g.yL[i], ridgeW);
  }

  // Fine pores & toasted speckles on the ridges
  for (let i = 0; i < 520; i++) {
    const x = rnd() * W;
    const y = rnd() * H;
    const r = 0.8 + rnd() * rnd() * 4.2;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rnd() * Math.PI);
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * 0.6, 0, 0, Math.PI * 2);
    ctx.fillStyle = rnd() < 0.62 ? `rgba(74, 30, 8, ${0.08 + rnd() * 0.18})` : `rgba(255, 232, 178, ${0.1 + rnd() * 0.2})`;
    ctx.fill();
    ctx.restore();
  }

  // Crispy scalloped rim
  const rim = (blur, color, width, off = 0) => {
    ctx.save();
    ctx.filter = blur ? `blur(${blur}px)` : 'none';
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineJoin = 'round';
    ctx.translate(off, off);
    ctx.stroke(sil);
    ctx.restore();
  };
  rim(10, 'rgba(255, 203, 112, 0.5)', 28, -5);
  rim(6, 'rgba(132, 59, 13, 0.46)', 18, 4);
  rim(2, 'rgba(110, 46, 10, 0.62)', 8, 0);
  rim(0, 'rgba(255, 220, 148, 0.45)', 3, -7);

  addNoise(ctx, W, H, rnd, 22, 128);
  ctx.restore();

  // Outer soft dark edge to separate from the crust wall
  ctx.save();
  ctx.filter = 'blur(4px)';
  ctx.strokeStyle = 'rgba(104, 44, 10, 0.72)';
  ctx.lineWidth = 7;
  ctx.join = 'round';
  ctx.stroke(sil);
  ctx.restore();

  return canvasTexture(c, { srgb: true, anisotropy: 8 });
}

function makeWaffleBump() {
  const contour = getBreadContour(280);
  const b = contour.bounds;
  const W = 1024;
  const H = 1024;
  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d');
  const rnd = mulberry32(3311);
  const sx = (W * 0.84) / (b.xMax - b.xMin);
  const sy = (H * 0.84) / (b.yMax - b.yMin);
  const cx = W / 2;
  const cy = H / 2;
  const mx = (b.xMin + b.xMax) / 2;
  const my = (b.yMin + b.yMax) / 2;
  const P = (x, y) => [cx + (x - mx) * sx, cy - (y - my) * sy];

  const sil = new Path2D();
  contour.pts.forEach((pt, i) => {
    const [x, y] = P(pt.x, pt.y);
    if (i === 0) sil.moveTo(x, y);
    else sil.lineTo(x, y);
  });
  sil.closePath();

  ctx.fillStyle = '#9a9a9a';
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.clip(sil);

  // Ridges level
  ctx.fillStyle = '#d6d6d6';
  ctx.fillRect(0, 0, W, H);

  // Gentle undulation
  ctx.save();
  ctx.filter = 'blur(22px)';
  for (let i = 0; i < 26; i++) {
    const x = rnd() * W;
    const y = rnd() * H;
    const r = 40 + rnd() * 100;
    const v = rnd() < 0.5 ? 255 : 40;
    blob(ctx, x, y, r, `rgb(${v},${v},${v})`, 0.12 + rnd() * 0.1, 0);
  }
  ctx.restore();

  const g = getGridPx(P);
  const colW = (g.x1 - g.x0) / WAFFLE_GRID.cols;
  const rowH = (g.y1 - g.y0) / WAFFLE_GRID.rows;
  const pocketInset = Math.min(colW, rowH) * 0.118;
  const pocketR = Math.min(colW, rowH) * 0.16;

  for (let iy = 0; iy < WAFFLE_GRID.rows; iy++) {
    for (let ix = 0; ix < WAFFLE_GRID.cols; ix++) {
      const px = g.xL[ix] + pocketInset;
      const py = g.yL[iy] + pocketInset;
      const pw = g.xL[ix + 1] - g.xL[ix] - pocketInset * 2;
      const ph = g.yL[iy + 1] - g.yL[iy] - pocketInset * 2;
      ctx.save();
      roundRect(ctx, px, py, pw, ph, pocketR);
      ctx.shadowColor = '#000';
      ctx.shadowBlur = 14;
      ctx.filter = 'blur(2px)';
      const pg = ctx.createLinearGradient(px, py, px + pw, py + ph);
      pg.addColorStop(0.0, '#181818');
      pg.addColorStop(0.3, '#343434');
      pg.addColorStop(0.7, '#5c5c5c');
      pg.addColorStop(1.0, '#7c7c7c');
      ctx.fillStyle = pg;
      ctx.fill();
      ctx.restore();
    }
  }

  // Ridges high
  const drawHi = (x1, y1, x2, y2, w) => {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#f2f2f2';
    ctx.lineWidth = w;
    ctx.filter = 'blur(2px)';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  };
  const ridgeW = Math.min(colW, rowH) * 0.185;
  drawHi(g.x0, g.y0, g.x1, g.y0, ridgeW * 1.25);
  drawHi(g.x0, g.y1, g.x1, g.y1, ridgeW * 1.25);
  drawHi(g.x0, g.y0, g.x0, g.y1, ridgeW * 1.25);
  drawHi(g.x1, g.y0, g.x1, g.y1, ridgeW * 1.25);
  for (let i = 1; i < WAFFLE_GRID.xLines.length - 1; i++) drawHi(g.xL[i], g.y0, g.xL[i], g.y1, ridgeW);
  for (let i = 1; i < WAFFLE_GRID.yLines.length - 1; i++) drawHi(g.x0, g.yL[i], g.x1, g.yL[i], ridgeW);

  // Pores
  for (let i = 0; i < 900; i++) {
    const x = rnd() * W;
    const y = rnd() * H;
    const r = 1 + rnd() * rnd() * 5.4;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rnd() * Math.PI);
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * 0.65, 0, 0, Math.PI * 2);
    ctx.fillStyle = rnd() < 0.6 ? `rgba(10,10,10,${0.2 + rnd() * 0.35})` : `rgba(255,255,255,${0.18 + rnd() * 0.3})`;
    ctx.fill();
    ctx.restore();
  }

  // Rim raised
  ctx.save();
  ctx.filter = 'blur(7px)';
  ctx.strokeStyle = 'rgba(250,250,250,0.72)';
  ctx.lineWidth = 42;
  ctx.lineJoin = 'round';
  ctx.stroke(sil);
  ctx.restore();
  ctx.save();
  ctx.filter = 'blur(3px)';
  ctx.strokeStyle = 'rgba(20,20,20,0.36)';
  ctx.lineWidth = 10;
  ctx.stroke(sil);
  ctx.restore();

  addNoise(ctx, W, H, rnd, 26, 128);
  ctx.restore();

  return canvasTexture(c, { srgb: false, anisotropy: 8 });
}

/* ------------------------------------------------------------------ */
/* Waffle crust strip texture (side walls)                             */
/* ------------------------------------------------------------------ */
function makeWaffleCrustTextures() {
  const W = 512;
  const H = 256;
  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d');
  const rnd = mulberry32(2214);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0.0, '#e9a449');
  g.addColorStop(0.16, '#d08430');
  g.addColorStop(0.46, '#b3601f');
  g.addColorStop(0.78, '#cf832f');
  g.addColorStop(1.0, '#e7a348');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 36; i++) {
    const x = rnd() * W;
    const y = rnd() * H;
    blob(ctx, x, y, 18 + rnd() * 46, i % 2 ? '#f0b55e' : '#8a3d12', 0.24, 8);
  }
  // Crispy layers along the edge
  for (let i = 0; i < 70; i++) {
    ctx.save();
    ctx.filter = 'blur(0.7px)';
    ctx.strokeStyle = rnd() < 0.5 ? 'rgba(255,214,140,0.3)' : 'rgba(86,36,8,0.32)';
    ctx.lineWidth = 1 + rnd() * 2.4;
    const y = rnd() * H;
    const x = rnd() * W;
    const len = 24 + rnd() * 120;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + len * 0.5, y + (rnd() - 0.5) * 10, x + len, y + (rnd() - 0.5) * 6);
    ctx.stroke();
    ctx.restore();
  }
  addNoise(ctx, W, H, rnd, 22, 128);
  const map = canvasTexture(c, { srgb: true, repeat: true });

  const bc = makeCanvas(W, H);
  const bctx = bc.getContext('2d');
  bctx.fillStyle = '#909090';
  bctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 40; i++) {
    blob(bctx, rnd() * W, rnd() * H, 14 + rnd() * 38, i % 2 ? '#ffffff' : '#101010', 0.2, 8);
  }
  addNoise(bctx, W, H, rnd, 28, 128);
  const bump = canvasTexture(bc, { srgb: false, repeat: true });
  return { map, bump };
}

/* ------------------------------------------------------------------ */
/* Ham / cheese / misc textures                                        */
/* ------------------------------------------------------------------ */
function makeHamTexture() {
  const W = 512;
  const H = 256;
  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d');
  const rnd = mulberry32(3331);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#ffb0b2');
  g.addColorStop(0.35, '#fb8f9c');
  g.addColorStop(0.7, '#ef7488');
  g.addColorStop(1, '#d95f77');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 16; i++) {
    blob(ctx, rnd() * W, rnd() * H, 34 + rnd() * 70, i % 3 ? '#ffd2c9' : '#e1647b', 0.28, 12);
  }
  for (let i = 0; i < 8; i++) {
    const y0 = (i / 8) * H + (rnd() - 0.5) * 30;
    ctx.save();
    ctx.filter = 'blur(1.2px)';
    ctx.strokeStyle = `rgba(255, 232, 220, ${0.34 + rnd() * 0.26})`;
    ctx.lineWidth = 6 + rnd() * 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-20, y0);
    for (let x = 0; x <= W + 20; x += 36) {
      ctx.quadraticCurveTo(x + 18, y0 + Math.sin((x + i * 53) * 0.03) * 28 + (rnd() - 0.5) * 10, x + 36, y0 + Math.sin((x + 36 + i * 53) * 0.03) * 26);
    }
    ctx.stroke();
    ctx.restore();
  }
  for (let i = 0; i < 110; i++) {
    ctx.beginPath();
    ctx.ellipse(rnd() * W, rnd() * H, 1 + rnd() * 3, 0.8 + rnd() * 1.8, rnd() * 3, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(160, 50, 76, ${0.08 + rnd() * 0.12})`;
    ctx.fill();
  }
  addNoise(ctx, W, H, rnd, 14, 128);
  return canvasTexture(c, { srgb: true, repeat: true });
}

function makeCheeseTexture() {
  const W = 256;
  const H = 256;
  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d');
  const rnd = mulberry32(552);
  const g = ctx.createLinearGradient(0, 0, 40, H);
  g.addColorStop(0, '#ffcf4d');
  g.addColorStop(0.45, '#f9b52a');
  g.addColorStop(1, '#ed9914');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 24; i++) {
    blob(ctx, rnd() * W, rnd() * H, 18 + rnd() * 46, i % 2 ? '#ffe28a' : '#dd860c', 0.24, 12);
  }
  for (let i = 0; i < 26; i++) {
    ctx.beginPath();
    ctx.ellipse(rnd() * W, rnd() * H, 1 + rnd() * 2.6, 1 + rnd() * 2, rnd() * 3, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(196, 112, 8, ${0.14 + rnd() * 0.14})`;
    ctx.fill();
  }
  addNoise(ctx, W, H, rnd, 12, 128);
  return canvasTexture(c, { srgb: true, repeat: true });
}

function makeRidgeTexture() {
  const W = 256;
  const H = 256;
  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d');
  const rnd = mulberry32(4417);
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0.0, '#e7a248');
  g.addColorStop(0.4, '#d88d34');
  g.addColorStop(0.75, '#c97b27');
  g.addColorStop(1.0, '#b96a1f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 26; i++) {
    blob(ctx, rnd() * W, rnd() * H, 12 + rnd() * 40, i % 2 ? '#f6bd68' : '#9f5018', 0.2, 8);
  }
  for (let i = 0; i < 140; i++) {
    ctx.beginPath();
    ctx.ellipse(rnd() * W, rnd() * H, 0.6 + rnd() * 2.2, 0.5 + rnd() * 1.6, rnd() * 3, 0, Math.PI * 2);
    ctx.fillStyle = rnd() < 0.6 ? `rgba(70, 28, 6, ${0.1 + rnd() * 0.2})` : `rgba(255, 224, 158, ${0.12 + rnd() * 0.22})`;
    ctx.fill();
  }
  addNoise(ctx, W, H, rnd, 16, 128);
  return canvasTexture(c, { srgb: true, repeat: true });
}

function makeGrainBump() {
  const S = 256;
  const c = makeCanvas(S, S);
  const ctx = c.getContext('2d');
  const rnd = mulberry32(808);
  const img = ctx.createImageData(S, S);
  for (let i = 0; i < S * S; i++) {
    const v = 128 + (rnd() - 0.5) * 55;
    img.data[i * 4] = v;
    img.data[i * 4 + 1] = v;
    img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  ctx.strokeStyle = 'rgba(60,60,60,0.15)';
  ctx.lineWidth = 1;
  for (let i = 0; i < S; i += 8) {
    ctx.beginPath();
    ctx.moveTo(0, i + 0.5);
    ctx.lineTo(S, i + 0.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i + 0.5, 0);
    ctx.lineTo(i + 0.5, S);
    ctx.stroke();
  }
  return canvasTexture(c, { srgb: false, repeat: true });
}

function makeBlobShadowTexture() {
  const S = 256;
  const c = makeCanvas(S, S);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(S / 2, S / 2, 2, S / 2, S / 2, S / 2);
  g.addColorStop(0, 'rgba(74, 32, 12, 0.52)');
  g.addColorStop(0.38, 'rgba(86, 40, 16, 0.34)');
  g.addColorStop(0.72, 'rgba(96, 47, 22, 0.12)');
  g.addColorStop(1, 'rgba(100, 50, 24, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  return canvasTexture(c, { srgb: true, anisotropy: 1 });
}

function makeSteamTexture() {
  const W = 64;
  const H = 256;
  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(255,255,255,0)');
  g.addColorStop(0.2, 'rgba(255,255,255,0.75)');
  g.addColorStop(0.8, 'rgba(255,255,255,0.6)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  return canvasTexture(c, { srgb: true, anisotropy: 1 });
}

export function createTextures() {
  const crust = makeWaffleCrustTextures();
  return {
    breadMap: makeWaffleFace(),
    breadBump: makeWaffleBump(),
    ridgeMap: makeRidgeTexture(),
    crustMap: crust.map,
    crustBump: crust.bump,
    hamMap: makeHamTexture(),
    cheeseMap: makeCheeseTexture(),
    grainBump: makeGrainBump(),
    blobShadow: makeBlobShadowTexture(),
    steam: makeSteamTexture(),
  };
}
