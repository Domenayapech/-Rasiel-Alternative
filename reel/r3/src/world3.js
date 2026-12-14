// Reel 3 additions on top of the reel-2 town square: feeling-clouds above heads,
// the giant storm cloud over the town, a rainbow, day/storm/sunset skies.
import * as THREE from 'three';
import { rbox, std, mesh, makeAvatar, MOM } from '../../src/avatar.js';
import { makeSquare, makeOld } from '../../r2/src/world2.js';

const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();

// ---------- small feeling-cloud above a head ----------
// modes: 'sun' (glows warm), 'rain' (grey + drops), 'storm' (dark + tiny lightning), 'calm' (white)
const CL = {
  calm: { c: '#f4f6fa', e: '#6a7080', ei: 0.25 },
  sun: { c: '#ffe8a0', e: '#ffa830', ei: 0.55 },
  rain: { c: '#8a93a3', e: '#1a2030', ei: 0.15 },
  storm: { c: '#4a4e5c', e: '#2a2440', ei: 0.2 },
};
export function addCloud(av, y = 5.4) {
  const g = new THREE.Group(); g.position.y = y; av.add(g);
  const mat = new THREE.MeshStandardMaterial({ color: '#fff', roughness: 1, emissive: '#000' });
  for (const [x, yy, z, r] of [[0, 0, 0, 0.55], [-0.55, -0.1, 0.05, 0.42], [0.55, -0.08, -0.05, 0.45], [0.2, 0.28, 0.1, 0.42], [-0.25, 0.22, -0.12, 0.38], [0.05, -0.15, 0.35, 0.36], [-0.1, -0.12, -0.35, 0.36]]) {
    const m = mesh(new THREE.SphereGeometry(r, 16, 12), mat, x, yy, z, g); m.castShadow = false;
  }
  const dropM = new THREE.MeshBasicMaterial({ color: '#9fc4ff', transparent: true, opacity: 0.85 });
  const drops = []; for (let i = 0; i < 10; i++) { const d = mesh(rbox(0.04, 0.22, 0.04, 0.015), dropM, (rnd() - 0.5) * 1.1, 0, (rnd() - 0.5) * 0.7, g); d.castShadow = false; drops.push([d, rnd()]); }
  const boltM = new THREE.MeshBasicMaterial({ color: '#fff6b0' });
  const bolt = new THREE.Group(); g.add(bolt);
  [[0, -0.45, 0.25], [0.1, -0.7, -0.5], [-0.05, -0.95, 0.4]].forEach(([x, yy, rz]) => { const s = mesh(rbox(0.06, 0.32, 0.06, 0.02), boltM, x, yy, 0, bolt); s.rotation.z = rz; s.castShadow = false; });
  const C = { g, mat, drops, bolt, mode: 'calm' };
  C.set = (mode, t = 0, ph = 0) => {
    C.mode = mode; g.visible = mode !== 'none'; if (mode === 'none') return;
    const p = CL[mode]; mat.color.set(p.c); mat.emissive.set(p.e); mat.emissiveIntensity = p.ei;
    g.position.y = y + Math.sin(t * 1.6 + ph) * 0.08; g.rotation.y = Math.sin(t * 0.5 + ph) * 0.2;
    const sc = mode === 'sun' ? 1 + Math.sin(t * 3 + ph) * 0.04 : 1; g.scale.setScalar(sc);
    const wet = mode === 'rain' || mode === 'storm';
    drops.forEach(([d, o]) => { d.visible = wet; if (wet) { const u = (t * 1.6 + o) % 1; d.position.y = -0.4 - u * 1.0; d.material.opacity = 0.85 * (1 - u * 0.6); } });
    const flash = mode === 'storm' && ((t * 2.3 + ph) % 1) < 0.12;
    bolt.visible = flash; if (flash) { mat.emissive.set('#c8c0ff'); mat.emissiveIntensity = 1.2; }
  };
  C.set('calm');
  return C;
}

