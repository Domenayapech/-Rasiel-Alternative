// Reel 2 sets: rainy night square with a clock tower (origin), bedroom (+240 x), tower interior (-240 x).
import * as THREE from 'three';
import { rbox, std, mesh, makeAvatar, PATRYK } from '../../src/avatar.js';

export const BED_X = 240, TOW_X = -240;
const rnd = (() => { let s = 11; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
const cobble = () => canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#2a2a30'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const c = 70 + rnd() * 40; g.fillStyle = `rgb(${c * 0.9},${c * 0.88},${c})`;
    const ox = (y % 2) * 16; g.beginPath(); g.roundRect(x * 32 + ox + 2, y * 32 + 2, 28, 28, 7); g.fill();
  }
}, [14, 14]);
const brick = (col) => canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#2b201c'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 9; x++) {
    const c = new THREE.Color(col).multiplyScalar(0.8 + rnd() * 0.35); g.fillStyle = '#' + c.getHexString();
    g.fillRect(x * 32 + (y % 2) * 16 - 16 + 1, y * 16 + 1, 30, 14);
  }
}, [2, 6]);

// clock face texture (front or mirrored back side)
function clockFaceTex(back) {
  return canvasTex(1024, 1024, (g, w) => {
    g.fillStyle = '#f6e7c0'; g.beginPath(); g.arc(512, 512, 500, 0, 7); g.fill();
    g.strokeStyle = '#3a2a18'; g.lineWidth = 22; g.beginPath(); g.arc(512, 512, 488, 0, 7); g.stroke();
    g.lineWidth = 6; g.beginPath(); g.arc(512, 512, 380, 0, 7); g.stroke();
    if (back) { g.translate(1024, 0); g.scale(-1, 1); }
    g.fillStyle = '#2a1c10'; g.font = 'bold 96px "DejaVu Serif", serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const R = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    R.forEach((r, i) => { const a = (i / 12) * Math.PI * 2; g.fillText(r, 512 + Math.sin(a) * 435, 512 - Math.cos(a) * 435); });
    for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2; g.fillRect(512 + Math.sin(a) * 375 - 3, 512 - Math.cos(a) * 375 - 3, 6, 6); }
  });
}
function clockHands(parent, r, mat) {
  const hour = new THREE.Group(), min = new THREE.Group(); parent.add(hour, min);
  mesh(rbox(r * 0.09, r * 0.55, 0.12, 0.03), mat, 0, r * 0.25, 0.1, hour);
  mesh(rbox(r * 0.06, r * 0.82, 0.12, 0.02), mat, 0, r * 0.38, 0.2, min);
  mesh(new THREE.CylinderGeometry(r * 0.07, r * 0.07, 0.3, 16), mat, 0, 0, 0.2, parent).rotation.x = Math.PI / 2;
  return { hour, min, set(h, m) { hour.rotation.z = -((h % 12) + m / 60) / 12 * Math.PI * 2; min.rotation.z = -(m / 60) * Math.PI * 2; } };
}

// gear geometry: disc + teeth
function gear(r, teeth, th, mat, spokes = 5) {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 0.88, r * 0.1, 8, 40), mat); g.add(ring);
  for (let i = 0; i < teeth; i++) { const a = (i / teeth) * Math.PI * 2; const t = new THREE.Mesh(new THREE.BoxGeometry(r * 0.16, r * 0.2, th), mat); t.position.set(Math.cos(a) * r, Math.sin(a) * r, 0); t.rotation.z = a; g.add(t); }
  for (let i = 0; i < spokes; i++) { const a = (i / spokes) * Math.PI * 2; const s = new THREE.Mesh(new THREE.BoxGeometry(r * 0.85, r * 0.1, th * 0.7), mat); s.position.set(Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42, 0); s.rotation.z = a; g.add(s); }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.16, r * 0.16, th * 1.4, 18), mat); hub.rotation.x = Math.PI / 2; g.add(hub);
  g.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return g;
}

// tiny brass wind-up key for Patryk's back (hidden until the twist)
export function addBackKey(av) {
  const brass = std('#d8a840', { metalness: 0.9, roughness: 0.25, emissive: '#3a2400' });
  const k = new THREE.Group(); k.position.set(0, 0.8, -0.42); av.userData.torso.add(k);
  const shaft = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.4, 10), brass, 0, 0, -0.18, k); shaft.rotation.x = Math.PI / 2;
  const bow = new THREE.Group(); bow.position.z = -0.4; k.add(bow);
  for (const sx of [-1, 1]) { const r = mesh(new THREE.TorusGeometry(0.16, 0.05, 8, 20), brass, 0.17 * sx, 0, 0, bow); }
  mesh(rbox(0.12, 0.12, 0.1, 0.03), brass, 0, 0, 0, bow);
  k.visible = false; av.userData.key = k; av.userData.keyBow = bow;
  return k;
}

