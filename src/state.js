import * as THREE from 'three';
import { BODY_Y } from './character.js';

const TAU = Math.PI * 2;
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a, b, t) => a + (b - a) * t;
const sat = (x) => Math.min(1, Math.max(0, x));

export const EXPRESSIONS_META = [
  { id: 'happy', label: 'Heureux' },
  { id: 'very_enthusiastic', label: 'Très enthousiaste' },
  { id: 'surprised', label: 'Surpris' },
  { id: 'angry', label: 'En colère' },
  { id: 'sad', label: 'Triste' },
  { id: 'tired', label: 'Fatigué' },
  { id: 'proud', label: 'Fier' },
  { id: 'in_love', label: 'Amoureux' },
  { id: 'mischievous', label: 'Malicieux' },
];

export const POSES_META = [
  { id: 'neutral', label: 'Debout, pose neutre' },
  { id: 'running', label: 'En train de courir' },
  { id: 'jumping', label: 'En train de sauter' },
  { id: 'dancing', label: 'En train de danser' },
  { id: 'thumbs_up', label: 'Pouce levé' },
  { id: 'sleeping', label: 'En train de dormir' },
  { id: 'presenting', label: 'Présente un croque-monsieur' },
  { id: 'eating', label: 'En train de manger' },
];

export const ANIMATIONS_META = [
  { id: 'idle', label: 'Idle', labelFr: 'Respiration', frames: 32, fps: 16, duration: 2.0, loop: true },
  { id: 'walk', label: 'Walk', labelFr: 'Marche', frames: 24, fps: 16, duration: 1.5, loop: true },
  { id: 'run', label: 'Run', labelFr: 'Course', frames: 16, fps: 16, duration: 1.0, loop: true },
  { id: 'jump', label: 'Jump', labelFr: 'Saut', frames: 24, fps: 16, duration: 1.5, loop: true },
  { id: 'dance', label: 'Dance', labelFr: 'Danse', frames: 32, fps: 16, duration: 2.0, loop: true },
  { id: 'celebrate', label: 'Celebrate', labelFr: 'Célébration', frames: 32, fps: 16, duration: 2.0, loop: true },
  { id: 'blink', label: 'Blink', labelFr: 'Clignement', frames: 12, fps: 12, duration: 1.0, loop: true },
  { id: 'sad', label: 'Sad', labelFr: 'Tristesse', frames: 24, fps: 12, duration: 2.0, loop: true },
  { id: 'surprised', label: 'Surprised', labelFr: 'Surprise', frames: 16, fps: 16, duration: 1.0, loop: true },
];

const EXPRESSIONS = {
  happy: {
    eyes: 'normal',
    eyeScale: [1, 1],
    mouth: 'smileOpen',
    mouthY: 0,
    mouthScale: [1, 1, 1],
    browLift: 0,
    browTilt: 0.11,
    blushScale: 1,
    blushColor: '#ff9668',
  },
  very_enthusiastic: {
    eyes: 'normal',
    eyeScale: [1.03, 1.05],
    glint: true,
    mouth: 'smileOpen',
    mouthY: -0.035,
    mouthScale: [1.17, 1.24, 1.15],
    browLift: 0.055,
    browTilt: 0.16,
    blushScale: 1.15,
    blushColor: '#ff8f63',
  },
  surprised: {
    eyes: 'white',
    eyeScale: [1.02, 1.05],
    mouth: 'oMouth',
    mouthY: 0.0,
    mouthScale: [1, 1, 1],
    browLift: 0.085,
    browTilt: 0.05,
    blushScale: 0.9,
    blushColor: '#ff9a70',
  },
  angry: {
    eyes: 'normal',
    eyeScale: [1.0, 0.84],
    mouth: 'angryMouth',
    mouthY: 0.0,
    mouthScale: [1, 1, 1],
    browLift: -0.032,
    browTilt: -0.5,
    browScaleX: 1.06,
    blushScale: 1.05,
    blushColor: '#ff8259',
  },
  sad: {
    eyes: 'normal',
    eyeScale: [1.02, 1.02],
    mouth: 'frown',
    mouthY: 0.0,
    mouthScale: [1, 1, 1],
    browLift: 0.018,
    browTilt: 0.46,
    blushScale: 0.95,
    blushColor: '#ff9c7c',
    tears: true,
  },
  tired: {
    eyes: 'normal',
    eyeScale: [1.0, 0.52],
    mouth: 'tiredMouth',
    mouthY: 0.005,
    mouthScale: [1, 1, 1],
    browLift: -0.012,
    browTilt: 0.03,
    blushScale: 0.8,
    blushColor: '#f3a07e',
  },
  proud: {
    eyes: 'happyClosed',
    arcScale: 1.0,
    mouth: 'smileProud',
    mouthY: -0.005,
    mouthScale: [1.03, 1.03, 1],
    browLift: 0.04,
    browTilt: 0.16,
    blushScale: 1.05,
    blushColor: '#ff946a',
  },
  in_love: {
    eyes: 'heart',
    heartScale: 1.56,
    arcScale: 1.0,
    mouth: 'smileOpen',
    mouthY: -0.015,
    mouthScale: [1.05, 1.05, 1],
    browLift: 0.05,
    browTilt: 0.17,
    blushScale: 1.25,
    blushColor: '#ff7f91',
  },
  mischievous: {
    eyes: 'normal',
    eyeScale: [1.0, 0.68],
    glint: true,
    mouth: 'smirk',
    mouthY: 0.0,
    mouthScale: [1, 1, 1],
    browLift: -0.005,
    browTilt: 0.06,
    browL: { lift: 0.0, tilt: 0.05 },
    browR: { lift: 0.085, tilt: -0.12 },
    blushScale: 1.0,
    blushColor: '#ff9165',
  },
};

const NEUTRAL_ARMS = {
  L: { z: -0.78, x: -0.04, y: 0, elbowZ: 0.36, elbowX: -0.06, elbowY: 0, handZ: 0, handX: 0, handY: 0, mode: 'open' },
  R: { z: 0.78, x: -0.04, y: 0, elbowZ: -0.36, elbowX: -0.06, elbowY: 0, handZ: 0, handX: 0, handY: 0, mode: 'open' },
};

// Deterministic confetti / dust data
const CONFETTI_DATA = Array.from({ length: 16 }, (_, i) => ({
  x: -1.02 + ((i * 0.6180339887) % 1) * 2.04,
  phase: (i * 0.371) % 1,
  speed: 0.72 + ((i * 0.283) % 1) * 0.45,
  drift: 0.12 + ((i * 0.197) % 1) * 0.16,
  rotSpeed: 1.0 + ((i * 0.413) % 1) * 1.6,
}));

