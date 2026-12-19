'use strict';
// ============================================================
// LA CADENA DE JEFES: cuevas de artefacto, trofeos, altares de invocación, arenas y la pelea de cada jefe.
// Los datos (cuevas, trofeos, jefes, armadura) están en js/data.js: G.CAVES, G.TROPHIES, G.BOSSES, G.SETS.
// ============================================================

G.zones = [];      // golpes en área con aviso: { x, y, r, wait, delay, t, dmg, mult, c, track, pool, then }
G.bossRef = null;  // el jefe de la arena en la que estás (para la barra de vida grande)
G.CHAIN_LIGHT = { madre: 6, heraldo: 4, caudillo: 0, yermo: 2, colmena: 3, barquero: 5, sierpe: 4, reinaf: 3 };  // color de la luz de sus cuevas y altares

// ---------- lo que llevas: trofeos, artefactos y cabezas ----------
G.trophN = function (k) { return G.troph[k] || 0; };
G.gainTrophy = function (k, n, x, y) {
  const t = G.TROPHIES[k];
  if (!t) return;
  G.troph[k] = G.trophN(k) + n;
  if (x !== undefined) G.text(x, y, '+' + n + ' ' + t.name, t.fine ? '#ffd84a' : '#ffb86a', !!t.fine);
  const F = G.codex.firsts = G.codex.firsts || {};
  if (!F.troph && !G.codex.test) { // la primera vez, explicar para qué sirven
    F.troph = 1;
    G.toast('<b style="color:#ffd84a">Tu primer trofeo de caza.</b> Los altares de los jefes los piden para invocarlos. Qué llevas y qué falta está en el <b>tablero de jefes</b>, junto al ayuntamiento, o en Mochila → Trofeos.', 11000);
  }
  if (G.ui && G.ui.trophCard) G.ui.trophCard(k, n);
};
G.hasArt = function (cave) { return !!(G.codex.arts && G.codex.arts[cave]); };
// La mejor cabeza que tienes de un jefe: -1 ninguna, 0 bronce, 1 plata, 2 oro.
G.headTier = function (boss) { return ((G.codex.heads || {})[boss] || 0) - 1; };
// La cadena del mundo que cuenta (null si ese mundo todavía no tiene).
G.chainOf = function (wi) { const Wd = G.WORLDS[wi === undefined ? G.tier() : wi]; return Wd && Wd.chain !== undefined ? G.CHAINS[Wd.chain] : null; };
// De dónde sale un trofeo, en palabras.
G.trophyFrom = function (k, short) {
  const t = G.TROPHIES[k];
  if (short) return t.mob ? G.ENEMIES[t.mob].name : t.elite ? G.ENEMIES[t.elite].en + ' (élite)' : t.den ? G.BEASTS[t.den].den + ' (guarida)' : t.cave ? 'Custodio de la cueva' : t.guard !== undefined ? 'Guardián de ' + G.DUN_PALS[t.guard].name.toLowerCase() : t.rift ? (t.rift === 'b' ? 'Jefe de La Grieta' : 'Guardián de La Grieta') : G.BOSSES[t.boss].name;
  if (t.mob) return 'Lo suelta: ' + G.ENEMIES[t.mob].name + ' (' + Math.round(G.TROPHY_P[0] * 100) + '% de las veces)';
  if (t.elite) return 'Lo suelta su élite: ' + G.ENEMIES[t.elite].en + ' (' + Math.round(G.TROPHY_P[1] * 100) + '%)';
  if (t.den) return 'Bestia de guarida: ' + G.BEASTS[t.den].den + ', al vencerla o al domarla';
  if (t.cave) return 'Custodio de ' + G.CAVES[t.cave].name + ', cada vez que lo vences';
  if (t.guard !== undefined) return 'Guardián de un calabozo de tipo ' + G.DUN_PALS[t.guard].name + ' en ' + G.WORLDS[t.w || 0].name;
  if (t.rift) return t.rift === 'b' ? 'Jefe de La Grieta (cada ' + G.RIFT.bossEvery + ' profundidades)' : 'Guardián de cualquier profundidad de La Grieta';
  return 'Esencia: la suelta ' + G.BOSSES[t.boss].name + ', más en plata y en oro';
};
// Qué pide un jefe en una dificultad y qué de eso ya tienes.
G.bossReq = function (id, tier) {
  const B = G.BOSSES[id], out = { arts: [], troph: [], heads: [], ok: true };
  if (B.final) {
    for (const h of B.heads) { const ok = G.headTier(h) >= tier; out.heads.push({ boss: h, ok: ok }); if (!ok) out.ok = false; }
  } else {
    for (const c of B.arts) { const ok = G.hasArt(c); out.arts.push({ cave: c, ok: ok }); if (!ok) out.ok = false; }
    for (const k of B.troph[tier]) { const have = G.trophN(k), need = G.BOSS_NEED[tier]; out.troph.push({ k: k, have: have, need: need }); if (have < need) out.ok = false; }
  }
  return out;
};
// Trofeos que suelta un enemigo al caer (no dentro de La Grieta ni de una arena).
G.dropTrophies = function (e) {
  const k = e.key, x = e.x, y = e.y - 26;
  if (G.riftDepth()) { // en La Grieta solo dan trofeo el guardián de cada profundidad y sus jefes
    if (e.key === G.dunWd.boss) G.gainTrophy(e.def.mini ? 'v_rift' : 'v_riftb', 1, x, y);
    return;
  }
  if (G.dun && G.dun.arena) return;
  if (e.den) { if (G.TROPHIES['d_' + k]) G.gainTrophy('d_' + k, 1, x, y); return; }
  if (G.TROPHIES[k] && Math.random() < G.TROPHY_P[0]) G.gainTrophy(k, 1, x, y);
  if (e.elite && G.TROPHIES[k + '_e'] && Math.random() < G.TROPHY_P[1]) G.gainTrophy(k + '_e', 1, x, y - 8);
  if (e.def.mini && !e.def.cust && G.dun && !G.dun.cave && G.dun.style !== undefined) G.gainTrophy((G.tier() ? 'v_g' : 'g_') + G.dun.style, 1, x, y);
};

