'use strict';
// ============================================================
// MUNDO: genera el mapa, las zonas, los caminos y dónde aparece cada cosa.
// ============================================================
G.W = 480;                    // el mapa mide 480 x 480 casillas de 16 px
G.RAD = G.W / 2 - 6;          // radio del mundo, en casillas (más allá hay montaña)
G.RING = (G.RAD - 12) / 8;    // ancho de cada nivel de peligro, en casillas

// Tipos de suelo
G.GT = { GRASS: 0, FLOWER: 1, WATER: 2, PATH: 3, FOREST: 4, SWAMP: 5, BOG: 6, ASH: 7, LAVA: 8, CAMP: 9, MOUNT: 10, PLAZA: 11 };
G.GSOLID = [0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0];
G.GANIM = [0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 0];
G.GCOL = ['#4a9a4a', '#55a552', '#3a78c8', '#b09060', '#2f6b3a', '#5a5a3a', '#3a4a3a', '#4a4450', '#e0521a', '#b89868', '#2a2630', '#9a9aa4'];
G.GCOL0 = G.GCOL;
// Qué suelo "se encima" sobre cuál en los bordes (mayor gana). El pasto con flores cuenta como pasto.
G.GPRIO = [7, 7, 0, 2, 6, 5, 0, 4, 0, 3, 8, 1];
G.GFAM = [0, 0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
// Objetos sobre el suelo: 1 árbol, 2 roca, 3 pino, 4 árbol seco, 5 obsidiana, 6 bloque invisible, 7 empalizada, 8 pilar de ruina
G.OCOL = [null, '#2a6a30', '#7a7a86', '#1c4a2a', '#3a2e28', '#2a1e3a', null, '#7a5230', '#b0b0bc'];
// Adornos posibles por tipo de suelo (índices de G.spr.deco) y qué tan seguido salen.
G.DECO = { 0: [1, 1, 2, 2, 3, 4, 5, 18], 1: [1, 2], 4: [6, 6, 7, 7, 8, 4, 3], 5: [9, 9, 10, 11, 12, 3], 7: [13, 13, 14, 15, 15], 2: [16], 3: [17] };
// (el adorno 19 es la trampa de pinchos de los calabozos; se dibuja aparte porque sube y baja)
G.DECO_P = { 0: 0.11, 1: 0.08, 4: 0.15, 5: 0.13, 7: 0.11, 2: 0.035, 3: 0.06 };
G.CAMP_R = 10.6; // radio del campamento, en casillas

// Wd = un mundo de G.WORLDS. Todo sale siempre igual para la misma semilla.
G.genWorld = function (Wd) {
  const seed = Wd.seed, W = G.W, N = W * W, T = G.GT, c = W / 2, ct = c | 0, RAD = G.RAD, RING = G.RING;
  const g = new Uint8Array(N), o = new Uint8Array(N), lv = new Uint8Array(N), v = new Uint8Array(N), dc = new Uint8Array(N), reach = new Uint8Array(N);
  const safeR = Wd.camp ? G.CAMP_R : 6.5;

  // 1) Suelo y zonas. El nivel crece con la distancia al centro (con bordes irregulares).
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, dx = x - c + 0.5, dy = y - c + 0.5, dr = Math.hypot(dx, dy);
    // 3 tonos (por manchas grandes) x 4 dibujos
    v[i] = G.clamp(Math.floor(G.fbm(x / 9, y / 9, seed + 8) * 5 - 1), 0, 2) * 4 + ((G.hash2(x, y, seed + 9) * 4) | 0);
    if (dr > RAD) { g[i] = T.MOUNT; lv[i] = 8; continue; }
    const d = dr + (G.fbm(x / 24, y / 24, seed + 50) - 0.5) * 30;
    const L = dr < safeR ? 0 : Math.min(8, 1 + Math.max(0, Math.floor((d - 11) / RING)));
    lv[i] = L;
    if (L === 0) {
      if (Wd.camp) { g[i] = dr < 4.4 ? T.PLAZA : T.CAMP; if (dr >= safeR - 1) o[i] = 7; }
      else g[i] = dr < 3.2 ? T.PLAZA : T.CAMP;
      continue;
    }
    const z = Math.ceil(L / 2), n1 = G.fbm(x / 6, y / 6, seed + 1), n2 = G.fbm(x / 13, y / 13, seed + 2);
    const r = G.hash2(x, y, seed + 3), r2 = G.hash2(x, y, seed + 4);
    if (z === 1) {
      if (n2 > 0.7) g[i] = T.WATER;
      else { g[i] = r2 > 0.9 ? T.FLOWER : T.GRASS; if (n1 > 0.62 && r < 0.4) o[i] = 1; else if (r2 < 0.008) o[i] = 2; }
    } else if (z === 2) {
      if (n2 > 0.72) g[i] = T.WATER;
      else { g[i] = T.FOREST; if (n1 > 0.55 && r < 0.38) o[i] = 3; else if (r2 < 0.012) o[i] = 2; else if (r2 > 0.985) o[i] = 1; }
    } else if (z === 3) {
      if (n2 > 0.64) g[i] = T.BOG;
      else { g[i] = T.SWAMP; if (n1 > 0.6 && r < 0.3) o[i] = 4; else if (r2 < 0.014) o[i] = 2; }
    } else {
      if (n2 > 0.66) g[i] = T.LAVA;
      else { g[i] = T.ASH; if (n1 > 0.6 && r < 0.35) o[i] = 5; else if (r2 < 0.012) o[i] = 2; }
    }
  }

  // Abre paso: afuera pone el suelo indicado; dentro del campamento pone empedrado y quita la empalizada.
  const carve = function (tx, ty, gt) {
    if (tx < 1 || ty < 1 || tx >= W - 1 || ty >= W - 1) return;
    if (Math.hypot(tx - c + 0.5, ty - c + 0.5) > RAD - 1) return;
    const i = ty * W + tx;
    if (lv[i] === 0) { if (gt === T.PATH) { g[i] = T.PLAZA; o[i] = 0; } return; }
    g[i] = gt; o[i] = 0;
  };
  const carve2 = function (px, py, gt) {
    const tx = Math.floor(px), ty = Math.floor(py);
    carve(tx, ty, gt); carve(tx + 1, ty, gt); carve(tx, ty + 1, gt); carve(tx + 1, ty + 1, gt);
  };

  // 2) Cuatro caminos que salen del centro hasta el borde (rectos adentro, con curvas afuera).
  const a0 = G.hash2(1, 2, seed) * Math.PI * 2;
  const roadPt = function (k, t) {
    const a = a0 + k * Math.PI / 2, w = Math.sin(t / 11 + k * 2) * 6 * G.clamp((t - 13) / 14, 0, 1);
    return [c - 0.5 + Math.cos(a) * t - Math.sin(a) * w, c - 0.5 + Math.sin(a) * t + Math.cos(a) * w];
  };
  for (let k = 0; k < 4; k++) for (let t = 3; t < RAD - 8; t += 0.5) { const q = roadPt(k, t); carve2(q[0], q[1], T.PATH); }

  // 3) Arena del jefe, en la zona más lejana.
  const BR = RAD - 16, ba = a0 + Math.PI / 4, bx = Math.floor(c + Math.cos(ba) * BR), by = Math.floor(c + Math.sin(ba) * BR);
  for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) if (Math.hypot(x, y) <= 7) carve(bx + x, by + y, T.ASH);
  for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4 + 0.4, tx = bx + Math.round(Math.cos(a) * 6.5), ty = by + Math.round(Math.sin(a) * 6.5);
    if (g[ty * W + tx] === T.ASH) o[ty * W + tx] = 5;
  }
  for (let t = BR; t > BR - 18; t -= 0.5) carve2(c + Math.cos(ba) * t, c + Math.sin(ba) * t, T.ASH);

  const props = [];
  // Fogatas de viajero: una junto a cada camino al entrar a las zonas 2, 3 y 4. Sirven para viajar rápido.
  for (let k = 0; k < 4; k++) for (let j = 1; j <= 3; j++) {
    const q = roadPt(k, 11 + RING * 2 * j + 6), a = a0 + k * Math.PI / 2, side = (k + j) & 1 ? 1 : -1;
    const tx = Math.floor(q[0] - Math.sin(a) * 4 * side), ty = Math.floor(q[1] + Math.cos(a) * 4 * side);
    for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const i = (ty + y) * W + tx + x; if (g[i] !== T.MOUNT) { g[i] = T.CAMP; o[i] = 0; } }
    for (let u = 0; u <= 1; u += 0.1) carve2(tx + (q[0] - tx) * u, ty + (q[1] - ty) * u, T.PATH); // senderito hasta el camino
    o[ty * W + tx] = 6;
    props.push({ k: 'wayfire', x: tx * 16 + 8, y: ty * 16 + 17, tx: tx, ty: ty, act: 'travel', id: 'w' + Wd.seed + '_' + k + '_' + j, label: 'Fogata de viajero', zone: j + 1 });
  }
  // El portal: en el primer mundo aparece en la arena cuando cae el jefe; en el otro está en el centro.
  if (Wd.camp) {
    const ptx = bx - Math.round(Math.cos(ba) * 5), pty = by - Math.round(Math.sin(ba) * 5);
    o[pty * W + ptx] = 0;
    props.push({ k: 'portal', x: ptx * 16 + 8, y: pty * 16 + 16, tx: ptx, ty: pty, act: 'portal', label: 'Cruzar el portal', req: 'boss', light: { r: 70, c: 3, a: 1, dy: -12 } });
  }

  // 4) El campamento: fogata al centro y un sector para cada cosa entre los cuatro caminos.
  let mTile = null, hTile = null, SN = 0, SH = 0, SM = 0;
  const Q = Math.PI / 2;
  if (Wd.camp) {
  // Coloca una pieza en coordenadas polares desde el centro. block = casillas que ocupa (de dx0 a dx1).
  const place = function (k, ang, rad, opt) {
    opt = opt || {};
    const tx = Math.floor(c + Math.cos(ang) * rad), ty = Math.floor(c + Math.sin(ang) * rad);
    const p = { k: k, x: tx * 16 + 8 + (opt.half ? 8 : 0), y: ty * 16 + 16, tx: tx, ty: ty };
    if (opt.light) p.light = opt.light;
    if (opt.block) for (let dx = opt.block[0]; dx <= opt.block[1]; dx++) { const i = ty * W + tx + dx; if (o[i] !== 7) o[i] = 6; }
    props.push(p);
    return p;
  };
  const FIRE = function (r) { return { r: r, c: 0, a: 1, dy: -8, flick: true }; };
  o[ct * W + ct] = 6;
  props.push({ k: 'bonfire', x: ct * 16 + 8, y: ct * 16 + 17, tx: ct, ty: ct, light: { r: 150, c: 0, a: 1, dy: -10, flick: true }, smoke: true, act: 'travel', id: 'camp', label: 'Viajar' });
  const A = a0 + Math.PI / 4;
  // Los cuatro sectores entre caminos, del más al norte al más al sur. Los edificios tienen la puerta hacia abajo,
  // así que el ayuntamiento va al norte (su puerta da a la plaza) y la fragua al sur.
  const secs = [A, A + Q, A + 2 * Q, A + 3 * Q].sort(function (p, q) { return Math.sin(p) - Math.sin(q); });
  const SF = secs[3];
  SN = secs[0]; SH = secs[1]; SM = secs[2];
  for (let k = 0; k < 4; k++) {
    place('bench', A + k * Q, 2.7);
    place('torch', a0 + k * Q + 0.36, 5.3, { light: FIRE(64) });
    place('planter', a0 + k * Q + 0.33, 4.3).min = 2; place('planter', a0 + k * Q - 0.33, 4.3).min = 2;
    place('bannerB', A + k * Q + 0.6, 8.7).min = 3; place('bannerB', A + k * Q - 0.6, 8.7).min = 3;
    // puertas: antorchas afuera, estandartes adentro
    const ga = a0 + k * Q;
    for (const side of [-1, 1]) {
      const ox = -Math.sin(ga) * side, oy = Math.cos(ga) * side;
      const tA = Math.floor(c + Math.cos(ga) * 12.2 + ox * 2.6), tB = Math.floor(c + Math.sin(ga) * 12.2 + oy * 2.6);
      props.push({ k: 'torch', x: tA * 16 + 8, y: tB * 16 + 16, tx: tA, ty: tB, light: FIRE(70) });
      if (o[tB * W + tA] !== 7) o[tB * W + tA] = 0;
      const bA = Math.floor(c + Math.cos(ga) * 8.2 + ox * 2.4), bB = Math.floor(c + Math.sin(ga) * 8.2 + oy * 2.4);
      props.push({ k: 'banner', x: bA * 16 + 8, y: bB * 16 + 16, tx: bA, ty: bB });
    }
  }
  // Busca una casilla libre en la misma fila que una pieza, pegada a ella, prefiriendo el lado de adentro del campamento.
  // (Los edificios son altos: lo que se pone "detrás" de ellos quedaría tapado, por eso las cosas van a un lado.)
  const freeBeside = function (ref, width) {
    const cand = [ref.tx + width, ref.tx - 1, ref.tx + width + 1, ref.tx - 2];
    cand.sort(function (p, q) { return Math.hypot(p + 0.5 - c, ref.ty + 0.5 - c) - Math.hypot(q + 0.5 - c, ref.ty + 0.5 - c); });
    for (const tx of cand) { const i = ref.ty * W + tx; if (o[i] === 0 && lv[i] === 0 && g[i] !== T.PLAZA) return [tx, ref.ty]; }
    for (const tx of cand) if (o[ref.ty * W + tx] === 0) return [tx, ref.ty];
    return [cand[0], ref.ty];
  };
  const beside = function (k, ref, width) {
    const t = freeBeside(ref, width), p = { k: k, x: t[0] * 16 + 8, y: t[1] * 16 + 16, tx: t[0], ty: t[1] };
    o[t[1] * W + t[0]] = 6;
    props.push(p);
    return p;
  };
  // sector del ayuntamiento (norte)
  const hall = place('hall', SN, 7.4, { block: [0, 1], half: true });
  hall.act = 'town'; hall.label = 'Ayuntamiento';
  const board = beside('sign', hall, 2);
  board.act = 'board'; board.label = 'Desafíos';
  place('well', SN - 0.45, 6.6, { block: [0, 0] });
  // sector de tu casa: la casa, el baúl a un lado y la tienda de los vecinos
  const house = place('house', SH + 0.2, 7.3, { block: [0, 1], half: true, light: { r: 44, c: 0, a: 0.75, dy: -9 } });
  house.smoke = true; house.smokeDy = 40; house.smokeDx = 7;
  const baul = beside('baul', house, 2);
  baul.act = 'stash'; baul.label = 'Abrir baúl';
  const stable = place('stable', SH - 0.36, 7.5, { block: [0, 1], half: true });
  stable.act = 'stable'; stable.label = 'Establo';
  house.act = 'home'; house.label = 'Tu casa';
  const hu = place('huerto', SH - 0.05, 5.4, { half: true });
  hu.cond = 'huerto'; hu.act = 'huerto'; hu.label = 'Huerto';
  // sector del mercader: él se para junto a su puesto
  const stall = place('stall', SM, 7.2, { block: [0, 1], half: true });
  mTile = freeBeside(stall, 2);
  o[mTile[1] * W + mTile[0]] = 6;
  beside('barrel', stall, 2); place('barrel', SM + 0.4, 6.2, { block: [0, 0] }); place('crate', SM - 0.4, 6.4, { block: [0, 0] });
  o[mTile[1] * W + mTile[0]] = 0;
  // sector de la herrera (sur): ella junto a la fragua y el yunque a su lado
  const forge = place('forge', SF, 7.3, { block: [0, 1], half: true, light: { r: 70, c: 0, a: 0.9, dy: -8, flick: true } });
  forge.smoke = true;
  hTile = freeBeside(forge, 2);
  o[hTile[1] * W + hTile[0]] = 6;
  beside('anvil', forge, 2); beside('barrel', forge, 2);
  o[hTile[1] * W + hTile[0]] = 0;
  place('crate', SF - 0.42, 6.2, { block: [0, 0] });
  place('dummy', SF + 0.42, 6.2, { block: [0, 0] });
  // faroles extra del nivel 4: solo donde no estorben a otra cosa
  for (let k = 0; k < 4; k++) {
    for (const rad of [5.3, 4.7, 6]) {
      const ang = a0 + k * Q - 0.36, tx = Math.floor(c + Math.cos(ang) * rad), ty = Math.floor(c + Math.sin(ang) * rad);
      if (o[ty * W + tx] !== 0 || props.some(function (p) { return Math.abs(p.tx - tx) <= 1 && Math.abs(p.ty - ty) <= 1 && p.k !== 'planter'; })) continue;
      place('torch', ang, rad, { light: FIRE(64) }).min = 4;
      break;
    }
  }
  place('trofeos', SN + 0.42, 5.6, { half: true }).act = 'troph'; // la percha de las cabezas de los jefes: también es el tablero de caza
  props[props.length - 1].label = 'Tablero de jefes';
  // cuatro torres sobre la muralla, entre las puertas (se ven cuando las construyes), y la taberna junto a la tabernera
  for (let k = 0; k < 4; k++) { const ta = A + k * Q + 0.3, tx = Math.floor(c + Math.cos(ta) * 10.1), ty = Math.floor(c + Math.sin(ta) * 10.1); props.push({ k: 'torre', x: tx * 16 + 8, y: ty * 16 + 17, tx: tx, ty: ty, cond: 'torres' }); }
  const tav = place('taberna', SM - 0.5, 8, { block: [0, 1], half: true });
  for (const q of props) if (q.k === 'bannerB' && Math.hypot(q.tx - tav.tx - 0.5, q.ty - tav.ty) < 3.2) q.hideIf = 'taberna'; // el estandarte que le quedaría encima se quita al construirla
  // al crecer, los edificios suman cosas a su alrededor (need = edificio y escalón desde el que se ven)
  place('puesto2', SM + 0.42, 8.3, { half: true }).need = ['mercado', 1];
  props.push({ k: 'puesto3', x: (stall.tx - 2) * 16 + 16, y: (stall.ty - 1) * 16 + 16, tx: stall.tx - 2, ty: stall.ty - 1, need: ['mercado', 2] });
  props.push({ k: 'cajas', x: (stall.tx + 4) * 16 + 8, y: (stall.ty + 1) * 16 + 16, tx: stall.tx + 4, ty: stall.ty + 1, need: ['mercado', 2] });
  props.push({ k: 'carreta', x: (stall.tx + 3) * 16 + 8, y: (stall.ty - 2) * 16 + 16, tx: stall.tx + 3, ty: stall.ty - 2, need: ['mercado', 3] }); // la carreta, a un lado del mercado, donde no la tape
  place('armero', SF + 0.44, 8.3).need = ['fragua', 2];
  place('terraza', SM - 0.78, 6.3, { half: true }).need = ['taberna', 2];
  const rack2 = place('trofeos', SN + 0.5, 3.2, { half: true }); // la percha de las cabezas del Reverso: aparece con la primera
  rack2.act = 'troph'; rack2.label = 'Tablero de jefes'; rack2.chain = 1;
  for (const q of props) if (Math.hypot(q.tx - c, q.ty - c) < 13.5) q.cp = 1; // piezas del campamento: toman el material de su nivel
  } else { // el otro mundo: un claro con el portal de regreso y una fogata de viajero ya encendida
    o[(ct - 2) * W + ct] = 0;
    props.push({ k: 'portal', x: ct * 16 + 8, y: (ct - 2) * 16 + 16, tx: ct, ty: ct - 2, act: 'portal', label: 'Volver por el portal', light: { r: 70, c: 3, a: 1, dy: -12 } });
    o[(ct + 2) * W + ct + 2] = 6;
    props.push({ k: 'wayfire', x: (ct + 2) * 16 + 8, y: (ct + 2) * 16 + 17, tx: ct + 2, ty: ct + 2, act: 'travel', id: 'home' + Wd.seed, label: 'Viajar', home: true });
    o[(ct + 2) * W + ct - 3] = 6; // La Grieta: el calabozo sin fondo
    props.push({ k: 'rift', x: (ct - 3) * 16 + 8, y: (ct + 2) * 16 + 16, tx: ct - 3, ty: ct + 2, act: 'rift', label: 'La Grieta', light: { r: 80, c: 3, a: 1, dy: -12 } });
  }

  // 5) Qué casillas se pueden alcanzar caminando desde el campamento.
  const solid = function (i) { return G.GSOLID[g[i]] === 1 || o[i] !== 0; };
  const sx0 = Math.floor(c + Math.cos(a0) * 2.2), sy0 = Math.floor(c + Math.sin(a0) * 2.2);
  const start = sy0 * W + sx0;
  o[start] = 0;
  const bfs = function () {
    reach.fill(0);
    const q = new Int32Array(N); let qh = 0, qt = 0;
    reach[start] = 1; q[qt++] = start;
    while (qh < qt) {
      const i = q[qh++], x = i % W, y = (i / W) | 0;
      if (x > 0 && !reach[i - 1] && !solid(i - 1)) { reach[i - 1] = 1; q[qt++] = i - 1; }
      if (x < W - 1 && !reach[i + 1] && !solid(i + 1)) { reach[i + 1] = 1; q[qt++] = i + 1; }
      if (y > 0 && !reach[i - W] && !solid(i - W)) { reach[i - W] = 1; q[qt++] = i - W; }
      if (y < W - 1 && !reach[i + W] && !solid(i + W)) { reach[i + W] = 1; q[qt++] = i + W; }
    }
  };
  bfs();
  if (!reach[by * W + bx]) { // por si la arena quedó aislada: abrir paso hasta el centro
    for (let t = BR; t > 12; t -= 0.5) carve2(c + Math.cos(ba) * t, c + Math.sin(ba) * t, T.PATH);
    bfs();
  }

  // 6) Adornos pequeños del suelo.
  for (let i = 0; i < N; i++) {
    if (o[i] || lv[i] === 0) continue;
    const list = G.DECO[g[i]];
    if (!list) continue;
    const x = i % W, y = (i / W) | 0, h = G.hash2(x, y, seed + 5);
    if (h < G.DECO_P[g[i]]) dc[i] = list[(G.hash2(x, y, seed + 6) * list.length) | 0];
  }

  G.world = { seed: seed, wd: Wd, g: g, o: o, lv: lv, v: v, dc: dc, reach: reach, props: props, a0: a0, boss: { x: bx * 16 + 8, y: by * 16 + 8 }, spawn: { x: sx0 * 16 + 8, y: sy0 * 16 + 8 } };

  // 7) Enemigos, cofres, campamentos de bandidos, ruinas y altares.
  const rnd = G.rngFrom(seed + 99);
  G.enemies = []; G.chests = [];
  const spot = function (tx, ty, rad) {
    for (let k = 0; k < 24; k++) {
      const x = tx + Math.round((rnd() * 2 - 1) * rad), y = ty + Math.round((rnd() * 2 - 1) * rad);
      if (x < 2 || y < 2 || x >= W - 2 || y >= W - 2) continue;
      const i = y * W + x;
      if (reach[i] && lv[i] > 0 && !solid(i) && Math.hypot(x - c, y - c) > safeR + 8 && Math.hypot(x - bx, y - by) > 10) return { tx: x, ty: y, x: x * 16 + 8, y: y * 16 + 8, lv: lv[i] };
    }
    return null;
  };
  const add = function (key, p, elite) { G.enemies.push(G.mkEnemy(key, p.x, p.y, p.lv, elite)); };
  const pickKey = function (zone) { return zone.spawn[G.wpick(zone.spawn.map(function (s) { return s[1]; }), rnd)][0]; };
  const CELL = 10, dens = [], denN = {};
  for (let cy = 0; cy < W / CELL; cy++) for (let cx = 0; cx < W / CELL; cx++) {
    const p = spot(cx * CELL + 5, cy * CELL + 5, 4);
    if (!p) continue;
    const roll = rnd(), zone = Wd.zones[Math.ceil(p.lv / 2)];
    // las zonas de adentro son más chicas: ahí las guaridas salen más seguido, para que haya de todas
    const tDen = 0.028 + [0, 0.07, 0.035, 0.02, 0.02][Math.ceil(p.lv / 2)], tCave = tDen + 0.01, tCamp = tCave + 0.058, tAltar = tCamp + 0.012;
    if (roll < 0.028) { // ruina: piso de piedra, pilares, un cofre grande y un guardián élite con su grupo
      for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) {
        const i = (p.ty + y) * W + p.tx + x;
        if (Math.hypot(x, y) > 3.3 || g[i] === T.MOUNT || lv[i] === 0 || G.hash2(p.tx + x, p.ty + y, seed + 70) < 0.14) continue;
        g[i] = T.PLAZA; o[i] = 0; dc[i] = 0; reach[i] = 1;
      }
      for (let k = 0; k < 6; k++) {
        const a = k * 1.047 + rnd() * 0.4, i = (p.ty + Math.round(Math.sin(a) * 3)) * W + p.tx + Math.round(Math.cos(a) * 3);
        if (g[i] === T.PLAZA && rnd() < 0.8) o[i] = 8;
      }
      G.chests.push({ x: p.x, y: p.y, lv: p.lv, open: false, respawn: 0, rich: true, ruin: true });
      const key = pickKey(zone);
      add(key, spot(p.tx, p.ty, 2) || p, true);
      for (let k = 0; k < 3; k++) add(key, spot(p.tx, p.ty, 3) || p, false);
      const X = G.DUNGEON.extra; // y uno de los enemigos complicados
      add(X[G.wpick(X.map(function (k) { return k[1]; }), rnd)][0], spot(p.tx, p.ty, 3) || p, false);
    } else if (roll < tDen && zone.dens) { // guarida: una bestia especial, la única que se puede domar, con su manada
      const zi = Math.ceil(p.lv / 2), sp = zone.dens[(denN[zi] = (denN[zi] || 0) + 1) % zone.dens.length]; // se van turnando, para que haya de todas
      o[p.ty * W + p.tx] = 6; dc[p.ty * W + p.tx] = 0;
      props.push({ k: 'den', x: p.x, y: p.y + 8, tx: p.tx, ty: p.ty });
      const q = spot(p.tx, p.ty, 2) || { x: p.x, y: p.y + 16, lv: p.lv }, b = G.mkEnemy(sp, q.x, q.y, p.lv, false);
      b.den = true; G.resetEnemy(b);
      G.enemies.push(b); dens.push({ x: p.x, y: p.y });
      // la custodian su manada y un alfa; al ciervo, cazadores furtivos. Más lejos del campamento, también un chamán que los cura.
      const D = G.ENEMIES[sp];
      for (let k = 0; k < 3 + (zi >= 3 ? 1 : 0); k++) add(sp, spot(p.tx, p.ty, 3) || q, false);
      if (D.neutral) { add('cazador', spot(p.tx, p.ty, 4) || q, false); add('cazador', spot(p.tx, p.ty, 4) || q, false); add('escudero', spot(p.tx, p.ty, 3) || q, false); }
      else add(sp, spot(p.tx, p.ty, 3) || q, true);
      if (zi >= 2) add('chaman', spot(p.tx, p.ty, 4) || q, false);
    } else if (roll < tCave) { // entrada a un calabozo
      o[p.ty * W + p.tx] = 6; dc[p.ty * W + p.tx] = 0;
      props.push({ k: 'cave', x: p.x, y: p.y + 8, tx: p.tx, ty: p.ty, act: 'dungeon', label: 'Entrar al calabozo', lvl: p.lv, seed: p.tx * 977 + p.ty });
    } else if (roll < tCamp) { // campamento de bandidos: tienda, fogata, cofre, grupo y un capitán élite
      props.push({ k: 'tent2', x: p.x, y: p.y + 6, tx: p.tx, ty: p.ty });
      dc[p.ty * W + p.tx] = 0;
      const f = spot(p.tx, p.ty, 2); if (f) { props.push({ k: 'fire', x: f.x, y: f.y + 9, tx: f.tx, ty: f.ty, light: { r: 90, c: 0, a: 1, dy: -10, flick: true }, smoke: true }); dc[f.ty * W + f.tx] = 0; }
      const ch = spot(p.tx, p.ty, 2); if (ch) G.chests.push({ x: ch.x, y: ch.y, lv: p.lv, open: false, respawn: 0, rich: true });
      for (let k = 0; k < 3; k++) add(zone.camp[0], spot(p.tx, p.ty, 3) || p, false);
      add(zone.camp[1], spot(p.tx, p.ty, 3) || p, false);
      add(zone.camp[0], spot(p.tx, p.ty, 2) || p, true);
    } else if (roll < tAltar) { // altar: da una bendición temporal
      o[p.ty * W + p.tx] = 6; dc[p.ty * W + p.tx] = 0;
      props.push({ k: 'altar', x: p.x, y: p.y + 8, tx: p.tx, ty: p.ty, act: 'altar', label: 'Tocar el altar', ready: 0 });
    } else if (roll < 0.6) { // grupo normal
      const key = pickKey(zone), d = G.ENEMIES[key];
      const n = d.pack[0] + Math.floor(rnd() * (d.pack[1] - d.pack[0] + 1));
      for (let k = 0; k < n; k++) add(key, spot(p.tx, p.ty, 2) || p, !d.neutral && rnd() < 0.06);
      if (key === 'bandido' && p.lv >= 2) add('arquero', spot(p.tx, p.ty, 2) || p, false);
      if (key === 'osario' && rnd() < 0.35) add('brujo', spot(p.tx, p.ty, 2) || p, false);
    } else if (roll < 0.73) {
      G.chests.push({ x: p.x, y: p.y, lv: p.lv, open: false, respawn: 0 });
    }
  }
  // Donde hay cadena de jefes, el del mundo ya no espera en el mapa: se invoca en su altar (G.placeChain pone cuevas y altares).
  if (Wd.chain === undefined) G.enemies.push(G.mkEnemy(Wd.boss, G.world.boss.x, G.world.boss.y, 8, false));
  G.world.acts = props.filter(function (p) { return p.act; });
  G.world.dens = dens;
  G.placeChain();
  G.placeRed();

  // 8) Gente del campamento.
  const at = function (ang, rad) { return [Math.floor(c + Math.cos(ang) * rad), Math.floor(c + Math.sin(ang) * rad)]; };
  const npc = function (spr, name, pos, wanders, role) { const n = G.mkNpc(spr, name, pos[0], pos[1], wanders); if (role) n.role = role; if (o[pos[1] * W + pos[0]] === 6 || o[pos[1] * W + pos[0]] === 7) o[pos[1] * W + pos[0]] = 0; return n; };
  G.npcs = !Wd.camp ? [] : [
    npc('mercader', 'Mercader', mTile, false),
    npc('herrera', 'Herrera', hTile, false),
    npc('aldeano', 'Aldeano', at(SH + 0.5, 4.6), true),
    npc('aldeana', 'Aldeana', at(SN + 0.3, 4.6), true),
    npc('tabernera', 'Tabernera', at(SM - 0.45, 4.9), false, 'tabernera'),
    npc('guardia', 'Guardia', at(a0 + 0.2, 8.6), false, 'guardia'),
    npc('guardia', 'Guardia', at(a0 + 2 * Q - 0.2, 8.6), false, 'guardia')
  ];

  // 9) Mapa descubierto.
  G.explored = new Uint8Array(N);
  G.mapC = G.mk(W, W);
  const mx = G.mapC.getContext('2d'); mx.fillStyle = '#0d0b12'; mx.fillRect(0, 0, W, W);
};

