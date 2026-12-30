const KEY = 'fff-save-v1';
const blank = () => ({ levels: {}, cheese: {}, outfit: {}, easy: false, music: true, sfx: true, voice: true, shake: true });
let d = blank();
try { d = { ...d, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* private mode: play without saving */ }
export const save = d;
export const store = () => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* ignore */ } };
export const wipe = () => { const keep = { music: d.music, sfx: d.sfx, voice: d.voice, shake: d.shake }; for (const k in d) delete d[k]; Object.assign(d, blank(), keep); store(); };
export const total = () => Object.values(d.levels).reduce((a, l) => a + (l.best || 0), 0);
export const starsTotal = () => Object.values(d.levels).reduce((a, l) => a + (l.stars || 0), 0);
export function record(id, res) {
  const p = d.levels[id] || { best: 0, stars: 0 };
  const out = { newBest: res.score > p.best, prev: p.best };
  d.levels[id] = { best: Math.max(p.best, res.score), stars: Math.max(p.stars, res.stars), done: true };
  if (res.cheese) d.cheese[id] = true;
  store(); return out;
}
