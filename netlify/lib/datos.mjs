// Datos compartidos de Tours Vibras (Vibras Positivas HM)
// Netlify Blobs: ag/{slug}, fotos/{slug}/{id}, res/{slug}/{codigo}, dia/{slug}/{fecha}/{tour~hora~personas~codigo~n}, can/{slug}/{fecha}/{codigo}
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import '../../reglas.js';
const REGLAS = globalThis.REGLAS;

/* ---------- Almacenamiento (se abre en cada petición) ---------- */
export async function abrirStore() {
  if (process.env.LOCAL_BLOBS) return storeLocal(process.env.LOCAL_BLOBS);
  const { getStore } = await import('@netlify/blobs');
  return getStore({ name: 'tours-vibras', consistency: 'strong' });
}
function storeLocal(dir) {
  const f = (k) => path.join(dir, encodeURIComponent(k));
  return {
    async get(k, o = {}) {
      try {
        const b = await fs.readFile(f(k));
        if (o.type === 'json') return JSON.parse(b.toString('utf8'));
        if (o.type === 'arrayBuffer') return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
        return b.toString('utf8');
      } catch { return null; }
    },
    async set(k, v) { await fs.mkdir(dir, { recursive: true }); await fs.writeFile(f(k), Buffer.from(v)); },
    async setJSON(k, v) { await fs.mkdir(dir, { recursive: true }); await fs.writeFile(f(k), JSON.stringify(v)); },
    async delete(k) { try { await fs.unlink(f(k)); } catch {} },
    async list({ prefix = '' } = {}) {
      await fs.mkdir(dir, { recursive: true });
      const blobs = (await fs.readdir(dir)).map((n) => decodeURIComponent(n)).filter((k) => k.startsWith(prefix)).map((key) => ({ key }));
      return { blobs };
    },
  };
}
export const leer = (s, k) => s.get(k, { type: 'json' });

/* ---------- Utilidades ---------- */
export const json = (data, status = 200, extra = {}) => new Response(JSON.stringify(data), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra },
});
export const error = (msg, status = 400) => json({ error: msg }, status);
export const nuevoId = () => Date.now().toString(36) + crypto.randomBytes(3).toString('hex');
export const limpiarCel = (c) => String(c || '').replace(/\D/g, '').slice(-10);
export const slugOk = (s) => /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/.test(s || '');
export const RESERVADOS = new Set(['admin', 'api', 'img', 'superadmin', 'tours', 'toursvibras', 'tours-vibras', 'demo', 'vibras', 'www']);
export const txt = (v, max = 200) => String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);
export const num = (v, max = 1e9) => Math.max(0, Math.min(max, Math.round(Number(v) || 0)));

/* ---------- Claves (scrypt) ---------- */
export function hashClave(clave, sal) { return crypto.scryptSync(String(clave), sal, 32).toString('hex'); }
export function nuevaClave(clave) { const sal = crypto.randomBytes(12).toString('hex'); return { claveSal: sal, claveHash: hashClave(clave, sal) }; }
const igual = (a, b) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && crypto.timingSafeEqual(x, y); };
// Clave maestra de Vibras Positivas HM: variable de entorno CLAVE_MAESTRA en Netlify
export const maestraLista = () => (process.env.CLAVE_MAESTRA || '').trim().length >= 6;
export function esMaestra(clave) {
  const m = (process.env.CLAVE_MAESTRA || '').trim(); clave = String(clave || '').trim(); // los teclados de celular agregan espacios
  if (!maestraLista() || !clave) return false;
  return igual(hashClave(clave, 'maestra'), hashClave(m, 'maestra'));
}
export function claveValida(r, clave) {
  if (!r || !clave) return false;
  if (esMaestra(clave)) return true;
  return !!r.claveHash && igual(hashClave(clave, r.claveSal), r.claveHash);
}

/* ---------- Caché del CDN de Netlify (ahorro de créditos) ---------- */
export const cacheCDN = (tags, segundos = 60) => ({
  'cache-control': 'public, max-age=0, must-revalidate',
  'netlify-cdn-cache-control': `public, durable, s-maxage=${segundos}, stale-while-revalidate=86400`,
  'netlify-cache-tag': tags.join(','),
});
export async function purgar(tags) {
  if (process.env.LOCAL_BLOBS) return;
  try { const { purgeCache } = await import('@netlify/functions'); await purgeCache({ tags }); } catch (e) { console.log('purga', e.message); }
}


