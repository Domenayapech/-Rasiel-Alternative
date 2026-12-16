// Reel 4 "The Boy Who Wanted to Fly": the night square (reel 2) + paper lanterns,
// the forest of fallen lanterns, the lantern balloon and the "stars" up close.
import * as THREE from 'three';
import { rbox, std, mesh, makeAvatar, MOM, PATRYK } from '../../src/avatar.js';
import { makeSquare, makeOld } from '../../r2/src/world2.js';

const rnd = (() => { let s = 11; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
export const FOREST_X = 480, SPACE_X = -480;

// ---------- one paper lantern (with optional word on it) ----------
const lanGeo = rbox(0.8, 1.05, 0.8, 0.12);
function wordTex(word) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 320; const x = c.getContext('2d');
  x.fillStyle = '#ffe2b0'; x.fillRect(0, 0, 256, 320);
  const g = x.createRadialGradient(128, 170, 10, 128, 170, 200); g.addColorStop(0, 'rgba(255,255,230,0.9)'); g.addColorStop(1, 'rgba(230,150,70,0.5)'); x.fillStyle = g; x.fillRect(0, 0, 256, 320);
  if (word) {
    x.fillStyle = '#5a2a12'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const lines = word.split('\n'); const fs = lines.length > 1 ? 54 : (word.length > 4 ? 64 : 110);
    x.font = `bold ${fs}px Arial Black, Arial, sans-serif`;
    lines.forEach((l, i) => x.fillText(l, 128, 170 + (i - (lines.length - 1) / 2) * fs * 1.05));
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function makeLantern(parent, word = '', light = 0) {
  const g = new THREE.Group(); parent.add(g);
  const tex = wordTex(word);
  const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 1.6, roughness: 0.9 });
  const body = mesh(lanGeo, mat, 0, 0, 0, g); body.castShadow = false;
  const rim = std('#3a2a1a'); mesh(new THREE.TorusGeometry(0.4, 0.03, 6, 4), rim, 0, -0.52, 0, g).rotation.set(Math.PI / 2, 0, Math.PI / 4);
  const flame = mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff2c0' }), 0, -0.4, 0, g);
  const pl = new THREE.PointLight('#ffb060', light, 10, 1.6); pl.position.y = -0.2; g.add(pl);
  const L = { g, mat, flame, pl, base: light };
  L.glow = (k) => { mat.emissiveIntensity = 0.15 + 1.6 * k; flame.visible = k > 0.05; pl.intensity = L.base * k; };
  return L;
}

// ---------- many lanterns (instanced) ----------
function lanternSwarm(parent, n, colorFn, ei = 1) {
  const mat = new THREE.MeshStandardMaterial({ color: '#ffdcae', emissive: '#ffffff', emissiveIntensity: ei, roughness: 0.9 });
  const im = new THREE.InstancedMesh(lanGeo, mat, n); im.castShadow = false; im.frustumCulled = false; parent.add(im);
  const c = new THREE.Color();
  for (let i = 0; i < n; i++) { colorFn(i, c); im.setColorAt(i, c); }
  im.instanceColor.needsUpdate = true;
  // emissive follows instance color: patch shader
  mat.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('vec3 totalEmissiveRadiance = emissive;', 'vec3 totalEmissiveRadiance = emissive * vColor;'); };
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3();
  im.place = (i, x, y, z, s = 1, rx = 0, ry = 0, rz = 0) => { p.set(x, y, z); e.set(rx, ry, rz); q.setFromEuler(e); sc.setScalar(s); m.compose(p, q, sc); im.setMatrixAt(i, m); };
  im.done = () => { im.instanceMatrix.needsUpdate = true; };
  return im;
}
const warm = (k, sat = 1) => (i, c) => { const h = 0.07 + rnd() * 0.04; c.setHSL(h, sat, k * (0.45 + rnd() * 0.25)); };

