// Sets: haunted hallway with a mirror (and its mirrored twin), kitchen, dusk street.
import * as THREE from 'three';
import { rbox, std, mesh, makeAvatar, PATRYK, MOM } from './avatar.js';

function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();

const wallpaper = () => canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#5b3f3a'; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(214,170,120,0.35)'; g.lineWidth = 4;
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    const x = 64 + i * 128, y = 64 + j * 128;
    g.beginPath(); g.ellipse(x, y, 30, 46, 0, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(x, y - 46); g.lineTo(x, y + 46); g.moveTo(x - 30, y); g.lineTo(x + 30, y); g.stroke();
  }
  g.fillStyle = 'rgba(0,0,0,0.12)'; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 3, h);
}, [3, 2]);
const planks = () => canvasTex(512, 512, (g, w, h) => {
  for (let i = 0; i < 8; i++) {
    const c = 70 + rnd() * 30; g.fillStyle = `rgb(${c + 40},${c},${c * 0.6})`; g.fillRect(0, i * 64, w, 64);
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, i * 64, w, 3); g.fillRect(((i * 197) % 400) + 40, i * 64, 3, 64);
    g.strokeStyle = 'rgba(0,0,0,0.08)'; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(0, i * 64 + 10 + k * 9); g.bezierCurveTo(150, i * 64 + rnd() * 60, 350, i * 64 + rnd() * 60, w, i * 64 + 10 + k * 9); g.stroke(); }
  }
}, [1, 4]);

// mirror text (fog writing) canvas
export function makeFogText() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 1024;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  let last = '';
  t.set = (fog, text, reveal) => {
    const k = fog.toFixed(2) + text + reveal.toFixed(2); if (k === last) return; last = k;
    const g = c.getContext('2d'); g.clearRect(0, 0, 512, 1024);
    if (fog > 0) {
      const gr = g.createRadialGradient(256, 520, 60, 256, 520, 520);
      gr.addColorStop(0, `rgba(200,215,225,${0.22 * fog})`); gr.addColorStop(1, `rgba(200,215,225,${0.1 * fog})`);
      g.fillStyle = gr; g.fillRect(0, 0, 512, 1024);
    }
    if (text) {
      const lines = text.split('\n');
      g.save(); g.globalCompositeOperation = 'destination-out';
      g.font = 'bold 92px "DejaVu Serif", serif'; g.textAlign = 'center';
      const total = lines.join('').length; let shown = Math.floor(total * reveal);
      lines.forEach((ln, i) => {
        const part = ln.slice(0, Math.max(0, shown)); shown -= ln.length;
        g.fillStyle = 'rgba(0,0,0,0.95)'; g.fillText(part, 256, 380 + i * 120);
        g.globalCompositeOperation = 'source-over'; g.strokeStyle = `rgba(255,255,255,${0.5 * fog})`; g.lineWidth = 3; g.strokeText(part, 256, 380 + i * 120); g.globalCompositeOperation = 'destination-out';
      });
      g.restore();
      // drips
      g.fillStyle = `rgba(190,205,215,${0.4 * fog})`;
    }
    t.needsUpdate = true;
  };
  return t;
}

