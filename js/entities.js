'use strict';
// ============================================================
// ENTIDADES: jugador, enemigos (y cómo piensan), proyectiles y botín.
// ============================================================
G.hazards = []; // charcos que dañan al jugador mientras duran
G.enemies = []; G.active = []; G.projs = []; G.fx = []; G.texts = []; G.parts = []; G.loot = []; G.chests = []; G.npcs = [];
G.time = 0; G.shake = 0; G.inCamp = true; G.near = null;

// ---------- utilidades ----------
G.text = function (x, y, txt, c, big, crit) { G.texts.push({ x: x + (Math.random() - 0.5) * 6, y: y, txt: String(txt), c: c, t: 0, big: !!big, crit: !!crit }); };
G.burst = function (x, y, c, n, sp) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283, s = (sp || 50) * (0.3 + Math.random());
    G.parts.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, dur: 0.3 + Math.random() * 0.3, c: c });
  }
};
G.heal = function (v) { const P = G.P; if (P.dead) return; P.hp = Math.min(P.stats.maxHp, P.hp + v); };

// ---------- jugador ----------
G.newPlayer = function () {
  return { x: 0, y: 0, hp: 100, lvl: 1, xp: 0, gold: 0, potions: 3, equip: {}, bag: [], atkT: 0, dashT: 0, dashCd: 0, dashDx: 0, dashDy: 0, inv: 0, hurtT: 0, face: 1, aim: 0, walkT: 0, moving: false, potCd: 0, swing: 0, swingArc: 2, swingDir: 1, kick: 0, dead: false, stats: {}, buffs: {}, mounted: false, gatherT: 0 };
};
G.xpNeed = function (lvl) { return Math.round(50 * Math.pow(1.27, lvl - 1)); };

// Efecto pasivo de un material en una pieza que no es arma.
function matPassive(s, mat, L) {
  switch (mat) {
    case 1: s.maxHp += 10 * L; break;
    case 2: s.regen += 0.4 * Math.sqrt(L); break;
    case 3: s.thPoison += 3 * L; break;
    case 4: s.luck += 8; break;
    case 5: s.mov += 4; break;
    case 6: s.thSlow += 1; break;
    case 7: s.thBurn += 4 * L; break;
  }
}
// Suma todo lo que da el equipo, las reliquias, la resonancia y el nivel.
G.calcStats = function () {
  const P = G.P;
  const cnt = [0, 0, 0, 0, 0, 0, 0, 0]; // piezas puestas de cada material, para la resonancia
  const sets = {};                      // piezas puestas de cada armadura de jefe
  const s = { maxHp: 100 + 12 * (P.lvl - 1), arm: 0, mov: 0, dmg: 3 * (P.lvl - 1), spd: 0, crit: 5, luck: 0, leech: 0, regen: 0.5, power: 0, block: 0, thPoison: 0, thBurn: 0, thSlow: 0 };
  for (const slot of G.SLOTS) {
    const it = P.equip[slot];
    if (!it) continue;
    const b = G.BASES[it.base], L = G.LV[it.lvl - 1], R = G.itemMult(it), m2 = G.mat2(it), U = it.u ? G.UNIQUES[it.u] : null;
    cnt[it.mat]++;
    if (m2 >= 0) cnt[m2]++;
    if (U && U.wild) for (let m = 0; m < 8; m++) if (m !== it.mat && m !== m2) cnt[m]++;
    if (U && U.bonus) for (const k in U.bonus) s[k] += U.bonus[k];
    if (U && U.set) sets[U.set] = (sets[U.set] || 0) + 1;
    if (b.slot !== 'arma') {
      matPassive(s, it.mat, L);
      if (m2 >= 0) matPassive(s, m2, L);
      s.arm += G.itemArmor(it);
      s.maxHp += (b.hp || 0) * L * R;
      s.mov += b.mov || 0;
      s.dmg += (b.dmgPct || 0) * R;
      s.luck += (b.luck || 0) * R;
      s.block += (b.block || 0) * R;
      s.spd += (b.spdPct || 0) * R;
      s.crit += (b.critPct || 0) * R;
      s.regen += (b.regen || 0) * R;
      s.power += (b.powerPct || 0) * R;
      s.leech += (b.leechPct || 0) * R;
    }
    for (const a of it.aff) s[G.AFFIXES[a.k].stat] += G.affixVal(a, it);
  }
  for (const k of G.codex.relics) { const r = G.RELICS[k]; if (r) s[r.stat] += r.v; }
  // resonancia: varias piezas del mismo material
  let armPct = G.campStat('armPct', 0), hpPct = 0; // la muralla del campamento da armadura
  s.reson = [];
  for (let m = 0; m < 8; m++) {
    const n = cnt[m], tier = n >= G.RESON.need[1] ? 2 : n >= G.RESON.need[0] ? 1 : 0;
    if (n) s.reson.push({ mat: m, n: n, tier: tier });
    if (!tier) continue;
    const bn = G.RESON.mats[m][tier - 1];
    for (const k in bn) { if (k === 'armPct') armPct += bn[k]; else if (k === 'hpPct') hpPct += bn[k]; else s[k] += bn[k]; }
  }
  // armadura de jefe: cada escalón que alcanzas se suma a los anteriores
  s.sets = [];
  for (const sid in sets) {
    const n = sets[sid];
    s.sets.push({ id: sid, n: n });
    for (const t of G.SETS[sid].tiers) if (n >= t[0]) for (const k in t[1]) { if (k === 'armPct') armPct += t[1][k]; else if (k === 'hpPct') hpPct += t[1][k]; else s[k] += t[1][k]; }
  }
  // tónicos y comidas que cambian estadísticas mientras duran
  if (P.buffs) for (const k in G.BUFFS) { const st = G.BUFFS[k].st; if (st && (P.buffs[k] || 0) > G.time) for (const q in st) { if (q === 'armPct') armPct += st[q]; else if (q === 'hpPct') hpPct += st[q]; else s[q] += st[q]; } }
  s.arm *= 1 + armPct / 100; s.maxHp *= 1 + hpPct / 100;
  s.maxHp = Math.round(s.maxHp);
  s.block = Math.min(60, s.block);
  P.stats = s;
  if (P.hp > s.maxHp) P.hp = s.maxHp;
};

G.gainXp = function (x) {
  const P = G.P;
  if (G.hasBuff && G.hasBuff('descanso')) x = Math.round(x * 1.2);
  P.xp += x;
  while (P.xp >= G.xpNeed(P.lvl)) {
    P.xp -= G.xpNeed(P.lvl); P.lvl++;
    G.calcStats(); P.hp = P.stats.maxHp;
    G.banner('NIVEL ' + P.lvl, 'Más vida y más daño', 'gold');
    G.burst(P.x, P.y - 6, '#ffd84a', 24, 90);
    G.fx.push({ type: 'ring', x: P.x, y: P.y - 4, r: 34, t: 0, dur: 0.5, c: '#ffd84a' });
  }
};

G.usePotion = function () {
  const P = G.P;
  if (P.dead || P.potions <= 0 || P.potCd > 0 || P.hp >= P.stats.maxHp) return;
  P.potions--; P.potCd = 1;
  const v = P.stats.maxHp * 0.4;
  G.heal(v); G.text(P.x, P.y - 18, '+' + Math.round(v), '#5aff8a', true); G.burst(P.x, P.y - 6, '#5aff8a', 12, 40);
};

