// The shared body of every walk-around level: hero movement, camera, scoring, hearts, checkpoints, close-ups, danger markers and thrown things.
// A level extends Stage and supplies its acts, its scenery and sim(dt).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { engine, camera, renderer, isPortrait } from './engine.js';
import { audio, fx, Music, pick, say } from './audio.js';
import { makeCharacter, ANIMS } from './character.js';
import { Bits } from './particles.js';
import { Replay } from './replay.js';
import { Pad } from './pad.js';
import { canvasTex } from './textures.js';
import { wear } from '../outfits.js';
import { cheese } from '../levels/wex-props.js';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), rnd = (a, b) => a + Math.random() * (b - a), lerp = (a, b, t) => a + (b - a) * t, one = (l) => l[Math.floor(Math.random() * l.length)];
export const seeded = (s) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
export const M = (color, r = .6, m = 0, x = {}) => new THREE.MeshStandardMaterial({ color, roughness: r, metalness: m, ...x });
export const mesh = (g, m, p = [0, 0, 0], r = [0, 0, 0], s = 1) => { const o = new THREE.Mesh(g, m); o.position.set(...p); o.rotation.set(...r); typeof s === 'number' ? o.scale.setScalar(s) : o.scale.set(...s); o.castShadow = true; return o; };
export const G = (...c) => { const g = new THREE.Group(); if (c.length) g.add(...c); return g; };
export const box = (x, y, z) => new THREE.BoxGeometry(x, y, z), cyl = (a, b, h, s = 16, open = false) => new THREE.CylinderGeometry(a, b, h, s, 1, open), ball = (r, a = 16, b = 12) => new THREE.SphereGeometry(r, a, b);
export const turnTo = (a, b, k) => { let d = b - a; d = Math.atan2(Math.sin(d), Math.cos(d)); return a + d * Math.min(1, k); };

/** A sign: one or more centred lines, shrunk to fit. Lines may be [text, relative size, colour]. */
export const label = (lines, { w = 512, h = 256, bg = '#f3ead2', fg = '#1d1a16', size = 64, border = 0, draw, font = 'Anton' } = {}) => canvasTex(w, h, (g) => {
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); } else g.clearRect(0, 0, w, h); if (border) { g.strokeStyle = fg; g.lineWidth = border; g.strokeRect(border, border, w - border * 2, h - border * 2); }
  g.textAlign = 'center'; g.textBaseline = 'middle'; const L = lines.map((l) => (Array.isArray(l) ? l : [l, 1])), tot = L.reduce((a, l) => a + l[1], 0) * size * 1.18; let y = h / 2 - tot / 2;
  for (const [t, k = 1, c] of L) { g.font = `${size * k}px ${font}, Impact, sans-serif`; g.fillStyle = c || fg; y += size * k * .59; g.fillText(t, w / 2, y, w - 36); y += size * k * .59; } draw?.(g, w, h);
});

/** Collects painted boxes, cylinders and anything else, then welds them into one cheap mesh. */
export class Build {
  constructor() { this.g = []; this.o = new THREE.Object3D(); this.c = new THREE.Color(); this.r = seeded(77); }
  add(geo, color, x = 0, y = 0, z = 0, { rx = 0, ry = 0, rz = 0, s = 1, vary = .06 } = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k);
    const o = this.o; o.position.set(x, y, z); o.rotation.set(rx, ry, rz); typeof s === 'number' ? o.scale.setScalar(s) : o.scale.set(...s); o.updateMatrix(); g.applyMatrix4(o.matrix);
    const n = g.attributes.position.count, a = new Float32Array(n * 3), c = this.c.set(color), v = 1 + (this.r() - .5) * vary * 2; for (let i = 0; i < n; i++) { a[i * 3] = c.r * v; a[i * 3 + 1] = c.g * v; a[i * 3 + 2] = c.b * v; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); this.g.push(g); return this;
  }
  box(color, x, y, z, w, h, d, o) { return this.add(box(w, h, d), color, x, y, z, o); }
  cyl(color, x, y, z, a, b, h, o, s = 12) { return this.add(cyl(a, b, h, s), color, x, y, z, o); }
  ball(color, x, y, z, r, o) { return this.add(ball(r, 12, 9), color, x, y, z, o); }
  geo() { const g = mergeGeometries(this.g); this.g = []; return g; }
  done({ r = .85, m = 0, basic, cast = false, recv = true, ...x } = {}) { const mat = basic ? new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, ...x }) : M('#fff', r, m, { vertexColors: true, ...x }), o = new THREE.Mesh(this.geo(), mat); o.castShadow = cast; o.receiveShadow = recv; return o; }
}