// Cambia de mundo: genera el mapa, pone sus zonas y colores, y recupera lo que ya habías descubierto ahí.
G.exploredAll = {};   // mapa descubierto de cada mundo, empacado
// wi = 0 o 1 para los mundos de G.WORLDS; 2 = el calabozo descrito en G.dunWd.
G.setWorld = function (wi) {
  if (G.world && G.explored && G.wi !== 2) G.exploredAll[G.wi] = G.packExplored();
  G.wi = wi;
  const Wd = wi === 2 ? G.dunWd : G.WORLDS[wi];
  G.ZONES = Wd.zones;
  G.GCOL = Wd.pal ? Wd.pal.ground : G.GCOL0;
  G.bossRef = null;
  if (G.zones) G.zones.length = 0;
  if (wi !== 2) G.genWorld(Wd); else if (Wd.arena) G.genArena(Wd); else G.genDungeon(Wd);
  if (wi !== 2 && G.exploredAll[wi]) G.unpackExplored(G.exploredAll[wi]);
  G.loot = []; G.projs = []; G.fx = []; G.texts = []; G.parts = []; G.active = []; G.hazards = [];
  G.regrow = []; G.harv = {};
  if (G.spr) G.buildSprites();
  G.noActUntil = performance.now() + 1200; // tras cambiar de mundo se ignoran los toques repetidos: así no vuelves a entrar por accidente
};

