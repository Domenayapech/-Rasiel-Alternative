// Reel 3 shot list: "The Boy Without a Cloud". script line -> camera setups (cuts ~1.5-2.5 s).
import * as THREE from 'three';
import { BED_X } from '../../r2/src/world2.js';
const PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const B = (x, y, z) => V(x + BED_X, y, z);
const K = (x, y, z) => V(x - 120, y, z);
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const sm = (a, b, x) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const FACE = { sun: 'smile', rain: 'sad', storm: 'shout', calm: 'neutral', none: 'neutral' };

// ---------- town helpers ----------
const FP = [[-5, 12, 0.3], [6, 10, -0.4], [2.5, 16.5, 0.2], [-3, -4, 0.2], [-8, 20, 0.6], [8, -6, -0.6]];
function TOWN(c, sky = 'day', o = {}) {
  c.env('town', { sky, flashback: o.fb });
  const s = c.sq;
  s.hands.set(8, 20 + c.t * 0.2);
  s.cups.rotation.y = c.t * (sky === 'storm' ? 9 : 2);
  s.bus.position.set(16, 0, 6); s.bus.rotation.y = PI;
  s.jets.forEach((j, i) => { const a = (i / 8) * PI * 2, ph = (c.t * 1.3 + i * 0.13) % 1; j.position.set(Math.cos(a) * ph * 2.6, 4 + ph * 2 - ph * ph * 4.6, Math.sin(a) * ph * 2.6); });
  s.dog.position.set(4, 0, 14); s.dog.rotation.y = 0.6; s.dogLegs.forEach((l) => (l.rotation.x = 0)); s.tail.rotation.y = Math.sin(c.t * 10) * 0.5;
  s.fries.forEach((f) => (f.visible = true)); s.handFry.visible = false;
  c.pose(s.fryGuy, { rax: -1.0, face: 'smile' }); cloud(c, s.fryGuy, sky === 'storm' ? 'rain' : 'sun', 3);
  s.friend.visible = false;
  return s;
}
const cloud = (c, av, mode, ph = 0) => c.sq.clouds.get(av).set(mode, c.t, ph);
// show townsfolk with feeling-clouds. modes: array of 6 ('sun','rain','storm','calm','none'), walk: indices that walk
function FOLK(c, modes = ['sun', 'rain', 'storm', 'calm', 'sun', 'calm'], walk = [0, 4], o = {}) {
  c.sq.folk.forEach((f, i) => {
    const m = modes[i]; if (!m) { f.visible = false; return; }
    const [x, z, ry] = FP[i]; f.visible = true; f.position.set(x, 0, z); f.rotation.y = ry;
    let p = { face: o.face || FACE[m] };
    if (m === 'rain') p = { ...p, hx: 0.25, laz: -0.1, raz: 0.1 };
    if (m === 'storm') p = { ...p, lax: -0.4, rax: -0.4, laz: -0.5, raz: 0.5, bob: Math.abs(Math.sin(c.t * 8)) * 0.05 };
    if (o.lookUp) p = { ...p, hx: -0.55 };
    if (walk.includes(i)) { const ph = i * 1.7; f.position.z = z + ((c.t * 1.1 + ph) % 8) - 4; f.rotation.y = 0; p = { ...p, ...c.walkPose(c.t + ph, 0.9) }; }
    c.pose(f, p); cloud(c, f, m, i * 1.3);
  });
}
function P(c, x, z, ry, pose, mode = 'none') { const p = c.sq.pat; p.visible = true; p.position.set(x, 0, z); p.rotation.y = ry; c.pose(p, pose); cloud(c, p, mode); return p; }
function FR(c, x, z, ry, pose, mode = 'sun') { const f = c.sq.friend; f.visible = true; f.position.set(x, 0, z); f.rotation.y = ry; c.pose(f, pose); cloud(c, f, mode, 2); return f; }
function WM(c, x, y, z, ry, pose) { const o = c.sq.wm; o.visible = true; o.position.set(x, y, z); o.rotation.y = ry; c.pose(o, { lax: -0.2, ...pose }); cloud(c, o, 'rain', 5); if (y > 10) c.sq.ledgeL.intensity = 22; return o; }
function MOMQ(c, x, z, ry, pose, mode = 'sun') { const m = c.sq.mom; m.visible = true; m.position.set(x, 0, z); m.rotation.y = ry; c.pose(m, { face: 'mom_smile', ...pose }); cloud(c, m, mode, 4); return m; }
const talk = (c, a, b, rate = 13) => (Math.sin(c.t * rate) > 0.2 ? b : a);
const flashAt = (c, tf, k = 1) => { const d = c.t - tf; if (d > 0 && d < 0.45) c.fx.uniforms.uFlash.value = Math.max(c.fx.uniforms.uFlash.value, 0.6 * k * (1 - d / 0.45)); };
// lightning rhythm for storm scenes: returns 0..1
const strike = (t, period = 2.7, ph = 0) => { const u = ((t + ph) % period) / period; return u < 0.04 ? 1 : u < 0.08 ? 0.3 : u < 0.1 ? 0.9 : 0; };
const run = (c, sp = 1.5) => ({ ...c.walkPose(c.t, sp, 0.9), tx: 0.2 });

function KIT(c) { c.env('kitchen'); const m = c.kit.mom; m.visible = true; m.position.set(0.2, 0, -1.8); m.rotation.y = 0.5; c.momCloud.set('sun', c.t); c.kit.steam.forEach((s, i) => { const ph = (c.t * 0.4 + i / 4) % 1; s.position.set(0.2, 2.5 + ph * 1.6, -3.2); s.scale.setScalar(1 + ph * 1.5); s.material.opacity = 0.3 * (1 - ph); }); return m; }
function kidPat(c, pose) { const p = c.kpat; p.visible = true; p.scale.setScalar(0.72); p.position.set(1.5, 0, -0.4); p.rotation.y = -PI / 2 - 0.5; c.pose(p, pose); return p; }
function BED(c) { c.env('bedroom'); const b = c.bed; b.acHands.set(9, 40); b.lampL.intensity = 6; b.lampB.material.emissiveIntensity = 4; return b; }

