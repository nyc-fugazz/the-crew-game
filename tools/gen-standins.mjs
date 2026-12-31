// Builds rigged stand-in humanoids (.glb) from smooth implicit surfaces.
// Usage: node tools/gen-standins.mjs [name ...]
import fs from 'node:fs';
import path from 'node:path';
import { MeshoptSimplifier as MS } from 'meshoptimizer';
await MS.ready;

const V = (x, y, z) => [x, y, z];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ---- distance functions
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const smax = (a, b, k) => -smin(-a, -b, k);
const ell = (p, c, r) => {
  const x = (p[0] - c[0]) / r[0], y = (p[1] - c[1]) / r[1], z = (p[2] - c[2]) / r[2];
  const k0 = Math.hypot(x, y, z), k1 = Math.hypot(x / r[0], y / r[1], z / r[2]);
  return k1 < 1e-9 ? -Math.min(...r) : k0 * (k0 - 1) / k1;
};
const cap = (p, a, b, ra, rb = ra) => {
  const pa = sub(p, a), ba = sub(b, a);
  const h = clamp((pa[0] * ba[0] + pa[1] * ba[1] + pa[2] * ba[2]) / (ba[0] ** 2 + ba[1] ** 2 + ba[2] ** 2), 0, 1);
  return Math.hypot(pa[0] - ba[0] * h, pa[1] - ba[1] * h, pa[2] - ba[2] * h) - mix(ra, rb, h);
};
const box = (p, c, h, r) => {
  const q = [Math.abs(p[0] - c[0]) - h[0] + r, Math.abs(p[1] - c[1]) - h[1] + r, Math.abs(p[2] - c[2]) - h[2] + r];
  return Math.hypot(Math.max(q[0], 0), Math.max(q[1], 0), Math.max(q[2], 0)) + Math.min(Math.max(...q), 0) - r;
};
const segDist = (p, a, b) => cap(p, a, b, 0);

// ---- skeleton (rest pose: arms 45 degrees down, facing +z, left is +x)
const S = Math.SQRT1_2;
const along = (o, d) => V(o[0] + S * d, o[1] - S * d, o[2]);
const J = {};
const add = (name, parent, pos, tail) => { J[name] = { name, parent, pos, tail }; };
add('Hips', null, V(0, .96, 0), V(0, 1.06, 0));
add('Spine', 'Hips', V(0, 1.06, 0), V(0, 1.24, 0));
add('Chest', 'Spine', V(0, 1.24, 0), V(0, 1.48, 0));
add('Neck', 'Chest', V(0, 1.50, -.012), V(0, 1.58, -.005));
add('Head', 'Neck', V(0, 1.585, -.005), V(0, 1.80, 0));
add('Jaw', 'Head', V(0, 1.665, .012), V(0, 1.60, .08));
for (const [s, k] of [['Left', 1], ['Right', -1]]) {
  const m = (p) => V(p[0] * k, p[1], p[2]);
  const sh = V(.172, 1.418, -.005), el = along(sh, .285), wr = along(el, .262);
  add(s + 'Shoulder', 'Chest', m(V(.045, 1.445, 0)), m(sh));
  add(s + 'Arm', s + 'Shoulder', m(sh), m(el));
  add(s + 'ForeArm', s + 'Arm', m(el), m(wr));
  add(s + 'Hand', s + 'ForeArm', m(wr), m(along(wr, .085)));
  const kn = along(wr, .092);
  const f = (o, zz) => V(o[0], o[1], zz);
  add(s + 'Index1', s + 'Hand', m(f(kn, .026)), m(f(along(kn, .04), .028)));
  add(s + 'Index2', s + 'Index1', m(f(along(kn, .04), .028)), m(f(along(kn, .082), .029)));
  add(s + 'Fingers1', s + 'Hand', m(f(kn, -.012)), m(f(along(kn, .042), -.012)));
  add(s + 'Fingers2', s + 'Fingers1', m(f(along(kn, .042), -.012)), m(f(along(kn, .086), -.012)));
  const th = along(wr, .025);
  add(s + 'Thumb', s + 'Hand', m(f(th, .026)), m(f(along(th, .05), .062)));
  add(s + 'UpLeg', 'Hips', m(V(.092, .93, 0)), m(V(.108, .505, .005)));
  add(s + 'Leg', s + 'UpLeg', m(V(.108, .505, .005)), m(V(.115, .095, -.018)));
  add(s + 'Foot', s + 'Leg', m(V(.115, .095, -.018)), m(V(.122, .035, .095)));
  add(s + 'Toe', s + 'Foot', m(V(.122, .035, .095)), m(V(.125, .03, .17)));
}
const names = Object.keys(J);
const jid = Object.fromEntries(names.map((n, i) => [n, i]));

