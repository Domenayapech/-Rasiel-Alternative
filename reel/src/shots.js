// Shot list: every script line -> 1..n camera setups (cuts every ~1-3 s).
import * as THREE from 'three';
const PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const S = (x, y, z) => V(x + 120, y, z);   // street local -> world
const K = (x, y, z) => V(x - 120, y, z);   // kitchen local -> world
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const sm = (a, b, x) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); };

function E(c, name, o) {
  c.env(name, o);
  const { hall, st, kit } = c;
  for (const a of [hall.pat, hall.twin, st.pat, st.twin, st.folkTwin, st.busTwin, kit.mom, ...st.folk]) { a.visible = false; a.rotation.set(0, 0, 0); c.pose(a, { face: a === kit.mom ? 'mom_smile' : 'neutral' }); }
  st.bus.visible = false;
  hall.R.door.position.x = 0; hall.R.door.rotation.set(0, 0, 0);
}
// place Patryk in hall (and his reflection with the same local transform unless told otherwise)
function H(c, x, z, ry, p, tp, twinXZ) {
  const { hall } = c;
  hall.pat.visible = true; hall.pat.position.set(x, 0, z); hall.pat.rotation.y = ry; c.pose(hall.pat, p);
  hall.twin.visible = true;
  if (twinXZ) { hall.twin.position.set(twinXZ[0], 0, twinXZ[1]); hall.twin.rotation.y = twinXZ[2] ?? PI; }
  else { hall.twin.position.set(x, 0, z); hall.twin.rotation.y = ry; }
  c.pose(hall.twin, tp || p);
}
// standard positions
const PZ = -2.3; // Patryk in front of mirror
const eyeH = 3.65;
const mirrorFace = (c) => V(0.2, eyeH, 2 * c.M - PZ); // twin head world pos
const wave = (t, s = 1) => (t > 0 ? { raz: 2.5 + Math.sin(t * 9) * 0.35, rax: -0.2 } : {});
const shake = (t, a) => Math.sin(t * 43) * a + Math.sin(t * 71) * a * 0.5;
const heart = (t) => { const b = (t * 2.2) % 1; return Math.exp(-b * 18) + 0.6 * Math.exp(-Math.max(0, b - 0.18) * 18) * (b > 0.18); };

