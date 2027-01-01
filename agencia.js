// App del turista: elige día y personas, ve el precio de su grupo y reserva. Tours Vibras.
let A = window.AGENCIA, L = mem.get('idioma', (navigator.language || 'es').startsWith('en') ? 'en' : 'es');
const slug = (location.pathname.split('/')[2] || '').toLowerCase();
const X = (es, en) => (L === 'en' ? en : es), C = (o, k) => (L === 'en' && o[k + 'En'] && o[k + 'En'].length ? o[k + 'En'] : o[k]);
const Q = new URLSearchParams(location.search), K = slug + '_';
if (Q.get('v')) mem.set(K + 'vend', { id: Q.get('v'), t: Date.now() });
const vendedor = () => { const v = mem.get(K + 'vend'); return v && Date.now() - v.t < 30 * 864e5 ? v.id : ''; };
const hoy = () => R.ahora().fecha;
let F = R.sumar(hoy(), 1), ad = mem.get(K + 'ad', 2), ni = mem.get(K + 'ni', 0), cat = 'todos', viaje = mem.get(K + 'viaje', []), vend = {}, act = null, enviando = false;
const CAT = { mar: ['Mar e islas', 'Sea and islands'], ciudad: ['Ciudad', 'City'], noche: ['Noche', 'Night'], naturaleza: ['Naturaleza', 'Nature'], otros: ['Otros planes', 'More'] };
const EST = { pendiente: ['Por confirmar', 'To be confirmed'], confirmada: ['Confirmada', 'Confirmed'], pagada: ['Pagada', 'Paid'], realizada: ['Realizada', 'Completed'], cancelada: ['Cancelada', 'Cancelled'] };
const ERR = { red: ['Sin conexión. Inténtalo de nuevo.', 'No connection. Try again.'], nombre: ['Escribe tu nombre completo.', 'Type your full name.'], celular: ['Escribe el WhatsApp con indicativo, por ejemplo +57 300 123 4567.', 'Type your WhatsApp with country code, e.g. +1 305 123 4567.'], acepta: ['Marca la autorización para usar tus datos en la reserva.', 'Tick the box so we can use your details for this booking.'], salida: ['Esa salida ya no está disponible', 'That departure is no longer available'], cupo: ['No quedan cupos suficientes', 'Not enough seats left'], tour: ['Un tour ya no está disponible. Quítalo y vuelve a elegir.', 'A tour is no longer available. Remove it and choose again.'], muchas: ['Hiciste muchas reservas hoy. Escríbenos por WhatsApp.', 'Too many bookings today. Message us on WhatsApp.'] };
const P = (id) => A.tours.find((t) => t.id === id);
const dur = (t) => (L === 'en' ? (t.duracion || '').replace(/horas/gi, 'hours').replace(/hora/gi, 'hour').replace(/días/gi, 'days').replace(/día/gi, 'day') : t.duracion);
const nin = (t) => (t.soloAdultos ? 0 : ni);
const gente = (a, n) => X(`${a} adulto${a > 1 ? 's' : ''}${n ? ` y ${n} niño${n > 1 ? 's' : ''}` : ''}`, `${a} adult${a > 1 ? 's' : ''}${n ? ` and ${n} child${n > 1 ? 'ren' : ''}` : ''}`);
const usd = (n) => (A.usd ? ` <span class="gris chico">${X('aprox.', 'approx.')} US$${Math.round(n / A.usd)}</span>` : '');
const wa = (m) => `https://wa.me/57${A.whatsapp}?text=${encodeURIComponent(m)}`;
const libres = (t, h) => (t.cupo ? (t.por === 'grupo' ? (vend[`${t.id}~${h.replace(':', '')}`] ? 0 : t.cupo) : Math.max(0, t.cupo - (vend[`${t.id}~${h.replace(':', '')}`] || 0))) : Infinity);
const proxima = (t) => { for (let i = 0, f = hoy() > F ? hoy() : F; i < 90; i++) { f = R.sumar(f, 1); if (R.salidas(t, f).length) return f; } };
const img = (f, alt = '', eager) => `<img src="${esc(ruta(f))}" alt="${esc(alt)}" ${eager ? '' : 'loading="lazy"'}>`;