// ---- surface nets
function mesh(sdf, lo, hi, h) {
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / h) + 1);
  const at = (i, j, k) => i + n[0] * (j + n[1] * k);
  const f = new Float32Array(n[0] * n[1] * n[2]);
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++)
    f[at(i, j, k)] = sdf([lo[0] + i * h, lo[1] + j * h, lo[2] + k * h]);
  const id = new Int32Array(f.length).fill(-1), pos = [], idx = [];
  const E = [[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    const c = [];
    for (let q = 0; q < 8; q++) c.push(f[at(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))]);
    const neg = c.filter((x) => x < 0).length;
    if (!neg || neg === 8) continue;
    let s = [0, 0, 0], m = 0;
    for (const [a, b] of E) if ((c[a] < 0) !== (c[b] < 0)) {
      const t = c[a] / (c[a] - c[b]);
      for (let d = 0; d < 3; d++) { const A = (a >> d) & 1, B = (b >> d) & 1; s[d] += A + (B - A) * t; }
      m++;
    }
    id[at(i, j, k)] = pos.length;
    pos.push([lo[0] + (i + s[0] / m) * h, lo[1] + (j + s[1] / m) * h, lo[2] + (k + s[2] / m) * h]);
  }
  const quad = (a, b, c, d, flip) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d);
  };
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) {
    const v = f[at(i, j, k)] < 0;
    if (v !== f[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !v);
    if (v !== f[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !v);
    if (v !== f[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !v);
  }
  const e = h * .35;
  const grad = (p) => [0, 1, 2].map((d) => { const a = [...p], b = [...p]; a[d] += e; b[d] -= e; return (sdf(a) - sdf(b)) / (2 * e); });
  const nb = pos.map(() => new Set());
  for (let t = 0; t < idx.length; t += 3) for (let q = 0; q < 3; q++) { nb[idx[t + q]].add(idx[t + (q + 1) % 3]); nb[idx[t + q]].add(idx[t + (q + 2) % 3]); }
  for (let it = 0; it < 3; it++) {
    const nx = pos.map((p, i) => { const s = [0, 0, 0]; for (const j of nb[i]) for (let d = 0; d < 3; d++) s[d] += pos[j][d] / nb[i].size; return p.map((x, d) => x + (s[d] - x) * .5); });
    nx.forEach((p, i) => { for (let r = 0; r < 2; r++) { const g = grad(p), v = sdf(p), l2 = Math.max(g[0] ** 2 + g[1] ** 2 + g[2] ** 2, .2); for (let d = 0; d < 3; d++) p[d] -= clamp(v / l2, -h * .4, h * .4) * g[d]; } pos[i] = p; });
  }
  const nor = pos.map((p) => {
    const g = [0, 1, 2].map((d) => { const a = [...p], b = [...p]; a[d] += e; b[d] -= e; return sdf(a) - sdf(b); });
    const l = len(g) || 1; return g.map((x) => x / l);
  });
  return { pos, nor, idx };
}
// tube along points with per-ring radii, rounded ends
function tube(pts, rad, seg = 10, squash = 1) {
  const pos = [], nor = [], idx = [];
  const dir0 = sub(pts[pts.length - 1], pts[0]); const L = len(dir0); const d = dir0.map((x) => x / L);
  let u = Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0];
  const cr = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
  let r = cr(u, d); let l = len(r); r = r.map((x) => x / l); u = cr(d, r);
  const rings = [];
  const N = pts.length - 1;
  for (const t of [-90, -50, -20]) rings.push([pts[0], rad[0], t]);
  for (let i = 0; i <= N; i++) rings.push([pts[i], rad[i], 0]);
  for (const t of [20, 50, 90]) rings.push([pts[N], rad[N], t]);
  rings.forEach(([p, R, t], ri) => {
    const a = t * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    for (let i = 0; i < seg; i++) {
      const th = i / seg * Math.PI * 2, x = Math.cos(th), y = Math.sin(th) * squash;
      const nn = [0, 1, 2].map((q) => (r[q] * x + u[q] * y) * c + d[q] * s);
      pos.push([0, 1, 2].map((q) => p[q] + nn[q] * R)); const ll = len(nn) || 1; nor.push(nn.map((q) => q / ll));
      if (ri < rings.length - 1) { const A = ri * seg + i, B = ri * seg + (i + 1) % seg; idx.push(A, B, B + seg, A, B + seg, A + seg); }
    }
  });
  return { pos, nor, idx };
}
const merge = (ms) => {
  const o = { pos: [], nor: [], idx: [], w: [], col: [] };
  for (const m of ms) { const b = o.pos.length; o.pos.push(...m.pos); o.nor.push(...m.nor); o.w.push(...m.w); o.col.push(...m.col); for (const i of m.idx) o.idx.push(i + b); }
  return o;
};
const skin = (m, bones, pow = 5) => {
  m.w = m.pos.map((p, i) => {
    let list = typeof bones === 'function' ? bones(p, i) : bones.map((b) => [b, 1 / (segDist(p, J[b].pos, J[b].tail) + .012) ** pow]);
    list = list.filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 4);
    const s = list.reduce((a, x) => a + x[1], 0);
    return list.map(([b, w]) => [jid[b], w / s]);
  });
  return m;
};
const paint = (m, fn) => { m.col = m.pos.map((p, i) => fn(p, m.nor[i])); return m; };
const flat = (c) => () => c;