// ---------------- HALLWAY ----------------
// corridor along -z; mirror plane at z = M. Twin = mirrored copy rendered "inside" the mirror.
export const M = -6;
function buildHall(root, twin) {
  const W = 4.4, H = 5, Z0 = 9;
  const L = Z0 - M;
  const wallM = new THREE.MeshStandardMaterial({ map: wallpaper(), roughness: 0.9 });
  const floor = mesh(new THREE.PlaneGeometry(W, L), new THREE.MeshStandardMaterial({ map: planks(), roughness: 0.55 }), 0, 0, (Z0 + M) / 2, root); floor.rotation.x = -Math.PI / 2;
  const ceil = mesh(new THREE.PlaneGeometry(W, L), std('#2b2321'), 0, H, (Z0 + M) / 2, root); ceil.rotation.x = Math.PI / 2;
  for (const sx of [-1, 1]) {
    const w = mesh(new THREE.PlaneGeometry(L, H), wallM, (W / 2) * sx, H / 2, (Z0 + M) / 2, root); w.rotation.y = -sx * Math.PI / 2;
    mesh(rbox(0.12, 0.35, L, 0.02), std('#2a1a14'), (W / 2 - 0.06) * sx, 0.17, (Z0 + M) / 2, root);
    mesh(rbox(0.1, 0.12, L, 0.02), std('#3a261c'), (W / 2 - 0.05) * sx, 1.7, (Z0 + M) / 2, root); // chair rail
    // picture frames
    for (let i = 0; i < 3; i++) {
      const z = M + 3 + i * 3.4, y = 2.9 + (i % 2) * 0.3;
      mesh(rbox(0.08, 1.0, 0.8, 0.03), std('#6e4a22', { metalness: 0.5, roughness: 0.4 }), (W / 2 - 0.05) * sx, y, z, root);
      const pic = mesh(new THREE.PlaneGeometry(0.62, 0.82), std(['#30485a', '#5a3a30', '#3d5a3a'][i]), (W / 2 - 0.1) * sx, y, z, root); pic.rotation.y = -sx * Math.PI / 2;
    }
  }
  // back wall + front door (knock door)
  const back = mesh(new THREE.PlaneGeometry(W, H), wallM, 0, H / 2, Z0, root); back.rotation.y = Math.PI;
  const door = new THREE.Group(); door.position.set(0, 0, Z0 - 0.06); root.add(door);
  mesh(rbox(1.7, 3.5, 0.12, 0.04), std('#3b2416', { roughness: 0.6 }), 0, 1.75, 0, door);
  for (const y of [0.9, 2.5]) mesh(rbox(1.3, 1.2, 0.06, 0.03), std('#33200f'), 0, y, -0.07, door);
  mesh(new THREE.SphereGeometry(0.08, 12, 8), std('#c9a24a', { metalness: 0.9, roughness: 0.3 }), 0.6, 1.7, -0.12, door);
  mesh(rbox(0.3, 0.06, 0.04, 0.01), std('#111'), 0, 2.8, -0.08, door); // peephole slot
  // side window (day light)
  const win = mesh(rbox(0.1, 1.8, 1.6, 0.03), std('#d8ecff', { emissive: '#bcd8ff', emissiveIntensity: 1.0 }), -W / 2 + 0.04, 2.8, 2.5, root);
  mesh(rbox(0.14, 0.1, 1.7, 0.02), std('#2a1a14'), -W / 2 + 0.06, 2.8, 2.5, root);
  // rug runner
  const rug = mesh(new THREE.PlaneGeometry(1.8, L - 2), new THREE.MeshStandardMaterial({ map: canvasTex(128, 512, (g, w, h) => { g.fillStyle = '#5a1418'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c99a4a'; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20); for (let y = 40; y < h; y += 60) { g.beginPath(); g.moveTo(w / 2, y); g.lineTo(w / 2 + 25, y + 25); g.lineTo(w / 2, y + 50); g.lineTo(w / 2 - 25, y + 25); g.closePath(); g.stroke(); } }), roughness: 0.95 }), 0, 0.01, (Z0 + M) / 2 + 0.5, root);
  rug.rotation.x = -Math.PI / 2;
  // console table + cup with toothbrush near mirror
  const tbl = new THREE.Group(); tbl.position.set(1.4, 0, M + 0.7); root.add(tbl);
  mesh(rbox(1.2, 0.1, 0.7, 0.03), std('#4a2c1a'), 0, 1.6, 0, tbl);
  for (const [x, z] of [[-0.5, -0.28], [0.5, -0.28], [-0.5, 0.28], [0.5, 0.28]]) mesh(rbox(0.08, 1.6, 0.08, 0.02), std('#3a2214'), x, 0.8, z, tbl);
  mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.3, 16), std('#e9f1f5', { roughness: 0.2 }), -0.2, 1.8, 0, tbl);
  const brush = mesh(rbox(0.05, 0.5, 0.05, 0.02), std('#2fa0e0'), -0.2, 2.0, 0, tbl); brush.rotation.z = 0.2;
  mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.5, 12), std('#2a3a2a'), 0.35, 1.9, 0, tbl); // vase
  // wall clock
  const clock = new THREE.Group(); clock.position.set(W / 2 - 0.08, 3.6, 4.6); clock.rotation.y = -Math.PI / 2; root.add(clock);
  const cf = mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.08, 32), std('#efe6d0'), 0, 0, 0, clock); cf.rotation.x = Math.PI / 2;
  const hand = mesh(rbox(0.03, 0.38, 0.02, 0.01), std('#111'), 0, 0.15, 0.06, clock);
  // sconces
  const sconces = [];
  for (const z of [5.5, 0.5]) for (const sx of [-1, 1]) {
    const s = mesh(new THREE.SphereGeometry(0.16, 16, 10), std('#ffe2b0', { emissive: '#ffb050', emissiveIntensity: 3 }), (W / 2 - 0.25) * sx, 3.3, z, root);
    sconces.push(s);
  }
  const ceilLamp = mesh(new THREE.CylinderGeometry(0.5, 0.3, 0.25, 20), std('#ffe2b0', { emissive: '#ffb060', emissiveIntensity: 3 }), 0, H - 0.2, 2, root);
  // mirror end wall with opening (real only)
  if (!twin) {
    const mw = 2.2, mh = 3.6, my = 0.5;
    const seg = (w, h, x, y) => { const p = mesh(new THREE.PlaneGeometry(w, h), wallM, x, y, M, root); return p; };
    seg((W - mw) / 2, H, -(mw / 2 + (W - mw) / 4), H / 2); seg((W - mw) / 2, H, mw / 2 + (W - mw) / 4, H / 2);
    seg(mw, my, 0, my / 2); seg(mw, H - my - mh, 0, my + mh + (H - my - mh) / 2);
  }
  return { clock: hand, sconces, ceilLamp, door, win };
}