const OLD = { hair: '#e6e6e6', hairStyle: 'short', jacket: '#5a3a22', shirt: '#d8cfb8', pants: '#2a2420', shoes: '#3a2a1a', sole: '#1a1410', skin: '#e8bb98', brow: '#e0e0e0' };
export function makeOld() {
  const a = makeAvatar(OLD); const n = a.userData.neck;
  const white = std('#f0f0f0', { roughness: 0.9 });
  mesh(rbox(0.9, 0.3, 0.22, 0.1), white, 0, 0.12, 0.5, n);          // beard
  mesh(rbox(0.46, 0.08, 0.08, 0.04), white, 0, 0.3, 0.56, n);           // moustache
  const rim = std('#c9a24a', { metalness: 0.9, roughness: 0.25 });
  for (const sx of [-1, 1]) mesh(new THREE.TorusGeometry(0.15, 0.025, 8, 20), rim, 0.16 * sx, 0.73, 0.55, n);
  mesh(rbox(0.1, 0.025, 0.02, 0.01), rim, 0, 0.75, 0.55, n);
  const hatM = std('#1d1a1a', { roughness: 0.6 });
  mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.08, 24), hatM, 0, 1.22, 0, n);
  mesh(new THREE.CylinderGeometry(0.55, 0.58, 0.85, 24), hatM, 0, 1.65, 0, n);
  mesh(new THREE.CylinderGeometry(0.585, 0.585, 0.12, 24), std('#7a2a1a'), 0, 1.32, 0, n);
  // lantern in left hand
  const arm = a.userData.arms[0];
  const lan = new THREE.Group(); lan.position.set(0, -1.75, 0.1); arm.add(lan);
  mesh(rbox(0.36, 0.5, 0.36, 0.05), std('#2a2a2a', { metalness: 0.6 }), 0, 0, 0, lan);
  const glow = mesh(new THREE.SphereGeometry(0.14, 12, 8), std('#fff', { emissive: '#ffb050', emissiveIntensity: 6 }), 0, 0, 0, lan);
  const ll = new THREE.PointLight('#ffb060', 12, 9, 1.6); lan.add(ll);
  a.userData.lantern = { g: lan, glow, light: ll };
  a.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; });
  return a;
}
const LOOKS = [
  { hairStyle: 'cap', hat: '#2c5d9e', jacket: '#8a6ab0', hair: '#222' },
  { hairStyle: 'bun', hair: '#d9c06a', jacket: '#4a9a6a', lashes: true },
  { hairStyle: 'short', hair: '#3a2416', jacket: '#d98a3a', skin: '#a86a44' },
  { hairStyle: 'cap', hat: '#c23a3a', jacket: '#3a6ab0', hair: '#111', skin: '#7a4a2a' },
  { hairStyle: 'short', hair: '#6a3a1a', jacket: '#2a7a7a', pants: '#5a4a3a' },
  { hairStyle: 'bun', hair: '#1a1a1a', jacket: '#b04a5a', lashes: true, skin: '#c48a64' },
];
export const FRIEND = { hairStyle: 'bun', hair: '#2a1a10', jacket: '#7a4ab0', pants: '#2a2a4a', lashes: true, blush: true, brow: '#2a1a10', shoes: '#ffd0e0', sole: '#c04a8a' };

