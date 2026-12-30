// node tools/play.mjs tag w h "query" step,step...   steps: ms number = wait, "shot:name", "tap:css", "js:code"
import { chromium } from 'playwright-core'; import { unlocked } from './key.mjs';
const [tag, w, h, query, ...steps] = process.argv.slice(2); const base = process.env.URL || 'http://localhost:5199/the-crew-game/';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
p.on('console', (m) => { if (m.type() === 'error') console.log(tag, 'ERR', m.text().slice(0, 600)); }); p.on('pageerror', (e) => console.log(tag, 'PAGEERR', e.message, e.stack?.split('\n')[1]));
await unlocked(p); await p.goto(base + query);
for (const s of steps) { if (/^\d+$/.test(s)) await p.waitForTimeout(+s); else { const [k, ...r] = s.split(':'), v = r.join(':'); if (k === 'shot') await p.screenshot({ path: `.shots/${tag}-${v}.png`, scale: 'css' }); if (k === 'tap') await p.locator(v).first().click({ timeout: 20000 }); if (k === 'js') console.log(tag, JSON.stringify(await p.evaluate(v))); if (k === 'until') await p.waitForFunction(v, null, { timeout: +process.env.MAX || 60000, polling: 50 }); } }
await b.close();
