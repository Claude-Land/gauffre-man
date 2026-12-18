import * as THREE from 'three';
import { createStage, SHOTS, ANIM_SHOTS } from './stage.js';
import { EXPRESSIONS_META, POSES_META, ANIMATIONS_META } from './state.js';
import { exportGLB } from './glb.js';

const canvas = document.getElementById('stage');
const stage = createStage({ canvas, width: 1024, height: 1024 });

window.CROQ = {
  THREE,
  stage,
  SHOTS,
  ANIM_SHOTS,
  EXPRESSIONS_META,
  POSES_META,
  ANIMATIONS_META,
  exportGLB: () => exportGLB(stage, ANIMATIONS_META),
  ready: true,
};
