import * as THREE from 'three';

// Classic "pain de mie" slice silhouette: soft squared base, rounded lower corners,
// gently pinched sides and a softly domed top with two subtle lobes.
export const BREAD_KEYPOINTS = [
  [-0.43, -0.625],
  [-0.535, -0.545],
  [-0.56, -0.37],
  [-0.56, 0.12],
  [-0.535, 0.4],
  [-0.455, 0.585],
  [-0.32, 0.675],
  [-0.17, 0.702],
  [0.0, 0.69],
  [0.17, 0.702],
  [0.32, 0.675],
  [0.455, 0.585],
  [0.535, 0.4],
  [0.56, 0.12],
  [0.56, -0.37],
  [0.535, -0.545],
  [0.43, -0.625],
  [0.27, -0.655],
  [0.0, -0.655],
  [-0.27, -0.655],
];

let cached = null;

/**
 * Samples a smooth, closed contour of the bread slice.
 * Returns points in equal-parameter order plus arc-length-normalised data and bounds.
 */
export function getBreadContour(samples = 280) {
  if (cached && cached.samples === samples) return cached;
  const curve = new THREE.CatmullRomCurve3(
    BREAD_KEYPOINTS.map(([x, y]) => new THREE.Vector3(x, y, 0)),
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
  cached = { samples, pts, bounds, s };
  return cached;
}
