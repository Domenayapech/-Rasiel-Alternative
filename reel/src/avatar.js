// Blocky avatars: rounded parts, painted faces, detailed clothes.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const geoCache = new Map();
export function rbox(w, h, d, r = 0.08) {
  const k = [w, h, d, r].join();
  if (!geoCache.has(k)) geoCache.set(k, new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)));
  return geoCache.get(k);
}
export const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.65, metalness: 0, ...o });
export function mesh(geo, mat, x = 0, y = 0, z = 0, parent) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}

// ---------- faces ----------
const SKIN = '#f1c7a0';
function faceCanvas(kind, opts) {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d');
  const E = (x, y, rx, ry, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill(); };
  const line = (pts, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); };
  const curve = (x1, y1, cx, cy, x2, y2, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo(cx, cy, x2, y2); g.stroke(); };
  const brow = opts.brow || '#7a3416';
  // freckles
  if (opts.freckles) {
    const fr = [[150, 300], [175, 318], [140, 330], [200, 335], [362, 300], [337, 318], [372, 330], [312, 335], [160, 350], [352, 350]];
    fr.forEach(([x, y]) => E(x, y, 6, 5, 'rgba(184,98,52,0.75)'));
  }
  if (opts.blush) { E(140, 330, 34, 18, 'rgba(240,120,120,0.35)'); E(372, 330, 34, 18, 'rgba(240,120,120,0.35)'); }
  const eyes = (open = 1, pupil = 1, look = 0, glow = null) => {
    for (const x of [175, 337]) {
      E(x, 245, 42, 50 * open, '#ffffff');
      if (open > 0.15) {
        E(x + look * 14, 252, 24 * pupil, 30 * pupil * Math.min(1, open * 1.3), glow || '#2b1a10');
        if (!glow) { E(x + look * 14, 252, 12 * pupil, 16 * pupil, '#000'); E(x + look * 14 - 10, 236, 8, 8, '#fff'); }
      }
      g.strokeStyle = '#1b1210'; g.lineWidth = 7; g.beginPath(); g.ellipse(x, 245, 42, 50 * open, 0, 0, Math.PI * 2); g.stroke();
      if (opts.lashes) line([[x - 40, 215], [x - 52, 200]], 6, '#1b1210');
    }
  };
  const brows = (dy = 0, tilt = 0) => {
    line([[132, 172 + dy + tilt], [215, 165 + dy - tilt]], 14, brow);
    line([[297, 165 + dy - tilt], [380, 172 + dy + tilt]], 14, brow);
  };
  switch (kind) {
    case 'neutral': eyes(); brows(); curve(215, 380, 256, 392, 297, 380, 10, '#5a2a1a'); break;
    case 'smile': eyes(); brows(-4); g.fillStyle = '#5a1a14'; g.beginPath(); g.moveTo(190, 365); g.quadraticCurveTo(256, 440, 322, 365); g.closePath(); g.fill(); g.fillStyle = '#fff'; g.fillRect(205, 366, 102, 14); break;
    case 'laugh': line([[140, 250], [175, 228], [210, 250]], 12, '#1b1210'); line([[302, 250], [337, 228], [372, 250]], 12, '#1b1210'); brows(-10); g.fillStyle = '#5a1a14'; g.beginPath(); g.moveTo(185, 355); g.quadraticCurveTo(256, 470, 327, 355); g.closePath(); g.fill(); E(256, 420, 30, 14, '#e0707a'); break;
    case 'scared': eyes(1.25, 0.55); brows(-26, -10); E(256, 400, 30, 40, '#3a0d0d'); break;
    case 'terror': eyes(1.35, 0.4, 0); brows(-30, -14); E(256, 405, 40, 52, '#2a0808'); g.fillStyle = '#fff'; g.fillRect(226, 360, 60, 10); break;
    case 'worried': eyes(1.05, 0.8, 0.4); brows(-12, -8); line([[215, 392], [240, 382], [272, 390], [297, 384]], 9, '#5a2a1a'); break;
    case 'sad': eyes(0.8, 0.9, 0); brows(-8, -12); curve(215, 395, 256, 372, 297, 395, 10, '#5a2a1a'); break;
    case 'shh': eyes(0.9, 0.7); brows(-6, 4); E(256, 385, 16, 12, '#7a2a20'); break;
    case 'blank': eyes(1, 0.25); brows(0); line([[225, 385], [287, 385]], 9, '#5a2a1a'); break;
    case 'grin': { // the reflection's too-wide smile
      eyes(1, 0.28, 0); brows(6, 8);
      g.fillStyle = '#1a0606'; g.beginPath(); g.moveTo(120, 345); g.quadraticCurveTo(256, 480, 392, 345); g.quadraticCurveTo(256, 400, 120, 345); g.fill();
      g.fillStyle = '#f4efe6'; for (let i = 0; i < 9; i++) { const x = 150 + i * 26; g.fillRect(x, 360 + Math.abs(i - 4) * -3 + 4, 18, 18); }
      break;
    }
    case 'grin_glow': {
      eyes(1, 0.38, 0, '#9ff3ff'); brows(6, 8);
      g.fillStyle = '#1a0606'; g.beginPath(); g.moveTo(160, 355); g.quadraticCurveTo(256, 450, 352, 355); g.quadraticCurveTo(256, 395, 160, 355); g.fill();
      break;
    }
    case 'mom_smile': eyes(); brows(-4); g.fillStyle = '#8a2a2a'; g.beginPath(); g.moveTo(200, 365); g.quadraticCurveTo(256, 425, 312, 365); g.closePath(); g.fill(); break;
    case 'mom_laugh': line([[140, 250], [175, 228], [210, 250]], 12, '#1b1210'); line([[302, 250], [337, 228], [372, 250]], 12, '#1b1210'); brows(-10); g.fillStyle = '#8a2a2a'; g.beginPath(); g.moveTo(190, 355); g.quadraticCurveTo(256, 455, 322, 355); g.closePath(); g.fill(); break;
    case 'shout': eyes(1.05, 0.8); brows(-12); E(256, 395, 36, 44, '#3a0d0d'); break;
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
const faceCache = new Map();
function faceTex(kind, opts, key) { const k = key + kind; if (!faceCache.has(k)) faceCache.set(k, faceCanvas(kind, opts)); return faceCache.get(k); }

function lightningShape() {
  const s = new THREE.Shape();
  s.moveTo(0.05, 0.2); s.lineTo(-0.1, -0.02); s.lineTo(0.0, -0.02); s.lineTo(-0.06, -0.2); s.lineTo(0.12, 0.05); s.lineTo(0.02, 0.05); s.lineTo(0.08, 0.2); s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false });
}

