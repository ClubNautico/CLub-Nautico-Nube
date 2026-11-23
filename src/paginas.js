// Páginas del Worker (entrada única, Panel, salir). Mismo aspecto que el Panel de puerta.py.
import { ESTILO, TEMA_JS, TEMA_BTN_JS, ESCUDO, BTN_TEMA, ICONOS, ALERTA, FLECHA } from './estilo.js';

// Todo vive dentro de esta misma dirección (/portal/, /tests/); solo Récords es un enlace externo público (no pide clave).
const TESTS = '/tests/';
const PORTAL = '/portal/';
const RECORDS = 'https://clubnautico.github.io/records-club-nautico/';

// Botón grande de Récords (podio) de la entrada: SVG propio, sin imágenes externas.
const PODIO_SVG = `<svg class="pod-svg" viewBox="0 0 240 134" aria-hidden="true" focusable="false"><defs><radialGradient id="fd" cx=".5" cy=".1" r=".95"><stop offset="0" stop-color="#2F6BFF"/><stop offset=".55" stop-color="#14327A"/><stop offset="1" stop-color="#091533"/></radialGradient><linearGradient id="hz" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><radialGradient id="br"><stop offset="0" stop-color="#FFE9A0" stop-opacity=".75"/><stop offset="1" stop-color="#FFE9A0" stop-opacity="0"/></radialGradient><linearGradient id="cO"><stop offset="0" stop-color="#8A5A00"/><stop offset=".35" stop-color="#FFE27A"/><stop offset=".6" stop-color="#C98A12"/><stop offset="1" stop-color="#8A5A00"/></linearGradient><linearGradient id="tO" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFE27A"/><stop offset="1" stop-color="#C98A12"/></linearGradient><linearGradient id="mO" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE27A"/><stop offset="1" stop-color="#C98A12"/></linearGradient><linearGradient id="cP"><stop offset="0" stop-color="#5C6A82"/><stop offset=".35" stop-color="#F4F7FC"/><stop offset=".6" stop-color="#9AA7BC"/><stop offset="1" stop-color="#5C6A82"/></linearGradient><linearGradient id="tP" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F4F7FC"/><stop offset="1" stop-color="#9AA7BC"/></linearGradient><linearGradient id="mP" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F4F7FC"/><stop offset="1" stop-color="#9AA7BC"/></linearGradient><linearGradient id="cB"><stop offset="0" stop-color="#6B3414"/><stop offset=".35" stop-color="#F0AE72"/><stop offset=".6" stop-color="#B0602A"/><stop offset="1" stop-color="#6B3414"/></linearGradient><linearGradient id="tB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F0AE72"/><stop offset="1" stop-color="#B0602A"/></linearGradient><linearGradient id="mB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F0AE72"/><stop offset="1" stop-color="#B0602A"/></linearGradient><path id="l" d="M0 0C3.6-3.5 3.6-9 0-14-3.6-9-3.6-3.5 0 0z"/><g id="w"><use href="#l" transform="translate(6.4 15.8) rotate(68) scale(.9)"/><use href="#l" transform="translate(12.2 11.8) rotate(44) scale(.9)"/><use href="#l" transform="translate(16.0 5.8) rotate(20) scale(.9)"/><use href="#l" transform="translate(17.0 -1.2) rotate(-4) scale(.9)"/><use href="#l" transform="translate(15.0 -8.0) rotate(-28) scale(.9)"/><use href="#l" transform="translate(10.5 -13.4) rotate(-52) scale(.9)"/><use href="#l" transform="translate(-6.4 15.8) rotate(-68) scale(.9)"/><use href="#l" transform="translate(-12.2 11.8) rotate(-44) scale(.9)"/><use href="#l" transform="translate(-16.0 5.8) rotate(-20) scale(.9)"/><use href="#l" transform="translate(-17.0 -1.2) rotate(4) scale(.9)"/><use href="#l" transform="translate(-15.0 -8.0) rotate(28) scale(.9)"/><use href="#l" transform="translate(-10.5 -13.4) rotate(52) scale(.9)"/></g><clipPath id="cg"><path d="M88 66v56a32 6 0 0 0 64 0V66z"/></clipPath></defs><rect width="240" height="134" fill="url(#fd)"/><g class="haz"><path d="M120 0 60 134h50zM120 0 130 134h50z" fill="url(#hz)" opacity=".28"/><path d="M120 0 8 134h34zM120 0 198 134h34z" fill="url(#hz)" opacity=".16"/></g><ellipse class="halo" cx="120" cy="46" rx="46" ry="30" fill="url(#br)"/><ellipse cx="120" cy="124" rx="110" ry="6" fill="#050B1C" opacity=".55"/><path d="M26.0 84v38a30.0 6 0 0 0 60 0v-38z" fill="url(#cP)"/><ellipse cx="56" cy="84" rx="30.0" ry="6" fill="url(#tP)"/><text x="56" y="111" text-anchor="middle" font-size="22" font-weight="800" font-family="Geist,system-ui,sans-serif" fill="#000" fill-opacity=".28">2</text><use href="#w" x="56" y="60" fill="url(#mP)"/><path d="M154.0 92v30a30.0 6 0 0 0 60 0v-30z" fill="url(#cB)"/><ellipse cx="184" cy="92" rx="30.0" ry="6" fill="url(#tB)"/><text x="184" y="119" text-anchor="middle" font-size="22" font-weight="800" font-family="Geist,system-ui,sans-serif" fill="#000" fill-opacity=".28">3</text><use href="#w" x="184" y="68" fill="url(#mB)"/><path d="M88.0 66v56a32.0 6 0 0 0 64 0v-56z" fill="url(#cO)"/><ellipse cx="120" cy="66" rx="32.0" ry="6" fill="url(#tO)"/><text x="120" y="93" text-anchor="middle" font-size="22" font-weight="800" font-family="Geist,system-ui,sans-serif" fill="#000" fill-opacity=".28">1</text><use href="#w" x="120" y="42" fill="url(#mO)"/><g clip-path="url(#cg)"><path class="rayo" d="M92 60h16L88 130H72z" fill="#fff" opacity=".55"/></g><path class="chis" d="M158 30l2.2 5.8 5.8 2.2-5.8 2.2-2.2 5.8-2.2-5.8-5.8-2.2 5.8-2.2z" fill="#fff"/><path class="chis c2" d="M80 44l1.6 4.2 4.2 1.6-4.2 1.6L80 55.6l-1.6-4.2-4.2-1.6 4.2-1.6z" fill="#fff"/></svg>`;
const PODIO_FLECHA = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>`;
const PODIO_CSS = `.podio-arriba{margin:4px 0 22px}
.podio{position:relative;display:block;margin-top:22px;border:2px solid var(--acento-linea);border-radius:22px;overflow:hidden;background:var(--superficie);color:var(--texto);text-decoration:none;box-shadow:var(--sombra),0 0 0 0 rgba(47,107,255,.0);transition:transform .15s,border-color .2s,box-shadow .2s}
.podio:hover{border-color:var(--acento);box-shadow:var(--sombra),0 0 28px -4px rgba(47,107,255,.55);transform:translateY(-2px)}
.podio:active{transform:translateY(1px) scale(.995)}
.podio:focus-visible{outline:3px solid var(--anillo);outline-offset:3px;box-shadow:none}
.pod-svg{display:block;width:100%;height:auto;background:#091533}
.pod-txt{display:flex;align-items:center;gap:14px;padding:16px 18px 18px}
.pod-cuerpo{flex:1;min-width:0}
.pod-cuerpo b{display:block;font:700 clamp(1.5rem,6.5vw,1.75rem)/1.1 var(--f-tit);letter-spacing:-.02em}
.pod-cuerpo span{display:block;margin-top:5px;color:var(--texto-suave);font-size:1rem;line-height:1.35}
.pod-go{flex:none;width:52px;height:52px;border-radius:50%;display:grid;place-items:center;background:var(--acento);color:#fff;box-shadow:0 6px 16px -6px rgba(47,107,255,.8);transition:transform .2s}
.pod-go svg{width:26px;height:26px}
.podio:hover .pod-go{transform:translateX(4px)}
.pod-svg .haz,.pod-svg .halo,.pod-svg .rayo,.pod-svg .chis{transform-box:fill-box;transform-origin:center}
@keyframes pod-rayo{0%,62%{transform:translateX(-30px);opacity:0}70%{opacity:.7}90%{opacity:.7}100%,100%{transform:translateX(130px);opacity:0}}
@keyframes pod-chis{0%,60%,100%{transform:scale(0);opacity:0}72%{transform:scale(1.15);opacity:1}86%{transform:scale(.3);opacity:0}}
@keyframes pod-halo{0%,100%{opacity:.75}50%{opacity:1}}
@keyframes pod-haz{0%,100%{opacity:.8}50%{opacity:1}}
.pod-svg .rayo{animation:pod-rayo 5s ease-in-out infinite}
.pod-svg .chis{animation:pod-chis 5s ease-out infinite}
.pod-svg .c2{animation-delay:.35s}
.pod-svg .halo{animation:pod-halo 3.5s ease-in-out infinite}
.pod-svg .haz{animation:pod-haz 6s ease-in-out infinite}
@media (prefers-reduced-motion:reduce){.pod-svg *{animation:none!important}.pod-svg .rayo,.pod-svg .chis{opacity:0}.podio{transition:none}}`;

export function esc(t) {
  return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');
}

function pagina(titulo, cuerpo, barraDer = '', scripts = '') {
  return '<!doctype html><html lang="es" data-theme="dark"><head><meta charset="utf-8">'
    + '<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow">'
    + `<meta name="theme-color" content="#060A12"><title>${esc(titulo)}</title>`
    + '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'
    + '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&family=Instrument+Sans:wght@400;500;600;700&display=swap" media="print" onload="this.media=\'all\'">'
    + `${TEMA_JS}<style>${ESTILO}</style></head><body>`
    + `<header class="barra"><div class="barra-in"><a class="marca" href="/" aria-label="Club Náutico, inicio">${ESCUDO}`
    + `<span><b>Club Náutico</b><small>Natación</small></span></a><div class="acciones">${barraDer}${BTN_TEMA}</div></div></header>`
    + `${cuerpo}${TEMA_BTN_JS}${scripts}`
    + '</body></html>';
}

// Ingreso único. El navegador (no el servidor) abre el llavero del Portal con la misma contraseña (PBKDF2 con WebCrypto):
//  - nadador: guarda la sesión del portal (sessionStorage, como hace el propio portal) y entra a /portal/.
//  - profesor (admin) o usuario sin llavero: envía el formulario al servidor; si es profesor válido, el servidor guarda en su cookie
//    la clave derivada (cifrada) y el Portal se abre solo como administrador.
const JS_ENTRADA = String.raw`(function(){
var f=document.getElementById('f-ing');if(!f)return;
var KEY='portal.sesion.v1',enc=new TextEncoder(),btn=document.getElementById('entrar'),esp=document.getElementById('espera');
try{if(sessionStorage.getItem(KEY)){var sg=document.getElementById('seguir');if(sg)sg.hidden=false}}catch(e){}
function b64(u){var s='';for(var i=0;i<u.length;i++)s+=String.fromCharCode(u[i]);return btoa(s)}
function deb64(t){var s=atob(t),u=new Uint8Array(s.length);for(var i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u}
async function sha(t){var h=new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(t)));return Array.from(h).map(function(x){return x.toString(16).padStart(2,'0')}).join('')}
async function deriva(p,doc){var k=await crypto.subtle.importKey('raw',enc.encode(p),'PBKDF2',false,['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:deb64(doc.salt),iterations:doc.iter||600000},k,256))}
async function abre(raw,doc){var k=await crypto.subtle.importKey('raw',raw,{name:'AES-GCM'},false,['decrypt']);
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:deb64(doc.iv)},k,deb64(doc.ct))))}
async function intenta(u,p){
  var h=await sha(u),r=await fetch('/portal/datos/u/'+h+'.json',{cache:'no-cache'});if(!r.ok)return null;
  var doc=await r.json();if(!(doc.iter>=1000&&doc.iter<=2000000))return null;
  var limpio=p.toUpperCase().replace(/\s+/g,''),al=p.replace(/[^A-Za-z0-9]/g,'').toUpperCase(),c=[];
  if(al.length===12)c.push(al.slice(0,4)+'-'+al.slice(4,8)+'-'+al.slice(8));
  if(c.indexOf(limpio)<0)c.push(limpio);
  for(var i=0;i<c.length;i++){try{var raw=await deriva(c[i],doc),ll=await abre(raw,doc);return{h:h,raw:raw,rol:ll.rol}}catch(e){}}
  return null}
f.addEventListener('submit',async function(e){
  e.preventDefault();btn.disabled=true;esp.hidden=false;
  try{sessionStorage.removeItem(KEY);sessionStorage.removeItem('portal.nadador')}catch(x){}   // equipo compartido: nunca queda la sesión de otra persona
  var u=f.usuario.value.toLowerCase().replace(/\s+/g,''),p=f.clave.value,pk='';
  try{if(window.crypto&&crypto.subtle&&u&&p){var r=await intenta(u,p);
    if(r){var b=b64(r.raw);
      if(r.rol!=='admin'){sessionStorage.setItem(KEY,JSON.stringify({h:r.h,k:b}));location.href='/portal/';return}
      pk=b}}}catch(x){}
  f.pk.value=pk;f.submit()});
window.addEventListener('pageshow',function(ev){if(ev.persisted){btn.disabled=false;esp.hidden=true}});
})();`;

export function paginaIngreso(error = '', usuario = '', volver = '/', bloqueo = false) {
  const err = error ? `<p class="aviso ${bloqueo ? '' : 'err'}" role="alert">${ALERTA}<span>${esc(error)}</span></p>` : '';
  return pagina('Club Náutico · Entrar', `<main class="caja"><style>${PODIO_CSS}</style>
