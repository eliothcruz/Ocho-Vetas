'use strict';
// ============================================================
// DATOS DEL JUEGO: aquí se ajustan números, objetos y enemigos.
// ============================================================

// Multiplicador de poder por nivel (1 a 8).
G.LV = [1, 1.35, 1.8, 2.4, 3.2, 4.2, 5.5, 7.2];

G.SLOTS = ['arma', 'mano', 'cabeza', 'pecho', 'guantes', 'pies', 'capa', 'anillo', 'amuleto', 'talisman'];
G.SLOT_NAMES = { arma: 'Arma', mano: 'Mano izquierda', cabeza: 'Cabeza', pecho: 'Pecho', guantes: 'Guantes', pies: 'Pies', capa: 'Capa', anillo: 'Anillo', amuleto: 'Amuleto', talisman: 'Talismán' };
// Calidad: los objetos de la segunda dimensión pueden salir Ascendidos (★), con números 50% más altos.
G.QM = [1, 1.5, 2, 2.6];                                   // cuánto multiplica cada calidad
G.QN = ['', 'Ascendido', 'Abisal', 'Primordial'];          // 1 estrella, 2 y 3
G.QC = ['', '#7fd8f0', '#b78cff', '#ff5a7a'];
G.UCOL = '#ff4d6d';                                         // color de los objetos únicos

// ---------- Materiales ----------
// c = [color base, brillo, sombra]. w(p) = texto del poder en armas (p = potencia según rareza).
// a(L) = texto del efecto en armadura/accesorios (L = multiplicador de nivel).
G.MATS = [
  { name: 'Hierro', ws: 'Pega más duro', as: 'Armadura reforzada', c: ['#9aa3ad', '#d9dfe4', '#5f6770'],
    w: function () { return 'Golpe firme: +15% de daño. Sin poder especial.'; },
    a: function () { return '+25% a la armadura de esta pieza.'; } },
  { name: 'Bronce', ws: 'Empuja y aturde', as: 'Da más vida', c: ['#c07a3a', '#eab070', '#7a4a20'],
    w: function (p) { return 'Embate: empuja con fuerza y aturde ' + (0.35 * Math.sqrt(p)).toFixed(2) + ' s.'; },
    a: function (L) { return '+' + Math.round(10 * L) + ' de vida.'; } },
  { name: 'Plata', ws: 'Roba vida al golpear', as: 'Regenera vida', c: ['#cfd8e8', '#ffffff', '#8a94aa'],
    w: function (p) { return 'Sanguijuela: te cura el ' + (4 * p).toFixed(1) + '% del daño que haces.'; },
    a: function (L) { return '+' + (0.4 * Math.sqrt(L)).toFixed(1) + ' de vida por segundo.'; } },
  { name: 'Jade', ws: 'Envenena', as: 'Envenena a quien te pega', c: ['#3fbf7f', '#9ff0c0', '#1f7a4f'],
    w: function (p) { return 'Veneno: ' + Math.round(35 * p) + '% del golpe por segundo durante 3 s.'; },
    a: function (L) { return 'Quien te golpea queda envenenado (' + Math.round(3 * L) + '/s).'; } },
  { name: 'Oro', ws: 'Onda expansiva', as: 'Da más suerte', c: ['#f2c230', '#fff0a0', '#a87a10'],
    w: function (p) { return 'Onda expansiva: cada golpe estalla y hace ' + Math.round(45 * p) + '% del daño alrededor.'; },
    a: function () { return '+8% de suerte.'; } },
  { name: 'Fulgurita', ws: 'Rayo en cadena', as: 'Te hace más rápido', c: ['#b070ff', '#e8d0ff', '#6a30c0'],
    w: function (p) { return 'Rayo en cadena: salta a ' + (2 + Math.floor(p)) + ' enemigos cercanos (' + Math.round(40 * p) + '% del daño).'; },
    a: function () { return '+4% de velocidad de movimiento.'; } },
  { name: 'Escarcha', ws: 'Ralentiza y congela', as: 'Frena a quien te pega', c: ['#7fd8f0', '#e8fbff', '#3a90b8'],
    w: function (p) { return 'Hielo: ralentiza 2 s y tiene ' + Math.round(12 * p) + '% de probabilidad de congelar.'; },
    a: function () { return 'Quien te golpea queda ralentizado.'; } },
  { name: 'Obsidiana', ws: 'Prende fuego', as: 'Quema a quien te pega', c: ['#3a2a4a', '#ff6a2a', '#1a1024'],
    w: function (p) { return 'Fuego: quema ' + Math.round(50 * p) + '% del golpe por segundo y ataca 25% más rápido.'; },
    a: function (L) { return 'Quien te golpea se quema (' + Math.round(4 * L) + '/s).'; } }
];

// ---------- Rarezas ----------
// mult = multiplicador de números. aff = cuántos atributos extra trae.
G.RARS = [
  { name: 'Común', c: '#b9b9c4', mult: 1, aff: 0 },
  { name: 'Poco común', c: '#4ade80', mult: 1.15, aff: 1 },
  { name: 'Raro', c: '#4aa8ff', mult: 1.32, aff: 2 },
  { name: 'Épico', c: '#c070ff', mult: 1.55, aff: 3 },
  { name: 'Legendario', c: '#ffa530', mult: 1.85, aff: 4 }
];
// Pesos base de cada rareza al soltar un objeto (de 1000).
G.RAR_W = [600, 270, 100, 25, 5];

// ---------- Objetos base ----------
// Armas cuerpo a cuerpo: dmg, cd (segundos entre golpes), range, arc (radianes), kb (empuje).
// Armas a distancia: pspd (velocidad), prange (alcance), n (proyectiles), spread, pierce, etc.
G.BASES = {
  espada:   { name: 'Espada', slot: 'arma', kind: 'melee', dmg: 12, cd: 0.38, range: 30, arc: 1.9, kb: 60, desc: 'Equilibrada: buen alcance y buen ritmo.' },
  mandoble: { name: 'Mandoble', slot: 'arma', kind: 'melee', dmg: 26, cd: 0.8, range: 38, arc: 2.6, kb: 120, desc: 'Lento, pero barre a varios enemigos a la vez.' },
  daga:     { name: 'Daga', slot: 'arma', kind: 'melee', dmg: 7, cd: 0.2, range: 22, arc: 1.2, kb: 20, crit: 15, desc: 'Rapidísima y corta. +15% de crítico.' },
  hacha:    { name: 'Hacha', slot: 'arma', kind: 'melee', dmg: 18, cd: 0.55, range: 28, arc: 2.2, kb: 90, critMul: 3, desc: 'Sus críticos hacen triple daño.' },
  martillo: { name: 'Martillo', slot: 'arma', kind: 'melee', dmg: 30, cd: 1, range: 30, arc: 2, kb: 200, stun: 0.6, desc: 'Muy lento. Aturde y manda a volar.' },
  lanza:    { name: 'Lanza', slot: 'arma', kind: 'melee', dmg: 14, cd: 0.45, range: 50, arc: 0.6, kb: 80, desc: 'Alcance enorme en línea recta.' },
  guadana:  { name: 'Guadaña', slot: 'arma', kind: 'melee', dmg: 16, cd: 0.7, range: 34, arc: 6.3, kb: 50, desc: 'Golpea en círculo completo a tu alrededor.' },
  maza:     { name: 'Maza', slot: 'arma', kind: 'melee', dmg: 15, cd: 0.5, range: 26, arc: 1.8, kb: 110, stun: 0.25, desc: 'Golpes pesados que aturden un instante.' },
  sable:    { name: 'Sable', slot: 'arma', kind: 'melee', dmg: 10, cd: 0.3, range: 28, arc: 2.4, kb: 40, desc: 'Rápido y de abanico amplio.' },
  estoque:  { name: 'Estoque', slot: 'arma', kind: 'melee', dmg: 11, cd: 0.34, range: 36, arc: 0.7, kb: 30, crit: 20, desc: 'Estocada larga y fina. +20% de crítico.' },
  katana:   { name: 'Katana', slot: 'arma', kind: 'melee', dmg: 15, cd: 0.42, range: 32, arc: 2, kb: 50, crit: 8, critMul: 2.5, desc: '+8% de crítico y sus críticos pegan ×2.5.' },
  alabarda: { name: 'Alabarda', slot: 'arma', kind: 'melee', dmg: 22, cd: 0.75, range: 46, arc: 2.2, kb: 110, desc: 'Barre lejos y pesado.' },
  latigo:   { name: 'Látigo', slot: 'arma', kind: 'melee', dmg: 9, cd: 0.4, range: 58, arc: 0.9, kb: -70, desc: 'Alcance enorme. Jala a los enemigos hacia ti.' },
  garras:   { name: 'Garras', slot: 'arma', kind: 'melee', dmg: 5, cd: 0.15, range: 20, arc: 1.6, kb: 10, desc: 'Lo más rápido que hay. Muy cortas.' },
  garrote:  { name: 'Garrote', slot: 'arma', kind: 'melee', dmg: 20, cd: 0.62, range: 27, arc: 2, kb: 150, stun: 0.35, desc: 'Tosco: empuja mucho y aturde.' },
  tridente: { name: 'Tridente', slot: 'arma', kind: 'melee', dmg: 17, cd: 0.55, range: 48, arc: 0.8, kb: 90, crit: 5, desc: 'Largo y pesado. +5% de crítico.' },
  hoz:      { name: 'Hoz', slot: 'arma', kind: 'melee', dmg: 8, cd: 0.24, range: 24, arc: 2.8, kb: 20, desc: 'Rápida y de abanico muy amplio.' },
  mangual:  { name: 'Mangual', slot: 'arma', kind: 'melee', dmg: 24, cd: 0.9, range: 30, arc: 6.3, kb: 130, stun: 0.3, desc: 'Gira completo a tu alrededor y aturde.' },
  vara:     { name: 'Vara', slot: 'arma', kind: 'melee', dmg: 9, cd: 0.28, range: 40, arc: 3, kb: 100, desc: 'Larga y rápida: aparta a todos los que te rodean.' },
  // hits = golpes por ataque. exec = multiplica el daño contra enemigos con menos de 30% de vida.
  // first = multiplica el daño contra enemigos con la vida completa.
  gemelas:  { name: 'Espadas gemelas', slot: 'arma', kind: 'melee', dmg: 6, cd: 0.3, range: 26, arc: 2.2, kb: 30, hits: 2, desc: 'Cada ataque golpea dos veces.' },
  verdugo:  { name: 'Hacha de verdugo', slot: 'arma', kind: 'melee', dmg: 22, cd: 0.8, range: 30, arc: 2, kb: 100, exec: 2, desc: 'Doble daño a los enemigos con menos de 30% de vida.' },
  alfanje:  { name: 'Alfanje', slot: 'arma', kind: 'melee', dmg: 13, cd: 0.4, range: 29, arc: 2.1, kb: 50, first: 2, desc: 'Doble daño contra un enemigo con la vida completa.' },
  cadena:   { name: 'Cadena', slot: 'arma', kind: 'melee', dmg: 11, cd: 0.6, range: 52, arc: 6.3, kb: 40, desc: 'Gira completa y muy lejos, pero pega poco.' },
  punal:    { name: 'Puñal', slot: 'arma', kind: 'melee', dmg: 5, cd: 0.18, range: 20, arc: 1.2, kb: 10, crit: 25, critMul: 2.5, desc: '+25% de crítico y sus críticos pegan ×2.5.' },
  mazo:     { name: 'Mazo de guerra', slot: 'arma', kind: 'melee', dmg: 36, cd: 1.2, range: 32, arc: 2.4, kb: 220, stun: 0.8, desc: 'El más lento y el que más pega. Aturde casi un segundo.' },
  pico:     { name: 'Pico', slot: 'arma', kind: 'melee', dmg: 16, cd: 0.6, range: 24, arc: 1, kb: 60, crit: 12, critMul: 3.5, desc: '+12% de crítico y sus críticos pegan ×3.5.' },

  arco:      { name: 'Arco', slot: 'arma', kind: 'ranged', dmg: 13, cd: 0.45, pspd: 330, prange: 260, pk: 'arrow', desc: 'Flechas rápidas a larga distancia.' },
  ballesta:  { name: 'Ballesta', slot: 'arma', kind: 'ranged', dmg: 34, cd: 1.1, pspd: 480, prange: 320, pierce: 3, pk: 'arrow', desc: 'Lenta. Su virote atraviesa hasta 4 enemigos.' },
  baston:    { name: 'Bastón', slot: 'arma', kind: 'ranged', dmg: 20, cd: 0.85, pspd: 200, prange: 220, explode: 34, pk: 'orb', pr: 4, desc: 'Lanza un orbe que explota en área.' },
  varita:    { name: 'Varita', slot: 'arma', kind: 'ranged', dmg: 6, cd: 0.22, pspd: 240, prange: 230, homing: true, pk: 'spark', desc: 'Chispas débiles que persiguen al enemigo.' },
  cuchillas: { name: 'Cuchillas', slot: 'arma', kind: 'ranged', dmg: 6, cd: 0.5, n: 3, spread: 0.3, pspd: 300, prange: 150, pk: 'knife', desc: 'Lanza 3 cuchillas en abanico.' },
  disco:     { name: 'Disco', slot: 'arma', kind: 'ranged', dmg: 14, cd: 0.7, pspd: 260, prange: 280, boom: true, pk: 'disc', pr: 4, desc: 'Va y regresa, golpeando en ambos sentidos.' },
  trabuco:   { name: 'Trabuco', slot: 'arma', kind: 'ranged', dmg: 6, cd: 1, n: 6, spread: 0.55, pspd: 380, prange: 110, kb: 100, pk: 'pellet', pr: 2, desc: 'Escopetazo de 6 postas. Brutal de cerca.' },
  honda:     { name: 'Honda', slot: 'arma', kind: 'ranged', dmg: 9, cd: 0.3, pspd: 300, prange: 200, kb: 60, bounce: 1, pk: 'stone', desc: 'Piedras rápidas que rebotan a otro enemigo.' },
  arcolargo: { name: 'Arco largo', slot: 'arma', kind: 'ranged', dmg: 24, cd: 0.9, pspd: 420, prange: 380, crit: 10, pk: 'arrow', desc: 'Lento y de alcance enorme. +10% de crítico.' },
  jabalina:  { name: 'Jabalina', slot: 'arma', kind: 'ranged', dmg: 28, cd: 0.95, pspd: 340, prange: 240, pierce: 5, pk: 'arrow', pr: 4, desc: 'Atraviesa a todos los que toca.' },
  cerbatana: { name: 'Cerbatana', slot: 'arma', kind: 'ranged', dmg: 4, cd: 0.16, pspd: 360, prange: 200, pk: 'pellet', pr: 2, desc: 'Dardos débiles a toda velocidad.' },
  bombas:    { name: 'Bombas', slot: 'arma', kind: 'ranged', dmg: 26, cd: 1.2, pspd: 170, prange: 130, explode: 50, pk: 'orb', pr: 4, desc: 'Explosión enorme a corta distancia.' },
  grimorio:  { name: 'Grimorio', slot: 'arma', kind: 'ranged', dmg: 8, cd: 0.5, n: 2, spread: 0.5, pspd: 210, prange: 240, homing: true, pk: 'spark', desc: 'Dos chispas que persiguen al enemigo.' },
  mosquete:  { name: 'Mosquete', slot: 'arma', kind: 'ranged', dmg: 40, cd: 1.5, pspd: 560, prange: 340, kb: 140, pk: 'pellet', pr: 3, desc: 'Un solo disparo brutal. Tarda en recargar.' },
  arcocorto: { name: 'Arco corto', slot: 'arma', kind: 'ranged', dmg: 7, cd: 0.24, pspd: 300, prange: 190, pk: 'arrow', desc: 'Flechas débiles, una tras otra.' },
  tomahawk:  { name: 'Hacha arrojadiza', slot: 'arma', kind: 'ranged', dmg: 16, cd: 0.6, pspd: 260, prange: 180, pierce: 1, bounce: 1, pk: 'knife', pr: 4, desc: 'Atraviesa a un enemigo y rebota a otro.' },
  shuriken:  { name: 'Estrellas', slot: 'arma', kind: 'ranged', dmg: 4, cd: 0.45, n: 5, spread: 1, pspd: 320, prange: 130, pk: 'knife', desc: 'Cinco estrellas en un abanico enorme.' },
  cetro:     { name: 'Cetro', slot: 'arma', kind: 'ranged', dmg: 15, cd: 0.8, pspd: 180, prange: 260, pierce: 6, pk: 'orb', pr: 5, desc: 'Un orbe lento que atraviesa todo a su paso.' },
  repetidora: { name: 'Ballesta de repetición', slot: 'arma', kind: 'ranged', dmg: 9, cd: 0.7, n: 3, spread: 0.08, pspd: 420, prange: 280, pk: 'arrow', desc: 'Tres virotes casi juntos.' },
  buscador:  { name: 'Orbe buscador', slot: 'arma', kind: 'ranged', dmg: 18, cd: 1, pspd: 150, prange: 300, homing: true, explode: 30, pk: 'orb', pr: 4, desc: 'Persigue al enemigo y explota.' },
  chakram:   { name: 'Chakram', slot: 'arma', kind: 'ranged', dmg: 10, cd: 0.6, n: 2, spread: 0.5, pspd: 300, prange: 240, boom: true, pk: 'disc', pr: 4, desc: 'Dos aros que van y regresan.' },
  arpon:     { name: 'Arpón', slot: 'arma', kind: 'ranged', dmg: 20, cd: 0.9, pspd: 400, prange: 260, kb: -160, pk: 'arrow', pr: 4, desc: 'Jala hacia ti al enemigo que toca.' },
  rayo:      { name: 'Vara de rayos', slot: 'arma', kind: 'ranged', dmg: 3, cd: 0.1, pspd: 500, prange: 150, pk: 'spark', desc: 'Un chorro de chispas: diez por segundo, a corta distancia.' },
  canon:     { name: 'Cañón de mano', slot: 'arma', kind: 'ranged', dmg: 30, cd: 1.6, pspd: 300, prange: 200, explode: 60, kb: 150, pk: 'orb', pr: 5, desc: 'La explosión más grande. Muy lento.' },
  boleadoras: { name: 'Boleadoras', slot: 'arma', kind: 'ranged', dmg: 10, cd: 0.7, pspd: 280, prange: 200, stun: 0.8, pk: 'stone', pr: 4, desc: 'Aturde casi un segundo a quien toca.' },

  capucha:   { name: 'Capucha', slot: 'cabeza', arm: 3, mov: 2 },
  casco:     { name: 'Casco', slot: 'cabeza', arm: 6 },
  yelmo:     { name: 'Yelmo', slot: 'cabeza', arm: 9, mov: -2 },
  tunica:    { name: 'Túnica', slot: 'pecho', arm: 5, hp: 10, mov: 3 },
  cota:      { name: 'Cota', slot: 'pecho', arm: 10, hp: 15 },
  coraza:    { name: 'Coraza', slot: 'pecho', arm: 15, hp: 20, mov: -3 },
  sandalias: { name: 'Sandalias', slot: 'pies', arm: 2, mov: 5 },
  botas:     { name: 'Botas', slot: 'pies', arm: 4, mov: 2 },
  grebas:    { name: 'Grebas', slot: 'pies', arm: 7, mov: -1 },
  sombrero:  { name: 'Sombrero', slot: 'cabeza', arm: 2, luck: 5 },
  corona:    { name: 'Corona', slot: 'cabeza', arm: 4, powerPct: 10 },
  mascara:   { name: 'Máscara', slot: 'cabeza', arm: 3, critPct: 4 },
  jubon:     { name: 'Jubón', slot: 'pecho', arm: 7, spdPct: 4 },
  escamas:   { name: 'Cota de escamas', slot: 'pecho', arm: 12, hp: 10, block: 3 },
  escarpes:  { name: 'Escarpes', slot: 'pies', arm: 5, mov: 3, critPct: 2 },
  tiara:     { name: 'Tiara', slot: 'cabeza', regen: 0.6, luck: 3 },
  cuernos:   { name: 'Casco con cuernos', slot: 'cabeza', arm: 7, dmgPct: 3 },
  turbante:  { name: 'Turbante', slot: 'cabeza', arm: 2, spdPct: 4 },
  peto:      { name: 'Peto de cuero', slot: 'pecho', arm: 6, mov: 2, critPct: 2 },
  tabardo:   { name: 'Tabardo', slot: 'pecho', arm: 8, luck: 4 },
  placas:    { name: 'Armadura de placas', slot: 'pecho', arm: 18, hp: 25, mov: -5 },
  zapatillas: { name: 'Zapatillas', slot: 'pies', arm: 1, mov: 7 },
  espuelas:  { name: 'Botas con espuelas', slot: 'pies', arm: 5, dmgPct: 3 },
  // mano izquierda: escudos. block = probabilidad de bloquear un golpe por completo.
  rodela:    { name: 'Rodela', slot: 'mano', arm: 3, block: 6 },
  escudo:    { name: 'Escudo', slot: 'mano', arm: 6, block: 10 },
  paves:     { name: 'Pavés', slot: 'mano', arm: 10, block: 15, mov: -3 },
  broquel:   { name: 'Broquel', slot: 'mano', arm: 2, block: 4, spdPct: 4 },
  torre:     { name: 'Escudo torre', slot: 'mano', arm: 14, block: 20, mov: -6 },
  guantes:      { name: 'Guantes', slot: 'guantes', arm: 1, spdPct: 5 },
  guanteletes:  { name: 'Guanteletes', slot: 'guantes', arm: 4, dmgPct: 4 },
  manoplas:     { name: 'Manoplas', slot: 'guantes', arm: 6, critPct: 3 },
  mitones:      { name: 'Mitones', slot: 'guantes', arm: 2, luck: 4 },
  garfios:      { name: 'Guantes de garfio', slot: 'guantes', arm: 3, leechPct: 1.5 },
  capa:      { name: 'Capa', slot: 'capa', mov: 4 },
  capote:    { name: 'Capote', slot: 'capa', hp: 20, regen: 0.5 },
  manto:     { name: 'Manto', slot: 'capa', arm: 2, luck: 6 },
  estola:    { name: 'Estola', slot: 'capa', powerPct: 8 },
  pieles:    { name: 'Capa de pieles', slot: 'capa', arm: 4, hp: 15 },

  anillo:    { name: 'Anillo', slot: 'anillo', dmgPct: 6 },
  amuleto:   { name: 'Amuleto', slot: 'amuleto', hp: 15 },
  talisman:  { name: 'Talismán', slot: 'talisman', luck: 10 },
  sortija:   { name: 'Sortija', slot: 'anillo', critPct: 5 },
  sello:     { name: 'Sello', slot: 'anillo', hp: 25 },
  collar:    { name: 'Collar', slot: 'amuleto', regen: 0.8 },
  medallon:  { name: 'Medallón', slot: 'amuleto', powerPct: 12 },
  fetiche:   { name: 'Fetiche', slot: 'talisman', leechPct: 2 },
  herradura: { name: 'Herradura', slot: 'talisman', luck: 14, mov: 2 },
  alianza:   { name: 'Alianza', slot: 'anillo', regen: 0.6, hp: 10 },
  ojo:       { name: 'Ojo de cristal', slot: 'amuleto', critPct: 4, luck: 4 }
};
G.BASE_KEYS = Object.keys(G.BASES);
G.WPN_KEYS = G.BASE_KEYS.filter(function (k) { return G.BASES[k].slot === 'arma'; });
G.ARM_KEYS = G.BASE_KEYS.filter(function (k) { const s = G.BASES[k].slot; return s === 'cabeza' || s === 'pecho' || s === 'pies' || s === 'mano' || s === 'guantes' || s === 'capa'; });
G.ACC_KEYS = G.BASE_KEYS.filter(function (k) { const s = G.BASES[k].slot; return s === 'anillo' || s === 'amuleto' || s === 'talisman'; });
// Sin arma equipada se pelea a puños.
G.FIST = { name: 'Puños', slot: 'arma', kind: 'melee', dmg: 4, cd: 0.4, range: 18, arc: 1.6, kb: 30 };

