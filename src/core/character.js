import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';
import { ROSTER } from '../roster.js';
import { clothNormal, skinNormal, hairNormal } from './textures.js';
import { vault } from './vault.js';

const loader = new GLTFLoader(), cache = {};
export const loadModel = (n) => (cache[n] ??= vault.has(`models/${n}.glb`) ? vault.open(`models/${n}.glb`).then((b) => loader.parseAsync(b, '')) : loader.loadAsync(`${import.meta.env.BASE_URL}${import.meta.env.DEV && ROSTER[n] ? 'private/' : ''}models/${n}.glb`));

// Poses are written as if arms hang straight down: x = swing (negative is forward), z = out to the side.
// Right-side values mirror automatically, so equal numbers mean a symmetric pose.
const OFF = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -Math.PI / 4), OFFR = OFF.clone().invert();
const BONES = { hips: 'Hips', spine: 'Spine', chest: 'Chest', neck: 'Neck', head: 'Head', jaw: 'Jaw' };
for (const [s, S] of [['L', 'Left'], ['R', 'Right']]) Object.assign(BONES, { [s + 'sh']: S + 'Shoulder', [s + 'arm']: S + 'Arm', [s + 'fore']: S + 'ForeArm', [s + 'hand']: S + 'Hand', [s + 'idx1']: S + 'Index1', [s + 'idx2']: S + 'Index2', [s + 'fin1']: S + 'Fingers1', [s + 'fin2']: S + 'Fingers2', [s + 'thumb']: S + 'Thumb', [s + 'leg']: S + 'UpLeg', [s + 'knee']: S + 'Leg', [s + 'foot']: S + 'Foot' });
const KEYS = Object.keys(BONES), HANG = /^(.)(fore|hand|idx1|idx2|fin1|fin2|thumb)$/;
const e = new THREE.Euler(), q = new THREE.Quaternion();
function toQuat(k, v, out) {
  const right = k[0] === 'R' && k !== 'R', limb = /^[LR]/.test(k);
  e.set(v[0], limb && right ? -v[1] : v[1], limb && right ? -v[2] : v[2], 'YXZ'); out.setFromEuler(e);
  if (limb) { const o = right ? OFFR : OFF; if (k.slice(1) === 'arm') out.multiply(o); else if (HANG.test(k)) { q.copy(o).invert(); out.premultiply(q).multiply(o); } }
  return out;
}
const Z = [0, 0, 0];
export const mixPose = (a, b, t) => { const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const A = a[k] || Z, B = b[k] || Z; o[k] = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t]; } return o; };
const ease = (t) => t * t * (3 - 2 * t);
export const keys = (list, u) => { for (let i = 1; i < list.length; i++) if (u <= list[i][0]) return mixPose(list[i - 1][1], list[i][1], ease((u - list[i - 1][0]) / (list[i][0] - list[i - 1][0]))); return list[list.length - 1][1]; };
const fist = (s, c = 1) => ({ [s + 'idx1']: [0, 0, -1.3 * c], [s + 'idx2']: [0, 0, -1.5 * c], [s + 'fin1']: [0, 0, -1.4 * c], [s + 'fin2']: [0, 0, -1.6 * c], [s + 'thumb']: [0, 0, -.7 * c] });
const loose = { ...fist('L', .28), ...fist('R', .28) };
const SHUT = [-.21, 0, 0];

