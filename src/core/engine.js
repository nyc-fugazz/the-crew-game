import * as THREE from 'three';
import { save } from './save.js';
const canvas = document.getElementById('c');
export const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
export const camera = new THREE.PerspectiveCamera(50, 1, .08, 400);
export const stats = { fps: 60, ms: 16, low: 60, q: 0, frames: 0, hist: [] };
const maxDpr = Math.min(window.devicePixelRatio || 1, 2);
const STEPS = [1, .82, .68, .56]; let step = 0, cool = 3, shrink = false;
export const isPortrait = () => innerHeight > innerWidth;
export function resize() {
  const d = Math.max(.75, maxDpr * STEPS[step]);
  renderer.setPixelRatio(d); renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); engine.level?.resize?.();
}
export const engine = {
  level: null, paused: false, freeze: 0, slow: 1, slowT: 0, trauma: 0, time: 0,
  shake(a) { if (save.shake) this.trauma = Math.min(1, this.trauma + a); },
  hold(t) { this.freeze = Math.max(this.freeze, t); },
  slowmo(s, t) { this.slow = s; this.slowT = t; },
  set(l) { this.level?.dispose?.(); this.level = l; this.freeze = 0; this.slowT = 0; this.trauma = 0; this.paused = false; stats.hist.length = 0; cool = 3; },
};
const speed = +new URLSearchParams(location.search).get('speed') || 1; // testing only
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const raw = (now - last) / 1000; last = now; const real = Math.min(raw, .05) * speed;
  const L = engine.level; if (!L) return;
  if (shrink) { shrink = false; resize(); } // resizing wipes the canvas, so do it before drawing, never after
  if (!engine.paused) {
    engine.time += real;
    let dt = real; if (engine.freeze > 0) { engine.freeze -= real; dt = 0; } else if (engine.slowT > 0) { engine.slowT -= real; dt *= engine.slow; }
    engine.trauma = Math.max(0, engine.trauma - real * 1.7);
    L.update(dt, real);
  }
  const t2 = engine.paused ? 0 : engine.trauma ** 2, T = engine.time * 34;
  const ox = Math.sin(T * 1.1) * t2 * .16, oy = Math.sin(T * 1.37 + 2) * t2 * .14, oz = Math.sin(T * .93 + 4) * t2 * .07;
  camera.position.x += ox; camera.position.y += oy; camera.rotation.z += oz;
  renderer.render(L.scene, camera);
  camera.position.x -= ox; camera.position.y -= oy; camera.rotation.z -= oz;
  // frame-rate bookkeeping and automatic quality
  if (raw < .25) { const h = stats.hist; h.push(raw * 1000); if (h.length > 90) h.shift(); stats.frames++;
    cool -= raw; if (h.length === 90 && cool < 0) { const avg = h.reduce((a, b) => a + b) / 90; stats.ms = avg; stats.fps = 1000 / avg; if (avg > 19.5 && step < STEPS.length - 1) { step++; stats.q = step; cool = 2.5; h.length = 0; shrink = true; if (step === 2) L.lowPower?.(); } else cool = .5; } }
}
addEventListener('resize', resize); screen.orientation?.addEventListener?.('change', () => setTimeout(resize, 120));
resize(); requestAnimationFrame(frame);
