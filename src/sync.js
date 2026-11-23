// Durable Objects. Sync: un objeto por aplicación (entrenos / asistencias) que reproduce sincroniza() de cada servidor.py.
// Guardia: freno de intentos fallidos de ingreso.
import { DurableObject } from 'cloudflare:workers';
import { esObj, pyBool, pyStr, recorta, pyRound, esNumero } from './util.js';

const enc = new TextEncoder();
const MAX_CAMBIOS = 2000;
const LIM = {
  entrenos: { cuerpo: 5 * 1024 * 1024, valor: 64 * 1024, claves: 200000 },
  asistencias: { cuerpo: 2 * 1024 * 1024 },
};
// entrenos: una letra + ':' y lo que genera el cliente; sin comillas, <, >, barra invertida, espacios ni controles
const CLAVE_ENTRENOS = /^[a-z]:[^\s"'<>\\\u0000-\u001f\u007f]{1,190}$/u;
const RE_ASIS = /^a:(agua|fisico):(\d{4})-(\d{2})-(\d{2}):([a-z0-9][a-z0-9-]{0,99})$/;
const ESTADOS = ['P', 'A', 'FJ', 'L', 'C'];

class Invalido extends Error {}

function json(o, codigo = 200) {
  return new Response(JSON.stringify(o), { status: codigo, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
}

// int() de Python para "desde"
function aEntero(x) {
  if (x === null || x === undefined || x === false || x === 0 || x === '') return 0;
  if (typeof x === 'boolean') return 1;
  if (typeof x === 'number') { if (!Number.isFinite(x)) throw new Invalido('desde'); return Math.trunc(x); }
  if (typeof x === 'string' && /^\s*[+-]?\d+\s*$/.test(x)) return parseInt(x, 10);
  throw new Invalido('desde');
}

function diasMes(y, m) {
  if (m === 2) return (y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0)) ? 29 : 28;
  return [4, 6, 9, 11].includes(m) ? 30 : 31;
}
function fechaValida(a, m, d) {                              // date.fromisoformat: año 0001..9999
  const y = +a, mo = +m, di = +d;
  return y >= 1 && mo >= 1 && mo <= 12 && di >= 1 && di <= diasMes(y, mo);
}

// valida() de asistencias/servidor.py: devuelve el registro limpio o lanza Invalido
function validaAsis(k, v) {
  const m = RE_ASIS.exec(k);
  if (!m) throw new Invalido('clave');
  if (!fechaValida(m[2], m[3], m[4])) throw new Invalido('fecha');
  if (!esObj(v) || !ESTADOS.includes(v.e)) throw new Invalido('estado');
  const e = v.e;
  let s = v.s === undefined ? 1 : v.s;
  let at = v.at === undefined ? 0 : v.at;
  let n = v.n === undefined ? null : v.n;
  if (e !== 'P') { s = 1; at = 0; n = null; }             // solo el que vino tiene atraso y nota
  if (typeof s !== 'number' || (s !== 1 && s !== 2)) throw new Invalido('jornadas');
  if (!esNumero(at) || !(at >= 0 && at <= 240)) throw new Invalido('atraso');
  if (n !== null) {
    if (!esNumero(n) || !(n >= 0 && n <= 10)) throw new Invalido('nota');
    // round(n, 2) de Python: toFixed es exacto salvo en empates binarios (x.125, x.375...), donde Python elige el par
    n = (Number.isInteger(n * 8) && !Number.isInteger(n * 4)) ? pyRound(n * 100) / 100 : Number(n.toFixed(2));
  }
  return { e, s: Math.trunc(s), at: pyRound(at), n,
           obs: recorta(pyStr(pyBool(v.obs) ? v.obs : ''), 200), por: recorta(pyStr(pyBool(v.por) ? v.por : ''), 40), origen: 'pagina' };
}

export class Sync extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS reg (k TEXT PRIMARY KEY, v TEXT NOT NULL, del INTEGER NOT NULL, ts REAL NOT NULL, seq INTEGER NOT NULL, por TEXT NOT NULL)');
    this.sql.exec('CREATE INDEX IF NOT EXISTS reg_seq ON reg(seq)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, n INTEGER NOT NULL)');
    this.padron = { ids: undefined, hasta: 0 };
  }

  seq() { const f = this.sql.exec("SELECT n FROM meta WHERE k='seq'").toArray()[0]; return f ? f.n : 0; }
  setSeq(n) { this.sql.exec("INSERT INTO meta(k,n) VALUES('seq',?) ON CONFLICT(k) DO UPDATE SET n=excluded.n", n); }

  async fetch(request) {
    const url = new URL(request.url);
    const app = request.headers.get('x-app');
    if (app !== 'entrenos' && app !== 'asistencias') return json({ ok: false, error: 'app' }, 400);
    try {
      if (url.pathname === '/sync' && request.method === 'POST') return await this.sincroniza(app, request);
      if (url.pathname === '/admin/bajar' && request.method === 'GET') return this.bajar();
      if (url.pathname === '/admin/subir' && request.method === 'POST') return await this.subir(request, url.searchParams.get('reemplazar') === '1');
    } catch (e) {
      console.error('Sync', app, String((e && e.stack) || e));
      return json({ ok: false, error: 'Error interno.' }, 500);
    }
    return json({ ok: false, error: 'No existe' }, 404);
  }

  // ids del padrón de asistencias (null = no se pudo leer: entonces no se bloquea, igual que servidor.py)
  async idsPadron() {
    const ahora = Date.now();
    if (this.padron.ids !== undefined && ahora < this.padron.hasta) return this.padron.ids;
    let ids = null;
    try {
      const r = await this.env.ASSETS.fetch('https://assets.invalid/asistencias/padron.json');
      if (r.ok) {
        const d = await r.json();
        const s = new Set();
        for (const g of d.grupos) for (const n of g.nadadores) s.add(n.id);
        ids = s.size ? s : null;
      }
    } catch (e) { ids = null; }
    this.padron = { ids, hasta: ahora + 5 * 60 * 1000 };
    return ids;
  }

  async sincroniza(app, request) {
    const lim = LIM[app];
    const ct = request.headers.get('content-type') || '';
    const tipoOk = app === 'entrenos' ? ct.trim().toLowerCase().startsWith('application/json')
                                      : ct.split(';')[0].trim().toLowerCase() === 'application/json';
    if (!tipoOk) return json({ ok: false, error: app === 'entrenos' ? 'tipo no admitido' : 'tipo' }, 415);
    const bytes = new Uint8Array(await request.arrayBuffer());
    if (bytes.length > lim.cuerpo) return json({ ok: false, error: 'grande' }, 413);
    let r;
    try {
      const txt = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
      const q = JSON.parse(txt.trim() === '' ? '{}' : txt);
      if (!esObj(q)) throw new Invalido('cuerpo');
      const padron = app === 'asistencias' ? await this.idsPadron() : null;
      r = this.core(app, q, padron);
    } catch (e) {
      console.error('Sync rechazado', app, String(e));
      return json(app === 'entrenos' ? { ok: false, error: 'solicitud inválida' } : { ok: false, error: 'Los datos enviados no son válidos.' }, 400);
    }
    r.hora = Date.now();
    if (app === 'asistencias') {                            // America/Guayaquil: UTC-5, sin horario de verano
      r.hoy = new Date(Date.now() - 5 * 3600_000).toISOString().slice(0, 10);
      r.tz = -300;
    }
    return json(r);
  }

  core(app, q, padron) {
    let desde = aEntero(q.desde);
    let cambios = q.cambios;
    if (!pyBool(cambios)) cambios = [];
    if (!Array.isArray(cambios)) throw new Invalido('cambios');
    if (app === 'asistencias' && cambios.length > MAX_CAMBIOS) throw new Invalido('cambios');
    if (app === 'entrenos') cambios = cambios.slice(0, MAX_CAMBIOS);
    const rechazados = [];
    const ahora = Date.now();
    const lim = LIM[app];
    let salida;
    this.ctx.storage.transactionSync(() => {
      let seq = this.seq();
      if (desde > seq) desde = 0;                           // el almacén se reemplazó: el aparato recibe todo de nuevo
      let total = app === 'entrenos' ? this.sql.exec('SELECT COUNT(*) AS n FROM reg').one().n : 0;
      let hubo = false;
      for (const c of cambios) {
        let k, ts, borra, v;
        if (app === 'entrenos') {
          if (!esObj(c)) continue;
          k = c.k;
          if (typeof k !== 'string' || !CLAVE_ENTRENOS.test(k)) continue;
          ts = pyBool(c.ts) ? c.ts : 0;
          if (typeof ts !== 'number' || !Number.isFinite(ts)) continue;
          borra = pyBool(c.del);
          v = borra ? null : (c.v === undefined ? null : c.v);
          if (v !== null && enc.encode(JSON.stringify(v)).length > lim.valor) continue;      // registro demasiado grande
        } else {
          try {
            if (!esObj(c)) throw new Invalido('cambio');
            k = recorta(pyStr(c.k === undefined ? '' : c.k), 200);
            ts = c.ts;
            if (typeof ts !== 'number' || !Number.isFinite(ts) || ts <= 0) throw new Invalido('ts');
            ts = Math.min(ts, ahora + 3600_000);
            const m = RE_ASIS.exec(k);
            if (padron && m && !padron.has(m[5])) throw new Invalido('nadador');
            borra = pyBool(c.del);
            v = borra ? null : validaAsis(k, c.v);
            if (borra && !m) throw new Invalido('clave');
          } catch (e) {
            rechazados.push(esObj(c) ? recorta(pyStr(c.k === undefined ? '' : c.k), 200) : '');
            continue;
          }
        }
        const viejo = this.sql.exec('SELECT ts FROM reg WHERE k=?', k).toArray()[0];
        if (app === 'entrenos' && !viejo && total >= lim.claves) continue;
        if (viejo && viejo.ts > ts) continue;               // ya hay algo más nuevo
        seq += 1;
        const por = recorta(pyStr(c.por === undefined ? '' : c.por), 40);
        this.sql.exec(`INSERT INTO reg(k,v,del,ts,seq,por) VALUES(?,?,?,?,?,?)
                       ON CONFLICT(k) DO UPDATE SET v=excluded.v, del=excluded.del, ts=excluded.ts, seq=excluded.seq, por=excluded.por`,
                      k, JSON.stringify(v), borra ? 1 : 0, ts, seq, por);
        if (!viejo) total++;
        hubo = true;
      }
      if (hubo) this.setSeq(seq);
      const sal = this.sql.exec('SELECT k,v,del,ts,seq FROM reg WHERE seq>? ORDER BY seq', desde).toArray()
        .map(f => ({ k: f.k, v: JSON.parse(f.v), del: !!f.del, ts: f.ts, seq: f.seq }));
      salida = { ok: true, seq, cambios: sal };
    });
    if (app === 'asistencias') salida.rechazados = rechazados;
    return salida;
  }

  // ---- administración (solo llega aquí con el token de administración)
  bajar() {
    const reg = {};
    for (const f of this.sql.exec('SELECT k,v,del,ts,seq,por FROM reg ORDER BY seq')) {
      reg[f.k] = { v: JSON.parse(f.v), del: !!f.del, ts: f.ts, seq: f.seq, por: f.por };
    }
    return json({ seq: this.seq(), reg });
  }

  async subir(request, reemplazar) {
    const d = await request.json();
    if (!esObj(d) || !esObj(d.reg)) return json({ ok: false, error: 'formato' }, 400);
    const n0 = this.sql.exec('SELECT COUNT(*) AS n FROM reg').one().n;
    if (n0 > 0 && !reemplazar) return json({ ok: false, error: 'ya hay datos', registros: n0 }, 409);
    let maxSeq = Number.isFinite(d.seq) ? Math.trunc(d.seq) : 0;
    let n = 0;
    this.ctx.storage.transactionSync(() => {
      this.sql.exec('DELETE FROM reg');
      for (const [k, r] of Object.entries(d.reg)) {
        if (!esObj(r) || !esNumero(r.ts) || !Number.isInteger(r.seq)) throw new Invalido('registro ' + k);
        this.sql.exec('INSERT INTO reg(k,v,del,ts,seq,por) VALUES(?,?,?,?,?,?)',
                      k, JSON.stringify(r.v === undefined ? null : r.v), pyBool(r.del) ? 1 : 0, r.ts, r.seq, pyStr(r.por === undefined ? '' : r.por));
        if (r.seq > maxSeq) maxSeq = r.seq;
        n++;
      }
      this.setSeq(maxSeq);
    });
    return json({ ok: true, registros: n, seq: maxSeq, reemplazados: n0 });
  }
}