// ---- the person
function person(o) {
  const q = o.detail ?? 1.55;                       // grid multiplier, higher = coarser
  const sx = o.shoulders ?? 1, bulk = o.bulk ?? 1, belly = o.belly ?? 0, hip = o.hips ?? 1;
  const W = 1;
  const parts = {};
  const MY = 1.6365;                              // mouth line
  const headSdf = (p0) => {
    const p = [Math.abs(p0[0]), p0[1], p0[2]];
    let d = ell(p, V(0, 1.712, -.006), V(.0765, .098, .0965));
    d = smin(d, ell(p, V(0, 1.648, .024), V(.0590 * (o.jaw ?? 1), .066, .066)), .035);
    d = smin(d, ell(p, V(0, 1.601, .066), V(.027 * (o.jaw ?? 1), .02, .022)), .03);
    d = smin(d, ell(p, V(.041, 1.668, .058), V(.023, .022, .024)), .03);           // cheekbone
    d = smin(d, cap(p, V(0, 1.722, .083), V(.042, 1.720, .068), .0125, .010), .018); // brow
    d = smax(d, -ell(p, V(.031, 1.700, .099), V(.017, .012, .014)), .014);           // socket
    d = smin(d, cap(p, V(0, 1.703, .088), V(0, 1.668, .110), .0085, .0115), .012);   // nose
    d = smin(d, ell(p, V(.0095, 1.6625, .101), V(.0085, .0075, .010)), .008);
    d = smin(d, cap(p, V(0, MY + .0145, .0905), V(.021, MY + .008, .079), .0058, .0035), .008); // lips
    d = smin(d, cap(p, V(0, MY - .0140, .0875), V(.020, MY - .007, .078), .0068, .0038), .008);
    d = smax(d, -ell(p, V(0, MY, .070), V(.0265, .0095, .036)), .004);               // mouth
    let ear = ell(p, V(.0795, 1.677, -.010), V(.0095, .031, .019));
    ear = smax(ear, -ell(p, V(.0885, 1.680, -.006), V(.006, .019, .010)), .006);
    d = smin(d, ear, .010);
    let neck = cap(p, V(0, 1.44, -.022), V(0, 1.625, -.012), .062 * Math.sqrt(bulk), .053 * Math.sqrt(bulk));
    neck = smin(neck, cap(p, V(0, 1.435, -.012), V(.12, 1.425, -.012), .05, .035), .06);
    d = smin(d, neck, .028);
    d = smin(d, ell(p, V(0, 1.395, .012), V(.12, .075, .075)), .05);
    return d;
  };
  const headW = (p) => {
    const jw = .003 + .045 * sstep(.024, .055, Math.abs(p[0])), jawT = sstep(MY + jw, MY - jw, p[1]) * sstep(-.005, .045, p[2]) * sstep(1.575, 1.592, p[1]);
    const cheek = sstep(MY + .03, MY - .02, p[1]) * sstep(-.005, .05, p[2]) * .0;
    const j = Math.max(jawT, cheek);
    const nk = sstep(1.62, 1.54, p[1] - p[2] * .35), ch = sstep(1.53, 1.46, p[1]);
    const sh = ch * sstep(.05, .14, Math.abs(p[0])) * .4;
    return [['Head', (1 - nk) * (1 - j)], ['Jaw', j], ['Neck', nk * (1 - ch) * (1 - j)], ['Chest', ch - sh], [(p[0] > 0 ? 'Left' : 'Right') + 'Shoulder', sh]];
  };
  const sk = o.skin, dark = sk.map((x) => x * .72), lip = [sk[0] * .82, sk[1] * .60, sk[2] * .60];
  let head = mesh(headSdf, V(-.17, 1.36, -.125), V(.17, 1.83, .145), .0052 * (q > 2 ? q : 1.2));
  skin(head, headW);
  paint(head, (p) => {
    const ax = Math.abs(p[0]);
    if (ell([ax, p[1], p[2]], V(0, MY, .066), V(.028, .0115, .034)) < 0 && p[2] < .088) return [.16, .03, .035];
    let c = [...sk];
    const L = sstep(.0045, .001, Math.min(cap([ax, p[1], p[2]], V(0, MY + .013, .093), V(.021, MY + .007, .080), .006, .003), cap([ax, p[1], p[2]], V(0, MY - .013, .090), V(.020, MY - .006, .079), .007, .003)));
    c = c.map((x, i) => mix(x, lip[i], L * .8));
    const blush = sstep(.034, .0, len(sub([ax, p[1], p[2]], V(.046, 1.662, .068)))) * .35 + sstep(.02, 0, len(sub([ax, p[1], p[2]], V(0, 1.665, .115)))) * .3;
    c = [c[0] * (1 + blush * .10), c[1] * (1 - blush * .18), c[2] * (1 - blush * .18)];
    if (o.stubble) {
      const s = sstep(1.672, 1.645, p[1] + ax * -.25) * sstep(.0, .03, p[2] + .02) * sstep(1.565, 1.59, p[1]) * o.stubble * (1 - L);
      c = c.map((x, i) => mix(x, o.hair[i] * .8 + .05, s * .55));
    }
    const ao = sstep(.022, .0, len(sub([ax, p[1], p[2]], V(.031, 1.700, .088)))) * .35;
    return c.map((x) => x * (1 - ao));
  });
  const skinParts = [head];

  for (const [s, k] of [['Left', 1], ['Right', -1]]) {
    const m = (p) => V(p[0] * k, p[1], p[2]);
    const sh = m(J[s + 'Arm'].pos), el = J[s + 'ForeArm'].pos, wr = J[s + 'Hand'].pos, kn = J[s + 'Index1'].pos, up = J[s + 'Arm'].pos;
    const L = (a, b, t) => a.map((x, i) => mix(x, b[i], t));
    if ((o.sleeve ?? .55) < 1.9) {
      const a0 = (o.sleeve ?? .55) > 1 ? .9 : Math.max(.42, (o.sleeve ?? .55) - .16);
      const armSdf = (p) => {
        let d = cap(p, L(up, el, a0), el, .045 * bulk, .039 * bulk);
        if (a0 < .7) d = smin(d, ell(p, L(up, el, .62), V(.050 * bulk, .054 * bulk, .046 * bulk)), .03);
        d = smin(d, cap(p, el, L(el, wr, .45), .040 * bulk, .042 * bulk), .02);
        d = smin(d, cap(p, L(el, wr, .4), wr, .041 * bulk, .0265), .02);
        return d;
      };
      const lo = [0, 1, 2].map((i) => Math.min(up[i], wr[i]) - .08), hi = [0, 1, 2].map((i) => Math.max(up[i], wr[i]) + .08);
      const a = mesh(armSdf, lo, hi, .0120 * q);
      skinParts.push(paint(skin(a, [s + 'Arm', s + 'ForeArm', s + 'Hand'], 6), flat(sk)));
    }
    const pc = L(wr, kn, .56); pc[2] = 0;
    const palm = (p) => {
      const dx = (p[0] - pc[0]) * k, dy = p[1] - pc[1];
      const a = dx * S - dy * S, b = dx * S + dy * S;         // along the arm, across the palm thickness
      let d = box([a, b, p[2]], V(0, 0, .002), V(.047, .0145, .041), .0135);
      d = smin(d, box([a, b, p[2]], V(-.055, 0, 0), V(.02, .018, .024), .016), .025);
      return smin(d, ell([a, b, p[2]], V(-.018, -.006, .031), V(.03, .017, .018)), .015);
    };
    const pm = mesh(palm, pc.map((x) => x - .095), pc.map((x) => x + .095), .0065 * q);
    skinParts.push(paint(skin(pm, (p) => { const t = sstep(-.02, .03, ((p[0] - wr[0]) * k * S - (p[1] - wr[1]) * S)); return [[s + 'Hand', t], [s + 'ForeArm', 1 - t]]; }), flat(sk)));
    const seg = q > 1.5 ? 6 : 9;
    const finger = (z, z2, Ln, r, b1, b2) => {
      const A = V(kn[0] - S * .012 * k, kn[1] + S * .012, z), pts = [], rad = [];
      for (let i = 0; i <= 6; i++) { const t = i / 6; pts.push(V(A[0] + S * Ln * t * k, A[1] - S * Ln * t, mix(z, z2, t))); rad.push(r * (1 - .22 * t) * (i === 3 ? 1.04 : 1)); }
      const f = tube(pts, rad, seg);
      return paint(skin(f, (p) => {
        const t = ((p[0] - A[0]) * k * S - (p[1] - A[1]) * S) / Ln;
        const a = sstep(0, .16, t), c = sstep(.42, .60, t);
        return [[s + 'Hand', 1 - a], [b1, a * (1 - c)], [b2, a * c]];
      }), (p) => { const t = ((p[0] - A[0]) * k * S - (p[1] - A[1]) * S) / Ln; return t > .82 ? [Math.min(1, sk[0] * 1.08), sk[1] * 1.0, sk[2] * 1.0] : sk; });
    };
    skinParts.push(finger(.0275, .031, .082, .0098, s + 'Index1', s + 'Index2'));
    skinParts.push(finger(.0085, .009, .090, .0100, s + 'Fingers1', s + 'Fingers2'));
    skinParts.push(finger(-.0105, -.013, .084, .0096, s + 'Fingers1', s + 'Fingers2'));
    skinParts.push(finger(-.0285, -.034, .066, .0084, s + 'Fingers1', s + 'Fingers2'));
    const T = J[s + 'Thumb'], tp = [], tr = [];
    for (let i = 0; i <= 4; i++) { const t = i / 4; tp.push(L(T.pos, T.tail, t * 1.12 - .08)); tr.push(.0128 - .0028 * t); }
    const thumb = tube(tp, tr, seg);
    skinParts.push(paint(skin(thumb, (p) => { const t = sstep(0, .02, len(sub(p, T.pos)) - .008); return [[s + 'Thumb', t], [s + 'Hand', 1 - t]]; }), flat(sk)));
  }
  if (o.shorts) for (const [s, k] of [['Left', 1], ['Right', -1]]) {
    const a = J[s + 'UpLeg'].pos, b = J[s + 'Leg'].pos, c = J[s + 'Foot'].pos;
    const leg = (p) => {
      let d = cap(p, V(a[0], .70, 0), b, .070 * bulk, .052 * bulk);
      d = smin(d, cap(p, b, V(c[0], .33, -.016), .050 * bulk, .056 * bulk), .03);
      return smin(d, cap(p, V(c[0], .33, -.016), c, .054 * bulk, .034), .03);
    };
    const m = mesh(leg, V(k > 0 ? .01 : -.21, .05, -.11), V(k > 0 ? .21 : -.01, .74, .11), .0125 * q);
    skinParts.push(paint(skin(m, [s + 'UpLeg', s + 'Leg', s + 'Foot'], 6), flat(sk)));
  }
  parts.skin = merge(skinParts);

  // teeth
  const arc = (y, r) => { const pts = [], rad = []; for (let i = 0; i <= 8; i++) { const t = (i / 8 - .5) * 2; pts.push(V(t * .0215, y, .0835 - t * t * .013)); rad.push(r); } return tube(pts, rad, 6); };
  const tu = arc(MY + .0080, .0046), tl = arc(MY - .0088, .0042);
  paint(skin(tu, () => [['Head', 1]]), flat([.93, .91, .86])); paint(skin(tl, () => [['Jaw', 1]]), flat([.90, .88, .83]));
  parts.teeth = merge([tu, tl]);

  // torso garment
  const sl = o.sleeve ?? .55, open = o.collar ?? 'camp', hem = o.hem ?? .885;
  const shirt = (p) => {
    const ax = Math.abs(p[0]), P = [ax, p[1], p[2]];
    let d = ell(P, V(0, 1.315, .004), V(.180 * sx, .175, .122 * Math.sqrt(bulk)));
    d = smin(d, cap(P, V(0, 1.425, -.010), V(.138 * sx, 1.402, -.008), .066, .058), .05);
    d = smin(d, cap(P, V(.03, 1.485, -.022), V(.135 * sx, 1.425, -.012), .030, .034), .05);
    d = smin(d, ell(P, V(.075, 1.335, .062), V(.085, .07, .062)), .05);
    d = smin(d, ell(P, V(0, 1.10, .008 + belly * .03), V((.152 + belly * .03) * hip, .20, .118 + belly * .06)), .07);
    d = smin(d, ell(P, V(0, .945, .002), V((.168 + belly * .012) * hip, .12, .127 + belly * .02)), .06);
    const A = J.LeftArm.pos, B = J.LeftForeArm.pos, C = J.LeftHand.pos;
    const t1 = Math.min(sl, 1), e1 = A.map((x, i) => mix(x, B[i], t1));
    let s = cap(P, A, e1, .064 * bulk, (sl > 1 ? .052 : .067) * bulk);
    if (sl > 1) s = smin(s, cap(P, B, B.map((x, i) => mix(x, C[i], Math.min(1, sl - 1))), .053 * bulk, .040), .02);
    const cd = sl > 1 ? C.map((x, i) => mix(B[i], x, Math.min(1, sl - 1))) : e1;
    s = smax(s, (ax - cd[0]) * S - (p[1] - cd[1]) * S, .012);
    d = smin(d, s, .035);
    // cloth folds
    d += .0032 * Math.sin(p[1] * 46 + ax * 22 + Math.sin(p[2] * 30) * 1.4) * sstep(1.30, 1.02, p[1]);
    d += .0026 * Math.sin((ax + p[1]) * 70 + p[2] * 20) * sstep(.19, .27, ax);
    // flat cut at cuffs, hem, neck
    d = smax(d, hem + (o.tuck ? 0 : .012 * Math.cos(p[0] * 14)) - p[1], .016);
    const nr = open === 'suit' ? .060 : open === 'camp' ? .067 : .070;
    d = smax(d, -cap(P, V(0, 1.485, -.018), V(0, 1.60, -.015), nr, nr + .02), .014);
    if (open === 'camp' || open === 'suit') {
      const depth = open === 'suit' ? 1.27 : 1.335;
      const v = Math.max((ax - (p[1] - depth) * .34) * .95, .03 - p[2]);
      d = smax(d, -v, .014);
    }
    return d;
  };
  const top = mesh(shirt, V(-.66, .84, -.30), V(.66, 1.53, .36), .0112 * q);
  const side = (p) => (p[0] > 0 ? 'Left' : 'Right');
  skin(top, (p) => {
    const s = side(p), ax = Math.abs(p[0]);
    const D = (b, w = 1) => [b, w / (segDist(p, J[b].pos, J[b].tail) + .02) ** 5];
    const arm = sstep(.150, .235, ax + (1.44 - p[1]) * -.35 + (1.44 - p[1]) * .15);
    const fore = sl > 1 ? sstep(-.045, .045, ((ax - J.LeftForeArm.pos[0]) * S - (p[1] - J.LeftForeArm.pos[1]) * S)) * arm : 0;
    const body = 1 - arm;
    const hp = sstep(1.09, .98, p[1]), ch = sstep(1.14, 1.30, p[1]), clav = ch * sstep(.05, .16, ax) * sstep(1.34, 1.44, p[1]) * .55;
    const leg = sstep(.96, .87, p[1]) * sstep(0, .08, ax) * .45;
    return [[s + 'Arm', arm - fore], [s + 'ForeArm', fore], ['Hips', body * hp * (1 - leg)], [s + 'UpLeg', body * hp * leg], ['Spine', body * (1 - hp) * (1 - ch)], ['Chest', body * (1 - hp) * (ch - clav)], [s + 'Shoulder', body * (1 - hp) * clav]];
  });
  const trim = o.trim ?? [.95, .95, .95];
  paint(top, (p, n) => {
    const ax = Math.abs(p[0]), front = p[2] > .03 && n[2] > .1;
    let c = [1, 1, 1];
    if (open === 'camp') { }
    if (open === 'suit') { }
    if (open === 'coat') { }
    if (o.stripe && p[1] > 1.21 && p[1] < 1.255 && ax < .24) c = trim;
    if (p[1] < hem + .016) c = c.map((x) => x * .86);
    return c;
  });
  // collars, plackets and buttons are real geometry so their edges stay crisp
  const surfZ = (x, y) => { let z = .26; for (let i = 0; i < 40; i++) { const d = shirt([x, y, z]); if (d < .0008) break; z -= Math.max(d * .7, .0006); } return z; };
  const strip = (rows, col, lift = .004) => {       // rows: [[xIn,y],[xOut,y]] conformed to the chest
    const pos = [], nor = [], idx = []; const nU = 5;
    rows.forEach(([a, b], r) => { for (let i = 0; i < nU; i++) { const t = i / (nU - 1), x = mix(a[0], b[0], t), y = mix(a[1], b[1], t); pos.push([x, y, Math.max(surfZ(x, y), a[2] ?? -9) + lift * (i === 0 || i === nU - 1 ? .3 : 1)]); nor.push([x * 1.5, .15, 1].map((v, _, q) => v / len(q))); } if (r) for (let i = 0; i < nU - 1; i++) { const A = (r - 1) * nU + i, B = A + nU; idx.push(A, B, B + 1, A, B + 1, A + 1, A, B + 1, B, A, A + 1, B + 1); } });
    return paint(skin({ pos, nor, idx }, (p) => [['Chest', sstep(1.14, 1.3, p[1])], ['Spine', sstep(1.3, 1.14, p[1]) * sstep(.98, 1.09, p[1])], ['Hips', sstep(1.09, .98, p[1])]]), flat(col));
  };
  const tr2 = [];
  const btn = (x, y, r = .0075) => { const z = surfZ(x, y); return paint(skin(tube([V(x, y, z - .002), V(x, y, z + .003)], [r, r], 8), (p) => [['Chest', sstep(1.14, 1.3, p[1])], ['Spine', sstep(1.3, 1.14, p[1]) + .001]]), flat(trim)); };
  if (open === 'camp') {
    for (const k of [1, -1]) { const rows = []; for (let i = 0; i <= 8; i++) { const t = i / 8, y = 1.332 + t * .135, x = .004 + (y - 1.335) * .36; rows.push([[k * x, y], [k * (x + .010 + .032 * Math.sin(Math.min(1, t * 1.25) * 1.75)), y - .004 - t * .010]]); } tr2.push(strip(rows, trim, .006)); }
    for (let i = 0; i < 4; i++) tr2.push(btn(.0, 1.30 - i * .088, .006));
  }
  if (open === 'coat') for (let i = 0; i < 5; i++) for (const x of [-.055, .055]) tr2.push(btn(x, 1.37 - i * .078, .0095));
  const lapel = [];
  if (open === 'suit') {
    for (const k of [1, -1]) { const rows = []; for (let i = 0; i <= 10; i++) { const t = i / 10, y = 1.262 + t * .20, x = .002 + (y - 1.27) * .35; rows.push([[k * Math.max(.001, x), y], [k * (Math.max(.001, x) + .004 + .062 * Math.sin(Math.min(1, t * 1.1) * 1.7) * (t > .72 && t < .82 ? .72 : 1)), y]]); } lapel.push(strip(rows, [.72, .72, .72], .007)); }
    for (let i = 0; i < 2; i++) tr2.push(btn(.0, 1.235 - i * .10, .009));
  }
  parts.top = merge([top]);
  if (lapel.length) parts.lapel = merge(lapel);
  if (tr2.length) parts.trim = merge(tr2);
  if (open === 'suit') {
    const inner = mesh((p) => smax(ell(p, V(0, 1.33, .012), V(.12, .17, .105)), -cap(p, V(0, 1.49, -.018), V(0, 1.60, -.015), .058, .07), .008), V(-.14, 1.14, -.11), V(.14, 1.52, .14), .0125 * q);
    skin(inner, ['Chest', 'Spine']);
    paint(inner, flat([.93, .93, .93]));
    const tie = { pos: [], nor: [], idx: [] };
    for (let i = 0; i <= 8; i++) { const t = i / 8, y = 1.452 - t * .20, w = i === 0 ? .017 : i === 1 ? .012 : .013 + t * .018; for (const x of [-w, 0, w]) { tie.pos.push([x, y, .084 + .050 * Math.sin(Math.min(1, t * 1.15) * 1.5) + (x ? 0 : .007) + (i === 0 ? .006 : 0)]); tie.nor.push([x * 14, .1, .95].map((v, _, q) => v / len(q))); } if (i) for (let q = 0; q < 2; q++) { const A = (i - 1) * 3 + q; tie.idx.push(A, A + 3, A + 4, A, A + 4, A + 1); } }
    parts.inner = merge([inner, paint(skin(tie, () => [['Chest', 1]]), flat(trim))]);
  }

  // legs
  const pants = (p) => {
    const P = [Math.abs(p[0]), p[1], p[2]], a = J.LeftUpLeg.pos, b = J.LeftLeg.pos, c = J.LeftFoot.pos;
    let d = ell(P, V(0, .945, 0), V(.153 * hip + belly * .01, .105, .112 + belly * .012));
    d = smin(d, ell(P, V(.062, .90, -.045), V(.078, .085, .075)), .05);
    if (o.shorts) { d = smin(d, cap(P, V(a[0], .88, 0), V(b[0], .60, .004), .092 * bulk, .088 * bulk), .035); d = smax(d, .60 - p[1], .008); }
    else {
      d = smin(d, cap(P, V(a[0], .88, 0), b, .090 * bulk, .064 * bulk), .035);
      d = smin(d, cap(P, b, V(c[0], .10, -.012), .063 * bulk, .057), .03);
      d += .0028 * Math.sin(p[1] * 64 + P[0] * 25) * (sstep(.12, .0, Math.abs(p[1] - .50)) + sstep(.26, .10, p[1]));
      d = smax(d, .072 - p[1], .008);
    }
    return smax(d, p[1] - 1.035, .01);
  };
  const leg = mesh(pants, V(-.32, .05, -.23), V(.32, 1.06, .24), .0135 * q);
  skin(leg, (p) => {
    const s = side(p), ax = Math.abs(p[0]);
    const h = sstep(.86, .98, p[1] + (.09 - ax) * .5), kn = sstep(.565, .445, p[1]), mid = .5 + .5 * sstep(0, .035, ax), o2 = s === 'Left' ? 'Right' : 'Left';
    return [['Hips', h], [s + 'UpLeg', (1 - h) * (1 - kn) * mid], [o2 + 'UpLeg', (1 - h) * (1 - kn) * (1 - mid)], [s + 'Leg', (1 - h) * kn]];
  });
  paint(leg, (p, n) => (p[1] > .995 ? [.32, .24, .18] : Math.abs(n[2]) < .22 && Math.abs(p[0]) > .1 ? [.86, .86, .86] : [1, 1, 1]));
  parts.bottom = merge([leg]);

  // shoes
  const sh = [], so = [];
  for (const [s, k] of [['Left', 1], ['Right', -1]]) {
    const cx = .121;
    const upper = (p) => {
      const P = [p[0] * k, p[1], p[2]];
      let d = ell(P, V(cx + .004, .044, .108), V(.050, .042, .088));
      d = smin(d, ell(P, V(cx, .055, -.005), V(.043, .055, .078)), .04);
      d = smin(d, cap(P, V(cx - .004, .07, -.022), V(cx - .005, .118, -.022), .047, .046), .03);
      d = smax(d, p[1] - .128, .008); return smax(d, .018 - p[1], .006);
    };
    const u = mesh(upper, V(cx * k - .075, 0, -.115), V(cx * k + .075, .145, .215), .0095 * q);
    const w = (p) => { const t = sstep(.075, .125, p[2]), a = sstep(.09, .135, p[1]) * .6; return [[s + 'Foot', (1 - t) * (1 - a)], [s + 'Toe', t], [s + 'Leg', (1 - t) * a]]; };
    sh.push(paint(skin(u, w), (p) => (p[2] > .02 && p[2] < .10 && p[1] > .062 && Math.sin(p[2] * 330) > .1 && Math.abs(p[0] * k - cx) < .02 ? [.97, .97, .97] : [1, 1, 1])));
    const sole = { pos: [], nor: [], idx: [] }; const NS = 26;
    for (const [y, g, ny] of [[.001, -.002, -.6], [.006, .003, 0], [.022, .004, 0], [.030, -.001, .5]]) for (let i = 0; i < NS; i++) {
      const a = i / NS * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a), zc = sn > 0 ? .134 : -.036, w2 = .044 + (sn > 0 ? .009 : 0) + g;
      const pinch = 0; sole.pos.push([(cx + .003 + c * (w2 + pinch)) * k, y + (sn > .3 ? .004 * sn : 0), zc + sn * (sn > 0 ? .060 + g : .050 + g)]); sole.nor.push([c * k, ny, sn].map((v, _, q) => v / len(q)));
    }
    for (let r = 0; r < 3; r++) for (let i = 0; i < NS; i++) { const A = r * NS + i, B = r * NS + (i + 1) % NS; if (k > 0) sole.idx.push(A, B + NS, B, A, A + NS, B + NS); else sole.idx.push(A, B, B + NS, A, B + NS, A + NS); }
    for (let i = 1; i < NS - 1; i++) { if (k > 0) sole.idx.push(3 * NS, 3 * NS + i + 1, 3 * NS + i); else sole.idx.push(3 * NS, 3 * NS + i, 3 * NS + i + 1); }
    so.push(paint(skin(sole, w), flat([.92, .92, .9])));
  }
  parts.shoes = merge(sh); parts.sole = merge(so);

  // hair, brows, beard
  const hs = [];
  const st = o.hairStyle ?? 'short';
  const noise = (p, f) => Math.sin(p[0] * f) * Math.sin(p[1] * f * 1.1 + 1) * Math.sin(p[2] * f * .9 + 2);
  if (st !== 'bald') {
    const hair = (p) => {
      const P = [Math.abs(p[0]), p[1], p[2]];
      const th = st === 'fade' ? .008 : st === 'short' ? .013 : st === 'curly' ? .026 : .016;
      let d = ell(P, V(0, 1.715, -.010), V(.0775 + th * .7, .100 + th, .0975 + th * .8));
      if (st === 'quiff' || st === 'short') d = smin(d, ell(P, V(0, 1.806, .035), V(.058, st === 'quiff' ? .032 : .018, .055)), .025);
      if (st === 'long') { d = smin(d, cap(P, V(.055, 1.72, -.045), V(.068, 1.50, -.062), .042, .034), .04); d = smin(d, cap(P, V(0, 1.72, -.07), V(0, 1.47, -.075), .05, .045), .04); }
      if (st === 'bun') d = smin(d, ell(P, V(0, 1.80, -.085), V(.04, .038, .038)), .015);
      if (st === 'big') d = smin(d, ell(P, V(0, 1.77, -.035), V(.125, .125, .11)), .05);
      if (st === 'big') d = smin(d, cap(P, V(.085, 1.70, -.045), V(.10, 1.52, -.05), .055, .04), .05);
      if (st === 'curly' || st === 'big') d += noise(p, 135) * .010 + noise(p, 220) * .004;
      else d += Math.sin(p[0] * 150 + p[2] * 30 + p[1] * 40) * .0014;
      // carve the face and sides
      const line = 1.757 + (st === 'quiff' ? .006 : 0) - P[0] * P[0] * 4;
      let face = Math.max(p[1] - line, .030 + (P[0] > .05 ? (P[0] - .05) * -1.2 : 0) - p[2]);
      if (st !== 'long' && st !== 'big') { const low = Math.max(p[1] - (1.672 + (p[2] < -.02 ? -.04 : .02)), -1); face = Math.min(face, low); }
      return smax(d, -face, .016);
    };
    const m = mesh(hair, V(-.17, st === 'long' || st === 'big' ? 1.42 : 1.60, -.18), V(.17, 1.92, .13), .0062 * q);
    hs.push(paint(skin(m, (p) => { const n = sstep(1.62, 1.50, p[1]); return [['Head', 1 - n], ['Neck', n * .5], ['Chest', n * .5]]; }), (p) => { const v = .95 + .1 * Math.sin(p[0] * 150 + p[2] * 30); return o.hair.map((x) => x * v); }));
  }
  for (const k of [1, -1]) {
    const pts = [], rad = []; for (let i = 0; i <= 5; i++) { const t = i / 5; pts.push(V(k * mix(.013, .050, t), 1.7225 + .0055 * Math.sin(t * 2.4), mix(.0985, .0755, t * t * .75 + t * .25))); rad.push(mix(.0048, .0026, t)); }
    hs.push(paint(skin(tube(pts, rad, 6), () => [['Head', 1]]), flat(o.hair)));
  }
  if (o.beard) {
    const b = mesh((p) => {
      let d = headSdf(p) - .007 - .002 * Math.sin(p[0] * 300 + p[1] * 200);
      const ax = Math.abs(p[0]);
      const keep = Math.max(p[1] - (1.612 + sstep(.024, .060, ax) * .075), 1.578 - p[1], .0 - p[2] - .0);
      const must = Math.max(Math.abs(p[1] - (1.6575 - ax * .2)) - .0042, ax - .030, .05 - p[2]);
      const gap = -ell(p, V(0, MY, .085), V(.029, .019, .03));
      return smax(smax(d, Math.min(keep, must), .006), gap, .004);
    }, V(-.095, 1.56, -.02), V(.095, 1.71, .135), .0050 * q);
    hs.push(paint(skin(b, (p) => { const j = p[1] < MY ? sstep(-.005, .045, p[2]) : 0; return [['Head', 1 - j], ['Jaw', j]]; }), flat(o.hair.map((x) => x * .9))));
  }
  parts.hair = merge(hs);

  // shades
  if (o.shades !== false) {
    const gl = [];
    for (const k of [1, -1]) {
      const l = { pos: [], nor: [], idx: [] }; const NL = 28, RL = 5;
      for (const [zo, dir] of [[.0025, 1], [-.0025, -1]]) { const base = l.pos.length;
        for (let r = 0; r <= RL; r++) for (let i = 0; i < NL; i++) {
          const a = i / NL * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a), pw = (v, e) => Math.sign(v) * Math.abs(v) ** e, rr = r / RL;
          const x = .0325 + pw(c, .62) * .0262 * rr * (1 + sn * .05), y = pw(sn, .62) * .0205 * rr * (sn < 0 ? 1.12 - .0 * c : .86);
          const z = .1080 - x * x * 7.0 + zo * (1 - rr ** 6) ;
          l.pos.push([x * k, 1.6985 + y, z]); l.nor.push([x * 14 * .9 * k, y * 9, 1 * dir].map((v, _, q) => v / len(q)));
          if (r) { const A = base + (r - 1) * NL + i, B = base + (r - 1) * NL + (i + 1) % NL; const f = (dir > 0) === (k > 0); if (f) l.idx.push(A, A + NL, B + NL, A, B + NL, B); else l.idx.push(A, B + NL, A + NL, A, B, B + NL); }
        } }
      gl.push(paint(skin(l, () => [['Head', 1]]), flat([1, 1, 1])));
    }
    parts.lens = merge(gl);
    const fr = [tube([V(-.011, 1.7055, .1065), V(0, 1.708, .1085), V(.011, 1.7055, .1065)], [.0024, .0022, .0024], 6)];
    for (const k of [1, -1]) fr.push(tube([V(k * .0575, 1.705, .080), V(k * .077, 1.703, .045), V(k * .083, 1.699, .0), V(k * .081, 1.690, -.02)], [.003, .0027, .0024, .002], 6));
    parts.frame = merge(fr.map((f) => paint(skin(f, () => [['Head', 1]]), flat([1, 1, 1]))));
  } else {
    const e = [];
    for (const k of [1, -1]) {
      const c = V(k * .031, 1.6985, .0755);
      const b = mesh((p) => ell(p, c, V(.0135, .0125, .0125)), c.map((x) => x - .018), c.map((x) => x + .018), .003);
      e.push(paint(skin(b, () => [['Head', 1]]), (p) => { const r = Math.hypot(p[0] - c[0], p[1] - c[1]); return p[2] < c[2] ? [.9, .9, .9] : r < .0026 ? [.02, .02, .02] : r < .0056 ? (o.eye ?? [.25, .15, .08]) : [.93, .92, .9]; }));
    }
    parts.eyes = merge(e);
  }
  if (o.chain) {
    const pts = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI * 2; pts.push(V(Math.sin(a) * .072, 1.452 - .052 * (1 + Math.cos(a)) * .5 - .0, -.008 + Math.cos(a) * .078)); }
    const c = []; for (let i = 0; i < 16; i++) c.push(paint(skin(tube([pts[i], pts[i + 1]], [.0036, .0036], 5), () => [['Chest', .7], ['Neck', .3]]), flat([1, 1, 1])));
    parts.gold = merge(c);
  }
  for (const m of Object.values(parts)) m.pos = m.pos.map(warp);
  return parts;
}
// heroic proportions: slightly bigger head on a shorter neck, bigger hands and feet
function warp(p) {
  const t = sstep(1.50, 1.60, p[1]) * (Math.abs(p[0]) < .2 ? 1 : 0), k = 1 + .13 * t, drop = .034 * sstep(1.47, 1.60, p[1]) * (Math.abs(p[0]) < .2 ? 1 : 0);
  return [p[0] * k, 1.56 + (p[1] - 1.56) * k - drop, (p[2] + .01) * k - .01];
}
const lin = (c) => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;

