import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {
  getBreadContour,
  WAFFLE_GRID,
  WAFFLE_RIDGE_W,
  WAFFLE_FRAME_W,
  WAFFLE_WELL_DEPTH,
} from './bread.js';
import { createTextures } from './textures.js';

export const BODY_Y = 1.22;
const SPHERE_GEO = new THREE.SphereGeometry(1, 32, 24);
const SPHERE_LOW = new THREE.SphereGeometry(1, 20, 14);

/* ------------------------------------------------------------------ */
/* Geometry helpers                                                    */
/* ------------------------------------------------------------------ */
function rbox(w, h, d, r, seg = 5) {
  return new RoundedBoxGeometry(w, h, d, seg, Math.min(r, Math.min(w, h, d) * 0.48));
}

function extrude(shape, depth = 0.03, bevel = 0.018, bevelSegments = 4, curveSegments = 24) {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments,
    steps: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
    curveSegments,
  });
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  geo.translate(0, 0, -(bb.min.z + bb.max.z) / 2);
  geo.computeBoundingBox();
  return geo;
}

function normalizeUVFromPositions(geo) {
  geo.computeBoundingBox();
  const b = geo.boundingBox;
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(
      i,
      (pos.getX(i) - b.min.x) / (b.max.x - b.min.x),
      (pos.getY(i) - b.min.y) / (b.max.y - b.min.y)
    );
  }
  uv.needsUpdate = true;
}

function mesh(geo, mat, name = '') {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  if (name) m.name = name;
  return m;
}

function ellipsoid(mat, pos, scale, name = '', geo = SPHERE_GEO) {
  const m = mesh(geo, mat, name);
  m.position.set(pos[0], pos[1], pos[2]);
  if (Array.isArray(scale)) m.scale.set(scale[0], scale[1], scale[2]);
  else m.scale.setScalar(scale);
  return m;
}

function tubeMesh(points, radius, mat, { closed = false, caps = true, tubular = 0, radial = 12, name = '' } = {}) {
  const g = new THREE.Group();
  if (name) g.name = name;
  const curve = new THREE.CatmullRomCurve3(
    points.map((p) => (p.isVector3 ? p : new THREE.Vector3(p[0], p[1], p[2] || 0))),
    closed,
    'centripetal'
  );
  const seg = tubular || Math.max(24, points.length * 12);
  const tube = mesh(new THREE.TubeGeometry(curve, seg, radius, radial, closed), mat);
  g.add(tube);
  if (!closed && caps) {
    const first = curve.getPoint(0);
    const last = curve.getPoint(1);
    for (const p of [first, last]) {
      const c = mesh(SPHERE_GEO, mat);
      c.position.copy(p);
      c.scale.setScalar(radius);
      g.add(c);
    }
  }
  return g;
}

/* ------------------------------------------------------------------ */
/* Bread, filling, face, limbs                                         */
/* ------------------------------------------------------------------ */
function smoothNormalsByPosition(geo, tol = 1e-4) {
  const pos = geo.attributes.position;
  const buckets = new Map();
  const key = (i) =>
    `${Math.round(pos.getX(i) / tol)}_${Math.round(pos.getY(i) / tol)}_${Math.round(pos.getZ(i) / tol)}`;
  geo.computeVertexNormals();
  // accumulate area-weighted face normals per position bucket
  const idx = geo.index;
  const triCount = idx ? idx.count / 3 : pos.count / 3;
  const accum = new Map();
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  const n = new THREE.Vector3();
  for (let t = 0; t < triCount; t++) {
    const ia = idx ? idx.getX(t * 3) : t * 3;
    const ib = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
    const ic = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
    a.fromBufferAttribute(pos, ia);
    b.fromBufferAttribute(pos, ib);
    c.fromBufferAttribute(pos, ic);
    ab.subVectors(b, a);
    ac.subVectors(c, a);
    n.crossVectors(ab, ac); // area weighted
    const ks = [key(ia), key(ib), key(ic)];
    for (const k of ks) {
      if (!accum.has(k)) accum.set(k, new THREE.Vector3());
      accum.get(k).add(n);
    }
  }
  const out = geo.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    const v = accum.get(key(i));
    if (v && v.lengthSq() > 1e-14) {
      v.normalize();
      out.setXYZ(i, v.x, v.y, v.z);
    }
  }
  out.needsUpdate = true;
}

function makeCoreGeometry(contour, depth = 0.07, bevel = 0.012, inset = 0.975) {
  const shape = new THREE.Shape(contour.pts.map((p) => new THREE.Vector2(p.x * inset, p.y * inset)));
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
    curveSegments: 1,
  });
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  geo.translate(0, 0, -(bb.min.z + bb.max.z) / 2);
  smoothNormalsByPosition(geo, 2e-4);
  normalizeUVFromPositions(geo);
  geo.computeBoundingBox();
  return geo;
}

function makeProfileShape(points) {
  const curve = new THREE.CatmullRomCurve3(
    points.map(([f, y]) => new THREE.Vector3(f, y, 0)),
    true,
    'centripetal'
  );
  const pts = curve.getSpacedPoints(140);
  pts.pop();
  return new THREE.Shape(pts.map((p) => new THREE.Vector2(p.x, p.y)));
}

// Extrudes a side profile (forward, up) across the shoe width.
function makeProfileGeo(points, depth, bevelSize = 0.03, bevelThickness = 0.035) {
  const shape = makeProfileShape(points);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 5,
    steps: 1,
    bevelSize,
    bevelThickness,
    curveSegments: 1,
  });
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  geo.translate(0, 0, -(bb.min.z + bb.max.z) / 2);
  geo.rotateY(-Math.PI / 2);
  smoothNormalsByPosition(geo, 2e-4);
  normalizeUVFromPositions(geo);
  geo.computeBoundingBox();
  return geo;
}

function makeBreadGeometry(contour) {
  const shape = new THREE.Shape(contour.pts.map((p) => new THREE.Vector2(p.x, p.y)));
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelSegments: 8,
    steps: 1,
    bevelSize: 0.046,
    bevelThickness: 0.048,
    curveSegments: 1,
  });
  geo.computeBoundingBox();
  const bb0 = geo.boundingBox;
  geo.translate(0, 0, -(bb0.min.z + bb0.max.z) / 2);
  geo.computeBoundingBox();
  smoothNormalsByPosition(geo, 2e-4);

  // Re-map UVs by material group (0 = caps, 1 = side walls / bevel)
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const b = contour.bounds;
  const zMin = geo.boundingBox.min.z;
  const zMax = geo.boundingBox.max.z;
  const caps = [];
  const sides = [];
  geo.groups.forEach((g) => {
    if (g.materialIndex === 0) caps.push(g);
    else sides.push(g);
  });
  // Fallback if groups are absent or in unexpected order
  if (!caps.length) caps.push({ start: 0, count: pos.count });
  const sideRepeat = 3;
  for (const g of caps) {
    for (let i = g.start; i < g.start + g.count; i++) {
      uv.setXY(i, (pos.getX(i) - b.xMin) / (b.xMax - b.xMin), (pos.getY(i) - b.yMin) / (b.yMax - b.yMin));
    }
  }
  for (const g of sides) {
    for (let i = g.start; i < g.start + g.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const ang = Math.atan2(y - 0.01, x);
      uv.setXY(i, (ang / (Math.PI * 2) + 0.5) * sideRepeat, (z - zMin) / (zMax - zMin));
    }
  }
  uv.needsUpdate = true;
  geo.computeBoundingBox();
  return geo;
}

// Grille de gaufre en relief : cadre périphérique + 3 barres internes par axe.
// Les crêtes montent de toute la profondeur des alvéoles (WAFFLE_WELL_DEPTH), ce qui
// creuse réellement les 4 × 4 poches entre elles, y compris en vue rasante.
// Le groupe est construit face +Z ; pour l'arrière on le tourne de PI.
function buildWaffleGrid(M) {
  const g = new THREE.Group();
  g.name = 'WaffleGrid';
  const D = WAFFLE_WELL_DEPTH;
  const rw = WAFFLE_RIDGE_W;
  const fw = WAFFLE_FRAME_W;
  const grid = WAFFLE_GRID;
  const w = grid.xMax - grid.xMin;
  const h = grid.yMax - grid.yMin;
  const cx = (grid.xMin + grid.xMax) / 2;
  const cy = (grid.yMin + grid.yMax) / 2;
  const zV = D / 2 - 0.001;
  const zH = (D - 0.0012) / 2 - 0.001;
  // Cadre extérieur : ferme les alvéoles du pourtour.
  for (const x of [grid.xMin, grid.xMax]) {
    const bar = mesh(rbox(fw, h, D, fw * 0.4, 6), M.waffleRidge, 'WaffleFrameV');
    bar.position.set(x, cy, zV);
    g.add(bar);
  }
  for (const y of [grid.yMin, grid.yMax]) {
    const bar = mesh(rbox(w, fw, D - 0.0012, fw * 0.4, 6), M.waffleRidge, 'WaffleFrameH');
    bar.position.set(cx, y, zH);
    g.add(bar);
  }
  // Barres internes.
  for (let i = 1; i < grid.xLines.length - 1; i++) {
    const bar = mesh(rbox(rw, h, D, rw * 0.4, 6), M.waffleRidge, 'WaffleRidgeV');
    bar.position.set(grid.xLines[i], cy, zV);
    g.add(bar);
  }
  for (let i = 1; i < grid.yLines.length - 1; i++) {
    const bar = mesh(rbox(w, rw, D - 0.0012, rw * 0.4, 6), M.waffleRidge, 'WaffleRidgeH');
    bar.position.set(cx, grid.yLines[i], zH);
    g.add(bar);
  }
  return g;
}