function pintar() {
  document.documentElement.lang = L;
  if (!A) { $('#app').innerHTML = `<div class="w" style="padding:5rem 0"><h1>${X('Esta agencia no está disponible', 'This agency is not available')}</h1><p style="margin:1rem 0">${X('Revisa el enlace o pídelo de nuevo a la agencia.', 'Check the link or ask the agency for it again.')}</p><a class="btn" href="/">Tours Vibras</a></div>`; return; }
  document.documentElement.style.setProperty('--c', A.color);
  const cs = [...new Set(A.tours.map((t) => t.cat))], ult = mem.get(K + 'reservas', []);
  $('#app').innerHTML = `<header class="hero"><div class="ph">${(A.portadas.length ? A.portadas : ['img/reloj.jpg']).map((f, i) => img(f, '', 1).replace('<img', `<img class="${i ? '' : 'on'}"`)).join('')}</div>
    <div class="w barra">${A.logo ? img(A.logo, '', 1) : ''}<b>${esc(A.nombre)}</b><button class="idioma" id="idi">${X('English', 'Español')}</button></div>
    <div class="w"><h1>${esc(C(A, 'lema') || X('¿Qué hacemos hoy en ' + A.ciudad + '?', 'What to do today in ' + A.ciudad + '?'))}</h1></div></header>
  <main class="w"><section class="buscar"><h2>${X('¿Cuándo salen y cuántos son?', 'When are you going, and how many?')}</h2><div class="dias" id="dias"></div><div class="gente" id="gente"></div></section>
    ${A.aviso ? `<p class="aviso">${esc(A.aviso)}</p>` : ''}
    ${ult.length ? `<p style="margin-top:1rem"><button class="btn linea peq" id="mias">${X('Ver mis reservas', 'My bookings')} (${ult.length})</button></p>` : ''}
    <nav class="cats" aria-label="${X('Tipo de plan', 'Type of plan')}">${['todos', ...Object.keys(CAT).filter((c) => cs.includes(c))].map((c) => `<button data-cat="${c}" class="${c === cat ? 'on' : ''}" aria-pressed="${c === cat}">${c === 'todos' ? X('Todos', 'All') : X(...CAT[c])}</button>`).join('')}</nav>
    <section class="lista" id="lista" aria-live="polite"></section></main>
  <footer><div class="w"><b>${esc(A.nombre)}</b>${A.direccion ? `<p>${esc(A.direccion)}, ${esc(A.ciudad)}</p>` : ''}<p><a href="${esc(wa(X('Hola, quiero información de los tours.', 'Hi, I would like information about your tours.')))}">WhatsApp +57 ${esc(A.whatsapp)}</a>${A.instagram ? ` &nbsp; <a href="https://instagram.com/${encodeURIComponent(A.instagram.replace(/^@/, ''))}" rel="noopener">Instagram</a>` : ''}</p>
    ${A.rnt ? `<p>${X('Registro Nacional de Turismo', 'National Tourism Registry')} (RNT): ${esc(A.rnt)}</p>` : ''}${C(A, 'politica') ? `<p><b>${X('Cambios y cancelaciones', 'Changes and cancellations')}:</b> ${esc(C(A, 'politica'))}</p>` : ''}
    <p>${X('Rechazamos la explotación y el abuso sexual de niñas, niños y adolescentes (Ley 679 de 2001). Denuncia en la línea 141 del ICBF.', 'We reject the sexual exploitation and abuse of children (Colombian Law 679 of 2001). Report it on ICBF hotline 141.')}</p>
    <p class="gris">${X('Fotos del banco', 'Stock photos')}: <a href="/creditos.html">${X('créditos', 'credits')}</a>. ${X('App hecha por', 'App by')} <a href="/">Vibras Positivas HM</a></p></div></footer><div id="pie"></div>`;
  dias(); personas(); lista(); barra();
}
function dias() {
  const h = hoy(), fs = [0, 1, 2, 3, 4].map((i) => R.sumar(h, i));
  $('#dias').innerHTML = fs.map((f, i) => `<button data-f="${f}" class="${f === F ? 'on' : ''}" aria-pressed="${f === F}">${i === 0 ? X('Hoy', 'Today') : i === 1 ? X('Mañana', 'Tomorrow') : fecha(f, L).split(/,? /)[0]}<small>${new Intl.DateTimeFormat(L === 'en' ? 'en-US' : 'es-CO', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(f + 'T12:00Z'))}</small></button>`).join('')
    + `<label class="${fs.includes(F) ? '' : 'on'}">${fs.includes(F) ? X('Otro día', 'Other day') : fecha(F, L)}<small>${X('calendario', 'calendar')}</small><input type="date" id="otra" min="${h}" max="${R.sumar(h, 365)}" value="${F}" aria-label="${X('Elegir otra fecha', 'Pick another date')}"></label>`;
}
function personas() {
  $('#gente').innerHTML = [['ad', X('Adultos', 'Adults'), ad], ['ni', X('Niños', 'Children'), ni]].map(([k, n, v]) => `<div class="paso"><span>${n}</span><div><button data-p="${k}" data-d="-1" aria-label="${X('Quitar', 'Remove')}: ${n}">−</button><output>${v}</output><button data-p="${k}" data-d="1" aria-label="${X('Agregar', 'Add')}: ${n}">+</button></div></div>`).join('');
}
function estado(t) { const hs = R.salidas(t, F), n = ad + nin(t), ok = hs.filter((h) => libres(t, h) >= n); return { hs, ok, max: hs.length ? Math.max(...hs.map((h) => libres(t, h))) : 0 }; }
function lista() {
  const ts = A.tours.filter((t) => cat === 'todos' || t.cat === cat).map((t) => ({ t, e: estado(t) })).sort((a, b) => !!b.e.ok.length - !!a.e.ok.length || b.t.destacado - a.t.destacado);
  $('#lista').innerHTML = ts.map(({ t, e }) => {
    const pr = !e.ok.length && proxima(t), cinta = !e.hs.length ? X('No sale ese día', 'Not that day') : !e.ok.length ? X('Sin cupo ese día', 'Full that day') : e.max <= 8 && t.por !== 'grupo' ? X(`Quedan ${e.max} cupos`, `${e.max} seats left`) : t.destacado ? X('El más pedido', 'Most requested') : '';
    return `<button class="tj ${e.ok.length ? '' : 'no'}" data-t="${t.id}"><span class="f">${t.fotos[0] ? img(t.fotos[0], C(t, 'nombre')) : ''}${cinta ? `<span class="cinta ${e.ok.length && e.max <= 8 && t.por !== 'grupo' ? 'r' : ''}">${cinta}</span>` : ''}</span>
      <h3>${esc(C(t, 'nombre'))}</h3><span class="gris">${[dur(t), e.ok.length ? e.ok.map(hora).filter(Boolean).join(' / ') : pr ? X('Próxima salida: ', 'Next departure: ') + fecha(pr, L) : ''].filter(Boolean).map(esc).join(' · ')}</span>
      <span class="pie"><span>${t.precio ? `<span class="precio">${plata(R.total(t, ad, nin(t)))}</span>${usd(R.total(t, ad, nin(t)))}<small>${t.por === 'grupo' ? X(`todo el grupo${t.cupo ? `, hasta ${t.cupo}` : ''}`, `whole group${t.cupo ? `, up to ${t.cupo}` : ''}`) : X('total para ', 'total for ') + gente(ad, nin(t))}</small>` : `<b>${X('Consulta el precio', 'Ask for the price')}</b>`}</span><span class="ver">${X('Ver plan', 'See plan')}</span></span></button>`; }).join('') || `<p>${X('Esta agencia está montando sus tours. Vuelve pronto.', 'This agency is setting up its tours. Come back soon.')}</p>`;
}
async function cupos() { const f = F; vend = {}; lista(); if (!A.tours.some((t) => t.cupo)) return; try { const d = await api(`cupos/${slug}?fecha=${f}`); if (f === F) { vend = d.vendidos; lista(); if ($('#tour').open) detalle(); } } catch {} }
function poner(f) { if (!f || f < hoy()) return; F = f; dias(); cupos(); }

