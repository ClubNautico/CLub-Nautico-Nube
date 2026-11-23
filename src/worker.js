// Club Náutico en la nube: ingreso de profesores, Panel, Entrenamientos y Asistencias (estáticos + sincronización).
// Todo exige sesión salvo /login, /robots.txt y /admin/* (este último, con token de administración).
import { Sync, Guardia } from './sync.js';
import { paginaIngreso, paginaPanel, PAGINA_SALIR, PAGINA_SALIDA, PANEL_JS } from './paginas.js';
import { b64u, deB64u, hmacB64u, iguales, igualesSecreto, pbkdf2Hex, deHex, normUsuario, normClave, sellaBytes, abreBytes } from './util.js';

export { Sync, Guardia };

const COOKIE = 'club_sesion';
const DIAS_RECORDAR = 30;
const HORAS_SIN_RECORDAR = 12;
const MAX_LOGIN = 4096;
const TESTS_PUBLICO = false;      // true: /tests/ se abre sin sesión (hoy solo profesores, como en la puerta)
const APPS = { entrenamientos: 'entrenos', asistencias: 'asistencias' };
const dec = new TextDecoder(), enc = new TextEncoder();

// ---------------------------------------------------------------- usuarios y sesiones
let _usu = { crudo: null, d: {} };
function usuarios(env) {
  const crudo = env.USUARIOS || '';
  if (_usu.crudo !== crudo) {
    let d = {};
    try {
      const txt = crudo.trim().startsWith('{') ? crudo : dec.decode(deB64u(crudo.trim()));    // JSON o JSON en base64
      d = JSON.parse(txt).usuarios || {};
    } catch (e) { console.error('USUARIOS no se pudo leer'); }
    _usu = { crudo, d };
  }
  return _usu.d;
}

async function verifica(env, usuario, clave) {
  const u = usuarios(env)[usuario];
  const ok = !!(u && u.activo !== false && u.hash && u.salt);
  const sal = ok ? deHex(u.salt) : new Uint8Array(16);
  const it = ok ? Math.min(100000, Math.max(1000, parseInt(u.iter || 100000, 10))) : 100000;   // WebCrypto de Workers: máximo 100000
  const h = await pbkdf2Hex(normClave(clave), sal, it);          // mismo trabajo exista o no el usuario
  return ok && iguales(h, String(u.hash));
}

async function creaToken(env, usuario, segundos, pk) {
  const o = { u: usuario, e: Math.floor(Date.now() / 1000) + segundos };
  if (pk) o.p = await sellaBytes(env.SESSION_SECRET, pk);       // clave derivada del llavero del portal (la calculó el navegador)
  const carga = b64u(enc.encode(JSON.stringify(o)));
  return carga + '.' + await hmacB64u(env.SESSION_SECRET, carga);
}

async function sesionDe(env, request) { const s = await leeSesion(env, request); return s && s.u; }

async function leeSesion(env, request) {
  if (!env.SESSION_SECRET || env.SESSION_SECRET.length < 32) return null;
  const m = /(?:^|;\s*)club_sesion=([^;]+)/.exec(request.headers.get('Cookie') || '');
  if (!m) return null;
  const [carga, firma] = m[1].split('.');
  if (!carga || !firma) return null;
  if (!iguales(await hmacB64u(env.SESSION_SECRET, carga), firma)) return null;
  try {
    const d = JSON.parse(dec.decode(deB64u(carga)));
    if (!d || typeof d.u !== 'string' || !(d.e > Date.now() / 1000)) return null;
    const u = usuarios(env)[d.u];
    return u && u.activo !== false ? { u: d.u, p: typeof d.p === 'string' ? d.p : '' } : null;   // si se desactiva al usuario, su sesión deja de valer
  } catch (e) { return null; }
}

function esLocal(url) { return ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) || url.hostname.endsWith('.localhost'); }
function cookieSet(url, token, segundos) {
  return `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax${esLocal(url) ? '' : '; Secure'}${segundos ? `; Max-Age=${segundos}` : ''}`;
}
function cookieBorra(url) {
  return `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax${esLocal(url) ? '' : '; Secure'}; Max-Age=0`;
}

