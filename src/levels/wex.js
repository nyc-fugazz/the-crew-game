import * as THREE from 'three';
import { camera, engine, isPortrait } from '../core/engine.js';
import { Music, fx, audio, say, pick } from '../core/audio.js';
import { makeCharacter } from '../core/character.js';
import { Bits, glowSprite } from '../core/particles.js';
import { Ring } from '../core/ring.js';
import { buildClub } from './wex-club.js';
import { prop, KIND, Flamingo, cheese } from './wex-props.js';
import { wear } from '../outfits.js';
import { Replay } from '../core/replay.js';

const lerp = (a, b, t) => a + (b - a) * t, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), out3 = (t) => 1 - (1 - t) ** 3;
const LIME = '#7dff2a';
// Charts are [hit beat, prop, options]. f = fake-out (stops and stares for that many beats). fast = beats of travel.
const seq = (start, steps, kinds, o) => { let b = start, i = 0; return steps.map((s) => { const r = [b, kinds[i++ % kinds.length], o]; b += s; return r; }); };
const ACTS = [
  { name: 'PEOPLE ARE THROWING THINGS', sub: 'Tap anywhere when the ring closes', lvl: .22, travel: 4, notes: [...seq(0, [4, 4, 4, 4], ['ball']), ...seq(16, [4, 3, 3, 2, 4], ['melon', 'ball', 'vinyl', 'ball', 'sangria']), ...seq(32, [4, 2, 2, 4, 2, 2], ['paella', 'ball', 'ball', 'jamon', 'vinyl', 'vinyl']), ...seq(48, [2, 2, 2, 2, 4, 2, 2, 4], ['melon', 'sangria', 'ball', 'jamon', 'gull', 'ball', 'ball', 'disco'])] },
  { name: 'NOW THEY ARE LYING TO YOU', sub: 'Some of them stop. Free drinks: do NOT hit', lvl: .45, travel: 3.5, cheese: 26, notes: [[0, 'gull', { f: 1.5 }], [4, 'ball'], [6, 'ball'], [10, 'shots'], [14, 'octo', { f: 2 }], [18, 'melon'], [20, 'melon'], [22, 'paella'], [26, 'gull', { f: 1 }], [28, 'gull'], [32, 'chair'], [34, 'shots'], [36, 'chair'], [40, 'octo', { f: 3 }], [44, 'vinyl'], [45, 'vinyl'], [46, 'vinyl'], [50, 'jamon', { f: 1 }], [53, 'sangria', { f: .5 }], [56, 'ball'], [58, 'shots'], [60, 'cooler', { f: 2 }], [64, 'ball'], [65, 'ball'], [66, 'disco']] },
  { name: 'RUSH HOUR', sub: 'The scooters are back', lvl: .68, travel: 3, cheese: 34, notes: [...seq(0, [2, 2, 2, 2], ['scooter', 'ball', 'cooler', 'ball']), ...seq(8, [1, 1, 2], ['vinyl']), ...seq(12, [1, 1, 2], ['melon']), [16, 'scooter', { f: 1 }], [18, 'gull'], [19, 'gull'], [20, 'gull'], [22, 'shots'], ...seq(24, [1.5, 1.5, 1, 2], ['chair', 'octo', 'ball', 'paella']), ...seq(32, [1, 1, 1, 3], ['ball', 'ball', 'ball', 'scooter']), [38, 'cooler', { f: 1.5 }], ...seq(40, [1, 1, 2], ['sangria']), [44, 'shots'], ...seq(46, [1.5, 1.5, 1, 1, 1], ['jamon', 'chair', 'vinyl', 'vinyl', 'vinyl']), [54, 'disco', { f: 1 }], ...seq(56, [1, 1, 1, 1, 2], ['ball', 'melon', 'ball', 'melon', 'scooter']), [64, 'disco']] },
  { name: 'FLAMENCO', sub: 'He is inflatable. His feelings are not', lvl: .85, travel: 3, boss: true },
];
const VOLLEY = [[[0, 'ball'], [2, 'ball'], [4, 'ball'], [5, 'ball'], [6, 'ball'], [10, 'PECK']], [[0, 'ball'], [1, 'ball'], [3, 'octo', { f: 1 }], [5, 'ball'], [6, 'shots'], [8, 'ball'], [9, 'ball'], [10, 'ball'], [14, 'PECK', { f: 1 }]], [[0, 'ball'], [1, 'ball'], [2, 'ball'], [4, 'scooter'], [5.5, 'scooter'], [7, 'gull', { f: 1 }], [9, 'ball'], [10, 'ball'], [11, 'ball'], [12, 'ball'], [16, 'PECK', { f: 1.5 }]]];
const FINAL = [[0, 'PECK', { w: 'GET' }], [2, 'PECK', { w: 'GET' }], [4, 'PECK', { w: 'GET' }], [8, 'PECK', { w: 'DER', last: true }]];

