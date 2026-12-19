'use strict';
// ============================================================
// SISTEMAS: efectos temporales, recursos y recolección, recetas, casa y huerto,
// bestias (domar, montar, compañero), viaje rápido, portal y desafíos.
// Los números de todo esto están en js/data.js.
// ============================================================

// ---------- efectos temporales ----------
G.hasBuff = function (k) { return (G.P.buffs[k] || 0) > G.time; };
G.addBuff = function (k, t) {
  G.P.buffs[k] = G.time + t;
  G.toast('<b style="color:' + G.BUFFS[k].c + '">' + G.BUFFS[k].name + '</b> · ' + G.BUFFS[k].desc, 3500);
};
G.dmgMult = function () { return (G.hasBuff('furia') ? 1.25 : 1) * (G.hasBuff('bendicion') ? 1.15 : 1); };
G.speedMult = function () {
  let m = G.hasBuff('viento') ? 1.2 : 1;
  const b = G.P.mounted ? G.beasts[G.beastUse.mount] : null;
  if (b) m *= 1 + (G.BEASTS[b.sp].mount + (b.mythic ? 15 : 0)) / 100;
  return m;
};

// ---------- recursos ----------
G.matN = function (k) { return G.mats[k] || 0; };
G.gainMat = function (k, n, x, y) {
  G.mats[k] = G.matN(k) + n;
  if (x !== undefined) G.text(x, y, '+' + n + ' ' + G.MATL[k].name, '#c8f0a8');
};
// cost = { recurso: cantidad }. mult = descuento (por ejemplo 0.75).
G.costOf = function (cost, mult) {
  const out = {};
  for (const k in cost) out[k] = Math.max(1, Math.ceil(cost[k] * (mult || 1)));
  return out;
};
G.canPay = function (cost) { for (const k in cost) if (G.matN(k) < cost[k]) return false; return true; };
G.pay = function (cost) { for (const k in cost) G.mats[k] = G.matN(k) - cost[k]; };

// ---------- recolección ----------
G.regrow = []; G.harv = {};
// Golpea el árbol, la roca o el arbusto que tienes enfrente. Al terminar da el recurso y aquello desaparece un rato.
G.gather = function (n) {
  const P = G.P, w = G.world;
  if (P.gatherT > 0 || P.dead) return;
  P.gatherT = 0.3;
  P.swing = 0.15; P.swingArc = 1.8; P.swingDir = -(P.swingDir || 1); P.swingAim = P.aim;
  const tx = n.i % G.W, ty = (n.i / G.W) | 0, cx = tx * 16 + 8, cy = ty * 16 + 8;
  const H = n.deco ? G.HARVEST_DECO[w.dc[n.i]] : G.HARVEST_OBJ[w.o[n.i]];
  if (!H) return;
  G.burst(cx, cy - 4, H[0] === 'madera' ? '#a87a4c' : H[0] === 'piedra' ? '#9a9aa6' : H[0] === 'cristal' ? '#b070ff' : '#7be07b', 5, 45);
  if (G.sfx) G.sfx('chop');
  const hits = G.harv[n.i] = (G.harv[n.i] || 0) + 1;
  if (hits < H[1]) return;
  delete G.harv[n.i];
  const amt = H[2] + Math.floor(Math.random() * (H[3] - H[2] + 1));
  G.gainMat(H[0], amt, cx, cy - 12);
  G.regrow.push({ i: n.i, o: n.deco ? 0 : w.o[n.i], dc: n.deco ? w.dc[n.i] : 0, t: G.time + G.REGROW });
  if (n.deco) w.dc[n.i] = 0; else w.o[n.i] = 0;
  G.track('gather', amt);
};
function regrowTick() {
  const P = G.P, w = G.world;
  for (let k = G.regrow.length - 1; k >= 0; k--) {
    const r = G.regrow[k];
    if (G.time < r.t) continue;
    const cx = (r.i % G.W) * 16 + 8, cy = ((r.i / G.W) | 0) * 16 + 8;
    if (Math.hypot(cx - P.x, cy - P.y) < 220) continue;
    if (r.o) { if (G.active.some(function (e) { return !e.dead && Math.hypot(e.x - cx, e.y - cy) < 14; })) continue; w.o[r.i] = r.o; }
    else if (!w.o[r.i]) w.dc[r.i] = r.dc;
    G.regrow.splice(k, 1);
  }
}