// ---- glb writer
const MATS = {
  lapel: { r: .5, m: 0 },
  trim: { r: .6, m: 0 },
  skin: { r: .52, m: 0 }, teeth: { r: .25, m: 0 }, top: { r: .78, m: 0 }, inner: { r: .7, m: 0 }, bottom: { r: .85, m: 0 }, shoes: { r: .55, m: 0 }, sole: { r: .7, m: 0 },
  hair: { r: .48, m: 0 }, lens: { r: .06, m: .6 }, frame: { r: .25, m: .7 }, gold: { r: .22, m: 1 }, eyes: { r: .08, m: 0 },
};
function reduce(m, ratio, err) {
  const P = new Float32Array(m.pos.flat()), n = m.pos.length, at = new Float32Array(n * 6);
  for (let i = 0; i < n; i++) { at.set(m.nor[i], i * 6); at.set(m.col[i], i * 6 + 3); }
  const [ix] = MS.simplifyWithAttributes(new Uint32Array(m.idx), P, 3, at, 6, [.35, .35, .35, .5, .5, .5], null, Math.floor(m.idx.length * ratio / 3) * 3, err, []);
  const map = new Map(), o = { pos: [], nor: [], col: [], w: [], idx: [] };
  for (const i of ix) { if (!map.has(i)) { map.set(i, o.pos.length); for (const k of ['pos', 'nor', 'col', 'w']) o[k].push(m[k][i]); } o.idx.push(map.get(i)); }
  return o;
}
function glb(parts, colors, file, lod) {
  for (const k in parts) if (parts[k].idx.length > 300 && k !== 'lapel' && k !== 'trim') parts[k] = reduce(parts[k], k === 'teeth' || k === 'lens' || k === 'gold' ? lod[0] * .6 : lod[0], lod[1]);
  const JW = Object.fromEntries(names.map((n) => [n, warp(J[n].pos)]));
  const bufs = [], views = [], acc = []; let off = 0;
  const push = (arr, target) => { const b = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength); const pad = (4 - b.length % 4) % 4; bufs.push(b, Buffer.alloc(pad)); views.push({ buffer: 0, byteOffset: off, byteLength: b.length, ...(target ? { target } : {}) }); off += b.length + pad; return views.length - 1; };
  const A = (arr, type, ct, count, x = {}, target = 34962) => { acc.push({ bufferView: push(arr, target), componentType: ct, count, type, ...x }); return acc.length - 1; };
  const prims = [], mats = []; let tris = 0;
  for (const [k, m] of Object.entries(parts)) {
    const n = m.pos.length; if (!n) continue; tris += m.idx.length / 3;
    const P = new Float32Array(m.pos.flat()), N = new Int8Array(n * 4), U = new Float32Array(n * 2), C = new Uint8Array(n * 4), JJ = new Uint8Array(n * 4), WW = new Uint8Array(n * 4);
    const mn = [9, 9, 9], mx = [-9, -9, -9];
    for (let i = 0; i < n; i++) {
      for (let d = 0; d < 3; d++) { mn[d] = Math.min(mn[d], P[i * 3 + d]); mx[d] = Math.max(mx[d], P[i * 3 + d]); N[i * 4 + d] = Math.round(m.nor[i][d] * 127); C[i * 4 + d] = Math.round(lin(clamp(m.col[i][d], 0, 1)) * 255); }
      C[i * 4 + 3] = 255;
      U[i * 2] = (m.pos[i][0] + m.pos[i][2] * .5) * 2; U[i * 2 + 1] = m.pos[i][1] * 2;
      let tot = 0; m.w[i].forEach(([b, w], q) => { JJ[i * 4 + q] = b; WW[i * 4 + q] = Math.round(w * 255); tot += WW[i * 4 + q]; }); WW[i * 4] += 255 - tot;
    }
    const at = { POSITION: A(P, 'VEC3', 5126, n, { min: mn, max: mx }), NORMAL: A(N, 'VEC3', 5120, n, { normalized: true }), TEXCOORD_0: A(U, 'VEC2', 5126, n), COLOR_0: A(C, 'VEC4', 5121, n, { normalized: true }), JOINTS_0: A(JJ, 'VEC4', 5121, n), WEIGHTS_0: A(WW, 'VEC4', 5121, n, { normalized: true }) };
    views[acc[at.NORMAL].bufferView].byteStride = 4;
    const I = n > 65535 ? new Uint32Array(m.idx) : new Uint16Array(m.idx);
    const c = colors[k] ?? [1, 1, 1];
    mats.push({ name: k, pbrMetallicRoughness: { baseColorFactor: [...c.map(lin), 1], roughnessFactor: MATS[k].r, metallicFactor: MATS[k].m } });
    prims.push({ attributes: at, indices: A(I, 'SCALAR', n > 65535 ? 5125 : 5123, I.length, {}, 34963), material: mats.length - 1 });
  }
  const ibm = new Float32Array(names.length * 16);
  names.forEach((nm, i) => { const p = JW[nm]; ibm.set([1,0,0,0, 0,1,0,0, 0,0,1,0, -p[0], -p[1], -p[2], 1], i * 16); });
  const ib = A(ibm, 'MAT4', 5126, names.length, {}, null);
  const nodes = names.map((nm) => { const p = JW[nm], q = J[nm].parent ? JW[J[nm].parent] : [0, 0, 0]; const ch = names.map((c, i) => [c, i]).filter(([c]) => J[c].parent === nm).map((x) => x[1]); return { name: nm, translation: sub(p, q), ...(ch.length ? { children: ch } : {}) }; });
  const mi = nodes.length; nodes.push({ name: 'Body', mesh: 0, skin: 0 }, { name: 'Root', children: [0, mi] });
  const json = { asset: { version: '2.0', generator: 'FFF stand-in generator' }, extensionsUsed: ['KHR_mesh_quantization'], extensionsRequired: ['KHR_mesh_quantization'], scene: 0, scenes: [{ nodes: [mi + 1] }], nodes, meshes: [{ primitives: prims }], materials: mats, skins: [{ joints: names.map((_, i) => i), inverseBindMatrices: ib, skeleton: 0 }], accessors: acc, bufferViews: views, buffers: [{ byteLength: off }] };
  let js = Buffer.from(JSON.stringify(json)); js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 32)]);
  const bin = Buffer.concat(bufs), h = Buffer.alloc(12), h1 = Buffer.alloc(8), h2 = Buffer.alloc(8);
  h.write('glTF', 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + js.length + bin.length, 8);
  h1.writeUInt32LE(js.length, 0); h1.write('JSON', 4); h2.writeUInt32LE(bin.length, 0); h2.write('BIN\0', 4);
  fs.writeFileSync(file, Buffer.concat([h, h1, js, h2, bin]));
  if (process.env.V) console.log(Object.entries(parts).map(([k, m]) => k + ':' + m.idx.length / 3).join(' '));
  console.log(path.basename(file), Math.round(tris) + ' tris', ((28 + js.length + bin.length) / 1024 | 0) + ' KB');
}

