// Utilidades: equivalencias con Python (para reproducir servidor.py) y criptografía.
const enc = new TextEncoder();

export function esObj(x) { return x !== null && typeof x === 'object' && !Array.isArray(x); }

// bool() de Python
export function pyBool(x) {
  if (x === null || x === undefined || x === false || x === 0 || x === '') return false;
  if (Array.isArray(x)) return x.length > 0;
  if (esObj(x)) return Object.keys(x).length > 0;
  return true;
}
// str() de Python para los valores que puede traer un JSON
export function pyStr(x) {
  if (typeof x === 'string') return x;
  if (x === null) return 'None';
  if (x === true) return 'True';
  if (x === false) return 'False';
  if (typeof x === 'number') return Number.isInteger(x) ? String(x) : String(x);
  return JSON.stringify(x);
}
// s[:n] por caracteres (no por unidades UTF-16)
export function recorta(s, n) { return Array.from(s).slice(0, n).join(''); }
// round() de Python (mitades al par)
export function pyRound(x) {
  const f = Math.floor(x), d = x - f;
  if (d < 0.5) return f;
  if (d > 0.5) return f + 1;
  return f % 2 === 0 ? f : f + 1;
}
export function esNumero(x) { return typeof x === 'number' && Number.isFinite(x); }

export function aHex(buf) { return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join(''); }
export function deHex(h) {
  if (typeof h !== 'string' || h.length % 2 || /[^0-9a-f]/i.test(h)) throw new Error('hex');
  const o = new Uint8Array(h.length / 2);
  for (let i = 0; i < o.length; i++) o[i] = parseInt(h.substr(i * 2, 2), 16);
  return o;
}
export function b64u(bytes) {
  let s = ''; for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function deB64u(t) {
  t = t.replace(/-/g, '+').replace(/_/g, '/'); while (t.length % 4) t += '=';
  const s = atob(t), o = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) o[i] = s.charCodeAt(i);
  return o;
}
export function iguales(a, b) {             // comparación en tiempo constante (mismo largo)
  if (a.length !== b.length) return false;
  let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
export async function igualesSecreto(a, b) { // cualquier largo: se comparan los SHA-256
  const [x, y] = await Promise.all([crypto.subtle.digest('SHA-256', enc.encode(a)), crypto.subtle.digest('SHA-256', enc.encode(b))]);
  return iguales(aHex(x), aHex(y));
}
export async function pbkdf2Hex(texto, salBytes, iter) {
  const k = await crypto.subtle.importKey('raw', enc.encode(texto), 'PBKDF2', false, ['deriveBits']);
  return aHex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: salBytes, iterations: iter }, k, 256));
}
export async function hmacB64u(secreto, texto) {
  const k = await crypto.subtle.importKey('raw', enc.encode(secreto), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64u(new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(texto))));
}
// Normalizaciones idénticas a puerta.py
export function normUsuario(t) {
  return String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 60);
}
export function normClave(t) { return String(t).replace(/[^A-Za-z0-9]/g, '').toUpperCase(); }

// ---- material del portal dentro de la cookie de sesión (AES-GCM con una clave derivada de SESSION_SECRET; barato en CPU)
export async function hmacBytes(secreto, texto) {
  const k = await crypto.subtle.importKey('raw', enc.encode(secreto), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(texto)));
}
async function claveAes(secreto) {
  return crypto.subtle.importKey('raw', await hmacBytes(secreto, 'portal-pk-v1'), { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
}
export async function sellaBytes(secreto, raw) {            // raw: Uint8Array -> texto base64url (iv + cifrado)
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await claveAes(secreto), raw));
  const o = new Uint8Array(12 + ct.length); o.set(iv); o.set(ct, 12);
  return b64u(o);
}
export async function abreBytes(secreto, texto) {            // devuelve Uint8Array o null
  try {
    const x = deB64u(texto);
    if (x.length < 29) return null;
    return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: x.slice(0, 12) }, await claveAes(secreto), x.slice(12)));
  } catch (e) { return null; }
}
