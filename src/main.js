import '@fontsource/anton/latin-400.css';
import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';
import './style.css';
import { engine, stats, renderer, camera } from './core/engine.js';
import { ui, starsFor, nextReady } from './core/ui.js';
import { vault } from './core/vault.js';
import { audio } from './core/audio.js';
import { save, record } from './core/save.js';
import { LEVELS } from './roster.js';
import { wear } from './outfits.js';
const LOADERS = { wex: () => import('./levels/wex.js').then((m) => m.WexLevel), mick: () => import('./levels/mick.js').then((m) => m.MickLevel), fratt: () => import('./levels/fratt.js').then((m) => m.FrattLevel), ian: () => import('./levels/ian.js').then((m) => m.IanLevel), marco: () => import('./levels/marco.js').then((m) => m.MarcoLevel), minoli: () => import('./levels/minoli.js').then((m) => m.MinoliLevel), romo: () => import('./levels/romo.js').then((m) => m.RomoLevel), james: () => import('./levels/james.js').then((m) => m.JamesLevel) };
const q = new URLSearchParams(location.search), dev = { demo: +q.get('demo') || 0 };
let playing = false, id = null, token = 0;
ui.go = {
  map() { token++; playing = false; engine.set(null); audio.muffle(false); ui.map(); },
  async play(lid) {
    const my = ++token; id = lid; playing = false; engine.set(null); audio.muffle(false); const l = LEVELS.find((x) => x.id === lid); ui.loading(l);
    try {
      await document.fonts.load('100px Anton'); const C = await LOADERS[lid](), lv = await new C(ui, { easy: save.easy, outfit: save.outfit[lid], demo: dev.demo }).load(); if (my !== token) return lv.dispose();
      renderer.compile(lv.scene, camera); engine.set(lv); ui.intro(l, () => { if (lv.easy !== save.easy) { lv.easy = save.easy; lv.reset(); } audio.unlock(); ui.hudOn(); lv.start(); playing = true; });
    } catch (e) { console.error(e); if (my === token) ui.pause(() => ui.go.play(lid), () => ui.go.map(), () => ui.go.play(lid)); }
  },
  outfit(o) { ui.go.play(id); },
  pause() { if (!playing || engine.paused || !['play'].includes(engine.level?.mode)) return; engine.paused = true; audio.suspend(); engine.level.pad?.show(false); ui.pause(() => { ui.clear(); engine.level?.pad?.show(true); audio.resume(); engine.paused = false; }, () => { audio.resume(); ui.go.map(); }, () => { audio.resume(); ui.go.play(id); }); },
  retry(easy) { const lv = engine.level; if (easy) lv.goEasy(); lv.retry(); },
};
ui.done = (r) => { playing = false; const l = LEVELS.find((x) => x.id === r.id); r.stars = starsFor(l, r.score); const rec = record(r.id, r); ui.results(l, r, rec, nextReady(r.id) ? 'Next level' : 'Roll credits'); };
addEventListener('pointerdown', (e) => { if (playing && !engine.paused && e.target.id === 'c') { audio.unlock(); engine.level?.tap?.(e.clientX, e.clientY); } }, { passive: true });
addEventListener('keydown', (e) => { if (e.repeat) return; if (e.code === 'Escape' || e.code === 'KeyP') ui.go.pause(); else if (playing && !engine.paused && ['Space', 'Enter', 'KeyJ'].includes(e.code)) { e.preventDefault(); if (engine.level?.tap) engine.level.tap(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden) ui.go.pause(); }); document.addEventListener('gesturestart', (e) => e.preventDefault()); document.addEventListener('contextmenu', (e) => e.preventDefault());
if (import.meta.env.DEV || q.has('test')) window.__g = { engine, ui, stats, save, renderer, camera };
const enter = () => (q.has('play') ? ui.go.play(q.get('play')) : ui.title());
vault.resume().catch(() => 'locked').then((s) => (s === 'open' ? enter() : ui.gate(enter)));