export const P = {
  stand: { ...loose, Larm: [.04, 0, .12], Rarm: [.04, 0, .12], Lfore: [-.28, 0, 0], Rfore: [-.28, 0, 0], jaw: SHUT, Lleg: [0, .1, .05], Rleg: [0, .1, .05] },
  ready: { ...fist('L', .45), ...fist('R', .45), pos: [0, -.085, 0], hips: [.12, -.18, 0], spine: [.1, .05, 0], chest: [.06, .1, 0], neck: [-.12, 0, 0], head: [-.1, .05, 0], jaw: SHUT, Larm: [-.62, .1, .42], Rarm: [-.5, .1, .5], Lfore: [-1.35, 0, -.25], Rfore: [-1.45, 0, -.25], Lleg: [-.52, .2, .2], Rleg: [-.32, .25, .2], Lknee: [.72, 0, 0], Rknee: [.66, 0, 0], Lfoot: [-.3, 0, 0], Rfoot: [-.42, 0, 0] },
  point: { ...fist('L', .9), ...fist('R', 1.25), Ridx1: [0, 0, .02], Ridx2: [0, 0, 0], Rthumb: [0, 0, -.2], pos: [0, -.10, .10], hips: [.05, .42, 0], spine: [.08, .12, .05], chest: [.10, .10, .04], neck: [.02, -.35, 0], head: [.05, -.24, -.14], jaw: [.40, 0, 0], Rsh: [0, .2, 0], Rarm: [-1.60, .34, .10], Rfore: [-.03, 0, 0], Larm: [.35, 0, .85], Lfore: [-1.7, 0, -1.1], Lleg: [.25, .2, .22], Rleg: [-.62, -.25, .12], Lknee: [.16, 0, 0], Rknee: [.62, 0, 0], Lfoot: [-.35, 0, 0], Rfoot: [-.05, 0, 0] },
  windR: { ...fist('L'), ...fist('R'), pos: [0, -.10, -.05], hips: [.08, -.5, 0], spine: [.05, -.25, 0], chest: [0, -.3, 0], head: [0, .7, 0], jaw: SHUT, Rarm: [.7, 0, .75], Rfore: [-1.7, 0, 0], Larm: [-1.0, 0, .3], Lfore: [-1.3, 0, 0], Lleg: [-.5, 0, .15], Rleg: [.15, 0, .2], Lknee: [.6, 0, 0], Rknee: [.5, 0, 0] },
  hitR: { ...fist('L'), ...fist('R'), pos: [0, -.12, .16], hips: [.18, .55, 0], spine: [.15, .3, 0], chest: [.12, .4, 0], head: [-.05, -.8, 0], jaw: [.25, 0, 0], Rarm: [-1.75, .35, .15], Rfore: [-.08, 0, 0], Larm: [.6, 0, .45], Lfore: [-1.5, 0, 0], Lleg: [.25, 0, .2], Rleg: [-.7, 0, .1], Lknee: [.35, 0, 0], Rknee: [.75, 0, 0] },
  windL: null, hitL: null,
  kickW: { ...loose, pos: [0, -.06, 0], hips: [-.1, -.5, 0], Rleg: [.7, 0, .1], Rknee: [1.4, 0, 0], Lleg: [-.12, 0, .1], Lknee: [.3, 0, 0], Larm: [-.8, 0, .8], Rarm: [.5, 0, .9], Lfore: [-.6, 0, 0], Rfore: [-.6, 0, 0], jaw: SHUT },
  kick: { ...loose, pos: [0, .02, 0], hips: [-.38, .45, 0], spine: [-.1, 0, 0], chest: [.1, 0, 0], head: [.35, -.3, 0], Rleg: [-1.75, 0, .1], Rknee: [.05, 0, 0], Rfoot: [.4, 0, 0], Lleg: [.35, 0, .05], Lknee: [.1, 0, 0], Larm: [.5, 0, 1.2], Rarm: [.7, 0, 1.0], Lfore: [-.4, 0, 0], Rfore: [-.4, 0, 0], jaw: [.3, 0, 0] },
  headW: { ...loose, pos: [0, -.16, -.05], hips: [-.15, 0, 0], spine: [-.25, 0, 0], chest: [-.2, 0, 0], head: [-.4, 0, 0], jaw: SHUT, Lleg: [-.7, 0, .2], Rleg: [-.7, 0, .2], Lknee: [1.3, 0, 0], Rknee: [1.3, 0, 0], Larm: [.7, 0, .6], Rarm: [.7, 0, .6], Lfore: [-.8, 0, 0], Rfore: [-.8, 0, 0] },
  header: { ...fist('L'), ...fist('R'), pos: [0, .28, .12], hips: [.25, 0, 0], spine: [.3, 0, 0], chest: [.2, 0, 0], head: [.45, 0, 0], jaw: [.2, 0, 0], Lleg: [.35, 0, .1], Rleg: [.15, 0, .1], Lknee: [.5, 0, 0], Rknee: [.8, 0, 0], Larm: [.5, 0, .9], Rarm: [.5, 0, .9], Lfore: [-1.2, 0, 0], Rfore: [-1.2, 0, 0] },
  hurt: { ...loose, pos: [0, -.06, -.28], hips: [-.45, .2, 0], spine: [-.3, .1, .1], chest: [-.2, .2, .1], head: [-.5, .4, .2], jaw: [.35, 0, 0], Larm: [-1.3, 0, 1.0], Rarm: [-1.0, 0, 1.3], Lfore: [-.9, 0, 0], Rfore: [-1.1, 0, 0], Lleg: [-.6, 0, .25], Rleg: [.2, 0, .3], Lknee: [.4, 0, 0], Rknee: [.7, 0, 0] },
  yay: { ...fist('L'), ...fist('R'), hips: [-.05, 0, 0], chest: [-.18, 0, 0], head: [-.2, 0, 0], jaw: [.36, 0, 0], Larm: [-2.75, 0, .35], Rarm: [-2.75, 0, .35], Lfore: [-.35, 0, 0], Rfore: [-.35, 0, 0], Lleg: [-.1, 0, .18], Rleg: [-.1, 0, .18], Lknee: [.15, 0, 0], Rknee: [.15, 0, 0] },
  sip: { ...loose, ...fist('R', .7), Rarm: [-1.1, .2, .25], Rfore: [-1.9, 0, -.5], head: [-.35, 0, 0], jaw: [-.05, 0, 0], Larm: [.1, 0, .5], Lfore: [-1.4, 0, -.9], Lleg: [0, 0, .1], Rleg: [0, .3, .1] },
  flat: { ...loose, pos: [0, -.78, 0], hips: [-1.52, 0, 0], head: [-.1, .5, 0], jaw: [.2, 0, 0], Larm: [-.2, 0, 1.4], Rarm: [-.1, 0, 1.5], Lfore: [-.3, 0, 0], Rfore: [-.2, 0, 0], Lleg: [-.05, 0, .35], Rleg: [-.05, 0, .35], Lknee: [.1, 0, 0], Rknee: [.1, 0, 0] },
};
Object.assign(P, {
  hamW: { ...fist('L', .5), ...fist('R'), pos: [0, -.42, .02], hips: [.35, 0, 0], spine: [.3, 0, 0], chest: [.2, -.25, 0], head: [.1, .1, 0], jaw: SHUT, Rarm: [-2.5, 0, .35], Rfore: [-1.1, 0, 0], Larm: [-.9, 0, .3], Lfore: [-.5, 0, 0], Lleg: [-1.5, 0, .25], Rleg: [-.55, 0, .2], Lknee: [1.75, 0, 0], Rknee: [1.75, 0, 0], Lfoot: [-.35, 0, 0], Rfoot: [.5, 0, 0] },
  hamH: { ...fist('L', .5), ...fist('R'), pos: [0, -.5, .04], hips: [.55, 0, 0], spine: [.42, 0, 0], chest: [.3, .15, 0], head: [-.05, 0, 0], jaw: [.05, 0, 0], Rarm: [-1.15, 0, .1], Rfore: [-.25, 0, 0], Larm: [-1, 0, .3], Lfore: [-.3, 0, 0], Lleg: [-1.65, 0, .25], Rleg: [-.5, 0, .2], Lknee: [1.9, 0, 0], Rknee: [1.85, 0, 0], Lfoot: [-.3, 0, 0], Rfoot: [.5, 0, 0] },
  heaveA: { ...fist('L'), ...fist('R'), pos: [0, -.3, .06], hips: [.7, 0, 0], spine: [.35, 0, 0], chest: [.2, 0, 0], head: [-.5, 0, 0], jaw: SHUT, Larm: [-1.6, 0, .05], Rarm: [-1.6, 0, .05], Lfore: [-.1, 0, 0], Rfore: [-.1, 0, 0], Lleg: [-1.3, 0, .3], Rleg: [-1.05, 0, .3], Lknee: [1.2, 0, 0], Rknee: [1.0, 0, 0] },
  heaveB: { ...fist('L'), ...fist('R'), pos: [0, -.2, -.22], hips: [-.25, 0, 0], spine: [-.15, 0, 0], chest: [-.15, 0, 0], head: [-.15, 0, 0], jaw: [.25, 0, 0], Larm: [-.75, 0, .2], Rarm: [-.75, 0, .2], Lfore: [-1.6, 0, 0], Rfore: [-1.6, 0, 0], Lleg: [-.75, 0, .25], Rleg: [-.5, 0, .25], Lknee: [.75, 0, 0], Rknee: [.6, 0, 0] },
  swatW: { ...fist('L'), ...fist('R'), pos: [0, -.1, 0], hips: [.05, -.6, 0], chest: [0, -.45, 0], head: [0, .8, 0], jaw: SHUT, Rarm: [-.4, -.6, 1.5], Rfore: [-.7, 0, 0], Larm: [-.9, 0, .5], Lfore: [-1.1, 0, 0], Lleg: [-.45, 0, .2], Rleg: [.1, 0, .2], Lknee: [.5, 0, 0], Rknee: [.4, 0, 0] },
  swatH: { ...fist('L'), ...fist('R'), pos: [0, -.13, .1], hips: [.2, .6, 0], chest: [.15, .5, 0], head: [0, -.8, 0], jaw: [.3, 0, 0], Rarm: [-1.5, .7, .1], Rfore: [-.2, 0, 0], Larm: [.5, 0, .7], Lfore: [-1, 0, 0], Lleg: [.1, 0, .2], Rleg: [-.6, 0, .15], Lknee: [.3, 0, 0], Rknee: [.7, 0, 0] },
  lemonA: { ...fist('L', .4), ...fist('R', .75), head: [-.55, 0, 0], neck: [-.2, 0, 0], chest: [-.12, 0, 0], jaw: [-.12, 0, 0], Rarm: [-2.05, .35, .15], Rfore: [-1.35, 0, -.45], Larm: [.1, 0, .35], Lfore: [-.5, 0, 0], Lleg: [0, .1, .1], Rleg: [0, .1, .1] },
  lemonB: { ...fist('L'), ...fist('R', 1), pos: [0, -.03, 0], head: [-.6, .05, 0], neck: [-.2, 0, 0], chest: [-.15, 0, 0], jaw: [.05, 0, 0], Rarm: [-2.1, .4, .12], Rfore: [-1.45, 0, -.5], Larm: [-.2, 0, .5], Lfore: [-1.3, 0, 0], Lleg: [-.1, .1, .12], Rleg: [-.1, .1, .12], Lknee: [.2, 0, 0], Rknee: [.2, 0, 0] },
  scream: { ...fist('L', .2), ...fist('R', .2), pos: [0, -.06, 0], hips: [-.1, 0, 0], chest: [-.2, 0, 0], head: [-.12, 0, 0], jaw: [.55, 0, 0], Larm: [-.5, 0, 1.35], Rarm: [-.5, 0, 1.35], Lfore: [-1.5, 0, -.4], Rfore: [-1.5, 0, -.4], Lleg: [-.3, .2, .28], Rleg: [-.3, .2, .28], Lknee: [.5, 0, 0], Rknee: [.5, 0, 0] },
});
const mirror = (p) => { const o = {}; for (const k in p) { const v = p[k], L = /^[LR]/.test(k); const n = k[0] === 'L' ? 'R' + k.slice(1) : k[0] === 'R' ? 'L' + k.slice(1) : k; o[n] = L ? v : k === 'pos' ? [-v[0], v[1], v[2]] : [v[0], -v[1], -v[2]]; } return o; };
P.windL = mirror(P.windR); P.hitL = mirror(P.hitR); P.kickWL = mirror(P.kickW); P.kickL = mirror(P.kick);

