// Edge cases: failing, retrying, pausing, keyboard, skipping a replay, outfits. node tools/edge.mjs wex|mick
import { chromium } from 'playwright-core'; import { unlocked } from './key.mjs';
const who = process.argv[2], base = process.env.URL || 'http://localhost:5199/the-crew-game/', L = '__g.engine.level'; let bad = 0; const ok = (n, v) => { console.log(who, v ? 'ok  ' : 'FAIL', n); if (!v) bad++; };
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage({ viewport: { width: 402, height: 874 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text())); await unlocked(p);
const ev = (s) => p.evaluate(s), until = (s, t = 20000) => p.waitForFunction(s, null, { timeout: t, polling: 50 }).then(() => true, () => false), btn = (t) => p.locator('button', { hasText: t }).first().click();
await p.goto(base + `?play=${who}&test`); await p.locator('.intro .btn:not(.ghost)').click(); await p.waitForTimeout(1500);
// pause
await p.keyboard.press('Escape'); ok('Escape pauses', await until('__g.engine.paused')); await p.screenshot({ path: `.shots/e-${who}-pause.png` }); const t0 = await ev('__g.engine.time'); await p.waitForTimeout(400); ok('time stands still while paused', await ev('__g.engine.time') === t0); await p.locator('.scr.dlg .btn, .scr .btn').first().click(); ok('resumes', await until('!__g.engine.paused'));
if (who === 'mick') {
  const x0 = await ev(`${L}.mick.root.position.x`); await p.keyboard.down('ArrowRight'); await p.waitForTimeout(500); await p.keyboard.up('ArrowRight'); ok('arrow keys move Mick', Math.abs(await ev(`${L}.mick.root.position.x`) - x0) > .1);
  await ev(`${L}.hasLemon=true,${L}.squeeze(),1`); ok('lemon close-up plays', await until(`${L}.zoom>0`)); await p.waitForTimeout(1000); await p.screenshot({ path: '.shots/e-mick-lemon.png' }); ok('lemon speed kicks in', await until(`${L}.power>0`));
} else { await ev(`${L}.tap()`); ok('early tap is a whiff', await ev(`${L}.lockT>0`)); }
// fail and retry
await until(`${L}.zoom===undefined||!(${L}.zoom>0)`); await ev(`${L}.beginAct(1),${L}.hp=0,${L}.fail(),1`); ok('fail screen', await p.locator('.scr.dlg').waitFor({ timeout: 8000 }).then(() => true, () => false)); await p.screenshot({ path: `.shots/e-${who}-fail.png` }); await p.locator('.scr.dlg .btn').first().click(); ok('retry restarts the same act', await until(`${L}.mode==='play'&&${L}.act===1&&${L}.hp===${L}.maxHp`)); await p.waitForTimeout(1500);
// replay skip
await p.waitForTimeout(1200); if (who === 'mick') { await ev(`window.__r=0,${L}.replay.play(()=>{}, {seconds:2,rate:.1}).then(()=>{window.__r=1}),1`); } else { await ev(`${L}.beginAct(3),1`); await p.waitForTimeout(1500); await ev(`window.__r=0,${L}.replay.play(()=>{}, {seconds:1,rate:.1}).then(()=>{window.__r=1}),1`); }
ok('replay shows', await p.locator('.rpl').isVisible().catch(() => false)); await p.locator('.rpl').click().catch(() => {}); ok('tap skips the replay', await until('window.__r===1&&!document.querySelector(".rpl")', 3000));
if (who === 'wex') { await ev(`localStorage.length`); for (const o of ['night']) { await ev(`__g.save.outfit.wex='${o}',__g.save.levels.wex={stars:3,done:true,best:1},__g.ui.go.play('wex'),1`); await p.locator('.intro').waitFor(); await p.waitForTimeout(2500); await p.screenshot({ path: '.shots/e-wex-outfit.png' }); } }
await ev('__g.ui.go.map(),1'); await p.waitForTimeout(900); await p.screenshot({ path: `.shots/e-${who}-map.png` }); ok('back to the map', await ev('__g.engine.level===null||!__g.engine.level')); ok('no errors: ' + errs.slice(0, 3).join(' | ').slice(0, 300), !errs.length); await b.close(); process.exit(bad ? 1 : 0);