// ---------- calabozo ----------
// Salas en cadena sobre una rejilla, unidas por pasillos con trampas. La primera sala es segura y tiene la salida;
// la última tiene al guardián y su tesoro. Wd.lvl = nivel de peligro; Wd.zones ya trae los enemigos de la zona de afuera.
G.genDungeon = function (Wd) {
  const W = G.W, N = W * W, T = G.GT, c = (W / 2) | 0, L = Wd.lvl, rnd = G.rngFrom(Wd.seed);
  const g = new Uint8Array(N).fill(T.MOUNT), o = new Uint8Array(N), lv = new Uint8Array(N).fill(L), v = new Uint8Array(N), dc = new Uint8Array(N), reach = new Uint8Array(N);
  const props = [], zone = Wd.zones[Math.ceil(L / 2)], RD = Wd.rift || 0, more = Wd.cave ? 1 : Math.min(3, Math.floor(RD / 8)); // RD = profundidad en La Grieta
  const RM = Wd.rooms || G.DUNGEON.rooms, OUTL = RD ? 'Salir de La Grieta' : Wd.cave ? 'Salir de la cueva' : 'Salir del calabozo'; // las cuevas de artefacto son más largas
  G.enemies = []; G.chests = []; G.npcs = [];
  const floor = function (x, y, gt) { const i = y * W + x; g[i] = gt; o[i] = 0; reach[i] = 1; v[i] = (rnd() * 12) | 0; };
  const CW = 24, CH = 20, GXN = 5, GYN = 5, ox = c - ((GXN * CW) >> 1), oy = c - ((GYN * CH) >> 1), used = {}, chain = [], DIRS = [[1, 0], [-1, 0], [0, -1], [0, 1]];
  const mkRoom = function (gx, gy) {
    const w = 11 + ((rnd() * 6) | 0), h = 9 + ((rnd() * 4) | 0), x0 = ox + gx * CW + ((CW - w) >> 1), y0 = oy + gy * CH + ((CH - h) >> 1);
    const r = { gx: gx, gy: gy, x0: x0, y0: y0, w: w, h: h, cx: x0 + (w >> 1), cy: y0 + (h >> 1) };
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) floor(x, y, T.PLAZA);
    used[gx + ',' + gy] = r;
    return r;
  };
  const link = function (a, b) { // pasillo en L de 3 de ancho, con trampas de pinchos
    let x = a.cx, y = a.cy;
    const cells = [];
    while (x !== b.cx) { for (let k = -1; k <= 1; k++) if (g[(y + k) * W + x] === T.MOUNT) { floor(x, y + k, T.PATH); if (k === 0) cells.push([x, y, 0]); } x += b.cx > x ? 1 : -1; }
    while (y !== b.cy) { for (let k = -1; k <= 1; k++) if (g[y * W + x + k] === T.MOUNT) { floor(x + k, y, T.PATH); if (k === 0) cells.push([x, y, 1]); } y += b.cy > y ? 1 : -1; }
    for (let k = 3; k < cells.length - 3; k += 4 + ((rnd() * 3) | 0)) {
      const q = cells[k];
      for (let d = -1; d <= 1; d++) { const i = q[2] ? q[1] * W + q[0] + d : (q[1] + d) * W + q[0]; if (g[i] === T.PATH) dc[i] = 19; }
    }
  };
  let gx = 2, gy = 4;
  const nRooms = RM[0] + ((rnd() * (RM[1] - RM[0] + 1)) | 0);
  chain.push(mkRoom(gx, gy));
  while (chain.length < nRooms) {
    const opts = DIRS.filter(function (d) { const nx = gx + d[0], ny = gy + d[1]; return nx >= 0 && ny >= 0 && nx < GXN && ny < GYN && !used[nx + ',' + ny]; });
    if (!opts.length) break;
    const d = opts[(rnd() * opts.length) | 0];
    gx += d[0]; gy += d[1];
    const r = mkRoom(gx, gy);
    link(chain[chain.length - 1], r);
    chain.push(r);
  }
  const sides = []; // salas laterales con tesoro
  for (const r of chain.slice(1, -1)) {
    if (sides.length >= 2) break;
    for (const d of DIRS) {
      const nx = r.gx + d[0], ny = r.gy + d[1];
      if (nx < 0 || ny < 0 || nx >= GXN || ny >= GYN || used[nx + ',' + ny] || rnd() < 0.5) continue;
      const sr = mkRoom(nx, ny);
      link(r, sr); sides.push(sr);
      break;
    }
  }
  const rndTile = function (r, m) {
    for (let k = 0; k < 30; k++) {
      const x = r.x0 + m + ((rnd() * (r.w - m * 2)) | 0), y = r.y0 + m + ((rnd() * (r.h - m * 2)) | 0);
      if (!o[y * W + x] && Math.hypot(x - r.cx, y - r.cy) > 1.5) return { x: x * 16 + 8, y: y * 16 + 8, tx: x, ty: y };
    }
    return { x: r.cx * 16 + 8, y: r.cy * 16 + 24, tx: r.cx, ty: r.cy + 1 };
  };
  const torch = function (x, y) { props.push({ k: 'torch', x: x * 16 + 8, y: y * 16 + 16, tx: x, ty: y, light: { r: 62, c: 0, a: 1, dy: -8, flick: true } }); };
  let keys = zone.spawn.filter(function (k) { const d = G.ENEMIES[k[0]]; return !d.neutral && !d.beast; });
  if (!keys.length) keys = zone.spawn;
  const pick = function () { return keys[G.wpick(keys.map(function (k) { return k[1]; }), rnd)][0]; };
  const X = G.DUNGEON.extra, extra = function () { return X[G.wpick(X.map(function (k) { return k[1]; }), rnd)][0]; };
  // deep = qué tan adentro está la sala (0 a 1): suma enemigos complicados
  const fill = function (r, n, elite, chest, deep) {
    torch(r.x0 + 1, r.y0 + 1); torch(r.x0 + r.w - 2, r.y0 + 1);
    for (let k = 0; k < 2 + ((rnd() * 3) | 0); k++) { const t = rndTile(r, 2); o[t.ty * W + t.tx] = 8; }
    for (let k = 0; k < 3; k++) { const t = rndTile(r, 1); dc[t.ty * W + t.tx] = rnd() < 0.5 ? 10 : 14; } // huesos
    for (let k = 0; k < n; k++) { const t = rndTile(r, 1); G.enemies.push(G.mkEnemy(pick(), t.x, t.y, L, false)); } // mezcla de los enemigos de la zona
    for (let k = 0; k < 1 + (deep > 0.5 ? 1 : 0); k++) { const t = rndTile(r, 2); G.enemies.push(G.mkEnemy(extra(), t.x, t.y, L, false)); }
    if (elite) { const t = rndTile(r, 2); G.enemies.push(G.mkEnemy(deep > 0.5 ? extra() : pick(), t.x, t.y, L, true)); }
    if (chest) { const t = rndTile(r, 2); G.chests.push({ x: t.x, y: t.y, lv: L, open: false, respawn: 0, rich: chest > 1 }); }
  };
  const first = chain[0], last = chain[chain.length - 1];
  chain.forEach(function (r, idx) {
    if (idx === 0) { // la entrada: zona segura, con la escalera para salir
      torch(r.x0 + 1, r.y0 + 1); torch(r.x0 + r.w - 2, r.y0 + 1);
      for (let y = r.y0; y < r.y0 + r.h; y++) for (let x = r.x0; x < r.x0 + r.w; x++) lv[y * W + x] = 0;
      o[(r.y0 + 1) * W + r.cx] = 6;
      props.push({ k: 'stairs', x: r.cx * 16 + 8, y: (r.y0 + 1) * 16 + 16, tx: r.cx, ty: r.y0 + 1, act: 'exit', label: OUTL, light: { r: 70, c: 1, a: 1, dy: -10 } });
    } else if (r === last) { // el guardián, su tesoro y una salida que se abre al vencerlo
      torch(r.x0 + 1, r.y0 + 1); torch(r.x0 + r.w - 2, r.y0 + 1); torch(r.x0 + 1, r.y0 + r.h - 2); torch(r.x0 + r.w - 2, r.y0 + r.h - 2);
      const gb = G.mkEnemy(Wd.boss || 'guardian', r.cx * 16 + 8, r.cy * 16 + 8, L, false);
      if (gb.def.cust) gb.elite = true; // el custodio de una cueva pelea como élite de su especie
      G.enemies.push(gb);
      if (Wd.esc) Wd.esc.forEach(function (k, n) { const a = n * 2.1 + 0.6; G.enemies.push(G.mkEnemy(k, (r.cx + Math.round(Math.cos(a) * 3)) * 16 + 8, (r.cy + Math.round(Math.sin(a) * 2)) * 16 + 8, L, n === 0)); }); // su escolta, con un élite
      else for (const dx2 of [-3, 3]) G.enemies.push(G.mkEnemy('escudero', (r.cx + dx2) * 16 + 8, (r.cy + 1) * 16 + 8, L, false)); // dos escuderos lo acompañan
      G.chests.push({ x: (r.cx - 2) * 16 + 8, y: (r.y0 + 2) * 16 + 8, lv: L, open: false, respawn: 0, rich: true, ruin: true });
      o[(r.y0 + 1) * W + r.cx + 2] = 6;
      props.push({ k: 'stairs', x: (r.cx + 2) * 16 + 8, y: (r.y0 + 1) * 16 + 16, tx: r.cx + 2, ty: r.y0 + 1, act: 'exit', label: OUTL, req: 'boss', light: { r: 70, c: 1, a: 1, dy: -10 } });
      if (RD) { // en La Grieta, al caer el guardián también se abre la bajada
        o[(r.y0 + 1) * W + r.cx] = 6;
        props.push({ k: 'rift', x: r.cx * 16 + 8, y: (r.y0 + 1) * 16 + 16, tx: r.cx, ty: r.y0 + 1, act: 'deeper', label: 'Bajar', req: 'boss', light: { r: 80, c: 3, a: 1, dy: -12 } });
      }
    } else fill(r, 3 + more + ((rnd() * 3) | 0), rnd() < 0.45 + idx * 0.06 + RD * 0.01, rnd() < 0.4 ? 1 : 0, idx / (chain.length - 1));
  });
  for (const r of sides) fill(r, 4, true, 2, 1);
  G.world = { seed: Wd.seed, wd: Wd, g: g, o: o, lv: lv, v: v, dc: dc, reach: reach, props: props, a0: 0, dens: [],
    boss: { x: last.cx * 16 + 8, y: last.cy * 16 + 8 }, spawn: { x: first.cx * 16 + 8, y: first.cy * 16 + 24 } };
  G.world.acts = props.filter(function (p) { return p.act; });
  G.explored = new Uint8Array(N);
  G.mapC = G.mk(W, W);
  const mx = G.mapC.getContext('2d'); mx.fillStyle = '#0d0b12'; mx.fillRect(0, 0, W, W);
};

