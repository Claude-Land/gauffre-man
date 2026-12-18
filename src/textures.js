import * as THREE from 'three';
import { getBreadContour } from './bread.js';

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
  const t = new THREE.CanvasTexture(canvas);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = anisotropy;
  if (repeat) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
  }
  t.needsUpdate = true;
  return t;
}

function hexToRgb(hex) {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function addNoise(ctx, w, h, rnd, alpha = 16, size = 128) {
  const n = makeCanvas(size, size);
  const nctx = n.getContext('2d');
  const img = nctx.createImageData(size, size);
  for (let i = 0; i < size * size; i++) {
    const v = 90 + Math.floor(rnd() * 90);
    img.data[i * 4] = v;
    img.data[i * 4 + 1] = v;
    img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = alpha;
  }
  nctx.putImageData(img, 0, 0);
  ctx.save();
  ctx.globalCompositeOperation = 'overlay';
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(n, 0, 0, w, h);
  ctx.restore();
}

function blob(ctx, x, y, r, color, alpha, blur = 0) {
  ctx.save();
  if (blur) ctx.filter = `blur(${blur}px)`;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  const [R, G, B] = color.startsWith('#') ? hexToRgb(color) : color.match(/\d+/g).slice(0, 3).map(Number);
  g.addColorStop(0, `rgba(${R},${G},${B},${alpha})`);
  g.addColorStop(0.62, `rgba(${R},${G},${B},${alpha * 0.72})`);
  g.addColorStop(1, `rgba(${R},${G},${B},0)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* Bread slice face texture (toasted crumb + shallow waffle-iron grid) */
/* ------------------------------------------------------------------ */
function makeBreadFace() {
  const contour = getBreadContour(280);
  const b = contour.bounds;
  const W = 1024;
  const H = 1024;
  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d');
  const rnd = mulberry32(4177);
  const P = (x, y) => [
    ((x - b.xMin) / (b.xMax - b.xMin)) * W,
    (1 - (y - b.yMin) / (b.yMax - b.yMin)) * H,
  ];
  const silhouette = () => {
    const p = new Path2D();
    contour.pts.forEach((pt, i) => {
      const [cx, cy] = P(pt.x, pt.y);
      if (i === 0) p.moveTo(cx, cy);
      else p.lineTo(cx, cy);
    });
    p.closePath();
    return p;
  };
  const sil = silhouette();

  // 1. Base toast gradient (outside silhouette = crust colour)
  ctx.fillStyle = '#a85a22';
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.clip(sil);

  const g = ctx.createRadialGradient(W * 0.5, H * 0.44, W * 0.04, W * 0.5, H * 0.52, W * 0.66);
  g.addColorStop(0.0, '#f1b960');
  g.addColorStop(0.32, '#e7a248');
  g.addColorStop(0.62, '#d98c38');
  g.addColorStop(0.85, '#c5742b');
  g.addColorStop(1.0, '#ad5e24');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // 2. Warm toasted clouds (soft irregular browning)
  const clouds = ['#9b4818', '#ac5620', '#873a13', '#ffd892', '#f4b75e', '#a85320', '#bd6726'];
  for (let i = 0; i < 58; i++) {
    const x = (0.03 + 0.94 * rnd()) * W;
    const y = (0.03 + 0.94 * rnd()) * H;
    const r = 32 + rnd() * 98;
    blob(ctx, x, y, r, clouds[Math.floor(rnd() * clouds.length)], 0.17 + rnd() * 0.24, 15 + rnd() * 16);
  }
  // extra browning around the crown lobes and lower corners
  blob(ctx, W * 0.19, H * 0.16, 180, '#9c4918', 0.42, 28);
  blob(ctx, W * 0.81, H * 0.16, 180, '#9e4b19', 0.4, 28);
  blob(ctx, W * 0.12, H * 0.83, 160, '#994515', 0.4, 26);
  blob(ctx, W * 0.88, H * 0.83, 160, '#994515', 0.4, 26);
  // butter-golden centre glow
  blob(ctx, W * 0.5, H * 0.5, 330, '#ffdc95', 0.18, 40);
  blob(ctx, W * 0.47, H * 0.39, 165, '#ffe2a0', 0.12, 34);

  // 3. Shallow waffle-iron grid (square cells, low contrast)
  const linesX = [-0.44, -0.22, 0, 0.22, 0.44];
  const linesY = [-0.47, -0.235, 0, 0.235, 0.47];
  const drawLine = (x1, y1, x2, y2) => {
    const a = P(x1, y1);
    const bpt = P(x2, y2);
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(bpt[0], bpt[1]);
    ctx.stroke();
  };
  ctx.lineCap = 'round';
  const gridLines = [];
  for (const x of linesX) gridLines.push([x, -0.47, x, 0.47]);
  for (const y of linesY) gridLines.push([-0.44, y, 0.44, y]);

  // Wide, very soft pressed halo
  ctx.save();
  ctx.filter = 'blur(8px)';
  ctx.strokeStyle = 'rgba(104, 52, 19, 0.25)';
  ctx.lineWidth = 32;
  gridLines.forEach((l) => drawLine(...l));
  ctx.restore();
  // Slightly lighter pressed shoulder (edge catches the light)
  ctx.save();
  ctx.filter = 'blur(2.2px)';
  ctx.strokeStyle = 'rgba(255, 222, 156, 0.27)';
  ctx.lineWidth = 8;
  ctx.translate(3.5, 4.5);
  gridLines.forEach((l) => drawLine(...l));
  ctx.restore();
  // Shallow baked groove (soft, wide, low contrast)
  ctx.save();
  ctx.filter = 'blur(2.2px)';
  ctx.strokeStyle = 'rgba(100, 50, 20, 0.3)';
  ctx.lineWidth = 13;
  gridLines.forEach((l) => drawLine(...l));
  ctx.restore();
  // Faint centre of the groove
  ctx.save();
  ctx.filter = 'blur(0.9px)';
  ctx.strokeStyle = 'rgba(84, 40, 16, 0.16)';
  ctx.lineWidth = 4.2;
  gridLines.forEach((l) => drawLine(...l));
  ctx.restore();

  // Slight toasted tint inside each cell to make the grid feel pressed, not drawn
  for (let ix = 0; ix < 4; ix++) {
    for (let iy = 0; iy < 4; iy++) {
      const cx = (linesX[ix] + linesX[ix + 1]) / 2;
      const cy = (linesY[iy] + linesY[iy + 1]) / 2;
      const [px, py] = P(cx, cy);
      blob(ctx, px, py, 64, iy < 2 ? '#ffdfa0' : '#ffd189', 0.09, 22);
    }
  }

  // 4. Crumb pores / toast blisters
  for (let i = 0; i < 1080; i++) {
    const x = rnd() * W;
    const y = rnd() * H;
    const r = (i < 320 ? 0.6 + rnd() * 1.3 : 1.0 + rnd() * rnd() * 5.6);
    const dark = rnd() < 0.64;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rnd() * Math.PI);
    ctx.scale(1, 0.5 + rnd() * 0.65);
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r, 0, 0, Math.PI * 2);
    if (dark) {
      ctx.fillStyle = `rgba(78, 35, 12, ${0.09 + rnd() * 0.22})`;
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0.8, -0.8, r * 0.72, r * 0.55, 0, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 222, 158, ${0.06 + rnd() * 0.13})`;
      ctx.fill();
    } else {
      ctx.fillStyle = `rgba(255, 230, 174, ${0.06 + rnd() * 0.16})`;
      ctx.fill();
    }
    ctx.restore();
  }
  // larger irregular air pockets
  for (let i = 0; i < 26; i++) {
    const x = (0.1 + rnd() * 0.8) * W;
    const y = (0.1 + rnd() * 0.8) * H;
    ctx.save();
    ctx.filter = 'blur(0.8px)';
    ctx.translate(x, y);
    ctx.rotate(rnd() * Math.PI);
    ctx.beginPath();
    ctx.ellipse(0, 0, 4 + rnd() * 7, 2.2 + rnd() * 4, 0, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(92, 46, 18, ${0.11 + rnd() * 0.12})`;
    ctx.fill();
    ctx.restore();
  }

  // 5. Crust rim: soft dark-golden edge following the real silhouette
  const strokeSil = (width, style, blur, dx = 0, dy = 0) => {
    ctx.save();
    if (blur) ctx.filter = `blur(${blur}px)`;
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    ctx.lineJoin = 'round';
    ctx.translate(dx, dy);
    ctx.stroke(sil);
    ctx.restore();
  };
  strokeSil(112, 'rgba(110, 54, 18, 0.5)', 18);
  strokeSil(64, 'rgba(130, 63, 20, 0.68)', 6);
  strokeSil(30, 'rgba(150, 76, 25, 0.82)', 2);
  strokeSil(8, 'rgba(182, 99, 37, 0.82)', 1);
  // tiny baked highlights along the top inner crust
  ctx.save();
  ctx.filter = 'blur(5px)';
  ctx.strokeStyle = 'rgba(255, 212, 140, 0.26)';
  ctx.lineWidth = 10;
  ctx.translate(0, 14);
  ctx.stroke(sil);
  ctx.restore();

  // 6. Fine grain
  addNoise(ctx, W, H, rnd, 30, 160);

  // extra crusty mottles near rim
  for (let i = 0; i < 120; i++) {
    const p = contour.pts[Math.floor(rnd() * contour.pts.length)];
    const [cx, cy] = P(p.x * (0.84 + rnd() * 0.12), p.y * (0.84 + rnd() * 0.12));
    blob(ctx, cx, cy, 14 + rnd() * 32, rnd() < 0.58 ? '#964415' : '#ffd18a', 0.14 + rnd() * 0.15, 5);
  }

  ctx.restore();
  // soft overall edge falloff
  ctx.save();
  ctx.filter = 'blur(10px)';
  ctx.globalCompositeOperation = 'source-atop';
  ctx.restore();

  return canvasTexture(c, { srgb: true, anisotropy: 8 });
}

function makeBreadBump() {
  const contour = getBreadContour(280);
  const b = contour.bounds;
  const W = 1024;
  const H = 1024;
  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d');
  const rnd = mulberry32(991);
  const P = (x, y) => [
    ((x - b.xMin) / (b.xMax - b.xMin)) * W,
    (1 - (y - b.yMin) / (b.yMax - b.yMin)) * H,
  ];
  const sil = new Path2D();
  contour.pts.forEach((pt, i) => {
    const [cx, cy] = P(pt.x, pt.y);
    if (i === 0) sil.moveTo(cx, cy);
    else sil.lineTo(cx, cy);
  });
  sil.closePath();

  // mid grey base with lighter raised centre
  const g = ctx.createRadialGradient(W * 0.5, H * 0.46, 20, W * 0.5, H * 0.5, W * 0.62);
  g.addColorStop(0, '#bdbdbd');
  g.addColorStop(0.6, '#a2a2a2');
  g.addColorStop(1, '#777777');
  ctx.fillStyle = '#777';
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.clip(sil);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // soft undulation
  ctx.save();
  ctx.filter = 'blur(22px)';
  for (let i = 0; i < 32; i++) {
    const x = rnd() * W;
    const y = rnd() * H;
    const r = 40 + rnd() * 110;
    const v = rnd() < 0.5 ? 255 : 40;
    blob(ctx, x, y, r, `rgb(${v},${v},${v})`, 0.12 + rnd() * 0.1, 0);
  }
  ctx.restore();

  // shallow waffle grid grooves (darker = pressed down)
  const linesX = [-0.44, -0.22, 0, 0.22, 0.44];
  const linesY = [-0.47, -0.235, 0, 0.235, 0.47];
  const gridLines = [];
  for (const x of linesX) gridLines.push([x, -0.47, x, 0.47]);
  for (const y of linesY) gridLines.push([-0.44, y, 0.44, y]);
  const drawLine = (x1, y1, x2, y2) => {
    const a = P(x1, y1);
    const bpt = P(x2, y2);
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(bpt[0], bpt[1]);
    ctx.stroke();
  };
  ctx.save();
  ctx.lineCap = 'round';
  ctx.filter = 'blur(5px)';
  ctx.strokeStyle = 'rgba(22,22,22,0.66)';
  ctx.lineWidth = 28;
  gridLines.forEach((l) => drawLine(...l));
  ctx.filter = 'blur(2px)';
  ctx.strokeStyle = 'rgba(10,10,10,0.55)';
  ctx.lineWidth = 11;
  gridLines.forEach((l) => drawLine(...l));
  ctx.restore();

  // pores = pits, blisters = bumps
  for (let i = 0; i < 820; i++) {
    const x = rnd() * W;
    const y = rnd() * H;
    const r = 1 + rnd() * rnd() * 6.4;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rnd() * Math.PI);
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * 0.65, 0, 0, Math.PI * 2);
    if (rnd() < 0.64) ctx.fillStyle = `rgba(20,20,20,${0.16 + rnd() * 0.42})`;
    else ctx.fillStyle = `rgba(255,255,255,${0.14 + rnd() * 0.32})`;
    ctx.fill();
    ctx.restore();
  }
  // crust rim slightly raised / bumpy
  ctx.save();
  ctx.filter = 'blur(7px)';
  ctx.strokeStyle = 'rgba(245,245,245,0.34)';
  ctx.lineWidth = 46;
  ctx.lineJoin = 'round';
  ctx.stroke(sil);
  ctx.restore();
  ctx.save();
  ctx.filter = 'blur(3px)';
  ctx.strokeStyle = 'rgba(30,30,30,0.35)';
  ctx.lineWidth = 10;
  ctx.stroke(sil);
  ctx.restore();

  addNoise(ctx, W, H, rnd, 28, 180);
  ctx.restore();

  return canvasTexture(c, { srgb: false, anisotropy: 8 });
}

/* ------------------------------------------------------------------ */
/* Crust strip texture (side walls of the slice)                       */
/* ------------------------------------------------------------------ */
function makeCrustTextures() {
  const W = 512;
  const H = 256;
  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d');
  const rnd = mulberry32(2214);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0.0, '#bd7a3d');
  g.addColorStop(0.18, '#a95a22');
  g.addColorStop(0.5, '#974718');
  g.addColorStop(0.82, '#a95a22');
  g.addColorStop(1.0, '#bd7a3d');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 40; i++) {
    const x = rnd() * W;
    const y = rnd() * H;
    blob(ctx, x, y, 20 + rnd() * 55, i % 2 ? '#d88f48' : '#7f3d15', 0.22, 8);
  }
  for (let i = 0; i < 90; i++) {
    // horizontal flaky streaks along the crust
    ctx.save();
    ctx.filter = 'blur(0.6px)';
    ctx.strokeStyle = rnd() < 0.5 ? 'rgba(255,208,143,0.22)' : 'rgba(83,39,14,0.22)';
    ctx.lineWidth = 1 + rnd() * 2.2;
    const y = rnd() * H;
    const x = rnd() * W;
    const len = 20 + rnd() * 110;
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
  for (let i = 0; i < 50; i++) {
    blob(bctx, rnd() * W, rnd() * H, 15 + rnd() * 40, i % 2 ? '#ffffff' : '#101010', 0.2, 8);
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
  g.addColorStop(0, '#ffa3aa');
  g.addColorStop(0.35, '#fb8c99');
  g.addColorStop(0.7, '#ef7387');
  g.addColorStop(1, '#dd5d75');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // soft marbling
  for (let i = 0; i < 16; i++) {
    blob(ctx, rnd() * W, rnd() * H, 34 + rnd() * 70, i % 3 ? '#ffc9c4' : '#e1647b', 0.28, 12);
  }
  // wavy fat ribbons
  for (let i = 0; i < 9; i++) {
    const y0 = (i / 9) * H + (rnd() - 0.5) * 30;
    ctx.save();
    ctx.filter = 'blur(1.2px)';
    ctx.strokeStyle = `rgba(255, 226, 214, ${0.34 + rnd() * 0.28})`;
    ctx.lineWidth = 7 + rnd() * 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-20, y0);
    for (let x = 0; x <= W + 20; x += 36) {
      ctx.quadraticCurveTo(x + 18, y0 + Math.sin((x + i * 53) * 0.03) * 28 + (rnd() - 0.5) * 10, x + 36, y0 + Math.sin((x + 36 + i * 53) * 0.03) * 26);
    }
    ctx.stroke();
    ctx.restore();
  }
  // tiny pores
  for (let i = 0; i < 120; i++) {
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
  g.addColorStop(0, '#ffc43a');
  g.addColorStop(0.45, '#f6ad24');
  g.addColorStop(1, '#e89212');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 24; i++) {
    blob(ctx, rnd() * W, rnd() * H, 18 + rnd() * 46, i % 2 ? '#ffdc74' : '#dd860c', 0.24, 12);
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
  // tiny weave lines
  ctx.strokeStyle = 'rgba(60,60,60,0.15)';
  ctx.lineWidth = 1;
  for (let i = 0; i < S; i += 8) {
    ctx.beginPath();
    ctx.moveTo(0, i + 0.5);
    ctx.lineTo(S, i + 0.5);
    ctx.stroke();
  }
  for (let i = 0; i < S; i += 8) {
    ctx.beginPath();
    ctx.moveTo(i + 0.5, 0);
    ctx.lineTo(i + 0.5, S);
    ctx.stroke();
  }
  const t = canvasTexture(c, { srgb: false, repeat: true });
  return t;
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
  const t = canvasTexture(c, { srgb: true, anisotropy: 1 });
  return t;
}

function makeSteamTexture() {
  // simple soft vertical gradient for steam wisps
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
  const crust = makeCrustTextures();
  return {
    breadMap: makeBreadFace(),
    breadBump: makeBreadBump(),
    crustMap: crust.map,
    crustBump: crust.bump,
    hamMap: makeHamTexture(),
    cheeseMap: makeCheeseTexture(),
    grainBump: makeGrainBump(),
    blobShadow: makeBlobShadowTexture(),
    steam: makeSteamTexture(),
  };
}