// ---------- qué hay cerca para la tecla E (además de cofres y gente) ----------
// ¿Ya cayó el jefe de donde estás? (en un calabozo, su guardián en esta visita)
G.bossDown = function () {
  if (G.wi === 2) return !!(G.dun && G.dun.cleared);
  return !!(G.codex.boss && G.codex.boss[G.world.wd.boss]);
};
G.findNearExtra = function () {
  const P = G.P, w = G.world, C = G.codex;
  C.ways = C.ways || {};
  let bd = 30;
  for (const p of w.acts) {
    if (p.req === 'boss' && !G.bossDown()) continue;
    if (p.act === 'altar' && G.time < p.ready) continue;
    if (G.propHidden(p)) continue;
    let d = Math.hypot(p.x - P.x, p.y - 4 - P.y);
    if (p.act === 'huerto') d = 10 + Math.hypot(Math.max(0, Math.abs(P.x - p.x) - 24), Math.max(0, Math.abs(P.y - (p.y - 15)) - 15)); // es ancho: cuenta desde su orilla (y cede ante el baúl, que le queda pegado)
    if (p.act === 'travel' && p.zone && !C.ways[p.id] && d < 38) { // encender una fogata de viajero al pasar
      C.ways[p.id] = 1;
      G.banner('FOGATA ENCENDIDA', 'Ya puedes viajar aquí desde cualquier fogata', 'gold');
      G.burst(p.x, p.y - 10, '#7fd8f0', 24, 80);
      if (G.sfx) G.sfx('level');
      G.save();
    }
    if (p.act === 'cave' && d < 80 + G.campStat('sight', 0) * 10 && !(C.caves && C.caves[p.cave])) { // una cueva de artefacto queda marcada en el mapa al encontrarla
      C.caves = C.caves || {}; C.caves[p.cave] = 1;
      G.banner('CUEVA DESCUBIERTA', G.CAVES[p.cave].name + ' · quedó marcada en tu mapa', 'relic');
      if (G.sfx) G.sfx('level');
      G.save();
    }
    if (d < bd) { bd = d; G.near = { type: 'prop', ref: p, x: p.x, y: p.y - (p.act === 'town' || p.act === 'home' || p.act === 'stable' || p.act === 'portal' || p.act === 'dungeon' || p.act === 'exit' || p.act === 'rift' || p.act === 'deeper' || p.act === 'cave' || p.act === 'invoc' ? 30 : 18), label: p.act === 'huerto' ? (G.plotsReady() ? 'Cosechar' : 'Huerto') : p.act === 'travel' ? 'Viajar' : p.act === 'deeper' ? 'Bajar a la profundidad ' + (G.riftDepth() + 1) : p.label }; }
  }
  if (G.grave && G.grave.wi === G.wi) { // tu tumba
    const d = Math.hypot(G.grave.x - P.x, G.grave.y - 4 - P.y);
    if (d < bd) { bd = d; G.near = { type: 'prop', ref: { act: 'grave' }, x: G.grave.x, y: G.grave.y - 22, label: 'Recoger tus cosas' }; }
  }
  if (G.near) return;
  // una bestia de guarida débil: se puede intentar domar
  bd = 30;
  for (const e of G.active) {
    if (e.dead || !e.den || e.hp >= e.maxHp * G.TAME_HP) continue;
    const d = Math.hypot(e.x - P.x, e.y - P.y);
    if (d < bd) { bd = d; G.near = { type: 'tame', ref: e, x: e.x, y: e.y - 16, label: 'Domar con ' + G.MATL[G.tameFood(e)].name.toLowerCase() }; }
  }
  if (G.near || G.inCamp) return;
  // recursos: lo que tienes justo enfrente, hacia donde apuntas
  const W = G.W, ax = P.x + Math.cos(P.aim) * 13, ay = P.y - 2 + Math.sin(P.aim) * 13;
  const cand = [Math.floor(ay / 16) * W + Math.floor(ax / 16), Math.floor(P.y / 16) * W + Math.floor(P.x / 16)];
  for (const i of cand) {
    if (i < 0 || i >= W * W) continue;
    const ho = G.HARVEST_OBJ[w.o[i]], hd = w.o[i] ? null : G.HARVEST_DECO[w.dc[i]];
    if (!ho && !hd) continue;
    G.near = { type: 'res', i: i, deco: !ho, x: (i % W) * 16 + 8, y: ((i / W) | 0) * 16 - (ho ? 8 : 2), label: (ho || hd)[4] };
    return;
  }
};
G.interactExtra = function (n) {
  if (n.type === 'res') { G.gather(n); return; }
  if (n.type === 'tame') { G.tame(n.ref); return; }
  const p = n.ref;
  if (p.act === 'portal') G.goWorld(G.wi === 0 ? 1 : 0);
  else if (p.act === 'dungeon') G.enterDungeon(p);
  else if (p.act === 'cave') G.enterCave(p);
  else if (p.act === 'invoc') G.ui.showAltar(p);
  else if (p.act === 'exit') G.leaveDungeon();
  else if (p.act === 'huerto') G.useHuerto(p);
  else if (p.act === 'grave') G.takeGrave();
  else if (p.act === 'deeper') G.enterRift(G.riftDepth() + 1);
  else if (p.act === 'altar') {
    p.ready = G.time + 300;
    G.heal(G.P.stats.maxHp);
    G.addBuff('bendicion', 150);
    G.fx.push({ type: 'ring', x: p.x, y: p.y - 8, r: 44, t: 0, dur: 0.6, c: '#ffd84a' });
    G.burst(p.x, p.y - 10, '#ffd84a', 26, 90);
    if (G.sfx) G.sfx('level');
  } else G.ui.show(p.act);
};

// ---------- mejorar un edificio del campamento ----------
G.upgradeBuild = function (k) {
  const n = G.buildNext(k), P = G.P;
  if (!n) return false;
  if (G.camp.lvl < n.need) { G.toast('Eso pide el campamento en nivel ' + n.need + ' (' + G.CAMP[n.need - 1].name + ').', 3000); return false; }
  if (P.gold < n.cost) { G.toast('Te faltan ' + G.fmt(n.cost - P.gold) + ' de oro.', 2500); return false; }
  if (n.mats && !G.canPay(n.mats)) { G.toast('Te faltan recursos: se juntan talando árboles y picando rocas.', 3000); return false; }
  if (n.mats) G.pay(n.mats);
  P.gold -= n.cost;
  G.build[k]++;
  G.calcStats();
  if (G.sfx) G.sfx('level');
  G.banner(n.name.toUpperCase(), G.BUILD[k].name + ' mejorada · ' + G.buildTxt(k, G.build[k]), 'gold');
  G.save();
  return true;
};

// ---------- viaje rápido y portal ----------
// Destinos de este mundo: el centro y las fogatas de viajero que ya encendiste.
G.travelDests = function () {
  const C = G.codex, out = [];
  for (const p of G.world.acts) {
    if (p.act !== 'travel') continue;
    if (p.zone && !(C.ways && C.ways[p.id])) continue;
    out.push({ p: p, name: p.zone ? G.ZONES[p.zone].name : G.ZONES[0].name, home: !p.zone });
  }
  // en el modo de prueba también se puede viajar directo a las cuevas y a los altares
  if (C.test) for (const p of (G.world.caves || []).concat(G.world.altars || [])) out.push({ p: p, name: p.cave ? G.CAVES[p.cave].name : p.label, test: true });
  return out;
};
G.placePlayer = function (x, y) {
  const P = G.P;
  for (const o of [[0, 14], [14, 4], [-14, 4], [0, -14], [0, 26], [26, 0], [-26, 0]]) {
    if (G.boxFree(x + o[0], y + o[1], 4)) { P.x = x + o[0]; P.y = y + o[1]; break; }
  }
  if (G.comp) { G.comp.x = P.x - 12; G.comp.y = P.y + 6; }
  if (G.ally) { G.ally.x = P.x + 12; G.ally.y = P.y + 6; }
  G.inCamp = G.levelAt(P.x, P.y) === 0; G.atHome = G.inCamp && G.wi === 0;
  G.reveal(P.x, P.y, G.sightR());
};
G.travelTo = function (p) {
  G.ui.close();
  G.burst(G.P.x, G.P.y - 6, '#7fd8f0', 20, 80);
  G.placePlayer(p.x, p.y - 8);
  G.burst(G.P.x, G.P.y - 6, '#7fd8f0', 20, 80);
  if (G.sfx) G.sfx('travel');
};
G.goWorld = function (wi) {
  G.ui.close();
  if (wi === 1) G.codex.reverso = 1;
  G.setWorld(wi);
  G.P.x = G.world.spawn.x; G.P.y = G.world.spawn.y; G.P.mounted = false;
  G.placePlayer(G.P.x, G.P.y - 14);
  G.ui.lastZone = -1;
  G.banner(G.WORLDS[wi].name.toUpperCase(), wi ? 'Todo aquí es más fuerte, y el botín también' : 'De vuelta en casa', 'relic');
  if (G.sfx) G.sfx('travel');
  G.save();
};

