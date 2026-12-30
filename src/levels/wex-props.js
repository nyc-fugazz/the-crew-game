import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTex } from '../core/textures.js';
const V2 = (x, y) => new THREE.Vector2(x, y);
export const M = (color, r = .5, m = 0, x = {}) => new THREE.MeshStandardMaterial({ color, roughness: r, metalness: m, ...x });
export const mesh = (g, m, p = [0, 0, 0], r = [0, 0, 0], s = 1) => { const o = new THREE.Mesh(g, m); o.position.set(...p); o.rotation.set(...r); typeof s === 'number' ? o.scale.setScalar(s) : o.scale.set(...s); o.castShadow = true; return o; };
const G = (...c) => { const g = new THREE.Group(); g.add(...c); return g; };
const sph = (r, w = 24, h = 16) => new THREE.SphereGeometry(r, w, h), cyl = (a, b, h, s = 20) => new THREE.CylinderGeometry(a, b, h, s), tor = (R, r, a = 12, b = 28, arc) => new THREE.TorusGeometry(R, r, a, b, arc);
const lathe = (pts, s = 28) => new THREE.LatheGeometry(pts.map((p) => V2(...p)), s);
export function shades(w = .3) { const m = M('#0a0a0c', .08, .8); const lens = new THREE.SphereGeometry(.5, 16, 10); return G(mesh(lens, m, [-w * .5, 0, 0], [0, 0, 0], [w * .86, w * .62, w * .16]), mesh(lens, m, [w * .5, 0, 0], [0, 0, 0], [w * .86, w * .62, w * .16]), mesh(new THREE.BoxGeometry(w * .3, w * .1, w * .1), m)); }
export function cheese() {
  const s = new THREE.Shape(); s.moveTo(-.28, 0); s.lineTo(.30, 0); s.lineTo(.30, .26); s.lineTo(-.28, .06); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: .28, bevelEnabled: true, bevelSize: .015, bevelThickness: .015, bevelSegments: 2 }); g.translate(0, -.1, -.14);
  const o = G(mesh(g, M('#ffb52e', .45))); const h = M('#c97a10', .7);
  for (const [x, y, r] of [[.1, .02, .045], [.2, .1, .035], [-.06, -.03, .03], [.02, .06, .02]]) o.add(mesh(sph(r, 12, 8), h, [x, y, .145], [0, 0, 0], [1, 1, .35]));
  const e = shades(.13); e.position.set(.12, .12, .17); o.add(e); return o;
}
const PROPS = {
  ball() { const t = canvasTex(256, 128, (g) => { ['#ff3b6b', '#ffffff', '#22b8ff', '#ffffff', '#ffd22e', '#ffffff'].forEach((c, i) => { g.fillStyle = c; g.fillRect(i * 42.7, 0, 43, 128); }); g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 9); g.fillRect(0, 119, 256, 9); }); return G(mesh(sph(.33, 32, 20), M('#fff', .22, 0, { map: t }))); },
  melon() { const t = canvasTex(256, 128, (g) => { g.fillStyle = '#2f7a2c'; g.fillRect(0, 0, 256, 128); g.strokeStyle = '#143f16'; g.lineWidth = 9; for (let i = 0; i < 9; i++) { g.beginPath(); for (let y = 0; y <= 128; y += 8) g.lineTo(i * 29 + Math.sin(y * .2 + i) * 6, y); g.stroke(); } }); return G(mesh(sph(.27, 28, 18), M('#fff', .35, 0, { map: t }), [0, 0, 0], [0, 0, .4], [1.18, 1, 1])); },
  sangria() { const glass = M('#ff5a6e', .06, 0, { transparent: true, opacity: .42 }), o = G(mesh(lathe([[0, -.24], [.13, -.24], [.17, -.1], [.15, .1], [.115, .2], [.14, .27]]), glass), mesh(cyl(.145, .125, .3), M('#8f0f2a', .15), [0, -.07, 0]), mesh(tor(.1, .016, 8, 18), glass, [.2, .02, 0])); for (let i = 0; i < 5; i++) o.add(mesh(cyl(.052, .052, .014, 14), M(i % 2 ? '#ff9a1f' : '#ffe14d', .5), [Math.cos(i * 1.3) * .075, .09 + i * .008, Math.sin(i * 1.3) * .075], [i, i * 2, 0])); return o; },
  paella() { const o = G(mesh(lathe([[0, -.03], [.34, -.03], [.4, .045], [.415, .045], [.35, -.045], [0, -.045]], 36), M('#17171a', .4, .85)), mesh(cyl(.37, .35, .035, 32), M('#f2b01e', .9), [0, .012, 0])); const pr = M('#ff6a3d', .4), mu = M('#15151d', .25), pe = M('#59b32d', .6); for (let i = 0; i < 7; i++) { const a = i * .9, r = .13 + (i % 3) * .07; o.add(mesh(tor(.05, .02, 8, 12, 3.9), pr, [Math.cos(a) * r, .05, Math.sin(a) * r], [Math.PI / 2, 0, a])); o.add(mesh(sph(.035, 10, 6), mu, [Math.cos(a + .5) * .27, .045, Math.sin(a + .5) * .27], [0, a, 0], [1.5, .6, .8])); o.add(mesh(sph(.014, 6, 5), pe, [Math.cos(a * 2) * .2, .042, Math.sin(a * 2) * .2])); } for (const s of [1, -1]) o.add(mesh(tor(.06, .012, 8, 14), M('#c9a24a', .3, .9), [s * .44, .03, 0], [Math.PI / 2, 0, 0])); o.rotation.x = .9; return G(o); },
  jamon() { const o = G(mesh(sph(.2, 24, 16), M('#7a2f22', .5), [0, .08, 0], [0, 0, 0], [1, 1.45, .8]), mesh(sph(.17, 20, 12), M('#e0a58c', .45), [.045, .12, .04], [0, 0, .1], [.95, 1.2, .8]), mesh(cyl(.045, .07, .34), M('#8a4a30', .6), [0, -.32, 0]), mesh(sph(.06, 14, 10), M('#1e1512', .4), [0, -.5, 0], [0, 0, 0], [1, 1.2, 1])); return G(o); },
  gull() { const w = M('#f4f4f2', .7), gr = M('#8d949e', .7), or = M('#ff9d1e', .5), o = G(mesh(sph(.17, 20, 14), w, [0, 0, 0], [0, 0, 0], [.8, .8, 1.6]), mesh(sph(.105, 18, 12), w, [0, .15, .24]), mesh(new THREE.ConeGeometry(.036, .16, 10), or, [0, .13, .39], [Math.PI / 2, 0, 0])); for (const s of [1, -1]) { o.add(mesh(sph(.026, 10, 8), M('#fff', .2), [s * .06, .2, .31]), mesh(sph(.012, 8, 6), M('#000', .2), [s * .065, .2, .333]), mesh(cyl(.01, .01, .12, 6), M('#111'), [s * .06, .25, .3], [0, 0, s * 1.05])); const wing = G(mesh(sph(.2, 16, 8), gr, [s * .26, 0, -.03], [0, 0, 0], [1.6, .12, .75])); wing.name = s > 0 ? 'wl' : 'wr'; o.add(wing); } const chip = mesh(new THREE.BoxGeometry(.02, .02, .17), M('#ffd34d', .7), [.02, .1, .45], [0, .9, 0]); o.add(chip); return G(o); },
  vinyl() { const t = canvasTex(256, 256, (g) => { g.fillStyle = '#0b0b0d'; g.fillRect(0, 0, 256, 256); for (let r = 48; r < 126; r += 3) { g.strokeStyle = r % 2 ? '#1d1d22' : '#050506'; g.beginPath(); g.arc(128, 128, r, 0, 7); g.stroke(); } g.fillStyle = '#7dff2a'; g.beginPath(); g.arc(128, 128, 42, 0, 7); g.fill(); g.fillStyle = '#111'; g.font = 'bold 21px sans-serif'; g.textAlign = 'center'; g.fillText('DJ ROMO', 128, 118); g.font = '14px sans-serif'; g.fillText('(unpaid)', 128, 150); }); const o = mesh(cyl(.33, .33, .012, 40), [M('#0b0b0d', .3), M('#fff', .28, .2, { map: t }), M('#fff', .28, .2, { map: t })]); o.rotation.x = 1.2; return G(o); },
  chair() { const w = M('#e9e4d8', .6), c = M('#19c4d8', .8), o = G(mesh(new THREE.BoxGeometry(.5, .05, .8), c), mesh(new THREE.BoxGeometry(.5, .05, .6), c, [0, .2, -.55], [.95, 0, 0])); for (const x of [-.27, .27]) { o.add(mesh(new THREE.BoxGeometry(.04, .06, .86), w, [x, 0, 0])); for (const z of [-.35, .35]) o.add(mesh(new THREE.BoxGeometry(.04, .3, .04), w, [x, -.15, z])); } o.scale.setScalar(.8); return G(o); },
  octo() { const m = M('#c13a72', .28), o = G(mesh(sph(.2, 24, 18), m, [0, .12, 0], [0, 0, 0], [1, 1.2, 1])); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; const c = new THREE.CatmullRomCurve3([[.08, 0], [.2, -.08], [.28, -.24], [.40, -.2]].map(([r, y]) => new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r))); o.add(mesh(new THREE.TubeGeometry(c, 10, .04, 8), m)); } const e = shades(.17); e.position.set(0, .15, .2); o.add(e); return G(o); },
  cooler() { return G(mesh(new THREE.BoxGeometry(.58, .32, .36), M('#e2342e', .45)), mesh(new THREE.BoxGeometry(.62, .09, .4), M('#f4f4f0', .5), [0, .2, 0]), mesh(tor(.17, .017, 8, 18, Math.PI), M('#f4f4f0', .5), [0, .24, 0]), mesh(sph(.05), M('#9fe8ff', .1), [.2, .27, .1])); },
  disco() { const o = mesh(new THREE.IcosahedronGeometry(.34, 4), M('#f6f8ff', .07, 1, { flatShading: true, envMapIntensity: 2.4 })); return G(o, mesh(cyl(.03, .05, .1), M('#999', .3, 1), [0, .36, 0])); },
  scooter() { const b = M('#7dff2a', .35, .2), k = M('#141416', .6), o = G(mesh(new THREE.BoxGeometry(.16, .05, .72), b), mesh(cyl(.02, .02, .95, 10), k, [0, .46, .4], [-.16, 0, 0]), mesh(cyl(.018, .018, .46, 10), k, [0, .93, .33], [0, 0, Math.PI / 2])); for (const z of [-.4, .44]) o.add(mesh(tor(.09, .035, 10, 20), k, [0, -.06, z], [0, Math.PI / 2, 0])); return G(o); },
  shots() { const o = G(mesh(cyl(.36, .34, .03, 32), M('#d9dde2', .2, 1))); ['#ff5fa2', '#7dff2a', '#ffd34d', '#35d0ff', '#ff8a2a'].forEach((c, i) => { const a = i * 1.257, p = [Math.cos(a) * .2, .09, Math.sin(a) * .2]; o.add(mesh(cyl(.045, .034, .12, 14), M(c, .1, 0, { emissive: c, emissiveIntensity: .7 }), p)); }); o.rotation.x = .3; return G(o); },
};
const cache = {};
export function prop(k) { cache[k] ??= PROPS[k](); return cache[k].clone(true); }
export const KIND = {
  ball: { snd: 'boing', spin: 5 }, melon: { snd: 'splat', spin: 4 }, sangria: { snd: 'splat', spin: 3, col: '#b01233' }, paella: { snd: 'bonk', spin: 6, col: '#f2b01e' }, jamon: { snd: 'bonk', spin: 8 }, gull: { snd: 'honk', spin: 0, col: '#ffffff' }, vinyl: { snd: 'bonk', spin: 14 },
  chair: { snd: 'bonk', spin: 5 }, octo: { snd: 'splat', spin: 3, col: '#c13a72' }, cooler: { snd: 'bonk', spin: 4 }, disco: { snd: 'bonk', spin: 3 }, scooter: { snd: 'honk', spin: 1.4 }, shots: { snd: 'pickup', spin: 0, free: true },
};
// Flamenco the inflatable flamingo: neck is posed each frame from a curve
export class Flamingo {
  constructor() {
    this.root = new THREE.Group(); const pink = M('#ff4f9a', .2, 0, { emissive: '#ff2f86', emissiveIntensity: .12 }), hot = M('#ff86bb', .22), wh = M('#fff4f8', .25), bk = M('#101014', .2);
    this.root.add(mesh(tor(1.9, .72, 20, 44), pink, [0, .7, 0], [Math.PI / 2, 0, 0]));
    for (const s of [1, -1]) this.root.add(mesh(sph(1, 24, 14), hot, [s * 2.15, 1.25, -.4], [.25, 0, s * -.45], [.4, .75, 1.4]));
    this.root.add(mesh(sph(.7, 20, 14), hot, [0, 1.4, -2.3], [.7, 0, 0], [.8, .5, 1.2]));
    this.N = 17; this.neck = new THREE.InstancedMesh(sph(.5, 22, 16), pink, this.N); this.neck.castShadow = true; this.neck.frustumCulled = false; this.root.add(this.neck);
    const h = this.head = new THREE.Group(); h.add(mesh(sph(.62, 28, 20), pink, [0, 0, 0], [0, 0, 0], [.95, .95, 1.1]), mesh(sph(.4, 22, 16), wh, [0, -.1, .62], [.35, 0, 0], [.72, .62, 1.1]), mesh(sph(.27, 20, 14), bk, [0, -.34, 1.0], [1.0, 0, 0], [.8, .8, 1.35]));
    const sh = shades(.62); sh.position.set(0, .16, .60); h.add(sh); this.root.add(h);
    const cr = M('#ffd23b', .2, 1); const crown = G(mesh(cyl(.4, .34, .2, 24), cr, [0, .66, -.05])); for (let i = 0; i < 6; i++) { const a = i * 1.047; crown.add(mesh(new THREE.ConeGeometry(.1, .24, 8), cr, [Math.cos(a) * .35, .85, Math.sin(a) * .35 - .05])); } h.add(crown);
    this.a = new THREE.Vector3(0, .9, 1.7); this.tip = new THREE.Vector3(0, 5.6, 1.6); this.target = this.tip.clone(); this.m = new THREE.Matrix4(); this.v = new THREE.Vector3(); this.q = new THREE.Quaternion(); this.s = new THREE.Vector3(); this.wob = 0;
  }
  update(dt, beat) {
    this.wob = Math.max(0, this.wob - dt * 1.4); const T = this.tip, b = beat * Math.PI, w = this.wob; const ax = Math.sin(b * .5) * .35 + Math.sin(beat * 19) * w * .7, ay = Math.abs(Math.sin(b)) * .18;
    const x = T.x + ax, y = T.y + ay, z = T.z; const c1 = [this.a.x, this.a.y + 2.2, this.a.z + 1.9], c2 = [x, y + 1.0, z - 1.9];
    for (let i = 0; i < this.N; i++) { const t = i / (this.N - 1), u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; this.v.set(k[0] * this.a.x + k[1] * c1[0] + k[2] * c2[0] + k[3] * x, k[0] * this.a.y + k[1] * c1[1] + k[2] * c2[1] + k[3] * y, k[0] * this.a.z + k[1] * c1[2] + k[2] * c2[2] + k[3] * z); const r = 1.16 - t * .34 + Math.sin(beat * 6 - i * .6) * .03; this.s.set(r, r, r); this.m.compose(this.v, this.q, this.s); this.neck.setMatrixAt(i, this.m); }
    this.neck.instanceMatrix.needsUpdate = true; this.head.position.set(x, y, z); this.head.rotation.set(.12 + ay * .4, ax * .3, ax * .3 + Math.sin(beat * 23) * w * .5);
  }
}
export { mergeGeometries };
