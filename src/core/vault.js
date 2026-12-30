// The friends' models and portraits are stored encrypted (AES-GCM, key derived from the password), so the public repo and
// site never expose their faces. The password is typed once per device; only the derived key is remembered, never the word.
const base = import.meta.env.BASE_URL + 'vault/', KEY = 'fff-key-v1';
let key = null, index = null; const urls = {}, hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join(''), unhex = (s) => new Uint8Array(s.match(/../g).map((x) => parseInt(x, 16)));
const get = async (n) => { const r = await fetch(`${base}${n}.bin`); if (!r.ok) throw new Error('Could not load ' + n); return new Uint8Array(await r.arrayBuffer()); };
const dec = async (b, k = key) => crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12) }, k, b.subarray(12));
const imp = (raw) => crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
async function tryKey(raw) { // the index only decrypts with the right key: { "models/wex.glb": "a1b2c3", ... }
  const file = await get('index'), k = await imp(raw); let plain; try { plain = await dec(file, k); } catch { return false; }
  key = k; index = JSON.parse(new TextDecoder().decode(plain)); return true;
}
export const vault = {
  /** 'open', 'locked' (needs the password) */
  async resume() { let raw; try { raw = localStorage.getItem(KEY); } catch { /* private mode */ } if (!raw || !(await tryKey(unhex(raw)))) return 'locked'; await this.images(); return 'open'; },
  async unlock(word) {
    const pw = await crypto.subtle.importKey('raw', new TextEncoder().encode(word.trim().toLowerCase()), 'PBKDF2', false, ['deriveBits']);
    const raw = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: await get('salt'), iterations: 400000 }, pw, 256);
    if (!(await tryKey(raw))) return false; try { localStorage.setItem(KEY, hex(raw)); } catch { /* asks again next time */ } await this.images(); return true;
  },
  has: (path) => !!index?.[path],
  async open(path) { return dec(await get(index[path])); },
  async images() { await Promise.all(Object.keys(index).filter((p) => p.startsWith('img/')).map(async (p) => { urls[p] ??= URL.createObjectURL(new Blob([await this.open(p)], { type: 'image/webp' })); })); },
  img: (name) => urls['img/' + name] || '',
};
