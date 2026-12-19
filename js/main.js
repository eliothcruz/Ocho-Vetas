'use strict';
// ============================================================
// PRINCIPAL: arranque, guardado, teclas, ciclo del juego y dibujo.
// ============================================================
(function () {
  const SAVE_KEY = 'ochovetas_save_v1';
  const cv = document.getElementById('game'), ctx = cv.getContext('2d');
  G.cv = cv; G.cam = { x: 0, y: 0 }; G.zoom = 3; G.started = false; G.activeR = 340;
  G.input = { keys: {}, mx: 0, my: 0, mouseDown: false, dash: false, ax: 0, ay: 0 };
  const I = G.input;

  // ---------- luz, día y noche ----------
  const DAY_LEN = 420; // segundos que dura un día completo
  // [momento del día de 0 a 1, color de la luz ambiente]
  const DAY_KEYS = [[0, [1, 1, 1]], [0.5, [1, 1, 1]], [0.58, [1, 0.74, 0.56]], [0.66, [0.34, 0.38, 0.64]], [0.9, [0.34, 0.38, 0.64]], [0.96, [0.92, 0.74, 0.7]], [1, [1, 1, 1]]];
  // Tinte propio de cada zona: campamento, pradera, bosque, ciénaga, yermo.
  const ZONE_TINT = [
    [[1, 0.97, 0.92], [1, 1, 0.97], [0.8, 0.92, 0.84], [0.8, 0.78, 0.9], [0.9, 0.72, 0.7]],
    [[0.95, 0.92, 1], [0.92, 0.88, 1], [1, 0.84, 0.88], [0.78, 0.86, 0.95], [0.9, 0.96, 1]], // El Reverso
    [[0.6, 0.58, 0.68], [0.46, 0.44, 0.56], [0.46, 0.44, 0.56], [0.46, 0.44, 0.56], [0.46, 0.44, 0.56]] // calabozos
  ];
  G.dayT = DAY_LEN * 0.06; G.nightK = 0;
  const zt = [1, 1, 1], amb = [1, 1, 1];
  let LM = G.mk(4, 4), lctx = LM.getContext('2d'), VIG = null;
  const lights = [];
  G.amb = []; // partículas de ambiente

  function dayColor() {
    const ph = (G.dayT % DAY_LEN) / DAY_LEN;
    for (let i = 1; i < DAY_KEYS.length; i++) {
      if (ph <= DAY_KEYS[i][0]) {
        const a = DAY_KEYS[i - 1], b = DAY_KEYS[i], k = (ph - a[0]) / (b[0] - a[0]);
        return [a[1][0] + (b[1][0] - a[1][0]) * k, a[1][1] + (b[1][1] - a[1][1]) * k, a[1][2] + (b[1][2] - a[1][2]) * k];
      }
    }
    return [1, 1, 1];
  }

  function resize() {
    // Perfil de celular: cualquier pantalla chica. Cambia la distribución de la interfaz (ver body.movil en index.html).
    const small = Math.min(innerWidth, innerHeight) < 600;
    document.body.classList.toggle('movil', small);
    // El lienzo usa los pixeles reales de la pantalla (hasta 2x), así el pixel art queda nítido y cabe más mundo.
    const dpr = G.dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(innerWidth * dpr); cv.height = Math.round(innerHeight * dpr);
    G.zoom = small ? Math.max(2, Math.round(cv.height / 280)) : Math.max(2, Math.floor(Math.max(2, Math.round(innerHeight / 250)) * dpr));
    // --us encoge los elementos fijos; --ps encoge los paneles (en celular no: ahí van a pantalla completa)
    const st = document.documentElement.style;
    st.setProperty('--us', small ? G.clamp(innerHeight / 620, 0.5, 1) : G.clamp(Math.min(innerWidth / 900, innerHeight / 520), 0.55, 1));
    st.setProperty('--ps', small ? 1 : Math.min(1, innerWidth / 900, innerHeight / 640));
    G.activeR = Math.max(340, Math.hypot(cv.width, cv.height) / G.zoom / 2 + 60);
    ctx.imageSmoothingEnabled = false;
    LM = G.mk(Math.ceil(cv.width / G.zoom) + 2, Math.ceil(cv.height / G.zoom) + 2); lctx = LM.getContext('2d');
    // viñeta: oscurece un poco las orillas de la pantalla
    VIG = G.mk(Math.ceil(cv.width / 4), Math.ceil(cv.height / 4));
    const v = VIG.getContext('2d'), w = VIG.width, h = VIG.height, gr = v.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.42, w / 2, h / 2, Math.hypot(w, h) * 0.56);
    gr.addColorStop(0, 'rgba(8,4,20,0)'); gr.addColorStop(1, 'rgba(8,4,20,0.5)');
    v.fillStyle = gr; v.fillRect(0, 0, w, h);
  }

  // ---------- guardado ----------
  G.save = function () {
    if (G.noSave) return;
    try {
      const P = G.P, expAll = Object.assign({}, G.exploredAll), buffs = {};
      const inDun = G.wi === 2 && G.dun; // dentro de un calabozo se guarda como si estuvieras en su entrada
      if (!inDun) expAll[G.wi] = G.packExplored();
      for (const k in P.buffs) if (P.buffs[k] > G.time) buffs[k] = Math.round(P.buffs[k] - G.time); // se guarda lo que les queda
      localStorage.setItem(SAVE_KEY, JSON.stringify({ v: 2, w: G.W, wi: inDun ? G.dun.parent : G.wi, started: G.started, day: G.dayT,
        p: { x: inDun ? G.dun.x : P.x, y: inDun ? G.dun.y + 6 : P.y, hp: P.hp, lvl: P.lvl, xp: P.xp, gold: P.gold, potions: P.potions, equip: P.equip, bag: P.bag, buffs: buffs },
        codex: G.codex, expAll: expAll, camp: G.camp, stash: G.stash, opts: G.opts,
        mats: G.mats, beasts: G.beasts, beastUse: G.beastUse, home: G.home, allies: G.allies, troph: G.troph, build: G.build, cons: G.cons, bar: G.bar, grave: G.grave }));
    } catch (err) { /* sin espacio o sin permiso: se sigue jugando sin guardar */ }
  };
  // Respaldo de la partida en un archivo, y de vuelta.
  G.exportSave = function () {
    G.save();
    const data = localStorage.getItem(SAVE_KEY);
    if (!data) return;
    const a = document.createElement('a'), url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
    a.href = url; a.download = 'ochovetas-partida-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 3000);
    G.toast('Partida exportada. Guarda ese archivo en un lugar seguro.', 4500);
  };
  G.importSave = function (file) {
    if (G.codex.test) return; // el modo de prueba nunca toca la partida guardada
    const r = new FileReader();
    r.onload = function () {
      let d = null;
      try { d = JSON.parse(r.result); } catch (err) { d = null; }
      if (!d || !d.p || !(d.p.lvl >= 1)) { G.toast('Ese archivo no es una partida de Ocho Vetas.', 4500); return; }
      G.noSave = true;
      localStorage.setItem(SAVE_KEY, r.result);
      location.reload();
    };
    r.readAsText(file);
  };
  G.resetSave = function () {
    if (G.codex.test) return;
    G.noSave = true;
    try { localStorage.removeItem(SAVE_KEY); } catch (err) { /* nada */ }
    location.reload();
  };
  function sameMapSize(d) { return d.w === G.W; }
  function validItem(it) {
    return it && G.BASES[it.base] && G.MATS[it.mat] && it.lvl >= 1 && it.lvl <= 8 && G.RARS[it.rar] && (!it.q || G.QM[it.q]) && (!it.u || G.UNIQUES[it.u]) && Array.isArray(it.aff) && it.aff.every(function (a) { return G.AFFIXES[a.k]; });
  }
  // Todo lo que no venga en la partida guardada (por ser de una versión anterior) arranca en su valor inicial.
  function load() {
    let d = null;
    const test = G.testLevel(); // modo de prueba: partida aparte que no se guarda ni toca la tuya
    if (test) G.noSave = true;
    else try { d = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (err) { d = null; }
    G.codex = { found: {}, relics: [], kills: 0, items: 0, rar: [0, 0, 0, 0, 0], deaths: 0, chests: 0 };
    const sameMap = !!d && d.w === G.W; // si el mapa cambió de tamaño, la posición y lo descubierto ya no sirven
    if (d && d.p) {
      Object.assign(G.codex, d.codex || {});
      G.codex.relics = (G.codex.relics || []).filter(function (k) { return G.RELICS[k]; });
      if (d.camp && d.camp.lvl >= 1) G.camp.lvl = Math.min(G.CAMP.length, Math.floor(d.camp.lvl));
      if (d.build) { for (const k of G.BUILD_KEYS) if (d.build[k] > 0) G.build[k] = G.clamp(Math.floor(d.build[k]), 0, G.BUILD[k].lv.length - 1); }
      else { // partida de antes de los edificios: conserva lo que ya daba su nivel de campamento
        if (G.camp.lvl >= 3) G.build.mercado = 2;
        if (G.camp.lvl >= 4) G.build.fragua = G.camp.lvl >= 5 ? 3 : 2;
      }
      if (Array.isArray(d.stash)) G.stash = d.stash.filter(validItem);
      if (d.opts && isFinite(d.opts.autoSell)) G.opts.autoSell = G.clamp(Math.floor(d.opts.autoSell), -1, 2);
      if (d.grave && isFinite(d.grave.x) && isFinite(d.grave.y) && sameMapSize(d)) { // tu tumba, si quedó una pendiente
        const eq = {};
        for (const k of G.SLOTS) if (d.grave.equip && validItem(d.grave.equip[k]) && G.BASES[d.grave.equip[k].base].slot === k) eq[k] = d.grave.equip[k];
        G.grave = { k: 'tumba', wi: d.grave.wi ? 1 : 0, x: d.grave.x, y: d.grave.y, tx: Math.floor(d.grave.x / 16), ty: Math.floor(d.grave.y / 16), equip: eq, bag: (d.grave.bag || []).filter(validItem) };
      }
      if (d.opts && d.opts.mute) G.opts.mute = true;
      if (d.opts && d.opts.guide === false) G.opts.guide = false;
      if (d.mats) for (const k of G.MATL_KEYS) if (d.mats[k] > 0) G.mats[k] = Math.floor(d.mats[k]);
      if (d.cons) for (const k in G.CONS) if (d.cons[k] > 0) G.cons[k] = Math.floor(d.cons[k]);
      if (Array.isArray(d.bar)) G.bar = G.bar.map(function (v, i) { return G.CONS[d.bar[i]] ? d.bar[i] : null; });
      if (d.troph) for (const k in d.troph) if (G.TROPHIES[k] && d.troph[k] > 0) G.troph[k] = Math.floor(d.troph[k]);
      if (Array.isArray(d.beasts)) G.beasts = d.beasts.filter(function (b) { return b && G.BEASTS[b.sp]; });
      if (d.beastUse) { G.beastUse.mount = G.beasts[d.beastUse.mount] ? d.beastUse.mount : -1; G.beastUse.comp = G.beasts[d.beastUse.comp] ? d.beastUse.comp : -1; }
      if (d.home) { G.home.casa = G.clamp(d.home.casa | 0, 1, G.HOME.casa.length); G.home.huerto = G.clamp(d.home.huerto | 0, 0, G.HOME.huerto.length - 1); if (d.home.stock) G.home.stock = d.home.stock; }
      if (d.home) {
        G.home.corral = G.clamp(d.home.corral | 0, 0, G.HOME.corral.length - 1);
        if (Array.isArray(d.home.plots)) G.home.plots = d.home.plots.map(function (pl) { return pl && G.CROPS[pl.c] ? { c: pl.c, t: +pl.t || 0 } : null; });
      }
      if (d.allies && d.allies.owned) {
        for (const k in G.ALLIES) if (d.allies.owned[k] >= 1) G.allies.owned[k] = G.clamp(d.allies.owned[k] | 0, 1, G.ALLY_MAX);
        if (G.allies.owned[d.allies.use]) G.allies.use = d.allies.use;
      }
      if (!sameMap) { G.codex.ways = {}; G.mapGrew = true; }
      G.exploredAll = sameMap && d.expAll ? d.expAll : {};
    }
    G.setWorld(sameMap && G.WORLDS[d.wi] ? d.wi : 0);
    const P = G.P = G.newPlayer();
    P.x = G.world.spawn.x; P.y = G.world.spawn.y;
    if (d && d.p) {
      const s = d.p;
      P.lvl = s.lvl || 1; P.xp = s.xp || 0; P.gold = s.gold || 0; P.potions = s.potions || 0;
      for (const k of G.SLOTS) if (s.equip && validItem(s.equip[k]) && G.BASES[s.equip[k].base].slot === k) P.equip[k] = s.equip[k];
      P.bag = (s.bag || []).filter(validItem);
      if (sameMap && isFinite(s.x) && isFinite(s.y) && G.boxFree(s.x, s.y, 4)) { P.x = s.x; P.y = s.y; }
      if (s.buffs) for (const k in s.buffs) if (G.BUFFS[k]) P.buffs[k] = s.buffs[k];
      G.calcStats();
      P.hp = G.clamp(s.hp || 1, 1, P.stats.maxHp);
      if (isFinite(d.day)) G.dayT = d.day;
      G.started = !!d.started;
    } else { // partida nueva: una espada y un arco para probar los dos estilos
      const sword = { base: 'espada', mat: 0, lvl: 1, rar: 0, aff: [] }, bow = { base: 'arco', mat: 1, lvl: 1, rar: 0, aff: [] };
      P.equip.arma = sword; P.bag.push(bow);
      G.registerItem(sword); G.registerItem(bow);
      G.calcStats();
      P.hp = P.stats.maxHp;
    }
    if (test) G.setupTest(test);
    G.inCamp = G.levelAt(P.x, P.y) === 0; G.atHome = G.inCamp && G.wi === 0;
    G.ensureChallenges();
  }

  // ---------- teclas y mouse ----------
  addEventListener('keydown', function (e) {
    const k = e.key.toLowerCase();
    if (k === 'tab' || k === ' ') e.preventDefault();
    if (e.repeat) return;
    I.keys[k] = true;
    if (k === 'tab' || k === 'i') { if (G.started) G.ui.toggle('inv'); }
    else if (k === 'c') { if (G.started) G.ui.toggle('codex'); }
    else if (k === 'h') { if (G.started) G.ui.toggle('help'); }
    else if (k === 'escape') { if (G.started) G.ui.close(); }
    else if (k === 'm') G.ui.bigMap = !G.ui.bigMap;
    else if (k === 'n') { G.opts.mute = !G.opts.mute; if (G.audioMute) G.audioMute(); G.toast(G.opts.mute ? 'Sonido apagado' : 'Sonido encendido', 1500); }
    else if (!G.ui.open) {
      if (k === ' ') I.dash = true;
      else if (k === 'q') G.usePotion();
      else if (k >= '1' && k <= '4' && k.length === 1) G.useBar(+k - 1);
      else if (k === 'e') G.interact();
      else if (k === 'f') G.toggleMount();
      else if (k === 'r' && G.P.dead) G.respawn();
    }
  });
  addEventListener('keyup', function (e) { I.keys[e.key.toLowerCase()] = false; });
  addEventListener('blur', function () { I.keys = {}; I.mouseDown = false; });
  addEventListener('mousemove', function (e) { I.mx = e.clientX * G.dpr; I.my = e.clientY * G.dpr; });
  cv.addEventListener('mousedown', function (e) { if (e.button === 0) I.mouseDown = true; });
  addEventListener('mouseup', function (e) { if (e.button === 0) I.mouseDown = false; });
  cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  addEventListener('resize', resize);
  // El navegador avisa cuando el juego se puede instalar como app; se guarda el aviso para el botón del manual.
  addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); G.installPrompt = e; if (G.ui.open === 'help') G.ui.renderHelp(); });
  addEventListener('appinstalled', function () { G.installPrompt = null; G.toast('Ocho Vetas quedó instalado como app.', 4000); });
  addEventListener('beforeunload', function () { G.save(); });

  // ---------- partículas de ambiente ----------
  // 0 polen, 1 luciérnaga, 2 espora, 3 brasa, 4 humo, 5 hoja
  function updateAmbient(dt) {
    const P = G.P, z = Math.ceil(G.levelAt(P.x, P.y) / 2), vw = cv.width / G.zoom, vh = cv.height / G.zoom, A = G.amb;
    const spawn = function (kind, n, rate) {
      if (A.length > 90 || Math.random() > rate * dt * n) return;
      const p = { kind: kind, x: G.cam.x + Math.random() * vw, y: G.cam.y + Math.random() * vh, vx: 0, vy: 0, t: 0, dur: 4 + Math.random() * 4, ph: Math.random() * 6.283 };
      if (kind === 0) { p.vx = 6 + Math.random() * 6; p.vy = -2 + Math.random() * 4; }
      else if (kind === 2) { p.vy = -5 - Math.random() * 5; p.vx = (Math.random() - 0.5) * 4; }
      else if (kind === 3) { p.vy = -16 - Math.random() * 16; p.vx = (Math.random() - 0.5) * 10; p.dur = 2 + Math.random() * 2; p.y = G.cam.y + vh * (0.3 + Math.random() * 0.8); }
      else if (kind === 5) { p.vx = 10 + Math.random() * 8; p.vy = 10 + Math.random() * 6; p.dur = 3 + Math.random() * 3; }
      A.push(p);
    };
    const night = G.nightK;
    if (z <= 1) { spawn(0, 1 - night, 3); spawn(1, night, 3); }
    else if (z === 2) { spawn(5, 1 - night, 2); spawn(1, 0.4 + night, 4); }
    else if (z === 3) { spawn(2, 1, 5); spawn(1, night * 0.6, 2); }
    else spawn(3, 1, 9);
    // humo de fogatas y fragua
    for (const pr of G.world.props) {
      if (!pr.smoke || Math.abs(pr.x - P.x) > vw || Math.abs(pr.y - P.y) > vh || Math.random() > dt * 5) continue;
      A.push({ kind: 4, x: pr.x + (pr.smokeDx || 0) + (Math.random() - 0.5) * 4, y: pr.y - (pr.smokeDy || (pr.k === 'forge' ? 30 : 20)), vx: 3 + Math.random() * 4, vy: -12 - Math.random() * 6, t: 0, dur: 2 + Math.random() * 1.5, ph: 0 });
    }
    for (let i = A.length - 1; i >= 0; i--) {
      const p = A[i];
      p.t += dt;
      if (p.kind === 1) { p.vx = Math.cos(p.ph + p.t * 0.9) * 9; p.vy = Math.sin(p.ph * 2 + p.t * 1.3) * 7; }
      else if (p.kind === 5 || p.kind === 0) p.x += Math.sin(p.ph + p.t * 2) * 6 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.t >= p.dur) A.splice(i, 1);
    }
  }

  // ---------- clima ----------
  // Solo se ve: no cambia la pelea. Cada zona tiene el suyo (G.CLIMA_ZONAS); va y viene solo.
  const WX = { kind: null, k: 0, t: 25 + Math.random() * 50, on: false, flash: 0, nextFlash: 8 };
  G.wx = WX;
  function updateWeather(dt) {
    const P = G.P;
    let want = null;
    if (G.wi !== 2) want = (G.CLIMA_ZONAS[G.wi] || [])[Math.ceil(G.levelAt(P.x, P.y) / 2)] || null;
    WX.t -= dt;
    if (WX.t <= 0) { WX.on = !WX.on && Math.random() < 0.65; WX.t = WX.on ? 50 + Math.random() * 70 : 45 + Math.random() * 90; }
    if (WX.kind !== want) { WX.k -= dt / 2; if (WX.k <= 0) { WX.k = 0; WX.kind = want; } } // al cambiar de zona se apaga y entra el de la nueva
    else WX.k = G.clamp(WX.k + (WX.on ? dt / 4 : -dt / 4), 0, 1);
    if (WX.kind === 'tormenta' && WX.k > 0.6) { WX.nextFlash -= dt; if (WX.nextFlash <= 0) { WX.nextFlash = 7 + Math.random() * 14; WX.flash = 0.4; } }
    if (WX.flash > 0) WX.flash -= dt;
  }
  function drawWeather() { // en pantalla, encima de la luz
    const k = WX.k, kind = WX.kind;
    if (k <= 0.01 || !kind) return;
    const w = cv.width, h = cv.height, s = Math.max(1, h / 420), T = G.time, fr = function (v) { return v - Math.floor(v); };
    ctx.globalCompositeOperation = 'source-over';
    if (kind === 'lluvia' || kind === 'tormenta') {
      const st = kind === 'tormenta', n = Math.round((st ? 230 : 140) * k), len = (st ? 18 : 13) * s, sp = (st ? 950 : 700) * s;
      ctx.fillStyle = 'rgba(26,36,66,' + (st ? 0.3 : 0.19) * k + ')'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(190,215,255,' + (st ? 0.6 : 0.5) * k + ')'; ctx.lineWidth = Math.max(1, s * 0.9);
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const y = fr(i * 0.731 + T * sp / (h + 60) * (0.8 + fr(i * 0.37) * 0.4)) * (h + 60) - 30, x = fr(i * 0.618) * (w + h * 0.3) - y * 0.28;
        ctx.moveTo(x, y); ctx.lineTo(x - len * 0.28, y + len);
      }
      ctx.stroke();
      if (WX.flash > 0) { ctx.fillStyle = 'rgba(235,240,255,' + Math.min(0.55, WX.flash * 1.6) * k + ')'; ctx.fillRect(0, 0, w, h); }
    } else if (kind === 'niebla') {
      ctx.fillStyle = 'rgba(196,208,214,' + 0.22 * k + ')'; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 9; i++) {
        const x = (fr(i * 0.37 + T * 0.006 * (1 + (i % 3))) * 1.5 - 0.25) * w, y = (0.08 + fr(i * 0.23) * 0.86) * h, r = (0.24 + (i % 3) * 0.08) * w;
        const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
        gr.addColorStop(0, 'rgba(222,230,234,' + 0.34 * k + ')'); gr.addColorStop(1, 'rgba(214,224,228,0)');
        ctx.fillStyle = gr; ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
    } else if (kind === 'nieve') {
      ctx.fillStyle = 'rgba(205,222,255,' + 0.13 * k + ')'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255,255,255,' + 0.9 * k + ')';
      const n = Math.round(170 * k);
      for (let i = 0; i < n; i++) {
        const y = fr(i * 0.731 + T * (0.035 + (i % 5) * 0.012)) * (h + 10) - 5, x = fr(i * 0.618 + T * 0.01) * w + Math.sin(T * 0.9 + i) * 10 * s, d = (1.6 + (i % 3) * 0.9) * s;
        ctx.fillRect(x, y, d, d);
      }
    } else if (kind === 'ceniza') {
      ctx.fillStyle = 'rgba(58,30,22,' + 0.2 * k + ')'; ctx.fillRect(0, 0, w, h);
      const n = Math.round(130 * k);
      for (let i = 0; i < n; i++) {
        const ember = i % 6 === 0, y = fr(i * 0.381 + T * (ember ? -0.03 : 0.02 + (i % 4) * 0.006)) * h, x = fr(i * 0.618 + T * (0.012 + (i % 3) * 0.006)) * w, d = (1.6 + (i % 3) * 0.8) * s;
        ctx.fillStyle = ember ? 'rgba(255,150,60,' + 0.9 * k + ')' : 'rgba(70,64,70,' + 0.8 * k + ')';
        ctx.fillRect(x, y, d, d);
      }
    }
  }

  // ---------- un paso del juego ----------
  let slowT = 0, saveT = 0, revealT = 0;
  G.step = function (dt) {
    G.time += dt; G.dayT += dt;
    const P = G.P;
    G.updatePlayer(dt);
    // solo se simulan los enemigos cercanos
    G.active.length = 0;
    const R = G.activeR;
    for (const e of G.enemies) if (!e.dead && Math.abs(e.x - P.x) < R && Math.abs(e.y - P.y) < R) G.active.push(e);
    G.updateEnemies(dt);
    G.updateNpcs(dt);
    G.updateProjs(dt);
    G.updateHazards(dt);
    G.updateZones(dt);
    G.updateLoot(dt);
    G.findNear();
    G.updateSystems(dt);
    if (G.updateAudio) G.updateAudio(dt);
    updateAmbient(dt);
    updateWeather(dt);
    for (let i = G.fx.length - 1; i >= 0; i--) { const f = G.fx[i]; f.t += dt; if (f.t >= f.dur) G.fx.splice(i, 1); }
    for (let i = G.texts.length - 1; i >= 0; i--) { const t = G.texts[i]; t.t += dt; t.y -= 22 * dt; if (t.t >= 0.9) G.texts.splice(i, 1); }
    for (let i = G.parts.length - 1; i >= 0; i--) { const p = G.parts[i]; p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.92; p.vy *= 0.92; if (p.t >= p.dur) G.parts.splice(i, 1); }
    if (G.shake > 0) G.shake -= dt;
    // luz ambiente: mezcla del momento del día con el tinte de la zona
    const dc = G.wi === 2 ? [1, 1, 1] : dayColor(), target = ZONE_TINT[G.wi][Math.ceil(G.levelAt(P.x, P.y) / 2)], k = Math.min(1, dt * 1.5);
    for (let i = 0; i < 3; i++) { zt[i] += (target[i] - zt[i]) * k; amb[i] = dc[i] * zt[i]; }
    G.nightK = G.wi === 2 ? 1 : G.clamp((1 - (dc[0] + dc[1]) / 2) / 0.64, 0, 1);
    revealT -= dt;
    if (revealT <= 0) { revealT = 0.2; G.reveal(P.x, P.y, G.sightR()); }
    slowT -= dt;
    if (slowT <= 0) { // cada 2 s: reaparecen enemigos y cofres lejos del jugador
      slowT = 2;
      if (G.enemies.some(function (e) { return e.gone; })) G.enemies = G.enemies.filter(function (e) { return !e.gone; }); // quita a los invocados caídos
      for (const e of G.enemies) if (e.dead && G.time > e.respawn && Math.hypot(e.hx - P.x, e.hy - P.y) > R + 60) G.resetEnemy(e);
      for (const c of G.chests) if (c.open && G.time > c.respawn && Math.hypot(c.x - P.x, c.y - P.y) > R + 60) c.open = false;
    }
    saveT -= dt;
    if (saveT <= 0) { saveT = 15; G.save(); }
  };

  // ---------- dibujo ----------
  function light(x, y, r, c, a, bloom) { lights.push({ x: x, y: y, r: r, c: c, a: a, bloom: bloom || 0 }); }

  // Hacia dónde mira un personaje según a dónde va o apunta.
  function dirOf(dx, dy) { return Math.abs(dy) > Math.abs(dx) * 1.3 ? (dy < 0 ? 'up' : 'down') : 'side'; }
  function angLerp(a, b, t) { return a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t; }

  // Dibuja un personaje con su sombra. dir = 'down' (de frente), 'up' (de espaldas) o 'side'. Devuelve la altura dibujada.
  function drawChar(set, x, y, face, scale, walkT, moving, flash, squash, dir) {
    const s = dir === 'up' && set.up ? set.up : dir === 'side' && set.side ? set.side : set;
    let img;
    if (flash) img = face < 0 ? s.wf : s.w;
    else { const fr = moving ? ((walkT * 8) | 0) & 3 : 0; img = face < 0 ? s.ff[fr] : s.f[fr]; }
    const w = img.width * scale, h = img.height * scale * (squash || 1);
    ctx.drawImage(G.spr.shadow, Math.round(x - w * 0.55), Math.round(y + 2), Math.round(w * 1.1), Math.max(4, Math.round(w * 0.36)));
    ctx.drawImage(img, Math.round(x - w / 2), Math.round(y + 6 - h), Math.round(w), Math.round(h));
    return h;
  }

  // Dibuja un arma y la mano que la sostiene. (hx, hy) = dónde está la mano; el arma sale de ahí hacia el ángulo dado.
  G.drawHeld = function (c, base, mat, hx, hy, ang, mirror, sc, skin) {
    const rot = G.heldRot(base, mat, ang, mirror), w = Math.round(rot.img.width * sc);
    c.drawImage(rot.img, Math.round(hx - rot.r * sc), Math.round(hy - rot.r * sc), w, w);
    const h = Math.max(2, Math.round(2 * sc)), x0 = Math.round(hx - h / 2), y0 = Math.round(hy - h / 2);
    c.fillStyle = '#1a1420'; c.fillRect(x0 - 1, y0 - 1, h + 2, h + 2);
    c.fillStyle = skin || '#f0c8a0'; c.fillRect(x0, y0, h, h);
  };
  // Postura de descanso: el arma en la mano, a un lado del cuerpo, apuntando hacia arriba y un poco hacia afuera.
  // x, y = pies del personaje; sc = su escala.
  G.restPose = function (x, y, side, sc, bob) {
    return { a: -Math.PI / 2 + side * 0.35, hx: x + side * 7 * sc, hy: y + 6 - 6 * sc + (bob || 0), mirror: side > 0, behind: false };
  };
  // Postura con la mano girando alrededor del torso: el arma siempre apunta hacia afuera del cuerpo.
  function orbitPose(x, y, a, sc, mirror, reach) {
    return { a: a, hx: x + Math.cos(a) * (reach || 7) * sc, hy: y + 6 - 7 * sc + Math.sin(a) * 5 * sc, mirror: mirror, behind: Math.sin(a) < -0.3 };
  }
  function drawPose(p, base, mat, sc, skin) { G.drawHeld(ctx, base, mat, p.hx, p.hy, p.a, p.mirror, sc, skin); }

  function playerPose(P, it) {
    const b = G.BASES[it.base];
    if (b.kind !== 'melee') { // a distancia: siempre apunta al cursor
      const k = P.kick > 0 ? P.kick / 0.1 * 3 : 0;
      return orbitPose(P.x, P.y, P.aim, 1, Math.cos(P.aim) < 0, 6 - k);
    }
    const rest = G.restPose(P.x, P.y, P.face, 1, P.moving ? Math.sin(P.walkT * 16) * 0.8 : 0);
    const rec = -P.swing / 0.25; // 0 = acaba de terminar el golpe, 1 = ya volvió al descanso
    if (rec >= 1) return rest;
    const dir = P.swingDir || 1, aim = P.swingAim === undefined ? P.aim : P.swingAim;
    let k = P.swing > 0 ? 1 - P.swing / 0.15 : 1;
    k = 1 - (1 - k) * (1 - k);
    const sw = orbitPose(P.x, P.y, aim + (k - 0.5) * Math.min(P.swingArc, 6.283) * dir, 1, dir > 0);
    if (P.swing > 0) return sw;
    const t = rec * rec * (3 - 2 * rec);
    return { a: angLerp(sw.a, rest.a, t), hx: sw.hx + (rest.hx - sw.hx) * t, hy: sw.hy + (rest.hy - sw.hy) * t, mirror: t < 0.5 ? sw.mirror : rest.mirror, behind: t < 0.5 && sw.behind };
  }
  // Los enemigos levantan el arma mientras avisan y la descargan al pegar.
  function enemyPose(e, sc) {
    const d = e.def, P = G.P;
    if (!e.aggro) return G.restPose(e.x, e.y, e.face, sc, 0);
    const ta = Math.atan2(P.y - e.y, P.x - e.x), sd = Math.cos(ta) >= 0 ? 1 : -1;
    if (d.ai === 'ranged' || d.ai === 'summoner' || d.ai === 'healer') return orbitPose(e.x, e.y, ta, sc, Math.cos(ta) < 0, 6);
    if (e.wind > 0) { e.windSeen = G.time; return orbitPose(e.x, e.y, ta - sd * (1.3 + 1.1 * (1 - e.wind / d.wind)), sc, sd > 0); }
    const st = (G.time - (e.windSeen || -9)) / 0.2;
    if (st < 1) return orbitPose(e.x, e.y, ta - sd * 2.4 + sd * 3.3 * (1 - (1 - st) * (1 - st)), sc, sd > 0);
    return G.restPose(e.x, e.y, sd, sc, 0);
  }

  function drawEnemy(e) {
    if (e.att) { // una pieza de armadura pegada al cuerpo de su jefe
      const st = G.spr.en[e.key], im = e.flash > 0 ? st.w : st.f[((G.time * 4) | 0) & 1];
      ctx.drawImage(im, Math.round(e.x - im.width / 2), Math.round(e.y - im.height / 2));
      e.top = e.y - im.height / 2; e.sc = 0.7;
      return;
    }
    const d = e.def, sc = (d.scale || 1) * (e.elite ? 1.15 : 1) * (e.mythic ? 1.2 : e.den ? 1.1 : 1);
    const set = G.spr.en[e.key + (e.mythic ? '_m' : e.den ? '_d' : e.elite && d.en ? '_e' : '')], held = e.elite && d.heldE ? d.heldE : d.held;
    if (e.mythic) { // una bestia mítica brilla
      ctx.strokeStyle = 'rgba(255,216,74,0.9)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(e.x, e.y + 4, e.r + 5 + Math.sin(G.time * 6), (e.r + 5) * 0.45, 0, 0, 6.283); ctx.stroke();
      light(e.x, e.y - 6, 46, 6, 0.9, 0.7);
    }
    if (e.elite || d.boss || d.decoy || e.red) { // aura
      ctx.strokeStyle = d.boss || d.decoy ? 'rgba(255,106,42,0.8)' : e.red ? 'rgba(255,60,60,0.85)' : 'rgba(255,216,74,0.8)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(e.x, e.y + 4, e.r + 4 + Math.sin(G.time * 5), (e.r + 4) * 0.45, 0, 0, 6.283); ctx.stroke();
    }
    const moving = e.aggro || e.returning || Math.hypot(e.tx - e.x, e.ty - e.y) > 3;
    let squash = 1, ox = 0;
    if (d.tpl === 'slime' || d.tpl === 'toad') squash = 1 + Math.sin(e.walkT * 9) * 0.1;
    if (e.wind > 0) squash *= 0.92;
    if (e.lunge > 0) ox = e.face * 3;
    if (d.ghost) ctx.globalAlpha = 0.82;
    if (e.ghostly) ctx.globalAlpha = 0.38;                                              // el Barquero en forma de espectro
    if (d.decoy) ctx.globalAlpha = 0.84 + 0.14 * Math.sin(G.time * 9 + e.hx);            // un reflejo de la Reina titila apenas
    let dir = 'down', pose = null;
    if (e.aggro) dir = dirOf(G.P.x - e.x, G.P.y - e.y); else if (moving) dir = dirOf(e.tx - e.x, e.ty - e.y);
    if (held && !(e.frozen && e.stun > 0)) pose = enemyPose(e, sc);
    if (pose && pose.behind) drawPose(pose, held[0], held[1], sc, d.pal.s);
    const h = drawChar(set, e.x + ox, e.y + (d.ghost || d.float ? -3 + Math.sin(G.time * 4 + e.hx) * 1.5 : 0), e.face, d.big ? 1 : sc, e.walkT, moving, e.flash > 0, squash, dir);
    if (pose && !pose.behind) drawPose(pose, held[0], held[1], sc, d.pal.s);
    if (d.guard) { // el escudo: al frente mientras se cubre, a un lado cuando ataca
      const sh = G.shieldSprite('paves', e.elite ? 4 : 0), open = e.wind > 0 || e.stun > 0;
      ctx.drawImage(sh, Math.round(e.x + e.face * (open ? -7 : 4) * sc - 4.5 * sc), Math.round(e.y - 7 * sc), Math.round(9 * sc), Math.round(11 * sc));
    }
    ctx.globalAlpha = 1;
    const top = e.y + 6 - h;
    e.top = top; e.sc = sc;
    if (e.frozen && e.stun > 0) { ctx.fillStyle = 'rgba(140,220,255,0.55)'; ctx.fillRect(Math.round(e.x - e.r - 1), Math.round(top), Math.round(e.r * 2 + 2), Math.round(h)); }
    else if (e.stun > 0) { ctx.fillStyle = '#ffe070'; ctx.fillRect(Math.round(e.x - 4 + Math.sin(G.time * 12) * 3), Math.round(top - 3), 2, 2); ctx.fillRect(Math.round(e.x + 2 - Math.sin(G.time * 12) * 3), Math.round(top - 4), 2, 2); }
    if (e.burn) { ctx.fillStyle = (G.time * 12 | 0) & 1 ? '#ff7a1a' : '#ffd84a'; ctx.fillRect(Math.round(e.x - 3 + Math.sin(G.time * 20) * 2), Math.round(top + 1), 2, 3); ctx.fillRect(Math.round(e.x + 2), Math.round(top + 4 + Math.cos(G.time * 17) * 2), 2, 2); light(e.x, e.y - 6, 22, 0, 0.5); }
    if (e.poison) { ctx.fillStyle = '#7be07b'; ctx.fillRect(Math.round(e.x + 3), Math.round(top + 2 + ((G.time * 14) % 6)), 2, 2); ctx.fillRect(Math.round(e.x - 5), Math.round(top + 5 + ((G.time * 11) % 5)), 1, 2); }
    if (e.slow > 0 && !e.frozen) { ctx.fillStyle = '#9fe0ff'; ctx.fillRect(Math.round(e.x - 2), Math.round(e.y + 5), 4, 1); }
    if (d.frontGuard && e.fa !== undefined && e.stun <= 0) { // la coraza de la Sierpe: un arco hacia donde mira
      ctx.strokeStyle = 'rgba(200,240,255,' + (0.6 + 0.2 * Math.sin(G.time * 5)) + ')'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(e.x, e.y - 8, e.r + 14, e.fa - 1.25, e.fa + 1.25); ctx.stroke();
    }
    if (e.inv && !e.ghostly) { // protegido: una burbuja alrededor
      ctx.strokeStyle = 'rgba(170,225,255,' + (0.55 + 0.25 * Math.sin(G.time * 6)) + ')'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(e.x, e.y + 6 - h / 2, e.r + 10, h / 2 + 4, 0, 0, 6.283); ctx.stroke();
    }
    if (d.part) light(e.x, e.y - 8, 30, 3, 0.5);
    if (d.boss || d.decoy) light(e.x, e.y - 10, 90, 2, 0.8, 0.5);
    else if (d.ghost) light(e.x, e.y - 8, 26, 4, 0.5);
  }
  // Barra de vida, nombre y aviso de ataque: se dibujan después de la luz para que siempre se lean.
  function drawEnemyInfo(e) {
    const d = e.def, top = e.top;
    if (top === undefined) return;
    if (e.ar && e.ar.chan) { // canalización del Heraldo: el aro se vacía con el tiempo y se llena de verde con tu daño
      const ch = e.ar.chan, cy = e.y - 12;
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(13,11,18,0.7)'; ctx.beginPath(); ctx.arc(e.x, cy, 30, 0, 6.283); ctx.stroke();
      ctx.lineWidth = 2; ctx.strokeStyle = '#8adcff'; ctx.beginPath(); ctx.arc(e.x, cy, 30, -1.571, -1.571 + 6.283 * Math.max(0, ch.t / ch.dur)); ctx.stroke();
      ctx.strokeStyle = '#7be07b'; ctx.beginPath(); ctx.arc(e.x, cy, 26, -1.571, -1.571 + 6.283 * Math.min(1, ch.dealt / ch.need)); ctx.stroke();
    }
    const show = (e.aggro || e.hp < e.maxHp) && !d.arena && !d.decoy, by = Math.round(top - 5); // el jefe de una arena lleva su barra grande arriba
    if (show) {
      const bw = Math.round(14 * e.sc), bx = Math.round(e.x - bw / 2);
      ctx.fillStyle = '#1a1420'; ctx.fillRect(bx - 1, by - 1, bw + 2, 4);
      ctx.fillStyle = '#4a1a22'; ctx.fillRect(bx, by, bw, 2);
      ctx.fillStyle = d.boss ? '#ff6a2a' : e.den ? '#ff7ab0' : e.elite ? '#ffd84a' : '#f0505a'; ctx.fillRect(bx, by, Math.max(0, Math.round(bw * e.hp / e.maxHp)), 2);
    }
    if (e.den || ((e.elite || d.boss) && show)) { // nombre: jefes, élites y la bestia de la guarida
      ctx.font = 'bold 5px sans-serif'; ctx.textAlign = 'center';
      const label = e.den ? (e.mythic ? '✦ ' : '') + G.BEASTS[e.key].den : d.boss || d.champ ? d.name : (d.en || 'Élite');
      ctx.fillStyle = '#1a1420'; ctx.fillText(label, e.x + 0.5, by - 2.5);
      ctx.fillStyle = e.den ? (e.mythic ? '#ffd84a' : '#ff9ac0') : d.boss ? '#ff8a3a' : '#ffd84a'; ctx.fillText(label, e.x, by - 3);
    }
    if (e.den && e.hp < e.maxHp * G.TAME_HP) { // corazón: está débil y se puede domar
      const hx = Math.round(e.x) - 3, hy = Math.round(top - 19 + Math.sin(G.time * 5) * 1.5);
      ctx.fillStyle = '#1a1420'; ctx.fillRect(hx - 1, hy - 1, 9, 7);
      ctx.fillStyle = '#ff7ab0'; ctx.fillRect(hx, hy, 3, 3); ctx.fillRect(hx + 4, hy, 3, 3); ctx.fillRect(hx + 1, hy + 2, 5, 2); ctx.fillRect(hx + 2, hy + 4, 3, 1);
      ctx.fillStyle = '#ffd0e0'; ctx.fillRect(hx + 1, hy, 1, 1);
    }
    if (e.wind > 0) {
      ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center';
      ctx.fillStyle = '#1a1420'; ctx.fillText('!', e.x + 0.6, top - 9.4);
      ctx.fillStyle = '#ff5a5a'; ctx.fillText('!', e.x, top - 10);
    }
  }

  // Fila del lomo de un animal: la parte de arriba de su cuerpo a media espalda (sin contar cabeza ni cuernos).
  function seatRow(img) {
    const w = img.width, h = img.height, d = img.getContext('2d').getImageData(0, 0, w, h).data, tops = [];
    for (let x = Math.floor(w * 0.3); x <= Math.floor(w * 0.6); x++) {
      let t = h;
      for (let y = 0; y < h; y++) if (d[(y * w + x) * 4 + 3] > 40) { t = y; break; }
      tops.push(t);
    }
    tops.sort(function (a, b) { return a - b; });
    return tops[tops.length >> 1];
  }
  // Colores del pantalón y la bota del jugador, tomados de su propio dibujo.
  function legColors() {
    const sp = G.spr.player;
    if (!sp._leg) {
      const im = sp.side.f[0], w = im.width, h = im.height, d = im.getContext('2d').getImageData(0, 0, w, h).data;
      const at = function (y) {
        for (let x = (w >> 1) - 1; x < w; x++) { const i = (y * w + x) * 4; if (d[i + 3] > 200 && d[i] + d[i + 1] + d[i + 2] > 130) return 'rgb(' + d[i] + ',' + d[i + 1] + ',' + d[i + 2] + ')'; }
        return '#5a3a2a';
      };
      sp._leg = [at(h - 4), at(h - 2)];
    }
    return sp._leg;
  }

  function drawPlayer() {
    const P = G.P;
    if (P.dead) return;
    const mb = P.mounted ? G.beasts[G.beastUse.mount] : null;
    const it = P.equip.arma, pose = it && !mb ? playerPose(P, it) : null, skin = G.spr.player.skin;
    // mira hacia donde apunta; durante un golpe, hacia donde fue el golpe
    const fa = it && G.BASES[it.base].kind === 'melee' && P.swing > -0.25 && P.swingAim !== undefined ? P.swingAim : P.aim;
    const dir = mb ? 'side' : dirOf(Math.cos(fa), Math.sin(fa)), face = Math.cos(fa) >= 0 ? 1 : -1;
    if (P.dashT > 0) { // estela al esquivar
      ctx.globalAlpha = 0.3;
      const img = P.face < 0 ? G.spr.player.ff[1] : G.spr.player.f[1];
      for (let i = 1; i <= 3; i++) ctx.drawImage(img, Math.round(P.x - P.dashDx * i * 7 - img.width / 2), Math.round(P.y - P.dashDy * i * 7 + 6 - img.height));
      ctx.globalAlpha = 1;
    }
    if (mb) { // montado: el animal crece a tamaño de montura y el jinete va sentado en su lomo
      const set = G.beastSprite(mb), MS = 1.5, b0 = set.f[0];
      if (set._seat === undefined) set._seat = seatRow(b0);
      if (mb.mythic) light(P.x, P.y - 6, 50, 6, 0.8, 0.6);
      const wt = P.walkT * 1.4, bob = P.moving && (((wt * 8) | 0) & 1) ? 1 : 0;
      drawChar(set, P.x, P.y + 2, face, MS, wt, P.moving, false, 1);
      // lomo del animal, en coordenadas del mundo
      const backY = Math.round(P.y + 8 - b0.height * MS + set._seat * MS) + bob;
      const src = face < 0 ? G.spr.player.side.ff[0] : G.spr.player.side.f[0], TOP = src.height - 5; // sin las piernas
      const rx = Math.round(P.x - src.width / 2 - face * 2), ry = backY + 2 - TOP;
      ctx.drawImage(src, 0, 0, src.width, TOP, rx, ry, src.width, TOP);
      // la pierna de este lado, doblada sobre el costado del animal
      const lc = legColors(), hx = Math.round(P.x - face * 2), hy = backY + 1;
      ctx.fillStyle = '#1a1420'; ctx.fillRect(hx - 2, hy - 1, 5, 4); ctx.fillRect(hx + (face > 0 ? 0 : -3), hy + 2, 4, 5);
      ctx.fillStyle = lc[0]; ctx.fillRect(hx - 1, hy, 3, 2); ctx.fillRect(hx + (face > 0 ? 1 : -2), hy + 2, 2, 2);
      ctx.fillStyle = lc[1]; ctx.fillRect(hx + (face > 0 ? 1 : -2), hy + 4, 2, 2);
      return;
    }
    const sh = P.equip.mano ? G.shieldSprite(P.equip.mano.base, P.equip.mano.mat) : null;
    const shx = Math.round(P.x - face * (dir === 'side' ? 3 : 7) - 4.5), shy = Math.round(P.y - 6);
    if (sh && dir === 'up') ctx.drawImage(sh, shx, shy);
    if (pose && pose.behind) drawPose(pose, it.base, it.mat, 1, skin);
    if (P.inv > 0 && P.dashT <= 0 && ((G.time * 20) | 0) & 1) ctx.globalAlpha = 0.5;
    drawChar(G.spr.player, P.x, P.y, face, 1, P.walkT, P.moving, P.hurtT > 0.15, 1, dir);
    ctx.globalAlpha = 1;
    if (sh && dir !== 'up') ctx.drawImage(sh, shx, shy);
    if (pose && !pose.behind) drawPose(pose, it.base, it.mat, 1, skin);
  }

  function drawProj(p) {
    ctx.save();
    ctx.translate(Math.round(p.x), Math.round(p.y));
    if (p.from === 'e') {
      ctx.fillStyle = '#2a1020'; ctx.fillRect(-3, -3, 6, 6);
      ctx.fillStyle = p.c; ctx.fillRect(-2, -2, 4, 4);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(-1, -1, 2, 2);
      light(p.x, p.y, 22, 3, 0.7, 0.4);
    } else {
      const col = p.mat >= 0 ? G.MATS[p.mat].c : ['#cccccc', '#ffffff', '#888888'];
      const hi = p.mat === 7 ? '#ff6a2a' : col[1], base = p.mat === 7 ? '#ff9a4a' : col[0];
      switch (p.kind) {
        case 'arrow': ctx.rotate(Math.atan2(p.vy, p.vx)); ctx.fillStyle = '#1a1420'; ctx.fillRect(-7, -1.5, 14, 3); ctx.fillStyle = '#a87a4c'; ctx.fillRect(-6, -0.5, 10, 1); ctx.fillStyle = hi; ctx.fillRect(3, -1, 3, 2); ctx.fillStyle = '#e8e8f0'; ctx.fillRect(-7, -1, 2, 2); break;
        case 'orb': ctx.fillStyle = '#1a1420'; ctx.fillRect(-5, -4, 10, 8); ctx.fillRect(-4, -5, 8, 10); ctx.fillStyle = col[2]; ctx.fillRect(-4, -4, 8, 8); ctx.fillStyle = base; ctx.fillRect(-3, -3, 6, 6); ctx.fillStyle = hi; ctx.fillRect(-2, -3, 3, 3); break;
        case 'spark': ctx.rotate(p.spin); ctx.fillStyle = base; ctx.fillRect(-3, -0.5, 6, 1); ctx.fillRect(-0.5, -3, 1, 6); ctx.fillStyle = hi; ctx.fillRect(-1, -1, 2, 2); break;
        case 'knife': ctx.rotate(Math.atan2(p.vy, p.vx)); ctx.fillStyle = '#1a1420'; ctx.fillRect(-5, -2, 10, 4); ctx.fillStyle = hi; ctx.fillRect(-2, -1, 6, 2); ctx.fillStyle = '#8a5a2c'; ctx.fillRect(-4, -0.5, 2, 1); break;
        case 'disc': ctx.rotate(p.spin); ctx.fillStyle = '#1a1420'; ctx.fillRect(-5, -2, 10, 4); ctx.fillRect(-2, -5, 4, 10); ctx.fillStyle = base; ctx.fillRect(-4, -1, 8, 2); ctx.fillRect(-1, -4, 2, 8); ctx.fillStyle = hi; ctx.fillRect(-2, -2, 4, 4); ctx.fillStyle = col[2]; ctx.fillRect(-1, -1, 2, 2); break;
        case 'pellet': ctx.fillStyle = '#1a1420'; ctx.fillRect(-2, -2, 4, 4); ctx.fillStyle = hi; ctx.fillRect(-1, -1, 2, 2); break;
        default: ctx.fillStyle = '#1a1420'; ctx.fillRect(-3, -3, 6, 6); ctx.fillStyle = '#6f6f7c'; ctx.fillRect(-2, -2, 4, 4); ctx.fillStyle = hi; ctx.fillRect(-2, -2, 2, 2);
      }
      if (p.mat > 0 || p.kind === 'orb' || p.kind === 'spark') light(p.x, p.y, 20, p.mat === 7 ? 0 : p.mat === 5 ? 3 : p.mat === 6 ? 4 : 1, 0.6, 0.3);
    }
    ctx.restore();
  }

  function drawFx(f) {
    const k = f.t / f.dur;
    ctx.globalAlpha = Math.max(0, 1 - k);
    if (f.type === 'slash') { // estela del arma: un tramo de arco que avanza
      const dir = f.dir || 1, full = f.arc > 6, arc = Math.min(f.arc, 6.283), from = f.ang - arc / 2 * dir;
      const head = from + dir * arc * Math.min(1, k * 1.7), tail = from + dir * arc * Math.max(0, k * 1.7 - 0.75);
      const r = f.range * 0.82, a1 = Math.min(head, tail), a2 = Math.max(head, tail);
      ctx.lineCap = 'round';
      ctx.strokeStyle = f.c; ctx.globalAlpha = 0.45 * (1 - k); ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(f.x, f.y, r - 2, full ? 0 : a1, full ? 6.283 : a2); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.globalAlpha = 0.9 * (1 - k); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(f.x, f.y, r + 1, full ? 0 : a1, full ? 6.283 : a2); ctx.stroke();
      ctx.lineCap = 'butt';
    } else if (f.type === 'crit') { // destello en estrella
      ctx.strokeStyle = '#fff6c0'; ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.3, r0 = 4 + k * 8, r1 = r0 + (i & 1 ? 4 : 8) * (1 - k); ctx.moveTo(f.x + Math.cos(a) * r0, f.y + Math.sin(a) * r0); ctx.lineTo(f.x + Math.cos(a) * r1, f.y + Math.sin(a) * r1); }
      ctx.stroke();
      light(f.x, f.y, 26, 6, 0.8 * (1 - k), 0.5);
    } else if (f.type === 'ring') {
      ctx.strokeStyle = f.c; ctx.lineWidth = 2.5 * (1 - k) + 0.5;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (0.3 + 0.7 * k), 0, 6.283); ctx.stroke();
      light(f.x, f.y, f.r * 1.4, 6, 0.6 * (1 - k));
    } else if (f.type === 'boom') {
      ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (0.4 + 0.6 * k), 0, 6.283); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * 0.4 * (1 - k), 0, 6.283); ctx.fill();
      light(f.x, f.y, f.r * 2.4, 0, 1 - k, 0.6);
    } else if (f.type === 'bolt') {
      ctx.strokeStyle = f.c || '#e8d0ff'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(f.x1, f.y1);
      for (let i = 1; i < 5; i++) { const t = i / 5; ctx.lineTo(f.x1 + (f.x2 - f.x1) * t + Math.sin(f.seed + i * 7) * 5, f.y1 + (f.y2 - f.y1) * t + Math.cos(f.seed + i * 5) * 5); }
      ctx.lineTo(f.x2, f.y2); ctx.stroke();
      light(f.x2, f.y2, 40, 3, 1 - k, 0.5);
    }
    ctx.globalAlpha = 1;
  }

  const AMB_COL = ['#fff6c8', '#d8ff70', '#c890ff', '#ff8a3a', '#8a8494', '#c8843a'];
  function drawAmbient() {
    for (const p of G.amb) {
      const k = p.t / p.dur, fade = Math.min(1, k * 5, (1 - k) * 3);
      if (p.kind === 4) { // humo
        const s = 2 + k * 5;
        ctx.globalAlpha = 0.28 * (1 - k); ctx.fillStyle = AMB_COL[4];
        ctx.fillRect(Math.round(p.x - s / 2), Math.round(p.y - s / 2), Math.round(s), Math.round(s));
        continue;
      }
      let a = fade;
      if (p.kind === 1) { a *= 0.5 + 0.5 * Math.sin(p.ph + p.t * 5); if (a > 0.3) light(p.x, p.y, 13, 5, a * 0.8, 0.5); }
      else if (p.kind === 0) a *= 0.55; else if (p.kind === 3) a *= 0.6 + 0.4 * Math.sin(p.t * 20 + p.ph);
      ctx.globalAlpha = Math.max(0, a); ctx.fillStyle = AMB_COL[p.kind];
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.kind === 5 ? 2 : 1, 1);
      if (p.kind === 3 || p.kind === 5) ctx.fillRect(Math.round(p.x), Math.round(p.y) + 1, 1, 1);
    }
    ctx.globalAlpha = 1;
  }

  // Aplica el mapa de luz: ambiente + halos, multiplicado sobre la escena.
  function applyLights(cx, cy, z) {
    const lx0 = Math.floor(cx), ly0 = Math.floor(cy), glow = G.spr.glow;
    const dark = amb[0] < 0.985 || amb[1] < 0.985 || amb[2] < 0.985;
    if (dark) {
      lctx.globalCompositeOperation = 'source-over'; lctx.globalAlpha = 1;
      lctx.fillStyle = 'rgb(' + Math.round(amb[0] * 255) + ',' + Math.round(amb[1] * 255) + ',' + Math.round(amb[2] * 255) + ')';
      lctx.fillRect(0, 0, LM.width, LM.height);
      lctx.globalCompositeOperation = 'lighter';
      for (const l of lights) { lctx.globalAlpha = Math.min(1, l.a); lctx.drawImage(glow[l.c], l.x - lx0 - l.r, l.y - ly0 - l.r, l.r * 2, l.r * 2); }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'multiply'; ctx.imageSmoothingEnabled = true;
      ctx.drawImage(LM, Math.round((lx0 - cx) * z), Math.round((ly0 - cy) * z), LM.width * z, LM.height * z);
      ctx.imageSmoothingEnabled = false;
    }
    // resplandor: un poco de luz sumada encima, para que el fuego brille
    ctx.setTransform(z, 0, 0, z, -Math.round(cx * z), -Math.round(cy * z));
    ctx.globalCompositeOperation = 'lighter';
    const nk = 0.45 + 0.55 * G.nightK;
    for (const l of lights) {
      if (!l.bloom) continue;
      const r = l.r * 0.55;
      ctx.globalAlpha = Math.min(1, l.a * l.bloom * nk * 0.5);
      ctx.drawImage(glow[l.c], l.x - r, l.y - r, r * 2, r * 2);
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }

  function bubble(x, y, text) {
    ctx.font = '6px sans-serif'; ctx.textAlign = 'left';
    const words = text.split(' '), lines = [];
    let cur = '';
    for (const w of words) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > 104 && cur) { lines.push(cur); cur = w; } else cur = t; }
    if (cur) lines.push(cur);
    let tw = 0;
    for (const l of lines) tw = Math.max(tw, ctx.measureText(l).width);
    const bw = Math.round(tw + 10), bh = lines.length * 8 + 6, bx = Math.round(x - bw / 2), by = Math.round(y - bh - 6);
    ctx.fillStyle = '#1a1420'; ctx.fillRect(bx - 1, by, bw + 2, bh); ctx.fillRect(bx, by - 1, bw, bh + 2); ctx.fillRect(Math.round(x) - 2, by + bh, 5, 3); ctx.fillRect(Math.round(x) - 1, by + bh + 3, 3, 2);
    ctx.fillStyle = '#f6eed8'; ctx.fillRect(bx, by, bw, bh); ctx.fillRect(Math.round(x) - 1, by + bh, 3, 3);
    ctx.fillStyle = '#2a2030';
    lines.forEach(function (l, i) { ctx.fillText(l, bx + 5, by + 9 + i * 8); });
  }

  const NPC_HELD = { guardia: ['lanza', 0], herrera: ['martillo', 1] };
  const drawList = [];
  const OBJ_SHADOW = [0, 26, 20, 20, 16, 20, 0, 18, 12];
  G.render = function () {
    const P = G.P, z = G.zoom, vw = cv.width / z, vh = cv.height / z, WP = G.W * 16, w = G.world, W = G.W, S = G.spr;
    let cx = G.clamp(P.x - vw / 2, 0, Math.max(0, WP - vw)), cy = G.clamp(P.y - 6 - vh / 2, 0, Math.max(0, WP - vh));
    if (G.shake > 0) { cx += (Math.random() - 0.5) * G.shake * 16; cy += (Math.random() - 0.5) * G.shake * 16; }
    G.cam.x = cx; G.cam.y = cy;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0d0b12'; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.setTransform(z, 0, 0, z, -Math.round(cx * z), -Math.round(cy * z));
    lights.length = 0;
    const night = G.nightK;

    // suelo, bordes entre suelos y adornos
    const x0 = Math.max(0, Math.floor(cx / 16) - 1), x1 = Math.min(W - 1, Math.floor((cx + vw) / 16) + 1);
    const y0 = Math.max(0, Math.floor(cy / 16)), y1 = Math.min(W - 1, Math.floor((cy + vh) / 16) + 3);
    const af = (G.time * 1.6) | 0, fam = G.GFAM, pr = G.GPRIO, T = G.GT, cpal = G.campPal();
    drawList.length = 0;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = y * W + x, g = w.g[i], set = g === T.PLAZA && S.plazaT && w.lv[i] === 0 ? S.plazaT[cpal] : S.ground[g], px = x * 16, py = y * 16;
      ctx.drawImage(G.GANIM[g] ? set[(af + x + y) & 1] : set[w.v[i]], px, py);
      const f = fam[g], p = pr[g], ev = (x + y) & 1;
      let n;
      if (y > 0) { n = w.g[i - W]; if (fam[n] !== f && pr[n] > p) ctx.drawImage(S.edge[n][0][ev], px, py); }
      if (y < W - 1) { n = w.g[i + W]; if (fam[n] !== f && pr[n] > p) ctx.drawImage(S.edge[n][1][ev], px, py); }
      if (x > 0) { n = w.g[i - 1]; if (fam[n] !== f && pr[n] > p) ctx.drawImage(S.edge[n][2][ev], px, py); }
      if (x < W - 1) { n = w.g[i + 1]; if (fam[n] !== f && pr[n] > p) ctx.drawImage(S.edge[n][3][ev], px, py); }
      const dc = w.dc[i];
      if (dc === 19) ctx.drawImage(S.trap[G.trapOn() ? 1 : 0], px, py);
      else if (dc) { ctx.drawImage(S.deco[dc], px, py); if (dc === 12) light(px + 8, py + 8, 16, 3, 0.55, 0.4); else if (dc === 13) light(px + 8, py + 9, 12, 2, 0.5); }
      if (g === T.LAVA && ((x ^ y) & 1) === 0) light(px + 8, py + 8, 38, G.wi ? 4 : 2, 0.55);
      const o = w.o[i];
      if (o && o !== 6) { drawList.push({ y: py + 15, k: 0, x: x, ty: y, o: o, v: w.v[i] }); if (o === 5) light(px + 8, py + 2, 24, G.wi ? 4 : 3, 0.4); }
    }
    for (const d of drawList) { // sombras de árboles y rocas
      const sw = OBJ_SHADOW[d.o];
      if (sw) ctx.drawImage(S.shadow, d.x * 16 + 8 - sw / 2 + 3, d.ty * 16 + 10, sw, 8);
    }
    const inView = function (e, m) { return e.x > cx - m && e.x < cx + vw + m && e.y > cy - m && e.y < cy + vh + m; };

    // avisos de golpe en área (bajo los personajes)
    for (const e of G.active) if (!e.dead && e.wind > 0 && (e.def.ai === 'brute' || e.def.ai === 'boss' || e.def.ai === 'bomber' || e.def.ai === 'blink' || e.def.tele)) {
      const k = 1 - e.wind / (e.def.wind || 0.8);
      if (!(e.sr > 0)) continue;
      ctx.fillStyle = 'rgba(255,70,40,0.22)'; ctx.beginPath(); ctx.arc(e.sx, e.sy, e.sr, 0, 6.283); ctx.fill();
      ctx.fillStyle = 'rgba(255,70,40,0.4)'; ctx.beginPath(); ctx.arc(e.sx, e.sy, e.sr * k, 0, 6.283); ctx.fill();
    }
    for (const e of G.active) if (!e.dead && e.wind > 0 && e.def.ai === 'charger') {
      ctx.strokeStyle = 'rgba(255,70,40,0.5)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x + Math.cos(e.da) * 78, e.y + Math.sin(e.da) * 78); ctx.stroke();
    }

    for (const rz of (w.red || [])) { // zonas rojas: un tinte en el suelo y su borde
      if (Math.abs(rz.x - P.x) > rz.r + cv.width / z || Math.abs(rz.y - P.y) > rz.r + cv.height / z) continue;
      ctx.fillStyle = 'rgba(200,30,40,0.19)'; ctx.beginPath(); ctx.arc(rz.x, rz.y, rz.r, 0, 6.283); ctx.fill();
      ctx.strokeStyle = 'rgba(255,70,70,' + (0.5 + 0.2 * Math.sin(G.time * 2)) + ')'; ctx.lineWidth = 1.5; ctx.setLineDash([7, 5]);
      ctx.beginPath(); ctx.arc(rz.x, rz.y, rz.r, 0, 6.283); ctx.stroke(); ctx.setLineDash([]);
    }
    // golpes en área de los jefes: el círculo se llena y entonces cae
    for (const zn of G.zones) {
      if (zn.wait > 0) continue;
      const k = Math.min(1, zn.t / zn.delay);
      ctx.fillStyle = zn.c; ctx.globalAlpha = 0.2; ctx.beginPath(); ctx.arc(zn.x, zn.y, zn.r, 0, 6.283); ctx.fill();
      ctx.globalAlpha = 0.42; ctx.beginPath(); ctx.arc(zn.x, zn.y, zn.r * k, 0, 6.283); ctx.fill();
      ctx.globalAlpha = 0.9; ctx.strokeStyle = zn.c; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(zn.x, zn.y, zn.r, 0, 6.283); ctx.stroke();
      ctx.globalAlpha = 1;
      light(zn.x, zn.y, zn.r * 1.5, 2, 0.35);
    }
    // charcos de veneno
    for (const h of G.hazards) {
      const a = Math.min(1, h.t / 0.6) * (0.3 + 0.08 * Math.sin(G.time * 6 + h.x));
      ctx.fillStyle = h.c || '#a05fd0'; ctx.globalAlpha = a;
      ctx.beginPath(); ctx.ellipse(h.x, h.y, h.r, h.r * 0.7, 0, 0, 6.283); ctx.fill();
      ctx.globalAlpha = a * 0.8; ctx.beginPath(); ctx.ellipse(h.x + 2, h.y - 1, h.r * 0.55, h.r * 0.4, 0, 0, 6.283); ctx.fill();
      light(h.x, h.y, h.r * 1.6, 3, 0.4);
    }
    ctx.globalAlpha = 1;
    // botín en el suelo: brilla según su rareza
    for (const l of G.loot) {
      if (!inView(l, 20)) continue;
      const rar = l.item.rar, r = G.RARS[rar], bob = Math.sin(G.time * 4 + l.x) * 1.5;
      ctx.fillStyle = r.c; ctx.globalAlpha = 0.4 + 0.15 * Math.sin(G.time * 6 + l.x);
      ctx.beginPath(); ctx.ellipse(l.x, l.y + 5, 7, 3, 0, 0, 6.283); ctx.fill();
      if (rar >= 3) { ctx.globalAlpha = 0.3; ctx.fillRect(Math.round(l.x) - 1, Math.round(l.y) - 44, 2, 48); ctx.globalAlpha = 0.14; ctx.fillRect(Math.round(l.x) - 3, Math.round(l.y) - 40, 6, 44); }
      ctx.globalAlpha = 1;
      ctx.drawImage(G.icon(l.item.base, l.item.mat), Math.round(l.x - 8), Math.round(l.y - 10 + bob));
      if (rar >= 1) light(l.x, l.y - 2, 18 + rar * 6, rar >= 4 ? 6 : rar === 3 ? 3 : rar === 2 ? 4 : 5, 0.75, rar >= 3 ? 0.6 : 0.25);
    }

    // todo lo que tiene altura se dibuja ordenado de arriba hacia abajo
    const campLvl = G.camp.lvl, ways = G.codex.ways || {}, bossDown = G.bossDown();
    for (const p of w.props) {
      if (!inView(p, 60) || (p.min && p.min > campLvl)) continue;
      if ((p.req === 'boss' && !bossDown) || G.propHidden(p)) continue;
      drawList.push({ y: p.k === 'huerto' ? p.y - 22 : p.y, k: 1, ref: p });
      if (p.k === 'hall' && campLvl >= 2) light(p.x, p.y - 10, 50, 0, 0.75, 0.5);
      else if (p.k === 'torre' && G.build.torres >= 3) light(p.x, p.y - (G.build.torres >= 4 ? 46 : 30), 60, G.build.torres >= 4 ? 0 : 6, 0.9, 0.7);
      else if (p.k === 'taberna' && G.build.taberna >= 1) light(p.x, p.y - 12, 44, 0, 0.7, 0.5);
      else if (p.k === 'wayfire') { if (!p.zone || ways[p.id]) light(p.x, p.y - 10, 84 * (1 + Math.sin(G.time * 9 + p.x) * 0.05), 4, 1, 0.9); }
      else if (p.k === 'altar') { if (G.time >= p.ready) light(p.x, p.y - 10, 36, 6, 0.8, 0.6); }
      if (p.light) {
        const L = p.light, fl = L.flick ? 1 + Math.sin(G.time * 11 + p.x) * 0.05 + Math.sin(G.time * 23 + p.y) * 0.035 : 1;
        light(p.x, p.y + L.dy, L.r * fl, L.c, L.a, 0.9);
      }
    }
    if (G.comp) drawList.push({ y: G.comp.y + 5, k: 6 });
    if (G.ally) drawList.push({ y: G.ally.y + 5, k: 7 });
    for (const c of G.chests) if (inView(c, 20)) drawList.push({ y: c.y + 4, k: 2, ref: c });
    for (const n of G.npcs) if (inView(n, 20)) drawList.push({ y: n.y + 5, k: 3, ref: n });
    for (const e of G.active) if (!e.dead && inView(e, 50)) drawList.push({ y: (e.att && e.owner ? e.owner.y + 1 : e.y) + 5, k: 4, ref: e }); else e.top = undefined;
    if (G.grave && G.grave.wi === G.wi) { drawList.push({ y: G.grave.y, k: 1, ref: G.grave }); light(G.grave.x, G.grave.y - 8, 46, 3, 0.9, 0.5); }
    drawList.push({ y: P.y + 5, k: 5 });
    drawList.sort(function (a, b) { return a.y - b.y; });
    for (const d of drawList) {
      switch (d.k) {
        case 0: { const list = d.o === 7 ? S.walls[G.build.muralla] : S.obj[d.o], img = list[d.v % list.length]; ctx.drawImage(img, d.x * 16 + 8 - (img.width >> 1), d.ty * 16 + 16 - img.height); break; }
        case 1: {
          const p = d.ref;
          let s = S.prop[p.k];
          // edificios que cambian al mejorarlos
          if (p.k === 'forge') s = s[G.build.fragua]; else if (p.k === 'stall') s = s[G.build.mercado]; else if (p.k === 'taberna') s = s[G.build.taberna][cpal];
          else if (p.k === 'house') s = s[G.clamp(G.home.casa, 1, 3) - 1][cpal]; else if (p.k === 'torre') s = s[G.build.torres - 1];
          else if (p.k === 'puesto2' || p.k === 'puesto3') s = s[G.build.mercado];
          else if (p.k === 'huerto') s = s[G.clamp(G.home.huerto, 1, 3) - 1];
          else if (p.cp && S.campT[p.k]) s = S.campT[p.k][cpal];
          const img = p.k === 'hall' ? s[G.hallTier()] : p.k === 'wayfire' && p.zone && !(G.codex.ways || {})[p.id] ? S.prop.wayfireOff : p.k === 'altar' && G.time < p.ready ? S.prop.altarOff : Array.isArray(s) ? s[((G.time * 7 + p.x) | 0) % s.length] : s;
          if (p.k !== 'bench' && p.k !== 'banner' && p.k !== 'bannerB' && p.k !== 'torch' && p.k !== 'huerto') ctx.drawImage(S.shadow, Math.round(p.x - img.width * 0.55), Math.round(p.y - 5), Math.round(img.width * 1.1), 8); ctx.drawImage(img, Math.round(p.x - img.width / 2), Math.round(p.y - img.height));
          if (p.k === 'huerto') { // lo sembrado en cada parcela, según cuánto ha crecido
            const x0 = Math.round(p.x - img.width / 2), y0 = Math.round(p.y - img.height);
            for (let i = 0; i < G.plotCount(); i++) {
              const pl = G.home.plots[i];
              if (!pl || !G.CROPS[pl.c]) continue;
              const f = pl.t / G.CROPS[pl.c].secs, cx = x0 + 2 + (i % img.cols) * 15, cy = y0 + 2 + ((i / img.cols) | 0) * 13;
              ctx.drawImage(S.crop[pl.c][f >= 1 ? 2 : f >= 0.4 ? 1 : 0], cx + 1, cy);
              if (f >= 1 && ((G.time * 3 + i * 1.7) | 0) % 3 === 0) { ctx.fillStyle = '#ffffff'; ctx.fillRect(cx + 2 + (i * 5) % 10, cy + 1 + ((i * 3) % 5), 1, 1); } // un brillo: ya se puede cosechar
            }
          }
          if (p.k === 'trofeos') { // las cabezas de los jefes que has vencido, con el color de la mejor dificultad
            const ch = G.CHAINS[p.chain || 0], ids = ch.bosses.concat([ch.final]);
            ids.forEach(function (id, n) { const t = G.headTier(id); if (t >= 0) ctx.drawImage(S.headHang[id][t], Math.round(p.x - 46 + 8 + n * 19), Math.round(p.y - 36 + 8 + ((n & 1) ? 1 : 0))); });
          }
          break;
        }
        case 2: { const c = d.ref, img = c.open ? S.chestOpen : S.chest; ctx.drawImage(S.shadow, Math.round(c.x) - 9, Math.round(c.y) + 1, 18, 6); ctx.drawImage(img, Math.round(c.x - 7), Math.round(c.y - 5)); if (!c.open) light(c.x, c.y, 20, 6, 0.35); break; }
        case 3: {
          const n = d.ref, held = NPC_HELD[n.spr];
          drawChar(S.npc[n.spr], n.x, n.y, n.face, 1, n.walkT, n.moving, false, 1, n.moving ? dirOf(n.tx - n.x, n.ty - n.y) : 'down');
          if (held) drawPose(G.restPose(n.x, n.y, n.face, 1, 0), held[0], held[1], 1, S.npc[n.spr].skin);
          break;
        }
        case 4: drawEnemy(d.ref); break;
        case 5: drawPlayer(); break;
        case 7: { // tu compañero humano, con su arma
          const c = G.ally, A = G.ALLIES[c.key], cs = S.ally[c.key];
          const pose = c.atkT > 0 ? orbitPose(c.x, c.y, c.aim, 1, Math.cos(c.aim) < 0, 6) : G.restPose(c.x, c.y, c.face, 1, 0);
          if (pose.behind) drawPose(pose, A.held[0], A.held[1], 1, cs.skin);
          drawChar(cs, c.x, c.y, c.face, 1, c.walkT, c.moving, false, 1, c.moving ? 'side' : 'down');
          if (!pose.behind) drawPose(pose, A.held[0], A.held[1], 1, cs.skin);
          break;
        }
        case 6: { // tu compañero
          const c = G.comp, cs = G.beastSprite(c.b), tp = G.ENEMIES[c.b.sp].tpl;
          if (c.b.mythic) light(c.x, c.y - 4, 40, 6, 0.8, 0.6);
          drawChar(cs, c.x + (c.lunge > 0 ? c.face * 3 : 0), c.y, c.face, 1, c.walkT, c.moving, false, tp === 'toad' ? 1 + Math.sin(c.walkT * 9) * 0.1 : 1);
          break;
        }
      }
    }

    for (const p of G.projs) drawProj(p);
    for (const f of G.fx) drawFx(f);
    for (const p of G.parts) { ctx.globalAlpha = Math.max(0, 1 - p.t / p.dur); ctx.fillStyle = p.c; ctx.fillRect(Math.round(p.x), Math.round(p.y), 2, 2); }
    ctx.globalAlpha = 1;
    drawAmbient();

    // luz
    if (!P.dead) light(P.x, P.y - 6, 78 + night * 14, 1, 0.9);
    applyLights(cx, cy, z);

    // información que debe leerse siempre: va encima de la luz
    for (const e of G.active) if (!e.dead) drawEnemyInfo(e);
    ctx.font = 'bold 5px sans-serif'; ctx.textAlign = 'center';
    for (const n of G.npcs) {
      if (!inView(n, 60)) continue;
      ctx.fillStyle = '#1a1420'; ctx.fillText(n.name, n.x + 0.5, n.y - 13.5);
      ctx.fillStyle = '#ffe9a8'; ctx.fillText(n.name, n.x, n.y - 14);
    }
    for (const p of (w.caves || []).concat(w.altars || [])) { // nombre sobre las cuevas de artefacto y los altares de los jefes
      if (!inView(p, 40)) continue;
      const lab = p.cave ? G.CAVES[p.cave].name : 'Altar · ' + G.BOSSES[p.boss].name, ly = p.y - (p.cave ? 37 : 43);
      ctx.fillStyle = '#1a1420'; ctx.fillText(lab, p.x + 0.5, ly + 0.5);
      ctx.fillStyle = p.cave ? (G.hasArt(p.cave) ? '#b0a890' : '#ffb04a') : '#ff8a6a'; ctx.fillText(lab, p.x, ly);
    }
    const gt = G.guideTarget();
    if (gt && !P.dead) { // la guía: una flecha verde junto a ti hacia donde toca ir; ya cerca, una marca sobre el objetivo
      const dx = gt.x - P.x, dy = gt.y - P.y, d = Math.hypot(dx, dy);
      const tri = function (a, b, c2, e2, f2, g2, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c2, e2); ctx.lineTo(f2, g2); ctx.closePath(); ctx.fill(); };
      if (d > 80) {
        const a = Math.atan2(dy, dx), rr = 24 + Math.sin(G.time * 5) * 2;
        ctx.save(); ctx.translate(P.x + Math.cos(a) * rr, P.y - 6 + Math.sin(a) * rr); ctx.rotate(a);
        tri(7, 0, -4, -6, -4, 6, '#1a1420'); tri(5, 0, -3, -4, -3, 4, '#5aff8a'); tri(3, 0, -2, -2, -2, 2, '#d8ffe0');
        ctx.restore();
      } else {
        const mx = Math.round(gt.x), my = Math.round(gt.y - (gt.k ? 46 : gt.role ? 26 : 34) + Math.sin(G.time * 5) * 2);
        tri(mx - 6, my - 7, mx + 6, my - 7, mx, my + 2, '#1a1420'); tri(mx - 4, my - 6, mx + 4, my - 6, mx, my, '#5aff8a');
      }
    }
    for (const c of [G.comp, G.ally]) { // flechita verde sobre tus compañeros, para no confundirlos con enemigos
      if (!c) continue;
      const cx2 = Math.round(c.x), cy2 = Math.round(c.y - (c === G.ally ? 21 : 16) + Math.sin(G.time * 4) * 1);
      ctx.fillStyle = '#1a1420'; ctx.fillRect(cx2 - 3, cy2 - 1, 7, 3); ctx.fillRect(cx2 - 2, cy2 + 2, 5, 1); ctx.fillRect(cx2 - 1, cy2 + 3, 3, 1);
      ctx.fillStyle = '#7be07b'; ctx.fillRect(cx2 - 2, cy2, 5, 1); ctx.fillRect(cx2 - 1, cy2 + 1, 3, 1); ctx.fillRect(cx2, cy2 + 2, 1, 1);
    }
    if (P.dashCd > 0 && !P.dead) { // recarga de la esquiva, bajo el personaje
      ctx.fillStyle = '#1a1420'; ctx.fillRect(Math.round(P.x) - 7, Math.round(P.y) + 9, 14, 3);
      ctx.fillStyle = '#e8e4f0'; ctx.fillRect(Math.round(P.x) - 6, Math.round(P.y) + 10, Math.round(12 * (1 - P.dashCd / 1.1)), 1);
    }
    ctx.textAlign = 'center';
    for (const t of G.texts) {
      ctx.globalAlpha = Math.min(1, (0.9 - t.t) * 3);
      if (t.crit) { // crítico: entra grande y se asienta, con borde rojo y una estrella al lado
        const sz = 9 + 5 * Math.max(0, 1 - t.t * 7);
        ctx.font = 'bold ' + sz + 'px sans-serif';
        ctx.fillStyle = '#7a1a10';
        for (const o of [[-0.7, 0], [0.7, 0], [0, -0.7], [0, 0.9]]) ctx.fillText(t.txt, t.x + o[0], t.y + o[1]);
        ctx.fillStyle = t.c; ctx.fillText(t.txt, t.x, t.y);
        const sx = Math.round(t.x - ctx.measureText(t.txt).width / 2 - 5), sy = Math.round(t.y - sz * 0.38);
        ctx.fillStyle = '#7a1a10'; ctx.fillRect(sx - 3, sy - 1, 7, 3); ctx.fillRect(sx - 1, sy - 3, 3, 7);
        ctx.fillStyle = '#fff6c0'; ctx.fillRect(sx - 2, sy, 5, 1); ctx.fillRect(sx, sy - 2, 1, 5);
        continue;
      }
      ctx.font = 'bold ' + (t.big ? 8 : 6) + 'px sans-serif';
      ctx.fillStyle = '#1a1420'; ctx.fillText(t.txt, t.x + 0.6, t.y + 0.6);
      ctx.fillStyle = t.c; ctx.fillText(t.txt, t.x, t.y);
    }
    ctx.globalAlpha = 1;
    for (const n of G.npcs) if (n.sayT > 0 && n.say) bubble(n.x, n.y - 16, n.say);
    if (G.near && !P.dead && !G.ui.open && !G.touch.using) { // tecla E (en celular hay un botón aparte)
      const n = G.near;
      ctx.font = 'bold 6px sans-serif'; ctx.textAlign = 'left';
      const tw = ctx.measureText(n.label).width, bw = Math.round(tw + 17), bx = Math.round(n.x - bw / 2), by = Math.round(n.y - 11);
      ctx.fillStyle = 'rgba(13,11,18,0.85)'; ctx.fillRect(bx, by, bw, 11);
      ctx.fillStyle = '#f2c230'; ctx.fillRect(bx + 2, by + 2, 8, 7);
      ctx.fillStyle = '#1a1420'; ctx.fillText('E', bx + 4, by + 8);
      ctx.fillStyle = '#ffe9a8'; ctx.fillText(n.label, bx + 13, by + 8);
    }

    // clima y viñeta
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    drawWeather();
    ctx.imageSmoothingEnabled = true; ctx.drawImage(VIG, 0, 0, cv.width, cv.height); ctx.imageSmoothingEnabled = false;
    G.ui.drawMini();
  };

  // ---------- arranque ----------
  let last = 0;
  function frame(ts) {
    const dt = Math.min(0.033, Math.max(0, (ts - last) / 1000));
    last = ts;
    if (!G.ui.open) G.step(dt);
    G.render();
    G.ui.updateHud();
    G.touch.update();
    requestAnimationFrame(frame);
  }

  G.codex = { found: {}, relics: [], kills: 0, items: 0, rar: [0, 0, 0, 0, 0], deaths: 0, chests: 0 };
  resize();
  load();
  G.buildSprites();
  G.ui.init();
  G.touch.init();
  G.reveal(G.P.x, G.P.y, G.sightR());
  if (G.mapGrew) G.toast('El mapa ahora es mucho más grande: vuelves al campamento y hay que descubrirlo de nuevo. Conservas todo lo demás.', 9000);
  G.step(0);
  if (!G.started) G.ui.show('help');
  if (G.codex.test) G.toast('<b style="color:#ffd84a">Modo de prueba.</b> Nada de esto se guarda y tu partida no se toca. Desde cualquier fogata puedes viajar a las cuevas y a los altares.', 12000);
  requestAnimationFrame(function (ts) { last = ts; requestAnimationFrame(frame); });
})();