const S = Math.sin, add = (a, b) => { const o = { ...a }; for (const k in b) { const A = a[k] || Z; o[k] = [A[0] + b[k][0], A[1] + b[k][1], A[2] + b[k][2]]; } return o; };
// name: [duration or 0 for loop, fn(u or t, ch)]
export const ANIMS = {
  idle: [0, (t) => add(P.stand, { chest: [S(t * 1.7) * .02, 0, 0], head: [S(t * .9) * .03, S(t * .6) * .12, 0], pos: [S(t * .8) * .012, S(t * 1.7) * .003, 0], hips: [0, 0, S(t * .8) * .02], Larm: [0, 0, S(t * 1.7) * .015], Rarm: [0, 0, S(t * 1.7) * .015] })],
  ready: [0, (t, c) => { const b = c.beat * Math.PI * 2, d = Math.abs(S(b / 2)); return add(P.ready, { pos: [S(b / 4) * .035, -.05 + d * .05, 0], hips: [0, S(b / 4) * .08, S(b / 4) * .03], Lknee: [(1 - d) * .16, 0, 0], Rknee: [(1 - d) * .16, 0, 0], Lleg: [(d - 1) * .08, 0, 0], Rleg: [(d - 1) * .08, 0, 0], chest: [0, S(b / 4) * -.08, 0], head: [(1 - d) * .1, 0, 0], Larm: [S(b / 2) * .05, 0, 0], Rarm: [S(b / 2 + 1) * .05, 0, 0] }); }],
  dance: [0, (t, c) => { const b = c.beat * Math.PI, s = S(b), d = Math.abs(S(b)); return add(P.stand, { pos: [s * .06, -.06 + d * .05, 0], hips: [0, s * .2, s * .09], chest: [0, -s * .25, -s * .1], head: [(1 - d) * .15, s * .1, 0], Larm: [-1.2 - s * .5, 0, .35], Rarm: [-1.2 + s * .5, 0, .35], Lfore: [-1.2, 0, 0], Rfore: [-1.2, 0, 0], Lleg: [-.2 - s * .1, 0, .05], Rleg: [-.2 + s * .1, 0, .05], Lknee: [.35, 0, 0], Rknee: [.35, 0, 0] }); }],
  run: [0, (t, c) => { const a = t * (c.stride || 10), s = S(a), k = Math.cos(a); return { ...fist('L', .7), ...fist('R', .7), pos: [0, -.03 + Math.abs(k) * .06, 0], hips: [.16, s * .14, 0], spine: [.08, 0, 0], chest: [.02, -s * .28, 0], head: [-.18, s * .1, 0], jaw: SHUT, Lleg: [-.25 - s * .85, 0, .02], Rleg: [-.25 + s * .85, 0, .02], Lknee: [.55 + k * .65 + .1, 0, 0], Rknee: [.55 - k * .65 + .1, 0, 0], Larm: [.1 + s * .8, 0, .12], Rarm: [.1 - s * .8, 0, .12], Lfore: [-1.45, 0, 0], Rfore: [-1.45, 0, 0] }; }],
  sip: [0, (t) => add(P.sip, { head: [S(t) * .03, 0, 0] })],
  yay: [0, (t, c) => { const d = Math.abs(S(c.beat * Math.PI)); return add(P.yay, { pos: [0, d * .16 - .04, 0], Lknee: [(1 - d) * .4, 0, 0], Rknee: [(1 - d) * .4, 0, 0], Lleg: [(d - 1) * .2, 0, 0], Rleg: [(d - 1) * .2, 0, 0], Larm: [S(c.beat * 6) * .1, 0, 0] }); }],
  stand: [0, (t) => add(P.stand, { chest: [S(t * 2) * .02, 0, 0], head: [S(t * 1.1) * .04, S(t * .8) * .22, 0], pos: [0, -.03, 0], Lleg: [-.08, .1, .1], Rleg: [-.08, .1, .1], Lknee: [.16, 0, 0], Rknee: [.16, 0, 0] })],
  wobble: [0, (t) => add(P.stand, { pos: [S(t * 2.6) * .04, -.1, 0], hips: [.12, 0, S(t * 2.6) * .1], chest: [0, 0, S(t * 2.6 + 1) * -.14], Larm: [-.1, 0, .95 + S(t * 5.1) * .3], Rarm: [-.1, 0, .95 - S(t * 5.1) * .3], Lleg: [-.4, .2, .22], Rleg: [-.4, .2, .22], Lknee: [.65, 0, 0], Rknee: [.65, 0, 0], jaw: [.18, 0, 0] })],
  scream: [0, (t) => add(P.scream, { Larm: [S(t * 23) * .16, 0, S(t * 19) * .2], Rarm: [S(t * 21 + 1) * .16, 0, S(t * 24) * .2], head: [0, S(t * 27) * .1, 0], Lleg: [S(t * 9) * .25, 0, 0], Rleg: [-S(t * 9) * .25, 0, 0] })],
  hammer: [.3, (u) => keys([[0, P.hamW], [.35, P.hamH], [.6, P.hamH], [1, P.hamW]], u)],
  heave: [.34, (u) => keys([[0, P.heaveA], [.45, P.heaveB], [.7, P.heaveB], [1, P.heaveA]], u)],
  swat: [.42, (u) => keys([[0, P.swatW], [.3, P.swatH], [.6, P.swatH], [1, P.stand]], u)],
  lemon: [2.1, (u) => { const j = (a) => S(u * a) * .06; return u < .5 ? keys([[0, P.stand], [.2, P.lemonA], [.34, P.lemonA], [.4, P.lemonB], [.5, P.lemonB]], u) : add(keys([[.5, P.lemonB], [.56, P.scream], [.94, P.scream], [1, P.stand]], u), { head: [0, j(150), 0], Larm: [j(170), 0, j(140) * 2], Rarm: [j(190), 0, j(160) * 2] }); }],
  point: [0, () => P.point],
  flat: [0, () => P.flat],
  punchR: [.5, (u) => keys([[0, P.ready], [.12, P.windR], [.26, P.hitR], [.55, P.hitR], [1, P.ready]], u)],
  punchL: [.5, (u) => keys([[0, P.ready], [.12, P.windL], [.26, P.hitL], [.55, P.hitL], [1, P.ready]], u)],
  kickR: [.56, (u) => keys([[0, P.ready], [.12, P.kickW], [.26, P.kick], [.5, P.kick], [1, P.ready]], u)],
  kickL: [.56, (u) => keys([[0, P.ready], [.12, P.kickWL], [.26, P.kickL], [.5, P.kickL], [1, P.ready]], u)],
  header: [.56, (u) => keys([[0, P.ready], [.12, P.headW], [.26, P.header], [.45, P.header], [1, P.ready]], u)],
  hurt: [.75, (u) => keys([[0, P.ready], [.12, P.hurt], [.5, P.hurt], [1, P.ready]], u)],
  ko: [1.1, (u) => keys([[0, P.ready], [.2, P.hurt], [.6, P.flat], [.7, add(P.flat, { pos: [0, .06, 0] })], [.82, P.flat], [1, P.flat]], u)],
};

