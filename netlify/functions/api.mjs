// API de Tours Vibras — reservas para agencias de turismo. Netlify Functions + Blobs · Vibras Positivas HM
import crypto from 'node:crypto';
import { abrirStore, leer, json, error, nuevoId, limpiarCel, slugOk, RESERVADOS, txt, num, nuevaClave, claveValida, esMaestra, maestraLista,
  BASE, activa, publico, sinClave, muestra, demo, reservasDemo, cacheCDN, purgar } from '../lib/datos.mjs';
const R = globalThis.REGLAS;
export const config = { path: '/api/*' };

const ESTADOS = ['pendiente', 'confirmada', 'pagada', 'realizada', 'cancelada'];
const PAGOS = ['Efectivo', 'Transferencia', 'Nequi', 'Daviplata', 'Bre-B', 'Tarjeta', 'Dólares'];
const CATS = ['mar', 'ciudad', 'noche', 'naturaleza', 'otros'];
const fechaOk = (f) => /^\d{4}-\d{2}-\d{2}$/.test(f || '') && !isNaN(Date.parse(f));
const horaOk = (h) => /^([01]\d|2[0-3]):[0-5]\d$/.test(h || '');
const fotoOk = (f) => typeof f === 'string' && (/^img\/[a-z0-9]+\.jpg$/.test(f) || /^\/api\/foto\/[a-z0-9-]+\/[a-z0-9]+$/.test(f));
const lista = (v, n = 15, m = 90) => (Array.isArray(v) ? v : []).map((x) => txt(x, m)).filter(Boolean).slice(0, n);
const id = (v) => String(v || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 24);
const cargar = async (s, slug) => (slug === 'demo' ? demo() : slugOk(slug) ? leer(s, `ag/${slug}`) : null);
const llaves = (slug, r) => r.items.map((i, n) => [`dia/${slug}/${i.fecha}/${i.t}~${i.hora.replace(':', '')}~${i.ad + i.ni}~${r.cod}~${n}`, `can/${slug}/${i.fecha}/${r.cod}~${n}`]);

const cabClave = (req) => { try { return decodeURIComponent(req.headers.get('x-clave') || ''); } catch { return ''; } };

async function vendidos(s, slug, fecha) {
  const { blobs } = await s.list({ prefix: `dia/${slug}/${fecha}/` }); const o = {};
  for (const b of blobs) { const [t, h, n] = b.key.split('/').pop().split('~'); const k = `${t}~${h}`; o[k] = (o[k] || 0) + Number(n); }
  return o;
}

