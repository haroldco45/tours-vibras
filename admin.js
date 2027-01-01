// Panel de la agencia y de Vibras Positivas HM. Tours Vibras.
let S = null, A = null, tab = 'reservas', RS = [], rango = 'prox', ED = null, sucio = false, ult = '';
const DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'], CAT = { mar: 'Mar e islas', ciudad: 'Ciudad', noche: 'Noche', naturaleza: 'Naturaleza', otros: 'Otros planes' };
const EST = { pendiente: 'Por confirmar', confirmada: 'Confirmada', pagada: 'Pagada', realizada: 'Realizada', cancelada: 'Cancelada' };
const ERR = { sin_maestra: 'El servidor no tiene la clave maestra, o tiene menos de 6 caracteres. Revisa CLAVE_MAESTRA en Netlify.', cupo: 'Ya no quedan cupos en esa salida para reactivar la reserva.', red: 'Sin conexión. Inténtalo de nuevo.', clave: 'La agencia o la clave no coinciden.', bloqueado: 'Muchos intentos. Espera 15 minutos.', sesion: 'Vuelve a entrar con tu clave.', demo: 'Este es el panel de demostración: aquí no se guardan cambios.', cambio: 'Alguien guardó cambios desde otro celular. Cierra y vuelve a abrir el panel antes de guardar.', slug: 'El enlace solo lleva minúsculas, números y guiones, mínimo 3.', ocupado: 'Ese enlace ya lo tiene otra agencia.', nombre: 'Escribe el nombre.', celular: 'El WhatsApp debe tener 10 dígitos.', clave_corta: 'La clave debe tener mínimo 6 caracteres.', foto: 'Esa foto no sirvió. Prueba con otra.' };
const err = (e) => { aviso(ERR[e.message] || 'Algo falló. Inténtalo de nuevo.'); if (e.message === 'sesion') salir(); };
const P = (r, b) => api(r, b, S), base = () => `${location.origin}/a/${A.slug}`, hoy = () => R.ahora().fecha;
const lineas = (v) => String(v || '').split('\n').map((x) => x.trim()).filter(Boolean);
const copiar = async (t) => { try { await navigator.clipboard.writeText(t); aviso('Enlace copiado.'); } catch { aviso(t); } };
const qr = (t) => { const q = qrcode(0, 'M'); q.addData(t); q.make(); return q.createSvgTag({ cellSize: 5, margin: 0, scalable: true }); };

function login() {
  $('#app').innerHTML = `<div class="login"><div class="w"><h1>Panel de la agencia</h1><p class="gris" style="margin:.5rem 0 1.4rem">Reservas, tours, cupos y vendedores.</p><form id="flog"><label class="c">Enlace de tu agencia <small>Lo que va después de /a/</small><input name="slug" autocapitalize="none" autocomplete="username" required></label><label class="c">Clave<input name="clave" type="password" autocomplete="current-password" required></label><label class="check" style="margin-top:-.6rem"><input type="checkbox" id="verclave">Mostrar la clave</label><button class="btn ancho">Entrar</button></form><p style="margin-top:1rem"><button class="btn linea ancho" id="vdemo">Ver el panel de demostración</button></p></div></div>`;
}
function salir() { S = null; A = null; try { sessionStorage.removeItem('tv_s'); localStorage.removeItem('tv_sesion'); } catch {} login(); }
async function entrar(slug, clave) {
  slug = slug.trim().toLowerCase(); const r = await api('entrar', { slug, clave }); S = { slug, clave };
  if (slug !== 'demo') mem.set('sesion', S); if (r.super) return supers(); await abrir();
}
async function abrir() { const d = await P('admin/agencia'); A = d.agencia; A._activa = d.activa; await traer(); marco(); }
async function traer() { const [a, b] = rango === 'prox' ? [hoy(), R.sumar(hoy(), 90)] : [R.sumar(hoy(), -31), R.sumar(hoy(), -1)]; RS = (await P(`admin/reservas?desde=${a}&hasta=${b}`)).reservas; ult = R.ahora().hora; }