// ---------------------------------------------------------------- respuestas
function seguridad(h) {
  h.set('X-Content-Type-Options', 'nosniff');
  h.set('Referrer-Policy', 'same-origin');          // con no-referrer el navegador manda Origin: null en los formularios
  h.set('X-Frame-Options', 'SAMEORIGIN');
  h.set('X-Robots-Tag', 'noindex, nofollow');
  return h;
}
function resp(cuerpo, { tipo = 'text/html; charset=utf-8', codigo = 200, extra = [] } = {}) {
  const h = seguridad(new Headers({ 'Content-Type': tipo, 'Cache-Control': 'no-store' }));
  for (const [k, v] of extra) h.append(k, v);
  return new Response(cuerpo, { status: codigo, headers: h });
}
const json = (o, codigo = 200, extra = []) => resp(JSON.stringify(o), { tipo: 'application/json; charset=utf-8', codigo, extra });
const noExiste = () => resp('No existe', { tipo: 'text/plain; charset=utf-8', codigo: 404 });
function redirige(destino, codigo = 303, extra = []) {
  const h = seguridad(new Headers({ Location: destino, 'Cache-Control': 'no-store' }));
  for (const [k, v] of extra) h.append(k, v);
  return new Response(null, { status: codigo, headers: h });
}
function volverOk(v) {
  v = String(v || '/');
  return v.startsWith('/') && !v.startsWith('//') && !/[\\\u0000-\u001f\u007f]/.test(v) && v.length <= 300 && !/^\/login/.test(v) ? v : '/';
}
function origenOk(request, url) {
  const org = request.headers.get('Origin');
  if (org !== null) {
    // Safari/iOS y otros mandan "Origin: null" en formularios del mismo sitio cuando la política de referrer lo pide:
    // se acepta solo si el propio navegador declara Sec-Fetch-Site: same-origin (un sitio ajeno enviaría cross-site).
    if (org === 'null') return request.headers.get('Sec-Fetch-Site') === 'same-origin';
    let h = '';
    try { h = new URL(org).host.toLowerCase(); } catch (e) { return false; }
    if (h !== url.host.toLowerCase()) { console.log('origen distinto', org, url.host); return false; }
  }
  const sf = request.headers.get('Sec-Fetch-Site') || 'same-origin';
  if (sf === 'cross-site') console.log('origen: Sec-Fetch-Site', sf, org, url.host);
  return sf !== 'cross-site';
}
function ipDe(request) { return request.headers.get('CF-Connecting-IP') || '127.0.0.1'; }

// ---------------------------------------------------------------- manejador
export default {
  async fetch(request, env, ctx) {
    try { return await atiende(request, env, ctx); }
    catch (e) { console.error('ERROR', String((e && e.stack) || e)); return resp('Error interno', { tipo: 'text/plain; charset=utf-8', codigo: 500 }); }
  },
};