// Pistas: por oro, el tablero de jefes marca en tu mapa la cueva sin encontrar más cercana al campamento.
G.HINT_COST = [0, 150, 400, 1000, 2500];   // según la zona de la cueva
G.hintCost = function (k) { return G.HINT_COST[G.CAVES[k].zone] * (G.bossChain(G.CAVES[k].boss) ? 4 : 1); };
G.nextHint = function () {
  const C = G.codex;
  let best = null;
  const ch = G.chainOf();
  if (!ch) return null;
  for (const k of G.CAVE_KEYS) if (ch.bosses.indexOf(G.CAVES[k].boss) >= 0 && !(C.caves && C.caves[k]) && (!best || G.CAVES[k].zone < G.CAVES[best].zone)) best = k;
  return best;
};
G.buyHint = function () {
  const k = G.nextHint(), P = G.P;
  if (!k) return false;
  const cost = G.hintCost(k);
  if (P.gold < cost) { G.toast('Te faltan ' + G.fmt(cost - P.gold) + ' de oro.', 2500); return false; }
  P.gold -= cost;
  G.codex.caves = G.codex.caves || {};
  G.codex.caves[k] = 1;
  G.banner('CUEVA MARCADA', G.CAVES[k].name + ' · búscala en el mapa: es el punto ámbar', 'relic');
  if (G.sfx) G.sfx('level');
  G.save();
  return true;
};