G.updatePlayer = function (dt) {
  const P = G.P, I = G.input, S = P.stats;
  if (P.dead) return;
  P.atkT -= dt; P.dashCd -= dt; P.inv -= dt; P.potCd -= dt; P.swing -= dt; P.hurtT -= dt; P.kick -= dt;
  const K = I.keys;
  let dx = ((K.d || K.arrowright) ? 1 : 0) - ((K.a || K.arrowleft) ? 1 : 0);
  let dy = ((K.s || K.arrowdown) ? 1 : 0) - ((K.w || K.arrowup) ? 1 : 0);
  if (I.ax || I.ay) { dx = I.ax; dy = I.ay; } // palanca táctil
  if (G.touch.using) P.aim = G.touch.aimAngle(dx, dy); // en celular: la palanca derecha, o hacia donde caminas
  else P.aim = Math.atan2(G.cam.y + I.my / G.zoom - (P.y - 3), G.cam.x + I.mx / G.zoom - P.x);
  P.face = Math.cos(P.aim) >= 0 ? 1 : -1;
  const len = Math.hypot(dx, dy);
  if (len) { dx /= len; dy /= len; }
  P.moving = len > 0;
  if (P.dashT > 0) {
    P.dashT -= dt;
    G.moveEnt(P, P.dashDx * 420 * dt, P.dashDy * 420 * dt, 4);
    if (Math.random() < 0.6) G.parts.push({ x: P.x, y: P.y, vx: 0, vy: 0, t: 0, dur: 0.25, c: '#ffffff' });
  } else {
    if (I.dash && P.dashCd <= 0) {
      if (len) { P.dashDx = dx; P.dashDy = dy; } else { P.dashDx = Math.cos(P.aim); P.dashDy = Math.sin(P.aim); }
      P.dashT = 0.16; P.dashCd = 1.1; P.inv = Math.max(P.inv, 0.24);
    }
    const sp = 78 * (1 + S.mov / 100) * G.speedMult();
    G.moveEnt(P, dx * sp * dt, dy * sp * dt, 4);
    if (len) P.walkT += dt;
  }
  I.dash = false;
  G.inCamp = G.levelAt(P.x, P.y) === 0;
  G.atHome = G.inCamp && G.wi === 0;
  G.heal((S.regen + (G.inCamp ? S.maxHp * 0.1 : 0) + (G.hasBuff('bendicion') ? S.maxHp * 0.02 : 0) + (G.hasBuff('savia') ? S.maxHp * 0.025 : 0)) * dt);
  P.gatherT -= dt;
  if (I.mouseDown && P.mounted) G.dismount();
  if (I.mouseDown && P.atkT <= 0) G.playerAttack();
};

G.playerAttack = function () {
  const P = G.P, S = P.stats, it = P.equip.arma, b = G.baseOf(it), mat = it ? it.mat : -1, mat2 = G.mat2(it);
  let cd = b.cd / (1 + S.spd / 100);
  if (mat === 7 || mat2 === 7) cd /= 1.25;
  P.atkT = cd;
  const dmg = G.weaponDmg(it) * (1 + S.dmg / 100) * G.dmgMult();
  const power = it ? G.itemPower(it) * (1 + S.power / 100) : 1;
  if (G.sfx) G.sfx(b.kind === 'melee' ? 'swing' : 'shoot');
  const o = { base: b, mat: mat, mat2: mat2, power: power, canCrit: true, proc: true, kb: b.kb || 40, stun: b.stun || 0 };
  const col = mat > 0 ? G.MATS[mat].c[1] : '#ffffff';
  if (b.kind === 'melee') {
    P.swing = 0.15; P.swingArc = b.arc; P.swingDir = -(P.swingDir || 1); P.swingAim = P.aim;
    G.fx.push({ type: 'slash', x: P.x, y: P.y - 1, ang: P.aim, arc: b.arc, range: b.range, dir: P.swingDir, t: 0, dur: 0.2, c: col });
    for (const e of G.active) {
      if (e.dead) continue;
      const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy);
      if (d > b.range + e.r) continue;
      if (b.arc < 6 && d > 10) {
        let da = Math.atan2(dy, dx) - P.aim;
        da = Math.atan2(Math.sin(da), Math.cos(da));
        if (Math.abs(da) > b.arc / 2 + 0.15) continue;
      }
      for (let h = 0; h < (b.hits || 1); h++) G.hitEnemy(e, dmg, Object.assign({ ang: Math.atan2(dy, dx) }, o));
    }
  } else {
    const n = b.n || 1, life = b.prange / b.pspd;
    P.kick = 0.1;
    for (let i = 0; i < n; i++) {
      const a = P.aim + (n > 1 ? (i / (n - 1) - 0.5) * b.spread : 0) + (Math.random() - 0.5) * 0.04;
      G.projs.push({ from: 'p', x: P.x + Math.cos(a) * 8, y: P.y - 3 + Math.sin(a) * 8, vx: Math.cos(a) * b.pspd, vy: Math.sin(a) * b.pspd, life: life, maxLife: life, dmg: dmg, o: o, r: b.pr || 3, pierce: b.pierce || 0, hit: new Set(), kind: b.pk, mat: mat, homing: !!b.homing, boom: !!b.boom, explode: b.explode || 0, bounce: b.bounce || 0, ret: false, spin: 0 });
    }
  }
};

// Recibir daño. Devuelve false si el golpe no entró (esquiva / invulnerable).
G.hurtPlayer = function (dmg, src) {
  const P = G.P, S = P.stats;
  if (P.dead || P.inv > 0) return false;
  if (S.block > 0 && Math.random() * 100 < S.block) { // el escudo detiene el golpe por completo
    P.inv = 0.3; G.text(P.x, P.y - 18, 'Bloqueo', '#cfd8e8', true); G.burst(P.x, P.y - 6, '#cfd8e8', 6, 50);
    if (G.sfx) G.sfx('block');
    return true;
  }
  const L = src && src.mult ? src.mult : 1;
  dmg = Math.max(1, Math.round(dmg * (1 - S.arm / (S.arm + 40 * L)) * (G.hasBuff('roble') ? 0.75 : 1)));
  P.hp -= dmg; P.inv = 0.3; P.hurtT = 0.25; G.shake = Math.max(G.shake, 0.2);
  if (P.mounted) G.dismount();
  if (G.sfx) G.sfx('hurt');
  G.text(P.x, P.y - 18, '-' + dmg, '#ff5a5a', true);
  if (src && !src.dead) { // efectos de la armadura sobre quien te pega
    if (S.thPoison) G.dot(src, 'poison', S.thPoison, 3);
    if (G.hasBuff('espinas') && src.maxHp && !src.inv) G.hitEnemy(src, (P.equip.arma ? G.weaponDmg(P.equip.arma) : 10) * (1 + S.dmg / 100) * 0.6, { proc: false, c: '#6ac05a' });
    if (S.thBurn) G.dot(src, 'burn', S.thBurn, 2.5);
    if (S.thSlow) src.slow = 1.5;
  }
  if (P.hp <= 0) G.playerDie();
  return true;
};
G.playerDie = function () {
  const P = G.P;
  if (G.hasBuff('fenix')) { // el elixir lunar: te levantas una vez
    P.buffs.fenix = 0; P.hp = Math.round(P.stats.maxHp * 0.5); P.inv = 2;
    G.banner('SEGUNDA VIDA', 'El elixir lunar te levanta', 'relic');
    G.fx.push({ type: 'ring', x: P.x, y: P.y - 6, r: 60, t: 0, dur: 0.6, c: '#c8b0ff' });
    G.burst(P.x, P.y - 8, '#c8b0ff', 30, 90);
    if (G.sfx) G.sfx('level');
    return;
  }
  P.dead = true; P.hp = 0;
  const lost = Math.floor(P.gold * 0.1);
  P.gold -= lost; G.codex.deaths++;
  G.burst(P.x, P.y - 6, '#ff5a5a', 30, 80);
  const lostGrave = !!G.grave;   // morir antes de recoger tu tumba: lo que guardaba se pierde para siempre
  if (lostGrave) G.grave = null;
  const left = G.wi !== 2 && G.inRed(P.x, P.y) ? G.makeGrave() : 0;
  G.ui.showDeath(lost, left, lostGrave);
  G.save();
};
G.respawn = function () {
  const P = G.P;
  if (G.dun && G.dun.arena) { // caer en la arena de un jefe te regresa a su altar; los trofeos de la invocación ya se gastaron
    P.dead = false; P.hp = P.stats.maxHp; P.inv = 2;
    G.ui.hideDeath();
    G.leaveDungeon();
    G.toast('El jefe sigue ahí. Para volver a intentarlo hay que invocarlo otra vez.', 6000);
    return;
  }
  P.x = G.world.spawn.x; P.y = G.world.spawn.y; P.dead = false; P.hp = P.stats.maxHp; P.inv = 2;
  G.projs.length = 0;
  if (G.comp) { G.comp.x = P.x + 10; G.comp.y = P.y + 6; }
  if (G.ally) { G.ally.x = P.x - 10; G.ally.y = P.y + 6; }
  G.ui.hideDeath();
};

