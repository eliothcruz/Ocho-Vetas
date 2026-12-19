'use strict';
// ============================================================
// INTERFAZ: barras, inventario, códice, ayuda, avisos y minimapa.
// ============================================================
(function () {
  const $ = function (id) { return document.getElementById(id); };
  G.$ = $;
  const ui = G.ui = { open: null, lastZone: -1, bigMap: false, zoneT: 0 };
  const PANELS = ['inv', 'codex', 'help', 'stash', 'forge', 'town', 'board', 'stable', 'home', 'travel', 'tavern', 'rift', 'altar', 'troph'];

  function setTxt(el, v) { if (el._v !== v) { el._v = v; el.textContent = v; } }

  // --- avisos cortos ---
  G.toast = function (html, ms, cls) {
    const box = $('toasts'), d = document.createElement('div');
    d.className = 'toast ' + (cls || '');
    d.innerHTML = html;
    box.appendChild(d);
    while (box.children.length > 3) box.removeChild(box.firstChild);
    setTimeout(function () { d.classList.add('out'); setTimeout(function () { d.remove(); }, 400); }, ms || 3500);
  };

  // --- tarjeta al recoger un objeto: imagen, nombre y qué hace ---
  // sold = se vendió sola por el filtro; tag = etiqueta extra (por ejemplo FUSIÓN)
  G.lootCard = function (it, isNew, equipped, sold, tag) {
    const P = G.P, r = G.RARS[it.rar], box = $('cards'), d = document.createElement('div');
    const cur = P.equip[G.BASES[it.base].slot], better = !equipped && !sold && cur && G.itemScore(it) > G.itemScore(cur) * 1.01;
    d.className = 'card r' + it.rar + (it.u ? ' uq' : '');
    d.innerHTML = '<div class="ci" style="background-image:url(' + G.iconURL(it.base, it.mat) + ')"><span class="lv">' + it.lvl + '</span></div>' +
      '<div class="ct"><b style="color:' + G.itemColor(it) + '">' + G.itemName(it) + '</b><span>' + G.itemShort(it) + '</span>' +
      (tag ? '<i class="tag fz">' + tag + '</i>' : '') + (isNew ? '<i class="tag">NUEVO</i>' : '') + (equipped ? '<i class="tag eq">EQUIPADO</i>' : '') + (sold ? '<i class="tag sold">VENDIDO</i>' : '') + (better ? '<i class="tag up">▲ MEJOR</i>' : '') + '</div>';
    box.appendChild(d);
    const movil = document.body.classList.contains('movil');
    while (box.children.length > (movil ? 2 : 4)) box.removeChild(box.firstChild);
    setTimeout(function () { d.classList.add('out'); setTimeout(function () { d.remove(); }, 400); }, movil ? 2400 + it.rar * 800 : 3800 + it.rar * 1300);
  };

  // --- letrero grande al centro (subir de nivel, reliquias, jefe) ---
  const bannerQ = [];
  let bannerBusy = false;
  function nextBanner() {
    const b = bannerQ.shift(), el = $('banner');
    if (!b) { bannerBusy = false; return; }
    bannerBusy = true;
    el.className = b.cls || '';
    el.innerHTML = '<b>' + b.title + '</b><span>' + (b.sub || '') + '</span>';
    void el.offsetWidth; el.classList.add('show');
    setTimeout(nextBanner, 2600);
  }
  G.banner = function (title, sub, cls) {
    bannerQ.push({ title: title, sub: sub, cls: cls });
    if (!bannerBusy) nextBanner();
  };

  // --- paneles ---
  ui.show = function (name) {
    ui.open = name;
    for (const n of PANELS) $(n).classList.toggle('hidden', n !== name);
    $('tip').classList.add('hidden');
    if (name === 'inv') ui.renderInv();
    if (name === 'codex') ui.renderCodex();
    if (name === 'help') ui.renderHelp();
    if (name === 'stash') ui.renderStash();
    if (name === 'forge') ui.renderForge();
    if (name === 'town') ui.renderTown();
    if (name === 'board') ui.renderBoard();
    if (name === 'stable') ui.renderStable();
    if (name === 'home') ui.renderHome();
    if (name === 'travel') ui.renderTravel();
    if (name === 'tavern') ui.renderTavern();
    if (name === 'rift') ui.renderRift();
    if (name === 'altar') ui.renderAltar();
    if (name === 'troph') ui.renderTroph();
    if (G.sfx) G.sfx('ui');
  };
  ui.close = function () {
    ui.open = null;
    for (const n of PANELS) $(n).classList.add('hidden');
    $('tip').classList.add('hidden');
  };
  ui.toggle = function (n) { if (ui.open === n) ui.close(); else ui.show(n); };

  ui.showDeath = function (lost, left, lostGrave) {
    let m = lost > 0 ? 'Perdiste ' + G.fmt(lost) + ' de oro. ' : '';
    if (lostGrave) m += 'Tu tumba anterior se perdió con todo lo que guardaba. ';
    if (!left && lostGrave) { $('deathmsg').textContent = m; $('death').classList.remove('hidden'); return; }
    if (left) m += 'Caíste en zona roja: ' + left + (left > 1 ? ' objetos quedaron' : ' objeto quedó') + ' en una tumba donde caíste. Vuelve por ' + (left > 1 ? 'ellos' : 'él') + ': si mueres antes de recogerlos, se pierden para siempre.';
    else m += 'Tu equipo sigue contigo.';
    $('deathmsg').textContent = m;
    $('death').classList.remove('hidden');
  };
  ui.hideDeath = function () { $('death').classList.add('hidden'); };

  // --- corazones, nivel, oro, arma y pociones ---
  let heartN = 0, hearts = [], lastLvl = 0, lastGold = -1, lastDanger = -1;
  ui.updateHud = function () {
    const P = G.P, S = P.stats;
    // cada corazón vale lo mismo; al crecer tu vida máxima aparecen más corazones
    const n = G.clamp(Math.round(S.maxHp / 20), 5, 20);
    if (n !== heartN) {
      heartN = n;
      $('hearts').innerHTML = new Array(n + 1).join('<i><b></b></i>');
      hearts = Array.prototype.slice.call($('hearts').querySelectorAll('b'));
    }
    const per = S.maxHp / n, hp = Math.max(0, P.hp);
    for (let i = 0; i < n; i++) {
      const f = Math.ceil(G.clamp((hp - i * per) / per, 0, 1) * 4) / 4, el = hearts[i];
      if (el._f !== f) { el._f = f; el.style.width = (f * 100) + '%'; }
    }
    $('hearts').classList.toggle('low', hp > 0 && hp < S.maxHp * 0.3);
    $('xpfill').style.width = G.clamp(100 * P.xp / G.xpNeed(P.lvl), 0, 100) + '%';
    if (P.lvl !== lastLvl) {
      const el = $('lvl');
      setTxt(el, String(P.lvl));
      if (lastLvl) { el.classList.remove('up'); void el.offsetWidth; el.classList.add('up'); }
      lastLvl = P.lvl;
    }
    if (P.gold !== lastGold) {
      setTxt($('gold'), G.fmt(P.gold));
      if (lastGold >= 0 && P.gold > lastGold) { const el = $('res'); el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
      lastGold = P.gold;
    }
    setTxt($('pots'), String(P.potions));
    $('pslot').classList.toggle('off', P.potions <= 0);
    for (let i = 0; i < G.BAR_N; i++) { // casillas de consumibles
      const id = G.bar[i], n = id ? G.consN(id) : 0, el = $('c' + i), key = id ? id + n : '';
      if (el._k === key) continue;
      el._k = key;
      el.style.backgroundImage = id ? 'url(' + G.ui_icons.cons[id] + ')' : 'none';
      el.classList.toggle('empty', !id); el.classList.toggle('off', !!id && n <= 0);
      el.firstChild.textContent = id ? n : ''; el.title = id ? G.CONS[id].name + ' · ' + G.CONS[id].desc : '';
    }
    $('pcd').style.height = G.clamp(P.potCd, 0, 1) * 100 + '%';
    const wpn = P.equip.arma, ws = $('wslot'), key = wpn ? wpn.base + '|' + wpn.mat + '|' + wpn.rar : '';
    if (ws._k !== key) {
      ws._k = key;
      ws.style.backgroundImage = wpn ? 'url(' + G.iconURL(wpn.base, wpn.mat) + ')' : 'none';
      ws.style.borderColor = wpn ? G.RARS[wpn.rar].c : '#453c5c';
      $('wgem').style.background = wpn ? G.MATS[wpn.mat].c[1] : 'transparent';
      $('wgem').style.borderColor = wpn ? '#1a1420' : 'transparent';
    }
    // montura (tecla F)
    const mb = G.beasts[G.beastUse.mount], ms = $('mslot'), mk = mb ? mb.sp + (mb.mythic ? 'm' : '') + (P.mounted ? '1' : '0') : '';
    if (ms._k !== mk) {
      ms._k = mk;
      ms.classList.toggle('hidden', !mb);
      if (mb) { ms.style.backgroundImage = 'url(' + beastURL(mb) + ')'; ms.style.borderColor = P.mounted ? '#7be07b' : '#453c5c'; }
    }
    // efectos temporales
    let bk = '';
    const act = [];
    for (const k in P.buffs) { const left = P.buffs[k] - G.time; if (left > 0) { act.push([k, Math.ceil(left)]); bk += k + Math.ceil(left); } }
    if (G.grave) bk += 'tumba';
    if ($('buffs')._k !== bk) {
      $('buffs')._k = bk;
      $('buffs').innerHTML = (G.grave ? '<span style="--c:#c8b0ff" title="Lo que llevabas quedó en una tumba: recógela antes de volver a morir"><i></i>Tumba pendiente</span>' : '') + act.map(function (a) { const m = Math.floor(a[1] / 60), sec = a[1] % 60; return '<span style="--c:' + G.BUFFS[a[0]].c + '" title="' + G.BUFFS[a[0]].desc + '"><i></i>' + G.BUFFS[a[0]].name + ' ' + m + ':' + (sec < 10 ? '0' : '') + sec + '</span>'; }).join('');
    }
    // la guía: el paso que toca, cómo se hace y su premio
    const gs = G.guideStep(), gel = $('guia');
    let gk = '';
    if (gs) { const pr = gs.prog ? gs.prog() : null; gk = G.codex.guide.i + (pr ? '|' + pr[0] : '') + (G.touch.using ? 't' : 'k'); }
    if (gel._k !== gk) {
      gel._k = gk;
      gel.classList.toggle('hidden', !gs);
      if (gs) { const pr = gs.prog ? gs.prog() : null; gel.innerHTML = '<small>GUÍA · ' + (G.codex.guide.i + 1) + ' de ' + G.GUIDE.length + '</small><b>' + gs.t + (pr ? ' <u>' + pr[0] + '/' + pr[1] + '</u>' : '') + '</b><span>' + G.guideHow(gs) + '</span><em>Premio: ' + G.rewTxt(gs.rew) + '</em>'; }
    }
    // desafios: icono, barra y cuanto llevas
    const ch = G.codex.ch || [];
    let ck = '';
    for (const c of ch) if (c) ck += c.kind + (c.k || '') + c.prog + '/' + c.n + ';';
    if ($('track')._k !== ck) {
      $('track')._k = ck;
      $('track').innerHTML = ch.map(function (c) {
        if (!c) return '';
        const done = c.prog >= c.n;
        return '<div class="trow' + (done ? ' done' : '') + '" title="' + G.chText(c) + '"><i style="background-image:url(' + chIcon(c) + ')"></i><div class="tbar"><div style="width:' + Math.round(100 * c.prog / c.n) + '%"></div></div><b>' + (done ? '✔' : c.prog + '/' + c.n) + '</b></div>';
      }).join('');
    }
    // barra del jefe de la arena: vida, cortes de cada ronda y qué hay que hacer ahora
    const bs = G.bossRef, bb = $('bossbar'), bon = !!bs && !bs.dead && G.wi === 2;
    if (bb._on !== bon) { bb._on = bon; bb.classList.toggle('hidden', !bon); document.body.classList.toggle('boss', bon); }
    if (bon) {
      const T = G.dun.tier || 0, gates = G.BOSS_GATES[T], state = G.bossState(bs);
      const key = bs.key + T + state + Math.round(200 * bs.hp / bs.maxHp);
      if (bb._k !== key) {
        bb._k = key;
        if (bb._id !== bs.key + T) {
          bb._id = bs.key + T;
          bb.innerHTML = '<div class="bbn"><b></b><i style="color:' + G.TIERS[T].c + '">' + G.TIERS[T].name + '</i></div><div class="bbar"><div class="bfill"></div>' + gates.map(function (g) { return '<u style="left:' + (g * 100) + '%"></u>'; }).join('') + '</div><div class="bbs"></div>';
          bb.querySelector('b').textContent = bs.def.name;
        }
        bb.querySelector('.bfill').style.width = G.clamp(100 * bs.hp / bs.maxHp, 0, 100) + '%';
        bb.querySelector('.bbs').textContent = state;
        bb.classList.toggle('open', G.bossOpen(bs));
      }
    }
    // zona y peligro: el nombre y un rombo por cada nivel de peligro
    const red = !!G.redNow, lv = G.levelAt(P.x, P.y), z = Math.ceil(lv / 2), zone = G.ZONES[z], dk = lv + '|' + G.camp.lvl + '|' + G.wi + '|' + zone.name + (red ? 'R' : '');
    const zname = z === 0 && G.wi === 0 ? G.CAMP[G.camp.lvl - 1].name : zone.name;
    if (dk !== lastDanger) {
      lastDanger = dk;
      let h = (red ? '<span class="zred">☠ ' + zname + '</span>' : zname) + '<div class="pips' + (lv === 0 ? ' safe' : '') + '">';
      for (let i = 1; i <= 8; i++) h += '<i' + (i <= lv ? ' style="background:' + ['#7be07b', '#b8e060', '#f2e04a', '#f2b23a', '#f08a3a', '#f0623a', '#e83a4a', '#c83aa0'][i - 1] + '"' : '') + '></i>';
      $('zonelabel').innerHTML = h + '</div>';
    }
    if (z !== ui.lastZone) {
      if (ui.lastZone !== -1) {
        const el = $('zone');
        el.innerHTML = '<b>' + zname + '</b><span>' + zone.sub + '</span>';
        el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
      }
      ui.lastZone = z;
    }
  };

  // --- minimapa: de cerca muestra tus alrededores; con M, el mundo entero ---
  ui.drawMini = function () {
    const cv = $('mini'), big = ui.bigMap, W = G.W, S = big ? W : 150, P = G.P, w = G.world, C = G.codex;
    if (cv.width !== S) { cv.width = S; cv.height = S; cv.classList.toggle('big', big); }
    const x = cv.getContext('2d');
    x.imageSmoothingEnabled = false;
    x.fillStyle = '#0d0b12'; x.fillRect(0, 0, S, S);
    const ox = big ? 0 : Math.round(P.x / 16 - S / 2), oy = big ? 0 : Math.round(P.y / 16 - S / 2);
    x.drawImage(G.mapC, -ox, -oy);
    // edge = si queda fuera de la vista, se dibuja pegado al borde para saber hacia donde esta
    const dot = function (px, py, c, r, edge) {
      let mx = Math.round(px / 16) - ox, my = Math.round(py / 16) - oy;
      if (mx < 0 || my < 0 || mx >= S || my >= S) { if (!edge) return; mx = G.clamp(mx, 3, S - 4); my = G.clamp(my, 3, S - 4); }
      x.fillStyle = '#0d0b12'; x.fillRect(mx - r - 1, my - r - 1, r * 2 + 3, r * 2 + 3);
      x.fillStyle = c; x.fillRect(mx - r, my - r, r * 2 + 1, r * 2 + 1);
    };
    const R = big ? 3 : 2;
    if (big) for (const c of G.chests) { if (!c.open && G.explored[Math.floor(c.y / 16) * W + Math.floor(c.x / 16)]) dot(c.x, c.y, '#c08a50', 1); }
    for (const p of w.acts) {
      if (p.act === 'travel' && p.zone) { if (C.ways && C.ways[p.id]) dot(p.x, p.y, '#7fd8f0', R - 1); }
      else if (p.act === 'portal' && (!p.req || G.bossDown())) dot(p.x, p.y, '#c070ff', R, true);
      else if ((p.act === 'rift' || p.act === 'deeper') && (!p.req || G.bossDown())) dot(p.x, p.y, '#ff5ab8', R, true);
    }
    const bi = Math.floor(w.boss.y / 16) * W + Math.floor(w.boss.x / 16);
    const seen = function (q) { return G.explored[Math.floor(q.y / 16) * W + Math.floor(q.x / 16)]; };
    for (const dn of w.dens) if (seen(dn)) dot(dn.x, dn.y, '#ff7ab0', R - 1);
    for (const q of w.acts) {
      if (q.act === 'dungeon') { if (seen(q)) dot(q.x, q.y, '#b0b0c8', R - 1); }
      else if (q.act === 'exit' && (!q.req || G.bossDown())) dot(q.x, q.y, '#fff0c0', R, true);
    }
    for (const q of (w.caves || [])) if ((C.caves || {})[q.cave]) dot(q.x, q.y, G.hasArt(q.cave) ? '#8a7a5a' : '#ffb04a', R - 1, !G.hasArt(q.cave)); // cuevas de artefacto que ya encontraste
    for (const q of (w.altars || [])) dot(q.x, q.y, '#ff5a3a', R - 1);                                   // altares de los jefes
    dot(w.boss.x, w.boss.y, '#ff5a3a', R, true); // el jefe (o el altar del jefe final) siempre se señala, para saber hacia dónde ir
    dot(w.spawn.x, w.spawn.y, '#ffd84a', R, true);
    for (const rz of (w.red || [])) { // zonas rojas: su contorno
      x.strokeStyle = 'rgba(255,70,70,0.75)'; x.lineWidth = 1;
      x.beginPath(); x.arc(rz.x / 16 - ox, rz.y / 16 - oy, rz.r / 16, 0, 6.283); x.stroke();
    }
    if (G.grave && G.grave.wi === G.wi) dot(G.grave.x, G.grave.y, ((G.time * 3) | 0) & 1 ? '#c8b0ff' : '#ffffff', R, true); // tu tumba
    const gt = G.guideTarget();
    if (gt) dot(gt.x, gt.y, ((G.time * 3) | 0) & 1 ? '#5aff8a' : '#ffffff', R, true); // hacia donde manda la guía (parpadea)
    dot(P.x, P.y, '#ffffff', R - 1);
    // sol o luna, segun la hora
    const night = G.nightK > 0.5;
    x.fillStyle = '#0d0b12'; x.beginPath(); x.arc(13, 13, 9, 0, 6.283); x.fill();
    x.fillStyle = night ? '#d8e0ff' : '#ffd84a'; x.beginPath(); x.arc(13, 13, 6, 0, 6.283); x.fill();
    if (night) { x.fillStyle = '#0d0b12'; x.beginPath(); x.arc(16, 11, 5, 0, 6.283); x.fill(); }
  };

  // --- inventario ---
  function starHTML(it) { return it.q ? '<span class="st" style="color:' + G.QC[it.q] + '">' + G.stars(it) + '</span>' : ''; }
  function cellHTML(it, src, key, up) {
    if (!it) return '<div class="cell empty" data-src="' + src + '" data-k="' + key + '"></div>';
    return '<div class="cell r' + it.rar + (it.u ? ' uq' : '') + '" data-src="' + src + '" data-k="' + key + '" style="background-image:url(' + G.iconURL(it.base, it.mat) + ')"><span class="lv">' + it.lvl + '</span>' + starHTML(it) + (up ? '<span class="up">▲</span>' : '') + '</div>';
  }
  function getItem(cell) {
    const P = G.P;
    const src = cell.dataset.src, k = cell.dataset.k;
    return src === 'eq' ? P.equip[k] : src === 'st' ? G.stash[+k] : src === 'fz' ? ui.fz[+k] : P.bag[+k];
  }
  // Qué silueta mostrar en cada espacio vacío.
  const SLOT_SIL = { arma: 'espada', mano: 'escudo', cabeza: 'casco', pecho: 'cota', guantes: 'guantes', pies: 'botas', capa: 'capa', anillo: 'anillo', amuleto: 'amuleto', talisman: 'talisman' };
  // El personaje del inventario: de frente, con el arma en la mano igual que en el juego.
  function drawDoll() {
    const cv = $('doll'), x = cv.getContext('2d'), P = G.P, img = G.spr.player.f[0], px = 16, py = 31;
    x.clearRect(0, 0, cv.width, cv.height);
    x.imageSmoothingEnabled = false;
    x.drawImage(G.spr.shadow, px - 8, py + 2, 16, 5);
    x.drawImage(img, px - img.width / 2, py + 6 - img.height);
    const w = P.equip.arma, sh = P.equip.mano;
    if (sh) x.drawImage(G.shieldSprite(sh.base, sh.mat), px - 12, py - 6);
    if (w) { const p = G.restPose(px, py, 1, 1, 0); G.drawHeld(x, w.base, w.mat, p.hx, p.hy, p.a, p.mirror, 1, G.spr.player.skin); }
  }
  ui.renderInv = function () {
    const P = G.P, S = P.stats;
    let h = '<canvas id="doll" width="38" height="42"></canvas>';
    for (const s of G.SLOTS) {
      const it = P.equip[s];
      if (it) h += '<div class="cell r' + it.rar + (it.u ? ' uq' : '') + '" data-src="eq" data-k="' + s + '" style="grid-area:' + s + ';background-image:url(' + G.iconURL(it.base, it.mat) + ')"><span class="lv">' + it.lvl + '</span>' + starHTML(it) + '</div>';
      else h += '<div class="cell empty sil" data-src="eq" data-k="' + s + '" title="' + G.SLOT_NAMES[s] + '" style="grid-area:' + s + ';background-image:url(' + G.silURL(SLOT_SIL[s]) + ')"></div>';
    }
    $('equip').innerHTML = h;
    drawDoll();
    const wpn = P.equip.arma, wb = G.baseOf(wpn);
    const dps = G.weaponDmg(wpn) * (1 + S.dmg / 100) * (wb.n || wb.hits || 1) / (wb.cd / (1 + S.spd / 100)) * (G.hasMat(wpn, 7) ? 1.25 : 1);
    const lv = Math.max(1, G.levelAt(P.x, P.y)), red = S.arm / (S.arm + 40 * G.enemyMult(lv));
    const tile = function (icon, val, label, title) { return '<div title="' + title + '"><i style="background-image:url(' + icon + ')"></i><b>' + val + '</b><span>' + label + '</span></div>'; };
    $('stats').innerHTML =
      tile(G.iconURL('espada', 0), G.fmt(dps), 'daño/s', 'Daño por segundo. Bono de daño: +' + Math.round(S.dmg) + '%') +
      tile(G.ui_icons.heart, S.maxHp, 'vida', 'Vida máxima. Regeneras ' + S.regen.toFixed(1) + ' por segundo y robas ' + Math.round(S.leech) + '% del daño') +
      tile(G.iconURL('coraza', 0), Math.round(S.arm), 'armadura', 'Armadura: en esta zona te quita ' + Math.round(red * 100) + '% del daño') +
      tile(G.iconURL('daga', 4), Math.round(S.crit) + '%', 'crítico', 'Probabilidad de golpe crítico') +
      tile(G.iconURL('cuchillas', 2), '+' + Math.round(S.spd) + '%', 'rapidez', 'Velocidad de ataque') +
      tile(G.iconURL('botas', 1), (S.mov >= 0 ? '+' : '') + Math.round(S.mov) + '%', 'paso', 'Velocidad de movimiento') +
      tile(G.iconURL('talisman', 3), '+' + Math.round(S.luck) + '%', 'suerte', 'Suerte: mejora la rareza del botín') +
      tile(G.iconURL('baston', 7), '+' + Math.round(S.power) + '%', 'poder', 'Fuerza del poder de tus materiales') +
      (S.block > 0 ? tile(G.iconURL('escudo', 0), Math.round(S.block) + '%', 'bloqueo', 'Probabilidad de que el escudo detenga un golpe por completo') : '');
    // resonancia: cuántas piezas llevas de cada material y qué bono dan
    const N = G.RESON.need, rs = (S.reson || []).filter(function (r) { return r.n >= 2; }).sort(function (a, b) { return b.n - a.n; });
    let rh = '';
    for (const r of rs) {
      const m = G.MATS[r.mat], next = r.tier < 2 ? N[r.tier] : N[1], bn = r.tier ? G.RESON.mats[r.mat][r.tier - 1] : null;
      rh += '<div class="rchip' + (r.tier ? ' on' : '') + '" style="--c:' + m.c[1] + '" title="' + m.name + ': ' + N[0] + ' piezas dan ' + G.bonusTxt(G.RESON.mats[r.mat][0]) + '; ' + N[1] + ' piezas dan ' + G.bonusTxt(G.RESON.mats[r.mat][1]) + '"><i></i><b>' + r.n + '/' + next + '</b>' + (bn ? '<span>' + G.bonusTxt(bn) + '</span>' : '<span>' + m.name + '</span>') + '</div>';
    }
    for (const st of (S.sets || [])) {
      const St = G.SETS[st.id], got = St.tiers.filter(function (t) { return st.n >= t[0]; });
      rh += '<div class="rchip on" style="--c:' + G.UCOL + '" title="' + St.name + ': ' + St.tiers.map(function (t) { return t[0] + ' piezas dan ' + G.bonusTxt(t[1]); }).join('; ') + '"><i></i><b>' + st.n + '/' + St.pieces.length + '</b><span>' + St.name + (got.length ? ' · ' + got.map(function (t) { return G.bonusTxt(t[1]); }).join(' · ') : '') + '</span></div>';
    }
    $('reson').innerHTML = rh || '<span class="dim">Resonancia: ' + N[0] + ' o ' + N[1] + ' piezas del mismo material dan un bono.</span>';
    let tn = 0;
    for (const k in G.troph) tn += G.troph[k];
    $('trophbtn').innerHTML = '<button data-act="troph"><i class="mi16" style="background-image:url(' + G.ui_icons.troph.lobo + ')"></i>Trofeos y artefactos <b>' + tn + '</b></button>';
    h = '';
    for (let i = 0; i < G.bagMax(); i++) {
      const it = P.bag[i];
      let up = false;
      if (it) { const cur = P.equip[G.BASES[it.base].slot]; up = !cur || G.itemScore(it) > G.itemScore(cur) * 1.01; }
      h += cellHTML(it, 'bag', i, up);
    }
    $('bag').innerHTML = h;
    setTxt($('bagcount'), P.bag.length + ' / ' + G.bagMax());
    $('matsrow').innerHTML = matsHTML();
    $('invbar').innerHTML = barHTML();
    $('campbar').innerHTML = G.atHome
      ? '<button data-act="pot" title="Comprar una poción"><i class="ic potion"></i>+1 · <i class="ic coin"></i>' + G.campStat('potion', 30) + '</button><button data-act="sell0" title="Vender todos los objetos comunes"><i class="sw"></i>Vender<i class="ic coin"></i></button><button data-act="sell1" title="Vender todos los objetos poco comunes"><i class="sw r1"></i>Vender<i class="ic coin"></i></button>'
      : '';
    // filtro de botín
    let f = '';
    if (G.campStat('filter')) {
      f = '<span class="dim" title="Nunca se vende algo mejor que lo que traes puesto">Vender solo al recoger:</span>';
      [['Nada', -1, '#8f88a3'], ['Comunes', 0, G.RARS[0].c], ['+ Poco comunes', 1, G.RARS[1].c], ['+ Raros', 2, G.RARS[2].c]].forEach(function (o) {
        f += '<button data-fs="' + o[1] + '" class="chipb' + (G.opts.autoSell === o[1] ? ' on' : '') + '" style="--c:' + o[2] + '">' + o[0] + '</button>';
      });
    } else f = '<span class="dim">Filtro de botín: se desbloquea al subir el campamento a nivel 2 en el ayuntamiento.</span>';
    $('filter').innerHTML = f;
  };

  ui.afterInvChange = function () {
    G.calcStats(); G.buildPlayerSprite(); ui.renderInv(); $('tip').classList.add('hidden'); G.save();
  };

  G.upgradeItem = function (it) {
    const P = G.P;
    if (!G.atHome) { G.toast('Solo la herrera del campamento puede subir de nivel un objeto.', 2500); return; }
    if (it.lvl >= 8) { G.toast('Ese objeto ya está al nivel máximo.', 2500); return; }
    const cost = G.upgradeCost(it);
    if (P.gold < cost) { G.toast('Te faltan ' + G.fmt(cost - P.gold) + ' de oro.', 2500); return; }
    P.gold -= cost; it.lvl++;
    G.toast('<b style="color:' + G.RARS[it.rar].c + '">' + G.itemName(it) + '</b> subió a nivel ' + it.lvl + '.');
  };

  function sellItem(i) {
    const P = G.P, it = P.bag[i];
    if (!it) return 0;
    const v = G.itemValue(it);
    P.gold += v; P.bag.splice(i, 1);
    return v;
  }

  function invAct(act, src, k) {
    const P = G.P, it = src === 'eq' ? P.equip[k] : P.bag[+k];
    if (!it) return;
    if (act === 'up') G.upgradeItem(it);
    else if (act === 'use' && src === 'bag') {
      const i = +k, slot = G.BASES[it.base].slot, old = P.equip[slot];
      P.equip[slot] = it;
      if (old) P.bag[i] = old; else P.bag.splice(i, 1);
    } else if (act === 'use') {
      if (P.bag.length >= G.bagMax()) { G.toast('Mochila llena.', 2000); return; }
      P.bag.push(it); delete P.equip[k];
    } else if (act === 'sell' && src === 'bag') {
      if (G.atHome) G.toast('Vendido por ' + G.fmt(sellItem(+k)) + ' de oro.', 1800);
      else { P.bag.splice(+k, 1); G.loot.push({ x: P.x, y: P.y + 2, item: it, t: 0, delay: 2.5 }); }
    }
    ui.afterInvChange();
  }
  // En celular no hay clic derecho ni Shift: al tocar un objeto sale su ficha con botones.
  function showSheet(c, it) {
    const tip = $('tip'), src = c.dataset.src, k = c.dataset.k, d = ' data-src="' + src + '" data-k="' + k + '"';
    let h = G.tipHTML(it, '') + '<div class="sheetb"><button data-act="use"' + d + ' class="primary">' + (src === 'bag' ? 'Equipar' : 'Quitar') + '</button>';
    if (src === 'bag') h += '<button data-act="sell"' + d + '>' + (G.atHome ? 'Vender' : 'Soltar') + '</button>';
    if (G.atHome && it.lvl < 8) h += '<button data-act="up"' + d + '>Subir nivel · ' + G.fmt(G.upgradeCost(it)) + '</button>';
    tip.innerHTML = h + '<button data-act="x">Cerrar</button></div>';
    tip.className = 'sheet';
  }
  function onInvClick(ev) {
    if (barClick(ev)) { $('invbar').innerHTML = barHTML(); G.save(); return; }
    if (ev.target.closest('#trophbtn button')) { ui.show('troph'); return; }
    const P = G.P, btn = ev.target.closest('button');
    if (btn) {
      const act = btn.dataset.act;
      if (btn.dataset.fs !== undefined) { G.opts.autoSell = +btn.dataset.fs; ui.afterInvChange(); return; }
      if (act === 'pot') {
        const price = G.campStat('potion', 30);
        if (P.gold < price) G.toast('Te falta oro para la poción.', 2000);
        else { P.gold -= price; P.potions++; }
      } else if (act === 'sell0' || act === 'sell1') {
        const rar = act === 'sell0' ? 0 : 1;
        let total = 0, n = 0;
        for (let i = P.bag.length - 1; i >= 0; i--) if (P.bag[i].rar === rar) { total += sellItem(i); n++; }
        G.toast(n ? 'Vendiste ' + n + ' objetos por ' + G.fmt(total) + ' de oro.' : 'No traes objetos de esa rareza.', 2500);
      }
      ui.afterInvChange();
      return;
    }
    const c = ev.target.closest('.cell');
    if (!c) return;
    const it = getItem(c);
    if (!it) return;
    if (G.touch.using) { showSheet(c, it); return; }
    if (ev.shiftKey) { G.upgradeItem(it); ui.afterInvChange(); return; }
    if (c.dataset.src === 'bag') {
      const i = +c.dataset.k, slot = G.BASES[it.base].slot, old = P.equip[slot];
      P.equip[slot] = it;
      if (old) P.bag[i] = old; else P.bag.splice(i, 1);
    } else {
      if (P.bag.length >= G.bagMax()) { G.toast('Mochila llena.', 2000); return; }
      P.bag.push(it); delete P.equip[c.dataset.k];
    }
    ui.afterInvChange();
  }
  function onInvContext(ev) {
    ev.preventDefault();
    const P = G.P, c = ev.target.closest('.cell');
    if (!c || c.dataset.src !== 'bag') return;
    const i = +c.dataset.k, it = P.bag[i];
    if (!it) return;
    if (G.atHome) {
      const v = sellItem(i);
      G.toast('Vendido por ' + G.fmt(v) + ' de oro.', 1800);
    } else {
      P.bag.splice(i, 1);
      G.loot.push({ x: P.x, y: P.y + 2, item: it, t: 0, delay: 2.5 });
    }
    ui.afterInvChange();
  }
  function onInvMove(ev) {
    if (G.touch.using) return;
    const tip = $('tip'), c = ev.target.closest('.cell');
    const it = c ? getItem(c) : null;
    if (!it) { tip.classList.add('hidden'); return; }
    if (tip._cell !== c || tip.classList.contains('hidden')) { tip._cell = c; tip.innerHTML = G.tipHTML(it, c.dataset.src === 'fz' ? '' : c.dataset.src); tip.classList.remove('hidden'); }
    const w = tip.offsetWidth, hh = tip.offsetHeight;
    let x = ev.clientX + 16, y = ev.clientY + 12;
    if (x + w > innerWidth - 8) x = ev.clientX - w - 12;
    if (y + hh > innerHeight - 8) y = innerHeight - hh - 8;
    tip.style.left = Math.max(4, x) + 'px'; tip.style.top = Math.max(4, y) + 'px';
  }

  // --- baúl ---
  ui.renderStash = function () {
    const P = G.P, upOf = function (it) { const cur = P.equip[G.BASES[it.base].slot]; return !cur || G.itemScore(it) > G.itemScore(cur) * 1.01; };
    let h = '';
    for (let i = 0; i < G.stashMax(); i++) { const it = G.stash[i]; h += cellHTML(it, 'st', i, it ? upOf(it) : false); }
    $('stgrid').innerHTML = h;
    h = '';
    for (let i = 0; i < G.bagMax(); i++) { const it = P.bag[i]; h += cellHTML(it, 'bagst', i, it ? upOf(it) : false); }
    $('stbaggrid').innerHTML = h;
    setTxt($('stcount'), G.stash.length + ' / ' + G.stashMax());
    setTxt($('stbag'), P.bag.length + ' / ' + G.bagMax());
  };
  function afterStash() { ui.renderStash(); $('tip').classList.add('hidden'); G.save(); }
  function onStashClick(ev) {
    const P = G.P, btn = ev.target.closest('button');
    if (btn) {
      if (btn.dataset.act === 'allin') {
        let n = 0;
        while (P.bag.length && G.stash.length < G.stashMax()) { G.stash.push(P.bag.shift()); n++; }
        if (P.bag.length) G.toast('El baúl está lleno. Mejora el campamento para agrandarlo.', 2500);
      } else if (btn.dataset.act === 'sortst') {
        G.stash.sort(function (a, b) { return b.rar - a.rar || G.BASE_KEYS.indexOf(a.base) - G.BASE_KEYS.indexOf(b.base) || a.mat - b.mat || b.lvl - a.lvl; });
      }
      afterStash();
      return;
    }
    const c = ev.target.closest('.cell');
    if (!c) return;
    const it = getItem(c), i = +c.dataset.k;
    if (!it) return;
    if (c.dataset.src === 'st') {
      if (P.bag.length >= G.bagMax()) { G.toast('Mochila llena.', 2000); return; }
      G.stash.splice(i, 1); P.bag.push(it);
    } else {
      if (G.stash.length >= G.stashMax()) { G.toast('El baúl está lleno. Mejora el campamento para agrandarlo.', 2500); return; }
      P.bag.splice(i, 1); G.stash.push(it);
    }
    afterStash();
  }
  function onStashContext(ev) {
    ev.preventDefault();
    const c = ev.target.closest('.cell');
    if (!c) return;
    const it = getItem(c), list = c.dataset.src === 'st' ? G.stash : G.P.bag;
    if (!it) return;
    const v = G.itemValue(it);
    G.P.gold += v; list.splice(+c.dataset.k, 1);
    G.toast('Vendido por ' + G.fmt(v) + ' de oro.', 1800);
    afterStash();
  }

  // --- herrera: fusionar 3 iguales y subir de nivel con oro ---
  ui.fz = [];
  ui.renderForge = function () {
    const P = G.P, groups = ui.fgroups = G.fuseGroups();
    ui.fz = [];
    const cell = function (it, lvl) { // casilla solo para ver; lvl = nivel a mostrar
      ui.fz.push(it);
      return '<div class="cell r' + it.rar + '" data-src="fz" data-k="' + (ui.fz.length - 1) + '" style="background-image:url(' + G.iconURL(it.base, it.mat) + ')"><span class="lv">' + (lvl || it.lvl) + '</span></div>';
    };
    let h = '<div class="ptitle"><span>' + img(G.spr.npc.herrera.f[0].toDataURL(), 'en') + ' Herrera</span><span class="keys">Esc para cerrar</span></div>';
    h += '<h3>Fusionar 3 iguales' + (groups.length ? ' <button data-act="fuseall">Fusionar todo</button>' : '') + '</h3>';
    h += '<p class="dim">Tres objetos del mismo tipo, material y nivel se vuelven uno del siguiente nivel. Se conserva el mejor de los tres, con su rareza y sus atributos. Cuenta lo de tu mochila y lo del baúl.' + (G.campStat('fuseUp', 0) ? ' Hay ' + Math.round(G.campStat('fuseUp', 0) * 100) + '% de probabilidad de que suba de rareza.' : '') + '</p>';
    if (!groups.length) h += '<p class="fnone">Ahora no tienes tres iguales.</p>';
    else {
      h += '<div class="flist">';
      groups.forEach(function (g, i) {
        const k = g.keep.it;
        h += '<div class="frow">' + cell(g.fodder[0].it) + cell(g.fodder[1].it) + cell(k) + '<b class="arrow">➜</b>' + cell(k, k.lvl + 1) +
          '<div class="fname"><b style="color:' + G.RARS[k.rar].c + '">' + G.itemName(k) + '</b><small>tienes ' + g.n + ' de nivel ' + k.lvl + '</small></div>' +
          '<button data-act="fuse" data-i="' + i + '">Fusionar</button></div>';
      });
      h += '</div>';
    }
    for (const sid in G.SETS) h += setHTML(sid);
    h += '<h3>Subir de nivel con oro</h3><div class="uplist">';
    for (const s of G.SLOTS) {
      const it = P.equip[s];
      if (!it) continue;
      const cost = G.upgradeCost(it), max = it.lvl >= 8;
      h += '<div class="uprow">' + cell(it) + (max ? '<span class="dim">nivel máximo</span>'
        : '<button data-act="up" data-k="' + s + '"' + (P.gold < cost ? ' class="off"' : '') + '>' + it.lvl + ' ➜ ' + (it.lvl + 1) + '<br><i class="ic coin"></i>' + G.fmt(cost) + '</button>') + '</div>';
    }
    h += '</div><p class="dim">Aquí salen los objetos que traes puestos. Los de la mochila se suben ' + K('con Shift + clic en el inventario', 'tocándolos en la mochila, con el botón Subir nivel') + '.</p>';
    $('forge').innerHTML = h;
  };
  // Las seis piezas de la armadura de un jefe final: cuáles ya se pueden forjar y cuánto cuestan.
  function setHTML(sid) {
    const St = G.SETS[sid], top = G.setTier(sid), B = G.BOSSES[St.boss], have = ((G.P.stats.sets || []).filter(function (q) { return q.id === sid; })[0] || { n: 0 }).n;
    let h = '<h3 style="color:' + G.UCOL + '">' + St.name + ' <small class="dim">la desbloquea vencer a ' + B.name + '</small></h3><div class="setlist">';
    for (const k of St.pieces) {
      const U = G.UNIQUES[k], t = G.pieceTier(sid, k), open = top >= t, c = G.pieceCost(sid, k), can = G.canForgePiece(sid, k);
      h += '<div class="setp' + (open ? '' : ' lock') + '"><i class="mi" style="background-image:url(' + (open ? G.iconURL(U.base, U.mat) : G.silURL(U.base)) + ')"></i><b>' + U.name + '</b>';
      if (!open) h += '<span class="dim">Vence a ' + B.name + ' en <b style="color:' + G.TIERS[t].c + '">' + G.TIERS[t].name.toLowerCase() + '</b></span>';
      else {
        h += '<span class="scost"><i class="ic coin"></i>' + G.fmt(c.gold);
        for (const e in c.ess) h += '<em class="' + (G.trophN(e) >= c.ess[e] ? '' : 'no') + '" title="' + G.TROPHIES[e].name + '"><i style="background-image:url(' + G.ui_icons.troph[e] + ')"></i>' + G.trophN(e) + '/' + c.ess[e] + '</em>';
        h += '</span><button data-act="piece" data-set="' + sid + '" data-k="' + k + '"' + (can ? '' : ' class="off"') + '>Forjar</button>';
      }
      h += '</div>';
    }
    h += '</div><p class="dim">' + St.tiers.map(function (t) { return '<b' + (have >= t[0] ? ' style="color:' + G.UCOL + '"' : '') + '>' + t[0] + ' piezas:</b> ' + G.bonusTxt(t[1]); }).join(' · ') + '. Cada pieza sale con atributos distintos: puedes forjarla varias veces. Las esencias las sueltan los tres jefes.</p>';
    return h;
  }
  function doFuse(g) {
    const r = G.fuse(g);
    G.lootCard(r.it, false, false, false, r.up ? 'FUSIÓN · SUBIÓ DE RAREZA' : 'FUSIÓN');
  }
  function onForgeClick(ev) {
    const P = G.P, btn = ev.target.closest('button');
    if (!btn) return;
    const act = btn.dataset.act;
    if (act === 'fuse') doFuse(ui.fgroups[+btn.dataset.i]);
    else if (act === 'fuseall') { for (let n = 0; n < 300; n++) { const g = G.fuseGroups(); if (!g.length) break; doFuse(g[0]); } }
    else if (act === 'up') { G.upgradeItem(P.equip[btn.dataset.k]); G.calcStats(); }
    else if (act === 'piece') { const it = G.forgePiece(btn.dataset.set, btn.dataset.k); if (it) G.lootCard(it, true, false, false, 'FORJADA'); else if (P.bag.length >= G.bagMax()) G.toast('Tu mochila está llena.', 2500); }
    ui.renderForge(); $('tip').classList.add('hidden'); G.save();
  }

  // --- ayuntamiento: subir de nivel el campamento ---
  ui.renderTown = function () {
    const P = G.P, lvl = G.camp.lvl, cur = G.CAMP[lvl - 1], next = G.CAMP[lvl];
    let h = '<div class="ptitle">Ayuntamiento <span class="keys">Esc para cerrar</span></div><div class="twrap"><div class="tleft">' +
      '<i class="thall" style="background-image:url(' + G.ui_icons.hall[G.hallTier()] + ')"></i><b class="tname">' + cur.name + '</b><span class="dim">nivel ' + lvl + ' de ' + G.CAMP.length + '</span><div class="pips tp">';
    for (let i = 1; i <= G.CAMP.length; i++) h += '<i' + (i <= lvl ? ' style="background:#f2c230"' : '') + '></i>';
    h += '</div>';
    if (next) {
      const miss = next.cost - P.gold, okM = !next.mats || G.canPay(next.mats);
      h += '<button data-act="townup" class="primary' + (miss > 0 || !okM ? ' off' : '') + '">Mejorar a ' + next.name + '<br><i class="ic coin"></i>' + G.fmt(next.cost) + '</button>' + (next.mats ? '<div class="costrow">' + costHTML(next.mats) + '</div>' : '') + (miss > 0 ? '<span class="dim">Te faltan ' + G.fmt(miss) + ' de oro</span>' : '');
    } else h += '<b style="color:#ffd84a">Nivel máximo</b>';
    h += '</div><div class="tright"><h3>Edificios <small class="dim">se mejoran por separado; el nivel del campamento marca hasta dónde</small></h3><div class="blds">';
    for (const k of G.BUILD_KEYS) {
      const B = G.BUILD[k], i = G.build[k], n = G.buildNext(k), top = B.lv.length - 1;
      h += '<div class="bld"><i class="bimg" style="background-image:url(' + G.ui_icons.build[k][i] + ')"></i><div class="binfo"><b>' + B.name + '</b><span class="dim">' + B.lv[i].name + '</span><div class="pips bp">';
      for (let j = 1; j <= top; j++) h += '<i' + (j <= i ? ' style="background:#f2c230"' : '') + '></i>';
      h += '</div><small>' + (i || !B.zero ? 'Ahora: ' + G.buildTxt(k, i) : B.what) + '</small>';
      if (!n) h += '<small class="mx">Al máximo</small>';
      else {
        h += '<small class="nx">➜ <b>' + n.name + ':</b> ' + G.buildTxt(k, i + 1) + '</small>';
        if (lvl < n.need) h += '<span class="lockt">Pide campamento nivel ' + n.need + ' (' + G.CAMP[n.need - 1].name + ')</span>';
        else h += '<div class="bbuy"><button data-act="build" data-k="' + k + '"' + (G.canBuild(k) ? '' : ' class="off"') + '>Mejorar · <i class="ic coin"></i>' + G.fmt(n.cost) + '</button>' + (n.mats ? '<span class="costrow">' + costHTML(n.mats) + '</span>' : '') + '</div>';
      }
      h += '</div></div>';
    }
    h += '</div><h3>Niveles del campamento</h3>';
    G.CAMP.forEach(function (c, i) {
      const st = i < lvl ? 'on' : i === lvl ? 'next' : 'lock';
      h += '<div class="tlvl ' + st + '"><b>' + (i + 1) + ' · ' + c.name + '</b>' + (i >= lvl ? '<span><i class="ic coin"></i>' + G.fmt(c.cost) + (c.mats ? ' + recursos' : '') + '</span>' : '<span class="ok">✔</span>') + '<ul>';
      for (const p of c.perks) h += '<li>' + p + '</li>';
      const opens = [];
      for (const k of G.BUILD_KEYS) for (const L of G.BUILD[k].lv) if (L.need === i + 1) opens.push(L.name);
      if (opens.length) h += '<li>Permite construir: ' + opens.join(', ').toLowerCase() + '</li>';
      h += '</ul></div>';
    });
    $('town').innerHTML = h + '</div></div>';
  };
  function onTownClick(ev) {
    const btn = ev.target.closest('button');
    if (btn && btn.dataset.act === 'build') { G.upgradeBuild(btn.dataset.k); ui.renderTown(); return; }
    if (!btn || btn.dataset.act !== 'townup') return;
    const P = G.P, next = G.CAMP[G.camp.lvl];
    if (!next) return;
    if (P.gold < next.cost) { G.toast('Te faltan ' + G.fmt(next.cost - P.gold) + ' de oro.', 2500); return; }
    if (next.mats && !G.canPay(next.mats)) { G.toast('Te faltan recursos: se juntan talando árboles y picando rocas.', 3000); return; }
    if (next.mats) G.pay(next.mats);
    P.gold -= next.cost; G.camp.lvl++;
    if (G.sfx) G.sfx('level');
    G.banner(next.name.toUpperCase(), 'Tu campamento subió a nivel ' + G.camp.lvl, 'gold');
    G.burst(P.x, P.y - 6, '#ffd84a', 30, 100);
    ui.renderTown(); G.save();
  }

  // --- recursos y costos como iconos ---
  function matsHTML() {
    let h = '';
    for (const k of G.MATL_KEYS) h += '<span class="mat' + (G.matN(k) ? '' : ' zero') + '" title="' + G.MATL[k].name + ' — ' + G.MATL[k].from + '"><i style="background-image:url(' + G.ui_icons.mat[k] + ')"></i>' + G.matN(k) + '</span>';
    return h;
  }
  function costHTML(cost) {
    let h = '';
    for (const k in cost) h += '<span class="mat' + (G.matN(k) >= cost[k] ? '' : ' lack') + '" title="' + G.MATL[k].name + ': tienes ' + G.matN(k) + '"><i style="background-image:url(' + G.ui_icons.mat[k] + ')"></i>' + cost[k] + '</span>';
    return h || '<span class="dim">gratis</span>';
  }
  const beastURLs = {};
  function beastURL(b) { const k = b.sp + (b.mythic ? '_m' : '_d'); if (!beastURLs[k]) beastURLs[k] = G.spr.en[k].f[0].toDataURL(); return beastURLs[k]; }
  function chIcon(c) {
    switch (c.kind) {
      case 'kill': return enemyURL(c.k);
      case 'zone': return G.iconURL('espada', 0);
      case 'elite': return G.iconURL('yelmo', 4);
      case 'chest': case 'ruin': return G.ui_icons.chest;
      case 'rare': return G.iconURL('anillo', c.rar === 3 ? 5 : 6);
      case 'fuse': return G.iconURL('martillo', 0);
      case 'tame': return G.ui_icons.den;
      case 'dungeon': return G.ui_icons.cave;
      case 'gather': return G.ui_icons.mat.madera;
    }
    return G.ui_icons.coin;
  }

  // --- tablero de desafíos ---
  ui.renderBoard = function () {
    const C = G.codex, P = G.P;
    G.ensureChallenges();
    let h = '<div class="ptitle">Desafíos <span class="keys">Esc para cerrar</span></div><div class="chlist">';
    C.ch.forEach(function (c, i) {
      const done = c.prog >= c.n;
      h += '<div class="chcard' + (done ? ' done' : '') + '"><small>' + ['Fácil', 'Medio', 'Difícil'][c.slot] + '</small><i class="chi" style="background-image:url(' + chIcon(c) + ')"></i>' +
        '<b>' + G.chText(c) + '</b><div class="tbar"><div style="width:' + Math.round(100 * c.prog / c.n) + '%"></div></div><span class="dim">' + c.prog + ' / ' + c.n + '</span>' +
        '<div class="rew"><span><i class="ic coin"></i>' + G.fmt(c.gold) + '</span><span>+' + G.fmt(c.xp) + ' exp</span><span style="color:' + G.RARS[c.rarMin].c + '">Objeto ' + G.RARS[c.rarMin].name + ' o mejor</span>' + (c.pot ? '<span><i class="ic potion"></i>+1</span>' : '') + '</div>' +
        (done ? '<button class="primary" data-act="claim" data-i="' + i + '">Cobrar</button>' : '<button data-act="reroll" data-i="' + i + '"' + (P.gold < G.rerollCost() ? ' class="off"' : '') + '>Cambiar · <i class="ic coin"></i>' + G.fmt(G.rerollCost()) + '</button>') + '</div>';
    });
    h += '</div><p class="dim">Desafíos cumplidos: <b>' + (C.chDone || 0) + '</b>. Cada 5 hay un objeto Épico de regalo. El avance también se ve bajo el minimapa.</p>';
    $('board').innerHTML = h;
  };
  function onBoardClick(ev) {
    const btn = ev.target.closest('button');
    if (!btn) return;
    if (btn.dataset.act === 'claim') G.claimChallenge(+btn.dataset.i);
    else if (btn.dataset.act === 'reroll') G.rerollChallenge(+btn.dataset.i);
    ui.renderBoard(); G.save();
  }

  // --- establo ---
  ui.renderStable = function () {
    const P = G.P;
    let h = '<div class="ptitle"><span>Establo <small class="dim">' + G.beasts.length + ' / ' + G.stableMax() + '</small></span><span class="keys">Esc para cerrar</span></div>';
    h += '<p class="dim">Solo se doman las bestias de <b>guarida</b>: las de nombre en rosa, custodiadas por su manada. Bájale la vida a menos de ' + Math.round(G.TAME_HP * 100) + '% (le sale un corazón y se pone lenta), acércate y ' + K('presiona E', 'toca el botón dorado') + ' con su comida. ' + K('Con <b>F</b> montas y desmontas.', 'Montas y desmontas tocando la casilla de la bestia, abajo.') + '</p>';
    if (!G.beasts.length) h += '<p class="fnone">Todavía no has domado ninguna bestia.</p>';
    h += '<div class="blist">';
    G.beasts.forEach(function (b, i) {
      const d = G.BEASTS[b.sp], dmg = Math.round(9 * d.atk * b.mult * (b.mythic ? 1.6 : 1) * (1 + P.lvl * 0.02));
      h += '<div class="brow' + (b.mythic ? ' myth' : '') + '"><i class="bi" style="background-image:url(' + beastURL(b) + ')"></i><div class="fname"><b' + (b.mythic ? ' style="color:#ffd84a"' : '') + '>' + (b.mythic ? '✦ ' : '') + G.beastName(b) + '</b>' +
        '<small>Montura: +' + (d.mount + (b.mythic ? 15 : 0)) + '% de velocidad · Compañero: ' + dmg + ' de daño cada ' + d.cd + ' s</small></div>' +
        '<button data-act="mount" data-i="' + i + '"' + (G.beastUse.mount === i ? ' class="on"' : '') + '>Montura</button>' +
        '<button data-act="comp" data-i="' + i + '"' + (G.beastUse.comp === i ? ' class="on"' : '') + '>Compañero</button>' +
        '<button data-act="free" data-i="' + i + '">Liberar</button></div>';
    });
    h += '</div><h3>Qué come cada bestia</h3><div class="foods">';
    for (const k in G.BEASTS) { const d = G.BEASTS[k]; h += '<span><i class="bi sm" style="background-image:url(' + G.spr.en[k + '_d'].f[0].toDataURL() + ')"></i>' + d.den + ' <i class="mi16" style="background-image:url(' + G.ui_icons.mat[d.food] + ')"></i> ' + Math.round(d.chance * 100) + '%</span>'; }
    h += '</div><p class="dim">El porcentaje es la probabilidad de cada intento. El manjar la duplica, y es lo único que acepta una bestia mítica (una de cada ' + G.MYTHIC_ODDS + ' de guarida).</p>';
    $('stable').innerHTML = h;
  };
  function onStableClick(ev) {
    const btn = ev.target.closest('button');
    if (!btn) return;
    const i = +btn.dataset.i, act = btn.dataset.act;
    if (act === 'mount' || act === 'comp') G.setBeastUse(act, i);
    else if (act === 'free') { if (btn._sure) G.releaseBeast(i); else { btn._sure = true; btn.textContent = '¿Seguro?'; return; } }
    ui.renderStable(); G.save();
  }

  // --- tu casa: recetas, mejoras, descanso y huerto ---
  // La barra de consumibles y todo lo que traes: tocar uno lo pone o lo quita de la barra.
  function barHTML() {
    let h = '<div class="cbar"><div>';
    for (let i = 0; i < G.BAR_N; i++) {
      const id = G.bar[i], n = id ? G.consN(id) : 0;
      h += '<span class="cs' + (id ? (n ? '' : ' zero') : ' empty') + '"' + (id ? ' data-act="barpin" data-id="' + id + '" title="' + G.CONS[id].name + ' — ' + G.CONS[id].desc + '"' : '') + '>' + (id ? '<i style="background-image:url(' + G.ui_icons.cons[id] + ')"></i><b>' + n + '</b>' : '') + '<kbd class="keys">' + (i + 1) + '</kbd></span>';
    }
    h += '</div><span class="sep"></span><div>';
    let any = false;
    for (const id in G.CONS) {
      if (G.bar.indexOf(id) >= 0 || !G.consN(id)) continue;
      any = true;
      h += '<span class="cs" data-act="barpin" data-id="' + id + '" title="' + G.CONS[id].name + ' — ' + G.CONS[id].desc + '"><i style="background-image:url(' + G.ui_icons.cons[id] + ')"></i><b>' + G.consN(id) + '</b></span>';
    }
    h += '</div><small>' + (any || G.bar.some(function (v) { return v; }) ? 'Tu barra · ' + K('clic en', 'toca') + ' uno para ponerlo o quitarlo' : 'Tu barra · aquí se guarda lo que cocines en tu casa') + '</small></div>';
    return h;
  }
  function barClick(ev) {
    const el = ev.target.closest('[data-act=barpin]');
    if (!el) return false;
    G.pinCons(el.dataset.id);
    return true;
  }
  ui.renderHome = function () {
    const H = G.home, casa = G.HOME.casa[H.casa - 1], nc = G.homeNext('casa');
    let h = '<div class="ptitle">Tu casa <span class="keys">Esc para cerrar</span></div><div class="matsrow big">' + matsHTML() + '</div>' + barHTML() + '<div class="hwrap"><div class="hcol"><h3>Recetas <small class="dim">lo que hagas se guarda</small></h3><div class="rlist">';
    let grp = -1;
    for (const r of G.RECIPES) {
      const cost = G.recipeCost(r), cid = r.give.cons;
      if (r.grp !== grp) { grp = r.grp; h += '<div class="rgrp">' + G.RECIPE_GRPS[grp] + '</div>'; }
      h += '<div class="rrow">' + (cid ? '<i class="ri" style="background-image:url(' + G.ui_icons.cons[cid] + ')"></i>' : '') + '<div class="fname"><b>' + r.name + (cid && G.consN(cid) ? '<span class="have">tienes ' + G.consN(cid) + '</span>' : '') + '</b><small>' + r.desc + '</small></div><div class="costrow">' + costHTML(cost) + '</div><button data-act="craft" data-id="' + r.id + '"' + (G.canPay(cost) ? '' : ' class="off"') + '>Hacer</button></div>';
    }
    h += '</div></div><div class="hcol"><h3>' + casa.name + ' <small class="dim">nivel ' + H.casa + ' de ' + G.HOME.casa.length + '</small></h3>';
    if (G.homeStat('casa', 'rest', false)) h += '<button data-act="rest">Descansar <small>(te cura y da +20% de experiencia por 10 minutos)</small></button>';
    if (nc) h += '<div class="upg"><b>Mejorar a ' + nc.name + '</b><ul><li>' + nc.perks.join('</li><li>') + '</li></ul><div class="costrow">' + costHTML(nc.cost) + '</div><button data-act="upcasa"' + (G.canPay(nc.cost) ? '' : ' class="off"') + '>Mejorar</button></div>';
    else h += '<p class="dim">Tu casa ya está al máximo.</p>';
    h += farmHTML();
    h += '</div></div>';
    $('home').innerHTML = h;
  };
  function onHomeClick(ev) {
    if (barClick(ev)) { ui.renderHome(); G.save(); return; }
    const btn = ev.target.closest('[data-act]');
    if (!btn) return;
    const act = btn.dataset.act, i = +btn.dataset.i;
    if (act === 'craft') G.craft(btn.dataset.id);
    else if (act === 'rest') G.rest();
    else if (act === 'upcasa') G.upgradeHome('casa');
    else if (act === 'uphuerto') G.upgradeHome('huerto');
    else if (act === 'upcorral') G.upgradeHome('corral');
    else if (act === 'plant') G.plant(i, btn.dataset.c);
    else if (act === 'harvest') G.harvestPlot(i);
    else if (act === 'clear') G.home.plots[i] = null;
    else if (act === 'harvestall') G.harvestAll();
    ui.renderHome(); G.save();
  }

  // --- viaje rápido ---
  ui.renderTravel = function () {
    const W = G.W, dests = ui.dests = G.travelDests(), other = G.wi === 0 ? 1 : 0, canCross = G.wi === 1 || !!(G.codex.boss && G.codex.boss.jefe);
    let h = '<div class="ptitle"><span>Viajar <small class="dim">' + G.WORLDS[G.wi].name + '</small></span><span class="keys">Esc para cerrar</span></div><div class="twrap"><div class="tmap"><canvas id="tmapc" width="' + W + '" height="' + W + '"></canvas>';
    dests.forEach(function (d, i) { h += '<button class="tdot' + (d.home ? ' home' : '') + '" data-i="' + i + '" style="left:' + (d.p.x / (W * 16) * 100) + '%;top:' + (d.p.y / (W * 16) * 100) + '%" title="' + d.name + '"></button>'; });
    h += '</div><div class="tlist"><p class="dim">Las fogatas de viajero (llama azul) están junto a los caminos, al entrar a cada zona. Se encienden al pasar junto a ellas.</p>';
    dests.forEach(function (d, i) { h += '<button data-i="' + i + '"><i class="tdoti' + (d.home ? ' home' : '') + '"' + (d.test ? ' style="background:#ff5a3a"' : '') + '></i>' + d.name + '</button>'; });
    if (dests.length < 2) h += '<p class="fnone">Aún no has encendido ninguna fogata de viajero.</p>';
    if (canCross) h += '<button data-world="' + other + '" class="wbtn"><i class="mi16" style="background-image:url(' + G.ui_icons.portal + ')"></i>' + (other ? 'Cruzar a ' : 'Volver a ') + G.WORLDS[other].name + '</button>';
    $('travel').innerHTML = h + '</div></div>';
    const x = $('tmapc').getContext('2d');
    x.drawImage(G.mapC, 0, 0);
    x.fillStyle = '#ffffff'; x.fillRect(Math.round(G.P.x / 16) - 2, Math.round(G.P.y / 16) - 2, 5, 5);
  };
  function onTravelClick(ev) {
    const btn = ev.target.closest('button');
    if (!btn) return;
    if (btn.dataset.world !== undefined) { G.goWorld(+btn.dataset.world); return; }
    const d = ui.dests[+btn.dataset.i];
    if (d) G.travelTo(d.p);
  }

  // --- La Grieta: elegir a qué profundidad entrar ---
  ui.renderRift = function () {
    const C = G.codex, R = G.RIFT, rec = C.rift || 0, max = G.riftMax(), opts = [];
    for (let d = 1; d <= max; d += R.bossEvery) opts.push(d); // 1, 6, 11...: justo después de cada jefe
    if (opts[opts.length - 1] !== max) opts.push(max);
    let h = '<div class="ptitle"><span>' + img(G.ui_icons.rift, 'big') + ' La Grieta</span><span class="keys">Esc para cerrar</span></div>' +
      '<div class="rhead"><div><b>' + rec + '</b><span>tu récord</span></div><div><b>× ' + num(G.riftMult(max)) + '</b><span>fuerza en la ' + max + '</span></div><div><b>' + G.UNIQ_KEYS.filter(function (k) { return (C.uniq || {})[k]; }).length + ' / ' + G.UNIQ_KEYS.length + '</b><span>únicos</span></div></div>' +
      '<p class="dim">Un calabozo sin fondo. Cada profundidad es más fuerte que la anterior y al vencer a su guardián puedes bajar a la siguiente sin salir. Cada ' + R.bossEvery + ' te espera un jefe. Entre más hondo, mejor botín y más probable un objeto único.</p><div class="rlist">';
    for (const d of opts.slice(-8).reverse()) {
      const q = G.riftQ(d), boss = d % R.bossEvery === 0;
      h += '<button data-d="' + d + '"' + (d === max ? ' class="primary"' : '') + '><b>Profundidad ' + d + '</b><span>enemigos × ' + num(G.riftMult(d)) + (boss ? ' · jefe' : '') + '</span><span>' +
        '<i style="color:' + G.QC[1] + '">★ ' + Math.round((q[0] - q[1]) * 100) + '%</i>' + (q[1] ? ' <i style="color:' + G.QC[2] + '">★★ ' + Math.round((q[1] - q[2]) * 100) + '%</i>' : '') + (q[2] ? ' <i style="color:' + G.QC[3] + '">★★★ ' + Math.round(q[2] * 100) + '%</i>' : '') + '</span></button>';
    }
    $('rift').innerHTML = h + '</div>';
  };
  function onRiftClick(ev) {
    const btn = ev.target.closest('button');
    if (!btn || btn.dataset.d === undefined) return;
    const p = G.world.acts.find(function (q) { return q.act === 'rift'; });
    if (p) G.enterRift(+btn.dataset.d, p);
  }

  // --- altar de invocación: qué pide el jefe en cada dificultad y qué da ---
  ui.showAltar = function (p) {
    ui.altarP = p;
    ui.altarTier = G.clamp(G.headTier(p.boss) + 1, 0, 2); // la primera dificultad que todavía no vences
    ui.show('altar');
  };
  function rewardTxt(id, T) {
    const B = G.BOSSES[id], R = G.bossReward(id, T), by = {}, parts = [];
    for (const r of R.items) by[r] = (by[r] || 0) + 1;
    for (const r of [4, 3, 2]) if (by[r]) parts.push('<b style="color:' + G.RARS[r].c + '">' + by[r] + ' ' + G.RARS[r].name + (by[r] > 1 ? 's' : '') + '</b>');
    let h = '<span><i class="ic coin"></i><b>' + G.fmt(R.gold) + '</b></span><span>' + parts.join(' + ') + (R.q ? ' <b style="color:' + G.QC[R.q] + '">' + '★'.repeat(R.q) + '</b>' : '') + '</span>';
    if (B.ess) h += '<span><i class="mi16" style="background-image:url(' + G.ui_icons.troph[B.ess] + ')"></i><b>' + R.ess + '</b> ' + G.TROPHIES[B.ess].name + '</span>';
    h += '<span><b style="color:' + G.UCOL + '">' + Math.round(R.uniq * 100) + '%</b> de un único</span>';
    return h;
  }
  ui.renderAltar = function () {
    const p = ui.altarP, id = p.boss, B = G.BOSSES[id], T = ui.altarTier, rq = G.bossReq(id, T), ht = G.headTier(id), C = G.codex;
    let h = '<div class="ptitle"><span>' + img(G.ui_icons.invoc[id], 'big') + ' ' + B.name + '</span><span class="keys">Esc para cerrar</span></div>';
    h += '<div class="ahead"><i class="aboss" style="background-image:url(' + G.ui_icons.boss[id] + ')"></i><p>' + B.how + '</p></div><div class="atiers">';
    G.TIERS.forEach(function (t, i) {
      h += '<button data-tier="' + i + '" class="' + (i === T ? 'on' : '') + '" style="--c:' + t.c + '"><i style="background-image:url(' + G.ui_icons.head[id][ht >= i ? i : 3] + ')"></i><b>' + t.name + '</b><span>' + (ht >= i ? '✔ vencido' : 'fuerza × ' + num(B.mult[i])) + '</span></button>';
    });
    h += '</div>';
    if (B.final) {
      h += '<h3>Pide las tres cabezas en ' + G.TIERS[T].name.toLowerCase() + ' o mejor <small>no se gastan</small></h3><div class="areq">';
      for (const q of rq.heads) { const t = G.headTier(q.boss); h += '<div class="acell' + (q.ok ? ' ok' : '') + '"><i style="background-image:url(' + G.ui_icons.head[q.boss][q.ok ? t : 3] + ')"></i><b>' + G.BOSSES[q.boss].name + '</b><span>' + (q.ok ? '✔ cabeza de ' + G.TIERS[t].name.toLowerCase() : t >= 0 ? 'solo la tienes en ' + G.TIERS[t].name.toLowerCase() : 'véncelo en ' + G.TIERS[T].name.toLowerCase()) + '</span></div>'; }
      h += '</div>';
      const St = G.SETS[G.chainOf().set];
      if (St) {
        h += '<h3>Desbloquea en la herrera <small>' + St.name + '</small></h3><div class="areq two">';
        for (const k of St.unlock[T]) { const U = G.UNIQUES[k]; h += '<div class="acell info' + (ht >= T ? ' ok' : '') + '"><i style="background-image:url(' + G.iconURL(U.base, U.mat) + ')"></i><b style="color:' + G.UCOL + '">' + U.name + '</b><span>' + G.BASES[U.base].name + ' · ' + G.bonusTxt(U.bonus) + '</span></div>'; }
        h += '</div>';
      }
    } else {
      h += '<h3>Tres artefactos <small>se quedan contigo para siempre</small></h3><div class="areq">';
      for (const q of rq.arts) { const cv = G.CAVES[q.cave], found = (C.caves || {})[q.cave]; h += '<div class="acell' + (q.ok ? ' ok' : '') + '"><i style="background-image:url(' + G.ui_icons.art[q.cave] + ')"></i><b>' + cv.art[0] + '</b><span>' + (q.ok ? '✔ lo tienes' : found ? 'En ' + cv.name + ' (ya la encontraste)' : 'En una cueva oculta de ' + G.WORLDS[G.tier()].zones[cv.zone].name) + '</span></div>'; }
      h += '</div><h3>Seis trofeos <small>' + G.BOSS_NEED[T] + ' de cada uno · se gastan al invocar</small></h3><div class="areq six">';
      for (const q of rq.troph) h += '<div class="acell' + (q.have >= q.need ? ' ok' : '') + '" title="' + G.trophyFrom(q.k) + '"><i style="background-image:url(' + G.ui_icons.troph[q.k] + ')"></i><b>' + G.TROPHIES[q.k].name + '</b><span>' + q.have + ' / ' + q.need + '</span><small>' + G.trophyFrom(q.k, true) + '</small></div>';
      h += '</div>';
    }
    h += '<h3>Premio en ' + G.TIERS[T].name.toLowerCase() + '</h3><div class="arew">' + rewardTxt(id, T) + '</div>';
    const dsid = G.dropSetOf(id);
    if (dsid) { // su armadura: qué pieza toca en la próxima victoria
      const Sd = G.SETS[dsid], nx = ((G.codex.setIdx || {})[id] || 0) % Sd.pieces.length;
      h += '<h3>Su armadura <small>' + Sd.name + ' · una pieza por victoria, en este orden</small></h3><div class="areq two">';
      Sd.pieces.forEach(function (k, n) { const U = G.UNIQUES[k]; h += '<div class="acell info' + (n === nx ? ' ok' : '') + '"><i style="background-image:url(' + G.iconURL(U.base, U.mat) + ')"></i><b style="color:' + G.UCOL + '">' + U.name + '</b><span>' + (n === nx ? 'la siguiente · ' : '') + G.BASES[U.base].name + ' · ' + G.bonusTxt(U.bonus) + '</span></div>'; });
      h += '</div><p class="dim" style="margin:4px 0 0">' + Math.round(G.SET_DROP.extra * 100) + '% de que caiga una pieza extra y ' + Math.round(G.SET_DROP.all * 100) + '% de que caigan todas de golpe. ' + Sd.tiers.map(function (t) { return '<b>' + t[0] + ' piezas:</b> ' + G.bonusTxt(t[1]); }).join(' · ') + '.</p>';
    }
    h += '<div class="abtn"><button data-act="summon" class="primary' + (rq.ok ? '' : ' off') + '">' + (rq.ok ? 'Invocar en ' + G.TIERS[T].name.toLowerCase() : 'Todavía te falta algo') + '</button><button data-act="troph">Ver mis trofeos</button></div>';
    $('altar').innerHTML = h;
  };
  function onAltarClick(ev) {
    const btn = ev.target.closest('button');
    if (!btn) return;
    if (btn.dataset.tier !== undefined) { ui.altarTier = +btn.dataset.tier; ui.renderAltar(); }
    else if (btn.dataset.act === 'troph') ui.show('troph');
    else if (btn.dataset.act === 'summon') { if (!G.summonBoss(ui.altarP.boss, ui.altarTier, ui.altarP)) G.toast('Te falta algo de lo que pide el altar.', 2500); }
  }

  // --- bolsa de trofeos: artefactos, cabezas, trofeos de caza y esencias (no ocupan mochila) ---
  ui.renderTroph = function () {
    const C = G.codex, cur = G.WORLDS[G.tier()].chain;
    let h = '<div class="ptitle"><span>' + img(G.ui_icons.troph.lobo) + ' Tablero de jefes</span><span class="keys">Esc para cerrar</span></div>';
    h += '<p class="tguide"><b>Cómo va:</b> <i>1</i> encuentra las cuevas ocultas y vence a su custodio para ganar cada artefacto · <i>2</i> caza para juntar los trofeos · <i>3</i> lleva todo al altar del jefe (punto rojo en el mapa) · <i>4</i> con las tres cabezas, invoca al jefe final.</p>';
    G.CHAINS.forEach(function (CH, ci) {
      const wi = G.chainWorld(ci), wd = G.WORLDS[wi], ids = CH.bosses.concat([CH.final]);
      const caves = G.CAVE_KEYS.filter(function (k) { return CH.bosses.indexOf(G.CAVES[k].boss) >= 0; });
      if (wi > 0 && !(C.boss && C.boss.jefe)) { h += '<h3 class="chn">' + wd.name + ' <small>otra cadena de jefes te espera al cruzar el portal</small></h3>'; return; }
      h += '<h3 class="chn">' + wd.name + ' <small>' + (ci === cur ? 'estás aquí · ' : '') + 'lo que pide cada jefe para su siguiente dificultad</small></h3><div class="bcards">';
      for (const id of ids) {
        const B = G.BOSSES[id], t = G.headTier(id), T = G.clamp(t + 1, 0, 2), rq = G.bossReq(id, T);
        h += '<div class="bcard' + (rq.ok ? ' ready' : '') + '"><i class="bh" style="background-image:url(' + G.ui_icons.head[id][t >= 0 ? t : 3] + ')"></i><b>' + B.name + '</b><span>' + (t >= 0 ? 'vencido en <em style="color:' + G.TIERS[t].c + '">' + G.TIERS[t].name.toLowerCase() + '</em>' : 'sin vencer') + ' · ' + (B.final ? 'altar en lo más lejano del mapa' : 'altar en ' + wd.zones[B.zone].name) + '</span><div class="bneed"><small>Para ' + G.TIERS[T].name.toLowerCase() + ':</small>';
        if (B.final) for (const q of rq.heads) h += '<u class="' + (q.ok ? 'ok' : '') + '" title="Cabeza de ' + G.BOSSES[q.boss].name + '"><i style="background-image:url(' + G.ui_icons.head[q.boss][q.ok ? G.headTier(q.boss) : 3] + ')"></i></u>';
        else {
          for (const q of rq.arts) h += '<u class="' + (q.ok ? 'ok' : '') + '" title="' + G.CAVES[q.cave].art[0] + ' · ' + G.CAVES[q.cave].name + '"><i style="background-image:url(' + G.ui_icons.art[q.cave] + ')"></i></u>';
          h += '<s></s>';
          for (const q of rq.troph) h += '<u class="' + (q.have >= q.need ? 'ok' : '') + '" title="' + G.TROPHIES[q.k].name + ' · ' + G.trophyFrom(q.k) + '"><i style="background-image:url(' + G.ui_icons.troph[q.k] + ')"></i><em>' + Math.min(q.have, q.need) + '/' + q.need + '</em></u>';
        }
        h += '</div>' + (rq.ok ? '<span class="go">¡Listo! Ve a su altar</span>' : '') + '</div>';
      }
      h += '</div><h3>Artefactos de ' + wd.name + ' <small>' + caves.filter(G.hasArt).length + ' de ' + caves.length + ' · uno en cada cueva oculta</small></h3><div class="arts">';
      for (const k of caves) { const cv = G.CAVES[k], has = G.hasArt(k), found = (C.caves || {})[k]; h += '<div class="' + (has ? 'has' : '') + '"><i style="background-image:url(' + G.ui_icons.art[k] + ')"></i><b>' + (has ? cv.art[0] : '???') + '</b><span>' + (found ? cv.name : 'Cueva sin encontrar') + ' · ' + wd.zones[cv.zone].name + '</span></div>'; }
      h += '</div>';
      const hk = ci === cur ? G.nextHint() : null;
      if (hk) h += '<div class="hint"><span>¿No encuentras una cueva? Por unas monedas, los cazadores marcan en tu mapa la siguiente (está en ' + wd.zones[G.CAVES[hk].zone].name + ').</span><button data-act="hint"' + (G.P.gold < G.hintCost(hk) ? ' class="off"' : '') + '>Comprar pista · <i class="ic coin"></i>' + G.fmt(G.hintCost(hk)) + '</button></div>';
    });
    const own = Object.keys(G.troph).filter(function (k) { return G.troph[k] > 0 && G.TROPHIES[k]; }).sort(function (a, b) { return (G.TROPHIES[b].fine || 0) - (G.TROPHIES[a].fine || 0) || G.TROPHIES[a].name.localeCompare(G.TROPHIES[b].name); });
    h += '<h3>Trofeos de caza y esencias <small>los piden los altares; se gastan al invocar</small></h3>';
    if (!own.length) h += '<p class="fnone">Todavía no tienes ninguno. Los sueltan los enemigos, sus élites, las bestias de guarida, los guardianes y los custodios.</p>';
    else { h += '<div class="trophs">'; for (const k of own) h += '<div title="' + G.trophyFrom(k) + '"><i style="background-image:url(' + G.ui_icons.troph[k] + ')"></i><b>' + G.TROPHIES[k].name + '</b><em>' + G.troph[k] + '</em><span>' + G.trophyFrom(k, true) + '</span></div>'; h += '</div>'; }
    $('troph').innerHTML = h;
  };
  // Aviso al ganar un trofeo de los que cuestan trabajo (los comunes solo salen como texto sobre el enemigo).
  ui.trophCard = function (k, n) {
    const t = G.TROPHIES[k], box = $('cards'), d = document.createElement('div'), movil = document.body.classList.contains('movil');
    d.className = 'card tcard' + (t.fine ? ' fine' : '');
    d.innerHTML = '<div class="ci" style="background-image:url(' + G.ui_icons.troph[k] + ')"></div><div class="ct"><b>+' + n + ' ' + t.name + '</b><span>Trofeo · llevas ' + G.trophN(k) + '</span></div>';
    box.appendChild(d);
    while (box.children.length > (movil ? 2 : 4)) box.removeChild(box.firstChild);
    setTimeout(function () { d.classList.add('out'); setTimeout(function () { d.remove(); }, 400); }, movil ? 2000 : 3200);
  };

  // --- taberna: compañeros humanos ---
  const allyURLs = {};
  function allyURL(k) { if (!allyURLs[k]) allyURLs[k] = G.spr.ally[k].f[0].toDataURL(); return allyURLs[k]; }
  ui.renderTavern = function () {
    const P = G.P;
    let h = '<div class="ptitle"><span>' + img(G.spr.npc.tabernera.f[0].toDataURL(), 'en') + ' Taberna</span><span class="keys">Esc para cerrar</span></div>' +
      '<p class="dim">Aquí contratas gente que pelea contigo. Te acompaña uno a la vez, además de tu bestia, y no puede morir. Su fuerza crece con su nivel y con la zona más lejana a la que hayas llegado.</p><div class="blist">';
    for (const k in G.ALLIES) {
      const A = G.ALLIES[k], l = G.allyLvl(k);
      h += '<div class="brow"><i class="bi tall" style="background-image:url(' + allyURL(k) + ')"></i><div class="fname"><b>' + A.name + (l ? ' <small class="dim">nivel ' + l + ' de ' + G.allyMax() + '</small>' : '') + '</b>' +
        '<small>' + A.role + (l ? ' · ' + Math.round(G.allyDmg(k)) + ' de daño cada ' + A.cd + ' s' : '') + '</small></div>';
      if (!l) h += '<button data-act="hire" data-k="' + k + '"' + (P.gold < A.cost ? ' class="off"' : '') + '>Contratar · <i class="ic coin"></i>' + G.fmt(A.cost) + '</button>';
      else {
        h += '<button data-act="use" data-k="' + k + '"' + (G.allies.use === k ? ' class="on"' : '') + '>' + (G.allies.use === k ? 'Te acompaña' : 'Llevar') + '</button>';
        if (l < G.allyMax()) h += '<button data-act="up" data-k="' + k + '"' + (P.gold < G.allyUpCost(k) ? ' class="off"' : '') + '>Subir a nivel ' + (l + 1) + ' · <i class="ic coin"></i>' + G.fmt(G.allyUpCost(k)) + '</button>';
      }
      h += '</div>';
    }
    $('tavern').innerHTML = h + '</div>';
  };
  function onTavernClick(ev) {
    const btn = ev.target.closest('button');
    if (!btn) return;
    const k = btn.dataset.k, act = btn.dataset.act;
    if (act === 'hire') G.hireAlly(k); else if (act === 'up') G.upAlly(k); else if (act === 'use') G.setAlly(k);
    ui.renderTavern(); G.save();
  }

  // --- granja: parcelas y corral (se muestra dentro del panel de tu casa) ---
  function farmHTML() {
    const H = G.home, hu = G.HOME.huerto[H.huerto], nh = G.homeNext('huerto'), n = G.plotCount();
    let h = '<h3>Granja <small class="dim">' + (H.huerto ? hu.name : 'sin huerto') + '</small></h3>';
    if (n) {
      h += '<div class="plots">';
      for (let i = 0; i < n; i++) {
        const pl = H.plots[i];
        if (!pl || !G.CROPS[pl.c]) {
          h += '<div class="plot empty"><small>¿Qué sembrar?</small><div>';
          for (const c in G.CROPS) { const C = G.CROPS[c], lock = (C.need || 1) > H.huerto; h += '<button data-act="plant" data-i="' + i + '" data-c="' + c + '"' + (lock ? ' class="off"' : '') + ' title="' + C.name + ': tarda ' + Math.round(C.secs / 60) + ' min y da ' + C.n + (lock ? ' · pide ' + G.HOME.huerto[C.need].name.toLowerCase() : '') + '"><i class="mi16" style="background-image:url(' + G.ui_icons.mat[C.gives || c] + ')"></i><small>' + (lock ? '🔒' : Math.round(C.secs / 60) + ' min') + '</small></button>'; }
          h += '</div></div>';
        } else {
          const C = G.CROPS[pl.c], ready = pl.t >= C.secs;
          h += '<div class="plot' + (ready ? ' ready' : '') + '" data-act="harvest" data-i="' + i + '" title="' + C.name + '"><i class="mi" style="background-image:url(' + G.ui_icons.mat[C.gives || pl.c] + ')"></i>' +
            '<div class="tbar"><div style="width:' + Math.round(100 * pl.t / C.secs) + '%"></div></div><small>' + (ready ? 'lista · da ' + C.n : 'faltan ' + Math.ceil((C.secs - pl.t) / 60) + ' min') + '</small><button data-act="clear" data-i="' + i + '">cambiar</button></div>';
        }
      }
      h += '</div><div class="costrow"><button data-act="harvestall">Cosechar todo</button><span class="dim" style="font-weight:400">Al cosechar se vuelve a sembrar lo mismo.</span></div>';
    } else h += '<p class="dim">Construye el huerto para tener parcelas: en cada una eliges qué sembrar, y crece aunque andes lejos.</p>';
    if (nh) h += '<div class="upg"><b>' + (H.huerto ? 'Mejorar a ' : 'Construir ') + nh.name + '</b> · ' + nh.perks.join('. ') + '<div class="costrow">' + costHTML(nh.cost) + '<button data-act="uphuerto"' + (G.canPay(nh.cost) ? '' : ' class="off"') + '>' + (H.huerto ? 'Mejorar' : 'Construir') + '</button></div></div>';
    const co = G.HOME.corral[H.corral | 0], nco = G.homeNext('corral');
    h += '<h3>' + ((H.corral | 0) ? co.name : 'Corral') + '</h3>';
    if (H.corral | 0) h += '<div class="costrow"><span style="font-weight:400">' + co.perks[0] + '.</span> Listo: <span class="mat"><i style="background-image:url(' + G.ui_icons.mat.carne + ')"></i>' + (H.stock.carne || 0) + '</span><button data-act="harvestall">Recoger</button></div>';
    else h += '<p class="dim">Un corral da carne con el tiempo, para domar sin tener que cazar.</p>';
    if (nco) h += '<div class="upg"><b>' + ((H.corral | 0) ? 'Mejorar a ' : 'Construir ') + nco.name + '</b> · ' + nco.perks.join('. ') + '<div class="costrow">' + costHTML(nco.cost) + '<button data-act="upcorral"' + (G.canPay(nco.cost) ? '' : ' class="off"') + '>' + ((H.corral | 0) ? 'Mejorar' : 'Construir') + '</button></div></div>';
    return h;
  }

  // --- códice ---
  ui.renderCodex = function () {
    const C = G.codex, total = G.BASE_KEYS.length * 8, found = Object.keys(C.found).length;
    let h = '<div class="ptitle">Códice <span class="keys">C para cerrar</span></div>';
    h += '<div class="cstats"><div><b>' + found + ' / ' + total + '</b><span>objetos descubiertos</span></div><div><b>' + C.relics.length + ' / ' + Object.keys(G.RELICS).length + '</b><span>reliquias</span></div><div><b>' + G.fmt(C.kills) + '</b><span>enemigos derrotados</span></div><div><b>' + G.fmt(C.items) + '</b><span>objetos encontrados</span></div><div><b>' + C.chests + '</b><span>cofres abiertos</span></div><div><b>' + C.deaths + '</b><span>caídas</span></div></div>';
    h = h.replace('</div></div>', '</div><div><b>' + (C.rift || 0) + '</b><span>récord en La Grieta</span></div></div>');
    h += '<div class="crar">';
    G.RARS.forEach(function (r, i) { h += '<span style="color:' + r.c + '">' + r.name + ': <b>' + G.fmt(C.rar[i]) + '</b></span>'; });
    h += '</div><div class="cscroll"><h3>Objetos únicos <small>' + G.UNIQ_KEYS.filter(function (k) { return (C.uniq || {})[k]; }).length + ' de ' + G.UNIQ_KEYS.length + ' · salen sobre todo en La Grieta</small></h3><div class="relics">';
    for (const k of G.UNIQ_KEYS) {
      const U = G.UNIQUES[k], best = (C.uniq || {})[k];
      h += '<div class="relic uq ' + (best ? 'has' : '') + '"><i class="mi" style="background-image:url(' + (best ? G.iconURL(U.base, U.mat) : G.silURL(U.base)) + ')"></i><b>' + (best ? U.name + (best > 1 ? ' <em style="color:' + G.QC[best - 1] + '">' + '★'.repeat(best - 1) + '</em>' : '') : '???') + '</b><span>' + (best ? U.desc : 'Sin descubrir') + '</span><small>' + G.BASES[U.base].name + ' · ' + G.MATS[U.mat].name + ' y ' + G.MATS[U.mat2].name + '</small></div>';
    }
    h += '</div><h3>Reliquias</h3><div class="relics">';
    for (const k in G.RELICS) {
      const r = G.RELICS[k], has = C.relics.indexOf(k) >= 0;
      const RW = G.WORLDS[r.w || 0], where = r.boss ? 'la suelta ' + G.ENEMIES[RW.boss].name : RW.zones[r.zone].name;
      h += '<div class="relic ' + (has ? 'has' : '') + '"><b>' + (has ? '✦ ' + r.name : '???') + '</b><span>' + (has ? r.desc : 'Sin descubrir') + '</span><small>1 entre ' + G.fmt(r.odds) + ' · ' + where + '</small></div>';
    }
    h += '</div><h3>Objetos <small>el borde muestra la mejor rareza que has encontrado</small></h3><div class="cgrid"><div></div>';
    G.MATS.forEach(function (m) { h += '<div class="ch" style="color:' + (m.name === 'Obsidiana' ? '#ff6a2a' : m.c[0]) + '">' + m.name + '</div>'; });
    for (const b of G.BASE_KEYS) {
      h += '<div class="cl">' + G.BASES[b].name + '</div>';
      for (let m = 0; m < 8; m++) {
        const best = C.found[b + '|' + m];
        if (best === undefined) h += '<div class="cc" style="background-image:url(' + G.silURL(b) + ')" title="Sin descubrir"></div>';
        else h += '<div class="cc r' + best + '" style="background-image:url(' + G.iconURL(b, m) + ')" title="' + G.BASES[b].name + ' de ' + G.MATS[m].name + ' — mejor: ' + G.RARS[best].name + '"></div>';
      }
    }
    h += '</div></div>';
    $('codex').innerHTML = h;
  };

  // --- manual (tecla H): se arma con los datos reales del juego, así nunca queda desactualizado ---
  const TABS = [['jugar', 'Cómo jugar'], ['armas', 'Armas y equipo'], ['mats', 'Materiales y rarezas'], ['zonas', 'Zonas y enemigos'], ['mundo', 'Mundo, bestias y recursos'], ['jefes', 'Cuevas y jefes'], ['camp', 'Campamento y personaje']];
  const AI_TXT = { bomber: 'Corre hacia ti y estalla: aléjate al ver el círculo', summoner: 'Invoca esbirros (hasta 4) y dispara de lejos; si cae, sus esbirros caen con él', healer: 'Cura a los suyos y se mantiene lejos: conviene matarlo primero', blink: 'Reaparece a tu espalda y apuñala: muévete al ver el círculo', skittish: 'Huye de ti; solo muerde si lo acorralas', melee: 'Se acerca y pega de cerca', charger: 'Embiste en línea recta', ranged: 'Dispara de lejos y guarda distancia', brute: 'Golpe lento en área', boss: 'Jefe: golpes en área y ráfagas' };
  const sprURL = {};
  function enemyURL(k) { if (!sprURL[k]) sprURL[k] = G.spr.en[k].f[0].toDataURL(); return sprURL[k]; }
  function img(url, cls) { return '<i class="mi ' + (cls || '') + '" style="background-image:url(' + url + ')"></i>'; }
  function num(v) { return Math.round(v * 10) / 10; }
  function pct(w, list) { let t = 0; for (const x of list) t += x; const p = 100 * w / t; return (p < 1 ? p.toFixed(1) : Math.round(p)) + '%'; }
  ui.helpTab = 'jugar';

  // Texto según cómo se esté jugando: con teclado o con los dedos.
  function K(teclado, dedos) { return G.touch.using ? dedos : teclado; }
  function guideHTML() {
    const g = G.codex.guide || { i: 0 }, on = G.opts.guide !== false;
    let h = '<div class="gbox"><div class="ghead"><b>La guía</b><span>' + (g.end ? 'completa' : 'paso ' + (g.i + 1) + ' de ' + G.GUIDE.length) + '</span><button id="btnguide">' + (on ? 'Ocultar la guía' : 'Mostrar la guía') + '</button></div>' +
      '<p>Te lleva de un paso al siguiente: el paso actual sale bajo el minimapa' + K('', ' (tócalo para ver cómo se hace)') + ', una <b style="color:#5aff8a">flecha verde</b> junto a ti apunta hacia donde toca ir y el mismo punto parpadea en el minimapa. Cada paso da un premio.</p><ol class="gsteps">';
    G.GUIDE.forEach(function (s, i) { h += '<li class="' + (g.end || i < g.i ? 'ok' : i === g.i ? 'now' : '') + '"><b>' + s.t + '</b>' + (i === g.i && !g.end ? '<span>' + G.guideHow(s) + '</span>' : '') + '<em>' + G.rewTxt(s.rew) + '</em></li>'; });
    return h + '</ol></div>';
  }
  function tabJugar() {
    return guideHTML() + '<p>Explora, pelea y junta botín. Cada objeto combina un tipo, uno de <b>8 materiales</b> (cada material tiene su propio poder), <b>8 niveles</b> y <b>5 rarezas</b>. Entre más lejos del campamento, más peligro y mejor botín.</p>' +
      '<div class="keysgrid">' + (G.touch.using ?
      '<div><kbd>Lado izquierdo</kbd><span>Palanca para moverte</span></div><div><kbd>Lado derecho</kbd><span>Palanca para apuntar; mientras la tocas, atacas</span></div>' +
      '<div><kbd>Toque corto</kbd><span>A la derecha: apunta solo al enemigo más cercano</span></div><div><kbd>Esquivar</kbd><span>Un instante no te pueden pegar</span></div>' +
      '<div><kbd>Botón dorado</kbd><span>Abrir, hablar, recolectar, domar y viajar; sale cuando hay algo cerca</span></div><div><kbd>Casillas de abajo</kbd><span>Toca la poción para curarte, tus tónicos para usarlos y la bestia para montar</span></div>' +
      '<div><kbd>Minimapa</kbd><span>Tócalo para ver el mundo entero</span></div><div><kbd>Arriba</kbd><span>Mochila, Códice y Manual</span></div>' :
      '<div><kbd>W A S D</kbd><span>Moverte</span></div><div><kbd>Mouse</kbd><span>Apuntar</span></div>' +
      '<div><kbd>Clic</kbd><span>Atacar (se puede dejar presionado)</span></div><div><kbd>Espacio</kbd><span>Esquivar: un instante no te pueden pegar</span></div>' +
      '<div><kbd>Q</kbd><span>Tomar poción</span></div><div><kbd>1 2 3 4</kbd><span>Usar lo de tu barra: tónicos, comida y cosas para lanzar</span></div><div><kbd>E</kbd><span>Abrir, hablar, recolectar, domar y viajar</span></div>' +
      '<div><kbd>Tab</kbd><span>Inventario</span></div><div><kbd>C</kbd><span>Códice (tu colección)</span></div>' +
      '<div><kbd>M</kbd><span>Mapa del mundo entero</span></div><div><kbd>H</kbd><span>Este manual</span></div>' +
      '<div><kbd>F</kbd><span>Montar y desmontar tu bestia</span></div><div><kbd>N</kbd><span>Apagar o encender el sonido</span></div>') +
      '</div>' +
      '<h3>Los números que salen al pegar</h3><div class="legend">' +
      '<span><b style="color:#fff">12</b> golpe normal</span><span><b style="color:#ffe14a;font-size:17px">✦ 24</b> crítico (más grande, con destello)</span>' +
      '<span><b style="color:#ff8a3a">6</b> fuego</span><span><b style="color:#7be07b">6</b> veneno</span><span><b style="color:#ffe9a0">8</b> onda de oro</span><span><b style="color:#d8b8ff">8</b> rayo</span>' +
      '<span><b style="color:#a8ffd0">9</b> golpe de tu compañero</span><span><b style="color:#cfd8e8">Bloqueo</b> tu escudo detuvo el golpe</span><span><b style="color:#ff5a5a">-9</b> daño que recibes</span><span><b style="color:#5aff8a">+40</b> curación</span><span><b style="color:#ffd84a">+5 oro</b></span></div>' +
      '<h3>Cosas que conviene saber</h3><ul>' +
      '<li>Los enemigos avisan con un <b style="color:#ff5a5a">!</b> rojo y levantan el arma antes de pegar: muévete o esquiva.</li>' +
      '<li><b>Los enemigos reaparecen</b> entre 75 y 115 segundos después de caer, pero solo cuando estás lejos.</li>' +
      '<li><b>Los cofres se vuelven a llenar</b> a los 4 minutos, también cuando estás lejos.</li>' +
      '<li>Si caes, pierdes el 10% de tu oro y vuelves al campamento. Tu equipo no se pierde.</li>' +
      '<li>Dentro del campamento nadie te ataca y recuperas el 10% de tu vida cada segundo.</li>' +
      '<li>Un día completo dura 7 minutos. De noche se ve menos, pero el botín es el mismo.</li>' +
      '<li>La mochila guarda ' + G.bagMax() + ' objetos y el baúl de tu casa ' + G.stashMax() + '. Lo que no cabe en la mochila se queda en el suelo.</li>' +
      '<li>El juego se guarda solo cada 15 segundos y al cerrar la página, dentro del navegador. Con <b>Exportar partida</b> (abajo) la respaldas en un archivo; con <b>Importar</b> la recuperas, también en otro equipo o en el celular.</li>' +
      '<li><b>Como app:</b> si lo abres desde la dirección web, se puede instalar: en Android y en computadora con el botón Instalar como app de aquí abajo (o el menú del navegador); en iPhone, desde Safari con Compartir y luego Agregar a inicio. Ya instalado abre a pantalla completa y funciona sin internet.</li>' +
      '<li><b>En celular:</b> el lado izquierdo de la pantalla mueve y el derecho apunta y ataca; un toque corto a la derecha apunta solo al enemigo más cercano. Al tocar un objeto del inventario salen sus botones.</li></ul>';
  }

  function tabArmas() {
    let h = '<p class="dim">Números de un objeto de nivel 1, Común. El daño y la armadura se multiplican por el nivel y la rareza (pestaña Materiales y rarezas).</p>';
    h += '<h3>Armas cuerpo a cuerpo</h3><table class="mt"><tr><th></th><th>Arma</th><th>Daño</th><th>Golpes/s</th><th>Daño/s</th><th>Alcance</th><th>Abanico</th><th>Qué la hace distinta</th></tr>';
    for (const k of G.WPN_KEYS) {
      const b = G.BASES[k];
      if (b.kind !== 'melee') continue;
      h += '<tr><td>' + img(G.iconURL(k, 0)) + '</td><td><b>' + b.name + '</b></td><td>' + b.dmg + (b.hits > 1 ? ' × ' + b.hits : '') + '</td><td>' + num(1 / b.cd) + '</td><td>' + num(b.dmg * (b.hits || 1) / b.cd) + '</td><td>' + b.range + '</td><td>' + (b.arc > 6 ? 'círculo' : Math.round(b.arc * 57.3) + '°') + '</td><td>' + b.desc + '</td></tr>';
    }
    h += '</table><h3>Armas a distancia</h3><table class="mt"><tr><th></th><th>Arma</th><th>Daño</th><th>Disparos/s</th><th>Daño/s</th><th>Alcance</th><th>Qué la hace distinta</th></tr>';
    for (const k of G.WPN_KEYS) {
      const b = G.BASES[k], n = b.n || 1;
      if (b.kind !== 'ranged') continue;
      h += '<tr><td>' + img(G.iconURL(k, 0)) + '</td><td><b>' + b.name + '</b></td><td>' + b.dmg + (n > 1 ? ' × ' + n : '') + '</td><td>' + num(1 / b.cd) + '</td><td>' + num(b.dmg * n / b.cd) + '</td><td>' + b.prange + '</td><td>' + b.desc + '</td></tr>';
    }
    h += '</table><p class="dim">El alcance está en pixeles del mundo: una casilla del mapa mide 16. Sin arma peleas a puños (' + G.FIST.dmg + ' de daño).</p>';
    h += '<h3>Armadura y accesorios</h3><table class="mt"><tr><th></th><th>Pieza</th><th>Va en</th><th>Armadura</th><th>Vida</th><th>Movimiento</th><th>Otro</th></tr>';
    for (const k of G.ARM_KEYS.concat(G.ACC_KEYS)) {
      const b = G.BASES[k];
      h += '<tr><td>' + img(G.iconURL(k, 0)) + '</td><td><b>' + b.name + '</b></td><td>' + G.SLOT_NAMES[b.slot] + '</td><td>' + (b.arm || '—') + '</td><td>' + (b.hp ? '+' + b.hp : '—') + '</td><td>' + (b.mov ? (b.mov > 0 ? '+' : '') + b.mov + '%' : '—') + '</td><td>' + ([b.dmgPct ? '+' + b.dmgPct + '% de daño' : '', b.luck ? '+' + b.luck + '% de suerte' : '', b.block ? b.block + '% de bloquear un golpe' : '', b.spdPct ? '+' + b.spdPct + '% de velocidad de ataque' : '', b.critPct ? '+' + b.critPct + '% de crítico' : '', b.regen ? '+' + b.regen + ' de vida por segundo' : '', b.powerPct ? '+' + b.powerPct + '% al poder del material' : '', b.leechPct ? '+' + b.leechPct + '% de robo de vida' : ''].filter(Boolean).join(', ') || '—') + '</td></tr>';
    }
    return h + '</table><p class="dim">La armadura reduce el daño así: armadura ÷ (armadura + 40 × multiplicador del nivel del enemigo).</p>';
  }

  function tabMats() {
    let h = '<h3>Los 8 materiales</h3><p class="dim">El material decide el poder del objeto. Se muestra el efecto en un objeto Común; con más rareza el poder es más fuerte.</p><div class="mcards">';
    G.MATS.forEach(function (m, i) {
      h += '<div class="mcard"><div class="mh">' + img(G.iconURL('espada', i), 'big') + img(G.iconURL('coraza', i), 'big') + '<b style="color:' + (i === 7 ? '#ff6a2a' : m.c[1]) + '">' + m.name + '</b></div>' +
        '<div><span class="dim">En armas:</span> ' + m.w(1) + '</div><div><span class="dim">En armadura y accesorios:</span> ' + m.a(1) + '</div>' +
        (i > 0 ? '<div class="dim">Legendario en arma: ' + m.w(G.itemPower({ rar: 4 })) + '</div>' : '') + '</div>';
    });
    h += '</div><h3>Las 5 rarezas</h3><table class="mt"><tr><th>Rareza</th><th>Números</th><th>Atributos extra</th><th>Poder del material</th><th>Probabilidad base</th><th>Se vende en</th><th>Subirla de nivel cuesta</th></tr>';
    G.RARS.forEach(function (r, i) {
      h += '<tr><td><b style="color:' + r.c + '">' + r.name + '</b></td><td>× ' + r.mult + '</td><td>' + r.aff + '</td><td>× ' + num(G.itemPower({ rar: i })) + '</td><td>' + pct(G.RAR_W[i], G.RAR_W) + '</td><td>' + G.itemValue({ lvl: 1, rar: i }) + ' de oro</td><td>' + G.upgradeCost({ lvl: 1, rar: i }) + ' de oro</td></tr>';
    });
    h += '</table><p class="dim">La suerte empuja las probabilidades hacia las rarezas altas. Los precios son de un objeto nivel 1 y crecen con el nivel.</p>';
    h += '<h3>Estrellas</h3><p class="dim">Además de su rareza, un objeto puede salir con estrellas, que multiplican todos sus números. Una estrella sale en El Reverso; dos y tres, solo en La Grieta.</p><table class="mt"><tr><th>Calidad</th><th>Números</th><th>Dónde sale</th></tr>';
    for (let q = 1; q < G.QM.length; q++) h += '<tr><td><b style="color:' + G.QC[q] + '">' + '★'.repeat(q) + ' ' + G.QN[q] + '</b></td><td>× ' + G.QM[q] + '</td><td>' + (q === 1 ? 'El Reverso (30% de los objetos) y La Grieta' : 'La Grieta, desde la profundidad ' + (q === 2 ? G.RIFT.q2From : G.RIFT.q3From)) + '</td></tr>';
    h += '</table><h3>Resonancia de vetas</h3><p class="dim">Llevar puestas varias piezas del mismo material da un bono; cuentan las 10 piezas, también el arma. El bono de ' + G.RESON.need[1] + ' sustituye al de ' + G.RESON.need[0] + '. En el inventario se ve cuántas llevas de cada uno.</p><table class="mt"><tr><th>Material</th><th>' + G.RESON.need[0] + ' piezas</th><th>' + G.RESON.need[1] + ' piezas</th></tr>';
    G.MATS.forEach(function (m, i) { h += '<tr><td><b style="color:' + m.c[1] + '">◆ ' + m.name + '</b></td><td>' + G.bonusTxt(G.RESON.mats[i][0]) + '</td><td>' + G.bonusTxt(G.RESON.mats[i][1]) + '</td></tr>'; });
    h += '</table>';
    h += '<h3>Los 8 niveles</h3><table class="mt"><tr><th>Nivel</th>';
    for (let i = 1; i <= 8; i++) h += '<td><b>' + i + '</b></td>';
    h += '</tr><tr><th>Multiplica por</th>';
    for (let i = 0; i < 8; i++) h += '<td>× ' + G.LV[i] + '</td>';
    h += '</tr></table><p class="dim">El mismo multiplicador se aplica a la vida y el daño de los enemigos según el nivel de su zona. Un objeto sale del nivel de la zona, a veces uno menos o uno más.</p>';
    h += '<h3>Atributos extra</h3><p class="dim">Cada rareza por encima de Común agrega uno al azar. El primero le pone el apellido al objeto.</p><table class="mt"><tr><th>Apellido</th><th>Mínimo</th><th>Máximo</th></tr>';
    for (const k of G.AFFIX_KEYS) { const a = G.AFFIXES[k]; h += '<tr><td><b>…' + a.title + '</b></td><td>' + a.fmt(a.min) + '</td><td>' + a.fmt(a.max) + (a.scale ? ' <span class="dim">(crece con el nivel)</span>' : '') + '</td></tr>'; }
    return h + '</table>';
  }

  function tabZonas() {
    let h = '<p class="dim">La vida y el daño de cada enemigo son a nivel 1; se multiplican según el nivel de la zona. Un <b style="color:#ffd84a">élite</b> tiene 4 veces la vida, 40% más daño, otro aspecto, mejor arma y habilidades propias (pestaña Mundo); suelta 2 objetos (uno al menos Raro) y da 15 veces más probabilidad de reliquia.</p>';
    G.WORLDS.forEach(function (Wd, wi) {
      const ZS = Wd.zones, mult = function (lv) { return wi === 0 ? G.LV[lv - 1] : 5 * Math.pow(1.17, lv - 1); };
      h += '<h2>' + Wd.name + (wi ? ' <small>la segunda dimensión: se entra por el portal que se abre al vencer al Señor del Yermo</small>' : '') + '</h2>';
      h += '<p class="dim">Multiplicador de los enemigos por nivel: ';
      for (let lv = 1; lv <= 8; lv++) h += 'nv ' + lv + ' × ' + num(mult(lv)) + (lv < 8 ? ' · ' : '');
      h += '.' + (wi ? ' Aquí todo el botín es de nivel 6 a 8 y 3 de cada 10 objetos salen <b style="color:#7fd8f0">★ Ascendidos</b> (números 50% más altos).' : '') + '</p>';
      for (let z = 1; z < ZS.length; z++) {
        const Z = ZS[z];
        h += '<h3>' + Z.name + ' <small>' + Z.sub + '</small></h3><table class="mt"><tr><th></th><th>Enemigo</th><th>Vida</th><th>Daño</th><th>Experiencia</th><th>Cómo pelea</th><th>Qué tan seguido</th></tr>';
        const ws = Z.spawn.map(function (s) { return s[1]; });
        const row = function (k, freq) { const d = G.ENEMIES[k]; return '<tr><td>' + img(enemyURL(k), 'en') + '</td><td><b>' + d.name + '</b>' + (d.en ? '<br><small style="color:#ffd84a">élite: ' + d.en + '</small>' : '') + '</td><td>' + d.hp + '</td><td>' + d.dmg + '</td><td>' + d.xp + '</td><td>' + AI_TXT[d.ai] + (d.flee ? '. Huye si está por morir' : '') + (d.ghost ? '. Atraviesa obstáculos' : '') + (d.neutral ? '. No ataca si no lo molestas' : '') + (d.guard ? '. Su escudo detiene casi todo de frente: pégale mientras ataca o está aturdido' : '') + (d.pool ? '. Sus disparos dejan charcos de veneno' : '') + (d.split ? '. Al morir se divide en ' + d.split[1] + ' más chicos' : '') + '</td><td>' + freq + '</td></tr>'; };
        for (const s of Z.spawn) h += row(s[0], pct(s[1], ws));
        if (z === ZS.length - 1) h += row(Wd.boss, Wd.chain !== undefined ? 'Jefe final: se invoca en su altar con las tres cabezas (pestaña Cuevas y jefes). También aparece cada 10 profundidades de La Grieta' : 'Uno solo, en su arena');
        h += '</table><div class="matrow"><span class="dim">Materiales del botín:</span>';
        Z.mats.forEach(function (w, i) { h += '<span><i class="chip" style="background:' + (i === 7 ? '#ff6a2a' : G.MATS[i].c[0]) + '"></i>' + G.MATS[i].name + ' ' + pct(w, Z.mats) + '</span>'; });
        h += '</div><div class="matrow"><span class="dim">Campamentos enemigos:</span><span>3 × ' + G.ENEMIES[Z.camp[0]].name + ', 1 × ' + G.ENEMIES[Z.camp[1]].name + ', un capitán élite y un cofre grande</span></div>';
        if (Z.dens) h += '<div class="matrow"><span class="dim">Bestias de guarida:</span><span>' + Z.dens.map(function (k) { return G.BEASTS[k].den; }).join(', ') + '</span></div>';
        let rel = '';
        for (const k in G.RELICS) { const r = G.RELICS[k]; if ((r.w || 0) === wi && (r.zone === z || (r.boss && z === ZS.length - 1))) rel += '<span>' + (G.codex.relics.indexOf(k) >= 0 ? '<b style="color:#ff7ae0">✦ ' + r.name + '</b>' : '<b>???</b>') + ' · 1 entre ' + G.fmt(r.odds) + (r.boss ? ' (solo el jefe)' : '') + '</span>'; }
        if (rel) h += '<div class="matrow"><span class="dim">Reliquias:</span>' + rel + '</div>';
      }
    });
    h += '<h3>Qué suelta cada cosa</h3><ul>' +
      '<li><b>Enemigo normal:</b> 30% de soltar un objeto, algo de oro y 4% de soltar una poción. Los animales además sueltan carne una de cada 3 veces.</li>' +
      '<li><b>Élite:</b> 2 objetos (uno al menos Raro) y 5 veces el oro.</li>' +
      '<li><b>Cofre:</b> 2 o 3 objetos con suerte extra, oro y 30% de traer una poción. El cofre grande de los campamentos trae uno más y el doble de oro.</li>' +
      '<li><b>Cofre de ruina:</b> uno más todavía, con mucha suerte y uno al menos Raro.</li>' +
      '<li><b>Jefe:</b> 4 objetos con mucha suerte, uno al menos Épico.</li>' +
      '<li><b>Racha de mala suerte:</b> si salen ' + G.PITY_RARE + ' objetos seguidos sin un Raro o mejor, el siguiente es Raro; con ' + G.PITY_EPIC + ' sin un Épico, el siguiente es Épico.</li>' +
      '<li><b>Primera vez:</b> el primer enemigo de cada tipo da experiencia y oro extra; tu primer élite suelta un Épico; la primera victoria contra cada jefe, un Legendario; cada zona nueva da experiencia.</li></ul>';
    return h;
  }

  function tabMundo() {
    const denURL = function (k) { return G.spr.en[k + '_d'].f[0].toDataURL(); };
    let h = '<h3 style="color:#ff6a6a">Zonas rojas</h3><p>Hay ' + G.RED.sites.length + ' por mundo: un círculo rojo en el mapa, con estacas de calavera alrededor. Entras solo si quieres. Dentro, los enemigos son ' + Math.round((G.RED.mult - 1) * 100) + '% más fuertes y unos élites guardan el centro; a cambio dan el doble de oro, más suerte, <b>una estrella más</b> en todo el botín, el doble de trofeos y ' + G.RED.uniq + ' veces más probabilidad de un objeto único.</p>' +
      '<p><b>Si caes dentro</b>, todo lo que llevas puesto y en la mochila se queda en una <b style="color:#c8b0ff">tumba</b> donde caíste, y reapareces sin nada (el oro, los recursos, lo cocinado y lo del baúl no se tocan). La tumba parpadea en el minimapa: vuelve y recógela. <b>Si mueres otra vez antes de recogerla, en cualquier lugar, se pierde para siempre.</b> Conviene guardar en el baúl lo que no quieras arriesgar.</p>' +
      '<h3>Clima</h3><p>Cada zona tiene el suyo y va y viene solo: ' + Object.keys(G.CLIMA).map(function (k) { return G.CLIMA[k].toLowerCase(); }).join(', ') + '. Solo se ve; no cambia la pelea.</p>' +
      '<h3>El mapa</h3><ul>' +
      '<li>Cada mundo mide ' + G.W + ' × ' + G.W + ' casillas. El minimapa muestra tus alrededores; ' + K('con <b>M</b>', 'tocándolo') + ' ves el mundo entero. El punto dorado es el centro y el rojo es el jefe (en Las Ocho Vetas, el altar del jefe final): aunque queden fuera de vista, se pegan al borde para indicar hacia dónde están. Las cuevas de artefacto salen en ámbar cuando las encuentras.</li>' +
      '<li><b>Fogatas de viajero</b> (llama azul): hay una junto a cada camino al entrar a las zonas 2, 3 y 4, doce por mundo. Se encienden al pasar. Desde la fogata del campamento o desde cualquiera encendida puedes viajar a las demás con E.</li>' +
      '<li><b>Ruinas:</b> piso de piedra con pilares, un guardián élite con su grupo y un cofre mejor que los normales.</li>' +
      '<li><b>Altares:</b> al tocarlos te curan y dan Bendición (+15% de daño y 2% de vida por segundo) durante 2 minutos y medio. Se recargan en 5 minutos.</li>' +
      '<li><b>Portal:</b> aparece junto al altar del Señor del Yermo (el punto rojo) cuando lo vences en cualquier dificultad. Lleva a El Reverso; después también se puede cruzar desde cualquier fogata.</li></ul>';
    h += '<h3>Calabozos</h3><p>' + img(G.ui_icons.cave, 'big') + ' Las entradas de piedra con antorchas llevan a un calabozo del nivel de la zona donde están. Adentro hay entre ' + G.DUNGEON.rooms[0] + ' y ' + G.DUNGEON.rooms[1] + ' salas en cadena, unidas por pasillos con <b>pinchos</b> que suben y bajan (pasa cuando están abajo). La primera sala es segura y tiene la salida. En la última está el <b>Guardián del calabozo</b>: al vencerlo suelta 3 objetos (uno al menos Épico), deja un cofre de ruina y abre otra salida. Si caes, reapareces en la entrada del calabozo. Cada vez que superas uno, cambia por dentro y puede cambiar de estilo: ' + G.DUN_PALS.map(function (t) { return t.name.toLowerCase(); }).join(', ') + '.</p>';
    h += '<p>Además de los enemigos de la zona, cada sala trae <b>enemigos complicados</b> (dos en las salas del fondo), y al guardián lo acompañan dos escuderos:</p><table class="mt">';
    for (const x of G.DUNGEON.extra) { const d = G.ENEMIES[x[0]]; h += '<tr><td>' + img(enemyURL(x[0]), 'en') + '</td><td><b>' + d.name + '</b></td><td>' + AI_TXT[d.ai] + (d.guard ? '. Su escudo detiene casi todo de frente: pégale mientras ataca o está aturdido' : '') + (d.pool ? '. Sus disparos dejan charcos de veneno' : '') + '</td></tr>'; }
    h += '</table><p class="dim">Estos mismos también cuidan las ruinas y, en menor número, andan sueltos por las zonas.</p>';
    const R = G.RIFT, O = G.UNIQ_ODDS, pc = function (v) { return (v * 100 < 1 ? (v * 100).toFixed(2) : num(v * 100)) + '%'; };
    h += '<h3>La Grieta</h3><p>' + img(G.ui_icons.rift, 'big') + ' Está en el Claro del Portal, el centro de El Reverso. Es un calabozo <b>sin fondo</b>: cada profundidad es un calabozo nuevo, y al vencer a su guardián se abre la bajada a la siguiente. Puedes entrar directo a la profundidad que sigue a tu récord, o a la que va después de cada jefe.</p><ul>' +
      '<li><b>Fuerza de los enemigos:</b> × ' + R.base + ' en la profundidad 1 y ' + Math.round((R.grow - 1) * 100) + '% más en cada una (× ' + num(G.riftMult(10)) + ' en la 10, × ' + num(G.riftMult(20)) + ' en la 20, × ' + num(G.riftMult(30)) + ' en la 30). No tiene tope.</li>' +
      '<li><b>Enemigos:</b> cada profundidad trae los de una zona distinta, alternando los dos mundos, y más élites cuanto más hondo.</li>' +
      '<li><b>Jefes:</b> cada ' + R.bossEvery + ' profundidades te espera el Señor del Yermo o la Reina del Reverso en lugar del guardián.</li>' +
      '<li><b>Botín:</b> todo sale de nivel 7 u 8, con más suerte por profundidad, y con estrellas: dos desde la ' + R.q2From + ' y tres desde la ' + R.q3From + '.</li>' +
      '<li><b>Récord:</b> la primera vez que superas una profundidad ganas ' + R.gold + ' de oro por profundidad y un objeto Épico (Legendario si era de jefe).</li></ul>';
    h += '<h3>Objetos únicos</h3><p>Tienen nombre propio, <b>dos vetas</b> (el poder de dos materiales a la vez), un comportamiento distinto al del objeto normal y un bono que solo dan ellos. Siempre son Legendarios de nivel 8 y 20% más fuertes; sus atributos y sus estrellas cambian de una copia a otra. Hay ' + G.UNIQ_KEYS.length + ':</p><table class="mt"><tr><th></th><th>Único</th><th>Es</th><th>Vetas</th><th>Qué hace</th><th>Bono</th></tr>';
    for (const k of G.UNIQ_KEYS) { const U = G.UNIQUES[k]; h += '<tr><td>' + img(G.iconURL(U.base, U.mat)) + '</td><td><b style="color:' + G.UCOL + '">' + U.name + '</b></td><td>' + G.BASES[U.base].name + '</td><td><b style="color:' + G.MATS[U.mat].c[1] + '">' + G.MATS[U.mat].name + '</b> y <b style="color:' + G.MATS[U.mat2].c[1] + '">' + G.MATS[U.mat2].name + '</b></td><td>' + U.desc + '</td><td>' + G.bonusTxt(U.bonus) + '</td></tr>'; }
    h += '</table><table class="mt"><tr><th>Quién lo suelta</th><th>Probabilidad</th></tr>' +
      '<tr><td>Jefe de La Grieta</td><td>' + pc(O.riftBoss(5)) + ' en la 5, ' + pc(O.riftBoss(20)) + ' en la 20 (tope ' + pc(O.riftBoss(999)) + ')</td></tr>' +
      '<tr><td>Guardián de una profundidad</td><td>' + pc(O.riftGuard(1)) + ' en la 1, ' + pc(O.riftGuard(20)) + ' en la 20 (tope ' + pc(O.riftGuard(999)) + ')</td></tr>' +
      '<tr><td>Élite de La Grieta</td><td>' + pc(O.riftElite(1)) + ' en la 1, ' + pc(O.riftElite(20)) + ' en la 20</td></tr>' +
      '<tr><td>Jefe de un mundo</td><td>1 entre ' + Math.round(1 / O.boss) + '</td></tr><tr><td>Guardián de un calabozo</td><td>1 entre ' + Math.round(1 / O.guard) + '</td></tr>' +
      '<tr><td>Cualquier enemigo de La Grieta</td><td>1 entre ' + G.fmt(Math.round(1 / O.rift)) + '</td></tr>' +
      '<tr><td>El Reverso: élite / enemigo común</td><td>1 entre ' + G.fmt(Math.round(1 / O.elite1)) + ' / 1 entre ' + G.fmt(Math.round(1 / O.mob1)) + '</td></tr>' +
      '<tr><td>Las Ocho Vetas: élite / enemigo común</td><td>1 entre ' + G.fmt(Math.round(1 / O.elite0)) + ' / 1 entre ' + G.fmt(Math.round(1 / O.mob0)) + '</td></tr></table><p class="dim">La suerte multiplica todas estas probabilidades.</p>';
    h += '<h3>Élites</h3><p>Se reconocen de lejos: los humanos llevan penacho rojo, hombreras doradas y un arma mejor; los animales y criaturas son más oscuros, con ojos rojos y púas. Tienen 4 veces la vida y 40% más daño, y cada clase hace algo propio:</p><ul>' +
      '<li><b>Los que pegan de cerca:</b> golpean dos veces seguidas.</li><li><b>Los que embisten:</b> embisten dos veces.</li>' +
      '<li><b>Los que disparan:</b> lanzan un abanico más ancho y, cada tres disparos, un anillo completo de proyectiles.</li><li><b>Los brutos:</b> su golpe en área además lanza esquirlas en todas direcciones.</li>' +
      '<li><b>Todos menos los que disparan</b> dan un grito cada 9 segundos que acelera 30% a los que tengan cerca, y se mueven 25% más rápido cuando les queda poca vida.</li></ul>';
    h += '<h3>Bestias</h3><p>' + img(G.ui_icons.den, 'big') + ' Los animales normales no se doman. Las bestias que sí se doman viven en <b>guaridas</b> (un montículo con una cueva y huesos), custodiadas por una manada de su especie; llevan su nombre en rosa. Hay que bajarles la vida a menos de ' + Math.round(G.TAME_HP * 100) + '%: les sale un corazón, se ponen lentas y dejan de atacar. Entonces te acercas y ' + K('presionas E', 'tocas el botón dorado') + ' con su comida. Ya domada sirve de <b>montura</b> (' + K('tecla F', 'tocas su casilla, abajo') + '; te bajas al atacar o al recibir un golpe) o de <b>compañero</b> que pelea contigo y no puede morir. Se eligen en el establo, que guarda ' + G.stableMax() + ' ahora mismo (4, más 2 por cada nivel del campamento). Otra bestia ocupa la guarida a los 5 minutos.</p><p><b>Quién la custodia:</b> tres o cuatro animales de su especie y un alfa élite. Desde la segunda zona también hay un <b>chamán</b> que los va curando (a la bestia también, así que conviene matarlo antes de intentar domarla). Al ciervo blanco no lo cuida una manada sino dos cazadores furtivos y un escudero.</p>';
    h += '<table class="mt"><tr><th></th><th>Bestia de guarida</th><th>Come</th><th>Probabilidad por intento</th><th>Como montura</th><th>Como compañero</th></tr>';
    for (const k in G.BEASTS) { const d = G.BEASTS[k]; h += '<tr><td>' + img(denURL(k), 'en') + '</td><td><b>' + d.den + '</b></td><td>' + img(G.ui_icons.mat[d.food]) + ' ' + G.MATL[d.food].name + '</td><td>' + Math.round(d.chance * 100) + '%</td><td>+' + d.mount + '% de velocidad</td><td>' + num(9 * d.atk) + ' de daño cada ' + d.cd + ' s</td></tr>'; }
    h += '</table><p class="dim">Las bestias de guarida tienen ' + G.DEN_HP + ' veces la vida de un animal normal. El daño del compañero se multiplica por el nivel de la zona donde la domaste y sube 2% por cada nivel tuyo. Una de cada ' + G.MYTHIC_ODDS + ' bestias de guarida aparece <b style="color:#ffd84a">mítica</b>: brilla, tiene el triple de vida, solo acepta manjar, y ya domada da +15% más de velocidad y 60% más de daño. El manjar duplica la probabilidad con las bestias normales.</p>';
    h += '<h3>Compañeros de la taberna</h3><table class="mt"><tr><th></th><th>Compañero</th><th>Qué hace</th><th>Contratarlo cuesta</th></tr>';
    for (const k in G.ALLIES) { const A = G.ALLIES[k]; h += '<tr><td>' + img(G.spr.ally[k].f[0].toDataURL(), 'en') + '</td><td><b>' + A.name + '</b></td><td>' + A.role + '. Base: ' + num(10 * A.atk) + ' de daño cada ' + A.cd + ' s' + (A.heal ? ', y cura ' + Math.round(A.heal * 100) + '% de tu vida' : '') + '</td><td>' + G.fmt(A.cost) + ' de oro</td></tr>'; }
    h += '</table><p class="dim">Te acompaña uno a la vez, además de tu bestia. Suben hasta nivel ' + G.allyMax() + ' (la taberna mejorada sube ese tope hasta 8) pagando 250 × nivel² de oro; cada nivel da 25% más. Su daño se multiplica por el nivel de la zona más lejana a la que hayas llegado.</p>';
    h += '<h3>Recursos</h3><p>' + K('Apunta con el mouse a lo que tienes enfrente y presiona E (se puede dejar presionada).', 'Acércate a un árbol, roca o arbusto y deja presionado el botón dorado.') + ' No ocupan mochila. Lo recolectado vuelve a crecer en ' + Math.round(G.REGROW / 60) + ' minutos, cuando estás lejos.</p><table class="mt"><tr><th></th><th>Recurso</th><th>De dónde sale</th></tr>';
    for (const k of G.MATL_KEYS) h += '<tr><td>' + img(G.ui_icons.mat[k]) + '</td><td><b>' + G.MATL[k].name + '</b></td><td>' + G.MATL[k].from + '</td></tr>';
    h += '</table><h3>Recetas (en tu casa)</h3><p>Los tónicos, la comida y lo que se lanza <b>se guardan</b> al hacerlos y no ocupan mochila. Hasta ' + G.BAR_N + ' van en la <b>barra de abajo</b>, junto a la poción, y se usan ' + K('con las teclas 1 a 4', 'tocando su casilla') + '. Lo nuevo entra solo a la primera casilla libre; en tu casa o en la mochila eliges cuáles van en la barra.</p><table class="mt"><tr><th></th><th>Receta</th><th>Cuesta</th><th>Qué hace</th></tr>';
    for (const r of G.RECIPES) { let c = ''; for (const k in r.cost) c += img(G.ui_icons.mat[k]) + r.cost[k] + ' '; h += '<tr><td>' + (r.give.cons ? img(G.ui_icons.cons[r.give.cons]) : '') + '</td><td><b>' + r.name + '</b></td><td>' + c + '</td><td>' + r.desc + '</td></tr>'; }
    h += '</table><h3>Tu casa y tu granja</h3><table class="mt"><tr><th>Mejora</th><th>Cuesta</th><th>Qué da</th></tr>';
    for (const kind of ['casa', 'huerto', 'corral']) G.HOME[kind].forEach(function (L) { if (!L.perks.length) return; let c = ''; for (const k in L.cost) c += img(G.ui_icons.mat[k]) + L.cost[k] + ' '; h += '<tr><td><b>' + L.name + '</b></td><td>' + (c || '—') + '</td><td>' + L.perks.join('. ') + '.</td></tr>'; });
    h += '</table><table class="mt"><tr><th></th><th>Se siembra</th><th>Tarda</th><th>Da</th><th>Pide</th></tr>';
    for (const c in G.CROPS) { const C = G.CROPS[c]; h += '<tr><td>' + img(G.ui_icons.mat[C.gives || c]) + '</td><td><b>' + C.name + '</b></td><td>' + Math.round(C.secs / 60) + ' minutos</td><td>' + C.n + ' de ' + G.MATL[C.gives || c].name.toLowerCase() + '</td><td>' + G.HOME.huerto[C.need || 1].name + '</td></tr>'; }
    h += '</table><p class="dim">Las parcelas y el corral avanzan aunque andes lejos, mientras el juego esté abierto. Al cosechar se vuelve a sembrar lo mismo. El huerto se ve en el campamento, junto a tu casa: ahí se nota cómo crece cada parcela, y al acercarte cuando algo brilla lo cosechas de una vez.</p>';
    h += '<h3>Desafíos</h3><p>En el tablero junto al ayuntamiento hay siempre tres: uno fácil, uno medio y uno difícil. Al cumplir uno se cobra ahí y sale otro. Dan oro, experiencia y un objeto con rareza mínima asegurada (Poco común, Raro o Épico según la dificultad). Cada 5 cumplidos hay un Épico extra. Cambiar uno que no te guste cuesta oro.</p>';
    h += '<h3>Efectos temporales</h3><ul>';
    for (const k in G.BUFFS) h += '<li><b style="color:' + G.BUFFS[k].c + '">' + G.BUFFS[k].name + ':</b> ' + G.BUFFS[k].desc + '.</li>';
    return h + '</ul>';
  }

  function tabJefes() {
    const R = G.BOSS_REW;
    let h = '<h3>La cadena</h3><p>En los dos mundos el jefe ya no espera en el mapa: hay que <b>invocarlo</b>. Cada mundo tiene su propia cadena, con la misma forma:</p><ul>' +
      '<li><b>9 cuevas ocultas</b>, cada una con un custodio que guarda un <b>artefacto</b>. Llevan su nombre encima; no salen en el minimapa hasta que pasas cerca o compras una pista en el tablero de jefes.</li>' +
      '<li><b>3 jefes</b>, cada uno con su altar (punto rojo en el mapa). Un altar pide sus <b>3 artefactos</b> (se quedan contigo) y <b>6 trofeos</b> de caza (se gastan en cada invocación).</li>' +
      '<li>Cada jefe se invoca en <b style="color:' + G.TIERS[0].c + '">bronce</b>, <b style="color:' + G.TIERS[1].c + '">plata</b> u <b style="color:' + G.TIERS[2].c + '">oro</b>, desde el principio. Cada dificultad pide 6 trofeos distintos y da mejor premio. Al vencerlo ganas su <b>cabeza</b> de ese color, que se cuelga en la plaza.</li>' +
      '<li>El <b>jefe final</b> pide las tres cabezas en esa dificultad o mejor (no se gastan) y desbloquea piezas de su armadura. El de Las Ocho Vetas abre además el portal a El Reverso.</li></ul>';
    h += '<h3>Cómo son las peleas</h3><p>En una <b>arena cerrada</b>: entras con tu bestia y tu compañero y no hay salida hasta que uno de los dos caiga. Si caes, vuelves al altar y hay que invocarlo otra vez (los trofeos ya se gastaron). <b>Cada jefe se vence de otra manera</b> (abajo dice cómo): unos son inmunes hasta que rompes sus defensas o vences a su horda; a otros siempre se les puede pegar, pero hay que romper su armadura pieza por pieza, cortar su hechizo, rodearlos, esperar a que tomen cuerpo o encontrar a la verdadera. La barra de arriba dice en cada momento qué toca hacer. Su vida no baja de ciertos cortes hasta la siguiente ronda: ' + G.BOSS_GATES.map(function (g, i) { return (g.length + 1) + ' rondas en ' + G.TIERS[i].name.toLowerCase(); }).join(', ') + '. En cada ronda llega una horda con <b>campeones</b>, monstruos grandes que pelean como élites; en plata el primero de cada grupo es élite y en oro llega uno más de cada tipo. En plata y oro el jefe ataca ' + Math.round((1 - G.BOSS_PACE[1]) * 100) + '% y ' + Math.round((1 - G.BOSS_PACE[2]) * 100) + '% más seguido.</p>';
    G.CHAINS.forEach(function (CH, ci) {
      const wd = G.WORLDS[G.chainWorld(ci)], caves = G.CAVE_KEYS.filter(function (k) { return CH.bosses.indexOf(G.CAVES[k].boss) >= 0; }), ids = CH.bosses.concat([CH.final]);
      h += '<h2>' + wd.name + '</h2><h3>Cuevas y artefactos</h3><p>' + img(G.ui_icons.cueva[CH.bosses[0]], 'big') + ' Más largas que un calabozo (' + G.CAVE_ROOMS[0] + ' a ' + G.CAVE_ROOMS[1] + ' salas), con más élites y tres guardias en la boca. Al fondo, el custodio con su escolta: pelea como el élite de su especie y cada tanto llama refuerzos. La primera vez da el artefacto; cada vez, su marca (un trofeo de oro).</p><table class="mt"><tr><th></th><th>Artefacto</th><th>Cueva</th><th>Zona</th><th>Custodio</th><th>Lo pide</th></tr>';
      for (const k of caves) { const cv = G.CAVES[k], d = G.ENEMIES[cv.cust]; h += '<tr><td>' + img(G.ui_icons.art[k]) + '</td><td><b' + (G.hasArt(k) ? ' style="color:#ff7ae0"' : '') + '>' + (G.hasArt(k) ? '✦ ' : '') + cv.art[0] + '</b></td><td>' + cv.name + '</td><td>' + wd.zones[cv.zone].name + ' · nivel ' + cv.zone * 2 + '</td><td>' + d.name + ' · ' + d.hp + ' de vida base · refuerzos cada ' + d.cust.every + ' s</td><td>' + G.BOSSES[cv.boss].name + '</td></tr>'; }
      h += '</table><h3>Jefes</h3><table class="mt"><tr><th></th><th>Jefe</th><th>Cómo se le gana</th><th>Sus campeones</th><th>Vida base</th><th>Fuerza</th></tr>';
      for (const id of ids) {
        const B = G.BOSSES[id], d = G.ENEMIES[id], ch = {};
        for (const w of d.mech.waves || []) for (const q of w) if (G.ENEMIES[q[0]].champ) ch[G.ENEMIES[q[0]].name] = 1;
        h += '<tr><td>' + img(G.ui_icons.boss[id], 'big') + '</td><td><b>' + B.name + '</b>' + (B.final ? '<br><small>jefe final</small>' : '<br><small>altar en ' + wd.zones[B.zone].name + '</small>') + '</td><td>' + B.how + '</td><td>' + Object.keys(ch).join(', ') + '</td><td>' + G.fmt(d.hp) + '</td><td>' + B.mult.map(function (m, i) { return '<span style="color:' + G.TIERS[i].c + '">× ' + num(m) + '</span>'; }).join(' ') + '</td></tr>';
      }
      h += '</table><h3>Trofeos que piden <small>' + G.BOSS_NEED.join(', ') + ' de cada uno en bronce, plata y oro</small></h3><table class="mt"><tr><th>Jefe</th><th style="color:' + G.TIERS[0].c + '">Bronce</th><th style="color:' + G.TIERS[1].c + '">Plata</th><th style="color:' + G.TIERS[2].c + '">Oro</th></tr>';
      for (const id of CH.bosses) { const B = G.BOSSES[id]; h += '<tr><td><b>' + B.name + '</b></td>' + B.troph.map(function (l) { return '<td>' + l.map(function (k) { return '<span class="mat" title="' + G.trophyFrom(k) + '"><i style="background-image:url(' + G.ui_icons.troph[k] + ')"></i>' + G.TROPHIES[k].name + ' <small class="dim">' + G.trophyFrom(k, true) + '</small></span>'; }).join('<br>') + '</td>'; }).join('') + '</tr>'; }
      h += '</table><h3>Premios</h3><table class="mt"><tr><th>Dificultad</th><th>Oro</th><th>Objetos</th><th>Esencias</th><th>Un único</th></tr>';
      G.TIERS.forEach(function (t, i) { const W = G.bossReward(CH.bosses[0], i); h += '<tr><td><b style="color:' + t.c + '">' + t.name + '</b></td><td>' + G.fmt(W.gold) + '</td><td>' + W.items.map(function (r) { return '<span style="color:' + G.RARS[r].c + '">' + G.RARS[r].name + '</span>'; }).join(', ') + (W.q ? ' con ' + '★'.repeat(W.q) : '') + '</td><td>' + W.ess + '</td><td>' + Math.round(W.uniq * 100) + '%</td></tr>'; });
      h += '</table><p class="dim">El jefe final da el doble de oro, un Legendario más y el doble de probabilidad de un único.</p>';
      h += '<h3 style="color:' + G.UCOL + '">La armadura de cada jefe</h3><p>Cada jefe suelta la suya, <b>una pieza por victoria</b> y en orden: pecho, pies, guantes y cabeza; después vuelve a empezar. Hay ' + Math.round(G.SET_DROP.extra * 100) + '% de que caiga una pieza extra y ' + Math.round(G.SET_DROP.all * 100) + '% de que caigan las cuatro de golpe. En plata y oro salen con más estrellas, así que vale la pena repetirlos.</p><table class="mt"><tr><th>Jefe</th><th>Armadura</th><th>Piezas</th><th>Al juntar 2 y 4</th></tr>';
      for (const bid of CH.bosses) { const ds = G.dropSetOf(bid); if (!ds) continue; const Sd = G.SETS[ds]; h += '<tr><td><b>' + G.BOSSES[bid].name + '</b></td><td style="color:' + G.UCOL + '">' + Sd.name + '</td><td>' + Sd.pieces.map(function (k) { const U = G.UNIQUES[k]; return img(G.iconURL(U.base, U.mat)) + ' ' + U.name; }).join('<br>') + '</td><td>' + Sd.tiers.map(function (t) { return '<b>' + t[0] + ':</b> ' + G.bonusTxt(t[1]); }).join('<br>') + '</td></tr>'; }
      h += '</table>';
      const St = G.SETS[CH.set];
      if (St) {
        h += '<h3 style="color:' + G.UCOL + '">' + St.name + '</h3><p>La forja la herrera. Cada victoria contra ' + G.BOSSES[St.boss].name + ' desbloquea dos piezas; cada pieza cuesta oro y esencias de los tres jefes de este mundo, y sale con atributos distintos cada vez. ' + St.tiers.map(function (t) { return '<b>' + t[0] + ' piezas:</b> ' + G.bonusTxt(t[1]); }).join(' · ') + '.</p><table class="mt"><tr><th></th><th>Pieza</th><th>Se desbloquea en</th><th>Cuesta</th><th>Bono propio</th></tr>';
        for (const k of St.pieces) { const U = G.UNIQUES[k], t = G.pieceTier(CH.set, k), c = St.cost[t]; h += '<tr><td>' + img(G.iconURL(U.base, U.mat)) + '</td><td><b style="color:' + G.UCOL + '">' + U.name + '</b><br><small>' + G.BASES[U.base].name + ' · ' + G.MATS[U.mat].name + ' + ' + G.MATS[U.mat2].name + '</small></td><td style="color:' + G.TIERS[t].c + '">' + G.TIERS[t].name + '</td><td>' + G.fmt(c.gold) + ' de oro y ' + c.ess + ' esencia' + (c.ess > 1 ? 's' : '') + ' de cada jefe</td><td>' + G.bonusTxt(U.bonus) + '</td></tr>'; }
        h += '</table>';
      }
    });
    h += '<h3>Trofeos</h3><p>Van en una bolsa aparte, no ocupan mochila. Un enemigo suelta su trofeo normal ' + Math.round(G.TROPHY_P[0] * 100) + '% de las veces y su élite, además, el suyo ' + Math.round(G.TROPHY_P[1] * 100) + '%. Los de oro salen siempre: de una bestia de guarida (al vencerla o domarla), del custodio de una cueva, del guardián de un calabozo según su estilo y, en El Reverso, de los guardianes y jefes de La Grieta. Como referencia de fuerza: el nivel 8 de Las Ocho Vetas es × ' + num(G.LV[7]) + ', el de El Reverso × ' + num(5 * Math.pow(1.17, 7)) + ' y las profundidades 20 y 30 de La Grieta × ' + num(G.riftMult(20)) + ' y × ' + num(G.riftMult(30)) + '.</p>';
    h += '<h3>Modo de prueba</h3><p>Abrir el juego agregando <b>?prueba</b> al final de la dirección (o <b>?prueba=2</b>, <b>?prueba=3</b> para equipo más fuerte) arranca una partida aparte que no se guarda y no toca la tuya: trae todos los artefactos, trofeos y oro de sobra, el portal abierto y viaje directo a cuevas y altares desde cualquier fogata.</p>';
    return h;
  }
  function tabCamp() {
    const P = G.P;
    let h = '<h3>La gente y los lugares del campamento</h3><table class="mt">' +
      '<tr><td>' + img(G.spr.npc.mercader.f[0].toDataURL(), 'en') + '</td><td><b>Mercader</b></td><td>Vende pociones a ' + G.campStat('potion', 30) + ' de oro (cada una cura el 40% de tu vida). Compra lo que no quieras: ' + K('clic derecho sobre un objeto de la mochila', 'toca un objeto de la mochila y luego Vender') + ', o los botones para vender todos los Comunes o Poco comunes.</td></tr>' +
      '<tr><td>' + img(G.spr.npc.herrera.f[0].toDataURL(), 'en') + '</td><td><b>Herrera</b></td><td><b>Fusiona:</b> 3 objetos del mismo tipo, material y nivel se vuelven 1 del siguiente nivel; se conserva el mejor de los tres y se consumen los otros dos. Cuenta la mochila y el baúl, no lo que traes puesto. <b>Sube de nivel con oro</b> cualquier objeto, hasta el 8.</td></tr>' +
      '<tr><td>' + img(G.ui_icons.baul) + '</td><td><b>Baúl</b></td><td>Está junto a tu casa. Guarda ' + G.stashMax() + ' objetos ahora mismo. Clic para pasar un objeto entre el baúl y la mochila; también puedes guardar todo de un jalón y ordenarlo.</td></tr>' +
      '<tr><td>' + img(G.ui_icons.hall[G.hallTier()], 'big') + '</td><td><b>Ayuntamiento</b></td><td>Aquí se sube de nivel el campamento con oro. Cada nivel desbloquea o mejora algo (tabla de abajo) y cambia cómo se ve.</td></tr>' +
      '<tr><td>' + img(G.ui_icons.chest) + '</td><td><b>Tablero</b></td><td>El letrero junto al ayuntamiento: tres desafíos con premio.</td></tr>' +
      '<tr><td>' + img(G.ui_icons.den) + '</td><td><b>Establo</b></td><td>El granero rojo: ahí eliges qué bestia montas y cuál te acompaña.</td></tr>' +
      '<tr><td>' + img(G.spr.npc.tabernera.f[0].toDataURL(), 'en') + '</td><td><b>Tabernera</b></td><td>Con ella contratas compañeros que pelean contigo y los subes de nivel con oro.</td></tr>' +
      '<tr><td>' + img(G.ui_icons.mat.madera) + '</td><td><b>Tu casa</b></td><td>Recetas, mejoras de la casa, descanso, parcelas para sembrar y corral.</td></tr>' +
      '<tr><td>' + img(G.ui_icons.wayfire) + '</td><td><b>Fogata del centro</b></td><td>Viaje rápido a las fogatas de viajero que hayas encendido.</td></tr>' +
      '<tr><td>' + img(G.spr.npc.aldeano.f[0].toDataURL(), 'en') + '</td><td><b>Aldeanos y guardias</b></td><td>Dan pistas sobre el mundo.</td></tr></table>';
    h += '<h3>Edificios</h3><p>Se mejoran en el ayuntamiento, cada uno por separado, con oro y recursos. Cada mejora cambia cómo se ve y da algo. El nivel del campamento marca hasta dónde puede llegar cada uno.</p><table class="mt"><tr><th></th><th>Edificio</th><th>Mejora</th><th>Cuesta</th><th>Pide</th><th>Qué da</th></tr>';
    for (const k of G.BUILD_KEYS) G.BUILD[k].lv.forEach(function (L, i) {
      h += '<tr><td>' + (i === G.build[k] ? img(G.ui_icons.build[k][i], 'big') : '') + '</td><td>' + (i === 0 ? '<b>' + G.BUILD[k].name + '</b>' : '') + '</td><td><b' + (i <= G.build[k] ? ' style="color:#ffd84a"' : '') + '>' + L.name + '</b></td><td>' + (L.cost ? G.fmt(L.cost) + ' de oro' + (L.mats ? ' + ' + Object.keys(L.mats).map(function (m) { return L.mats[m] + ' de ' + G.MATL[m].name.toLowerCase(); }).join(', ') : '') : '—') + '</td><td>' + (L.need ? 'nivel ' + L.need : '—') + '</td><td>' + G.buildTxt(k, i) + '</td></tr>';
    });
    h += '</table><p class="dim">Tu casa se mejora aparte, desde la propia casa, y también cambia de aspecto: cabaña, casa y casona.</p>';
    h += '<h3>Niveles del campamento <small>el tuyo es nivel ' + G.camp.lvl + '</small></h3><table class="mt"><tr><th>Nivel</th><th>Nombre</th><th>Cuesta</th><th>Qué da</th></tr>';
    G.CAMP.forEach(function (c, i) { h += '<tr><td><b>' + (i + 1) + '</b></td><td><b' + (i < G.camp.lvl ? ' style="color:#ffd84a"' : '') + '>' + c.name + '</b></td><td>' + (c.cost ? G.fmt(c.cost) + ' de oro' : '—') + (c.mats ? ' + ' + Object.keys(c.mats).map(function (k) { return c.mats[k] + ' de ' + G.MATL[k].name.toLowerCase(); }).join(', ') : '') + '</td><td>' + c.perks.join('. ') + '.</td></tr>'; });
    h += '</table><h3>Filtro de botín</h3><p>Desde el nivel 2 eliges en el inventario qué rarezas se venden solas al recogerlas (Comunes, hasta Poco comunes o hasta Raros). El oro entra al instante, al mismo precio que paga el mercader. <b>Nunca se vende</b> un objeto mejor que el que traes puesto ni uno para un espacio que tengas vacío. Ojo: lo que se vende no sirve para fusionar.</p>';
    h += '<h3>Tu personaje</h3><ul>' +
      '<li><b>Vida:</b> 100, más 12 por cada nivel, más lo que dé tu equipo. Cada corazón es una parte igual de tu vida máxima.</li>' +
      '<li><b>Daño:</b> el de tu arma, +3% por cada nivel, más los bonos del equipo.</li>' +
      '<li><b>Crítico:</b> 5% de base. Un crítico hace el doble de daño (el triple con hacha). La daga suma 15%.</li>' +
      '<li><b>Experiencia:</b> el nivel ' + (P.lvl + 1) + ' te pide ' + G.fmt(G.xpNeed(P.lvl)) + '. Cada nivel pide 27% más que el anterior. Al subir te curas por completo.</li>' +
      '<li><b>Esquiva:</b> se recarga en 1.1 segundos.</li></ul>';
    h += '<h3>Inventario</h3><ul><li><b>Clic</b> en la mochila: equipar. <b>Clic</b> en lo equipado: quitar.</li><li><b>Clic derecho:</b> vender en el campamento, o soltar al suelo si estás afuera.</li><li>La flecha verde <b style="color:#5aff8a">▲</b> marca lo que es mejor que lo que traes puesto.</li></ul>';
    return h;
  }

  ui.renderHelp = function () {
    const first = !G.started;
    let h = '<div class="logo">OCHO VETAS</div><div class="sub">Versión 1.13 · manual</div><div class="mtabs">';
    for (const t of TABS) h += '<button data-tab="' + t[0] + '"' + (ui.helpTab === t[0] ? ' class="on"' : '') + '>' + t[1] + '</button>';
    h += '</div><div class="mscroll">' + (ui.helpTab === 'armas' ? tabArmas() : ui.helpTab === 'mats' ? tabMats() : ui.helpTab === 'zonas' ? tabZonas() : ui.helpTab === 'mundo' ? tabMundo() : ui.helpTab === 'jefes' ? tabJefes() : ui.helpTab === 'camp' ? tabCamp() : tabJugar()) + '</div>' +
      '<div class="hbtns"><button id="btnplay" class="primary">' + (first ? 'Jugar' : 'Seguir jugando') + '</button>' + (G.installPrompt ? '<button id="btninst">Instalar como app</button>' : '') +
      // en el modo de prueba no se ofrece nada que toque la partida real
      (G.codex.test ? '<button id="btnexit">Salir del modo de prueba</button>' : '<button id="btnexp">Exportar partida</button><button id="btnimp">Importar partida</button><button id="btnreset">Borrar partida</button><input type="file" id="impfile" accept=".json,application/json" class="hidden">') + '</div>';
    const el = $('help');
    el.innerHTML = h;
    el.querySelectorAll('.mtabs button').forEach(function (b) { b.onclick = function () { ui.helpTab = b.dataset.tab; ui.renderHelp(); }; });
    $('btnplay').onclick = function () { G.started = true; ui.close(); };
    if ($('btnguide')) $('btnguide').onclick = function () { G.opts.guide = G.opts.guide === false; G.save(); ui.renderHelp(); };
    if ($('btninst')) $('btninst').onclick = function () { const p = G.installPrompt; G.installPrompt = null; if (p) p.prompt(); ui.renderHelp(); };
    if ($('btnexit')) { $('btnexit').onclick = function () { location.href = location.pathname; }; return; }
    $('btnexp').onclick = function () { G.exportSave(); };
    $('btnimp').onclick = function () { $('impfile').click(); };
    $('impfile').onchange = function () { if (this.files[0]) G.importSave(this.files[0]); };
    const br = $('btnreset');
    br.onclick = function () {
      if (br._sure) { G.resetSave(); return; }
      br._sure = true; br.textContent = '¿Seguro? Clic otra vez para borrar todo';
    };
  };

  ui.init = function () {
    const root = document.documentElement.style, I = G.ui_icons;
    root.setProperty('--heart', 'url(' + I.heart + ')'); root.setProperty('--heart0', 'url(' + I.heartEmpty + ')');
    root.setProperty('--coin', 'url(' + I.coin + ')'); root.setProperty('--potion', 'url(' + I.potion + ')');
    const inv = $('inv');
    inv.addEventListener('click', onInvClick);
    inv.addEventListener('contextmenu', onInvContext);
    inv.addEventListener('mousemove', onInvMove);
    inv.addEventListener('mouseleave', function () { if (!G.touch.using) $('tip').classList.add('hidden'); });
    for (const id of ['stash', 'forge']) {
      $(id).addEventListener('mousemove', onInvMove);
      $(id).addEventListener('mouseleave', function () { if (!G.touch.using) $('tip').classList.add('hidden'); });
    }
    $('stash').addEventListener('click', onStashClick);
    $('stash').addEventListener('contextmenu', onStashContext);
    $('forge').addEventListener('click', onForgeClick);
    $('board').addEventListener('click', onBoardClick);
    $('stable').addEventListener('click', onStableClick);
    $('home').addEventListener('click', onHomeClick);
    $('travel').addEventListener('click', onTravelClick);
    $('rift').addEventListener('click', onRiftClick);
    $('altar').addEventListener('click', onAltarClick);
    $('troph').addEventListener('click', function (ev) { const b = ev.target.closest('button'); if (b && b.dataset.act === 'hint') { G.buyHint(); ui.renderTroph(); } });
    $('tavern').addEventListener('click', onTavernClick);
    // Los botones de la ficha responden al soltar el dedo: el iPhone a veces no manda el "clic" que sigue al toque.
    let tipT = null;
    const tipAct = function (ev) {
      const b = ev.target.closest('button');
      if (!b) return;
      if (ev.type === 'touchend') {
        const c = ev.changedTouches[0];
        if (!tipT || Math.hypot(c.clientX - tipT.x, c.clientY - tipT.y) > 12) return; // estaba deslizando, no tocando
        ev.preventDefault();
      }
      if (b.dataset.act !== 'x') invAct(b.dataset.act, b.dataset.src, b.dataset.k);
      $('tip').className = 'hidden';
    };
    $('tip').addEventListener('touchstart', function (ev) { const c = ev.changedTouches[0]; tipT = { x: c.clientX, y: c.clientY }; }, { passive: true });
    $('tip').addEventListener('touchend', tipAct, { passive: false });
    $('tip').addEventListener('click', tipAct);
    $('town').addEventListener('click', onTownClick);
    root.setProperty('--baul', 'url(' + I.baul + ')');
    $('btnrespawn').onclick = function () { G.respawn(); };
  };
})();
