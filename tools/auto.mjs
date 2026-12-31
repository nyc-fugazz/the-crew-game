// Plays a whole level by itself and reports. node tools/auto.mjs <level> [easy] [speed] [shotEverySec]   Prints the act log, the score and any errors.
import { chromium } from 'playwright-core'; import { unlocked } from './key.mjs';
const [who, easy = '0', speed = '2', every = '0', w = '402', h = '874'] = process.argv.slice(2), base = process.env.URL || 'http://localhost:5199/the-crew-game/', tag = `${who}${easy === '1' ? 'E' : 'N'}${process.env.ACT || ''}`;
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] }), p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1, hasTouch: true, isMobile: true }), errs = [];
p.on('pageerror', (e) => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1])); p.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 300))); await unlocked(p); await p.goto(`${base}?play=${who}&demo=1&test&speed=${speed}`); await p.locator('.intro').waitFor(); if (easy === '1') await p.locator('[data-e="1"]').click(); await p.locator('.intro .btn:not(.ghost)').click();
if (process.env.ACT) { await p.waitForTimeout(400); await p.evaluate((a) => { const l = __g.engine.level; l.cine = null; l.beginAct(a); }, +process.env.ACT); }
const t0 = Date.now(); let last = '', n = 0, ls = Date.now(), fails = 0, end = null; const acts = [];
while (Date.now() - t0 < (+process.env.MAX || 240000)) {
  await p.waitForTimeout(250); const s = await p.evaluate(() => { const l = __g.engine.level, r = document.querySelector('.scr.dlg'); return l && { m: l.mode, a: l.act, hp: l.hp, sc: l.st?.score, hurt: l.st?.hurt, t: __g.engine.time, dlg: !!r, txt: r?.innerText?.slice(0, 700) }; }); if (!s) continue;
  if (s.m + s.a !== last) { last = s.m + s.a; acts.push(`${s.m}${s.a}@${s.t.toFixed(0)}s hp${s.hp} ${s.sc}`); } if (+every && Date.now() - ls > every * 1000) { ls = Date.now(); await p.screenshot({ path: `.shots/au-${tag}-${n++}.png`, scale: 'css' }); }
  if (process.env.TO && (s.a >= +process.env.TO || s.m === 'over')) { end = 'reached act ' + s.a; break; }
  if (s.m === 'fail' && s.dlg) { fails++; if (fails > 6) break; await p.locator('.scr.dlg .btn').first().click(); await p.waitForTimeout(300); } if (s.m === 'won') { await p.waitForTimeout(2600); end = await p.evaluate(() => document.querySelector('#ui').innerText); await p.screenshot({ path: `.shots/au-${tag}-end.png`, scale: 'css' }); break; }
}
const dl = await p.evaluate(() => __g.engine.level?.log?.join(' ')); if (dl) console.log('hits', dl);
console.log(tag, acts.join(' | '), '\nfails', fails, 'shots', n, '\n' + (end || 'DID NOT FINISH').replace(/\n+/g, ' / '), '\nerrors', errs.length, errs.slice(0, 3)); await b.close(); process.exit(end && !errs.length ? 0 : 1);
