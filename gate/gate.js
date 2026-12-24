/* Opens the sealed site. The page never holds the password or a mark that it was right: a wrong key simply opens nothing. */
export const clean = (s) => s.normalize('NFKC').replace(/[\s\p{Pd}\u2212]+/gu, '').toLowerCase();
const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
export async function keyOf(password, salt, rounds) {
  const raw = await crypto.subtle.importKey('raw', new TextEncoder().encode(clean(password)), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: bytes(salt), iterations: rounds }, raw, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
}
const raw = (s) => crypto.subtle.importKey('raw', bytes(s), 'AES-GCM', false, ['decrypt']);
/** 12 bytes of the counter, then the sealed and packed file. */
export async function unseal(key, data) {
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: data.slice(0, 12) }, key, data.slice(12));
  return new Response(new Blob([plain]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
}
/** The password opens one of the small envelopes. Inside lie the keys of the site: `a` for everybody who may enter, `b` for the owner's part as well. A wrong password opens none. */
export async function envelope(key, slots) { for (const s of slots) { try { return JSON.parse(await unseal(key, bytes(s))); } catch (x) { if (x?.name !== 'OperationError') throw x; } } throw new DOMException('wrong', 'OperationError'); }
/** The first byte of a file says which key it needs. Without the second key the closed part cannot be opened by anything on the page. */
export async function read(keys, data) { const key = data[0] ? keys.b : keys.a; if (!key) throw new Error('closed'); return unseal(await raw(key), data.slice(1)); }
function loader(keys) {
  const known = new Map(), get = async (id) => { const r = await fetch(`./gate/${id}.bin`); if (!r.ok) throw new Error('lost'); return read(keys, new Uint8Array(await r.arrayBuffer())); };
  /** Address of a part of the program inside this page. Parts that it needs are opened first. */
  const address = (id) => { let p = known.get(id); if (!p) { p = build(id); p.catch(() => known.delete(id)); known.set(id, p); } return p; };
  const build = async (id) => { let code = await get(id); const need = [...new Set([...code.matchAll(/@gate:([0-9a-f]+)@/g)].map((m) => m[1]))], at = await Promise.all(need.map(address)); need.forEach((n, i) => { code = code.replaceAll(`@gate:${n}@`, at[i]); }); return URL.createObjectURL(new Blob([code], { type: 'text/javascript' })); };
  return { get, open: async (id) => import(await address(id)) };
}
function start() {
  const box = document.getElementById('gate'), form = box.querySelector('form'), field = form.querySelector('input'), eye = form.querySelector('.eye'), say = document.getElementById('say'), enter = form.querySelector('.enter'), W = JSON.parse(document.getElementById('gate-words').textContent), { salt, rounds, start: first, style, slots } = box.dataset, KEEP = 'gate';
  let busy = false;
  const tell = (s, bad = false) => { say.textContent = s; form.classList.toggle('bad', bad); field.setAttribute('aria-invalid', String(bad)); }, hold = (on) => { busy = on; enter.setAttribute('aria-disabled', String(on)); };
  const open = async (keys) => {
    const go = loader(keys), css = await go.get(style); await go.get(first); globalThis.__gate = go.open; globalThis.__gateOwner = !!keys.b; globalThis.__gateBase = new URL('./assets/', document.baseURI).href;
    const sheet = document.createElement('style'); sheet.textContent = css; document.head.append(sheet); document.body.classList.remove('gate'); box.remove(); document.getElementById('gate-words').remove(); await go.open(first);
  };
  if (!globalThis.crypto?.subtle || !globalThis.DecompressionStream) { tell(W.old, true); hold(true); field.disabled = true; return; }
  eye.addEventListener('click', () => { const on = field.type === 'password'; field.type = on ? 'text' : 'password'; eye.setAttribute('aria-pressed', String(on)); eye.setAttribute('aria-label', on ? W.hide : W.show); eye.title = on ? W.hide : W.show; field.focus(); });
  field.addEventListener('input', () => { if (form.classList.contains('bad')) tell(''); });
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); if (busy) return; if (!clean(field.value)) { tell(W.empty, true); field.focus(); return; }
    hold(true); tell(W.wait); const began = Date.now();
    try { const keys = await envelope(await keyOf(field.value, salt, Number(rounds)), slots.split(' ')); await open(keys); try { sessionStorage.setItem(KEEP, JSON.stringify(keys)); } catch { /* storage may be closed */ } }
    catch (x) { const wrong = x?.name === 'OperationError'; await new Promise((r) => setTimeout(r, Math.max(0, 1000 - (Date.now() - began)))); tell(wrong ? W.wrong : W.lost, true); hold(false); field.focus(); field.select(); }
  });
  // The tab that is already inside comes back without asking. The key of an older version opens nothing and is forgotten.
  let kept = null; try { kept = sessionStorage.getItem(KEEP); } catch { /* storage may be closed */ }
  if (!kept) { field.focus(); return; }
  hold(true); tell(W.opening); Promise.resolve().then(() => open(JSON.parse(kept))).catch((x) => { if (['OperationError', 'DataError', 'SyntaxError', 'InvalidCharacterError'].includes(x?.name)) { try { sessionStorage.removeItem(KEEP); } catch { /* storage may be closed */ } tell(''); } else tell(W.lost, true); hold(false); field.focus(); });
}
if (globalThis.document?.getElementById('gate')) start();