// ---------- the giant storm cloud ----------
export function makeStorm(parent) {
  const g = new THREE.Group(); parent.add(g);
  const mat = new THREE.MeshStandardMaterial({ color: '#5a5e6a', roughness: 1, emissive: '#000', fog: true });
  const puffs = [];
  for (let i = 0; i < 70; i++) {
    const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 30;
    const s = 7 + rnd() * 8;
    const m = mesh(new THREE.SphereGeometry(1, 18, 12), mat, Math.cos(a) * r, (rnd() - 0.5) * 6 - (r < 15 ? 3 : 0), Math.sin(a) * r, g);
    m.scale.set(s, s * 0.62, s); m.castShadow = false; m.receiveShadow = false; puffs.push(m);
  }
  // lightning: zigzag of glowing segments down from the cloud
  const boltM = new THREE.MeshBasicMaterial({ color: '#eef0ff' });
  const bolt = new THREE.Group(); g.add(bolt);
  let x = 4, y = -6;
  for (let i = 0; i < 9; i++) { const nx = x + (rnd() - 0.5) * 7, ny = y - 6; const len = Math.hypot(nx - x, ny - y); const s = mesh(new THREE.BoxGeometry(0.35, len, 0.35), boltM, (x + nx) / 2, (y + ny) / 2, 0, bolt); s.rotation.z = Math.atan2(nx - x, -(ny - y)) * -1; s.castShadow = false; x = nx; y = ny; }
  const flashL = new THREE.PointLight('#c8d0ff', 0, 200, 0.6); flashL.position.set(0, -10, 10); g.add(flashL);
  const S = { g, mat, bolt, flashL, puffs };
  // grow: 0..1 size, dark: 0..1, flash: 0..1
  S.set = ({ x = 0, z = -6, y = 62, grow = 1, dark = 0.6, flash = 0, t = 0, vis = true } = {}) => {
    g.visible = vis; if (!vis) { flashL.intensity = 0; return; }
    g.position.set(x, y, z); g.scale.setScalar(0.25 + grow * 0.75);
    g.rotation.y = t * 0.02;
    mat.color.setRGB(0.66 - dark * 0.34, 0.68 - dark * 0.34, 0.75 - dark * 0.34);
    mat.emissive.setRGB(0.05 + flash * 0.55, 0.055 + flash * 0.55, 0.075 + flash * 0.7); mat.emissiveIntensity = 1;
    bolt.visible = flash > 0.5; flashL.intensity = flash * 900;
  };
  S.set({ vis: false });
  return S;
}