// ---------- cuevas y altares en el mapa ----------
// Se colocan al final de G.genWorld, sin tocar el generador de azar del mapa: así el resto del mundo queda igual que antes.
G.placeChain = function () {
  const w = G.world, CH = w.wd.chain !== undefined ? G.CHAINS[w.wd.chain] : null;
  w.caves = []; w.altars = [];
  if (!CH) return;
  const W = G.W, T = G.GT, c = W / 2, g = w.g, o = w.o, lv = w.lv, dc = w.dc, reach = w.reach, A = w.a0 + Math.PI / 4, zones = w.wd.zones;
  const bad = function (i) { return g[i] === T.MOUNT || g[i] === T.WATER || g[i] === T.BOG || g[i] === T.LAVA || g[i] === T.PATH || g[i] === T.CAMP || g[i] === T.PLAZA || lv[i] === 0; };
  const busy = function (tx, ty, rad) { for (const p of w.props) if (Math.abs(p.tx - tx) < rad && Math.abs(p.ty - ty) < rad) return true; return false; };
  // La casilla despejable más cercana al punto pedido (ang, rad en casillas), con "room" casillas libres alrededor.
  const site = function (ang, rad, room) {
    const tx0 = Math.round(c + Math.cos(ang) * rad), ty0 = Math.round(c + Math.sin(ang) * rad);
    for (let r = 0; r < 18; r++) {
      const m = Math.max(1, r * 8);
      for (let k = 0; k < m; k++) {
        const a = k / m * 6.283, tx = tx0 + Math.round(Math.cos(a) * r), ty = ty0 + Math.round(Math.sin(a) * r);
        let ok = !busy(tx, ty, room + 6);
        for (let y = -room; ok && y <= room; y++) for (let x = -room; x <= room; x++) if (bad((ty + y) * W + tx + x)) { ok = false; break; }
        if (ok) return [tx, ty];
      }
    }
    return [tx0, ty0];
  };
  const walk = function (i) { return G.GSOLID[g[i]] !== 1 && o[i] === 0; };
  // Abre paso hacia el centro hasta pisar algo a lo que ya se podía llegar caminando.
  const connect = function (tx, ty) {
    let x = tx + 0.5, y = ty + 0.5;
    for (let k = 0; k < 500; k++) {
      const i = Math.floor(y) * W + Math.floor(x);
      if (reach[i] && walk(i)) return;
      for (const j of [i, i + 1, i + W]) { if (g[j] === T.MOUNT) continue; if (G.GSOLID[g[j]] === 1) g[j] = T.PATH; o[j] = 0; reach[j] = 1; }
      const d = Math.hypot(c - x, c - y);
      x += (c - x) / d; y += (c - y) / d;
    }
  };
  // Despeja un claro redondo y saca de ahí a los enemigos y cofres que hubiera.
  const clear = function (tx, ty, rad, gt) {
    const R = Math.ceil(rad);
    for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
      if (Math.hypot(x, y) > rad) continue;
      const i = (ty + y) * W + tx + x;
      if (g[i] === T.MOUNT) continue;
      if (gt !== undefined) g[i] = gt; else if (G.GSOLID[g[i]] === 1) g[i] = T.PATH;
      o[i] = 0; dc[i] = 0; reach[i] = 1;
    }
    G.enemies = G.enemies.filter(function (e) { return Math.hypot(e.hx / 16 - tx - 0.5, e.hy / 16 - ty - 0.5) > rad + 1.5; });
    G.chests = G.chests.filter(function (q) { return Math.hypot(q.x / 16 - tx - 0.5, q.y / 16 - ty - 0.5) > rad + 1.5; });
  };
  for (const id of G.CAVE_KEYS) {
    const C = G.CAVES[id];
    if (CH.bosses.indexOf(C.boss) < 0) continue;
    const t = site(A + C.ang * Math.PI / 2, C.rad, 2), tx = t[0], ty = t[1], L = C.zone * 2, Z = zones[C.zone];
    connect(tx, ty + 1); clear(tx, ty, 2.6);
    o[ty * W + tx] = 6;
    const p = { k: 'cueva_' + C.boss, x: tx * 16 + 8, y: ty * 16 + 16, tx: tx, ty: ty, act: 'cave', cave: id, label: 'Entrar a ' + C.name, lvl: L, light: { r: 44, c: G.CHAIN_LIGHT[C.boss], a: 0.7, dy: -8 } };
    w.props.push(p); w.caves.push(p);
    // tres guardias en la boca, uno de ellos élite
    [[-2, 2, 0, true], [2, 2, 0, false], [0, 3, 1, false]].forEach(function (q) { G.enemies.push(G.mkEnemy(Z.camp[q[2]], (tx + q[0]) * 16 + 8, (ty + q[1]) * 16 + 8, L, q[3])); });
  }
  for (const id of CH.bosses.concat([CH.final])) {
    const B = G.BOSSES[id];
    let tx, ty;
    if (B.final) { tx = Math.floor(w.boss.x / 16); ty = Math.floor(w.boss.y / 16); } // donde antes esperaba el jefe del mundo
    else {
      const t = site(A + B.ang * Math.PI / 2, B.rad, 4);
      tx = t[0]; ty = t[1];
      connect(tx, ty + 2); clear(tx, ty, 4.3, T.PLAZA);
      for (let k = 0; k < 6; k++) { const a = k * 1.047, i = (ty + Math.round(Math.sin(a) * 4)) * W + tx + Math.round(Math.cos(a) * 4); if (g[i] === T.PLAZA) o[i] = 8; }
    }
    o[ty * W + tx] = 6;
    const p = { k: 'invoc_' + id, x: tx * 16 + 8, y: ty * 16 + 18, tx: tx, ty: ty, act: 'invoc', boss: id, label: 'Altar de ' + B.name, light: { r: 84, c: G.CHAIN_LIGHT[id], a: 1, dy: -16, flick: true } };
    w.props.push(p); w.altars.push(p);
  }
  w.acts = w.props.filter(function (p) { return p.act; });
};

// ---------- la arena de un jefe ----------
// Un solo salón redondo y cerrado. El jefe al centro (el Caudillo, en su trono al norte); tú entras por el sur.
G.ARENA_R = 13;
G.genArena = function (Wd) {
  const W = G.W, N = W * W, T = G.GT, c = (W / 2) | 0, R = G.ARENA_R, rnd = G.rngFrom(Wd.seed);
  const g = new Uint8Array(N).fill(T.MOUNT), o = new Uint8Array(N), lv = new Uint8Array(N).fill(8), v = new Uint8Array(N), dc = new Uint8Array(N), reach = new Uint8Array(N);
  const props = [];
  G.enemies = []; G.chests = []; G.npcs = [];
  for (let y = -R - 1; y <= R + 1; y++) for (let x = -R - 1; x <= R + 1; x++) {
    const d = Math.hypot(x, y);
    if (d > R + 0.3) continue;
    const i = (c + y) * W + c + x;
    g[i] = d > R - 1.3 || (d > 5.6 && d < 6.7) || d < 1.6 ? T.PATH : T.PLAZA;
    reach[i] = 1; v[i] = (rnd() * 12) | 0;
    if (g[i] === T.PLAZA && rnd() < 0.04) dc[i] = rnd() < 0.5 ? 10 : 14;
  }
  const throne = G.ENEMIES[Wd.boss].mech.move === 'throne';
  for (let k = 0; k < 16; k++) { // pilares en la orilla (menos donde entras y donde va el trono) y antorchas entre ellos
    const a = k / 16 * 6.283 + 0.196, tx = c + Math.round(Math.cos(a) * (R - 0.6)), ty = c + Math.round(Math.sin(a) * (R - 0.6));
    if (Math.abs(a - 1.571) < 0.5 || (throne && Math.abs(a - 4.712) < 0.5)) continue;
    if (k & 1) o[ty * W + tx] = 8;
    else { const qx = c + Math.round(Math.cos(a) * (R - 1.6)), qy = c + Math.round(Math.sin(a) * (R - 1.6)); props.push({ k: 'torch', x: qx * 16 + 8, y: qy * 16 + 16, tx: qx, ty: qy, light: { r: 70, c: G.CHAIN_LIGHT[Wd.arena], a: 1, dy: -8, flick: true } }); }
  }
  o[(c + R - 1) * W + c] = 6;
  props.push({ k: 'stairs', x: c * 16 + 8, y: (c + R - 1) * 16 + 16, tx: c, ty: c + R - 1, act: 'exit', label: 'Salir de la arena', req: 'boss', light: { r: 70, c: 1, a: 1, dy: -10 } });
  let bx = c * 16 + 8, by = c * 16 + 8;
  if (throne) {
    o[(c - R + 2) * W + c] = 6;
    props.push({ k: 'trono', x: c * 16 + 8, y: (c - R + 2) * 16 + 16, tx: c, ty: c - R + 2 });
    by = (c - R + 3) * 16 + 12;
  }
  G.world = { seed: Wd.seed, wd: Wd, g: g, o: o, lv: lv, v: v, dc: dc, reach: reach, props: props, a0: 0, dens: [], caves: [], altars: [],
    arena: { x: c * 16 + 8, y: c * 16 + 8, R: (R - 1) * 16 },
    boss: { x: bx, y: by }, spawn: { x: c * 16 + 8, y: (c + R - 3) * 16 + 8 } };
  G.world.acts = props.filter(function (p) { return p.act; });
  const b = G.mkEnemy(Wd.boss, bx, by, 8, false);
  b.aggro = true; b.cd = 1.5;
  G.enemies.push(b);
  G.bossRef = b;
  G.explored = new Uint8Array(N);
  G.mapC = G.mk(W, W);
  const mx = G.mapC.getContext('2d'); mx.fillStyle = '#0d0b12'; mx.fillRect(0, 0, W, W);
};