// opts: hair, hairStyle, skin, jacket, shirt, pants, shoes, sole, goggles, freckles, gloves, stripes, patch, lashes, apron, hat
export function makeAvatar(o = {}) {
  const A = new THREE.Group();
  const P = { skin: SKIN, hair: '#b5541f', hairStyle: 'spiky', jacket: '#c8222a', shirt: '#151515', pants: '#3b3f45', shoes: '#f4f4f4', sole: '#d42626', ...o };
  const key = JSON.stringify([P.freckles, P.lashes, P.brow, P.blush]);
  const mSkin = std(P.skin, { roughness: 0.55 });
  const mJacket = std(P.jacket, { roughness: 0.5, metalness: 0.05 });
  const mPants = std(P.pants, { roughness: 0.85 });
  const mHair = std(P.hair, { roughness: 0.45 });
  const root = new THREE.Group(); A.add(root); // bob/lean
  // legs
  const legs = [];
  for (const sx of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(0.33 * sx, 1.55, 0); root.add(hip);
    mesh(rbox(0.62, 1.3, 0.66, 0.12), mPants, 0, -0.62, 0, hip);
    mesh(rbox(0.2, 0.32, 0.5, 0.05), std(P.pants, { roughness: 0.9, color: new THREE.Color(P.pants).multiplyScalar(0.8) }), 0.33 * sx, -0.65, 0, hip); // cargo pocket
    mesh(rbox(0.64, 0.08, 0.68, 0.03), std('#2a2d31'), 0, -1.2, 0, hip); // hem
    mesh(rbox(0.64, 0.24, 0.86, 0.1), std(P.shoes, { roughness: 0.4 }), 0, -1.38, 0.08, hip);
    mesh(rbox(0.66, 0.09, 0.9, 0.04), std(P.sole), 0, -1.52, 0.08, hip);
    for (let i = 0; i < 3; i++) mesh(rbox(0.3, 0.025, 0.03, 0.01), std('#bbbbbb'), 0, -1.27, 0.24 + i * 0.09, hip);
    legs.push(hip);
  }
  // torso
  const torso = new THREE.Group(); torso.position.y = 1.55; root.add(torso);
  mesh(rbox(1.42, 1.42, 0.78, 0.16), mJacket, 0, 0.72, 0, torso);
  if (o.apron) mesh(rbox(1.0, 1.5, 0.05, 0.03), std(o.apron), 0, 0.5, 0.41, torso);
  else {
    mesh(rbox(0.42, 1.2, 0.04, 0.02), std(P.shirt), 0, 0.72, 0.39, torso);
    mesh(rbox(0.035, 1.1, 0.05, 0.01), std('#9a9a9a', { metalness: 0.8, roughness: 0.3 }), 0.23, 0.7, 0.4, torso);
  }
  mesh(rbox(1.46, 0.16, 0.82, 0.06), std(new THREE.Color(P.jacket).multiplyScalar(0.7)), 0, 0.06, 0, torso); // waistband
  mesh(rbox(0.9, 0.16, 0.7, 0.07), std(new THREE.Color(P.jacket).multiplyScalar(0.7)), 0, 1.42, 0, torso); // collar
  if (o.patch) { const p = new THREE.Mesh(lightningShape(), std('#ffd21f', { emissive: '#4a3a00' })); p.position.set(-0.38, 1.0, 0.39); p.scale.setScalar(1.2); torso.add(p); }
  // head
  const neck = new THREE.Group(); neck.position.y = 1.42; torso.add(neck);
  const head = mesh(rbox(1.12, 1.08, 1.02, 0.24), mSkin, 0, 0.62, 0, neck);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.98), new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.6, map: faceTex('neutral', P, key) }));
  face.position.set(0, 0.6, 0.515); neck.add(face);
  // hair
  if (P.hairStyle === 'spiky') {
    mesh(rbox(1.2, 0.34, 1.1, 0.14), mHair, 0, 1.12, -0.02, neck);
    mesh(rbox(1.2, 0.8, 0.3, 0.12), mHair, 0, 0.78, -0.42, neck);
    for (const sx of [-1, 1]) mesh(rbox(0.16, 0.55, 0.9, 0.07), mHair, 0.59 * sx, 0.85, -0.06, neck);
    const spikes = [[-0.4, 0.2, 0.5, 0.4], [-0.1, 0.32, 0.3, -0.2], [0.25, 0.25, 0.4, 0.2], [0.45, 0.1, -0.5, -0.3], [-0.05, 0.1, -0.35, 0.6], [0.1, 0.0, -0.1, -0.5]];
    for (const [x, z, rx, rz] of spikes) {
      const s = mesh(new THREE.ConeGeometry(0.2, 0.55, 5), mHair, x, 1.38, z, neck); s.rotation.set(rx * 0.6, 0, rz * 0.7);
    }
    for (let i = 0; i < 4; i++) { const s = mesh(new THREE.ConeGeometry(0.13, 0.36, 4), mHair, -0.38 + i * 0.25, 1.06, 0.5, neck); s.rotation.x = 1.9; }
  } else if (P.hairStyle === 'bun') {
    mesh(rbox(1.2, 0.36, 1.1, 0.15), mHair, 0, 1.12, -0.02, neck);
    mesh(rbox(1.2, 1.0, 0.3, 0.12), mHair, 0, 0.7, -0.42, neck);
    for (const sx of [-1, 1]) mesh(rbox(0.14, 0.8, 0.9, 0.06), mHair, 0.6 * sx, 0.78, -0.05, neck);
    mesh(new THREE.SphereGeometry(0.3, 16, 12), mHair, 0, 1.4, -0.35, neck);
  } else if (P.hairStyle === 'cap') {
    mesh(rbox(1.2, 0.3, 1.12, 0.14), std(o.hat || '#2c5d9e'), 0, 1.18, 0, neck);
    mesh(rbox(1.0, 0.06, 0.5, 0.03), std(o.hat || '#2c5d9e'), 0, 1.06, 0.7, neck);
    mesh(rbox(1.16, 0.5, 0.4, 0.1), mHair, 0, 0.82, -0.36, neck);
  } else {
    mesh(rbox(1.18, 0.3, 1.08, 0.14), mHair, 0, 1.12, -0.02, neck);
    mesh(rbox(1.18, 0.6, 0.3, 0.12), mHair, 0, 0.85, -0.4, neck);
  }
  if (P.goggles) {
    mesh(rbox(1.16, 0.12, 1.06, 0.05), std('#4a3424'), 0, 0.98, 0, neck);
    const rim = std('#9c8a6a', { metalness: 0.8, roughness: 0.3 });
    const glass = std('#6fc7d8', { metalness: 0.2, roughness: 0.05, emissive: '#0c3a44' });
    for (const sx of [-1, 1]) {
      const r = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.14, 20), rim, 0.24 * sx, 1.02, 0.52, neck); r.rotation.x = Math.PI / 2;
      const g = mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.16, 20), glass, 0.24 * sx, 1.02, 0.53, neck); g.rotation.x = Math.PI / 2;
    }
  }
  // arms
  const arms = [];
  for (const sx of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(0.98 * sx, 1.3, 0); torso.add(sh);
    mesh(rbox(0.56, 1.2, 0.62, 0.14), mJacket, 0, -0.5, 0, sh);
    if (o.stripes) for (const y of [-0.22, -0.36]) mesh(rbox(0.58, 0.06, 0.64, 0.02), std('#ffffff'), 0, y, 0, sh);
    mesh(rbox(0.58, 0.12, 0.64, 0.04), std(new THREE.Color(P.jacket).multiplyScalar(0.7)), 0, -1.08, 0, sh); // cuff
    if (o.gloves) { mesh(rbox(0.5, 0.26, 0.56, 0.1), std('#151515', { roughness: 0.4 }), 0, -1.27, 0, sh); mesh(rbox(0.46, 0.14, 0.5, 0.06), mSkin, 0, -1.45, 0.02, sh); }
    else mesh(rbox(0.48, 0.38, 0.54, 0.12), mSkin, 0, -1.33, 0, sh);
    arms.push(sh);
  }
  A.userData = { root, legs, torso, neck, arms, face, P, key };
  A.setFace = (k) => { face.material.map = faceTex(k, P, key); };
  A.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; });
  face.castShadow = false;
  return A;
}