function sampleOuterBand(contour, o) {
  const { pts, s } = contour;
  const n = pts.length;
  const steps = n;
  const widthSegs = o.widthSegs ?? 5;
  const positions = [];
  const uvs = [];
  const indices = [];
  const outerPoints = [];
  for (let i = 0; i <= steps; i++) {
    const idx = i % n;
    const p = pts[idx];
    const prev = pts[(idx - 1 + n) % n];
    const next = pts[(idx + 1) % n];
    const tx = next.x - prev.x;
    const ty = next.y - prev.y;
    const len = Math.hypot(tx, ty) || 1;
    const nx = -ty / len;
    const ny = tx / len;
    const si = i / steps;
    const outer =
      o.outerBase +
      o.outerAmp * (0.5 + 0.5 * Math.sin(2 * Math.PI * si * o.outerFreq + (o.outerPhase || 0))) +
      (o.lobeFn ? o.lobeFn(si) : 0);
    for (let j = 0; j <= widthSegs; j++) {
      const t = j / widthSegs;
      const r = o.inner + (outer - o.inner) * t;
      const x = p.x + nx * r;
      const y = p.y + ny * r;
      const z =
        o.zBase +
        o.waveAmp * Math.sin(2 * Math.PI * si * o.waveFreq + o.phase + t * 1.3) * (0.35 + 0.65 * t) +
        0.011 * Math.sin(2 * Math.PI * si * o.waveFreq * 1.9 + t * 4.6 + o.phase);
      positions.push(x, y, z);
      uvs.push(si * (o.uRepeat || 2), t);
      if (i === steps && j === widthSegs) outerPoints.push(new THREE.Vector3(x, y, z));
      if (j === widthSegs && i < steps) {
        // outerPoints filled below for i<steps
      }
    }
    if (i < steps) {
      const t = 1;
      const r = outer;
      outerPoints.push(
        new THREE.Vector3(
          p.x + nx * r,
          p.y + ny * r,
          o.zBase +
            o.waveAmp * Math.sin(2 * Math.PI * si * o.waveFreq + o.phase + t * 1.3) * (0.35 + 0.65 * t) +
            0.011 * Math.sin(2 * Math.PI * si * o.waveFreq * 1.9 + t * 4.6 + o.phase)
        )
      );
    }
  }
  const cols = widthSegs + 1;
  for (let i = 0; i < steps; i++) {
    for (let j = 0; j < widthSegs; j++) {
      const a = i * cols + j;
      const b = (i + 1) * cols + j;
      const c = (i + 1) * cols + j + 1;
      const d = i * cols + j + 1;
      indices.push(a, d, b, b, d, c);
    }
  }
  outerPoints.pop(); // remove duplicated seam point (we pushed one for i===steps)
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return { geo, outerPoints };
}

function makeRimGeometry(outerPoints, radius) {
  const curve = new THREE.CatmullRomCurve3(outerPoints, true, 'centripetal');
  return new THREE.TubeGeometry(curve, outerPoints.length, radius, 10, true);
}

function makeDripGeometry(w, h) {
  const s = new THREE.Shape();
  s.moveTo(-w * 0.3, 0);
  s.bezierCurveTo(-w * 0.3, -h * 0.28, -w * 0.54, -h * 0.58, -w * 0.52, -h * 0.8);
  s.bezierCurveTo(-w * 0.5, -h * 1.02, w * 0.5, -h * 1.02, w * 0.52, -h * 0.8);
  s.bezierCurveTo(w * 0.54, -h * 0.58, w * 0.3, -h * 0.28, w * 0.3, 0);
  s.closePath();
  const geo = extrude(s, 0.036, 0.026, 5, 20);
  normalizeUVFromPositions(geo);
  return geo;
}

function makeHeartGeo() {
  const s = new THREE.Shape();
  s.moveTo(0, 0.2);
  s.bezierCurveTo(0.16, 0.44, 0.64, 0.36, 0.64, 0.0);
  s.bezierCurveTo(0.64, -0.32, 0.28, -0.5, 0, -0.74);
  s.bezierCurveTo(-0.28, -0.5, -0.64, -0.32, -0.64, 0.0);
  s.bezierCurveTo(-0.64, 0.36, -0.16, 0.44, 0, 0.2);
  s.closePath();
  const geo = extrude(s, 0.14, 0.075, 5, 28);
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  geo.translate(-(bb.min.x + bb.max.x) / 2, -(bb.min.y + bb.max.y) / 2, 0);
  const h = bb.max.y - bb.min.y;
  geo.scale(1 / h, 1 / h, 1 / h);
  geo.computeBoundingBox();
  return geo;
}

function makeSparkleGeo() {
  const s = new THREE.Shape();
  const points = [];
  const N = 4;
  const outer = 1;
  const inner = 0.23;
  for (let i = 0; i < N * 2; i++) {
    const ang = (i / (N * 2)) * Math.PI * 2 + Math.PI / 2;
    const r = i % 2 === 0 ? outer : inner;
    points.push([Math.cos(ang) * r, Math.sin(ang) * r]);
  }
  // soft concave sparkle using quadratic curves toward the centre
  s.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i <= points.length; i++) {
    const p = points[i % points.length];
    const prev = points[(i - 1) % points.length];
    const mid = [prev[0] * 0.38, prev[1] * 0.38];
    s.quadraticCurveTo(prev[0] * 0.36, prev[1] * 0.36, p[0], p[1]);
  }
  s.closePath();
  const geo = extrude(s, 0.16, 0.06, 4, 12);
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  geo.translate(-(bb.min.x + bb.max.x) / 2, -(bb.min.y + bb.max.y) / 2, -(bb.min.z + bb.max.z) / 2);
  geo.scale(0.5, 0.5, 0.5);
  return geo;
}

function makeTearGeo() {
  const s = new THREE.Shape();
  s.moveTo(0, 0.56);
  s.bezierCurveTo(0.06, 0.28, 0.42, 0.08, 0.42, -0.18);
  s.bezierCurveTo(0.42, -0.42, 0.23, -0.56, 0, -0.56);
  s.bezierCurveTo(-0.23, -0.56, -0.42, -0.42, -0.42, -0.18);
  s.bezierCurveTo(-0.42, 0.08, -0.06, 0.28, 0, 0.56);
  s.closePath();
  const geo = extrude(s, 0.22, 0.1, 4, 20);
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  geo.translate(0, -(bb.min.y + bb.max.y) / 2, 0);
  const h = bb.max.y - bb.min.y;
  geo.scale(1 / h, 1 / h, 1 / h);
  geo.computeBoundingBox();
  return geo;
}

function makeZGeo() {
  const pts = [
    [-0.5, 0.5],
    [0.5, 0.5],
    [0.5, 0.24],
    [-0.1, 0.24],
    [-0.1, 0.24],
    [0.5, -0.24],
    [0.5, -0.5],
    [-0.5, -0.5],
    [-0.5, -0.24],
    [0.12, -0.24],
    [0.12, -0.24],
    [-0.5, 0.24],
  ];
  // Simplified clean Z outline
  const zpts = [
    [-0.5, 0.5],
    [0.5, 0.5],
    [0.5, 0.24],
    [-0.08, 0.24],
    [0.5, -0.24],
    [0.5, -0.5],
    [-0.5, -0.5],
    [-0.5, -0.24],
    [0.08, -0.24],
    [-0.5, 0.24],
  ];
  const s = new THREE.Shape(zpts.map(([x, y]) => new THREE.Vector2(x, y)));
  const geo = extrude(s, 0.24, 0.075, 4, 8);
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  geo.translate(-(bb.min.x + bb.max.x) / 2, -(bb.min.y + bb.max.y) / 2, -(bb.min.z + bb.max.z) / 2);
  geo.scale(0.5, 0.5, 0.5);
  return geo;
}

function makeMusicNote(mat) {
  const g = new THREE.Group();
  const headGeo = SPHERE_GEO;
  const head1 = ellipsoid(mat, [-0.1, -0.02, 0], [0.075, 0.055, 0.038], '', headGeo);
  head1.rotation.z = -0.35;
  const head2 = ellipsoid(mat, [0.12, 0.015, 0], [0.075, 0.055, 0.038], '', headGeo);
  head2.rotation.z = -0.35;
  g.add(head1, head2);
  const stem1 = mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.3, 10), mat);
  stem1.position.set(0.155, 0.135, 0);
  const stem2 = mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.3, 10), mat);
  stem2.position.set(-0.062, 0.1, 0);
  g.add(stem1, stem2);
  const beam = mesh(rbox(0.26, 0.06, 0.04, 0.025, 3), mat);
  beam.position.set(0.046, 0.285, 0);
  beam.rotation.z = -0.12;
  g.add(beam);
  return g;
}