// ---------- enemigos ----------
G.mkEnemy = function (key, x, y, lvl, elite) {
  const d = G.ENEMIES[key], L = G.enemyMult(lvl);
  const e = { key: key, def: d, lvl: lvl, mult: L, elite: !!elite, hx: x, hy: y, x: x, y: y, baseHp: d.hp * L * (elite ? 4 : 1), maxHp: 1, dmg: d.dmg * L * (elite ? 1.4 : 1), r: (d.r || 6) * (elite ? 1.2 : 1) };
  G.resetEnemy(e);
  return e;
};
G.resetEnemy = function (e) {
  // una bestia salvaje puede aparecer en su forma mítica: más dura, y solo acepta manjar
  e.mythic = !!e.den && Math.random() < 1 / G.MYTHIC_ODDS;
  e.maxHp = e.baseHp * (e.den ? G.DEN_HP : 1) * (e.mythic ? 3 : 1);
  e.combo = false; e.dash2 = false; e.shots = 0; e.haste = 0; e.cryT = 3 + Math.random() * 4;
  e.kids = 0; e.casting = false; e.sumT = 2 + Math.random() * 2; e.noLoot = false;
  e.x = e.hx; e.y = e.hy; e.hp = e.maxHp; e.dead = false; e.aggro = false; e.returning = false; e.retT = 0;
  e.cd = Math.random(); e.wind = 0; e.stun = 0; e.stunImm = 0; e.slow = 0; e.frozen = false; e.poison = null; e.burn = null;
  e.kx = 0; e.ky = 0; e.flash = 0; e.wt = Math.random() * 2; e.tx = e.hx; e.ty = e.hy; e.face = 1; e.walkT = Math.random() * 5;
  e.stuckT = 0; e.sideT = 0; e.side = 1; e.dash = 0; e.dashHit = false; e.da = 0; e.fleeT = 0; e.fled = false;
  e.strafe = Math.random() < 0.5 ? 1 : -1; e.burstT = 3; e.sx = 0; e.sy = 0; e.sr = 0; e.lunge = 0;
};

G.dot = function (e, k, dps, t) {
  const c = e[k];
  if (!c || c.dps <= dps) e[k] = { dps: dps, t: t, tick: 0, acc: 0 };
  else c.t = Math.max(c.t, t);
};
G.stun = function (e, t, frozen) {
  if (e.def.boss || e.stunImm > 0) return;
  e.stun = Math.max(e.stun, t * (e.elite ? 0.6 : 1)); e.stunImm = t + 1.2; e.frozen = !!frozen; e.wind = 0; e.dash = 0;
};
G.alertPack = function (e) {
  for (const o of G.active) {
    if (o.aggro || o.dead || o === e) continue;
    if (Math.hypot(o.x - e.x, o.y - e.y) < 90) { o.aggro = true; o.returning = false; }
  }
};

// Golpear a un enemigo. o = { ang, kb, stun, mat, power, proc, canCrit, base }
G.hitEnemy = function (e, dmg, o) {
  if (e.dead) return;
  if (e.inv) { // un jefe protegido: nada le hace daño hasta que caigan sus defensas o su horda
    if (G.time - (e.blkT || 0) > 0.6) { e.blkT = G.time; G.text(e.x, e.y - 30 - (e.def.scale || 1) * 6, 'Inmune', '#cfd8e8'); if (G.sfx) G.sfx('block'); }
    return;
  }
  const S = G.P.stats;
  let crit = false;
  if (o.base) { // armas de remate (más daño al que está por caer) y de emboscada (más daño al que está entero)
    if (o.base.exec && e.hp < e.maxHp * 0.3) dmg *= o.base.exec;
    if (o.base.first && e.hp >= e.maxHp) dmg *= o.base.first;
  }
  // el escudero detiene casi todo lo que le llega de frente, salvo mientras ataca o está aturdido
  if (e.def.guard && o.ang !== undefined && e.wind <= 0 && e.stun <= 0 && Math.cos(o.ang - Math.atan2(G.P.y - e.y, G.P.x - e.x)) < -0.3) {
    dmg *= 0.2;
    if (G.time - (e.blkT || 0) > 0.5) { e.blkT = G.time; G.text(e.x, e.y - 24, 'Escudo', '#cfd8e8'); if (G.sfx) G.sfx('block'); }
  }
  if (o.canCrit && Math.random() * 100 < S.crit + (o.base.crit || 0) + (G.hasBuff('brasa') ? 20 : 0)) { crit = true; dmg *= o.base.critMul || 2; }
  if (e.ar && e.def.arena) dmg = G.bossHit(e, dmg, o); // canalización, armadura por partes o coraza frontal
  if (e.floor > 0 && e.hp - dmg < e.floor) dmg = Math.max(0, e.hp - e.floor); // un jefe de arena no baja de su corte hasta la siguiente ronda
  e.hp -= dmg; e.flash = 0.1;
  if (G.sfx) G.sfx(crit ? 'crit' : 'hit');
  if (!e.aggro) { e.aggro = true; e.returning = false; G.alertPack(e); }
  const ty = e.y - 12 - (e.def.scale || 1) * 6;
  if (crit) { // crítico: número grande y amarillo con una estrella, destello y un pequeño temblor
    G.text(e.x, ty - 2, Math.round(dmg), '#ffe14a', true, true);
    G.fx.push({ type: 'crit', x: e.x, y: e.y - 5, t: 0, dur: 0.22 });
    G.burst(e.x, e.y - 5, '#ffe14a', 6, 70);
    G.shake = Math.max(G.shake, 0.09);
  } else G.text(e.x, ty, Math.round(dmg), o.c || '#ffffff');
  const res = e.def.boss || e.def.fixed ? 0 : (e.elite ? 0.5 : 1);
  if (o.kb && res) {
    const k = o.kb * res * (o.proc && (o.mat === 1 || o.mat2 === 1) ? 2.2 : 1);
    e.kx += Math.cos(o.ang) * k; e.ky += Math.sin(o.ang) * k;
  }
  if (o.stun) G.stun(e, o.stun);
  if (S.leech > 0) G.heal(dmg * S.leech / 100);
  if (o.proc && o.mat > 0) G.matProc(e, dmg, o);
  if (o.proc && o.mat2 > 0) G.matProc(e, dmg, Object.assign({}, o, { mat: o.mat2 })); // segunda veta de un objeto único
  if (e.hp <= 0) G.killEnemy(e);
};

