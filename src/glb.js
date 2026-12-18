// Bakes the procedural state-animation engine into standard glTF transform tracks,
// so the exported GLB plays every clip in any glTF viewer (Three.js, Babylon, model-viewer...).
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

function isAncestorVisible(o) {
  let p = o;
  while (p) {
    if (!p.visible) return false;
    p = p.parent;
  }
  return true;
}

function isConstant(arr, stride) {
  for (let i = stride; i < arr.length; i++) {
    if (arr[i] !== arr[i % stride]) return false;
  }
  return true;
}

export async function exportGLB(stage, animationsMeta) {
  const { C, S } = stage;
  const roots = [C.rig.root, C.propRoot];
  const nodes = [];
  for (const r of roots) r.traverse((o) => nodes.push(o));

  const zero = new THREE.Vector3(0, 0, 0);
  const clips = [];

  for (const a of animationsMeta) {
    const frames = a.frames;
    const fps = a.fps;
    const count = frames + 1;
    const times = new Float32Array(count);
    for (let i = 0; i < count; i++) times[i] = i / fps;

    const buffers = nodes.map(() => ({
      p: new Float32Array(count * 3),
      q: new Float32Array(count * 4),
      s: new Float32Array(count * 3),
    }));

    for (let i = 0; i < count; i++) {
      const t = (i % frames) / frames;
      S.applyAnimation(a.id, t);
      for (let ni = 0; ni < nodes.length; ni++) {
        const n = nodes[ni];
        const d = buffers[ni];
        const shown = isAncestorVisible(n);
        const sc = shown ? n.scale : zero;
        d.p[i * 3] = n.position.x;
        d.p[i * 3 + 1] = n.position.y;
        d.p[i * 3 + 2] = n.position.z;
        d.q[i * 4] = n.quaternion.x;
        d.q[i * 4 + 1] = n.quaternion.y;
        d.q[i * 4 + 2] = n.quaternion.z;
        d.q[i * 4 + 3] = n.quaternion.w;
        d.s[i * 3] = sc.x;
        d.s[i * 3 + 1] = sc.y;
        d.s[i * 3 + 2] = sc.z;
      }
    }

    const tracks = [];
    for (let ni = 0; ni < nodes.length; ni++) {
      const n = nodes[ni];
      const d = buffers[ni];
      if (!isConstant(d.p, 3)) tracks.push(new THREE.VectorKeyframeTrack(`${n.uuid}.position`, times, d.p));
      if (!isConstant(d.q, 4)) tracks.push(new THREE.QuaternionKeyframeTrack(`${n.uuid}.quaternion`, times, d.q));
      if (!isConstant(d.s, 3)) tracks.push(new THREE.VectorKeyframeTrack(`${n.uuid}.scale`, times, d.s));
    }
    clips.push(new THREE.AnimationClip(a.id, frames / fps, tracks));
  }

  // Base scene state: neutral pose, every hidden prop collapsed to scale ~0
  // (glTF has no visibility flag, so hidden props are stored with a zero scale).
  S.applyPose('neutral');
  const saved = [];
  for (const n of nodes) {
    if (!isAncestorVisible(n)) {
      saved.push([n, n.scale.clone()]);
      n.scale.setScalar(0.0001);
    }
  }

  // GLTFExporter resolves animation tracks against the FIRST export root only,
  // so wrap the rig and the props in one temporary scene root during export.
  const host = stage.scene;
  const exportRoot = new THREE.Group();
  exportRoot.name = 'GAUFRE_Monsieur_Scene';
  exportRoot.add(C.rig.root, C.propRoot);

  const exporter = new GLTFExporter();
  const arrayBuffer = await exporter.parseAsync(exportRoot, {
    binary: true,
    onlyVisible: false,
    animations: clips,
    maxTextureSize: 512,
  });

  host.add(C.rig.root, C.propRoot);
  for (const [n, sc] of saved) n.scale.copy(sc);
  S.applyPose('neutral');

  const bytes = new Uint8Array(arrayBuffer);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, Math.min(bytes.length, i + chunk)));
  }
  return {
    base64: btoa(binary),
    bytes: bytes.length,
    clips: clips.map((c) => ({ name: c.name, tracks: c.tracks.length, duration: Number(c.duration.toFixed(4)) })),
  };
}
