'use strict';
// ============================================================
// OBJETOS: generación al azar, nombres, valores y descripciones.
// Un objeto es: { base, mat, lvl, rar, aff: [{k, q}], q (estrellas, 0 a 3), u (clave de G.UNIQUES si es único) }
// ============================================================

G.affixVal = function (a, it) {
  const d = G.AFFIXES[a.k];
  let v = d.min + (d.max - d.min) * a.q;
  if (d.scale) v *= Math.pow(G.LV[it.lvl - 1], d.scale);
  return d.dec ? Math.round(v * 10) / 10 : Math.round(v);
};

// luck: 0 = normal. Cada punto de suerte empuja hacia rarezas altas.
G.rollRar = function (luck, minRar) {
  const w = G.RAR_W.map(function (b, r) { return b * Math.pow(1 + Math.max(0, luck), r * 0.6); });
  return Math.max(G.wpick(w), minRar || 0);
};

// Multiplicador de números de un objeto: su rareza y, si es Ascendido (★), su calidad.
G.itemMult = function (it) { return G.RARS[it.rar].mult * G.QM[it.q || 0] * (it.u ? 1.2 : 1); };
// Cómo se comporta un objeto: el objeto base, con los cambios propios si es único.
const UBASE = {};
G.baseOf = function (it) {
  if (!it) return G.FIST;
  const U = it.u && G.UNIQUES[it.u];
  if (!U) return G.BASES[it.base];
  return UBASE[it.u] || (UBASE[it.u] = Object.assign({}, G.BASES[it.base], U.ov || {}, { desc: U.desc }));
};
// Segunda veta de un único (-1 si no tiene).
G.mat2 = function (it) { const U = it && it.u && G.UNIQUES[it.u]; return U ? U.mat2 : -1; };
G.hasMat = function (it, m) { return !!it && (it.mat === m || G.mat2(it) === m); };
G.itemColor = function (it) { return it.u ? G.UCOL : G.RARS[it.rar].c; };
G.stars = function (it) { return it.q ? '★'.repeat(it.q) : ''; };
// Un objeto único nuevo. id = cuál (al azar si no se dice).
G.rollUnique = function (id) {
  const u = id || G.pick(G.UNIQ_KEYS), U = G.UNIQUES[u];
  const it = G.rollItem({ lvl: 8, exact: true, base: U.base, mat: U.mat, rar: 4 });
  it.lvl = 8; it.u = u;
  return it;
};

// o: { lvl (nivel de la zona/enemigo), luck, minRar, base, mat, rar, cls ('wpn' | 'arm' | 'acc'), q }
G.rollItem = function (o) {
  let lvl = o.lvl;
  const rd = G.riftDepth(); // en La Grieta todo sale de nivel alto y con más suerte cuanto más hondo
  // en El Reverso todo el botín es de nivel alto, sin importar la zona
  if (G.tier() > 0 && !o.exact) lvl = 6 + Math.floor((G.clamp(o.lvl, 1, 8) - 1) / 3);
  const u = Math.random();
  if (u < 0.15) lvl--; else if (u > 0.92) lvl++;
  lvl = G.clamp(lvl, 1, 8);
  if (rd && !o.exact) lvl = Math.random() < 0.25 ? 7 : 8;
  const zone = Math.ceil(G.clamp(o.lvl, 1, 8) / 2);
  const mat = o.mat !== undefined ? o.mat : G.wpick(G.ZONES[zone].mats);
  const cat = o.cls ? { wpn: 0, arm: 0.6, acc: 0.95 }[o.cls] : Math.random();
  const base = o.base || G.pick(cat < 0.5 ? G.WPN_KEYS : cat < 0.88 ? G.ARM_KEYS : G.ACC_KEYS);
  let rar = o.rar !== undefined ? o.rar : G.rollRar((o.luck || 0) + rd * 0.03, o.minRar);
  // racha de mala suerte: tras muchos objetos sin uno bueno, el siguiente sale bueno
  if (o.rar === undefined && G.codex) {
    const C = G.codex;
    C.pityR = rar >= 2 ? 0 : (C.pityR || 0) + 1;
    C.pityE = rar >= 3 ? 0 : (C.pityE || 0) + 1;
    if (C.pityE >= G.PITY_EPIC) { rar = 3; C.pityE = 0; C.pityR = 0; }
    else if (C.pityR >= G.PITY_RARE) { rar = 2; C.pityR = 0; }
  }
  const keys = G.AFFIX_KEYS.slice(), aff = [];
  for (let i = 0; i < G.RARS[rar].aff; i++) {
    const k = keys.splice((Math.random() * keys.length) | 0, 1)[0];
    aff.push({ k: k, q: Math.round(Math.random() * 100) / 100 });
  }
  const it = { base: base, mat: mat, lvl: lvl, rar: rar, aff: aff };
  let q = 0;
  if (o.q !== undefined) q = o.q;
  else if (rd) { const pq = G.riftQ(rd), r = Math.random(); q = r < pq[2] ? 3 : r < pq[1] ? 2 : r < pq[0] ? 1 : 0; }
  else if (G.tier() > 0 && Math.random() < 0.3) q = 1;
  if (q) it.q = q;
  return it;
};

