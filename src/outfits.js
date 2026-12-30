import { save } from './core/save.js';
export const OUTFITS = {
  wex: [
    { id: 'classic', name: 'Beach Lawyer', need: 'Always yours' },
    { id: 'gold', name: 'Der, But Gold', need: 'Earn 3 stars', ok: () => (save.levels.wex?.stars || 0) >= 3, top: '#ffb81f', bottom: '#14110c', plain: true },
    { id: 'cheddar', name: 'The Cheddar Blazer', need: 'Find the cheese', ok: () => !!save.cheese.wex, top: '#ff9a1f', bottom: '#ffcf5c', plain: true },
    { id: 'night', name: 'Not Invited', need: 'Earn 2 stars', ok: () => (save.levels.wex?.stars || 0) >= 2, top: '#17171d', bottom: '#24242c' },
  ],
};
export const unlocked = (who) => (OUTFITS[who] || []).filter((o) => !o.ok || o.ok());
export function wear(ch, id) { const o = (OUTFITS[ch.id] || []).find((x) => x.id === id); if (!o?.top) return; ch.body.traverse((m) => { if (!m.isMesh) return; if (m.material.name === 'top') { m.material.color.set(o.top); if (o.plain) { m.material.map = null; m.material.needsUpdate = true; } } if (m.material.name === 'bottom') m.material.color.set(o.bottom); }); }