function marco() {
  document.documentElement.style.setProperty('--c', A.color);
  $('#app').innerHTML = `<div class="top"><div class="w"><b>${esc(A.nombre)}</b><span class="fila"><button id="verapp">Ver mi app</button><button id="salir">Salir</button></span></div></div><nav class="tabs"><div class="w">${[['reservas', 'Reservas'], ['tours', 'Tours'], ['vendedores', 'Vendedores'], ['informe', 'Informe'], ['agencia', 'Mi agencia']].map(([k, n]) => `<button data-tab="${k}" class="${k === tab ? 'on' : ''}">${n}</button>`).join('')}</div></nav><main class="w" id="m"></main>`;
  vista();
}
const V = {
  reservas() {
    const nuevas = RS.filter((r) => r.estado === 'pendiente').length, g = {};
    const [a, b] = rango === 'prox' ? [hoy(), '9999'] : ['0', R.sumar(hoy(), -1)];
    for (const r of RS) for (const i of r.items) if (i.fecha >= a && i.fecha <= b) (g[`${i.fecha}|${i.hora}|${i.t}`] ||= []).push({ r, i });
    const ks = Object.keys(g).sort(); if (rango !== 'prox') ks.reverse(); let f0 = '';
    return `<div class="fila entre"><h1>Salidas</h1><button class="btn linea peq" id="refr">Actualizar</button></div><p class="gris chico">Última revisión: ${hora(ult)}, hora de Colombia</p>
    ${nuevas && rango === 'prox' ? `<p class="aviso" style="margin-top:.8rem"><b>${nuevas} ${nuevas > 1 ? 'reservas' : 'reserva'} por confirmar.</b></p>` : ''}
    <p class="fila" style="margin-top:.8rem"><button class="btn peq ${rango === 'prox' ? '' : 'linea'}" data-rango="prox">Próximas</button><button class="btn peq ${rango === 'prox' ? 'linea' : ''}" data-rango="pas">Últimos 31 días</button></p>
    ${ks.map((k) => { const [f, h, t] = k.split('|'), x = g[k], tt = A.tours.find((z) => z.id === t), viv = x.filter((z) => z.r.estado !== 'cancelada'), n = viv.reduce((s, z) => s + z.i.ad + z.i.ni, 0), cab = f !== f0 ? `<h2>${f === hoy() ? 'Hoy, ' : f === R.sumar(hoy(), 1) ? 'Mañana, ' : ''}${fecha(f)}</h2>` : ''; f0 = f;
      return `${cab}<section class="sal"><div class="fila entre"><h3>${hora(h) ? hora(h) + ', ' : ''}${esc(x[0].i.nombre)}</h3><button class="btn linea peq" data-plan="${esc(k)}">Planilla</button></div><p>${n} pasajero${n === 1 ? '' : 's'}${tt && tt.cupo ? ` de ${tt.cupo}` : ''}</p>${tt && tt.cupo ? `<div class="lleno"><i style="width:${Math.min(100, n / tt.cupo * 100)}%"></i></div>` : ''}
      ${x.map(({ r, i }) => `<div class="res e-${r.estado}"><b>${esc(r.nombre)}</b><b>${plata(i.total)}</b><span class="gris">${i.ad} adulto${i.ad > 1 ? 's' : ''}${i.ni ? `, ${i.ni} niño${i.ni > 1 ? 's' : ''}` : ''}${i.extras.length ? ' + ' + i.extras.map(esc).join(', ') : ''}<br>${esc(r.hotel || 'Sin lugar de recogida')}<br>${r.cod}${r.vendedor ? `, por ${esc((A.vendedores.find((v) => v.id === r.vendedor) || { nombre: r.vendedor }).nombre)}` : ''}${r.nota ? `<br>Nota: ${esc(r.nota)}` : ''}</span><span class="gris chico">${esc(r.pago)}</span><div class="fila"><select data-est="${r.cod}" aria-label="Estado de ${esc(r.nombre)}">${Object.entries(EST).map(([e, nn]) => `<option value="${e}" ${e === r.estado ? 'selected' : ''}>${nn}</option>`).join('')}</select><button class="btn peq" data-wa="${r.cod}">WhatsApp</button></div></div>`).join('')}</section>`; }).join('') || `<p style="margin-top:1.5rem">${rango === 'prox' ? 'Aún no hay reservas. Comparte tu enlace en Instagram y WhatsApp para recibir la primera.' : 'No hubo salidas en los últimos 31 días.'}</p><p style="margin-top:1rem"><button class="btn" data-copiar="${esc(base())}">Copiar mi enlace</button></p>`}`;
  },
  tours: () => `<div class="fila entre"><h1>Tours</h1><button class="btn peq" id="nuevo">Agregar tour</button></div>${A.tours.map((t, n) => `<div class="tt ${t.oculto ? 'oc' : ''}"><img src="${esc(ruta(t.fotos[0] || 'img/reloj.jpg'))}" alt=""><div><b>${esc(t.nombre)}</b><br><span class="gris chico">${t.precio ? plata(t.precio) + (t.por === 'grupo' ? ' por grupo' : '') : 'Sin precio'}${t.oculto ? ', oculto' : ''}</span><div class="fila" style="margin-top:.3rem"><button class="btn linea peq" data-ed="${n}">Editar</button><button class="btn linea peq" data-copiar="${esc(base() + '?t=' + t.id)}">Copiar enlace</button>${n ? `<button class="btn linea peq" data-sub="${n}">Subir</button>` : ''}</div></div></div>`).join('') || '<p style="margin-top:1rem">Agrega tu primer tour con foto, precio y horario.</p>'}`,
  vendedores: () => `<div class="fila entre"><h1>Vendedores</h1><button class="btn peq" id="nvend">Agregar vendedor</button></div><p class="gris" style="margin:.4rem 0 1rem">Cada hotel, recepción o vendedor tiene su enlace y su QR. Lo que reserven por ahí queda a su nombre.</p>${A.vendedores.map((v, n) => `<div class="it" style="padding:.9rem 0;border-bottom:1.5px solid var(--linea)"><b>${esc(v.nombre)}</b><br><span class="gris">Comisión ${v.comision}%</span><div class="fila" style="margin-top:.4rem"><button class="btn linea peq" data-vqr="${n}">Ver QR</button><button class="btn linea peq" data-copiar="${esc(base() + '?v=' + v.id)}">Copiar enlace</button><button class="btn linea peq" data-ved="${n}">Editar</button></div></div>`).join('') || '<p>Aún no tienes vendedores.</p>'}`,
  informe() { const d = R.sumar(hoy(), -30); return `<h1>Informe</h1><form id="finf" class="dosc" style="margin-top:1rem"><label class="c">Desde<input type="date" name="desde" value="${d}"></label><label class="c">Hasta<input type="date" name="hasta" value="${R.sumar(hoy(), 30)}"></label></form><p class="gris chico">Por fecha de salida del tour. No cuenta las canceladas.</p><div id="inf"></div>`; },
  agencia: () => `<h1>Mi agencia</h1><div class="fila" style="margin:1rem 0;gap:1.2rem"><div class="qr">${qr(base())}</div><div><p>${esc(base())}</p><p class="fila" style="margin-top:.6rem"><button class="btn peq" data-copiar="${esc(base())}">Copiar enlace</button></p></div></div>
   <form id="fag"><fieldset><legend>Datos</legend>${I('nombre', 'Nombre', A.nombre)}${I('lema', 'Frase de bienvenida', A.lema)}${I('lemaEn', 'Frase en inglés', A.lemaEn)}${I('whatsapp', 'WhatsApp', A.whatsapp, 'tel')}${I('instagram', 'Instagram', A.instagram)}${I('rnt', 'Número de RNT', A.rnt, 'text', 'Registro Nacional de Turismo. Sale al pie de la app.')}<div class="dosc">${I('ciudad', 'Ciudad', A.ciudad)}${I('direccion', 'Dirección', A.direccion)}</div>${I('aviso', 'Aviso del día', A.aviso, 'text', 'Por ejemplo: hoy no hay zarpes por mal tiempo.')}</fieldset>
   <fieldset><legend>Imagen</legend>${I('color', 'Color', A.color, 'color')}<b>Logo</b><div class="fotos" id="flogo"></div><b>Fotos de portada</b><div class="fotos" id="fport"></div></fieldset>
   <fieldset><legend>Cobros</legend>${I('anticipo', 'Anticipo para separar (%)', A.anticipo, 'number', 'Deja 0 si no pides anticipo.')}<p><b>Formas de pago</b></p>${['Efectivo', 'Transferencia', 'Nequi', 'Daviplata', 'Bre-B', 'Tarjeta', 'Dólares'].map((p) => `<label class="check"><input type="checkbox" name="pagos" value="${p}" ${A.pagos.includes(p) ? 'checked' : ''}>${p}</label>`).join('')}${TA('datosPago', 'Datos para pagar', A.datosPago, 'Los ve el turista después de reservar.')}${I('usd', 'Valor del dólar en pesos', A.usd || '', 'number', 'Si lo escribes, los precios muestran también un aproximado en dólares. Actualízalo tú.')}${TA('politica', 'Cambios y cancelaciones', A.politica)}${TA('politicaEn', 'Cambios y cancelaciones en inglés', A.politicaEn)}</fieldset><button class="btn ancho">Guardar</button></form>
   <h2>Cambiar clave</h2><form id="fcl">${I('nueva', 'Clave nueva', '', 'password')}<button class="btn linea">Cambiar clave</button></form>`,
};
const I = (k, n, v, t = 'text', s = '') => `<label class="c">${n}${s ? `<small>${s}</small>` : ''}<input name="${k}" type="${t}" value="${esc(v)}" ${t === 'number' ? 'min="0" inputmode="numeric"' : ''} ${t === 'password' ? 'autocomplete="new-password"' : ''}></label>`;
const TA = (k, n, v, s = '') => `<label class="c">${n}${s ? `<small>${s}</small>` : ''}<textarea name="${k}">${esc(v)}</textarea></label>`;
let FG = null;
function vista() { $('#m').innerHTML = (S.slug === 'demo' ? '<p class="aviso">Panel de demostración con reservas inventadas. Puedes mirar todo; no se guardan cambios.</p>' : !A._activa ? '<p class="aviso">Tu app está pausada. Comunícate con Vibras Positivas HM: 311 770 0431.</p>' : '') + V[tab](); if (tab === 'agencia') { FG = { logo: A.logo ? [A.logo] : [], portadas: [...A.portadas] }; pf('#flogo', FG.logo, 1); pf('#fport', FG.portadas, 6); } if (tab === 'informe') informe(); }
async function guardar(c) { const d = await P('admin/agencia', { ...c, actualizado: A.actualizado || '' }); const ac = A._activa; A = d.agencia; A._activa = ac; }

