// Procedural horse: geometry, hierarchy and gait animation. No external assets.
import * as THREE from 'three';

const MAT = {
  coat:     new THREE.MeshStandardMaterial({ color: 0x7a5236, roughness: 0.72 }),
  coatDark: new THREE.MeshStandardMaterial({ color: 0x5d3d26, roughness: 0.72 }),
  mane:     new THREE.MeshStandardMaterial({ color: 0x2b1d14, roughness: 0.9 }),
  hoof:     new THREE.MeshStandardMaterial({ color: 0x1c150f, roughness: 0.55 }),
  eye:      new THREE.MeshStandardMaterial({ color: 0x100a06, roughness: 0.25 }),
  pink:     new THREE.MeshStandardMaterial({ color: 0x7d5248, roughness: 0.75 }),
};

function M(geo, mat, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1 } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.scale.set(sx, sy, sz);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

const G = (x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); return g; };
const HALF_PI = Math.PI / 2;

// ---------------------------------------------------------------------------
// Horse rig. Horse faces +Z. Units are meters; hooves rest near y = 0.
// ---------------------------------------------------------------------------
export function createHorse() {
  const group = new THREE.Group();
  const rig = G(0, 0, 0);                 // animated bob/pitch lives here
  group.add(rig);

  // ---- torso -------------------------------------------------------------
  const torso = G(0, 1.45, 0);
  rig.add(torso);
  torso.add(M(new THREE.CapsuleGeometry(0.34, 0.95, 8, 16), MAT.coat, { z: -0.15, rx: HALF_PI })); // barrel
  torso.add(M(new THREE.CapsuleGeometry(0.33, 0.35, 8, 16), MAT.coat, { y: 0.02, z: 0.72, rx: HALF_PI })); // chest
  torso.add(M(new THREE.SphereGeometry(0.30, 16, 12), MAT.coat, { y: 0.18, z: 0.95 }));            // withers
  torso.add(M(new THREE.CapsuleGeometry(0.36, 0.45, 8, 16), MAT.coat, { y: -0.03, z: -0.9, rx: HALF_PI })); // hindquarters
  torso.add(M(new THREE.SphereGeometry(0.34, 16, 12), MAT.coat, { y: 0.04, z: -1.18, sy: 1.05 })); // rump
  torso.add(M(new THREE.SphereGeometry(0.20, 12, 10), MAT.coatDark, { y: -0.22, z: 0.55, sy: 0.7, sz: 1.6 })); // belly shading

  // ---- neck & head -------------------------------------------------------
  const neck1 = G(0, 0.26, 0.98);
  neck1.rotation.x = -0.85;               // lower neck rises at ~41 deg
  torso.add(neck1);
  neck1.add(M(new THREE.CapsuleGeometry(0.16, 0.26, 8, 14), MAT.coat, { y: 0.23 }));

  const neck2 = G(0, 0.40, 0);
  neck2.rotation.x = 0.45;                // upper neck steepens
  neck1.add(neck2);
  neck2.add(M(new THREE.CapsuleGeometry(0.125, 0.16, 8, 14), MAT.coat, { y: 0.17 }));

  const head = G(0, 0.32, 0);
  head.rotation.x = 0.5;                  // head points slightly down/forward
  neck2.add(head);

  head.add(M(new THREE.CapsuleGeometry(0.115, 0.16, 8, 14), MAT.coat, { y: 0.02, z: 0.12, rx: HALF_PI })); // skull
  head.add(M(new THREE.CapsuleGeometry(0.075, 0.13, 8, 12), MAT.coat, { y: -0.07, z: 0.27, rx: HALF_PI, sy: 0.9 })); // muzzle
  head.add(M(new THREE.SphereGeometry(0.075, 12, 10), MAT.coat, { y: -0.03, z: 0.38, sy: 0.8, sz: 0.7 }));  // nose
  head.add(M(new THREE.BoxGeometry(0.14, 0.02, 0.18), MAT.pink, { y: -0.12, z: 0.30 }));                    // mouth
  for (const s of [-1, 1]) {
    head.add(M(new THREE.SphereGeometry(0.032, 10, 8), MAT.eye, { x: 0.10 * s, y: 0.06, z: 0.15 }));
    head.add(M(new THREE.SphereGeometry(0.016, 8, 6), MAT.mane, { x: 0.042 * s, y: -0.02, z: 0.435 }));     // nostril
    const ear = G(0.07 * s, 0.14, -0.02);
    ear.rotation.set(-0.15, 0, 0.28 * s);
    ear.add(M(new THREE.ConeGeometry(0.045, 0.16, 10), MAT.coat, { y: 0.08 }));
    ear.add(M(new THREE.ConeGeometry(0.028, 0.11, 8), MAT.pink, { y: 0.07, z: 0.012 }));
    head.add(ear);
    if (s === -1) head.userData.earL = ear; else head.userData.earR = ear;
  }
  head.add(M(new THREE.BoxGeometry(0.05, 0.14, 0.10), MAT.mane, { y: 0.17, z: 0.02, rx: -0.35 }));          // forelock

  // ---- mane --------------------------------------------------------------
  for (const y of [0.10, 0.26, 0.42])
    neck1.add(M(new THREE.BoxGeometry(0.05, 0.30, 0.13), MAT.mane, { y: y + 0.10, z: -0.07, rx: -0.18 }));
  for (const y of [0.06, 0.22, 0.36])
    neck2.add(M(new THREE.BoxGeometry(0.045, 0.26, 0.11), MAT.mane, { y: y + 0.08, z: -0.06, rx: -0.2 }));

  // ---- tail (segmented, sways) --------------------------------------------
  const tail = G(0, 0.14, -1.30);
  tail.rotation.x = 0.35;                 // drapes down, angled slightly back
  torso.add(tail);
  const tailSegs = [];
  let seg = tail;
  for (let i = 0; i < 4; i++) {
    const s = G(0, i === 0 ? 0 : -0.24, 0);
    if (i > 0) s.rotation.x = 0.16;
    const w = 0.17 - 0.035 * i;
    s.add(M(new THREE.BoxGeometry(w, 0.34, 0.07), MAT.mane, { y: -0.15 }));
    seg.add(s);
    seg = s;
    tailSegs.push(s);
  }

  // ---- legs ---------------------------------------------------------------
  // Front: shoulder -> elbow (knee) -> fetlock -> hoof. Total ~1.36 m.
  function frontLeg(side) {
    const shoulder = G(0.19 * side, 1.36, 0.80);
    shoulder.add(M(new THREE.SphereGeometry(0.16, 12, 10), MAT.coat));
    shoulder.add(M(new THREE.CapsuleGeometry(0.105, 0.34, 6, 12), MAT.coat, { y: -0.275 })); // spans 0..-0.55
    const elbow = G(0, -0.54, 0);
    shoulder.add(elbow);
    elbow.add(M(new THREE.SphereGeometry(0.085, 10, 8), MAT.coat));
    elbow.add(M(new THREE.CapsuleGeometry(0.075, 0.33, 6, 12), MAT.coat, { y: -0.245 })); // spans 0..-0.48
    const fetlock = G(0, -0.48, 0);
    elbow.add(fetlock);
    fetlock.add(M(new THREE.SphereGeometry(0.06, 10, 8), MAT.coat));
    fetlock.add(M(new THREE.CapsuleGeometry(0.05, 0.1, 6, 10), MAT.coat, { y: -0.1 }));
    const hoof = M(new THREE.CylinderGeometry(0.075, 0.095, 0.11, 12), MAT.hoof, { y: -0.245, z: 0.01 });
    fetlock.add(hoof);
    return { shoulder, elbow, fetlock, hoof };
  }

  // Hind: hip -> stifle -> hock -> fetlock -> hoof. Total ~1.42 m.
  function hindLeg(side) {
    const hip = G(0.18 * side, 1.42, -0.98);
    hip.add(M(new THREE.SphereGeometry(0.24, 14, 10), MAT.coat, { x: 0.05 * side, y: 0.02, z: -0.06 })); // haunch
    hip.add(M(new THREE.CapsuleGeometry(0.145, 0.26, 6, 12), MAT.coat, { y: -0.275 })); // spans 0..-0.55
    const stifle = G(0, -0.55, 0);
    hip.add(stifle);
    stifle.add(M(new THREE.SphereGeometry(0.09, 10, 8), MAT.coat));
    stifle.add(M(new THREE.CapsuleGeometry(0.08, 0.29, 6, 12), MAT.coat, { y: -0.225 })); // spans 0..-0.45
    const hock = G(0, -0.45, 0);
    stifle.add(hock);
    hock.add(M(new THREE.SphereGeometry(0.065, 10, 8), MAT.coat));
    hock.add(M(new THREE.CapsuleGeometry(0.055, 0.11, 6, 10), MAT.coat, { y: -0.11 })); // spans 0..-0.22
    const fetlock = G(0, -0.22, 0);
    hock.add(fetlock);
    fetlock.add(M(new THREE.SphereGeometry(0.055, 10, 8), MAT.coat));
    fetlock.add(M(new THREE.CapsuleGeometry(0.048, 0.02, 6, 10), MAT.coat, { y: -0.06 }));
    const hoof = M(new THREE.CylinderGeometry(0.075, 0.095, 0.11, 12), MAT.hoof, { y: -0.135, z: 0.01 });
    fetlock.add(hoof);
    return { hip, stifle, hock, fetlock, hoof };
  }

  const legs = {
    FL: frontLeg(1), FR: frontLeg(-1),
    HL: hindLeg(1),  HR: hindLeg(-1),
  };
  rig.add(legs.FL.shoulder, legs.FR.shoulder, legs.HL.hip, legs.HR.hip);

  // standing pose: slight classic stance
  for (const side of [1, -1]) {
    const f = side === 1 ? legs.FL : legs.FR;
    f.shoulder.rotation.x = -0.08;
    f.elbow.rotation.x = 0.14;
    f.fetlock.rotation.x = -0.06;
    const h = side === 1 ? legs.HL : legs.HR;
    h.hip.rotation.x = 0.12;
    h.stifle.rotation.x = -0.22;
    h.hock.rotation.x = 0.16;
    h.fetlock.rotation.x = 0.04;
  }

  return {
    group, rig, torso, neck1, neck2, head, tail, tailSegs, legs,
    earL: head.userData.earL, earR: head.userData.earR,
  };
}