// ---------- Atributos extra (afijos) ----------
// scale: cuánto crece con el nivel del objeto (exponente sobre G.LV).
G.AFFIXES = {
  dmg:   { stat: 'dmg', min: 5, max: 25, title: 'de la Furia', fmt: function (v) { return '+' + v + '% de daño'; } },
  spd:   { stat: 'spd', min: 4, max: 18, title: 'del Vendaval', fmt: function (v) { return '+' + v + '% de velocidad de ataque'; } },
  crit:  { stat: 'crit', min: 3, max: 15, title: 'del Verdugo', fmt: function (v) { return '+' + v + '% de probabilidad de crítico'; } },
  hp:    { stat: 'maxHp', min: 10, max: 45, scale: 1, title: 'del Titán', fmt: function (v) { return '+' + v + ' de vida'; } },
  arm:   { stat: 'arm', min: 2, max: 9, scale: 1, title: 'del Baluarte', fmt: function (v) { return '+' + v + ' de armadura'; } },
  mov:   { stat: 'mov', min: 3, max: 10, title: 'del Lobo', fmt: function (v) { return '+' + v + '% de velocidad de movimiento'; } },
  luck:  { stat: 'luck', min: 5, max: 30, title: 'del Trébol', fmt: function (v) { return '+' + v + '% de suerte'; } },
  leech: { stat: 'leech', min: 1, max: 5, title: 'del Vampiro', fmt: function (v) { return '+' + v + '% de robo de vida'; } },
  regen: { stat: 'regen', min: 0.5, max: 2.5, scale: 0.5, dec: true, title: 'del Manantial', fmt: function (v) { return '+' + v + ' de vida por segundo'; } },
  power: { stat: 'power', min: 10, max: 40, title: 'del Alquimista', fmt: function (v) { return '+' + v + '% al poder del material'; } }
};
G.AFFIX_KEYS = Object.keys(G.AFFIXES);

// ---------- Enemigos ----------
// ai: melee | charger | ranged | brute | boss. pack = [mín, máx] por grupo.
// held = [tipo de arma, material] que se le dibuja en la mano (solo es apariencia).
// big = el jefe tiene cuerpo propio, dibujado aparte (lord, queen o warden).
// en = cómo se llama su versión élite. heldE = el arma que trae el élite.
const SKIN = '#e8b890';
G.ENEMIES = {
  limo:     { name: 'Limo', en: 'Limo rey', pl: 'Limos', tpl: 'slime', pal: { b: '#5fcf5f', w: '#c8ffc8', e: '#12301a' }, hp: 26, dmg: 6, spd: 36, ai: 'melee', range: 10, cd: 1.1, wind: 0.35, aggro: 80, leash: 180, xp: 6, r: 6, pack: [2, 3] },
  limot:    { name: 'Limo tóxico', en: 'Limo pestilente', pl: 'Limos tóxicos', tpl: 'slime', pal: { b: '#a05fd0', w: '#e8c8ff', e: '#24103a' }, hp: 34, dmg: 8, spd: 42, ai: 'melee', range: 10, cd: 1, wind: 0.35, aggro: 90, leash: 190, xp: 8, r: 6, pack: [2, 4] },
  lobo:     { name: 'Lobo', en: 'Lobo alfa', pl: 'Lobos', beast: 'lobo', tpl: 'wolf', pal: { b: '#8a8a96', e: '#ffd84a', w: '#c8c8d0' }, hp: 30, dmg: 8, spd: 62, ai: 'charger', aggro: 110, leash: 240, xp: 9, r: 6, pack: [2, 3] },
  bandido:  { name: 'Bandido', en: 'Capitán bandido', heldE: ['sable', 4], pl: 'Bandidos', tpl: 'human', held: ['espada', 0], head: 'mask', pal: { h: '#a83232', b: '#6a5a48', d: '#3a3028', l: '#4a4038', s: SKIN }, hp: 44, dmg: 9, spd: 50, ai: 'melee', range: 13, cd: 0.9, wind: 0.4, aggro: 100, leash: 230, xp: 12, r: 6, pack: [2, 3], flee: true },
  arquero:  { name: 'Bandido arquero', en: 'Arquero veterano', heldE: ['arcolargo', 4], pl: 'Bandidos arqueros', tpl: 'human', held: ['arco', 1], pal: { h: '#3a7a3a', b: '#4a5a3a', d: '#2a3020', l: '#3a4030', s: SKIN }, hp: 30, dmg: 8, spd: 46, ai: 'ranged', keep: 95, cd: 1.7, wind: 0.45, pspd: 150, aggro: 130, leash: 240, xp: 12, r: 6, pack: [1, 2], pc: '#e8d8a0' },
  osario:   { name: 'Osario', en: 'Osario guardián', heldE: ['alabarda', 2], pl: 'Osarios', tpl: 'human', held: ['hacha', 0], head: 'skull', pal: { h: '#e8e8d8', b: '#6a5a70', d: '#3a3040', l: '#c8c8b8', s: '#e8e8d8', a: '#e8e8d8' }, hp: 50, dmg: 10, spd: 48, ai: 'melee', range: 13, cd: 0.9, wind: 0.38, aggro: 105, leash: 230, xp: 14, r: 6, pack: [2, 3] },
  brujo:    { name: 'Brujo', en: 'Archibrujo', heldE: ['baston', 7], pl: 'Brujos', tpl: 'human', held: ['baston', 5], head: 'hat', pal: { h: '#6a3aa8', b: '#4a2a78', d: '#f2c230', l: '#3a2060', s: '#b8e0b0' }, hp: 36, dmg: 9, spd: 42, ai: 'ranged', keep: 105, cd: 2.2, wind: 0.6, pspd: 95, n: 3, spread: 0.5, aggro: 135, leash: 240, xp: 16, r: 6, pack: [1, 2], pc: '#d070ff' },
  bruto:    { name: 'Bruto', en: 'Bruto carnicero', heldE: ['martillo', 4], pl: 'Brutos', tpl: 'human', held: ['martillo', 0], scale: 1.5, pal: { h: '#d8a070', b: '#7a2a2a', d: '#2a1a1a', l: '#4a3a30', s: '#d8a070' }, hp: 130, dmg: 16, spd: 34, ai: 'brute', range: 20, slam: 20, cd: 1.6, wind: 0.75, aggro: 100, leash: 230, xp: 28, r: 9, pack: [1, 1] },
  cenizo:   { name: 'Saqueador de ceniza', en: 'Caudillo de ceniza', heldE: ['mandoble', 7], pl: 'Saqueadores de ceniza', tpl: 'human', held: ['hacha', 7], head: 'helm', pal: { h: '#3a3640', b: '#5a2a1a', d: '#ff6a2a', l: '#2a2630', s: '#c8a088', e: '#ff6a2a' }, hp: 52, dmg: 11, spd: 56, ai: 'melee', range: 13, cd: 0.8, wind: 0.35, aggro: 110, leash: 240, xp: 16, r: 6, pack: [2, 3] },
  espectro: { name: 'Espectro', en: 'Espectro aullante', pl: 'Espectros', tpl: 'ghost', pal: { b: '#b8c8e8', e: '#20203a' }, hp: 28, dmg: 10, spd: 60, ai: 'melee', ghost: true, range: 11, cd: 0.8, wind: 0.3, aggro: 120, leash: 250, xp: 14, r: 6, pack: [2, 3] },
  jefe:     { name: 'Señor del Yermo', big: 'lord', pl: 'Señor del Yermo', tpl: 'human', held: ['mandoble', 7], head: 'horns', scale: 2.3, pal: { h: '#1a1024', b: '#3a2a4a', d: '#ff6a2a', l: '#1a1024', s: '#ff8a3a', e: '#ffffff', y: '#e8e0c8' }, hp: 2500, dmg: 20, spd: 40, ai: 'boss', range: 26, slam: 26, cd: 1.4, wind: 0.8, aggro: 150, leash: 260, xp: 400, r: 14, boss: true, pc: '#ff8a3a' },
  // --- agregados en la Fase 2 ---
  jabali:   { name: 'Jabalí', en: 'Jabalí furioso', pl: 'Jabalíes', beast: 'jabali', tpl: 'boar', pal: { b: '#7a5a40', w: '#f0e8d0', e: '#1a1018' }, hp: 48, dmg: 10, spd: 54, ai: 'charger', aggro: 95, leash: 230, xp: 12, r: 7, pack: [1, 2] },
  ciervo:   { name: 'Ciervo', pl: 'Ciervos', beast: 'ciervo', neutral: true, tpl: 'deer', pal: { b: '#b8875a', w: '#f0e0c8', e: '#1a1018', y: '#e8e0c8' }, hp: 36, dmg: 5, spd: 78, ai: 'skittish', aggro: 70, leash: 320, xp: 8, r: 6, pack: [1, 3] },
  arana:    { name: 'Araña', en: 'Araña matriarca', pl: 'Arañas', beast: 'arana', tpl: 'spider', pal: { b: '#3a3040', w: '#6a5a70', e: '#e83a3a' }, hp: 22, dmg: 7, spd: 66, ai: 'melee', range: 10, cd: 0.7, wind: 0.28, aggro: 100, leash: 220, xp: 8, r: 5, pack: [3, 5] },
  cazador:  { name: 'Cazador furtivo', en: 'Cazador veterano', heldE: ['mosquete', 4], pl: 'Cazadores furtivos', tpl: 'human', held: ['ballesta', 0], pal: { h: '#5a6a3a', b: '#5a4a34', d: '#2a2418', l: '#3a3428', s: SKIN }, hp: 40, dmg: 16, spd: 44, ai: 'ranged', keep: 120, cd: 2.6, wind: 0.7, pspd: 230, aggro: 150, leash: 250, xp: 16, r: 6, pack: [1, 2], pc: '#d8d8e0' },
  oso:      { name: 'Oso', en: 'Oso feroz', pl: 'Osos', beast: 'oso', tpl: 'bear', pal: { b: '#6a4a34', w: '#b8906a', e: '#1a1018' }, hp: 150, dmg: 15, spd: 46, ai: 'brute', range: 16, slam: 17, cd: 1.5, wind: 0.6, aggro: 80, leash: 220, xp: 26, r: 9, pack: [1, 1] },
  sapo:     { name: 'Sapo gigante', en: 'Sapo colosal', pl: 'Sapos gigantes', beast: 'sapo', tpl: 'toad', pal: { b: '#5a8a4a', w: '#d8e09a', e: '#1a1018' }, hp: 60, dmg: 12, spd: 40, ai: 'charger', aggro: 90, leash: 220, xp: 15, r: 7, pack: [1, 3] },
  golem:    { name: 'Gólem de obsidiana', en: 'Gólem antiguo', heldE: ['martillo', 7], pl: 'Gólems de obsidiana', tpl: 'human', head: 'helm', held: ['maza', 7], scale: 1.7, pal: { h: '#2a2034', b: '#3a2a4a', d: '#ff6a2a', l: '#1a1024', s: '#3a2a4a', e: '#ff6a2a' }, hp: 190, dmg: 20, spd: 30, ai: 'brute', range: 22, slam: 24, cd: 1.8, wind: 0.85, aggro: 100, leash: 230, xp: 36, r: 10, pack: [1, 1] },
  anima:    { name: 'Ánima ígnea', en: 'Ánima mayor', pl: 'Ánimas ígneas', tpl: 'ghost', ghost: true, pal: { b: '#ff8a4a', e: '#3a1008' }, hp: 30, dmg: 10, spd: 50, ai: 'ranged', keep: 100, cd: 1.5, wind: 0.4, pspd: 140, n: 2, spread: 0.3, aggro: 130, leash: 250, xp: 16, r: 6, pack: [1, 2], pc: '#ffb04a' },
  // --- enemigos complicados: aparecen sobre todo en calabozos, guaridas y ruinas ---
  // guard = su escudo detiene casi todo lo que le llega de frente, salvo mientras ataca o está aturdido.
  // blast = radio de su explosión. summon = a quién invoca. pool = charco que dejan sus disparos { r, t (segundos) }.
  // split = [en qué se divide al morir, cuántos]. keep = distancia que guarda.
  escudero:   { name: 'Escudero', pl: 'Escuderos', en: 'Escudero real', heldE: ['mandoble', 2], tpl: 'human', head: 'helm', held: ['espada', 0], guard: true, pal: { h: '#8a94aa', b: '#5a6a8a', d: '#f2c230', l: '#3a4458', s: SKIN, e: '#1a1018', a: '#8a94aa' }, hp: 70, dmg: 12, spd: 40, ai: 'melee', range: 14, cd: 1.1, wind: 0.55, aggro: 105, leash: 230, xp: 20, r: 6, pack: [1, 2] },
  mecha:      { name: 'Mechero', pl: 'Mecheros', en: 'Mechero loco', tpl: 'human', head: 'mask', held: ['bombas', 0], pal: { h: '#3a3030', b: '#a83a1a', d: '#ffd84a', l: '#3a2a20', s: SKIN }, hp: 22, dmg: 24, spd: 78, ai: 'bomber', blast: 30, wind: 0.75, aggro: 120, leash: 260, xp: 14, r: 6, pack: [1, 3] },
  nigromante: { name: 'Nigromante', pl: 'Nigromantes', en: 'Gran nigromante', heldE: ['cetro', 7], tpl: 'human', head: 'hat', held: ['cetro', 3], pal: { h: '#2a2a3a', b: '#3a2a4a', d: '#7be07b', l: '#1a1a2a', s: '#c8d8c0' }, hp: 44, dmg: 9, spd: 40, ai: 'summoner', summon: 'esbirro', keep: 115, cd: 2.4, wind: 0.9, pspd: 110, aggro: 150, leash: 260, xp: 24, r: 6, pack: [1, 1], pc: '#7be07b' },
  esbirro:    { name: 'Esbirro', pl: 'Esbirros', tpl: 'human', head: 'skull', pal: { h: '#c8c8b8', b: '#4a4a40', d: '#2a2a24', l: '#a8a898', s: '#c8c8b8', a: '#c8c8b8' }, hp: 16, dmg: 6, spd: 58, ai: 'melee', range: 12, cd: 0.9, wind: 0.35, aggro: 200, leash: 400, xp: 0, r: 5, pack: [1, 1] },
  chaman:     { name: 'Chamán', pl: 'Chamanes', en: 'Chamán mayor', tpl: 'human', head: 'hat', held: ['baston', 3], pal: { h: '#3a7a4a', b: '#6a5a3a', d: '#e83a3a', l: '#4a3a2a', s: '#b8e0b0' }, hp: 40, dmg: 0, spd: 52, ai: 'healer', keep: 95, cd: 3.5, aggro: 140, leash: 260, xp: 22, r: 6, pack: [1, 1] },
  sombra:     { name: 'Acechasombras', pl: 'Acechasombras', en: 'Sombra maestra', heldE: ['punal', 7], tpl: 'human', head: 'mask', held: ['daga', 7], pal: { h: '#1a1420', b: '#2a2034', d: '#8a6ac0', l: '#1a1420', s: '#8a7a9a', e: '#c070ff' }, hp: 38, dmg: 14, spd: 60, ai: 'blink', cd: 3, wind: 0.6, aggro: 130, leash: 260, xp: 22, r: 6, pack: [1, 2] },
  escupidor:  { name: 'Escupidor', pl: 'Escupidores', en: 'Escupidor pútrido', tpl: 'toad', pal: { b: '#7a4a9a', w: '#d8c0f0', e: '#1a1018' }, hp: 46, dmg: 9, spd: 34, ai: 'ranged', keep: 110, cd: 2.2, wind: 0.5, pspd: 120, pool: { r: 20, t: 4 }, aggro: 140, leash: 240, xp: 18, r: 7, pack: [1, 2], pc: '#a05fd0' },
  limogrande: { name: 'Limo madre', pl: 'Limos madre', en: 'Limo ancestral', tpl: 'slime', scale: 1.6, split: ['limo', 2], pal: { b: '#3f9a4f', w: '#b8f0b8', e: '#0a2010' }, hp: 90, dmg: 9, spd: 30, ai: 'melee', range: 13, cd: 1.3, wind: 0.45, aggro: 85, leash: 190, xp: 16, r: 9, pack: [1, 1] },
  guardian: { name: 'Guardián del calabozo', big: 'warden', pl: 'Guardianes de calabozo', tpl: 'human', head: 'horns', held: ['alabarda', 4], scale: 1.9, pal: { h: '#3a3a44', b: '#5a2a2a', d: '#ffd84a', l: '#2a2a30', s: '#c8a088', e: '#ff3a3a', y: '#ffd84a' }, hp: 520, dmg: 17, spd: 44, ai: 'boss', range: 24, slam: 24, cd: 1.5, wind: 0.8, aggro: 170, leash: 420, xp: 150, r: 12, boss: true, mini: true, pc: '#ffb04a', pack: [1, 1] },
  // --- la segunda dimensión (El Reverso) ---
  limoab:    { name: 'Limo abisal', en: 'Limo del vacío', pl: 'Limos abisales', tpl: 'slime', pal: { b: '#3ad0c8', w: '#c8fff8', e: '#083a3a' }, hp: 30, dmg: 7, spd: 44, ai: 'melee', range: 10, cd: 1, wind: 0.32, aggro: 90, leash: 190, xp: 8, r: 6, pack: [2, 4] },
  acechador: { name: 'Acechador', en: 'Acechador alfa', pl: 'Acechadores', beast: 'acechador', tpl: 'wolf', pal: { b: '#5a3a7a', e: '#7affd0', w: '#9a7ac0' }, hp: 34, dmg: 9, spd: 70, ai: 'charger', aggro: 120, leash: 250, xp: 10, r: 6, pack: [2, 3] },
  cultista:  { name: 'Cultista', en: 'Sumo cultista', heldE: ['baston', 5], pl: 'Cultistas', tpl: 'human', head: 'hat', held: ['baston', 6], pal: { h: '#2a6a7a', b: '#1a3a5a', d: '#7fd8f0', l: '#14283a', s: '#c8b8e0' }, hp: 38, dmg: 9, spd: 44, ai: 'ranged', keep: 105, cd: 2, wind: 0.55, pspd: 105, n: 3, spread: 0.5, aggro: 140, leash: 250, xp: 16, r: 6, pack: [1, 2], pc: '#7fd8f0' },
  vigia:     { name: 'Vigía', en: 'Vigía mayor', heldE: ['arcolargo', 6], pl: 'Vigías', tpl: 'human', head: 'helm', held: ['ballesta', 2], pal: { h: '#8a94aa', b: '#4a3a6a', d: '#cfd8e8', l: '#2a2440', s: '#c8b8e0', e: '#7affd0' }, hp: 42, dmg: 16, spd: 44, ai: 'ranged', keep: 125, cd: 2.4, wind: 0.65, pspd: 240, aggro: 155, leash: 260, xp: 18, r: 6, pack: [1, 2], pc: '#e8e8ff' },
  caballero: { name: 'Caballero hueco', en: 'Caballero maldito', heldE: ['alabarda', 6], pl: 'Caballeros huecos', tpl: 'human', head: 'helm', held: ['mandoble', 6], pal: { h: '#6a7a9a', b: '#3a4a6a', d: '#7fd8f0', l: '#2a3450', s: '#6a7a9a', e: '#7fd8f0' }, hp: 62, dmg: 12, spd: 52, ai: 'melee', range: 15, cd: 0.9, wind: 0.4, aggro: 115, leash: 240, xp: 18, r: 6, pack: [2, 3] },
  coloso:    { name: 'Coloso', en: 'Coloso antiguo', heldE: ['martillo', 7], pl: 'Colosos', tpl: 'human', head: 'skull', held: ['martillo', 5], scale: 1.7, pal: { h: '#d8d0f0', b: '#4a2a6a', d: '#b070ff', l: '#2a1840', s: '#d8d0f0', a: '#6a4a9a' }, hp: 200, dmg: 20, spd: 32, ai: 'brute', range: 22, slam: 24, cd: 1.7, wind: 0.8, aggro: 105, leash: 230, xp: 38, r: 10, pack: [1, 1] },
  fatuo:     { name: 'Fuego fatuo', en: 'Fuego fatuo mayor', pl: 'Fuegos fatuos', tpl: 'ghost', ghost: true, pal: { b: '#7affd0', e: '#083a2a' }, hp: 28, dmg: 10, spd: 58, ai: 'ranged', keep: 95, cd: 1.3, wind: 0.35, pspd: 150, n: 2, spread: 0.35, aggro: 130, leash: 250, xp: 16, r: 6, pack: [2, 3], pc: '#7affd0' },
  reina:     { name: 'Reina del Reverso', big: 'queen', pl: 'Reina del Reverso', tpl: 'human', head: 'horns', held: ['guadana', 6], scale: 2.4, pal: { h: '#e8f4ff', b: '#2a4a7a', d: '#7fd8f0', l: '#1a2a4a', s: '#c8e0ff', e: '#ff5ad0', y: '#7fd8f0' }, hp: 2800, dmg: 22, spd: 44, ai: 'boss', range: 26, slam: 26, cd: 1.3, wind: 0.75, aggro: 150, leash: 260, xp: 500, r: 14, boss: true, pc: '#7fd8f0', pack: [1, 1] }
};