// El poder de cada material al golpear.
G.matProc = function (e, dmg, o) {
  const P = G.P, p = o.power;
  switch (o.mat) {
    case 1: // Bronce: aturde
      G.stun(e, 0.35 * Math.sqrt(p)); break;
    case 2: // Plata: cura
      G.heal(dmg * 0.04 * p); break;
    case 3: // Jade: veneno
      G.dot(e, 'poison', dmg * 0.35 * p, 3); break;
    case 4: // Oro: onda expansiva
      if (G.time - (P.icd4 || 0) > 0.25) {
        P.icd4 = G.time;
        const r = 38 + 6 * p;
        G.fx.push({ type: 'ring', x: e.x, y: e.y - 3, r: r, t: 0, dur: 0.3, c: '#ffd84a' });
        for (const t of G.active) {
          if (t === e || t.dead) continue;
          if (Math.hypot(t.x - e.x, t.y - e.y) < r + t.r) G.hitEnemy(t, dmg * 0.45 * p, { proc: false, kb: 90, ang: Math.atan2(t.y - e.y, t.x - e.x), c: '#ffe9a0' });
        }
      }
      break;
    case 5: // Fulgurita: rayo en cadena
      if (G.time - (P.icd5 || 0) > 0.2) {
        P.icd5 = G.time;
        const n = 2 + Math.floor(p);
        const c = G.active.filter(function (t) { return t !== e && !t.dead && Math.hypot(t.x - e.x, t.y - e.y) < 75; })
          .sort(function (a, b) { return Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y); }).slice(0, n);
        let px = e.x, py = e.y - 4;
        for (const t of c) {
          G.fx.push({ type: 'bolt', x1: px, y1: py, x2: t.x, y2: t.y - 4, t: 0, dur: 0.18, seed: Math.random() * 100 });
          G.hitEnemy(t, dmg * 0.4 * p, { proc: false, c: '#d8b8ff' });
          px = t.x; py = t.y - 4;
        }
      }
      break;
    case 6: // Escarcha: ralentiza / congela
      e.slow = 2;
      if (Math.random() < 0.12 * p) G.stun(e, 1, true);
      break;
    case 7: // Obsidiana: fuego
      G.dot(e, 'burn', dmg * 0.5 * p, 2.5); break;
  }
};

G.killEnemy = function (e) {
  if (e.dead) return;
  e.dead = true;
  e.respawn = G.time + (e.def.boss ? 300 : 75 + Math.random() * 40);
  const P = G.P, d = e.def, L = e.mult, C = G.codex;
  if (e.kids > 0) for (const o of G.active) if (o.owner === e && !o.dead) { o.owner = null; G.killEnemy(o); } // sus esbirros caen con él
  if (d.split && !e.summoned) for (let i = 0; i < d.split[1]; i++) G.summon(d.split[0], e.x + (i ? 9 : -9), e.y, null, e.lvl); // se divide
  if (e.summoned || e.noLoot) { // un invocado, o uno que estalló solo: no deja nada
    if (e.owner) e.owner.kids--;
    if (e.summoned) { e.gone = true; e.respawn = Infinity; }
    G.burst(e.x, e.y - 4, d.pal.b || '#cccccc', 8, 50);
    return;
  }
  C.kills++;
  G.burst(e.x, e.y - 4, e.def.pal.b || '#cccccc', 12, 60);
  G.burst(e.x, e.y - 4, '#ffffff', 5, 40);
  if (G.sfx) G.sfx('kill');
  const gold = Math.round((1 + Math.random() * 2) * L * (e.elite ? 4 : 1) * (d.arena ? 0 : d.mini ? 12 : d.boss ? 30 : 1) * (e.red ? G.RED.gold : 1));
  P.gold += gold; if (gold) G.text(e.x, e.y - 2, '+' + gold + ' oro', '#ffd84a');
  const luck = P.stats.luck / 100 + (e.red ? G.RED.luck : 0);
  G.lootStar = e.red ? G.RED.star : 0; // en zona roja todo sale con una estrella más
  if (d.arena) G.bossWon(e); // jefe invocado: su premio depende de la dificultad
  else if (d.mini) { // guardián de calabozo
    for (let i = 0; i < 3; i++) G.dropItem(e.x, e.y, G.rollItem({ lvl: e.lvl, luck: luck + 1.5, minRar: i === 0 ? 3 : 1 }));
  } else if (d.boss) {
    for (let i = 0; i < 4; i++) G.dropItem(e.x, e.y, G.rollItem({ lvl: e.lvl, luck: luck + 2, minRar: i === 0 ? 3 : 1 }));
    if (!G.riftDepth()) { // los jefes que salen en La Grieta no cuentan como vencer al del mundo
      G.banner(d.name.toUpperCase(), 'derrotado', 'gold');
      C.boss = C.boss || {}; C.boss[e.key] = (C.boss[e.key] || 0) + 1;
    }
  } else if (e.elite) { // un élite siempre suelta algo Raro o mejor
    for (let i = 0; i < 2; i++) G.dropItem(e.x, e.y, G.rollItem({ lvl: e.lvl, luck: luck + 0.8, minRar: i === 0 ? 2 : 0 }));
  } else if (Math.random() < 0.3) G.dropItem(e.x, e.y, G.rollItem({ lvl: e.lvl, luck: luck }));
  if (Math.random() < 0.04) { P.potions++; G.text(e.x, e.y - 20, '+1 poción', '#5aff8a'); }
  if (d.beast && d.beast !== 'arana' && Math.random() < 0.35) G.gainMat('carne', 1, e.x, e.y - 12);
  G.rollRelics(e);
  G.rollUniqueDrop(e);
  G.lootStar = 0;
  G.gainXp(Math.round(d.xp * L * (e.elite ? 4 : 1)));
  G.onKill(e);
};

// ¿Suelta un objeto único? Lo más probable es en La Grieta, y más cuanto más hondo.
G.uniqueChance = function (e) {
  const O = G.UNIQ_ODDS, d = G.riftDepth(), def = e.def;
  if (d) return def.boss ? O.riftBoss(d) : def.mini ? O.riftGuard(d) : e.elite ? O.riftElite(d) : O.rift;
  if (def.boss && !def.mini) return O.boss;
  if (def.mini) return O.guard;
  return G.tier() > 0 ? (e.elite ? O.elite1 : O.mob1) : (e.elite ? O.elite0 : O.mob0);
};
G.rollUniqueDrop = function (e) {
  if (Math.random() >= G.uniqueChance(e) * (1 + G.P.stats.luck / 100) * (e.red ? G.RED.uniq : 1)) return;
  G.dropItem(e.x, e.y, G.rollUnique());
  G.fx.push({ type: 'ring', x: e.x, y: e.y, r: 70, t: 0, dur: 0.8, c: G.UCOL });
  G.burst(e.x, e.y, G.UCOL, 40, 120);
  if (G.sfx) G.sfx('rare');
};

G.rollRelics = function (e) {
  const C = G.codex, zone = Math.ceil(e.lvl / 2), luck = G.P.stats.luck / 100;
  for (const k in G.RELICS) {
    if (C.relics.indexOf(k) >= 0) continue;
    const r = G.RELICS[k];
    if ((r.w || 0) !== G.tier()) continue;
    const worldBoss = e.key === G.WORLDS[G.tier()].boss || (!!e.def.arena && !!G.dun && !!G.dun.arena && !!G.BOSSES[G.dun.arena].final);
    if (r.boss ? !worldBoss : (e.def.boss || r.zone !== zone)) continue;
    const chance = (1 / r.odds) * (e.elite ? 15 : 1) * (1 + luck);
    if (Math.random() < chance) {
      C.relics.push(k);
      G.calcStats();
      G.banner('✦ ' + r.name, 'Reliquia · ' + r.desc + ' para siempre', 'relic');
      G.fx.push({ type: 'ring', x: e.x, y: e.y, r: 60, t: 0, dur: 0.8, c: '#ff5ad0' });
      G.burst(e.x, e.y, '#ff5ad0', 40, 120);
      G.save();
    }
  }
};