/* ------------------------------------------------------------------ */
/* Materials                                                           */
/* ------------------------------------------------------------------ */
function createMaterials(tex) {
  const M = {};
  M.bread = new THREE.MeshPhysicalMaterial({
    map: tex.breadMap,
    bumpMap: tex.breadBump,
    bumpScale: 0.15,
    roughness: 0.56,
    metalness: 0,
    sheen: 0.48,
    sheenRoughness: 0.55,
    sheenColor: new THREE.Color('#ffd28c'),
    clearcoat: 0.06,
    clearcoatRoughness: 0.52,
    envMapIntensity: 0.85,
  });
  M.waffleRidge = new THREE.MeshPhysicalMaterial({
    map: tex.ridgeMap,
    color: new THREE.Color('#fff0d6'),
    bumpMap: tex.grainBump,
    bumpScale: 0.02,
    roughness: 0.48,
    metalness: 0,
    clearcoat: 0.16,
    clearcoatRoughness: 0.4,
    sheen: 0.35,
    sheenRoughness: 0.45,
    sheenColor: new THREE.Color('#ffe0a6'),
    envMapIntensity: 0.9,
  });
  M.butter = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#ffd23f'),
    roughness: 0.22,
    metalness: 0,
    clearcoat: 0.62,
    clearcoatRoughness: 0.18,
    sheen: 0.3,
    sheenRoughness: 0.3,
    sheenColor: new THREE.Color('#fff3b8'),
    emissive: new THREE.Color('#ffb300'),
    emissiveIntensity: 0.08,
    envMapIntensity: 1.0,
  });
  M.crust = new THREE.MeshPhysicalMaterial({
    map: tex.crustMap,
    bumpMap: tex.crustBump,
    bumpScale: 0.07,
    roughness: 0.5,
    metalness: 0,
    sheen: 0.25,
    sheenRoughness: 0.5,
    sheenColor: new THREE.Color('#ffc87d'),
    clearcoat: 0.12,
    clearcoatRoughness: 0.48,
    envMapIntensity: 0.8,
  });
  M.ham = new THREE.MeshPhysicalMaterial({
    map: tex.hamMap,
    roughness: 0.4,
    metalness: 0,
    sheen: 0.5,
    sheenRoughness: 0.35,
    sheenColor: new THREE.Color('#ffe1d9'),
    clearcoat: 0.12,
    clearcoatRoughness: 0.32,
    side: THREE.DoubleSide,
    envMapIntensity: 0.85,
  });
  M.hamRim = new THREE.MeshPhysicalMaterial({
    map: tex.hamMap,
    color: new THREE.Color('#ffe9e7'),
    roughness: 0.38,
    sheen: 0.4,
    sheenColor: new THREE.Color('#ffe5dd'),
    clearcoat: 0.16,
    clearcoatRoughness: 0.3,
  });
  M.cheese = new THREE.MeshPhysicalMaterial({
    map: tex.cheeseMap,
    roughness: 0.17,
    metalness: 0,
    clearcoat: 0.72,
    clearcoatRoughness: 0.15,
    sheen: 0.1,
    sheenColor: new THREE.Color('#fff0a8'),
    side: THREE.DoubleSide,
    envMapIntensity: 1.1,
  });
  M.limb = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#3e1c10'),
    roughness: 0.36,
    metalness: 0,
    clearcoat: 0.36,
    clearcoatRoughness: 0.35,
    bumpMap: tex.grainBump,
    bumpScale: 0.012,
    envMapIntensity: 0.8,
  });
  M.brow = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#34170c'),
    roughness: 0.42,
    clearcoat: 0.2,
    clearcoatRoughness: 0.4,
  });
  M.glove = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#ffeed7'),
    roughness: 0.62,
    metalness: 0,
    sheen: 0.4,
    sheenRoughness: 0.55,
    sheenColor: new THREE.Color('#ffe7c8'),
    bumpMap: tex.grainBump,
    bumpScale: 0.02,
    envMapIntensity: 0.55,
  });
  M.gloveCuff = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#f1d5b6'),
    roughness: 0.66,
    sheen: 0.3,
    sheenRoughness: 0.55,
    sheenColor: new THREE.Color('#ffe8cc'),
    bumpMap: tex.grainBump,
    bumpScale: 0.022,
  });
  M.shoeOrange = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#ee7d14'),
    roughness: 0.42,
    clearcoat: 0.18,
    clearcoatRoughness: 0.4,
    bumpMap: tex.grainBump,
    bumpScale: 0.018,
    envMapIntensity: 0.7,
  });
  M.shoeOrangeLight = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#f79422'),
    roughness: 0.44,
    clearcoat: 0.15,
    clearcoatRoughness: 0.4,
    bumpMap: tex.grainBump,
    bumpScale: 0.018,
  });
  M.shoeCream = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#fff1df'),
    roughness: 0.48,
    sheen: 0.25,
    sheenRoughness: 0.5,
    sheenColor: new THREE.Color('#fff0d8'),
    clearcoat: 0.1,
    clearcoatRoughness: 0.45,
    bumpMap: tex.grainBump,
    bumpScale: 0.012,
  });
  M.shoeSole = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#fff7ec'),
    roughness: 0.5,
    clearcoat: 0.08,
    clearcoatRoughness: 0.5,
    bumpMap: tex.grainBump,
    bumpScale: 0.01,
  });
  M.shoeGum = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#e3c198'),
    roughness: 0.62,
    bumpMap: tex.grainBump,
    bumpScale: 0.012,
  });
  M.eyeDark = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#28120b'),
    roughness: 0.07,
    metalness: 0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    envMapIntensity: 1.25,
  });
  M.eyeWhite = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#fffaf1'),
    roughness: 0.2,
    clearcoat: 0.5,
    clearcoatRoughness: 0.15,
  });
  M.highlight = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  M.highlightSoft = new THREE.MeshBasicMaterial({ color: 0xfff2dd, toneMapped: false });
  M.blush = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#ff9568'),
    roughness: 0.55,
    sheen: 0.45,
    sheenRoughness: 0.45,
    sheenColor: new THREE.Color('#ffc4a6'),
  });
  M.mouthDark = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#511511'),
    roughness: 0.62,
    clearcoat: 0.12,
    clearcoatRoughness: 0.5,
  });
  M.tongue = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#ff6f80'),
    roughness: 0.34,
    clearcoat: 0.35,
    clearcoatRoughness: 0.25,
    sheen: 0.25,
    sheenColor: new THREE.Color('#ffd2d5'),
  });
  M.teeth = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#fffaf0'),
    roughness: 0.3,
    clearcoat: 0.25,
    clearcoatRoughness: 0.25,
  });
  M.heart = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#ff3f55'),
    roughness: 0.16,
    clearcoat: 0.8,
    clearcoatRoughness: 0.15,
    clearcoatNormalScale: new THREE.Vector2(0.4, 0.4),
    envMapIntensity: 1.0,
  });
  M.heartPink = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#ff8598'),
    roughness: 0.18,
    clearcoat: 0.75,
    clearcoatRoughness: 0.16,
  });
  M.tear = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#63c8ff'),
    roughness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    emissive: new THREE.Color('#1e79a8'),
    emissiveIntensity: 0.18,
    envMapIntensity: 1.1,
  });
  M.gold = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#ffc837'),
    roughness: 0.26,
    metalness: 0.2,
    clearcoat: 0.5,
    clearcoatRoughness: 0.22,
    emissive: new THREE.Color('#ff9a00'),
    emissiveIntensity: 0.14,
  });
  M.angryRed = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#ff4a3b'),
    roughness: 0.32,
    clearcoat: 0.35,
    clearcoatRoughness: 0.3,
    emissive: new THREE.Color('#9c150b'),
    emissiveIntensity: 0.3,
  });
  M.note = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#6f371c'),
    roughness: 0.36,
    clearcoat: 0.32,
    clearcoatRoughness: 0.3,
  });
  M.zzz = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#5f3019'),
    roughness: 0.38,
    clearcoat: 0.3,
    clearcoatRoughness: 0.3,
  });
  M.pillow = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#ffe8d2'),
    roughness: 0.8,
    metalness: 0,
    sheen: 0.8,
    sheenRoughness: 0.55,
    sheenColor: new THREE.Color('#ffe9d2'),
    bumpMap: tex.grainBump,
    bumpScale: 0.035,
    envMapIntensity: 0.5,
  });
  M.pillowPiping = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#f0c69f'),
    roughness: 0.78,
    sheen: 0.5,
    sheenRoughness: 0.5,
    sheenColor: new THREE.Color('#ffe9d2'),
  });
  M.plate = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#fffaf1'),
    roughness: 0.22,
    clearcoat: 0.45,
    clearcoatRoughness: 0.2,
  });
  M.plateRim = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#f7b45a'),
    roughness: 0.3,
    clearcoat: 0.35,
    clearcoatRoughness: 0.25,
  });
  M.steam = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
    toneMapped: false,
  });
  M.crumb = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#e2a04f'),
    roughness: 0.75,
    bumpMap: tex.grainBump,
    bumpScale: 0.04,
  });
  M.dust = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#f4d5b0'),
    roughness: 0.92,
    sheen: 0.3,
    sheenRoughness: 0.7,
    sheenColor: new THREE.Color('#ffe5cb'),
    envMapIntensity: 0.45,
  });
  M.confetti = ['#ff4b55', '#ff8ea0', '#ffc83d', '#ff9a2f', '#ff6f61', '#ffe9c7'].map(
    (c) =>
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(c),
        roughness: 0.32,
        clearcoat: 0.3,
        clearcoatRoughness: 0.3,
        side: THREE.DoubleSide,
      })
  );
  return M;
}