function abrir(id) { const t = P(id); if (!t) return; if (!R.salidas(t, F).length) { const p = proxima(t); if (p) poner(p); } act = { t, h: null, ex: [] }; detalle(1); }
function detalle(nuevo) {
  const { t } = act, e = estado(t), n = ad + nin(t); if (!e.ok.includes(act.h)) act.h = e.ok[0] ?? null;
  const ul = (k, tit) => (C(t, k).length ? `<h3>${tit}</h3><ul>${C(t, k).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '');
  const y = nuevo ? 0 : $('#tour').scrollTop, tot = R.total(t, ad, nin(t), act.ex);
  hoja('tour', `<div class="gal">${t.fotos.map((f) => img(f, C(t, 'nombre'))).join('')}</div><div class="dc"><h2>${esc(C(t, 'nombre'))}</h2><p style="margin-top:.5rem">${esc(C(t, 'desc'))}</p>
    ${t.video ? `<p style="margin-top:.8rem"><a class="btn linea peq" target="_blank" rel="noopener" href="${esc(t.video)}">${X('Ver video', 'Watch video')}</a></p>` : ''}
    <dl class="datos">${[[X('Duración', 'Duration'), dur(t)], [X('Salida', 'Departure'), t.salida], t.por === 'grupo' ? [X('Precio', 'Price'), t.precio ? plata(t.precio) + X(' por grupo', ' per group') : ''] : [X('Adulto', 'Adult'), t.precio ? plata(t.precio) : ''], t.soloAdultos || t.por === 'grupo' ? ['', ''] : [X('Niño', 'Child'), t.precio ? `${plata(t.precioNino || t.precio)}${t.notaNino ? ` (${t.notaNino})` : ''}` : ''], t.soloAdultos ? [X('Edad', 'Age'), X('Solo mayores de 18 años', 'Adults 18+ only')] : ['', ''], t.por === 'grupo' && t.cupo ? [X('Capacidad', 'Capacity'), X(`Hasta ${t.cupo} personas`, `Up to ${t.cupo} people`)] : ['', '']].filter((x) => x[1]).map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}</dl>
    <h3>${X('Salidas del', 'Departures on')} ${fecha(F, L)}</h3><div class="horas">${e.hs.map((h) => { const q = libres(t, h); return `<button data-h="${h}" class="${h === act.h ? 'on' : ''}" ${q < n ? 'disabled' : ''}>${hora(h) || X('Hora por convenir', 'Time to be agreed')}${t.cupo && t.por !== 'grupo' ? `<small>${q ? X(`${q} cupos`, `${q} seats`) : X('Lleno', 'Full')}</small>` : q < n ? `<small>${X('No disponible', 'Unavailable')}</small>` : ''}</button>`; }).join('') || `<p>${X('No hay salidas ese día.', 'No departures that day.')}</p>`}</div>
    <label class="c" style="margin-top:.9rem">${X('Cambiar fecha', 'Change date')}<input type="date" id="fdet" min="${hoy()}" max="${R.sumar(hoy(), 365)}" value="${F}"></label>
    ${t.extras.length ? `<h3>${X('Agrégale al plan', 'Add to your plan')}</h3>${t.extras.map((x) => `<label class="check"><input type="checkbox" data-ex="${esc(x.nombre)}" ${act.ex.includes(x.nombre) ? 'checked' : ''}><span>${esc(C(x, 'nombre'))}: ${plata(x.precio)} ${x.por === 'grupo' ? X('por grupo', 'per group') : X('por persona', 'per person')}</span></label>`).join('')}` : ''}
    ${ul('incluye', X('Incluye', 'Included'))}${ul('noIncluye', X('No incluye', 'Not included'))}${ul('llevar', X('Qué llevar', 'What to bring'))}
    <p style="margin-top:1.2rem" class="fila"><a class="btn linea peq" target="_blank" rel="noopener" href="${esc(wa(X(`Hola, tengo una pregunta sobre "${t.nombre}" para el ${fecha(F)}.`, `Hi, I have a question about "${t.nombreEn || t.nombre}" on ${fecha(F, 'en')}.`)))}">${X('Preguntar por WhatsApp', 'Ask on WhatsApp')}</a><button class="btn linea peq" data-comp="${t.id}">${X('Compartir', 'Share')}</button></p></div>
    <div class="pone"><div>${t.precio ? `<span class="precio">${plata(tot)}</span>${usd(tot)}<div class="gris chico">${t.por === 'grupo' ? X('todo el grupo', 'whole group') : gente(ad, nin(t))}</div>` : ''}</div>${t.precio ? `<button class="btn" id="agregar" ${act.h === null ? 'disabled' : ''}>${X('Agregar a mi viaje', 'Add to my trip')}</button>` : ''}</div>`);
  $('#tour').scrollTop = y;
}
const totalV = () => viaje.reduce((s, i) => s + (P(i.t) ? R.total(P(i.t), i.ad, i.ni, i.extras) : 0), 0);
function barra() { viaje = viaje.filter((i) => P(i.t) && i.fecha >= hoy()); mem.set(K + 'viaje', viaje); $('#pie').innerHTML = viaje.length ? `<div id="barra"><div class="w"><span><b>${X('Mi viaje', 'My trip')}: ${viaje.length} ${viaje.length > 1 ? 'tours' : 'tour'}</b><br>${plata(totalV())}</span><button class="btn" id="verviaje">${X('Reservar', 'Book')}</button></div></div>` : ''; }
const fila = (i, n) => { const t = P(i.t) || i; return `<div class="it"><b>${esc(C(t, 'nombre'))}</b>${fecha(i.fecha, L)}${i.hora ? ', ' + hora(i.hora) : ''}<br>${gente(i.ad, i.ni)}${i.extras.length ? '<br>' + i.extras.map(esc).join(', ') : ''}${i.salida ? `<br><span class="gris">${X('Salida', 'Departure')}: ${esc(i.salida)}</span>` : ''}<div class="fila entre"><strong>${plata(i.total ?? R.total(t, i.ad, i.ni, i.extras))}</strong>${n === undefined ? '' : `<button class="quitar" data-q="${n}">${X('Quitar', 'Remove')}</button>`}</div></div>`; };
function verViaje() {
  const t = totalV(), an = Math.round(t * A.anticipo / 100), yo = mem.get('yo', {});
  if (!viaje.length) { $('#viaje').close(); return; }
  hoja('viaje', `<div class="dc"><h2>${X('Mi viaje', 'My trip')}</h2>${viaje.map(fila).join('')}<div style="margin:1rem 0"><div class="tot g"><span>Total</span><span>${plata(t)}</span></div>${an ? `<div class="tot"><span>${X('Anticipo para separar', 'Deposit to book')} (${A.anticipo}%)</span><span>${plata(an)}</span></div><div class="tot gris"><span>${X('Saldo', 'Balance')}</span><span>${plata(t - an)}</span></div>` : ''}</div>
   <form id="form" novalidate><label class="c">${X('Nombre completo', 'Full name')}<input name="nombre" autocomplete="name" maxlength="70" value="${esc(yo.nombre)}"></label>
   <label class="c">WhatsApp <small>${X('Con indicativo si no es de Colombia', 'Include your country code')}</small><input name="celular" type="tel" autocomplete="tel" maxlength="20" value="${esc(yo.celular)}"></label>
   <label class="c">${X('Hotel o lugar de recogida', 'Hotel or pick-up place')}<input name="hotel" maxlength="120" value="${esc(yo.hotel)}"></label>
   ${A.pagos.length ? `<label class="c">${X('¿Cómo prefieres pagar?', 'How would you like to pay?')}<select name="pago">${A.pagos.map((p) => `<option value="${p}">${X(p, { Efectivo: 'Cash', Transferencia: 'Bank transfer', Tarjeta: 'Card', 'Dólares': 'US dollars' }[p] || p)}</option>`).join('')}</select></label>` : ''}
   <label class="c">${X('Algo que debamos saber', 'Anything we should know')} <small>${X('Opcional', 'Optional')}</small><textarea name="nota" maxlength="300"></textarea></label><input class="trampa" name="web" tabindex="-1" autocomplete="off" aria-hidden="true">
   <label class="check"><input type="checkbox" name="acepta"><span>${X(`Autorizo a ${esc(A.nombre)} a usar estos datos para gestionar mi reserva.`, `I allow ${esc(A.nombre)} to use these details to manage my booking.`)}</span></label>
   <button class="btn ancho" style="margin-top:.6rem">${X('Hacer la reserva', 'Make the booking')}</button><p class="gris chico" style="margin-top:.6rem">${X('La agencia te confirma el cupo por WhatsApp. Aquí no se cobra nada.', 'The agency confirms your seats on WhatsApp. Nothing is charged here.')}</p></form></div>`);
}
const enlaceR = (r) => `${location.origin}/a/${slug}?r=${r.cod}`;
function mensaje(r) {
  const ln = r.items.flatMap((i, n) => [`${n + 1}. ${C(i, 'nombre')}`, `   ${fecha(i.fecha, L)}${i.hora ? ', ' + hora(i.hora) : ''}, ${gente(i.ad, i.ni)}${i.extras.length ? ' + ' + i.extras.join(', ') : ''}: ${plata(i.total)}`]);
  return [r.demo ? '[PRUEBA] ' : '', X(`Hola ${A.nombre}, hice la reserva ${r.cod}`, `Hi ${A.nombre}, I made booking ${r.cod}`), '', ...ln, '', `Total: ${plata(r.total)}`, r.anticipo ? `${X('Anticipo', 'Deposit')}: ${plata(r.anticipo)}` : null, `${X('A nombre de', 'Name')}: ${r.nombre}`, r.hotel ? `${X('Recogida', 'Pick-up')}: ${r.hotel}` : null, r.pago ? `${X('Pago', 'Payment')}: ${r.pago}` : null, r.nota ? `${X('Nota', 'Note')}: ${r.nota}` : null, r.demo ? null : enlaceR(r)].filter((x) => x !== null).join('\n').replace(/^\[PRUEBA\] \n/, '[PRUEBA] ').replace(/^\n/, '');
}
async function tiquete(r) {
  if (!globalThis.qrcode) await new Promise((ok) => { const s = document.createElement('script'); s.src = '/lib/qrcode.js'; s.onload = s.onerror = ok; document.head.append(s); });
  let qr = ''; try { const q = qrcode(0, 'M'); q.addData(enlaceR(r)); q.make(); qr = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); } catch {}
  hoja('viaje', `<div class="dc"><h2>${r.estado === 'pendiente' ? X('Falta un paso: avísale a la agencia', 'One more step: tell the agency') : X('Tu tiquete', 'Your ticket')}</h2>
   <a class="btn ancho nop" style="margin-top:1rem" target="_blank" rel="noopener" href="${esc(wa(mensaje(r)))}">${r.estado === 'pendiente' ? X('Enviar reserva por WhatsApp', 'Send booking on WhatsApp') : X('Escribir a la agencia', 'Message the agency')}</a>
   <article class="tiq"><header><div>${esc(A.nombre)}<br><b>${r.cod}</b></div><span class="est">${X(...EST[r.estado])}</span></header><div class="cu">${r.items.map((i) => fila(i)).join('')}<div class="tot g" style="margin-top:.8rem"><span>Total</span><span>${plata(r.total)}</span></div>${r.anticipo ? `<div class="tot"><span>${X('Anticipo', 'Deposit')}</span><span>${plata(r.anticipo)}</span></div>` : ''}<p style="margin-top:.5rem">${esc(r.nombre)}${r.hotel ? `<br><span class="gris">${esc(r.hotel)}</span>` : ''}</p></div>
   <div class="qr">${qr}<p class="chico">${X('Muestra este tiquete al salir. El estado se actualiza cuando la agencia confirma.', 'Show this ticket at departure. Its status updates when the agency confirms.')}</p></div></article>
   ${A.datosPago && ['pendiente', 'confirmada'].includes(r.estado) ? `<h3>${X('Datos para el pago', 'Payment details')}</h3><p>${esc(A.datosPago)}</p>` : ''}
   <div class="fila nop" style="margin-top:1rem">${r.demo ? '' : `<button class="btn linea peq" data-act="${r.cod}">${X('Actualizar estado', 'Refresh status')}</button>`}<button class="btn linea peq" onclick="print()">${X('Imprimir o guardar PDF', 'Print or save PDF')}</button></div></div>`);
}
async function traer(cod) { const r = (mem.get(K + 'reservas', []).find((x) => x.cod === cod)); try { const d = await api(`reserva/${slug}/${cod}`); guardar(d.reserva); return tiquete(d.reserva); } catch (e) { if (r) { tiquete(r); aviso(e.message === 'red' ? X(...ERR.red) : X('Copia guardada en este celular.', 'Saved copy on this phone.')); } else aviso(X('No encontramos esa reserva.', 'Booking not found.')); } }
function guardar(r) { const a = mem.get(K + 'reservas', []).filter((x) => x.cod !== r.cod); mem.set(K + 'reservas', [r, ...a].slice(0, 20)); }

document.addEventListener('click', async (e) => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (b.id === 'idi') { L = X('en', 'es'); mem.set('idioma', L); pintar(); cupos(); }
  else if (d.f) poner(d.f);
  else if (d.p) { if (d.p === 'ad') ad = Math.max(1, Math.min(60, ad + +d.d)); else ni = Math.max(0, Math.min(40, ni + +d.d)); mem.set(K + 'ad', ad); mem.set(K + 'ni', ni); personas(); $(`[data-p="${d.p}"][data-d="${d.d}"]`).focus(); lista(); }
  else if (d.cat) { cat = d.cat; $$('.cats button').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); lista(); }
  else if (d.t) abrir(d.t);
  else if (d.h !== undefined) { act.h = d.h; detalle(); }
  else if (b.id === 'agregar') { viaje.push({ t: act.t.id, fecha: F, hora: act.h, ad, ni: nin(act.t), extras: act.ex }); barra(); $('#tour').close(); aviso(X('Agregado a tu viaje.', 'Added to your trip.')); }
  else if (b.id === 'verviaje') verViaje();
  else if (d.q) { viaje.splice(+d.q, 1); barra(); verViaje(); }
  else if (d.act) traer(d.act);
  else if (b.id === 'mias') hoja('viaje', `<div class="dc"><h2>${X('Mis reservas', 'My bookings')}</h2>${mem.get(K + 'reservas', []).map((r) => `<div class="it"><b>${r.cod}</b>${r.items.map((i) => esc(C(i, 'nombre'))).join(', ')}<div class="fila entre"><strong>${plata(r.total)}</strong><button class="btn linea peq" data-ver="${r.cod}">${X('Ver tiquete', 'See ticket')}</button></div></div>`).join('')}</div>`);
  else if (d.ver) { const r = mem.get(K + 'reservas', []).find((x) => x.cod === d.ver); r && r.demo ? tiquete(r) : traer(d.ver); }
  else if (d.comp) { const t = P(d.comp), v = vendedor(), url = `${location.origin}/a/${slug}?t=${t.id}${v ? '&v=' + encodeURIComponent(v) : ''}`; try { if (navigator.share) await navigator.share({ title: C(t, 'nombre'), url }); else { await navigator.clipboard.writeText(url); aviso(X('Enlace copiado.', 'Link copied.')); } } catch {} }
});
document.addEventListener('change', (e) => {
  if (['otra', 'fdet'].includes(e.target.id)) { poner(e.target.value); if (e.target.id === 'fdet') detalle(); }
  if (e.target.dataset.ex) { act.ex = $$('[data-ex]').filter((x) => x.checked).map((x) => x.dataset.ex); detalle(); }
});
document.addEventListener('submit', async (e) => {
  if (e.target.id !== 'form') return; e.preventDefault(); if (enviando) return;
  const f = Object.fromEntries(new FormData(e.target)), bt = $('.btn', e.target); enviando = true; bt.disabled = true;
  mem.set('yo', { nombre: f.nombre, celular: f.celular, hotel: f.hotel });
  try {
    const cel = f.celular.replace(/\D/g, '');
    const { reserva } = await api('reserva/' + slug, { ...f, acepta: !!f.acepta, celular: cel.length === 10 && cel[0] === '3' ? '57' + cel : cel, items: viaje, vendedor: vendedor(), idioma: L });
    viaje = []; barra(); guardar(reserva); await tiquete(reserva); pintar(); cupos();
  } catch (x) { aviso(X(...(ERR[x.message] || ['No se pudo reservar. Inténtalo de nuevo.', 'Could not book. Try again.'])) + (x.d.tour ? ': ' + x.d.tour : '')); if (['cupo', 'salida'].includes(x.message)) cupos(); }
  enviando = false; bt.disabled = false;
});
setInterval(() => { const s = $$('.ph img'); if (s.length < 2 || document.hidden) return; const i = s.findIndex((x) => x.classList.contains('on')); s[i].classList.remove('on'); s[(i + 1) % s.length].classList.add('on'); }, 5500);

(async () => {
  if (!A && slug) { try { A = (await api('agencia/' + slug)).agencia; } catch {} }
  if (A && !A.tours.some((t) => R.salidas(t, F).length)) F = hoy();
  pintar(); if (!A) return; cupos(); if (Q.get('t')) abrir(Q.get('t')); if (Q.get('r')) traer(Q.get('r').toUpperCase());
})();