export const SHOTS = {
  // ---------------- HOOK ----------------
  hook: [
    { w: 0.8, f: (c) => { // a face in a dark mirror
      E(c, 'hall_night', { flash: 0, glow: 16 });
      H(c, 0.2, PZ, PI, { face: 'neutral' }, { face: 'grin' });
      c.hall.pat.visible = false;
      c.cam(V(0.35, eyeH + 0.1, -4.2), V(0.25, eyeH, -5.0), mirrorFace(c), mirrorFace(c), c.u, 30, 0.01, c.t);
      c.fx.uniforms.uGlitch.value = Math.sin(c.t * 23) > 0.6 ? 0.5 : 0.05;
      c.fx.uniforms.uChroma.value = 0.004;
    } },
    { f: (c) => { // fly down the dusk street
      E(c, 'street_dusk');
      c.st.folk.forEach((f, i) => { f.visible = true; f.position.set((i % 2 ? 6 : -6.5), 0.3, 10 - i * 9 - c.tl * (i % 2 ? -1.4 : 1.4)); f.rotation.y = i % 2 ? 0 : PI; c.pose(f, c.walkPose(c.t + i, 0.9)); });
      c.cam(S(2, 22, 45), S(0, 5, 22), S(0, 3, -40), S(-2, 3, -10), c.u, 55, 0.03, c.t);
    } },
    { f: (c) => shopWave(c, 1, V(-3.5, 3.6, 12), V(-3, 3.4, 9)) },
  ],
  town_wave: [
    { f: (c) => shopWave(c, 1, V(-4, 3.4, 10.5), V(-4.5, 3.4, 8.5)) },
    { f: (c) => shopWave(c, 1, V(-8.2, 3.8, 9.5), V(-8.4, 3.8, 8.6), V(-13.9, 3.5, 6)) },
  ],
  town_windows: [
    { f: (c) => { // people waving at windows across the street
      E(c, 'street_dusk');
      const f = c.st.folk;
      for (let i = 0; i < 3; i++) { f[i].visible = true; f[i].position.set(-7 + i * 0.1, 0.3, 14 - i * 8); f[i].rotation.y = -PI / 2; c.pose(f[i], { ...wave(c.t + i * 0.3), face: 'smile' }); }
      c.cam(S(4, 4.5, 22), S(2, 4, 12), S(-8, 3, 6), S(-9, 3, -2), c.u, 45, 0.04, c.t);
    } },
    { f: (c) => { E(c, 'street_dusk'); c.cam(S(0, 3, 30), S(0, 3.5, 14), S(0, 8, -100), S(0, 9, -100), c.u, 50, 0.03, c.t); walkers(c); } },
  ],
  patryk_intro: [
    { f: (c) => { // Patryk walks toward camera
      E(c, 'street_dusk'); const p = c.st.pat; p.visible = true; p.position.set(-6.8, 0.3, 4 - c.tl * 1.8); p.rotation.y = PI; c.pose(p, { ...c.walkPose(c.t, 0.8, 0.5), face: 'neutral' });
      p.rotation.y = 0; p.position.z = -10 + c.tl * 1.8;
      c.cam(S(-6.8, 3.2, -3 + c.tl * 1.8), S(-6.8, 3.6, -2 + c.tl * 1.8), S(-6.8, 3.4, -10 + c.tl * 1.8), S(-6.8, 3.5, -10 + c.tl * 1.8), c.u, 40, 0.03, c.t);
    } },
    { f: (c) => { // close: he stops, looks at the shop window
      E(c, 'street_dusk'); const p = c.st.pat; p.visible = true; p.position.set(-7, 0.3, 6); p.rotation.y = -PI / 2 * sm(0, 0.6, c.tl); c.pose(p, { face: 'worried', hy: 0 });
      c.cam(S(-4.8, 3.9, 7.6), S(-5.2, 3.9, 7.1), S(-7, 3.8, 6), S(-7.2, 3.8, 6), c.u, 32, 0.015, c.t);
    } },
  ],
  patryk_mirror_close: [
    { f: (c) => { E(c, 'hall_day'); H(c, 0.2, PZ, PI, { face: 'worried' }, { face: 'worried' }); c.cam(V(1.3, 4.0, 0.2), V(0.9, 3.9, -1.2), mirrorFace(c), mirrorFace(c), c.u, 32, 0.01, c.t); } },
  ],
  mirror_early_smile: [
    { f: (c) => { // reflection smiles FIRST
      E(c, 'hall_day'); const early = c.tl > 0.25;
      H(c, 0.2, PZ, PI, { face: 'worried' }, { face: early ? 'smile' : 'worried' });
      c.cam(V(0.5, eyeH, -4.3), V(0.4, eyeH, -4.8), mirrorFace(c), mirrorFace(c), c.u, 26, 0.005, c.t);
      if (early) c.fx.uniforms.uChroma.value = 0.004;
    } },
  ],
  bath_smile: [
    { f: (c) => { E(c, 'hall_day'); H(c, 0.2, PZ, PI, { face: 'neutral' }, { face: 'smile' }); c.cam(V(-0.9, 3.8, -1.0), V(-0.6, 3.7, -1.8), mirrorFace(c), mirrorFace(c), c.u, 28, 0.01, c.t); } },
    { f: (c) => { E(c, 'hall_day'); H(c, 0.2, PZ, PI, { face: 'smile', bob: 0.05 }, { face: 'smile' }); c.cam(V(0.5, 3.8, -5.6), V(0.3, 3.7, -5.4), V(0.2, 3.6, PZ), V(0.2, 3.6, PZ), c.u, 30, 0.01, c.t); } },
  ],
  bath_reach: [
    { f: (c) => { E(c, 'hall_day'); H(c, 0.6, PZ - 0.6, PI, { face: 'neutral' }, { face: 'neutral', rax: -1.0 * sm(0, 0.5, c.tl), raz: -0.3 }); c.cam(V(2.6, 3.4, -1.5), V(2.2, 3.2, -2.5), V(0.8, 2.4, -6.8), V(0.8, 2.4, -7), c.u, 34, 0.01, c.t); } },
    { f: (c) => { E(c, 'hall_day'); H(c, 0.6, PZ - 0.6, PI, { face: 'worried', rax: -1.0 * sm(0, 0.5, c.tl), raz: -0.3 }, { face: 'smile', rax: -1.0 }); c.cam(V(-1.0, 3.9, -1.2), V(-0.8, 3.8, -1.6), V(0.6, 2.8, -7), V(0.6, 2.8, -7), c.u, 34, 0.01, c.t); } },
  ],
  kitchen_mom: [
    { f: (c) => { E(c, 'kitchen'); const m = c.kit.mom; m.visible = true; m.position.set(0.2, 0, -1.8); m.rotation.y = 0.3; c.pose(m, { face: 'mom_laugh', hz: Math.sin(c.t * 10) * 0.05, bob: Math.abs(Math.sin(c.t * 10)) * 0.05, laz: -0.5, raz: 0.5 }); steam(c); c.cam(K(1.4, 4.0, 2.8), K(1.0, 3.9, 2.0), K(0.2, 3.6, -1.8), K(0.2, 3.6, -1.8), c.u, 34, 0.015, c.t); } },
    { f: (c) => { E(c, 'kitchen'); const m = c.kit.mom; m.visible = true; m.position.set(0.2, 0, -1.8); m.rotation.y = 0.3; c.pose(m, { face: 'mom_smile', raz: 0.5 }); steam(c); c.cam(K(-2.5, 5.5, 5), K(-1.6, 5.0, 4.4), K(0.4, 2.5, -1.5), K(0.4, 2.5, -1.5), c.u, 42, 0.015, c.t); } },
  ],
  street_puddle: [
    { f: (c) => mirrorPeek(c) },
    { f: (c) => windowPeek(c, false) },
    { f: (c) => { // puddle
      E(c, 'street_dusk'); const p = c.st.pat; p.visible = true; p.position.set(-5.5, 0, 6.2); p.rotation.y = PI; c.pose(p, { face: 'worried', hx: 0.6, tx: 0.2 });
      c.cam(S(-5.2, 0.9, 2.6), S(-5.3, 0.8, 3.0), S(-5.5, 2.8, 6.2), S(-5.5, 3.2, 6.2), c.u, 40, 0.01, c.t);
    } },
  ],
  window_stare: [
    { f: (c) => windowPeek(c, false, 'blank') },
    { f: (c) => { // reflection keeps watching as he walks away
      E(c, 'street_dusk'); const p = c.st.pat, tw = c.st.twin; p.visible = tw.visible = true;
      p.position.set(-7, 0.3, 6 + c.tl * 1.5); p.rotation.y = 0; c.pose(p, { ...c.walkPose(c.t, 0.7, 0.4), face: 'worried', hy: -0.6 });
      tw.position.set(-13.4, 0.3, 6); tw.rotation.y = PI / 2 + 0.25 * sm(0, 1.5, c.tl); c.pose(tw, { face: 'blank' });
      c.cam(S(-4, 3.6, 3), S(-4.5, 3.6, 4.5), S(-13.4, 3.4, 6), S(-13.4, 3.5, 6), c.u, 30, 0.01, c.t);
    } },
  ],
  window_smile: [
    { f: (c) => windowPeek(c, true, 'blank', 'worried') },
    { w: 0.8, f: (c) => windowPeek(c, true, 'grin', 'scared', true) },
  ],
  bus_window: [
    { f: (c) => bus(c, 0) }, { f: (c) => bus(c, 1) }, { f: (c) => bus(c, 2) },
  ],
  blackout: [
    { f: (c) => blackout(c, S(0, 6, 34), S(0, 5, 26), S(0, 4, -60)) },
    { f: (c) => blackout(c, S(5, 12, 10), S(4, 10, 2), S(-14, 4, -20)) },
  ],
  hall_flashlight: [
    { f: (c) => { E(c, 'hall_night', { flash: c.lt > 0.6 ? 140 : 0, torch: true }); H(c, 0.2, 3.5, PI, { face: 'worried', rax: -1.0 }); c.cam(V(1.2, 3.3, 7.6), V(1.0, 3.6, 6.8), V(0.2, 3.0, 1), V(0.2, 3.0, 0), c.u, 40, 0.02, c.t); if (c.lt < 0.6) c.fx.uniforms.uFade.value = 0.6; } },
    { f: (c) => { E(c, 'hall_night'); H(c, 0.2, 3.5, PI, { face: 'scared', rax: -1.0 + Math.sin(c.t * 2) * 0.1 }); c.cam(V(0.8, 3.7, 1.6), V(0.6, 3.7, 1.9), V(0.2, 3.6, 3.5), V(0.2, 3.6, 3.5), c.u, 32, 0.02, c.t); } },
  ],
  hall_shadows: [
    { f: (c) => { E(c, 'hall_night'); H(c, 0.2, 3.0, PI + Math.sin(c.t * 1.4) * 0.35, { face: 'scared', rax: -1.05 + shake(c.t, 0.04), raz: Math.sin(c.t * 1.7) * 0.3 }); c.cam(V(-1.7, 4.2, 6.8), V(-1.6, 4.3, 5.9), V(0.8, 2.2, -2), V(0.6, 2.2, -3), c.u, 46, 0.03, c.t); } },
    { f: (c) => { E(c, 'hall_night'); H(c, 0.2, 3.0, PI + 0.5, { face: 'scared', rax: -1.0 + shake(c.t, 0.05), raz: -0.3 }); c.cam(V(-1.7, 3.6, -1), V(-1.6, 3.5, 0), V(2.0, 3.0, -0.5), V(2.0, 3.0, 2.5), c.u, 40, 0.025, c.t); } },
  ],
  hall_mirror_glow: [
    { f: (c) => { E(c, 'hall_night', { glow: 10 + 8 * sm(0, 2, c.lt) }); H(c, 0.2, 3.0, PI, { face: 'scared', rax: -1.0 }, null, [0.2, PZ - 30]); c.hall.twin.visible = false; c.cam(V(1.8, 4.4, 6.5), V(1.6, 4.1, 5.0), V(-0.2, 2.5, -6), V(-0.2, 2.4, -6), c.u, 38, 0.02, c.t); } },
  ],
  mirror_waiting: [
    { f: (c) => { // he walks up; reflection is already standing there, NOT walking
      E(c, 'hall_night', { glow: 14 }); const z = 3.0 - 5.5 * sm(0, 3, c.lt);
      H(c, 0.2, z, PI, { ...c.walkPose(c.t, 0.6, 0.3), rax: -1.0, face: 'scared' }, { face: 'blank' }, [0.2, PZ, PI]);
      c.cam(V(1.1, 3.9, z + 3.4), V(0.9, 3.8, z + 2.8), V(0.2, 3.2, -8.8), V(0.2, 3.4, -8.8), c.u, 34, 0.02, c.t);
    } },
    { f: (c) => { E(c, 'hall_night', { glow: 14 }); H(c, 0.2, -0.5, PI, { rax: -1.0, face: 'scared' }, { face: 'blank' }, [0.2, PZ, PI]); c.cam(V(0.5, eyeH, -4.2), V(0.4, eyeH, -4.7), mirrorFace(c), mirrorFace(c), c.u, 24, 0.006, c.t); } },
  ],
  mirror_shh: [
    { f: (c) => { E(c, 'hall_night', { glow: 14 }); const a = sm(0.2, 1.2, c.tl); H(c, 0.2, PZ, PI, { rax: -1.0, face: 'scared' }, { face: a > 0.8 ? 'shh' : 'blank', rax: -2.35 * a, raz: -0.55 * a }); c.cam(V(1.8, 4.2, -0.8), V(1.7, 4.1, -1.4), mirrorFace(c), mirrorFace(c), c.u, 28, 0.01, c.t); } },
    { f: (c) => { E(c, 'hall_night', { glow: 14 }); H(c, 0.2, PZ, PI, { rax: -1.0, face: 'scared' }, { face: 'shh', rax: -2.35, raz: -0.55 }); c.cam(V(0.4, eyeH, -4.4), V(0.35, eyeH, -4.9), mirrorFace(c), mirrorFace(c), c.u, 22, 0.004, c.t); } },
  ],
  mirror_write: [
    { f: (c) => mirrorWrite(c, V(0.6, 3.3, -3.9), V(0.4, 3.0, -4.4), 30) },
    { f: (c) => mirrorWrite(c, V(1.9, 4.1, -0.8), V(1.8, 3.9, -1.6), 34) },
  ],
  patryk_freeze: [
    { f: (c) => { E(c, 'hall_night', { glow: 14 }); dontText(c); H(c, 0.2, PZ, PI, { rax: -1.0 + shake(c.t, 0.03), face: 'terror' }, { face: 'blank' }); const h = heart(c.t); c.cam(V(0.3, eyeH, -4.9 + h * 0.05), V(0.25, eyeH, -4.6), V(0.2, 3.6, PZ), V(0.2, 3.6, PZ), c.u, 24, 0.015 + h * 0.03, c.t); c.fx.uniforms.uVig.value = 1.4 + h * 0.4; c.fx.uniforms.uTint.value.setRGB(1 + h * 0.3, 1, 1); } },
  ],
  over_shoulder: [
    { f: (c) => { E(c, 'hall_night', { glow: 14 }); dontText(c); H(c, 0.2, PZ, PI, { rax: -1.0, face: 'terror' }, { face: 'blank', hy: 0.35, hx: -0.1 }); c.cam(V(0.5, eyeH, -4.3), V(0.45, eyeH, -4.8), mirrorFace(c), mirrorFace(c), c.u, 22, 0.006, c.t); } },
    { f: (c) => { E(c, 'hall_night', { glow: 14 }); dontText(c); H(c, 0.2, PZ, PI, { rax: -1.0 + shake(c.t, 0.03), face: 'terror', hy: 0.2 }, { face: 'blank', hy: 0.35 }); c.cam(V(-1.3, 4.3, -0.8), V(-1.1, 4.2, -1.4), V(0.2, 3.5, PZ), V(0.2, 3.5, PZ), c.u, 30, 0.02, c.t); } },
  ],
  hall_behind: [
    { f: (c) => thingShot(c, 7.5 - 2.5 * c.u, V(0.6, 0.6, -2.3), V(0.5, 0.5, -2.0), V(0, 2.0, 7), 40) },
    { f: (c) => { E(c, 'hall_night', { glow: 14 }); dontText(c); H(c, 0.2, PZ, PI, { rax: -1.0, face: 'terror' }, { face: 'blank' }); c.cam(V(0.3, eyeH - 0.2, -4.9), V(0.25, eyeH - 0.2, -4.6), V(0.2, 3.5, PZ), V(0.2, 3.5, PZ), c.u, 22, 0.012, c.t); stepsShake(c); } },
    { f: (c) => thingShot(c, 4.0 - 2.0 * c.u, V(-1.2, 1.0, -0.5), V(-1.2, 1.0, 0), V(0, 2.6, 5), 44) },
  ],
  door_knock: [
    { f: (c) => { E(c, 'hall_night', { glow: 10 }); dontText(c); H(c, 0.2, PZ, PI, { rax: -1.0, face: 'terror' });
      let kk = 0; for (let i = 0; i < 3; i++) { const w = c.word(i); if (w) { const d = c.t - w.s; if (d > 0 && d < 0.25) kk = Math.max(kk, 1 - d / 0.25); } }
      c.hall.R.door.rotation.x = -kk * 0.03; c.hall.moon.intensity = 140; c.hall.moon.target.position.set(0, 1.5, 8.8);
      c.cam(V(0.4, 2.8, 4.8), V(0.4, 2.8, 5.4), V(0, 2.4, 9), V(0, 2.4, 9), c.u, 38, 0.01 + kk * 0.08, c.t); c.fx.uniforms.uFlash.value = kk * 0.08; } },
  ],
  mirror_no: [
    { f: (c) => { E(c, 'hall_night', { glow: 16 }); dontText(c); H(c, 0.2, PZ, PI, { rax: -1.0, face: 'terror' }, { face: 'scared', hy: Math.sin(c.t * 12) * 0.35 }); c.cam(V(0.45, eyeH, -4.4), V(0.4, eyeH, -4.8), mirrorFace(c), mirrorFace(c), c.u, 22, 0.008, c.t); } },
    { f: (c) => { E(c, 'hall_night', { glow: 16 }); dontText(c); H(c, 0.2, PZ, PI, { rax: -1.0 + shake(c.t, 0.04), face: 'terror' }, { face: 'scared', hy: Math.sin(c.t * 12) * 0.35 }); c.cam(V(1.6, 3.4, 0.5), V(1.3, 3.5, -0.4), V(0, 3.0, -7.5), V(0, 3.0, -7.5), c.u, 32, 0.02, c.t); } },
  ],
  hall_stop: [
    { f: (c) => { // right behind him: a dark head above his shoulder
      E(c, 'hall_night', { glow: 12 }); dontText(c); H(c, 0.2, PZ, PI, { rax: -1.0, face: 'terror' }, { face: 'scared' });
      c.hall.moon.intensity = 160; c.hall.moon.target.position.set(0.3, 3, PZ + 4); c.hall.thing.visible = true; c.hall.thing.position.set(0.6, 0, PZ + 1.6); c.hall.shM.opacity = 0.92 * sm(0, 1.2, c.tl);
      c.cam(V(0.5, 3.9, -5.7), V(0.45, 3.9, -5.4), V(0.3, 4.0, PZ), V(0.3, 4.0, PZ), c.u, 48, 0.006, c.t); c.fx.uniforms.uVig.value = 1.6;
    } },
    { f: (c) => { E(c, 'hall_night', { glow: 12 }); dontText(c); H(c, 0.2, PZ, PI, { rax: -1.0, face: 'terror' }); c.cam(V(0.2, eyeH + 0.05, -5.4), V(0.2, eyeH + 0.05, -5.1), V(0.2, eyeH + 0.1, PZ), V(0.2, eyeH + 0.1, PZ), c.u, 26, 0.004, c.t); c.fx.uniforms.uVig.value = 1.8; } },
  ],
  spin: [
    { w: 1.2, f: (c) => { E(c, 'hall_night', { glow: 12 }); dontText(c); H(c, 0.2, PZ, PI, { rax: -1.0, face: 'terror' }); c.cam(V(0.3, eyeH, -4.9), V(0.25, eyeH, -4.6), V(0.2, 3.6, PZ), V(0.2, 3.6, PZ), c.u, 24, 0.02, c.t); } },
    { f: (c) => { // whip
      E(c, 'hall_night', { glow: 12 }); dontText(c); const a = sm(0, 0.35, c.tl);
      H(c, 0.2, PZ, PI - PI * a, { rax: -1.0, face: 'shout' }); c.cam(V(2.0, 3.8, PZ - 1.5), V(2.0, 3.8, PZ + 1.0), V(0.2, 3.4, PZ), V(0.2, 3.4, PZ + 6), c.u, 40, 0.06, c.t);
      c.fx.uniforms.uChroma.value = 0.01 * (1 - a) + 0.002; c.fx.uniforms.uFlash.value = c.tl < 0.08 ? 0.5 : 0;
    } },
  ],
  empty_hall: [
    { f: (c) => { E(c, 'hall_night'); H(c, 0.2, PZ, 0, { rax: -1.0, face: 'scared' }); c.cam(V(0.9, 4.1, PZ + 1.1), V(0.8, 4.0, PZ + 2.0), V(0.3, 2.6, 9), V(-0.3, 2.6, 9), c.u, 44, 0.02, c.t); c.fx.uniforms.uDesat.value = 0.3; } },
    { f: (c) => { E(c, 'hall_night'); H(c, 0.2, PZ, 0, { rax: -1.0, face: 'sad' }); c.cam(V(0.6, 3.8, 1.5), V(0.5, 3.8, 0.8), V(0.2, 3.6, PZ), V(0.2, 3.6, PZ), c.u, 30, 0.015, c.t); c.fx.uniforms.uDesat.value = 0.3; } },
  ],
  patryk_laugh: [
    { f: (c) => { E(c, 'hall_night'); H(c, 0.2, PZ, 0, { rax: -1.0, face: 'laugh', hz: Math.sin(c.t * 9) * 0.05, bob: Math.abs(Math.sin(c.t * 9)) * 0.05 }); c.cam(V(0.5, 3.8, 0.0), V(0.4, 3.8, -0.8), V(0.2, 3.6, PZ), V(0.2, 3.6, PZ), c.u, 30, 0.015, c.t); } },
    { f: (c) => { E(c, 'hall_night'); H(c, 0.2, PZ, 0, { rax: -0.8, face: 'smile' }); c.cam(V(-1.6, 4.4, 2.6), V(-1.4, 4.2, 2.0), V(0.2, 3.0, PZ), V(0.2, 3.0, PZ), c.u, 38, 0.015, c.t); } },
  ],
  turn_back: [
    { f: (c) => { E(c, 'hall_night', { glow: 8 }); const a = sm(0, 1.0, c.tl); H(c, 0.2, PZ, a * PI, { rax: -1.2, face: 'worried' }); c.hall.twin.visible = false; c.cam(V(1.0, 4.0, 0.2), V(0.8, 3.9, -0.6), V(0.2, 3.4, PZ), V(0, 3.0, -7), c.u, 34, 0.015, c.t); } },
  ],
  mirror_empty: [
    { f: (c) => { E(c, 'hall_night', { glow: 8 }); H(c, 0.2, PZ, PI, { rax: -1.2, face: 'scared' }); c.hall.twin.visible = false; dontText(c); c.cam(V(1.1, 4.0, 0.0), V(0.8, 3.9, -1.0), V(0, 2.8, -8), V(0, 2.8, -8), c.u, 30, 0.01, c.t); } },
    { f: (c) => { E(c, 'hall_night', { glow: 8 }); H(c, 0.2, PZ, PI, { rax: -1.2, face: 'terror' }); c.hall.twin.visible = false; dontText(c); c.cam(V(0.3, eyeH, -4.9), V(0.25, eyeH, -4.7), V(0.2, 3.6, PZ), V(0.2, 3.6, PZ), c.u, 24, 0.01, c.t); } },
  ],
  words_change: [
    { f: (c) => { E(c, 'hall_night', { glow: 8 }); H(c, 0.2, PZ, PI, { rax: -1.2, face: 'scared' }); c.hall.twin.visible = false; dontText(c); c.cam(V(1.9, 4.2, -0.4), V(1.8, 4.0, -1.2), V(-0.3, 2.6, -6), V(0, 2.6, -6), c.u, 40, 0.008, c.t); } },
    { f: (c) => { E(c, 'hall_night', { glow: 8 }); H(c, 0.2, PZ, PI, { rax: -1.2, face: 'scared' }); c.hall.twin.visible = false; c.hall.fog.set(1, "DON'T\nTURN\nAROUND", 1 - sm(0, 1.5, c.tl)); c.cam(V(-1.3, 3.0, -1.6), V(-1.1, 2.9, -2.2), V(0, 2.5, -6), V(0, 2.5, -6), c.u, 42, 0.008, c.t); } },
    { f: (c) => { E(c, 'hall_night', { glow: 8 }); H(c, 0.2, PZ, PI, { rax: -1.2, face: 'terror' }); c.hall.twin.visible = false; c.hall.fog.set(1, '', 0); c.cam(V(1.4, 4.0, -1.0), V(1.2, 3.9, -1.6), V(0.2, 3.5, PZ), V(0.2, 3.5, PZ), c.u, 34, 0.01, c.t); } },
  ],
  thank_you: [
    { w: 1.4, f: (c) => { E(c, 'hall_night', { glow: 10 }); H(c, 0.2, PZ, PI, { rax: -1.2, face: 'terror' }); c.hall.twin.visible = false; c.hall.fog.set(1, 'THANK YOU\nFOR LETTING\nME OUT', sm(0, 1.6, c.tl)); c.cam(V(1.9, 4.2, -0.6), V(1.8, 4.0, -1.4), V(-0.3, 2.5, -6), V(0, 2.5, -6), c.u, 44, 0.006, c.t); c.fx.uniforms.uGlitch.value = c.tl > 1.5 ? 0.4 : 0; } },
    { f: (c) => { E(c, 'hall_night', { glow: 10 }); H(c, 0.2, PZ, PI, { rax: -1.2, face: 'terror' }); c.hall.twin.visible = false; c.hall.fog.set(1, 'THANK YOU\nFOR LETTING\nME OUT', 1); c.cam(V(1.5, 4.2, 1.5), V(1.2, 4.0, 0.5), V(0, 2.6, -6), V(0, 2.6, -6), c.u, 36, 0.01, c.t); c.fx.uniforms.uFade.value = sm(0.6, 1, c.u); } },
  ],
  lights_on: [
    { f: (c) => { E(c, 'hall_lit'); H(c, 0.2, PZ, PI, { face: 'neutral' }); c.cam(V(1.4, 4.3, 7.5), V(1.2, 4.1, 6.5), V(0, 2.6, -6), V(0, 2.6, -6), c.u, 40, 0.01, c.t); c.fx.uniforms.uFlash.value = c.tl < 0.12 ? 0.6 : 0; } },
  ],
  normal_house: [
    { f: (c) => { E(c, 'hall_lit'); H(c, 0.2, PZ, PI, { face: 'neutral' }); c.hall.R.clock.rotation.z = -Math.floor(c.t) * 0.1; c.hall.R.clock.position.set(Math.sin(-Math.floor(c.t) * 0.1) * -0.15, Math.cos(Math.floor(c.t) * 0.1) * 0.15, 0.06); c.cam(V(1.0, 3.6, 3.4), V(1.2, 3.6, 3.6), V(2.2, 3.6, 4.6), V(2.2, 3.6, 4.6), c.u, 30, 0.006, c.t); } },
    { f: (c) => { E(c, 'kitchen'); steam(c); c.cam(K(2.6, 2.6, 0.4), K(2.4, 2.8, 0.0), K(4.2, 2.2, -3.2), K(4.2, 2.4, -3.2), c.u, 36, 0.006, c.t); } },
    { f: (c) => { E(c, 'hall_lit'); H(c, 0.2, PZ, PI, { face: 'neutral' }); c.hall.twin.visible = false; c.cam(V(-1.2, 3.4, 3.0), V(-1.0, 3.6, 1.5), V(0.2, 3.4, PZ), V(0.2, 3.4, PZ), c.u, 34, 0.008, c.t); } },
  ],
  mom_call: [
    { f: (c) => { E(c, 'kitchen'); const m = c.kit.mom; m.visible = true; m.position.set(0.2, 0, -1.8); m.rotation.y = -0.4; c.pose(m, { face: c.lt > 0.8 ? 'shout' : 'mom_smile', raz: c.lt > 0.8 ? 2.4 : 0.2, hy: -0.2 }); steam(c); c.cam(K(-1.0, 3.9, 2.8), K(-0.8, 3.8, 2.2), K(0.2, 3.6, -1.8), K(0.2, 3.6, -1.8), c.u, 32, 0.01, c.t); } },
  ],
  fake_smile: [
    { f: (c) => { E(c, 'hall_lit'); H(c, 0.2, PZ, PI * (1 - sm(0, 1, c.tl)), { face: 'neutral' }); c.hall.twin.visible = false; c.cam(V(0.4, 3.8, 0.0), V(0.3, 3.7, -0.8), V(0.2, 3.6, PZ), V(0.2, 3.6, PZ), c.u, 30, 0.008, c.t); } },
    { w: 1.3, f: (c) => { E(c, 'hall_lit'); H(c, 0.2, PZ, 0, { face: c.tl > 0.9 ? 'grin' : 'neutral' }); c.hall.twin.visible = false; c.cam(V(0.25, eyeH, -1.4), V(0.22, eyeH, -1.9), V(0.2, eyeH - 0.05, PZ), V(0.2, eyeH - 0.05, PZ), c.u, 24, 0.004, c.t); if (c.tl > 0.9 && c.tl < 1.0) c.fx.uniforms.uGlitch.value = 1; } },
  ],
  trapped: [
    { f: (c) => trappedShot(c, V(0.3, 3.5, -3.2), V(0.25, 3.5, -4.0), 30, true) },
    { f: (c) => trappedShot(c, V(0.3, eyeH, -3.8), V(0.3, eyeH, -4.3), 30, false) },
    { f: (c) => trappedShot(c, V(1.6, 4.4, 5.5), V(1.4, 4.2, 4.5), 40, true) },
  ],
  outro: [
    { f: (c) => outroShot(c, 0) }, { f: (c) => outroShot(c, 1) }, { f: (c) => outroShot(c, 2) },
  ],
};