// ---------- Mundos y zonas ----------
// Cada mundo tiene una zona segura (índice 0) y 4 zonas de dos niveles cada una.
// spawn = [tipo de enemigo, peso]. mats = peso de cada uno de los 8 materiales al soltar botín.
// dens = qué bestias domables puede haber en las guaridas de la zona.
// pal = colores del suelo y la vegetación (null = los normales). shroom = hongos gigantes en vez de árboles.
G.WORLDS = [
  { name: 'Las Ocho Vetas', seed: 8, camp: true, boss: 'jefe', pal: null,
    zones: [
      { name: 'Campamento', sub: 'Zona segura' },
      { name: 'Pradera del Alba', sub: 'Niveles 1-2', dens: ['lobo', 'jabali', 'ciervo'], spawn: [['limo', 5], ['lobo', 3], ['bandido', 2], ['jabali', 2], ['ciervo', 2], ['limogrande', 1]], mats: [50, 34, 8, 6, 1.2, 0.5, 0.2, 0.1], camp: ['bandido', 'arquero'] },
      { name: 'Bosque Susurrante', sub: 'Niveles 3-4', dens: ['lobo', 'arana', 'oso', 'ciervo'], spawn: [['lobo', 3], ['bandido', 4], ['arquero', 2], ['arana', 3], ['cazador', 2], ['oso', 1], ['ciervo', 1], ['limo', 1], ['limogrande', 1], ['escudero', 1], ['mecha', 1]], mats: [22, 22, 24, 22, 5, 3, 1.5, 0.5], camp: ['bandido', 'cazador'] },
      { name: 'Ciénaga Marchita', sub: 'Niveles 5-6', dens: ['sapo', 'arana', 'oso'], spawn: [['osario', 4], ['brujo', 2], ['bruto', 2], ['limot', 3], ['sapo', 3], ['arana', 1], ['oso', 1], ['nigromante', 2], ['escupidor', 2], ['chaman', 1], ['escudero', 1]], mats: [10, 10, 16, 16, 22, 18, 6, 2], camp: ['osario', 'brujo'] },
      { name: 'Yermo de Obsidiana', sub: 'Niveles 7-8', dens: ['oso', 'arana'], spawn: [['espectro', 4], ['brujo', 2], ['bruto', 2], ['cenizo', 3], ['golem', 2], ['anima', 3], ['sombra', 2], ['mecha', 2], ['nigromante', 1], ['escudero', 2]], mats: [5, 5, 9, 9, 17, 17, 22, 16], camp: ['cenizo', 'brujo'] }
    ] },
  { name: 'El Reverso', seed: 88, camp: false, boss: 'reina',
    pal: { ground: ['#6a4a9a', '#6a4a9a', '#1a6a7a', '#8a7a9a', '#7a2a4a', '#3a5a6a', '#1a3a4a', '#b8c4d8', '#3ad0e0', '#7a6a8a', '#1a1a2a', '#8a8a94'],
      shroom: true, decoTint: 'rgba(150,90,220,0.5)', leaves: ['#8a3ac0', '#a04ad0', '#6a2aa0', '#b05ad8'], pine: ['#8a2a4a', '#a03a50', '#6a1a3a'], fruit: '#7affd0', trunk: '#3a2a4a', dead: '#5a6a7a', crystal: ['#3a6a9a', '#1a3a5a', '#c8f0ff', '#7fd8f0'] },
    zones: [
      { name: 'Claro del Portal', sub: 'Zona segura' },
      { name: 'Pradera Violeta', sub: 'Niveles 1-2', dens: ['acechador'], spawn: [['limoab', 5], ['acechador', 3], ['cultista', 2], ['escudero', 2], ['mecha', 1]], mats: [6, 6, 14, 14, 20, 20, 12, 8], camp: ['caballero', 'cultista'] },
      { name: 'Bosque Carmesí', sub: 'Niveles 3-4', dens: ['acechador'], spawn: [['acechador', 3], ['caballero', 3], ['vigia', 3], ['cultista', 2], ['sombra', 2], ['chaman', 1]], mats: [4, 4, 10, 10, 20, 20, 18, 14], camp: ['caballero', 'vigia'] },
      { name: 'Marisma Sombría', sub: 'Niveles 5-6', dens: ['acechador'], spawn: [['caballero', 3], ['fatuo', 3], ['coloso', 2], ['limoab', 2], ['vigia', 2], ['nigromante', 2], ['escupidor', 2], ['sombra', 1]], mats: [2, 2, 8, 8, 18, 20, 22, 20], camp: ['caballero', 'cultista'] },
      { name: 'Glaciar Roto', sub: 'Niveles 7-8', dens: ['acechador'], spawn: [['fatuo', 4], ['coloso', 3], ['caballero', 3], ['cultista', 2], ['sombra', 2], ['mecha', 2], ['escudero', 2], ['nigromante', 1]], mats: [1, 1, 5, 5, 14, 18, 28, 28], camp: ['caballero', 'vigia'] }
    ] }
];
G.wi = 0;                       // mundo en el que estás (0 y 1 = los de G.WORLDS; 2 = dentro de un calabozo)
G.ZONES = G.WORLDS[0].zones;    // zonas del mundo actual
// Cuánto multiplica el nivel de un enemigo su vida y su daño. En El Reverso todo arranca más fuerte.
G.enemyMult = function (lvl) {
  const d = G.riftDepth();
  if (d) return G.riftMult(d); // en La Grieta manda la profundidad, no la zona
  if (G.wi === 2 && G.dun && G.dun.arena) return G.BOSSES[G.dun.arena].mult[G.dun.tier]; // en la arena de un jefe manda la dificultad
  return G.tier() === 0 ? G.LV[lvl - 1] : 5 * Math.pow(1.17, lvl - 1);
};

// ---------- Bestias que se pueden domar ----------
// food = lo que comen. chance = probabilidad de domarlas cuando están débiles.
// mount = % de velocidad extra al montarlas. atk y cd = fuerza y ritmo cuando pelean como compañeras.
// Solo se doman las bestias especiales que viven en guaridas, custodiadas por animales normales de su especie.
// den = nombre de la bestia de guarida. dpal = sus colores.
G.BEASTS = {
  lobo:      { name: 'Lobo', den: 'Lobo plateado', dpal: { b: '#c8d0e0', e: '#3a78c8', w: '#ffffff' }, food: 'carne', chance: 0.35, mount: 30, atk: 1, cd: 0.9 },
  jabali:    { name: 'Jabalí', den: 'Jabalí colmilludo', dpal: { b: '#4a3a34', w: '#fff6d8', e: '#e83a3a' }, food: 'bayas', chance: 0.4, mount: 28, atk: 1.2, cd: 1.2 },
  ciervo:    { name: 'Ciervo', den: 'Ciervo blanco', dpal: { b: '#f0ece0', w: '#ffffff', e: '#1a1018', y: '#d8c8a0' }, food: 'bayas', chance: 0.3, mount: 55, atk: 0.5, cd: 1 },
  arana:     { name: 'Araña', den: 'Araña tejedora', dpal: { b: '#5a2a6a', w: '#b070ff', e: '#ffd84a' }, food: 'carne', chance: 0.3, mount: 22, atk: 0.7, cd: 0.5 },
  oso:       { name: 'Oso', den: 'Oso viejo', dpal: { b: '#8a8478', w: '#c8c0b0', e: '#1a1018' }, food: 'carne', chance: 0.2, mount: 18, atk: 1.9, cd: 1.3 },
  sapo:      { name: 'Sapo gigante', den: 'Sapo dorado', dpal: { b: '#d8a830', w: '#fff0a0', e: '#1a1018' }, food: 'hongos', chance: 0.3, mount: 35, atk: 1.1, cd: 1.1 },
  acechador: { name: 'Acechador', den: 'Acechador sombrío', dpal: { b: '#1a1a2a', e: '#ff5ad0', w: '#4a4a6a' }, food: 'carne', chance: 0.2, mount: 45, atk: 1.5, cd: 0.8 }
};
G.MYTHIC_ODDS = 40;    // una bestia de guarida de cada 40 aparece en su forma mítica
G.DEN_HP = 2.2;        // la bestia de guarida aguanta más que un animal normal
G.TAME_HP = 0.35;      // hay que bajarla a menos de 35% de vida para poder domarla

// ---------- Recursos que se recolectan ----------
G.MATL = {
  madera:  { name: 'Madera', from: 'Árboles' },
  piedra:  { name: 'Piedra', from: 'Rocas' },
  bayas:   { name: 'Bayas', from: 'Arbustos y las parcelas de tu granja' },
  carne:   { name: 'Carne', from: 'La sueltan los animales, y la da tu corral' },
  hongos:  { name: 'Hongos', from: 'Hongos del bosque y la ciénaga, y las parcelas de tu granja' },
  cristal: { name: 'Cristal', from: 'Cristales del Yermo y del Reverso' },
  manjar:  { name: 'Manjar', from: 'Se cocina en tu casa o se cosecha de la raíz dorada. Sirve para domar bestias míticas' },
  // lo que solo se da en las parcelas de tu granja
  trigo:   { name: 'Trigo', from: 'Solo en las parcelas de tu granja' },
  flor:    { name: 'Flor de brasa', from: 'Solo en las parcelas, desde el Huerto' },
  menta:   { name: 'Menta de escarcha', from: 'Solo en las parcelas, desde el Huerto' },
  loto:    { name: 'Loto lunar', from: 'Solo en las parcelas, con el Huerto grande' }
};
G.MATL_KEYS = Object.keys(G.MATL);
// Qué da cada cosa del mapa: [recurso, golpes necesarios, mínimo, máximo, verbo]
G.HARVEST_OBJ = { 1: ['madera', 3, 1, 1, 'Talar'], 3: ['madera', 3, 1, 1, 'Talar'], 4: ['madera', 3, 1, 1, 'Talar'], 2: ['piedra', 4, 1, 1, 'Picar'], 5: ['cristal', 5, 1, 1, 'Picar'] };
G.HARVEST_DECO = { 5: ['bayas', 1, 1, 1, 'Recoger'], 4: ['hongos', 1, 1, 1, 'Recoger'], 12: ['hongos', 1, 1, 1, 'Recoger'] };
G.REGROW = 300; // segundos para que vuelva a crecer lo recolectado

// ---------- Consumibles: lo que se cocina se guarda (no ocupa mochila) y se usa desde la barra de abajo ----------
// ic = [forma del icono, color]. Efecto: buff + t (segundos), heal (fracción de tu vida), y para lanzar, en un radio r:
// blast (golpe de tu arma × tanto, y prende fuego), freeze (segundos congelados) o snare (segundos enredados).
G.CONS = {
  granpocion: { name: 'Gran poción', desc: 'Cura toda tu vida.', ic: ['flask', '#5aff8a'], heal: 1 },
  tonico:     { name: 'Tónico de furia', desc: '+25% de daño durante 3 minutos.', ic: ['flask', '#ff5a3a'], buff: 'furia', t: 180 },
  brebaje:    { name: 'Brebaje de brasa', desc: '+20% de probabilidad de crítico durante 3 minutos.', ic: ['flask', '#ff9a2a'], buff: 'brasa', t: 180 },
  aceite:     { name: 'Aceite de filo', desc: '+20% de velocidad de ataque durante 3 minutos.', ic: ['vial', '#d8d8e8'], buff: 'filo', t: 180 },
  infusion:   { name: 'Infusión de escarcha', desc: 'Te curas 2.5% de tu vida por segundo durante 2 minutos.', ic: ['cup', '#7fe0d0'], buff: 'savia', t: 120 },
  vino:       { name: 'Vino de sangre', desc: '+8% de robo de vida durante 3 minutos.', ic: ['cup', '#c82a4a'], buff: 'sangre', t: 180 },
  te:         { name: 'Té de la fortuna', desc: '+40 de suerte durante 5 minutos: mejor botín.', ic: ['cup', '#f2c230'], buff: 'fortuna', t: 300 },
  unguento:   { name: 'Ungüento de espinas', desc: 'Durante 3 minutos, quien te pega recibe un golpe de tu arma.', ic: ['jar', '#6ac05a'], buff: 'espinas', t: 180 },
  elixir:     { name: 'Elixir lunar', desc: 'Segunda vida: si caes en los próximos 10 minutos, te levantas una vez con la mitad de la vida.', ic: ['vial', '#c8b0ff'], buff: 'fenix', t: 600 },
  caldo:      { name: 'Caldo del viajero', desc: '+20% de velocidad durante 3 minutos.', ic: ['bowl', '#7fd8f0'], buff: 'viento', t: 180 },
  estofado:   { name: 'Estofado de roble', desc: 'Recibes 25% menos daño durante 3 minutos.', ic: ['bowl', '#c8904a'], buff: 'roble', t: 180 },
  pan:        { name: 'Pan de gigante', desc: '+30% de vida máxima durante 5 minutos, y cura un tercio de tu vida.', ic: ['bread', '#e0a850'], buff: 'gigante', t: 300, heal: 0.33 },
  bomba:      { name: 'Bomba de escarcha', desc: 'Congela 3 segundos a los enemigos que tengas cerca (1 segundo a los jefes).', ic: ['bomb', '#8fd8ff'], freeze: 3, r: 90 },
  frasco:     { name: 'Frasco de fuego', desc: 'Estalla a tu alrededor: cinco golpes de tu arma a cada enemigo cercano, y los prende.', ic: ['bomb', '#ff6a2a'], blast: 5, r: 80 },
  zarzas:     { name: 'Saco de zarzas', desc: 'Enreda 6 segundos a los enemigos cercanos: se mueven a la mitad.', ic: ['sack', '#6ac05a'], snare: 6, r: 110 }
};
G.cons = {};                       // cuántos traes de cada uno
G.bar = [null, null, null, null];  // qué va en cada casilla de la barra
G.BAR_N = 4;

// ---------- Recetas (se hacen en tu casa) ----------
// give: potions, mat (recurso), cons (consumible que se guarda) o item (objeto al azar de esa clase). grp = sección (G.RECIPE_GRPS).
(function () {
  const C = function (id, grp, cost) { return { id: id, grp: grp, name: G.CONS[id].name, desc: G.CONS[id].desc, cost: cost, give: { cons: id } }; };
  G.RECIPES = [
    { id: 'pocion', grp: 0, name: 'Poción', desc: 'Cura el 40% de tu vida.', cost: { hongos: 3, bayas: 2 }, give: { potions: 1 } },
    { id: 'lote', grp: 0, name: 'Lote de pociones', desc: 'Tres pociones de una vez.', cost: { trigo: 3, hongos: 3, bayas: 2 }, give: { potions: 3 } },
    C('granpocion', 0, { hongos: 4, trigo: 2, menta: 1 }),
    C('tonico', 0, { hongos: 2, cristal: 1 }),
    C('brebaje', 0, { flor: 2, hongos: 2 }),
    C('aceite', 0, { flor: 1, piedra: 4 }),
    C('infusion', 0, { menta: 2, bayas: 3 }),
    C('vino', 0, { bayas: 4, flor: 1 }),
    C('te', 0, { menta: 1, bayas: 3, cristal: 1 }),
    C('unguento', 0, { menta: 1, hongos: 3 }),
    C('elixir', 0, { loto: 1, cristal: 3, manjar: 1 }),
    { id: 'manjar', grp: 1, name: 'Manjar', desc: 'Comida irresistible: duplica la probabilidad de domar y es lo único que aceptan las bestias míticas.', cost: { bayas: 3, carne: 2, hongos: 2 }, give: { mat: 'manjar' } },
    C('caldo', 1, { carne: 2, bayas: 2 }),
    C('estofado', 1, { trigo: 3, carne: 2 }),
    C('pan', 1, { trigo: 4, carne: 2 }),
    C('bomba', 2, { menta: 2, cristal: 1 }),
    C('frasco', 2, { flor: 2, cristal: 1 }),
    C('zarzas', 2, { trigo: 2, hongos: 2 }),
    { id: 'arma', grp: 3, name: 'Forjar un arma', desc: 'Un arma al azar del nivel de la zona más lejana a la que has llegado.', cost: { madera: 8, piedra: 8 }, give: { item: 'wpn' } },
    { id: 'armadura', grp: 3, name: 'Forjar una armadura', desc: 'Una pieza de armadura al azar de ese mismo nivel.', cost: { madera: 4, piedra: 12 }, give: { item: 'arm' } },
    { id: 'joya', grp: 3, name: 'Tallar una joya', desc: 'Un anillo, amuleto o talismán, al menos Poco común.', cost: { cristal: 6, piedra: 6 }, give: { item: 'acc', minRar: 1 } }
  ];
})();
G.RECIPE_GRPS = ['Pociones y tónicos', 'Comida', 'Para lanzar', 'Forja'];
// Efectos temporales. st = estadísticas que cambia mientras dura (se suman en G.calcStats).
G.BUFFS = {
  furia:     { name: 'Furia', desc: '+25% de daño', c: '#ff6a4a' },
  viento:    { name: 'Viento', desc: '+20% de velocidad', c: '#7fd8f0' },
  bendicion: { name: 'Bendición', desc: '+15% de daño y te curas 2% por segundo', c: '#ffd84a' },
  descanso:  { name: 'Descansado', desc: '+20% de experiencia', c: '#7be07b' },
  roble:     { name: 'Piel de roble', desc: 'recibes 25% menos daño', c: '#c8a070' },
  brasa:     { name: 'Brasa', desc: '+20% de probabilidad de crítico', c: '#ff8a3a' },
  savia:     { name: 'Savia', desc: 'te curas 2.5% por segundo', c: '#7fe0d0' },
  fenix:     { name: 'Segunda vida', desc: 'si caes, te levantas una vez con la mitad de la vida', c: '#c8b0ff' },
  gigante:   { name: 'Gigante', desc: '+30% de vida máxima', c: '#e0a850', st: { hpPct: 30 } },
  sangre:    { name: 'Sangre', desc: '+8% de robo de vida', c: '#e04a6a', st: { leech: 8 } },
  fortuna:   { name: 'Fortuna', desc: '+40 de suerte', c: '#f2c230', st: { luck: 40 } },
  filo:      { name: 'Filo', desc: '+20% de velocidad de ataque', c: '#d8d8e8', st: { spd: 20 } },
  espinas:   { name: 'Espinas', desc: 'quien te pega recibe un golpe de tu arma', c: '#6ac05a' }
};

