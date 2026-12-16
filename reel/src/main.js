import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { pose, walkPose } from './avatar.js';
import { makeHall, makeKitchen, makeStreet, M } from './world.js';
import { SHOTS } from './shots.js';

const q = new URLSearchParams(location.search);
const W = +(q.get('w') || 1080), H = +(q.get('h') || 1920);
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.style.margin = 0; document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, W / H, 0.05, 800);
const hemi = new THREE.HemisphereLight('#8a90b0', '#201818', 0.2); scene.add(hemi);

const hall = makeHall(scene), kit = makeKitchen(scene), st = makeStreet(scene);

const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, rt);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.5, 0.5, 0.9); composer.addPass(bloom);
composer.addPass(new OutputPass());
const fx = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uVig: { value: 1 }, uGrain: { value: 0.06 }, uChroma: { value: 0.0015 }, uFade: { value: 0 }, uFlash: { value: 0 }, uDesat: { value: 0 }, uGlitch: { value: 0 }, uTint: { value: new THREE.Color(1, 1, 1) } },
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

// ---------- environment presets ----------
const ENV = {
  hall_day: { set: 'hall', fog: ['#3a2a22', 0.025], bg: '#1a1210', hemi: 0.9, sun: 160, warm: 12, flash: 0, glow: 0, exp: 1.0 },
  hall_night: { set: 'hall', fog: ['#020305', 0.05], bg: '#000000', hemi: 0.14, sun: 0, warm: 0, flash: 140, glow: 0, exp: 1.15 },
  hall_lit: { set: 'hall', fog: ['#2a1d16', 0.03], bg: '#120c0a', hemi: 0.35, sun: 0, warm: 11, flash: 0, glow: 0, exp: 1.0 },
  kitchen: { set: 'kit', fog: ['#3a2418', 0.02], bg: '#1a100a', hemi: 0.45, exp: 1.0 },
  street_dusk: { set: 'street', fog: ['#7a4a6a', 0.012], bg: '#2a1a40', hemi: 0.6, sky: 1, exp: 1.0 },
  street_night: { set: 'street', fog: ['#0a0a18', 0.03], bg: '#05050c', hemi: 0.12, sky: 0.3, exp: 1.1 },
};
let curEnv = null;
function env(name, o = {}) {
  const e = { ...ENV[name], ...o }; curEnv = e;
  hall.real.visible = hall.twinG.visible = e.set === 'hall';
  kit.g.visible = e.set === 'kit'; st.g.visible = e.set === 'street';
  scene.fog = new THREE.FogExp2(e.fog[0], e.fog[1]); scene.background = new THREE.Color(e.bg);
  hemi.intensity = e.hemi; renderer.toneMappingExposure = e.exp;
  const inHall = e.set === 'hall';
  hall.sun.intensity = hall.sunT.intensity = inHall ? e.sun : 0;
  hall.hallWarm.concat(hall.hallWarmT).forEach((l) => (l.intensity = inHall ? e.warm : 0));
  [...hall.R.sconces, ...hall.T.sconces, hall.R.ceilLamp, hall.T.ceilLamp].forEach((m) => (m.material.emissiveIntensity = inHall && e.warm > 0 ? 3 : 0.02));
  hall.R.win.material.emissiveIntensity = hall.T.win.material.emissiveIntensity = name === 'hall_day' ? 1.2 : 0.03;
  hall.flash.sp.intensity = inHall ? e.flash : 0; hall.tflash.sp.intensity = inHall ? e.flash * 0.6 : 0;
  hall.flash.lens.material.emissiveIntensity = e.flash ? 2.5 : 0; hall.tflash.lens.material.emissiveIntensity = e.flash ? 2.5 : 0;
  hall.flash.torch.visible = hall.flash.lens.visible = hall.tflash.torch.visible = hall.tflash.lens.visible = !!e.flash || !!e.torch;
  hall.moon.intensity = inHall && name === 'hall_night' ? 60 : 0; hall.moon.target.position.set(1.5, 0, 3.5);
  hall.mirrorGlow.intensity = inHall ? e.glow : 0; hall.mirrorSpill.intensity = inHall ? e.glow * 0.7 : 0;
  hall.frame.emissive.set(inHall && e.glow ? '#3a6a80' : '#000'); hall.frame.emissiveIntensity = e.glow ? Math.min(1, e.glow / 20) : 0;
  hall.twin.visible = true; hall.thing.visible = false; hall.shM.opacity = 0;
  if (e.set === 'street') {
    st.sky.material.uniforms.k.value = e.sky; st.dusk.intensity = e.sky > 0.5 ? 1.4 : 0.05;
    st.windows.forEach((w) => (w.m.emissiveIntensity = w.base));
    st.lamps.forEach((l) => (l.m.emissiveIntensity = 5)); st.lampLights.forEach((l) => (l.intensity = 40));
    st.sign.material.emissiveIntensity = 1.2; st.shopLight.intensity = 6;
  }
  hall.fog.set(0, '', 0);
  for (const k in FXD) fx.uniforms[k].value = FXD[k];
  fx.uniforms.uTint.value.set(1, 1, 1);
}
const FXD = { uVig: 1, uGrain: 0.06, uChroma: 0.0015, uFade: 0, uFlash: 0, uDesat: 0, uGlitch: 0 };