// ---- cast. Deliberately generic: these are NOT likenesses.
const T1 = [.80, .56, .43], T2 = [.66, .43, .31], T3 = [.87, .66, .54], T4 = [.40, .25, .17];
const BR = [.10, .06, .04], BK = [.035, .03, .032], DB = [.30, .19, .10], RD = [.36, .13, .05];

const CAST = {
  wex: [{ skin: T1, hair: BR, hairStyle: 'quiff', stubble: .35, collar: 'camp', sleeve: .62, shorts: true, chain: true, trim: [1, 1, 1] }, { top: [.36, .85, .10], bottom: [.90, .88, .82], shoes: [.93, .93, .93], lens: [.04, .05, .06], frame: [.05, .05, .05], gold: [1, .74, .30] }],
  james: [{ skin: T3, hair: BR, hairStyle: 'short', collar: 'camp', sleeve: .6, trim: [1, .72, .2] }, { top: [.045, .09, .26], bottom: [.12, .12, .14], shoes: [.85, .62, .2], lens: [.05, .05, .05], frame: [.8, .6, .2] }],
  marco: [{ skin: T1, hair: BK, hairStyle: 'curly', stubble: .6, collar: 'coat', sleeve: 1.5, bulk: 1.05, trim: [.12, .12, .12] }, { top: [.80, .07, .06], bottom: [.07, .07, .08], shoes: [.06, .06, .06], lens: [.05, .05, .05], frame: [.05, .05, .05] }],
  minoli: [{ skin: T2, hair: BK, hairStyle: 'fade', collar: 'suit', sleeve: 1.92, hem: .84, trim: [.8, .1, .1] }, { top: [.03, .22, .85], lapel: [.04, .2, .8], bottom: [.03, .16, .6], shoes: [.15, .07, .03], lens: [.05, .05, .05], frame: [.8, .6, .2] }],
  romo: [{ skin: T1, hair: BK, hairStyle: 'quiff', beard: true, collar: 'camp', sleeve: 1.9, chain: true, trim: [.1, .05, .1] }, { top: [.36, .08, .66], bottom: [.05, .05, .06], shoes: [.04, .04, .04], lens: [.05, .05, .05], frame: [.05, .05, .05], gold: [1, .74, .30] }],
  ian: [{ skin: T3, hair: DB, hairStyle: 'short', collar: 'suit', sleeve: 1.92, hem: .84, trim: [.95, .75, .2] }, { top: [.02, .42, .42], lapel: [.03, .45, .45], bottom: [.02, .30, .31], shoes: [.12, .06, .03], lens: [.05, .05, .05], frame: [.05, .05, .05] }],
  fratt: [{ skin: T3, hair: RD, hairStyle: 'short', beard: true, collar: 'tee', sleeve: 1.92, bulk: 1.1, belly: .5, stripe: true, trim: [.95, .95, .95] }, { top: [.92, .36, .04], bottom: [.10, .13, .20], shoes: [.10, .08, .07], lens: [.05, .05, .05], frame: [.05, .05, .05] }],
  // extras: low detail, used for crowds
  crowd_a: [{ detail: 2.4, skin: T1, hair: BK, hairStyle: 'short', collar: 'tee', sleeve: .55 }, { top: [1, 1, 1], bottom: [.12, .13, .2], shoes: [.8, .8, .8], lens: [.05, .05, .06], frame: [.1, .1, .1] }],
  crowd_b: [{ detail: 2.4, skin: T3, hair: DB, hairStyle: 'long', collar: 'tee', sleeve: .4, shoulders: .88, bulk: .86, hips: .98 }, { top: [1, 1, 1], bottom: [.8, .8, .78], shoes: [.8, .8, .8], lens: [.05, .05, .06], frame: [.1, .1, .1] }],
  crowd_c: [{ detail: 2.4, skin: T4, hair: BK, hairStyle: 'curly', collar: 'tee', sleeve: .55, bulk: 1.08, belly: .3, shorts: true }, { top: [1, 1, 1], bottom: [.3, .28, .25], shoes: [.8, .8, .8], lens: [.05, .05, .06], frame: [.1, .1, .1] }],
  // side characters that stand close to the camera: jurors, agents, bouncers, cooks. Also nobody in particular.
  npc_suit: [{ near: 1, skin: T3, hair: BK, hairStyle: 'fade', collar: 'suit', sleeve: 1.92, hem: .84, bulk: 1.06, trim: [.8, .8, .8] }, { top: [1, 1, 1], lapel: [.8, .8, .8], bottom: [1, 1, 1], shoes: [.06, .05, .05], lens: [.05, .05, .05], frame: [.05, .05, .05] }],
  npc_man: [{ near: 1, skin: T3, hair: DB, hairStyle: 'short', collar: 'tee', sleeve: 1.92, shades: false, trim: [.9, .9, .9] }, { top: [1, 1, 1], bottom: [1, 1, 1], shoes: [.2, .18, .17] }],
  npc_woman: [{ near: 1, skin: T3, hair: BR, hairStyle: 'long', collar: 'camp', sleeve: 1.9, shoulders: .88, bulk: .86, hips: .98, shades: false, trim: [.95, .95, .95] }, { top: [1, 1, 1], bottom: [1, 1, 1], shoes: [.2, .18, .17] }],
  npc_big: [{ near: 1, skin: T3, hair: BK, hairStyle: 'fade', beard: true, collar: 'tee', sleeve: 1.92, bulk: 1.42, belly: 1.5, shoulders: 1.14, shades: false }, { top: [1, 1, 1], bottom: [1, 1, 1], shoes: [.1, .09, .09] }],
  npc_star: [{ near: 1, skin: T3, hair: RD, hairStyle: 'big', collar: 'tee', sleeve: 1.92, shoulders: .9, bulk: .9, shades: false, hem: .93, tuck: true }, { top: [1, 1, 1], bottom: [1, 1, 1], shoes: [1, 1, 1] }],
};
const want = process.argv.slice(2);
fs.mkdirSync('public/models', { recursive: true });
for (const [n, [o, c]] of Object.entries(CAST)) if (!want.length || want.includes(n)) {
  const p = person(o); glb(p, c, `public/models/${n}.glb`, o.near ? [.2, .02] : o.detail ? [.13, .06] : [.55, .01]);
}