// ---------- entrar a una cueva, invocar a un jefe ----------
G.enterCave = function (p) {
  const C = G.CAVES[p.cave], parent = G.wi, L = p.lvl;
  G.dun = { parent: parent, x: p.x, y: p.y, lvl: L, cleared: false, cave: p.cave };
  G.dunWd = { name: C.name, seed: p.tx * 977 + p.ty + (G.codex.caveRuns || 0) * 7919 + 5, lvl: L, dungeon: true, boss: C.cust, cave: p.cave, pal: G.CHAIN_PALS[C.boss], rooms: G.CAVE_ROOMS, esc: C.esc,
    zones: G.WORLDS[parent].zones.map(function (Z, i) { return i === 0 ? { name: C.name, sub: 'Entrada · zona segura' } : Object.assign({}, Z, { name: C.name, sub: 'Peligro nivel ' + L }); }) };
  G.ui.close();
  G.setWorld(2);
  G.P.mounted = false;
  G.placePlayer(G.world.spawn.x, G.world.spawn.y - 14);
  G.ui.lastZone = -1;
  G.banner(C.name.toUpperCase(), G.hasArt(p.cave) ? 'Ya tienes su artefacto; el custodio todavía da su marca' : 'Al fondo, ' + G.ENEMIES[C.cust].name + ' guarda ' + C.art[0], 'relic');
  if (G.sfx) G.sfx('travel');
};
// Cayó el custodio: el artefacto (la primera vez), su marca (siempre) y la salida.
G.caveCleared = function (e) {
  const C = G.codex, id = G.dun.cave, cave = G.CAVES[id];
  G.dun.cleared = true;
  C.caveRuns = (C.caveRuns || 0) + 1;
  G.gainTrophy('c_' + id, 1, e.x, e.y - 30);
  C.arts = C.arts || {};
  if (!C.arts[id]) {
    C.arts[id] = 1;
    G.banner('✦ ' + cave.art[0], 'Artefacto · se queda contigo para siempre', 'relic');
    G.fx.push({ type: 'ring', x: e.x, y: e.y, r: 70, t: 0, dur: 0.8, c: cave.art[2] });
    G.burst(e.x, e.y, cave.art[2], 40, 120);
    if (G.sfx) G.sfx('rare');
  } else G.banner('CUEVA SUPERADA', 'Se abrió la salida junto al tesoro', 'gold');
  G.track('dungeon');
  G.save();
};
// Gasta los trofeos y te lleva a la arena. p = el altar.
G.summonBoss = function (id, tier, p) {
  const B = G.BOSSES[id], rq = G.bossReq(id, tier), parent = G.wi;
  if (!rq.ok) return false;
  for (const t of rq.troph) G.troph[t.k] = G.trophN(t.k) - t.need;
  G.dun = { parent: parent, x: p.x, y: p.y, lvl: 8, cleared: false, arena: id, tier: tier };
  const zone = Object.assign({}, G.WORLDS[parent].zones[4], { name: 'Arena de ' + B.name, sub: 'Dificultad: ' + G.TIERS[tier].name.toLowerCase() });
  G.dunWd = { name: B.name, seed: 4242 + tier, lvl: 8, dungeon: true, arena: id, boss: id, tier: tier, pal: G.CHAIN_PALS[id], zones: [zone, zone, zone, zone, zone] };
  G.ui.close();
  G.setWorld(2);
  G.P.mounted = false;
  G.placePlayer(G.world.spawn.x, G.world.spawn.y - 14);
  G.ui.lastZone = -1;
  G.banner(B.name.toUpperCase(), G.TIERS[tier].name + ' · no hay salida hasta que uno de los dos caiga', 'uniq');
  if (G.sfx) G.sfx('rare');
  G.save();
  return true;
};
// Cayó el jefe: su cabeza (si es mejor que la que tenías), oro, botín, esencias y la salida.
G.bossWon = function (e) {
  const id = G.dun.arena, tier = G.dun.tier, B = G.BOSSES[id], C = G.codex, P = G.P, R = G.bossReward(id, tier), luck = P.stats.luck / 100;
  G.dun.cleared = true;
  for (const o of G.enemies) if (o !== e && !o.dead) { o.owner = null; o.noLoot = true; G.killEnemy(o); } // sus defensas y su horda caen con él
  G.zones.length = 0;
  G.projs = G.projs.filter(function (q) { return q.from !== 'e'; });
  C.heads = C.heads || {};
  const first = (C.heads[id] || 0) < tier + 1;
  if (first) C.heads[id] = tier + 1;
  C.bossWins = C.bossWins || {};
  C.bossWins[id + tier] = (C.bossWins[id + tier] || 0) + 1;
  const gold = R.gold;
  P.gold += gold;
  for (const minRar of R.items) { const o = { lvl: 8, luck: luck + 2, minRar: minRar }; if (R.q) o.q = R.q; G.dropItem(e.x, e.y, G.rollItem(o)); }
  if (Math.random() < Math.min(0.9, R.uniq * (1 + luck))) {
    G.dropItem(e.x, e.y, G.rollUnique());
    G.burst(e.x, e.y, G.UCOL, 40, 120);
  }
  if (B.ess) G.gainTrophy(B.ess, R.ess, e.x, e.y - 36);
  if (B.final) { // vencer al final abre el portal al otro mundo y, la primera vez en cada dificultad, dos piezas de su armadura
    const wb = G.WORLDS[G.dun.parent].boss;
    C.boss = C.boss || {};
    if (!C.boss[wb] && G.dun.parent === 0) G.toast('Se abrió un <b style="color:#c070ff">portal</b> junto al altar del jefe.', 6000);
    C.boss[wb] = (C.boss[wb] || 0) + 1;
    const S = G.SETS[G.chainOf(G.dun.parent).set];
    if (first && S) G.toast('<b style="color:' + G.UCOL + '">' + S.name + ':</b> la herrera ya puede forjar ' + S.unlock[tier].map(function (k) { return G.UNIQUES[k].name; }).join(' y ') + '.', 9000);
  }
  G.banner(B.name.toUpperCase(), 'Derrotado en ' + G.TIERS[tier].name.toLowerCase() + ' · +' + G.fmt(gold) + ' de oro' + (first ? ' · ganaste su cabeza' : ''), 'gold');
  G.fx.push({ type: 'ring', x: e.x, y: e.y, r: 90, t: 0, dur: 0.9, c: G.TIERS[tier].c });
  G.save();
};