async function atiende(request, env, ctx) {
  const url = new URL(request.url);
  const ruta = url.pathname;
  const metodo = request.method;
  if (!['GET', 'HEAD', 'POST'].includes(metodo)) return resp('Método no permitido', { tipo: 'text/plain; charset=utf-8', codigo: 405, extra: [['Allow', 'GET, HEAD, POST']] });
  let dura = ruta;
  try { dura = decodeURIComponent(ruta); } catch (e) { return noExiste(); }
  if (!ruta.startsWith('/') || ruta.startsWith('//') || dura.includes('\\') || dura.includes('\u0000') || dura.split('/').some(s => s.startsWith('.')) || /%2f|%5c/i.test(ruta)) return noExiste();

  // --- sin sesión
  if (ruta === '/robots.txt') return resp('User-agent: *\nDisallow: /\n', { tipo: 'text/plain; charset=utf-8' });
  if (ruta === '/login') return login(request, env, url);
  if (ruta === '/ingreso' || ruta === '/salida') return resp(metodo === 'HEAD' ? null : PAGINA_SALIDA);   // el Portal, al salir, manda a /ingreso: limpia el aparato y va a /
  if (ruta === '/salir') return salir(request, env, url);
  if (ruta === '/panel-boton.js') return resp(PANEL_JS, { tipo: 'text/javascript; charset=utf-8', extra: [['Cache-Control', 'no-cache']] });
  if (ruta.startsWith('/admin/')) return admin(request, env, url);
  // El Portal del nadador (archivos estáticos y datos cifrados, públicos también en GitHub): sin sesión, para que los nadadores entren con su propia clave.
  if (ruta === '/portal') return redirige('/portal/', 301);
  if (ruta.startsWith('/portal/')) return estatico(request, env, true);
  if (ruta === '/tests') return redirige('/tests/', 301);
  if (ruta.startsWith('/tests/') && TESTS_PUBLICO) return estatico(request, env, true);

  const sesion = await leeSesion(env, request);
  const usuario = sesion && sesion.u;
  if (!usuario) {
    if (ruta === '/') return resp(metodo === 'HEAD' ? null : paginaIngreso('', '', '/'));      // entrada única
    if (ruta === '/index.html') return redirige('/', 302);
    if (metodo !== 'GET' && metodo !== 'HEAD') return json({ ok: false, error: 'Hay que ingresar de nuevo.' }, 401);
    if (/\/api(\/|$)/.test(ruta) || ruta === '/portal-sesion' || ruta === '/tests-sesion') return json({ ok: false, error: 'Hay que ingresar de nuevo.' }, 401);
    return redirige('/login?volver=' + encodeURIComponent(volverOk(ruta + url.search)), 302);
  }

  if (ruta === '/' || ruta === '/index.html') {
    if (metodo === 'POST') return resp('Método no permitido', { tipo: 'text/plain; charset=utf-8', codigo: 405 });
    return resp(metodo === 'HEAD' ? null : paginaPanel((usuarios(env)[usuario] || {}).nombre || usuario));
  }
  // ingreso único: el Portal se abre solo como ese profesor (la clave derivada la calculó el navegador al ingresar)
  if (ruta === '/portal-sesion') {
    if (metodo !== 'GET' || !['same-origin', 'none'].includes(request.headers.get('Sec-Fetch-Site') || 'same-origin')) return json({ ok: false }, 403);
    const raw = sesion.p ? await abreBytes(env.SESSION_SECRET, sesion.p) : null;
    if (!raw || raw.length !== 32) return json({ ok: false, error: 'sin material' }, 404);
    let bin = ''; for (const b of raw) bin += String.fromCharCode(b);
    return json({ ok: true, usuario, k: btoa(bin) });
  }
  // clave propia de Tests de agua (solo con sesión de profesor y mismo origen): el profesor no la escribe
  if (ruta === '/tests-sesion') {
    if (metodo !== 'GET' || !['same-origin', 'none'].includes(request.headers.get('Sec-Fetch-Site') || 'same-origin')) return json({ ok: false }, 403);
    const k = String(env.TESTS_CLAVE || '').trim();
    if (!k) return json({ ok: false, error: 'sin clave' }, 404);
    return json({ ok: true, k });
  }
  if (ruta.startsWith('/tests/')) return estatico(request, env, false);

  // --- /entrenamientos/... y /asistencias/...
  for (const [nombre, app] of Object.entries(APPS)) {
    const base = '/' + nombre;
    if (ruta === base) return redirige(base + '/', 301);
    if (!ruta.startsWith(base + '/')) continue;
    const resto = ruta.slice(base.length);                         // empieza con "/"
    if (resto === '/api/hora') {
      if (metodo === 'POST') return json({ ok: false, error: 'No existe' }, 404);
      const o = { hora: Date.now() };
      if (app === 'asistencias') { o.hoy = new Date(Date.now() - 5 * 3600_000).toISOString().slice(0, 10); o.tz = -300; }
      return json(o);
    }
    if (resto === '/api/sync') {
      if (metodo !== 'POST') return resp('No existe', { tipo: 'text/plain; charset=utf-8', codigo: 404 });
      if (!origenOk(request, url)) return json({ ok: false, error: app === 'entrenos' ? 'origen no permitido' : 'origen' }, 403);
      const ct = (request.headers.get('Content-Type') || '').trim().toLowerCase();
      if (!ct.startsWith('application/json')) return json({ ok: false, error: app === 'entrenos' ? 'tipo no admitido' : 'tipo' }, 415);
      const n = parseInt(request.headers.get('Content-Length') || '', 10);
      if (n > 5 * 1024 * 1024) return json({ ok: false, error: 'grande' }, 413);
      const stub = env.SYNC.get(env.SYNC.idFromName(app));
      const r = await stub.fetch(new Request('https://do.invalid/sync', { method: 'POST', body: request.body, headers: { 'Content-Type': 'application/json', 'x-app': app } }));
      return new Response(r.body, { status: r.status, headers: seguridad(new Headers({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })) });
    }
    if (resto === '/api/padron' && app === 'asistencias') {
      const r = await env.ASSETS.fetch(new Request(new URL('/asistencias/padron.json', url), { method: 'GET' }));
      return new Response(r.body, { status: r.status, headers: seguridad(new Headers({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })) });
    }
    if (resto.startsWith('/api/')) return noExiste();
    if (metodo === 'POST') return noExiste();
    // archivos estáticos (solo tras comprobar la sesión)
    const r = await env.ASSETS.fetch(request);
    const h = seguridad(new Headers(r.headers));
    h.set('Cache-Control', 'private, no-cache');
    return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h });
  }
  return noExiste();
}