export const PATRYK = { goggles: true, freckles: true, stripes: true, patch: true, gloves: true };
export const MOM = { hair: '#5b3a24', hairStyle: 'bun', jacket: '#3f8f8a', pants: '#3a4a74', shoes: '#e8d6c0', sole: '#9a7a5a', apron: '#f2e6cf', lashes: true, blush: true, brow: '#3b2416', skin: '#efc3a0' };

// pose helper: values in radians, all optional
export function pose(A, p = {}) {
  const u = A.userData;
  u.arms[0].rotation.set(p.lax || 0, 0, p.laz || -0.06);
  u.arms[1].rotation.set(p.rax || 0, 0, p.raz || 0.06);
  u.legs[0].rotation.set(p.llx || 0, 0, 0);
  u.legs[1].rotation.set(p.rlx || 0, 0, 0);
  u.neck.rotation.set(p.hx || 0, p.hy || 0, p.hz || 0);
  u.torso.rotation.set(p.tx || 0, p.ty || 0, 0);
  u.root.position.y = p.bob || 0;
  if (p.face) A.setFace(p.face);
}
export function walkPose(t, speed = 1, amp = 0.6) {
  const s = Math.sin(t * 6 * speed);
  return { lax: s * amp, rax: -s * amp, llx: -s * amp, rlx: s * amp, bob: Math.abs(Math.cos(t * 6 * speed)) * 0.08 };
}
