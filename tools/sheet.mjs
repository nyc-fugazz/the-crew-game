// node tools/sheet.mjs out.png img img ...  -> contact sheet
import { chromium } from 'playwright-core'; import fs from 'node:fs';
const [out, ...f] = process.argv.slice(2), b = await chromium.launch({ channel: 'chrome' }), p = await b.newPage({ viewport: { width: 1600, height: 900 } });
await p.setContent(`<body style="margin:0;background:#444;display:flex;flex-wrap:wrap;gap:6px;width:max-content;max-width:1600px">${f.map((x) => `<img style="height:${process.env.H || 850}px" src="data:image/${x.endsWith('webp') ? 'webp' : 'png'};base64,${fs.readFileSync(x, 'base64')}">`).join('')}`); await p.waitForTimeout(200); await (await p.$('body')).screenshot({ path: out }); await b.close();