/** Side characters: suit, man, woman, big, star. Colours multiply the model's own. */
export async function npc(kind, { scale = 1, ...c } = {}) {
  const ch = await makeCharacter('npc_' + kind); ch.root.scale.setScalar(scale);
  ch.body.traverse((o) => { const m = o.material; if (!m) return; if (c[m.name]) m.color.set(c[m.name]); if (m.name === 'lapel' && c.top && !c.lapel) m.color.set(c.top).multiplyScalar(.7); if (c.glow && c.glow[m.name]) { m.emissive.set(c.glow[m.name]); m.emissiveIntensity = .5; } if (c.shiny && ['top', 'bottom', 'shoes'].includes(m.name)) { m.roughness = .22; m.metalness = .75; } }); return ch;
}
/** Puts something in a hand so that "down" runs along the fingers. */
export function hold(ch, side, o, p = [0, -.09, .02], r = [0, 0, 0]) { const g = new THREE.Group(); g.rotation.z = side === 'R' ? -Math.PI / 4 : Math.PI / 4; o.position.set(...p); o.rotation.set(...r); g.add(o); ch.bones[side + 'hand'].add(g); return o; }
export function hat(ch, o, y = .235, z = .012) { o.position.y += y; o.position.z += z; ch.bones.head.add(o); return o; }