async function estatico(request, env, publico) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return resp('Método no permitido', { tipo: 'text/plain; charset=utf-8', codigo: 405, extra: [['Allow', 'GET, HEAD']] });
  const r = await env.ASSETS.fetch(request);
  const h = seguridad(new Headers(r.headers));
  h.set('Cache-Control', publico ? 'public, no-cache' : 'private, no-cache');
  return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h });
}

// ---------------------------------------------------------------- ingreso / salida
async function leeCuerpo(request, max) {
  const t = await request.arrayBuffer();
  return t.byteLength > max ? null : dec.decode(t);
}

async function login(request, env, url) {
  if (request.method !== 'POST') {
    const volver = volverOk(url.searchParams.get('volver'));
    if (await sesionDe(env, request)) return redirige(volver, 302);
    return resp(request.method === 'HEAD' ? null : paginaIngreso('', '', volver));
  }
  if (!origenOk(request, url)) return resp('Origen no permitido', { tipo: 'text/plain; charset=utf-8', codigo: 403 });
  if (!env.SESSION_SECRET || env.SESSION_SECRET.length < 32) return resp('Falta configurar SESSION_SECRET', { tipo: 'text/plain; charset=utf-8', codigo: 500 });
  const txt = await leeCuerpo(request, MAX_LOGIN);
  if (txt === null) return resp('Solicitud demasiado grande', { tipo: 'text/plain; charset=utf-8', codigo: 413 });
  const f = new URLSearchParams(txt);
  const usuario = normUsuario(f.get('usuario') || '');
  const clave = (f.get('clave') || '').slice(0, 200);
  const volver = volverOk(f.get('volver'));
  const recordar = f.get('recordar') === '1';
  let pk = null;                                                  // clave derivada del portal (el navegador la calcula; aquí solo se guarda)
  try { const b = deB64u((f.get('pk') || '').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')); if (b.length === 32) pk = b; } catch (e) { pk = null; }
  const ip = ipDe(request);
  const guardia = env.GUARDIA.get(env.GUARDIA.idFromName('ingreso'));
  const espera = await guardia.espera(ip, usuario);
  if (espera) {
    return resp(paginaIngreso(`Demasiados intentos. Espera ${Math.max(1, Math.ceil(espera / 60))} minutos y vuelve a intentar.`, (f.get('usuario') || '').slice(0, 60), volver, true),
      { codigo: 429, extra: [['Retry-After', String(espera)]] });
  }
  if (usuario && await verifica(env, usuario, clave)) {
    await guardia.limpia(ip, usuario);
    const seg = recordar ? DIAS_RECORDAR * 86400 : HORAS_SIN_RECORDAR * 3600;
    const token = await creaToken(env, usuario, seg, pk);
    console.log('ingresó', usuario);
    return redirige(volver, 303, [['Set-Cookie', cookieSet(url, token, recordar ? seg : 0)]]);
  }
  await guardia.fallo(ip, usuario);
  console.log('falló', usuario in usuarios(env) ? usuario : '(desconocido)');
  return resp(paginaIngreso('Usuario o contraseña incorrectos. Revisa que estén bien escritos. Si no la recuerdas, pídela a tu entrenador.', (f.get('usuario') || '').slice(0, 60), volver), { codigo: 401 });
}

async function salir(request, env, url) {
  if (request.method !== 'POST') return resp(request.method === 'HEAD' ? null : PAGINA_SALIR);
  if (!origenOk(request, url)) return resp('Origen no permitido', { tipo: 'text/plain; charset=utf-8', codigo: 403 });
  return redirige('/salida', 303, [['Set-Cookie', cookieBorra(url)]]);
}

// ---------------------------------------------------------------- administración (siembra y respaldo): solo con el token
async function admin(request, env, url) {
  const t = env.ADMIN_TOKEN || '';
  const dado = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  if (t.length < 32 || !dado || !(await igualesSecreto(dado, t))) return json({ ok: false, error: 'no autorizado' }, 401);
  const m = /^\/admin\/(subir|bajar)\/(entrenos|asistencias)$/.exec(url.pathname);
  if (!m) return noExiste();
  const [, accion, app] = m;
  if ((accion === 'subir') !== (request.method === 'POST')) return json({ ok: false, error: 'método' }, 405);
  const stub = env.SYNC.get(env.SYNC.idFromName(app));
  const r = await stub.fetch(new Request(`https://do.invalid/admin/${accion}${url.search}`, {
    method: request.method, body: request.method === 'POST' ? request.body : undefined, headers: { 'Content-Type': 'application/json', 'x-app': app } }));
  return new Response(r.body, { status: r.status, headers: seguridad(new Headers({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })) });
}