// ---------- calabozos ----------
G.enterDungeon = function (p) {
  const parent = G.wi, L = Math.max(1, p.lvl);
  G.dun = { parent: parent, x: p.x, y: p.y, lvl: L, cleared: false };
  // el calabozo usa los enemigos y el botín de la zona de afuera
  const si = (p.seed + (G.codex.dungeons || 0)) % G.DUN_PALS.length, th = G.DUN_PALS[si]; // cripta, mina o templo
  G.dun.style = si; // su guardián suelta el sello de ese estilo
  G.dunWd = { name: th.name, seed: p.seed + (G.codex.dungeons || 0) * 7919 + 1, lvl: L, dungeon: true, boss: 'guardian', pal: th,
    zones: G.WORLDS[parent].zones.map(function (Z, i) { return i === 0 ? { name: 'Entrada del calabozo', sub: 'Zona segura' } : Object.assign({}, Z, { name: th.name, sub: 'Peligro nivel ' + L }); }) };
  G.ui.close();
  G.setWorld(2);
  G.P.mounted = false;
  G.placePlayer(G.world.spawn.x, G.world.spawn.y - 14);
  G.ui.lastZone = -1;
  G.banner(th.name.toUpperCase(), 'Peligro nivel ' + L + ' · cuidado con los pinchos', 'relic');
  if (G.sfx) G.sfx('travel');
};
G.leaveDungeon = function () {
  const d = G.dun;
  if (!d) return;
  G.ui.close();
  G.setWorld(d.parent);
  G.dun = null;
  G.placePlayer(d.x, d.y + 24); // sales a unos pasos de la entrada: para volver a entrar hay que acercarse, no basta un toque repetido
  G.ui.lastZone = -1;
  if (G.sfx) G.sfx('travel');
  G.save();
};
// ---------- La Grieta ----------
// Hasta qué profundidad puedes entrar directo: una más que tu récord.
G.riftMax = function () { return (G.codex.rift || 0) + 1; };
// Entra a una profundidad (desde la entrada de El Reverso, o bajando desde la profundidad anterior).
G.enterRift = function (depth, p) {
  const C = G.codex, prev = G.dun && G.dun.rift ? G.dun : null;
  depth = G.clamp(depth | 0, 1, G.riftMax());
  const src = prev || { parent: G.wi, x: p.x, y: p.y };
  G.dun = { parent: src.parent, x: src.x, y: src.y, lvl: 8, cleared: false, rift: depth };
  // cada profundidad trae los enemigos de una zona distinta, alternando los dos mundos
  const idx = depth - 1, Z = G.WORLDS[idx % 2].zones[(Math.floor(idx / 2) % 4) + 1];
  const isBoss = depth % G.RIFT.bossEvery === 0, bossKey = isBoss ? G.WORLDS[(depth / G.RIFT.bossEvery) % 2 ? 0 : 1].boss : 'guardian';
  const pal = isBoss ? G.RIFT_PAL : [G.RIFT_PAL].concat(G.DUN_PALS)[idx % 4];
  const zone = Object.assign({}, Z, { name: 'La Grieta', sub: 'Profundidad ' + depth, mats: G.RIFT.mats });
  C.riftRuns = (C.riftRuns || 0) + 1;
  G.dunWd = { name: 'La Grieta', seed: depth * 7919 + C.riftRuns * 131 + 17, lvl: 8, dungeon: true, boss: bossKey, rift: depth, pal: pal,
    zones: [{ name: 'La Grieta', sub: 'Profundidad ' + depth + ' · entrada' }, zone, zone, zone, zone] };
  G.ui.close();
  G.setWorld(2);
  G.P.mounted = false;
  G.placePlayer(G.world.spawn.x, G.world.spawn.y - 14);
  G.ui.lastZone = -1;
  G.banner('PROFUNDIDAD ' + depth, isBoss ? 'Aquí te espera ' + G.ENEMIES[bossKey].name : 'Enemigos ×' + Math.round(G.riftMult(depth) * 10) / 10 + ' de fuerza', 'uniq');
  if (G.sfx) G.sfx('travel');
};
// Cayó el guardián de esta profundidad: premio, y si es récord se abre la siguiente.
G.riftCleared = function (e) {
  const C = G.codex, P = G.P, d = G.dun.rift, luck = P.stats.luck / 100;
  G.dun.cleared = true;
  const record = d > (C.rift || 0);
  if (record) {
    C.rift = d;
    const gold = G.RIFT.gold * d;
    P.gold += gold;
    G.dropItem(e.x, e.y, G.rollItem({ lvl: 8, luck: luck + 2, minRar: d % G.RIFT.bossEvery === 0 ? 4 : 3 }));
    G.banner('PROFUNDIDAD ' + d + ' SUPERADA', 'Nuevo récord · +' + G.fmt(gold) + ' de oro', 'gold');
  } else G.banner('PROFUNDIDAD ' + d + ' SUPERADA', 'Puedes bajar más o salir', 'gold');
  G.track('dungeon');
};

G.trapOn = function () { return (G.time % G.DUNGEON.trapEvery) < G.DUNGEON.trapOn; };