// ---- moves the walk-around levels use. "legs" keeps the running or standing legs and swaps in other arms.
const ARMS = /^[LR](sh|arm|fore|hand|idx|fin|thumb)/, legs = (n, t, c) => { const o = ANIMS[n][1](t, c); for (const k in o) if (ARMS.test(k)) delete o[k]; return o; };
Object.assign(P, {
  hug: { ...fist('L', .35), ...fist('R', .35), Larm: [-.95, .1, .12], Rarm: [-.95, .1, .12], Lfore: [-.75, 0, -.12], Rfore: [-.75, 0, -.12] },
  hoist: { ...fist('L', .2), ...fist('R', .2), Larm: [-1.5, 0, .5], Rarm: [-1.5, 0, .5], Lfore: [-.45, 0, 0], Rfore: [-.45, 0, 0] },
  push: { ...fist('L', .1), ...fist('R', .1), pos: [0, -.14, .2], hips: [.4, 0, 0], spine: [.2, 0, 0], head: [-.4, 0, 0], jaw: [.3, 0, 0], Larm: [-1.75, 0, .1], Rarm: [-1.75, 0, .1], Lfore: [-.05, 0, 0], Rfore: [-.05, 0, 0], Lhand: [-1, 0, 0], Rhand: [-1, 0, 0], Lleg: [.5, 0, .1], Rleg: [-.9, 0, .1], Lknee: [.2, 0, 0], Rknee: [.9, 0, 0] },
  pushW: { ...fist('L', .1), ...fist('R', .1), pos: [0, -.14, -.05], hips: [.1, 0, 0], jaw: SHUT, Larm: [-.6, 0, .3], Rarm: [-.6, 0, .3], Lfore: [-2, 0, 0], Rfore: [-2, 0, 0], Lleg: [-.3, 0, .1], Rleg: [-.5, 0, .1], Lknee: [.6, 0, 0], Rknee: [.7, 0, 0] },
  tossW: { ...fist('L', .5), ...fist('R'), hips: [-.1, -.5, 0], chest: [-.1, -.35, 0], head: [0, .7, 0], jaw: SHUT, Rarm: [-2.9, 0, .5], Rfore: [-1.3, 0, 0], Larm: [-1.2, 0, .3], Lfore: [-.2, 0, 0], Lleg: [-.3, 0, .1], Rleg: [.2, 0, .15], Lknee: [.3, 0, 0], Rknee: [.4, 0, 0] },
  tossH: { ...fist('L', .5), ...fist('R', .2), pos: [0, -.06, .12], hips: [.25, .45, 0], chest: [.2, .35, 0], head: [-.1, -.6, 0], jaw: [.25, 0, 0], Rarm: [-1.35, .2, .1], Rfore: [-.1, 0, 0], Larm: [.4, 0, .5], Lfore: [-.8, 0, 0], Lleg: [-.6, 0, .1], Rleg: [.3, 0, .1], Lknee: [.6, 0, 0], Rknee: [.3, 0, 0] },
  object: { ...fist('L', .8), ...fist('R', 1.1), Ridx1: [0, 0, 0], Ridx2: [0, 0, 0], pos: [0, -.04, .06], hips: [-.05, .25, 0], chest: [-.14, .1, 0], head: [-.08, -.3, 0], jaw: [.55, 0, 0], Rarm: [-2.8, 0, .22], Rfore: [-.1, 0, 0], Larm: [.15, 0, .7], Lfore: [-1.7, 0, -1], Lleg: [.15, .1, .2], Rleg: [-.4, 0, .15], Lknee: [.1, 0, 0], Rknee: [.45, 0, 0] },
  sit: { ...loose, pos: [0, -.42, 0], hips: [-.05, 0, 0], jaw: SHUT, Lleg: [-1.5, 0, .12], Rleg: [-1.5, 0, .12], Lknee: [1.5, 0, 0], Rknee: [1.5, 0, 0], Larm: [-.35, 0, .15], Rarm: [-.35, 0, .15], Lfore: [-.8, 0, -.2], Rfore: [-.8, 0, -.2] },
  low: { ...fist('L', .5), ...fist('R', .5), pos: [0, -.34, 0], hips: [.75, 0, 0], spine: [.3, 0, 0], chest: [.1, 0, 0], neck: [-.4, 0, 0], head: [-.5, 0, 0], jaw: SHUT, Larm: [-.9, 0, .25], Rarm: [-.9, 0, .25], Lfore: [-1.5, 0, 0], Rfore: [-1.5, 0, 0], Lleg: [-1.45, 0, .12], Rleg: [-1.45, 0, .12], Lknee: [1.4, 0, 0], Rknee: [1.4, 0, 0] },
  chopW: { ...fist('L', .6), ...fist('R'), hips: [0, -.35, 0], chest: [-.05, -.35, 0], head: [.05, .6, 0], jaw: SHUT, Rarm: [-2.6, 0, .4], Rfore: [-1.2, 0, 0], Larm: [-.9, 0, .4], Lfore: [-1.2, 0, 0], Lleg: [-.4, 0, .15], Rleg: [.15, 0, .2], Lknee: [.4, 0, 0], Rknee: [.4, 0, 0] },
  chopH: { ...fist('L', .6), ...fist('R'), pos: [0, -.1, .12], hips: [.3, .4, 0], chest: [.25, .35, 0], head: [-.15, -.6, 0], jaw: [.3, 0, 0], Rarm: [-.95, .3, .05], Rfore: [-.15, 0, 0], Larm: [.4, 0, .5], Lfore: [-1.2, 0, 0], Lleg: [.2, 0, .15], Rleg: [-.6, 0, .1], Lknee: [.3, 0, 0], Rknee: [.7, 0, 0] },
  guard: { ...fist('L'), ...fist('R', .8), pos: [0, -.12, -.03], hips: [.1, .35, 0], chest: [.05, .15, 0], head: [.05, -.45, 0], jaw: [.1, 0, 0], Larm: [-1.45, .2, .05], Lfore: [-.9, 0, -.35], Rarm: [-.4, 0, .5], Rfore: [-1.4, 0, 0], Lleg: [-.6, 0, .15], Rleg: [.15, 0, .2], Lknee: [.75, 0, 0], Rknee: [.4, 0, 0] },
  drive: { ...fist('L'), ...fist('R'), pos: [0, -.42, 0], hips: [-.15, 0, 0], jaw: SHUT, Larm: [-1.2, .1, .1], Rarm: [-1.2, .1, .1], Lfore: [-.55, 0, -.1], Rfore: [-.55, 0, -.1], Lleg: [-1.35, 0, .12], Rleg: [-1.35, 0, .12], Lknee: [1.1, 0, 0], Rknee: [1.1, 0, 0] },
  pour: { ...fist('L', .5), ...fist('R', .8), hips: [.05, .1, 0], chest: [-.05, .1, 0], head: [.15, 0, 0], jaw: [.2, 0, 0], Rarm: [-2.2, .2, .25], Rfore: [-.5, 0, -.9], Rhand: [0, 0, -1.3], Larm: [.2, 0, .5], Lfore: [-1.6, 0, -1], Lleg: [0, 0, .1], Rleg: [0, 0, .1] },
  surf: { ...loose, pos: [0, -.26, 0], hips: [.15, -.9, 0], chest: [0, .3, 0], head: [0, .7, 0], jaw: [.3, 0, 0], Larm: [-.2, 0, 1.35], Rarm: [-.2, 0, 1.35], Lfore: [-.3, 0, 0], Rfore: [-.3, 0, 0], Lleg: [-.85, 0, .4], Rleg: [-.55, 0, .45], Lknee: [1.05, 0, 0], Rknee: [.95, 0, 0] },
});
Object.assign(ANIMS, {
  carry: [0, (t, c) => ({ ...legs('run', t, c), hips: [-.06, S(t * (c.stride || 10)) * .1, 0], ...P.hug })],
  carryStand: [0, (t, c) => ({ ...legs('stand', t, c), hips: [-.08, 0, 0], ...P.hug })],
  haul: [0, (t, c) => { const a = t * (c.stride || 8); return { ...legs('run', t, c), hips: [-.14, 0, S(a / 2) * .13], chest: [-.12, 0, S(a / 2) * -.1], jaw: [.15, 0, 0], ...P.hoist }; }],
  haulStand: [0, (t, c) => ({ ...legs('wobble', t, c), chest: [-.12, 0, S(t * 2.6) * -.12], ...P.hoist })],
  shove: [.45, (u) => keys([[0, P.pushW], [.22, P.push], [.6, P.push], [1, P.stand]], u)],
  toss: [.45, (u) => keys([[0, P.tossW], [.35, P.tossH], [.65, P.tossH], [1, P.stand]], u)],
  objection: [.7, (u) => keys([[0, P.stand], [.14, P.object], [.75, P.object], [1, P.stand]], u)],
  sit: [0, (t) => add(P.sit, { head: [S(t * 1.3) * .05, S(t * .7) * .3, 0], chest: [S(t * 1.8) * .02, 0, 0] })],
  sneak: [0, (t, c) => { const a = t * (c.stride || 8), s = S(a), k = Math.cos(a); return add(P.low, { pos: [0, Math.abs(k) * .05, 0], Lleg: [-s * .55, 0, 0], Rleg: [s * .55, 0, 0], Lknee: [k * .4, 0, 0], Rknee: [-k * .4, 0, 0], Larm: [s * .3, 0, 0], Rarm: [-s * .3, 0, 0], hips: [0, s * .12, 0] }); }],
  crouch: [0, (t) => add(P.low, { head: [0, S(t * 2.2) * .5, 0], chest: [S(t * 2) * .03, 0, 0] })],
  tiptoe: [0, (t, c) => { const a = t * (c.stride || 8), s = S(a), k = Math.cos(a); return { ...fist('L', .2), ...fist('R', .2), pos: [0, .02 + Math.abs(k) * .06, 0], hips: [.12, 0, s * .06], spine: [.1, 0, 0], head: [-.1, S(t * 1.5) * .5, 0], jaw: SHUT, Larm: [-1.1 + s * .2, 0, .25], Rarm: [-1.1 - s * .2, 0, .25], Lfore: [-1.2, 0, 0], Rfore: [-1.2, 0, 0], Lhand: [.8, 0, 0], Rhand: [.8, 0, 0], Lleg: [-.6 - s * .7, 0, .04], Rleg: [-.6 + s * .7, 0, .04], Lknee: [.8 + k * .5, 0, 0], Rknee: [.8 - k * .5, 0, 0], Lfoot: [.5, 0, 0], Rfoot: [.5, 0, 0] }; }],
  chop: [.36, (u) => keys([[0, P.chopW], [.28, P.chopH], [.6, P.chopH], [1, P.stand]], u)],
  guard: [0, (t) => add(P.guard, { chest: [S(t * 3) * .02, 0, 0] })],
  swim: [0, (t, c) => { const a = t * (c.stride || 7), s = S(a), k = Math.cos(a); return { ...fist('L', .1), ...fist('R', .1), pos: [0, -.55, 0], hips: [1.35, s * .25, s * .2], chest: [-.15, s * .2, 0], neck: [-.45, 0, 0], head: [-.65, -s * .25, 0], jaw: [.2 + s * .15, 0, 0], Larm: [-1.7 - s * 1.5, 0, .3], Rarm: [-1.7 + s * 1.5, 0, .3], Lfore: [-.5 - k * .4, 0, 0], Rfore: [-.5 + k * .4, 0, 0], Lleg: [S(a * 2.5) * .35, 0, .08], Rleg: [-S(a * 2.5) * .35, 0, .08], Lknee: [.3, 0, 0], Rknee: [.3, 0, 0], Lfoot: [.9, 0, 0], Rfoot: [.9, 0, 0] }; }],
  drive: [0, (t, c) => { const s = c.steer || 0; return add(P.drive, { Larm: [s * .3, 0, 0], Rarm: [-s * .3, 0, 0], head: [S(t * 5) * .02, s * -.35, s * .15], chest: [0, 0, s * .12] }); }],
  zombie: [0, (t, c) => { const a = t * (c.stride || 5), s = S(a), k = Math.cos(a); return { ...loose, pos: [s * .05, -.05 + Math.abs(k) * .03, 0], hips: [.12, s * .1, s * .12], spine: [.15, 0, 0], chest: [.1, 0, -s * .1], head: [.1, S(t * 1.3) * .2, .35], jaw: [.4 + S(t * 3) * .15, 0, 0], Larm: [-1.45 + S(t * 2) * .12, 0, .06], Rarm: [-1.25 + S(t * 2.3) * .15, 0, .1], Lfore: [-.25, 0, 0], Rfore: [-.4, 0, 0], Lhand: [.7, 0, 0], Rhand: [.5, 0, 0], Lleg: [-.1 - s * .45, 0, .05], Rleg: [-.1 + s * .3, .3, .1], Lknee: [.3 + k * .3, 0, 0], Rknee: [.12, 0, 0] }; }],
  zrun: [0, (t, c) => ({ ...legs('run', t, c), hips: [.35, 0, 0], head: [-.3, S(t * 9) * .15, .3], jaw: [.55, 0, 0], Larm: [-1.6 + S(t * 13) * .2, 0, .1], Rarm: [-1.5 + S(t * 11) * .2, 0, .1], Lfore: [-.3, 0, 0], Rfore: [-.3, 0, 0] })],
  pour: [0, (t) => add(P.pour, { chest: [S(t * 2) * .03, 0, 0] })],
  sling: [.6, (u) => keys([[0, P.stand], [.3, P.windR], [.45, P.hitR], [.75, P.hitR], [1, P.stand]], u)],
  surf: [0, (t) => add(P.surf, { pos: [0, S(t * 2) * .04, 0], chest: [0, 0, S(t * 1.6) * .12], Larm: [0, 0, S(t * 1.6) * .2], Rarm: [0, 0, -S(t * 1.6) * .2] })],
  // stage routines: jazz squares, high kicks and an enormous amount of commitment
  jazz: [0, (t, c) => { const b = c.beat * Math.PI, s = S(b), k = S(b / 2), d = Math.abs(S(b)); return { ...fist('L', -.1), ...fist('R', -.1), pos: [k * .16, -.06 + d * .05, 0], hips: [0, k * .25, 0], chest: [-.06, -k * .2, k * .1], head: [0, k * .3, -k * .1], jaw: [.25, 0, 0], Larm: [-1.5, 0, 1.1 + s * .2], Rarm: [-1.5, 0, 1.1 - s * .2], Lfore: [-.9, 0, 0], Rfore: [-.9, 0, 0], Lhand: [0, S(c.beat * 25) * .4, 0], Rhand: [0, -S(c.beat * 25) * .4, 0], Lleg: [-.25 - Math.max(0, k) * .4, 0, .12], Rleg: [-.25 + Math.min(0, k) * .4, 0, .12], Lknee: [.4, 0, 0], Rknee: [.4, 0, 0] }; }],
  kickline: [0, (t, c) => { const b = c.beat % 4, u = b % 2, R = b < 2, h = u < 1 ? S(u * Math.PI) : 0, H = R ? 'R' : 'L', O = R ? 'L' : 'R'; return { ...loose, pos: [0, -.03 + h * .05, 0], hips: [-.12 * h, 0, 0], chest: [-.05, 0, 0], jaw: [.3, 0, 0], Larm: [-.2, 0, 1.45], Rarm: [-.2, 0, 1.45], Lfore: [-.3, 0, .2], Rfore: [-.3, 0, .2], [H + 'leg']: [-1.7 * h, 0, .05], [H + 'knee']: [.25, 0, 0], [H + 'foot']: [.5, 0, 0], [O + 'leg']: [.05, 0, .05], [O + 'knee']: [.1 + (1 - h) * .15, 0, 0] }; }],
  talk: [0, (t) => add(P.stand, { head: [S(t * 3.1) * .08, S(t * 1.3) * .2, S(t * 2.2) * .06], jaw: [.24 + S(t * 11) * .2, 0, 0], Rarm: [-.8 + S(t * 2.7) * .3, 0, .25], Rfore: [-1.1 + S(t * 3.4) * .4, 0, 0], Larm: [-.5 + S(t * 2.1 + 2) * .3, 0, .2], Lfore: [-1.2 + S(t * 2.9) * .3, 0, 0] })],
  patrol: [0, (t, c) => { const a = t * (c.stride || 5), s = S(a), k = Math.cos(a); return { ...fist('L', .6), ...fist('R', .6), pos: [0, -.02 + Math.abs(k) * .03, 0], hips: [0, s * .08, 0], chest: [-.08, -s * .12, 0], head: [.04, S(t * .9) * .25, 0], jaw: SHUT, Lleg: [-.08 - s * .45, 0, .06], Rleg: [-.08 + s * .45, 0, .06], Lknee: [.22 + k * .22, 0, 0], Rknee: [.22 - k * .22, 0, 0], Larm: [s * .4, 0, .3], Rarm: [-s * .4, 0, .3], Lfore: [-.4, 0, 0], Rfore: [-.4, 0, 0] }; }],
  hosepose: [0, (t) => add(P.guard, { hips: [0, -.35, 0], Rarm: [-1, 0, -.3], Rfore: [.4, 0, 0], head: [0, .45, 0], jaw: [.3 + S(t * 9) * .1, 0, 0], chest: [S(t * 21) * .02, 0, S(t * 17) * .02] })],
});