<h1>Club Náutico</h1>
<p class="sub">Escribe tu usuario y tu contraseña. Es la misma pantalla para nadadores, familias y profesores.</p>${err}
<div class="podio-arriba"><a class="podio" href="${RECORDS}" aria-label="Ver los récords del club, sin contraseña">${PODIO_SVG}<span class="pod-txt"><span class="pod-cuerpo"><b>Récords del club</b><span>Las mejores marcas · sin contraseña</span></span><span class="pod-go">${PODIO_FLECHA}</span></span></a></div>
<form class="ingreso" id="f-ing" method="post" action="/login" autocomplete="on">
<input type="hidden" name="volver" value="${esc(volver)}">
<input type="hidden" name="pk" value="">
<label for="u">Usuario</label>
<input class="campo" id="u" name="usuario" type="text" value="${esc(usuario)}" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" required>
<label for="c">Contraseña</label>
<div class="clave"><input class="campo" id="c" name="clave" type="password" autocomplete="current-password" autocapitalize="characters" spellcheck="false" required>
<button class="chip" id="ver" type="button" aria-controls="c" aria-pressed="false">Mostrar</button></div>
<div class="fila"><input id="m" name="recordar" type="checkbox" value="1" checked><label for="m">Recordarme en este celular</label></div>
<button class="btn" id="entrar" type="submit">Entrar</button>
<p class="pie" id="espera" role="status" hidden style="margin:12px 0 0">Revisando tus datos… puede tardar unos segundos.</p>
</form>
<div class="bajo"><a class="btn sec" id="seguir" href="/portal/" hidden>Seguir en mi portal</a></div>
<p class="pie">Tu usuario se escribe en minúsculas, con un punto en medio: nombre.apellido (por ejemplo, ana.perez). La contraseña tiene 12 letras y números en tres grupos: XXXX-XXXX-XXXX.</p>
<p class="pie">¿No tienes tu contraseña o no la recuerdas? Pídela a tu entrenador.</p>
</main>`, '', "<script>(function(){var b=document.getElementById('ver'),c=document.getElementById('c');"
    + "b.addEventListener('click',function(){var v=c.type==='password';c.type=v?'text':'password';b.textContent=v?'Ocultar':'Mostrar';b.setAttribute('aria-pressed',v)})})()</script>"
    + `<script>${JS_ENTRADA}</script>`);
}

function tarj(href, icono, titulo, texto) {
  return `<li><a class="tarjeta" href="${href}"><span class="ficha">${ICONOS[icono]}</span>`
    + `<span class="cuerpo"><h2>${titulo}</h2><p>${texto}</p></span>${FLECHA}</a></li>`;
}

export function paginaPanel(nombre) {
  const partes = String(nombre || '').trim().split(/\s+/).filter(Boolean);
  const primero = esc(partes[0] || 'profesor');
  const salir = '<form method="post" action="/salir" style="margin:0"><button class="chip" type="submit">Salir</button></form>';
  const cuerpo = `<main class="lienzo" id="contenido">