// Hace aparecer un enemigo invocado: no suelta nada y no reaparece.
G.summon = function (key, x, y, owner, lvl) {
  if (!G.boxFree(x, y, 4)) { x = owner ? owner.x : x; y = owner ? owner.y : y; }
  const m = G.mkEnemy(key, x, y, owner ? owner.lvl : lvl, false);
  m.summoned = true; m.owner = owner || null; m.aggro = true;
  G.enemies.push(m); G.active.push(m);
  if (owner) owner.kids++;
  G.burst(x, y - 4, '#7be07b', 8, 40);
  return m;
};
// Charcos: dañan al jugador cada medio segundo mientras esté adentro.
G.updateHazards = function (dt) {
  const P = G.P;
  for (let i = G.hazards.length - 1; i >= 0; i--) {
    const h = G.hazards[i];
    h.t -= dt; h.tick -= dt;
    if (h.t <= 0) { G.hazards.splice(i, 1); continue; }
    if (h.tick <= 0 && !P.dead && Math.hypot(P.x - h.x, P.y - h.y) < h.r) { h.tick = 0.5; G.hurtPlayer(h.dmg, { mult: h.mult, dead: true }); }
  }
};

// Moverse hacia un ángulo, rodeando obstáculos si se atora.
function steer(e, ang, speed, dt) {
  if (e.sideT > 0) { ang += e.side * 1.25; e.sideT -= dt; }
  const ox = e.x, oy = e.y;
  G.moveEnt(e, Math.cos(ang) * speed * dt, Math.sin(ang) * speed * dt, 4, e.def.ghost);
  if (Math.hypot(e.x - ox, e.y - oy) < speed * dt * 0.35) {
    e.stuckT += dt;
    if (e.stuckT > 0.25) { e.stuckT = 0; e.sideT = 0.7; e.side = Math.random() < 0.5 ? 1 : -1; }
  } else e.stuckT = Math.max(0, e.stuckT - dt);
  e.walkT += dt;
}

G.enemyShoot = function (e, ang, n, spread, speed, dmg) {
  const d = e.def;
  for (let i = 0; i < n; i++) {
    const a = ang + (n > 1 ? (i / (n - 1) - 0.5) * spread : 0);
    G.projs.push({ from: 'e', x: e.x + Math.cos(a) * 6, y: e.y - 3 + Math.sin(a) * 6, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, life: 2.4, dmg: dmg, r: 3, src: e, c: d.pc || '#ff5a8a', pool: d.pool });
  }
};

// Las distintas formas de pelear.
const AI = {
  // corre hacia ti, se detiene y estalla: aléjate cuando veas el círculo
  bomber: function (e, dt, dist, dx, dy, sp) {
    const d = e.def;
    if (e.wind > 0) {
      e.wind -= dt;
      if (e.wind <= 0) {
        G.fx.push({ type: 'boom', x: e.x, y: e.y - 3, r: e.sr, t: 0, dur: 0.3, c: '#ff8a1a' });
        G.shake = Math.max(G.shake, 0.25);
        if (G.sfx) G.sfx('crit');
        if (dist < e.sr + 4) G.hurtPlayer(e.dmg, e);
        e.noLoot = true; G.killEnemy(e);
      }
      return;
    }
    // enciende la mecha al llegar junto a ti, o si lleva rato sin poder acercarse más
    e.fuseT = (e.fuseT || 0) + dt;
    if (dist > d.blast * 0.75 && !(e.fuseT > 3.5 && dist < d.blast * 1.6)) steer(e, Math.atan2(dy, dx), sp, dt);
    else { e.fuseT = 0; e.wind = d.wind; e.sx = e.x; e.sy = e.y; e.sr = d.blast * (e.elite ? 1.35 : 1); }
  },
  // invoca esbirros (hasta 4 a la vez) y entre tanto dispara de lejos
  summoner: function (e, dt, dist, dx, dy, sp) {
    const d = e.def;
    if (e.casting) {
      e.wind -= dt;
      if (e.wind <= 0) {
        e.casting = false; e.sumT = 7;
        const n = e.elite ? 3 : 2;
        for (let i = 0; i < n; i++) G.summon(d.summon, e.x + Math.cos(i * 2.1 + 1) * 15, e.y + Math.sin(i * 2.1 + 1) * 15, e);
        G.fx.push({ type: 'ring', x: e.x, y: e.y - 4, r: 28, t: 0, dur: 0.4, c: '#7be07b' });
      }
      return;
    }
    e.sumT -= dt;
    if (e.sumT <= 0 && e.wind <= 0 && e.kids < 4 && dist < 200) { e.casting = true; e.wind = d.wind; return; }
    AI.ranged(e, dt, dist, dx, dy, sp);
  },
  // cura al aliado más herido que tenga cerca y se mantiene lejos de ti
  healer: function (e, dt, dist, dx, dy, sp) {
    const d = e.def;
    e.cd -= dt;
    if (e.cd <= 0) {
      let best = null, need = 0.03;
      for (const o of G.active) {
        if (o.dead || o === e || o.def.arena || Math.hypot(o.x - e.x, o.y - e.y) > 120) continue; // a un jefe de arena no lo cura nadie
        const miss = 1 - o.hp / o.maxHp;
        if (miss > need) { need = miss; best = o; }
      }
      if (best) {
        e.cd = d.cd;
        const v = best.maxHp * (e.elite ? 0.3 : 0.2);
        best.hp = Math.min(best.maxHp, best.hp + v);
        G.text(best.x, best.y - 16, '+' + Math.round(v), '#7be07b');
        G.fx.push({ type: 'bolt', x1: e.x, y1: e.y - 8, x2: best.x, y2: best.y - 6, t: 0, dur: 0.3, seed: G.time, c: '#7be07b' });
      } else e.cd = 0.5;
    }
    const a = Math.atan2(dy, dx);
    if (dist < d.keep) steer(e, a + Math.PI, sp, dt); else if (dist > d.keep * 1.7) steer(e, a, sp * 0.6, dt);
  },
  // desaparece y reaparece a tu espalda para apuñalar: muévete cuando veas el círculo
  blink: function (e, dt, dist, dx, dy, sp) {
    const d = e.def, P = G.P;
    if (e.wind > 0) {
      e.wind -= dt;
      if (e.wind <= 0) {
        G.burst(e.x, e.y - 6, '#8a6ac0', 10, 60);
        if (G.boxFree(e.sx, e.sy, 4)) { e.x = e.sx; e.y = e.sy; }
        else for (const q of [[16, 0], [-16, 0], [0, 16], [0, -16]]) if (G.boxFree(P.x + q[0], P.y + q[1], 4)) { e.x = P.x + q[0]; e.y = P.y + q[1]; break; } // si atrás no cabe, a un lado
        G.burst(e.x, e.y - 6, '#8a6ac0', 10, 60);
        e.lunge = 0.12; e.cd = d.cd * (e.elite ? 0.6 : 1);
        if (Math.hypot(P.x - e.x, P.y - e.y) < 22) G.hurtPlayer(e.dmg, e);
      }
      return;
    }
    e.cd -= dt;
    if (e.cd <= 0 && dist < 150) { e.wind = d.wind; e.sx = P.x - Math.cos(P.aim) * 16; e.sy = P.y - Math.sin(P.aim) * 16; e.sr = 11; return; }
    const a = Math.atan2(dy, dx);
    if (dist < 50) steer(e, a + Math.PI, sp, dt); else steer(e, a + e.strafe * 1.3, sp * 0.8, dt);
  },
  // huye de ti; solo muerde si lo acorralas
  skittish: function (e, dt, dist, dx, dy, sp) {
    e.cd -= dt;
    if (dist < 13 && e.cd <= 0) { e.cd = 1.2; G.hurtPlayer(e.dmg, e); }
    e.face = dx >= 0 ? -1 : 1;
    steer(e, Math.atan2(-dy, -dx), sp, dt);
  },
  melee: function (e, dt, dist, dx, dy, sp) {
    const d = e.def, R = d.range + 5;
    if (e.fleeT > 0) { e.fleeT -= dt; steer(e, Math.atan2(-dy, -dx), sp * 1.2, dt); return; }
    if (d.flee && !e.fled && !e.elite && e.hp < e.maxHp * 0.25) { e.fled = true; e.fleeT = 2; e.wind = 0; G.text(e.x, e.y - 18, '¡Huye!', '#cccccc'); return; }
    if (e.wind > 0) {
      e.wind -= dt;
      if (e.wind <= 0) {
        e.lunge = 0.12;
        if (dist < R + 7) G.hurtPlayer(e.dmg, e);
        if (e.elite && !e.combo) { e.combo = true; e.cd = 0.1; } else { e.combo = false; e.cd = d.cd; } // el élite pega dos veces seguidas
      }
      return;
    }
    e.cd -= dt;
    if (dist > R) steer(e, Math.atan2(dy, dx), sp, dt);
    else if (e.cd <= 0) e.wind = e.combo ? d.wind * 0.55 : d.wind;
  },
  charger: function (e, dt, dist, dx, dy, sp) {
    if (e.dash > 0) {
      e.dash -= dt;
      G.moveEnt(e, Math.cos(e.da) * sp * 3.3 * dt, Math.sin(e.da) * sp * 3.3 * dt, 4);
      e.walkT += dt * 2;
      if (!e.dashHit && dist < 12) { e.dashHit = true; G.hurtPlayer(e.dmg, e); }
      if (e.dash <= 0) {
        if (e.elite && !e.dash2) { e.dash2 = true; e.wind = 0.22; e.da = Math.atan2(dy, dx); } // el élite embiste dos veces
        else { e.dash2 = false; e.cd = 1.1 + Math.random() * 0.5; }
      }
      return;
    }
    if (e.wind > 0) { e.wind -= dt; if (e.wind <= 0) { e.dash = 0.38; e.dashHit = false; } return; }
    e.cd -= dt;
    const a = Math.atan2(dy, dx);
    if (dist > 85) steer(e, a, sp, dt);
    else if (e.cd <= 0) { e.wind = 0.45; e.da = a; }
    else steer(e, a + e.strafe * 1.4, sp * 0.6, dt);
  },
  ranged: function (e, dt, dist, dx, dy, sp) {
    const d = e.def, a = Math.atan2(dy, dx);
    if (e.wind > 0) {
      e.wind -= dt;
      if (e.wind <= 0) {
        e.cd = d.cd * (0.8 + Math.random() * 0.4);
        if (e.elite) { // abanico más ancho y, cada tres disparos, un anillo completo
          G.enemyShoot(e, a, (d.n || 1) + 2, Math.max(d.spread || 0, 0.5), d.pspd, e.dmg);
          if (++e.shots % 3 === 0) {
            for (let i = 0; i < 10; i++) G.enemyShoot(e, i * 0.628, 1, 0, d.pspd * 0.55, e.dmg * 0.6);
            G.fx.push({ type: 'ring', x: e.x, y: e.y - 6, r: 22, t: 0, dur: 0.3, c: d.pc || '#ff5a8a' });
          }
        } else G.enemyShoot(e, a, d.n || 1, d.spread || 0, d.pspd, e.dmg);
      }
      return;
    }
    e.cd -= dt;
    if (dist < d.keep * 0.6) steer(e, a + Math.PI, sp, dt);
    else if (dist > d.keep * 1.25) steer(e, a, sp, dt);
    else { if (Math.random() < dt * 0.4) e.strafe *= -1; steer(e, a + e.strafe * Math.PI / 2, sp * 0.5, dt); }
    if (e.cd <= 0 && dist < d.keep * 1.7) e.wind = d.wind;
  },
  brute: function (e, dt, dist, dx, dy, sp) {
    const d = e.def;
    if (e.wind > 0) {
      e.wind -= dt;
      if (e.wind <= 0) {
        e.cd = d.cd;
        G.fx.push({ type: 'ring', x: e.sx, y: e.sy, r: e.sr, t: 0, dur: 0.25, c: '#ff5a3a' });
        G.shake = Math.max(G.shake, 0.15);
        if (Math.hypot(G.P.x - e.sx, G.P.y - e.sy) < e.sr + 4) G.hurtPlayer(e.dmg, e);
        if (e.elite) for (let i = 0; i < 8; i++) G.enemyShoot(e, i * 0.785 + 0.39, 1, 0, 90, e.dmg * 0.5); // el élite además lanza esquirlas
      }
      return;
    }
    e.cd -= dt;
    if (dist > d.range + 8) steer(e, Math.atan2(dy, dx), sp, dt);
    else if (e.cd <= 0) {
      const a = Math.atan2(dy, dx), r = Math.min(dist, d.range);
      e.wind = d.wind; e.sx = e.x + Math.cos(a) * r; e.sy = e.y + Math.sin(a) * r; e.sr = d.slam * (e.elite ? 1.2 : 1);
    }
  },
  boss: function (e, dt, dist, dx, dy, sp) {
    e.burstT -= dt;
    if (e.burstT <= 0 && e.wind <= 0) {
      const enr = e.hp < e.maxHp * 0.5, n = enr ? 16 : 10, off = Math.random() * 6.283;
      e.burstT = enr ? 2.4 : 4;
      for (let i = 0; i < n; i++) G.enemyShoot(e, off + i / n * 6.283, 1, 0, 80, e.dmg * 0.6);
      G.fx.push({ type: 'ring', x: e.x, y: e.y - 6, r: 24, t: 0, dur: 0.3, c: '#ff8a3a' });
    }
    AI.brute(e, dt, dist, dx, dy, sp);
  }
};