export class Character {
  constructor(gltf, id) {
    this.id = id; this.root = new THREE.Group(); this.body = skClone(gltf.scene); this.root.add(this.body);
    this.bones = {}; for (const k of KEYS) this.bones[k] = this.body.getObjectByName(BONES[k]);
    this.photo = false; this.body.traverse((o) => { if (o.material?.name === 'photo') this.photo = true; }); // real people are modelled with the mouth shut
    this.hipY = this.bones.hips.position.y; this.cur = {}; this.from = {}; for (const k of KEYS) { this.cur[k] = new THREE.Quaternion(); this.from[k] = new THREE.Quaternion(); }
    this.pos = new THREE.Vector3(); this.posFrom = new THREE.Vector3(); this.beat = 0; this.t = 0; this.fade = 0; this.fadeD = .0001; this.name = 'idle'; this.base = 'idle'; this.tq = new THREE.Quaternion();
    this.body.traverse((o) => { if (!o.isMesh) return; o.castShadow = true; o.receiveShadow = false; o.frustumCulled = false; dress(o, id); });
    this.update(0);
  }
  play(name, { fade = .12, then, rate = 1 } = {}) {
    if (!ANIMS[name][0]) this.base = name; if (then) this.base = then;
    for (const k of KEYS) this.from[k].copy(this.cur[k]); this.posFrom.copy(this.pos); this.name = name; this.t = 0; this.rate = rate; this.fade = 0; this.fadeD = Math.max(fade, .0001); return this;
  }
  snap(name) { this.play(name, { fade: 0 }); this.fade = 1; this.update(0); }
  update(dt) {
    this.t += dt * (this.rate || 1); this.fade = Math.min(1, this.fade + dt / this.fadeD);
    let [d, fn] = ANIMS[this.name]; if (d && this.t >= d) { this.play(this.base, { fade: .15 }); [d, fn] = ANIMS[this.name]; }
    const pose = fn(d ? this.t / d : this.t, this), f = this.fade * this.fade * (3 - 2 * this.fade);
    for (const k of KEYS) { toQuat(k, k === 'jaw' ? (this.photo ? [Math.max(0, ((pose.jaw || SHUT)[0] - SHUT[0]) * .62), 0, 0] : pose.jaw || SHUT) : pose[k] || Z, this.tq); this.cur[k].copy(this.from[k]).slerp(this.tq, f); this.bones[k]?.quaternion.copy(this.cur[k]); }
    const p = pose.pos || Z; this.pos.set(this.posFrom.x + (p[0] - this.posFrom.x) * f, this.posFrom.y + (p[1] - this.posFrom.y) * f, this.posFrom.z + (p[2] - this.posFrom.z) * f);
    this.bones.hips.position.set(this.pos.x, this.hipY + this.pos.y, this.pos.z);
  }
}
function dress(o, id) {
  const m = o.material = o.material.clone(), n = m.name; m.envMapIntensity = 1;
  if (n === 'photo') { m.side = THREE.DoubleSide; m.envMapIntensity = .5; m.color.setScalar(.92); m.roughness = .74; if (m.map) m.map.anisotropy = 4; }
  if (n === 'mouth') { m.vertexColors = true; m.envMapIntensity = .15; }
  if (n === 'specs') { m.vertexColors = true; m.envMapIntensity = .8; }
  if (n === 'skin') { m.normalMap = skinNormal(); m.normalScale.set(.25, .25); m.roughness = .5; }
  if (['top', 'bottom', 'lapel', 'inner'].includes(n)) { m.normalMap = clothNormal(); m.normalScale.set(.5, .5); }
  if (n === 'hair') { m.normalMap = hairNormal(); m.normalScale.set(.9, .9); m.roughness = .42; }
  if (n === 'lens') { m.metalness = .9; m.roughness = .08; m.color.setRGB(.05, .06, .07); m.envMapIntensity = 2.2; }
  // rim light so heroes pop off the background
  const rim = new THREE.Color(ROSTER[id]?.color || '#ffffff').lerp(new THREE.Color('#ffffff'), .5);
  if (ROSTER[id] && n !== 'lens' && n !== 'mouth') m.onBeforeCompile = (s) => { s.uniforms.uRim = { value: rim }; s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform vec3 uRim;\nvoid main() {').replace('#include <opaque_fragment>', 'float rimF = pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 3.2);\noutgoingLight += uRim * rimF * .34 * (.4 + .6 * clamp(normal.y + .4, 0., 1.));\n#include <opaque_fragment>'); };
}
export async function makeCharacter(id) { const model = ROSTER[id]?.model || id; return new Character(await loadModel(model), id); }

// Freeze a posed character into plain geometry, for instanced crowds.
export function bake(ch) {
  ch.root.updateMatrixWorld(true); const pos = [], nor = [], col = [], tint = [], idx = []; const v = new THREE.Vector3(), w = new THREE.Vector3();
  ch.body.traverse((o) => {
    if (!o.isSkinnedMesh) return; o.skeleton.update(); const g = o.geometry, P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, c = o.material.color, base = pos.length / 3;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i); w.fromBufferAttribute(N, i).multiplyScalar(.01).add(v); o.applyBoneTransform(i, v); o.applyBoneTransform(i, w); w.sub(v).normalize();
      pos.push(v.x, v.y, v.z); nor.push(w.x, w.y, w.z); col.push(C.getX(i) * c.r, C.getY(i) * c.g, C.getZ(i) * c.b); tint.push(o.material.name === 'top' ? 1 : 0);
    }
    for (let i = 0; i < g.index.count; i++) idx.push(g.index.getX(i) + base);
  });
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); G.setAttribute('aTint', new THREE.Float32BufferAttribute(tint, 1)); G.setIndex(idx); return G;
}
