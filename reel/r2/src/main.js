import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { pose, walkPose, makeAvatar, MOM } from '../../src/avatar.js';
import { makeKitchen } from '../../src/world.js';
import { makeSquare, makeBedroom, makeTowerIn, addBackKey } from './world2.js';
import { SHOTS } from './shots.js';

const q = new URLSearchParams(location.search);
const W = +(q.get('w') || 1080), H = +(q.get('h') || 1920);
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.style.margin = 0; document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, W / H, 0.05, 800); scene.add(camera);
const eyeL = new THREE.PointLight('#ffd8b8', 6, 14, 1.8); eyeL.position.set(0.8, 0.6, 0); camera.add(eyeL);
const sq = makeSquare(scene), bed = makeBedroom(scene), tw = makeTowerIn(scene), kit = makeKitchen(scene);
// kitchen extras: a glass of water in mom's hand, Patryk (little) in the kitchen
const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.42, 16), new THREE.MeshPhysicalMaterial({ color: '#cfe8ff', transparent: true, opacity: 0.55, roughness: 0.05 }));
glass.position.set(0, -1.62, 0.25); kit.mom.userData.arms[1].add(glass);
const kpat = makeAvatar({ goggles: true, freckles: true, stripes: true, patch: true, gloves: true }); kit.g.add(kpat);
// move the kitchen pendant away from mom's head (it blew out her face)
kit.bulb.position.set(2.6, 4.7, 0.6); kit.pl.position.set(2.6, 4.4, 0.6);
kit.g.children.forEach((o) => { if (o.geometry && o.geometry.type === 'ConeGeometry') o.position.set(2.6, 4.95, 0.6); });