// ---------------------------------------------------------------- freno de intentos fallidos de ingreso
const VENTANA = 10 * 60 * 1000, MAX_USU = 5, MAX_IP = 30;
export class Guardia extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS fallos (clave TEXT NOT NULL, ts INTEGER NOT NULL)');
    this.sql.exec('CREATE INDEX IF NOT EXISTS fallos_c ON fallos(clave, ts)');
  }
  _espera(clave, max) {
    const f = this.sql.exec('SELECT ts FROM fallos WHERE clave=? AND ts>? ORDER BY ts DESC LIMIT 1 OFFSET ?', clave, Date.now() - VENTANA, max - 1).toArray()[0];
    return f ? Math.max(1, Math.ceil((f.ts + VENTANA - Date.now()) / 1000)) : 0;
  }
  // segundos que debe esperar (0 = puede intentar)
  espera(ip, usuario) { return Math.max(this._espera('i|' + ip + '|' + usuario, MAX_USU), this._espera('i|' + ip, MAX_IP)); }
  fallo(ip, usuario) {
    const t = Date.now();
    this.sql.exec('DELETE FROM fallos WHERE ts<?', t - VENTANA);
    this.sql.exec('INSERT INTO fallos(clave,ts) VALUES(?,?),(?,?)', 'i|' + ip + '|' + usuario, t, 'i|' + ip, t);
  }
  limpia(ip, usuario) { this.sql.exec('DELETE FROM fallos WHERE clave=?', 'i|' + ip + '|' + usuario); }
}