// ---------- compañeros humanos (se contratan en la taberna) ----------
G.allyLvl = function (k) { return G.allies.owned[k] || 0; };
G.allyUpCost = function (k) { const l = G.allyLvl(k); return Math.round(250 * l * l * G.campStat('allyDisc', 1)); };
G.allyDmg = function (k) {
  const A = G.ALLIES[k], top = G.clamp(G.codex.maxLv || 1, 1, 8);
  return 10 * A.atk * (1 + 0.25 * (G.allyLvl(k) - 1)) * G.LV[top - 1] * (G.tier() ? 4 : 1);
};
G.hireAlly = function (k) {
  const A = G.ALLIES[k], P = G.P;
  if (G.allyLvl(k)) return;
  if (P.gold < A.cost) { G.toast('Te faltan ' + G.fmt(A.cost - P.gold) + ' de oro.', 2000); return; }
  P.gold -= A.cost; G.allies.owned[k] = 1;
  if (!G.allies.use) G.allies.use = k;
  G.banner(A.name.toUpperCase(), 'Se unió a ti', 'gold');
  if (G.sfx) G.sfx('level');
};
G.upAlly = function (k) {
  const P = G.P, l = G.allyLvl(k), cost = G.allyUpCost(k);
  if (!l || l >= G.allyMax()) return;
  if (P.gold < cost) { G.toast('Te faltan ' + G.fmt(cost - P.gold) + ' de oro.', 2000); return; }
  P.gold -= cost; G.allies.owned[k] = l + 1;
  if (G.sfx) G.sfx('craft');
};
G.setAlly = function (k) { G.allies.use = G.allies.use === k ? null : k; };
G.ally = null;
function updateAlly(dt) {
  const P = G.P, k = G.allies.use;
  if (!k || !G.allyLvl(k)) { G.ally = null; return; }
  let c = G.ally;
  if (!c || c.key !== k) c = G.ally = { key: k, x: P.x + 12, y: P.y + 6, cd: 0, healT: 3, face: 1, walkT: 0, moving: false, aim: 0, atkT: 0 };
  if (P.dead) return;
  const A = G.ALLIES[k];
  c.cd -= dt; c.atkT -= dt;
  let t = null, bd = 150;
  for (const e of G.active) {
    if (e.dead || !e.aggro || Math.hypot(e.x - P.x, e.y - P.y) > 190) continue;
    const d = Math.hypot(e.x - c.x, e.y - c.y);
    if (d < bd) { bd = d; t = e; }
  }
  let gx = P.x + P.face * 16, gy = P.y + 10, stop = 12;
  if (t) {
    c.aim = Math.atan2(t.y - c.y, t.x - c.x);
    if (A.kind === 'melee') { gx = t.x; gy = t.y; stop = t.r + 9; }
    else if (bd < 46) { gx = c.x - Math.cos(c.aim) * 40; gy = c.y - Math.sin(c.aim) * 40; stop = 4; }   // se aparta si lo tiene encima
    else if (A.kind === 'healer') { gx = P.x - P.face * 18; gy = P.y + 8; }                                // la curandera se queda contigo
    else if (bd > 100) { gx = t.x; gy = t.y; stop = 90; }
    else { gx = c.x; gy = c.y; }
  }
  const dx = gx - c.x, dy = gy - c.y, d = Math.hypot(dx, dy);
  c.moving = d > stop;
  if (c.moving) { const sp = t ? 95 : (d > 60 ? 150 : 85); G.moveEnt(c, dx / d * sp * dt, dy / d * sp * dt, 3); c.walkT += dt; c.face = dx >= 0 ? 1 : -1; }
  if (t && c.cd <= 0) {
    const dmg = G.allyDmg(k);
    if (A.kind === 'melee') {
      if (bd < t.r + 14) { c.cd = A.cd; c.atkT = 0.2; c.face = Math.cos(c.aim) >= 0 ? 1 : -1; G.hitEnemy(t, dmg, { proc: false, kb: 50, ang: c.aim, c: '#ffe9a0' }); }
    } else if (bd < 170) {
      c.cd = A.cd; c.atkT = 0.15; c.face = Math.cos(c.aim) >= 0 ? 1 : -1;
      G.projs.push({ from: 'p', x: c.x + Math.cos(c.aim) * 8, y: c.y - 3 + Math.sin(c.aim) * 8, vx: Math.cos(c.aim) * 300, vy: Math.sin(c.aim) * 300, life: 0.7, maxLife: 0.7, dmg: dmg,
        o: { proc: false, kb: 30, mat: -1, c: '#ffe9a0' }, r: 3, pierce: 0, hit: new Set(), kind: A.kind === 'healer' ? 'spark' : 'arrow', mat: A.kind === 'healer' ? 3 : -1 });
    }
  }
  if (A.heal) { // la curandera
    c.healT -= dt;
    if (c.healT <= 0 && P.hp < P.stats.maxHp) {
      c.healT = 6;
      const v = P.stats.maxHp * A.heal * (1 + 0.25 * (G.allyLvl(k) - 1));
      G.heal(v); G.text(P.x, P.y - 22, '+' + Math.round(v), '#5aff8a');
      G.fx.push({ type: 'ring', x: P.x, y: P.y - 4, r: 18, t: 0, dur: 0.4, c: '#5aff8a' });
    }
  }
  if (Math.hypot(P.x - c.x, P.y - c.y) > 280) { c.x = P.x + 12; c.y = P.y + 6; }
}

// ---------- bestias: domar, montar y compañero ----------
G.tameFood = function (e) { return e.mythic ? 'manjar' : G.BEASTS[e.def.beast].food; };
G.tame = function (e) {
  const P = G.P, sp = e.def.beast, def = G.BEASTS[sp];
  if (G.time < (e.tameCd || 0)) return;
  if (G.beasts.length >= G.stableMax()) { G.toast('Tu establo está lleno. Libera una bestia o sube de nivel el campamento.', 3000); return; }
  let food = G.tameFood(e), boost = 1;
  if (!e.mythic && G.matN('manjar') > 0 && G.matN(food) <= 0) food = 'manjar';
  if (G.matN(food) <= 0) { G.toast('Necesitas <b>' + G.MATL[food].name.toLowerCase() + '</b> para domar ' + (e.mythic ? 'a una bestia mítica' : 'a este animal') + '.', 3000); return; }
  if (food === 'manjar' && !e.mythic) boost = 2;
  G.mats[food]--;
  e.tameCd = G.time + 1.5;
  if (Math.random() < Math.min(0.9, def.chance * boost)) {
    const b = { sp: sp, mythic: !!e.mythic, mult: e.mult };
    G.beasts.push(b);
    const i = G.beasts.length - 1;
    if (G.beastUse.mount < 0) G.beastUse.mount = i; else if (G.beastUse.comp < 0) G.beastUse.comp = i;
    e.dead = true; e.respawn = G.time + 300; // otra bestia ocupa la guarida a los 5 minutos
    G.burst(e.x, e.y - 6, '#ff7ab0', 26, 80);
    G.banner((b.mythic ? '✦ ' : '') + G.beastName(b).toUpperCase(), 'Ahora es tuyo. Elige en el establo si lo montas o te acompaña', b.mythic ? 'relic' : 'gold');
    if (G.sfx) G.sfx('level');
    G.codex.tamed = (G.codex.tamed || 0) + 1;
    if (G.TROPHIES['d_' + sp]) G.gainTrophy('d_' + sp, 1, e.x, e.y - 26); // domarla también cuenta para su trofeo
    G.track('tame');
    G.save();
  } else {
    G.text(e.x, e.y - 20, 'Se resistió', '#ff9ab8', true);
    e.hp = Math.min(e.maxHp * G.TAME_HP * 0.95, e.hp + e.maxHp * 0.08);
    if (G.sfx) G.sfx('block');
  }
};
G.beastName = function (b) { return G.BEASTS[b.sp].den; };
// La clave del dibujo de una bestia (la misma que usa el enemigo salvaje).
G.beastSprite = function (b) { return G.spr.en[b.sp + (b.mythic ? '_m' : '_d')]; };
G.releaseBeast = function (i) {
  G.beasts.splice(i, 1);
  for (const k of ['mount', 'comp']) { if (G.beastUse[k] === i) G.beastUse[k] = -1; else if (G.beastUse[k] > i) G.beastUse[k]--; }
  if (G.beastUse.mount < 0) G.P.mounted = false;
};
G.setBeastUse = function (kind, i) {
  const other = kind === 'mount' ? 'comp' : 'mount';
  G.beastUse[kind] = G.beastUse[kind] === i ? -1 : i;
  if (G.beastUse[other] === i && G.beastUse[kind] === i) G.beastUse[other] = -1;
  if (G.beastUse.mount < 0) G.P.mounted = false;
};
G.toggleMount = function () {
  const P = G.P;
  if (P.dead) return;
  if (P.mounted) { G.dismount(); return; }
  if (!G.beasts[G.beastUse.mount]) { G.toast('No tienes montura. Doma un animal y elígelo en el establo.', 2500); return; }
  P.mounted = true;
  G.burst(P.x, P.y, '#e8e0c8', 10, 50);
  if (G.sfx) G.sfx('mount');
};
G.dismount = function () { if (G.P.mounted) { G.P.mounted = false; G.burst(G.P.x, G.P.y, '#e8e0c8', 6, 40); } };