export function makeHall(scene) {
  const real = new THREE.Group(); scene.add(real);
  const twinG = new THREE.Group(); twinG.position.z = 2 * M; twinG.scale.z = -1; scene.add(twinG);
  const R = buildHall(real, false), T = buildHall(twinG, true);
  // mirror frame + glass
  const fr = std('#a8823a', { metalness: 0.85, roughness: 0.3, emissive: '#000000' });
  const frame = new THREE.Group(); frame.position.set(0, 0, M); real.add(frame);
  mesh(rbox(2.6, 0.22, 0.25, 0.08), fr, 0, 4.2, 0.05, frame); mesh(rbox(2.6, 0.22, 0.25, 0.08), fr, 0, 0.42, 0.05, frame);
  for (const sx of [-1, 1]) mesh(rbox(0.22, 4.0, 0.25, 0.08), fr, 1.2 * sx, 2.3, 0.05, frame);
  const orn = mesh(new THREE.TorusGeometry(0.3, 0.07, 10, 24), fr, 0, 4.5, 0.05, frame);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 3.6), new THREE.MeshPhysicalMaterial({ color: '#c8d8e0', transparent: true, opacity: 0.1, roughness: 0.05, metalness: 0.2 }));
  glass.position.set(0, 2.3, M + 0.01); real.add(glass);
  const fog = makeFogText();
  const fogPlane = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 3.6), new THREE.MeshBasicMaterial({ map: fog, transparent: true, depthWrite: false }));
  fogPlane.position.set(0, 2.3, M + 0.02); real.add(fogPlane);
  // characters
  const pat = makeAvatar(PATRYK); real.add(pat);
  const twin = makeAvatar(PATRYK); twinG.add(twin);
  // flashlights
  const mkFlash = (av, shadow) => {
    const arm = av.userData.arms[1];
    const torch = mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.6, 12), std('#222', { metalness: 0.6 }), 0, -1.62, 0.2, arm); torch.castShadow = false;
    const lens = mesh(new THREE.CircleGeometry(0.11, 16), std('#fff', { emissive: '#fff4d0', emissiveIntensity: 2.5 }), 0, -1.93, 0.2, arm); lens.rotation.x = Math.PI / 2; lens.castShadow = false;
    const sp = new THREE.SpotLight('#ffeacc', 0, 30, 0.45, 0.5, 1.2); sp.position.set(0, -1.98, 0.2); arm.add(sp);
    const tgt = new THREE.Object3D(); tgt.position.set(0, -8, 0.2); arm.add(tgt); sp.target = tgt;
    if (shadow) { sp.castShadow = true; sp.shadow.mapSize.set(1024, 1024); sp.shadow.bias = -0.0005; }
    return { torch, lens, sp };
  };
  const flash = mkFlash(pat, true), tflash = mkFlash(twin, false);
  // the thing behind (tall shadow), only ever half-seen
  const thing = new THREE.Group(); real.add(thing);
  const shM = new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.0, depthWrite: false });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.75, 4.2, 6, 16), shM); body.position.y = 3.0; thing.add(body);
  const hd = new THREE.Mesh(new THREE.SphereGeometry(0.6, 16, 12), shM); hd.position.y = 5.7; thing.add(hd);
  thing.position.set(0, 0, 7.5); thing.scale.set(1, 0.82, 0.5);
  // lights
  const mirrorGlow = new THREE.PointLight('#9fd8ff', 0, 9, 1.6); mirrorGlow.position.set(0, 2.4, M - 1.2); scene.add(mirrorGlow);
  const mirrorSpill = new THREE.PointLight('#9fd8ff', 0, 10, 1.3); mirrorSpill.position.set(0, 3.6, M + 0.3); scene.add(mirrorSpill);
  const hallWarm = [], hallWarmT = [];
  for (const z of [5.5, 0.5]) { const l = new THREE.PointLight('#ffb36b', 0, 9, 1.5); l.position.set(0, 3.6, z); real.add(l); hallWarm.push(l); const lt = l.clone(); twinG.add(lt); hallWarmT.push(lt); }
  const sun = new THREE.SpotLight('#ffd9a8', 0, 25, 0.7, 0.6, 1); sun.position.set(-6, 4.5, 2.5); sun.target.position.set(1, 0, 1); real.add(sun, sun.target); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  const sunT = new THREE.SpotLight('#ffd9a8', 0, 25, 0.7, 0.6, 1); sunT.position.copy(sun.position); sunT.target.position.copy(sun.target.position); twinG.add(sunT, sunT.target);
  const moon = new THREE.SpotLight('#7f9cff', 0, 30, 0.6, 0.8, 1.2); moon.position.set(-5, 5, 2.5); moon.target.position.set(1.5, 0, 3.5); real.add(moon, moon.target);
  return { moon, real, twinG, R, T, frame: fr, glass, fog, pat, twin, flash, tflash, thing, shM, mirrorGlow, mirrorSpill, hallWarm, hallWarmT, sun, sunT, orn };
}