G.mkNpc = function (spr, name, tx, ty, wanders) {
  const x = tx * 16 + 8, y = ty * 16 + 8;
  return { spr: spr, name: name, role: wanders ? 'aldeano' : spr, x: x, y: y, hx: x, hy: y, tx: x, ty: y, wt: Math.random() * 3, wanders: wanders, walkT: 0, face: 1, moving: false, say: null, sayT: 0 };
};

// --- colisiones ---
G.solidAt = function (px, py) {
  const W = G.W, tx = Math.floor(px / 16), ty = Math.floor(py / 16);
  if (tx < 0 || ty < 0 || tx >= W || ty >= W) return true;
  const i = ty * W + tx;
  return G.GSOLID[G.world.g[i]] === 1 || G.world.o[i] !== 0;
};
G.boxFree = function (x, y, h) {
  return !G.solidAt(x - h, y - h) && !G.solidAt(x + h, y - h) && !G.solidAt(x - h, y + h) && !G.solidAt(x + h, y + h);
};
// Mueve una entidad deslizándose contra las paredes. ghost = atraviesa todo.
G.moveEnt = function (e, dx, dy, h, ghost) {
  if (ghost) {
    const m = G.W * 16 - 40;
    e.x = G.clamp(e.x + dx, 40, m); e.y = G.clamp(e.y + dy, 40, m);
    return;
  }
  if (G.boxFree(e.x + dx, e.y, h)) e.x += dx;
  if (G.boxFree(e.x, e.y + dy, h)) e.y += dy;
};
// ¿Un proyectil choca aquí? (el agua y la lava no los detienen)
G.projBlocked = function (px, py) {
  const W = G.W, tx = Math.floor(px / 16), ty = Math.floor(py / 16);
  if (tx < 0 || ty < 0 || tx >= W || ty >= W) return true;
  const i = ty * W + tx, o = G.world.o[i];
  return G.world.g[i] === G.GT.MOUNT || (o >= 1 && o <= 5) || o === 7 || o === 8;
};
G.levelAt = function (px, py) {
  const W = G.W, tx = G.clamp(Math.floor(px / 16), 0, W - 1), ty = G.clamp(Math.floor(py / 16), 0, W - 1);
  return G.world.lv[ty * W + tx];
};