// ---------- helpers ----------
function walkers(c) {
  c.st.folk.forEach((f, i) => { f.visible = true; f.position.set(i % 2 ? 6.5 : -6.5, 0.3, 6 - i * 10 + c.t * (i % 2 ? 1.3 : -1.3) % 20); f.rotation.y = i % 2 ? 0 : PI; c.pose(f, c.walkPose(c.t + i, 0.9)); });
}
function shopWave(c, delay, camP, camP2, look) {
  E(c, 'street_dusk');
  const f = c.st.folk[0], tw = c.st.folkTwin; f.visible = tw.visible = true;
  f.position.set(-7, 0.3, 6); f.rotation.y = -PI / 2; tw.position.set(-13.9, 0.3, 6); tw.rotation.y = PI / 2;
  const w = (t) => ({ ...(Math.floor(t / 1.6) % 2 === 0 && t > 0 ? wave(t) : {}), face: 'smile' });
  c.pose(f, w(c.tl)); c.pose(tw, w(c.tl - delay));
  c.cam(S(camP.x, camP.y, camP.z), S(camP2.x, camP2.y, camP2.z), S(look ? look.x : -10.4, look ? look.y : 3.5, look ? look.z : 6), S(look ? look.x : -10.4, look ? look.y : 3.5, look ? look.z : 6), c.u, 36, 0.015, c.t);
}
function steam(c) { c.kit.steam.forEach((s, i) => { const p = (c.t * 0.5 + i / 4) % 1; s.position.set(0.2 + Math.sin(p * 6 + i) * 0.15, 2.5 + p * 1.6, -3.2); s.material.opacity = 0.3 * (1 - p); s.scale.setScalar(1 + p * 2); }); }
function mirrorPeek(c) {
  E(c, 'hall_day'); H(c, 0.2, PZ, PI, { face: 'worried', hx: 0.1 }, { face: 'worried', hx: 0.1 });
  c.cam(V(0.6, eyeH, -4.1), V(0.5, eyeH, -4.5), mirrorFace(c), mirrorFace(c), c.u, 24, 0.008, c.t);
}
function windowPeek(c, twinStill, tface = 'neutral', pface = 'worried', glitch) {
  E(c, 'street_dusk'); const p = c.st.pat, tw = c.st.twin; p.visible = tw.visible = true;
  p.position.set(-7, 0.3, 6); p.rotation.y = -PI / 2; c.pose(p, { face: pface, hx: 0.05 });
  tw.position.set(-13.9, 0.3, 6); tw.rotation.y = PI / 2; c.pose(tw, { face: tface });
  c.cam(S(-4.6, 3.9, 8.0), S(-5.4, 3.8, 7.4), S(-13.9, 3.6, 6), S(-13.9, 3.6, 6), c.u, twinStill ? 22 : 30, 0.01, c.t);
  if (glitch && c.tl > 0.2 && c.tl < 0.45) c.fx.uniforms.uGlitch.value = 0.8;
}
function bus(c, k) {
  E(c, 'street_dusk'); const b = c.st.bus; b.visible = true; c.st.busTwin.visible = true;
  const p = c.st.pat; p.visible = true; p.position.set(-6.2, 0.3, 2); p.rotation.y = PI / 2; c.pose(p, { face: k === 2 ? 'scared' : 'worried' });
  const bt = c.st.busTwin; bt.rotation.y = -PI / 2; c.pose(bt, { ...wave(c.t), face: 'grin' });
  if (k === 0) { b.position.set(-2.6, 0, -20 + c.tl * 8); c.cam(S(-7.5, 3.6, 5.5), S(-7.4, 3.6, 5.0), S(-2.6, 3, -6 + c.tl * 4), S(-2.6, 3, 0), c.u, 40, 0.02, c.t); }
  if (k === 1) { b.position.set(-2.6, 0, 2); c.cam(S(-9.5, 3.6, 5.0), S(-9.2, 3.5, 4.4), S(-4.2, 3.3, 2), S(-4.2, 3.3, 2), c.u, 34, 0.01, c.t); }
  if (k === 2) { b.position.set(-2.6, 0, 2 - c.tl * c.tl * 4); bt.rotation.y = -PI / 2 + 0.5; c.cam(S(-8.5, 4.0, 6), S(-8.3, 3.9, 5.2), S(-2.6, 2.8, 2 - c.tl * 4), S(-2.6, 2.8, -6), c.u, 36, 0.015, c.t); }
}
function blackout(c, p0, p1, look) {
  E(c, 'street_night');
  const front = 40 - c.lt * 40; // lights die in a wave rushing toward camera
  c.st.windows.forEach((w) => (w.m.emissiveIntensity = w.z < front - 60 ? 0 : w.base));
  c.st.lamps.forEach((l) => (l.m.emissiveIntensity = l.z < front - 60 ? 0 : 5));
  const off = c.lt > 2.0; c.st.lampLights.forEach((l) => (l.intensity = off ? 0 : 30));
  c.st.sign.material.emissiveIntensity = off ? 0 : 2.5 * (Math.sin(c.t * 40) > 0 ? 1 : 0.2); c.st.shopLight.intensity = off ? 0 : 6;
  c.cam(p0, p1, look, look, c.u, 50, 0.02, c.t);
  c.fx.uniforms.uFade.value = off ? 0.25 : 0;
}
function dontText(c) { c.hall.fog.set(1, "DON'T\nTURN\nAROUND", 1); }
function mirrorWrite(c, p0, p1, fov) {
  E(c, 'hall_night', { glow: 14 });
  const fog = sm(0, 0.6, c.lt), rev = sm(1.2, Math.max(1.3, c.line.end - c.line.start - 0.3), c.lt);
  c.hall.fog.set(fog, "DON'T\nTURN\nAROUND", rev);
  const wr = Math.sin(c.t * 14) * 0.12;
  H(c, 0.2, PZ, PI, { rax: -1.0, face: 'scared' }, { face: 'blank', rax: -1.5 + wr, raz: -0.3 + Math.cos(c.t * 10) * 0.12 });
  c.cam(p0, p1, V(0, 2.9, -6), V(0, 2.6, -6), c.u, fov, 0.008, c.t);
}
function stepsShake(c) { const s = Math.max(0, Math.sin(c.t * 3.2)) ** 20; c.camera.position.y -= s * 0.03; c.fx.uniforms.uVig.value = 1.3 + s * 0.3; }
function thingShot(c, z, p0, p1, look, fov) {
  E(c, 'hall_night', { glow: 10 }); dontText(c);
  H(c, 0.2, PZ, PI, { rax: -1.0, face: 'terror' });
  c.hall.moon.intensity = 120; c.hall.moon.target.position.set(0, 1.5, 8); c.hall.thing.visible = true; c.hall.thing.position.set(0, 0, z); c.hall.shM.opacity = 0.9;
  c.cam(p0, p1, look, look, c.u, fov, 0.02, c.t); stepsShake(c);
}
function trappedShot(c, p0, p1, fov, fakeVisible) {
  E(c, 'hall_lit', { glow: 6 });
  const bang = Math.max(0, Math.sin(c.t * 7));
  // the fake walks away toward the kitchen; the real Patryk is inside the glass, pounding
  H(c, 0.2, PZ + c.tl * 1.4, 0, { ...c.walkPose(c.t, 0.6, 0.35), face: 'grin' }, { face: 'terror', lax: -1.7 - bang * 0.4, rax: -1.7 - (1 - bang) * 0.4, tx: -0.1 }, [0.2, -5.0, PI]);
  c.hall.pat.visible = fakeVisible;
  c.cam(p0, p1, V(0.1, 3.4, -7.2), V(0.1, 3.4, -7.2), c.u, fov, 0.008, c.t);
  c.fx.uniforms.uDesat.value = 0.35;
}
function outroShot(c, k) {
  E(c, 'hall_lit', { glow: 6 });
  const bang = Math.max(0, Math.sin(c.t * 7));
  H(c, 0.2, -1.5, 0, { face: k === 2 ? 'grin_glow' : 'grin', hz: 0.12 }, { face: 'terror', lax: -1.7 - bang * 0.4, rax: -1.7 - (1 - bang) * 0.4 }, [0.2, -5.0, PI]);
  if (k === 0) c.cam(V(0.6, 3.8, 3.2), V(0.4, 3.75, 2.2), V(0.1, 3.4, -2.5), V(0.1, 3.4, -2.5), c.u, 34, 0.006, c.t);
  if (k === 1) c.cam(V(0.5, 3.8, 1.6), V(0.4, 3.75, 1.3), V(0.2, 3.6, -1.5), V(0.2, 3.6, -1.5), c.u, 26, 0.004, c.t);
  if (k === 2) { c.cam(V(0.22, eyeH, 1.4), V(0.21, eyeH, 1.0), V(0.2, eyeH, -1.5), V(0.2, eyeH, -1.5), c.u, 34, 0.003, c.t); c.fx.uniforms.uGlitch.value = c.u > 0.85 ? 1 : 0; c.fx.uniforms.uFade.value = sm(0.9, 1, c.u); }
  c.fx.uniforms.uVig.value = 1.4;
}
