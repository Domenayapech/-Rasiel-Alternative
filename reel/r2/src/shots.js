// Reel 2 shot list: script line -> camera setups (cuts every ~1.5-2.5 s).
import * as THREE from 'three';
import { BED_X, TOW_X } from './world2.js';
const PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const B = (x, y, z) => V(x + BED_X, y, z);    // bedroom local -> world
const T = (x, y, z) => V(x + TOW_X, y, z);    // tower interior local -> world
const K = (x, y, z) => V(x - 120, y, z);      // kitchen local -> world
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const sm = (a, b, x) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const shake = (t, a) => Math.sin(t * 43) * a + Math.sin(t * 71) * a * 0.5;
const EYE = 3.62;

// ---------- the square ----------
// frozen poses of the townsfolk
const FOLK = [
  { p: [-5, 10], ry: 0.4, pose: { lax: 0.6, rax: -0.6, llx: -0.6, rlx: 0.5, face: 'neutral' } },            // mid-step
  { p: [7.5, 10.5], ry: -PI / 2 - 0.3, pose: { raz: 1.2, rax: -0.6, face: 'smile' } },                         // mid-word
  { p: [5.8, 10.5], ry: PI / 2 + 0.3, pose: { lax: -0.3, face: 'neutral' } },                                  // listener
  { p: [-3, -6], ry: 0.2, pose: { hx: -0.45, lax: -0.9, rax: -0.9, laz: -0.3, raz: 0.3, face: 'shout' } },   // mid-sneeze
  { p: [-7, 20], ry: PI - 0.3, pose: { lax: -0.5, rax: 0.5, llx: 0.5, rlx: -0.5, face: 'neutral' } },
  { p: [3, -12], ry: 0.8, pose: { rax: -1.2, face: 'neutral' } },                                               // checking watch
];
function SQ(c, frozen = 1, o = {}) {
  c.env('square', { frozen: frozen ? 1 : 0 });
  const s = c.sq;
  const rt = frozen ? 7.3 : c.t;            // frozen rain = one fixed moment
  s.setRain(rt, !!frozen);
  s.hands.set(frozen ? 12 : 12, frozen ? 0 : (o.min ?? 1));
  s.folk.forEach((f, i) => { const d = FOLK[i]; f.visible = true; f.position.set(d.p[0], 0, d.p[1]); f.rotation.y = d.ry; c.pose(f, d.pose); });
  if (!frozen) { // alive: walkers move
    const f0 = s.folk[0]; f0.position.z = 10 - (c.t % 10) * 1.3; f0.rotation.y = PI; c.pose(f0, c.walkPose(c.t, 0.9));
    const f4 = s.folk[4]; f4.position.z = 20 + (c.t % 8) * -1.2; c.pose(f4, c.walkPose(c.t + 1, 0.9));
  }
  c.pose(s.friend, { face: frozen ? 'laugh' : (Math.sin(c.t * 8) > 0 ? 'laugh' : 'smile'), hz: frozen ? 0.08 : Math.sin(c.t * 9) * 0.06, laz: -0.5, bob: frozen ? 0 : Math.abs(Math.sin(c.t * 9)) * 0.05 });
  c.pose(s.fryGuy, { rax: -1.4, face: 'smile' });
  s.dog.position.set(4, 0, 14); s.dog.rotation.y = 0.6; s.dogLegs.forEach((l, i) => (l.rotation.x = frozen ? [0.5, -0.5, -0.5, 0.5][i] : Math.sin(c.t * 10 + i * PI) * 0.5)); s.tail.rotation.y = frozen ? 0.4 : Math.sin(c.t * 14) * 0.6;
  s.bus.position.set(16, 0, frozen ? 6 : 6 - (o.busT ?? 0) * 6); s.bus.rotation.y = PI;
  s.jets.forEach((j, i) => { const a = (i / 8) * PI * 2, ph = frozen ? 0.55 : (c.t * 1.3 + i * 0.13) % 1; j.position.set(Math.cos(a) * ph * 2.6, 4 + ph * 2 - ph * ph * 4.6, Math.sin(a) * ph * 2.6); });
  s.fries.forEach((f) => (f.visible = true)); s.handFry.visible = !!o.fryTaken;
  s.lampLights.forEach((l) => (l.intensity = 55)); s.porch.intensity = 14; s.bigDrop.visible = false;
  return s;
}
function P(c, x, z, ry, pose) { const p = c.sq.pat; p.visible = true; p.position.set(x, 0, z); p.rotation.y = ry; c.pose(p, pose); return p; }
function O(c, x, z, ry, pose) { const o = c.sq.old; o.visible = true; o.position.set(x, 0, z); o.rotation.y = ry; c.pose(o, { lax: -0.7, ...pose }); return o; }
const head = (p, dy = 0) => { const w = p.getWorldPosition(new THREE.Vector3()); return V(w.x, EYE * p.scale.y + dy, w.z); };
const freezeFlash = (c, tf) => { const d = c.t - tf; if (d > 0 && d < 0.5) { c.fx.uniforms.uFlash.value = 0.55 * (1 - d / 0.5); c.fx.uniforms.uChroma.value = 0.01 * (1 - d / 0.5); } };

