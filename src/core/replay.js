// Slow-motion replays. Remembers where everything was for the last few seconds, then plays it back from a better angle.
// Used sparingly: levels call it once or twice, for a boss finish or something truly stupid. A tap skips it.
import { camera, engine } from './engine.js';
const N = 11; // position 3, rotation 4, scale 3, visible 1
export class Replay {
  constructor(ui, seconds = 3.2) { this.ui = ui; this.max = Math.round(seconds * 60); this.list = []; this.frames = []; this.free = []; this.active = false; this.acc = 0; }
  track(...roots) { for (const r of roots) r.traverse((o) => { if (!o.isLight) this.list.push(o); }); }
  grab(buf) { let i = 0; for (const o of this.list) { const p = o.position, q = o.quaternion, s = o.scale; buf[i] = p.x; buf[i + 1] = p.y; buf[i + 2] = p.z; buf[i + 3] = q.x; buf[i + 4] = q.y; buf[i + 5] = q.z; buf[i + 6] = q.w; buf[i + 7] = s.x; buf[i + 8] = s.y; buf[i + 9] = s.z; buf[i + 10] = o.visible ? 1 : 0; i += N; } return buf; }
  put(A, B, t) { let i = 0; const m = (k) => A[k] + (B[k] - A[k]) * t; for (const o of this.list) { o.position.set(m(i), m(i + 1), m(i + 2)); const s = A[i + 3] * B[i + 3] + A[i + 4] * B[i + 4] + A[i + 5] * B[i + 5] + A[i + 6] * B[i + 6] < 0 ? -1 : 1; o.quaternion.set(A[i + 3] + (s * B[i + 3] - A[i + 3]) * t, A[i + 4] + (s * B[i + 4] - A[i + 4]) * t, A[i + 5] + (s * B[i + 5] - A[i + 5]) * t, A[i + 6] + (s * B[i + 6] - A[i + 6]) * t).normalize(); o.scale.set(m(i + 7), m(i + 8), m(i + 9)); o.visible = A[i + 10] > .5; i += N; } }
  record(dt) { if (this.active || dt <= 0) return; this.acc += dt; if (this.acc < 1 / 62) return; this.acc = 0; const b = this.frames.length >= this.max ? this.frames.shift() : this.free.pop() || new Float32Array(this.list.length * N); this.frames.push(this.grab(b)); }
  /** cam(u) places the camera for u from 0 to 1. Resolves when finished or skipped; everything is put back where it was. */
  play(cam, { seconds = 2, rate = .4, label = 'REPLAY', at } = {}) {
    const n = Math.min(this.frames.length, Math.round(seconds * 60)); if (n < 20) return Promise.resolve();
    this.active = true; this.now = this.grab(new Float32Array(this.list.length * N)); this.clip = this.frames.slice(-n); this.t = 0; this.rate = rate; this.cam = cam; this.at = at; this.fov = camera.fov; engine.freeze = 0; engine.slowT = 0; this.ui.replay(label, () => this.stop());
    return new Promise((r) => { this.res = r; });
  }
  update(real) { // call instead of the level's own update while active
    this.t += real * 60 * this.rate; const last = this.clip.length - 1, i = Math.min(last, Math.floor(this.t)), u = Math.min(1, this.t / last); this.put(this.clip[i], this.clip[Math.min(last, i + 1)], this.t - Math.floor(this.t)); this.at?.(u); this.cam(u); camera.updateProjectionMatrix(); if (this.t >= last) this.stop();
  }
  stop() { if (!this.active) return; this.active = false; this.put(this.now, this.now, 0); this.free.push(...this.frames.splice(0)); camera.fov = this.fov; camera.updateProjectionMatrix(); this.ui.replay(null); this.res?.(); this.res = null; }
}
