import * as THREE from 'three';
import { glow } from './textures.js';
export class Bits { // confetti, splashes and sparks in one draw call
  constructor(scene, n = 220) { this.floor = .02;
    this.n = n; this.i = 0; this.p = Array.from({ length: n }, () => ({ l: 0, x: 0, y: 0, z: 0, a: 0, b: 0, c: 0, s: 0, r: 0, w: 0, g: 9, d: .985 }));
    this.m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), n); this.m.frustumCulled = false; this.c = new THREE.Color(); this.o = new THREE.Object3D();
    for (let i = 0; i < n; i++) this.m.setColorAt(i, this.c); scene.add(this.m);
  }
  burst(pos, count, cols, { sp = 5, up = 2, size = .07, life = 1, g = 9, dir } = {}) {
    for (let k = 0; k < count; k++) { const q = this.p[this.i], a = Math.random() * 6.283, e = Math.random() * 2 - 1, r = Math.sqrt(1 - e * e), v = sp * (.35 + Math.random() * .65); q.l = q.L = life * (.6 + Math.random() * .6); q.x = pos.x; q.y = pos.y; q.z = pos.z; q.a = Math.cos(a) * r * v + (dir?.x || 0); q.b = e * v + up + (dir?.y || 0); q.c = Math.sin(a) * r * v + (dir?.z || 0); q.s = size * (.6 + Math.random() * .9); q.r = a; q.w = (Math.random() - .5) * 16; q.g = g; q.d = g < 5 ? .95 : .985; this.m.setColorAt(this.i, this.c.set(cols[k % cols.length])); this.i = (this.i + 1) % this.n; }
    this.m.instanceColor.needsUpdate = true;
  }
  update(dt) { const o = this.o; for (let i = 0; i < this.n; i++) { const q = this.p[i]; if (q.l > 0) { q.l -= dt; q.b -= q.g * dt; q.a *= q.d; q.c *= q.d; q.x += q.a * dt; q.y += q.b * dt; q.z += q.c * dt; q.r += q.w * dt; if (q.y < this.floor && this.floor > -9) { q.y = this.floor; q.a = q.c = q.w = 0; } o.position.set(q.x, q.y, q.z); o.rotation.set(q.r, q.r * .7, q.r * .4); o.scale.setScalar(q.s * Math.min(1, q.l * 4)); } else o.scale.setScalar(0); o.updateMatrix(); this.m.setMatrixAt(i, o.matrix); } this.m.instanceMatrix.needsUpdate = true; }
}
export function glowSprite(color, size, op = 1) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: op, fog: false })); s.scale.setScalar(size); return s; }
