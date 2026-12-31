// All sound is synthesized, so there is nothing to download and the music can follow the combo.
import { save } from './save.js';
import { LINES, ROSTER } from '../roster.js';
let ctx, master, music, sfx, lp, noiseBuf, verb;
export const audio = {
  get ctx() { return ctx; },
  unlock() {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* older iOS */ }
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = .003; comp.release.value = .16;
      master = ctx.createGain(); master.gain.value = .8; master.connect(comp); comp.connect(ctx.destination);
      lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 18000;
      music = ctx.createGain(); sfx = ctx.createGain(); music.connect(lp); lp.connect(master); sfx.connect(master);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const n = noiseBuf.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
      const ir = ctx.createBuffer(2, ctx.sampleRate * 1.3, ctx.sampleRate);
      for (let c = 0; c < 2; c++) { const b = ir.getChannelData(c); for (let i = 0; i < b.length; i++) b[i] = (Math.random() * 2 - 1) * (1 - i / b.length) ** 3; }
      verb = ctx.createConvolver(); verb.buffer = ir; const vg = ctx.createGain(); vg.gain.value = .35; verb.connect(vg); vg.connect(master);
      this.apply();
    }
    if (ctx.state !== 'running') ctx.resume();
  },
  apply() { if (!ctx) return; music.gain.value = save.music ? .5 : 0; sfx.gain.value = save.sfx ? .9 : 0; },
  suspend() { ctx?.suspend(); speechSynthesis?.cancel?.(); }, resume() { ctx?.resume(); },
  muffle(on, t = .05) { if (ctx) lp.frequency.setTargetAtTime(on ? 380 : 18000, ctx.currentTime, t); },
};
const env = (g, t, a, v, d) => { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
function osc(type, f, t, d, v, out, { a = .004, to, slide = d, detune = 0, wet = 0 } = {}) {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = detune;
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + slide);
  env(g, t, a, v, d); o.connect(g); g.connect(out); if (wet) { const w = ctx.createGain(); w.gain.value = wet; g.connect(w); w.connect(verb); }
  o.start(t); o.stop(t + a + d + .02);
}
function noise(t, d, v, out, { type = 'bandpass', f = 1000, q = 1, to, a = .002, wet = 0 } = {}) {
  const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; s.loop = true;
  b.type = type; b.frequency.setValueAtTime(f, t); b.Q.value = q; if (to) b.frequency.exponentialRampToValueAtTime(to, t + d);
  env(g, t, a, v, d); s.connect(b); b.connect(g); g.connect(out); if (wet) { const w = ctx.createGain(); w.gain.value = wet; g.connect(w); w.connect(verb); }
  s.start(t, Math.random()); s.stop(t + a + d + .02);
}
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
export const fx = new Proxy({
  click(t) { osc('triangle', 620, t, .06, .3, sfx, { to: 900 }); },
  whoosh(t) { noise(t, .32, .35, sfx, { f: 400, to: 2200, q: 1.4, a: .1 }); },
  whiff(t) { noise(t, .16, .3, sfx, { f: 1800, to: 500, q: 1.2, a: .02 }); },
  good(t) { noise(t, .09, .6, sfx, { f: 900, q: .8 }); osc('sine', 190, t, .14, .7, sfx, { to: 70 }); },
  perfect(t, lvl = 0) {
    noise(t, .18, .9, sfx, { f: 1500, q: .5, wet: .6 }); osc('sine', 170, t, .42, 1.1, sfx, { to: 38 });
    [0, 7, 12, 16 + Math.min(lvl, 3)].forEach((n, i) => osc('sawtooth', hz(57 + n + lvl), t + i * .012, .5, .13, sfx, { wet: .8, detune: i * 5 - 8 }));
    osc('square', hz(81 + lvl * 2), t + .03, .2, .12, sfx, { wet: .9 });
  },
  splat(t) { noise(t, .22, .9, sfx, { type: 'lowpass', f: 1600, to: 160, q: 2 }); osc('sine', 240, t, .22, .6, sfx, { to: 55 }); },
  bonk(t) { osc('triangle', 520, t, .2, .7, sfx, { to: 170, wet: .3 }); osc('square', 1040, t, .05, .2, sfx); },
  boing(t) { const o = ctx.createOscillator(), g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain(); o.frequency.value = 190; l.frequency.setValueAtTime(18, t); l.frequency.linearRampToValueAtTime(6, t + .6); lg.gain.value = 75; l.connect(lg); lg.connect(o.frequency); env(g, t, .005, .5, .6); o.connect(g); g.connect(sfx); o.start(t); l.start(t); o.stop(t + .7); l.stop(t + .7); },
  pickup(t) { [76, 81, 88].forEach((n, i) => osc('triangle', hz(n), t + i * .055, .16, .35, sfx, { wet: .5 })); },
  star(t, i = 0) { [72, 76, 79, 84].forEach((n, j) => osc('triangle', hz(n + i * 3), t + j * .045, .4, .3, sfx, { wet: .7 })); noise(t, .4, .2, sfx, { f: 6000, q: .5, wet: .4 }); },
  tick(t) { osc('square', 1500, t, .025, .1, sfx); },
  cheer(t, v = .5) { noise(t, 1.5, .28 * v, sfx, { f: 1100, q: .6, a: .2, wet: .5 }); noise(t, 1.1, .2 * v, sfx, { f: 2300, q: 1.5, a: .14, wet: .5 }); for (let i = 0; i < 4; i++) osc('sine', 1500 + Math.random() * 1200, t + .1 + Math.random() * .4, .22, .035 * v, sfx, { to: 2600, wet: .7 }); },
  aww(t) { [0, 5, 9].forEach((n) => osc('sawtooth', hz(57 + n), t, .8, .05, sfx, { a: .08, to: hz(51 + n), wet: .6 })); },
  horn(t) { for (const [s, d] of [[0, .11], [.15, .11], [.3, .62]]) for (const n of [70, 70.12, 74]) osc('sawtooth', hz(n), t + s, d, .14, sfx, { a: .01, wet: .5 }); },
  honk(t) { osc('sawtooth', 330, t, .3, .35, sfx, { to: 210, wet: .3 }); osc('square', 338, t, .3, .2, sfx, { to: 214 }); },
  boom(t) { osc('sine', 110, t, 1.1, 1.3, sfx, { to: 24 }); noise(t, .9, .9, sfx, { type: 'lowpass', f: 1900, to: 90, wet: .8 }); },
  riser(t, d = 1.8) { noise(t, d, .3, sfx, { f: 300, to: 7000, q: 2, a: d * .9 }); osc('sawtooth', 110, t, d, .09, sfx, { a: d * .9, to: 880 }); },
  moo(t) { osc('sawtooth', 120, t, 1, .22, sfx, { a: .2, to: 88, wet: .7 }); },
  bell(t) { [[79, 0], [75, .2]].forEach(([n, d]) => { osc('sine', hz(n), t + d, .7, .4, sfx, { wet: .5 }); osc('sine', hz(n + 24), t + d, .25, .1, sfx, { wet: .5 }); }); },
  alarm(t) { for (let i = 0; i < 4; i++) osc('square', i % 2 ? 740 : 988, t + i * .09, .08, .16, sfx, { wet: .3 }); },
  woof(t, k = 'dash') { const f = { tiny: 720, dash: 380, big: 170, pal: 300 }[k] || 340; for (const d of k === 'tiny' ? [0, .11, .2] : [0, .16]) { osc('sawtooth', f, t + d, .1, .32, sfx, { to: f * .5, a: .006, wet: .2 }); noise(t + d, .08, .3, sfx, { f: f * 3, q: 1.2 }); } },
  gavel(t) { for (const d of [0, .17]) { osc('triangle', 310, t + d, .09, .9, sfx, { to: 120, wet: .4 }); noise(t + d, .05, .7, sfx, { f: 1200, q: .7, wet: .3 }); } },
  splash(t, v = 1) { noise(t, .5, .7 * v, sfx, { f: 900, to: 3200, q: .6, a: .01, wet: .3 }); noise(t + .03, .3, .5 * v, sfx, { type: 'lowpass', f: 700, to: 200 }); for (let i = 0; i < 3; i++) osc('sine', 500 + Math.random() * 500, t + .1 + i * .06, .07, .1 * v, sfx, { to: 1300 }); },
  spray(t) { noise(t, .3, .16, sfx, { f: 3800, q: .4, a: .05 }); },
  printer(t) { for (let i = 0; i < 9; i++) { noise(t + i * .055, .035, .32, sfx, { f: 2600 + (i % 3) * 500, q: 3 }); osc('square', 300 + (i % 2) * 60, t + i * .055, .03, .06, sfx); } noise(t + .56, .12, .5, sfx, { type: 'highpass', f: 3500 }); },
  chop(t) { noise(t, .07, .6, sfx, { f: 3000, to: 900, q: .9 }); osc('triangle', 210, t + .03, .09, .8, sfx, { to: 70 }); osc('triangle', 2400, t, .12, .1, sfx, { to: 1900, wet: .5 }); },
  pan(t) { [420, 1130, 1790, 2660].forEach((f, i) => osc('triangle', f, t, .7 - i * .12, .35 / (i + 1), sfx, { to: f * .985, wet: .5 })); noise(t, .05, .6, sfx, { f: 2000, q: .8 }); },
  sizzle(t) { noise(t, 1.2, .4, sfx, { f: 5200, q: .5, a: .04, wet: .2 }); noise(t, .8, .4, sfx, { type: 'lowpass', f: 900, to: 200 }); },
  groan(t) { const f = 80 + Math.random() * 50; osc('sawtooth', f, t, .8, .16, sfx, { a: .15, to: f * .7, wet: .6 }); osc('sawtooth', f * 1.51, t, .6, .06, sfx, { a: .2, to: f, wet: .6 }); },
  register(t) { noise(t, .06, .4, sfx, { f: 2400, q: 2 }); [88, 93, 100].forEach((n, i) => osc('triangle', hz(n), t + .07 + i * .04, .35, .3, sfx, { wet: .6 })); noise(t + .1, .2, .25, sfx, { type: 'highpass', f: 6000 }); },
  siren(t) { osc('sawtooth', 520, t, .9, .12, sfx, { a: .05, to: 980, slide: .45, wet: .5 }); },
  rotor(t) { osc('sine', 85, t, .07, .5, sfx, { to: 40 }); noise(t, .06, .3, sfx, { type: 'lowpass', f: 500, to: 120 }); },
  skid(t) { noise(t, .4, .35, sfx, { f: 2300, to: 1500, q: 6, a: .02, wet: .2 }); },
  crash(t) { noise(t, .7, .9, sfx, { f: 1400, to: 300, q: .5, wet: .5 }); osc('sine', 130, t, .5, 1, sfx, { to: 30 }); for (let i = 0; i < 5; i++) osc('triangle', 1500 + Math.random() * 2500, t + .05 + Math.random() * .3, .16, .12, sfx, { wet: .6 }); },
  what(t) { osc('square', 392, t, .1, .16, sfx, { wet: .3 }); osc('square', 587, t + .1, .28, .2, sfx, { to: 622, wet: .4 }); },
  wahwah(t) { [62, 61, 60, 58].forEach((n, i) => osc('sawtooth', hz(n), t + i * .24, i === 3 ? .7 : .2, .16, sfx, { a: .03, to: hz(n - .4), wet: .4 })); },
}, { get: (o, k) => (...a) => { if (ctx && ctx.state === 'running' && save.sfx) o[k](ctx.currentTime + .001, ...a); } });