// ---------- Tu casa y tu huerto (se mejoran con recursos) ----------
G.HOME = {
  casa: [
    { name: 'Cabaña', cost: {}, perks: ['Recetas: cocinar y forjar con lo que recolectas'] },
    { name: 'Casa', cost: { madera: 20, piedra: 10 }, stash: 20, rest: true, perks: ['Descansar: te cura y da +20% de experiencia por 10 minutos', 'Baúl +20 espacios'] },
    { name: 'Casona', cost: { madera: 60, piedra: 40, cristal: 5 }, stash: 60, rest: true, disc: 0.75, perks: ['Baúl +60 espacios en total', 'Las recetas cuestan 25% menos'] }
  ],
  // el huerto da parcelas: en cada una eliges qué sembrar
  huerto: [
    { name: 'Sin huerto', cost: {}, perks: [] },
    { name: 'Huerto chico', cost: { madera: 10 }, plots: 2, perks: ['2 parcelas para sembrar lo que elijas'] },
    { name: 'Huerto', cost: { madera: 30, piedra: 15 }, plots: 4, perks: ['4 parcelas', 'Se pueden sembrar flor de brasa y menta de escarcha'] },
    { name: 'Huerto grande', cost: { madera: 80, piedra: 40 }, plots: 6, perks: ['6 parcelas', 'Se puede sembrar loto lunar'] }
  ],
  // el corral da carne con el tiempo
  corral: [
    { name: 'Sin corral', cost: {}, perks: [] },
    { name: 'Corral', cost: { madera: 25, piedra: 10 }, rate: 1, cap: 15, perks: ['Da 1 de carne cada 2 minutos (guarda hasta 15)'] },
    { name: 'Corral grande', cost: { madera: 60, piedra: 30 }, rate: 2, cap: 30, perks: ['Da 2 de carne cada 2 minutos (guarda hasta 30)'] }
  ]
};
// Lo que se puede sembrar: cuánto tarda (segundos de juego) y cuánto da. gives = recurso que entrega, si no es el mismo.
// need = nivel del huerto que pide (1 huerto chico, 2 huerto, 3 huerto grande).
G.CROPS = {
  bayas:  { name: 'Bayas', secs: 120, n: 4 },
  hongos: { name: 'Hongos', secs: 180, n: 3 },
  trigo:  { name: 'Trigo', secs: 240, n: 4 },
  flor:   { name: 'Flor de brasa', secs: 300, n: 2, need: 2 },
  menta:  { name: 'Menta de escarcha', secs: 300, n: 2, need: 2 },
  raiz:   { name: 'Raíz dorada', gives: 'manjar', secs: 600, n: 1 },
  loto:   { name: 'Loto lunar', secs: 480, n: 1, need: 3 }
};
G.home = { casa: 1, huerto: 0, corral: 0, plots: [], stock: { bayas: 0, hongos: 0, carne: 0 } };
G.mats = {};            // recursos que traes (no ocupan mochila)
G.beasts = [];          // bestias domadas: { sp, mythic, mult, name }
G.beastUse = { mount: -1, comp: -1 };  // cuál montas y cuál te acompaña (índices de G.beasts)
G.homeStat = function (kind, key, def) {
  let v = def;
  for (let i = 0; i < (G.home[kind] | 0) + (kind === 'casa' ? 0 : 1) && i < G.HOME[kind].length; i++) if (G.HOME[kind][i][key] !== undefined) v = G.HOME[kind][i][key];
  return v;
};
G.stableMax = function () { return 4 + 2 * G.camp.lvl; };

// ---------- Compañeros que se contratan en la taberna ----------
// kind: melee (pelea de cerca), ranged (dispara), healer (te cura). atk y cd = fuerza y ritmo.
// Cada uno sube hasta nivel 5; cada nivel le da 25% más de daño (y de curación).
G.ALLIES = {
  guerrera:  { name: 'Guerrera', role: 'Pelea cuerpo a cuerpo junto a ti', cost: 400, kind: 'melee', atk: 1.3, cd: 0.8, head: 'helm', held: ['espada', 0], pal: { h: '#9aa3ad', b: '#3a6ab0', d: '#f2c230', l: '#4a4a54', s: '#e8b890', e: '#1a1018', a: '#9aa3ad' } },
  arquero:   { name: 'Arquero', role: 'Dispara flechas desde lejos', cost: 600, kind: 'ranged', atk: 0.9, cd: 1, head: 'normal', held: ['arco', 1], pal: { h: '#4a6a3a', b: '#5a7a4a', d: '#3a2a1a', l: '#4a4030', s: '#e8b890' } },
  curandera: { name: 'Curandera', role: 'Te cura cada 6 segundos y pega poco', cost: 900, kind: 'healer', atk: 0.4, cd: 1.3, heal: 0.06, head: 'hat', held: ['baston', 3], pal: { h: '#f0e8d8', b: '#3fbf7f', d: '#f2c230', l: '#2a6a4a', s: '#f0c8a0' } }
};
G.ALLY_MAX = 8;   // tope absoluto; hasta dónde suben hoy lo marca la taberna (G.allyMax)
G.allyMax = function () { return G.campStat('allyMax', 5); };
G.allies = { owned: {}, use: null };   // owned = { clave: nivel }; use = quién te acompaña

// ---------- Calabozos ----------
// Entradas repartidas por el mundo. Adentro: salas en cadena, trampas, cofres y un guardián al fondo.
// extra = enemigos complicados que se suman a cada sala (más cuanto más adentro), con su peso.
G.DUNGEON = { rooms: [6, 8], trapDmg: 9, trapOn: 0.8, trapEvery: 2.4,
  extra: [['escudero', 3], ['mecha', 3], ['nigromante', 2], ['sombra', 2], ['chaman', 2], ['escupidor', 1]] };
// Tres estilos de calabozo; cambia el piso, los muros y los pilares.
const DUN_BASE = { leaves: ['#3a3a48'], pine: ['#3a3a48'], fruit: null, trunk: '#2a2630', dead: '#4a4450', crystal: ['#3a2a4a', '#1a1024', '#8a6ac0', '#ff6a2a'] };
G.DUN_PALS = [
  Object.assign({}, DUN_BASE, { name: 'Cripta', pillar: '#a8a8b4', ground: ['#4a4a58', '#4a4a58', '#2a3a5a', '#5a5466', '#3a3a48', '#44404e', '#22283a', '#4a4450', '#c0401a', '#5a5466', '#16141e', '#6e6e7c'] }),
  Object.assign({}, DUN_BASE, { name: 'Mina abandonada', pillar: '#7a5230', ground: ['#5a4a3a', '#5a4a3a', '#3a2a1a', '#6a5038', '#4a3a2a', '#4a3a2a', '#2a1c12', '#4a4450', '#c0401a', '#6a5038', '#1c120c', '#8a6a48'] }),
  Object.assign({}, DUN_BASE, { name: 'Templo hundido', pillar: '#9ad0c0', ground: ['#3a5a58', '#3a5a58', '#1a4a5a', '#3f6a68', '#2a4a48', '#2a4a48', '#12303a', '#4a4450', '#3ad0e0', '#3f6a68', '#0c1e22', '#5a8a84'] })
];
G.dun = null;   // calabozo en curso: { parent, x, y, lvl, cleared, rift (profundidad, solo en La Grieta), style (estilo del calabozo), cave (cueva de artefacto), arena y tier (jefe invocado y dificultad) }

// ---------- La Grieta: calabozo sin fondo ----------
// Está en el centro de El Reverso. Cada profundidad es un calabozo nuevo y más fuerte que el anterior; no tiene tope.
// base y grow = fuerza de los enemigos (base x grow^(profundidad-1)). Cada bossEvery profundidades te espera un jefe.
// q2From / q3From = desde qué profundidad puede salir botín de dos y de tres estrellas.
G.RIFT = { base: 6, grow: 1.09, bossEvery: 5, q2From: 10, q3From: 25, gold: 120, mats: [5, 8, 10, 10, 10, 10, 10, 10] };
G.RIFT_PAL = Object.assign({}, DUN_BASE, { name: 'La Grieta', pillar: '#c05aa0', ground: ['#3a2a4a', '#3a2a4a', '#2a1a5a', '#4a3460', '#2a2038', '#30243e', '#1a1030', '#4a4450', '#e03aa0', '#4a3460', '#120a1c', '#5e4478'] });
G.riftDepth = function () { return G.wi === 2 && G.dun && G.dun.rift ? G.dun.rift : 0; };
G.riftMult = function (d) { return G.RIFT.base * Math.pow(G.RIFT.grow, d - 1); };
// Probabilidad de que un objeto de la profundidad d salga con 1, 2 o 3 estrellas.
G.riftQ = function (d) {
  const R = G.RIFT;
  const q3 = d >= R.q3From ? Math.min(0.25, 0.01 * (d - R.q3From + 5)) : 0;
  const q2 = d >= R.q2From ? Math.min(0.45, 0.04 * (d - R.q2From + 2)) : 0;
  const q1 = Math.min(0.85, 0.35 + 0.02 * d);
  return [q1, q2, q3];
};

// ---------- Resonancia de vetas ----------
// Llevar puestas varias piezas del mismo material da un bono. need = cuántas piezas pide cada grado.
// El segundo grado sustituye al primero. armPct y hpPct son porcentajes sobre el total; lo demás se suma a la estadística.
G.RESON = { need: [3, 6], mats: [
  [{ armPct: 15 }, { armPct: 40, dmg: 10 }],        // Hierro
  [{ hpPct: 10 }, { hpPct: 25, block: 8 }],          // Bronce
  [{ leech: 1.5 }, { leech: 4, regen: 3 }],          // Plata
  [{ power: 15 }, { power: 40, crit: 5 }],           // Jade
  [{ luck: 20 }, { luck: 50, crit: 8 }],             // Oro
  [{ mov: 6, spd: 8 }, { mov: 12, spd: 22 }],        // Fulgurita
  [{ block: 6 }, { block: 14, hpPct: 10 }],          // Escarcha
  [{ dmg: 12 }, { dmg: 30, crit: 10 }]               // Obsidiana
] };
// Cómo se escribe cada estadística en un bono.
G.STAT_TXT = { dmg: '% de daño', spd: '% de velocidad de ataque', crit: '% de crítico', maxHp: ' de vida', arm: ' de armadura', mov: '% de velocidad', luck: '% de suerte',
  leech: '% de robo de vida', regen: ' de vida por segundo', power: '% al poder del material', block: '% de bloqueo', armPct: '% de armadura', hpPct: '% de vida' };
G.bonusTxt = function (b) { const out = []; for (const k in b) out.push('+' + b[k] + G.STAT_TXT[k]); return out.join(' · '); };

// ---------- Objetos únicos ----------
// Tienen nombre propio y DOS vetas: el poder de sus dos materiales a la vez (mat y mat2).
// ov = lo que cambia respecto al objeto base (mismos campos que G.BASES). bonus = estadísticas que suma al llevarlo puesto.
// wild = cuenta como una pieza de todos los materiales para la resonancia.
// Siempre son Legendarios de nivel 8, 20% más fuertes; sus atributos y sus estrellas sí varían de una copia a otra.
G.UNIQUES = {
  alba:      { name: 'Filo del Alba', base: 'espada', mat: 4, mat2: 7, ov: { arc: 2.6, range: 34 }, bonus: { crit: 10 }, desc: 'Tajo amplio: cada golpe suelta una onda y prende fuego.' },
  susurro:   { name: 'Susurro', base: 'daga', mat: 3, mat2: 2, ov: { exec: 2.5, crit: 25 }, bonus: { spd: 15 }, desc: 'Remata: 2.5 veces más daño a quien tiene menos de 30% de vida.' },
  tormenta:  { name: 'Juicio de la Tormenta', base: 'martillo', mat: 5, mat2: 1, ov: { arc: 6.3, range: 36, stun: 0.9 }, bonus: { power: 30 }, desc: 'Golpea en círculo a todo lo que te rodea y lo deja aturdido.' },
  colmillo:  { name: 'Colmillos del Reverso', base: 'gemelas', mat: 2, mat2: 6, ov: { hits: 3 }, bonus: { leech: 3 }, desc: 'Tres golpes por ataque.' },
  ocaso:     { name: 'Arco del Ocaso', base: 'arcolargo', mat: 7, mat2: 5, ov: { n: 3, spread: 0.22, pierce: 2, dmg: 13 }, bonus: { crit: 12 }, desc: 'Dispara tres flechas que atraviesan a dos enemigos.' },
  estrella:  { name: 'Estrella Errante', base: 'varita', mat: 6, mat2: 4, ov: { n: 2, spread: 0.4, pierce: 1, dmg: 4.5 }, bonus: { spd: 20 }, desc: 'Dos chispas que persiguen y atraviesan.' },
  clamor:    { name: 'Clamor del Abismo', base: 'canon', mat: 7, mat2: 4, ov: { explode: 80, cd: 1.2 }, bonus: { dmg: 20 }, desc: 'Una explosión enorme, y recarga más rápido.' },
  veredicto: { name: 'Último Veredicto', base: 'verdugo', mat: 0, mat2: 3, ov: { exec: 3, first: 1.5, arc: 2.6 }, bonus: { maxHp: 80 }, desc: 'Triple daño al que está por caer y 50% más al que está entero.' },
  corona:    { name: 'Corona de las Ocho Vetas', base: 'corona', mat: 4, mat2: 2, wild: true, bonus: { luck: 25 }, desc: 'Cuenta como una pieza de cada material para la resonancia.' },
  corazon:   { name: 'Corazón de la Montaña', base: 'placas', mat: 0, mat2: 1, bonus: { maxHp: 150, regen: 3 }, desc: 'La coraza de quien no piensa retroceder.' },
  paso:      { name: 'Paso del Relámpago', base: 'espuelas', mat: 5, mat2: 6, bonus: { mov: 12, spd: 12 }, desc: 'Nadie te alcanza y nadie se te escapa.' },
  ojo:       { name: 'Ojo del Abismo', base: 'ojo', mat: 7, mat2: 3, bonus: { power: 40, crit: 8 }, desc: 'Vuelve más fuerte el poder de todos tus materiales.' }
};
G.UNIQ_KEYS = Object.keys(G.UNIQUES);
// Probabilidad de que un enemigo suelte un único (se multiplica por tu suerte). d = profundidad de La Grieta, 0 fuera de ella.
G.UNIQ_ODDS = {
  riftBoss: function (d) { return Math.min(0.3, 0.06 + 0.006 * d); },   // jefe de La Grieta (cada 5 profundidades)
  riftGuard: function (d) { return Math.min(0.15, 0.025 + 0.003 * d); }, // guardián de una profundidad
  riftElite: function (d) { return 0.004 + 0.0004 * d; },
  rift: 1 / 3000, boss: 1 / 25, guard: 1 / 150, elite1: 1 / 1500, mob1: 1 / 15000, elite0: 1 / 6000, mob0: 1 / 60000
};
// En qué mundo "cuenta" lo que pasa: dentro de un calabozo, el mundo desde donde entraste.
G.tier = function () { return G.wi === 2 && G.dun ? G.dun.parent : G.wi; };

// ---------- Desafíos del tablero ----------
// Cada uno se genera según hasta dónde has llegado. n = cuántos, a escala del nivel de la zona.
// Premios: oro, experiencia y un objeto con rareza mínima (más alta en los difíciles).
G.CH_KINDS = ['kill', 'zone', 'elite', 'chest', 'rare', 'fuse', 'tame', 'gather', 'ruin', 'dungeon'];
G.PITY_RARE = 30;    // si salen 30 objetos seguidos sin un Raro o mejor, el siguiente es Raro
G.PITY_EPIC = 200;   // y si salen 200 sin un Épico, el siguiente es Épico