// ---------- rainbow ----------
export function makeRainbow(parent) {
  const geo = new THREE.RingGeometry(78, 92, 96, 1, 0, Math.PI);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
    uniforms: { uO: { value: 0.7 } },
    vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float uO; varying vec3 vP;
      vec3 hue(float h){ return clamp(abs(mod(h*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.); }
      void main(){ float r=(length(vP.xy)-78.)/14.; float edge=smoothstep(0.,.12,r)*smoothstep(1.,.88,r);
        float fadeLow=smoothstep(0.,18.,vP.y);
        gl_FragColor=vec4(hue(0.02+r*0.75)*1.1, uO*edge*fadeLow); }`,
  });
  const m = new THREE.Mesh(geo, mat); m.position.set(0, -6, -120); parent.add(m);
  return { m, set(o) { m.visible = o > 0.01; mat.uniforms.uO.value = o; } };
}

// ---------- the whole set ----------
export function makeTown(scene) {
  const sq = makeSquare(scene);
  // sky-cloud material (night-coloured in reel 2) -> recolour per sky preset
  const skyCloudMats = new Set();
  sq.g.traverse((m) => { if (m.isMesh && m.material && m.material.color && m.material.color.getHexString() === '2a2a44') skyCloudMats.add(m.material); });
  const moon = sq.g.children.find((m) => m.isMesh && m.geometry.type === 'SphereGeometry' && m.geometry.parameters.radius === 7);
  // clouds on everyone in the square
  const people = [sq.pat, sq.friend, ...sq.folk, sq.fryGuy, sq.old];
  const clouds = new Map(); people.forEach((p) => clouds.set(p, addCloud(p)));
  // mom in the square, and the weatherman (old man without the lantern, with a brass telescope)
  const mom = makeAvatar(MOM); sq.g.add(mom); clouds.set(mom, addCloud(mom)); mom.visible = false;
  const wm = sq.old; wm.userData.lantern.g.visible = false; wm.userData.lantern.light.intensity = 0;
  const scope = new THREE.Group(); scope.position.set(0, -1.5, 0.3); wm.userData.arms[1].add(scope);
  const brass = std('#c9a24a', { metalness: 0.9, roughness: 0.25 });
  const tube = mesh(new THREE.CylinderGeometry(0.12, 0.16, 1.4, 14), brass, 0, 0, 0.5, scope); tube.rotation.x = Math.PI / 2;
  // weather vane / anemometer on the tower top
  const vane = new THREE.Group(); vane.position.set(0, 49.2, -22); sq.g.add(vane);
  mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.4, 8), std('#222', { metalness: 0.7 }), 0, 0, 0, vane);
  const cups = new THREE.Group(); cups.position.y = 1.2; vane.add(cups);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; mesh(new THREE.SphereGeometry(0.3, 10, 8), brass, Math.cos(a) * 1, 0, Math.sin(a) * 1, cups); }
  const storm = makeStorm(sq.g);
  // a faint column of vapour from a head up into the storm (the reveal)
  const threadM = new THREE.MeshBasicMaterial({ color: '#c8dcff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const thread = new THREE.Mesh(new THREE.CylinderGeometry(3, 0.2, 1, 20, 1, true), threadM); thread.castShadow = false; sq.g.add(thread); thread.visible = false;
  const setThread = (x, z, y0, y1, o) => { thread.visible = o > 0.01; threadM.opacity = o * 0.3; thread.position.set(x, (y0 + y1) / 2, z); thread.scale.set(1, y1 - y0, 1); };
  const rainbow = makeRainbow(sq.g);
  const sun = new THREE.DirectionalLight('#fff0d8', 0); sun.position.set(40, 70, 50); sun.target.position.set(0, 0, 0); sq.g.add(sun, sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, far: 200 }); sun.shadow.bias = -0.0005;
  const ledgeL = new THREE.PointLight('#ffd8a8', 0, 30, 1.2); ledgeL.position.set(3, 36.5, -11); sq.g.add(ledgeL);
  const SKY = {
    day: { top: '#3f7fd0', mid: '#8fc0ea', bot: '#e6eef2', cl: '#ffffff', ce: '#8a9ab0', sun: 3.0, sunC: '#fff0d8', hemi: 1.4, moon: 0, lamps: 0, win: 0.15, fog: ['#b8cce0', 0.006], exp: 1.2 },
    grey: { top: '#4a5260', mid: '#7a828e', bot: '#a8acb0', cl: '#9aa0aa', ce: '#30343c', sun: 0.9, sunC: '#d8e0ea', hemi: 0.9, moon: 0, lamps: 0, win: 0.6, fog: ['#7a828c', 0.012], exp: 1.0 },
    storm: { top: '#1c2030', mid: '#465064', bot: '#76808e', cl: '#4a505c', ce: '#14161c', sun: 0.45, sunC: '#a8b4c8', hemi: 0.8, moon: 0, lamps: 55, win: 1.4, fog: ['#2a2e36', 0.016], exp: 1.05 },
    sunset: { top: '#3a6ac0', mid: '#f0a870', bot: '#ffd8a0', cl: '#ffe6cc', ce: '#ff9a6a', sun: 2.4, sunC: '#ffc890', hemi: 1.0, moon: 0, lamps: 0, win: 0.4, fog: ['#f0c8a0', 0.006], exp: 1.0 },
  };
  const setSky = (k) => {
    const s = SKY[k], u = sq.sky.material.uniforms;
    u.top.value.set(s.top); u.mid.value.set(s.mid); u.bot.value.set(s.bot);
    skyCloudMats.forEach((m) => { m.color.set(s.cl); m.emissive.set(s.ce); });
    sun.intensity = s.sun; sun.color.set(s.sunC); sq.hemi.intensity = s.hemi;
    sq.moonL.intensity = 0; sq.moonL.castShadow = false; if (moon) moon.visible = false;
    sq.lampLights.forEach((l) => (l.intensity = s.lamps)); sq.lamps.forEach((m) => (m.emissiveIntensity = s.lamps ? 5 : 0.3));
    sq.windows.forEach((m) => (m.emissiveIntensity = s.win)); sq.porch.intensity = s.lamps ? 14 : 0; sq.faceLight.intensity = s.lamps ? 18 : 4;
    ledgeL.intensity = 0;
    return s;
  };
  return { ...sq, people, clouds, mom, wm, scope, vane, cups, storm, rainbow, sun, ledgeL, setSky, SKY, thread, setThread };
}
