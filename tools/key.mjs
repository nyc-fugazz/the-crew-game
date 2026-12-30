// Lets the test tools skip the password screen: derives the same remembered key the site would store.
import fs from 'node:fs'; import { webcrypto as C } from 'node:crypto';
export async function unlocked(page) {
  if (!fs.existsSync('private/password.txt') || process.env.LOCKED) return; const pw = await C.subtle.importKey('raw', new TextEncoder().encode(fs.readFileSync('private/password.txt', 'utf8').trim().toLowerCase()), 'PBKDF2', false, ['deriveBits']);
  const raw = Buffer.from(await C.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: fs.readFileSync('public/vault/salt.bin'), iterations: 400000 }, pw, 256)).toString('hex'); await page.addInitScript((k) => localStorage.setItem('fff-key-v1', k), raw);
}
