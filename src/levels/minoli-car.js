// Minoli's ride: an electric blue convertible of no particular make. Nose points along +z.
import * as THREE from 'three';
import { Build, G, M, mesh, box, cyl, label } from '../core/stage.js';
import { glowSprite } from '../core/particles.js';

const side = (pts, arches, r = .43) => { const s = new THREE.Shape(); s.moveTo(...pts[0]); for (const p of pts.slice(1)) s.lineTo(...p); for (const a of [...arches].sort((x, y) => y - x)) { s.lineTo(a + r, .22); s.absarc(a, .34, r, -.28, Math.PI + .28, false); s.lineTo(a - r, .22); } s.closePath(); return s; };
const slab = (shape, w, bevel = .05) => { const g = new THREE.ExtrudeGeometry(shape, { depth: w - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 14 }); g.translate(0, 0, -w / 2 + bevel); g.rotateY(-Math.PI / 2); return g; };
export function wheel(rim = '#d7dce4', r = .36) { const o = G(mesh(cyl(r, r, .26, 24), M('#15161a', .85), [0, 0, 0], [0, 0, Math.PI / 2]), mesh(cyl(r * .66, r * .66, .28, 20), M(rim, .25, .9), [0, 0, 0], [0, 0, Math.PI / 2])); for (let i = 0; i < 5; i++) o.add(mesh(box(.3, r * 1.2, .05), M('#22252c', .5, .5), [0, 0, 0], [i * Math.PI / 5, 0, 0])); return o; }
export function roadster(color = '#1f6bff') {
  const o = new THREE.Group(), paint = M(color, .16, .35, { envMapIntensity: 1.5 }), dark = M('#14161c', .5), chrome = M('#e6ebf2', .12, 1), A = [1.38, -1.32];
  // shell: two flanks, then a hood and a rear deck between them
  const flank = side([[-2.18, .3], [-2.22, .74], [-2.1, .9], [-.9, .96], [-.55, .86], [.62, .84], [.9, .9], [1.9, .8], [2.2, .64], [2.22, .3]], A); for (const x of [-.86, .86]) o.add(mesh(slab(flank, .2, .06), paint, [x, 0, 0]));
  const hood = new THREE.Shape([[.72, .4], [.72, .93], [1.2, .95], [1.95, .85], [2.24, .66], [2.26, .3], [2.1, .24], [1.0, .24]].map((p) => new THREE.Vector2(...p))), deck = new THREE.Shape([[-.86, .4], [-.86, .97], [-1.6, .98], [-2.14, .93], [-2.26, .74], [-2.22, .28], [-1.0, .26]].map((p) => new THREE.Vector2(...p))); o.add(mesh(slab(hood, 1.62, .04), paint), mesh(slab(deck, 1.62, .04), paint));
  const B = new Build(); B.box('#14161c', 0, .3, -.05, 1.6, .12, 1.7); B.box('#101218', 0, .28, 0, 1.86, .1, 3.9); for (const x of [-.4, .4]) { B.box('#e9edf4', x, .47, -.32, .56, .16, .56); B.box('#e9edf4', x, .82, -.66, .56, .66, .16, { rx: -.16 }); B.box('#1f6bff', x, .84, -.57, .12, .6, .06, { rx: -.16 }); } B.box('#1b1e26', 0, .8, .62, 1.56, .22, .3); B.box('#2a2e38', 0, .5, -.05, .16, .2, 1.1); B.box('#0c0d10', 0, .5, 2.22, 1.2, .2, .06); for (let i = 0; i < 7; i++) B.box('#c8ced8', -.5 + i * .167, .5, 2.26, .02, .18, .03); B.box('#0c0d10', 0, .72, -2.24, 1.62, .15, .05); B.box('#c8ced8', 0, .34, 2.27, 1.7, .07, .08); B.box('#c8ced8', 0, .34, -2.25, 1.7, .07, .08); o.add(B.done({ r: .45, cast: true }));
  const L = new Build(), R = new Build(); for (const x of [-.7, .7]) L.box('#fff6d8', x, .68, 2.2, .3, .12, .1); for (let i = 0; i < 6; i++) R.box('#ff2a3a', (i < 3 ? -1 : 1) * (.32 + (i % 3) * .2), .72, -2.275, .15, .1, .03); o.add(L.done({ basic: true }), R.done({ basic: true }));
  for (const x of [-.07, .07]) o.add(mesh(box(.06, .012, 1.4), M('#fff', .3), [x * 1.8, .945, 1.42], [.09, 0, 0]));
  // windshield
  const w = G(), gl = new THREE.MeshPhysicalMaterial({ color: '#bfe6ff', roughness: .04, metalness: 0, transparent: true, opacity: .1, envMapIntensity: 1.4, side: THREE.DoubleSide, depthWrite: false }), g = mesh(box(1.5, .5, .015), gl, [0, .25, 0]); g.castShadow = false; w.add(g, mesh(box(1.6, .045, .05), chrome, [0, .51, 0])); for (const x of [-.78, .78]) w.add(mesh(box(.045, .52, .05), chrome, [x, .25, 0])); w.position.set(0, .9, .66); w.rotation.x = -.42; o.add(w);
  const st = mesh(new THREE.TorusGeometry(.17, .022, 8, 22), dark, [.4, .93, .36], [-.5, 0, 0]); o.add(st); for (const s of [-1, 1]) o.add(mesh(box(.2, .12, .1), paint, [s * 1.04, .98, .5]));
  const plate = mesh(new THREE.PlaneGeometry(.52, .16), new THREE.MeshBasicMaterial({ map: label(['NO MARX'], { w: 256, h: 80, bg: '#ffd23b', fg: '#17122b', size: 60 }), toneMapped: false }), [0, .53, -2.27], [0, Math.PI, 0]); o.add(plate);
  const wh = A.flatMap((z) => [-.86, .86].map((x) => { const k = wheel(); k.position.set(x, .36, z); o.add(k); return k; })), under = glowSprite('#2f8bff', 5, .35); under.position.y = .1; under.scale.set(4.2, 1.6, 1); o.add(under);
  return { o, wheels: wh, steer: st, windshield: w, glass: g, under, roll(d) { for (const k of wh) k.rotation.x += d / .36; } };
}