G.comp = null;
function updateComp(dt) {
  const P = G.P, b = G.beasts[G.beastUse.comp];
  if (!b) { G.comp = null; return; }
  let c = G.comp;
  if (!c || c.b !== b) c = G.comp = { b: b, x: P.x - 12, y: P.y + 6, cd: 0, face: 1, walkT: 0, moving: false, lunge: 0 };
  if (P.dead) return;
  const def = G.BEASTS[b.sp];
  c.cd -= dt; c.lunge -= dt;
  let t = null, bd = 120;
  for (const e of G.active) { if (e.dead || !e.aggro || e.inv) continue; const d = Math.hypot(e.x - P.x, e.y - P.y); if (d < bd) { bd = d; t = e; } }
  const gx = t ? t.x : P.x - P.face * 14, gy = t ? t.y : P.y + 8, stop = t ? t.r + 8 : 10;
  const dx = gx - c.x, dy = gy - c.y, d = Math.hypot(dx, dy);
  c.moving = d > stop;
  if (c.moving) {
    const sp = t ? 105 : (d > 60 ? 150 : 85);
    G.moveEnt(c, dx / d * sp * dt, dy / d * sp * dt, 3);
    c.walkT += dt; c.face = dx >= 0 ? 1 : -1;
  } else if (t && c.cd <= 0) {
    c.cd = def.cd; c.lunge = 0.12; c.face = dx >= 0 ? 1 : -1;
    G.hitEnemy(t, 9 * def.atk * b.mult * (b.mythic ? 1.6 : 1) * (1 + P.lvl * 0.02), { proc: false, kb: 30, ang: Math.atan2(dy, dx), c: '#a8ffd0' });
  }
  if (Math.hypot(P.x - c.x, P.y - c.y) > 260) { c.x = P.x - 12; c.y = P.y + 6; } // se quedó atrás: te alcanza
}

// ---------- consumibles: se guardan y se usan desde la barra de abajo ----------
G.consN = function (id) { return G.cons[id] | 0; };
G.gainCons = function (id, n) {
  G.cons[id] = G.consN(id) + n;
  if (G.bar.indexOf(id) < 0) { const i = G.bar.indexOf(null); if (i >= 0) G.bar[i] = id; } // lo nuevo va a la primera casilla libre
};
// Pone o quita un consumible de la barra. Si no hay casilla libre, ocupa la última.
G.pinCons = function (id) {
  const j = G.bar.indexOf(id);
  if (j >= 0) { G.bar[j] = null; return; }
  const i = G.bar.indexOf(null);
  G.bar[i >= 0 ? i : G.bar.length - 1] = id;
};
G.useCons = function (id) {
  const P = G.P, C = G.CONS[id];
  if (!C || P.dead || G.consN(id) <= 0 || P.consCd > 0) return false;
  if (C.heal && !C.buff && P.hp >= P.stats.maxHp) return false; // no se desperdicia
  G.cons[id]--; P.consCd = 0.6;
  const col = C.ic[1];
  if (C.buff) { G.addBuff(C.buff, C.t); G.calcStats(); G.buffSig = null; }
  if (C.heal) { const v = P.stats.maxHp * C.heal; G.heal(v); G.text(P.x, P.y - 18, '+' + Math.round(v), '#5aff8a', true); }
  if (C.r) { // se lanza a tu alrededor
    const wd = (P.equip.arma ? G.weaponDmg(P.equip.arma) : 10) * (1 + P.stats.dmg / 100) * G.dmgMult();
    G.fx.push({ type: 'ring', x: P.x, y: P.y - 6, r: C.r, t: 0, dur: 0.45, c: col });
    G.burst(P.x, P.y - 6, col, 34, 150); G.shake = Math.max(G.shake, 0.25);
    for (const e of G.active.slice()) {
      if (e.dead || e.inv || Math.hypot(e.x - P.x, e.y - P.y) > C.r + (e.r || 6)) continue;
      const big = !!(e.def.boss || e.def.arena);
      if (C.freeze) { e.stun = Math.max(e.stun, big ? 1 : C.freeze); e.slow = Math.max(e.slow, C.freeze + 2); G.burst(e.x, e.y - 6, col, 6, 40); }
      if (C.snare) { e.slow = Math.max(e.slow, big ? 2 : C.snare); G.burst(e.x, e.y - 2, col, 6, 30); }
      if (C.blast) { G.hitEnemy(e, wd * C.blast, { proc: false, c: col }); if (!e.dead) G.dot(e, 'burn', wd * 0.3, 3); }
    }
    if (G.sfx) G.sfx(C.blast ? 'crit' : 'rare');
  } else { G.burst(P.x, P.y - 8, col, 14, 50); if (G.sfx) G.sfx('craft'); }
  return true;
};
G.useBar = function (i) { const id = G.bar[i]; if (!id) return; if (G.consN(id) <= 0) { G.toast('Ya no te queda ' + G.CONS[id].name.toLowerCase() + '.', 1600); return; } G.useCons(id); };