/* ------------------------------------------------------------------ */
/* Sneaker                                                             */
/* ------------------------------------------------------------------ */
function buildShoe(M) {
  const g = new THREE.Group();

  // ---- Sole assembly (ground at local y = -0.30) ----
  const gum = mesh(rbox(0.398, 0.055, 0.668, 0.028, 5), M.shoeGum, 'Outsole');
  gum.position.set(0, -0.2725, 0.09);
  const sole = mesh(rbox(0.405, 0.09, 0.676, 0.044, 6), M.shoeSole, 'Midsole');
  sole.position.set(0, -0.21, 0.09);
  g.add(gum, sole);

  // ---- Sneaker upper: smooth side-profile extrusion ----
  // Main orange body
  const upperProfile = [
    [-0.205, -0.192],
    [-0.238, -0.145],
    [-0.228, -0.082],
    [-0.178, -0.024],
    [-0.1, 0.012],
    [-0.018, -0.024],
    [0.07, -0.06],
    [0.17, -0.086],
    [0.27, -0.1],
    [0.345, -0.13],
    [0.392, -0.174],
    [0.375, -0.195],
    [0.18, -0.195],
    [0.0, -0.195],
    [-0.12, -0.195],
  ];
  const upper = mesh(makeProfileGeo(upperProfile, 0.245, 0.034, 0.042), M.shoeOrange, 'ShoeUpper');
  g.add(upper);

  // Cream rubber toe cap wrapping around the front
  const toeProfile = [
    [0.208, -0.205],
    [0.222, -0.136],
    [0.262, -0.1],
    [0.325, -0.11],
    [0.38, -0.142],
    [0.406, -0.186],
    [0.382, -0.209],
    [0.31, -0.2],
    [0.238, -0.2],
  ];
  const toeCap = mesh(makeProfileGeo(toeProfile, 0.245, 0.031, 0.048), M.shoeCream, 'ToeCap');
  g.add(toeCap);
  // rounded rubber toe bumper so the front view reads as a soft sneaker toe box
  const toeDome = ellipsoid(M.shoeCream, [0, -0.176, 0.305], [0.156, 0.086, 0.128], 'ToeBumper');
  g.add(toeDome);

  // Cream heel counter wrapping the back
  const heelProfile = [
    [-0.212, -0.205],
    [-0.25, -0.152],
    [-0.24, -0.086],
    [-0.19, -0.028],
    [-0.122, -0.018],
    [-0.078, -0.072],
    [-0.075, -0.14],
    [-0.095, -0.2],
  ];
  const heelCounter = mesh(makeProfileGeo(heelProfile, 0.245, 0.03, 0.047), M.shoeCream, 'HeelCounter');
  g.add(heelCounter);

  // Padded collar rim + dark opening
  const collarRim = mesh(new THREE.TorusGeometry(0.096, 0.027, 14, 40), M.shoeCream, 'CollarRim');
  collarRim.rotation.x = Math.PI / 2;
  collarRim.position.set(0, -0.012, -0.088);
  collarRim.scale.set(1.0, 1.0, 1.14);
  g.add(collarRim);
  const hole = ellipsoid(M.limb, [0, -0.012, -0.088], [0.088, 0.03, 0.102], 'ShoeHole');
  g.add(hole);

  // Orange tongue rising from the instep
  const tongue = mesh(rbox(0.155, 0.055, 0.235, 0.028, 5), M.shoeOrangeLight, 'Tongue');
  tongue.position.set(0, -0.035, 0.025);
  tongue.rotation.x = 0.5;
  g.add(tongue);

  // Cream laces across the tongue
  const lacePositions = [
    [0.016, -0.045, 0.152],
    [-0.013, 0.025, 0.152],
    [-0.043, 0.095, 0.15],
  ];
  for (const [y, z, len] of lacePositions) {
    const lace = mesh(new THREE.CapsuleGeometry(0.017, len, 6, 12), M.shoeCream, 'Lace');
    lace.rotation.z = Math.PI / 2;
    lace.position.set(0, y, z);
    g.add(lace);
  }

  // Cream side stripes over the orange midfoot
  for (const sx of [-1, 1]) {
    const stripe = mesh(rbox(0.034, 0.056, 0.235, 0.028, 5), M.shoeCream, 'SideStripe');
    stripe.position.set(sx * 0.15, -0.116, 0.07);
    stripe.rotation.x = 0.28;
    g.add(stripe);
  }

  // Orange heel pull-tab
  const tab = mesh(rbox(0.088, 0.075, 0.032, 0.016, 4), M.shoeOrangeLight, 'HeelTab');
  tab.position.set(0, -0.045, -0.23);
  tab.rotation.x = -0.32;
  g.add(tab);

  return g;
}

/* ------------------------------------------------------------------ */
/* Glove                                                               */
/* ------------------------------------------------------------------ */
function buildGlove(M, sideSign) {
  // Returns { root, setMode(mode) }. Hand points down (-Y) by default.
  const root = new THREE.Group();
  // cuff
  const cuff = mesh(new THREE.TorusGeometry(0.07, 0.038, 16, 36), M.gloveCuff);
  cuff.rotation.x = Math.PI / 2;
  cuff.position.set(0, 0.005, 0);
  cuff.scale.set(1.02, 1.0, 0.96);
  root.add(cuff);
  const cuffBand = mesh(new THREE.TorusGeometry(0.074, 0.017, 12, 36), M.glove);
  cuffBand.rotation.x = Math.PI / 2;
  cuffBand.position.set(0, -0.028, 0);
  root.add(cuffBand);

  // palm
  const palm = ellipsoid(M.glove, [0, -0.112, 0], [0.146, 0.14, 0.108], 'Palm');
  root.add(palm);

  // three chubby sausage fingers
  const fingers = new THREE.Group();
  const fingerX = [-0.079, 0, 0.079];
  const fingerTilt = [-0.24, 0, 0.24];
  for (let i = 0; i < 3; i++) {
    const fg = new THREE.Group();
    fg.position.set(fingerX[i], -0.185, 0.006);
    fg.rotation.z = fingerTilt[i];
    const f = mesh(new THREE.CapsuleGeometry(0.047, 0.05, 8, 18), M.glove);
    f.position.y = -0.062;
    fg.add(f);
    fingers.add(fg);
  }
  root.add(fingers);

  // thumb (relaxed, diagonal)
  const thumbSide = sideSign < 0 ? 1 : -1;
  const thumb = new THREE.Group();
  thumb.position.set(thumbSide * 0.1, -0.08, 0.032);
  thumb.rotation.z = thumbSide * 0.72;
  const thumbMesh = mesh(new THREE.CapsuleGeometry(0.05, 0.06, 8, 18), M.glove);
  thumbMesh.position.y = -0.062;
  thumb.add(thumbMesh);
  root.add(thumb);

  // knuckles for fist mode
  const knuckles = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const k = ellipsoid(M.glove, [fingerX[i] * 0.86, -0.112, 0.083], [0.042, 0.045, 0.032]);
    knuckles.add(k);
  }
  knuckles.visible = false;
  root.add(knuckles);

  // thumbs-up mesh: extends past the fist along local -Y, so when the forearm is
  // raised (hand local -Y pointing up) the thumb sticks up above the fist.
  const thumbUp = new THREE.Group();
  const tu = mesh(new THREE.CapsuleGeometry(0.055, 0.125, 9, 20), M.glove, 'ThumbUp');
  tu.position.set(0.012, -0.298, 0.04);
  tu.rotation.z = -0.08;
  thumbUp.add(tu);
  // soft base blending the raised thumb into the fist
  const tuBase = ellipsoid(M.glove, [0.005, -0.185, 0.035], [0.066, 0.06, 0.06]);
  thumbUp.add(tuBase);
  thumbUp.visible = false;
  root.add(thumbUp);

  function setMode(mode) {
    if (mode === 'fist') {
      fingers.visible = false;
      thumb.visible = false;
      knuckles.visible = true;
      thumbUp.visible = false;
      palm.scale.set(0.146, 0.14, 0.11);
    } else if (mode === 'thumbUp') {
      fingers.visible = false;
      thumb.visible = false;
      knuckles.visible = true;
      thumbUp.visible = true;
      palm.scale.set(0.148, 0.142, 0.112);
    } else if (mode === 'point') {
      fingers.visible = true;
      fingers.children.forEach((fg, i) => {
        fg.visible = i === 1;
      });
      thumb.visible = true;
      knuckles.visible = false;
      thumbUp.visible = false;
    } else {
      // open
      fingers.visible = true;
      fingers.children.forEach((fg) => (fg.visible = true));
      thumb.visible = true;
      knuckles.visible = false;
      thumbUp.visible = false;
    }
  }
  setMode('open');
  return { root, setMode };
}