// ---------- bedroom / kitchen / tower helpers ----------
function BED(c) { c.env('bedroom'); const b = c.bed; b.acHands.set(12, 0); b.lampL.intensity = 0; b.lampB.material.emissiveIntensity = 0; return b; }
function KIT(c, frozen) { c.env('kitchen', { frozen: frozen ? 1 : 0 }); const m = c.kit.mom; m.visible = true; m.position.set(0.2, 0, -1.8); m.rotation.y = 0.5; c.kit.steam.forEach((s, i) => { const ph = frozen ? 0.4 + i * 0.15 : (c.t * 0.4 + i / 4) % 1; s.position.set(0.2, 2.5 + ph * 1.6, -3.2); s.scale.setScalar(1 + ph * 1.5); s.material.opacity = 0.3 * (1 - ph); }); return m; }
function kidPat(c, pose) { const p = c.kpat; p.visible = true; p.scale.setScalar(0.72); p.position.set(1.5, 0, -0.4); p.rotation.y = -PI / 2 - 0.5; c.pose(p, pose); return p; }
function TOW(c, spin = 0) {
  c.env('tower'); const w = c.tw;
  w.gears.forEach((g) => (g.g.rotation.z = (spin * g.dir) / g.r));
  w.keyG.rotation.y = 0; w.backHands.set(12, 0);
  w.dust.forEach(([d, p0, ph]) => d.position.set(p0.x + Math.sin(c.t * 0.3 + ph) * 0.3, p0.y + Math.sin(c.t * 0.2 + ph) * 0.3, p0.z));
  return w;
}
function TP(c, x, z, ry, pose) { const p = c.tw.pat; p.visible = true; p.position.set(x, 0, z); p.rotation.y = ry; c.pose(p, pose); return p; }
function TO(c, x, z, ry, pose) { const o = c.tw.old; o.visible = true; o.position.set(x, 0, z); o.rotation.y = ry; c.pose(o, { lax: -0.3, ...pose }); return o; }

const run = (c, sp = 1.6) => ({ ...c.walkPose(c.t, sp, 0.9), tx: 0.25, face: 'terror' });