// ---------- la armadura del jefe final ----------
// ¿Hasta qué dificultad venciste al jefe final de ese conjunto? (-1 = nunca)
G.setTier = function (sid) { return G.headTier(G.SETS[sid].boss); };
// En qué dificultad se desbloquea una pieza.
G.pieceTier = function (sid, k) { const U = G.SETS[sid].unlock; for (let t = 0; t < U.length; t++) if (U[t].indexOf(k) >= 0) return t; return 0; };
G.pieceCost = function (sid, k) {
  const S = G.SETS[sid], c = S.cost[G.pieceTier(sid, k)], ch = G.CHAINS.filter(function (q) { return q.set === sid; })[0], out = { gold: c.gold, ess: {} };
  for (const b of ch.bosses) out.ess[G.BOSSES[b].ess] = c.ess;
  return out;
};
G.canForgePiece = function (sid, k) {
  if (G.setTier(sid) < G.pieceTier(sid, k)) return false;
  const c = G.pieceCost(sid, k);
  if (G.P.gold < c.gold) return false;
  for (const e in c.ess) if (G.trophN(e) < c.ess[e]) return false;
  return G.P.bag.length < G.bagMax();
};
G.forgePiece = function (sid, k) {
  if (!G.canForgePiece(sid, k)) return null;
  const c = G.pieceCost(sid, k);
  G.P.gold -= c.gold;
  for (const e in c.ess) G.troph[e] -= c.ess[e];
  const it = G.rollUnique(k);
  G.P.bag.push(it);
  G.registerItem(it);
  if (G.sfx) G.sfx('rare');
  G.save();
  return it;
};