G.updateEnemy = function (e, dt) {
  const P = G.P, d = e.def;
  e.flash -= dt; e.stunImm -= dt; e.lunge -= dt;
  // veneno y fuego
  for (const k of ['poison', 'burn']) {
    const c = e[k];
    if (!c) continue;
    if (e.inv) { e[k] = null; continue; }
    const dm = c.dps * dt;
    e.hp -= dm; c.t -= dt; c.acc += dm; c.tick += dt;
    if (e.floor > 0 && e.hp < e.floor) e.hp = e.floor;
    if (c.tick >= 0.5) { G.text(e.x + (k === 'burn' ? 5 : -5), e.y - 10, Math.round(c.acc), k === 'burn' ? '#ff8a3a' : '#7be07b'); c.acc = 0; c.tick = 0; }
    if (c.t <= 0) e[k] = null;
    if (e.hp <= 0) { G.killEnemy(e); return; }
  }
  // empuje
  if (e.kx || e.ky) {
    G.moveEnt(e, e.kx * dt, e.ky * dt, 4, d.ghost);
    const f = Math.exp(-8 * dt);
    e.kx *= f; e.ky *= f;
    if (Math.abs(e.kx) + Math.abs(e.ky) < 2) { e.kx = 0; e.ky = 0; }
  }
  if (e.stun > 0) { e.stun -= dt; if (e.stun <= 0) e.frozen = false; return; }
  const weak = !!e.den && e.hp < e.maxHp * G.TAME_HP; // una bestia de guarida débil se mueve lento: es el momento de domarla
  const sp = d.spd * (e.slow > 0 ? 0.5 : 1) * (e.elite ? 1.1 : 1) * (weak ? 0.45 : 1) * (e.haste > 0 ? 1.3 : 1) * (e.elite && e.hp < e.maxHp * 0.3 ? 1.25 : 1);
  e.haste -= dt;
  e.slow -= dt;
  const dx = P.x - e.x, dy = P.y - e.y, dist = Math.hypot(dx, dy), dh = Math.hypot(e.x - e.hx, e.y - e.hy);
  const safe = P.dead || G.inCamp;
  if (!e.aggro) {
    if (!safe && !e.returning && dist < d.aggro && !d.neutral) { e.aggro = true; G.alertPack(e); }
  } else if (safe || dh > d.leash || dist > d.aggro * 2.5) {
    e.aggro = false; e.returning = true; e.retT = 0; e.wind = 0; e.dash = 0; e.fleeT = 0;
  }
  if (!e.aggro) {
    if (e.returning) { // volver a casa y curarse
      e.retT += dt;
      steer(e, Math.atan2(e.hy - e.y, e.hx - e.x), sp, dt);
      e.face = e.hx >= e.x ? 1 : -1;
      e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.3 * dt);
      if (dh < 14) e.returning = false;
      else if (e.retT > 8) { e.x = e.hx; e.y = e.hy; e.returning = false; }
      return;
    }
    if (d.ai === 'skittish' && !e.den && !safe && dist < 58) { // se aleja si te acercas
      e.face = dx >= 0 ? -1 : 1; e.tx = e.x - dx; e.ty = e.y - dy;
      steer(e, Math.atan2(-dy, -dx), sp, dt);
      return;
    }
    // vagar cerca de casa
    e.wt -= dt;
    if (e.wt <= 0) {
      e.wt = 1.5 + Math.random() * 3;
      if (Math.random() < 0.6) { const a = Math.random() * 6.283, r = Math.random() * 36; e.tx = e.hx + Math.cos(a) * r; e.ty = e.hy + Math.sin(a) * r; }
      else { e.tx = e.x; e.ty = e.y; }
    }
    if (Math.hypot(e.tx - e.x, e.ty - e.y) > 3) { e.face = e.tx >= e.x ? 1 : -1; steer(e, Math.atan2(e.ty - e.y, e.tx - e.x), sp * 0.4, dt); }
    return;
  }
  e.face = dx >= 0 ? 1 : -1;
  if (weak) { // débil: ya no ataca, solo intenta alejarse
    e.wind = 0; e.dash = 0; e.face = -e.face;
    steer(e, Math.atan2(-dy, -dx), sp, dt);
    return;
  }
  if (e.elite && d.ai !== 'ranged' && d.ai !== 'summoner' && d.ai !== 'healer') { // grito de guerra: los que estén cerca se mueven más rápido unos segundos
    e.cryT -= dt;
    if (e.cryT <= 0 && dist < 150) {
      e.cryT = 9;
      G.fx.push({ type: 'ring', x: e.x, y: e.y - 4, r: 60, t: 0, dur: 0.5, c: '#ffd84a' });
      G.text(e.x, e.y - 28, '¡Grito!', '#ffd84a');
      for (const o of G.active) if (!o.dead && Math.hypot(o.x - e.x, o.y - e.y) < 100) o.haste = 4;
    }
  }
  if (d.cust) G.custExtra(e, dt, dist); // el custodio de una cueva además llama refuerzos
  AI[e.den && d.ai === 'skittish' ? 'charger' : d.ai](e, dt, dist, dx, dy, sp); // el ciervo de guarida no huye: embiste
};