/* ---------- Fotos ---------- */
const PF = {};
function pf(sel, arr, max) { PF[sel] = { arr, max }; $(sel).innerHTML = arr.map((f, i) => `<div><img src="${esc(ruta(f))}" alt="Foto ${i + 1}"><button type="button" data-fq="${sel}" data-i="${i}">Quitar</button></div>`).join('') + (arr.length < max ? `<span class="fila"><label class="btn linea peq">Subir foto<input type="file" accept="image/*" ${max > 1 ? 'multiple' : ''} hidden data-sube="${sel}"></label>${max > 1 ? `<button type="button" class="btn linea peq" data-banco="${sel}">Usar del banco</button>` : ''}</span><div class="banco" style="width:100%" hidden></div>` : ''); }
async function achicar(file) {
  const im = await createImageBitmap(file, { imageOrientation: 'from-image' }), e = Math.min(1, 1500 / Math.max(im.width, im.height)), c = document.createElement('canvas');
  c.width = Math.round(im.width * e); c.height = Math.round(im.height * e); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
  for (const q of [.82, .7, .55, .4]) { const u = c.toDataURL('image/jpeg', q); if (u.length < 1.1e6) return u; } throw new Error('foto');
}

/* ---------- Editor de tour ---------- */
function editar(n) {
  const t = n < 0 ? { nombre: '', cat: 'mar', fotos: [], dias: [0, 1, 2, 3, 4, 5, 6], horas: ['08:00'], por: 'persona', anticipacion: 2, cupo: 0, incluye: [], incluyeEn: [], noIncluye: [], noIncluyeEn: [], llevar: [], llevarEn: [], extras: [], bloqueos: [] } : structuredClone(A.tours[n]);
  ED = { n, t }; const ln = (k) => (t[k] || []).join('\n');
  hoja('ed', `<form class="dc" id="ftour"><h2 style="margin-top:0">${n < 0 ? 'Tour nuevo' : 'Editar tour'}</h2>${I('nombre', 'Nombre', t.nombre)}${TA('desc', 'Descripción', t.desc)}<label class="c">Tipo<select name="cat">${Object.entries(CAT).map(([k, v]) => `<option value="${k}" ${k === t.cat ? 'selected' : ''}>${v}</option>`).join('')}</select></label><b>Fotos</b><div class="fotos" id="ftf"></div>${I('video', 'Enlace de un video', t.video, 'url', 'De Instagram, TikTok o YouTube. Opcional.')}
  <fieldset><legend>Precio</legend><label class="c">Se cobra<select name="por"><option value="persona">Por persona</option><option value="grupo" ${t.por === 'grupo' ? 'selected' : ''}>Por grupo completo (lancha o tour privado)</option></select></label><div class="dosc">${I('precio', 'Precio adulto o grupo', t.precio || '', 'number')}${I('precioNino', 'Precio niño', t.precioNino || '', 'number')}</div>${I('notaNino', 'Edades del precio de niño', t.notaNino)}<label class="check"><input type="checkbox" name="soloAdultos" ${t.soloAdultos ? 'checked' : ''}>Solo mayores de 18 años</label></fieldset>
  <fieldset><legend>Salidas y cupos</legend><p><b>Días que sale</b></p><div class="sem">${DIAS.map((d, i) => `<label><input type="checkbox" name="dias" value="${i}" ${t.dias.includes(i) ? 'checked' : ''}>${d}</label>`).join('')}</div>${I('horas', 'Horas de salida', t.horas.join(', '), 'text', 'En formato 24 horas, separadas por coma: 08:00, 14:30')}<div class="dosc">${I('cupo', 'Cupos por salida', t.cupo || '', 'number', 'Vacío: sin límite')}${I('anticipacion', 'Cierra reservas (horas antes)', t.anticipacion, 'number')}</div>${TA('bloqueos', 'Fechas cerradas', ln('bloqueos'), 'Una por línea: 2027-01-15')}${I('duracion', 'Duración', t.duracion)}${I('salida', 'Punto de salida o recogida', t.salida)}</fieldset>
  <fieldset><legend>Detalles</legend><p class="gris chico" style="margin-bottom:.7rem">Escribe una cosa por línea.</p>${TA('incluye', 'Incluye', ln('incluye'))}${TA('noIncluye', 'No incluye', ln('noIncluye'), 'Por ejemplo, la tasa del muelle. Evita reclamos.')}${TA('llevar', 'Qué llevar', ln('llevar'))}${TA('extras', 'Adicionales', t.extras.map((e) => `${e.nombre}: ${e.precio}${e.por === 'grupo' ? ' grupo' : ''}`).join('\n'), 'Nombre: precio. Por ejemplo, Careteo: 40000. Agrega la palabra grupo si no es por persona.')}</fieldset>
  <details><summary>Textos en inglés</summary>${I('nombreEn', 'Nombre', t.nombreEn)}${TA('descEn', 'Descripción', t.descEn)}${TA('incluyeEn', 'Incluye', ln('incluyeEn'))}${TA('noIncluyeEn', 'No incluye', ln('noIncluyeEn'))}${TA('llevarEn', 'Qué llevar', ln('llevarEn'))}</details>
  <label class="check"><input type="checkbox" name="destacado" ${t.destacado ? 'checked' : ''}>Marcar como el más pedido</label><label class="check"><input type="checkbox" name="oculto" ${t.oculto ? 'checked' : ''}>Ocultar de la app</label>
  <button class="btn ancho" style="margin-top:.6rem">Guardar tour</button>${n < 0 ? '' : '<button type="button" class="btn rojo ancho" style="margin-top:.7rem" id="btour">Borrar tour</button>'}</form>`);
  pf('#ftf', t.fotos, 8);
}
function leerTour(f) {
  const d = new FormData(f), g = (k) => d.get(k) || '', t = ED.t, hs = g('horas').split(/[,\n]/).map((x) => x.trim()).filter(Boolean).map((x) => x.padStart(5, '0')), bl = lineas(g('bloqueos'));
  if (!g('nombre').trim()) throw 'Escribe el nombre del tour.';
  const mh = hs.find((x) => !/^([01]\d|2[0-3]):[0-5]\d$/.test(x)); if (mh) throw `La hora "${mh}" no está bien escrita. Usa 08:00 o 14:30.`;
  const mb = bl.find((x) => !/^\d{4}-\d{2}-\d{2}$/.test(x)); if (mb) throw `La fecha "${mb}" debe ir como 2027-01-15.`;
  const extras = lineas(g('extras')).map((x) => { const m = /^(.+?):\s*\$?\s*([\d.,]+)\s*(grupo)?$/i.exec(x); if (!m) throw `Escribe el adicional "${x}" así: Careteo: 40000`; const pre = t.extras.find((e) => e.nombre === m[1].trim()); return { nombre: m[1].trim(), nombreEn: pre ? pre.nombreEn : '', precio: +m[2].replace(/[.,]/g, ''), por: m[3] ? 'grupo' : 'persona' }; });
  if (!d.getAll('dias').length) throw 'Marca al menos un día de salida.';
  const o = { ...t, extras, horas: hs, bloqueos: bl, dias: d.getAll('dias').map(Number) };
  for (const k of ['nombre', 'desc', 'cat', 'video', 'por', 'notaNino', 'duracion', 'salida', 'nombreEn', 'descEn']) o[k] = g(k);
  for (const k of ['precio', 'precioNino', 'cupo', 'anticipacion']) o[k] = +g(k) || 0;
  for (const k of ['incluye', 'noIncluye', 'llevar', 'incluyeEn', 'noIncluyeEn', 'llevarEn']) o[k] = lineas(g(k));
  for (const k of ['soloAdultos', 'destacado', 'oculto']) o[k] = d.has(k);
  return o;
}
const vend = (n) => { const v = A.vendedores[n] || { nombre: '', comision: 10 }; hoja('ed', `<form class="dc" id="fvend" data-n="${n}"><h2 style="margin-top:0">${n < 0 ? 'Vendedor nuevo' : 'Editar vendedor'}</h2>${I('nombre', 'Nombre del vendedor, hotel o recepción', v.nombre)}${I('comision', 'Comisión (%)', v.comision, 'number')}<button class="btn ancho">Guardar</button>${n < 0 ? '' : `<button type="button" class="btn rojo ancho" style="margin-top:.7rem" data-bv="${n}">Borrar vendedor</button>`}</form>`); };

