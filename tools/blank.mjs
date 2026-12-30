// Counts blank frames while the quality steps down on an overloaded device.
import { chromium } from 'playwright-core'; import { unlocked } from './key.mjs';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--mute-audio'] }), p = await b.newPage({ viewport: { width: 402, height: 874 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }); await unlocked(p);
await p.goto((process.env.URL || 'http://localhost:5199/the-crew-game/') + '?play=mick&demo=1&test'); await p.locator('.intro .btn:not(.ghost)').click(); await p.waitForTimeout(500);
console.log(process.env.TAG, JSON.stringify(await p.evaluate(() => new Promise((res) => {
  const c = document.getElementById('c'), t = document.createElement('canvas'); t.width = t.height = 8; const x = t.getContext('2d', { willReadFrequently: true }); let frames = 0, blank = 0; const end = performance.now() + 22000;
  const k = () => { x.clearRect(0, 0, 8, 8); x.drawImage(c, 0, 0, 8, 8); const d = x.getImageData(0, 0, 8, 8).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2]; frames++; if (!s) blank++; const u = performance.now() + 32; while (performance.now() < u); performance.now() < end ? requestAnimationFrame(k) : res({ frames, blank, qualityStep: __g.stats.q }); }; requestAnimationFrame(k); })))); await b.close();