G.itemName = function (it) {
  if (it.u && G.UNIQUES[it.u]) return G.UNIQUES[it.u].name + (it.q ? ' ' + G.stars(it) : '');
  let n = G.BASES[it.base].name + ' de ' + G.MATS[it.mat].name;
  if (it.aff.length) n += ' ' + G.AFFIXES[it.aff[0].k].title;
  if (it.q) n += ' ' + G.stars(it);
  return n;
};

// Daño por golpe del arma (sin contar bonos del personaje).
G.weaponDmg = function (it) {
  if (!it) return G.FIST.dmg;
  const b = G.baseOf(it);
  return b.dmg * G.LV[it.lvl - 1] * G.itemMult(it) * (G.hasMat(it, 0) ? 1.15 : 1);
};
// Potencia del poder del material según la rareza.
G.itemPower = function (it) { return 1 + it.rar * 0.35; };

G.itemArmor = function (it) {
  const b = G.BASES[it.base];
  return (b.arm || 0) * G.LV[it.lvl - 1] * G.itemMult(it) * (G.hasMat(it, 0) ? 1.25 : 1);
};

// Puntuación aproximada para marcar con una flecha lo que es mejor que lo equipado.
G.itemScore = function (it) {
  const b = G.baseOf(it);
  if (b.slot === 'arma') {
    const dps = G.weaponDmg(it) * (b.n || b.hits || 1) / b.cd * (G.hasMat(it, 7) ? 1.25 : 1);
    return dps * (it.mat > 0 ? 1 + 0.12 * G.itemPower(it) : 1) * (it.u ? 1.12 : 1);
  }
  if (b.arm) return (G.itemArmor(it) + (b.hp || 0) * G.LV[it.lvl - 1] * G.itemMult(it) / 4) * (it.u ? 1.15 : 1);
  return G.LV[it.lvl - 1] * G.itemMult(it) * 10 * (it.u ? 1.15 : 1);
};

// Lo que paga el mercader y lo que cobra la herrera (cambian con el nivel del campamento).
G.itemValue = function (it) {
  return Math.round(3 * G.LV[it.lvl - 1] * [1, 2, 5, 14, 50][it.rar] * G.campStat('sell', 1) * [1, 3, 6, 12][it.q || 0] * (it.u ? 4 : 1));
};
G.upgradeCost = function (it) {
  return Math.round(30 * G.LV[it.lvl - 1] * [1, 1.5, 2.5, 5, 10][it.rar] * G.campStat('forge', 1) * (it.q ? 2 : 1));
};