// ================= SQUARE =================
export function makeSquare(scene) {
  const g = new THREE.Group(); scene.add(g);
  const gr = mesh(new THREE.PlaneGeometry(160, 160), new THREE.MeshStandardMaterial({ map: cobble(), roughness: 0.35, metalness: 0.15, color: '#9aa0b0' }), 0, 0, 0, g); gr.rotation.x = -Math.PI / 2;
  // wet sheen puddles
  for (const [x, z, s] of [[-4, 6, 2.4], [5, 12, 1.8], [2, -4, 2.8], [-9, -6, 1.6], [8, 2, 2.0], [-2, 18, 2.2], [0, 30, 3]]) {
    const p = mesh(new THREE.CircleGeometry(s, 28), new THREE.MeshPhysicalMaterial({ color: '#0b1220', roughness: 0.03, metalness: 0.9, clearcoat: 1 }), x, 0.02, z, g); p.rotation.x = -Math.PI / 2; p.scale.y = 0.6; p.receiveShadow = false;
  }
  // ---- clock tower at z=-20 ----
  const T = new THREE.Group(); T.position.set(0, 0, -22); g.add(T);
  const stone = new THREE.MeshStandardMaterial({ map: brick('#8a7a6a'), roughness: 0.85 });
  mesh(rbox(9, 30, 9, 0.3), stone, 0, 15, 0, T);
  mesh(rbox(10, 1.2, 10, 0.2), std('#4a4038'), 0, 30.4, 0, T);
  mesh(rbox(8, 6, 8, 0.3), stone, 0, 34, 0, T);
  const spire = mesh(new THREE.ConeGeometry(6.5, 12, 4), std('#3a2e4a', { roughness: 0.6 }), 0, 43, 0, T); spire.rotation.y = Math.PI / 4;
  // tower door
  mesh(rbox(3.4, 5.4, 0.4, 0.1), std('#3b2416'), 0, 2.7, 4.55, T);
  mesh(new THREE.SphereGeometry(0.15, 10, 8), std('#c9a24a', { metalness: 0.9 }), 1.1, 2.6, 4.8, T);
  const doorLamp = mesh(new THREE.SphereGeometry(0.3, 12, 8), std('#fff', { emissive: '#ffb050', emissiveIntensity: 5 }), 2.4, 6, 4.8, T);
  // clock faces (front)
  const faceM = new THREE.MeshStandardMaterial({ map: clockFaceTex(false), emissive: '#ffe6a0', emissiveMap: clockFaceTex(false), emissiveIntensity: 0.28, roughness: 0.5 });
  const face = new THREE.Mesh(new THREE.CircleGeometry(3.4, 48), faceM); face.position.set(0, 23, 4.56); T.add(face);
  mesh(new THREE.TorusGeometry(3.45, 0.22, 10, 48), std('#b08a3a', { metalness: 0.8, roughness: 0.3 }), 0, 23, 4.6, T);
  const handsG = new THREE.Group(); handsG.position.set(0, 23, 4.6); T.add(handsG);
  const hands = clockHands(handsG, 3.2, std('#1a1410', { metalness: 0.4 }));
  hands.set(11, 59);
  const faceLight = new THREE.PointLight('#ffd890', 18, 30, 1.6); faceLight.position.set(0, 22, 9); T.add(faceLight);
  // ---- houses around the square ----
  const HC = ['#c96f4a', '#6a8fb0', '#d9b45a', '#8aa86a', '#b06a8a', '#7a6ab0', '#d08a5a', '#5a9a9a'];
  const windows = [];
  const house = (x, z, ry, w, h, col, door = true) => {
    const hs = new THREE.Group(); hs.position.set(x, 0, z); hs.rotation.y = ry; g.add(hs);
    mesh(rbox(w, h, 7, 0.15), std(col, { roughness: 0.8 }), 0, h / 2, 0, hs);
    const roof = mesh(new THREE.ConeGeometry(w * 0.74, 3.2, 4), std('#4a2a2a', { roughness: 0.7 }), 0, h + 1.6, 0, hs); roof.rotation.y = Math.PI / 4; roof.scale.z = 7 / w;
    for (let fy = 0; fy < Math.floor((h - 3) / 3.2); fy++) for (let wx = -w / 2 + 1.6; wx <= w / 2 - 1.5; wx += 2.6) {
      if (fy === 0 && Math.abs(wx) < 1.5 && door) continue;
      const lit = rnd() > 0.35; const m = std(lit ? '#ffcf8a' : '#2a3040', { emissive: lit ? '#ffa64a' : '#000', emissiveIntensity: lit ? 1.4 + rnd() : 0 });
      mesh(rbox(1.2, 1.6, 0.14, 0.04), m, wx, 2.6 + fy * 3.2 + (fy ? 1.2 : 0), 3.52, hs);
      mesh(rbox(1.5, 0.15, 0.3, 0.04), std('#e8e0d0'), wx, 1.72 + fy * 3.2 + (fy ? 1.2 : 0), 3.6, hs);
      if (lit) windows.push(m);
    }
    if (door) { mesh(rbox(2, 4.6, 0.2, 0.06), std('#3a2418'), 0, 2.3, 3.55, hs); mesh(new THREE.SphereGeometry(0.12, 10, 8), std('#c9a24a', { metalness: 0.9 }), 0.65, 2.3, 3.7, hs); }
    return hs;
  };
  const ring = [];
  for (let i = 0; i < 6; i++) ring.push(house(-26, 26 - i * 9, Math.PI / 2, 8.5, 9 + rnd() * 6, HC[i % 8]));
  for (let i = 0; i < 6; i++) ring.push(house(26, 26 - i * 9, -Math.PI / 2, 8.5, 9 + rnd() * 6, HC[(i + 3) % 8]));
  for (let i = 0; i < 4; i++) ring.push(house(-24 + i * 7.5 + (i > 1 ? 18 : 0), -24, 0, 7, 10 + rnd() * 5, HC[(i + 5) % 8], false));
  for (let i = 0; i < 5; i++) ring.push(house(-20 + i * 10, 44, Math.PI, 9, 9 + rnd() * 5, HC[(i + 2) % 8]));
  // Patryk's house: ring[0] (left side, nearest camera z=26), porch light
  const homeDoor = new THREE.Vector3(-26 + 3.6, 0, 26);
  const porch = new THREE.PointLight('#ffb870', 14, 10, 1.6); porch.position.set(-21.5, 6, 26); g.add(porch);
  mesh(new THREE.SphereGeometry(0.25, 12, 8), std('#fff', { emissive: '#ffb050', emissiveIntensity: 5 }), -22.2, 5.6, 27.6, g);
  // lamps
  const lamps = []; const lampLights = [];
  for (const [x, z] of [[-9, 14], [9, 14], [-9, -6], [9, -6], [-9, 32], [9, 32]]) {
    mesh(new THREE.CylinderGeometry(0.12, 0.18, 7, 10), std('#1e2124', { metalness: 0.6 }), x, 3.5, z, g);
    mesh(rbox(0.8, 0.9, 0.8, 0.1), std('#1e2124', { metalness: 0.6 }), x, 7.3, z, g);
    const m = std('#fff', { emissive: '#ffc070', emissiveIntensity: 5 }); mesh(new THREE.SphereGeometry(0.32, 12, 8), m, x, 6.9, z, g); lamps.push(m);
  }
  for (const [x, z] of [[-9, 14], [9, 14], [-9, -6], [9, -6]]) { const l = new THREE.PointLight('#ffb86b', 55, 22, 1.5); l.position.set(x, 6.6, z); g.add(l); lampLights.push(l); }
  // fountain in the middle
  const fo = new THREE.Group(); fo.position.set(0, 0, 4); g.add(fo);
  mesh(new THREE.CylinderGeometry(4, 4.3, 1.2, 32), std('#8a8478'), 0, 0.6, 0, fo);
  mesh(new THREE.CylinderGeometry(3.6, 3.6, 0.1, 32), new THREE.MeshPhysicalMaterial({ color: '#10243a', roughness: 0.05, metalness: 0.7, clearcoat: 1 }), 0, 1.1, 0, fo);
  mesh(new THREE.CylinderGeometry(0.5, 0.7, 3.2, 16), std('#8a8478'), 0, 2.2, 0, fo);
  mesh(new THREE.CylinderGeometry(1.6, 0.6, 0.6, 24), std('#8a8478'), 0, 3.8, 0, fo);
  // fountain water jets (frozen or falling)
  const jets = []; for (let i = 0; i < 8; i++) { const j = mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshStandardMaterial({ color: '#bfe4ff', emissive: '#4a8ab0', emissiveIntensity: 0.6, transparent: true, opacity: 0.8 }), 0, 4, 0, fo); jets.push(j); }
  // bus stop + bus
  const stop = new THREE.Group(); stop.position.set(12, 0, 20); g.add(stop);
  mesh(rbox(0.15, 4.5, 0.15, 0.04), std('#333'), -2, 2.25, 0, stop); mesh(rbox(0.15, 4.5, 0.15, 0.04), std('#333'), 2, 2.25, 0, stop);
  mesh(rbox(4.6, 0.2, 1.8, 0.05), std('#2a5a8a'), 0, 4.5, 0.4, stop);
  mesh(rbox(3.6, 0.15, 0.9, 0.04), std('#6a4a2a'), 0, 1.4, -0.2, stop);
  const bus = new THREE.Group(); g.add(bus);
  const yb = std('#e8b42a', { roughness: 0.4 });
  mesh(rbox(3.2, 1.6, 11, 0.2), yb, 0, 1.3, 0, bus); mesh(rbox(3.2, 0.5, 11, 0.2), yb, 0, 3.7, 0, bus);
  for (const sz of [-1, 1]) mesh(rbox(3.2, 3.4, 0.3, 0.15), yb, 0, 2.2, 5.35 * sz, bus);
  for (let i = 0; i <= 5; i++) for (const sx of [-1, 1]) mesh(rbox(0.12, 1.4, 0.2, 0.04), yb, 1.54 * sx, 2.85, -4.75 + i * 1.9, bus);
  const busWin = new THREE.MeshStandardMaterial({ color: '#ffe0a0', emissive: '#ffb050', emissiveIntensity: 0.6, transparent: true, opacity: 0.5 });
  for (const sx of [-1, 1]) mesh(new THREE.BoxGeometry(0.02, 1.4, 10.4), busWin, 1.56 * sx, 2.85, 0, bus);
  mesh(rbox(3.25, 0.3, 11.05, 0.1), std('#222'), 0, 0.55, 0, bus);
  for (const [x, z] of [[-1.5, 3.5], [1.5, 3.5], [-1.5, -3.5], [1.5, -3.5]]) { const w = mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.4, 18), std('#111'), x, 0.6, z, bus); w.rotation.z = Math.PI / 2; }
  for (const sx of [-1, 1]) mesh(new THREE.SphereGeometry(0.22, 12, 8), std('#fff', { emissive: '#fff6d0', emissiveIntensity: 6 }), sx, 1.4, 5.55, bus);
  const busL = new THREE.SpotLight('#fff0d0', 60, 30, 0.5, 0.6, 1.2); busL.position.set(0, 1.4, 5.6); bus.add(busL); const busT = new THREE.Object3D(); busT.position.set(0, 0, 20); bus.add(busT); busL.target = busT;
  bus.position.set(16, 0, 6); bus.rotation.y = Math.PI;
  // cafe table: frozen guy + fries
  const cafe = new THREE.Group(); cafe.position.set(-13, 0, 6); g.add(cafe);
  mesh(new THREE.CylinderGeometry(1.3, 1.3, 0.12, 24), std('#e8e0d0'), 0, 2.4, 0, cafe);
  mesh(new THREE.CylinderGeometry(0.12, 0.2, 2.4, 10), std('#333'), 0, 1.2, 0, cafe);
  const umb = mesh(new THREE.ConeGeometry(3.2, 1.2, 8), std('#c23a3a', { roughness: 0.6 }), 0, 6.4, 0, cafe);
  mesh(new THREE.CylinderGeometry(0.06, 0.06, 4, 8), std('#ddd'), 0, 4.2, 0, cafe);
  const plate = mesh(new THREE.CylinderGeometry(0.5, 0.42, 0.06, 20), std('#ffffff'), 0.3, 2.5, 0.2, cafe);
  const fries = []; for (let i = 0; i < 9; i++) { const f = mesh(rbox(0.07, 0.42, 0.07, 0.02), std('#f2c040', { roughness: 0.5 }), 0.3 + (rnd() - 0.5) * 0.35, 2.7, 0.2 + (rnd() - 0.5) * 0.35, cafe); f.rotation.set((rnd() - 0.5) * 0.8, 0, (rnd() - 0.5) * 0.8); fries.push(f); }
  const fryGuy = makeAvatar({ hairStyle: 'short', hair: '#4a2a1a', jacket: '#3a7a4a', skin: '#c48a64', pants: '#3a3a5a' }); fryGuy.position.set(1.8, 0, 0.3); fryGuy.rotation.y = -Math.PI / 2; cafe.add(fryGuy);
  const handFry = mesh(rbox(0.07, 0.42, 0.07, 0.02), std('#f2c040'), 0, -1.6, 0.2, fryGuy.userData.arms[1]);
  // dog
  const dog = new THREE.Group(); g.add(dog);
  const fur = std('#c08a4a', { roughness: 0.8 });
  mesh(rbox(0.9, 0.8, 1.7, 0.25), fur, 0, 1.0, 0, dog); const dh = mesh(rbox(0.8, 0.75, 0.8, 0.25), fur, 0, 1.6, 0.95, dog);
  mesh(rbox(0.35, 0.3, 0.4, 0.12), std('#e8c890'), 0, 1.45, 1.4, dog); mesh(new THREE.SphereGeometry(0.1, 8, 6), std('#111'), 0, 1.55, 1.62, dog);
  for (const sx of [-1, 1]) { mesh(rbox(0.2, 0.45, 0.12, 0.06), std('#8a5a2a'), 0.33 * sx, 2.05, 0.8, dog); mesh(new THREE.SphereGeometry(0.07, 8, 6), std('#111'), 0.2 * sx, 1.72, 1.36, dog); }
  const dogLegs = []; for (const [x, z] of [[-0.3, 0.6], [0.3, 0.6], [-0.3, -0.6], [0.3, -0.6]]) { const l = mesh(rbox(0.22, 0.7, 0.22, 0.08), fur, x, 0.35, z, dog); dogLegs.push(l); }
  const tail = mesh(rbox(0.12, 0.12, 0.6, 0.05), fur, 0, 1.4, -1.05, dog); tail.rotation.x = -0.7;
  dog.position.set(4, 0, 14); dog.rotation.y = 0.6;
  // ---- rain ----
  const N = 1800, rainBox = [70, 28, 80];
  const rg = new THREE.BoxGeometry(0.025, 0.9, 0.025);
  const rainM = new THREE.MeshBasicMaterial({ color: '#b8d0ff', transparent: true, opacity: 0.45, depthWrite: false });
  const rain = new THREE.InstancedMesh(rg, rainM, N); rain.frustumCulled = false; g.add(rain);
  const seeds = Array.from({ length: N }, () => [rnd() * rainBox[0] - rainBox[0] / 2, rnd() * rainBox[1], rnd() * rainBox[2] - 40, 14 + rnd() * 6]);
  const dm = new THREE.Matrix4(), dq = new THREE.Quaternion(), ds = new THREE.Vector3(), dp = new THREE.Vector3();
  const setRain = (rt, frozen, center = [0, 0, 0]) => {
    for (let i = 0; i < N; i++) {
      const [x, y, z, sp] = seeds[i];
      const yy = ((y - rt * sp) % rainBox[1] + rainBox[1]) % rainBox[1];
      dp.set(x + center[0], yy, z + center[2]); ds.set(frozen ? 3 : 1, frozen ? 0.12 : 1, frozen ? 3 : 1);
      dm.compose(dp, dq, ds); rain.setMatrixAt(i, dm);
    }
    rain.instanceMatrix.needsUpdate = true; rainM.opacity = frozen ? 0.8 : 0.4; rainM.color.set(frozen ? '#e8f4ff' : '#9ab8ff');
  };
  const tmpP = new THREE.Vector3();
  const clearNear = (cp, r) => { // hide drops right in front of the lens
    for (let i = 0; i < N; i++) { rain.getMatrixAt(i, dm); tmpP.setFromMatrixPosition(dm); if (tmpP.distanceTo(cp) < r) { dm.makeScale(0, 0, 0); rain.setMatrixAt(i, dm); } }
    rain.instanceMatrix.needsUpdate = true;
  };
  // ---- sky ----
  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color('#05060f') }, mid: { value: new THREE.Color('#1a1a40') }, bot: { value: new THREE.Color('#3a2a4a') } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform vec3 top,mid,bot; varying vec3 vP; void main(){ float h=vP.y; vec3 c = h>0.1? mix(mid,top,smoothstep(0.1,0.6,h)) : mix(bot,mid,smoothstep(-0.05,0.1,h)); gl_FragColor=vec4(c,1.); }'
  })); g.add(sky);
  const moon = mesh(new THREE.SphereGeometry(7, 24, 16), new THREE.MeshBasicMaterial({ color: '#e8f0ff' }), -60, 120, -240, g); moon.castShadow = false;
  const cl = std('#2a2a44', { emissive: '#12122a', roughness: 1 });
  for (let i = 0; i < 10; i++) { const c = new THREE.Group(); c.position.set(-150 + i * 32, 70 + rnd() * 30, -200 - rnd() * 40); for (let k = 0; k < 5; k++) mesh(new THREE.SphereGeometry(9 + rnd() * 6, 12, 8), cl, k * 8 - 16, rnd() * 4, 0, c).castShadow = false; g.add(c); }
  const moonL = new THREE.DirectionalLight('#8aa0ff', 0.9); moonL.position.set(-30, 50, 30); moonL.target.position.set(0, 0, 0); g.add(moonL, moonL.target);
  moonL.castShadow = true; moonL.shadow.mapSize.set(2048, 2048); Object.assign(moonL.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, far: 150 }); moonL.shadow.bias = -0.0005;
  const hemi = new THREE.HemisphereLight('#5a6ab0', '#1a1820', 0.6); g.add(hemi);
  const bigDrop = mesh(new THREE.SphereGeometry(0.11, 16, 12), new THREE.MeshPhysicalMaterial({ color: '#dff0ff', emissive: '#6aa0d0', emissiveIntensity: 0.8, roughness: 0.02, transmission: 0.3 }), 0, 0, 0, g); bigDrop.visible = false;
  // ---- characters ----
  const pat = makeAvatar(PATRYK); g.add(pat); addBackKey(pat);
  const old = makeOld(); g.add(old);
  const friend = makeAvatar(FRIEND); g.add(friend); friend.position.set(11, 0, 19); friend.rotation.y = 0.4;
  const folk = LOOKS.map((l) => { const f = makeAvatar(l); g.add(f); return f; });
  return { g, clearNear, bigDrop, T, hands, faceLight, face, windows, lamps, lampLights, porch, homeDoor, bus, dog, dogLegs, tail, cafe, fries, handFry, fryGuy, jets, setRain, rain, sky, moonL, hemi, pat, old, friend, folk, umb, doorLamp, stop };
}