function limpiarTour(t) {
  const o = { id: id(t.id) || nuevoId(), cat: CATS.includes(t.cat) ? t.cat : 'otros' };
  for (const [k, m] of [['nombre', 80], ['nombreEn', 80], ['desc', 600], ['descEn', 600], ['duracion', 40], ['salida', 140], ['notaNino', 60]]) o[k] = txt(t[k], m);
  o.precio = num(t.precio, 1e8); o.precioNino = num(t.precioNino, 1e8); o.por = t.por === 'grupo' ? 'grupo' : 'persona';
  o.cupo = num(t.cupo, 999); o.anticipacion = num(t.anticipacion, 240);
  o.dias = (t.dias || []).map(Number).filter((d) => d >= 0 && d <= 6);
  o.horas = [...new Set((t.horas || []).filter(horaOk))].sort().slice(0, 12);
  o.bloqueos = [...new Set((t.bloqueos || []).filter(fechaOk))].filter((f) => f >= R.ahora().fecha).sort().slice(0, 120);
  for (const k of ['incluye', 'incluyeEn', 'noIncluye', 'noIncluyeEn', 'llevar', 'llevarEn']) o[k] = lista(t[k]);
  o.extras = (Array.isArray(t.extras) ? t.extras : []).slice(0, 12).map((e) => ({ nombre: txt(e.nombre, 50), nombreEn: txt(e.nombreEn, 50), precio: num(e.precio, 1e8), por: e.por === 'grupo' ? 'grupo' : 'persona' })).filter((e) => e.nombre);
  o.fotos = (t.fotos || []).filter(fotoOk).slice(0, 8);
  o.video = /^https:\/\/[^\s"'<>]+$/.test(t.video || '') ? t.video.slice(0, 300) : '';
  for (const k of ['destacado', 'oculto', 'soloAdultos']) o[k] = !!t[k];
  return o;
}
function limpiarAgencia(b, a) {
  const r = { ...a };
  for (const [k, m] of [['nombre', 80], ['lema', 120], ['lemaEn', 120], ['ciudad', 60], ['direccion', 140], ['instagram', 60], ['rnt', 30], ['datosPago', 400], ['politica', 800], ['politicaEn', 800], ['aviso', 240]]) if (k in b) r[k] = txt(b[k], m);
  if (!r.nombre) r.nombre = a.nombre;
  if ('whatsapp' in b && limpiarCel(b.whatsapp).length === 10) r.whatsapp = limpiarCel(b.whatsapp);
  if (/^#[0-9a-f]{6}$/i.test(b.color || '')) r.color = b.color;
  if ('logo' in b) r.logo = fotoOk(b.logo) ? b.logo : '';
  if (Array.isArray(b.portadas)) r.portadas = b.portadas.filter(fotoOk).slice(0, 6);
  if ('anticipo' in b) r.anticipo = num(b.anticipo, 100);
  if ('usd' in b) r.usd = num(b.usd, 20000);
  if (Array.isArray(b.pagos)) r.pagos = b.pagos.filter((p) => PAGOS.includes(p));
  if (Array.isArray(b.vendedores)) r.vendedores = b.vendedores.slice(0, 200).map((v) => ({ id: id(v.id) || nuevoId(), nombre: txt(v.nombre, 60), comision: num(v.comision, 100) })).filter((v) => v.nombre);
  if (Array.isArray(b.tours)) r.tours = b.tours.slice(0, 120).map(limpiarTour).filter((t) => t.nombre);
  r.actualizado = new Date().toISOString();
  return r;
}

async function armar(s, a, b) {
  const nombre = txt(b.nombre, 70); if (nombre.length < 3) return { error: 'nombre' };
  const celular = String(b.celular || '').replace(/\D/g, ''); if (celular.length < 10 || celular.length > 15) return { error: 'celular' };
  if (!b.acepta) return { error: 'acepta' };
  const items = [], dias = {};
  for (const it of (Array.isArray(b.items) ? b.items : []).slice(0, 12)) {
    const t = a.tours.find((x) => x.id === it.t && !x.oculto); if (!t || !t.precio) return { error: 'tour' };
    const ad = num(it.ad, 200), ni = t.soloAdultos ? 0 : num(it.ni, 200), hora = it.hora || '';
    if (ad < 1) return { error: 'personas' };
    if (!R.salidas(t, it.fecha).includes(hora)) return { error: 'salida', tour: t.nombre };
    if (it.fecha > R.sumar(R.ahora().fecha, 400)) return { error: 'salida', tour: t.nombre };
    if (!R.cabe(t, ad + ni)) return { error: 'cupo', tour: t.nombre };
    if (t.cupo) {
      dias[it.fecha] ||= a.slug === 'demo' ? {} : await vendidos(s, a.slug, it.fecha);
      const k = `${t.id}~${hora.replace(':', '')}`, ya = dias[it.fecha][k] || 0;
      if (t.por === 'grupo' ? ya > 0 : ya + ad + ni > t.cupo) return { error: 'cupo', tour: t.nombre };
      dias[it.fecha][k] = ya + ad + ni;
    }
    const extras = t.extras.filter((e) => (it.extras || []).includes(e.nombre)).map((e) => e.nombre);
    items.push({ t: t.id, nombre: t.nombre, nombreEn: t.nombreEn, fecha: it.fecha, hora, ad, ni, extras, salida: t.salida, total: R.total(t, ad, ni, extras) });
  }
  if (!items.length) return { error: 'vacia' };
  const total = items.reduce((x, i) => x + i.total, 0);
  const v = (a.vendedores || []).find((x) => x.id === b.vendedor);
  const abc = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
  return { r: {
    cod: R.ahora().fecha.slice(2).replace(/-/g, '') + '-' + Array.from(crypto.randomBytes(8), (x) => abc[x % abc.length]).join(''),
    creada: new Date().toISOString(), estado: 'pendiente', nombre, celular, hotel: txt(b.hotel, 120), nota: txt(b.nota, 300), idioma: b.idioma === 'en' ? 'en' : 'es',
    pago: a.pagos.includes(b.pago) ? b.pago : a.pagos[0] || '', vendedor: v ? v.id : '', comision: v ? v.comision : 0,
    items, total, anticipo: Math.round(total * (a.anticipo || 0) / 100) } };
}

export default async (req) => {
  try {
    const url = new URL(req.url), q = url.searchParams;
    const [ruta, p1, p2] = url.pathname.replace(/^\/(\.netlify\/functions\/)?api\/?/, '').split('/');
    const post = req.method === 'POST', b = post ? (await req.json().catch(() => null)) || {} : {};
    const s = await abrirStore();

    /* ===== Turista ===== */
    if (ruta === 'agencia') {
      const a = await cargar(s, p1); if (!a) return error('no_existe', 404);
      if (!activa(a)) return error('suspendida', 410);
      return json({ agencia: publico(a) }, 200, cacheCDN(['a-' + p1], 300));
    }
    if (ruta === 'manifest') {
      const a = await cargar(s, p1); if (!a) return error('no_existe', 404);
      const iconos = [192, 512].map((n) => ({ src: `/img/icono-${n}.png`, sizes: `${n}x${n}`, type: 'image/png' }));
      if (a.logo) iconos.unshift({ src: a.logo.startsWith('/') ? a.logo : '/' + a.logo, sizes: '512x512', type: 'image/jpeg' });
      return json({ id: `/a/${p1}`, name: a.nombre, short_name: a.nombre.slice(0, 20), start_url: `/a/${p1}`, scope: `/a/${p1}`, display: 'standalone', background_color: '#ffffff', theme_color: a.color, icons: iconos }, 200, cacheCDN(['a-' + p1], 300));
    }
    if (ruta === 'foto') {
      if (!slugOk(p1) || !/^[a-z0-9]+$/.test(p2 || '')) return error('no_existe', 404);
      const f = await s.get(`fotos/${p1}/${p2}`, { type: 'arrayBuffer' }); if (!f) return error('no_existe', 404);
      return new Response(f, { headers: { 'content-type': 'image/jpeg', 'x-content-type-options': 'nosniff', 'cache-control': 'public, max-age=31536000, immutable', 'netlify-cdn-cache-control': 'public, durable, s-maxage=31536000, immutable' } });
    }
    if (ruta === 'cupos') {
      if (!slugOk(p1) || !fechaOk(q.get('fecha'))) return error('datos');
      return json({ vendidos: p1 === 'demo' ? { 'rosario~0800': 8 } : await vendidos(s, p1, q.get('fecha')) });
    }
    if (ruta === 'reserva' && !post) {
      if (!slugOk(p1) || !/^\d{6}-[A-Z0-9]{8}$/.test(p2 || '')) return error('no_existe', 404);
      const r = await leer(s, `res/${p1}/${p2}`); if (!r) return error('no_existe', 404);
      const { celular, vendedor, comision, nota, ...pub } = r; return json({ reserva: pub });
    }
    if (ruta === 'reserva' && post) {
      if (b.web) return error('no'); // trampa para robots
      const a = await cargar(s, p1); if (!activa(a)) return error('no_existe', 404);
      const { r, error: e, tour } = await armar(s, a, b); if (e) return json({ error: e, tour }, 400);
      if (p1 === 'demo') return json({ reserva: { ...r, demo: true } });
      const ip = crypto.createHash('sha256').update(req.headers.get('x-nf-client-connection-ip') || 'x').digest('hex').slice(0, 16);
      const ik = `ip/${R.ahora().fecha}/${ip}`, v = (await leer(s, ik)) || 0; if (v >= 40) return error('muchas', 429);
      await s.setJSON(ik, v + 1);
      await s.setJSON(`res/${p1}/${r.cod}`, r);
      await Promise.all(llaves(p1, r).map(([d]) => s.set(d, '1')));
      const { vendedor, comision, ...pub } = r; return json({ reserva: pub });
    }

    /* ===== Entrar ===== */
    if (ruta === 'entrar' && post) {
      const slug = String(b.slug || '').toLowerCase().trim(), clave = String(b.clave || '');
      if (slug === 'superadmin') return !maestraLista() ? error('sin_maestra', 503) : esMaestra(clave) ? json({ super: true }) : error('clave', 401);
      if (slug === 'demo') return json({ ok: true });
      const a = await cargar(s, slug); if (!a) return error('clave', 401);
      if (a.bloqueoHasta > Date.now()) return error('bloqueado', 429);
      if (claveValida(a, clave)) { if (a.intentos) await s.setJSON(`ag/${slug}`, { ...a, intentos: 0, bloqueoHasta: 0 }); return json({ ok: true }); }
      const n = (a.intentos || 0) + 1;
      await s.setJSON(`ag/${slug}`, { ...a, intentos: n >= 8 ? 0 : n, bloqueoHasta: n >= 8 ? Date.now() + 9e5 : 0 });
      return error('clave', 401);
    }

    /* ===== Vibras Positivas HM ===== */
    if (ruta === 'super') {
      if (!esMaestra(cabClave(req))) return error('sesion', 401);
      if (!post) {
        const { blobs } = await s.list({ prefix: 'ag/' });
        const as = (await Promise.all(blobs.map((x) => leer(s, x.key)))).filter(Boolean);
        return json({ agencias: as.map((a) => ({ slug: a.slug, nombre: a.nombre, whatsapp: a.whatsapp, vence: a.vence, suspendido: a.suspendido, activa: activa(a), tours: a.tours.filter((t) => !t.oculto).length, creado: a.creado })) });
      }
      const slug = String(b.slug || '').toLowerCase(); if (!slugOk(slug) || RESERVADOS.has(slug)) return error('slug');
      const a = await leer(s, `ag/${slug}`);
      if (p1 === 'crear') {
        if (a) return error('ocupado', 409);
        if (txt(b.nombre).length < 2) return error('nombre');
        if (limpiarCel(b.whatsapp).length !== 10) return error('celular');
        if (String(b.clave || '').length < 6) return error('clave_corta');
        const tours = b.muestra ? muestra().map((t) => ({ ...t, precio: 0, precioNino: 0, extras: [], oculto: true })) : [];
        await s.setJSON(`ag/${slug}`, { ...BASE, slug, nombre: txt(b.nombre, 80), whatsapp: limpiarCel(b.whatsapp), vence: fechaOk(b.vence) ? b.vence : '', tours, ...nuevaClave(b.clave), creado: new Date().toISOString() });
        return json({ ok: true });
      }
      if (!a) return error('no_existe', 404);
      if (p1 === 'cambiar') {
        if ('suspendido' in b) a.suspendido = !!b.suspendido;
        if ('vence' in b) a.vence = fechaOk(b.vence) ? b.vence : '';
        if (b.clave) { if (String(b.clave).length < 6) return error('clave_corta'); Object.assign(a, nuevaClave(b.clave)); }
        await s.setJSON(`ag/${slug}`, a); await purgar(['a-' + slug]); return json({ ok: true });
      }
      return error('ruta', 404);
    }

    /* ===== Panel de la agencia ===== */
    if (ruta === 'admin') {
      const slug = String(req.headers.get('x-slug') || ''), esDemo = slug === 'demo';
      const a = await cargar(s, slug);
      if (!a || (!esDemo && (a.bloqueoHasta > Date.now() || !claveValida(a, cabClave(req))))) return error('sesion', 401);
      if (esDemo && post) return error('demo', 403);
      if (p1 === 'agencia' && !post) return json({ agencia: sinClave(a), activa: activa(a) });
      if (p1 === 'agencia') {
        if (b.actualizado !== undefined && a.actualizado && b.actualizado !== a.actualizado) return error('cambio', 409);
        const n = limpiarAgencia(b, a); await s.setJSON(`ag/${slug}`, n);
        await purgar(['a-' + slug]); return json({ agencia: sinClave(n) });
      }
      if (p1 === 'foto' && post) {
        const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(b.data || ''); if (!m) return error('foto');
        const f = Buffer.from(m[1], 'base64'); if (f.length > 900e3 || f[0] !== 0xff || f[1] !== 0xd8) return error('foto');
        const n = nuevoId(); await s.set(`fotos/${slug}/${n}`, f); return json({ foto: `/api/foto/${slug}/${n}` });
      }
      if (p1 === 'reservas') { // por fecha del tour
        const desde = fechaOk(q.get('desde')) ? q.get('desde') : R.ahora().fecha, hasta = fechaOk(q.get('hasta')) ? q.get('hasta') : R.sumar(desde, 60);
        let rs;
        if (esDemo) rs = reservasDemo();
        else {
          const ks = (await Promise.all(['dia', 'can'].map((x) => s.list({ prefix: `${x}/${slug}/` })))).flatMap((x) => x.blobs.map((y) => y.key.split('/')));
          const cods = new Set(ks.filter((k) => k[2] >= desde && k[2] <= hasta).map((k) => { const z = k[3].split('~'); return k[0] === 'dia' ? z[3] : z[0]; }));
          rs = (await Promise.all([...cods].map((c) => leer(s, `res/${slug}/${c}`)))).filter(Boolean);
        }
        return json({ reservas: rs.filter((r) => r.items.some((i) => i.fecha >= desde && i.fecha <= hasta)), desde, hasta });
      }
      if (p1 === 'estado' && post) {
        if (!ESTADOS.includes(b.estado) || !/^\d{6}-[A-Z0-9]{8}$/.test(b.cod || '')) return error('datos');
        const k = `res/${slug}/${b.cod}`, r = await leer(s, k); if (!r) return error('no_existe', 404);
        const antes = r.estado;
        if (antes === 'cancelada' && b.estado !== 'cancelada') for (const i of r.items) { // al reactivar, revisa que aún quepan
          const t = a.tours.find((x) => x.id === i.t); if (!t || !t.cupo) continue;
          const ya = (await vendidos(s, slug, i.fecha))[`${i.t}~${i.hora.replace(':', '')}`] || 0;
          if (t.por === 'grupo' ? ya : ya + i.ad + i.ni > t.cupo) return error('cupo', 409);
        }
        r.estado = b.estado; r.cambio = new Date().toISOString(); await s.setJSON(k, r);
        if ((antes === 'cancelada') !== (b.estado === 'cancelada')) for (const [d, c] of llaves(slug, r)) { const [pon, quita] = b.estado === 'cancelada' ? [c, d] : [d, c]; await s.set(pon, '1'); await s.delete(quita); }
        return json({ reserva: r });
      }
      if (p1 === 'clave' && post) {
        if (String(b.nueva || '').length < 6) return error('clave_corta');
        await s.setJSON(`ag/${slug}`, { ...a, ...nuevaClave(b.nueva) }); return json({ ok: true });
      }
    }
    return error('ruta', 404);
  } catch (e) { console.error(e); return error('servidor', 500); }
};
