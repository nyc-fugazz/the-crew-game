import * as THREE from 'three';
const memo = {}; const once = (k, f) => () => (memo[k] ??= f());
export function canvasTex(w, h, draw, { srgb = true, repeat, aniso = 4 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); } t.anisotropy = aniso; return t;
}
// tileable height function -> normal map
export function normalFrom(size, h, strength, repeat = [1, 1]) {
  const H = new Float32Array(size * size); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) H[y * size + x] = h(x / size, y / size, x, y);
  return canvasTex(size, size, (g) => {
    const im = g.createImageData(size, size), at = (x, y) => H[((y + size) % size) * size + (x + size) % size];
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { let a = (at(x - 1, y) - at(x + 1, y)) * strength, b = (at(x, y + 1) - at(x, y - 1)) * strength; const l = Math.hypot(a, b, 1), i = (y * size + x) * 4; im.data[i] = (a / l * .5 + .5) * 255; im.data[i + 1] = (b / l * .5 + .5) * 255; im.data[i + 2] = (1 / l * .5 + .5) * 255; im.data[i + 3] = 255; }
    g.putImageData(im, 0, 0);
  }, { srgb: false, repeat });
}
const T = Math.PI * 2, grid = Array.from({ length: 4096 }, () => Math.random());
export function vnoise(x, y, p) { const xi = Math.floor(x), yi = Math.floor(y), f = x - xi, g = y - yi, m = (a, b) => grid[(((a % p) + p) % p) * 61 + (((b % p) + p) % p) * 7 & 4095], s = f * f * (3 - 2 * f), t = g * g * (3 - 2 * g); return (m(xi, yi) * (1 - s) + m(xi + 1, yi) * s) * (1 - t) + (m(xi, yi + 1) * (1 - s) + m(xi + 1, yi + 1) * s) * t; }
export const clothNormal = once('cloth', () => normalFrom(128, (u, v) => Math.sin(u * T * 32) * Math.sin(v * T * 32) * .5 + vnoise(u * 8, v * 8, 8) * .8, 1.1, [5, 5]));
export const skinNormal = once('skin', () => normalFrom(128, (u, v) => vnoise(u * 48, v * 48, 48) * .7 + vnoise(u * 16, v * 16, 16) * .5, 1.2, [9, 9]));
export const hairNormal = once('hair', () => normalFrom(128, (u, v) => vnoise(u * 64 + Math.sin(v * T) * 1.5, v * 4, 64) + .5 * vnoise(u * 32, v * 2, 32), 1.6, [5, 3]));
export const tropical = once('tropical', () => canvasTex(512, 512, (g, w) => {
  g.fillStyle = '#7fe02c'; g.fillRect(0, 0, w, w);
  const leaf = (x, y, r, a, c) => { for (const ox of [-w, 0, w]) for (const oy of [-w, 0, w]) { g.save(); g.translate(x + ox, y + oy); g.rotate(a); g.fillStyle = c; for (let i = -4; i <= 4; i++) { g.save(); g.rotate(i * .3); g.beginPath(); g.ellipse(0, -r * .55, r * .10, r * (.55 - Math.abs(i) * .05), 0, 0, 7); g.fill(); g.restore(); } g.restore(); } };
  for (let i = 0; i < 13; i++) leaf((i * 197) % w, (i * 311) % w, 74 + (i % 3) * 18, i * 2.4, ['#1f8a3a', '#0f6b3a', '#e9ffd0', '#c6f55a'][i % 4]);
  for (let i = 0; i < 9; i++) { const x = (i * 263 + 60) % (w - 60) + 20, y = (i * 173 + 90) % (w - 60) + 20; for (let p = 0; p < 5; p++) { g.fillStyle = '#ff5fa2'; g.beginPath(); g.ellipse(x + Math.cos(p * 1.257) * 15, y + Math.sin(p * 1.257) * 15, 15, 11, p * 1.257, 0, 7); g.fill(); } g.fillStyle = '#ffd34d'; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); }
}, { repeat: [.9, .9] }));
export const glow = once('glow', () => canvasTex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }));
export const planks = once('planks', () => canvasTex(1024, 1024, (g, w) => {
  const n = 8, pw = w / n; for (let i = 0; i < n; i++) { const s = 60 + (i * 37 % 26); g.fillStyle = `rgb(${s + 48},${s + 20},${s - 4})`; g.fillRect(i * pw, 0, pw, w); for (let k = 0; k < 90; k++) { g.strokeStyle = `rgba(${k % 2 ? 20 : 190},${k % 2 ? 10 : 140},${k % 2 ? 4 : 100},.06)`; g.lineWidth = 1 + Math.random() * 2; const x = i * pw + Math.random() * pw; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 6, w * .3, x - 6, w * .6, x, w); g.stroke(); } g.fillStyle = 'rgba(0,0,0,.75)'; g.fillRect(i * pw, 0, 4, w); const j = (i * 389) % w; g.fillRect(i * pw, j, pw, 4); g.fillStyle = 'rgba(30,20,15,.8)'; for (const y of [j - 14, j + 18]) for (const x of [16, pw - 16]) { g.beginPath(); g.arc(i * pw + x, y, 3, 0, 7); g.fill(); } }
}, { repeat: [5, 9], aniso: 8 }));
export const planksN = once('planksN', () => normalFrom(256, (u, v) => { const f = (u * 8) % 1; return (f < .05 || f > .97 ? 0 : 1) * 1.6 + vnoise(u * 64, v * 4, 64) * .5; }, 1.2, [5, 9]));
export const waterN = once('waterN', () => normalFrom(256, (u, v) => vnoise(u * 8, v * 8, 8) + .5 * vnoise(u * 16 + 3, v * 16, 16) + .25 * vnoise(u * 32, v * 32, 32), 5, [14, 14]));
export function sign(text, { w = 1024, h = 256, color = '#fff', font = 'Anton', size = 190, stroke } = {}) { return canvasTex(w, h, (g) => { g.clearRect(0, 0, w, h); g.font = `${size}px ${font}, Impact, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = color; g.shadowBlur = 34; if (stroke) { g.strokeStyle = stroke; g.lineWidth = 14; g.strokeText(text, w / 2, h / 2 + 8, w - 50); } g.fillStyle = '#fff'; g.fillText(text, w / 2, h / 2 + 8, w - 50); g.shadowBlur = 12; g.fillText(text, w / 2, h / 2 + 8, w - 50); }); }