// ================= BEDROOM =================
export function makeBedroom(scene) {
  const g = new THREE.Group(); g.position.set(BED_X, 0, 0); scene.add(g);
  const wall = std('#2e3a5a', { roughness: 0.9 });
  const fl = mesh(new THREE.PlaneGeometry(14, 14), std('#5a3e2a', { roughness: 0.7 }), 0, 0, 0, g); fl.rotation.x = -Math.PI / 2;
  mesh(new THREE.PlaneGeometry(14, 8), wall, 0, 4, -5, g);
  const lw = mesh(new THREE.PlaneGeometry(14, 8), wall, -6, 4, 0, g); lw.rotation.y = Math.PI / 2;
  const rw = mesh(new THREE.PlaneGeometry(14, 8), wall, 6, 4, 0, g); rw.rotation.y = -Math.PI / 2;
  // window with tower view
  const view = canvasTex(512, 640, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#05081a'); gr.addColorStop(1, '#2a2a50'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.fillStyle = '#e8f0ff'; c.beginPath(); c.arc(400, 110, 34, 0, 7); c.fill();
    c.fillStyle = '#121626'; c.fillRect(200, 180, 120, 460); c.beginPath(); c.moveTo(185, 185); c.lineTo(260, 60); c.lineTo(335, 185); c.fill();
    c.fillStyle = '#ffe6a0'; c.beginPath(); c.arc(260, 280, 44, 0, 7); c.fill();
    c.strokeStyle = '#1a1410'; c.lineWidth = 6; c.beginPath(); c.moveTo(260, 280); c.lineTo(260, 245); c.moveTo(260, 280); c.lineTo(262, 240); c.stroke();
    for (let i = 0; i < 8; i++) { c.fillStyle = '#0e1220'; const x = i * 70 - 20, hh = 120 + (i * 37) % 90; c.fillRect(x, h - hh, 64, hh); c.fillStyle = '#ffb860'; c.fillRect(x + 14, h - hh + 30, 14, 18); }
  });
  const winV = mesh(new THREE.PlaneGeometry(3.2, 4), new THREE.MeshBasicMaterial({ map: view }), 1.5, 4.6, -4.95, g);
  const frame = std('#e8e0d0');
  mesh(rbox(3.6, 0.2, 0.3, 0.05), frame, 1.5, 2.55, -4.85, g); mesh(rbox(3.6, 0.2, 0.3, 0.05), frame, 1.5, 6.65, -4.85, g);
  for (const sx of [-1, 1]) mesh(rbox(0.2, 4.2, 0.3, 0.05), frame, 1.5 + 1.7 * sx, 4.6, -4.85, g);
  mesh(rbox(0.1, 4.0, 0.2, 0.03), frame, 1.5, 4.6, -4.85, g);
  const moonIn = new THREE.SpotLight('#7f9cff', 160, 20, 0.6, 0.7, 1.2); moonIn.position.set(1.5, 5.5, -4.5); moonIn.target.position.set(-1.5, 0, 1); g.add(moonIn, moonIn.target); moonIn.castShadow = true;
  // bed
  const bed = new THREE.Group(); bed.position.set(-2.2, 0, -1.2); g.add(bed);
  mesh(rbox(3.4, 1.0, 6.2, 0.1), std('#6a4a2a'), 0, 0.5, 0, bed);
  mesh(rbox(3.2, 0.5, 6.0, 0.2), std('#e8e8f0'), 0, 1.25, 0, bed);
  const blanket = mesh(rbox(3.3, 0.35, 4.0, 0.15), std('#c23a3a'), 0, 1.6, 0.9, bed);
  mesh(rbox(2.2, 0.4, 1.0, 0.2), std('#ffffff'), 0, 1.7, -2.4, bed);
  mesh(rbox(3.4, 2.6, 0.3, 0.1), std('#6a4a2a'), 0, 1.3, -3.1, bed);
  // nightstand + lamp
  mesh(rbox(1.2, 1.4, 1.2, 0.08), std('#7a5a3a'), 0.4, 0.7, -3.4, g);
  const lampB = mesh(new THREE.SphereGeometry(0.3, 14, 10), std('#fff', { emissive: '#ffb050', emissiveIntensity: 0 }), 0.4, 1.8, -3.4, g);
  const lampL = new THREE.PointLight('#ffb060', 0, 9, 1.5); lampL.position.set(0.4, 2.2, -3.3); g.add(lampL);
  // alarm clock on nightstand
  const ac = new THREE.Group(); ac.position.set(0.75, 1.65, -3.1); g.add(ac);
  const acf = mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.16, 20), std('#d83a3a'), 0, 0, 0, ac); acf.rotation.x = Math.PI / 2;
  const acFace = new THREE.Mesh(new THREE.CircleGeometry(0.22, 20), new THREE.MeshStandardMaterial({ map: clockFaceTex(false), emissive: '#ffe6a0', emissiveIntensity: 0.4 })); acFace.position.z = 0.09; ac.add(acFace);
  const acH = new THREE.Group(); acH.position.z = 0.1; ac.add(acH); const acHands = clockHands(acH, 0.2, std('#111')); acHands.set(11, 59);
  // posters, shelf
  mesh(new THREE.PlaneGeometry(1.6, 2.2), std('#ffcf3a', { emissive: '#3a2a00' }), -5.95, 4.8, -2.5, g).rotation.y = Math.PI / 2;
  mesh(new THREE.PlaneGeometry(1.4, 1.8), std('#3a9ad8'), -5.95, 4.8, 0.2, g).rotation.y = Math.PI / 2;
  mesh(rbox(3, 0.15, 0.8, 0.03), std('#7a5a3a'), -3.5, 5.4, -4.6, g);
  for (let i = 0; i < 6; i++) mesh(rbox(0.25, 0.9, 0.6, 0.03), std(['#c23a3a', '#3a6ab0', '#e8b42a', '#4a9a6a', '#b06a8a', '#ddd'][i]), -4.6 + i * 0.32, 5.9, -4.6, g);
  const hemi = new THREE.HemisphereLight('#6a7ac0', '#1a1418', 0.9); g.add(hemi);
  const pat = makeAvatar(PATRYK); g.add(pat);
  return { g, pat, lampB, lampL, moonIn, acHands, hemi, bed, blanket };
}