// ---------- Niveles del campamento ----------
// Se sube de nivel con oro en el ayuntamiento. Cada nivel puede cambiar:
// stash (espacios del baúl), bag (espacios de la mochila), filter (activa el filtro de botín),
// sell (multiplica lo que paga el mercader), potion (precio de la poción),
// forge (multiplica lo que cobra la herrera), fuseUp (probabilidad de subir la rareza al fusionar).
// Lo que un nivel no menciona se hereda del nivel anterior.
G.CAMP = [
  { name: 'Campamento', cost: 0, stash: 60, bag: 40,
    perks: ['Baúl de 60 espacios junto a tu casa', 'La herrera fusiona 3 objetos iguales en 1 del siguiente nivel'] },
  { name: 'Aldea', cost: 250, stash: 100, bag: 46, filter: true,
    perks: ['Baúl de 100 espacios', 'Mochila de 46 espacios', 'Filtro de botín: lo que elijas se vende solo al recogerlo', 'El ayuntamiento pasa de carpa a casa de madera'] },
  { name: 'Poblado', cost: 900, stash: 140, bag: 52,
    perks: ['Baúl de 140 espacios', 'Mochila de 52 espacios'] },
  { name: 'Villa', cost: 3000, mats: { madera: 30, piedra: 30 }, stash: 180, bag: 58,
    perks: ['Baúl de 180 espacios', 'Mochila de 58 espacios', 'Ayuntamiento de piedra con torre'] },
  { name: 'Ciudadela', cost: 9000, mats: { madera: 60, piedra: 60, cristal: 10 }, stash: 220, bag: 64,
    perks: ['Baúl de 220 espacios', 'Mochila de 64 espacios'] },
  { name: 'Fortaleza', cost: 20000, mats: { madera: 100, piedra: 100, cristal: 20 }, stash: 260, bag: 70,
    perks: ['Baúl de 260 espacios', 'Mochila de 70 espacios'] },
  { name: 'Bastión', cost: 45000, mats: { madera: 150, piedra: 150, cristal: 40 }, stash: 300, bag: 76,
    perks: ['Baúl de 300 espacios', 'Mochila de 76 espacios', 'El ayuntamiento se vuelve una torre del homenaje'] },
  { name: 'Capital de las Vetas', cost: 100000, mats: { madera: 200, piedra: 200, cristal: 80 }, stash: 340, bag: 82,
    perks: ['Baúl de 340 espacios', 'Mochila de 82 espacios'] }
];
// ---------- Edificios del campamento ----------
// Cada uno se mejora por separado en el ayuntamiento, con oro y recursos. need = nivel del campamento que pide esa mejora.
// G.build guarda en qué escalón va cada uno (0 = el primero de su lista). Cada escalón dice todo lo que da:
// armPct (% de armadura), sight (casillas extra de mapa que descubres), forge (cuánto cobra la herrera), fuseUp (probabilidad de
// subir de rareza al fusionar), sell (cuánto paga el mercader), potion (precio de la poción), allyMax y allyDisc (compañeros).
G.BUILD = {
  muralla: { name: 'Muralla', what: 'Rodea el campamento. Mientras mejor el muro, más armadura tienes en todas partes.', lv: [
    { name: 'Empalizada de palos' },
    { name: 'Madera reforzada', cost: 600, mats: { madera: 40 }, need: 2, armPct: 5 },
    { name: 'Muro de piedra', cost: 2500, mats: { madera: 20, piedra: 80 }, need: 3, armPct: 10 },
    { name: 'Muro almenado', cost: 9000, mats: { piedra: 160 }, need: 5, armPct: 16 },
    { name: 'Muralla de obsidiana', cost: 30000, mats: { piedra: 200, cristal: 60 }, need: 7, armPct: 24 }] },
  torres: { name: 'Torres', zero: true, what: 'Cuatro torres sobre la muralla. Sus vigías descubren más mapa a tu paso y avistan las cuevas ocultas desde más lejos.', lv: [
    { name: 'Sin torres' },
    { name: 'Atalayas de madera', cost: 800, mats: { madera: 60 }, need: 2, sight: 3 },
    { name: 'Torres de piedra', cost: 4000, mats: { madera: 30, piedra: 100 }, need: 4, sight: 6 },
    { name: 'Torreones', cost: 14000, mats: { piedra: 200, cristal: 10 }, need: 6, sight: 9 },
    { name: 'Torres de obsidiana', cost: 40000, mats: { piedra: 200, cristal: 80 }, need: 8, sight: 13 }] },
  fragua: { name: 'Fragua', what: 'Donde trabaja la herrera. Baja lo que cobra por subir de nivel un objeto y, al fusionar, da probabilidad de que suba de rareza.', lv: [
    { name: 'Fragua de campaña' },
    { name: 'Fragua', cost: 500, mats: { piedra: 30 }, need: 2, forge: 0.9 },
    { name: 'Herrería', cost: 2400, mats: { madera: 30, piedra: 60 }, need: 3, forge: 0.8, fuseUp: 0.1 },
    { name: 'Gran herrería', cost: 8000, mats: { piedra: 120, cristal: 10 }, need: 5, forge: 0.7, fuseUp: 0.2 },
    { name: 'Forja maestra', cost: 26000, mats: { piedra: 160, cristal: 50 }, need: 7, forge: 0.6, fuseUp: 0.35 }] },
  mercado: { name: 'Mercado', what: 'El puesto del mercader. Paga más por lo que vendes y baja el precio de las pociones.', lv: [
    { name: 'Puesto', sell: 1, potion: 30 },
    { name: 'Puesto surtido', cost: 400, mats: { madera: 30 }, need: 2, sell: 1.1, potion: 28 },
    { name: 'Tienda', cost: 2000, mats: { madera: 60, piedra: 20 }, need: 3, sell: 1.2, potion: 25 },
    { name: 'Almacén', cost: 7000, mats: { madera: 100, piedra: 60 }, need: 5, sell: 1.35, potion: 22 },
    { name: 'Gran mercado', cost: 24000, mats: { madera: 150, piedra: 100, cristal: 20 }, need: 7, sell: 1.5, potion: 18 }] },
  taberna: { name: 'Taberna', what: 'Donde se contratan compañeros. Sube el nivel al que pueden llegar y baja lo que cuesta subirlos.', lv: [
    { name: 'Mesa de la tabernera', allyMax: 5, allyDisc: 1 },
    { name: 'Taberna', cost: 1200, mats: { madera: 50 }, need: 2, allyMax: 6, allyDisc: 0.9 },
    { name: 'Posada', cost: 6000, mats: { madera: 90, piedra: 50 }, need: 4, allyMax: 7, allyDisc: 0.8 },
    { name: 'Gran posada', cost: 20000, mats: { madera: 150, piedra: 100, cristal: 15 }, need: 6, allyMax: 8, allyDisc: 0.7 }] }
};
G.BUILD_KEYS = Object.keys(G.BUILD);
G.build = { muralla: 0, torres: 0, fragua: 0, mercado: 0, taberna: 0 };
// ¿Esta pieza del campamento todavía no se ve? (torres sin construir, cosas que llegan con un edificio, la percha del Reverso sin cabezas)
G.propHidden = function (p) {
  if (p.cond === 'torres' && G.build.torres < 1) return true;
  if (p.cond === 'huerto' && G.home.huerto < 1) return true;
  if (p.need && G.build[p.need[0]] < p.need[1]) return true;
  if (p.hideIf && G.build[p.hideIf] >= 1) return true;
  if (p.chain) { const ch = G.CHAINS[p.chain]; return !ch.bosses.concat([ch.final]).some(function (id) { return G.headTier(id) >= 0; }); }
  return false;
};
// Qué da un escalón de un edificio, en palabras.
G.buildTxt = function (k, i) {
  const L = G.BUILD[k].lv[i], out = [];
  if (L.armPct) out.push('+' + L.armPct + '% de armadura');
  if (L.sight) out.push('+' + L.sight + ' casillas de mapa a tu paso');
  if (L.forge) out.push('subir de nivel cuesta ' + Math.round((1 - L.forge) * 100) + '% menos');
  if (L.fuseUp) out.push(Math.round(L.fuseUp * 100) + '% de subir de rareza al fusionar');
  if (L.sell > 1) out.push('el mercader paga ' + Math.round((L.sell - 1) * 100) + '% más');
  if (L.potion && L.potion < 30) out.push('pociones a ' + L.potion);
  if (L.allyMax > 5) out.push('compañeros hasta nivel ' + L.allyMax);
  if (L.allyDisc < 1) out.push('subirlos cuesta ' + Math.round((1 - L.allyDisc) * 100) + '% menos');
  return out.join(' · ') || 'sin beneficio todavía';
};
G.buildNext = function (k) { return G.BUILD[k].lv[G.build[k] + 1] || null; };
G.canBuild = function (k) {
  const n = G.buildNext(k);
  return !!n && G.camp.lvl >= n.need && G.P.gold >= n.cost && (!n.mats || G.canPay(n.mats));
};
// Estado del campamento, el baúl y las opciones del jugador (se guardan con la partida).
G.camp = { lvl: 1 };
G.stash = [];
G.opts = { autoSell: -1 }; // rareza más alta que se vende sola al recogerla (-1 = nada)
G.campStat = function (key, def) {
  let v = def;
  for (let i = 0; i < G.camp.lvl && i < G.CAMP.length; i++) if (G.CAMP[i][key] !== undefined) v = G.CAMP[i][key];
  for (const k of G.BUILD_KEYS) { const b = G.BUILD[k].lv[G.build[k]][key]; if (b !== undefined) v = b; } // lo que dan los edificios
  return v;
};
G.bagMax = function () { return G.campStat('bag', 40); };
G.stashMax = function () { return G.campStat('stash', 60) + G.homeStat('casa', 'stash', 0); };
// Con qué material se ve el campamento según su nivel: 0 madera, 1 madera reforzada, 2 piedra, 3 piedra con tejado azul, 4 obsidiana.
// Lo siguen el ayuntamiento, tu casa, el establo, el pozo, las banderas, las bancas, la fogata, las antorchas y el empedrado.
G.campPal = function () { return [0, 1, 2, 2, 3, 3, 4, 4][G.clamp(G.camp.lvl, 1, 8) - 1]; };
G.hallTier = G.campPal;
G.sightR = function () { return 13 + G.campStat('sight', 0); }; // casillas de mapa que descubres a tu alrededor

// ---------- Reliquias ----------
// odds: 1 entre N por enemigo de esa zona (los élite cuentan x15). No se equipan: dan un bono permanente.
G.RELICS = {
  trebol:   { name: 'Trébol de Cuatro Vetas', zone: 1, odds: 800, stat: 'luck', v: 15, desc: '+15% de suerte' },
  colmillo: { name: 'Colmillo del Primer Lobo', zone: 2, odds: 1200, stat: 'mov', v: 8, desc: '+8% de velocidad de movimiento' },
  corazon:  { name: 'Corazón de Ciénaga', zone: 3, odds: 1500, stat: 'regen', v: 2, desc: '+2 de vida por segundo' },
  ojo:      { name: 'Ojo del Brujo', zone: 3, odds: 2500, stat: 'crit', v: 10, desc: '+10% de probabilidad de crítico' },
  brasa:    { name: 'Brasa Eterna', zone: 4, odds: 3000, stat: 'dmg', v: 12, desc: '+12% de daño' },
  corona:   { name: 'Corona del Yermo', boss: true, odds: 40, stat: 'maxHp', v: 100, desc: '+100 de vida' },
  // El Reverso (w: 1)
  espejo:   { name: 'Espejo Roto', w: 1, zone: 1, odds: 1500, stat: 'power', v: 20, desc: '+20% al poder de los materiales' },
  raiz:     { name: 'Raíz Carmesí', w: 1, zone: 2, odds: 2000, stat: 'leech', v: 3, desc: '+3% de robo de vida' },
  lagrima:  { name: 'Lágrima del Glaciar', w: 1, zone: 4, odds: 3500, stat: 'spd', v: 12, desc: '+12% de velocidad de ataque' },
  diadema:  { name: 'Diadema de la Reina', w: 1, boss: true, odds: 40, stat: 'dmg', v: 20, desc: '+20% de daño' }
};

// Frases de los aldeanos.
G.TIPS = [
  'Junto a los caminos hay fogatas de viajero. Enciéndelas y podrás volver a ellas desde cualquier fogata.',
  'A un animal débil se le puede dar de comer. Si acepta, es tuyo.',
  'Apunta a un árbol o una roca y presiona E: la madera y la piedra sirven en tu casa.',
  'En el tablero junto al ayuntamiento hay encargos con premio.',
  'Entre más lejos del campamento, más peligro… y mejor botín.',
  'Dicen que la obsidiana prende fuego a lo que toca. Casi nadie ha visto una.',
  'Cuando veas un signo rojo sobre un enemigo, muévete: está por pegar.',
  'Los bandidos acampan junto a un cofre. Su capitán siempre trae algo bueno.',
  'El oro no solo brilla: cada golpe revienta alrededor.',
  'La herrera sube de nivel cualquier objeto, si traes con qué pagar.',
  'Junta tres objetos iguales y la herrera los funde en uno mejor.',
  'Guarda lo que no uses en el baúl de tu casa. En el ayuntamiento se mejora el campamento.',
  'En el Yermo vive algo grande. Sigue el borde del mapa.',
  'Un arma de hierro no hace nada raro, pero pega más duro que ninguna.',
  'Hay reliquias que salen una vez entre miles. Revisa el Códice.',
  'De noche se ve menos, pero el botín es el mismo. Quédate cerca de la luz.'
];
G.GUARD_TIPS = [
  'Fuera de la empalizada no respondemos por ti.',
  'Sigue el camino y llegarás a la siguiente zona.',
  'Si te va mal, vuelve: aquí adentro nadie te toca.'
];

// ============================================================
// LA CADENA DE JEFES
// En cada mundo: 9 cuevas ocultas, cada una con un custodio que guarda un artefacto.
// Con 3 artefactos (se quedan para siempre) y 6 trofeos (se gastan) se invoca a un jefe en su altar.
// Cada jefe se puede invocar en bronce, plata u oro: piden trofeos distintos y dan mejor premio.
// Con las 3 cabezas de una dificultad se invoca al jefe final del mundo en esa dificultad.
// ============================================================
G.TIERS = [{ name: 'Bronce', c: '#d08a4a' }, { name: 'Plata', c: '#d0d8e8' }, { name: 'Oro', c: '#ffd84a' }];
G.troph = {};   // trofeos y esencias que traes (no ocupan mochila): { clave: cuántos }

// Colores de las cuevas y arenas de cada jefe.
G.CHAIN_PALS = {
  madre:    Object.assign({}, DUN_BASE, { name: 'Raíces', pillar: '#6a8a4a', ground: ['#3a5a34', '#3a5a34', '#1a4a4a', '#5a6a3a', '#2a4a2a', '#34482c', '#16302a', '#4a4450', '#7ac03a', '#5a6a3a', '#141c12', '#566a48'] }),
  heraldo:  Object.assign({}, DUN_BASE, { name: 'Tormenta', pillar: '#8aa8d8', ground: ['#3a4a6a', '#3a4a6a', '#1a3a7a', '#48587a', '#2a3a5a', '#2e3c58', '#141e3a', '#4a4450', '#5ac8ff', '#48587a', '#10141e', '#56688c'] }),
  caudillo: Object.assign({}, DUN_BASE, { name: 'Ceniza', pillar: '#a8583a', ground: ['#5a3a34', '#5a3a34', '#4a1a1a', '#6a4a3a', '#4a2a2a', '#4a302a', '#2a1412', '#4a4450', '#ff7a2a', '#6a4a3a', '#1a100e', '#7a544a'] }),
  yermo:    Object.assign({}, DUN_BASE, { name: 'Obsidiana', pillar: '#3a2a4a', ground: ['#3a3444', '#3a3444', '#3a1a4a', '#4a3e58', '#2a2434', '#2e2838', '#1a1024', '#4a4450', '#ff6a2a', '#4a3e58', '#100c16', '#4e4460'] })
};

// Las 9 cuevas del primer mundo. zone = zona donde está (su nivel de peligro es zone x 2). ang y rad = dónde, medido desde el centro
// (ang en cuartos de vuelta desde el sector del jefe final; rad en casillas). cust = su custodio. esc = quién lo acompaña.
// art = el artefacto que guarda: [nombre, dibujo, color].
G.CAVES = {
  madriguera: { name: 'Madriguera Honda', boss: 'madre', zone: 1, ang: -0.32, rad: 42, cust: 'c_limo', esc: ['limogrande', 'limo', 'limo'], art: ['Semilla Primera', 'semilla', '#7ac03a'] },
  colmillo:   { name: 'Cueva del Colmillo', boss: 'madre', zone: 1, ang: 1.32, rad: 52, cust: 'c_lobo', esc: ['lobo', 'lobo', 'lobo'], art: ['Colmillo de Luna', 'colmillo', '#d8e8ff'] },
  tejedora:   { name: 'Gruta de la Tejedora', boss: 'madre', zone: 2, ang: 0.65, rad: 104, cust: 'c_arana', esc: ['arana', 'arana', 'arana', 'arana'], art: ['Seda Eterna', 'seda', '#e8e0f0'] },
  eco:        { name: 'Mina del Eco', boss: 'heraldo', zone: 2, ang: 2.32, rad: 92, cust: 'c_escudero', esc: ['escudero', 'arquero', 'arquero'], art: ['Campana Muda', 'campana', '#f2c230'] },
  pozo:       { name: 'Pozo de los Ahogados', boss: 'heraldo', zone: 3, ang: 1.68, rad: 162, cust: 'c_sapo', esc: ['escupidor', 'sapo', 'sapo'], art: ['Lágrima del Pozo', 'lagrima', '#5ac8ff'] },
  cripta:     { name: 'Cripta del Susurro', boss: 'heraldo', zone: 3, ang: 0.29, rad: 150, cust: 'c_nigro', esc: ['osario', 'osario', 'brujo'], art: ['Vela Fría', 'vela', '#9ad0ff'] },
  santuario:  { name: 'Santuario Hundido', boss: 'caudillo', zone: 3, ang: 2.71, rad: 140, cust: 'c_sombra', esc: ['sombra', 'chaman', 'bruto'], art: ['Máscara sin Rostro', 'mascara', '#e8e0d0'] },
  fosa:       { name: 'Fosa de Ceniza', boss: 'caudillo', zone: 4, ang: 3.32, rad: 212, cust: 'c_golem', esc: ['golem', 'cenizo', 'cenizo'], art: ['Corazón de Ceniza', 'corazon', '#ff6a2a'] },
  horno:      { name: 'Horno Viejo', boss: 'caudillo', zone: 4, ang: 1.22, rad: 208, cust: 'c_anima', esc: ['anima', 'anima', 'mecha'], art: ['Brasa Primera', 'brasa', '#ffb04a'] }
};
G.CAVE_KEYS = Object.keys(G.CAVES);
G.CAVE_ROOMS = [10, 12];   // las cuevas son más largas que un calabozo

// Trofeos de caza. Cada enemigo suelta uno normal (TROPHY_P[0] de probabilidad) y su versión élite, uno mejor (TROPHY_P[1]).
// [trofeo normal, trofeo del élite, dibujo, dibujo del élite, color]
G.TROPHY_P = [0.3, 0.6];
const TROPHY_SRC = {
  limo: ['Gota de limo', 'Núcleo de limo rey', 'gota', 'nucleo', '#58c06a'],
  limot: ['Baba tóxica', 'Vesícula pestilente', 'gota', 'frasco', '#a8c83a'],
  lobo: ['Colmillo de lobo', 'Colmillo de alfa', 'colmillo', 'colmillo', '#e8e0c8'],
  bandido: ['Máscara de bandido', 'Sable del capitán', 'mascara', 'arma', '#c84a3a'],
  arquero: ['Carcaj gastado', 'Arco del veterano', 'tela', 'arma', '#a87a4c'],
  osario: ['Hueso tallado', 'Cráneo guardián', 'hueso', 'mascara', '#d8d0b8'],
  brujo: ['Varita rota', 'Sombrero del archibrujo', 'arma', 'tela', '#b060e0'],
  bruto: ['Eslabón de bruto', 'Delantal del carnicero', 'nucleo', 'tela', '#a84a4a'],
  cenizo: ['Brasa apagada', 'Yelmo de ceniza', 'brasa', 'mascara', '#e0703a'],
  espectro: ['Jirón espectral', 'Lamento embotellado', 'tela', 'frasco', '#9ad0e8'],
  jabali: ['Colmillo de jabalí', 'Cuero de jabalí furioso', 'colmillo', 'piel', '#b08a60'],
  ciervo: ['Asta de ciervo', null, 'cuerno', null, '#c8a070'],
  arana: ['Pata de araña', 'Glándula de matriarca', 'pata', 'frasco', '#8a6ab0'],
  cazador: ['Trampa de cazador', 'Ballesta del veterano', 'nucleo', 'arma', '#8a9a6a'],
  oso: ['Garra de oso', 'Pata de oso feroz', 'garra', 'pata', '#8a6040'],
  sapo: ['Anca de sapo', 'Lengua colosal', 'pata', 'gota', '#6aa84a'],
  golem: ['Esquirla de gólem', 'Corazón de gólem antiguo', 'brasa', 'nucleo', '#8a5ac0'],
  anima: ['Ceniza viva', 'Llama mayor', 'brasa', 'brasa', '#ff9a4a'],
  escudero: ['Remache de escudo', 'Blasón real', 'nucleo', 'sello', '#8a94aa'],
  nigromante: ['Página maldita', 'Cetro del gran nigromante', 'tela', 'arma', '#7be07b'],
  sombra: ['Velo de sombra', 'Daga de la maestra', 'tela', 'arma', '#8a6ac0'],
  limogrande: ['Gelatina madre', 'Núcleo ancestral', 'gota', 'nucleo', '#3f9a4f']
};
// Cada trofeo: { name, ic: [dibujo, color], y de dónde sale: mob / elite (clave del enemigo), den (bestia de guarida),
// cave (custodio de esa cueva), guard (guardián de un calabozo de ese estilo) o boss (esencia de ese jefe) }
G.TROPHIES = {};
for (const k in TROPHY_SRC) {
  const t = TROPHY_SRC[k];
  G.TROPHIES[k] = { name: t[0], ic: [t[2], t[4]], mob: k };
  if (t[1]) G.TROPHIES[k + '_e'] = { name: t[1], ic: [t[3], t[4]], elite: k, fine: 1 };
}
Object.assign(G.TROPHIES, {
  d_lobo:   { name: 'Pelaje plateado', ic: ['piel', '#c8d0e0'], den: 'lobo', fine: 2 },
  d_jabali: { name: 'Colmillo del gran jabalí', ic: ['colmillo', '#f0e0b0'], den: 'jabali', fine: 2 },
  d_ciervo: { name: 'Asta blanca', ic: ['cuerno', '#f4f4ff'], den: 'ciervo', fine: 2 },
  d_arana:  { name: 'Seda de guarida', ic: ['pata', '#e0c8ff'], den: 'arana', fine: 2 },
  d_oso:    { name: 'Garra del oso viejo', ic: ['garra', '#c8c0b0'], den: 'oso', fine: 2 },
  d_sapo:   { name: 'Piel dorada', ic: ['piel', '#f2c230'], den: 'sapo', fine: 2 },
  g_0: { name: 'Sello de cripta', ic: ['sello', '#a8a8b4'], guard: 0, fine: 2 },
  g_1: { name: 'Sello de mina', ic: ['sello', '#b07a40'], guard: 1, fine: 2 },
  g_2: { name: 'Sello de templo', ic: ['sello', '#7ad0c0'], guard: 2, fine: 2 },
  e_madre:    { name: 'Savia de la Madre', ic: ['esencia', '#7ac03a'], boss: 'madre', fine: 3 },
  e_heraldo:  { name: 'Chispa del Heraldo', ic: ['esencia', '#5ac8ff'], boss: 'heraldo', fine: 3 },
  e_caudillo: { name: 'Sangre del Caudillo', ic: ['esencia', '#e8503a'], boss: 'caudillo', fine: 3 }
});
for (const k of G.CAVE_KEYS) G.TROPHIES['c_' + k] = { name: 'Marca: ' + G.CAVES[k].name, ic: ['marca', G.CAVES[k].art[2]], cave: k, fine: 2 };