/** Flat shapes on the floor: circles that fill as danger lands, lanes something will charge down, cones of vision. */
export class Spots {
  constructor(scene, n = 12) { this.l = Array.from({ length: n }, () => { const u = { p: { value: 0 }, c: { value: new THREE.Color() }, k: { value: 0 }, a: { value: 1 }, t: { value: 0 }, w: { value: .5 } }; const g = new THREE.PlaneGeometry(2, 2); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, vertexShader: 'varying vec2 v;void main(){v=vec2(uv.x*2.-1.,1.-uv.y*2.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 v;uniform float p,k,a,t,w;uniform vec3 c;void main(){float al=0.;if(k<.5){float r=length(v);al=smoothstep(1.,.97,r)*(.16+.5*step(r,p)+.95*smoothstep(.86,.89,r));}
      else if(k<1.5){float e=max(abs(v.x),abs(v.y));float s=step(.5,fract(v.y*3.-abs(v.x)*.5+t*2.));al=(.14+.34*s*step(1.-v.y,p*2.)+.7*step(.9,abs(v.x)))*step(e,1.);}
      else if(k<2.5){float r=length(v),g=abs(atan(v.x,v.y));al=step(g,w)*smoothstep(1.,.97,r)*(.2+.28*(1.-r)+.5*smoothstep(w-.05,w-.02,g)+.6*smoothstep(.95,.97,r)+.35*step(r,p));}
      else{float r=length(v);al=smoothstep(1.,.2,r)*.55+smoothstep(1.,.97,r)*smoothstep(.9,.93,r)*.9;}gl_FragColor=vec4(c,al*a);
      #include <colorspace_fragment>
      }` })); m.visible = false; m.renderOrder = 3; m.frustumCulled = false; scene.add(m); return { m, u, busy: false }; }); }
  get() { const s = this.l.find((x) => !x.busy); if (s) { s.busy = true; s.u.a.value = 1; } return s; }
  free(s) { if (s) { s.busy = false; s.m.visible = false; } return null; }
  clear() { for (const s of this.l) this.free(s); }
  circle(s, x, z, r, p, c = '#ff3b30', y = .03) { if (!s) return; s.u.k.value = 0; this.set(s, x, y, z, 0, r, r, p, c); }
  pool(s, x, z, r, c = '#fff3c0', y = .03) { if (!s) return; s.u.k.value = 3; this.set(s, x, y, z, 0, r, r, 0, c); }
  lane(s, x, z, ang, w, len, p, c = '#ff3b30', y = .03) { if (!s) return; s.u.k.value = 1; s.u.t.value = engine.time; this.set(s, x + Math.sin(ang) * len / 2, y, z + Math.cos(ang) * len / 2, ang, w, len / 2, p, c); }
  cone(s, x, z, ang, r, half, p, c = '#ffe14d', y = .03) { if (!s) return; s.u.k.value = 2; s.u.w.value = half; this.set(s, x, y, z, ang, r, r, p, c); }
  set(s, x, y, z, ry, sx, sz, p, c) { s.m.visible = true; s.m.position.set(x, y, z); s.m.rotation.y = ry; s.m.scale.set(sx, 1, sz); s.u.p.value = p; s.u.c.value.set(c); }
}

export class Stage {
  constructor(ui, { easy, outfit, demo } = {}, id, ACTS, { song, a, b, bits = 260, replay = 4 } = {}) {
    Object.assign(this, { ui, easy, outfit, demo, id, ACTS, mode: 'intro', maxHp: easy ? 8 : 5, scene: new THREE.Scene(), song, labels: [a, b], people: [], solids: [], lobs: [], T: 0, t: 0, act: 0, introT: 0 });
    this.cam = { p: V(0, 2, 5), l: V(0, 1, 0), f: 45 }; this.v = V(); this.face = 0; this.speed = 5; this.bits = new Bits(this.scene, bits); this.spots = new Spots(this.scene, 16); this.replay = new Replay(ui, replay); const play = this.replay.play.bind(this.replay); this.replay.play = (...x) => { this.pad.show(false); return play(...x).then(() => { if (this.mode === 'play') this.pad.show(true); }); }; this.home = V();
    this.view = { p: [0, 6.2, 7], l: [0, .4, -1.6], f: 58, P: { p: [0, 7.6, 7.4], l: [0, .2, -1.4], f: 60 } };
    this.arrow = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([[0, .5], [.42, -.12], [.14, -.04], [.14, -.4], [-.14, -.4], [-.14, -.04], [-.42, -.12]].map((q) => new THREE.Vector2(...q)))), new THREE.MeshBasicMaterial({ color: '#ffe31a', toneMapped: false, transparent: true, opacity: .9, depthTest: false, side: THREE.DoubleSide })); this.arrow.geometry.rotateX(Math.PI / 2); this.arrow.renderOrder = 6; this.arrow.visible = false; this.scene.add(this.arrow);
    this.beam = new THREE.Mesh(cyl(.5, .5, 5, 24, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false, uniforms: { c: { value: new THREE.Color('#ffe31a') } }, vertexShader: 'varying float y;void main(){y=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float y;uniform vec3 c;void main(){gl_FragColor=vec4(c,pow(1.-y,2.2)*.55);}' })); this.beam.visible = false; this.scene.add(this.beam);
  }
  /** env: [colour, brightness, position, size] panels that end up as reflections. */
  light({ bg, fog, env = [], envI = .7, base = '#20242c', hemi = ['#d8e6ff', '#54483c', 1], key = {}, back }) {
    const s = this.scene; s.background = new THREE.Color(bg); if (fog) s.fog = new THREE.Fog(...fog);
    const e = new THREE.Scene(); e.background = new THREE.Color(base); for (const [c, i, p, z] of env) { const m = new THREE.Mesh(box(...z), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i) })); m.position.set(...p); e.add(m); } const g = new THREE.PMREMGenerator(renderer); s.environment = g.fromScene(e, .03).texture; s.environmentIntensity = envI; g.dispose();
    s.add(new THREE.HemisphereLight(...hemi)); const k = this.key = new THREE.DirectionalLight(key.color || '#fff0d8', key.i ?? 2.6); this.keyAt = V(...(key.at || [4, 8, 5])); const b = key.box || 7; k.castShadow = true; k.shadow.mapSize.set(1024, 1024); Object.assign(k.shadow.camera, { left: -b, right: b, top: b, bottom: -b, near: 1, far: 34 }); k.shadow.bias = -.0006; k.shadow.normalBias = .03; s.add(k, k.target);
    if (back) { const d = new THREE.DirectionalLight(back.color, back.i ?? 1.2); d.position.set(...(back.at || [-4, 5, -8])); s.add(d); }
  }
  async setup() {
    this.hero = await makeCharacter(this.id); wear(this.hero, this.outfit); this.scene.add(this.hero.root); this.people.push(this.hero);
    const [a, b] = this.labels; this.pad = new Pad({ a, b }); this.pad.on.a = () => this.press('a'); this.pad.on.b = () => this.press('b'); this.music = new Music(this.song || this.id); this.cheese = cheese(); this.cheese.scale.setScalar(1.6); this.cheese.visible = false; this.scene.add(this.cheese);
  }
  press(k) { if (this.replay.active) return this.replay.stop(); if (this.cine) return this.tap(); if (this.mode !== 'play' || this.stun > 0 || engine.paused) return; this[k === 'a' ? 'doA' : 'doB']?.(); }
  tap() { if (this.replay.active) this.replay.stop(); else if (this.cine && this.cine.t > .35) this.cine.t = this.cine.d; }
  goEasy() { this.easy = true; this.maxHp = 8; }
  reset() { this.mode = 'intro'; this.maxHp = this.easy ? 8 : 5; this.hp = this.maxHp; this.st = { score: 0, streak: 0, best: 0, perfect: 0, hurt: 0, retries: 0, cheese: false, ...this.stats?.() }; this.act = 0; this.introT = 0; this.wipe(); this.place?.(); }
  start() { this.mode = 'play'; this.pad.show(true); this.beginAct(0); }
  wipe() { for (const l of this.lobs) this.scene.remove(l.o); this.lobs = []; this.spots.clear(); this.v.set(0, 0, 0); this.lock = 0; this.stun = 0; this.safe = 0; this.arrow.visible = this.beam.visible = false; this.cine = null; this.ui.meter?.(null); this.clear?.(); }
  beginAct(i) { const A = this.ACTS[i]; this.act = i; this.wipe(); this.cp = { ...this.st }; this.t = 0; this.prog = 0; if (this.mode === 'play') this.pad.show(true); this.ui.boss(0, 0); if (i) fx.riser(1.4); this.hero.play('stand', { fade: .2 }); this.enter(i, A); this.sync(); const show = () => this.ui.banner(A.name, A.sub, A.boss ? 'boss' : ''); if (this.cine) { const d = this.cine.done; this.cine.done = () => { d?.(); show(); }; } else show(); if (this.mode === 'play') this.cut(); }
  next() { this.act + 1 < this.ACTS.length ? this.beginAct(this.act + 1) : this.ending(); }
  get mult() { return 1 + Math.min(4, Math.floor(this.st.streak / 4)) * .5; }
  sync() { this.ui.hud({ hp: this.hp, max: this.maxHp, score: this.st.score, streak: this.st.streak, prog: (this.act + cl(this.prog || 0)) / this.ACTS.length, mult: this.mult }); }
  at(v, up = 0) { const p = v.clone(); p.y += up; p.project(camera); return p.z > 1 ? [50, 40] : [cl((p.x * .5 + .5) * 100, 12, 88), cl((-p.y * .5 + .5) * 100, 14, 84)]; }
  score(base, word, { perf, pos, streak = 1 } = {}) { const s = this.st; s.streak += streak; s.best = Math.max(s.best, s.streak); if (perf) s.perfect++; const n = Math.round(base * this.mult); s.score += n; this.ui.pop(`${word} +${n}`, perf ? 'good' : 'ok', this.at(pos || this.hero.root.position, pos ? .6 : 2)); if (streak && s.streak % 10 === 0 && this.hp < this.maxHp) { this.hp++; fx.pickup(); this.ui.pop('+1 ♥', 'good', [50, 30]); } this.sync(); return n; }
  quip(k, who = this.id, loud) { if (!loud && engine.time - (this.lastQ || -9) < 2.4) return; this.lastQ = engine.time; const l = pick(who, k); this.ui.shout(l, loud || Math.min(4, this.st.streak >> 2), true); say(who, l, { shout: loud }); return l; }
  damage(key = 'hurt', from, { push = 6, anim = 'hurt', n = 1, stun = .55 } = {}) {
    if (this.safe > 0 || this.mode !== 'play' || this.cine || this.replay.active) return false; const s = this.st, p = this.hero.root.position; if (s.streak >= 4) fx.aww(); s.streak = 0; s.hurt++; this.hp -= n; this.safe = this.easy ? 2 : 1.4; this.stun = stun; engine.shake(.55); engine.slowmo(.35, .16); this.ui.hurt(); this.hero.play(anim, { fade: .04, then: 'stand' });
    if (from) { const d = V(p.x - from.x, 0, p.z - from.z).setLength(push); this.v.set(d.x, 0, d.z); } this.sync(); if (this.hp <= 0) this.fail(); else if (key) { const l = pick(this.id, key); this.ui.shout(l, -1, true); say(this.id, l); this.lastQ = engine.time; } return true;
  }
  fail() { this.mode = 'fail'; this.pad.show(false); this.arrow.visible = this.beam.visible = false; engine.slowmo(.3, .9); this.hero.play('ko', { then: 'flat' }); audio.muffle(true, .3); fx.boom(); fx.aww(); const l = pick(this.id, 'lose'); say(this.id, l); setTimeout(() => this.ui.failed(l, this.ACTS[this.act].name), 1500); }
  retry() { this.st = { ...this.cp, streak: 0, retries: this.st.retries + 1, cheese: this.st.cheese }; this.hp = this.maxHp; this.mode = 'play'; audio.muffle(false); this.hero.play('stand', { fade: .3 }); this.pad.show(true); this.beginAct(this.act); }

  // ---- walking about
  move(dt, { speed = this.speed, grip = 12, stand = 'stand', run = 'run', bounds, turn = 13, stride } = {}) {
    let [x, y] = this.pad.dir; if (this.demo) [x, y] = this.bot() || [0, 0]; if (this.stun > 0 || this.cine) x = y = 0; const p = this.hero.root.position, k = 1 - Math.exp(-grip * dt), lk = this.lock > 0 ? .25 : 1; this.v.x += (x * speed * lk - this.v.x) * k; this.v.z += (y * speed * lk - this.v.z) * k; p.x += this.v.x * dt; p.z += this.v.z * dt;
    if (bounds) { p.x = cl(p.x, bounds[0], bounds[1]); p.z = cl(p.z, bounds[2], bounds[3]); } this.block(p, .34); const sv = Math.hypot(this.v.x, this.v.z), go = sv > .6; if (go && this.lock <= 0 && this.stun <= 0) this.face = turnTo(this.face, Math.atan2(this.v.x, this.v.z), dt * turn); this.hero.root.rotation.y = this.face; this.hero.stride = stride ? stride(sv) : 6.5 + sv * 1.05;
    if (this.stun <= 0 && this.lock <= 0) { const n = go ? run : stand; if (this.hero.name !== n && !(ANIMS[this.hero.name][0] && !go)) this.hero.play(n, { fade: .13 }); } return sv;
  }
  block(p, r) { for (const s of this.solids) { if (s.off) continue; if (s.r) { const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz), m = s.r + r; if (d < m && d > .001) { p.x = s.x + dx / d * m; p.z = s.z + dz / d * m; } } else { const dx = p.x - s.x, dz = p.z - s.z, ox = s.w + r - Math.abs(dx), oz = s.d + r - Math.abs(dz); if (ox > 0 && oz > 0) { if (ox < oz) p.x += ox * (Math.sign(dx) || 1); else p.z += oz * (Math.sign(dz) || 1); } } } return p; }
  near(o, r) { const p = this.hero.root.position, q = o.position || o; return Math.hypot(p.x - q.x, p.z - q.z) < r; }
  dist(o) { const p = this.hero.root.position, q = o.position || o; return Math.hypot(p.x - q.x, p.z - q.z); }
  toward(o, min = .3) { const p = this.hero.root.position, q = o.position || o, x = q.x - p.x, z = q.z - p.z, d = Math.hypot(x, z); return d < min ? [0, 0] : [x / d, z / d]; }
  look(o) { const q = o.position || o, p = this.hero.root.position; this.face = Math.atan2(q.x - p.x, q.z - p.z); this.hero.root.rotation.y = this.face; }
  guide(o, color = '#ffe31a', { r = .7, y = 0, beam = true } = {}) { const a = this.arrow, b = this.beam; if (!o || this.mode !== 'play') { a.visible = b.visible = false; return; } const q = o.position || o, p = this.hero.root.position, d = Math.hypot(q.x - p.x, q.z - p.z); a.visible = d > 2.2; const g = Math.atan2(q.x - p.x, q.z - p.z), k = 1.15 + Math.sin(this.T * 7) * .08; a.position.set(p.x + Math.sin(g) * k, .12 + y, p.z + Math.cos(g) * k); a.rotation.y = g; a.material.color.set(color); b.visible = beam; b.position.set(q.x, 2.5 + y, q.z); b.scale.set(r * 2, 1, r * 2); b.material.uniforms.c.value.set(color); }
  /** Throw o from a to b. Shows where it will land; land(hit) is told whether the hero was standing there. */
  lob(o, a, b, T, { h = 2.5, r = 0, color = '#ff3b30', spin = 6, land, y = 0, fly, warn = true, keep } = {}) { const l = { o, a: a.clone(), b: b.clone(), T, t: 0, h, r, color, spin, land, y, fly, keep, s: r && warn ? this.spots.get() : null }; o.visible = true; o.position.copy(a); if (!o.parent) this.scene.add(o); this.lobs.push(l); return l; }
  flyLobs(dt) { for (const l of [...this.lobs]) { l.t += dt; const u = cl(l.t / l.T); l.o.position.lerpVectors(l.a, l.b, u); l.o.position.y += Math.sin(u * Math.PI) * l.h; if (l.spin) { l.o.rotation.x += dt * l.spin; l.o.rotation.z += dt * l.spin * .6; } l.fly?.(l, dt); if (l.s) this.spots.circle(l.s, l.b.x, l.b.z, l.r, u, l.color, l.y + .03); if (u >= 1 && !l.gone) { this.drop(l); l.land?.(l.r > 0 && this.near(l.b, l.r + .15), l.b, l); } } }
  drop(l) { l.gone = true; const i = this.lobs.indexOf(l); if (i >= 0) this.lobs.splice(i, 1); this.spots.free(l.s); if (!l.keep) this.scene.remove(l.o); }
  findCheese(p, r = 1.1) { const c = this.cheese; if (this.st.cheese) { c.visible = false; return; } c.visible = true; c.position.set(p.x, (p.y || 0) + .35 + Math.sin(this.T * 3) * .07, p.z); c.rotation.y = Math.sin(this.T * 1.2) * .5; if (this.mode === 'play' && this.near(p, r)) { this.st.cheese = true; c.visible = false; this.st.score += 1500; fx.moo(); fx.star(2); this.ui.toast('Suspicious cheese found', '+1500. It was watching you.'); this.bits.burst(c.position, 26, ['#ffcf5c', '#ff9a1f', '#fff'], { sp: 4, up: 4 }); this.sync(); } }

  // ---- pictures
  /** Holds the world (rate) while the camera does something. fn(u) places the camera. Tap skips. */
  shot(d, fn, { rate = 0, done, line, who, tier = 2, at } = {}) { this.cine = { t: 0, d, fn, rate, done, at }; this.pad.show(false); if (line) { this.ui.shout(line, tier, true); say(who || this.id, line, { shout: tier > 2 ? 1 : 0 }); } }
  /** The hero's face, filling the screen. */
  closeup(d = 1.6, { ch = this.hero, anim, yaw = .35, dist = 1.15, fov = 34, sweep = .3, up = .06, ...o } = {}) { if (anim) ch.play(anim, { fade: .12 }); const h = V(), P = isPortrait(); this.shot(d, (u) => { ch.bones.head.getWorldPosition(h); const a = ch.root.rotation.y + yaw - sweep * u, k = dist * (P ? 1.12 : 1) * (1 - .12 * u); camera.position.set(h.x + Math.sin(a) * k, h.y + up + .08, h.z + Math.cos(a) * k); camera.fov = P ? fov * 1.15 : fov; camera.lookAt(h.x, h.y + up, h.z); }, { rate: .12, ...o, done: () => { ch === this.hero && ch.play('stand', { fade: .15 }); o.done?.(); } }); }
  cut() { this.snapCam = true; }
  camUpdate(dt) {
    const P = isPortrait(), c = this.cam, p = this.hero.root.position; let k = 5, f, T = this.t1 ??= { p: V(), l: V() };
    if (this.mode === 'intro') { this.introT += dt; const a = this.face + .5 - Math.sin(this.introT * .24 + .3) * .5, d = P ? 2.55 : 1.95; T.p.set(p.x + Math.sin(a) * d, p.y + (P ? 1.42 : 1.6), p.z + Math.cos(a) * d); T.l.set(p.x - (P ? 0 : .42 * Math.cos(a)), p.y + (P ? .9 : 1.34), p.z + (P ? 0 : .42 * Math.sin(a))); f = P ? 50 : 40; k = this.introT < .1 ? 999 : 3; }
    else if (this.mode === 'fail') { T.p.set(p.x + 1.8, 2.8, p.z + 3); T.l.set(p.x, .4, p.z); f = 48; k = 2; }
    else { const w = this.viewNow?.(P) || (P ? this.view.P : this.view); T.p.set(p.x * (w.x ?? 1) + w.p[0], w.p[1], p.z * (w.z ?? 1) + w.p[2]); T.l.set(p.x * (w.x ?? 1) + w.l[0], w.l[1], p.z * (w.z ?? 1) + w.l[2]); f = w.f; k = w.k || 5; }
    const e = this.snapCam ? 1 : 1 - Math.exp(-k * dt); this.snapCam = false; c.p.lerp(T.p, e); c.l.lerp(T.l, e); c.f += (f - c.f) * e; camera.position.copy(c.p); camera.fov = c.f; camera.lookAt(c.l); camera.updateProjectionMatrix();
  }
  update(dt, real) {
    if (this.replay.active) { this.replay.update(real); this.ambient?.(real * .35); this.bits.update(real * .35); this.music.level = .5; this.music.update(real * .5); return; }
    const c = this.cine, d = c ? dt * c.rate : dt, play = this.mode === 'play', A = this.ACTS[this.act]; this.T += dt; const mu = this.music; mu.level = this.mode === 'fail' ? .1 : play ? cl((A.lvl ?? .5) + Math.min(4, this.st.streak >> 2) * .05) : .3; mu.update(dt);
    this.lock -= d; this.stun -= d; this.safe -= d; this.ambient?.(d, real); if (play && !c) { this.t += dt; this.sim(dt, A); this.flyLobs(dt); if (this.mode === 'play' && Math.floor(this.T * 5) !== this.lt) { this.lt = Math.floor(this.T * 5); this.sync(); } } else if (!play && !c) this.after?.(dt, real); else { this.flyLobs(d); c?.at?.(cl(c.t / c.d), dt); }
    const hp = this.hero.root.position; for (const n of this.people) { n.beat = mu.beat; if (n.root.visible && (n === this.hero || n.always || n.root.parent !== this.scene || Math.abs(n.root.position.z - hp.z) < 34)) n.update(n === this.hero && c ? dt : d); } this.hero.root.visible = !(this.safe > 0 && play && !c && this.stun <= 0 && Math.sin(this.T * 34) > .3);
    this.bits.update(c ? real * .6 : dt); if (play && !c) this.replay.record(dt); if (this.key) { this.key.position.copy(hp).add(this.keyAt); this.key.target.position.copy(hp); }
    if (c && this.cine === c) { c.t += real; c.fn(cl(c.t / c.d), real); camera.updateProjectionMatrix(); if (c.t >= c.d) { this.cine = null; this.ui.shoutOff(); if (this.mode === 'play') this.pad.show(true); this.cut(); c.done?.(); } } else if (!this.ownCam) this.camUpdate(real);
  }
  finish(rows, quip) { const s = this.st; if (s.cheese) rows.push(['Suspicious cheese', 1500]); let n = rows.reduce((a, r) => a + r[1], 0); if (this.easy) { rows.push(['Easy mode', -Math.round(n * .4)]); n = Math.round(n * .6); } this.mode = 'won'; this.ui.done({ id: this.id, score: n, rows, cheese: s.cheese, stats: { best: s.best }, quip }); }
  /** The rows every level shares. */
  rows(first) { const s = this.st; return [first, ['Style and combos', s.score - (s.cheese ? 1500 : 0)], ['Best streak x' + s.best, s.best * 80], s.hurt ? ['Bruises: ' + s.hurt, 0] : ['Not a scratch', 5000], s.retries ? ['Retries: ' + s.retries, 0] : ['One take', 1500]]; }
  lowPower() { if (this.key) this.key.castShadow = false; }
  dispose() { this.pad?.dispose(); this.ui.replay(null); this.ui.meter?.(null); this.scene.traverse((o) => { o.geometry?.dispose?.(); const m = o.material; (Array.isArray(m) ? m : m ? [m] : []).forEach((x) => x.dispose?.()); }); this.scene.environment?.dispose(); this.tidy?.(); }
}
