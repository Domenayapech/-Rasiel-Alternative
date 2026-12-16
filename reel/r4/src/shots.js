// Reel 4 shot list: "The Boy Who Wanted to Fly". script line -> camera setups (cuts ~1.5-2.5 s).
import * as THREE from 'three';
import { BED_X } from '../../r2/src/world2.js';
import { FOREST_X, SPACE_X } from './world4.js';
const PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const B = (x, y, z) => V(x + BED_X, y, z);
const F = (x, y, z) => V(x + FOREST_X, y, z);
const S = (x, y, z) => V(x + SPACE_X, y, z);
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const sm = (a, b, x) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const talk = (c, a, b, rate = 13) => (Math.sin(c.t * rate) > 0.2 ? b : a);

// ---------- town ----------
const CP = [[-4, 14, 0.2], [4.5, 15, -0.3], [-7, 18, 0.4], [7.5, 18.5, -0.4], [-2, 20, 0.1], [2.5, 21, -0.1]];
function TOWN(c) {
  c.env('town'); const s = c.sq;
  s.hands.set(8, 30 + c.t * 0.2);
  s.jets.forEach((j, i) => { const a = (i / 8) * PI * 2, ph = (c.t * 1.3 + i * 0.13) % 1; j.position.set(Math.cos(a) * ph * 2.6, 4 + ph * 2 - ph * ph * 4.6, Math.sin(a) * ph * 2.6); });
  s.dog.position.set(-6, 0, 22); s.dog.rotation.y = 0.8; s.dogLegs.forEach((l) => (l.rotation.x = 0)); s.tail.rotation.y = Math.sin(c.t * 10) * 0.5;
  s.fries.forEach((f) => (f.visible = true)); s.handFry.visible = false; c.pose(s.fryGuy, { face: 'smile' });
  return s;
}
// crowd watching the tower (facing -z); o.look: 'up' | 'down' | 'away'; o.face
function CROWD(c, o = {}) {
  c.sq.folk.forEach((f, i) => {
    const [x, z, ry] = CP[i]; f.visible = true; f.position.set(x, 0, z); f.rotation.y = PI + ry;
    const hx = o.look === 'up' ? -0.5 : o.look === 'down' ? 0.35 : 0; const hy = o.look === 'away' ? (i % 2 ? 0.7 : -0.7) : 0;
    c.pose(f, { face: o.face || 'smile', hx, hy, ...(o.arms ? { lax: -2.6, rax: -2.6 } : {}), bob: o.arms ? Math.abs(Math.sin(c.t * 8 + i)) * 0.08 : 0 });
  });
}
function P(c, x, z, ry, pose) { const p = c.sq.pat; p.visible = true; p.position.set(x, 0, z); p.rotation.y = ry; c.pose(p, pose); return p; }
function FR(c, x, z, ry, pose) { const f = c.sq.friend; f.visible = true; f.position.set(x, 0, z); f.rotation.y = ry; c.pose(f, pose); return f; }
function MOMQ(c, x, z, ry, pose) { const m = c.mom; m.visible = true; m.position.set(x, 0, z); m.rotation.y = ry; c.pose(m, { face: 'mom_smile', ...pose }); return m; }
// Patryk's lantern path: in hands (0) -> released (rise) -> sway in wind -> fall into the forest
function lanAt(c, x, y, z, glow = 1, rz = 0) { const L = c.myLan; L.g.visible = true; L.g.position.set(x, y, z); L.g.rotation.set(0, 0, rz); L.glow(glow); return L; }
const BIRTH = [0, 12.5];  // Patryk's spot in the square on his birthday (facing the tower)

// ---------- forest ----------
function FOR(c) { c.env('forest'); return c.forest; }
function FP(c, x, z, ry, pose, beam = 26) { const p = c.forest.pat; p.visible = true; p.position.set(x, 0, z); p.rotation.y = ry; c.pose(p, pose); c.forest.beam.intensity = beam; return p; }
function KEEP(c, x, z, ry, pose) { const k = c.forest.keeper; k.visible = true; k.position.set(x, 0, z); k.rotation.y = ry; c.pose(k, { lax: -0.5, ...pose }); return k; }
function BAL(c, x, y, z, lit = 1, ry = 0, core = 1) { const b = c.balloon; b.g.visible = true; b.setCore(core); b.g.position.set(x, y, z); b.g.rotation.set(Math.sin(c.t * 0.7) * 0.03, ry, Math.cos(c.t * 0.6) * 0.03); b.lit(lit, c.t); return b; }
function BP(c, pose) { c.pose(c.balloon.pat, pose); return c.balloon.pat; }
function BED(c) { c.env('bedroom'); const b = c.bed; b.acHands.set(11, 40); b.lampL.intensity = 0; b.lampB.material.emissiveIntensity = 0; return b; }
const FLY_ARMS = { laz: -1.35, raz: 1.35 };