G.AI = AI; G.steer = steer; // js/jefes.js agrega las formas de pelear de los jefes de arena
G.updateEnemies = function (dt) {
  const A = G.active;
  for (const e of A) if (!e.dead) G.updateEnemy(e, dt);
  // que no se encimen
  for (let i = 0; i < A.length; i++) {
    const a = A[i];
    if (a.dead) continue;
    for (let j = i + 1; j < A.length; j++) {
      const b = A[j];
      if (b.dead) continue;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = (a.r + b.r) * 0.8;
      if (d < min && d > 0.01) {
        const push = (min - d) / 2, nx = dx / d, ny = dy / d;
        if (!a.def.fixed) G.moveEnt(a, -nx * push, -ny * push, 4, a.def.ghost); // lo que está clavado al suelo no se empuja
        if (!b.def.fixed) G.moveEnt(b, nx * push, ny * push, 4, b.def.ghost);
      }
    }
  }
};

// Gente del campamento
G.updateNpcs = function (dt) {
  for (const n of G.npcs) {
    if (n.sayT > 0) n.sayT -= dt;
    if (!n.wanders) { n.face = G.P.x >= n.x ? 1 : -1; continue; }
    if (n.sayT > 0) { n.moving = false; n.face = G.P.x >= n.x ? 1 : -1; continue; }
    n.wt -= dt;
    if (n.wt <= 0) {
      n.wt = 2 + Math.random() * 4;
      if (Math.random() < 0.7) { const a = Math.random() * 6.283, r = Math.random() * 40; n.tx = n.hx + Math.cos(a) * r; n.ty = n.hy + Math.sin(a) * r; }
    }
    const dx = n.tx - n.x, dy = n.ty - n.y, d = Math.hypot(dx, dy);
    n.moving = d > 3;
    if (n.moving) { n.face = dx >= 0 ? 1 : -1; G.moveEnt(n, dx / d * 22 * dt, dy / d * 22 * dt, 4); n.walkT += dt; }
  }
};

// ---------- proyectiles ----------
G.explode = function (p, direct) {
  const r = p.explode;
  G.fx.push({ type: 'boom', x: p.x, y: p.y, r: r, t: 0, dur: 0.28, c: p.mat > 0 ? G.MATS[p.mat].c[0] : '#ffb030' });
  for (const e of G.active) {
    if (e.dead || e === direct) continue;
    if (Math.hypot(e.x - p.x, e.y - 3 - p.y) < r + e.r) G.hitEnemy(e, p.dmg * 0.7, { proc: false, kb: 60, ang: Math.atan2(e.y - p.y, e.x - p.x) });
  }
};

G.updateProjs = function (dt) {
  const P = G.P;
  for (let i = G.projs.length - 1; i >= 0; i--) {
    const p = G.projs[i];
    let dead = false;
    if (p.from === 'p') {
      if (p.homing) {
        let best = null, bd = 110;
        for (const e of G.active) { if (e.dead || p.hit.has(e)) continue; const d = Math.hypot(e.x - p.x, e.y - 3 - p.y); if (d < bd) { bd = d; best = e; } }
        if (best) {
          const sp = Math.hypot(p.vx, p.vy), cur = Math.atan2(p.vy, p.vx);
          let da = Math.atan2(best.y - 3 - p.y, best.x - p.x) - cur;
          da = Math.atan2(Math.sin(da), Math.cos(da));
          const na = cur + G.clamp(da, -7 * dt, 7 * dt);
          p.vx = Math.cos(na) * sp; p.vy = Math.sin(na) * sp;
        }
      }
      if (p.boom && !p.ret && p.life < p.maxLife * 0.5) { p.ret = true; p.hit.clear(); }
      if (p.ret) {
        const a = Math.atan2(P.y - 3 - p.y, P.x - p.x), sp = Math.hypot(p.vx, p.vy) || 260;
        p.vx = Math.cos(a) * sp; p.vy = Math.sin(a) * sp;
        p.life = Math.max(p.life, 0.1);
        if (Math.hypot(P.x - p.x, P.y - 3 - p.y) < 9) dead = true;
      }
    }
    p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; p.spin = (p.spin || 0) + dt * 16;
    if (p.life <= 0) { dead = true; if (p.explode) G.explode(p, null); }
    if (!dead && !p.ret && G.projBlocked(p.x, p.y)) {
      if (p.boom) { p.ret = true; p.hit.clear(); }
      else { dead = true; if (p.explode) G.explode(p, null); G.burst(p.x, p.y, '#cccccc', 3, 30); }
    }
    if (!dead && p.from === 'p') {
      for (const e of G.active) {
        if (e.dead || p.hit.has(e)) continue;
        if (Math.hypot(e.x - p.x, e.y - 3 - p.y) >= e.r + p.r) continue;
        p.hit.add(e);
        G.hitEnemy(e, p.dmg, Object.assign({ ang: Math.atan2(p.vy, p.vx) }, p.o));
        if (p.explode) { G.explode(p, e); dead = true; break; }
        if (p.boom) continue;
        if (p.bounce > 0) {
          p.bounce--;
          let best = null, bd = 100;
          for (const t of G.active) { if (t.dead || p.hit.has(t)) continue; const d = Math.hypot(t.x - p.x, t.y - 3 - p.y); if (d < bd) { bd = d; best = t; } }
          if (best) {
            const sp = Math.hypot(p.vx, p.vy), a = Math.atan2(best.y - 3 - p.y, best.x - p.x);
            p.vx = Math.cos(a) * sp; p.vy = Math.sin(a) * sp; p.life = Math.max(p.life, 0.5);
            break;
          }
        }
        if (p.pierce > 0) p.pierce--; else { dead = true; break; }
      }
    } else if (!dead && p.from === 'e') {
      if (Math.hypot(P.x - p.x, P.y - 3 - p.y) < 5 + p.r && G.hurtPlayer(p.dmg, p.src)) dead = true;
    }
    if (dead && p.pool) G.hazards.push({ x: p.x, y: p.y, r: p.pool.r, t: p.pool.t, dur: p.pool.t, tick: 0.3, dmg: p.dmg * 0.5, mult: p.src ? p.src.mult : 1, c: p.c }); // deja un charco
    if (dead) G.projs.splice(i, 1);
  }
};