// ---------- Los jefes ----------
// arts = las cuevas cuyos artefactos pide. troph = los 6 trofeos de bronce, de plata y de oro. need = cuántos de cada uno.
// mult = fuerza de todo lo que hay en su arena, por dificultad. ess = la esencia que suelta. zone, ang, rad = dónde está su altar.
// El jefe final (final: true) pide las cabezas de los otros tres en esa dificultad o mejor; las cabezas no se gastan.
G.BOSS_NEED = [3, 2, 1];
G.BOSSES = {
  madre: { name: 'Madre de Raíces', zone: 2, ang: 1, rad: 94, arts: ['madriguera', 'colmillo', 'tejedora'], mult: [7.2, 15, 30], ess: 'e_madre',
    troph: [['limo', 'lobo', 'jabali', 'ciervo', 'arana', 'bandido'], ['lobo_e', 'jabali_e', 'arana_e', 'bandido_e', 'arquero_e', 'limogrande_e'], ['d_lobo', 'd_jabali', 'c_madriguera', 'c_colmillo', 'c_tejedora', 'g_0']],
    how: 'Es inmune mientras tenga raíces y guardianes en pie. Rompe las 8 raíces, vence a las bestias de corteza que la cuidan y pégale mientras está expuesta; cuando le vuelvan a crecer, otra vez.' },
  heraldo: { name: 'Heraldo de la Tormenta', zone: 3, ang: 2, rad: 150, arts: ['eco', 'pozo', 'cripta'], mult: [7.2, 15, 30], ess: 'e_heraldo',
    troph: [['arquero', 'cazador', 'oso', 'sapo', 'limot', 'osario'], ['oso_e', 'sapo_e', 'osario_e', 'brujo_e', 'cazador_e', 'escudero_e'], ['d_ciervo', 'd_sapo', 'c_eco', 'c_pozo', 'c_cripta', 'g_1']],
    how: 'No tiene defensas: siempre se le puede pegar. Cada tanto se queda quieto y canaliza una tormenta; si en esos segundos le haces suficiente daño, la rompes y queda aturdido. Si no, cae sobre toda la arena.' },
  caudillo: { name: 'Caudillo de la Horda', zone: 4, ang: 3, rad: 205, arts: ['santuario', 'fosa', 'horno'], mult: [7.2, 15, 30], ess: 'e_caudillo',
    troph: [['brujo', 'bruto', 'cenizo', 'espectro', 'anima', 'golem'], ['bruto_e', 'cenizo_e', 'espectro_e', 'golem_e', 'nigromante_e', 'sombra_e'], ['d_oso', 'd_arana', 'c_santuario', 'c_fosa', 'c_horno', 'g_2']],
    how: 'Manda a su horda desde el trono, con sus campeones al frente, y te arroja lanzas. Solo baja a pelear cuando acabas con la oleada; si no le quitas suficiente vida, regresa al trono y llama a otra más grande.' },
  yermo: { name: 'Señor del Yermo', final: true, heads: ['madre', 'heraldo', 'caudillo'], mult: [9, 19, 38],
    how: 'Lleva armadura: mientras tenga hombreras y yelmo casi no le haces daño. Pégale del lado de la pieza que quieras romper; cada hombrera rota lo debilita y sin yelmo deja de lanzar anillos. Sin armadura queda expuesto, hasta que la vuelve a forjar.' }
};
G.BOSS_KEYS = Object.keys(G.BOSSES);
G.CHAINS = [{ bosses: ['madre', 'heraldo', 'caudillo'], final: 'yermo', set: 'yermo' }];
G.WORLDS[0].chain = 0;
// Cuánta vida debe perder para que vuelva a protegerse: una ronda por cada corte, más la última.
G.BOSS_GATES = [[0.66, 0.33], [0.75, 0.5, 0.25], [0.8, 0.6, 0.4, 0.2]];
// Premio por dificultad: oro, esencias, rareza mínima de cada objeto, estrellas y probabilidad de un único. El final da el doble de oro.
G.BOSS_REW = { gold: [500, 1500, 4000], ess: [1, 2, 4], items: [[3, 2], [4, 3, 3], [4, 4, 3]], q: [0, 1, 2], uniq: [0.05, 0.15, 0.35] };

// Enemigos de la cadena: custodios (cust), jefes de arena (ai: 'arena') y sus defensas (ai: 'part').
// cust: cada cuántos segundos llama refuerzos y cuáles. mech: cómo pelea el jefe (ver js/jefes.js).
const CUST = function (base, o) { return Object.assign({}, G.ENEMIES[base], { en: null, pl: null, pack: [1, 1], boss: true, mini: true, aggro: 190, leash: 900, r: 11, xp: 220 }, o); };
Object.assign(G.ENEMIES, {
  c_limo:     CUST('limogrande', { name: 'Limo Primigenio', scale: 2.6, hp: 600, dmg: 12, spd: 34, range: 17, split: ['limogrande', 3], cust: { every: 7, adds: ['limo', 3] } }),
  c_lobo:     CUST('lobo', { name: 'Colmillo Viejo', scale: 2.2, hp: 560, dmg: 14, spd: 76, cust: { every: 10, adds: ['lobo', 2] }, pal: { b: '#5a5a70', e: '#ff3a3a', w: '#d8d8f0' } }),
  c_arana:    CUST('arana', { name: 'La Tejedora', scale: 2.4, hp: 580, dmg: 13, spd: 62, range: 16, cust: { every: 8, adds: ['arana', 3], web: 1 }, pal: { b: '#4a2a6a', e: '#ff3a3a', w: '#c8a0f0' } }),
  c_escudero: CUST('escudero', { name: 'Centinela del Eco', scale: 1.9, hp: 760, dmg: 16, spd: 44, range: 20, cust: { every: 11, adds: ['arquero', 2] }, pal: { h: '#c8b070', b: '#7a6a3a', d: '#f2c230', l: '#4a4030', s: '#e8c8a0', e: '#1a1018', a: '#c8b070' } }),
  c_sapo:     CUST('escupidor', { name: 'Madre del Fango', scale: 2.4, hp: 720, dmg: 13, spd: 36, n: 3, spread: 0.6, cust: { every: 9, adds: ['sapo', 2] }, pal: { b: '#3a6a5a', w: '#b8f0d8', e: '#1a1018' } }),
  c_nigro:    CUST('nigromante', { name: 'El Que Susurra', scale: 1.8, hp: 640, dmg: 14, spd: 44, n: 3, spread: 0.5, cust: { every: 12, adds: ['osario', 2] }, pal: { h: '#1a2a3a', b: '#22344a', d: '#9ad0ff', l: '#101a2a', s: '#c8e0f0' }, pc: '#9ad0ff' }),
  c_sombra:   CUST('sombra', { name: 'La Sin Rostro', scale: 1.8, hp: 660, dmg: 18, spd: 66, cd: 1.8, cust: { every: 10, adds: ['sombra', 1] }, pal: { h: '#e8e0d0', b: '#2a2034', d: '#e8e0d0', l: '#1a1420', s: '#e8e0d0', e: '#1a1018' } }),
  c_golem:    CUST('golem', { name: 'Titán de Ceniza', scale: 2.5, hp: 900, dmg: 22, spd: 34, slam: 30, range: 26, cust: { every: 12, adds: ['cenizo', 2], ring: 12 }, r: 13, pal: { h: '#7a5a6a', b: '#8a5a4a', d: '#ffb04a', l: '#4a3038', s: '#8a5a4a', e: '#ffd84a' } }),
  c_anima:    CUST('anima', { name: 'Ánima del Horno', scale: 2.4, hp: 620, dmg: 12, spd: 54, n: 4, spread: 0.7, cust: { every: 9, adds: ['anima', 2], ring: 10 } })
});
const ARENA = function (o) { return Object.assign({ boss: true, arena: true, tele: true, aggro: 999, leash: 9999, pack: [1, 1], scale: 1 }, o); };
Object.assign(G.ENEMIES, {
  madre: ARENA({ name: 'Madre de Raíces', big: 'madre', fixed: true, scale: 2.4, pal: { b: '#3a2a22', d: '#4a7a34', h: '#6a4a34', s: '#6a4a34', e: '#ffe27a', y: '#ff8a1a' }, hp: 1500, dmg: 14, spd: 0, ai: 'arena', xp: 600, r: 18, pc: '#ffb04a',
    mech: { move: 'fixed', rounds: ['both'], parts: { key: 'raiz', n: [8, 8, 8], rad: 78 }, open: [11, 9, 8], stagger: 2,
      waves: [[['ch_ent', 1], ['arana', 3]], [['ch_arana', 1], ['ch_ent', 1], ['lobo', 2]], [['ch_ent', 2], ['arana', 2]], [['ch_ent', 1], ['ch_arana', 2]]],
      kit: [{ t: 'zones', on: 'shield', every: 5.5, n: [2, 3, 4], r: 18, delay: 0.85, gap: 0.45, c: '#7ac03a' },
        { t: 'adds', on: 'any', every: 10, first: 7, list: [['arana', 2], ['lobo', 1]], list2: [['oso', 1], ['arana', 2]], max: 7 },
        { t: 'rain', on: 'shield', tier: 2, every: 7, n: 6, r: 16, delay: 1.1, c: '#7ac03a' },
        { t: 'ring', on: 'open', every: 2.8, n: [10, 14, 18], spd: 80 }] } }),
  raiz: { name: 'Raíz', big: 'raiz', part: true, fixed: true, tele: true, pal: { b: '#4a3428', d: '#d8d0b0', e: '#ffb04a' }, hp: 70, dmg: 12, spd: 0, ai: 'part', range: 34, slam: 20, wind: 0.7, cd: 2, shot: [5, 125], aggro: 999, leash: 9999, xp: 0, r: 6, pack: [1, 1], pc: '#ffb04a' },
  heraldo: ARENA({ name: 'Heraldo de la Tormenta', big: 'heraldo', float: true, scale: 2, pal: { b: '#4a66c0', d: '#7ad8ff', h: '#2c3c80', s: '#c8d8f0', e: '#ffffff', y: '#ffd84a' }, hp: 2300, dmg: 15, spd: 50, ai: 'arena', xp: 600, r: 12, pc: '#8adcff',
    mech: { style: 'duel', gim: 'channel', move: 'float', pause: 3, chan: { every: [15, 13, 11], dur: [5, 4.5, 4], need: [0.06, 0.07, 0.08], n: [14, 18, 24] },
      waves: [[['ch_rayo', 1], ['anima', 2]], [['ch_centella', 2], ['brujo', 2]], [['ch_rayo', 1], ['ch_centella', 1], ['anima', 2]], [['ch_rayo', 2], ['ch_centella', 1]]],
      kit: [{ t: 'zones', on: 'free', every: 4, n: [4, 6, 8], r: 16, delay: 0.75, gap: 0.3, c: '#5ac8ff' },
        { t: 'blink', on: 'free', every: 5 },
        { t: 'ring', on: 'free', every: 7, n: [10, 14, 18], spd: 90 },
        { t: 'rain', on: 'any', tier: 2, every: 6, n: 6, r: 16, delay: 1, c: '#5ac8ff' },
        { t: 'adds', on: 'any', every: 12, first: 9, list: [['anima', 2]], list2: [['anima', 2], ['brujo', 1]], max: 6 }] } }),
  caudillo: ARENA({ name: 'Caudillo de la Horda', big: 'caudillo', held: ['verdugo', 0], scale: 2.2, pal: { b: '#6a2a22', d: '#f2c230', h: '#e8e0c8', s: '#c89070', e: '#ff3a3a', y: '#e8e0c8', l: '#3a2420' }, hp: 1700, dmg: 18, spd: 52, ai: 'arena', range: 26, slam: 26, cd: 1.3, wind: 0.7, xp: 600, r: 13, pc: '#ffb04a',
    mech: { move: 'throne', rounds: ['wave'], open: [16, 14, 12], stagger: 0,
      waves: [[['ch_bruto', 1], ['bandido', 4], ['arquero', 2]], [['ch_jabali', 2], ['cenizo', 3], ['escudero', 2]], [['ch_bruto', 1], ['ch_jabali', 1], ['mecha', 2], ['chaman', 1], ['cenizo', 2]], [['ch_bruto', 2], ['golem', 1], ['sombra', 2], ['nigromante', 1]]],
      kit: [{ t: 'zones', on: 'shield', every: 3.5, n: [1, 2, 3], r: 15, delay: 0.8, gap: 0.4, c: '#ffb04a' },
        { t: 'rain', on: 'shield', tier: 1, every: 8, n: 5, r: 16, delay: 1.1, c: '#ffb04a' },
        { t: 'leap', on: 'open', every: 5, first: 3, r: 32, delay: 0.9 },
        { t: 'adds', on: 'open', every: 7, first: 4, list: [['cenizo', 2]], list2: [['cenizo', 2], ['escudero', 1]], max: 6 },
        { t: 'ring', on: 'open', tier: 1, every: 6, n: [0, 10, 14], spd: 85 }] } }),
  yermo: ARENA({ name: 'Señor del Yermo', big: 'lord', held: ['mandoble', 7], scale: 2.3, pal: G.ENEMIES.jefe.pal, hp: 3200, dmg: 21, spd: 44, ai: 'arena', range: 26, slam: 26, cd: 1.3, wind: 0.75, xp: 1200, r: 14, pc: '#ff8a3a',
    mech: { style: 'duel', gim: 'armor', move: 'hunt', pause: 3, stagger: 2.5, armor: [{ key: 'pl_hombro', off: [-11, -20] }, { key: 'pl_hombro', off: [11, -20] }, { key: 'pl_yelmo', off: [0, -27] }],
      waves: [[['ch_golem', 1], ['espectro', 3], ['anima', 2]], [['ch_verdugo', 2], ['cenizo', 3], ['mecha', 2]], [['ch_golem', 1], ['ch_verdugo', 1], ['sombra', 2], ['nigromante', 1], ['escudero', 2]]],
      kit: [{ t: 'ring', on: 'helm', every: 4.5, n: [10, 14, 18], spd: 80 },
        { t: 'leap', on: 'hunt', every: 6.5, first: 4, r: 34, delay: 0.9 },
        { t: 'rain', on: 'any', every: 7, n: [3, 5, 7], r: 17, delay: 1.1, c: '#ff8a3a', pool: 1 },
        { t: 'zones', on: 'any', tier: 1, every: 5, n: [0, 2, 3], r: 16, delay: 0.8, gap: 0.35, c: '#ff8a3a' },
        { t: 'adds', on: 'any', every: 12, first: 9, list: [['espectro', 2]], list2: [['espectro', 2], ['cenizo', 2]], max: 6 }] } }),
  // las piezas de su armadura van pegadas a su cuerpo (att) y se rompen por separado
  pl_hombro: { name: 'Hombrera', big: 'pl_hombro', part: true, fixed: true, att: true, pal: { b: '#3a2a4a', d: '#ff6a2a', e: '#e8e0c8' }, hp: 280, dmg: 0, spd: 0, ai: 'attach', aggro: 999, leash: 9999, xp: 0, r: 6, pack: [1, 1], pc: '#ff8a3a' },
  pl_yelmo: { name: 'Yelmo', big: 'pl_yelmo', part: true, fixed: true, att: true, pal: { b: '#3a2a4a', d: '#ff6a2a', e: '#e8e0c8' }, hp: 340, dmg: 0, spd: 0, ai: 'attach', aggro: 999, leash: 9999, xp: 0, r: 6, pack: [1, 1], pc: '#ff8a3a' }
});

// ---------- La armadura del jefe final ----------
// Seis piezas únicas que no caen: las forja la herrera con esencias de los tres jefes, y cada victoria contra el jefe final
// desbloquea dos (bronce, plata y oro). unlock = qué piezas abre cada dificultad. cost = oro y esencias de cada jefe por pieza.
// tiers = bono por llevar puestas 2, 4 o las 6.
Object.assign(G.UNIQUES, {
  y_pies:    { name: 'Grebas del Yermo', set: 'yermo', base: 'grebas', mat: 7, mat2: 5, bonus: { mov: 8 }, desc: 'Pisan la ceniza sin hundirse.' },
  y_guantes: { name: 'Puños del Yermo', set: 'yermo', base: 'guanteletes', mat: 7, mat2: 4, bonus: { dmg: 10 }, desc: 'Todavía guardan el calor de la forja.' },
  y_cabeza:  { name: 'Yelmo del Yermo', set: 'yermo', base: 'cuernos', mat: 7, mat2: 0, bonus: { crit: 8 }, desc: 'Los cuernos de quien mandaba aquí.' },
  y_capa:    { name: 'Manto del Yermo', set: 'yermo', base: 'pieles', mat: 7, mat2: 6, bonus: { regen: 2 }, desc: 'Humea, pero no quema a quien lo lleva.' },
  y_pecho:   { name: 'Coraza del Yermo', set: 'yermo', base: 'coraza', mat: 7, mat2: 1, bonus: { maxHp: 120 }, desc: 'Con una brasa viva donde va el corazón.' },
  y_mano:    { name: 'Baluarte del Yermo', set: 'yermo', base: 'paves', mat: 7, mat2: 2, bonus: { block: 8 }, desc: 'Obsidiana que no se astilla.' }
});
G.SETS = {
  yermo: { name: 'Armadura del Yermo', boss: 'yermo', pieces: ['y_pies', 'y_guantes', 'y_cabeza', 'y_capa', 'y_pecho', 'y_mano'],
    unlock: [['y_pies', 'y_guantes'], ['y_cabeza', 'y_capa'], ['y_pecho', 'y_mano']], cost: [{ gold: 1500, ess: 1 }, { gold: 4000, ess: 2 }, { gold: 10000, ess: 4 }],
    tiers: [[2, { dmg: 15 }], [4, { hpPct: 20, armPct: 20 }], [6, { spd: 20, crit: 15, leech: 3 }]] }
};
G.UNIQ_KEYS = Object.keys(G.UNIQUES).filter(function (k) { return !G.UNIQUES[k].set; }); // las piezas de armadura de jefe no caen al azar

// ---------- Campeones: los monstruos grandes de las hordas de los jefes ----------
// Solo salen en las arenas. Pelean como el élite de su especie, con mucha más vida.
G.BOSS_PACE = [1, 0.85, 0.7];   // cada cuánto ataca un jefe según la dificultad (menos = más seguido)
const CHAMP = function (base, o) { return Object.assign({}, G.ENEMIES[base], { en: null, pl: null, pack: [1, 1], champ: true, aggro: 999, leash: 9999, xp: 0, beast: null, flee: false, neutral: false, split: null }, o); };
Object.assign(G.ENEMIES, {
  ch_ent:      CHAMP('oso', { name: 'Bestia de corteza', scale: 2.1, hp: 420, dmg: 22, spd: 44, slam: 24, range: 20, r: 12, pal: { b: '#4a5a2a', w: '#9a8a4a', e: '#ffb04a' } }),
  ch_arana:    CHAMP('arana', { name: 'Tejedora mayor', scale: 2, hp: 300, dmg: 18, spd: 64, range: 15, r: 10, pal: { b: '#3a2a22', e: '#ffb04a', w: '#8a6a4a' } }),
  ch_rayo:     CHAMP('golem', { name: 'Coloso de tormenta', scale: 2.1, hp: 460, dmg: 24, spd: 34, r: 12, pal: { h: '#3a4a8a', b: '#4a66c0', d: '#7ad8ff', l: '#2a3460', s: '#4a66c0', e: '#ffffff' } }),
  ch_centella: CHAMP('anima', { name: 'Centella mayor', scale: 1.9, hp: 260, dmg: 14, spd: 54, n: 3, spread: 0.5, r: 9, pal: { b: '#7ad8ff', e: '#0a2a4a' }, pc: '#8adcff' }),
  ch_bruto:    CHAMP('bruto', { name: 'Campeón de la horda', scale: 2.2, hp: 480, dmg: 24, spd: 38, slam: 26, range: 24, r: 12 }),
  ch_jabali:   CHAMP('jabali', { name: 'Jabalí de guerra', scale: 2.2, hp: 380, dmg: 22, spd: 60, r: 11, pal: { b: '#5a2a22', w: '#f0e8d0', e: '#ff3a3a' } }),
  ch_golem:    CHAMP('golem', { name: 'Titán de obsidiana', scale: 2.3, hp: 560, dmg: 26, spd: 32, slam: 28, range: 24, r: 13 }),
  ch_verdugo:  CHAMP('espectro', { name: 'Verdugo espectral', scale: 2, hp: 320, dmg: 22, spd: 62, range: 16, r: 10, pal: { b: '#ff9a6a', e: '#3a1008' } }),
  // los del Reverso
  ch_zangano:  CHAMP('acechador', { name: 'Zángano mayor', scale: 2.1, hp: 380, dmg: 22, spd: 72, r: 11, pal: { b: '#a02a4a', e: '#ffd84a', w: '#ff8aa0' } }),
  ch_larva:    CHAMP('limoab', { name: 'Larva real', scale: 2.4, hp: 440, dmg: 18, spd: 40, range: 16, r: 12, pal: { b: '#c83a6a', w: '#ffd0e0', e: '#3a0818' } }),
  ch_ahogado:  CHAMP('caballero', { name: 'Ahogado mayor', scale: 2, hp: 460, dmg: 24, spd: 50, range: 20, r: 11, pal: { h: '#3a6a6a', b: '#2a4a4a', d: '#7affd0', l: '#1a3030', s: '#8ab0a8', e: '#7affd0' } }),
  ch_farolero: CHAMP('fatuo', { name: 'Ánima del farol', scale: 2, hp: 280, dmg: 15, spd: 56, n: 4, spread: 0.7, r: 9 }),
  ch_gelido:   CHAMP('coloso', { name: 'Coloso gélido', scale: 2.3, hp: 580, dmg: 27, spd: 32, slam: 28, r: 13, pal: { h: '#e8f4ff', b: '#3a6a9a', d: '#7fd8f0', l: '#1a3a5a', s: '#e8f4ff', a: '#5a8ab0' } }),
  ch_escarcha: CHAMP('vigia', { name: 'Arquera de escarcha', scale: 1.8, hp: 300, dmg: 20, r: 9, pal: { h: '#c8e0ff', b: '#2a4a7a', d: '#7fd8f0', l: '#1a2a4a', s: '#c8e0ff', e: '#7affd0' } }),
  ch_guardia:  CHAMP('caballero', { name: 'Guardia de la Reina', scale: 2.1, hp: 480, dmg: 25, range: 20, r: 11, pal: { h: '#e8f4ff', b: '#2a4a7a', d: '#ff5ad0', l: '#1a2a4a', s: '#c8e0ff', e: '#ff5ad0' } })
});

