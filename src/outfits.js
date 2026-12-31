import * as THREE from 'three';
import { save } from './core/save.js';
export const OUTFITS = {
  wex: [
    { id: 'classic', name: 'Black Tee, Big Chain', need: 'Always yours' },
    { id: 'gold', name: 'Der, But Gold', need: 'Earn 3 stars', ok: () => (save.levels.wex?.stars || 0) >= 3, top: '#ffb81f', bottom: '#14110c', plain: true },
    { id: 'cheddar', name: 'The Full Cheddar', need: 'Find the cheese', ok: () => !!save.cheese.wex, top: '#ff9a1f', bottom: '#ffcf5c', plain: true },
    { id: 'night', name: 'White Party (Not Invited)', need: 'Earn 2 stars', ok: () => (save.levels.wex?.stars || 0) >= 2, top: '#f2eee4', bottom: '#e9e4d8' },
  ],
  fratt: [
    { id: 'classic', name: 'Regulation Shorts', need: 'Always yours' },
    { id: 'gold', name: 'Priority Male', need: 'Earn 3 stars', ok: () => (save.levels.fratt?.stars || 0) >= 3, blue: '#ffb52e' },
    { id: 'cheddar', name: 'Aged In Transit', need: 'Find the cheese', ok: () => !!save.cheese.fratt, blue: '#ff8a1f' },
  ],
  ian: [
    { id: 'classic', name: 'Dry Clean Only', need: 'Always yours' },
    { id: 'gold', name: 'The Gold Standard of Proof', need: 'Earn 3 stars', ok: () => (save.levels.ian?.stars || 0) >= 3, suit: '#ffb52e' },
    { id: 'cheddar', name: 'Sharp Cheddar Suit', need: 'Find the cheese', ok: () => !!save.cheese.ian, suit: '#ff7f1a' },
  ],
  marco: [
    { id: 'classic', name: 'Whites (For Now)', need: 'Always yours' },
    { id: 'gold', name: 'Gold Leaf, $28 Extra', need: 'Earn 3 stars', ok: () => (save.levels.marco?.stars || 0) >= 3, white: '#ffc23a' },
    { id: 'cheddar', name: 'Quattro Formaggi', need: 'Find the cheese', ok: () => !!save.cheese.marco, white: '#ff8a1f' },
  ],
  minoli: [
    { id: 'classic', name: 'Midnight Leather', need: 'Always yours' },
    { id: 'gold', name: 'Gold Standard', need: 'Earn 3 stars', ok: () => (save.levels.minoli?.stars || 0) >= 3, dark: '#ffb52e' },
    { id: 'cheddar', name: 'Venture Cheddar', need: 'Find the cheese', ok: () => !!save.cheese.minoli, dark: '#ff7f1a' },
  ],
  romo: [
    { id: 'classic', name: 'Business Casualty', need: 'Always yours' },
    { id: 'gold', name: 'Gold Card (Expired)', need: 'Earn 3 stars', ok: () => (save.levels.romo?.stars || 0) >= 3, dark: '#ffb52e' },
    { id: 'cheddar', name: 'The Big Cheese', need: 'Find the cheese', ok: () => !!save.cheese.romo, dark: '#ff7f1a' },
  ],
  james: [
    { id: 'classic', name: 'Denim Boundaries', need: 'Always yours' },
    { id: 'gold', name: 'Solid Gold No', need: 'Earn 3 stars', ok: () => (save.levels.james?.stars || 0) >= 3, dark: '#ffb52e' },
    { id: 'cheddar', name: 'If You Can\'t Beat Them', need: 'Find the cheese', ok: () => !!save.cheese.james, dark: '#ff7f1a' },
  ],
};
export const unlocked = (who) => (OUTFITS[who] || []).filter((o) => !o.ok || o.ok());
// The clothes are painted into one picture, so an outfit recolours the dark fabric (never skin, chain or shoes) by where it sits on the body.
export function wear(ch, id) {
  const o = (OUTFITS[ch.id] || []).find((x) => x.id === id); if (o?.blue) return dye(ch, o.blue, 'smoothstep(.0, .05, diffuseColor.b - diffuseColor.r)'); if (o?.white) return dye(ch, o.white, 'smoothstep(.3, .46, l) * (1. - smoothstep(.12, .24, max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)) - min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b)))) * (1. - smoothstep(1.53, 1.57, vBody.y))', 1.15); if (o?.dark) return dye(ch, o.dark, '(1. - smoothstep(.1, .17, l)) * (1. - smoothstep(1.46, 1.5, vBody.y))', 7); if (o?.suit) return dye(ch, o.suit, '(1. - smoothstep(.1, .17, l)) * smoothstep(-.012, .004, diffuseColor.b - diffuseColor.r)', 9); if (!o?.top) return;
  ch.body.traverse((m) => { if (!m.isMesh || m.material.name !== 'photo') return; const k = m.material = m.material.clone(), T = new THREE.Color(o.top), B = new THREE.Color(o.bottom);
    k.customProgramCacheKey = () => 'outfit'; k.onBeforeCompile = (s) => { s.uniforms.uTop = { value: T }; s.uniforms.uBot = { value: B }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBody;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBody = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBody; uniform vec3 uTop, uBot;').replace('#include <map_fragment>', '#include <map_fragment>\n{ float l = dot(diffuseColor.rgb, vec3(.3, .59, .11)), mx = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)), mn = min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b)); float cloth = (1. - smoothstep(.085, .17, l)) * (1. - smoothstep(.07, .13, mx - mn)) * step(.19, vBody.y) * (1. - smoothstep(1.46, 1.5, vBody.y)) * (1. - step(.27, abs(vBody.x)) * (1. - step(1.12, vBody.y))); vec3 c = mix(uBot, uTop, smoothstep(.975, .985, vBody.y)); diffuseColor.rgb = mix(diffuseColor.rgb, c * clamp(.42 + l * 9., .3, 1.1), cloth); }'); }; });
}

// Simpler wardrobe change: whatever the mask picks out (0 to 1) is repainted, keeping its light and shade.
export function dye(ch, colour, mask, gain = 2.6) {
  ch.body.traverse((m) => { if (!m.isMesh || m.material.name !== 'photo') return; const k = m.material = m.material.clone(), C = new THREE.Color(colour); k.customProgramCacheKey = () => 'dye' + mask + gain;
    k.onBeforeCompile = (s) => { s.uniforms.uDye = { value: C }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBody;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBody = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBody; uniform vec3 uDye;').replace('#include <map_fragment>', `#include <map_fragment>\n{ float l = dot(diffuseColor.rgb, vec3(.3, .59, .11)); float k = clamp(${mask}, 0., 1.) * (1. - smoothstep(1.52, 1.56, vBody.y)); diffuseColor.rgb = mix(diffuseColor.rgb, uDye * clamp(l * ${gain.toFixed(2)}, 0., 1.4), k); }`); }; });
}