<h1>Hola, ${primero}</h1>
<p class="sub">Toca lo que necesitas.</p>
<ul class="rejilla">
${tarj('/asistencias/', 'asistencias', 'Asistencias', 'Quién vino, atrasos y notas del día.')}
${tarj('/entrenamientos/', 'entrenamientos', 'Entrenamientos', 'Series y tiempos por carril.')}
${tarj(TESTS, 'tests', 'Tests de agua', 'Toma de tests con cronómetro.')}
${tarj(PORTAL, 'nadadores', 'Nadadores', 'Ficha de cada nadador, comparador y postas.')}
${tarj(RECORDS, 'records', 'Récords del club', 'Mejores marcas históricas del club.')}
</ul>
<form method="post" action="/salir" class="bajo" style="max-width:320px;margin-top:32px"><button class="btn sec" type="submit">Salir</button></form>
<p class="pie">¿Algo no abre? Avisa a Ricardo.</p>
</main>`;
  return pagina('Panel del profesor · Club Náutico', cuerpo, salir);
}

export const PAGINA_SALIR = pagina('Salir · Club Náutico', `<main class="caja"><h1>¿Quieres salir?</h1>
<p class="sub">Tendrás que escribir tu usuario y contraseña otra vez para volver a entrar.</p>
<form method="post" action="/salir" class="bajo"><button class="btn" type="submit">Sí, salir</button><a class="btn sec" href="/">No, volver al Panel</a></form></main>`);

// Al salir (Panel, Portal o /ingreso): borra del aparato lo que guardó el Portal (sesión y usuario recordado) y vuelve a la entrada.
export const PAGINA_SALIDA = '<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>Saliendo · Club Náutico</title>'
  + '<style>body{margin:0;background:#060A12;color:#C3CDE2;font:18px system-ui,sans-serif;display:grid;place-items:center;min-height:100vh}a{color:#7BA6FF}</style></head><body><p role="status">Saliendo… <a href="/">Continuar</a></p>'
  + '<script>(function(){function l(s){try{Object.keys(s).filter(function(k){return k.indexOf("portal.")===0&&k!=="portal.tema"}).forEach(function(k){s.removeItem(k)})}catch(e){}}'
  + 'l(sessionStorage);l(localStorage);location.replace("/")})()</script></body></html>';

// Botón "Panel" que se agrega a las páginas que no lo traen (Tests de agua), sin tocar sus archivos.
export const PANEL_JS = String.raw`(function(){
  if(document.getElementById('club-panel')||document.querySelector('a[href="/"]'))return;
  var a=document.createElement('a');a.id='club-panel';a.href='/';a.setAttribute('aria-label','Volver al Panel del profesor');
  a.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11 12 4l9 7"/><path d="M5.5 10v10h13V10"/></svg><span>Panel</span>';
  var s=a.style;s.cssText='display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 14px;border-radius:999px;background:#2F6BFF;color:#fff;font:600 15px/1 "Instrument Sans",system-ui,sans-serif;text-decoration:none;flex:none;margin-left:8px;box-sizing:border-box';
  var h=document.querySelector('.top-der')||document.querySelector('.barra-in');
  if(h){h.appendChild(a);return}
  s.cssText+=';position:fixed;top:10px;right:10px;z-index:99999';document.body.appendChild(a);
})();
`;