/* ------------------------------------------------------------------ */
/* Face                                                               */
/* ------------------------------------------------------------------ */
function buildFace(M, G, zHalf, sliceZ, contour) {
  const face = new THREE.Group();
  face.name = 'Face';
  face.position.set(0, 0.01, sliceZ + zHalf + 0.008);

  const EYE_X = 0.208;
  const EYE_Y = 0.115;
  const EYE_RX = 0.087;
  const EYE_RY = 0.126;
  const eyes = [];
  for (const sx of [-1, 1]) {
    const eg = new THREE.Group();
    eg.name = sx < 0 ? 'Eye_L' : 'Eye_R';
    eg.position.set(sx * EYE_X, EYE_Y, 0.012);
    const white = ellipsoid(M.eyeWhite, [0, 0, 0.012], [0.106, 0.143, 0.046], 'Sclera');
    white.castShadow = false;
    white.visible = false;
    eg.add(white);

    const ball = new THREE.Group();
    ball.position.set(0, 0, 0.024);
    ball.name = sx < 0 ? 'EyeBall_L' : 'EyeBall_R';
    const dark = ellipsoid(M.eyeDark, [0, 0, 0], [EYE_RX, EYE_RY, 0.052], 'Pupil');
    dark.castShadow = false;
    ball.add(dark);
    const hl1 = ellipsoid(M.highlight, [-0.032, 0.051, 0.055], [0.027, 0.035, 0.019], 'Highlight');
    hl1.castShadow = false;
    hl1.receiveShadow = false;
    const hl2 = ellipsoid(M.highlightSoft, [0.031, -0.038, 0.056], [0.012, 0.016, 0.011], 'Highlight2');
    hl2.castShadow = false;
    hl2.receiveShadow = false;
    ball.add(hl1, hl2);

    const glint = mesh(G.sparkle, M.highlight, 'Glint');
    glint.castShadow = false;
    glint.scale.set(0.048, 0.048, 0.03);
    glint.position.set(0.046, 0.022, 0.05);
    glint.visible = false;
    ball.add(glint);
    eg.add(ball);

    // closed happy arc (∩)
    const arc = tubeMesh(
      [
        [-0.092, -0.008, 0],
        [-0.05, 0.056, 0],
        [0, 0.078, 0],
        [0.05, 0.056, 0],
        [0.092, -0.008, 0],
      ],
      0.027,
      M.brow,
      { tubular: 40, radial: 12, name: 'EyeArc' }
    );
    arc.position.z = 0.048;
    arc.visible = false;
    eg.add(arc);

    // heart eye
    const heartG = new THREE.Group();
    const heartMesh = mesh(G.heart, M.heart, 'HeartEye');
    heartMesh.scale.set(0.086, 0.09, 0.036);
    heartG.add(heartMesh);
    const heartHl = ellipsoid(M.highlight, [-0.034, 0.028, 0.03], [0.017, 0.021, 0.012]);
    heartHl.castShadow = false;
    heartG.add(heartHl);
    heartG.position.set(0, 0, 0.052);
    heartG.visible = false;
    eg.add(heartG);

    eg.userData = { white, ball, arc, heartG, glint, dark, base: { x: sx * EYE_X, y: EYE_Y }, sx };
    face.add(eg);
    eyes.push(eg);
  }

  // Eyebrows
  const brows = [];
  for (const sx of [-1, 1]) {
    const bg = new THREE.Group();
    bg.name = sx < 0 ? 'Brow_L' : 'Brow_R';
    bg.position.set(sx * 0.208, 0.31, 0.058);
    const tube = tubeMesh(
      [
        [-0.082, -0.008, 0],
        [-0.032, 0.02, 0],
        [0.032, 0.02, 0],
        [0.082, -0.008, 0],
      ],
      0.025,
      M.brow,
      { tubular: 32, radial: 12, name: 'BrowTube' }
    );
    bg.add(tube);
    bg.userData = { sx, baseX: sx * 0.208, baseY: 0.31, baseZ: 0.058, tube };
    face.add(bg);
    brows.push(bg);
  }

  // Cheeks
  const cheeks = [];
  for (const sx of [-1, 1]) {
    const c = ellipsoid(M.blush, [sx * 0.362, -0.048, 0.018], [0.078, 0.05, 0.023], sx < 0 ? 'Cheek_L' : 'Cheek_R');
    c.castShadow = false;
    face.add(c);
    cheeks.push(c);
  }

  // Mouths
  const mouthAnchor = new THREE.Group();
  mouthAnchor.name = 'MouthAnchor';
  mouthAnchor.position.set(0, -0.145, 0.03);
  face.add(mouthAnchor);
  const mouths = {};

  // -- open smile
  {
    const g = new THREE.Group();
    const s = new THREE.Shape();
    s.moveTo(-0.19, 0.035);
    s.quadraticCurveTo(-0.095, 0.012, 0, 0.004);
    s.quadraticCurveTo(0.095, 0.012, 0.19, 0.035);
    s.bezierCurveTo(0.185, -0.035, 0.11, -0.155, 0, -0.188);
    s.bezierCurveTo(-0.11, -0.155, -0.185, -0.035, -0.19, 0.035);
    s.closePath();
    g.add(mesh(extrude(s, 0.03, 0.02, 5, 26), M.mouthDark, 'MouthCavity'));
    // tongue
    const ts = new THREE.Shape();
    ts.moveTo(-0.1, 0);
    ts.bezierCurveTo(-0.096, -0.052, -0.048, -0.083, 0, -0.083);
    ts.bezierCurveTo(0.048, -0.083, 0.096, -0.052, 0.1, 0);
    ts.closePath();
    const tongue = mesh(extrude(ts, 0.022, 0.015, 4, 20), M.tongue, 'Tongue');
    tongue.position.set(0.006, -0.092, 0.046);
    g.add(tongue);
    // two little front teeth
    const teeth = mesh(rbox(0.132, 0.034, 0.022, 0.014, 4), M.teeth, 'Teeth');
    teeth.position.set(0, 0.008, 0.045);
    g.add(teeth);
    const toothGap = mesh(rbox(0.007, 0.031, 0.022, 0.004, 2), M.mouthDark);
    toothGap.position.set(0, 0.007, 0.058);
    g.add(toothGap);
    mouths.smileOpen = g;
  }

  // -- closed smile
  {
    const g = new THREE.Group();
    const t = tubeMesh(
      [
        [-0.155, 0.026, 0],
        [-0.085, -0.045, 0],
        [0, -0.076, 0],
        [0.085, -0.045, 0],
        [0.155, 0.026, 0],
      ],
      0.027,
      M.mouthDark,
      { tubular: 44, radial: 12, name: 'SmileClosed' }
    );
    g.add(t);
    mouths.smileClosed = g;
  }

  // -- proud grin with a small tooth
  {
    const g = new THREE.Group();
    const t = tubeMesh(
      [
        [-0.165, 0.03, 0],
        [-0.092, -0.048, 0],
        [0, -0.082, 0],
        [0.092, -0.048, 0],
        [0.165, 0.03, 0],
      ],
      0.027,
      M.mouthDark,
      { tubular: 44, radial: 12, name: 'SmileProud' }
    );
    const tooth = mesh(rbox(0.075, 0.042, 0.03, 0.016, 4), M.teeth, 'ProudTooth');
    tooth.position.set(0.055, -0.056, 0.002);
    tooth.rotation.z = -0.2;
    g.add(t, tooth);
    mouths.smileProud = g;
  }

  // -- surprised O
  {
    const g = new THREE.Group();
    const s = new THREE.Shape();
    s.absellipse(0, 0, 0.084, 0.108, 0, Math.PI * 2, false, 0);
    g.add(mesh(extrude(s, 0.03, 0.02, 5, 28), M.mouthDark, 'MouthO'));
    const tongue = mesh(extrude(new THREE.Shape().absellipse(0, 0, 0.048, 0.038, 0, Math.PI * 2, false, 0), 0.02, 0.012, 4, 20), M.tongue, 'TongueO');
    tongue.position.set(0, -0.055, 0.045);
    g.add(tongue);
    mouths.oMouth = g;
  }

  // -- angry shout with clenched teeth
  {
    const g = new THREE.Group();
    const s = new THREE.Shape();
    s.moveTo(-0.17, 0.008);
    s.quadraticCurveTo(0, 0.088, 0.17, 0.008);
    s.bezierCurveTo(0.165, -0.06, 0.085, -0.125, 0, -0.138);
    s.bezierCurveTo(-0.085, -0.125, -0.165, -0.06, -0.17, 0.008);
    s.closePath();
    g.add(mesh(extrude(s, 0.03, 0.02, 5, 24), M.mouthDark, 'MouthAngry'));
    const teeth = mesh(rbox(0.172, 0.038, 0.022, 0.013, 4), M.teeth, 'AngryTeeth');
    teeth.position.set(0, 0.024, 0.045);
    g.add(teeth);
    const gap = mesh(rbox(0.007, 0.033, 0.024, 0.004, 2), M.mouthDark);
    gap.position.set(0, 0.023, 0.058);
    g.add(gap);
    mouths.angryMouth = g;
  }

  // -- sad frown
  {
    const g = new THREE.Group();
    g.add(
      tubeMesh(
        [
          [-0.138, 0.058, 0],
          [-0.074, -0.004, 0],
          [0, -0.042, 0],
          [0.074, -0.004, 0],
          [0.138, 0.058, 0],
        ],
        0.028,
        M.mouthDark,
        { tubular: 40, radial: 12, name: 'Frown' }
      )
    );
    mouths.frown = g;
  }

  // -- tired wavy mouth
  {
    const g = new THREE.Group();
    g.add(
      tubeMesh(
        [
          [-0.092, 0.0, 0],
          [-0.045, -0.022, 0],
          [0, 0.0, 0],
          [0.045, 0.018, 0],
          [0.092, -0.006, 0],
        ],
        0.025,
        M.mouthDark,
        { tubular: 40, radial: 12, name: 'TiredMouth' }
      )
    );
    mouths.tiredMouth = g;
  }

  // -- mischievous smirk with tongue tip
  {
    const g = new THREE.Group();
    g.add(
      tubeMesh(
        [
          [-0.128, 0.02, 0],
          [-0.04, -0.036, 0],
          [0.045, -0.052, 0],
          [0.105, -0.02, 0],
          [0.15, 0.058, 0],
        ],
        0.027,
        M.mouthDark,
        { tubular: 44, radial: 12, name: 'Smirk' }
      )
    );
    const tongue = ellipsoid(M.tongue, [0.092, -0.072, 0.006], [0.05, 0.06, 0.032], 'TongueTip');
    tongue.rotation.z = -0.35;
    g.add(tongue);
    mouths.smirk = g;
  }

  Object.entries(mouths).forEach(([name, g]) => {
    g.name = `Mouth_${name}`;
    g.visible = false;
    mouthAnchor.add(g);
  });

  // Tears (attached to the face so they follow the character)
  const tears = [];
  for (const sx of [-1, 1]) {
    const tg = new THREE.Group();
    tg.name = sx < 0 ? 'Tear_L' : 'Tear_R';
    tg.position.set(sx * 0.19, -0.03, 0.085);
    const tm = mesh(G.tear, M.tear, 'TearDrop');
    tm.scale.set(0.052, 0.066, 0.024);
    tm.castShadow = false;
    tg.add(tm);
    tg.visible = false;
    face.add(tg);
    tears.push(tg);
  }

  return { face, eyes, brows, cheeks, mouthAnchor, mouths, tears };
}