export const SHOTS = {
  // ---------------- HOOK: midnight, the town freezes ----------------
  hook: [
    { w: 0.9, f: (c) => { const tf = c.word(8).s, fr = c.t >= tf; const s = SQ(c, fr ? 1 : 0); s.hands.set(11, fr ? 60 : 59 + sm(tf - 0.6, tf, c.t)); c.cam(V(3, 17, -6), V(2, 19, -10), V(0, 23, -17.4), V(0, 23, -17.4), c.u, 26, 0.01, c.t); freezeFlash(c, tf); } },
    { f: (c) => { const tf = c.word(8).s, fr = c.t >= tf; SQ(c, fr ? 1 : 0); c.cam(V(0, 16, 46), V(0, 10, 32), V(0, 8, -10), V(0, 9, -16), c.u, 50, 0.02, c.t); freezeFlash(c, tf); } },
    { f: (c) => { const tf = c.word(8).s, fr = c.t >= tf; SQ(c, fr ? 1 : 0); c.cam(V(6.5, 5.5, 13), V(5.5, 5.8, 12), V(0, 3.5, 4), V(0, 3.8, 4), c.u, 40, 0.01, c.t); freezeFlash(c, tf); } },
  ],
  tower_midnight: [
    { f: (c) => { const s = SQ(c, 1); s.faceLight.intensity = 40 + Math.sin(c.t * 3) * 10; c.cam(V(2, 21, -4), V(1.5, 21.5, -7), V(0, 23, -17.4), V(0, 23, -17.4), c.u, 34, 0.004, c.t); } },
    { f: (c) => { SQ(c, 1); c.cam(V(7, 1.2, -2), V(6, 1.5, -4), V(0, 26, -22), V(0, 30, -22), c.u, 50, 0.01, c.t); } },
  ],
  frozen_montage: [
    { f: (c) => { SQ(c, 1); c.cam(V(21, 3.2, -8), V(20.5, 3.4, -7), V(16, 1.8, 1), V(16, 1.8, 1), c.u, 42, 0.005, c.t); } },
    { f: (c) => { SQ(c, 1); c.cam(V(1, 4.5, 22), V(0.5, 4.8, 20.5), V(-1, 6, 12), V(-1, 6.5, 12), c.u, 30, 0.004, c.t); } },
    { f: (c) => { SQ(c, 1); c.cam(V(-3.8, 3.2, 14.5), V(-4.4, 3.4, 13.6), V(-5, 2.6, 10), V(-5, 2.8, 10), c.u, 34, 0.006, c.t); } },
    { f: (c) => { SQ(c, 1); c.cam(V(10.5, 4.0, 15), V(10, 4.0, 14.4), V(6.7, 3.4, 10.5), V(6.9, 3.4, 10.5), c.u, 38, 0.006, c.t); } },
    { f: (c) => { SQ(c, 1); c.cam(V(-1.5, 3.4, -2.4), V(-2.0, 3.5, -3.0), V(-3, 3.8, -6), V(-3, 3.9, -6), c.u, 30, 0.006, c.t); } },
  ],
  frozen_wide: [
    { f: (c) => { SQ(c, 1); const a = 0.4 + c.u * 0.5; c.cam(V(Math.sin(a) * 19, 15, 6 + Math.cos(a) * 19), V(Math.sin(a + 0.2) * 19, 14, 6 + Math.cos(a + 0.2) * 19), V(0, 4, 2), V(0, 4, 2), c.u, 48, 0.01, c.t); } },
    { f: (c) => { SQ(c, 1); c.cam(V(0, 40, 18), V(0, 36, 12), V(0, 0, 4), V(0, 0, 2), c.u, 50, 0.01, c.t); } },
  ],
  // ---------------- Patryk ----------------
  intro: [
    { f: (c) => { SQ(c, 1); const z = 4 + c.tl * 1.5; const p = P(c, -1.5, z + 6, 0, { ...c.walkPose(c.t, 0.7, 0.5), face: 'smile' }); p.rotation.y = 0; p.position.z = 14 + c.tl * 1.5; c.cam(V(-1.5, 3.8, 22 + c.tl * 1.5), V(-1.5, 3.8, 21 + c.tl * 1.5), head(p), head(p), c.u, 36, 0.02, c.t); } },
    { f: (c) => { SQ(c, 1); const p = P(c, -1.5, 16 + c.tl * 1.4, 0, { ...c.walkPose(c.t, 0.7, 0.5), face: 'neutral', hy: -0.5 }); c.cam(V(-7, 3.5, 22), V(-6, 3.6, 21), head(p, -0.4), head(p, -0.4), c.u, 34, 0.02, c.t); } },
  ],
  intro_close: [
    { f: (c) => { SQ(c, 1); const p = P(c, -1.5, 18, 0, { face: c.tl > 0.4 ? 'worried' : 'neutral', hy: Math.sin(c.t * 1.5) * 0.2 }); c.cam(V(-1.4, EYE, 21.5), V(-1.45, EYE, 20.6), head(p), head(p), c.u, 26, 0.008, c.t); } },
  ],
  bed_wake: [
    { f: (c) => { const b = BED(c); const p = b.pat; p.visible = true; p.scale.setScalar(0.75); p.position.set(-2.2, 0.3, -2.4); p.rotation.y = 0; c.pose(p, { llx: -1.5, rlx: -1.5, tx: -0.3 + 0.3 * sm(0, 0.8, c.tl), face: c.tl > 0.6 ? 'scared' : 'neutral' }); c.cam(B(1.5, 4.2, 3.5), B(1.2, 4.0, 2.8), B(-2.2, 2.6, -2.4), B(-2.2, 2.8, -2.4), c.u, 40, 0.01, c.t); } },
    { f: (c) => { BED(c); c.cam(B(0.6, 1.95, -1.6), B(0.65, 1.9, -1.9), B(0.75, 1.65, -3.1), B(0.75, 1.65, -3.1), c.u, 30, 0.002, c.t); } },
    { f: (c) => { const b = BED(c); const p = b.pat; p.visible = true; p.scale.setScalar(0.75); p.position.set(1.5, 0, -3.6); p.rotation.y = PI; c.pose(p, { face: 'scared', lax: -0.6 }); c.cam(B(-1.5, 3.4, 3), B(-0.5, 3.3, 2), B(1.5, 3.8, -5), B(1.5, 4.2, -5), c.u, 42, 0.01, c.t); } },
  ],
  mom_frozen: [
    { f: (c) => { const m = KIT(c, 1); c.pose(m, { rax: -1.2, face: 'neutral' }); const p = kidPat(c, { lax: -1.0, face: 'sad', bob: Math.abs(Math.sin(c.t * 6)) * 0.04 }); c.cam(K(4.5, 3.6, 4.5), K(3.8, 3.4, 4.0), K(0.8, 2.4, -1.2), K(0.8, 2.4, -1.2), c.u, 44, 0.01, c.t); } },
    { f: (c) => { KIT(c, 1); c.pose(c.kit.mom, { rax: -1.2, face: 'neutral' }); const p = kidPat(c, { lax: -1.0, face: 'sad', hx: -0.3, bob: Math.abs(Math.sin(c.t * 6)) * 0.04 }); c.cam(K(-0.2, 2.6, 0.6), K(-0.1, 2.6, 0.3), K(1.5, 2.7, -0.4), K(1.5, 2.7, -0.4), c.u, 30, 0.01, c.t); } },
    { f: (c) => { KIT(c, 1); c.pose(c.kit.mom, { rax: -1.2, face: 'neutral' }); kidPat(c, { lax: -1.0, face: 'sad' }); c.cam(K(1.6, 3.7, 0.6), K(1.5, 3.7, 0.3), K(0.2, 3.6, -1.8), K(0.2, 3.6, -1.8), c.u, 28, 0.004, c.t); } },
  ],
  mom_blink: [
    { f: (c) => { const end = c.word(c.line.words.length - 1).s; const alive = c.t > end; const m = KIT(c, !alive); c.pose(m, { rax: -1.2, face: alive ? 'worried' : 'neutral' }); kidPat(c, { lax: -1.0, face: 'scared' }); c.cam(K(1.4, 3.7, 0.9), K(1.3, 3.7, 0.5), K(0.2, 3.6, -1.8), K(0.2, 3.6, -1.8), c.u, 26, 0.004, c.t); } },
  ],
  mom_talk: [
    { f: (c) => { const m = KIT(c, 0); c.pose(m, { face: Math.sin(c.t * 11) > 0 ? 'mom_smile' : 'mom_laugh', rax: -1.0, laz: -0.4, hz: Math.sin(c.t * 2) * 0.05 }); kidPat(c, { face: 'worried' }); c.cam(K(1.6, 3.6, 0.8), K(1.4, 3.6, 0.4), K(0.2, 3.6, -1.8), K(0.2, 3.6, -1.8), c.u, 28, 0.008, c.t); } },
    { f: (c) => { const m = KIT(c, 0); c.pose(m, { face: 'mom_smile', rax: -0.8, laz: -0.4 }); kidPat(c, { face: 'neutral', hx: -0.3 }); c.cam(K(2.4, 3.0, 2.6), K(2.2, 3.0, 2.3), K(0.4, 3.4, -1.6), K(0.4, 3.4, -1.6), c.u, 40, 0.01, c.t); } },
  ],
  mom_hug: [
    { f: (c) => { const m = KIT(c, 0); m.rotation.y = 0.9; c.pose(m, { face: 'mom_smile', lax: -1.2, rax: -1.2, laz: 0.3, raz: -0.3, tx: 0.3 }); const p = kidPat(c, { face: 'smile', lax: -1.0, rax: -1.0 }); p.position.set(1.2, 0, -1.0); c.cam(K(3.8, 3.2, 2.2), K(3.4, 3.0, 1.8), K(0.8, 2.6, -1.2), K(0.8, 2.6, -1.2), c.u, 40, 0.01, c.t); } },
    { f: (c) => { const s = SQ(c, 0); s.setRain(c.t * 1.3, false); s.hands.set(12, 0); const fl = (c.tl % 1.3) < 0.12 ? 1 : 0; c.fx.uniforms.uFlash.value = fl * 0.6; c.fx.uniforms.uDesat.value = 0.5; c.fx.uniforms.uTint.value.setRGB(1.1, 0.95, 0.8); c.cam(V(-4, 6, 8), V(-3, 8, 4), V(0, 23, -17.4), V(0, 24, -17.4), c.u, 40, 0.03, c.t); } },
  ],
  sneak_out: [
    { f: (c) => { SQ(c, 1); const p = P(c, -21.5 + c.tl * 1.4, 26, PI / 2, { ...c.walkPose(c.t, 0.6, 0.4), face: 'smile' }); c.cam(V(-14, 3.6, 30), V(-14.5, 3.7, 29), head(p, -0.3), head(p, -0.3), c.u, 36, 0.01, c.t); } },
    { f: (c) => { SQ(c, 1); const p = P(c, -16 + c.tl * 1.5, 22 - c.tl * 1.2, PI * 0.7, { ...c.walkPose(c.t, 0.7, 0.5), face: 'smile' }); c.cam(V(-22, 6, 30), V(-20, 6.5, 28.5), V(-8, 2, 8), V(-6, 2, 6), c.u, 46, 0.02, c.t); } },
  ],
  fun: [
    { f: (c) => { SQ(c, 1); const p = P(c, 1.5, 18, PI, { rax: -1.6 - 0.2 * sm(0, 0.8, c.tl), raz: 0.2, face: 'smile' }); c.sq.bigDrop.visible = true; c.sq.bigDrop.position.set(1.0, 4.35, 16.3); c.cam(V(-0.5, 4.6, 14.8), V(-0.3, 4.6, 15.2), V(1.6, 4.2, 17), V(1.6, 4.2, 17), c.u, 34, 0.008, c.t); } },
    { f: (c) => { const s = SQ(c, 1); const p = P(c, 9.4, 19.6, PI / 2 + 0.3, { rax: -1.9, raz: 0.3, face: 'smile' }); c.cam(V(12.6, 4.0, 23.2), V(12.3, 4.0, 22.8), V(10.4, 3.8, 19.4), V(10.4, 3.8, 19.4), c.u, 40, 0.008, c.t); } },
    { f: (c) => { SQ(c, 1, { fryTaken: c.tl > 0.6 }); c.sq.fries[0].visible = c.tl <= 0.6; const p = P(c, -13, 8.3, PI, { rax: c.tl > 0.6 ? -1.6 : -1.0, face: c.tl > 0.6 ? 'laugh' : 'smile' }); if (c.tl > 0.6) { c.sq.handFry.visible = false; } c.cam(V(-11.0, 3.8, 3.2), V(-11.3, 3.7, 3.6), V(-12.9, 3.0, 7.6), V(-12.9, 3.2, 7.8), c.u, 40, 0.01, c.t); } },
  ],
  turn: [
    { f: (c) => { SQ(c, 1); const p = P(c, -4, 4 + c.tl * 0.6, 0, { ...c.walkPose(c.t, 0.5 * (1 - sm(0.6, 1.4, c.tl)), 0.4), face: c.tl > 1.2 ? 'worried' : 'smile' }); c.cam(V(-4, 3.6, 10.5), V(-4, 3.7, 9.5), head(p), head(p), c.u, 32, 0.01, c.t); c.sq.lampLights.forEach((l, i) => (l.intensity = 55 * (Math.sin(c.t * 37 + i) > -0.7 ? 1 : 0.2))); } },
  ],
  turn2: [
    { f: (c) => { SQ(c, 1); const p = P(c, -4, 5, 0, { face: 'scared', hy: 0.6 * sm(0, 0.6, c.tl) }); c.cam(V(-4.6, EYE, 8.4), V(-4.5, EYE, 7.8), head(p), head(p), c.u, 26, 0.008, c.t); } },
    { f: (c) => { SQ(c, 1); P(c, -4, 5, PI * 0.8, { face: 'scared' }); const o = O(c, 8, -10 + c.tl * 0.6, -0.4, { ...c.walkPose(c.t, 0.35, 0.3) }); c.cam(V(-4.6, 4.4, 7.2), V(-4.4, 4.4, 6.9), V(8, 3, -10), V(7, 3, -9), c.u, 24, 0.006, c.t); } },
  ],
  stranger_walk: [
    { f: (c) => { SQ(c, 1); const o = O(c, 7 - c.tl * 0.8, -8 + c.tl * 0.8, -0.7, c.walkPose(c.t, 0.35, 0.3)); c.cam(V(-9, 3.4, -1), V(-9, 3.4, -1.5), head(o, -0.6), head(o, -0.6), c.u, 26, 0.006, c.t); } },
    { f: (c) => { SQ(c, 1); const o = O(c, 5 - c.tl * 0.7, -6 + c.tl * 0.7, -0.7, c.walkPose(c.t, 0.35, 0.3)); c.cam(V(1, 0.5, 0), V(1.5, 0.5, -0.5), V(o.position.x, 1.2, o.position.z), V(o.position.x, 1.4, o.position.z), c.u, 40, 0.01, c.t); } },
  ],
  stranger_check: [
    { f: (c) => { SQ(c, 1); const o = O(c, 4.6, -10.6, -PI * 0.7, { tx: 0.35, hx: 0.2, lax: -0.9 }); c.cam(V(1.4, 4.0, -7.6), V(1.6, 4.0, -7.9), V(3.8, 3.2, -11.2), V(3.8, 3.2, -11.2), c.u, 36, 0.006, c.t); } },
    { f: (c) => { SQ(c, 1); const o = O(c, 4.6, -10.6, -PI * 0.7, { tx: 0.35, hx: 0.25, lax: -0.9 }); c.cam(V(3.0, 3.9, -7.9), V(3.1, 3.9, -8.1), V(4.2, 3.6, -10.6), V(4.2, 3.6, -10.6), c.u, 30, 0.006, c.t); } },
  ],
  stranger_turn: [
    { f: (c) => { SQ(c, 1); const o = O(c, 4.6, -10.6, -PI * 0.7 + 1.6 * sm(0.2, 1.2, c.tl), { lax: -1.1 }); c.cam(V(1.5, EYE + 0.3, -4.5), V(2.8, EYE + 0.2, -7.0), head(o, 0.1), head(o, 0.1), c.u, 30, 0.006, c.t); c.fx.uniforms.uVig.value = 1.4; } },
    { w: 0.8, f: (c) => { SQ(c, 1); const p = P(c, -4, 5, PI * 0.8, { face: 'terror', hx: 0.05 }); c.cam(V(-2.5, EYE, 2.6), V(-2.7, EYE, 2.9), head(p), head(p), c.u, 24, 0.01, c.t); c.fx.uniforms.uChroma.value = 0.005; } },
  ],
  old_line: [
    { f: (c) => { SQ(c, 1); const o = O(c, 4.6, -10.6, -PI * 0.7 + 1.6, { lax: -1.2, face: 'blank', hx: 0.1 }); c.cam(V(1.9, 3.0, -9.2), V(2.1, 3.1, -9.4), head(o, 0.2), head(o, 0.25), c.u, 26, 0.004, c.t); c.fx.uniforms.uVig.value = 1.6; c.sq.old.userData.lantern.light.intensity = 12 + Math.sin(c.t * 13) * 3; } },
  ],
  run: [
    { f: (c) => { SQ(c, 1); const p = P(c, 13.4, -2 + c.tl * 5, 0, run(c)); c.cam(V(13.4, 3.8, 6 + c.tl * 5), V(13.3, 3.6, 5 + c.tl * 5), head(p, -0.5), head(p, -0.5), c.u, 44, 0.06, c.t); } },
    { f: (c) => { SQ(c, 1); const p = P(c, 6 - c.tl * 5, 12 + c.tl * 2, -PI * 0.38, run(c)); c.cam(V(0, 1.4, 18.5), V(-0.2, 1.5, 18.5), V(4, 1.4, 14), V(p.position.x, 2.6, p.position.z), c.u, 44, 0.05, c.t); } },
    { f: (c) => { SQ(c, 1); const p = P(c, -2, 22 + c.tl * 5, 0, run(c)); c.cam(V(-2.5, 4.5, 38), V(-2.5, 4.4, 37), head(p, -0.6), head(p, -0.6), c.u, 34, 0.05, c.t); } },
  ],
  run_corner: [
    { f: (c) => { SQ(c, 1); const z = 30 + 4 * sm(0, 0.9, c.tl); const p = P(c, -2, z, 0, c.tl < 0.9 ? run(c) : { face: 'terror', tx: -0.25, lax: -0.6, rax: -0.6 }); c.cam(V(-5, 3.6, 41), V(-4.6, 3.6, 40), head(p, -0.3), head(p, -0.3), c.u, 36, 0.03 + (c.tl > 0.9 ? 0.02 : 0), c.t); } },
    { f: (c) => { SQ(c, 1); P(c, -2, 34, 0, { face: 'terror', tx: -0.25 }); const o = O(c, -2, 39, PI, { lax: -1.2, face: 'blank' }); c.cam(V(-2.6, 3.9, 34.5), V(-2.5, 3.9, 35.2), head(o), head(o, 0.1), c.u, 30, 0.01, c.t); c.fx.uniforms.uVig.value = 1.5; } },
  ],
  tower_hide: [
    { f: (c) => { SQ(c, 1); const p = P(c, 1.5 - c.tl * 0.5, -10 - c.tl * 3.5, PI, run(c)); c.cam(V(4, 2.5, -2), V(3.5, 2.8, -4), head(p, -0.4), V(0, 5, -17.4), c.u, 40, 0.04, c.t); } },
    { f: (c) => { TOW(c, 0); const p = TP(c, 0, 7.5 - c.tl * 0.8, PI, { face: 'scared', tx: -0.2, lax: 0.3, rax: 0.3, hy: Math.sin(c.t * 2) * 0.4 }); c.cam(T(1.2, 3.8, 2.0), T(1.0, 3.8, 2.4), head(p, 0), head(p, 0), c.u, 34, 0.01, c.t); } },
  ],
  tower_inside: [
    { f: (c) => { TOW(c, 0); TO(c, 2.2, -1, -PI / 2, { rax: -1.5, lax: -1.4 }); c.tw.keyG.rotation.y = c.t * 0.7; c.cam(T(0, 18, 8), T(0, 12, 8), T(0, 14, -8), T(0, 5, -1), c.u, 50, 0.01, c.t); } },
    { f: (c) => { TOW(c, 0); c.cam(T(-2.5, 8.5, -2), T(-2.0, 8.6, -2.6), T(-4.5, 7.5, -6), T(-3, 8, -6.5), c.u, 34, 0.006, c.t); } },
    { f: (c) => { TOW(c, 0); const o = TO(c, 2.2, -1, -PI / 2, { rax: -1.5, lax: -1.4, tx: 0.15 }); c.tw.keyG.rotation.y = c.t * 0.7; TP(c, -7.5, 4.5, PI * 0.7, { face: 'scared' }); c.cam(T(-6.6, 4.0, 5.5), T(-6.3, 4.0, 5.0), T(1.5, 4.8, -1), T(1.5, 4.8, -1), c.u, 34, 0.01, c.t); } },
  ],
  old_explain: [
    { f: (c) => { TOW(c, 0); const o = TO(c, 1.5, 1.5, -PI / 4, { face: 'smile', raz: 0.5, rax: -0.4 }); const p = TP(c, -1.5, 4.5, PI * 0.75, { face: 'scared' }); c.cam(T(-3.4, 4.8, 7.8), T(-3.2, 4.8, 7.5), head(o, 0), head(o, 0), c.u, 34, 0.008, c.t); } },
    { f: (c) => { TOW(c, 0); const o = TO(c, 1.5, 1.5, -PI / 4, { face: 'smile', raz: 0.5, rax: -0.4 }); c.cam(T(-0.9, 3.9, 4.1), T(-0.8, 3.9, 3.9), head(o, 0), head(o, 0), c.u, 34, 0.005, c.t); } },
  ],
  pat_ask: [
    { f: (c) => { TOW(c, 0); const p = TP(c, -1.5, 4.5, PI * 0.75, { face: 'worried', hz: 0.15 }); c.cam(T(0.2, EYE, 3.1), T(0.0, EYE, 3.3), head(p), head(p), c.u, 26, 0.005, c.t); } },
  ],
  old_explain2: [
    { f: (c) => { TOW(c, 0); const o = TO(c, 1.5, 1.5, -PI * 0.25, { face: 'sad', raz: 1.6, rax: -0.6 }); c.cam(T(3.5, 6, 6), T(3, 7, 5), T(-2, 8, -6), T(-2, 9, -6), c.u, 44, 0.01, c.t); } },
    { f: (c) => { TOW(c, 0); const o = TO(c, 1.5, 1.5, -PI / 4, { face: 'sad', hx: 0.15 }); c.cam(T(-0.9, 3.9, 4.1), T(-0.8, 3.85, 3.9), head(o, 0), head(o, -0.05), c.u, 34, 0.004, c.t); } },
  ],
  old_explain3: [
    { f: (c) => { TOW(c, 0); const o = TO(c, 1.5, 1.5, -PI / 4, { face: 'neutral', rax: -1.2 * sm(0.3, 1.2, c.tl) }); const p = TP(c, -1.5, 4.5, PI * 0.75, { face: 'worried' }); c.cam(T(-5, 3.5, 2), T(-4.6, 3.6, 2.4), T(0, 3.2, 3), T(0, 3.2, 3), c.u, 38, 0.008, c.t); } },
    { f: (c) => { TOW(c, 0); const o = TO(c, 1.5, 1.5, -PI / 4, { face: 'smile', rax: -1.2 }); c.cam(T(-0.9, 3.9, 4.1), T(-0.8, 3.85, 3.9), head(o, 0), head(o, 0), c.u, 34, 0.004, c.t); } },
  ],
  pat_chosen: [
    { f: (c) => { TOW(c, 0); const p = TP(c, -1.5, 4.5, PI * 0.75, { face: 'laugh', rax: -2.6 * sm(0, 0.5, c.tl), raz: 0.2, bob: Math.abs(Math.sin(c.t * 8)) * 0.06 }); c.cam(T(0.6, EYE - 0.2, 2.2), T(0.4, EYE - 0.1, 2.6), head(p), head(p), c.u, 30, 0.01, c.t); } },
    { f: (c) => { TOW(c, 0); const p = TP(c, 0, 3, PI, { face: 'smile', rax: -2.6, raz: 0.2 }); c.cam(T(0.5, 1.2, 9), T(0.4, 1.0, 8), T(0, 5, 3), T(0, 6, 0), c.u, 44, 0.01, c.t); } },
  ],
  wind_together: [
    { f: (c) => { const w = TOW(c, 0); const o = TO(c, 2.0, -1, -PI / 2, { rax: -1.5, lax: -1.4, face: 'smile' }); const p = TP(c, -2.0, -1, PI / 2, { rax: -1.5, lax: -1.4, face: 'smile', tx: 0.15 }); w.keyG.rotation.y = c.lt * 1.2; c.cam(T(0, 5.5, 8), T(0, 5.2, 7), T(0, 5, -1), T(0, 5, -1), c.u, 40, 0.01, c.t); } },
    { f: (c) => { const w = TOW(c, c.lt * 0.5); TO(c, 2.0, -1, -PI / 2, { rax: -1.5, lax: -1.4 }); TP(c, -2.0, -1, PI / 2, { rax: -1.5, lax: -1.4 }); w.keyG.rotation.y = c.lt * 1.2; c.cam(T(2.5, 7.5, 4.5), T(2.2, 7.2, 4.0), T(0, 5.6, -1), T(0, 5.6, -1), c.u, 34, 0.008, c.t); } },
    { f: (c) => { TOW(c, c.lt * 0.8); c.cam(T(-2.5, 8.5, -1.5), T(-2.2, 8.7, -2), T(-4.5, 7.5, -6), T(-3, 8, -6.5), c.u, 36, 0.006, c.t); } },
  ],
  town_alive: [
    { f: (c) => { SQ(c, 0, { busT: c.tl, min: 1 }); c.cam(V(22, 3.5, -10), V(21.5, 3.6, -9), V(16, 2, 2), V(16, 2, -2), c.u, 44, 0.02, c.t); } },
    { f: (c) => { SQ(c, 0); c.cam(V(10.2, EYE, 22.4), V(10.4, EYE, 22.0), V(11, 3.7, 19), V(11, 3.7, 19), c.u, 30, 0.01, c.t); } },
    { f: (c) => { SQ(c, 0, { min: 1 }); c.cam(V(0, 14, 40), V(0, 15, 34), V(0, 10, -10), V(0, 14, -17), c.u, 50, 0.02, c.t); } },
  ],
  walk_home: [
    { f: (c) => { SQ(c, 0); const p = P(c, -8 - c.tl * 1.5, 22 + c.tl * 0.6, -PI / 2 + 0.4, { ...c.walkPose(c.t, 0.7, 0.5), face: 'smile' }); c.cam(V(p.position.x - 5, 3.8, p.position.z + 3), V(p.position.x - 4.6, 3.8, p.position.z + 2.6), head(p, -0.3), head(p, -0.3), c.u, 36, 0.02, c.t); } },
    { f: (c) => { SQ(c, 0); const p = P(c, -14 - c.tl * 1.4, 24.5, -PI / 2, { ...c.walkPose(c.t, 0.7, 0.5), face: 'smile' }); c.cam(V(-6, 6, 38), V(-7, 6.5, 37), V(-16, 3, 25), V(-18, 3, 25), c.u, 44, 0.02, c.t); } },
  ],
  door_feel: [
    { f: (c) => { SQ(c, 0); const p = P(c, -20.8, 26, -PI / 2 + 0.7, { face: c.tl > 0.8 ? 'worried' : 'smile', rax: -0.6, tx: c.tl > 0.8 ? 0.1 : 0 }); c.cam(V(-21.2, EYE + 0.2, 29.6), V(-21.0, EYE + 0.2, 29.2), head(p), head(p), c.u, 30, 0.008, c.t); } },
    { f: (c) => { SQ(c, 0); const p = P(c, -20.8, 26, -PI / 2, { face: 'worried', hy: 0.5 }); c.cam(V(-17.2, 4.4, 27.5), V(-17.6, 4.3, 27.2), V(-21.2, 3.4, 26), V(-21.2, 3.2, 26), c.u, 34, 0.008, c.t); } },
  ],
  reach_back: [
    { f: (c) => { SQ(c, 0); const p = P(c, -20.6, 26, PI / 2, { face: 'scared', rax: 0.9 * sm(0, 1.2, c.tl), raz: 0.3 }); p.userData.key.visible = true; c.cam(V(-17.4, EYE - 0.1, 26.6), V(-17.8, EYE - 0.1, 26.5), head(p), head(p), c.u, 28, 0.01, c.t); } },
    { f: (c) => { SQ(c, 0); const p = P(c, -20.6, 26, PI / 2, { face: 'scared', rax: 0.9, raz: 0.3 }); p.userData.key.visible = true; c.cam(V(-22.2, 3.0, 27.8), V(-22.2, 2.9, 27.4), V(-21.3, 2.4, 26), V(-21.3, 2.4, 26), c.u, 34, 0.01, c.t); } },
  ],
  key_reveal: [
    { f: (c) => { SQ(c, 0); const p = P(c, -20.6, 26, PI / 2, { face: 'terror', hy: -0.6 }); p.userData.key.visible = true; p.userData.keyBow.rotation.z = c.lt * 1.4; c.cam(V(-22.25, 2.5, 26.5), V(-22.25, 2.45, 26.3), V(-21.4, 2.35, 26), V(-21.4, 2.35, 26), c.u, 30, 0.004, c.t); c.fx.uniforms.uChroma.value = 0.004; } },
    { f: (c) => { SQ(c, 0); const p = P(c, -20.6, 26, PI / 2, { face: 'terror', hy: -0.9, rax: 0.6 }); p.userData.key.visible = true; p.userData.keyBow.rotation.z = c.lt * 1.4; c.cam(V(-22.2, 3.8, 29.4), V(-22.2, 3.7, 28.9), V(-21.0, 3.0, 26), V(-21.0, 3.0, 26), c.u, 36, 0.008, c.t); } },
  ],
  twist: [
    { f: (c) => { TOW(c, c.lt * 0.3); const o = TO(c, 0, 2.5, 0, { face: 'smile', lax: -0.3 }); c.cam(T(0.3, 3.7, 6.8), T(0.25, 3.7, 6.2), head(o, 0), head(o, 0), c.u, 30, 0.005, c.t); c.fx.uniforms.uDesat.value = 0.3; c.fx.uniforms.uTint.value.setRGB(1.1, 0.95, 0.75); } },
    { f: (c) => { SQ(c, 0); const p = P(c, -20.6, 26, PI / 2, { face: 'sad', hy: -0.3 }); p.userData.key.visible = true; p.userData.keyBow.rotation.z = c.lt * 1.4; c.cam(V(-22.2, 4.0, 28.6), V(-22.2, 3.9, 28.2), head(p, -0.2), head(p, -0.3), c.u, 34, 0.006, c.t); } },
    { f: (c) => { const s = SQ(c, 1); s.hands.set(12, 0); c.cam(V(2, 21, -4), V(1.5, 21.5, -7), V(0, 23, -17.4), V(0, 23, -17.4), c.u, 32, 0.004, c.t); } },
  ],
  cta: [
    { f: (c) => { SQ(c, 0); const p = P(c, -20.6, 26, PI / 2, { face: c.tl > 0.9 ? 'smile' : 'sad', hy: -1.2 * (1 - sm(0.2, 0.9, c.tl)) }); p.userData.key.visible = true; p.userData.keyBow.rotation.z = c.lt * 1.4; c.cam(V(-16.8, EYE, 26.4), V(-17.3, EYE, 26.3), head(p), head(p), c.u, 30, 0.008, c.t); } },
    { f: (c) => { SQ(c, 0); const p = P(c, -20.6, 26, PI / 2, { face: Math.sin(c.t * 10) > 0 ? 'smile' : 'neutral', raz: 0.4 * Math.sin(c.t * 2), hz: Math.sin(c.t * 2) * 0.05 }); p.userData.key.visible = true; p.userData.keyBow.rotation.z = c.lt * 1.4; c.cam(V(-17.8, EYE + 0.1, 26.2), V(-18.1, EYE + 0.1, 26.15), head(p), head(p), c.u, 26, 0.006, c.t); } },
  ],
};