export function createState(C) {
  const { rig, F, props: P, hands, M } = C;

  // Base transforms (legs get a slight outward toe yaw)
  const BASE = new Map();
  for (const n of C.controls) {
    const r = C.rest.get(n);
    BASE.set(n, {
      pos: r.pos.clone(),
      rot: new THREE.Euler(r.rot.x, r.rot.y, r.rot.z, r.rot.order),
      scale: r.scale.clone(),
    });
  }
  BASE.get(rig.legL).rot.y = -0.10;
  BASE.get(rig.legR).rot.y = 0.10;

  const state = {
    expression: 'happy',
    pose: 'neutral',
    animation: null,
    blink: 0,
    eyeModes: ['normal', 'normal'],
    eyeScaleBase: [new THREE.Vector3(1, 1, 1), new THREE.Vector3(1, 1, 1)],
    eyeHl1: F.eyes.map((e) => e.userData.ball.children[1].position.clone()),
  };

  const tmpV = new THREE.Vector3();

  /* ---------------- controls ---------------- */
  function resetControls() {
    for (const n of C.controls) {
      const b = BASE.get(n);
      n.position.copy(b.pos);
      n.rotation.set(b.rot.x, b.rot.y, b.rot.z);
      n.scale.copy(b.scale);
    }
  }

  function setRoot({ x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1 } = {}) {
    rig.root.position.set(x, y, z);
    rig.root.rotation.set(rx, ry, rz);
    rig.root.scale.set(sx, sy, sz);
  }

  function setBody({ x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1 } = {}) {
    rig.body.position.set(x, BODY_Y + y, z);
    rig.body.rotation.set(rx, ry, rz);
    rig.body.scale.set(sx, sy, sz);
  }

  function setArm(side, cfg = {}) {
    const base = NEUTRAL_ARMS[side];
    const c = { ...base, ...cfg };
    const arm = rig[`arm${side}`];
    const elbow = rig[`elbow${side}`];
    const hand = rig[`hand${side}`];
    arm.rotation.set(c.x, c.y, c.z);
    arm.position.set((side === 'L' ? -1 : 1) * 0.572, -0.075, 0.01);
    elbow.rotation.set(c.elbowX, c.elbowY, c.elbowZ);
    hand.rotation.set(c.handX, c.handY, c.handZ);
    hands[side].setMode(c.mode || 'open');
  }

  function setLeg(side, { x = 0, y = 0, z = 0, shoeX = 0, shoeY = 0, shoeZ = 0 } = {}) {
    const leg = rig[`leg${side}`];
    const base = BASE.get(leg);
    leg.rotation.set(base.rot.x + x, base.rot.y + y, base.rot.z + z);
    const shoe = rig[`shoe${side}`];
    shoe.rotation.set(shoeX, shoeY, shoeZ);
  }

  function neutralStance() {
    setArm('L', NEUTRAL_ARMS.L);
    setArm('R', NEUTRAL_ARMS.R);
    setLeg('L', {});
    setLeg('R', {});
  }

  /* ---------------- props & symbols ---------------- */
  function hideAllProps() {
    for (const h of P.hearts) h.visible = false;
    for (const s of P.sparkles) s.visible = false;
    for (const z of P.zzz) z.visible = false;
    for (const n of P.notes) n.visible = false;
    for (const c of P.confetti) c.visible = false;
    P.anger.visible = false;
    P.sweat.visible = false;
    P.exclaim.visible = false;
    P.pillow.visible = false;
    P.plate.visible = false;
    P.snack.visible = false;
    P.dust.visible = false;
    P.speed.visible = false;
    if (P.sleepBubble) P.sleepBubble.visible = false;
    if (P.plate.userData.steam) P.plate.userData.steam.visible = true;
    // tears
    F.tears.forEach((t) => (t.visible = false));
    setContact({});
  }

  function place(obj, pos, rot = [0, 0, 0], scale = 1) {
    obj.position.set(pos[0], pos[1], pos[2]);
    obj.rotation.set(rot[0], rot[1], rot[2]);
    if (Array.isArray(scale)) obj.scale.set(scale[0], scale[1], scale[2]);
    else obj.scale.setScalar(scale);
    obj.visible = true;
  }

  function setContact({ x = 0, z = 0, scale = 1, opacity = 1, sx = 1, sz = 1 } = {}) {
    const b = P.contactBlob;
    b.position.set(x, 0.006, z);
    b.scale.set(scale * sx, scale * sz, 1);
    b.material.opacity = opacity;
    b.visible = opacity > 0.01;
  }

  function setHearts(t = 0, info = null) {
    const specs = [
      { p: [0.68, 1.9, 0.18], r: 0.18, s: 1.22 },
      { p: [0.92, 1.68, 0.14], r: -0.22, s: 0.9 },
      { p: [-0.76, 1.9, 0.12], r: 0.15, s: 0.78 },
      { p: [0.84, 2.06, 0.06], r: 0.25, s: 0.68 },
    ];
    specs.forEach((sp, i) => {
      const h = P.hearts[i];
      const bob = info ? Math.sin(TAU * (t + i * 0.22)) * 0.045 : 0;
      place(h, [sp.p[0], sp.p[1] + bob + 0.1, sp.p[2]], [0, 0, sp.r + (info ? 0.1 * Math.sin(TAU * (t + i * 0.15)) : 0)], sp.s * (info ? 1 + 0.06 * Math.sin(TAU * (t + i * 0.3)) : 1));
    });
  }

  function setSparkles(list, t = 0, bobAmp = 0) {
    list.forEach((sp, i) => {
      const s = P.sparkles[sp.i ?? i];
      if (!s) return;
      const bob = bobAmp ? Math.sin(TAU * (t + i * 0.27)) * bobAmp : 0;
      place(s, [sp.p[0], sp.p[1] + bob, sp.p[2]], [0, 0, (sp.r || 0) + (bobAmp ? 0.25 * Math.sin(TAU * (t + i * 0.2)) : 0)], (sp.s || 0.3) * (bobAmp ? 1 + 0.1 * Math.sin(TAU * (t + i * 0.35)) : 1));
    });
  }

  function setZzz(t = 0, info = null) {
    const specs = [
      { p: [0.68, 1.84, 0.2], r: -0.06, s: 0.36 },
      { p: [0.96, 1.99, 0.15], r: 0.05, s: 0.285 },
      { p: [1.19, 2.1, 0.1], r: -0.05, s: 0.23 },
    ];
    specs.forEach((sp, i) => {
      const bob = info ? 0.05 * Math.sin(TAU * (t + i * 0.3)) : 0;
      place(P.zzz[i], [sp.p[0] + (info ? 0.04 * Math.sin(TAU * (t + i * 0.2)) : 0), sp.p[1] + bob, sp.p[2]], [0, 0.12, sp.r], sp.s);
    });
  }

  function setNotes(t = 0, info = null) {
    const specs = [
      { p: [0.76, 1.86, 0.18], r: 0.16, s: 0.9 },
      { p: [-0.84, 1.74, 0.14], r: -0.18, s: 0.72 },
      { p: [0.94, 2.06, 0.1], r: 0.22, s: 0.6 },
    ];
    specs.forEach((sp, i) => {
      const bob = info ? 0.065 * Math.sin(TAU * (t + i * 0.28)) : 0;
      place(P.notes[i], [sp.p[0] + (info ? 0.04 * Math.sin(TAU * (t + i * 0.2)) : 0), sp.p[1] + bob, sp.p[2]], [0, 0.16, sp.r + (info ? 0.16 * Math.sin(TAU * (t * 2 + i * 0.25)) : 0)], sp.s);
    });
  }

  function setSymbol(kind, t = 0, info = null) {
    // hide icons only (not whole pose props)
    for (const h of P.hearts) h.visible = false;
    for (const s of P.sparkles) s.visible = false;
    for (const z of P.zzz) z.visible = false;
    for (const n of P.notes) n.visible = false;
    P.anger.visible = false;
    P.sweat.visible = false;
    P.exclaim.visible = false;
    if (!kind) return;
    if (kind === 'hearts') {
      setHearts(t, info);
    } else if (kind === 'sparkles') {
      setSparkles(
        [
          { p: [0.74, 1.94, 0.14], r: 0.2, s: 0.44 },
          { p: [-0.76, 1.8, 0.14], r: -0.18, s: 0.32 },
          { p: [0.95, 1.68, 0.1], r: 0.3, s: 0.22 },
          { p: [-0.6, 2.08, 0.1], r: 0.12, s: 0.2 },
          { p: [0.48, 2.1, 0.08], r: 0.35, s: 0.15 },
          { p: [-0.95, 2.0, 0.06], r: 0.1, s: 0.14 },
        ],
        t,
        info ? 0.04 : 0
      );
    } else if (kind === 'sparklesSmall') {
      setSparkles(
        [
          { p: [0.76, 1.92, 0.14], r: 0.18, s: 0.36 },
          { p: [-0.74, 1.98, 0.12], r: -0.15, s: 0.21 },
          { p: [0.92, 1.72, 0.1], r: 0.28, s: 0.16 },
        ],
        t,
        info ? 0.035 : 0
      );
    } else if (kind === 'zzz') {
      setZzz(t, info);
    } else if (kind === 'anger') {
      place(P.anger, [0.7, 1.93, 0.16], [0, 0, 0.15], 0.92);
    } else if (kind === 'surprised') {
      place(P.exclaim, [0.78, 1.92, 0.14], [0, 0, 0.16], 1.0);
      place(P.sweat, [0.48, 1.66, 0.4], [0, 0, -0.35], 0.085);
    } else if (kind === 'notes') {
      setNotes(t, info);
    }
  }

  function hideIcons() {
    setSymbol(null);
  }

  /* ---------------- Eyes & expression ---------------- */
  function resetFace() {
    F.mouths && Object.values(F.mouths).forEach((m) => (m.visible = false));
    F.tears.forEach((t) => (t.visible = false));
    F.cheeks.forEach((c) => {
      c.scale.set(0.078, 0.05, 0.023);
    });
    M.blush.color.set('#ff9668');
    F.eyes.forEach((eg) => {
      const u = eg.userData;
      u.white.visible = false;
      u.ball.visible = false;
      u.ball.position.set(0, 0, 0.024);
      u.ball.scale.set(1, 1, 1);
      u.arc.visible = false;
      u.heartG.visible = false;
      u.glint.visible = false;
    });
    F.brows.forEach((bg) => {
      bg.position.set(bg.userData.baseX, bg.userData.baseY, bg.userData.baseZ);
      bg.rotation.set(0, 0, 0);
      bg.scale.set(1, 1, 1);
    });
    state.blink = 0;
  }

  function applyBlink(k) {
    k = sat(k);
    state.blink = k;
    F.eyes.forEach((eg, i) => {
      const u = eg.userData;
      if (!u.ball.visible) return;
      const b = state.eyeScaleBase[i];
      u.ball.scale.set(b.x, b.y * (1 - 0.92 * k), b.z);
    });
  }

  function applyExpression(name, opts = {}) {
    const ex = EXPRESSIONS[name] || EXPRESSIONS.happy;
    resetFace();
    state.expression = name;

    // eyes
    F.eyes.forEach((eg, i) => {
      const u = eg.userData;
      const sx = u.sx;
      let mode = ex.eyes;
      if (i === 0 && opts.eyeModeL) mode = opts.eyeModeL;
      if (i === 1 && opts.eyeModeR) mode = opts.eyeModeR;
      if (i === 0 && opts.winkLeft) mode = 'happyClosed';
      if (i === 1 && opts.winkRight) mode = 'happyClosed';
      state.eyeModes[i] = mode;
      const sc = ex.eyeScale || [1, 1];
      let exScaleL = sc;
      if (i === 0 && ex.eyeScaleL) exScaleL = ex.eyeScaleL;
      if (i === 1 && ex.eyeScaleR) exScaleR = ex.eyeScaleR;
      u.white.visible = false;
      u.ball.visible = false;
      u.arc.visible = false;
      u.heartG.visible = false;
      u.glint.visible = false;
      if (mode === 'happyClosed') {
        u.arc.visible = true;
        u.arc.scale.setScalar(ex.arcScale || 1);
        state.eyeScaleBase[i].set(1, 1, 1);
      } else if (mode === 'heart') {
        u.heartG.visible = true;
        u.heartG.scale.setScalar(ex.heartScale || 1);
        u.heartG.position.set(0, 0.012, 0.054);
        state.eyeScaleBase[i].set(1, 1, 1);
      } else if (mode === 'white') {
        u.white.visible = true;
        u.white.scale.set(0.106 * (ex.whiteScaleX || 1), 0.143 * (ex.whiteScaleY || 1), 0.046);
        u.ball.visible = true;
        const b = new THREE.Vector3(0.6 * exScaleL[0], 0.6 * exScaleL[1], 0.92);
        u.ball.scale.copy(b);
        state.eyeScaleBase[i].copy(b);
        u.ball.position.z = 0.036;
      } else {
        // normal
        u.ball.visible = true;
        const b = new THREE.Vector3(exScaleL[0], exScaleL[1], 1);
        u.ball.scale.copy(b);
        state.eyeScaleBase[i].copy(b);
        u.glint.visible = !!ex.glint;
      }
      if (mode === 'white' || mode === 'happyClosed' || mode === 'heart') u.glint.visible = false;
      // tiny horizontal gaze shift for mischief
      if (name === 'mischievous') {
        u.ball.position.x = 0.012;
      }
    });

    // brows
    const baseTilt = ex.browTilt ?? 0.11;
    F.brows.forEach((bg) => {
      const u = bg.userData;
      const sx = u.sx;
      const sideCfg = (sx < 0 ? ex.browL : ex.browR) || {};
      let lift = ex.browLift || 0;
      if (opts.browLiftAdd) lift += opts.browLiftAdd;
      if (i1Wink(sx, opts) && sx < 0) lift -= 0.025;
      lift += sideCfg.lift || 0;
      let tilt = sideCfg.tilt !== undefined ? sideCfg.tilt : sx < 0 ? baseTilt : -baseTilt;
      if (opts.browTilt !== undefined && sideCfg.tilt === undefined) tilt = sx < 0 ? opts.browTilt : -opts.browTilt;
      const scX = sideCfg.scaleX ?? ex.browScaleX ?? opts.browScaleX ?? 1;
      const scY = sideCfg.scaleY ?? ex.browScaleY ?? opts.browScaleY ?? 1;
      bg.position.set(u.baseX, u.baseY + lift, u.baseZ + (ex.browZ || 0));
      bg.rotation.set(0, 0, tilt);
      bg.scale.set(scX, scY, 1);
    });

    // mouths
    const mouthName = opts.mouth || ex.mouth || 'smileOpen';
    Object.entries(F.mouths).forEach(([key, m]) => (m.visible = key === mouthName));
    const ms = opts.mouthScale || ex.mouthScale || [1, 1, 1];
    const my = (opts.mouthY !== undefined ? opts.mouthY : ex.mouthY) || 0;
    F.mouthAnchor.position.set(0, -0.145 + my, 0.03);
    F.mouthAnchor.scale.set(ms[0], ms[1], ms[2] || 1);

    // cheeks
    const bs = (opts.blushScale ?? ex.blushScale ?? 1);
    const by = ex.blushY || 0;
    F.cheeks.forEach((c, idx) => {
      c.scale.set(0.078 * bs, 0.05 * bs, 0.023);
      c.position.y = -0.048 + by;
    });
    M.blush.color.set(ex.blushColor || '#ff9668');
    F.cheeks.forEach((c) => c.material.color.set(ex.blushColor || '#ff9668'));

    // static tears
    if (ex.tears && !opts.noTears) {
      F.tears.forEach((tg, idx) => {
        const sx = idx === 0 ? -1 : 1;
        tg.visible = true;
        tg.position.set(sx * 0.225, -0.03, 0.085);
        tg.scale.setScalar(1);
      });
    }

    // eye options
    if (opts.winkLeft && F.eyes[0].userData.ball.visible === false) {
      // nothing else
    }
    applyBlink(0);
    state.expression = name;
  }

  function i1Wink(sx, opts) {
    return (sx < 0 && opts.winkLeft) || (sx > 0 && opts.winkRight);
  }

  /* ---------------- Animation props helpers ---------------- */
  function animateRunProps(t) {
    // dust puffs
    P.dust.visible = true;
    P.dust.children.forEach((pg, i) => {
      const ph = (t * 1.0 + i * 0.37) % 1;
      pg.position.set(-0.36 - ph * 0.42, 0.11 + i * 0.045 + ph * 0.07, 0.54 + i * 0.035);
      const sc = 0.72 + 0.5 * Math.sin(Math.PI * ph);
      pg.scale.setScalar(sc * (i === 0 ? 1.0 : 0.82));
    });
    P.speed.visible = true;
    P.speed.children.forEach((l, i) => {
      l.position.x = -0.9 - 0.06 * Math.sin(TAU * (t + i * 0.3));
      l.scale.setScalar(0.9 + 0.16 * Math.sin(TAU * (t + i * 0.33)));
    });
  }

  function animateConfetti(t) {
    CONFETTI_DATA.forEach((c, i) => {
      const mesh = P.confetti[i];
      const fall = (t * c.speed + c.phase) % 1;
      const y = 2.3 - fall * 2.25;
      const x = c.x + c.drift * Math.sin(TAU * (t + c.phase));
      mesh.visible = true;
      mesh.position.set(x, y, 0.24 + (i % 3) * 0.13);
      mesh.rotation.set(t * TAU * c.rotSpeed + i, t * TAU * (c.rotSpeed * 0.7) + i * 0.5, t * TAU + i);
      const sc = 0.85 + 0.3 * (i % 4) / 3;
      mesh.scale.set(sc, sc, 1);
    });
  }

  function animateTears(t, speed = 1) {
    F.tears.forEach((tg, idx) => {
      const sx = idx === 0 ? -1 : 1;
      const ph = (t * speed + idx * 0.5) % 1;
      tg.visible = true;
      tg.position.set(sx * (0.2 + 0.025 * Math.sin(ph * 6 + idx)), -0.015 - ph * 0.23, 0.085);
      const sc = 0.85 + 0.2 * Math.sin(Math.PI * ph);
      tg.scale.setScalar(sc);
    });
  }

  /* ---------------- Poses ---------------- */
  function clearPoseState() {
    resetControls();
    hideAllProps();
    neutralStance();
    setBody({});
    setRoot({});
    F.tears.forEach((t) => {
      t.position.set(0, 0, 0);
      t.scale.setScalar(1);
      t.visible = false;
    });
  }

  function applyPose(name, opts = {}) {
    clearPoseState();
    state.pose = name;
    state.animation = null;

    if (name === 'neutral') {
      applyExpression('happy');
      setContact({ scale: 1.0 });
      return;
    }

    if (name === 'hero') {
      applyExpression('happy', { winkLeft: true, browLiftAdd: 0.01 });
      setBody({ rz: -0.025, ry: 0.06, y: 0.01 });
      setArm('L', { ...NEUTRAL_ARMS.L, z: -0.84, x: 0.04, elbowZ: 0.36 });
      setArm('R', { z: 1.2, x: -0.16, y: 0.04, elbowZ: 1.46, elbowX: -0.1, handZ: 0.05, mode: 'thumbUp' });
      setSymbol('sparklesSmall');
      setContact({ scale: 1.0 });
      return;
    }

    if (name === 'running') {
      applyExpression('happy', { glint: true, browLiftAdd: 0.014 });
      setRoot({ x: 0.14, y: 0.1 });
      setBody({ y: 0.02, rz: -0.12, ry: 0.14, rx: 0.05 });
      setLeg('R', { x: -0.5, z: 0.55, shoeX: 0.02 });
      setLeg('L', { x: 0.5, z: -0.38, shoeX: 0.34 });
      setArm('L', { z: -0.78, x: -0.5, y: 0.25, elbowZ: 2.05, elbowX: -0.25, mode: 'fist' });
      setArm('R', { z: 1.15, x: 0.55, y: -0.1, elbowZ: -0.85, elbowX: -0.2, mode: 'fist' });
      animateRunProps(0.12);
      setContact({ x: 0.14, scale: 0.8, opacity: 0.72 });
      return;
    }

    if (name === 'jumping') {
      applyExpression('very_enthusiastic');
      setRoot({ y: 0.34 });
      setBody({ rz: -0.035, ry: 0.08, sx: 1.01, sy: 1.02 });
      setLeg('L', { x: -0.5, z: -0.28, shoeX: 0.32 });
      setLeg('R', { x: -0.24, z: 0.3, shoeX: 0.5 });
      setArm('L', { z: -2.32, x: -0.05, y: 0.08, elbowZ: -0.18, elbowX: -0.1 });
      setArm('R', { z: 2.28, x: -0.08, y: -0.08, elbowZ: 0.16, elbowX: -0.1, handZ: 0.15 });
      setSymbol('sparkles');
      setContact({ scale: 0.78, opacity: 0.55 });
      return;
    }

    if (name === 'dancing') {
      applyExpression('very_enthusiastic');
      setRoot({ x: -0.02, y: 0.04 });
      setBody({ rz: 0.085, ry: 0.15, y: 0.02, sx: 0.995, sy: 1.005 });
      setLeg('L', { x: -0.08, z: -0.14, shoeX: -0.05 });
      setLeg('R', { x: -0.3, z: 0.55, shoeX: 0.28 });
      setArm('L', { z: -2.32, x: -0.06, y: 0.16, elbowZ: -0.14, elbowX: -0.06, handZ: 0.15 });
      setArm('R', { z: 0.82, x: 0.16, y: -0.08, elbowZ: -1.12, elbowX: -0.25, mode: 'fist' });
      setSymbol('notes');
      setContact({ x: -0.02, scale: 0.94, opacity: 0.9 });
      return;
    }

    if (name === 'thumbs_up') {
      applyExpression('happy', { winkLeft: true, browLiftAdd: 0.01 });
      setRoot({ x: 0.02 });
      setBody({ rz: -0.03, ry: -0.07, y: 0.01 });
      setArm('L', { ...NEUTRAL_ARMS.L, z: -0.84, x: 0.04, elbowZ: 0.36 });
      setArm('R', { z: 1.2, x: -0.16, y: 0.04, elbowZ: 1.46, elbowX: -0.12, handZ: 0.05, mode: 'thumbUp' });
      setSymbol('sparklesSmall');
      setContact({ x: 0.02, scale: 1.0 });
      return;
    }

    if (name === 'sleeping') {
      applyExpression('proud', { mouth: 'smileClosed', noTears: true, arcScale: 0.9 });
      // Dozing off: leaning gently against a big cushion, hands folded on the tummy,
      // with a little sleep bubble and floating Zzz.
      setRoot({ x: -0.04, y: 0.0 });
      setBody({ x: -0.06, y: -0.02, rz: -0.12, ry: -0.04, rx: 0.02 });
      setLeg('L', { z: -0.07, x: 0.02, shoeX: 0.03 });
      setLeg('R', { z: 0.07, x: 0.02, shoeX: 0.03 });
      // Arms resting loosely at the sides: keeps the silhouette clean around the cheese drip.
      setArm('L', { z: -0.68, x: -0.2, y: 0.05, elbowZ: 0.62, elbowX: -0.12, handZ: 0.25, mode: 'open' });
      setArm('R', { z: 0.68, x: -0.2, y: -0.05, elbowZ: -0.62, elbowX: -0.12, handZ: -0.25, mode: 'open' });
      place(P.pillow, [0.72, 1.36, -0.36], [-0.08, 0.06, -0.42], [0.98, 0.98, 1.0]);
      place(P.sleepBubble, [0.245, -0.165, 0.14], [0, 0, 0], 0.112);
      const specs = [
        { p: [0.93, 1.95, 0.2], r: 0, s: 0.36 },
        { p: [1.18, 2.1, 0.16], r: 0, s: 0.285 },
        { p: [1.4, 2.22, 0.12], r: 0, s: 0.23 },
      ];
      specs.forEach((sp, i) => place(P.zzz[i], sp.p, [0, 0, sp.r], sp.s));
      setContact({ x: -0.02, z: 0.02, scale: 1.02, sx: 1.05, sz: 1.08, opacity: 0.9 });
      return;
    }

    if (name === 'presenting') {
      applyExpression('very_enthusiastic');
      setRoot({ x: 0.14, y: 0.0 });
      setBody({ rz: -0.03, ry: 0.12, y: 0.0 });
      setLeg('L', { z: -0.04 });
      setLeg('R', { z: 0.05, x: -0.05 });
      // left arm holds the plate out on the viewer's left
      setArm('L', { z: -1.14, x: -0.22, y: 0.5, elbowZ: 0.72, elbowX: -0.2, handZ: -0.15, mode: 'open' });
      // right arm gestures toward the plate
      setArm('R', { z: 1.16, x: -0.34, y: -0.42, elbowZ: -1.72, elbowX: -0.18, handZ: 0.2, mode: 'open' });
      place(P.plate, [-0.96, 0.96, 0.46], [0.54, 0.12, 0.08], 1.0);
      setSymbol('sparklesSmall');
      setContact({ x: 0.14, scale: 1.0 });
      return;
    }

    if (name === 'eating') {
      applyExpression('happy', {
        eyeModeL: 'happyClosed',
        eyeModeR: 'happyClosed',
        browLiftAdd: 0.025,
        mouthScale: [0.95, 0.95, 1],
      });
      setRoot({ x: 0.0, y: 0.0 });
      setBody({ rz: 0.02, ry: -0.06, y: 0.0 });
      setLeg('L', { z: -0.05 });
      setLeg('R', { z: 0.05 });
      // viewer-left hand brings the bite to the mouth
      setArm('L', { z: -1.42, x: -0.1, y: 0.72, elbowZ: -1.02, elbowX: -0.2, elbowY: 0.15, handZ: -0.2, handY: 0.2, mode: 'fist' });
      // right hand rests on the tummy
      setArm('R', { z: 0.44, x: -0.42, y: -0.15, elbowZ: -1.5, elbowX: -0.2, handZ: 0.1, mode: 'open' });
      P.snack.visible = true;
      setSymbol('sparklesSmall');
      setContact({ x: 0.0, scale: 1.0 });
      return;
    }

    // fallback
    applyExpression('happy');
    setContact({ scale: 1.0 });
  }

  /* ---------------- Animations ---------------- */
  function animationSetup(def, opts = {}) {
    clearPoseState();
    state.pose = null;
    state.animation = def.id;
    setRoot({});
    setBody({});
    neutralStance();
    applyExpression(def.expression, def.exprOpts || {});
  }

  const ANIM_FUNCS = {
    idle(t) {
      const ph = TAU * t;
      const breath = Math.sin(ph);
      setBody({
        y: 0.014 + 0.012 * breath,
        ry: 0.028 * Math.sin(ph),
        rz: 0.016 * Math.sin(ph + 0.4),
        sx: 1 - 0.008 * breath,
        sy: 1 + 0.018 * breath,
        sz: 1 + 0.008 * breath,
      });
      setArm('L', {
        ...NEUTRAL_ARMS.L,
        z: -0.62 + 0.04 * Math.sin(ph - 0.3),
        x: -0.04 + 0.035 * Math.sin(ph + 0.2),
        elbowZ: 0.42 - 0.05 * Math.sin(ph - 0.3),
      });
      setArm('R', {
        ...NEUTRAL_ARMS.R,
        z: 0.62 - 0.04 * Math.sin(ph - 0.3),
        x: -0.04 + 0.035 * Math.sin(ph + 0.7),
        elbowZ: -0.42 + 0.05 * Math.sin(ph - 0.3),
      });
      setRoot({ x: 0.01 * Math.sin(ph) });
      // natural blink around t = 0.7
      const k = 1 - Math.min(1, Math.abs(t - 0.7) / 0.105);
      applyBlink(k * k * (3 - 2 * k));
      setContact({ x: 0.01 * Math.sin(ph), scale: 1.0 });
    },

    walk(t) {
      const ph = TAU * t;
      const s = Math.sin(ph);
      const bounce = 0.5 - 0.5 * Math.cos(2 * ph);
      // Turn the whole character slightly so the stride reads clearly in 3/4 view.
      setRoot({ x: 0.06, y: 0.045 * bounce, ry: 0.36 });
      setBody({
        y: 0.005 + 0.014 * bounce,
        rx: 0.045,
        ry: -0.1 + 0.075 * s,
        rz: 0.045 * s,
        sx: 1.005,
        sy: 1.012 - 0.022 * bounce,
      });
      setLeg('L', { x: -0.52 * s, z: -0.03, shoeX: -0.2 * Math.sin(ph - 0.45) + 0.15 * s });
      setLeg('R', { x: 0.52 * s, z: 0.03, shoeX: 0.2 * Math.sin(ph - 0.45) - 0.15 * s });
      setArm('L', {
        ...NEUTRAL_ARMS.L,
        z: -0.62,
        x: 0.46 * s - 0.03,
        y: 0.06,
        elbowZ: 0.52 + 0.12 * s,
        elbowX: -0.12,
      });
      setArm('R', {
        ...NEUTRAL_ARMS.R,
        z: 0.62,
        x: -0.46 * s - 0.03,
        y: -0.06,
        elbowZ: -0.52 + 0.12 * s,
        elbowX: -0.12,
      });
      setContact({ x: 0.06, scale: 0.92 + 0.08 * bounce, opacity: 0.94 });
    },

    run(t) {
      const ph = TAU * t;
      const s = Math.sin(ph);
      const bounce = 0.5 - 0.5 * Math.cos(2 * ph);
      // 3/4 running orientation so the stride and arm pump read clearly.
      setRoot({ x: 0.2, y: 0.05 + 0.06 * bounce, ry: 0.46 });
      setBody({
        y: 0.02 + 0.01 * bounce,
        rx: 0.09,
        ry: -0.15 + 0.12 * s,
        rz: 0.04 * s + 0.02,
        sx: 1.01,
        sy: 1.0 + 0.02 * (0.5 - bounce),
      });
      setLeg('L', { x: -0.95 * s - 0.1, z: -0.05, shoeX: 0.26 - 0.26 * s });
      setLeg('R', { x: 0.95 * s - 0.1, z: 0.05, shoeX: 0.26 + 0.26 * s });
      setArm('L', {
        z: -0.42,
        x: 0.85 * s - 0.12,
        y: 0.1,
        elbowZ: 1.0,
        elbowX: -0.3,
        mode: 'fist',
      });
      setArm('R', {
        z: 0.42,
        x: -0.85 * s - 0.12,
        y: -0.1,
        elbowZ: -1.0,
        elbowX: -0.3,
        mode: 'fist',
      });
      animateRunProps(t);
      setContact({ x: 0.2, scale: 0.86 + 0.08 * bounce, opacity: 0.75 });
    },

    jump(t) {
      const crouchPre = smooth(0, 0.16, t) * (1 - smooth(0.16, 0.3, t));
      const crouchLand = smooth(0.76, 0.84, t) * (1 - smooth(0.86, 0.98, t));
      const uAir = clamp01((t - 0.22) / 0.58);
      const inAir = smooth(0.22, 0.26, t) * (1 - smooth(0.76, 0.8, t));
      const h = t > 0.22 && t < 0.8 ? 4 * 0.56 * uAir * (1 - uAir) : 0;
      const vShape = inAir * Math.abs(1 - 2 * uAir);
      const crouch = crouchPre + crouchLand;
      const armUp = smooth(0.18, 0.34, t) * (1 - smooth(0.72, 0.86, t));
      const armBack = crouchPre;

      setRoot({ y: h });
      setBody({
        y: -0.085 * crouch,
        rz: 0.025 * Math.sin(TAU * t),
        ry: 0.05 * Math.sin(TAU * t),
        sx: 1 + 0.075 * crouch - 0.035 * vShape,
        sy: 1 - 0.1 * crouch + 0.065 * vShape,
      });
      const legTuck = inAir;
      setLeg('L', {
        x: -0.5 * legTuck - 0.1 * crouch,
        z: -0.3 * legTuck - 0.26 * crouch,
        shoeX: 0.34 * legTuck,
      });
      setLeg('R', {
        x: -0.36 * legTuck - 0.1 * crouch,
        z: 0.32 * legTuck + 0.26 * crouch,
        shoeX: 0.46 * legTuck,
      });
      setArm('L', {
        z: -0.62 - 1.72 * armUp + 0.18 * armBack,
        x: -0.04 + 0.55 * armBack - 0.1 * armUp,
        y: 0.08 * armUp,
        elbowZ: 0.42 - 0.56 * armUp,
        elbowX: -0.06,
        handZ: 0.1 * armUp,
      });
      setArm('R', {
        z: 0.62 + 1.72 * armUp - 0.18 * armBack,
        x: -0.04 + 0.55 * armBack - 0.1 * armUp,
        y: -0.08 * armUp,
        elbowZ: -0.42 + 0.56 * armUp,
        elbowX: -0.06,
        handZ: -0.1 * armUp,
      });
      if (armUp > 0.25) {
        setSparkles(
          [
            { p: [0.86, 1.92 + 0.2 * armUp, 0.12], r: 0.2, s: 0.36 * armUp },
            { p: [-0.86, 1.74 + 0.2 * armUp, 0.12], r: -0.18, s: 0.27 * armUp },
          ],
          t,
          0.04
        );
      }
      setContact({ scale: 1 - 0.35 * (h / 0.56), opacity: 1 - 0.55 * (h / 0.56) });
    },

    dance(t) {
      const ph = TAU * t;
      const sway = Math.sin(ph);
      const beat = Math.sin(TAU * 2 * t);
      const bounce = 0.5 - 0.5 * Math.cos(TAU * 4 * t);
      const upR = 0.5 + 0.5 * sway;
      const upL = 0.5 - 0.5 * sway;
      const rx = 0.055 * sway;
      setRoot({ x: rx, y: 0.02 + 0.055 * Math.pow(bounce, 0.8) });
      setBody({
        y: 0.0 + 0.02 * bounce,
        rz: 0.12 * sway,
        ry: 0.16 * sway,
        rx: 0.02,
        sx: 1 + 0.025 * (0.5 - bounce),
        sy: 1 + 0.03 * bounce - 0.02 * (1 - bounce),
      });
      const kickR = Math.max(0, sway);
      const kickL = Math.max(0, -sway);
      setLeg('L', { x: -0.22 * kickL, z: -0.08 - 0.5 * kickL, shoeX: 0.22 * kickL + 0.05 * beat });
      setLeg('R', { x: -0.22 * kickR, z: 0.08 + 0.5 * kickR, shoeX: 0.22 * kickR - 0.05 * beat });
      setArm('L', {
        z: mix(-0.85, -2.34, upL),
        x: mix(0.12, -0.08, upL),
        y: 0.16 * upL,
        elbowZ: mix(1.12, -0.12, upL),
        elbowX: -0.1,
        handZ: 0.16 * beat * upL,
      });
      setArm('R', {
        z: mix(0.85, 2.34, upR),
        x: mix(0.12, -0.08, upR),
        y: -0.16 * upR,
        elbowZ: mix(-1.12, 0.12, upR),
        elbowX: -0.1,
        handZ: -0.16 * beat * upR,
      });
      setNotes(t, true);
      setSparkles(
        [
          { p: [0.98, 1.62, 0.1], r: 0.25, s: 0.24 },
          { p: [-1.0, 1.58, 0.1], r: -0.2, s: 0.2 },
        ],
        t,
        0.04
      );
      setContact({ x: rx, scale: 0.95, opacity: 0.9 });
    },

    celebrate(t) {
      const ph = TAU * t;
      const hop = Math.pow(Math.abs(Math.sin(ph)), 0.85);
      const squash = 1 - hop;
      const wave = Math.sin(TAU * 4 * t);
      const rootX = 0.075 * Math.sin(ph);
      setRoot({ x: rootX, y: 0.22 * hop });
      setBody({
        y: -0.055 * squash + 0.01 * hop,
        rz: 0.055 * Math.sin(ph),
        ry: 0.12 * Math.sin(TAU * t * 2),
        rx: 0.02 + 0.03 * Math.sin(TAU * 2 * t),
        sx: 1 + 0.06 * squash - 0.04 * hop,
        sy: 1 - 0.06 * squash + 0.075 * hop,
      });
      const tuck = hop;
      setLeg('L', {
        x: -0.34 * tuck,
        z: -0.26 * tuck - 0.12 * squash,
        shoeX: 0.3 * tuck,
      });
      setLeg('R', {
        x: -0.34 * tuck,
        z: 0.26 * tuck + 0.12 * squash,
        shoeX: 0.3 * tuck,
      });
      setArm('L', {
        z: -2.34 - 0.1 * wave,
        x: -0.08 * Math.sin(TAU * t * 2),
        y: 0.08 + 0.12 * wave,
        elbowZ: -0.14 + 0.26 * wave,
        elbowX: -0.08,
        handZ: 0.2 * wave,
      });
      setArm('R', {
        z: 2.34 - 0.1 * wave,
        x: 0.08 * Math.sin(TAU * t * 2),
        y: -0.08 + 0.12 * wave,
        elbowZ: 0.14 + 0.26 * wave,
        elbowX: -0.08,
        handZ: -0.2 * wave,
      });
      // confetti + sparkles
      animateConfetti(t);
      setSparkles(
        [
          { p: [0.96, 1.92 + 0.12 * hop, 0.1], r: 0.25, s: 0.34 },
          { p: [-0.98, 1.82 + 0.12 * hop, 0.1], r: -0.2, s: 0.27 },
          { p: [0.84, 2.12 + 0.1 * hop, 0.06], r: 0.35, s: 0.18 },
        ],
        t,
        0.04
      );
      setContact({ x: rootX, scale: 1 - 0.32 * hop, opacity: 1 - 0.42 * hop });
    },

    blink(t) {
      const k = smooth(0.28, 0.4, t) * (1 - smooth(0.46, 0.62, t));
      const breath = Math.sin(TAU * t);
      setBody({
        y: 0.008 + 0.006 * breath,
        sy: 1 + 0.008 * breath,
        sx: 1 - 0.004 * breath,
        ry: 0.02 * Math.sin(TAU * t),
      });
      applyBlink(k);
      setContact({ scale: 1.0 });
    },

    sad(t) {
      const ph = TAU * t;
      const sigh = 0.5 - 0.5 * Math.cos(ph);
      setBody({
        y: -0.05 + 0.022 * sigh,
        rx: 0.075,
        ry: 0.03 * Math.sin(ph),
        rz: 0.02 * Math.sin(ph + 0.3),
        sx: 1.02,
        sy: 0.955 + 0.028 * sigh,
      });
      setArm('L', {
        ...NEUTRAL_ARMS.L,
        z: -0.34 + 0.03 * sigh,
        x: 0.06,
        y: 0.05,
        elbowZ: 0.14,
        elbowX: 0.1,
        handZ: 0.08,
      });
      setArm('R', {
        ...NEUTRAL_ARMS.R,
        z: 0.34 - 0.03 * sigh,
        x: 0.06,
        y: -0.05,
        elbowZ: -0.14,
        elbowX: 0.1,
        handZ: -0.08,
      });
      animateTears(t, 1.0);
      // two small blue drops on the floor
      setContact({ scale: 0.95, opacity: 0.9 });
    },

    surprised(t) {
      const antic = smooth(0, 0.08, t) * (1 - smooth(0.08, 0.16, t));
      // Release eases out until t = 1 so the last frame is still gently moving into frame 0.
      const pop = smooth(0.08, 0.22, t) * (1 - smooth(0.7, 1.0, t));
      const wob = pop * Math.sin(TAU * 2 * t + 0.6);
      const breath = pop * Math.sin(TAU * 3 * t + 0.35);
      const tremble = pop * Math.sin(TAU * t * 8) * 0.018;
      setRoot({ y: 0.17 * pop, x: 0.025 * pop * Math.sin(TAU * 4 * t) + 0.014 * wob });
      setBody({
        y: -0.05 * antic + 0.02 * pop + 0.008 * wob,
        rx: tremble,
        ry: 0.04 * pop * Math.sin(TAU * 2 * t) + 0.035 * wob,
        rz: 0.015 * pop * Math.sin(TAU * 4 * t + 0.5) + 0.022 * wob,
        sx: 1 + 0.06 * antic - 0.035 * pop + 0.012 * breath,
        sy: 1 - 0.075 * antic + 0.07 * pop - 0.014 * breath,
      });
      setArm('L', {
        z: -0.62 - 0.9 * pop + 0.06 * wob,
        x: -0.04 - 0.16 * pop,
        y: 0.1 * pop + 0.035 * wob,
        elbowZ: 0.42 - 0.24 * pop + 0.08 * wob,
        elbowX: -0.06,
        handZ: 0.25 * pop + 0.1 * wob,
      });
      setArm('R', {
        z: 0.62 + 0.9 * pop + 0.06 * wob,
        x: -0.04 - 0.16 * pop,
        y: -0.1 * pop - 0.035 * wob,
        elbowZ: -0.42 + 0.24 * pop - 0.08 * wob,
        elbowX: -0.06,
        handZ: -0.25 * pop - 0.1 * wob,
      });
      setLeg('L', { z: -0.14 * pop - 0.03 * wob, x: -0.06 * pop, shoeX: 0.1 * pop });
      setLeg('R', { z: 0.14 * pop - 0.03 * wob, x: -0.06 * pop, shoeX: 0.1 * pop });
      // exclamation and sweat drop
      place(P.exclaim, [0.8, 1.9 + 0.16 * pop + 0.03 * wob, 0.14], [0, 0, 0.15 + 0.07 * wob], 0.9 + 0.12 * pop + 0.04 * breath);
      place(P.sweat, [0.52 + 0.04 * pop + 0.02 * wob, 1.7 - 0.12 * pop - 0.03 * breath, 0.42], [0, 0, -0.35 + 0.1 * wob], 0.08 + 0.012 * breath);
      setContact({ x: 0.025 * pop * Math.sin(TAU * 4 * t) + 0.014 * wob, scale: 1 - 0.28 * pop, opacity: 1 - 0.4 * pop });
    },
  };

  const ANIM_BY_ID = Object.fromEntries(ANIMATIONS_META.map((d) => [d.id, d]));
  const ANIM_EXPR = {
    idle: { expression: 'happy' },
    walk: { expression: 'happy' },
    run: { expression: 'happy', exprOpts: { glint: true } },
    jump: { expression: 'very_enthusiastic' },
    dance: { expression: 'very_enthusiastic' },
    celebrate: { expression: 'very_enthusiastic' },
    blink: { expression: 'happy' },
    sad: { expression: 'sad', exprOpts: { noTears: true } },
    surprised: { expression: 'surprised' },
  };

  function applyAnimation(name, t) {
    const def = ANIM_BY_ID[name];
    if (!def) throw new Error(`Unknown animation ${name}`);
    const expr = { ...ANIM_EXPR[name] };
    animationSetup({ id: name, ...expr });
    ANIM_FUNCS[name](t);
    state.animation = name;
  }

  function applyHero() {
    applyPose('hero');
  }

  const EXPR_SYMBOLS = {
    very_enthusiastic: 'sparkles',
    surprised: 'surprised',
    angry: 'anger',
    tired: 'zzz',
    proud: 'sparklesSmall',
    in_love: 'hearts',
  };

  // Expression portrait used for the "expressions/" library: neutral stance, full face, icon props.
  function applyExpressionAsset(name) {
    clearPoseState();
    neutralStance();
    setBody({});
    setRoot({});
    applyExpression(name);
    setSymbol(EXPR_SYMBOLS[name] || null);
    setContact({ scale: 1.0 });
  }

  return {
    state,
    resetControls,
    clearPoseState,
    applyExpression,
    applyExpressionAsset,
    EXPR_SYMBOLS,
    applyBlink,
    hideIcons,
    applyPose,
    applyHero,
    applyAnimation,
    setContact,
    ANIM_FUNCS,
    hideAllProps,
    setSymbol,
    // helpers for debug
    setArm,
    setLeg,
    setBody,
    setRoot,
    neutralStance,
    place,
  };
}