// ---- music. Driven by game time so freeze-frames stop the band too.
const SONGS = {
  river: { bpm: 138, root: 43, pluck: true, prog: [[0, 4, 7, 12], [0, 4, 7, 12], [5, 9, 12, 17], [7, 11, 14, 19]], bass: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0], lead: [12, 16, 19, 16, 12, 14, 16, 19, 21, 19, 16, 14, 12, null, 7, 9] },
  sardina: { bpm: 124, root: 45, prog: [[0, 3, 7, 10], [-4, 0, 3, 7], [3, 7, 10, 14], [-2, 2, 5, 9]], bass: [0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 1, 0], lead: [12, null, null, 15, null, null, 14, null, 10, null, null, 12, null, 7, null, null] },
  mail: { bpm: 132, root: 40, prog: [[0, 3, 7, 12], [5, 8, 12, 15], [-2, 2, 5, 10], [3, 7, 10, 15]], bass: [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 0], lead: [12, null, 15, 12, null, 10, null, 7, 12, null, 15, 17, null, 15, 12, null] },
  court: { bpm: 120, root: 41, pluck: true, prog: [[0, 4, 7, 12], [-3, 0, 4, 9], [5, 9, 12, 17], [-5, -1, 2, 7]], bass: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0], lead: [12, null, 12, 14, 16, null, 12, null, 19, null, 16, null, 14, null, 11, null] },
  kitchen: { bpm: 144, root: 38, prog: [[0, 3, 7, 12], [1, 5, 8, 13], [0, 3, 7, 12], [-2, 1, 6, 10]], bass: [1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 1, 0], lead: [12, null, 13, 12, null, 7, null, null, 15, null, 13, 12, null, 6, 7, null] },
  red: { bpm: 152, root: 40, prog: [[0, 3, 7, 12], [0, 3, 7, 12], [5, 8, 12, 17], [-5, -1, 2, 7]], bass: [1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0, 1, 1], lead: [7, null, 12, null, 14, 15, 14, 12, 15, null, 14, null, 12, null, 11, null] },
  tab: { bpm: 112, root: 36, pluck: true, prog: [[0, 3, 7, 10], [5, 8, 12, 15], [0, 3, 7, 10], [-5, -1, 2, 5]], bass: [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 1], lead: [null, null, 15, null, 14, null, null, 12, null, null, 10, null, 7, null, null, null] },
  cheese: { bpm: 148, root: 41, prog: [[0, 3, 7, 12], [-4, 0, 3, 8], [3, 7, 10, 15], [-2, 2, 5, 10]], bass: [1, 0, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0, 1, 0, 1, 1], lead: [12, null, 12, 15, null, 14, 12, null, 19, null, 17, 15, null, 14, 10, null] },
  menu: { bpm: 96, root: 43, prog: [[0, 4, 7, 11], [-3, 0, 4, 7], [5, 9, 12, 16], [-5, -1, 2, 5]], bass: [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0], lead: [null, null, 16, null, null, null, null, 14, null, null, 12, null, null, null, null, null] },
};
export class Music {
  constructor(name) { this.s = SONGS[name]; this.step = 0; this.level = .2; this.time = 0; this.spb = 60 / this.s.bpm; }
  get beat() { return this.time / this.spb; }
  update(dt) {
    this.time += dt;
    const sd = this.spb / 4;
    while (this.step * sd < this.time + .09) { if (ctx && ctx.state === 'running' && save.music && this.step * sd > this.time - .05) this.play(this.step, ctx.currentTime + Math.max(.001, this.step * sd - this.time)); this.step++; }
  }
  play(n, t) {
    const { s } = this, i = n % 16, bar = Math.floor(n / 16), ch = s.prog[bar % s.prog.length], L = this.level, o = music;
    const fill = bar % 8 === 7 && i >= 12;
    if (i % 4 === 0 && !(fill && L > .4)) { osc('sine', 150, t, .24, 1.0, o, { to: 43, slide: .09 }); noise(t, .012, .25, o, { type: 'highpass', f: 3000 }); }
    if (L > .12 && i % 4 === 2) noise(t, .06, .22, o, { type: 'highpass', f: 8500 });
    if (L > .35) noise(t, .025, i % 2 ? .06 : .1, o, { type: 'highpass', f: 9500 });
    if (L > .22 && i % 8 === 4) { noise(t, .15, .42, o, { f: 1700, q: .8, wet: .35 }); }
    if (s.bass[i]) { const f = hz(s.root + ch[0] - (i === 14 ? 0 : 12) + (ch[0] < -3 ? 12 : 0)); osc('sawtooth', f, t, .15, .22 + L * .1, o, { to: f * .995 }); osc('sine', f, t, .18, .38, o); }
    if (i % 16 === 0 || (L > .3 && (i === 6 || i === 11))) ch.forEach((c, q) => osc('sawtooth', hz(s.root + 12 + c), t, i ? .13 : .3 + .25 * (1 - L), .045 + L * .02, o, { wet: .5, detune: q % 2 ? 7 : -7 }));
    if (L > .5) osc('square', hz(s.root + 24 + ch[(i * 3) % 4] + (i % 8 > 5 ? 12 : 0)), t, .07, .035 + L * .02, o, { wet: .6 });
    if (L > .68 || (s === SONGS.menu)) { const m = s.lead[i]; if (m != null) osc('sawtooth', hz(s.root + 24 + m + (bar % 2 ? ch[0] > 0 ? 0 : 0 : 0)), t, .24, .07, o, { wet: .9, a: .01 }); }
    if (s.pluck) { const n = ch[[0, 2, 1, 3, 2, 1, 3, 2][i % 8]], f = hz(s.root + 24 + n); if (L > .2 && (i % 2 === 0 || L > .5)) { osc('triangle', f, t, .16, .2, o, { a: .002, to: f * .996, wet: .15 }); osc('sawtooth', f * 2, t, .05, .05, o, { a: .001 }); } }
    if (fill && L > .4) noise(t, .1, .25 + (i - 12) * .08, o, { f: 1500 + i * 60, q: .7 });
  }
}

// ---- voices: real clips if they exist, otherwise the phone's own robot voice (which is, honestly, funnier)
const bag = {};
export function pick(who, key, tier) {
  let list = LINES[who]?.[key]; if (!list) return ''; if (Array.isArray(list[0])) list = list[Math.min(tier || 0, list.length - 1)];
  const id = who + key + (tier || 0); if (!bag[id]?.length) bag[id] = list.map((_, i) => i).sort(() => Math.random() - .5);
  return list[bag[id].pop()];
}
export function say(who, text, { shout = 0 } = {}) {
  if (!save.voice || !text || !window.speechSynthesis) return;
  try {
    speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text.toLowerCase().replace(/(.)\1{2,}/g, '$1$1')); const v = ROSTER[who]?.voice || (who === 'bigcheese' ? { pitch: .2, rate: .82 } : {});
    u.pitch = Math.min(2, (v.pitch || 1) + shout * .12); u.rate = (v.rate || 1) + shout * .06; u.volume = 1; u.lang = 'en-US'; speechSynthesis.speak(u);
  } catch { /* no voices on this device */ }
}
