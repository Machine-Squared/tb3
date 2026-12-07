# threejs-horse

Fully procedural interactive 3D horse in Three.js — no external models, textures
or audio files. Everything (horse, grass, sky, trees, fence, hoofstep SFX) is
generated in code.

## Run

    node server.js          # http://127.0.0.1:8123  (or any static server)

Needs network on first load: Three.js r171 comes from the jsDelivr import map
in `index.html`.

## Controls

W/↑ walk (hold Shift = gallop) · A D/← → turn · S/↓ back up ·
click horse → nuzzle · click ground → walk there · C cinematic cam · drag/scroll orbit.

## Layout

- `horse.js` — geometry + rig (capsule/sphere primitives, group hierarchy; no
  SkinnedMesh) and the gait animator (idle/walk/trot/gallop, phase-based
  offsets per leg, body bob/pitch, tail swish, ear twitch, nuzzle).
- `env.js`  — canvas-generated grass/sky textures, sky dome, trees, rocks, paddock fence (R=26).
- `main.js`  — renderer/sun-follow shadow, input, gait state machine
  (idle <0.12 m/s, walk, gallop >4.2 m/s), click-to-walk raycast, chase cam,
  WebAudio hoof clops. `window.__horse` = dev handle (camera/controls/gaitState).
- `server.js` — dependency-free static file server (port 8123).

## Gotchas

- Horse faces **+Z**; hooves must land at y≈0 (rig bob rides on top).
- Leg joints are Group pivots; every limb capsule must span its pivot-to-pivot
  distance exactly, plus a sphere at each joint (gaps were bug #1; forgetting
  to `rig.add()` the legs was bug #2).
- Verify visually via the in-app browser against http://127.0.0.1:8123;
  console must stay clean.