export const SHOTS = {
  // ---------------- HOOK ----------------
  hook: [
    { f: (c) => { TOWN(c); FOLK(c); c.cam(V(0, 15, 34), V(0, 11, 26), V(0, 3, 8), V(0, 4, 10), c.u, 52, 0.02, c.t); } },
    { f: (c) => { TOWN(c); FOLK(c); c.cam(V(-1.5, 5, 21), V(-2, 5.1, 20.2), V(-5, 4.6, 12), V(-5, 4.8, 12), c.u, 40, 0.01, c.t); } },
  ],
  clouds_happy: [
    { f: (c) => { TOWN(c); FOLK(c, ['sun', 'calm', 'calm', 'calm', 'sun', 'calm'], []); c.sq.folk[0].rotation.y = 0.6; c.cam(V(0.5, 4.4, 19.5), V(-0.2, 4.6, 18.8), V(-5, 4.4, 12), V(-5, 4.7, 12), c.u, 40, 0.01, c.t); } },
    { f: (c) => { TOWN(c); FOLK(c, ['sun', 'calm', 'calm', 'calm', 'sun', 'calm'], [4]); FR(c, 11, 19, -0.5, { face: 'laugh', hz: Math.sin(c.t * 9) * 0.06, bob: Math.abs(Math.sin(c.t * 9)) * 0.05 }, 'sun'); c.cam(V(6, 4.6, 27), V(6.5, 4.8, 26.2), V(11, 4.2, 19), V(11, 4.4, 19), c.u, 40, 0.01, c.t); } },
    { f: (c) => { TOWN(c); FOLK(c, ['sun', 'sun', 'sun', 'sun', 'sun', 'sun'], [0, 4]); c.cam(V(14, 10, 28), V(10, 9, 27), V(0, 4, 10), V(-1, 4, 10), c.u, 48, 0.015, c.t); } },
  ],
  clouds_sad: [
    { f: (c) => { TOWN(c); FOLK(c, ['calm', 'rain', 'calm', 'calm', 'calm', 'calm'], []); c.cam(V(3.5, 4.6, 17), V(3.9, 4.8, 16.3), V(6, 4.2, 10), V(6, 4.5, 10), c.u, 40, 0.008, c.t); } },
    { f: (c) => { TOWN(c); FOLK(c, ['sun', 'rain', 'calm', 'calm', 'sun', 'calm'], [0, 4]); const f = c.sq.folk; f[2].visible = true; f[2].position.set(3.2, 0, 13); f[2].rotation.y = PI - 0.6; c.pose(f[2], { face: 'worried', rax: -0.5 }); cloud(c, f[2], 'calm', 2);
      c.cam(V(1, 3.2, 18), V(1.4, 3.3, 17), V(5.5, 3.8, 10.5), V(5.5, 4.2, 10.5), c.u, 40, 0.01, c.t); } },
  ],
  clouds_angry: [
    { f: (c) => { TOWN(c); FOLK(c, ['calm', 'calm', 'storm', 'calm', 'calm', 'calm'], []); c.sq.folk[2].rotation.y = 0.2; c.cam(V(3.6, 5, 21.8), V(3.3, 5.2, 21), V(2.5, 4.6, 16.5), V(2.5, 5, 16.5), c.u, 36, 0.02, c.t); } },
    { f: (c) => { TOWN(c); FOLK(c, ['sun', 'rain', 'storm', 'calm', 'sun', 'storm'], [0, 4]); c.cam(V(-12, 12, 30), V(-9, 11, 30), V(1, 4, 9), V(1, 4, 9), c.u, 44, 0.015, c.t); } },
  ],
  // ---------------- PATRYK, no cloud ----------------
  intro: [
    { f: (c) => { TOWN(c); FOLK(c, ['sun', 'rain', 'storm', 'calm', 'sun', 'calm'], [4]); const z = 22 - c.u * 3; P(c, -1, z, PI, { ...c.walkPose(c.t, 0.8, 0.5), face: 'neutral' }); c.cam(V(-1, 4.2, z - 6.5), V(-1, 4.4, z - 6), V(-1, 4.3, z), V(-1, 4.6, z), c.u, 40, 0.012, c.t); } },
    { f: (c) => { TOWN(c); FOLK(c, ['sun', 'rain', 'storm', 'calm', 'sun', 'calm'], [0, 4]); const z = 21 - c.u * 2.5; P(c, -1, z, PI, { ...c.walkPose(c.t, 0.8, 0.5), face: 'neutral' }); c.cam(V(-1, 6, z + 7), V(-1, 6.5, z + 6), V(-1, 4.5, z - 4), V(-1, 4.5, z - 4), c.u, 46, 0.012, c.t); } },
  ],
  intro_close: [
    { f: (c) => { TOWN(c); FOLK(c, ['sun', 'rain', 'calm', 'calm', 'sun', 'calm'], [0]); P(c, -1, 20, PI - 0.25, { face: 'sad', hx: 0.1 }); c.cam(V(-1.7, 4.2, 15.6), V(-1.6, 4.6, 15.8), V(-1, 3.9, 20), V(-1, 6, 20), c.u, 34, 0.006, c.t); } },
  ],
  kids_tease: [
    { f: (c) => { TOWN(c); FOLK(c, [null, null, null, null, null, null]); FR(c, 3, 14, PI + 0.4, { face: talk(c, 'laugh', 'smile'), rax: -1.45, raz: 0.15, bob: Math.abs(Math.sin(c.t * 9)) * 0.04 }, 'sun');
      const f = c.sq.folk[3]; f.visible = true; f.position.set(5.2, 0, 13.4); f.rotation.y = PI + 0.6; c.pose(f, { face: 'laugh', lax: -0.4, hz: Math.sin(c.t * 9) * 0.08 }); cloud(c, f, 'sun', 1);
      P(c, 1.5, 9.5, 0.3, { face: 'sad', hx: 0.2 });
      c.cam(V(-2.5, 5, 3.5), V(-2.1, 5, 4.2), V(3.6, 3.8, 14), V(3.6, 3.9, 14), c.u, 42, 0.012, c.t); } },
    { f: (c) => { TOWN(c); FOLK(c, [null, null, null, null, null, null]); FR(c, 3, 14, PI + 0.4, { face: talk(c, 'laugh', 'smile'), rax: -1.45, raz: 0.15 }, 'sun');
      const f = c.sq.folk[3]; f.visible = true; f.position.set(5.2, 0, 13.4); f.rotation.y = PI + 0.6; c.pose(f, { face: 'laugh', lax: -0.4 }); cloud(c, f, 'sun', 1);
      P(c, 1.5, 9.5, 0.3, { face: 'sad', hx: 0.2 });
      c.cam(V(-2, 4.4, 17), V(-1.7, 4.4, 16.4), V(1.5, 3.8, 9.5), V(1.5, 3.9, 9.5), c.u, 38, 0.01, c.t); } },
  ],
  kids_tease2: [
    { f: (c) => { TOWN(c, 'day'); FOLK(c, [null, null, null, null, null, null]); FR(c, 3, 14 + c.u * 3, 0, { ...c.walkPose(c.t, 0.8, 0.5), face: 'smile' }, 'sun'); P(c, 1.5, 9.5, 0.3, { face: 'sad', hx: 0.3 }); c.cam(V(2.4, 4.0, 13.0), V(2.3, 4.0, 12.6), V(1.5, 3.9, 9.5), V(1.5, 3.8, 9.5), c.u, 32, 0.006, c.t); } },
  ],
  // ---------------- MOM ----------------
  mom_kitchen: [
    { f: (c) => { const m = KIT(c); c.pose(m, { face: 'mom_smile', rax: -0.3 }); kidPat(c, { face: 'sad' }); c.cam(K(4.5, 3, 4), K(4, 3.2, 3.4), K(0.8, 2.6, -1.2), K(0.8, 2.8, -1.2), c.u, 44, 0.01, c.t); } },
    { f: (c) => { const m = KIT(c); c.pose(m, { face: 'mom_smile' }); kidPat(c, { face: 'neutral', hx: -0.2 }); c.cam(K(-1.5, 3.4, 2.8), K(-1.2, 3.5, 2.4), K(0.6, 3.6, -1.5), K(0.6, 4.2, -1.5), c.u, 42, 0.01, c.t); } },
  ],
  mom_talk: [
    { f: (c) => { const m = KIT(c); c.pose(m, { face: talk(c, 'mom_smile', 'mom_laugh'), hz: Math.sin(c.t * 2) * 0.05 }); kidPat(c, { face: 'neutral' }); c.cam(K(1.6, 3.7, 2.2), K(1.5, 3.7, 1.9), K(0.2, 3.9, -1.8), K(0.2, 4.1, -1.8), c.u, 34, 0.006, c.t); } },
    { f: (c) => { const m = KIT(c); c.pose(m, { face: talk(c, 'mom_smile', 'mom_laugh'), laz: -0.3 }); kidPat(c, { face: 'sad', hx: -0.25 }); c.cam(K(-2.8, 3.8, 3.4), K(-2.4, 3.7, 3.0), K(1.0, 3.0, -1.0), K(1.0, 3.1, -1.0), c.u, 40, 0.008, c.t); } },
  ],
  // ---------------- MEMORIES (flashback look) ----------------
  memory_dog: [
    { f: (c) => { TOWN(c, 'day', { fb: 1 }); FOLK(c, [null, null, null, null, null, null]); const d = c.sq.dog; d.position.set(2, 0, 14 + c.u * 12); d.rotation.y = 0; c.sq.dogLegs.forEach((l, i) => (l.rotation.x = Math.sin(c.t * 14 + i * PI) * 0.6));
      P(c, -0.5, 11, 0.15, { face: 'sad', rax: -1.3, raz: 0.1 }); c.cam(V(-5, 5, 4), V(-4.6, 5, 4.6), V(1, 2.6, 16), V(2, 2.4, 22), c.u, 46, 0.01, c.t); } },
    { f: (c) => { TOWN(c, 'day', { fb: 1 }); FOLK(c, [null, null, null, null, null, null]); P(c, -0.5, 11, 0.2, { face: 'sad', hx: 0.1, rax: -0.8 }); c.cam(V(0.6, 4.1, 15.4), V(0.4, 4.4, 15.0), V(-0.5, 3.9, 11), V(-0.5, 5.4, 11), c.u, 34, 0.006, c.t); } },
  ],
  memory_race: [
    { f: (c) => { TOWN(c, 'day', { fb: 1 }); FOLK(c, ['sun', 'sun', 'sun', 'sun', 'sun', 'sun'], [], { face: 'laugh' }); c.sq.folk.forEach((f) => c.pose(f, { face: 'laugh', lax: -2.6, rax: -2.6, bob: Math.abs(Math.sin(c.t * 9 + f.position.x)) * 0.15 }));
      const x = -12 + c.u * 10; P(c, x, 8, PI / 2, { ...run(c, 1.6), face: 'neutral' }); c.cam(V(x + 7, 3.5, 6.5), V(x + 6, 3.5, 6.5), V(x, 3, 8), V(x, 3, 8), c.u, 44, 0.02, c.t); } },
    { f: (c) => { TOWN(c, 'day', { fb: 1 }); FOLK(c, ['sun', 'sun', 'sun', 'sun', 'sun', 'sun'], [], { face: 'laugh' }); c.sq.folk.forEach((f) => c.pose(f, { face: 'laugh', lax: -2.6, rax: -2.6, bob: Math.abs(Math.sin(c.t * 9 + f.position.x)) * 0.15 }));
      P(c, 0, 9, 0, { face: 'neutral', hx: 0.05 }); c.cam(V(0, 4, 13.6), V(0, 4.2, 13.2), V(0, 4.2, 9), V(0, 5.2, 9), c.u, 34, 0.008, c.t); } },
  ],
  hold_in: [
    { f: (c) => { const b = BED(c); const p = b.pat; p.visible = true; p.position.set(-1.0, 0, 0.5); p.rotation.y = PI / 2 - 0.4; c.pose(p, { face: 'sad', hx: 0.3, lax: -1.2, rax: -1.2, laz: 0.5, raz: -0.5, llx: -1.4, rlx: -1.4 }); c.cam(B(1.8, 3.6, 4.2), B(1.3, 3.4, 3.6), B(-1.4, 3, 0.4), B(-1.5, 3.2, 0.4), c.u, 40, 0.006, c.t); } },
    { f: (c) => { const b = BED(c); const p = b.pat; p.visible = true; p.position.set(-1.0, 0, 0.5); p.rotation.y = PI / 2 - 0.4; c.pose(p, { face: 'blank', hx: 0.15, lax: -1.2, rax: -1.2, laz: 0.5, raz: -0.5, llx: -1.4, rlx: -1.4 }); c.cam(B(0.9, 3.6, 3.2), B(0.6, 3.5, 2.8), B(-1.2, 3.2, 0.5), B(-1.2, 3.3, 0.5), c.u, 34, 0.004, c.t); } },
  ],
  // ---------------- THE STORM ----------------
  storm_appears: [
    { f: (c) => { const s = TOWN(c, 'grey'); FOLK(c, ['calm', 'calm', 'calm', 'calm', 'calm', 'calm'], [], { lookUp: 1 }); s.storm.set({ grow: 0.25, dark: 0.3, t: c.t }); c.cam(V(0, 3, 30), V(0, 3.5, 28), V(0, 25, -10), V(0, 32, -10), c.u, 50, 0.01, c.t); } },
    { f: (c) => { const s = TOWN(c, 'grey'); FOLK(c, ['calm', 'calm', 'calm', 'calm', 'calm', 'calm'], [], { lookUp: 1 }); s.storm.set({ grow: 0.3, dark: 0.3, t: c.t }); c.cam(V(-4.2, 3.3, 15.5), V(-4.4, 3.2, 15.0), V(-5, 4.8, 12), V(-5, 5.4, 12), c.u, 38, 0.006, c.t); } },
  ],
  storm_big: [
    { f: (c) => { const s = TOWN(c, 'grey'); FOLK(c, [null, null, null, null, null, null]); s.storm.set({ grow: 0.75, dark: 0.5, t: c.t }); c.cam(V(4, 1.5, 0), V(3, 1.8, -2), V(0, 30, -22), V(0, 48, -18), c.u, 58, 0.008, c.t); } },
    { f: (c) => { const s = TOWN(c, 'grey'); FOLK(c, ['calm', 'calm', null, 'calm', null, 'calm'], [], { lookUp: 1, face: 'scared' }); s.storm.set({ grow: 0.8, dark: 0.55, t: c.t }); c.cam(V(0, 30, 60), V(0, 26, 52), V(0, 30, -10), V(0, 32, -10), c.u, 54, 0.01, c.t); } },
  ],
  storm_grows: [
    { f: (c) => { const s = TOWN(c, c.u < 0.5 ? 'grey' : 'storm'); FOLK(c, [null, null, null, null, null, null]); s.storm.set({ grow: 0.8 + c.u * 0.2, dark: 0.5 + c.u * 0.45, flash: strike(c.t, 2.2), t: c.t }); c.cam(V(0, 40, 90), V(0, 38, 80), V(0, 30, -10), V(0, 34, -10), c.u, 56, 0.01, c.t); } },
    { f: (c) => { const s = TOWN(c, 'storm'); FOLK(c, [null, null, null, null, null, null]); s.storm.set({ grow: 1, dark: 0.9, flash: strike(c.t, 1.8, 0.5), t: c.t }); c.cam(V(-8, 3, 34), V(-7, 3.5, 31), V(0, 26, -10), V(0, 30, -10), c.u, 58, 0.015, c.t); } },
  ],
  town_scared: [
    { f: (c) => { const s = TOWN(c, 'storm'); FOLK(c, [null, null, null, null, null, null]); const fl = strike(c.t, 1.6); s.storm.set({ grow: 1, dark: 0.9, flash: fl, t: c.t }); c.cam(V(0, 9, 40), V(0, 8.5, 37), V(0, 4, 8), V(0, 4, 8), c.u, 48, 0.02 + fl * 0.1, c.t); } },
    { f: (c) => { const s = TOWN(c, 'storm'); FOLK(c, ['storm', 'rain', 'storm', 'rain', 'storm', 'rain'], [0, 1, 2, 3, 4, 5], { face: 'scared' }); const fl = strike(c.t, 1.4, 0.3); s.storm.set({ grow: 1, dark: 0.9, flash: fl, t: c.t }); c.cam(V(-6, 5, 30), V(-4, 5, 29), V(0, 4, 10), V(0, 4.5, 10), c.u, 46, 0.012 + fl * 0.1, c.t); } },
  ],
  weatherman: [
    { f: (c) => { const s = TOWN(c, 'storm'); FOLK(c, [null, null, null, null, null, null]); s.storm.set({ grow: 1, dark: 0.85, flash: strike(c.t, 2.4), t: c.t }); WM(c, 0, 31, -17.4, 0, { rax: -2.2, raz: 0.2, hx: -0.5, face: 'worried' }); c.cam(V(6, 29, -4), V(4.5, 31, -7), V(0, 33, -17.4), V(0, 36, -17.4), c.u, 46, 0.01, c.t); } },
    { f: (c) => { const s = TOWN(c, 'storm'); FOLK(c, [null, null, null, null, null, null]); s.storm.set({ grow: 1, dark: 0.85, flash: strike(c.t, 2.4, 1), t: c.t }); WM(c, 0, 31, -17.4, 0.3, { rax: -2.2, raz: 0.2, hx: -0.5, face: 'worried' }); c.cam(V(-2, 33, -13.5), V(-1.6, 33.4, -13.2), V(0, 35, -17.4), V(0, 40, -18), c.u, 50, 0.008, c.t); } },
  ],
  weather_talk: [
    { f: (c) => { const s = TOWN(c, 'storm'); FOLK(c, [null, null, null, null, null, null]); s.storm.set({ grow: 1, dark: 0.85, flash: strike(c.t, 2.6), t: c.t }); WM(c, 0, 31, -17.4, 0.2, { face: talk(c, 'worried', 'scared'), rax: -0.3 }); c.cam(V(1.6, 34.6, -13.4), V(1.5, 34.7, -13.7), V(0, 34.6, -17.4), V(0, 34.7, -17.4), c.u, 34, 0.006, c.t); } },
    { f: (c) => { const s = TOWN(c, 'storm'); FOLK(c, [null, null, null, null, null, null]); s.storm.set({ grow: 1, dark: 0.85, flash: strike(c.t, 2.6, 1.2), t: c.t }); WM(c, 0, 31, -17.4, 0.2, { face: talk(c, 'worried', 'scared'), rax: -0.3, hx: -0.3 }); c.cam(V(-5, 31.5, -10), V(-4.5, 31.8, -10.5), V(0, 35, -17.4), V(0, 38, -17.4), c.u, 44, 0.008, c.t); } },
    { f: (c) => { const s = TOWN(c, 'storm'); FOLK(c, [null, null, null, null, null, null]); s.storm.set({ grow: 1, dark: 0.9, flash: strike(c.t, 2.6, 0.6), t: c.t }); WM(c, 0, 31, -17.4, 0.2, { face: 'worried', rax: -0.3 }); c.cam(V(0, 60, 40), V(0, 56, 34), V(0, 35, -14), V(0, 34, -14), c.u, 48, 0.01, c.t); } },
  ],
  weather_talk2: [
    { f: (c) => { const s = TOWN(c, 'storm'); FOLK(c, [null, null, null, null, null, null]); const tf = c.word(3) ? c.word(3).s : 0; s.storm.set({ grow: 1, dark: 0.95, flash: Math.max(strike(c.t, 2.6), c.t > tf && c.t < tf + 0.3 ? 1 : 0), t: c.t }); flashAt(c, tf, 0.7); WM(c, 0, 31, -17.4, 0.1, { face: talk(c, 'scared', 'terror'), rax: -0.3 }); c.cam(V(1.3, 34.5, -14.2), V(1.2, 34.6, -14.5), V(0, 34.6, -17.4), V(0, 34.6, -17.4), c.u, 32, 0.008, c.t); } },
    { f: (c) => { const s = TOWN(c, 'storm'); FOLK(c, [null, null, null, null, null, null]); const fl = strike(c.t, 1.5); s.storm.set({ grow: 1, dark: 0.95, flash: fl, t: c.t }); c.cam(V(30, 25, 40), V(26, 22, 36), V(0, 5, 4), V(0, 5, 4), c.u, 50, 0.015 + fl * 0.1, c.t); } },
  ],
  // ---------------- SEARCH ----------------
  search: [
    { f: (c) => { const s = TOWN(c, 'grey'); s.storm.set({ grow: 1, dark: 0.75, t: c.t }); FOLK(c, ['calm', 'rain', 'calm', 'calm', 'calm', 'rain'], [], { lookUp: 1, face: 'worried' }); FR(c, 0, 18, PI - 0.3, { face: 'worried', hx: -0.5 }, 'calm'); c.cam(V(-6, 8, 30), V(-3, 8.5, 29), V(0, 4, 10), V(0, 5, 10), c.u, 48, 0.012, c.t); } },
    { f: (c) => { const s = TOWN(c, 'grey'); s.storm.set({ grow: 1, dark: 0.75, t: c.t }); FOLK(c, [null, null, null, null, null, null]); FR(c, 3, 14, PI / 2, { face: 'worried', rax: -1.3, hx: -0.35 }, 'calm'); const f = c.sq.folk[1]; f.visible = true; f.position.set(5.6, 0, 14); f.rotation.y = -PI / 2; c.pose(f, { face: 'worried', hx: -0.3 }); cloud(c, f, 'rain', 1);
      c.cam(V(4.3, 4.6, 19.5), V(4.3, 4.8, 19), V(4.3, 4.8, 14), V(4.3, 5.2, 14), c.u, 40, 0.008, c.t); } },
  ],
  search2: [
    { f: (c) => { const s = TOWN(c, 'grey'); s.storm.set({ grow: 1, dark: 0.75, t: c.t }); FOLK(c, [null, null, null, null, null, null]); const f = c.sq.folk[3]; f.visible = true; f.position.set(-20.5, 0, 17.5 - c.u * 2); f.rotation.y = -PI / 2; c.pose(f, { ...c.walkPose(c.t, 0.6, 0.4), face: 'worried', hy: 0.6 }); cloud(c, f, 'calm', 0);
      c.cam(V(-14, 4.8, 24), V(-14.5, 4.8, 22.5), V(-21, 4.5, 16), V(-21, 4.5, 14), c.u, 44, 0.01, c.t); } },
    { f: (c) => { const s = TOWN(c, 'grey'); s.storm.set({ grow: 1, dark: 0.75, t: c.t }); FOLK(c, ['calm', 'calm', 'calm', 'calm', 'calm', 'calm'], [0, 1, 2, 3, 4, 5], { face: 'worried' }); c.cam(V(0, 22, 34), V(4, 22, 32), V(0, 0, 6), V(0, 0, 6), c.u, 50, 0.01, c.t); } },
    { f: (c) => { const s = TOWN(c, 'grey'); s.storm.set({ grow: 1, dark: 0.75, t: c.t }); FOLK(c, [null, null, null, null, null, null]); const f = c.sq.folk[5]; f.visible = true; f.position.set(9.5, 0, 3); f.rotation.y = PI / 2 + 0.4; c.pose(f, { face: 'worried', hx: -0.4, rax: -1.2 }); cloud(c, f, 'calm', 2);
      FR(c, 13, 3.8, -PI / 2 - 0.3, { face: 'worried', hx: -0.35 }, 'calm'); c.cam(V(11.2, 4.2, 9.5), V(11.3, 4.3, 9.0), V(11.2, 5, 3.4), V(11.2, 5.4, 3.4), c.u, 40, 0.008, c.t); } },
  ],
  // ---------------- IT FOLLOWS HIM ----------------
  follow: [
    { f: (c) => { const s = TOWN(c, 'storm'); FOLK(c, [null, null, null, null, null, null]); const z = 24 - c.u * 10; P(c, 2, z, PI, { ...c.walkPose(c.t, 0.8, 0.5), face: 'worried' }); s.storm.set({ x: 2, z: z - 4, grow: 0.9, dark: 0.85, flash: strike(c.t, 2.5), t: c.t }); c.cam(V(10, 30, 50), V(10, 30, 46), V(2, 10, z), V(2, 12, z), c.u, 52, 0.01, c.t); } },
    { f: (c) => { const s = TOWN(c, 'storm'); FOLK(c, [null, null, null, null, null, null]); const z = 18 - c.u * 4; P(c, 2, z, PI, { ...c.walkPose(c.t, 0.8, 0.5), face: 'worried', hy: c.u > 0.5 ? 0.5 : 0 }); s.storm.set({ x: 2, z: z - 2, grow: 0.9, dark: 0.85, t: c.t }); c.cam(V(2.5, 4.4, z - 5.5), V(2.5, 4.5, z - 5), V(2, 4, z), V(2, 4.2, z), c.u, 40, 0.012, c.t); } },
    { f: (c) => { const s = TOWN(c, 'storm'); FOLK(c, [null, null, null, null, null, null]); P(c, 2, 12, PI, { face: 'scared', hx: -0.4 }); s.storm.set({ x: 2, z: 10, grow: 0.9, dark: 0.85, flash: strike(c.t, 2.1, 0.7), t: c.t }); c.cam(V(2, 2.2, 6), V(2, 2.4, 6.6), V(2, 4, 12), V(2, 30, 14), c.u, 56, 0.01, c.t); } },
  ],
  follow2: [
    { f: (c) => { const s = TOWN(c, 'storm'); FOLK(c, [null, null, null, null, null, null]); const x = 0 - c.u * 14, z = 14 + c.u * 9; P(c, x, z, -0.99, { ...run(c, 1.7), face: 'terror' }); s.storm.set({ x, z, grow: 0.9, dark: 0.9, flash: strike(c.t, 1.9), t: c.t }); c.cam(V(x + 9, 6, z + 10), V(x + 7, 6, z + 9), V(x, 3, z), V(x, 4, z), c.u, 46, 0.03, c.t); } },
    { f: (c) => { const s = TOWN(c, 'storm'); FOLK(c, [null, null, null, null, null, null]); const x = -14 - c.u * 6, z = 23 + c.u * 2.6; P(c, x, z, -1.2, { ...run(c, 1.7), face: 'terror' }); s.storm.set({ x, z, grow: 0.9, dark: 0.9, flash: strike(c.t, 1.9, 0.9), t: c.t }); c.cam(V(x + 4, 1.0, z + 2), V(x + 3, 1.2, z + 2), V(x, 6, z), V(x - 2, 40, z), c.u, 60, 0.02, c.t); } },
  ],
  // ---------------- REVEAL ----------------
  reveal_look: [
    { f: (c) => { const s = TOWN(c, 'storm'); FOLK(c, [null, null, null, null, null, null]); const p = P(c, 0, 12, 0, { face: 'scared', hx: -0.25 - c.u * 0.45 }); s.storm.set({ x: 0, z: 10, grow: 0.95, dark: 0.9, t: c.t }); c.cam(V(0.4, 4.3, 16.2), V(0.3, 4.2, 15.6), V(0, 3.9, 12), V(0, 4.3, 12), c.u, 32, 0.006, c.t); } },
    { f: (c) => { const s = TOWN(c, 'storm'); FOLK(c, [null, null, null, null, null, null]); P(c, 0, 12, 0, { face: 'terror', hx: -0.7 }); s.storm.set({ x: 0, z: 10, grow: 0.95, dark: 0.9, flash: strike(c.t, 2.2, 1.4), t: c.t }); c.cam(V(0, 4.4, 12.4), V(0, 4.6, 12.2), V(0, 40, 10), V(0, 70, 8), c.u, 64, 0.01, c.t); } },
  ],
  reveal: [
    { f: (c) => { const s = TOWN(c, 'storm'); FOLK(c, [null, null, null, null, null, null]); P(c, 0, 12, 0, { face: 'sad', hx: -0.6 }); s.storm.set({ x: 0, z: 10, grow: 0.95, dark: 0.9, t: c.t }); s.setThread(0, 12, 4.6, 58, 0.35 * sm(0, 0.6, c.u)); c.cam(V(0, 2, 24), V(0, 14, 34), V(0, 4, 12), V(0, 30, 10), c.u, 56, 0.008, c.t); } },
    { f: (c) => { const s = TOWN(c, 'storm'); FOLK(c, [null, null, null, null, null, null]); P(c, 0, 12, 0, { face: 'sad', hx: -0.35 }); s.storm.set({ x: 0, z: 10, grow: 0.95, dark: 0.9, t: c.t }); s.setThread(0, 12, 4.6, 58, 0.35); c.cam(V(0.6, 4.3, 15.4), V(0.5, 4.3, 15.0), V(0, 4.2, 12), V(0, 4.4, 12), c.u, 32, 0.005, c.t); } },
  ],
  reveal2: [
    { f: (c) => { const s = TOWN(c, 'day', { fb: 1 }); FOLK(c, [null, null, null, null, null, null]); const d = c.sq.dog; d.position.set(2, 0, 16 + c.u * 6); d.rotation.y = 0; c.sq.dogLegs.forEach((l, i) => (l.rotation.x = Math.sin(c.t * 14 + i * PI) * 0.6)); P(c, -0.5, 11, 0.15, { face: 'sad' }); s.setThread(-0.5, 11, 4.6, 40, 0.25 + c.u * 0.2); c.cam(V(-4, 4, 6.5), V(-3.5, 6, 6), V(-0.5, 4, 11), V(-0.5, 14, 11), c.u, 46, 0.006, c.t); } },
    { f: (c) => { const s = TOWN(c, 'day', { fb: 1 }); FOLK(c, ['sun', 'sun', 'sun', 'sun', 'sun', 'sun'], [], { face: 'laugh' }); P(c, 0, 9, 0, { face: 'neutral' }); s.setThread(0, 9, 4.6, 40, 0.25 + c.u * 0.2); c.cam(V(0, 4.2, 14), V(0, 7, 15), V(0, 4.2, 9), V(0, 16, 9), c.u, 46, 0.006, c.t); } },
    { f: (c) => { const s = TOWN(c, 'storm'); FOLK(c, [null, null, null, null, null, null]); P(c, 0, 12, 0, { face: 'sad', hx: -0.6 }); s.storm.set({ x: 0, z: 10, grow: 0.95, dark: 0.92, flash: strike(c.t, 2.3), t: c.t }); s.setThread(0, 12, 4.6, 58, 0.45); c.cam(V(14, 6, 32), V(12, 30, 40), V(0, 10, 12), V(0, 45, 10), c.u, 58, 0.01, c.t); } },
  ],
  reveal3: [
    { f: (c) => { const s = TOWN(c, 'storm'); FOLK(c, [null, null, null, null, null, null]); const tf = c.line.words[3].s; P(c, 0, 12, 0, { face: 'shout', hx: -0.25, lax: -0.3, rax: -0.3, laz: -0.3, raz: 0.3 }); s.storm.set({ x: 0, z: 10, grow: 1, dark: 0.95, flash: c.t > tf && c.t < tf + 0.5 ? 1 : 0, t: c.t }); s.setThread(0, 12, 4.6, 58, 0.6); flashAt(c, tf, 1);
      const push = sm(tf - 0.2, tf + 0.3, c.t); c.cam(V(0, 4.2, 18 - push * 2.5), V(0, 4.2, 18 - push * 2.5), V(0, 4.1, 12), V(0, 4.1, 12), 0, 40 - push * 8, 0.01 + (c.t > tf ? 0.06 : 0), c.t); } },
  ],
  weather_help: [
    { f: (c) => { const s = TOWN(c, 'storm'); FOLK(c, [null, null, null, null, null, null]); s.storm.set({ x: 0, z: 10, grow: 1, dark: 0.9, t: c.t }); s.setThread(0, 12, 4.6, 58, 0.3); P(c, 0, 12, 0.6, { face: 'sad' }); WM(c, 2.1, 0, 13.4, -2.2, { face: talk(c, 'neutral', 'shh', 11), rax: -1.4, raz: 0.5 }); c.cam(V(5.5, 4.6, 18), V(5.2, 4.6, 17.5), V(1.4, 4, 12.6), V(1.4, 4.2, 12.6), c.u, 38, 0.006, c.t); } },
    { f: (c) => { const s = TOWN(c, 'storm'); FOLK(c, [null, null, null, null, null, null]); s.storm.set({ x: 0, z: 10, grow: 1, dark: 0.9, t: c.t }); P(c, 0, 12, 0.6, { face: 'sad', hy: 0.4 }); WM(c, 2.1, 0, 13.4, -2.2, { face: talk(c, 'neutral', 'shh', 11), rax: -1.4, raz: 0.5 }); c.cam(V(-1.2, 4.3, 16.2), V(-1.0, 4.3, 15.9), V(2.1, 4.1, 13.4), V(2.1, 4.3, 13.4), c.u, 32, 0.005, c.t); } },
  ],
  // ---------------- THE CRY / RAIN ----------------
  cry: [
    { f: (c) => { const s = TOWN(c, 'storm'); FOLK(c, [null, null, null, null, null, null]); s.storm.set({ x: 0, z: 10, grow: 1, dark: 0.9, t: c.t }); P(c, 0, 12, 0, { face: 'sad', hx: 0.15 }); const a = 0.5 + c.u * 0.8; c.cam(V(Math.sin(a) * 14, 9, 12 + Math.cos(a) * 14), V(Math.sin(a) * 12, 7, 12 + Math.cos(a) * 12), V(0, 3, 12), V(0, 3.5, 12), c.u, 44, 0.008, c.t); } },
    { f: (c) => { const s = TOWN(c, 'storm'); FOLK(c, [null, null, null, null, null, null]); s.storm.set({ x: 0, z: 10, grow: 1, dark: 0.9, t: c.t }); const tf = c.line.words[c.line.words.length - 1].s; const cry = c.t > tf; P(c, 0, 12, 0, { face: cry ? 'sad' : 'worried', hx: cry ? 0.3 : 0.1, lax: cry ? -1.9 : 0, rax: cry ? -1.9 : 0, laz: cry ? 0.6 : -0.06, raz: cry ? -0.6 : 0.06 }); c.cam(V(0.3, 4.2, 15.2), V(0.25, 4.15, 14.9), V(0, 4.0, 12), V(0, 4.0, 12), c.u, 32, 0.004, c.t); } },
  ],
  rain: [
    { f: (c) => { const s = TOWN(c, 'storm'); FOLK(c, [null, null, null, null, null, null]); s.storm.set({ x: 0, z: 10, grow: 1, dark: 0.75, t: c.t }); s.rain.visible = true; s.setRain(c.t, false); P(c, 0, 12, 0, { face: 'sad', hx: 0.3, lax: -1.9, rax: -1.9, laz: 0.6, raz: -0.6 }); c.cam(V(0, 24, 46), V(0, 20, 40), V(0, 4, 8), V(0, 4, 8), c.u, 52, 0.01, c.t); } },
    { f: (c) => { const s = TOWN(c, 'storm'); FOLK(c, [null, null, null, null, null, null]); s.storm.set({ x: 0, z: 10, grow: 1, dark: 0.7, t: c.t }); s.rain.visible = true; s.setRain(c.t, false); P(c, 0, 12, 0, { face: 'sad', hx: 0.3, lax: -1.9, rax: -1.9, laz: 0.6, raz: -0.6 }); c.cam(V(-12, 2.5, 26), V(-11, 2.6, 25), V(-14, 3, 6), V(-14, 3.2, 6), c.u, 44, 0.008, c.t); } },
  ],
  together: [
    { f: (c) => { const s = TOWN(c, 'grey'); s.storm.set({ x: 0, z: 10, grow: 1, dark: 0.55, t: c.t }); s.rain.visible = true; s.setRain(c.t, false); FOLK(c, [null, null, null, null, null, null]); const k = sm(0, 1, c.u); P(c, 0, 12, 0, { face: 'sad', hx: 0.15 });
      [[-22.4, 26, -4, 15], [22, 20, 4, 15.5], [-20, 8, -3.6, 9.5], [18, 4, 3.8, 9.8]].forEach(([x0, z0, x1, z1], i) => { const f = s.folk[i]; f.visible = true; const x = x0 + (x1 - x0) * k, z = z0 + (z1 - z0) * k; f.position.set(x, 0, z); f.rotation.y = Math.atan2(-x, 12 - z); c.pose(f, k < 1 ? { ...c.walkPose(c.t + i, 0.8, 0.5), face: 'sad' } : { face: 'sad' }); cloud(c, f, 'rain', i); });
      c.cam(V(0, 14, 34), V(0, 12, 30), V(0, 3, 12), V(0, 3, 12), c.u, 48, 0.01, c.t); } },
    { f: (c) => { const s = TOWN(c, 'grey'); s.storm.set({ x: 0, z: 10, grow: 1, dark: 0.5, t: c.t }); s.rain.visible = true; s.setRain(c.t, false); FOLK(c, [null, null, null, null, null, null]); P(c, 0, 12, 0.15, { face: 'sad', raz: 0.35 }); MOMQ(c, -1.9, 12.3, 0.2, { laz: -0.4, face: 'mom_smile' }, 'rain'); c.cam(V(-1.0, 4.3, 17.2), V(-0.9, 4.3, 16.8), V(-1.0, 3.9, 12), V(-1.0, 4.0, 12), c.u, 38, 0.005, c.t); } },
    { f: (c) => { const s = TOWN(c, 'grey'); s.storm.set({ x: 0, z: 10, grow: 1, dark: 0.45, t: c.t }); s.rain.visible = true; s.setRain(c.t, false); FOLK(c, [null, null, null, null, null, null]); P(c, 0, 12, 0, { face: 'sad', raz: 0.35, laz: -0.35 }); MOMQ(c, -1.9, 12.3, 0.2, { laz: -0.4 }, 'rain'); FR(c, 2.0, 12.4, -0.2, { face: 'sad', raz: 0.4 }, 'rain');
      [[-4, 14.5], [4, 14.8], [-3.5, 9.5], [3.8, 9.8]].forEach(([x, z], i) => { const f = s.folk[i]; f.visible = true; f.position.set(x, 0, z); f.rotation.y = Math.atan2(-x, 12 - z); c.pose(f, { face: 'sad' }); cloud(c, f, 'rain', i); });
      c.cam(V(0, 5, 22), V(0, 4.6, 20), V(0, 3.4, 12), V(0, 3.6, 12), c.u, 42, 0.006, c.t); } },
  ],
  laugh: [
    { f: (c) => { const s = TOWN(c, c.u < 0.4 ? 'grey' : 'sunset'); s.storm.set({ x: 0, z: 10, grow: 1 - c.u * 0.5, dark: 0.4 - c.u * 0.4, t: c.t }); FOLK(c, [null, null, null, null, null, null]); P(c, 0, 12, 0, { face: 'smile', hx: -0.3 }); MOMQ(c, -1.9, 12.3, 0.2, { laz: -0.4, hx: -0.3 }, 'calm'); FR(c, 2.0, 12.4, -0.2, { face: 'smile', hx: -0.3 }, 'calm'); c.cam(V(0, 3, 19), V(0, 3.4, 18.4), V(0, 5, 12), V(0, 8, 12), c.u, 46, 0.006, c.t); } },
    { f: (c) => { const s = TOWN(c, 'sunset'); s.storm.set({ x: 0, z: 10, grow: 0.5, dark: 0, t: c.t, vis: c.u < 0.6 }); FOLK(c, [null, null, null, null, null, null]); P(c, 0, 12, 0, { face: talk(c, 'laugh', 'smile', 16), hz: Math.sin(c.t * 10) * 0.06, bob: Math.abs(Math.sin(c.t * 10)) * 0.05 }, c.u > 0.5 ? 'sun' : 'none'); c.cam(V(0.4, 4.6, 16.6), V(0.3, 4.8, 16.3), V(0, 4.5, 12), V(0, 5.0, 12), c.u, 38, 0.006, c.t); } },
  ],
  rainbow: [
    { f: (c) => { const s = TOWN(c, 'sunset'); s.rainbow.set(0.75 * sm(0, 0.5, c.u)); FOLK(c, ['sun', 'sun', 'sun', 'sun', 'sun', 'sun'], [], { lookUp: 1, face: 'smile' }); P(c, 0, 12, PI, { face: 'smile', hx: -0.4 }, 'sun'); MOMQ(c, -1.9, 12.3, PI, { hx: -0.4 }, 'sun'); FR(c, 2, 12.4, PI, { hx: -0.4, face: 'laugh' }, 'sun'); c.cam(V(0, 3, 22), V(0, 8, 26), V(0, 4, 12), V(0, 30, -40), c.u, 56, 0.008, c.t); } },
    { f: (c) => { const s = TOWN(c, 'sunset'); s.rainbow.set(0.75); FOLK(c, ['sun', 'sun', 'sun', 'sun', 'sun', 'sun'], [], { lookUp: 1, face: 'laugh' }); P(c, 0, 12, PI, { face: 'smile', hx: -0.4 }, 'sun'); c.cam(V(0, 40, 70), V(0, 34, 60), V(0, 30, -30), V(0, 34, -40), c.u, 60, 0.01, c.t); } },
  ],
  small_cloud: [
    { f: (c) => { const s = TOWN(c, 'sunset'); s.rainbow.set(0.6); FOLK(c, [null, null, null, null, null, null]); P(c, 0, 12, 0, { face: 'smile' }, 'sun'); c.cam(V(0.5, 4.8, 17), V(0.4, 5.3, 16.6), V(0, 4.6, 12), V(0, 5.4, 12), c.u, 38, 0.005, c.t); } },
    { f: (c) => { const s = TOWN(c, 'sunset'); s.rainbow.set(0.6); FOLK(c, ['sun', 'calm', 'sun', 'calm', 'sun', 'calm'], [0, 4]); const z = 12 + c.u * 2; P(c, 0, z, 0, { ...c.walkPose(c.t, 0.8, 0.5), face: 'smile' }, 'sun'); c.cam(V(0, 6, z + 9), V(0, 6.5, z + 9.5), V(0, 4, z), V(0, 4.6, z), c.u, 44, 0.008, c.t); } },
  ],
  cta: [
    { f: (c) => { const s = TOWN(c, 'sunset'); s.rainbow.set(0.6); FOLK(c, [null, null, null, null, null, null]); const turn = sm(0, 0.35, c.u); P(c, 0, 12, PI * (1 - turn), { face: c.u > 0.35 ? talk(c, 'smile', 'laugh', 12) : 'smile', raz: c.u > 0.75 ? 1.5 : 0.06, rax: c.u > 0.75 ? -0.6 : 0 }, 'sun'); c.cam(V(0, 4.4, 17.5), V(0, 4.3, 16.6), V(0, 4.3, 12), V(0, 4.4, 12), c.u, 36, 0.006, c.t); } },
  ],
};

for (const k of ['intro_close', 'kids_tease2', 'reveal3', 'cta']) SHOTS[k].one = true;