// ============================================================
// LA CADENA DE JEFES DE EL REVERSO: la misma idea, con cuevas, jefes y armadura propios.
// ============================================================
Object.assign(G.CHAIN_PALS, {
  colmena:  Object.assign({}, DUN_BASE, { name: 'Colmena', pillar: '#a83a5a', ground: ['#5a2a3a', '#5a2a3a', '#4a1a3a', '#6a3a4a', '#4a2030', '#4a2434', '#2a101c', '#4a4450', '#ff5a7a', '#6a3a4a', '#1a0c12', '#7a4456'] }),
  barquero: Object.assign({}, DUN_BASE, { name: 'Marisma', pillar: '#5a9a8a', ground: ['#2a4a4a', '#2a4a4a', '#14403a', '#345a58', '#203a3a', '#243e3c', '#0e2424', '#4a4450', '#7affd0', '#345a58', '#0a1616', '#3e6a66'] }),
  sierpe:   Object.assign({}, DUN_BASE, { name: 'Hielo', pillar: '#b8e0ff', ground: ['#4a6a8a', '#4a6a8a', '#2a5a9a', '#5a7a9a', '#3a5a7a', '#3e5e7c', '#1a3454', '#4a4450', '#9fe0ff', '#5a7a9a', '#10202e', '#6a8cae'] }),
  reinaf:   Object.assign({}, DUN_BASE, { name: 'Salón de la Reina', pillar: '#c8a0f0', ground: ['#3a2a5a', '#3a2a5a', '#2a2a7a', '#4a3a6a', '#2a2048', '#30244e', '#161030', '#4a4450', '#ff5ad0', '#4a3a6a', '#0e0a1c', '#56447e'] })
});
Object.assign(G.CAVES, {
  criadero:    { name: 'Criadero Violeta', boss: 'colmena', zone: 1, ang: -0.32, rad: 42, cust: 'c_limoab', esc: ['limoab', 'limoab', 'acechador'], art: ['Huevo Latente', 'semilla', '#ff5a7a'] },
  colmillar:   { name: 'El Colmillar', boss: 'colmena', zone: 1, ang: 1.32, rad: 52, cust: 'c_acech', esc: ['acechador', 'acechador', 'acechador'], art: ['Garra Carmesí', 'colmillo', '#ff8aa0'] },
  telar:       { name: 'Telar de Espinas', boss: 'colmena', zone: 2, ang: 0.65, rad: 104, cust: 'c_cult', esc: ['cultista', 'caballero', 'caballero'], art: ['Hilo de Sangre', 'seda', '#ff5a7a'] },
  atalaya:     { name: 'Atalaya Caída', boss: 'barquero', zone: 2, ang: 2.32, rad: 92, cust: 'c_vigia', esc: ['vigia', 'caballero', 'caballero'], art: ['Farol Apagado', 'vela', '#7affd0'] },
  osario:      { name: 'Osario Anegado', boss: 'barquero', zone: 3, ang: 1.68, rad: 162, cust: 'c_cab', esc: ['caballero', 'fatuo', 'fatuo'], art: ['Moneda del Barquero', 'moneda', '#d8b060'] },
  fangal:      { name: 'Fangal de los Susurros', boss: 'barquero', zone: 3, ang: 0.29, rad: 150, cust: 'c_escup', esc: ['escupidor', 'limoab', 'limoab'], art: ['Remo Roto', 'remo', '#a8804a'] },
  espejos:     { name: 'Sala de los Espejos', boss: 'sierpe', zone: 3, ang: 2.71, rad: 140, cust: 'c_reflejo', esc: ['sombra', 'vigia', 'coloso'], art: ['Esquirla de Espejo', 'esquirla', '#c8e0ff'] },
  forjafria:   { name: 'Forja Fría', boss: 'sierpe', zone: 4, ang: 3.32, rad: 212, cust: 'c_col', esc: ['coloso', 'caballero', 'caballero'], art: ['Corazón Helado', 'corazon', '#7fd8f0'] },
  grietahielo: { name: 'Grieta de Hielo', boss: 'sierpe', zone: 4, ang: 1.22, rad: 208, cust: 'c_fatuo', esc: ['fatuo', 'fatuo', 'mecha'], art: ['Escama Azul', 'escama', '#5aa8ff'] }
});
const REV_SRC = {
  limoab: ['Gota del vacío', 'Núcleo del vacío', 'gota', 'nucleo', '#3ad0c8'],
  acechador: ['Colmillo de acechador', 'Colmillo del alfa acechador', 'colmillo', 'colmillo', '#d0a0ff'],
  cultista: ['Capucha de cultista', 'Báculo del sumo cultista', 'tela', 'arma', '#7fd8f0'],
  vigia: ['Virote de vigía', 'Yelmo del vigía mayor', 'arma', 'mascara', '#c8d0e8'],
  caballero: ['Guantelete hueco', 'Mandoble maldito', 'nucleo', 'arma', '#9a8ab0'],
  coloso: ['Vértebra de coloso', 'Cráneo de coloso antiguo', 'hueso', 'mascara', '#d8d0f0'],
  fatuo: ['Chispa fatua', 'Llama fatua mayor', 'brasa', 'brasa', '#7affd0'],
  mecha: ['Mecha húmeda', 'Barril del mechero loco', 'brasa', 'nucleo', '#e0a040'],
  chaman: ['Amuleto de chamán', 'Tocado del chamán mayor', 'sello', 'tela', '#5aa85a'],
  escupidor: ['Saco de veneno', 'Glándula pútrida', 'frasco', 'frasco', '#a05fd0']
};
for (const k in REV_SRC) {
  const t = REV_SRC[k];
  G.TROPHIES[k] = { name: t[0], ic: [t[2], t[4]], mob: k };
  G.TROPHIES[k + '_e'] = { name: t[1], ic: [t[3], t[4]], elite: k, fine: 1 };
}
Object.assign(G.TROPHIES, {
  d_acechador: { name: 'Pelaje sombrío', ic: ['piel', '#4a4a6a'], den: 'acechador', fine: 2 },
  v_g0: { name: 'Sello abisal de cripta', ic: ['sello', '#c8a0f0'], guard: 0, w: 1, fine: 2 },
  v_g1: { name: 'Sello abisal de mina', ic: ['sello', '#ff8aa0'], guard: 1, w: 1, fine: 2 },
  v_g2: { name: 'Sello abisal de templo', ic: ['sello', '#7affd0'], guard: 2, w: 1, fine: 2 },
  v_rift:  { name: 'Esquirla de la Grieta', ic: ['brasa', '#ff5ab8'], rift: 'g', fine: 2 },
  v_riftb: { name: 'Corazón de la Grieta', ic: ['nucleo', '#ff5ab8'], rift: 'b', fine: 2 },
  e_colmena:  { name: 'Jalea carmesí', ic: ['esencia', '#ff5a7a'], boss: 'colmena', fine: 3 },
  e_barquero: { name: 'Luz de ánimas', ic: ['esencia', '#7affd0'], boss: 'barquero', fine: 3 },
  e_sierpe:   { name: 'Aliento helado', ic: ['esencia', '#9fe0ff'], boss: 'sierpe', fine: 3 }
});
for (const k in G.CAVES) if (!G.TROPHIES['c_' + k]) G.TROPHIES['c_' + k] = { name: 'Marca: ' + G.CAVES[k].name, ic: ['marca', G.CAVES[k].art[2]], cave: k, fine: 2 };
G.CAVE_KEYS = Object.keys(G.CAVES);
Object.assign(G.BOSSES, {
  colmena: { name: 'Colmena Carmesí', zone: 2, ang: 1, rad: 94, arts: ['criadero', 'colmillar', 'telar'], mult: [18, 34, 64], ess: 'e_colmena',
    troph: [['limoab', 'acechador', 'cultista', 'escudero', 'mecha', 'chaman'], ['limoab_e', 'acechador_e', 'cultista_e', 'escudero_e', 'mecha_e', 'chaman_e'], ['d_acechador', 'v_rift', 'c_criadero', 'c_colmillar', 'c_telar', 'v_g0']],
    how: 'Siempre se le puede pegar, pero de sus capullos salen crías que caminan hacia ella y la curan. Intercéptalas antes de que lleguen o rompe los capullos; si las dejas, la pelea no termina.' },
  barquero: { name: 'Barquero de la Marisma', zone: 3, ang: 2, rad: 150, arts: ['atalaya', 'osario', 'fangal'], mult: [18, 34, 64], ess: 'e_barquero',
    troph: [['caballero', 'vigia', 'sombra', 'cultista', 'escupidor', 'nigromante'], ['caballero_e', 'vigia_e', 'sombra_e', 'cultista_e', 'escupidor_e', 'nigromante_e'], ['v_rift', 'v_riftb', 'c_atalaya', 'c_osario', 'c_fangal', 'v_g1']],
    how: 'Alterna entre cuerpo y espectro. Como espectro no se le puede pegar y te persigue sembrando charcos: solo queda esquivar. Cuando toma cuerpo queda aturdido un momento: ahí se le pega.' },
  sierpe: { name: 'Sierpe del Glaciar', zone: 4, ang: 3, rad: 205, arts: ['espejos', 'forjafria', 'grietahielo'], mult: [18, 34, 64], ess: 'e_sierpe',
    troph: [['fatuo', 'coloso', 'caballero', 'limoab', 'mecha', 'sombra'], ['fatuo_e', 'coloso_e', 'caballero_e', 'limoab_e', 'mecha_e', 'sombra_e'], ['v_riftb', 'd_acechador', 'c_espejos', 'c_forjafria', 'c_grietahielo', 'v_g2']],
    how: 'Su coraza detiene casi todo lo que le llega de frente: hay que pegarle de lado o por la espalda. Gira para encararte, salvo mientras escupe su aliento de hielo: ese es el momento de rodearla.' },
  reinaf: { name: 'Reina del Reverso', final: true, heads: ['colmena', 'barquero', 'sierpe'], mult: [22, 42, 80],
    how: 'Se divide en reflejos idénticos: solo una es la verdadera. Romper un reflejo te cuesta un golpe; acertar a la Reina deshace el engaño y la deja aturdida. Los reflejos titilan apenas.' }
});
G.BOSS_KEYS = Object.keys(G.BOSSES);
G.CHAINS.push({ bosses: ['colmena', 'barquero', 'sierpe'], final: 'reinaf', set: 'reverso' });
G.WORLDS[1].chain = 1;
// A qué cadena pertenece un jefe (0 = Las Ocho Vetas, 1 = El Reverso) y en qué mundo está.
G.bossChain = function (id) { for (let i = 0; i < G.CHAINS.length; i++) if (G.CHAINS[i].final === id || G.CHAINS[i].bosses.indexOf(id) >= 0) return i; return 0; };
G.chainWorld = function (ci) { for (let w = 0; w < G.WORLDS.length; w++) if (G.WORLDS[w].chain === ci) return w; return 0; };
// El premio de un jefe en una dificultad. En El Reverso: el triple de oro, una estrella más y más probable un único.
G.bossReward = function (id, tier) {
  const B = G.BOSSES[id], R = G.BOSS_REW, ci = G.bossChain(id);
  return { gold: R.gold[tier] * (B.final ? 2 : 1) * (ci ? 3 : 1), items: R.items[tier].concat(B.final ? [4] : []), q: Math.min(3, R.q[tier] + ci),
    ess: B.ess ? R.ess[tier] : 0, uniq: Math.min(0.9, R.uniq[tier] * (B.final ? 2 : 1) * (ci ? 1.5 : 1)) };
};
Object.assign(G.ENEMIES, {
  c_limoab:  CUST('limoab', { name: 'Limo del Abismo', scale: 2.6, hp: 700, dmg: 14, spd: 46, range: 17, split: ['limoab', 4], cust: { every: 7, adds: ['limoab', 3] } }),
  c_acech:   CUST('acechador', { name: 'Acechador Primero', scale: 2.2, hp: 640, dmg: 16, spd: 80, beast: null, cust: { every: 9, adds: ['acechador', 2] }, pal: { b: '#2a1a3a', e: '#ff5ad0', w: '#7a5aa0' } }),
  c_cult:    CUST('cultista', { name: 'Hierofante Carmesí', scale: 1.9, hp: 680, dmg: 15, n: 5, spread: 0.9, cust: { every: 10, adds: ['cultista', 2], ring: 10 }, pal: { h: '#7a1a2a', b: '#5a1a2a', d: '#ff8aa0', l: '#3a1018', s: '#e0b8c0' }, pc: '#ff8aa0' }),
  c_vigia:   CUST('vigia', { name: 'Vigía Eterno', scale: 1.9, hp: 700, dmg: 22, cd: 1.6, cust: { every: 10, adds: ['vigia', 1], ring: 8 } }),
  c_cab:     CUST('caballero', { name: 'Caballero sin Nombre', scale: 2.1, hp: 860, dmg: 18, range: 20, cust: { every: 11, adds: ['caballero', 2] } }),
  c_escup:   CUST('escupidor', { name: 'Bocafango', scale: 2.5, hp: 780, dmg: 15, n: 4, spread: 0.8, cust: { every: 9, adds: ['escupidor', 1], web: 1 }, pal: { b: '#2a5a5a', w: '#a8f0e0', e: '#1a1018' } }),
  c_fatuo:   CUST('fatuo', { name: 'Aurora Errante', scale: 2.4, hp: 680, dmg: 14, n: 5, spread: 0.9, cust: { every: 8, adds: ['fatuo', 2], ring: 12 } }),
  c_col:     CUST('coloso', { name: 'Coloso Dormido', scale: 2.6, hp: 1000, dmg: 24, slam: 30, range: 26, r: 13, cust: { every: 12, adds: ['caballero', 2], ring: 12 } }),
  c_reflejo: CUST('sombra', { name: 'El Reflejo', scale: 1.9, hp: 720, dmg: 20, spd: 70, cd: 1.6, cust: { every: 9, adds: ['sombra', 2] }, pal: { h: '#c8e0ff', b: '#6a8ab0', d: '#ffffff', l: '#3a5a7a', s: '#c8e0ff', e: '#ff5ad0' } })
});
Object.assign(G.ENEMIES, {
  colmena: ARENA({ name: 'Colmena Carmesí', big: 'colmena', fixed: true, scale: 2.4, pal: { b: '#7a2a3a', d: '#ffb04a', h: '#a84a5a', s: '#7a2a3a', e: '#ffd84a', y: '#ff5a7a' }, hp: 2500, dmg: 15, spd: 0, ai: 'arena', xp: 900, r: 18, pc: '#ff8aa0',
    mech: { style: 'duel', gim: 'feed', move: 'fixed', pause: 3, feed: { key: 'capullo', n: [5, 6, 7], rad: 96, heal: [0.015, 0.018, 0.02] },
      waves: [[['ch_larva', 1], ['acechador', 3]], [['ch_zangano', 2], ['limoab', 3]], [['ch_larva', 1], ['ch_zangano', 1], ['acechador', 2]], [['ch_larva', 2], ['ch_zangano', 2]]],
      kit: [{ t: 'rain', on: 'any', every: 5, n: [4, 6, 8], r: 17, delay: 1.1, c: '#ff5a7a', pool: 1 },
        { t: 'zones', on: 'any', every: 6, n: [2, 3, 4], r: 18, delay: 0.85, gap: 0.4, c: '#ff5a7a' },
        { t: 'ring', on: 'any', every: 3.6, n: [10, 14, 18], spd: 85 }] } }),
  capullo: { name: 'Capullo', big: 'capullo', part: true, fixed: true, pal: { b: '#a83a5a', d: '#ffd0e0', e: '#ffd84a' }, hp: 90, dmg: 10, spd: 0, ai: 'part', hatch: ['cria', 8], aggro: 999, leash: 9999, xp: 0, r: 7, pack: [1, 1], pc: '#ff8aa0' },
  cria: { name: 'Cría', pl: 'Crías', tpl: 'slime', pal: { b: '#e05a7a', w: '#ffd0e0', e: '#3a0818' }, hp: 26, dmg: 0, spd: 44, ai: 'feeder', aggro: 999, leash: 9999, xp: 0, r: 5, pack: [1, 1] },
  barquero: ARENA({ name: 'Barquero de la Marisma', big: 'barquero', float: true, scale: 2.2, pal: { b: '#1e4444', d: '#7affd0', h: '#143030', s: '#8ab0a8', e: '#7affd0', y: '#c8a060' }, hp: 2400, dmg: 20, spd: 46, ai: 'arena', range: 26, slam: 26, cd: 1.3, wind: 0.7, xp: 900, r: 13, pc: '#7affd0',
    mech: { style: 'duel', gim: 'shift', move: 'hunt', pause: 3, stagger: 1.6, shift: { solid: [12, 11, 10], ghost: [6, 7, 8] },
      waves: [[['ch_ahogado', 1], ['fatuo', 2]], [['ch_farolero', 2], ['caballero', 2]], [['ch_ahogado', 2], ['ch_farolero', 1]]],
      kit: [{ t: 'leap', on: 'solid', every: 6, first: 4, r: 32, delay: 0.9 },
        { t: 'ring', on: 'solid', tier: 1, every: 6, n: [0, 12, 16], spd: 85 },
        { t: 'zones', on: 'ghost', every: 2.2, first: 1, n: [2, 3, 4], r: 16, delay: 0.8, gap: 0.35, c: '#7affd0', pool: 1 },
        { t: 'ring', on: 'ghost', every: 3, first: 1.5, n: [10, 14, 18], spd: 85 },
        { t: 'adds', on: 'any', every: 12, first: 9, list: [['fatuo', 2]], list2: [['fatuo', 2], ['caballero', 1]], max: 6 }] } }),
  sierpe: ARENA({ name: 'Sierpe del Glaciar', big: 'sierpe', float: true, scale: 2.4, frontGuard: 0.12, pal: { b: '#7ac0f0', d: '#e8f8ff', h: '#4a8ac0', s: '#ffffff', e: '#ff5ad0', y: '#ffffff' }, hp: 2400, dmg: 21, spd: 40, ai: 'arena', xp: 900, r: 15, pc: '#9fe0ff',
    mech: { style: 'duel', gim: 'flank', move: 'turn', pause: 3, turn: [1.3, 1.6, 1.9],
      waves: [[['ch_gelido', 1], ['fatuo', 3]], [['ch_escarcha', 2], ['coloso', 1]], [['ch_gelido', 1], ['ch_escarcha', 2]], [['ch_gelido', 2], ['ch_escarcha', 1]]],
      kit: [{ t: 'breath', on: 'any', every: 6.5, first: 3, dur: 2.6, n: 6, r: 15, delay: 0.7, c: '#9fe0ff', pool: 1 },
        { t: 'tail', on: 'any', every: 3.5, r: 24, delay: 0.6, c: '#9fe0ff' },
        { t: 'ring', on: 'any', every: 5.5, n: [10, 14, 18], spd: 90 },
        { t: 'rain', on: 'any', tier: 1, every: 7, n: [0, 5, 8], r: 17, delay: 1.1, c: '#9fe0ff', pool: 1 }] } }),
  reinaf: ARENA({ name: 'Reina del Reverso', big: 'queen', held: ['guadana', 6], float: true, scale: 2.4, pal: G.ENEMIES.reina.pal, hp: 4000, dmg: 23, spd: 48, ai: 'arena', range: 26, slam: 26, cd: 1.2, wind: 0.7, xp: 2000, r: 14, pc: '#7fd8f0',
    mech: { style: 'duel', gim: 'decoy', move: 'hunt', pause: 2.5, stagger: 3, decoy: { key: 'reflejo', n: [3, 4, 5], rad: 96, shot: 3 },
      waves: [[['ch_guardia', 2], ['cultista', 2]], [['ch_gelido', 1], ['ch_ahogado', 1], ['vigia', 2]], [['ch_guardia', 2], ['ch_zangano', 2], ['sombra', 2]]],
      kit: [{ t: 'ring', on: 'hunt', every: 4, n: [12, 16, 20], spd: 90 },
        { t: 'leap', on: 'hunt', every: 5.5, first: 3.5, r: 34, delay: 0.85 },
        { t: 'zones', on: 'any', every: 5, n: [2, 3, 4], r: 16, delay: 0.8, gap: 0.3, c: '#ff5ad0' },
        { t: 'rain', on: 'any', tier: 1, every: 6, n: [0, 5, 8], r: 17, delay: 1.1, c: '#7fd8f0', pool: 1 },
        { t: 'adds', on: 'hunt', every: 13, first: 10, list: [['cultista', 2]], list2: [['caballero', 2], ['cultista', 1]], max: 6 }] } }),
  // un reflejo: idéntico a ella, se rompe de un golpe
  reflejo: { name: 'Reina del Reverso', big: 'queen', held: ['guadana', 6], float: true, decoy: true, fixed: true, scale: 2.4, pal: G.ENEMIES.reina.pal, hp: 12, dmg: 14, spd: 0, ai: 'decoy', aggro: 999, leash: 9999, xp: 0, r: 14, pack: [1, 1], pc: '#7fd8f0' }
});
Object.assign(G.UNIQUES, {
  r_pies:    { name: 'Escarpes del Reverso', set: 'reverso', base: 'escarpes', mat: 6, mat2: 5, bonus: { mov: 10 }, desc: 'No dejan huella en la nieve.' },
  r_guantes: { name: 'Manoplas del Reverso', set: 'reverso', base: 'manoplas', mat: 6, mat2: 7, bonus: { dmg: 14 }, desc: 'Frías por fuera, brasa por dentro.' },
  r_cabeza:  { name: 'Máscara del Reverso', set: 'reverso', base: 'mascara', mat: 6, mat2: 3, bonus: { crit: 10 }, desc: 'Quien la lleva ve el golpe antes de darlo.' },
  r_capa:    { name: 'Estola del Reverso', set: 'reverso', base: 'estola', mat: 6, mat2: 2, bonus: { leech: 2 }, desc: 'Tejida con la luz de las ánimas.' },
  r_pecho:   { name: 'Escamas del Reverso', set: 'reverso', base: 'escamas', mat: 6, mat2: 1, bonus: { maxHp: 200 }, desc: 'La piel de la Sierpe, hecha coraza.' },
  r_mano:    { name: 'Égida del Reverso', set: 'reverso', base: 'torre', mat: 6, mat2: 4, bonus: { block: 10 }, desc: 'Un espejo que devuelve la mirada.' }
});
G.SETS.reverso = { name: 'Armadura del Reverso', boss: 'reinaf', pieces: ['r_pies', 'r_guantes', 'r_cabeza', 'r_capa', 'r_pecho', 'r_mano'],
  unlock: [['r_pies', 'r_guantes'], ['r_cabeza', 'r_capa'], ['r_pecho', 'r_mano']], cost: [{ gold: 6000, ess: 1 }, { gold: 15000, ess: 2 }, { gold: 40000, ess: 4 }],
  tiers: [[2, { dmg: 22 }], [4, { hpPct: 30, armPct: 25 }], [6, { spd: 25, crit: 20, leech: 5, power: 30 }]] };
