import * as THREE from 'three';
import { save } from './core/save.js';
export const OUTFITS = {
  wex: [
    { id: 'classic', name: 'Black Tee, Big Chain', need: 'Always yours' },
    { id: 'gold', name: 'Der, But Gold', need: 'Earn 3 stars', ok: () => (save.levels.wex?.stars || 0) >= 3, top: '#ffb81f', bottom: '#14110c', plain: true },
    { id: 'cheddar', name: 'The Full Cheddar', need: 'Find the cheese', ok: () => !!save.cheese.wex, top: '#ff9a1f', bottom: '#ffcf5c', plain: true },
    { id: 'night', name: 'White Party (Not Invited)', need: 'Earn 2 stars', ok: () => (save.levels.wex?.stars || 0) >= 2, top: '#f2eee4', bottom: '#e9e4d8' },
  ],
};
export const unlocked = (who) => (OUTFITS[who] || []).filter((o) => !o.ok || o.ok());
// The clothes are painted into one picture, so an outfit recolours the dark fabric (never skin, chain or shoes) by where it sits on the body.
export function wear(ch, id) {
  const o = (OUTFITS[ch.id] || []).find((x) => x.id === id); if (!o?.top) return;
  ch.body.traverse((m) => { if (!m.isMesh || m.material.name !== 'photo') return; const k = m.material = m.material.clone(), T = new THREE.Color(o.top), B = new THREE.Color(o.bottom);
    k.customProgramCacheKey = () => 'outfit'; k.onBeforeCompile = (s) => { s.uniforms.uTop = { value: T }; s.uniforms.uBot = { value: B }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBody;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBody = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBody; uniform vec3 uTop, uBot;').replace('#include <map_fragment>', '#include <map_fragment>\n{ float l = dot(diffuseColor.rgb, vec3(.3, .59, .11)), mx = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)), mn = min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b)); float cloth = (1. - smoothstep(.085, .17, l)) * (1. - smoothstep(.07, .13, mx - mn)) * step(.19, vBody.y) * (1. - smoothstep(1.46, 1.5, vBody.y)) * (1. - step(.27, abs(vBody.x)) * (1. - step(1.12, vBody.y))); vec3 c = mix(uBot, uTop, smoothstep(.975, .985, vBody.y)); diffuseColor.rgb = mix(diffuseColor.rgb, c * clamp(.42 + l * 9., .3, 1.1), cloth); }'); }; });
}