// ---------- camera ----------
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ease = (u) => u * u * (3 - 2 * u);
const n1 = (t, s) => Math.sin(t * 1.3 + s) * 0.6 + Math.sin(t * 2.7 + s * 2) * 0.3 + Math.sin(t * 5.1 + s * 3) * 0.1;
function cam(p0, p1, l0, l1, u, fov = 45, shake = 0.02, t = 0) {
  const e = ease(u);
  camera.position.lerpVectors(p0, p1, e);
  const l = new THREE.Vector3().lerpVectors(l0, l1, e);
  camera.position.x += n1(t, 1) * shake; camera.position.y += n1(t, 2) * shake;
  l.x += n1(t, 3) * shake * 1.5; l.y += n1(t, 4) * shake * 1.5;
  camera.fov = Math.min(68, 2 * Math.atan(Math.tan((fov * Math.PI) / 360) / camera.aspect) * 180 / Math.PI); camera.updateProjectionMatrix(); camera.lookAt(l);
}

// ---------- timeline ----------
let TIMING = null;
const ctx = { THREE, V, cam, env, hall, kit, st, fx, pose, walkPose, M, camera, scene };
function buildTimeline() {
  const segs = [];
  TIMING.lines.forEach((L, i) => {
    const s = L.start, e = i + 1 < TIMING.lines.length ? TIMING.lines[i + 1].start : TIMING.total;
    const variants = SHOTS[L.shot]; if (!variants) throw new Error('no shot ' + L.shot);
    const dur = e - s, n = Math.max(variants.length, Math.ceil(dur / 2.6));
    // proportional split, but allow variants to weight their share
    const wts = Array.from({ length: n }, (_, k) => variants[k % variants.length].w || 1), sw = wts.reduce((a, b) => a + b);
    let acc = s;
    for (let k = 0; k < n; k++) { const d = (dur * wts[k]) / sw; segs.push({ s: acc, e: acc + d, line: L, k, rep: Math.floor(k / variants.length), f: variants[k % variants.length] }); acc += d; }
  });
  return segs;
}
let SEGS = null;
window.setup = (timing) => { TIMING = timing; SEGS = buildTimeline(); ctx.timing = TIMING; return SEGS.length; };
window.renderAt = (t) => {
  const seg = SEGS.find((g) => t >= g.s && t < g.e) || SEGS[SEGS.length - 1];
  const u = Math.min(1, (t - seg.s) / (seg.e - seg.s));
  const lt = t - seg.line.start;
  fx.uniforms.uTime.value = t;
  seg.f.f({ ...ctx, u, t, lt, tl: t - seg.s, dur: seg.e - seg.s, k: seg.k, rep: seg.rep, line: seg.line, word: (i) => seg.line.words[i] });
  // global cut micro-flash for energy
  const since = t - seg.s; if (since < 0.06) fx.uniforms.uFade.value = Math.max(fx.uniforms.uFade.value, 0.35);
  composer.render();
};
window.ready = true;