/* ---------- Informe ---------- */
let IF = [];
async function informe() {
  const f = new FormData($('#finf')), a = f.get('desde'), b = f.get('hasta'); if (!a || !b || a > b) return;
  let rs; try { rs = (await P(`admin/reservas?desde=${a}&hasta=${b}`)).reservas; } catch (e) { return err(e); }
  IF = rs.filter((r) => r.estado !== 'cancelada').flatMap((r) => r.items.filter((i) => i.fecha >= a && i.fecha <= b).map((i) => ({ r, i })));
  const sum = (x) => x.reduce((s, z) => s + z.i.total, 0), ps = (x) => x.reduce((s, z) => s + z.i.ad + z.i.ni, 0), pag = IF.filter((x) => ['pagada', 'realizada'].includes(x.r.estado));
  const gr = (fn) => Object.entries(Object.groupBy(IF, fn)).sort((x, y) => sum(y[1]) - sum(x[1]));
  const nv = (v) => (A.vendedores.find((x) => x.id === v) || { nombre: v }).nombre, com = (x) => x.reduce((s, z) => s + Math.round(z.i.total * (z.r.comision ?? (A.vendedores.find((v) => v.id === z.r.vendedor) || {}).comision ?? 0) / 100), 0);
  if (!$('#inf')) return;
  $('#inf').innerHTML = `<div class="nums"><div><b>${plata(sum(IF))}</b>reservado</div><div><b>${plata(sum(pag))}</b>ya pagado</div><div><b>${ps(IF)}</b>pasajeros</div><div><b>${new Set(IF.map((x) => x.r.cod)).size}</b>reservas</div></div>
   <h2>Por tour</h2><div class="tabla"><table><tr><th>Tour</th><th class="n">Pasajeros</th><th class="n">Ventas</th></tr>${gr((x) => x.i.nombre).map(([k, x]) => `<tr><td>${esc(k)}</td><td class="n">${ps(x)}</td><td class="n">${plata(sum(x))}</td></tr>`).join('')}</table></div>
   <h2>Por vendedor</h2><div class="tabla"><table><tr><th>Vendedor</th><th class="n">Ventas</th><th class="n">Comisión</th></tr>${gr((x) => x.r.vendedor || '').map(([k, x]) => `<tr><td>${k ? esc(nv(k)) : 'Directo'}</td><td class="n">${plata(sum(x))}</td><td class="n">${k ? plata(com(x)) : ''}</td></tr>`).join('')}</table></div><p style="margin-top:1.2rem"><button class="btn linea" id="csv">Descargar para Excel</button></p>`;
}
function csv() { const c = (v) => { v = String(v ?? ''); if (/^[=+\-@\t]/.test(v)) v = "'" + v; return `"${v.replace(/"/g, '""')}"`; }; const t = '\ufeff' + [['Fecha', 'Hora', 'Tour', 'Código', 'Cliente', 'WhatsApp', 'Adultos', 'Niños', 'Total', 'Estado', 'Vendedor'], ...IF.map(({ r, i }) => [i.fecha, i.hora, i.nombre, r.cod, r.nombre, r.celular, i.ad, i.ni, i.total, EST[r.estado], r.vendedor])].map((x) => x.map(c).join(';')).join('\r\n'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/csv' })); a.download = `reservas-${A.slug}.csv`; a.click(); }
function planilla(k) {
  const [f, h, t] = k.split('|'), x = RS.filter((r) => r.estado !== 'cancelada').flatMap((r) => r.items.filter((i) => i.fecha === f && i.hora === h && i.t === t).map((i) => ({ r, i }))); if (!x.length) return aviso('No hay pasajeros en esa salida.');
  $('#planilla').innerHTML = `<h1>${esc(A.nombre)}</h1><h2>${esc(x[0].i.nombre)}, ${fecha(f)} ${hora(h)}</h2><p>${esc(x[0].i.salida)}</p><table><tr><th>Nombre</th><th>WhatsApp</th><th>Adultos</th><th>Niños</th><th>Recogida</th><th>Adicionales</th><th>Estado</th><th>Valor</th><th>Subió</th></tr>${x.map(({ r, i }) => `<tr><td>${esc(r.nombre)}</td><td>+${esc(r.celular)}</td><td>${i.ad}</td><td>${i.ni}</td><td>${esc(r.hotel)}</td><td>${i.extras.map(esc).join(', ')}</td><td>${EST[r.estado]}</td><td>${plata(i.total)}</td><td></td></tr>`).join('')}</table><p>Total pasajeros: ${x.reduce((s, z) => s + z.i.ad + z.i.ni, 0)}</p>`; print();
}
function escribir(r) {
  const en = r.idioma === 'en', it = r.items.map((i) => `- ${(en && i.nombreEn) || i.nombre}: ${fecha(i.fecha, r.idioma)}${i.hora ? ', ' + hora(i.hora) : ''}${i.salida ? '. ' + i.salida : ''}`).join('\n'), link = `${base()}?r=${r.cod}`;
  const m = en ? `Hi ${r.nombre}, this is ${A.nombre} about booking ${r.cod} (${{ pendiente: 'to be confirmed', confirmada: 'confirmed', pagada: 'paid', realizada: 'completed', cancelada: 'cancelled' }[r.estado]}).\n${it}\nTotal: ${plata(r.total)}\nYour ticket: ${link}` : `Hola ${r.nombre}, te escribe ${A.nombre} por la reserva ${r.cod} (${EST[r.estado].toLowerCase()}).\n${it}\nTotal: ${plata(r.total)}\nTu tiquete: ${link}`;
  if (S.slug === 'demo') return aviso('En la agencia real se abre WhatsApp con el mensaje y el tiquete del cliente.');
  open(`https://wa.me/${r.celular}?text=${encodeURIComponent(m)}`, '_blank', 'noopener');
}

/* ---------- Vibras Positivas HM ---------- */
async function supers() {
  const { agencias } = await P('super/lista'), un = R.sumar(hoy(), 365);
  $('#app').innerHTML = `<div class="top"><div class="w"><b>Tours Vibras: mis agencias</b><button id="salir">Salir</button></div></div><main class="w"><div class="nums"><div><b>${agencias.length}</b>agencias</div><div><b>${agencias.filter((a) => a.activa).length}</b>activas</div></div>
  ${agencias.map((a) => `<section class="sal"><div class="fila entre"><h3>${esc(a.nombre)}</h3><b>${a.activa ? 'Activa' : 'Pausada'}</b></div><p class="gris">/a/${a.slug}, ${a.tours} tours visibles, ${a.vence ? 'vence ' + a.vence : 'sin vencimiento'}</p><div class="fila" style="margin-top:.5rem"><a class="btn linea peq" href="/a/${a.slug}" target="_blank">Ver app</a><button class="btn linea peq" data-sadm="${a.slug}">Abrir panel</button><button class="btn linea peq" data-sed="${a.slug}" data-v="${a.vence}">Vencimiento o clave</button><button class="btn peq ${a.suspendido ? '' : 'rojo'}" data-ssus="${a.slug}" data-on="${a.suspendido ? 0 : 1}">${a.suspendido ? 'Activar' : 'Pausar'}</button></div></section>`).join('')}
  <h2>Crear agencia</h2><form id="fnueva">${I('nombre', 'Nombre de la agencia', '')}${I('slug', 'Enlace', '', 'text', 'Por ejemplo: marymuralla. Queda /a/marymuralla')}${I('whatsapp', 'WhatsApp de la agencia', '', 'tel')}${I('clave', 'Clave inicial', '', 'text', 'Mínimo 6 caracteres. La agencia la puede cambiar.')}${I('vence', 'Vence el', un, 'date')}<label class="check"><input type="checkbox" name="muestra" checked>Cargar 8 tours de Cartagena para que solo ponga precios</label><button class="btn ancho">Crear agencia</button></form></main>`;
}

/* ---------- Eventos ---------- */
document.addEventListener('click', async (e) => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  try {
    if (b.id === 'vdemo') await entrar('demo', 'demo');
    else if (b.id === 'salir') salir();
    else if (b.id === 'verapp') open(base(), '_blank');
    else if (d.tab) { tab = d.tab; marco(); scrollTo(0, 0); }
    else if (b.id === 'refr') { await traer(); vista(); aviso('Reservas al día.'); }
    else if (d.rango) { rango = d.rango; await traer(); vista(); }
    else if (d.plan) planilla(d.plan);
    else if (d.wa) escribir(RS.find((r) => r.cod === d.wa));
    else if (d.copiar) copiar(d.copiar);
    else if (b.id === 'nuevo') editar(-1);
    else if (d.ed) editar(+d.ed);
    else if (d.sub) { const t = [...A.tours], n = +d.sub; [t[n - 1], t[n]] = [t[n], t[n - 1]]; await guardar({ tours: t }); vista(); }
    else if (b.id === 'btour') { if (!confirm('¿Borrar este tour? Las reservas que ya tiene se conservan.')) return; await guardar({ tours: A.tours.filter((_, i) => i !== ED.n) }); $('#ed').close(); vista(); }
    else if (b.id === 'nvend') vend(-1);
    else if (d.ved) vend(+d.ved);
    else if (d.bv) { if (!confirm('¿Borrar este vendedor? Su enlace deja de sumar.')) return; await guardar({ vendedores: A.vendedores.filter((_, i) => i !== +d.bv) }); $('#ed').close(); vista(); }
    else if (d.vqr) { const v = A.vendedores[+d.vqr]; hoja('ed', `<div class="dc" style="text-align:center"><h2 style="margin-top:0">${esc(v.nombre)}</h2><div class="qr">${qr(base() + '?v=' + v.id)}</div><p style="margin-top:.8rem">El turista escanea, reserva y queda a nombre de este vendedor.</p></div>`); }
    else if (d.fq) { PF[d.fq].arr.splice(+d.i, 1); pf(d.fq, PF[d.fq].arr, PF[d.fq].max); }
    else if (d.banco) { const c = $(d.banco + ' .banco'); c.hidden = !c.hidden; c.innerHTML = Object.entries(FOTOS).map(([k, v]) => `<button type="button" data-pon="${k}" data-en="${d.banco}"><img src="/img/${k}.jpg" alt="" loading="lazy">${esc(v[1])}</button>`).join(''); }
    else if (d.pon) { const p = PF[d.en]; if (p.arr.length < p.max) p.arr.push(`img/${d.pon}.jpg`); pf(d.en, p.arr, p.max); }
    else if (b.id === 'csv') csv();
    else if (d.ssus) { await P('super/cambiar', { slug: d.ssus, suspendido: d.on === '1' }); supers(); }
    else if (d.sadm) { S = { slug: d.sadm, clave: S.clave }; mem.set('sesion', S); tab = 'tours'; await abrir(); }
    else if (d.sed) hoja('ed', `<form class="dc" id="fsup" data-slug="${d.sed}"><h2 style="margin-top:0">${d.sed}</h2>${I('vence', 'Vence el', d.v, 'date', 'Vacío: no vence')}${I('clave', 'Clave nueva', '', 'text', 'Déjala vacía para no cambiarla')}<button class="btn ancho">Guardar</button></form>`);
  } catch (x) { err(x); }
});
document.addEventListener('change', async (e) => {
  if (e.target.id === 'verclave') { $('#flog [name=clave]').type = e.target.checked ? 'text' : 'password'; return; }
  const t = e.target, d = t.dataset;
  try {
    if (d.est) { const r = RS.find((x) => x.cod === d.est), v = t.value; if (v === 'cancelada' && !confirm('¿Cancelar la reserva completa? Se liberan los cupos.')) { t.value = r.estado; return; } try { Object.assign(r, (await P('admin/estado', { cod: d.est, estado: v })).reserva); aviso('Estado guardado. Avísale al cliente por WhatsApp.'); } finally { vista(); } }
    if (d.sube) { const sel = d.sube, p = PF[sel]; aviso('Subiendo foto…'); for (const f of [...t.files].slice(0, p.max - p.arr.length)) p.arr.push((await P('admin/foto', { data: await achicar(f).catch(() => { throw new Error('foto'); }) })).foto); pf(sel, p.arr, p.max); aviso('Foto lista. Falta guardar.'); }
    if (t.form && t.form.id === 'finf') informe();
  } catch (x) { err(x); }
});
document.addEventListener('submit', async (e) => {
  e.preventDefault(); const f = e.target, o = Object.fromEntries(new FormData(f)), bt = $('.btn:not([type=button])', f); if (bt) bt.disabled = true;
  try {
    if (f.id === 'flog') await entrar(o.slug, o.clave);
    if (f.id === 'ftour') { let t; try { t = leerTour(f); } catch (m) { if (typeof m === 'string') return aviso(m); throw m; } const ts = [...A.tours]; ED.n < 0 ? ts.push(t) : (ts[ED.n] = t); await guardar({ tours: ts }); $('#ed').close(); vista(); aviso(t.oculto ? 'Tour guardado, pero sigue oculto.' : 'Tour guardado. Ya se ve en la app.'); }
    if (f.id === 'fvend') { const n = +f.dataset.n, vs = [...A.vendedores], v = { ...(vs[n] || {}), nombre: o.nombre, comision: +o.comision || 0 }; if (!o.nombre.trim()) return aviso(ERR.nombre); n < 0 ? vs.push(v) : (vs[n] = v); await guardar({ vendedores: vs }); $('#ed').close(); vista(); }
    if (f.id === 'fag') { if (o.whatsapp.replace(/\D/g, '').slice(-10).length !== 10) return aviso(ERR.celular); await guardar({ ...o, pagos: new FormData(f).getAll('pagos'), logo: FG.logo[0] || '', portadas: FG.portadas }); marco(); aviso('Datos guardados.'); }
    if (f.id === 'fcl') { await P('admin/clave', { nueva: o.nueva }); S.clave = o.nueva; mem.set('sesion', S); f.reset(); aviso('Clave cambiada.'); }
    if (f.id === 'fnueva') { await P('super/crear', { ...o, slug: o.slug.trim().toLowerCase(), muestra: 'muestra' in o }); await supers(); aviso('Agencia creada. Abre su panel y pon los precios.'); }
    if (f.id === 'fsup') { await P('super/cambiar', { slug: f.dataset.slug, vence: o.vence, ...(o.clave ? { clave: o.clave } : {}) }); $('#ed').close(); supers(); }
  } catch (x) { err(x); } finally { if (bt) bt.disabled = false; }
});
setInterval(async () => { if (document.hidden || !A || S.slug === 'demo' || tab !== 'reservas' || rango !== 'prox') return; const n = RS.length; try { await traer(); if (RS.length !== n) { vista(); aviso('Llegó un cambio en las reservas.'); } } catch {} }, 120000);
(async () => { if (new URLSearchParams(location.search).has('demo')) { try { return await entrar('demo', 'demo'); } catch {} } S = mem.get('sesion'); if (S) { try { return S.slug === 'superadmin' ? await supers() : await abrir(); } catch (e) { S = null; } } login(); })();
