// Página de cada agencia: /a/{slug}, con su propia vista previa al compartir el enlace.
import { abrirStore, leer, slugOk, publico, activa, cacheCDN, demo } from '../lib/datos.mjs';
export const config = { path: '/a/*' };
let plantilla = null;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export default async (req) => {
  const u = new URL(req.url), slug = (u.pathname.split('/')[2] || '').toLowerCase();
  if (!plantilla || process.env.LOCAL_BLOBS) plantilla = await (await fetch(u.origin + '/agencia.html')).text();
  const a = slug === 'demo' ? demo() : slugOk(slug) ? await leer(await abrirStore(), `ag/${slug}`) : null;
  const ok = activa(a), abs = (f) => `${u.origin}/${f.replace(/^\//, '')}`;
  const titulo = ok ? `${a.nombre} | Tours en ${a.ciudad}` : 'Agencia no disponible | Tours Vibras';
  const desc = ok ? a.lema || `Elige tu tour en ${a.ciudad}, mira el precio para tu grupo y reserva por WhatsApp.` : '';
  const propia = ok && [...a.portadas, ...a.tours.filter((t) => !t.oculto).flatMap((t) => t.fotos)].find((f) => f.startsWith('/api/'));
  const img = abs(propia || 'img/og.jpg');
  const og = `<title>${esc(titulo)}</title><meta name="description" content="${esc(desc)}"><meta property="og:type" content="website"><meta property="og:title" content="${esc(titulo)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:image" content="${esc(img)}"><meta property="og:url" content="${esc(u.origin + '/a/' + slug)}"><meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="${esc(ok ? a.color : '#00707c')}">${ok ? `<link rel="manifest" href="/api/manifest/${slug}">` : ''}`;
  const datos = `<script>window.AGENCIA=${JSON.stringify(ok ? publico(a) : null).replace(/</g, '\\u003c')}</script>`;
  return new Response(plantilla.replace('<!--OG-->', () => og).replace('<!--DATOS-->', () => datos), { status: ok ? 200 : 404, headers: { 'content-type': 'text/html; charset=utf-8', ...cacheCDN(['a-' + slug], 300) } });
};