/* ------------------------------------------------------------------ */
/* Props                                                               */
/* ------------------------------------------------------------------ */
function buildMiniWaffle(M, G, sliceZ, hamGeo, hamRimGeo, cheeseGeo, cheeseRimGeo, dripGeos) {
  const g = new THREE.Group();
  const front = mesh(G.bread, [M.bread, M.crust], 'MiniFront');
  front.position.z = sliceZ;
  const back = mesh(G.bread, [M.bread, M.crust], 'MiniBack');
  back.position.z = -sliceZ;
  const ham = mesh(hamGeo, M.ham);
  const hamRim = mesh(hamRimGeo, M.hamRim);
  const cheese = mesh(cheeseGeo, M.cheese);
  const cheeseRim = mesh(cheeseRimGeo, M.cheese);
  g.add(back, ham, hamRim, cheese, cheeseRim, front);
  // solid fillings + a melty drip at the bottom
  const hamCore = mesh(G.hamCore, M.ham);
  hamCore.position.z = -0.034;
  const cheeseCore = mesh(G.cheeseCore, M.cheese);
  cheeseCore.position.z = 0.038;
  g.add(hamCore, cheeseCore);
  const drip = mesh(dripGeos[0], M.cheese);
  drip.scale.setScalar(0.72);
  drip.position.set(0.16, -0.54, G.sliceZ + G.zHalf - 0.024);
  g.add(drip);
  return g;
}

function makeHeartProp(G, mat, scale, hlMat) {
  const g = new THREE.Group();
  const m = mesh(G.heart, mat, 'HeartProp');
  m.scale.setScalar(scale);
  g.add(m);
  const hl = ellipsoid(hlMat, [-0.2 * scale, 0.19 * scale, 0.14 * scale], [0.075 * scale, 0.11 * scale, 0.045 * scale]);
  hl.rotation.z = 0.45;
  hl.castShadow = false;
  g.add(hl);
  return g;
}

