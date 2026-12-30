// Shared touch controls: a floating thumbstick under the left thumb and one or two big buttons under the right.
// Keyboard: WASD or arrows to move, Space/J for the main button, K/L/Shift for the second.
const KEYS = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
export class Pad {
  constructor({ a, b }) {
    this.x = this.y = 0; this.held = {}; this.keys = new Set(); this.on = {}; const R = 58;
    const el = this.el = document.createElement('div'); el.className = 'pad'; el.innerHTML = `<div class="zone"></div><div class="stick"><i></i></div><button class="pa" aria-label="${a}"><span>${a}</span></button>${b ? `<button class="pb" aria-label="${b}"><span>${b}</span></button>` : ''}`;
    const zone = el.querySelector('.zone'), st = this.st = el.querySelector('.stick'), nub = st.firstChild; let id = null, ox = 0, oy = 0;
    const move = (e) => { let dx = e.clientX - ox, dy = e.clientY - oy; const d = Math.hypot(dx, dy); if (d > R) { ox += dx * (1 - R / d); oy += dy * (1 - R / d); dx *= R / d; dy *= R / d; st.style.left = ox + 'px'; st.style.top = oy + 'px'; } const k = d < 7 ? 0 : 1 / R; this.x = dx * k; this.y = dy * k; nub.style.transform = `translate(${dx}px,${dy}px)`; };
    const end = (e) => { if (e.pointerId !== id) return; id = null; this.x = this.y = 0; nub.style.transform = ''; st.classList.remove('on'); st.style.left = st.style.top = ''; };
    zone.addEventListener('pointerdown', (e) => { if (id !== null) return; id = e.pointerId; try { zone.setPointerCapture(id); } catch { /* fine without */ } ox = e.clientX; oy = e.clientY; st.style.left = ox + 'px'; st.style.top = oy + 'px'; st.classList.add('on'); move(e); });
    zone.addEventListener('pointermove', (e) => { if (e.pointerId === id) move(e); }); zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end);
    for (const [k, s] of [['a', '.pa'], ['b', '.pb']]) { const x = this[k + 'El'] = el.querySelector(s); if (!x) continue; const up = () => { this.held[k] = false; x.classList.remove('dn'); }; x.addEventListener('pointerdown', (e) => { e.preventDefault(); this.press(k); }); x.addEventListener('pointerup', up); x.addEventListener('pointercancel', up); x.addEventListener('pointerleave', up); }
    this.kd = (e) => { if (KEYS[e.code]) { this.keys.add(e.code); e.preventDefault(); } else if (!e.repeat) { if (['Space', 'KeyJ', 'Enter'].includes(e.code)) { e.preventDefault(); this.press('a'); } if (['KeyK', 'KeyL', 'ShiftLeft', 'ShiftRight'].includes(e.code)) this.press('b'); } };
    this.ku = (e) => { this.keys.delete(e.code); if (['Space', 'KeyJ', 'Enter'].includes(e.code)) { this.held.a = false; this.aEl.classList.remove('dn'); } if (['KeyK', 'KeyL', 'ShiftLeft', 'ShiftRight'].includes(e.code)) { this.held.b = false; this.bEl?.classList.remove('dn'); } };
    this.bl = () => { this.keys.clear(); this.held = {}; }; addEventListener('keydown', this.kd); addEventListener('keyup', this.ku); addEventListener('blur', this.bl); document.getElementById('ui').append(el); this.show(false);
  }
  press(k) { if (this.el.hidden) return; this.held[k] = true; this[k + 'El']?.classList.add('dn'); this.on[k]?.(); }
  /** Movement as [x, y], length at most 1. y is positive toward the player. */
  get dir() { let { x, y } = this; for (const k of this.keys) { x += KEYS[k][0]; y += KEYS[k][1]; } const d = Math.hypot(x, y); return d > 1 ? [x / d, y / d] : [x, y]; }
  set(k, text, state = '') { const x = this[k + 'El'], key = text + state; if (!x || x.dataset.k === key) return; x.dataset.k = key; x.firstChild.textContent = text; x.dataset.s = state; }
  show(on) { this.el.hidden = !on; if (!on) { this.x = this.y = 0; this.keys.clear(); this.held = {}; } }
  dispose() { this.el.remove(); removeEventListener('keydown', this.kd); removeEventListener('keyup', this.ku); removeEventListener('blur', this.bl); }
}