// ---------- botín ----------
G.dropItem = function (x, y, it) {
  if (G.lootStar) it.q = Math.min(3, (it.q || 0) + G.lootStar);
  const a = Math.random() * 6.283, r = 6 + Math.random() * 10;
  let lx = x + Math.cos(a) * r, ly = y + Math.sin(a) * r;
  if (G.solidAt(lx, ly)) { lx = x; ly = y; }
  G.loot.push({ x: lx, y: ly, item: it, t: 0, delay: 0.4 });
};

// Registrar un objeto en el Códice. Devuelve true si es un descubrimiento nuevo.
G.registerItem = function (it) {
  const C = G.codex, key = it.base + '|' + it.mat, prev = C.found[key];
  C.items++; C.rar[it.rar]++;
  let newU = false;
  if (it.u) { C.uniq = C.uniq || {}; newU = !C.uniq[it.u]; C.uniq[it.u] = Math.max(C.uniq[it.u] || 0, (it.q || 0) + 1); } // guarda las estrellas de la mejor copia
  if (prev === undefined) { C.found[key] = it.rar; return true; }
  if (newU) { if (it.rar > prev) C.found[key] = it.rar; return true; }
  if (it.rar > prev) C.found[key] = it.rar;
  return false;
};

// Filtro de botín: ¿este objeto se vendería solo al recogerlo?
// Nunca se vende algo que sea mejor que lo que traes puesto ni algo para un espacio vacío.
G.wouldAutoSell = function (it) {
  if (it.u || !G.campStat('filter') || G.opts.autoSell < it.rar) return false;
  const cur = G.P.equip[G.BASES[it.base].slot];
  return !!cur && G.itemScore(it) <= G.itemScore(cur) * 1.01;
};

G.acquire = function (it) {
  const P = G.P, r = { c: G.itemColor(it) }, slot = G.BASES[it.base].slot;
  const isNew = G.registerItem(it);
  if (it.u) G.banner('✦ ' + G.itemName(it), 'Objeto único · ' + G.UNIQUES[it.u].desc, 'uniq');
  G.track('item', it);
  if (G.sfx) G.sfx(it.rar >= 3 ? 'rare' : 'pickup');
  if (G.wouldAutoSell(it)) { // se vende al instante; solo avisa con tarjeta si es un descubrimiento
    const v = G.itemValue(it);
    P.gold += v; G.codex.autoSold = (G.codex.autoSold || 0) + 1;
    G.text(P.x, P.y - 20, '+' + v + ' oro', '#ffd84a');
    if (isNew) G.lootCard(it, true, false, true);
    return;
  }
  let equipped = false;
  if (!P.equip[slot]) { P.equip[slot] = it; G.calcStats(); G.buildPlayerSprite(); equipped = true; }
  else P.bag.push(it);
  G.lootCard(it, isNew, equipped);
  G.burst(P.x, P.y - 8, r.c, 6 + it.rar * 4, 50);
  if (it.rar >= 3) G.fx.push({ type: 'ring', x: P.x, y: P.y - 4, r: 30, t: 0, dur: 0.45, c: r.c });
  if (G.ui.open === 'inv') G.ui.renderInv();
};

G.updateLoot = function (dt) {
  const P = G.P;
  for (let i = G.loot.length - 1; i >= 0; i--) {
    const l = G.loot[i];
    l.t += dt; l.delay -= dt;
    if (l.t > 240 && l.item.rar < 2) { G.loot.splice(i, 1); continue; }
    if (P.dead || l.delay > 0 || Math.hypot(P.x - l.x, P.y - l.y) > 13) continue;
    if (P.bag.length >= G.bagMax() && P.equip[G.BASES[l.item.base].slot] && !G.wouldAutoSell(l.item)) {
      if (G.time - (G.fullT || -9) > 3) { G.fullT = G.time; G.toast('Mochila llena. Vende, suelta o guarda objetos en tu baúl.', 2500); }
      continue;
    }
    G.loot.splice(i, 1);
    G.acquire(l.item);
  }
};

// ---------- interactuar (tecla E) ----------
G.findNear = function () {
  const P = G.P;
  G.near = null;
  let bd = 24;
  for (const c of G.chests) {
    if (c.open) continue;
    const d = Math.hypot(c.x - P.x, c.y - P.y);
    if (d < bd) { bd = d; G.near = { type: 'chest', ref: c, x: c.x, y: c.y - 10, label: c.ruin ? 'Abrir cofre de la ruina' : 'Abrir cofre' }; }
  }
  if (G.near) return;
  for (const n of G.npcs) {
    const d = Math.hypot(n.x - P.x, n.y - P.y);
    if (d < bd && !(n.sayT > 0)) { bd = d; G.near = { type: 'npc', ref: n, x: n.x, y: n.y - 20, label: n.role === 'mercader' ? 'Comerciar' : n.role === 'herrera' ? 'Herrera' : n.role === 'tabernera' ? 'Contratar compañeros' : 'Platicar' }; }
  }
  if (G.near) return;
  G.findNearExtra(); // edificios, fogatas, portal, altares, bestias que domar y recursos (systems.js)
};
G.interact = function () {
  const P = G.P, n = G.near;
  if (P.dead || !n || performance.now() < (G.noActUntil || 0)) return;
  if (n.type === 'chest') {
    const c = n.ref;
    c.open = true; c.respawn = G.time + 240; G.codex.chests++;
    const luck = P.stats.luck / 100 + (c.ruin ? 1.6 : c.rich ? 1 : 0.5), k = 2 + (Math.random() < 0.4 ? 1 : 0) + (c.rich ? 1 : 0) + (c.ruin ? 1 : 0);
    for (let i = 0; i < k; i++) G.dropItem(c.x, c.y + 8, G.rollItem({ lvl: c.lv, luck: luck, minRar: c.ruin && i === 0 ? 2 : 0 }));
    const gold = Math.round((6 + Math.random() * 8) * G.enemyMult(c.lv) * (c.rich ? 2 : 1));
    P.gold += gold; G.text(c.x, c.y - 10, '+' + gold + ' oro', '#ffd84a', true);
    if (Math.random() < 0.3) { P.potions++; G.text(c.x, c.y - 20, '+1 poción', '#5aff8a'); }
    G.burst(c.x, c.y - 4, '#ffd84a', 14, 60);
    if (G.sfx) G.sfx('chest');
    G.track('chest', c);
  } else if (n.type === 'npc') {
    if (n.ref.role === 'herrera') G.ui.show('forge');
    else if (n.ref.role === 'tabernera') G.ui.show('tavern');
    else if (n.ref.role === 'aldeano' || n.ref.role === 'guardia') { n.ref.say = G.pick(n.ref.role === 'guardia' ? G.GUARD_TIPS : G.TIPS); n.ref.sayT = 6; }
    else G.ui.show('inv');
  } else G.interactExtra(n);
};