function buildProps(M, G, tex) {
  const P = {};

  // ---- Floating hearts
  P.hearts = [];
  const heartSpecs = [
    { mat: M.heart, scale: 0.3 },
    { mat: M.heartPink, scale: 0.22 },
    { mat: M.heart, scale: 0.16 },
    { mat: M.heartPink, scale: 0.19 },
  ];
  heartSpecs.forEach((sp, i) => {
    const h = makeHeartProp(G, sp.mat, sp.scale, M.highlight);
    h.name = `Heart_${i + 1}`;
    h.visible = false;
    P.hearts.push(h);
  });

  // ---- Sparkles
  P.sparkles = [];
  for (let i = 0; i < 6; i++) {
    const s = mesh(G.sparkle, M.gold, `Sparkle_${i + 1}`);
    s.castShadow = false;
    s.visible = false;
    P.sparkles.push(s);
  }

  // ---- Zzz
  P.zzz = [];
  for (let i = 0; i < 3; i++) {
    const z = mesh(G.z, M.zzz, `Zzz_${i + 1}`);
    z.visible = false;
    P.zzz.push(z);
  }

  // ---- Anger mark
  {
    const g = new THREE.Group();
    g.name = 'AngerMark';
    const brackets = [
      [[0.07, 0.24, 0], [0.07, 0.12, 0], [0.07, 0.07, 0], [0.12, 0.07, 0], [0.24, 0.07, 0]],
    ];
    for (let k = 0; k < 4; k++) {
      const b = tubeMesh(brackets[0].map(([x, y, z]) => [x, y, z]), 0.045, M.angryRed, {
        tubular: 26,
        radial: 12,
        name: 'AngerArc',
      });
      b.rotation.z = (k * Math.PI) / 2;
      g.add(b);
    }
    g.scale.setScalar(0.95);
    g.visible = false;
    P.anger = g;
  }

  // ---- Teardrops / sweat
  {
    const s = mesh(G.tear, M.tear, 'SweatDrop');
    s.scale.setScalar(0.085);
    s.rotation.z = -0.35;
    s.visible = false;
    P.sweat = s;
  }

  // ---- Exclamation mark
  {
    const g = new THREE.Group();
    g.name = 'Exclaim';
    const stem = mesh(new THREE.CapsuleGeometry(0.043, 0.15, 8, 18), M.angryRed, 'ExclaimStem');
    stem.position.y = 0.12;
    const dot = ellipsoid(M.angryRed, [0, -0.075, 0], [0.05, 0.055, 0.05], 'ExclaimDot');
    g.add(stem, dot);
    g.visible = false;
    P.exclaim = g;
  }

  // ---- Music notes
  P.notes = [];
  for (let i = 0; i < 3; i++) {
    const n = makeMusicNote(M.note);
    n.name = `Note_${i + 1}`;
    n.scale.setScalar(0.85);
    n.visible = false;
    P.notes.push(n);
  }

  // ---- Pillow
  {
    const g = new THREE.Group();
    g.name = 'Pillow';
    // Square cushion facing the camera (X/Y = 1.06, thickness Z = 0.34), with piped corner tufts.
    const body = mesh(rbox(1.06, 1.06, 0.34, 0.17, 8), M.pillow, 'PillowBody');
    g.add(body);
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        const tuft = ellipsoid(M.pillowPiping, [sx * 0.4, sy * 0.4, 0.165], [0.085, 0.085, 0.055], `PillowTuft_${sx < 0 ? 'L' : 'R'}_${sy < 0 ? 'B' : 'T'}`);
        g.add(tuft);
      }
    }
    g.visible = false;
    P.pillow = g;
  }

  // ---- Plate with a mini waffle + steam
  {
    const g = new THREE.Group();
    g.name = 'PlateSet';
    const plate = mesh(new THREE.CylinderGeometry(0.36, 0.29, 0.036, 64), M.plate, 'Plate');
    plate.position.y = 0.018;
    g.add(plate);
    const rim = mesh(new THREE.TorusGeometry(0.345, 0.028, 14, 64), M.plate, 'PlateRim');
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.04;
    g.add(rim);
    const innerRing = mesh(new THREE.TorusGeometry(0.245, 0.014, 10, 64), M.plateRim, 'PlateInnerRing');
    innerRing.rotation.x = Math.PI / 2;
    innerRing.position.y = 0.041;
    g.add(innerRing);
    const mini = buildMiniWaffle(M, G, G.sliceZ, G.ham, G.hamRim, G.cheese, G.cheeseRim, G.drips);
    mini.scale.setScalar(0.33);
    mini.position.set(0, 0.045 + 0.66 * 0.33 + 0.01, -0.02);
    mini.rotation.y = 0.22;
    g.add(mini);
    // tiny pick flag
    const stick = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.34, 10), M.note, 'Pick');
    stick.position.set(0.11, 0.58, -0.06);
    stick.rotation.z = -0.12;
    const flag = mesh(rbox(0.17, 0.095, 0.018, 0.025, 3), M.heart, 'PickFlag');
    flag.position.set(0.185, 0.7, -0.06);
    flag.rotation.z = 0.06;
    g.add(stick, flag);
    // steam wisps
    const steamGroup = new THREE.Group();
    steamGroup.name = 'Steam';
    const steamCurves = [
      [
        [-0.11, 0.56, 0.02],
        [-0.16, 0.68, 0.04],
        [-0.08, 0.78, 0.02],
        [-0.13, 0.9, 0.0],
      ],
      [
        [0.02, 0.62, 0.0],
        [-0.03, 0.73, 0.02],
        [0.05, 0.83, 0.0],
        [0.0, 0.96, -0.02],
      ],
      [
        [0.15, 0.55, 0.02],
        [0.1, 0.67, 0.04],
        [0.18, 0.77, 0.02],
        [0.14, 0.88, 0.0],
      ],
    ];
    for (const c of steamCurves) {
      const curve = new THREE.CatmullRomCurve3(c.map((p) => new THREE.Vector3(...p)));
      const sm = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.028, 10, false), M.steam);
      sm.castShadow = false;
      sm.receiveShadow = false;
      steamGroup.add(sm);
    }
    g.add(steamGroup);
    g.userData.steam = steamGroup;
    g.visible = false;
    P.plate = g;
  }

  // ---- Snack (held mini waffle), cheese pull and crumbs
  {
    const g = new THREE.Group();
    g.name = 'SnackSet';
    const mini = buildMiniWaffle(M, G, G.sliceZ, G.ham, G.hamRim, G.cheese, G.cheeseRim, G.drips);
    mini.scale.setScalar(0.265);
    mini.position.set(-0.36, 1.2, 0.5);
    mini.rotation.set(0.12, 0.5, -0.52);
    g.add(mini);
    // cheese pull from snack to mouth
    const pull = tubeMesh(
      [
        [-0.22, 1.17, 0.58],
        [-0.15, 1.12, 0.56],
        [-0.085, 1.055, 0.5],
        [-0.045, 1.0, 0.42],
      ],
      0.022,
      M.cheese,
      { tubular: 28, radial: 10, name: 'CheesePull' }
    );
    g.add(pull);
    // crumbs
    const crumbData = [
      [-0.54, 1.36, 0.5, 0.036],
      [-0.13, 1.45, 0.56, 0.026],
      [-0.66, 1.64, 0.48, 0.022],
      [-0.58, 1.12, 0.56, 0.024],
      [-0.2, 1.54, 0.58, 0.02],
      [-0.74, 1.8, 0.5, 0.018],
    ];
    const crumbs = new THREE.Group();
    crumbs.name = 'Crumbs';
    crumbData.forEach(([x, y, z, s], i) => {
      const c = mesh(SPHERE_LOW, M.crumb, `Crumb_${i}`);
      c.position.set(x, y, z);
      c.scale.set(s * 1.15, s * 0.85, s);
      c.rotation.set(i * 1.1, i * 0.7, i * 0.3);
      crumbs.add(c);
    });
    g.add(crumbs);
    g.visible = false;
    P.snack = g;
  }

  // ---- Dust puffs + speed lines for running
  {
    const dust = new THREE.Group();
    dust.name = 'DustPuffs';
    const puffs = [
      { pos: [-0.55, 0.16, 0.55], s: 0.125 },
      { pos: [-0.74, 0.22, 0.5], s: 0.092 },
      { pos: [-0.44, 0.1, 0.62], s: 0.076 },
    ];
    for (const p of puffs) {
      const pg = new THREE.Group();
      const specs = [
        [0, 0, 0, 1.0],
        [0.075, 0.02, 0.01, 0.72],
        [-0.07, -0.015, 0.02, 0.66],
        [0.01, 0.06, -0.02, 0.62],
      ];
      specs.forEach(([x, y, z, s]) => {
        const m = ellipsoid(M.dust, [x * p.s * 3, y * p.s * 3, z * p.s * 3], p.s * s);
        m.castShadow = false;
        pg.add(m);
      });
      pg.position.set(...p.pos);
      dust.add(pg);
    }
    dust.visible = false;
    P.dust = dust;

    const speed = new THREE.Group();
    speed.name = 'SpeedLines';
    const lineSpecs = [
      [-0.93, 1.76, 0.55, 0.22, -0.05],
      [-0.97, 1.55, 0.56, 0.3, 0.04],
      [-0.9, 1.34, 0.55, 0.18, -0.02],
    ];
    for (const [x, y, z, len, rot] of lineSpecs) {
      const l = mesh(new THREE.CapsuleGeometry(0.032, len, 6, 12), M.gold, 'SpeedLine');
      l.rotation.z = Math.PI / 2 + rot;
      l.position.set(x, y, z);
      l.castShadow = false;
      speed.add(l);
    }
    speed.visible = false;
    P.speed = speed;
  }

  // ---- Sleep bubble (parented to the face so it sits right by the mouth)
  {
    const g = new THREE.Group();
    g.name = 'SleepBubble';
    const bubbleMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#a9defc'),
      roughness: 0.03,
      metalness: 0,
      transparent: true,
      opacity: 0.42,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      envMapIntensity: 1.5,
      depthWrite: false,
    });
    const bubble = mesh(SPHERE_GEO, bubbleMat, 'BubbleSphere');
    bubble.castShadow = false;
    bubble.receiveShadow = false;
    bubble.renderOrder = 6;
    g.add(bubble);
    const hl = ellipsoid(M.highlight, [-0.34, 0.38, 0.64], [0.2, 0.28, 0.14], 'BubbleHighlight');
    hl.castShadow = false;
    hl.rotation.z = 0.5;
    g.add(hl);
    const hl2 = ellipsoid(M.highlightSoft, [0.32, -0.42, 0.62], [0.08, 0.11, 0.08], 'BubbleHighlight2');
    hl2.castShadow = false;
    g.add(hl2);
    g.visible = false;
    P.sleepBubble = g;
  }

  // ---- Confetti for celebrations
  {
    const g = new THREE.Group();
    g.name = 'Confetti';
    P.confetti = [];
    for (let i = 0; i < 16; i++) {
      const mat = M.confetti[i % M.confetti.length];
      const c = mesh(rbox(0.075, 0.105, 0.016, 0.012, 2), mat, `Confetti_${i + 1}`);
      c.visible = false;
      g.add(c);
      P.confetti.push(c);
    }
    P.confettiGroup = g;
  }

  // ---- Soft grounding blob (fake contact shadow)
  {
    const blob = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 1.45),
      new THREE.MeshBasicMaterial({
        map: tex.blobShadow,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
      })
    );
    blob.name = 'ContactBlob';
    blob.rotation.x = -Math.PI / 2;
    blob.position.y = 0.006;
    blob.renderOrder = -2;
    P.contactBlob = blob;
  }

  return P;
}

