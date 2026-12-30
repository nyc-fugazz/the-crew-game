// All eight together inside the game, on Wex's dance floor: node tools/group.mjs out.png w h
import { chromium } from 'playwright-core'; import { unlocked } from './key.mjs';
const [out, w, h] = process.argv.slice(2), base = process.env.URL || 'http://localhost:5199/the-crew-game/';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--mute-audio'] });
const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 2 }); p.on('pageerror', (e) => console.log('ERR', e.message)); await unlocked(p); await p.goto(base + '?play=wex&test'); await p.locator('.intro').waitFor();
await p.evaluate(async (P) => {
  const { makeCharacter } = await import('/the-crew-game/src/core/character.js'), lv = __g.engine.level, cam = __g.camera; lv.wex.root.visible = false;
  const wide = [['ian', -2.75, -.35, 'yay', .3], ['fratt', -1.95, .05, 'idle', .22], ['marco', -1.12, .3, 'ready', .16], ['wex', -.36, .5, 'point', .05], ['james', .42, .5, 'idle', -.02], ['romo', 1.2, .3, 'sip', -.18], ['mick', 2.0, .02, 'yay', -.22], ['minoli', 2.8, -.3, 'idle', -.32]];
  const tall = [['ian', -1.15, -.95, 'idle', .2, .5], ['fratt', -.4, -.95, 'idle', .05, .5], ['mick', .4, -.95, 'idle', -.05, .5], ['minoli', 1.15, -.95, 'idle', -.2, .5], ['marco', -1.05, .2, 'ready', .18, 0], ['wex', -.34, .45, 'point', .05, 0], ['james', .4, .45, 'idle', -.04, 0], ['romo', 1.1, .2, 'sip', -.18, 0]];
  const list = [];
  for (const [n, x, z, a, r, y = 0] of P ? tall : wide) { const c = await makeCharacter(n); c.beat = x * 3; c.snap(a); if (a === 'yay') { c.t = .5; c.update(0); } c.root.position.set(x, y, -z); c.root.rotation.y = Math.PI - r; lv.scene.add(c.root); list.push(c); }
  if (P) { const { Mesh, BoxGeometry, MeshStandardMaterial } = await import('/the-crew-game/node_modules/.vite/deps/three.js').catch(() => ({})); if (Mesh) { const m = new Mesh(new BoxGeometry(3.4, .5, .9), new MeshStandardMaterial({ color: '#2a1c3c', roughness: .5 })); m.position.set(0, .25, .95); m.receiveShadow = true; lv.scene.add(m); } }
  lv.club.key.position.set(-2.2, 3.6, -7); lv.club.key.color.set('#ffe2c4'); lv.club.key.intensity = 3.4; lv.club.pulse.forEach((l) => { l.visible = false; }); lv.camUpdate = () => { if (P) { cam.position.set(0, 1.7, -6.3); cam.fov = 41; cam.lookAt(0, 1.22, 0); } else { cam.position.set(0, 1.35, -6.4); cam.fov = 29; cam.lookAt(0, 1.12, 0); } cam.updateProjectionMatrix(); };
  document.getElementById('ui').style.display = 'none';
}, +h > +w); await p.waitForTimeout(1500); await p.screenshot({ path: out }); await b.close();
