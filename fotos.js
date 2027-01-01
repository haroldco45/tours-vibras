// Fotos reales del banco. Si la copia local aún no está, la app usa la original de Wikimedia Commons.
const FOTOS = {
  rosario: ['Cocolise Isla Resort, Islas del Rosario (23938766464).jpg', 'Islas del Rosario'],
  rosario2: ['Cocolise Isla Resort, Islas del Rosario (23938741544).jpg', 'Islas del Rosario, muelle'],
  playa: ['012 Playa Blanca from the Boat.JPG', 'Playa Blanca desde el mar'],
  playa2: ['Vista de Playa Blanca - Isla Barú.jpg', 'Playa Blanca, Barú'],
  atardecer: ['Atardecer en Playa Blanca - Isla Barú.jpg', 'Atardecer en el mar'],
  peces: [null, 'Careteo entre peces'],
  sanfelipe: ['Castillo San Felipe de Barajas, Cartagena 14.jpg', 'Castillo San Felipe'],
  reloj: ['Puerta del Reloj, Cartagena 03.jpg', 'Torre del Reloj'],
  murallas: ['Baluarte de Santo Domingo CTG 11 2019 2152.jpg', 'Murallas'],
  calle: ['Cartagena, Colombia (5049256137).jpg', 'Balcones del centro'],
  getsemani: ['Plaza Trinidad, Getsemani Street Scene, Cartagena, Colombia (24503272541).jpg', 'Getsemaní'],
  noche: ['The Fernando Botero statue in the Plaza Santo Domingo, Night Scenes, Cartagena, Colombia (24172116103).jpg', 'Centro de noche'],
  palenqueras: ['Palenqueras CTG 11 2019 2504.jpg', 'Palenqueras'],
  popa: ['View of Cartagena from Convento de Santa Cruz de la Popa 01.jpg', 'Vista desde La Popa'],
  bahia: ['Bocagrande, Cartagena 02.jpg', 'Bocagrande y la bahía'],
  chiva: ['Bus chiva tradicional 02.jpg', 'Chiva'],
  totumo: ['Bahenní sopka El Totumo.jpg', 'Volcán del Totumo'],
  totumo2: ['Bahenní lázeň El Totumo.jpg', 'Baño de lodo en el Totumo'],
  boquilla: ['Boats in La Boquilla.jpg', 'Canoas en La Boquilla'],
};
document.addEventListener('error', (e) => {
  const i = e.target; if (i.tagName !== 'IMG') return;
  const m = /\/img\/([a-z0-9]+)\.jpg$/.exec(i.src);
  if (m && FOTOS[m[1]] && FOTOS[m[1]][0]) i.src = 'https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(FOTOS[m[1]][0]) + '?width=960';
  else i.style.visibility = 'hidden';
}, true);