// ---------- golpes en área con aviso ----------
G.addZone = function (z) { G.zones.push(Object.assign({ t: 0, wait: 0, delay: 0.8, r: 16, c: '#ff4628' }, z)); };
G.updateZones = function (dt) {
  const P = G.P;
  for (let i = G.zones.length - 1; i >= 0; i--) {
    const z = G.zones[i];
    if (z.wait > 0) { z.wait -= dt; if (z.wait <= 0 && z.track) { z.x = P.x; z.y = P.y; } continue; }
    z.t += dt;
    if (z.t < z.delay) continue;
    G.zones.splice(i, 1);
    G.fx.push({ type: 'boom', x: z.x, y: z.y, r: z.r, t: 0, dur: 0.28, c: z.c });
    G.shake = Math.max(G.shake, 0.1);
    if (!P.dead && Math.hypot(P.x - z.x, P.y - z.y) < z.r + 3) G.hurtPlayer(z.dmg, { mult: z.mult, dead: true });
    if (z.pool) G.hazards.push({ x: z.x, y: z.y, r: z.r, t: 3.5, dur: 3.5, tick: 0.3, dmg: z.dmg * 0.35, mult: z.mult, c: z.c });
    if (z.then) z.then(z);
  }
};

// ---------- cómo pelean ----------
(function () {
  const AI = G.AI, steer = G.steer;
  // Cuántos de los suyos quedan en pie (need = solo los que hay que vencer para dejarlo expuesto).
  function owned(e, need) { let n = 0; for (const o of G.enemies) if (o.owner === e && !o.dead && (!need || o.need)) n++; return n; }
  function spawnOwned(key, x, y, owner, elite, need) {
    const m = G.mkEnemy(key, x, y, owner.lvl, !!elite);
    m.summoned = true; m.owner = owner; m.aggro = true; m.need = !!need;
    if (m.def.champ) m.elite = true; // los campeones pelean como élite de su especie
    G.enemies.push(m); G.active.push(m);
    owner.kids++;
    G.burst(x, y - 4, owner.def.pc || '#7be07b', 8, 40);
    return m;
  }
  const say = function (e, txt, c) { G.text(e.x, e.y - 30 - (e.def.scale || 1) * 8, txt, c || '#ffd84a', true); };

  // Los custodios de las cuevas pelean como su especie en versión élite y además llaman refuerzos cada tanto.
  G.custExtra = function (e, dt, dist) {
    const c = e.def.cust, P = G.P;
    e.custT = (e.custT === undefined ? c.every * 0.6 : e.custT) - dt;
    if (e.custT > 0 || dist > 230) return;
    e.custT = c.every;
    if (owned(e) < 5) {
      for (let i = 0; i < c.adds[1]; i++) { const a = Math.random() * 6.283; spawnOwned(c.adds[0], e.x + Math.cos(a) * 26, e.y + Math.sin(a) * 26, e, false, false); }
      say(e, '¡Refuerzos!');
    }
    if (c.ring) {
      for (let i = 0; i < c.ring; i++) G.enemyShoot(e, i / c.ring * 6.283, 1, 0, 85, e.dmg * 0.5);
      G.fx.push({ type: 'ring', x: e.x, y: e.y - 6, r: 26, t: 0, dur: 0.3, c: e.def.pc || '#ff8a3a' });
    }
    if (c.web) G.addZone({ x: P.x, y: P.y, r: 20, delay: 0.8, dmg: e.dmg * 0.6, mult: e.mult, c: '#7be07b', pool: 1 });
  };

  // Una defensa del jefe (raíz, tótem, obelisco): no se mueve. Azota si te acercas (slam) y dispara cada tanto (shot).
  AI.part = function (e, dt, dist, dx, dy) {
    const d = e.def, P = G.P;
    if (e.wind > 0) {
      e.wind -= dt;
      if (e.wind <= 0) {
        e.cd = d.cd; e.lunge = 0.12;
        G.fx.push({ type: 'ring', x: e.sx, y: e.sy, r: e.sr, t: 0, dur: 0.25, c: d.pc || '#ff5a3a' });
        if (Math.hypot(P.x - e.sx, P.y - e.sy) < e.sr + 4) G.hurtPlayer(e.dmg, e);
      }
      return;
    }
    e.cd -= dt;
    if (d.slam && dist < d.range && e.cd <= 0) { e.wind = d.wind; e.sx = P.x; e.sy = P.y; e.sr = d.slam; return; }
    if (d.hatch && e.owner) { // un capullo suelta una cría cada tanto mientras siga en pie
      e.hatchT = (e.hatchT === undefined ? d.hatch[1] * (0.4 + Math.random() * 0.6) : e.hatchT) - dt;
      if (e.hatchT <= 0) { e.hatchT = d.hatch[1]; if (owned(e.owner) - owned(e.owner, true) < 7) spawnOwned(d.hatch[0], e.x, e.y + 12, e.owner, false, false); }
    }
    if (d.shot) {
      e.shotT = (e.shotT === undefined ? d.shot[0] * (0.3 + Math.random()) : e.shotT) - dt;
      if (e.shotT <= 0 && dist < 280) { e.shotT = d.shot[0] * (0.8 + Math.random() * 0.4); G.enemyShoot(e, Math.atan2(dy, dx), 1, 0, d.shot[1], e.dmg * 0.7); }
    }
  };

  // Empieza una ronda: se vuelve inmune y saca sus defensas (parts), su horda (wave) o las dos cosas (both).
  function arenaRound(e) {
    const M = e.def.mech, A = e.ar, T = G.dun.tier, AR = G.world.arena;
    A.mode = 'shield'; A.chk = 0.4; A.leap = 0;
    e.inv = true; e.floor = 0; e.wind = 0; e.sr = 0; e.poison = null; e.burn = null;
    A.kind = M.rounds[A.cycle % M.rounds.length];
    A.kitT = M.kit.map(function (k) { return k.first !== undefined ? k.first : k.every * 0.7; });
    if (A.kind !== 'wave') {
      const Pd = M.parts, n = Pd.n[T], off = A.cycle * 0.4 + 0.39;
      for (let i = 0; i < n; i++) { const a = off + i / n * 6.283; spawnOwned(Pd.key, AR.x + Math.cos(a) * Pd.rad, AR.y + Math.sin(a) * Pd.rad * 0.92, e, false, true); }
    }
    if (A.kind !== 'parts') {
      const list = M.waves[A.wave % M.waves.length];
      let k = 0;
      A.wave++;
      for (const w of list) for (let i = 0; i < w[1] + (T === 2 ? 1 : 0); i++) {
        const a = (k++) * 2.4 + A.cycle;
        spawnOwned(w[0], AR.x + Math.cos(a) * (AR.R - 44), AR.y + Math.sin(a) * (AR.R - 44), e, T >= 1 && i === 0 && !!G.ENEMIES[w[0]].en, true);
      }
    }
    A.cycle++;
  }
  function doKit(e, k, T) {
    const P = G.P, AR = G.world.arena, n = Array.isArray(k.n) ? k.n[T] : (k.n || 1), mult = e.mult;
    if (k.t === 'zones') { // golpes que te persiguen, uno tras otro
      for (let i = 0; i < n; i++) G.addZone({ x: P.x, y: P.y, r: k.r, wait: i * k.gap, track: i > 0, delay: k.delay, dmg: e.dmg * 0.8, mult: mult, c: k.c, pool: k.pool });
    } else if (k.t === 'rain') { // golpes repartidos por toda la arena
      for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * (AR.R - 20); G.addZone({ x: AR.x + Math.cos(a) * r, y: AR.y + Math.sin(a) * r, r: k.r, wait: Math.random() * 0.7, delay: k.delay, dmg: e.dmg * 0.8, mult: mult, c: k.c, pool: k.pool }); }
    } else if (k.t === 'ring') {
      if (!n) return;
      const off = Math.random() * 6.283;
      for (let i = 0; i < n; i++) G.enemyShoot(e, off + i / n * 6.283, 1, 0, k.spd, e.dmg * 0.55);
      G.fx.push({ type: 'ring', x: e.x, y: e.y - 6, r: 26, t: 0, dur: 0.3, c: e.def.pc });
    } else if (k.t === 'adds') { // refuerzos que no hace falta vencer
      if (owned(e) - owned(e, true) >= k.max) return;
      for (const w of (T >= 1 && k.list2 ? k.list2 : k.list)) for (let i = 0; i < w[1]; i++) { const a = Math.random() * 6.283; spawnOwned(w[0], e.x + Math.cos(a) * 44, e.y + Math.sin(a) * 44, e, false, false); }
    } else if (k.t === 'blink') {
      const a = Math.random() * 6.283, r = 30 + Math.random() * (AR.R - 80);
      G.burst(e.x, e.y - 10, e.def.pc, 14, 70);
      e.x = AR.x + Math.cos(a) * r; e.y = AR.y + Math.sin(a) * r;
      G.burst(e.x, e.y - 10, e.def.pc, 14, 70);
    } else if (k.t === 'leap') { // salta hacia donde estás: aviso grande, y cae ahí
      const tx = P.x, ty = P.y;
      e.wind = 0; e.sr = 0; e.ar.leap = k.delay;
      G.addZone({ x: tx, y: ty, r: k.r, delay: k.delay, dmg: e.dmg * 1.2, mult: mult, c: '#ff4628', then: function () { if (!e.dead) { G.burst(e.x, e.y - 8, e.def.pc, 12, 70); e.x = tx; e.y = ty; e.lunge = 0.15; e.cd = 0.8; } } });
    }
  }
  // El jefe de una arena. Alterna entre protegido (inmune, con defensas u horda en pie) y expuesto (se le puede pegar
  // durante unos segundos, o hasta que pierda la vida que marca el siguiente corte de G.BOSS_GATES).
  AI.arena = function (e, dt, dist, dx, dy, sp) {
    const M = e.def.mech, AR = G.world.arena;
    if (!AR || !G.dun) { AI.brute(e, dt, dist, dx, dy, sp); return; }
    const T = G.dun.tier || 0, gates = G.BOSS_GATES[T];
    let A = e.ar;
    if (!A) { A = e.ar = { cycle: 0, wave: 0, round: 0, mode: '', t: 0, chk: 0, kitT: [], left: 0, leap: 0 }; arenaRound(e); }
    if (A.mode === 'shield') {
      A.chk -= dt;
      if (A.chk <= 0) {
        A.chk = 0.2; A.left = owned(e, true);
        if (A.left === 0) { // quedó expuesto
          A.mode = 'open'; A.t = M.open[T];
          e.inv = false; e.floor = A.round < gates.length ? e.maxHp * gates[A.round] : 0;
          e.wind = 0; e.sr = 0;
          if (M.stagger) e.stun = M.stagger;
          A.kitT = M.kit.map(function (k) { return k.first !== undefined ? k.first : k.every * 0.5; });
          say(e, '¡Ahora!');
          G.fx.push({ type: 'ring', x: e.x, y: e.y - 6, r: 60, t: 0, dur: 0.5, c: '#ffd84a' });
          if (G.sfx) G.sfx('level');
          return;
        }
      }
    } else {
      A.t -= dt;
      const gate = e.floor > 0 && e.hp <= e.floor + 0.5;
      if (gate || A.t <= 0) {
        if (gate) A.round++;
        arenaRound(e);
        say(e, A.kind === 'wave' ? '¡A mí, mi horda!' : 'Se protege', '#ff8a8a');
        G.fx.push({ type: 'ring', x: e.x, y: e.y - 6, r: 70, t: 0, dur: 0.5, c: e.def.pc });
        return;
      }
    }
    const open = A.mode === 'open';
    const hunting = M.move === 'hunt' ? (open || A.kind !== 'wave') : M.move === 'throne' ? open : false;
    if (M.move === 'float') { // se mantiene a distancia y te rodea
      const a = Math.atan2(dy, dx), keep = open ? 70 : 110;
      if (dist < keep * 0.7) steer(e, a + Math.PI, sp, dt); else if (dist > keep * 1.4) steer(e, a, sp, dt);
      else { if (Math.random() < dt * 0.4) e.strafe *= -1; steer(e, a + e.strafe * Math.PI / 2, sp * 0.6, dt); }
    } else if (M.move !== 'fixed' && !hunting) { // vuelve a su sitio (el trono, o el centro)
      const hx = M.move === 'throne' ? e.hx : AR.x, hy = M.move === 'throne' ? e.hy : AR.y;
      if (Math.hypot(hx - e.x, hy - e.y) > 6) steer(e, Math.atan2(hy - e.y, hx - e.x), sp * 2, dt);
      e.wind = 0; e.sr = 0;
    }
    for (let i = 0; i < M.kit.length; i++) {
      const k = M.kit[i];
      if ((k.tier || 0) > T) continue;
      if (!(k.on === 'any' || k.on === A.mode || (k.on === 'hunt' && hunting) || (k.on === 'wave' && !open && A.kind === 'wave'))) continue;
      A.kitT[i] -= dt;
      if (A.kitT[i] > 0) continue;
      A.kitT[i] = k.every * G.BOSS_PACE[T] * (0.85 + Math.random() * 0.3);
      doKit(e, k, T);
    }
    if (A.leap > 0) { A.leap -= dt; return; }
    if (hunting) {
      if (A.round >= gates.length) e.haste = 1; // última ronda: enfurecido
      AI.brute(e, dt, dist, dx, dy, sp);
    }
  };
})();