// --- mapa descubierto ---
G.reveal = function (px, py, rad) {
  const W = G.W, tx = Math.floor(px / 16), ty = Math.floor(py / 16), mx = G.mapC.getContext('2d'), w = G.world;
  for (let y = ty - rad; y <= ty + rad; y++) for (let x = tx - rad; x <= tx + rad; x++) {
    if (x < 0 || y < 0 || x >= W || y >= W) continue;
    if ((x - tx) * (x - tx) + (y - ty) * (y - ty) > rad * rad) continue;
    const i = y * W + x;
    if (G.explored[i]) continue;
    G.explored[i] = 1;
    mx.fillStyle = G.OCOL[w.o[i]] || G.GCOL[w.g[i]];
    mx.fillRect(x, y, 1, 1);
  }
};
G.packExplored = function () {
  const e = G.explored, n = e.length;
  let s = '';
  for (let i = 0; i < n; i += 8) {
    let b = 0;
    for (let k = 0; k < 8; k++) if (e[i + k]) b |= 1 << k;
    s += String.fromCharCode(b);
  }
  return btoa(s);
};
G.unpackExplored = function (str) {
  let s;
  try { s = atob(str); } catch (err) { return; }
  const W = G.W, w = G.world, mx = G.mapC.getContext('2d');
  for (let j = 0; j < s.length; j++) {
    const b = s.charCodeAt(j);
    if (!b) continue;
    for (let k = 0; k < 8; k++) if (b & (1 << k)) {
      const i = j * 8 + k;
      if (i >= G.explored.length) break;
      G.explored[i] = 1;
      mx.fillStyle = G.OCOL[w.o[i]] || G.GCOL[w.g[i]];
      mx.fillRect(i % W, (i / W) | 0, 1, 1);
    }
  }
};