// ---------- Fusión: 3 objetos del mismo tipo, material y nivel se vuelven 1 del siguiente nivel ----------
// Se conserva el mejor de los tres (su rareza y sus atributos) y se consumen los dos peores.
// Cuenta lo que hay en la mochila y en el baúl; lo equipado no se toca.
G.fuseGroups = function () {
  const map = {};
  const add = function (it, where) {
    if (it.lvl >= 8) return;
    const k = it.base + '|' + it.mat + '|' + it.lvl + (it.q ? '|q' + it.q : '');
    (map[k] = map[k] || []).push({ it: it, where: where });
  };
  for (const it of G.P.bag) add(it, G.P.bag);
  for (const it of G.stash) add(it, G.stash);
  const out = [];
  for (const k in map) {
    const list = map[k];
    if (list.length < 3) continue;
    list.sort(function (a, b) { return b.it.rar - a.it.rar || G.itemScore(b.it) - G.itemScore(a.it); });
    out.push({ key: k, n: list.length, keep: list[0], fodder: [list[list.length - 1], list[list.length - 2]] });
  }
  out.sort(function (a, b) { return b.keep.it.rar - a.keep.it.rar || b.keep.it.lvl - a.keep.it.lvl; });
  return out;
};
// Hace una fusión. Devuelve el objeto resultante.
G.fuse = function (g) {
  for (const f of g.fodder) { const i = f.where.indexOf(f.it); if (i >= 0) f.where.splice(i, 1); }
  const it = g.keep.it;
  it.lvl++;
  let up = false;
  if (it.rar < 4 && Math.random() < G.campStat('fuseUp', 0)) { // la rareza sube y gana un atributo nuevo
    it.rar++; up = true;
    const keys = G.AFFIX_KEYS.filter(function (k) { return !it.aff.some(function (a) { return a.k === k; }); });
    if (keys.length) it.aff.push({ k: G.pick(keys), q: Math.round(Math.random() * 100) / 100 });
    const C = G.codex, key = it.base + '|' + it.mat;
    if (C.found[key] === undefined || it.rar > C.found[key]) C.found[key] = it.rar;
  }
  G.codex.fused = (G.codex.fused || 0) + 1;
  if (G.track) G.track('fuse');
  return { it: it, up: up };
};

// Una sola línea que dice qué hace el objeto (para la tarjeta al recogerlo).
// Bonos propios de una pieza que no es arma, como lista de textos.
G.baseBonus = function (it) {
  const b = G.BASES[it.base], L = G.LV[it.lvl - 1], R = G.itemMult(it), out = [];
  if (b.arm) out.push(Math.round(G.itemArmor(it)) + ' de armadura');
  if (b.hp) out.push('+' + Math.round(b.hp * L * R) + ' de vida');
  if (b.dmgPct) out.push('+' + Math.round(b.dmgPct * R) + '% de daño');
  if (b.luck) out.push('+' + Math.round(b.luck * R) + '% de suerte');
  if (b.block) out.push(Math.round(b.block * R) + '% de bloquear un golpe');
  if (b.spdPct) out.push('+' + Math.round(b.spdPct * R) + '% de velocidad de ataque');
  if (b.critPct) out.push('+' + Math.round(b.critPct * R) + '% de crítico');
  if (b.regen) out.push('+' + (b.regen * R).toFixed(1) + ' de vida por segundo');
  if (b.powerPct) out.push('+' + Math.round(b.powerPct * R) + '% al poder del material');
  if (b.leechPct) out.push('+' + (b.leechPct * R).toFixed(1) + '% de robo de vida');
  if (b.mov) out.push((b.mov > 0 ? '+' : '') + b.mov + '% de velocidad de movimiento');
  return out;
};
G.itemShort = function (it) {
  const b = G.baseOf(it), m = G.MATS[it.mat], m2 = G.MATS[G.mat2(it)];
  if (b.slot === 'arma') {
    const n = b.n || b.hits || 1;
    return Math.round(G.weaponDmg(it)) + (n > 1 ? ' × ' + n : '') + ' de daño · ' + m.ws + (m2 ? ' y ' + m2.ws.toLowerCase() : '');
  }
  const bon = G.baseBonus(it);
  return (bon.length > 1 && b.block ? bon[0] + ' · ' + Math.round(b.block * G.itemMult(it)) + '% de bloqueo' : bon[0] || '') + ' · ' + m.as + (m2 ? ' y ' + m2.as.toLowerCase() : '');
};