// ---------------------------------------------------------------------------
// Gait animation controller.
// ---------------------------------------------------------------------------
const GAIT = {
  idle:   { amp: 0,    bend: 0,   bob: 0.008, bobF: 0.5 },
  walk:   { amp: 0.52, bend: 0.75, bob: 0.035, bobF: 2 },
  trot:   { amp: 0.85, bend: 1.05, bob: 0.09,  bobF: 2 },
  gallop: { amp: 1.10, bend: 1.35, bob: 0.14,  bobF: 1 },
};

// stance/swing phase offsets as fractions of a stride cycle
const OFFSETS = {
  walk:   { FL: 0.00, RH: 0.25, FR: 0.50, LH: 0.75 }, // walking four-beat
  trot:   { FL: 0.00, RH: 0.00, FR: 0.50, LH: 0.50 }, // diagonal pairs
  gallop: { LH: 0.00, FL: 0.25, RH: 0.45, FR: 0.70 }, // lead sequence
};

const STRIDE_RATE = { walk: 0.72, trot: 0.60, gallop: 0.46 }; // stride cycles per meter

export function createHorseAnimator(horse, onStep) {
  const state = {
    gait: 'idle', phase: 0, earTwitch: 0, earNext: 2 + Math.random() * 3,
    nuzzle: 0, prevAngle: {},
  };
  const basePose = {
    FLs: -0.08, FLe: 0.14, FLf: -0.06,
    HLh: 0.12, HLs: -0.22, HLk: 0.16, HLf: 0.04,
  };
  const { legs, torso, neck1, neck2, head, tail, tailSegs, earL, earR, rig } = horse;
  const headBase = head.rotation.x, n1Base = neck1.rotation.x, n2Base = neck2.rotation.x;

  function legAngles(gait, phase) {
    const off = OFFSETS[gait];
    if (!off) return null;
    const A = GAIT[gait].amp, B = GAIT[gait].bend;
    const out = {};
    for (const [leg, f] of Object.entries(off)) {
      const p = phase + f * Math.PI * 2;
      const swing = Math.sin(p);
      const lift = Math.max(0, Math.sin(p - 1.9)); // peak during forward swing
      out[leg] = { swing, lift, contact: swing < 0 };
      void A; void B;
    }
    return out;
  }

  function applyLeg(leg, kind, a, gait) {
    const A = GAIT[gait].amp, B = GAIT[gait].bend;
    if (gait === 'idle') return;
    if (kind === 'front') {
      const s = (leg === 'FL' ? 1 : -1); void s;
      leg.shoulder.rotation.x = basePose.FLs + A * a.swing;
      leg.elbow.rotation.x    = basePose.FLe - B * a.lift;
      leg.fetlock.rotation.x  = basePose.FLf + 0.3 * a.lift;
    } else {
      leg.hip.rotation.x    = basePose.HLh + 0.85 * A * a.swing;
      leg.stifle.rotation.x = basePose.HLs + B * 0.9 * a.lift;
      leg.hock.rotation.x   = basePose.HLk - 0.35 * a.lift;
      leg.fetlock.rotation.x = basePose.HLf;
    }
  }

  function hoofStrikeCheck(gait, phase) {
    if (gait === 'idle' || !OFFSETS[gait]) return;
    const off = OFFSETS[gait];
    for (const [leg, f] of Object.entries(off)) {
      const p = phase + f * Math.PI * 2;
      const v = Math.sin(p);
      const prev = state.prevAngle[leg] ?? v;
      // foot lands as the swing angle crosses zero going negative (max reach back)
      if (prev >= 0 && v < 0 && gait !== 'idle' && Math.abs(v - prev) < 0.5) onStep?.(leg);
      state.prevAngle[leg] = v;
    }
  }

  return {
    state,
    triggerNuzzle() { state.nuzzle = 1.6; },
    update(dt, t, { speed, gait }) {
      const g = GAIT[gait] ?? GAIT.idle;
      state.gait = gait;

      // advance stride phase with speed
      if (gait !== 'idle') state.phase += dt * Math.max(0.5, Math.abs(speed)) * STRIDE_RATE[gait] * Math.PI * 2;
      else state.phase += dt * 0.9;

      const p = state.phase;
      const angles = legAngles(gait, p);
      if (angles) {
        applyLeg(legs.FL, 'front', angles.FL ?? { swing: 0, lift: 0 }, gait);
        applyLeg(legs.FR, 'front', angles.FR ?? { swing: 0, lift: 0 }, gait);
        applyLeg(legs.HL, 'hind',  angles.LH ?? { swing: 0, lift: 0 }, gait);
        applyLeg(legs.HR, 'hind',  angles.RH ?? { swing: 0, lift: 0 }, gait);
      }
      hoofStrikeCheck(gait, p);

      // body bob & pitch (gallop leans, trot bounces at 2x)
      const moving = gait !== 'idle';
      const bob = moving
        ? g.bob * Math.sin(p * g.bobF)
        : 0.008 * Math.sin(t * 1.3); // breathing
      rig.position.y = bob;
      rig.rotation.x = moving
        ? (gait === 'gallop' ? 0.06 : 0.02) * Math.sin(p * g.bobF + 0.8)
        : 0;

      // neck & head: counter-bob when moving, slow look-around at rest
      const nuzzle = Math.max(0, state.nuzzle) / 1.6;
      if (nuzzle > 0) {
        state.nuzzle -= dt;
        head.rotation.x = headBase - 0.45 * nuzzle - 0.12 * Math.sin(t * 9) * nuzzle;
        neck2.rotation.x = n2Base - 0.2 * nuzzle;
        earL.rotation.x = -0.5 * nuzzle; earR.rotation.x = -0.5 * nuzzle;
      } else if (moving) {
        head.rotation.x = headBase - 0.10 * Math.sin(p * g.bobF + 1.2);
        neck2.rotation.x = n2Base + (gait === 'gallop' ? -0.18 : 0);
        neck1.rotation.x = n1Base + (gait === 'gallop' ? -0.10 : 0);
        earL.rotation.x = earR.rotation.x = -0.15;
      } else {
        head.rotation.x = headBase + 0.05 * Math.sin(t * 0.5);
        head.rotation.y = 0.22 * Math.sin(t * 0.23);
        neck1.rotation.y = 0.06 * Math.sin(t * 0.23 - 0.5);
        neck2.rotation.y = 0.05 * Math.sin(t * 0.23 - 1.0);
        neck1.rotation.x = n1Base; neck2.rotation.x = n2Base;
        // random ear twitch
        state.earNext -= dt;
        if (state.earNext <= 0) { state.earTwitch = 0.5; state.earNext = 2.5 + Math.random() * 4; }
        if (state.earTwitch > 0) {
          state.earTwitch -= dt;
          const tw = Math.sin(state.earTwitch * 30) * 0.45;
          if (Math.random() > 0.5) earL.rotation.x = tw; else earR.rotation.x = tw;
        } else { earL.rotation.x = earR.rotation.x = 0; }
      }

      // tail: constant gentle swish, faster when moving or irritated
      const swish = moving ? 0.22 : 0.12;
      const swFreq = moving ? 2.2 : 1.1;
      tail.rotation.z = swish * Math.sin(t * swFreq);
      tail.rotation.x = 0.45 - (moving ? 0.25 : 0); // lifts slightly when moving
      tailSegs.forEach((s, i) => {
        s.rotation.z = 0.10 * Math.sin(t * swFreq - (i + 1) * 0.6);
        s.rotation.x = 0.14;
      });
    },
  };
}