const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, rt);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.55, 0.5, 0.85); composer.addPass(bloom);
composer.addPass(new OutputPass());
const fx = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uVig: { value: 1 }, uGrain: { value: 0.05 }, uChroma: { value: 0.0015 }, uFade: { value: 0 }, uFlash: { value: 0 }, uDesat: { value: 0 }, uGlitch: { value: 0 }, uTint: { value: new THREE.Color(1, 1, 1) } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime,uVig,uGrain,uChroma,uFade,uFlash,uDesat,uGlitch; uniform vec3 uTint; varying vec2 vUv;
  float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
  void main(){
    vec2 uv=vUv;
    if(uGlitch>0.){ float band=floor(uv.y*40.+uTime*30.); float r=h(vec2(band,floor(uTime*24.))); if(r<uGlitch*0.5) uv.x+= (h(vec2(band,2.))-.5)*0.12*uGlitch; }
    vec2 d=uv-.5; float c=uChroma*(1.+uGlitch*6.);
    vec3 col=vec3(texture2D(tDiffuse,uv+d*c*8.).r, texture2D(tDiffuse,uv).g, texture2D(tDiffuse,uv-d*c*8.).b);
    float l=dot(col,vec3(.299,.587,.114)); col=mix(col,vec3(l),uDesat); col*=uTint;
    float v=smoothstep(0.95,0.25,length(d*vec2(1.,0.75))); col*=mix(1.,v,uVig);
    col+= (h(uv*vec2(1080.,1920.)+fract(uTime)*91.)-.5)*uGrain;
    col=mix(col,vec3(0.),uFade); col=mix(col,vec3(1.),uFlash);
    gl_FragColor=vec4(col,1.);
  }`
});
composer.addPass(fx);
const FXD = { uVig: 1, uGrain: 0.05, uChroma: 0.0015, uFade: 0, uFlash: 0, uDesat: 0, uGlitch: 0 };

const ENV = {
  square: { set: 'sq', fog: ['#151a2e', 0.016], bg: '#05060f', exp: 1.05, eye: 4 },
  bedroom: { set: 'bed', fog: ['#0a0e1a', 0.02], bg: '#05060f', exp: 1.1, eye: 5 },
  kitchen: { set: 'kit', fog: ['#2a1a12', 0.02], bg: '#120a06', exp: 0.95, eye: 2 },
  tower: { set: 'tow', fog: ['#1a120a', 0.03], bg: '#0a0604', exp: 1.0, eye: 3 },
};
function env(name, o = {}) {
  const e = { ...ENV[name], ...o };
  sq.g.visible = e.set === 'sq'; bed.g.visible = e.set === 'bed'; tw.g.visible = e.set === 'tow'; kit.g.visible = e.set === 'kit';
  eyeL.intensity = e.eye; scene.fog = new THREE.FogExp2(e.fog[0], e.fog[1]); scene.background = new THREE.Color(e.bg); renderer.toneMappingExposure = e.exp;
  for (const k in FXD) fx.uniforms[k].value = FXD[k];
  fx.uniforms.uTint.value.set(1, 1, 1);
  if (e.frozen) { fx.uniforms.uDesat.value = 0.35 * e.frozen; fx.uniforms.uTint.value.setRGB(1 - 0.12 * e.frozen, 1 - 0.02 * e.frozen, 1 + 0.15 * e.frozen); }
  // reset characters
  for (const a of [sq.pat, sq.old, sq.friend, ...sq.folk, bed.pat, tw.pat, tw.old, kit.mom, kpat]) { a.visible = false; a.rotation.set(0, 0, 0); a.scale.setScalar(1); pose(a, { face: a === kit.mom ? 'mom_smile' : 'neutral' }); }
  sq.pat.userData.key.visible = false;
  sq.friend.visible = true; sq.friend.position.set(11, 0, 19); sq.friend.rotation.y = 0.4;
  kit.pl.intensity = 2.2; kit.fill.intensity = 3; kit.bulb.material.emissiveIntensity = 2;
}

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ease = (u) => u * u * (3 - 2 * u);
const n1 = (t, s) => Math.sin(t * 1.3 + s) * 0.6 + Math.sin(t * 2.7 + s * 2) * 0.3 + Math.sin(t * 5.1 + s * 3) * 0.1;
function cam(p0, p1, l0, l1, u, fov = 45, shake = 0.02, t = 0) {
  const e = ease(u);
  camera.position.lerpVectors(p0, p1, e);
  const l = new THREE.Vector3().lerpVectors(l0, l1, e);
  camera.position.x += n1(t, 1) * shake; camera.position.y += n1(t, 2) * shake;
  l.x += n1(t, 3) * shake * 1.5; l.y += n1(t, 4) * shake * 1.5;
  camera.fov = Math.min(70, 2 * Math.atan(Math.tan((fov * Math.PI) / 360) / camera.aspect) * 180 / Math.PI); camera.updateProjectionMatrix(); camera.lookAt(l);
}

let TIMING = null, SEGS = null;
const ctx = { THREE, V, cam, env, sq, bed, tw, kit, kpat, fx, pose, walkPose, camera, scene };
function buildTimeline() {
  const segs = [];
  TIMING.lines.forEach((L, i) => {
    const s = L.start, e = i + 1 < TIMING.lines.length ? TIMING.lines[i + 1].start : TIMING.total;
    const variants = SHOTS[L.shot]; if (!variants) throw new Error('no shot ' + L.shot);
    const dur = e - s, n = Math.max(variants.length, Math.ceil(dur / 2.4));
    const wts = Array.from({ length: n }, (_, k) => variants[k % variants.length].w || 1), sw = wts.reduce((a, b) => a + b);
    let acc = s;
    for (let k = 0; k < n; k++) { const d = (dur * wts[k]) / sw; segs.push({ s: acc, e: acc + d, line: L, k, rep: Math.floor(k / variants.length), f: variants[k % variants.length] }); acc += d; }
  });
  return segs;
}
window.segInfo = () => SEGS.map((s) => ({ s: s.s, e: s.e, shot: s.line.shot, k: s.k, rep: s.rep }));
window.setup = (timing) => { TIMING = timing; SEGS = buildTimeline(); ctx.timing = TIMING; return SEGS.length; };
window.renderAt = (t) => {
  const seg = SEGS.find((g) => t >= g.s && t < g.e) || SEGS[SEGS.length - 1];
  const u = Math.min(1, (t - seg.s) / (seg.e - seg.s));
  fx.uniforms.uTime.value = t;
  seg.f.f({ ...ctx, u, t, lt: t - seg.line.start, tl: t - seg.s, dur: seg.e - seg.s, k: seg.k, rep: seg.rep, line: seg.line, word: (i) => seg.line.words[i] });
  if (sq.g.visible) sq.clearNear(camera.position, 6);
  if (t - seg.s < 0.05) fx.uniforms.uFade.value = Math.max(fx.uniforms.uFade.value, 0.3);
  composer.render();
};
window.ready = true;