// Texto del recuadro que aparece al pasar el mouse por un objeto.
G.tipHTML = function (it, src) {
  const b = G.baseOf(it), m = G.MATS[it.mat], r = G.RARS[it.rar], L = G.LV[it.lvl - 1], p = G.itemPower(it);
  const P = G.P, U = it.u ? G.UNIQUES[it.u] : null, m2 = U ? G.MATS[U.mat2] : null;
  let h = '<div class="tn" style="color:' + G.itemColor(it) + '">' + G.itemName(it) + '</div>';
  h += '<div class="ts">' + (U ? '<b style="color:' + G.UCOL + '">' + (U.set ? 'Armadura de jefe' : 'Único') + '</b> · ' + G.BASES[it.base].name : r.name) + ' · Nivel ' + it.lvl + ' · ' + G.SLOT_NAMES[b.slot] +
    (it.q ? ' · <b style="color:' + G.QC[it.q] + '">' + G.stars(it) + ' ' + G.QN[it.q] + ' (+' + Math.round((G.QM[it.q] - 1) * 100) + '%)</b>' : '') + '</div>';
  if (b.slot === 'arma') {
    const dmg = G.weaponDmg(it), n = b.n || b.hits || 1, aps = 1 / b.cd * (G.hasMat(it, 7) ? 1.25 : 1);
    h += '<div class="tl"><b>' + Math.round(dmg) + (n > 1 ? ' × ' + n : '') + '</b> de daño · <b>' + aps.toFixed(1) + '</b> ataques/s</div>';
    h += '<div class="tl dim">' + (b.kind === 'melee' ? 'Cuerpo a cuerpo. ' : 'A distancia. ') + b.desc + '</div>';
    h += '<div class="tp" style="color:' + m.c[1] + '">◆ ' + m.name + ' — ' + m.w(p) + '</div>';
    if (m2) h += '<div class="tp" style="color:' + m2.c[1] + '">◆ ' + m2.name + ' — ' + m2.w(p) + '</div>';
  } else {
    for (const t of G.baseBonus(it)) h += '<div class="tl">' + t + '</div>';
    if (U) h += '<div class="tl dim">' + U.desc + '</div>';
    h += '<div class="tp" style="color:' + m.c[1] + '">◆ ' + m.name + ' — ' + m.a(L) + '</div>';
    if (m2) h += '<div class="tp" style="color:' + m2.c[1] + '">◆ ' + m2.name + ' — ' + m2.a(L) + '</div>';
  }
  if (U && U.bonus) h += '<div class="tu">✦ ' + G.bonusTxt(U.bonus) + '</div>';
  if (U && U.set) { // pieza de la armadura de un jefe: qué da juntar varias
    const St = G.SETS[U.set], have = ((P.stats.sets || []).filter(function (q) { return q.id === U.set; })[0] || { n: 0 }).n;
    h += '<div class="tset"><b>' + St.name + '</b> · llevas ' + have + ' de ' + St.pieces.length + '</div>';
    for (const t of St.tiers) h += '<div class="tset' + (have >= t[0] ? ' on' : '') + '">' + t[0] + ' piezas: ' + G.bonusTxt(t[1]) + '</div>';
  }
  for (const a of it.aff) h += '<div class="ta">' + G.AFFIXES[a.k].fmt(G.affixVal(a, it)) + '</div>';
  if (src === 'bag' || src === 'st' || src === 'bagst') {
    const cur = P.equip[b.slot];
    if (cur) {
      const d = G.itemScore(it) / G.itemScore(cur) - 1;
      h += '<div class="tc ' + (d >= 0 ? 'good' : 'bad') + '">' + (d >= 0 ? '▲ ' : '▼ ') + Math.abs(Math.round(d * 100)) + '% frente a lo equipado (' + G.itemName(cur) + ')</div>';
    } else h += '<div class="tc good">▲ No tienes nada en ese espacio</div>';
  }
  h += '<div class="tv">Valor: ' + G.fmt(G.itemValue(it)) + ' de oro</div>';
  if (src === 'bag') h += '<div class="tk">Clic: equipar · Clic derecho: ' + (G.atHome ? 'vender' : 'soltar al suelo') + '</div>';
  else if (src === 'eq') h += '<div class="tk">Clic: quitar</div>';
  else if (src === 'st') h += '<div class="tk">Clic: pasar a la mochila · Clic derecho: vender</div>';
  else if (src === 'bagst') h += '<div class="tk">Clic: guardar en el baúl · Clic derecho: vender</div>';
  if ((src === 'bag' || src === 'eq') && it.lvl < 8) h += '<div class="tk">Shift + clic: subir a nivel ' + (it.lvl + 1) + ' por ' + G.fmt(G.upgradeCost(it)) + ' de oro' + (G.atHome ? '' : ' (solo en el campamento)') + '</div>';
  return h;
};