// ---------- tu casa: recetas, mejoras, descanso y huerto ----------
G.recipeCost = function (r) { return G.costOf(r.cost, G.homeStat('casa', 'disc', 1)); };
G.craft = function (id) {
  const P = G.P, r = G.RECIPES.find(function (x) { return x.id === id; }), cost = G.recipeCost(r), g = r.give;
  if (!G.canPay(cost)) { G.toast('Te faltan recursos para eso.', 2000); return false; }
  if (g.item && P.bag.length >= G.bagMax()) { G.toast('Mochila llena.', 2000); return false; }
  G.pay(cost);
  if (g.potions) P.potions += g.potions;
  if (g.mat) G.gainMat(g.mat, 1);
  if (g.buff) G.addBuff(g.buff, g.t);
  if (g.cons) { G.gainCons(g.cons, 1); G.codex.cooked = (G.codex.cooked || 0) + 1; }
  if (g.item) G.acquire(G.rollItem({ lvl: G.clamp(G.codex.maxLv || 1, 1, 8), luck: P.stats.luck / 100 + 0.5, cls: g.item, minRar: g.minRar || 0, exact: true, q: 0 }));
  if (G.sfx) G.sfx('craft');
  G.codex.crafted = (G.codex.crafted || 0) + 1;
  return true;
};
// Siguiente nivel de la casa, el huerto o el corral (o null si ya está al máximo).
G.homeNext = function (kind) { return G.HOME[kind][kind === 'casa' ? G.home.casa : (G.home[kind] | 0) + 1] || null; };
G.upgradeHome = function (kind) {
  const nx = G.homeNext(kind);
  if (!nx) return;
  if (!G.canPay(nx.cost)) { G.toast('Te faltan recursos para eso.', 2000); return; }
  G.pay(nx.cost);
  G.home[kind] = (G.home[kind] | 0) + 1;
  G.banner(nx.name.toUpperCase(), kind === 'casa' ? 'Tu casa mejoró' : kind === 'corral' ? 'Tu corral ya da carne' : 'Ya puedes sembrar más', 'gold');
  if (G.sfx) G.sfx('level');
};
G.rest = function () {
  G.heal(G.P.stats.maxHp);
  G.addBuff('descanso', 600);
  if (G.sfx) G.sfx('craft');
};
// Granja: en cada parcela eliges qué sembrar; crece con el tiempo de juego y al cosechar se vuelve a sembrar lo mismo.
G.plotCount = function () { return G.homeStat('huerto', 'plots', 0); };
G.plotReady = function (pl) { return !!pl && !!G.CROPS[pl.c] && pl.t >= G.CROPS[pl.c].secs; };
G.plotsReady = function () { let n = 0; for (let i = 0; i < G.plotCount(); i++) if (G.plotReady(G.home.plots[i])) n++; return n; };
G.plant = function (i, c) {
  if (i >= G.plotCount() || !G.CROPS[c]) return;
  if ((G.CROPS[c].need || 1) > G.home.huerto) { G.toast(G.CROPS[c].name + ' pide el ' + G.HOME.huerto[G.CROPS[c].need].name.toLowerCase() + '.', 2200); return; }
  G.home.plots[i] = { c: c, t: 0 };
  if (G.sfx) G.sfx('chop');
};
G.harvestPlot = function (i) {
  const pl = G.home.plots[i];
  if (!G.plotReady(pl)) return false;
  const C = G.CROPS[pl.c];
  G.gainMat(C.gives || pl.c, C.n);
  G.codex.harv = (G.codex.harv || 0) + 1;
  G.home.plots[i] = { c: pl.c, t: 0 };
  return true;
};
G.harvestAll = function () {
  let n = 0;
  for (let i = 0; i < G.plotCount(); i++) if (G.harvestPlot(i)) n++;
  const s = G.home.stock; // lo que haya dado el corral (y lo que quedara de una versión anterior)
  for (const k in s) if (s[k] > 0 && G.MATL[k]) { G.gainMat(k, s[k]); s[k] = 0; n++; }
  if (n && G.sfx) G.sfx('pickup');
  return n;
};
// El huerto del campamento: cosecha lo que esté listo; si no hay nada listo, abre tu casa para sembrar.
G.useHuerto = function (p) {
  let n = 0;
  for (let i = 0; i < G.plotCount(); i++) {
    const pl = G.home.plots[i];
    if (!G.plotReady(pl)) continue;
    const C = G.CROPS[pl.c];
    G.text(p.x, p.y - 26 - n * 9, '+' + C.n + ' ' + G.MATL[C.gives || pl.c].name, '#c8f0a8');
    G.harvestPlot(i); n++;
  }
  if (!n) { G.ui.show('home'); return; }
  G.burst(p.x, p.y - 12, '#c8f0a8', 14, 60);
  if (G.sfx) G.sfx('pickup');
  G.save();
};
function farmTick(dt) {
  const H = G.home;
  for (let i = 0; i < G.plotCount(); i++) { const pl = H.plots[i]; if (pl && G.CROPS[pl.c]) pl.t = Math.min(G.CROPS[pl.c].secs, pl.t + dt); }
  if ((H.corral | 0) > 0) {
    H.acc = (H.acc || 0) + dt;
    if (H.acc >= 120) { H.acc -= 120; const def = G.HOME.corral[H.corral]; H.stock.carne = Math.min(def.cap, (H.stock.carne || 0) + def.rate); }
  }
}

