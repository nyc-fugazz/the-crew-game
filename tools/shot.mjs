// node tools/shot.mjs out.png url [w h] [scriptOrWaitMs]
import { chromium } from 'playwright-core';
const [out, url, w = 1200, h = 800] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: +w, height: +h } });
p.on('console', (m) => { if (m.type() === 'error') console.log('ERR', m.text()); }); p.on('pageerror', (e) => console.log('PAGEERR', e.message));
await p.goto(url); await p.waitForFunction(() => document.title === 'ready', null, { timeout: 20000 });
await p.screenshot({ path: out }); await b.close();