// ---------- forest with the clearing of fallen lanterns ----------
function makeForest(scene) {
  const g = new THREE.Group(); g.position.set(FOREST_X, 0, 0); scene.add(g);
  const gr = mesh(new THREE.PlaneGeometry(260, 260), std('#1a2418', { roughness: 1 }), 0, 0, 0, g); gr.rotation.x = -Math.PI / 2;
  const trunkM = std('#2a1c14', { roughness: 1 }), leafM = std('#1c3a26', { roughness: 0.9 });
  const NT = 260;
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.35, 0.55, 6, 8), trunkM, NT);
  const leaves = new THREE.InstancedMesh(new THREE.ConeGeometry(3.2, 9, 8), leafM, NT * 2);
  const m = new THREE.Matrix4();
  for (let i = 0; i < NT; i++) {
    let x, z; do { x = (rnd() - 0.5) * 160; z = (rnd() - 0.5) * 160; } while (Math.hypot(x, z) < 17 || (Math.abs(x) < 3 && z > 15 && z < 60));
    const s = 0.8 + rnd() * 0.8;
    m.makeScale(s, s, s).setPosition(x, 3 * s, z); trunks.setMatrixAt(i, m);
    m.makeScale(s, s, s).setPosition(x, 8 * s, z); leaves.setMatrixAt(i * 2, m);
    m.makeScale(s * 0.75, s * 0.75, s * 0.75).setPosition(x, 12 * s, z); leaves.setMatrixAt(i * 2 + 1, m);
  }
  trunks.castShadow = leaves.castShadow = true; g.add(trunks, leaves);
  // fallen lanterns: dim, tilted, scattered over the clearing
  const NF = 800;
  const fallen = lanternSwarm(g, NF, warm(0.6, 0.85), 0.45);
  for (let i = 0; i < NF; i++) {
    let a, r, x, z; do { a = rnd() * Math.PI * 2; r = Math.sqrt(rnd()) * 15.5; x = Math.cos(a) * r; z = Math.sin(a) * r; } while (x > -3.4 && x < 4 && z > 1.5 && z < 12);
    fallen.place(i, x, 0.32 + rnd() * 0.2, z, 0.65 + rnd() * 0.25, (rnd() - 0.5) * 1.4, rnd() * 3, (rnd() - 0.5) * 1.4);
  }
  fallen.done();
  // a few readable ones near the middle
  const words = [['BE A\nSINGER', -2.2, 4.2], ['BUILD A\nCASTLE', 1.6, 5.4], ['SEE THE\nOCEAN', -0.4, 7.2], ['FLY', 2.6, 8.6]];
  const named = words.map(([w, x, z]) => { const L = makeLantern(g, w, 0); L.g.position.set(x, 0.55, z); L.g.rotation.set(0.25, Math.PI + 0.3 - x * 0.1, 0.15); L.glow(0.3); return L; });
  const hemi = new THREE.HemisphereLight('#4a5a9a', '#141a10', 1.3); g.add(hemi);
  const glowL = new THREE.PointLight('#ffa050', 30, 40, 1.4); glowL.position.set(0, 4, 0); g.add(glowL);
  const moonL = new THREE.DirectionalLight('#8a9aff', 1.6); moonL.position.set(-20, 40, 10); g.add(moonL);
  // a forest path entering the clearing from +z
  const pat = makeAvatar(PATRYK); g.add(pat);
  const flash = new THREE.Group(); flash.position.set(0, -1.7, 0.15); pat.userData.arms[1].add(flash);
  const fb = mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.6, 10), std('#222', { metalness: 0.6 }), 0, 0, 0, flash); fb.rotation.x = Math.PI / 2;
  const beam = new THREE.SpotLight('#fff4dc', 0, 30, 0.4, 0.5, 1.2); beam.position.set(0, 0, 0.3); const bt = new THREE.Object3D(); bt.position.set(0, -1, 6); flash.add(beam, bt); beam.target = bt;
  const keeper = makeOld(); g.add(keeper);
  return { g, fallen, named, pat, flash, beam, keeper, glowL, hemi };
}

// ---------- the balloon of lanterns ----------
function makeBalloon(scene) {
  const g = new THREE.Group(); scene.add(g);
  const wick = std('#8a5a2a', { roughness: 0.9 });
  mesh(rbox(2.8, 1.3, 2.8, 0.15), wick, 0, 0.65, 0, g);
  mesh(rbox(3.0, 0.2, 3.0, 0.08), std('#5a3a1a'), 0, 1.35, 0, g);
  const ropeM = std('#c8b890', { roughness: 1 });
  for (const [x, z] of [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]]) {
    const r = mesh(new THREE.CylinderGeometry(0.03, 0.03, 6.4, 5), ropeM, x * 1.3, 4.4, z * 1.3, g); r.rotation.set(z * 0.14, 0, -x * 0.14);
  }
  const NB = 420, R = 5.2, CY = 11;
  const sw = lanternSwarm(g, NB, warm(1));
  const pts = [];
  for (let i = 0; i < NB; i++) { // fibonacci sphere, a bit taller than wide
    const y = 1 - (i / (NB - 1)) * 2, rr = Math.sqrt(1 - y * y), th = i * 2.39996;
    pts.push([Math.cos(th) * rr * R, CY + y * R * 1.15, Math.sin(th) * rr * R, th]);
  }
  const lit = (k, t = 0) => { // k = fraction lit (bottom-up ignition), also gentle sway
    for (let i = 0; i < NB; i++) {
      const [x, y, z, th] = pts[i]; const on = (1 - (y - CY + R * 1.15) / (2 * R * 1.15)) < k ? 1 : 0.0;
      const s = 0.95 + Math.sin(t * 2 + i) * 0.03;
      sw.place(i, x, y, z, s, Math.sin(t + i) * 0.1, -th, Math.cos(t * 0.8 + i) * 0.1);
      sw.setColorAt(i, new THREE.Color().setHSL(0.08 + (i % 7) * 0.006, 0.95, on ? 0.3 + (i % 5) * 0.03 : 0.08));
    }
    sw.instanceColor.needsUpdate = true; sw.done();
    core.intensity = 90 * k * coreK; inner.material.opacity = 0.25 * k;
  };
  const inner = mesh(new THREE.SphereGeometry(R * 0.85, 20, 14), new THREE.MeshBasicMaterial({ color: '#ffb060', transparent: true, opacity: 0, depthWrite: false }), 0, CY, 0, g); inner.scale.y = 1.15;
  const core = new THREE.PointLight('#ffb060', 0, 60, 1.3); core.position.set(0, 7.5, 0); g.add(core); let coreK = 1;
  const pat = makeAvatar(PATRYK); pat.position.set(0, 0.2, 0); g.add(pat);
  lit(0);
  return { g, sw, lit, pat, core, setCore: (k) => (coreK = k) };
}