// ---------- desafíos del tablero ----------
G.chText = function (c) {
  switch (c.kind) {
    case 'kill': return 'Derrota ' + c.n + ' ' + G.ENEMIES[c.k].pl;
    case 'zone': return 'Derrota ' + c.n + ' enemigos en ' + G.WORLDS[0].zones[c.z].name;
    case 'elite': return 'Derrota ' + c.n + ' élites';
    case 'chest': return 'Abre ' + c.n + ' cofres';
    case 'rare': return 'Encuentra ' + c.n + (c.n > 1 ? ' objetos de rareza ' : ' objeto de rareza ') + G.RARS[c.rar].name + ' o mejor';
    case 'fuse': return 'Fusiona ' + c.n + ' veces con la herrera';
    case 'tame': return 'Doma ' + c.n + (c.n > 1 ? ' bestias de guarida' : ' bestia de guarida');
    case 'gather': return 'Recolecta ' + c.n + ' recursos';
    case 'ruin': return 'Abre el cofre de ' + c.n + (c.n > 1 ? ' ruinas' : ' ruina');
    case 'dungeon': return 'Supera ' + c.n + (c.n > 1 ? ' calabozos' : ' calabozo');
  }
  return '';
};
// slot 0 = fácil, 1 = medio, 2 = difícil
G.genChallenge = function (slot) {
  const C = G.codex, top = G.clamp(C.maxLv || 1, 1, 8), zmax = Math.ceil(top / 2), Z = G.WORLDS[0].zones;
  const kinds = [['kill', 'zone', 'chest', 'gather'], ['kill', 'zone', 'rare', 'chest', 'fuse', 'gather', 'elite'], ['dungeon', 'ruin', 'rare', 'tame', 'zone', 'elite']][slot];
  let c = null;
  for (let tries = 0; tries < 8; tries++) {
    const kind = G.pick(kinds), zi = 1 + Math.floor(Math.random() * zmax);
    c = { kind: kind, slot: slot, prog: 0, lvl: top };
    switch (kind) {
      case 'kill': c.k = G.pick(Z[zi].spawn)[0]; c.n = slot ? 15 : 8; c.z = zi; break;
      case 'zone': c.z = zi; c.n = [15, 30, 50][slot]; break;
      case 'elite': c.n = slot === 2 ? 5 : 2; break;
      case 'dungeon': c.n = 1; break;
      case 'chest': c.n = slot ? 6 : 3; break;
      case 'rare': c.rar = slot === 2 ? 3 : 2; c.n = slot === 2 ? 1 : 3; break;
      case 'fuse': c.n = 2; break;
      case 'tame': c.n = 1; break;
      case 'gather': c.n = slot ? 25 : 12; break;
      case 'ruin': c.n = 1; break;
    }
    const dup = (C.ch || []).some(function (o) { return o && o.slot !== slot && o.kind === c.kind && o.k === c.k && o.z === c.z; });
    if (!dup) break;
  }
  const L = G.LV[top - 1];
  c.gold = Math.round([25, 55, 120][slot] * L); c.xp = Math.round([30, 70, 160][slot] * L); c.rarMin = slot + 1;
  if (slot === 0) c.pot = 1;
  return c;
};
G.ensureChallenges = function () {
  const C = G.codex;
  if (!Array.isArray(C.ch)) C.ch = [];
  for (let i = 0; i < 3; i++) if (!C.ch[i] || !C.ch[i].kind) C.ch[i] = G.genChallenge(i);
};
// Avisa a los desafíos de algo que pasó. type: kill | chest | item | fuse | tame | gather
G.track = function (type, data) {
  const C = G.codex;
  if (!C || !C.ch) return;
  for (const c of C.ch) {
    if (!c || c.prog >= c.n) continue;
    let add = 0;
    if (type === 'kill') {
      if (c.kind === 'kill' && data.key === c.k) add = 1;
      else if (c.kind === 'zone' && G.tier() === 0 && Math.ceil(data.lvl / 2) === c.z) add = 1;
      else if (c.kind === 'elite' && data.elite) add = 1;
    } else if (type === 'chest') {
      if (c.kind === 'chest' || (c.kind === 'ruin' && data.ruin)) add = 1;
    } else if (type === 'item') { if (c.kind === 'rare' && data.rar >= c.rar) add = 1; }
    else if (type === c.kind) add = type === 'gather' ? data : 1;
    if (!add) continue;
    c.prog = Math.min(c.n, c.prog + add);
    if (c.prog >= c.n) {
      G.toast('<b style="color:#ffd84a">Desafío cumplido:</b> ' + G.chText(c) + '. Cobra el premio en el tablero.', 5000);
      if (G.sfx) G.sfx('level');
    }
  }
};
G.claimChallenge = function (i) {
  const P = G.P, C = G.codex, c = C.ch[i];
  if (!c || c.prog < c.n) return;
  P.gold += c.gold;
  if (c.pot) P.potions += c.pot;
  const give = function (minRar) {
    const it = G.rollItem({ lvl: c.lvl, luck: P.stats.luck / 100 + 0.5, minRar: minRar, exact: true });
    if (P.bag.length < G.bagMax()) G.acquire(it); else G.dropItem(P.x, P.y, it);
  };
  give(c.rarMin);
  C.chDone = (C.chDone || 0) + 1;
  if (C.chDone % 5 === 0) { give(3); G.banner('PREMIO DEL TABLERO', 'Por ' + C.chDone + ' desafíos cumplidos: un objeto Épico', 'gold'); }
  G.gainXp(c.xp);
  C.ch[i] = G.genChallenge(c.slot);
  if (G.sfx) G.sfx('chest');
  G.save();
};
G.rerollCost = function () { return Math.round(15 * G.LV[G.clamp(G.codex.maxLv || 1, 1, 8) - 1]); };
G.rerollChallenge = function (i) {
  const P = G.P, cost = G.rerollCost();
  if (P.gold < cost) { G.toast('Te faltan ' + G.fmt(cost - P.gold) + ' de oro.', 2000); return; }
  P.gold -= cost;
  const slot = G.codex.ch[i].slot, old = G.chText(G.codex.ch[i]);
  G.codex.ch[i] = null;
  for (let t = 0; t < 10; t++) { G.codex.ch[i] = G.genChallenge(slot); if (G.chText(G.codex.ch[i]) !== old) break; } // que no salga el mismo
};

// ---------- premios por primera vez ----------
G.onKill = function (e) {
  const C = G.codex, P = G.P, d = e.def;
  G.track('kill', e);
  G.dropTrophies(e);
  C.firsts = C.firsts || {};
  const luck = P.stats.luck / 100;
  if (!C.firsts['k_' + e.key]) { // primer enemigo de este tipo: experiencia y oro extra
    C.firsts['k_' + e.key] = 1;
    const xp = Math.round(d.xp * e.mult * 3), gold = Math.round(6 * e.mult);
    P.gold += gold; G.gainXp(xp);
    G.toast('<b style="color:#ffd84a">Primera vez:</b> ' + d.name + ' · +' + xp + ' de experiencia y +' + gold + ' de oro', 4000);
  }
  if (e.elite && !C.firsts.elite) { C.firsts.elite = 1; G.dropItem(e.x, e.y, G.rollItem({ lvl: e.lvl, luck: luck + 1, minRar: 3 })); G.toast('<b style="color:#ffd84a">Tu primer élite:</b> soltó un objeto Épico.', 4000); }
  if (d.boss && !G.riftDepth() && !C.firsts['b_' + e.key]) { C.firsts['b_' + e.key] = 1; G.dropItem(e.x, e.y, G.rollItem({ lvl: e.lvl, luck: luck + 2, minRar: 4 })); G.toast('<b style="color:#ffa530">Primera victoria:</b> un objeto Legendario.', 5000); }
  if (d.boss && !d.mini && G.wi === 0) G.toast('Se abrió un <b style="color:#c070ff">portal</b> en la arena del jefe.', 6000);
  if (G.dun && G.dun.rift) { if (e.key === G.dunWd.boss && !G.dun.cleared) G.riftCleared(e); }
  else if (d.cust && G.dun && G.dun.cave) { if (!G.dun.cleared) G.caveCleared(e); } // cayó el custodio de una cueva
  else if (d.arena) { /* el premio de un jefe invocado lo da G.bossWon */ }
  else if (d.mini && G.dun) { // cayó el guardián: se abre la salida junto al tesoro
    G.dun.cleared = true;
    C.dungeons = (C.dungeons || 0) + 1;
    G.banner('CALABOZO SUPERADO', 'Se abrió una salida junto al tesoro', 'gold');
    G.track('dungeon');
  }
};