export class WexLevel {
  static assets = ['wex', 'romo', 'crowd_a', 'crowd_b', 'crowd_c'];
  constructor(ui, opt) { this.ui = ui; this.easy = opt.easy; this.outfit = opt.outfit; this.demo = opt.demo; this.scene = new THREE.Scene(); }
  async load() {
    this.club = await buildClub(this.scene); this.wex = await makeCharacter('wex'); wear(this.wex, this.outfit); this.wex.root.rotation.y = Math.PI; this.wex.play('idle'); this.scene.add(this.wex.root);
    this.bits = new Bits(this.scene); this.rings = [new Ring(this.scene), new Ring(this.scene), new Ring(this.scene)]; this.fly = []; this.notes = [];
    this.burst = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.ShaderMaterial({ toneMapped: false, uniforms: { t: { value: 0 }, c1: { value: new THREE.Color(LIME) }, c2: { value: new THREE.Color('#0d2a08') } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float t;uniform vec3 c1,c2;void main(){float r=length(u);float a=atan(u.y,u.x);float k=smoothstep(.48,.52,abs(fract(a*2.8648+t*.25)-.5)*2.);vec2 g=fract(u*22.)-.5;float dots=smoothstep(r*.5,r*.5-.06,length(g));vec3 c=mix(c2,c1,k*.75+.1);c=mix(c,c1*1.1,exp(-r*3.));c=mix(c,vec3(0.),dots*.35*smoothstep(.25,.9,r));gl_FragColor=vec4(pow(c,vec3(.8)),1.);}' })); this.burst.visible = false; this.scene.add(this.burst);
    this.shadow = null; this.cheese = cheese(); this.cheese.visible = false; this.cheese.scale.setScalar(1.5); this.scene.add(this.cheese); this.boss = new Flamingo(); this.boss.root.visible = false; this.scene.add(this.boss.root); for (const k in KIND) { const p = prop(k); p.position.set(0, -50, 0); this.scene.add(p); this.warm = (this.warm || []).concat(p); }
    this.replay = new Replay(this.ui, 3.4); this.replay.track(this.boss.root, this.wex.root); this.keyAt = this.club.key.position.clone(); this.music = new Music('sardina'); this.reset(); return this;
  }
  goEasy() { this.easy = true; this.maxHp = 8; this.win = { p: .115, g: .24 }; }
  reset() { this.act = 0; this.st = { score: 0, perfect: 0, good: 0, miss: 0, streak: 0, best: 0, hurt: 0, retries: 0, cheese: false, free: 0 }; this.cp = { ...this.st }; this.hp = this.maxHp = this.easy ? 8 : 5; this.mode = 'intro'; this.introT = 0; this.replayed = false; this.club.key.position.set(-2.6, 4, -6); this.cam = { p: new THREE.Vector3(-3.6, 1.2, -3.4), l: new THREE.Vector3(0, 1.3, 0), f: 45 }; this.hero = 0; this.win = this.easy ? { p: .115, g: .24 } : { p: .078, g: .165 }; this.side = 1; this.lockT = 0; }
  start() { this.mode = 'play'; this.club.key.position.copy(this.keyAt); this.wex.play('ready', { fade: .4 }); this.beginAct(0); }
  beginAct(i) {
    const A = ACTS[i]; this.act = i; this.clear(); this.cp = { ...this.st }; this.phase = 0; this.actT0 = Math.ceil(this.music.beat / 4) * 4 + (i ? 10 : 9); this.loadNotes(A.boss ? VOLLEY[0] : A.notes, A.travel); this.cheeseAt = A.cheese && !this.st.cheese ? this.actT0 + A.cheese : 0;
    if (A.boss) { this.bossIn = 0; this.bossHits = 0; this.boss.root.visible = true; this.boss.root.position.set(0, -7, -19); this.boss.root.rotation.set(0, 0, 0); this.boss.dead = 0; fx.riser(2.4); fx.horn(); say('wex', 'Oh. That is a big bird.'); } else if (i) fx.riser(1.6);
    this.ui.banner(A.name, A.sub, A.boss ? 'boss' : ''); this.ui.boss(A.boss ? 3 : 0, 3); this.sync();
  }
  loadNotes(list, travel, base = this.actT0) { this.queue = list.map(([b, k, o = {}]) => ({ beat: base + b, k, o: o || {}, travel: (k === 'PECK' ? 2.4 : travel) + (o?.f || 0) })); this.total = list.length; this.doneN = 0; }
  clear() { for (const n of this.notes || []) this.scene.remove(n.m); this.notes = []; this.queue = []; for (const r of this.rings) r.hide(); }
  sync() { this.ui.hud({ hp: this.hp, max: this.maxHp, score: this.st.score, streak: this.st.streak, prog: (this.act + (this.total ? this.doneN / this.total : 0)) / ACTS.length, mult: this.mult }); }
  get mult() { return 1 + Math.min(4, Math.floor(this.st.streak / 5)) * .5; }
  get tier() { return Math.min(4, Math.floor(this.st.streak / 5)); }

  spawn(q) {
    const n = { ...q, hitX: .12 + (this.side = -this.side) * .16 + Math.random() * .16, hitY: 1.36 + Math.random() * .34, s: Math.random() * 9 }; n.kind = KIND[q.k] || { snd: 'boom', spin: 0 };
    if (q.k === 'PECK') { n.m = new THREE.Object3D(); fx.whoosh(); } else { n.m = prop(q.k); if (q.k === 'scooter') n.hitY = .95; n.from = this.boss.root.visible && !this.boss.dead ? this.boss.head.getWorldPosition(new THREE.Vector3()) : new THREE.Vector3((Math.random() - .5) * 9, 3 + Math.random() * 2, -25); if (n.kind.free) n.from.set(Math.random() < .5 ? -2.4 : 2.4, 1.6, -15); const g = glowSprite(n.kind.free ? '#4dffb0' : '#ffffff', n.kind.free ? 1.7 : 1.1, n.kind.free ? .5 : .16); n.m.add(g); }
    this.scene.add(n.m); this.notes.push(n);
  }
  place(n, beat) {
    const f = n.o.f || 0, T = n.travel - f, t = beat - (n.beat - n.travel), stopAt = .70; let p; const t1 = T * stopAt;
    if (!f) p = t / T; else if (t < t1) p = stopAt * Math.sin(cl(t / t1) * Math.PI / 2); else if (t < t1 + f) { p = stopAt + Math.sin((t - t1) * 5) * .006; n.stare = true; } else { p = stopAt + (1 - stopAt) * ((t - t1 - f) / (T - t1)); if (n.stare) { n.stare = false; fx.whoosh(); } }
    n.p = p; const late = Math.max(0, p - 1);
    if (n.k === 'PECK') { const r = this.boss.root.position, home = [0, 5.6, 1.6], tgt = [n.hitX - r.x, 1.75 - r.y, -1.75 - r.z], e = p < .35 ? -.22 * Math.sin(p / .35 * Math.PI / 2) : -.22 + 1.22 * ((p - .35) / .65) ** 2; this.boss.tip.set(lerp(home[0], tgt[0], e), lerp(home[1], tgt[1], e), lerp(home[2], tgt[2], e)); n.m.position.copy(r).add(this.boss.tip); n.m.position.z += .6; return; }
    const a = n.from, o = n.m.position; o.set(lerp(a.x, n.hitX, p), lerp(a.y, n.hitY, p) + (n.k === 'scooter' ? 0 : Math.sin(cl(p) * Math.PI) * (n.kind.free ? .2 : 1.5)), lerp(a.z, -.95, p) + late); if (n.k === 'scooter') o.y = lerp(1.1, .95, p);
    n.m.rotation.x += this.dt * n.kind.spin * (n.stare ? .15 : 1); if (n.k === 'scooter') { n.m.rotation.set(-.35 * cl(p * 3 - 1.8), 0, Math.sin(beat * 3) * .1); } else if (n.k === 'gull') { n.m.rotation.set(-.1, Math.sin(beat) * .1, 0); const w = Math.sin(beat * (n.stare ? 9 : 14)) * .6; n.m.traverse((q) => { if (q.name === 'wl') q.rotation.z = w; if (q.name === 'wr') q.rotation.z = -w; }); } else if (n.k === 'octo') n.m.rotation.set(0, Math.sin(beat * 2) * .4, Math.sin(beat * 3) * .2); else if (n.kind.free) n.m.rotation.set(0, beat * .6, 0); else n.m.rotation.y += this.dt * n.kind.spin * .4;
  }
  tap(x, y) {
    if (this.replay.active) return this.replay.stop(); if (this.mode === 'intro') return; if (this.mode !== 'play' || engine.freeze > 0) return;
    if (this.cheese.visible && x != null) { const v = this.cheese.getWorldPosition(new THREE.Vector3()).project(camera), dx = (v.x * .5 + .5) * innerWidth - x, dy = (-v.y * .5 + .5) * innerHeight - y; if (Math.hypot(dx, dy) < Math.max(46, innerWidth * .06)) return this.gotCheese(); }
    if (this.lockT > 0) return; const spb = this.music.spb, b = this.music.beat; let n = null; for (const q of this.notes) if (!q.done && (!n || q.beat < n.beat)) n = q; const d = n ? (b - n.beat) * spb : -9, ad = Math.abs(d);
    if (ad <= this.win.g) return this.hit(n, ad <= this.win.p, d);
    fx.whiff(); this.lockT = .2; this.swing(false); if (d > -.42) { this.ui.pop('TOO EARLY', 'bad', this.hudPos()); if (this.st.streak >= 5) fx.aww(); this.st.streak = 0; this.sync(); }
  }
  swing(big) { const a = ['punchR', 'punchL', 'kickR', 'header', 'kickL'], k = big ? a[Math.floor(Math.random() * 5)] : a[Math.floor(Math.random() * 2)]; this.wex.play(k, { fade: .02, then: 'ready' }); this.wex.t = .09; }
  hudPos() { const v = new THREE.Vector3(.2, 2.15, -.6).project(camera); return [(v.x * .5 + .5) * 100, (-v.y * .5 + .5) * 100]; }
  hit(n, perfect, d) {
    n.done = true; const pos = n.m.position.clone(), s = this.st, k = n.kind; this.doneN++;
    if (k.free) { s.streak = 0; fx.bonk(); fx.aww(); this.toss(n, 6, 5); this.ui.pop(pick('wex', 'freeHit'), 'bad', this.hudPos()); this.swing(false); return this.sync(); }
    s.streak++; s.best = Math.max(s.best, s.streak); const pts = Math.round((perfect ? 300 : 100) * this.mult); s.score += pts; perfect ? s.perfect++ : s.good++; const tier = this.tier; this.swing(true); this.club.U.hype.value = Math.min(1, this.club.U.hype.value + .25);
    const next = [...this.notes.filter((q) => !q.done), ...this.queue].reduce((m, q) => Math.min(m, q.beat), 1e9) - this.music.beat;
    if (perfect) {
      fx.perfect(tier); engine.shake(.42 + tier * .06); this.bits.burst(pos, 26 + tier * 8, [LIME, '#ffffff', '#ffe14d', '#ff5fa2'], { sp: 7, up: 2, size: .09 }); if (n.k !== 'PECK') this.toss(n, 17, 9, true); else this.peck(n);
      const milestone = s.streak % 5 === 0, room = next > (engine.demo ? 1.6 : 1.7); const line = n.o.w ? n.o.w + (n.o.last ? '!!!' : '') : pick('wex', 'perfect', tier);
      if (n.o.w ? n.o.last : room || milestone) this.freezeShot(n, line, tier, n.o.last ? 1.1 : milestone ? .74 : .46); else { engine.hold(.07); this.ui.shout(line, tier, true); say('wex', line, { shout: tier }); }
      this.ui.pop('+' + pts, 'good', this.hudPos()); if (milestone) { fx.cheer(.4 + tier * .2); if (s.streak >= 10) fx.horn(); }
    } else { fx.good(); fx[k.snd]?.(); engine.shake(.16); engine.hold(.035); this.bits.burst(pos, 9, ['#ffffff', k.col || '#cccccc'], { sp: 4, size: .06 }); if (n.k !== 'PECK') this.toss(n, 8, 6); else this.peck(n); this.ui.pop(d < 0 ? 'A BIT EARLY' : 'A BIT LATE', 'ok', this.hudPos()); if (Math.random() < .35) this.ui.shout(pick('wex', 'good'), -1, true); }
    if (s.streak && s.streak % 10 === 0 && this.hp < this.maxHp) { this.hp++; fx.pickup(); this.ui.pop('+1 ♥', 'good', this.hudPos()); }
    this.sync();
  }
  toss(n, sp, up, trail) { const v = new THREE.Vector3((Math.random() - .5) * sp * .9, up * (.8 + Math.random() * .5), -sp * (.7 + Math.random() * .4)); this.fly.push({ m: n.m, v, w: new THREE.Vector3(Math.random() * 16, Math.random() * 16, Math.random() * 16), t: 0, trail }); }
  freezeShot(n, line, tier, dur) {
    if (n.k !== 'PECK') { this.trophy = { m: n.m, p: n.m.position.clone(), s: n.m.scale.clone() }; n.m.scale.multiply(new THREE.Vector3(1.2, .8, 1.2)); } for (const f of this.fly) if (f.m !== n.m) this.scene.remove(f.m); this.fly = this.fly.filter((f) => f.m === n.m);
    this.hero = dur; engine.hold(dur); this.heroSaved = [this.wex.name, this.wex.t]; this.wex.snap('point'); this.burst.visible = true; this.club.hero(true); audio.muffle(true, .01); for (const r of this.rings) r.hide(); this.boss.root.visible && (this.bossHid = true); this.heroV = (this.heroV || 0) + 1; for (const n of this.notes) if (!n.done) n.m.visible = false; this.ui.shout(line, tier); this.ui.flash(); say('wex', line, { shout: tier }); this.heroCam(0);
  }
  heroCam(t) { // straight down the pointing arm
    const v = this.heroV % 3, P = isPortrait(); const a = [[-.10, 1.36, -1.75, 0], [.42, 1.12, -1.72, .13], [-.42, 1.62, -1.68, -.11]][v], k = 1 - t * .08; camera.position.set(a[0] * k, a[1], a[2] * k - (P ? .25 : 0)); camera.fov = P ? 56 : 46; camera.lookAt(P ? .02 : -.12, P ? 1.22 : 1.36, 0); if (this.trophy) this.trophy.m.position.set(P ? .42 : .95, P ? 1.98 : 1.78, .75); camera.rotation.z += a[3]; camera.updateProjectionMatrix(); this.burst.position.set(0, 1.4, 1.6); this.burst.lookAt(camera.position); this.burst.material.uniforms.t.value += .016; }
  peck(n) { this.boss.wob = 1; fx.honk(); fx.boom(); this.boss.tip.set(0, 5.6, 1.6); if (n.o.last) { this.boss.dead = .001; this.boss.v = new THREE.Vector3(0, 15, -13); this.ui.boss(0, 3); } else if (!n.o.w) { this.bossHits++; this.ui.boss(3 - this.bossHits, 3); } }
  miss(n) {
    n.done = true; this.doneN++; const k = n.kind, s = this.st;
    if (k.free) { s.free++; s.score += 250; this.hp = Math.min(this.maxHp, this.hp + 1); fx.pickup(); this.bits.burst(n.m.position, 14, ['#4dffb0', '#fff'], { sp: 3 }); this.scene.remove(n.m); this.ui.pop(pick('wex', 'free'), 'good', this.hudPos()); return this.sync(); }
    if (s.streak >= 5) fx.aww(); s.streak = 0; s.miss++; s.hurt++; this.hp--; fx[k.snd]?.(); fx.splat(); engine.shake(.6); engine.slowmo(.35, .16); this.ui.hurt(); this.wex.play('hurt', { fade: .03, then: 'ready' }); this.bits.burst(new THREE.Vector3(0, 1.6, -.2), 18, [k.col || '#ffffff', '#ffd34d'], { sp: 4, up: 3 }); const l = pick('wex', 'miss'); this.ui.shout(l, -1, true); say('wex', l);
    if (n.k === 'PECK') { this.boss.tip.set(0, 5.6, 1.6); } else this.toss(n, -3, 5); this.sync(); if (this.hp <= 0) this.fail();
  }
  fail() { this.mode = 'fail'; this.failT = 0; engine.slowmo(.3, .9); this.wex.play('ko', { then: 'flat' }); audio.muffle(true, .3); fx.boom(); fx.aww(); const l = pick('wex', 'lose'); say('wex', l); for (const r of this.rings) r.hide(); setTimeout(() => this.ui.failed(l, ACTS[this.act].name), 1500); }
  retry() { this.st = { ...this.cp, streak: 0, retries: this.st.retries + 1, hurt: this.st.hurt, cheese: this.st.cheese }; this.hp = this.maxHp; this.mode = 'play'; audio.muffle(false); this.wex.play('ready', { fade: .3 }); this.beginAct(this.act); }
  gotCheese() { this.st.cheese = true; this.st.score += 1500; this.cheese.visible = false; this.cheeseAt = 0; const p = this.cheese.getWorldPosition(new THREE.Vector3()); this.bits.burst(p, 40, ['#ffb52e', '#fff3c4'], { sp: 4 }); fx.pickup(); fx.moo(); this.ui.toast('SUSPICIOUS CHEESE FOUND', 'It was watching you. +1500'); this.sync(); }
  finish() {
    const s = this.st, n = s.perfect + s.good + s.miss, rows = [['Got through it', 2000], ['Hits and combos', s.score - (s.cheese ? 1500 : 0)], ['Best streak x' + s.best, s.best * 60], [`Perfects ${s.perfect}/${n}`, Math.round(s.perfect / n * 4000)], s.hurt ? ['Bruises: ' + s.hurt, 0] : ['Not a scratch', 5000], s.retries ? ['Retries: ' + s.retries, 0] : ['One take', 1500]]; if (s.cheese) rows.push(['Suspicious cheese', 1500]);
    let score = rows.reduce((a, r) => a + r[1], 0); if (this.easy) { rows.push(['Easy mode', -Math.round(score * .4)]); score = Math.round(score * .6); }
    this.mode = 'won'; const acc = s.perfect / n; this.ui.done({ id: 'wex', score, rows, cheese: s.cheese, stats: { acc, best: s.best }, quip: s.hurt === 0 ? 'Untouched. Insufferable about it.' : acc > .7 ? 'Der has been thoroughly gotten.' : s.hurt > 8 ? 'Wex is 40% paella now.' : 'Der was, eventually, gotten.' });
  }
  update(dt, real) {
    this.dt = dt; const mu = this.music; if (this.warm && engine.time > .6) { this.warm.forEach((p) => this.scene.remove(p)); this.warm = null; }
    if (this.replay.active) { this.replay.update(real); this.club.update(real * .4, mu.beat, .9); this.bits.update(real * .3); return; }
    if (this.hero > 0) { this.hero -= real; this.heroCam(1 - Math.max(0, this.hero) / .5); this.bits.update(real * .12); if (this.boss.root.visible) this.boss.root.visible = false; if (this.hero <= 0) { if (this.trophy) { this.trophy.m.position.copy(this.trophy.p); this.trophy.m.scale.copy(this.trophy.s); this.trophy = null; } for (const n of this.notes) n.m.visible = true; this.burst.visible = false; this.club.hero(false); audio.muffle(false); this.wex.play('ready', { fade: .22 }); if (this.bossHid) { this.boss.root.visible = true; this.bossHid = false; } camera.up.set(0, 1, 0); this.punch = 1; this.ui.shoutOff(); } return; }
    const base = this.mode === 'play' ? ACTS[this.act].lvl : this.mode === 'over' ? .9 : .2; mu.level = this.mode === 'fail' ? .1 : cl(base + this.tier * .06 - .06, .15, 1); mu.update(dt); const beat = mu.beat; this.wex.beat = beat; this.wex.update(dt); this.lockT -= dt; this.club.update(dt, beat, cl(.15 + this.st.streak * .035 + this.act * .08)); this.bits.update(dt);
    if (this.mode === 'play') {
      while (this.queue.length && beat >= this.queue[0].beat - this.queue[0].travel) this.spawn(this.queue.shift());
      const late = this.win.g / mu.spb; for (const n of this.notes) if (!n.done) { this.place(n, beat); if (this.demo && beat >= n.beat - .02 && !n.kind.free && Math.random() < this.demo) { this.hit(n, Math.random() < .8, 0); if (this.hero > 0) break; } else if (beat > n.beat + (n.kind.free ? .05 : late)) this.miss(n); } if (this.mode !== 'play') return; this.notes = this.notes.filter((n) => !n.done); if (this.hero > 0) return;
      const live = this.notes.sort((a, b) => a.beat - b.beat); for (let i = 0; i < 3; i++) { const n = live[i], r = this.rings[i]; if (!n) { r.hide(); continue; } const left = (n.beat - beat) * mu.spb, p = 1 - left / 1.05, lim = Math.abs(left) < this.win.g; if (p < 0 && !n.stare) { r.hide(); continue; } r.show(n.m.position, n.stare ? .12 + .03 * Math.sin(beat * 12) : p, camera, { color: n.kind.free ? '#4dffb0' : n.stare ? '#ff4f6d' : lim ? LIME : i ? '#8fb7c9' : '#ffe14d', on: lim && !n.kind.free, a: i ? .55 : 1, size: n.k === 'PECK' ? .29 : .205 }); if (n.kind.free && left < .9 && !n.told) { n.told = true; this.ui.pop("FREE! DON'T TOUCH", 'good', this.hudPos()); } }
      if (this.cheeseAt) { const t = beat - this.cheeseAt; this.cheese.visible = t > 0 && t < 22; if (this.cheese.visible) { const s = this.act === 1 ? 1 : -1; this.cheese.position.set(s * lerp(4.6, 2.2, t / 22), 2.3 + Math.abs(Math.sin(beat * 3.14)) * .22, lerp(-11, -5.5, t / 22)); this.cheese.rotation.set(0, Math.sin(beat * .7) * .3 - .2, Math.sin(beat * 1.57) * .12); } if (t > 22) this.cheeseAt = 0; }
      const A = ACTS[this.act]; if (!this.queue.length && !this.notes.length) {
        if (!A.boss) { fx.cheer(1); this.beginAct(this.act + 1); }
        else if (this.boss.dead) { this.mode = 'over'; this.overT = 0; fx.horn(); fx.cheer(1); this.ui.shoutOff(); this.wex.play('yay', { fade: .3 }); }
        else { const nb = Math.ceil(beat / 4) * 4 + 4; if (this.bossHits >= 3) { if (!this.finalMsg) this.ui.banner('FINISH HIM', 'Politely', 'boss'); this.finalMsg = true; this.loadNotes(FINAL, 3, nb + 2); } else { this.finalMsg = false; this.loadNotes(VOLLEY[this.bossHits], this.bossHits > 1 ? 2.6 : 3, nb); } } }
    }
    if (this.act === 3 && this.boss.root.visible) this.replay.record(dt);
    if (this.mode === 'over' && !this.replayed && this.boss.dead > 1.35) { this.replayed = true; this.replay.play((u) => { const P = isPortrait(), a = lerp(.3, 1, u); camera.position.set(lerp(-.85, -1.25, u), lerp(.5, .35, u), P ? 2.9 : 2.3); camera.fov = P ? 66 : 52; camera.lookAt(P ? -.1 : -.5, lerp(1.5, 4.6, u * a), -6); }, { seconds: 2.1, rate: .42 }).then(() => fx.cheer(1)); return; }
    if (this.mode === 'over') { this.club.key.position.set(-2.6, 4, -6); this.overT += dt; if (Math.random() < dt * 22) this.bits.burst(new THREE.Vector3((Math.random() - .5) * 7, 5, -4 + Math.random() * 3), 6, [LIME, '#ff5fa2', '#ffe14d', '#35c8ff', '#fff'], { sp: 1.5, up: 0, g: 1.6, life: 2.6, size: .1 }); if (this.overT > 1.2 && !this.saidWin) { this.saidWin = true; const l = pick('wex', 'win'); this.ui.shout(l, 2, true); say('wex', l); } if (this.overT > 5) this.finish(); }
    if (this.boss.root.visible) { const B = this.boss, r = B.root; if (!B.dead) { this.bossIn = Math.min(1, (this.bossIn || 0) + dt / 2.6); r.position.y = lerp(-7, .05, out3(this.bossIn)); r.rotation.y = Math.sin(beat * .4) * .12; } else { B.dead += dt; B.v.y -= 2 * dt; r.position.addScaledVector(B.v, dt); r.rotation.x -= dt * 5; r.rotation.z += dt * 3; r.scale.setScalar(Math.max(.02, 1 - B.dead * .22)); if (B.dead > 3.6) { r.visible = false; r.scale.setScalar(1); fx.star(2); } } B.update(dt, beat); }
    for (const f of this.fly) { f.t += dt; f.v.y -= 12 * dt; f.m.position.addScaledVector(f.v, dt); f.m.rotation.x += f.w.x * dt; f.m.rotation.y += f.w.y * dt; f.m.rotation.z += f.w.z * dt; if (f.trail && f.t < .5) this.bits.burst(f.m.position, 1, [LIME, '#fff'], { sp: .4, up: 0, g: 0, life: .35, size: .13 }); if (f.t > 2) this.scene.remove(f.m); } this.fly = this.fly.filter((f) => f.t <= 2);
    this.camUpdate(real, beat);
  }
  camUpdate(dt, beat) {
    const P = isPortrait(), c = this.cam, T = this.t1 ??= { p: new THREE.Vector3(), l: new THREE.Vector3() }; let f = P ? 64 : 48, k = 5;
    if (this.mode === 'intro') { this.introT += dt; const a = Math.PI + .42 - Math.sin(this.introT * .25) * .45, d = P ? 2.5 : 2.0; T.p.set(Math.sin(a) * d, P ? 1.45 : 1.62, Math.cos(a) * d); T.l.set(P ? 0 : -.44 * Math.cos(a), P ? .98 : 1.3, P ? 0 : .44 * Math.sin(a)); f = P ? 52 : 42; k = 3; }
    else if (this.mode === 'over' || this.mode === 'won') { const a = Math.PI + Math.sin(engine.time * .3) * .5; T.p.set(Math.sin(a) * 3.3, 1.1, Math.cos(a) * 3.3); T.l.set(0, 1.35, 0); f = P ? 58 : 42; k = 2; }
    else if (this.mode === 'fail') { T.p.set(1.6, 2.6, -1.4); T.l.set(0, .3, 0); k = 2; }
    else { const big = ACTS[this.act].boss; T.p.set(P ? .62 : 1.05, P ? 2.25 : 2.05, (P ? 3.5 : 3.3) + (big ? .7 : 0)); T.l.set(P ? .22 : .5, big ? 2.15 : 1.62, -5); T.p.y += Math.sin(beat * 1.57) * .012; }
    const e = 1 - Math.exp(-k * dt); c.p.lerp(T.p, e); c.l.lerp(T.l, e); c.f += (f - c.f) * e; this.punch = Math.max(0, (this.punch || 0) - dt * 4); camera.position.copy(c.p); camera.fov = c.f - this.punch * 5; camera.lookAt(c.l); camera.updateProjectionMatrix();
  }
  lowPower() { this.club.key.castShadow = false; this.club.low(); }
  dispose() { this.scene.traverse((o) => { o.geometry?.dispose?.(); const m = o.material; (Array.isArray(m) ? m : m ? [m] : []).forEach((x) => x.dispose?.()); }); this.scene.environment?.dispose(); }
}
