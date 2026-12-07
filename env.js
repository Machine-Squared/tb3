// Scene environment: procedural grass, sky dome, trees, rocks, paddock fence.
import * as THREE from 'three';

function grassTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#4c6a33';
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 26000; i++) {
    const x = Math.random() * 512, y = Math.random() * 512;
    const shade = Math.random();
    g.fillStyle = shade < 0.33 ? '#425d2c' : shade < 0.66 ? '#577a3c' : '#658c47';
    g.fillRect(x, y, 2, 2 + Math.random() * 2);
  }
  // darker patches
  for (let i = 0; i < 14; i++) {
    const x = Math.random() * 512, y = Math.random() * 512, r = 20 + Math.random() * 60;
    const rad = g.createRadialGradient(x, y, 0, x, y, r);
    rad.addColorStop(0, 'rgba(50,70,32,0.35)');
    rad.addColorStop(1, 'rgba(50,70,32,0)');
    g.fillStyle = rad;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(90, 90);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function skyTexture() {
  const c = document.createElement('canvas');
  c.width = 16; c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#3d78c2');
  grad.addColorStop(0.45, '#7fb0dd');
  grad.addColorStop(0.8, '#d8e6ef');
  grad.addColorStop(1, '#e8ecdf');
  g.fillStyle = grad;
  g.fillRect(0, 0, 16, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createEnvironment(scene) {
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(600, 600),
    new THREE.MeshStandardMaterial({ map: grassTexture(), roughness: 1 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  ground.name = 'ground';
  scene.add(ground);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(450, 32, 16),
    new THREE.MeshBasicMaterial({ map: skyTexture(), side: THREE.BackSide, fog: false })
  );
  scene.add(dome);

  // trees (trunk + flat-shaded canopy), scattered outside the paddock
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5b4130, roughness: 0.95 });
  const canopyMats = [0x3f6b2f, 0x4a7a35, 0x355c28].map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, flatShading: true })
  );
  const treeGroup = new THREE.Group();
  for (let i = 0; i < 46; i++) {
    let x, z;
    do {
      const a = Math.random() * Math.PI * 2, r = 34 + Math.random() * 150;
      x = Math.cos(a) * r; z = Math.sin(a) * r;
    } while (false);
    const tree = new THREE.Group();
    tree.position.set(x, 0, z);
    const h = 2.2 + Math.random() * 2.6;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.28, h, 7), trunkMat);
    trunk.position.y = h / 2;
    trunk.castShadow = true;
    tree.add(trunk);
    const blobs = 2 + Math.floor(Math.random() * 2);
    for (let b = 0; b < blobs; b++) {
      const canopy = new THREE.Mesh(
        new THREE.IcosahedronGeometry(1.1 + Math.random() * 0.9, 0),
        canopyMats[Math.floor(Math.random() * canopyMats.length)]
      );
      canopy.position.set((Math.random() - 0.5) * 1.4, h + 0.5 + Math.random() * 0.9, (Math.random() - 0.5) * 1.4);
      canopy.scale.y = 0.85;
      canopy.castShadow = true;
      tree.add(canopy);
    }
    tree.rotation.y = Math.random() * Math.PI;
    treeGroup.add(tree);
  }
  scene.add(treeGroup);

  // rocks
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x8b8b84, roughness: 0.95, flatShading: true });
  for (let i = 0; i < 14; i++) {
    const a = Math.random() * Math.PI * 2, r = 30 + Math.random() * 120;
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.25 + Math.random() * 0.6, 0), rockMat);
    rock.position.set(Math.cos(a) * r, 0.15, Math.sin(a) * r);
    rock.rotation.set(Math.random(), Math.random() * 3, Math.random());
    rock.scale.y = 0.7;
    rock.castShadow = true;
    rock.receiveShadow = true;
    scene.add(rock);
  }

  // paddock fence: posts + two rails around a circle
  const fence = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c6248, roughness: 0.9 });
  const R = 26, N = 44;
  for (let i = 0; i < N; i++) {
    const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2;
    const p0 = [Math.cos(a0) * R, Math.sin(a0) * R];
    const p1 = [Math.cos(a1) * R, Math.sin(a1) * R];
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.15, 0.1), woodMat);
    post.position.set(p0[0], 0.575, p0[1]);
    post.castShadow = true;
    fence.add(post);
    const dx = p1[0] - p0[0], dz = p1[1] - p0[1];
    const len = Math.hypot(dx, dz);
    const ang = Math.atan2(dx, dz);
    for (const ry of [0.42, 0.86]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.09, len), woodMat);
      rail.position.set((p0[0] + p1[0]) / 2, ry, (p0[1] + p1[1]) / 2);
      rail.rotation.y = ang;
      rail.castShadow = true;
      fence.add(rail);
    }
  }
  scene.add(fence);

  return { ground, dome };
}
