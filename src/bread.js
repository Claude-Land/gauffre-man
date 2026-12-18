import * as THREE from 'three';

// Gaufre Monsieur : une gaufre épaisse à bord festonné, grille de 4 × 4 alvéoles.
// Le contour reste une « tranche » épaisse (deux gaufres forment le sandwich).
export const WAFFLE_GRID = {
  cols: 4,
  rows: 4,
  xMin: -0.52,
  xMax: 0.52,
  yMin: -0.57,
  yMax: 0.57,
  xLines: [-0.52, -0.26, 0, 0.26, 0.52],
  yLines: [-0.57, -0.285, 0, 0.285, 0.57],
};

// Grille en relief : des crêtes qui entourent de vraies alvéoles creusées.
export const WAFFLE_RIDGE_W = 0.05;
export const WAFFLE_FRAME_W = 0.052;
export const WAFFLE_WELL_DEPTH = 0.036;

// Silhouette festonnée de gaufre : angles très arrondis, bords légèrement ondulés.
export const WAFFLE_KEYPOINTS = [
  [-0.60, 0.42],
  [-0.58, 0.54],
  [-0.50, 0.62],
  [-0.38, 0.64],
  [-0.26, 0.67],
  [-0.13, 0.64],
  [0.00, 0.675],
  [0.13, 0.645],
  [0.26, 0.67],
  [0.38, 0.645],
  [0.50, 0.62],
  [0.58, 0.54],
  [0.62, 0.42],
  [0.625, 0.28],
  [0.655, 0.15],
  [0.625, 0.02],
  [0.65, -0.11],
  [0.625, -0.24],
  [0.635, -0.37],
  [0.59, -0.49],
  [0.50, -0.59],
  [0.38, -0.645],
  [0.25, -0.665],
  [0.12, -0.64],
  [0.00, -0.675],
  [-0.12, -0.645],
  [-0.25, -0.665],
  [-0.38, -0.645],
  [-0.50, -0.59],
  [-0.59, -0.49],
  [-0.635, -0.37],
  [-0.625, -0.24],
  [-0.65, -0.11],
  [-0.625, 0.02],
  [-0.655, 0.15],
  [-0.625, 0.28],
];

let cached = null;

/**
 * Samples a smooth, closed contour of the waffle.
 * Returns points in equal-parameter order plus arc-length-normalised data and bounds.
 */
export function getBreadContour(samples = 280) {
  if (cached && cached.samples === samples) return cached;
  const curve = new THREE.CatmullRomCurve3(
    WAFFLE_KEYPOINTS.map(([x, y]) => new THREE.Vector3(x, y, 0)),
    true,
    'centripetal'
  );
  const pts = curve.getSpacedPoints(samples); // equally spaced along the curve
  pts.pop(); // last == first
  const bounds = { xMin: Infinity, xMax: -Infinity, yMin: Infinity, yMax: -Infinity };
  for (const p of pts) {
    bounds.xMin = Math.min(bounds.xMin, p.x);
    bounds.xMax = Math.max(bounds.xMax, p.x);
    bounds.yMin = Math.min(bounds.yMin, p.y);
    bounds.yMax = Math.max(bounds.yMax, p.y);
  }
  // Arc-length fraction for every point
  const arc = [0];
  for (let i = 1; i <= pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i % pts.length];
    arc.push(arc[i - 1] + a.distanceTo(b));
  }
  const total = arc[arc.length - 1];
  const s = arc.slice(0, pts.length).map((d) => d / total);
  cached = { samples, pts, bounds, s, grid: WAFFLE_GRID };
  return cached;
}