/* ------------------------------------------------------------------ */
/* Main builder                                                        */
/* ------------------------------------------------------------------ */
export function buildMascot() {
  const tex = createTextures();
  const M = createMaterials(tex);
  const contour = getBreadContour(280);

  // Geometry library
  const G = {};
  G.heart = makeHeartGeo();
  G.sparkle = makeSparkleGeo();
  G.tear = makeTearGeo();
  G.z = makeZGeo();
  G.bread = makeBreadGeometry(contour);
  const breadHalf = G.bread.boundingBox.max.z;
  const zHalf = breadHalf + WAFFLE_WELL_DEPTH;
  const gap = 0.17;
  const sliceZ = gap / 2 + zHalf;
  G.breadHalf = breadHalf;
  G.zHalf = zHalf;
  G.sliceZ = sliceZ;
  const frontZ = sliceZ + zHalf;

  // Arc-distance helper (contour fractions): 0.08 = left side, 0.5 = top, 0.66 = right side, 0.88 = bottom
  const arcBump = (s, center, width) => {
    const d = Math.abs(((s - center + 1.5) % 1) - 0.5);
    return Math.exp(-(d * d) / (width * width));
  };

  // Ham & cheese ruffle bands: a clean, appetising layer between the two waffles.
  const hamBand = sampleOuterBand(contour, {
    widthSegs: 5,
    inner: -0.075,
    outerBase: 0.032,
    outerAmp: 0.02,
    outerFreq: 5,
    outerPhase: 1.2,
    waveAmp: 0.058,
    waveFreq: 6,
    phase: 0.2,
    zBase: -0.004,
    uRepeat: 2,
    lobeFn: (s) =>
      0.235 * arcBump(s, 0.105, 0.1) +
      0.15 * arcBump(s, 0.86, 0.1) +
      0.03 * arcBump(s, 0.62, 0.065) +
      0.0 * arcBump(s, 0.4, 0.08),
  });
  G.ham = hamBand.geo;
  G.hamRim = makeRimGeometry(hamBand.outerPoints, 0.027);

  const cheeseBand = sampleOuterBand(contour, {
    widthSegs: 4,
    inner: -0.055,
    outerBase: 0.028,
    outerAmp: 0.02,
    outerFreq: 4,
    outerPhase: 0.3,
    waveAmp: 0.042,
    waveFreq: 5,
    phase: 1.0,
    zBase: 0.06,
    uRepeat: 2,
    lobeFn: (s) =>
      0.115 * arcBump(s, 0.025, 0.07) +
      0.13 * arcBump(s, 0.8, 0.08) +
      0.03 * arcBump(s, 0.62, 0.055) +
      0.03 * arcBump(s, 0.98, 0.065),
  });
  G.cheese = cheeseBand.geo;
  G.cheeseRim = makeRimGeometry(cheeseBand.outerPoints, 0.03);
  // Solid inner layers that fill the gap between the slices (clearly readable in side view)
  G.hamCore = makeCoreGeometry(contour, 0.066, 0.012, 0.985);
  G.cheeseCore = makeCoreGeometry(contour, 0.06, 0.011, 0.978);

  G.drips = [makeDripGeometry(0.12, 0.155), makeDripGeometry(0.075, 0.1)];

  // Root group
  const root = new THREE.Group();
  root.name = 'GAUFRE_Mascot';

  // Body group at body centre
  const body = new THREE.Group();
  body.name = 'Body';
  body.position.set(0, BODY_Y, 0);
  root.add(body);

  // Bread slices: the front slice is slightly pivoted like a sandwich slightly opened
  // on the left, revealing the ham and melted cheese layers in the gap.
  const backSlice = mesh(G.bread, [M.bread, M.crust], 'Bread_Back');
  backSlice.position.z = -sliceZ;
  body.add(backSlice);
  const frontGroup = new THREE.Group();
  frontGroup.name = 'FrontSliceGroup';
  frontGroup.position.set(0.03, 0.0, 0.0);
  frontGroup.rotation.set(0.0, 0.17, -0.018);
  body.add(frontGroup);
  const frontSlice = mesh(G.bread, [M.bread, M.crust], 'Bread_Front');
  frontSlice.position.z = sliceZ;
  frontGroup.add(frontSlice);

  // Deep waffle grid on both outer faces (front follows the front slice pivot)
  const frontGrid = buildWaffleGrid(M);
  frontGrid.position.z = sliceZ + breadHalf + 0.001;
  frontGroup.add(frontGrid);
  const backGrid = buildWaffleGrid(M);
  backGrid.rotation.y = Math.PI;
  backGrid.position.z = -(sliceZ + breadHalf + 0.001);
  body.add(backGrid);

  // Filling
  const hamCore = mesh(G.hamCore, M.ham, 'HamCore');
  hamCore.position.z = -0.034;
  const cheeseCore = mesh(G.cheeseCore, M.cheese, 'CheeseCore');
  cheeseCore.position.z = 0.038;
  const hamMesh = mesh(G.ham, M.ham, 'HamRuffle');
  const hamRimMesh = mesh(G.hamRim, M.hamRim, 'HamRim');
  const cheeseMesh = mesh(G.cheese, M.cheese, 'CheeseRuffle');
  const cheeseRimMesh = mesh(G.cheeseRim, M.cheese, 'CheeseRim');
  body.add(hamCore, cheeseCore, hamMesh, hamRimMesh, cheeseMesh, cheeseRimMesh);

  // One melted-cheese drip oozing from the bottom-right corner, clear of the legs.
  {
    const m = mesh(G.drips[0], M.cheese, 'CheeseDrip_Main');
    m.position.set(0.32, -0.585, frontZ - 0.024);
    m.rotation.z = 0.1;
    frontGroup.add(m);
    const m2 = mesh(G.drips[1], M.cheese, 'CheeseDrip_Small');
    m2.position.set(0.43, -0.572, frontZ - 0.026);
    m2.rotation.z = 0.18;
    frontGroup.add(m2);
    frontGroup.add(ellipsoid(M.cheese, [0.355, -0.603, frontZ + 0.012], [0.11, 0.038, 0.034], 'CheeseDripTop'));
    frontGroup.add(ellipsoid(M.cheese, [0.438, -0.588, frontZ + 0.006], [0.046, 0.028, 0.026], 'CheeseDripTop2'));
  }

  // Face (attached to the front slice group so it follows the slight opening pivot)
  const F = buildFace(M, G, zHalf, sliceZ, contour);
  frontGroup.add(F.face);

  // Arms
  const rig = { root, body, faceRoot: F.face };
  const hands = {};
  for (const sx of [-1, 1]) {
    const suffix = sx < 0 ? 'L' : 'R';
    const arm = new THREE.Group();
    arm.name = `Arm_${suffix}`;
    arm.position.set(sx * 0.655, -0.075, 0.01);
    body.add(arm);
    const shoulderBall = ellipsoid(M.limb, [0, 0, 0], [0.06, 0.06, 0.058]);
    const upper = mesh(new THREE.CapsuleGeometry(0.044, 0.155, 10, 20), M.limb, `UpperArm_${suffix}`);
    upper.position.y = -0.088;
    arm.add(shoulderBall, upper);

    const elbow = new THREE.Group();
    elbow.name = `Elbow_${suffix}`;
    elbow.position.y = -0.19;
    arm.add(elbow);
    const elbowBall = ellipsoid(M.limb, [0, 0, 0], [0.05, 0.05, 0.05]);
    const fore = mesh(new THREE.CapsuleGeometry(0.042, 0.14, 10, 20), M.limb, `Forearm_${suffix}`);
    fore.position.y = -0.075;
    elbow.add(elbowBall, fore);

    const handRoot = new THREE.Group();
    handRoot.name = `Hand_${suffix}`;
    handRoot.position.y = -0.155;
    const glove = buildGlove(M, sx);
    glove.root.name = `Glove_${suffix}`;
    handRoot.add(glove.root);
    elbow.add(handRoot);

    rig[`arm${suffix}`] = arm;
    rig[`elbow${suffix}`] = elbow;
    rig[`hand${suffix}`] = handRoot;
    hands[suffix] = glove;
  }

  // Legs + shoes
  for (const sx of [-1, 1]) {
    const suffix = sx < 0 ? 'L' : 'R';
    const leg = new THREE.Group();
    leg.name = `Leg_${suffix}`;
    leg.position.set(sx * 0.245, 0.6, 0.0);
    root.add(leg);
    const hip = ellipsoid(M.limb, [0, 0, 0], [0.062, 0.058, 0.06]);
    const legMesh = mesh(new THREE.CapsuleGeometry(0.054, 0.185, 10, 20), M.limb, `LegMesh_${suffix}`);
    legMesh.position.y = -0.14;
    leg.add(hip, legMesh);

    const shoe = new THREE.Group();
    shoe.name = `Shoe_${suffix}`;
    shoe.position.set(0, -0.3, 0.02);
    shoe.add(buildShoe(M));
    leg.add(shoe);
    rig[`leg${suffix}`] = leg;
    rig[`shoe${suffix}`] = shoe;
  }

  // Props (world-space group managed by state)
  const props = buildProps(M, G, tex);
  const propRoot = new THREE.Group();
  propRoot.name = 'Props';
  Object.entries(props).forEach(([k, v]) => {
    if (k === 'sleepBubble') return; // parented to the face below
    if (v && v.isObject3D) propRoot.add(v);
    else if (Array.isArray(v)) v.forEach((x) => x && x.isObject3D && propRoot.add(x));
  });
  F.face.add(props.sleepBubble);

  // Tears live on the face, not in propRoot
  F.tears.forEach((t) => {
    // they are already added to F.face
  });

  // Record rest transforms for animated controls
  const controls = [
    rig.root,
    rig.body,
    rig.armL,
    rig.elbowL,
    rig.handL,
    rig.armR,
    rig.elbowR,
    rig.handR,
    rig.legL,
    rig.shoeL,
    rig.legR,
    rig.shoeR,
  ];
  const rest = new Map();
  for (const n of controls) {
    rest.set(n, {
      pos: n.position.clone(),
      rot: new THREE.Euler(n.rotation.x, n.rotation.y, n.rotation.z, n.rotation.order),
      scale: n.scale.clone(),
    });
  }
  // eyes rest scale handled separately
  const eyeRest = F.eyes.map((e) => e.userData.ball.scale.clone());

  return {
    tex,
    M,
    G,
    rig,
    F,
    hands,
    props,
    propRoot,
    controls,
    rest,
    eyeRest,
    BODY_Y,
    sliceZ,
    zHalf,
    contour,
  };
}