// ---------------- KITCHEN ----------------
export function makeKitchen(scene) {
  const g = new THREE.Group(); g.position.set(-120, 0, 0); scene.add(g);
  const fl = mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (c, w, h) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { c.fillStyle = (i + j) % 2 ? '#d9cfbf' : '#7a3a34'; c.fillRect(i * 32, j * 32, 32, 32); } }, [3, 3]), roughness: 0.4 }), 0, 0, 0, g); fl.rotation.x = -Math.PI / 2;
  const wm = std('#e9d9b4', { roughness: 0.9 });
  const bw = mesh(new THREE.PlaneGeometry(14, 6), wm, 0, 3, -4, g);
  const lw = mesh(new THREE.PlaneGeometry(14, 6), wm, -5, 3, 0, g); lw.rotation.y = Math.PI / 2;
  // counters + cabinets
  for (let i = 0; i < 5; i++) {
    mesh(rbox(1.3, 1.8, 1.2, 0.05), std('#4f7d6a'), -3 + i * 1.35, 0.9, -3.3, g);
    mesh(rbox(1.36, 0.12, 1.3, 0.03), std('#efe9df', { roughness: 0.3 }), -3 + i * 1.35, 1.86, -3.3, g);
    mesh(rbox(1.2, 1.1, 0.7, 0.05), std('#4f7d6a'), -3 + i * 1.35, 4.2, -3.6, g);
    mesh(rbox(0.3, 0.06, 0.06, 0.02), std('#caa44a', { metalness: 0.9 }), -3 + i * 1.35, 1.4, -2.68, g);
  }
  const fridge = mesh(rbox(1.5, 3.8, 1.3, 0.12), std('#d7dde2', { roughness: 0.25, metalness: 0.3 }), 4.2, 1.9, -3.2, g);
  mesh(rbox(0.08, 1.2, 0.1, 0.03), std('#888', { metalness: 0.9 }), 3.7, 2.6, -2.5, g);
  const kwin = mesh(rbox(2.2, 1.6, 0.1, 0.04), std('#ffb070', { emissive: '#ff8a40', emissiveIntensity: 1.4 }), -0.5, 3.2, -3.95, g);
  const pend = mesh(new THREE.ConeGeometry(0.6, 0.5, 20, 1, true), std('#2f2f2f', { side: THREE.DoubleSide }), 0.5, 4.6, -1, g);
  const bulb = mesh(new THREE.SphereGeometry(0.18, 12, 8), std('#fff', { emissive: '#ffcf8a', emissiveIntensity: 5 }), 0.5, 4.35, -1, g);
  const pl = new THREE.PointLight('#ffc27a', 9, 14, 1.4); pl.position.set(0.5, 4.1, -1); g.add(pl);
  const fill = new THREE.PointLight('#ff9a5a', 4, 12, 1.6); fill.position.set(-0.5, 3, -2.5); g.add(fill);
  // table + pot
  mesh(rbox(2.4, 0.15, 1.4, 0.05), std('#7a4a2a'), 0.8, 1.6, 0.8, g);
  for (const [x, z] of [[-0.3, 0.3], [1.9, 0.3], [-0.3, 1.3], [1.9, 1.3]]) mesh(rbox(0.12, 1.6, 0.12, 0.03), std('#5a3218'), x, 0.8, z, g);
  mesh(new THREE.CylinderGeometry(0.4, 0.35, 0.5, 20), std('#b03a2a', { roughness: 0.3 }), 0.2, 2.15, -3.2, g);
  const steam = [];
  for (let i = 0; i < 4; i++) { const s = mesh(new THREE.SphereGeometry(0.15, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.25, depthWrite: false }), 0.2, 2.5, -3.2, g); steam.push(s); }
  const mom = makeAvatar(MOM); mom.position.set(0.2, 0, -1.8); g.add(mom);
  return { g, mom, pl, fill, steam, bulb, fridge };
}