export const SHOTS = {
  // ---------------- HOOK ----------------
  hook: [
    { f: (c) => { const s = TOWN(c); CROWD(c, { look: 'up', arms: true }); c.rise.setRise(c.lt + 1); c.cam(V(0, 4, 40), V(0, 9, 38), V(0, 12, 0), V(0, 28, -6), c.u, 58, 0.01, c.t); } },
    { f: (c) => { TOWN(c); CROWD(c, { look: 'up' }); c.rise.setRise(c.lt + 1); c.cam(V(-3, 3, 22), V(-3.5, 3.2, 21.5), V(0, 18, 0), V(0, 30, -4), c.u, 56, 0.008, c.t); } },
  ],
  lanterns_rise: [
    { f: (c) => { TOWN(c); c.rise.setRise(c.lt + 4); c.cam(V(4, 14, 34), V(2, 22, 32), V(0, 18, 0), V(0, 34, -6), c.u, 56, 0.01, c.t); } },
    { f: (c) => { TOWN(c); c.rise.setRise(c.lt + 6); const L = c.plainLan; L.g.visible = true; const y = 20 + c.u * 3; L.g.position.set(2, y, 8); L.g.rotation.set(Math.sin(c.t) * 0.1, c.t * 0.3, 0); c.cam(V(4.5, y - 1.5, 12), V(4.3, y + 1.5, 11.6), V(2, y, 8), V(2, y + 3, 8), c.u, 38, 0.008, c.t); } },
  ],
  lantern_fall: [
    { f: (c) => { TOWN(c); CROWD(c, { look: 'up', face: 'worried' }); const L = c.plainLan; L.g.visible = true; const y = 26 - c.u * c.u * 18; L.g.position.set(-3 + c.u * 4, y, 4); L.g.rotation.set(c.u * 1.5, c.t, c.u * 2.5); L.glow(1 - sm(0.1, 0.4, c.u)); c.cam(V(0, 6, 22), V(0, 5, 21), V(-3, 26, 4), V(1, 8, 4), c.u, 48, 0.008, c.t); } },
    { f: (c) => { TOWN(c); CROWD(c, { look: 'down', face: 'sad' }); c.cam(V(-1, 4.5, 8), V(-0.5, 4.6, 8.6), V(-4, 3.8, 14), V(-4, 3.8, 14), c.u, 40, 0.006, c.t); } },
  ],
  // ---------------- PATRYK ----------------
  intro: [
    { f: (c) => { TOWN(c); const z = 22 - c.u * 4; P(c, -1, z, PI, { ...c.walkPose(c.t, 0.8, 0.5), face: 'smile' }); c.cam(V(-1, 4.4, z - 7), V(-1, 4.6, z - 6.2), V(-1, 4.2, z), V(-1, 4.5, z), c.u, 40, 0.012, c.t); } },
    { f: (c) => { TOWN(c); P(c, 0, 12, 0, { face: 'smile', hx: -0.1 }); c.cam(V(0.6, 4.4, 16.4), V(0.4, 4.5, 15.8), V(0, 4.1, 12), V(0, 4.3, 12), c.u, 34, 0.006, c.t); } },
  ],
  intro_dream: [
    { f: (c) => { TOWN(c); P(c, 0, 12, 0, { ...FLY_ARMS, face: 'laugh', hx: -0.35, bob: Math.abs(Math.sin(c.t * 6)) * 0.12 }); c.cam(V(0, 1.2, 18), V(1.5, 1.0, 17.5), V(0, 5, 12), V(0, 6, 12), c.u, 50, 0.01, c.t); } },
    { f: (c) => { TOWN(c); P(c, 0, 12, 0.3, { ...FLY_ARMS, face: 'laugh', hx: -0.4 }); c.cam(V(-5, 9, 20), V(5, 10, 20), V(0, 4, 12), V(0, 4.5, 12), c.u, 44, 0.01, c.t); } },
  ],
  friend_laugh: [
    { f: (c) => { TOWN(c); FR(c, 2, 14.5, PI - 0.4, { face: talk(c, 'laugh', 'smile'), hz: Math.sin(c.t * 9) * 0.06, bob: Math.abs(Math.sin(c.t * 9)) * 0.05, rax: -0.8 }); P(c, 0, 12, 0.4, { face: 'neutral' }); c.cam(V(3.6, 4.3, 11.0), V(3.4, 4.3, 11.3), V(2, 4.1, 14.5), V(2, 4.2, 14.5), c.u, 34, 0.006, c.t); } },
    { f: (c) => { TOWN(c); FR(c, 2, 14.5, PI - 0.4, { face: 'laugh', laz: -0.3, bob: Math.abs(Math.sin(c.t * 9)) * 0.05 }); P(c, 0, 12, 0.4, { face: 'sad', hx: 0.15 }); c.cam(V(-2.6, 4.3, 16.8), V(-2.3, 4.3, 16.3), V(0, 3.9, 12), V(0, 4.0, 12), c.u, 36, 0.006, c.t); } },
  ],
  write: [
    { f: (c) => { TOWN(c); const p = P(c, -13, 3.6, 0, { face: 'neutral', hx: 0.35, rax: -1.1, lax: -0.9 }); lanAt(c, -13.7, 3.05, 5.3, 0.22); c.cam(V(-13.4, 4.0, 8.2), V(-13.5, 3.7, 7.5), V(-13.7, 3.05, 5.3), V(-13.7, 3.05, 5.3), c.u, 36, 0.004, c.t); } },
    { f: (c) => { TOWN(c); P(c, -13, 3.6, 0, { face: 'smile', hx: 0.25, rax: -1.1, lax: -0.9 }); lanAt(c, -13.7, 3.05, 5.3, 0.22); c.cam(V(-11.2, 4.5, 6.6), V(-11.4, 4.4, 6.3), V(-13, 4.1, 3.6), V(-13, 4.2, 3.6), c.u, 34, 0.004, c.t); } },
  ],
  crowd: [
    { f: (c) => { TOWN(c); CROWD(c, { face: 'smile' }); P(c, BIRTH[0], BIRTH[1], PI, { face: 'smile', rax: -0.9, lax: -0.3 }); MOMQ(c, BIRTH[0] - 1.8, BIRTH[1] + 0.3, PI, { laz: 0.25 }); lanAt(c, 0, 3.2, BIRTH[1] - 0.9, 0.5); c.cam(V(0, 14, 34), V(0, 11, 30), V(0, 3, 10), V(0, 3.5, 10), c.u, 46, 0.01, c.t); } },
    { f: (c) => { TOWN(c); CROWD(c, { face: 'smile' }); P(c, BIRTH[0], BIRTH[1], PI, { face: 'smile', rax: -0.9, laz: -0.25 }); MOMQ(c, BIRTH[0] - 1.8, BIRTH[1] + 0.3, PI, { raz: 0.25 }); lanAt(c, 0, 3.2, BIRTH[1] - 0.9, 0.3); c.cam(V(-0.9, 2.2, 7.5), V(-0.9, 2.4, 8.2), V(-0.9, 2.6, 12.5), V(-0.9, 2.8, 12.5), c.u, 40, 0.006, c.t); } },
  ],
  mom_talk: [
    { f: (c) => { TOWN(c); P(c, BIRTH[0], BIRTH[1], PI - 0.6, { face: 'smile', hx: -0.3 }); MOMQ(c, BIRTH[0] - 1.8, BIRTH[1] + 0.3, PI + 0.6, { face: talk(c, 'mom_smile', 'mom_laugh'), hx: 0.2 }); c.cam(V(-3.6, 4.6, 9.5), V(-3.4, 4.6, 9.9), V(-1.8, 4.6, 12.8), V(-1.8, 4.7, 12.8), c.u, 34, 0.006, c.t); } },
    { f: (c) => { TOWN(c); P(c, BIRTH[0], BIRTH[1], PI - 0.6, { face: 'smile', hx: -0.3 }); MOMQ(c, BIRTH[0] - 1.8, BIRTH[1] + 0.3, PI + 0.6, { face: 'mom_smile' }); c.cam(V(2.1, 4.2, 9.4), V(1.9, 4.2, 9.7), V(0, 4.1, 12.5), V(0, 4.2, 12.5), c.u, 34, 0.006, c.t); } },
  ],
  release: [
    { f: (c) => { TOWN(c); CROWD(c, { look: 'up' }); P(c, BIRTH[0], BIRTH[1], PI, { face: 'laugh', hx: -0.5, lax: -2.7, rax: -2.7 }); const y = 5.5 + c.lt * 2.2; lanAt(c, Math.sin(c.lt) * 0.5, y, BIRTH[1] - 1 - c.lt * 0.6, 1); c.cam(V(0, 2.2, 18), V(0, 3, 18.5), V(0, 6, 10), V(0, Math.min(y, 30), 6), c.u, 54, 0.008, c.t); } },
    { f: (c) => { TOWN(c); const y = 5.5 + c.lt * 2.2; lanAt(c, Math.sin(c.lt) * 0.5, y, BIRTH[1] - 1 - c.lt * 0.6, 1); const L = c.myLan.g.position; c.cam(V(L.x + 3, L.y - 2, L.z + 5), V(L.x + 3, L.y - 1, L.z + 5), L.clone(), L.clone(), c.u, 40, 0.01, c.t); } },
  ],
  wind: [
    { f: (c) => { TOWN(c); const y = 34, w = sm(0, 1, c.u); lanAt(c, Math.sin(c.t * 5) * w * 1.5 + w * 3, y, 0, 1, Math.sin(c.t * 7) * 0.6 * w); const L = c.myLan.g.position; c.cam(V(L.x - 3, y - 2.5, 6), V(L.x - 3, y - 2, 5.5), L.clone(), L.clone(), c.u, 40, 0.02 + w * 0.06, c.t); } },
    { f: (c) => { TOWN(c); CROWD(c, { look: 'up', face: 'worried' }); P(c, BIRTH[0], BIRTH[1], PI, { face: 'worried', hx: -0.6 }); c.cam(V(0.3, 3.8, 9.0), V(0.3, 3.7, 8.8), V(0, 4.4, 12.5), V(0, 4.5, 12.5), c.u, 36, 0.01, c.t); } },
  ],
  falling: [
    { f: (c) => { TOWN(c); const k = c.u; lanAt(c, 3 + k * 2, 34 - k * k * 8, k * 3, 1 - sm(0.1, 0.5, k), k * 2.2); const L = c.myLan.g.position; c.cam(V(L.x - 3, 32, 7), V(L.x - 3, 30, 7), L.clone(), L.clone(), c.u, 40, 0.02, c.t); } },
    { f: (c) => { TOWN(c); CROWD(c, { look: 'up', face: 'scared' }); P(c, BIRTH[0], BIRTH[1], PI, { face: 'terror', hx: -0.5 }); c.cam(V(0, 4.3, 8.6), V(0, 4.2, 8.9), V(0, 4.6, 12.5), V(0, 4.6, 12.5), c.u, 32, 0.008, c.t); } },
  ],
  falls_away: [
    { f: (c) => { TOWN(c); const k = c.u; lanAt(c, 4, 26 - k * 24, 30 + k * 18, 0.35, c.t * 2); c.cam(V(0, 5, 2), V(0, 5, 3), V(3, 18, 40), V(4, 6, 48), c.u, 52, 0.01, c.t); } },
    { f: (c) => { TOWN(c); CROWD(c, { look: 'up', face: 'sad' }); P(c, BIRTH[0], BIRTH[1], PI, { face: 'sad', hx: -0.2 }); c.cam(V(0, 10, -6), V(0, 9, -4), V(0, 3, 14), V(0, 3, 14), c.u, 48, 0.008, c.t); } },
  ],
  silence: [
    { f: (c) => { TOWN(c); CROWD(c, { look: 'away', face: 'sad' }); P(c, BIRTH[0], BIRTH[1], 0, { face: 'sad', hx: 0.25 }); c.cam(V(0, 6, 4), V(0, 5.6, 5), V(0, 3, 15), V(0, 3, 15), c.u, 46, 0.006, c.t); } },
    { f: (c) => { TOWN(c); CROWD(c, { look: 'away', face: 'sad' }); P(c, BIRTH[0], BIRTH[1], 0, { face: 'sad', hx: 0.3 }); MOMQ(c, BIRTH[0] - 1.8, BIRTH[1] + 0.3, 0.4, { face: 'mom_smile', laz: -0.5 }); c.cam(V(0.4, 4.2, 16.4), V(0.3, 4.1, 16.0), V(0, 3.9, 12.5), V(0, 3.8, 12.5), c.u, 34, 0.005, c.t); } },
  ],
  bedroom: [
    { f: (c) => { const b = BED(c); const p = b.pat; p.visible = true; p.position.set(-1.0, 0, 0.5); p.rotation.y = PI / 2 - 0.4; c.pose(p, { face: 'sad', hx: 0.3, lax: -1.2, rax: -1.2, laz: 0.5, raz: -0.5, llx: -1.4, rlx: -1.4 }); c.cam(B(1.8, 3.6, 4.2), B(1.3, 3.4, 3.6), B(-1.4, 3, 0.4), B(-1.5, 3.2, 0.4), c.u, 40, 0.006, c.t); } },
    { f: (c) => { const b = BED(c); const p = b.pat; p.visible = true; p.position.set(-1.0, 0, 0.5); p.rotation.y = PI / 2 - 0.4; c.pose(p, { face: 'worried', hx: -0.1, hy: 0.4, lax: -1.2, rax: -1.2, laz: 0.5, raz: -0.5, llx: -1.4, rlx: -1.4 }); c.cam(B(1.5, 3.8, 3.9), B(1.2, 3.7, 3.5), B(-1.2, 3.2, 0.5), B(-1.2, 3.3, 0.5), c.u, 36, 0.004, c.t); } },
  ],
  // ---------------- FOREST ----------------
  sneak: [
    { f: (c) => { FOR(c); const z = 56 - c.u * 5; FP(c, 0, z, PI, { ...c.walkPose(c.t, 0.7, 0.45), face: 'worried', rax: -1.3 }); c.cam(F(1.5, 5.5, z + 8), F(1.3, 5.3, z + 7.4), F(0, 3, z - 6), F(0, 3, z - 7), c.u, 46, 0.012, c.t); } },
    { f: (c) => { FOR(c); const z = 50 - c.u * 4; FP(c, 0, z, PI, { ...c.walkPose(c.t, 0.7, 0.45), face: 'worried', rax: -1.3 }); c.cam(F(0.5, 4.3, z - 4.8), F(0.4, 4.4, z - 4.4), F(0, 4.1, z), F(0, 4.2, z), c.u, 38, 0.012, c.t); } },
  ],
  forest: [
    { f: (c) => { FOR(c); const z = 42 - c.u * 4; FP(c, 0, z, PI, { ...c.walkPose(c.t, 0.6, 0.4), face: 'scared', rax: -1.3, hy: Math.sin(c.t * 1.5) * 0.5 }); c.cam(F(-3, 2, z - 3), F(-2.6, 2.2, z - 3.4), F(0, 4, z), F(0, 4.2, z), c.u, 44, 0.015, c.t); } },
    { f: (c) => { FOR(c); const z = 38 - c.u * 3; FP(c, 0, z, PI, { ...c.walkPose(c.t, 0.6, 0.4), face: 'scared', rax: -1.3 }); c.cam(F(0, 4.6, z + 3.5), F(0, 4.7, z + 3), F(0, 3, z - 20), F(0, 3, z - 24), c.u, 50, 0.012, c.t); } },
  ],
  clearing: [
    { f: (c) => { FOR(c); FP(c, 0, 19, PI, { face: 'scared', rax: -0.4 }, 0); c.cam(F(0, 4.8, 23), F(0, 8, 25), F(0, 3, 10), F(0, 1, 0), c.u, 54, 0.008, c.t); } },
  ],
  field: [
    { f: (c) => { FOR(c); FP(c, Math.sin(c.u) * 2, 15 - c.u * 4, PI - 0.2, { ...c.walkPose(c.t, 0.5, 0.35), face: 'smile' }, 0); c.cam(F(-20, 22, 28), F(-10, 26, 30), F(0, 0, 4), F(0, 0, 2), c.u, 50, 0.01, c.t); } },
    { f: (c) => { FOR(c); FP(c, 0.5, 11, PI - 0.3, { face: 'smile', hx: 0.3, hy: Math.sin(c.t) * 0.4 }, 0); c.cam(F(3, 4.2, 6.5), F(2.8, 4.3, 7.0), F(0.5, 4.1, 11), F(0.5, 4.2, 11), c.u, 36, 0.006, c.t); } },
  ],
  read: [
    { f: (c) => { FOR(c); FP(c, -1.5, 6, PI, { face: 'sad', hx: 0.6 }, 0); c.cam(F(-2.2, 2.4, 1.6), F(-2.2, 2.2, 2.0), F(-2.2, 0.55, 4.2), F(-2.2, 0.55, 4.2), c.u, 34, 0.004, c.t); } },
    { f: (c) => { FOR(c); FP(c, 0.5, 7, PI, { face: 'sad', hx: 0.6 }, 0); c.cam(F(1.6, 2.4, 2.8), F(1.6, 2.2, 3.2), F(1.6, 0.55, 5.4), F(1.6, 0.55, 5.4), c.u, 34, 0.004, c.t); } },
    { f: (c) => { FOR(c); FP(c, 0, 9, PI, { face: 'sad', hx: 0.6 }, 0); c.cam(F(-0.4, 2.4, 4.6), F(-0.4, 2.2, 5.0), F(-0.4, 0.55, 7.2), F(-0.4, 0.55, 7.2), c.u, 34, 0.004, c.t); } },
    { f: (c) => { FOR(c); const p = FP(c, 2.6, 10.6, PI, { face: 'sad', hx: 0.5, rax: -1.0 }, 0); const L = c.forest.named[3]; L.g.position.set(2.6, 0.55 + sm(0.3, 1, c.u) * 2.4, 8.6 + sm(0.3, 1, c.u) * 1.0); c.cam(F(2.6, 3.4, 5.4), F(2.6, 3.6, 5.6), F(2.6, 1.4, 8.8), F(2.6, 3.4, 9.6), c.u, 38, 0.004, c.t); } },
  ],
  keeper: [
    { f: (c) => { FOR(c); KEEP(c, -6 + c.u * 1.5, 1, 1.0, { ...c.walkPose(c.t, 0.4, 0.3), face: talk(c, 'smile', 'neutral', 10) }); FP(c, 1, 8, -2.3, { face: 'scared' }, 0); c.cam(F(-1.5, 4.5, 10), F(-1.8, 4.6, 9.4), F(-5, 4.2, 1.5), F(-4.5, 4.3, 1.5), c.u, 40, 0.008, c.t); } },
    { f: (c) => { FOR(c); KEEP(c, -4.5, 1.5, 0.9, { face: talk(c, 'smile', 'neutral', 10), raz: 0.3 }); c.cam(F(-2.0, 4.4, 4.6), F(-2.2, 4.4, 4.3), F(-4.5, 4.2, 1.5), F(-4.5, 4.3, 1.5), c.u, 36, 0.005, c.t); } },
  ],
  keeper2: [
    { f: (c) => { FOR(c); KEEP(c, -3, 3, 0.8, { face: 'smile', rax: -1.0 }); FP(c, 0.5, 6.5, -2.3, { face: 'neutral' }, 0); c.cam(F(-6, 5, 12), F(-5, 5.5, 12.5), F(-1.2, 3.5, 4.5), F(-1.2, 3.5, 4.5), c.u, 44, 0.008, c.t); } },
    { f: (c) => { FOR(c); const k = KEEP(c, -3, 3, 0.8, { face: 'smile', hx: 0.5, rax: -1.4 }); c.cam(F(0, 3.2, 6.5), F(-0.4, 3.2, 6.3), F(-3, 2.8, 3), F(-3, 2.6, 3), c.u, 40, 0.006, c.t); } },
  ],
  keeper_talk: [
    { f: (c) => { FOR(c); KEEP(c, -3, 3, 0.8, { face: talk(c, 'smile', 'grin', 9), hx: -0.1 }); c.cam(F(-0.9, 4.4, 5.9), F(-1.0, 4.4, 5.6), F(-3, 4.2, 3), F(-3, 4.3, 3), c.u, 34, 0.005, c.t); } },
    { f: (c) => { FOR(c); KEEP(c, -3, 3, 0.8, { face: 'grin', rax: -2.6, hx: -0.4 }); FP(c, 0.5, 6.5, -2.3, { face: 'scared', hx: -0.4 }, 0); c.cam(F(6.5, 2.5, 7.5), F(6, 3, 8.5), F(-1.5, 5, 3), F(-1.5, 8, 2), c.u, 50, 0.008, c.t); } },
  ],
  build: [
    { f: (c) => { FOR(c); const b = BAL(c, FOREST_X, 0, -3, 0, 0.3); b.pat.visible = false; KEEP(c, -3.5, 0, 1.2, { face: 'smile', rax: -2.0, lax: -1.5 }); FP(c, 3.5, 0.5, -1.2, { face: 'smile', rax: -2.2, lax: -2.2, bob: Math.abs(Math.sin(c.t * 5)) * 0.05 }, 0); c.cam(F(0, 6, 18), F(4, 7, 17), F(0, 6, -3), F(0, 7, -3), c.u, 50, 0.01, c.t); } },
    { f: (c) => { FOR(c); const b = BAL(c, FOREST_X, 0, -3, 0, 0.3); b.pat.visible = false; FP(c, 3.5, 0.5, -1.2, { face: 'laugh', rax: -2.2, lax: -2.0 }, 0); c.cam(F(0.7, 4.6, 1.8), F(0.9, 4.6, 1.6), F(3.5, 4.3, 0.5), F(3.5, 4.4, 0.5), c.u, 38, 0.006, c.t); } },
  ],
  light: [
    { f: (c) => { FOR(c); BAL(c, FOREST_X, 0, -3, sm(0.05, 0.9, c.u), 0.3); BP(c, { face: 'smile', hx: -0.4 }); KEEP(c, -4.5, 1, 1.0, { face: 'smile', hx: -0.4 }); c.cam(F(0, 3, 16), F(0, 4, 15), F(0, 6, -3), F(0, 9, -3), c.u, 54, 0.008, c.t); } },
  ],
  lift: [
    { f: (c) => { FOR(c); const y = sm(0, 1, c.u) * 6; BAL(c, FOREST_X, y, -3, 1, 0.3); BP(c, { face: 'laugh', lax: -2.6, rax: -2.6, bob: Math.abs(Math.sin(c.t * 7)) * 0.1 }); KEEP(c, -4.5, 1, 1.0, { face: 'smile', hx: -0.6, rax: -2.5 }); c.cam(F(0, 2, 13), F(0, 2.5, 12.5), F(0, 4 + y, -3), F(0, 8 + y, -3), c.u, 54, 0.01, c.t); } },
    { f: (c) => { FOR(c); const y = 6 + c.u * 8; BAL(c, FOREST_X, y, -3, 1, 0.3, 0.25); BP(c, { face: 'laugh', ...FLY_ARMS, hz: Math.sin(c.t * 8) * 0.08 }); c.cam(F(2.6, y + 3.8, 1.6), F(2.4, y + 3.9, 1.2), F(0, y + 3.6, -3), F(0, y + 3.7, -3), c.u, 38, 0.006, c.t); } },
  ],
  over_town: [
    { f: (c) => { TOWN(c); const x = -30 + c.u * 30; BAL(c, x, 36, 26 - c.u * 10, 1, 0); BP(c, { face: 'laugh', ...FLY_ARMS }); c.cam(V(x - 24, 48, 50), V(x - 10, 46, 46), V(x, 38, 20), V(x, 36, 16), c.u, 52, 0.01, c.t); } },
    { f: (c) => { TOWN(c); BAL(c, 0, 34, 10 - c.u * 6, 1, 0, 0.25); BP(c, { face: 'laugh', hx: 0.3, lax: -1.0, rax: -1.0 }); c.cam(V(0, 38.8, 14.6 - c.u * 6), V(0, 38.6, 14.0 - c.u * 6), V(0, 38, 10 - c.u * 6), V(0, 37.6, 10 - c.u * 6), c.u, 48, 0.008, c.t); } },
  ],
  town_sees: [
    { f: (c) => { TOWN(c); CROWD(c, { look: 'up', face: 'laugh', arms: true }); BAL(c, 0, 34, 8, 1); c.cam(V(0, 2.5, 34), V(0, 3, 33), V(0, 10, 10), V(0, 28, 8), c.u, 56, 0.01, c.t); } },
    { f: (c) => { TOWN(c); BAL(c, 0, 34, 8, 1); MOMQ(c, -1.8, 12.8, PI, { face: 'mom_laugh', hx: -0.6, laz: -0.8, raz: 0.8, rax: -1.2 }); c.cam(V(-1.6, 4.6, 8.8), V(-1.6, 4.5, 9.1), V(-1.8, 4.6, 12.8), V(-1.8, 4.6, 12.8), c.u, 36, 0.006, c.t); } },
    { f: (c) => { TOWN(c); BAL(c, 0, 34, 8, 1); FR(c, 2, 14.5, PI, { face: 'scared', hx: -0.6 }); c.cam(V(2.2, 4.3, 10.8), V(2.2, 4.2, 11.1), V(2, 4.8, 14.5), V(2, 4.8, 14.5), c.u, 34, 0.006, c.t); } },
  ],
  higher: [
    { f: (c) => { TOWN(c); BAL(c, 0, 40 + c.u * 60, 0, 1); BP(c, { face: 'smile', hx: -0.4 }); c.cam(V(0, 20, 30), V(0, 22, 32), V(0, 40, 0), V(0, 100, 0), c.u, 50, 0.008, c.t); } },
    { f: (c) => { c.env('space'); BAL(c, SPACE_X, -60 + c.u * 40, 30, 1); BP(c, { face: 'smile', hx: -0.6 }); c.cam(S(6, -50 + c.u * 40, 44), S(6, -46 + c.u * 40, 42), S(0, -48 + c.u * 40, 30), S(0, -44 + c.u * 40, 30), c.u, 50, 0.008, c.t); } },
  ],
  // ---------------- TWIST ----------------
  stars: [
    { f: (c) => { c.env('space'); BAL(c, SPACE_X, -5.4 + c.u * 2, 4, 1); BP(c, { face: 'scared', hx: -0.2, hy: Math.sin(c.t * 0.8) * 0.6 }); c.cam(S(-12, 2, 22), S(-6, 3, 22), S(0, 0, 4), S(0, 1, 2), c.u, 50, 0.008, c.t); } },
  ],
  twist: [
    { f: (c) => { c.env('space'); BAL(c, SPACE_X, -3.4, 4, 1, 0, 0.25); const L = c.space.named[0]; c.cam(S(-5, 2.4, -2.2), S(-5, 2.0, -3.0), S(-5, 1.5, -6), S(-5, 1.5, -6), c.u, 38, 0.004, c.t); } },
    { f: (c) => { c.env('space'); BAL(c, SPACE_X, -3.4, 4, 1, 0, 0.25); c.cam(S(0.2, 3.5, -1.0), S(0.4, 3.3, -1.8), S(0.2, 3.7, -7.5), S(0.2, 3.7, -7.5), c.u, 40, 0.004, c.t); } },
    { f: (c) => { c.env('space'); BAL(c, SPACE_X, -3.4, 4, 1, 0, 0.25); BP(c, { face: 'terror', hx: -0.1 }); c.cam(S(0.4, 1.0, 7.4), S(0.3, 1.0, 7.0), S(0, 0.6, 4), S(0, 0.6, 4), c.u, 34, 0.006, c.t); } },
  ],
  twist2: [
    { f: (c) => { c.env('space'); BAL(c, SPACE_X, -3.4, 4, 1, 0, 0.25); BP(c, { face: 'sad', hx: 0.1 }); c.cam(S(30, 10, 50), S(20, 14, 58), S(0, 0, 0), S(0, 4, -10), c.u, 56, 0.008, c.t); } },
    { f: (c) => { c.env('space'); BAL(c, SPACE_X, -3.4, 4, 1, 0, 0.25); BP(c, { face: 'sad', hx: 0.2 }); c.cam(S(-0.4, 1.0, 7.6), S(-0.3, 1.1, 7.2), S(0, 0.6, 4), S(0, 0.7, 4), c.u, 34, 0.005, c.t); } },
  ],
  twist3: [
    { f: (c) => { c.env('space'); BAL(c, SPACE_X, -3.4, 4, 1, 0, 0.25); BP(c, { face: 'neutral', hx: 0.1 }); c.cam(S(-24, 6, 12), S(-12, 8, 6), S(0, 2, -20), S(6, 3, -24), c.u, 50, 0.006, c.t); } },
    { f: (c) => { c.env('space'); BAL(c, SPACE_X, -3.4, 4, 1, 0, 0.25); BP(c, { face: 'smile', hx: -0.1 }); c.cam(S(0.3, 1.0, 7.8), S(0.2, 1.0, 7.2), S(0, 0.7, 4), S(0, 0.8, 4), c.u, 34, 0.005, c.t); } },
  ],
  cta: [
    { f: (c) => { c.env('space'); BAL(c, SPACE_X, -3.4, 4, 1, 0, 0.25); const turn = sm(0, 0.3, c.u); const p = BP(c, { face: c.u > 0.3 ? talk(c, 'smile', 'laugh', 12) : 'smile', raz: c.u > 0.75 ? 1.5 : 0.06, rax: c.u > 0.75 ? -0.6 : 0 }); p.rotation.y = PI * (1 - turn); c.cam(S(0, 0.9, 8.4), S(0, 0.9, 7.6), S(0, 0.8, 4), S(0, 0.9, 4), c.u, 36, 0.005, c.t); } },
  ],
};

for (const k of ['clearing', 'read', 'light', 'stars', 'cta']) SHOTS[k].one = true;
