// Reglas que comparten el servidor y el celular: salidas disponibles y precios. Tours Vibras.
globalThis.REGLAS = {
  // Hora real de Colombia (UTC-5)
  ahora() { const d = new Date(Date.now() - 5 * 3600e3).toISOString(); return { fecha: d.slice(0, 10), hora: d.slice(11, 16) }; },
  sumar(f, n) { const d = new Date(f + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); },
  dia: (f) => new Date(f + 'T12:00:00Z').getUTCDay(),
  // Horas en que sale el tour ese día. [] = no sale. Una hora vacía ('') = hora por convenir.
  salidas(t, fecha) {
    const a = REGLAS.ahora();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha || '') || fecha < a.fecha) return [];
    if (!(t.dias || []).includes(REGLAS.dia(fecha)) || (t.bloqueos || []).includes(fecha)) return [];
    const horas = (t.horas || []).length ? t.horas : [''];
    const limite = Date.now() + (t.anticipacion || 0) * 3600e3;
    return horas.filter((h) => Date.parse(`${fecha}T${h || '23:59'}:00-05:00`) > limite);
  },
  cabe(t, n) { return !t.cupo || n <= t.cupo; },
  total(t, ad, ni, extras = []) {
    const n = ad + ni;
    const base = t.por === 'grupo' ? t.precio : ad * t.precio + ni * (t.precioNino || t.precio);
    return base + (t.extras || []).filter((e) => extras.includes(e.nombre)).reduce((s, e) => s + e.precio * (e.por === 'grupo' ? 1 : n), 0);
  },
};