G.UNIQ_KEYS = Object.keys(G.UNIQUES).filter(function (k) { return !G.UNIQUES[k].set; });

// ---------- Zonas rojas: más peligro y mejor botín; si caes dentro, lo que llevas se queda en una tumba ----------
// sites = [ángulo en cuartos de vuelta, distancia al centro en casillas]; rad = radio en casillas.
// Dentro: los enemigos son mult veces más fuertes; dan gold veces el oro, +luck de suerte, +star estrellas,
// uniq veces la probabilidad de un único y troph veces la de un trofeo. elites = cuántos élites guardan el centro.
G.RED = { rad: 16, mult: 1.5, gold: 2, luck: 1, star: 1, uniq: 5, troph: 2, elites: 4, sites: [[0.0, 95], [1.0, 150], [2.5, 185], [3.7, 150]] };
G.grave = null; // tu tumba: { wi, x, y, equip, bag }. Solo hay una; cualquier muerte antes de recogerla la borra.

// ---------- Clima: solo se ve, no cambia la pelea. Qué puede caer en cada zona de cada mundo (0 = la zona segura) ----------
G.CLIMA = { lluvia: 'Lluvia', tormenta: 'Tormenta', niebla: 'Niebla', nieve: 'Nevada', ceniza: 'Lluvia de ceniza' };
G.CLIMA_ZONAS = [['lluvia', 'lluvia', 'tormenta', 'niebla', 'ceniza'], ['niebla', 'lluvia', 'niebla', 'tormenta', 'nieve']];

// ---------- La armadura de cada jefe: cae pieza por pieza al vencerlo, en orden (pecho, pies, guantes, cabeza) ----------
// Con G.SET_DROP.extra de probabilidad cae una pieza más, y con .all caen todas de golpe. En plata y oro salen con más estrellas.
G.SET_DROP = { extra: 0.05, all: 0.01 };
Object.assign(G.UNIQUES, {
  m_pecho:   { name: 'Peto de Corteza', set: 'madre', base: 'peto', mat: 3, mat2: 1, bonus: { maxHp: 80 }, desc: 'Madera viva: todavía le brotan hojas.' },
  m_pies:    { name: 'Botas de Raíz', set: 'madre', base: 'botas', mat: 3, mat2: 1, bonus: { mov: 6 }, desc: 'Se agarran al suelo como si fuera suyo.' },
  m_guantes: { name: 'Guantes de Espina', set: 'madre', base: 'guantes', mat: 3, mat2: 0, bonus: { dmg: 8 }, desc: 'Cada nudillo, una púa.' },
  m_cabeza:  { name: 'Corona de Ramas', set: 'madre', base: 'corona', mat: 3, mat2: 4, bonus: { regen: 2 }, desc: 'El ojo de ámbar de la Madre, engarzado al frente.' },
  h_pecho:   { name: 'Túnica de Tormenta', set: 'heraldo', base: 'tunica', mat: 5, mat2: 2, bonus: { maxHp: 80 }, desc: 'Cruje cuando te mueves.' },
  h_pies:    { name: 'Sandalias del Rayo', set: 'heraldo', base: 'sandalias', mat: 5, mat2: 2, bonus: { mov: 7 }, desc: 'No tocan del todo el suelo.' },
  h_guantes: { name: 'Mitones de Chispa', set: 'heraldo', base: 'mitones', mat: 5, mat2: 4, bonus: { power: 10 }, desc: 'Saltan chispas entre los dedos.' },
  h_cabeza:  { name: 'Capucha del Heraldo', set: 'heraldo', base: 'capucha', mat: 5, mat2: 6, bonus: { crit: 6 }, desc: 'Debajo no se ve una cara, solo dos luces.' },
  c_pecho:   { name: 'Placas del Caudillo', set: 'caudillo', base: 'placas', mat: 0, mat2: 1, bonus: { maxHp: 90 }, desc: 'Abolladas por cien batallas, y enteras.' },
  c_pies:    { name: 'Espuelas de la Horda', set: 'caudillo', base: 'espuelas', mat: 0, mat2: 4, bonus: { mov: 6 }, desc: 'Marcan el paso de un ejército.' },
  c_guantes: { name: 'Puños del Caudillo', set: 'caudillo', base: 'guanteletes', mat: 0, mat2: 7, bonus: { dmg: 9 }, desc: 'Hechos para sostener un estandarte, o romper uno.' },
  c_cabeza:  { name: 'Yelmo del Caudillo', set: 'caudillo', base: 'yelmo', mat: 0, mat2: 4, bonus: { block: 5 }, desc: 'El penacho todavía huele a humo.' },
  q_pecho:   { name: 'Cota de Quitina', set: 'colmena', base: 'cota', mat: 3, mat2: 7, bonus: { maxHp: 140 }, desc: 'Placas de la Colmena, cosidas con su propia seda.' },
  q_pies:    { name: 'Zapatillas de Seda', set: 'colmena', base: 'zapatillas', mat: 3, mat2: 2, bonus: { mov: 9 }, desc: 'No hacen ruido ni sobre hojas secas.' },
  q_guantes: { name: 'Garfios de la Colmena', set: 'colmena', base: 'garfios', mat: 3, mat2: 7, bonus: { dmg: 12 }, desc: 'Lo que agarran no lo sueltan.' },
  q_cabeza:  { name: 'Tiara de la Larva', set: 'colmena', base: 'tiara', mat: 3, mat2: 4, bonus: { crit: 9 }, desc: 'Late despacio, como si siguiera viva.' },
  b_pecho:   { name: 'Jubón del Ahogado', set: 'barquero', base: 'jubon', mat: 2, mat2: 6, bonus: { maxHp: 140 }, desc: 'Siempre está húmedo, y nunca pesa.' },
  b_pies:    { name: 'Botas de la Marisma', set: 'barquero', base: 'botas', mat: 2, mat2: 3, bonus: { mov: 10 }, desc: 'Pisan el agua un instante antes de hundirse.' },
  b_guantes: { name: 'Guantes del Remero', set: 'barquero', base: 'guantes', mat: 2, mat2: 6, bonus: { leech: 2 }, desc: 'Cobran su pasaje a cada golpe.' },
  b_cabeza:  { name: 'Sombrero del Barquero', set: 'barquero', base: 'sombrero', mat: 2, mat2: 5, bonus: { luck: 15 }, desc: 'Con un farol pequeño colgado del ala.' },
  s_pecho:   { name: 'Tabardo de Escarcha', set: 'sierpe', base: 'tabardo', mat: 6, mat2: 2, bonus: { maxHp: 160 }, desc: 'Escamas del lomo de la Sierpe.' },
  s_pies:    { name: 'Escarpes del Glaciar', set: 'sierpe', base: 'escarpes', mat: 6, mat2: 0, bonus: { mov: 8 }, desc: 'Dejan huellas de hielo.' },
  s_guantes: { name: 'Manoplas de Hielo', set: 'sierpe', base: 'manoplas', mat: 6, mat2: 5, bonus: { dmg: 11 }, desc: 'Queman de frías.' },
  s_cabeza:  { name: 'Casco de Colmillo', set: 'sierpe', base: 'casco', mat: 6, mat2: 4, bonus: { block: 7 }, desc: 'Tallado en un solo colmillo.' }
});
Object.assign(G.SETS, {
  madre:    { name: 'Corteza de la Madre', boss: 'madre', drop: true, pieces: ['m_pecho', 'm_pies', 'm_guantes', 'm_cabeza'], tiers: [[2, { regen: 3 }], [4, { hpPct: 15, dmg: 8 }]] },
  heraldo:  { name: 'Vestiduras de la Tormenta', boss: 'heraldo', drop: true, pieces: ['h_pecho', 'h_pies', 'h_guantes', 'h_cabeza'], tiers: [[2, { power: 15 }], [4, { spd: 12, crit: 6 }]] },
  caudillo: { name: 'Arreos del Caudillo', boss: 'caudillo', drop: true, pieces: ['c_pecho', 'c_pies', 'c_guantes', 'c_cabeza'], tiers: [[2, { armPct: 12 }], [4, { dmg: 12, hpPct: 10 }]] },
  colmena:  { name: 'Quitina Carmesí', boss: 'colmena', drop: true, pieces: ['q_pecho', 'q_pies', 'q_guantes', 'q_cabeza'], tiers: [[2, { leech: 2 }], [4, { crit: 12, dmg: 12 }]] },
  barquero: { name: 'Mortaja del Barquero', boss: 'barquero', drop: true, pieces: ['b_pecho', 'b_pies', 'b_guantes', 'b_cabeza'], tiers: [[2, { mov: 8 }], [4, { luck: 25, spd: 15 }]] },
  sierpe:   { name: 'Muda de la Sierpe', boss: 'sierpe', drop: true, pieces: ['s_pecho', 's_pies', 's_guantes', 's_cabeza'], tiers: [[2, { block: 6 }], [4, { hpPct: 20, armPct: 20 }]] }
});
G.dropSetOf = function (boss) { for (const k in G.SETS) if (G.SETS[k].drop && G.SETS[k].boss === boss) return k; return null; };
G.UNIQ_KEYS = Object.keys(G.UNIQUES).filter(function (k) { return !G.UNIQUES[k].set; });

// ---------- La guía: pasos de uno en uno para quien empieza ----------
// t = qué hacer; how = cómo (un texto, o [con teclado, con los dedos]); done() = ya se cumplió; prog() = [llevas, de cuántos];
// to() = hacia dónde señalar (algo con x, y) o nada; rew = premio (gold, potions, mats, cons).
// Van en orden y de uno en uno: no poner pasos que dependan de la suerte, porque atoran todo lo que sigue.
(function () {
  const n = function (o) { return o ? Object.keys(o).length : 0; };
  const camp = function (test) { return G.wi === 0 ? G.guideNear(G.world.props, test) : null; };
  const act = function (test) { return G.guideNear(G.world.acts, test); };
  const anyHead = function () { return Object.keys(G.BOSSES).some(function (id) { return G.headTier(id) >= 0; }); };
  const ready = function (id) { return !G.BOSSES[id].final && G.bossReq(id, 0).ok; };
  G.GUIDE = [
    { t: 'Ponte una pieza de armadura', how: ['Los enemigos sueltan objetos. Abre la mochila con Tab y haz clic en uno para ponértelo.', 'Los enemigos sueltan objetos. Abre la Mochila y toca uno para ponértelo.'],
      done: function () { let k = 0; for (const sl in G.P.equip) if (G.P.equip[sl]) k++; return k >= 2; }, rew: { gold: 40 } },
    { t: 'Vence a 10 enemigos', how: 'Avisan con un signo rojo antes de pegar: ese es el momento de esquivar.',
      done: function () { return G.codex.kills >= 10; }, prog: function () { return [Math.min(10, G.codex.kills), 10]; }, rew: { gold: 60, potions: 1 } },
    { t: 'Enciende una fogata de viajero', how: 'Están junto a los caminos y se encienden al pasar. Después puedes viajar entre ellas y el campamento.',
      done: function () { return n(G.codex.ways) >= 1; }, to: function () { return act(function (p) { return p.act === 'travel' && p.zone && !(G.codex.ways || {})[p.id]; }); }, rew: { gold: 80 } },
    { t: 'Sube el campamento a Aldea', how: 'En el ayuntamiento, con 250 de oro. Da más espacio y el filtro que vende solo lo que no quieres.',
      done: function () { return G.camp.lvl >= 2; }, to: function () { return camp(function (p) { return p.k === 'hall'; }); }, rew: { mats: { madera: 10 } } },
    { t: 'Construye el huerto', how: ['En tu casa. Pide 10 de madera: se tala con E frente a un árbol.', 'En tu casa. Pide 10 de madera: se tala con el botón dorado frente a un árbol.'],
      done: function () { return G.home.huerto >= 1; }, to: function () { return camp(function (p) { return p.k === 'house'; }); }, rew: { mats: { bayas: 4, hongos: 4 } } },
    { t: 'Siembra y cosecha algo', how: 'En tu casa eliges qué sembrar en cada parcela. Cuando brille en el huerto, acércate y coséchalo.',
      done: function () { return (G.codex.harv || 0) >= 1; }, to: function () { return camp(function (p) { return p.k === (G.home.plots.some(function (pl) { return pl; }) ? 'huerto' : 'house'); }); }, rew: { mats: { trigo: 4, carne: 2 } } },
    { t: 'Cocina algo para tu barra', how: ['En tu casa. Lo que cocines se guarda y se usa con las teclas 1 a 4.', 'En tu casa. Lo que cocines se guarda y se usa tocando su casilla, abajo.'],
      done: function () { if (G.codex.cooked) return true; for (const k in G.cons) if (G.cons[k] > 0) return true; return false; }, to: function () { return camp(function (p) { return p.k === 'house'; }); }, rew: { cons: { caldo: 1 } } },
    { t: 'Supera un calabozo', how: 'Son las entradas de piedra con antorchas. Hay que vencer al guardián del fondo.',
      done: function () { return (G.codex.dungeons || 0) >= 1; }, to: function () { return act(function (p) { return p.act === 'dungeon'; }); }, rew: { gold: 200 } },
    { t: 'Doma una bestia', how: 'En las guaridas (puntos rosas del mapa). Baja la vida de la bestia sin matarla y acércate con su comida.',
      done: function () { return G.beasts.length >= 1 || (G.codex.tamed || 0) >= 1; }, to: function () { return G.guideNear(G.world.dens || [], function () { return true; }); }, rew: { mats: { manjar: 1 } } },
    { t: 'Contrata un compañero', how: 'Con la tabernera del campamento. Pelea a tu lado además de tu bestia.',
      done: function () { return n(G.allies.owned) >= 1; }, to: function () { return G.wi === 0 ? G.guideNear(G.npcs, function (q) { return q.role === 'tabernera'; }) : null; }, rew: { gold: 150 } },
    { t: 'Encuentra una cueva oculta', how: 'No salen en el mapa hasta que pasas cerca. Sigue la flecha: esta primera te la señalo yo.',
      done: function () { return n(G.codex.caves) >= 1; }, to: function () { return G.guideNear(G.world.caves || [], function () { return true; }); }, rew: { gold: 200 } },
    { t: 'Gana un artefacto', how: 'Entra a la cueva y vence a su custodio, al fondo. El artefacto se queda contigo para siempre.',
      done: function () { return n(G.codex.arts) >= 1; }, to: function () { return G.guideNear(G.world.caves || [], function (q) { return (G.codex.caves || {})[q.cave] && !G.hasArt(q.cave); }); }, rew: { gold: 300, cons: { granpocion: 1 } } },
    { t: 'Reúne lo que pide un jefe en bronce', how: ['Cada altar pide sus 3 artefactos y 6 trofeos de caza. El Tablero de jefes, junto al ayuntamiento, dice qué te falta y vende pistas de cuevas.', 'Cada altar pide sus 3 artefactos y 6 trofeos de caza. El Tablero de jefes, junto al ayuntamiento (o Mochila, Trofeos), dice qué te falta y vende pistas.'],
      done: function () { return anyHead() || Object.keys(G.BOSSES).some(ready); },
      prog: function () { let best = 0; for (const id in G.BOSSES) { if (G.BOSSES[id].final) continue; const r = G.bossReq(id, 0); let k = 0; for (const a of r.arts) if (a.ok) k++; for (const q of r.troph) if (q.have >= q.need) k++; best = Math.max(best, k); } return [best, 9]; },
      to: function () { return camp(function (p) { return p.k === 'trofeos' && !p.chain; }); }, rew: { gold: 400 } },
    { t: 'Invoca y vence a tu primer jefe', how: 'Ve a su altar (punto rojo) e invócalo en bronce. La barra de arriba dice cómo se le vence. Lleva pociones y algo cocinado.',
      done: anyHead, to: function () { return G.guideNear(G.world.altars || [], function (q) { return ready(q.boss); }); }, rew: { gold: 600, cons: { granpocion: 2 } } },
    { t: 'Vence al Señor del Yermo', how: 'Se invoca con las cabezas de los tres jefes, en el altar más lejano. Al caer abre el portal.',
      done: function () { return G.headTier('yermo') >= 0 || !!(G.codex.boss && G.codex.boss[G.WORLDS[0].boss]); },
      prog: function () { let k = 0; for (const h of G.BOSSES.yermo.heads) if (G.headTier(h) >= 0) k++; return [k, 3]; },
      to: function () { return G.wi === 0 ? G.guideNear(G.world.altars || [], function (q) { return q.boss === 'yermo'; }) : null; }, rew: { gold: 1000 } },
    { t: 'Cruza el portal a El Reverso', how: 'Está junto al altar del Señor del Yermo. Allá todo es más fuerte, y el botín también.',
      done: function () { return !!G.codex.reverso || G.wi === 1 || (G.wi === 2 && G.dun && G.dun.parent === 1); }, to: function () { return act(function (p) { return p.act === 'portal'; }); }, rew: { gold: 500 } },
    { t: 'Baja a La Grieta', how: 'Su entrada está en El Reverso, en el claro al que llegas al cruzar el portal. No tiene fondo: cada profundidad es más dura y da mejor botín.',
      done: function () { return (G.codex.rift || 0) >= 1; }, to: function () { return act(function (p) { return p.act === (G.wi === 1 ? 'rift' : 'portal'); }); }, rew: { gold: 800 } }
  ];
})();