// ================= TOWER INTERIOR =================
export function makeTowerIn(scene) {
  const g = new THREE.Group(); g.position.set(TOW_X, 0, 0); scene.add(g);
  const wallM = new THREE.MeshStandardMaterial({ map: brick('#6a5a4a'), roughness: 0.9 });
  const fl = mesh(new THREE.PlaneGeometry(24, 24), std('#3a2a1e', { roughness: 0.8 }), 0, 0, 0, g); fl.rotation.x = -Math.PI / 2;
  for (const [x, z, ry] of [[0, -10, 0], [-10, 0, Math.PI / 2], [10, 0, -Math.PI / 2], [0, 10, Math.PI]]) { const w = mesh(new THREE.PlaneGeometry(20, 30), wallM, x, 15, z, g); w.rotation.y = ry; }
  // back side of the giant clock face (glowing, numerals mirrored) on the back wall
  const backM = new THREE.MeshStandardMaterial({ map: clockFaceTex(true), emissive: '#ffd890', emissiveMap: clockFaceTex(true), emissiveIntensity: 0.45, transparent: true, opacity: 0.95, roughness: 0.6 });
  const back = new THREE.Mesh(new THREE.CircleGeometry(6, 48), backM); back.position.set(0, 12, -9.9); g.add(back);
  const bh = new THREE.Group(); bh.position.set(0, 12, -9.8); g.add(bh); const backHands = clockHands(bh, 5.6, std('#1a1410', { metalness: 0.4 }));
  backHands.hour.scale.x = backHands.min.scale.x = -1; backHands.set(0, 0);
  const faceL = new THREE.PointLight('#ffd890', 30, 30, 1.4); faceL.position.set(0, 12, -7); g.add(faceL);
  // gears
  const brass = std('#b08a3a', { metalness: 0.85, roughness: 0.35 });
  const iron = std('#5a5a62', { metalness: 0.8, roughness: 0.45 });
  const gears = [];
  for (const [x, y, z, r, t, m] of [[-5.5, 7, -6, 3.2, 28, brass], [-1.2, 9.5, -7, 1.8, 16, iron], [3.8, 6.5, -6.5, 2.6, 22, brass], [6.5, 11, -5, 1.6, 14, iron], [-6.5, 14, -5, 2.2, 18, iron], [4.5, 16, -7, 3.0, 26, brass], [0, 3.2, -7.5, 1.4, 12, brass]]) {
    const gg = gear(r, t, 0.5, m); gg.position.set(x, y, z); g.add(gg); gears.push({ g: gg, r, dir: gears.length % 2 ? -1 : 1 });
  }
  // axles/beams
  for (const [x, y] of [[-8, 18], [8, 18], [0, 20]]) mesh(rbox(0.8, 0.8, 20, 0.1), std('#4a3220'), x, y, 0, g);
  mesh(rbox(20, 0.8, 0.8, 0.1), std('#4a3220'), 0, 19, -3, g);
  // stairs along left wall
  for (let i = 0; i < 14; i++) mesh(rbox(2.4, 0.3, 1.2, 0.05), std('#5a3e28'), -8.6, 0.4 + i * 0.75, 8 - i * 1.15, g);
  // the big winding key / crank in the middle
  const crank = new THREE.Group(); crank.position.set(0, 0, -1); g.add(crank);
  mesh(rbox(2.2, 3.2, 2.2, 0.2), iron, 0, 1.6, 0, crank);              // pedestal
  const shaft = mesh(new THREE.CylinderGeometry(0.3, 0.3, 2.2, 14), brass, 0, 3.8, 0, crank);
  const keyG = new THREE.Group(); keyG.position.set(0, 5, 0); crank.add(keyG);
  const kb = std('#c89838', { metalness: 0.7, roughness: 0.4 });
  for (const sx of [-1, 1]) { const r = mesh(new THREE.TorusGeometry(1.1, 0.25, 10, 28), kb, 1.15 * sx, 0.9, 0, keyG); }
  mesh(rbox(0.7, 0.7, 0.6, 0.15), kb, 0, 0.6, 0, keyG);
  // dust motes
  const dust = []; for (let i = 0; i < 60; i++) { const d = mesh(new THREE.SphereGeometry(0.04, 6, 4), new THREE.MeshBasicMaterial({ color: '#ffe0a0', transparent: true, opacity: 0.6 }), (rnd() - 0.5) * 16, rnd() * 18, (rnd() - 0.5) * 14, g); d.castShadow = false; dust.push([d, d.position.clone(), rnd() * 6]); }
  const lan = new THREE.PointLight('#ffb060', 20, 14, 1.5); lan.position.set(3, 4, 2); g.add(lan);
  const hemi = new THREE.HemisphereLight('#8a7a6a', '#1a1410', 0.7); g.add(hemi);
  const pat = makeAvatar(PATRYK); g.add(pat);
  const old = makeOld(); g.add(old);
  return { g, gears, keyG, backHands, faceL, dust, pat, old, crank, hemi };
}