/* ---------- Agencia ---------- */
export const BASE = {
  nombre: '', lema: '', lemaEn: '', ciudad: 'Cartagena', direccion: '', whatsapp: '', instagram: '', rnt: '',
  color: '#00707c', logo: '', portadas: ['img/playa.jpg', 'img/reloj.jpg', 'img/rosario.jpg', 'img/atardecer.jpg'],
  anticipo: 0, pagos: ['Efectivo', 'Transferencia', 'Nequi'], datosPago: '', politica: '', politicaEn: '', usd: 0, aviso: '',
  tours: [], vendedores: [], vence: '', suspendido: false,
};
export const activa = (a) => a && !a.suspendido && !(a.vence && a.vence < REGLAS.ahora().fecha);
export function publico(a) {
  const { claveHash, claveSal, intentos, bloqueoHasta, vendedores, vence, suspendido, creado, actualizado, ...p } = a;
  return { ...p, tours: (a.tours || []).filter((t) => !t.oculto) };
}
export const sinClave = ({ claveHash, claveSal, intentos, bloqueoHasta, ...a }) => a;

/* ---------- Tours de muestra (los precios son de ejemplo) ---------- */
const TODOS = [0, 1, 2, 3, 4, 5, 6];
const T = (id, cat, nombre, nombreEn, desc, descEn, fotos, precio, precioNino, mas) => ({
  id, cat, nombre, nombreEn, desc, descEn, fotos: fotos.map((f) => `img/${f}.jpg`), precio, precioNino, por: 'persona', notaNino: '3 a 10 años',
  dias: TODOS, horas: [], bloqueos: [], cupo: 0, anticipacion: 2, duracion: '', salida: '', incluye: [], incluyeEn: [], noIncluye: [], noIncluyeEn: [],
  llevar: [], llevarEn: [], extras: [], video: '', destacado: false, oculto: false, ...mas,
});
export const muestra = () => [
  T('rosario', 'mar', 'Islas del Rosario', 'Rosario Islands', 'Un día entre islas de coral, con parada para nadar y almuerzo frente al mar.', 'A day among coral islands, with a swim stop and lunch by the sea.', ['peces', 'rosario', 'rosario2'], 190000, 150000, {
    destacado: true, horas: ['08:00'], cupo: 25, anticipacion: 10, duracion: '8 horas', salida: 'Muelle de la Bodeguita',
    incluye: ['Lancha ida y regreso', 'Almuerzo típico', 'Guía'], incluyeEn: ['Round-trip boat', 'Traditional lunch', 'Guide'],
    noIncluye: ['Tasa de uso del muelle', 'Bebidas'], noIncluyeEn: ['Pier fee', 'Drinks'],
    llevar: ['Toalla', 'Bloqueador amigable con el coral', 'Documento'], llevarEn: ['Towel', 'Reef-safe sunscreen', 'ID'],
    extras: [{ nombre: 'Careteo', nombreEn: 'Snorkelling', precio: 40000, por: 'persona' }] }),
  T('playablanca', 'mar', 'Playa Blanca, Barú', 'Playa Blanca, Barú', 'Arena blanca y agua tibia para quedarse todo el día.', 'White sand and warm water to enjoy all day.', ['playa', 'playa2'], 95000, 80000, {
    horas: ['08:30'], cupo: 40, anticipacion: 8, duracion: '8 horas', salida: 'Recogida en hoteles de Bocagrande y Centro',
    incluye: ['Transporte', 'Almuerzo', 'Coordinador'], incluyeEn: ['Transport', 'Lunch', 'Coordinator'],
    noIncluye: ['Carpas y sillas'], noIncluyeEn: ['Tents and chairs'], llevar: ['Toalla', 'Bloqueador', 'Efectivo'], llevarEn: ['Towel', 'Sunscreen', 'Cash'] }),
  T('city', 'ciudad', 'City tour en chiva', 'City tour by chiva bus', 'San Felipe, los Zapatos Viejos y el centro histórico en chiva típica.', 'San Felipe fortress, the Old Shoes and the historic centre on a traditional chiva bus.', ['sanfelipe', 'reloj', 'calle'], 70000, 60000, {
    destacado: true, horas: ['09:00', '14:00'], cupo: 35, duracion: '4 horas', salida: 'Recogida en hoteles de Bocagrande',
    incluye: ['Chiva', 'Guía', 'Entrada al castillo'], incluyeEn: ['Chiva bus', 'Guide', 'Fortress ticket'], llevar: ['Gorra', 'Agua', 'Zapatos cómodos'], llevarEn: ['Cap', 'Water', 'Comfortable shoes'] }),
  T('rumbera', 'noche', 'Chiva rumbera', 'Party chiva', 'Música, animador y paradas para fotos por la Cartagena de noche.', 'Music, a host and photo stops around Cartagena by night.', ['chiva', 'reloj'], 45000, 0, {
    horas: ['20:00'], cupo: 40, duracion: '2 horas', salida: 'Bocagrande, El Laguito y Torre del Reloj', notaNino: 'Solo mayores de 18 años', soloAdultos: true,
    incluye: ['Recorrido en chiva', 'Animador', 'Paradas para fotos'], incluyeEn: ['Chiva ride', 'Host', 'Photo stops'] }),
  T('totumo', 'naturaleza', 'Volcán del Totumo', 'Totumo mud volcano', 'El baño de lodo más famoso del Caribe, a una hora de la ciudad.', 'The most famous mud bath in the Caribbean, one hour from the city.', ['totumo2', 'totumo'], 110000, 95000, {
    horas: ['08:00', '13:00'], cupo: 20, duracion: '4 horas', salida: 'Recogida en hoteles',
    incluye: ['Transporte climatizado', 'Entrada al volcán', 'Guía'], incluyeEn: ['Air-conditioned transport', 'Volcano ticket', 'Guide'],
    llevar: ['Vestido de baño oscuro', 'Toalla', 'Muda seca'], llevarEn: ['Dark swimsuit', 'Towel', 'Dry clothes'] }),
  T('bahia', 'mar', 'Atardecer en la bahía', 'Sunset on the bay', 'La ciudad se enciende mientras navegas frente a Bocagrande.', 'The city lights up while you sail past Bocagrande.', ['atardecer', 'bahia'], 85000, 65000, {
    horas: ['17:00'], cupo: 30, duracion: '2 horas', salida: 'Muelle de la Bodeguita', incluye: ['Paseo en barco', 'Una bebida'], incluyeEn: ['Boat ride', 'One drink'] }),
  T('getsemani', 'ciudad', 'Getsemaní a pie', 'Getsemaní walking tour', 'Murales, plazas e historias del barrio donde empezó la independencia.', 'Murals, squares and stories of the neighbourhood where independence began.', ['getsemani', 'palenqueras', 'calle'], 40000, 25000, {
    horas: ['10:00', '16:30'], cupo: 15, duracion: '2 horas', salida: 'Plaza de la Trinidad', incluye: ['Guía local'], incluyeEn: ['Local guide'] }),
  T('lancha', 'mar', 'Lancha privada', 'Private boat', 'La lancha es para tu grupo: tú eliges las paradas.', 'The boat is just for your group: you choose the stops.', ['playa2', 'peces'], 1400000, 0, {
    por: 'grupo', horas: ['08:00'], cupo: 12, anticipacion: 24, duracion: '8 horas', salida: 'Muelle por confirmar', incluye: ['Lancha con capitán', 'Combustible', 'Chalecos'], incluyeEn: ['Boat with captain', 'Fuel', 'Life jackets'] }),
];
export const demo = () => ({
  ...BASE, slug: 'demo', nombre: 'Mar y Muralla Tours', lema: 'Cartagena se vive saliendo a conocerla', lemaEn: 'Cartagena is best lived out there', whatsapp: '3117700431', rnt: 'Aquí va su número',
  anticipo: 30, usd: 0, datosPago: 'Aquí salen los datos de pago de su agencia.', aviso: 'Agencia de demostración: los tours, precios y reservas son de ejemplo.',
  politica: 'Cambios sin costo hasta 24 horas antes de la salida.', politicaEn: 'Free changes up to 24 hours before departure.', tours: muestra(),
  vendedores: [{ id: 'recepcion', nombre: 'Recepción Hotel Ejemplo', comision: 10 }, { id: 'maria', nombre: 'María (Bocagrande)', comision: 15 }],
});
export function reservasDemo() {
  const h = REGLAS.ahora().fecha, tt = muestra();
  const P = (n, nombre, celular, hotel, estado, vend, its) => {
    const items = its.map(([id, d, hora, ad, ni, extras = []]) => { const t = tt.find((x) => x.id === id); return { t: id, nombre: t.nombre, fecha: REGLAS.sumar(h, d), hora, ad, ni, extras, salida: t.salida, total: REGLAS.total(t, ad, ni, extras) }; });
    const total = items.reduce((s, i) => s + i.total, 0);
    return { cod: 'DEMO-' + n, creada: new Date().toISOString(), nombre, celular, hotel, estado, vendedor: vend, pago: 'Transferencia', nota: '', items, total, anticipo: Math.round(total * .3), idioma: 'es' };
  };
  return [
    P(1, 'Cliente Ejemplo Uno', '573000000001', 'Hotel en Bocagrande', 'pendiente', 'recepcion', [['rosario', 1, '08:00', 2, 1, ['Careteo']]]),
    P(2, 'Cliente Ejemplo Dos', '13050000002', 'Apartamento en El Laguito', 'confirmada', '', [['city', 1, '09:00', 4, 0], ['rumbera', 1, '20:00', 4, 0]]),
    P(3, 'Cliente Ejemplo Tres', '573000000003', 'Hostal en Getsemaní', 'pagada', 'maria', [['totumo', 2, '08:00', 2, 2]]),
    P(4, 'Cliente Ejemplo Cuatro', '573000000004', 'Hotel en el Centro', 'confirmada', 'maria', [['rosario', 1, '08:00', 5, 0]]),
  ];
}