// ---------- up among the "stars" ----------
function makeSpace(scene) {
  const g = new THREE.Group(); g.position.set(SPACE_X, 0, 0); scene.add(g);
  const N = 900;
  const old = lanternSwarm(g, N, (i, c) => c.setHSL(0.1, 0.45, 0.16 + rnd() * 0.16));
  for (let i = 0; i < N; i++) {
    const a = rnd() * Math.PI * 2, r = 6 + Math.pow(rnd(), 0.6) * 140, y = (rnd() - 0.3) * 90;
    old.place(i, Math.cos(a) * r, y, Math.sin(a) * r, 0.9 + rnd() * 0.4, (rnd() - 0.5) * 0.4, rnd() * 6, (rnd() - 0.5) * 0.4);
  }
  old.done();
  // far star dust
  const sp = new Float32Array(3000 * 3); for (let i = 0; i < 3000; i++) { const v = new THREE.Vector3(rnd() - 0.5, rnd() - 0.4, rnd() - 0.5).normalize().multiplyScalar(260); sp.set([v.x, v.y, v.z], i * 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#ffe8c0', size: 1.4, sizeAttenuation: true, fog: false })); g.add(stars);
  // readable old ones near the balloon path
  const words = ['BE A\nDOCTOR', 'GO TO\nTHE MOON', 'WRITE A\nBOOK', 'OPEN A\nBAKERY', 'BE BRAVE'];
  const named = words.map((w, i) => { const L = makeLantern(g, w, 0); L.g.position.set(-5 + i * 2.6, 1.5 + (i % 2) * 2.2, -6 - (i % 3) * 1.5); L.glow(0.18); L.mat.color.set('#c8b090'); return L; });
  const hemi = new THREE.HemisphereLight('#4a5a9a', '#100a08', 0.5); g.add(hemi);
  return { g, old, named, stars };
}

// ---------- world ----------
export function makeWorld(scene) {
  const sq = makeSquare(scene);
  const mom = makeAvatar(MOM); sq.g.add(mom);
  // town stars
  const sp = new Float32Array(1500 * 3); for (let i = 0; i < 1500; i++) { const v = new THREE.Vector3(rnd() - 0.5, rnd() * 0.9 + 0.1, rnd() - 0.5).normalize().multiplyScalar(280); sp.set([v.x, v.y, v.z], i * 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  sq.g.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: '#fff0d0', size: 1.2, fog: false })));
  // rising lanterns over the square (the hook / the birthday): 260 instances
  const NR = 260;
  const rise = lanternSwarm(sq.g, NR, warm(1));
  const seeds = Array.from({ length: NR }, () => [(rnd() - 0.5) * 36, (rnd() - 0.3) * 40, rnd() * 1.0, 1.2 + rnd() * 1.6, rnd() * 6]);
  // k: 0..1 how far the release has gone; t for sway
  rise.setRise = (t, k = 1, cnt = NR) => {
    for (let i = 0; i < NR; i++) {
      const [x, z, d, sp2, ph] = seeds[i];
      const tt = Math.max(0, t - d), y = i < cnt ? 4 + tt * sp2 * k : -50;
      rise.place(i, x + Math.sin(tt * 0.6 + ph) * 1.2 + tt * 0.6, y, z, 1, Math.sin(tt + ph) * 0.15, ph, Math.cos(tt + ph) * 0.15);
    }
    rise.done(); rise.visible = true;
  };
  rise.visible = false;
  const myLan = makeLantern(sq.g, 'FLY', 14);
  const plainLan = makeLantern(sq.g, '', 10);
  const forest = makeForest(scene);
  const balloon = makeBalloon(scene);
  const space = makeSpace(scene);
  return { sq, mom, rise, myLan, plainLan, forest, balloon, space };
}
