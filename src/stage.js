import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildMascot } from './character.js';
import { createState } from './state.js';

const DEG = Math.PI / 180;

export const SHOTS = {
  // Shared framing for expressions and animations (square).
  portrait: { target: [0.03, 1.09, 0], azimuth: -10, elevation: 5, distance: 6.15, fov: 24 },
  pose: { target: [0.04, 1.1, 0], azimuth: -11, elevation: 5, distance: 6.4, fov: 24 },
  poseWideLeft: { target: [-0.12, 1.08, 0], azimuth: -8, elevation: 5, distance: 6.9, fov: 24 },
  poseSleep: { target: [0.22, 1.15, 0], azimuth: -8, elevation: 5, distance: 6.65, fov: 24 },
  animJump: { target: [0.03, 1.17, 0], azimuth: -10, elevation: 5, distance: 6.7, fov: 24 },
  animCelebrate: { target: [0.04, 1.15, 0], azimuth: -10, elevation: 5, distance: 6.45, fov: 24 },
  posePresent: { target: [-0.2, 1.08, 0], azimuth: -8, elevation: 5, distance: 6.95, fov: 24 },
  hero: { target: [0.02, 1.08, 0], azimuth: -15, elevation: 5, distance: 6.15, fov: 24 },
  front: { target: [0, 1.02, 0], azimuth: 0, elevation: 2.5, distance: 6.0, fov: 24 },
  side: { target: [0, 1.02, 0], azimuth: -86, elevation: 3, distance: 6.0, fov: 24 },
  back: { target: [0, 1.02, 0], azimuth: 180, elevation: 3, distance: 6.0, fov: 24 },
  threeQuarter: { target: [0, 1.02, 0], azimuth: -34, elevation: 4, distance: 6.0, fov: 24 },
};

export const ANIM_SHOTS = {
  jump: SHOTS.animJump,
  celebrate: SHOTS.animCelebrate,
};

export function createStage({ canvas, width = 1024, height = 1024, pixelRatio = 1, shadows = true, exposure = 0.92, envIntensity = 0.45 } = {}) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(width, height, false);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = exposure;
  renderer.shadowMap.enabled = shadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(24, width / height, 0.1, 60);

  // Studio environment for soft PBR reflections
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = envIntensity;

  // Lights: warm key, peach fill, golden rim
  const hemi = new THREE.HemisphereLight(0xfff3e2, 0x7d3f1c, 0.38);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xfff0dd, 2.15);
  key.position.set(-3.3, 6.0, 5.6);
  key.target.position.set(0, 1.05, 0);
  key.castShadow = shadows;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -2.8;
  key.shadow.camera.right = 2.8;
  key.shadow.camera.top = 3.2;
  key.shadow.camera.bottom = -1.4;
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 18;
  key.shadow.bias = -0.00025;
  key.shadow.normalBias = 0.022;
  key.shadow.radius = 3.2;
  scene.add(key, key.target);

  const fill = new THREE.DirectionalLight(0xffd4b0, 0.46);
  fill.position.set(4.4, 2.6, 4.2);
  fill.target.position.set(0, 1.0, 0);
  scene.add(fill, fill.target);

  const rim = new THREE.DirectionalLight(0xffe0bd, 1.35);
  rim.position.set(3.4, 4.0, -4.6);
  rim.target.position.set(0, 1.2, 0);
  scene.add(rim, rim.target);

  const rimLeft = new THREE.DirectionalLight(0xffd7b4, 0.55);
  rimLeft.position.set(-4.2, 2.2, -3.6);
  rimLeft.target.position.set(0, 1.0, 0);
  scene.add(rimLeft, rimLeft.target);

  // Ground shadow catcher (transparent PNG-friendly)
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 14),
    new THREE.ShadowMaterial({ color: 0x5c2b11, opacity: 0.19, transparent: true })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.001;
  shadowPlane.receiveShadow = true;
  shadowPlane.name = 'ShadowCatcher';
  scene.add(shadowPlane);

  // Build mascot & state
  const C = buildMascot();
  const S = createState(C);
  scene.add(C.propRoot);
  scene.add(C.rig.root);

  if (shadows) {
    C.rig.root.traverse((o) => {
      if (o.isMesh) {
        if (o.material && o.material.transparent && o.material.depthWrite === false) {
          o.castShadow = false;
        }
      }
    });
  }

  let currentShot = { ...SHOTS.portrait };
  function setShot(shot) {
    currentShot = { ...currentShot, ...shot };
    const [tx, ty, tz] = currentShot.target;
    const az = currentShot.azimuth * DEG;
    const el = currentShot.elevation * DEG;
    const d = currentShot.distance;
    camera.fov = currentShot.fov || 24;
    camera.aspect = width / height;
    camera.position.set(tx + d * Math.sin(az) * Math.cos(el), ty + d * Math.sin(el), tz + d * Math.cos(az) * Math.cos(el));
    camera.lookAt(tx, ty, tz);
    camera.updateProjectionMatrix();
  }

  function resize(w, h, ratio = pixelRatio) {
    width = w;
    height = h;
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    setShot({});
  }

  function render() {
    renderer.render(scene, camera);
  }

  // Initial state
  S.applyPose('neutral');
  setShot(SHOTS.portrait);
  render();
  render();

  return {
    THREE,
    renderer,
    scene,
    camera,
    C,
    S,
    render,
    setShot,
    animShot(id) {
      setShot(ANIM_SHOTS[id] || SHOTS.portrait);
    },
    resize,
    snap() {
      render();
      return renderer.domElement.toDataURL('image/png');
    },
    getSize: () => ({ width, height }),
  };
}