// ---------- modo de prueba ----------
// Abrir el juego con ?prueba (o ?prueba=2, ?prueba=3) arranca una partida aparte que NO se guarda y no toca la tuya:
// nivel alto, equipo según el número (1 = final del primer mundo, 2 = El Reverso, 3 = La Grieta honda), todos los artefactos,
// trofeos de sobra, cuevas y altares marcados en el mapa y todas las fogatas encendidas.
G.testLevel = function () { const m = /[?&]prueba(?:=(\d))?/.exec(location.search); return m ? G.clamp(+(m[1] || 1), 1, 3) : 0; };
G.setupTest = function (n) {
  const P = G.P, C = G.codex, q = n - 1;
  P.lvl = [26, 34, 42][q]; P.gold = 600000; P.potions = 30;
  const mk = function (base, mat, u) {
    const it = u ? G.rollUnique(u) : G.rollItem({ lvl: 8, exact: true, base: base, mat: mat, rar: n >= 2 ? 4 : 3 });
    it.lvl = 8; if (q) it.q = q; else delete it.q;
    return it;
  };
  const gear = { arma: n === 3 ? mk(0, 0, 'alba') : mk('espada', 7), mano: mk('escudo', 0), cabeza: mk('yelmo', 0), pecho: mk('coraza', 1), guantes: mk('guanteletes', 7), pies: mk('botas', 5), capa: mk('capote', 2), anillo: null, amuleto: null, talisman: null };
  for (const s of G.SLOTS) if (gear[s]) { P.equip[s] = gear[s]; G.registerItem(gear[s]); }
  P.bag = [mk('arcolargo', 7), mk('martillo', 4), mk('baston', 5)];
  for (const it of P.bag) G.registerItem(it);
  C.arts = {}; C.caves = {}; C.ways = C.ways || {};
  for (const k of G.CAVE_KEYS) { C.arts[k] = 1; C.caves[k] = 1; }
  for (const k in G.TROPHIES) G.troph[k] = 30;
  for (const p of G.world.acts) if (p.act === 'travel' && p.zone) C.ways[p.id] = 1;
  C.test = n;
  C.boss = { jefe: 1 };
  G.mats = { madera: 3000, piedra: 3000, bayas: 50, carne: 50, hongos: 50, cristal: 900, manjar: 10 };
  G.calcStats();
  P.hp = P.stats.maxHp;
  G.started = true;
};
