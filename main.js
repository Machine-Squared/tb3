// Scene wiring, input, gait state machine, follow/chase camera, hoofstep audio.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createEnvironment } from './env.js';
import { createHorse, createHorseAnimator } from './horse.js';

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xd9e4ec, 90, 320);

const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 1000);
camera.position.set(5.5, 3.2, -7);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 2.2;
controls.maxDistance = 45;
controls.maxPolarAngle = 1.52;

createEnvironment(scene);

// lighting: sun follows the horse so the shadow frustum stays tight
const sun = new THREE.DirectionalLight(0xfff1d6, 2.6);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -18; sun.shadow.camera.right = 18;
sun.shadow.camera.top = 18; sun.shadow.camera.bottom = -18;
sun.shadow.camera.near = 1; sun.shadow.camera.far = 90;
sun.shadow.bias = -0.0006;
const SUN_OFF = new THREE.Vector3(14, 22, 10);
scene.add(sun, sun.target);
scene.add(new THREE.HemisphereLight(0xbfd8ff, 0x556b3f, 0.85));

// ---- horse ----------------------------------------------------------------
const horse = createHorse();
horse.group.position.set(0, 0, 0);
scene.add(horse.group);

// ---- hoofstep audio (synth, initialized on first gesture) -----------------
let actx = null;
function initAudio() {
  if (!actx) {
    try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch { actx = null; }
  }
  if (actx && actx.state === 'suspended') actx.resume();
}
function clop(vol = 0.4) {
  if (!actx || actx.state !== 'running') return;
  const t = actx.currentTime;
  const dur = 0.07;
  const buf = actx.createBuffer(1, actx.sampleRate * dur, actx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const src = actx.createBufferSource();
  src.buffer = buf;
  const bp = actx.createBiquadFilter();
  bp.type = 'bandpass'; bp.frequency.value = 750 + Math.random() * 300; bp.Q.value = 1.4;
  const gain = actx.createGain();
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(bp).connect(gain).connect(actx.destination);
  src.start(t);
}

const animator = createHorseAnimator(horse, () => clop(0.12 + gaitState.speed * 0.04));

// ---- input ----------------------------------------------------------------
const keys = {};
addEventListener('keydown', (e) => {
  keys[e.key.toLowerCase()] = true;
  initAudio();
  if (e.key.toLowerCase() === 'c') chase = !chase;
});
addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
addEventListener('pointerdown', initAudio);

let chase = false;

// click: hit horse -> nuzzle; hit ground -> walk there
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
let clickTarget = null;
renderer.domElement.addEventListener('click', (e) => {
  ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hitHorse = ray.intersectObject(horse.group, true);
  if (hitHorse.length) { animator.triggerNuzzle(); return; }
  const hitGround = ray.intersectObject(scene.getObjectByName('ground'));
  if (hitGround.length) {
    const p = hitGround[0].point;
    if (Math.hypot(p.x - horse.group.position.x, p.z - horse.group.position.z) > 2) {
      clickTarget = new THREE.Vector3(p.x, 0, p.z);
    }
  }
});

// ---- gait state machine ----------------------------------------------------
const gaitState = { speed: 0, gait: 'idle' };
const FORWARD = new THREE.Vector3();
const clock = new THREE.Clock();
const statusEl = document.getElementById('status');
const FENCE_R = 24.2;

function step(dt, t) {
  const k = (c) => keys[c];
  let want = 0;
  let turn = 0;
  if (k('w') || k('arrowup')) want = k('shift') ? 6.2 : 1.5;
  if (k('s') || k('arrowdown')) want = -0.7;
  if (k('a') || k('arrowleft')) turn += 1;
  if (k('d') || k('arrowright')) turn -= 1;

  // walk-to-point overrides manual forward input
  if (clickTarget) {
    const d = clickTarget.clone().sub(horse.group.position);
    const dist = d.length();
    if (dist < 0.6) { clickTarget = null; }
    else {
      want = 1.5;
      const desiredYaw = Math.atan2(d.x, d.z);
      let dyaw = desiredYaw - horse.group.rotation.y;
      dyaw = Math.atan2(Math.sin(dyaw), Math.cos(dyaw));
      turn = THREE.MathUtils.clamp(dyaw * 2.5, -1, 1);
    }
  }

  // accelerate/decelerate
  gaitState.speed += (want - gaitState.speed) * Math.min(1, dt * 2.6);
  if (Math.abs(gaitState.speed) < 0.05 && want === 0) gaitState.speed = 0;

  const a = Math.abs(gaitState.speed);
  gaitState.gait = a < 0.12 ? 'idle' : a > 4.2 ? 'gallop' : 'walk';
  if (want < 0) gaitState.gait = a < 0.12 ? 'idle' : 'walk';

  // turning
  horse.group.rotation.y += turn * dt * (2.0 + a * 0.12);

  // locomotion
  FORWARD.set(Math.sin(horse.group.rotation.y), 0, Math.cos(horse.group.rotation.y));
  horse.group.position.addScaledVector(FORWARD, gaitState.speed * dt);

  // keep inside the paddock
  const p = horse.group.position;
  const r = Math.hypot(p.x, p.z);
  if (r > FENCE_R) { p.multiplyScalar(FENCE_R / r); if (gaitState.speed > 0) gaitState.speed *= 0.3; }

  animator.update(dt, t, { speed: gaitState.speed, gait: gaitState.gait });

  // sun & shadow follow the horse
  sun.position.copy(p).add(SUN_OFF);
  sun.target.position.copy(p);

  // camera
  const focus = p.clone().add(new THREE.Vector3(0, 1.25, 0));
  if (chase) {
    controls.enabled = false;
    const right = new THREE.Vector3(Math.cos(horse.group.rotation.y), 0, -Math.sin(horse.group.rotation.y));
    const desired = p.clone()
      .addScaledVector(right, 4.5)
      .addScaledVector(FORWARD, -1.0)
      .add(new THREE.Vector3(0, 2.1, 0));
    camera.position.lerp(desired, 1 - Math.pow(0.02, dt));
    camera.lookAt(focus);
  } else {
    controls.enabled = true;
    controls.target.lerp(focus, 1 - Math.pow(0.001, dt));
    controls.update();
  }

  if (statusEl) {
    const kmh = (Math.abs(gaitState.speed) * 3.6).toFixed(1);
    statusEl.textContent = `gait: ${gaitState.gait}  ·  ${kmh} km/h${clickTarget ? '  ·  walking to marker' : ''}`;
  }
}

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  step(dt, clock.elapsedTime);
  renderer.render(scene, camera);
});

window.__horse = { camera, controls, horse: horse.group, gaitState }; // dev handle