// ---------------- STREET ----------------
const HOUSE_COLS = ['#c96f4a', '#6a8fb0', '#d9b45a', '#8aa86a', '#b06a8a', '#7a6ab0', '#d08a5a'];
export function makeStreet(scene) {
  const g = new THREE.Group(); g.position.set(120, 0, 0); scene.add(g);
  const road = mesh(new THREE.PlaneGeometry(10, 260), std('#2c2c31', { roughness: 0.55, metalness: 0.1 }), 0, 0, -60, g); road.rotation.x = -Math.PI / 2;
  for (let z = 60; z > -180; z -= 6) mesh(rbox(0.25, 0.02, 2.4, 0.01), std('#e8d77a', { emissive: '#2a2408' }), 0, 0.02, z, g);
  for (const sx of [-1, 1]) { const sw = mesh(rbox(4, 0.3, 260, 0.05), std('#7d7a76'), 7 * sx, 0.15, -60, g); }
  const grass = mesh(new THREE.PlaneGeometry(400, 400), std('#2f4a2c'), 0, -0.02, -60, g); grass.rotation.x = -Math.PI / 2;
  const windows = [];
  for (let i = 0; i < 26; i++) for (const sx of [-1, 1]) {
    const z = 40 - i * 8.5, x = (13 + rnd() * 2) * sx;
    if (sx < 0 && Math.abs(z - 6) < 8) continue;
    const h = 5 + rnd() * 4, w = 6, d = 6;
    const col = HOUSE_COLS[(i * 3 + (sx > 0 ? 1 : 0)) % HOUSE_COLS.length];
    const hs = new THREE.Group(); hs.position.set(x, 0, z); g.add(hs);
    mesh(rbox(w, h, d, 0.12), std(col, { roughness: 0.8 }), 0, h / 2, 0, hs);
    const roof = mesh(new THREE.ConeGeometry(w * 0.78, 2.6, 4), std('#5a2e2a', { roughness: 0.7 }), 0, h + 1.3, 0, hs); roof.rotation.y = Math.PI / 4;
    for (let fy = 0; fy < Math.floor(h / 2.6); fy++) for (const wz of [-1.4, 1.4]) {
      const m = std('#ffcf8a', { emissive: '#ffa64a', emissiveIntensity: 1.6 + rnd() });
      const wi = mesh(rbox(0.12, 1.2, 1.0, 0.03), m, -sx * (w / 2 + 0.02), 1.8 + fy * 2.6, wz, hs);
      windows.push({ m, z, base: m.emissiveIntensity });
    }
    mesh(rbox(0.1, 2.4, 1.3, 0.03), std('#3a2418'), -sx * (w / 2 + 0.03), 1.2, 0, hs);
  }
  // lamps
  const lamps = [];
  for (let i = 0; i < 14; i++) for (const sx of [-1, 1]) {
    const z = 36 - i * 16 - (sx > 0 ? 8 : 0);
    const pole = mesh(new THREE.CylinderGeometry(0.1, 0.14, 6, 10), std('#1e2124', { metalness: 0.6 }), 8.6 * sx, 3, z, g);
    const m = std('#fff', { emissive: '#ffc070', emissiveIntensity: 5 });
    const bulb = mesh(new THREE.SphereGeometry(0.35, 14, 10), m, 8.0 * sx, 6.1, z, g);
    lamps.push({ m, z, x: 8 * sx });
  }
  const lampLights = [];
  for (const [x, z] of [[-8, 6], [8, -2], [-8, -26], [8, 22]]) { const l = new THREE.PointLight('#ffb86b', 40, 18, 1.5); l.position.set(x, 6, z); g.add(l); lampLights.push(l); }
  // shop with big window (reflection display)
  const shop = new THREE.Group(); shop.position.set(-10.5, 0, 6); g.add(shop);
  const fac = std('#3d3a4a');
  mesh(rbox(0.6, 1.7, 10, 0.08), fac, -0.2, 5.15, 0, shop); mesh(rbox(0.6, 0.5, 10, 0.08), fac, -0.2, 0.25, 0, shop);
  for (const sz of [-1, 1]) mesh(rbox(0.6, 6, 1.5, 0.08), fac, -0.2, 3, 4.25 * sz, shop);
  const inner = std('#1a1820', { roughness: 0.9 });
  mesh(rbox(0.3, 6, 10, 0.05), inner, -7, 3, 0, shop);
  for (const sz of [-1, 1]) mesh(rbox(7, 6, 0.3, 0.05), inner, -3.6, 3, 5 * sz, shop);
  mesh(rbox(7, 0.3, 10, 0.05), inner, -3.6, 6, 0, shop);
  const sfl = mesh(new THREE.PlaneGeometry(7, 10), std('#2a2630'), -3.6, 0.32, 0, shop); sfl.rotation.x = -Math.PI / 2;
  const shopLight = new THREE.PointLight('#7ab0ff', 6, 9, 1.5); shopLight.position.set(-3, 4.5, 0); shop.add(shopLight);
  const sign = mesh(rbox(0.2, 1, 5, 0.05), std('#ff6a8a', { emissive: '#ff3a6a', emissiveIntensity: 1.2 }), 0.1, 5.4, 0, shop);
  const shopGlass = mesh(new THREE.PlaneGeometry(7, 3.8), new THREE.MeshPhysicalMaterial({ color: '#203040', transparent: true, opacity: 0.55, roughness: 0.05, metalness: 0.6 }), 0.05, 2.4, 0, shop);
  shopGlass.rotation.y = Math.PI / 2;
  mesh(rbox(0.25, 0.2, 7.4, 0.04), std('#222'), 0.1, 0.45, 0, shop); mesh(rbox(0.25, 0.2, 7.4, 0.04), std('#222'), 0.1, 4.35, 0, shop);
  // puddles (glossy)
  const puddles = [];
  for (const [x, z, s] of [[-5.5, 4, 1.4], [3, -4, 1.8], [-2, -16, 2.2], [-7, 14, 1.1]]) {
    const p = mesh(new THREE.CircleGeometry(s, 32), new THREE.MeshPhysicalMaterial({ color: '#0d1520', roughness: 0.02, metalness: 0.9, clearcoat: 1, envMapIntensity: 1.5 }), x, 0.32, z, g);
    p.rotation.x = -Math.PI / 2; p.scale.y = 0.6; puddles.push(p);
  }
  // townsfolk
  const folk = [];
  const looks = [{ hairStyle: 'cap', hat: '#2c5d9e', jacket: '#8a6ab0', hair: '#222' }, { hairStyle: 'bun', hair: '#d9c06a', jacket: '#4a9a6a', lashes: true }, { hairStyle: 'short', hair: '#3a2416', jacket: '#d98a3a', skin: '#a86a44' }, { hairStyle: 'cap', hat: '#c23a3a', jacket: '#3a6ab0', hair: '#111', skin: '#7a4a2a' }];
  for (let i = 0; i < 4; i++) { const f = makeAvatar(looks[i]); g.add(f); folk.push(f); }
  const folkTwin = makeAvatar(looks[0]); g.add(folkTwin);
  // bus
  const bus = new THREE.Group(); g.add(bus);
  const yb = std('#e8b42a', { roughness: 0.4 });
  mesh(rbox(3.2, 1.6, 11, 0.2), yb, 0, 1.3, 0, bus);            // lower body
  mesh(rbox(3.2, 0.5, 11, 0.2), yb, 0, 3.7, 0, bus);            // roof band
  for (const sz of [-1, 1]) mesh(rbox(3.2, 3.4, 0.3, 0.15), yb, 0, 2.2, 5.35 * sz, bus); // ends
  for (let i = 0; i <= 5; i++) for (const sx of [-1, 1]) mesh(rbox(0.12, 1.4, 0.2, 0.04), yb, 1.54 * sx, 2.85, -4.75 + i * 1.9, bus); // pillars
  mesh(rbox(3.0, 0.1, 10.6, 0.02), std('#3a3a3a'), 0, 2.1, 0, bus); // floor
  for (let i = 0; i < 5; i++) mesh(rbox(1.0, 0.5, 0.8, 0.1), std('#3a5a9a'), -0.9, 2.4, -3.8 + i * 1.9, bus); // seats
  mesh(rbox(3.25, 0.3, 11.05, 0.1), std('#222'), 0, 0.55, 0, bus);
  const busWinM = new THREE.MeshPhysicalMaterial({ color: '#cfe4ff', transparent: true, opacity: 0.12, roughness: 0.05 });
  for (const sx of [-1, 1]) mesh(new THREE.BoxGeometry(0.02, 1.4, 10.4), busWinM, 1.56 * sx, 2.85, 0, bus);
  for (const [x, z] of [[-1.5, 3.5], [1.5, 3.5], [-1.5, -3.5], [1.5, -3.5]]) { const w = mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.4, 18), std('#111'), x, 0.6, z, bus); w.rotation.z = Math.PI / 2; }
  mesh(new THREE.SphereGeometry(0.22, 12, 8), std('#fff', { emissive: '#fff6d0', emissiveIntensity: 6 }), 1.0, 1.4, -5.55, bus);
  mesh(new THREE.SphereGeometry(0.22, 12, 8), std('#fff', { emissive: '#fff6d0', emissiveIntensity: 6 }), -1.0, 1.4, -5.55, bus);
  const busTwin = makeAvatar(PATRYK); busTwin.scale.setScalar(0.62); busTwin.position.set(-0.9, 1.45, 0); bus.add(busTwin);
  const busLight = new THREE.PointLight('#ffc27a', 8, 6, 1.5); busLight.position.set(0, 3, 0); bus.add(busLight);
  // sky dome, mountains, clouds
  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color('#1a1440') }, mid: { value: new THREE.Color('#a8406a') }, bot: { value: new THREE.Color('#ffa060') }, k: { value: 1 } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform vec3 top,mid,bot; uniform float k; varying vec3 vP; void main(){ float h=vP.y; vec3 c = h>0.12? mix(mid,top,smoothstep(0.12,0.6,h)) : mix(bot,mid,smoothstep(-0.05,0.12,h)); gl_FragColor=vec4(c*k,1.); }'
  }));
  g.add(sky);
  const mtn = std('#2a2244', { roughness: 1 });
  for (let i = 0; i < 9; i++) { const m = mesh(new THREE.ConeGeometry(30 + rnd() * 25, 40 + rnd() * 30, 5), mtn, -120 + i * 30, 15, -230 - rnd() * 30, g); m.castShadow = false; }
  const clouds = new THREE.Group(); g.add(clouds);
  const cm = std('#ffb0a0', { emissive: '#6a3050', roughness: 1 });
  for (let i = 0; i < 9; i++) { const c = new THREE.Group(); c.position.set(-140 + i * 34, 55 + rnd() * 25, -200 - rnd() * 40); for (let k = 0; k < 5; k++) mesh(new THREE.SphereGeometry(7 + rnd() * 6, 12, 8), cm, k * 7 - 14, rnd() * 4, 0, c).castShadow = false; clouds.add(c); }
  const moon = mesh(new THREE.SphereGeometry(8, 24, 16), new THREE.MeshBasicMaterial({ color: '#fff2d8' }), 60, 110, -260, g);
  const pat = makeAvatar(PATRYK); g.add(pat);
  const twin = makeAvatar(PATRYK); g.add(twin);
  const dusk = new THREE.DirectionalLight('#ff9a6a', 1.2); dusk.position.set(-40, 30, -80); dusk.target.position.set(0, 0, 0); g.add(dusk, dusk.target);
  dusk.castShadow = true; dusk.shadow.mapSize.set(1024, 1024); Object.assign(dusk.shadow.camera, { left: -25, right: 25, top: 25, bottom: -25, far: 200 });
  const hemi = new THREE.HemisphereLight('#7a6ab0', '#2a2030', 0.7); g.add(hemi);
  return { g, shopLight, windows, lamps, lampLights, shop, shopGlass, puddles, folk, folkTwin, bus, busTwin, sky, moon, pat, twin, dusk, hemi, sign };
}
