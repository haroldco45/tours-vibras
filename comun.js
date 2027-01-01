// Utilidades compartidas — Tours Vibras (Vibras Positivas HM)
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const mem = { get(k, d) { try { return JSON.parse(localStorage.getItem('tv_' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('tv_' + k, JSON.stringify(v)); } catch {} } };
const R = globalThis.REGLAS;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const plata = (n) => '$' + Number(n || 0).toLocaleString('es-CO');
const ruta = (f) => (f.startsWith('/') ? f : '/' + f);
const hora = (h) => { if (!h) return ''; const [a, m] = h.split(':').map(Number); return `${(a + 11) % 12 + 1}:${String(m).padStart(2, '0')} ${document.documentElement.lang === 'en' ? (a < 12 ? 'AM' : 'PM') : a < 12 ? 'a. m.' : 'p. m.'}`; };
const fecha = (f, l = 'es') => new Intl.DateTimeFormat(l === 'en' ? 'en-US' : 'es-CO', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(f + 'T12:00:00Z'));
let _t; function aviso(m) { let t = $('#toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); } (($('dialog[open]')) || document.body).append(t); t.textContent = m; void t.offsetWidth; t.classList.add('on'); clearTimeout(_t); _t = setTimeout(() => t.classList.remove('on'), 4000); }
async function api(r, body, auth) {
  let x; try { x = await fetch('/api/' + r, { method: body ? 'POST' : 'GET', cache: 'no-store', headers: { 'content-type': 'application/json', ...(auth ? { 'x-slug': auth.slug, 'x-clave': encodeURIComponent(auth.clave) } : {}) }, body: body ? JSON.stringify(body) : undefined }); }
  catch { throw Object.assign(new Error('red'), { d: {} }); }
  const d = await x.json().catch(() => ({ error: 'servidor' })); if (!x.ok) throw Object.assign(new Error(d.error || 'servidor'), { d }); return d;
}
function hoja(id, html) { const d = $('#' + id); if (html !== undefined) d.innerHTML = `<div class="cerrar"><button type="button" data-cerrar>${document.documentElement.lang === 'en' ? 'Close' : 'Cerrar'}</button></div>` + html; if (!d.open) d.showModal(); if (html !== undefined) d.scrollTop = 0; return d; }
document.addEventListener('click', (e) => { if (e.target.closest('[data-cerrar]') || e.target.tagName === 'DIALOG') e.target.closest('dialog').close(); });
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
