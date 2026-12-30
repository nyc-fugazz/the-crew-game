// node tools/lock.mjs   Encrypts private/{models,img}/* into public/vault/. The password lives in private/password.txt, which git ignores.
import fs from 'node:fs'; import path from 'node:path'; import { webcrypto as C } from 'node:crypto';
const out = 'public/vault', word = (process.env.FFF_PASSWORD || fs.readFileSync('private/password.txt', 'utf8')).trim().toLowerCase(); fs.mkdirSync(out, { recursive: true });
const saltF = `${out}/salt.bin`; if (!fs.existsSync(saltF) || process.argv.includes('--new-salt')) fs.writeFileSync(saltF, C.getRandomValues(new Uint8Array(16)));
const pw = await C.subtle.importKey('raw', new TextEncoder().encode(word), 'PBKDF2', false, ['deriveBits']), raw = await C.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: fs.readFileSync(saltF), iterations: 400000 }, pw, 256), key = await C.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt']);
const enc = async (b) => { const iv = C.getRandomValues(new Uint8Array(12)); return Buffer.concat([iv, Buffer.from(await C.subtle.encrypt({ name: 'AES-GCM', iv }, key, b))]); }, id = async (s) => Buffer.from(await C.subtle.digest('SHA-256', s)).toString('hex').slice(0, 16);
const index = {}, keep = new Set(['index.bin', 'salt.bin']); let bytes = 0;
for (const d of ['models', 'img']) for (const f of fs.readdirSync(`private/${d}`).filter((f) => /\.(glb|webp)$/.test(f))) { const b = fs.readFileSync(`private/${d}/${f}`), n = await id(Buffer.concat([Buffer.from(raw), Buffer.from(d + f), b])); index[`${d}/${f}`] = n; keep.add(n + '.bin'); if (!fs.existsSync(`${out}/${n}.bin`)) fs.writeFileSync(`${out}/${n}.bin`, await enc(b)); bytes += b.length; }
fs.writeFileSync(`${out}/index.bin`, await enc(Buffer.from(JSON.stringify(index)))); for (const f of fs.readdirSync(out)) if (!keep.has(f)) fs.unlinkSync(path.join(out, f));
console.log(Object.keys(index).length, 'files locked,', (bytes / 1048576).toFixed(1), 'MB');