// ---------- la guía ----------
G.guideNear = function (list, test) { // lo más cercano a ti que cumpla
  const P = G.P;
  let best = null, bd = 1e12;
  for (const q of (list || [])) { if (!test(q)) continue; const d = (q.x - P.x) * (q.x - P.x) + (q.y - P.y) * (q.y - P.y); if (d < bd) { bd = d; best = q; } }
  return best;
};
G.guideStep = function () { const g = G.codex.guide; return g && !g.end && G.opts.guide !== false ? G.GUIDE[g.i] : null; };
G.guideTarget = function () { const s = G.guideStep(); return s && s.to && G.wi !== 2 ? s.to() : null; }; // dentro de un calabozo no señala nada
G.guideHow = function (s) { return Array.isArray(s.how) ? s.how[G.touch && G.touch.using ? 1 : 0] : s.how; };
G.rewTxt = function (r) {
  const out = [];
  if (r.gold) out.push(r.gold + ' de oro');
  if (r.potions) out.push(r.potions + (r.potions > 1 ? ' pociones' : ' poción'));
  for (const k in (r.mats || {})) out.push(r.mats[k] + ' de ' + G.MATL[k].name.toLowerCase());
  for (const k in (r.cons || {})) out.push(r.cons[k] + ' × ' + G.CONS[k].name.toLowerCase());
  return out.join(' · ');
};
function guideGive(r) {
  if (r.gold) G.P.gold += r.gold;
  if (r.potions) G.P.potions += r.potions;
  for (const k in (r.mats || {})) G.gainMat(k, r.mats[k]);
  for (const k in (r.cons || {})) G.gainCons(k, r.cons[k]);
}
let guideT = 0;
function guideTick(dt) {
  guideT -= dt;
  if (guideT > 0) return;
  guideT = 0.5;
  const C = G.codex, N = G.GUIDE.length;
  if (!C.guide) { // partida que empieza, o que viene de antes de que hubiera guía: lo que ya está hecho al principio se salta
    C.guide = { i: 0 };
    while (C.guide.i < N && G.GUIDE[C.guide.i].done()) C.guide.i++;
    if (C.guide.i >= N) C.guide.end = 1;
    else if (C.guide.i > 0 && G.opts.guide !== false) G.toast('<b style="color:#5aff8a">Guía:</b> ya llevas ' + C.guide.i + ' de ' + N + ' pasos. Sigue: <b>' + G.GUIDE[C.guide.i].t + '</b>', 7000);
    return;
  }
  const g = C.guide;
  if (g.end || G.P.dead || !G.GUIDE[g.i].done()) return;
  const first = G.GUIDE[g.i];
  let extra = -1;
  while (g.i < N && G.GUIDE[g.i].done()) { guideGive(G.GUIDE[g.i].rew); g.i++; extra++; } // si lo que sigue ya lo tenías hecho, también se cobra
  if (g.i >= N) g.end = 1;
  if (G.opts.guide !== false) {
    G.banner(g.end ? 'GUÍA COMPLETA' : 'PASO CUMPLIDO', first.t + ' · ' + G.rewTxt(first.rew), 'gold');
    if (extra > 0) G.toast('<b style="color:#5aff8a">Guía:</b> ' + extra + (extra > 1 ? ' pasos más que ya tenías hechos' : ' paso más que ya tenías hecho') + ', con su premio.', 5000);
    if (G.sfx) G.sfx('level');
  }
  G.save();
}

// ---------- lo que corre en cada paso ----------
let slowT = 0;
G.updateSystems = function (dt) {
  const P = G.P, C = G.codex;
  updateComp(dt);
  updateAlly(dt);
  farmTick(dt);
  if (P.consCd > 0) P.consCd -= dt;
  guideTick(dt);
  const inRed = !!G.inRed(P.x, P.y); // aviso al entrar y al salir de una zona roja
  if (inRed !== !!G.redNow) {
    G.redNow = inRed;
    if (inRed) { G.banner('ZONA ROJA', 'Si caes aquí, lo que llevas se queda en una tumba', 'relic'); if (G.sfx) G.sfx('rare'); }
    else if (!P.dead) G.toast('Saliste de la zona roja.', 2500);
  }
  let sig = ''; // al empezar o acabarse un efecto que cambia estadísticas, se recalculan
  for (const k in G.BUFFS) if (G.BUFFS[k].st && G.hasBuff(k)) sig += k;
  if (sig !== G.buffSig) { G.buffSig = sig; G.calcStats(); }
  if (G.wi === 2 && G.dun && !P.dead) { // trampas de pinchos
    const i = Math.floor(P.y / 16) * G.W + Math.floor(P.x / 16);
    if (G.world.dc[i] === 19 && G.trapOn()) { const m = G.enemyMult(G.dun.lvl); G.hurtPlayer(G.DUNGEON.trapDmg * m, { mult: m, dead: true }); }
  }
  if (G.input.keys.e && G.near && G.near.type === 'res' && P.gatherT <= 0 && !G.ui.open) G.gather(G.near);
  // zonas descubiertas
  const lv = G.levelAt(P.x, P.y), z = Math.ceil(lv / 2);
  if (lv > 0 && G.wi !== 2) {
    if (G.wi === 0 && lv > (C.maxLv || 0)) C.maxLv = lv;
    C.firsts = C.firsts || {};
    const key = 'z' + G.wi + '_' + z;
    if (!C.firsts[key]) {
      C.firsts[key] = 1;
      const xp = Math.round(40 * G.enemyMult(z * 2 - 1));
      G.gainXp(xp);
      G.toast('<b style="color:#ffd84a">Zona descubierta:</b> ' + G.ZONES[z].name + ' · +' + xp + ' de experiencia', 4500);
    }
  }
  slowT -= dt;
  if (slowT <= 0) { slowT = 2; regrowTick(); }
};
