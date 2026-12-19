'use strict';
// ============================================================
// GRÁFICOS: todo el pixel art se dibuja por código (sin imágenes externas).
// La luz viene de arriba a la izquierda: los bordes de ese lado se aclaran
// y los del lado contrario se oscurecen, para dar volumen.
// ============================================================
(function () {
  const OUT = '#1a1420';
  const mk = function (w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  G.mk = mk;

  // --- color ---
  const tintCache = {};
  // f > 0 aclara hacia un blanco cálido; f < 0 oscurece hacia un morado frío.
  function tint(hex, f) {
    const key = hex + f;
    if (tintCache[key]) return tintCache[key];
    const n = parseInt(hex.slice(1), 16), c = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    const t = f > 0 ? [255, 244, 214] : [26, 16, 44], k = Math.abs(f);
    const r = c.map(function (v, i) { return Math.round(v + (t[i] - v) * k); });
    return (tintCache[key] = '#' + ((1 << 24) | (r[0] << 16) | (r[1] << 8) | r[2]).toString(16).slice(1));
  }
  G.tint = tint;

  // --- utilidades de dibujo ---
  const NOSHADE = { e: 1, w: 1, k: 1 };
  function tpl(rows, pal) {
    const h = rows.length, w = rows[0].length, c = mk(w, h), x = c.getContext('2d');
    const at = function (i, j) { return (j < 0 || j >= h || i < 0 || i >= w) ? '.' : rows[j][i]; };
    const edge = function (ch) { return ch === '.' || ch === 'o'; };
    for (let j = 0; j < h; j++) {
      if (rows[j].length !== w) console.warn('Plantilla con fila desigual:', j, rows[j]);
      for (let i = 0; i < w; i++) {
        const ch = rows[j][i];
        if (!ch || ch === '.') continue;
        let col;
        if (ch === 'o') col = OUT;
        else {
          col = pal[ch] || '#ff00ff';
          if (!NOSHADE[ch]) {
            const lit = edge(at(i, j - 1)) || edge(at(i - 1, j)), dark = edge(at(i, j + 1)) || edge(at(i + 1, j));
            if (lit && !dark) col = tint(col, 0.3); else if (dark && !lit) col = tint(col, -0.32);
          }
        }
        x.fillStyle = col; x.fillRect(i, j, 1, 1);
      }
    }
    return c;
  }
  function flip(c) {
    const f = mk(c.width, c.height), x = f.getContext('2d');
    x.translate(c.width, 0); x.scale(-1, 1); x.drawImage(c, 0, 0);
    return f;
  }
  function white(c) {
    const f = mk(c.width, c.height), x = f.getContext('2d');
    x.drawImage(c, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#ffffff'; x.fillRect(0, 0, c.width, c.height);
    return f;
  }
  // f = cuadros de caminata; ff = volteados; w = silueta blanca (al recibir golpe).
  function spriteSet(frames) {
    const s = { f: frames, ff: frames.map(flip) };
    s.w = white(frames[0]); s.wf = flip(s.w);
    return s;
  }
  function disc(x, cx, cy, r, col) {
    x.fillStyle = col;
    for (let j = Math.floor(cy - r); j <= cy + r; j++) for (let i = Math.floor(cx - r); i <= cx + r; i++) {
      const dx = i + 0.5 - cx, dy = j + 0.5 - cy;
      if (dx * dx + dy * dy <= r * r) x.fillRect(i, j, 1, 1);
    }
  }
  function ring(x, cx, cy, r, col) {
    x.fillStyle = col;
    for (let j = Math.floor(cy - r - 1); j <= cy + r + 1; j++) for (let i = Math.floor(cx - r - 1); i <= cx + r + 1; i++) {
      const d = Math.hypot(i + 0.5 - cx, j + 0.5 - cy);
      if (Math.abs(d - r) < 0.6) x.fillRect(i, j, 1, 1);
    }
  }
  function line(x, x0, y0, x1, y1, col) {
    x.fillStyle = col;
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;
    for (let k = 0; k < 200; k++) {
      x.fillRect(x0, y0, 1, 1);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 > -dy) { err -= dy; x0 += sx; }
      if (e2 < dx) { err += dx; y0 += sy; }
    }
  }
  // Pinta una lista de pixeles o rectángulos: [x, y] o [x, y, ancho, alto].
  function px(x, col, list) {
    x.fillStyle = col;
    for (const p of list) x.fillRect(p[0], p[1], p[2] || 1, p[3] || 1);
  }
  function outline(c, col) {
    const x = c.getContext('2d'), w = c.width, h = c.height, d = x.getImageData(0, 0, w, h).data;
    const solid = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) solid[i] = d[i * 4 + 3] > 0 ? 1 : 0;
    x.fillStyle = col;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      if (solid[j * w + i]) continue;
      if ((i > 0 && solid[j * w + i - 1]) || (i < w - 1 && solid[j * w + i + 1]) || (j > 0 && solid[(j - 1) * w + i]) || (j < h - 1 && solid[(j + 1) * w + i])) x.fillRect(i, j, 1, 1);
    }
    return c;
  }
  // Operaciones: L línea, R rectángulo, P pixel, C disco, O anillo, E borrar. off = margen.
  function drawOps(x, ops, pal, off, sil) {
    for (const op of ops) {
      if (op[0] === 'E') { x.clearRect(op[1] + off, op[2] + off, op[3], op[4]); continue; }
      const col = sil || pal[op[op.length - 1]] || '#ff00ff';
      switch (op[0]) {
        case 'L': line(x, op[1] + off, op[2] + off, op[3] + off, op[4] + off, col); break;
        case 'R': x.fillStyle = col; x.fillRect(op[1] + off, op[2] + off, op[3], op[4]); break;
        case 'P': x.fillStyle = col; x.fillRect(op[1] + off, op[2] + off, 1, 1); break;
        case 'C': disc(x, op[1] + off + 0.5, op[2] + off + 0.5, op[3], col); break;
        case 'O': ring(x, op[1] + off + 0.5, op[2] + off + 0.5, op[3], col); break;
      }
    }
  }
  function matPal(mat) {
    const m = G.MATS[mat].c;
    return { m: m[0], M: m[1], n: m[2], h: '#8a5a2c', w: '#c08a50', s: '#e8e8f0', k: '#1a1018', y: '#f2c230' };
  }

  // ============================================================
  // PERSONAJES
  // ============================================================
  // h pelo/capucha, s piel, e ojos, b ropa, a mangas, d cinturón, l piernas, f botas, y cuernos, k oscuro
  const HEADS = {
    normal: ['...oooooo...', '..ohhhhhho..', '.ohhhhhhhho.', '.ohhhhhhhho.', '.ohhsssshho.', '.ohsessesho.', '.ossessesso.', '..osssssso..'],
    mask:   ['...oooooo...', '..ohhhhhho..', '.ohhhhhhhho.', '.ohhhhhhhho.', '.ohhsssshho.', '.ohsessesho.', '.oddddddddo.', '..oddddddo..'],
    skull:  ['...oooooo...', '..ohhhhhho..', '.ohhhhhhhho.', '.ohhhhhhhho.', '.ohhhhhhhho.', '.oheesseeho.', '.osskskskso.', '..osksksso..'],
    hat:    ['.....oo.....', '....ohho....', '...ohhhho...', '..ohhhhhho..', 'oohhddddhhoo', '.ohsessesho.', '.ossessesso.', '..osssssso..'],
    horns:  ['oo.oooooo.oo', 'oyoohhhhooyo', '.oyhhhhhhyo.', '.ohhhhhhhho.', '.ohhsssshho.', '.ohsessesho.', '.ossessesso.', '..osssssso..'],
    helm:   ['...oooooo...', '..ohhhhhho..', '.ohhhhhhhho.', '.ohhhhhhhho.', '.ohhhhhhhho.', '.ohkekkekho.', '.ohhhhhhhho.', '..ohhhhhho..']
  };
  const BODY = ['..oobbbboo..', '.oabbbbbbao.', '.oabbbbbbao.', '.osbddddbso.', '..obbbbbbo..'];
  const LEGS = [
    ['..olloollo..', '..olloollo..', '..offooffo..', '..ooo..ooo..'],
    ['..olloollo..', '..offoollo..', '..ooo.offo..', '......ooo...'],
    ['..olloollo..', '..ollooffo..', '..offo.ooo..', '..ooo.......']
  ];
  // De perfil (mirando a la derecha): cuerpo angosto con un brazo al frente.
  const BODY_SIDE = ['...obbbbo...', '..obbaabbo..', '..obbaabbo..', '..oddssddo..', '...obbbbo...'];
  const LEGS_SIDE = [
    ['....ollo....', '....ollo....', '....offo....', '....oooo....'],
    ['...ollllo...', '..ollo.ollo.', '..offo.offo.', '..oooo.oooo.'],
    ['....ollo....', '....ollo....', '....offfo...', '....ooooo...'],
    ['...ollllo...', '..ollo..ollo', '..offo..offo', '..oooo..oooo']
  ];
  // Lo que distingue a un élite humano: penacho rojo sobre la cabeza, hombreras doradas y un emblema en el pecho.
  const PLUME = ['....orro....', '...orrrro...', '....orro....'];
  const BODY_ELITE = ['oyyobbbboyyo', 'oyabbyybbayo', '.oabbyybbao.', '.osbddddbso.', '..obbbbbbo..'];
  const BODY_SIDE_E = ['..oyybbbo...', '..oyyaabbo..', '..obbaabbo..', '..oddssddo..', '...obbbbo...'];
  // A un animal élite le salen púas a lo largo del lomo.
  function spiky(c, col) {
    const w = c.width, h = c.height, n = mk(w, h + 2), x = n.getContext('2d'), d = c.getContext('2d').getImageData(0, 0, w, h).data;
    x.drawImage(c, 0, 2);
    for (let i = 2; i < w - 2; i += 3) {
      let top = -1;
      for (let j = 0; j < h; j++) if (d[(j * w + i) * 4 + 3]) { top = j; break; }
      if (top < 0 || top > h * 0.6) continue;
      x.fillStyle = OUT; x.fillRect(i - 1, top + 1, 3, 2); x.fillRect(i, top, 1, 1);
      x.fillStyle = col; x.fillRect(i, top + 1, 1, 2);
    }
    return n;
  }
  const FACE = { s: 1, e: 1, k: 1 };
  // La cabeza vista de espaldas: todo lo que era cara pasa a ser pelo, capucha o casco.
  function headBack(rows) {
    return rows.map(function (r, j) {
      if (j < 4) return r;
      let o = '';
      for (let i = 0; i < r.length; i++) o += (FACE[r[i]] || (j > 4 && r[i] === 'd')) ? 'h' : r[i];
      return o;
    });
  }
  // La cabeza de perfil: la mitad de atrás es pelo y la cara queda adelante.
  function headSide(rows) {
    return rows.map(function (r, j) {
      if (j < 4) return r;
      let o = '';
      for (let i = 0; i < r.length; i++) {
        const ch = r[i];
        if (i < 6 && (FACE[ch] || (j > 4 && ch === 'd'))) o += 'h';
        else if (i === 9 && j > 4 && ch === 'h' && FACE[r[8]]) o += r[8] === 'e' ? 's' : r[8];
        else o += ch;
      }
      return o;
    });
  }
  const SLIME = [
    '....oooooo....',
    '..oobbbbbboo..',
    '.obbwwbbbbbbo.',
    '.obwwbbbbbbbo.',
    'obbbbebbebbbbo',
    'obbbbebbebbbbo',
    'obbbbbbbbbbbbo',
    'obbbbbbbbbbbbo',
    '.obbbbbbbbbbo.',
    '..oooooooooo..'
  ];
  const WOLF = [
    '..............oo..',
    '.............obbo.',
    'oo..........obbbbo',
    'obo.ooooooooobebbo',
    '.obobbbbbbbbbbbbko',
    '..obbbbbbbbbbbbboo',
    '..obbwwwwwwbbbbo..',
    '..obbooooooobbbo..',
    '..obobo...obobo...',
    '..obobo...obobo...',
    '..oo.oo...oo.oo...'
  ];
  const WOLF_B = WOLF.slice(0, 8).concat(['..obobo...obobo...', '.obo.obo.obo.obo..', '.oo..oo..oo..oo...']);
  const BOAR = [
    '....ooooooo.....',
    '..oobbbbbbbooo..',
    '.obbbbbbbbbbbbo.',
    'obbbbbbbbbbbebbo',
    'obbbbbbbbbbbbbko',
    'obbbbbbbbbbbwwo.',
    '.obbbbbbbbbbooo.',
    '.obobo...obobo..',
    '.obobo...obobo..',
    '.oo.oo...oo.oo..'
  ];
  const BOAR_B = BOAR.slice(0, 7).concat(['.obobo...obobo..', 'obo.obo.obo.obo.', 'oo..oo..oo..oo..']);
  const DEER = [
    '..........y..y..',
    '..........yy.yy.',
    '...........ooo..',
    '..........obbbo.',
    '..........obebbo',
    'oo.ooooooobbbbko',
    'owobbbbbbbbbboo.',
    '.obbbbbbbbbbo...',
    '.obbwwwwwbbbo...',
    '.obbooooobbbo...',
    '.obo.....obo....',
    '.obo.....obo....',
    '.obo.....obo....',
    '.oo......oo.....'
  ];
  const DEER_B = DEER.slice(0, 10).concat(['.obo.....obo....', '..obo...obo.....', '..obo...obo.....', '..oo....oo......']);
  const SPIDER = [
    '..o........o..',
    '.o.o..oo..o.o.',
    'o..oobbbboo..o',
    '...obbbbbbo...',
    'ooobebbbbebooo',
    '...obbbbbbo...',
    'o..oobbbboo..o',
    '.o.o..oo..o.o.',
    '..o........o..'
  ];
  const SPIDER_B = [
    '.o..........o.',
    '..oo..oo..oo..',
    'o..oobbbboo..o',
    '.o.obbbbbbo.o.',
    '..obebbbbebo..',
    '.o.obbbbbbo.o.',
    'o..oobbbboo..o',
    '..oo..oo..oo..',
    '.o..........o.'
  ];
  const TOAD = [
    '..oo......oo..',
    '.oweo....oweo.',
    '.obbboooobbbo.',
    'obbbbbbbbbbbbo',
    'obbbbbbbbbbbbo',
    'obwwwwwwwwwwbo',
    'obbwwwwwwwwbbo',
    '.obbbbbbbbbbo.',
    'oobboo..oobboo',
    'ooooo....ooooo'
  ];
  const BEAR = [
    '..............oo.oo.',
    '.............obbobbo',
    '....ooooooooobbbbbbo',
    '..oobbbbbbbbbbbebbbo',
    '.obbbbbbbbbbbbbbbwko',
    'obbbbbbbbbbbbbbbbwwo',
    'obbbbbbbbbbbbbbbbbo.',
    'obbbbbbbbbbbbbbbbo..',
    'obbbbbbbbbbbbbbbo...',
    '.obbbbbbbbbbbbbbo...',
    '.obbbo.....obbbo....',
    '.obbbo.....obbbo....',
    '.obbbo.....obbbo....',
    '.ooooo.....ooooo....'
  ];
  const BEAR_B = BEAR.slice(0, 10).concat(['..obbbo...obbbo.....', '..obbbo...obbbo.....', '..obbbo...obbbo.....', '..ooooo...ooooo.....']);
  const GHOST = [
    '...oooooo...',
    '..obbbbbbo..',
    '.obbbbbbbbo.',
    '.obbbbbbbbo.',
    '.obeebbeebo.',
    '.obeebbeebo.',
    '.obbbbbbbbo.',
    '.obbbeebbbo.',
    '.obbbbbbbbo.',
    '.obbbbbbbbo.',
    '.obbbbbbbbo.',
    '.obbobbobbo.',
    '.obo.oo.obo.',
    '..o......o..'
  ];
  const ANIMALS = { wolf: [WOLF, WOLF_B], boar: [BOAR, BOAR_B], deer: [DEER, DEER_B], spider: [SPIDER, SPIDER_B], bear: [BEAR, BEAR_B] };
  const SINGLE = { slime: SLIME, ghost: GHOST, toad: TOAD };

  // Los humanos traen tres vistas: de frente (la normal), .up de espaldas y .side de perfil.
  // elite = versión élite: más oscura, ojos rojos y con sus adornos (penacho y hombreras, o púas).
  function charSet(tplName, pal, head, elite) {
    const p = Object.assign({ e: OUT, k: '#1a1018' }, pal);
    if (elite) { p.b = tint(p.b, -0.28); if (p.h) p.h = tint(p.h, -0.18); p.e = '#ff3a3a'; p.y = '#ffd84a'; p.r = '#e83a3a'; }
    if (!p.a) p.a = p.b;
    if (!p.f) p.f = tint(p.l || '#4a4038', -0.35);
    if (tplName === 'human') {
      const hd = HEADS[head || 'normal'], pre = elite ? PLUME : [], body = elite ? BODY_ELITE : BODY, bside = elite ? BODY_SIDE_E : BODY_SIDE;
      const build = function (top, legs, order) {
        const fr = legs.map(function (l) { return tpl(top.concat(l), p); });
        return spriteSet(order.map(function (i) { return fr[i]; }));
      };
      const set = build(pre.concat(hd, body), LEGS, [0, 1, 0, 2]);
      set.up = build(pre.concat(headBack(hd), body), LEGS, [0, 1, 0, 2]);
      set.side = build(pre.concat(headSide(hd), bside), LEGS_SIDE, [0, 1, 2, 3]);
      set.skin = p.s;
      return set;
    }
    const fix = function (c) { return elite ? spiky(c, '#ffd84a') : c; };
    if (ANIMALS[tplName]) { const A = fix(tpl(ANIMALS[tplName][0], p)), B = fix(tpl(ANIMALS[tplName][1], p)); return spriteSet([A, B, A, B]); }
    const one = fix(tpl(SINGLE[tplName], p));
    return spriteSet([one, one, one, one]);
  }
  G.charSet = charSet;

  // El personaje toma los colores del equipo que trae puesto.
  G.buildPlayerSprite = function () {
    const P = G.P, eq = P ? P.equip : {};
    const pal = { h: '#7a4a2a', b: '#3b6fd4', d: '#e0c050', l: '#4a4468', s: '#f0c8a0', f: '#5a3a20' };
    let head = 'normal';
    if (eq.cabeza) { pal.h = G.MATS[eq.cabeza.mat].c[0]; if (eq.cabeza.base === 'yelmo') { head = 'helm'; pal.e = '#f0c8a0'; } }
    if (eq.pecho) { pal.b = G.MATS[eq.pecho.mat].c[0]; pal.d = G.MATS[eq.pecho.mat].c[2]; if (eq.pecho.base === 'tunica') pal.a = '#f0c8a0'; }
    if (eq.pies) { pal.f = G.MATS[eq.pies.mat].c[0]; if (eq.pies.base === 'grebas') pal.l = G.MATS[eq.pies.mat].c[2]; }
    G.spr.player = charSet('human', pal, head);
    G.spr.playerBig = null;
  };

  // ============================================================
  // OBJETOS: iconos para el inventario (16x16, en diagonal)
  // ============================================================
  const ICONS = {
    espada:   [['L', 4, 8, 11, 1, 'M'], ['L', 5, 8, 12, 1, 'm'], ['L', 2, 7, 6, 11, 'n'], ['L', 3, 10, 1, 12, 'h']],
    mandoble: [['L', 3, 8, 10, 1, 'M'], ['L', 4, 8, 11, 1, 'm'], ['L', 5, 8, 12, 1, 'n'], ['L', 1, 6, 7, 12, 'n'], ['L', 3, 10, 0, 13, 'h']],
    daga:     [['L', 6, 7, 9, 4, 'M'], ['L', 7, 7, 10, 4, 'm'], ['L', 4, 6, 7, 9, 'n'], ['L', 5, 8, 3, 10, 'h']],
    hacha:    [['L', 1, 12, 10, 3, 'h'], ['C', 10.5, 5.5, 2.8, 'm'], ['P', 12, 4, 'M'], ['P', 11, 3, 'M'], ['P', 12, 5, 'M']],
    martillo: [['L', 1, 12, 8, 5, 'h'], ['R', 7, 1, 6, 5, 'm'], ['R', 7, 1, 6, 1, 'M'], ['R', 7, 5, 6, 1, 'n']],
    lanza:    [['L', 0, 13, 9, 4, 'h'], ['L', 9, 4, 12, 1, 'M'], ['P', 10, 4, 'm'], ['P', 9, 3, 'm'], ['P', 11, 3, 'm'], ['P', 10, 2, 'm']],
    guadana:  [['L', 2, 13, 10, 2, 'h'], ['L', 10, 2, 4, 1, 'm'], ['L', 9, 3, 3, 2, 'M'], ['P', 2, 3, 'm']],
    maza:     [['L', 1, 12, 7, 6, 'h'], ['C', 9.5, 4.5, 2.6, 'm'], ['P', 9, 1, 'M'], ['P', 12, 4, 'M'], ['P', 6, 4, 'n'], ['P', 9, 7, 'n'], ['P', 9, 4, 'M']],
    arco:     [['L', 2, 2, 8, 2, 'h'], ['L', 8, 2, 11, 5, 'h'], ['L', 11, 5, 11, 11, 'h'], ['L', 2, 2, 11, 11, 's'], ['L', 3, 10, 9, 4, 'm'], ['P', 10, 3, 'M']],
    ballesta: [['L', 2, 12, 9, 5, 'h'], ['L', 5, 2, 12, 9, 'm'], ['P', 5, 2, 'M'], ['P', 12, 9, 'M'], ['L', 4, 4, 10, 10, 's']],
    baston:   [['L', 0, 13, 7, 6, 'h'], ['O', 9.5, 4.5, 3, 'n'], ['C', 9.5, 4.5, 2.2, 'm'], ['P', 9, 4, 'M'], ['P', 8, 3, 'M']],
    varita:   [['L', 3, 11, 8, 6, 'h'], ['P', 10, 4, 'M'], ['P', 9, 4, 'm'], ['P', 11, 4, 'm'], ['P', 10, 3, 'm'], ['P', 10, 5, 'm'], ['P', 12, 2, 'M'], ['P', 8, 2, 'M'], ['P', 12, 6, 'M']],
    cuchillas: [['L', 2, 6, 5, 3, 'M'], ['P', 1, 7, 'h'], ['L', 5, 9, 8, 6, 'M'], ['P', 4, 10, 'h'], ['L', 8, 12, 11, 9, 'M'], ['P', 7, 13, 'h'], ['P', 6, 2, 'm'], ['P', 9, 5, 'm'], ['P', 12, 8, 'm']],
    disco:    [['O', 7, 7, 5, 'm'], ['O', 7, 7, 2, 'n'], ['P', 4, 3, 'M'], ['P', 5, 2, 'M'], ['P', 3, 4, 'M']],
    trabuco:  [['L', 4, 9, 10, 3, 'm'], ['L', 5, 10, 11, 4, 'n'], ['L', 1, 11, 4, 10, 'h'], ['L', 2, 12, 5, 11, 'h'], ['P', 11, 2, 'M'], ['P', 12, 3, 'M'], ['P', 12, 2, 'M'], ['P', 10, 2, 'M'], ['P', 12, 4, 'M']],
    honda:    [['L', 3, 1, 6, 9, 's'], ['L', 11, 1, 8, 9, 's'], ['R', 5, 9, 4, 2, 'h'], ['C', 7, 8.5, 1.6, 'm'], ['P', 7, 8, 'M']],
    sable:    [['L', 4, 9, 8, 4, 'M'], ['L', 8, 4, 12, 2, 'M'], ['L', 5, 9, 9, 4, 'm'], ['L', 9, 4, 12, 3, 'm'], ['L', 2, 8, 5, 11, 'y'], ['L', 3, 10, 1, 12, 'h']],
    estoque:  [['L', 3, 10, 12, 1, 'M'], ['C', 3.5, 10, 1.7, 'n'], ['L', 2, 11, 0, 13, 'h'], ['P', 4, 9, 'M']],
    katana:   [['L', 4, 9, 12, 1, 'M'], ['L', 5, 9, 12, 2, 'm'], ['R', 3, 9, 2, 2, 'y'], ['L', 3, 10, 0, 13, 'k'], ['P', 1, 12, 'w']],
    alabarda: [['L', 0, 13, 10, 3, 'h'], ['C', 9.5, 4.5, 2.6, 'm'], ['L', 10, 3, 13, 0, 'M'], ['P', 7, 3, 'M'], ['P', 11, 6, 'n'], ['P', 8, 2, 'M']],
    latigo:   [['L', 1, 12, 4, 9, 'h'], ['O', 8, 6, 3.6, 'w'], ['O', 8, 6, 1.6, 'w'], ['P', 12, 9, 'm'], ['P', 13, 10, 'M'], ['L', 4, 9, 5, 8, 'm']],
    garras:   [['L', 2, 11, 6, 3, 'M'], ['L', 5, 12, 9, 4, 'M'], ['L', 8, 13, 12, 5, 'M'], ['L', 1, 12, 8, 13, 'h'], ['P', 6, 3, 'm'], ['P', 9, 4, 'm'], ['P', 12, 5, 'm']],
    garrote:  [['L', 1, 12, 6, 7, 'h'], ['C', 9, 4.5, 3, 'h'], ['C', 8.5, 4, 2, 'w'], ['P', 11, 2, 'm'], ['P', 12, 5, 'm'], ['P', 8, 7, 'm'], ['P', 7, 3, 'M']],
    arcolargo: [['L', 1, 2, 7, 1, 'h'], ['L', 7, 1, 12, 6, 'h'], ['L', 12, 6, 12, 12, 'h'], ['L', 1, 2, 12, 12, 's'], ['L', 2, 11, 10, 3, 'm'], ['P', 11, 2, 'M'], ['P', 1, 1, 'M'], ['P', 13, 12, 'M']],
    jabalina: [['L', 0, 13, 12, 1, 'h'], ['L', 10, 3, 13, 0, 'M'], ['P', 12, 2, 'm'], ['P', 11, 1, 'm'], ['P', 4, 9, 'm'], ['P', 5, 8, 'm']],
    cerbatana: [['L', 1, 12, 12, 1, 'h'], ['L', 2, 12, 13, 1, 'w'], ['P', 12, 1, 'm'], ['P', 13, 0, 'M'], ['P', 6, 7, 'm'], ['P', 7, 7, 'm']],
    bombas:   [['C', 6.5, 8.5, 4.2, 'k'], ['C', 6, 8, 3.4, 'n'], ['P', 4, 6, 'M'], ['P', 5, 6, 'm'], ['L', 9, 5, 11, 3, 'h'], ['P', 12, 2, 'y'], ['P', 11, 1, 'M'], ['P', 13, 2, 'M']],
    grimorio: [['R', 3, 2, 9, 11, 'm'], ['R', 3, 2, 2, 11, 'n'], ['R', 5, 3, 6, 9, 'M'], ['R', 6, 5, 4, 1, 'n'], ['R', 6, 7, 4, 1, 'n'], ['P', 8, 10, 'y'], ['R', 12, 3, 1, 9, 'w']],
    mosquete: [['L', 3, 10, 12, 1, 'm'], ['L', 4, 11, 13, 2, 'n'], ['L', 0, 12, 3, 10, 'h'], ['L', 1, 13, 4, 11, 'h'], ['P', 5, 10, 'y'], ['P', 13, 1, 'M']],
    rodela:   [['C', 7, 7, 5.5, 'h'], ['O', 7, 7, 5.2, 'm'], ['C', 7, 7, 1.8, 'M'], ['P', 5, 4, 'w']],
    escudo:   [['R', 2, 1, 10, 7, 'm'], ['R', 3, 8, 8, 2, 'm'], ['R', 4, 10, 6, 2, 'm'], ['R', 6, 12, 2, 1, 'm'], ['R', 2, 1, 10, 1, 'M'], ['L', 7, 2, 7, 11, 'n'], ['R', 3, 5, 8, 1, 'n'], ['P', 3, 2, 'M']],
    paves:    [['R', 2, 0, 10, 12, 'm'], ['R', 3, 12, 8, 1, 'm'], ['R', 2, 0, 10, 1, 'M'], ['R', 2, 0, 1, 12, 'M'], ['R', 11, 1, 1, 11, 'n'], ['C', 7, 6, 2, 'y'], ['R', 4, 10, 6, 1, 'n']],
    guantes:  [['R', 4, 5, 6, 7, 'h'], ['R', 4, 2, 1, 4, 'h'], ['R', 6, 1, 1, 5, 'h'], ['R', 8, 2, 1, 4, 'h'], ['R', 10, 6, 2, 2, 'h'], ['R', 4, 10, 6, 2, 'm'], ['P', 5, 6, 'w']],
    guanteletes: [['R', 4, 5, 6, 7, 'm'], ['R', 4, 2, 1, 4, 'm'], ['R', 6, 1, 1, 5, 'm'], ['R', 8, 2, 1, 4, 'm'], ['R', 10, 6, 2, 2, 'm'], ['R', 4, 10, 6, 2, 'n'], ['R', 4, 5, 6, 1, 'M'], ['P', 5, 7, 'M']],
    manoplas: [['R', 3, 3, 8, 7, 'm'], ['R', 11, 6, 2, 3, 'm'], ['R', 3, 3, 8, 1, 'M'], ['R', 3, 10, 8, 3, 'n'], ['R', 5, 5, 1, 4, 'n'], ['R', 7, 5, 1, 4, 'n'], ['R', 9, 5, 1, 4, 'n']],
    capa:     [['R', 4, 1, 6, 2, 'm'], ['R', 3, 3, 8, 9, 'm'], ['R', 2, 6, 10, 6, 'm'], ['R', 3, 3, 1, 9, 'M'], ['R', 10, 4, 2, 8, 'n'], ['E', 5, 11, 1, 1], ['E', 8, 11, 1, 1], ['P', 7, 2, 'y']],
    capote:   [['C', 7, 3, 3, 'h'], ['R', 3, 5, 8, 8, 'h'], ['R', 2, 8, 10, 5, 'h'], ['R', 5, 2, 4, 3, 'k'], ['R', 3, 12, 8, 1, 'm'], ['P', 7, 6, 'y']],
    manto:    [['R', 3, 1, 8, 12, 'm'], ['R', 2, 4, 10, 9, 'm'], ['R', 3, 1, 8, 2, 'y'], ['L', 5, 4, 5, 12, 'n'], ['L', 8, 4, 8, 12, 'n'], ['P', 4, 2, 'M'], ['R', 2, 12, 10, 1, 'y']],
    tridente: [['L', 0, 13, 9, 4, 'h'], ['L', 9, 4, 12, 1, 'M'], ['L', 7, 3, 10, 0, 'm'], ['L', 10, 6, 13, 3, 'm'], ['P', 8, 4, 'n'], ['P', 10, 5, 'n']],
    hoz:      [['L', 1, 12, 5, 8, 'h'], ['L', 5, 8, 6, 3, 'm'], ['L', 6, 3, 10, 1, 'M'], ['L', 10, 1, 13, 3, 'm'], ['P', 12, 4, 'n']],
    mangual:  [['L', 1, 12, 5, 8, 'h'], ['L', 5, 8, 8, 6, 's'], ['C', 10, 4, 2.8, 'm'], ['P', 10, 0, 'M'], ['P', 13, 4, 'M'], ['P', 10, 7, 'n'], ['P', 7, 3, 'n'], ['P', 9, 3, 'M']],
    vara:     [['L', 0, 13, 13, 0, 'h'], ['P', 1, 12, 'm'], ['P', 2, 11, 'm'], ['P', 12, 1, 'm'], ['P', 11, 2, 'm'], ['P', 6, 7, 'w'], ['P', 7, 6, 'w']],
    pico:     [['L', 1, 12, 8, 5, 'h'], ['L', 4, 3, 8, 5, 'm'], ['L', 8, 5, 12, 9, 'm'], ['L', 5, 2, 8, 4, 'M'], ['P', 3, 2, 'M'], ['P', 13, 10, 'n']],
    arcocorto: [['L', 4, 3, 8, 3, 'h'], ['L', 8, 3, 10, 5, 'h'], ['L', 10, 5, 10, 9, 'h'], ['L', 4, 3, 10, 9, 's'], ['L', 4, 9, 8, 5, 'm'], ['P', 9, 4, 'M']],
    tomahawk: [['L', 3, 11, 9, 5, 'h'], ['C', 9.5, 4.5, 2.4, 'm'], ['P', 11, 3, 'M'], ['P', 10, 2, 'M'], ['P', 2, 12, 'w'], ['P', 7, 6, 'n']],
    shuriken: [['L', 7, 1, 7, 13, 'm'], ['L', 1, 7, 13, 7, 'm'], ['L', 3, 3, 11, 11, 'n'], ['L', 11, 3, 3, 11, 'n'], ['C', 7, 7, 1.6, 'M'], ['P', 7, 7, 'k']],
    cetro:    [['L', 1, 12, 7, 6, 'y'], ['O', 9.5, 4.5, 3, 'M'], ['C', 9.5, 4.5, 2, 'm'], ['P', 9, 4, 'M'], ['P', 12, 1, 'M'], ['P', 13, 5, 'm'], ['P', 9, 0, 'm']],
    boleadoras: [['L', 3, 3, 7, 7, 's'], ['L', 7, 7, 11, 4, 's'], ['L', 7, 7, 7, 12, 's'], ['C', 2.5, 2.5, 1.8, 'm'], ['C', 11.5, 3.5, 1.8, 'm'], ['C', 7, 12, 1.8, 'm'], ['P', 2, 2, 'M'], ['P', 11, 3, 'M']],
    sombrero: [['R', 1, 9, 12, 2, 'h'], ['R', 4, 4, 6, 5, 'h'], ['R', 4, 8, 6, 1, 'm'], ['R', 5, 3, 4, 1, 'h'], ['P', 5, 5, 'w'], ['R', 1, 9, 12, 1, 'w']],
    corona:   [['R', 2, 7, 10, 4, 'y'], ['R', 2, 5, 1, 2, 'y'], ['R', 7, 4, 1, 3, 'y'], ['R', 11, 5, 1, 2, 'y'], ['P', 4, 6, 'y'], ['P', 9, 6, 'y'], ['P', 4, 9, 'm'], ['P', 7, 9, 'M'], ['P', 10, 9, 'm'], ['R', 2, 10, 10, 1, 'n']],
    mascara:  [['C', 7, 7, 5, 'm'], ['R', 3, 5, 3, 2, 'k'], ['R', 8, 5, 3, 2, 'k'], ['R', 6, 9, 2, 2, 'n'], ['L', 2, 3, 4, 1, 'M'], ['P', 7, 11, 'n']],
    jubon:    [['R', 4, 2, 6, 10, 'h'], ['R', 1, 2, 3, 5, 'h'], ['R', 10, 2, 3, 5, 'h'], ['E', 6, 2, 2, 1], ['L', 7, 3, 7, 11, 'm'], ['P', 6, 5, 'M'], ['P', 6, 8, 'M'], ['R', 4, 11, 6, 1, 'm']],
    escamas:  [['R', 3, 2, 8, 10, 'm'], ['R', 0, 2, 3, 4, 'n'], ['R', 11, 2, 3, 4, 'n'], ['E', 6, 2, 2, 1], ['P', 4, 4, 'M'], ['P', 6, 4, 'M'], ['P', 8, 4, 'M'], ['P', 5, 6, 'M'], ['P', 7, 6, 'M'], ['P', 9, 6, 'M'], ['P', 4, 8, 'M'], ['P', 6, 8, 'M'], ['P', 8, 8, 'M'], ['P', 5, 10, 'n'], ['P', 7, 10, 'n'], ['P', 9, 10, 'n']],
    escarpes: [['R', 4, 2, 4, 8, 'm'], ['R', 4, 9, 8, 3, 'm'], ['R', 4, 2, 4, 1, 'M'], ['L', 11, 9, 13, 10, 'M'], ['R', 4, 11, 8, 1, 'n'], ['P', 5, 5, 'y']],
    sortija:  [['O', 7, 8, 4, 'm'], ['C', 7, 3.5, 1.6, 'y'], ['P', 7, 3, 'M']],
    sello:    [['O', 7, 8, 4, 'y'], ['R', 5, 2, 5, 4, 'm'], ['R', 6, 3, 3, 2, 'M'], ['P', 7, 4, 'n']],
    collar:   [['O', 7, 6, 5, 's'], ['E', 3, 0, 9, 4], ['C', 7, 11, 2, 'm'], ['P', 6, 10, 'M'], ['P', 3, 8, 'm'], ['P', 11, 8, 'm']],
    medallon: [['L', 2, 1, 7, 6, 'y'], ['L', 11, 1, 7, 6, 'y'], ['C', 7, 9.5, 3.6, 'm'], ['C', 7, 9.5, 2, 'M'], ['P', 7, 9, 'y']],
    fetiche:  [['R', 6, 1, 2, 3, 's'], ['C', 7, 7, 3, 'h'], ['R', 5, 10, 1, 3, 'm'], ['R', 7, 10, 1, 3, 'm'], ['R', 9, 10, 1, 2, 'm'], ['P', 6, 6, 'k'], ['P', 8, 6, 'k'], ['P', 7, 8, 'm']],
    herradura: [['O', 7, 6, 5, 'm'], ['O', 7, 6, 4, 'm'], ['E', 5, 9, 5, 5], ['P', 3, 10, 'n'], ['P', 11, 10, 'n'], ['P', 4, 4, 'M'], ['P', 10, 4, 'M'], ['P', 7, 2, 'M']],
    gemelas:  [['L', 2, 11, 9, 4, 'M'], ['L', 3, 11, 10, 4, 'm'], ['L', 11, 11, 4, 4, 'M'], ['L', 10, 11, 3, 4, 'm'], ['P', 1, 12, 'h'], ['P', 12, 12, 'h'], ['P', 2, 10, 'y'], ['P', 11, 10, 'y']],
    verdugo:  [['L', 1, 13, 9, 5, 'h'], ['C', 9, 4.5, 3.4, 'm'], ['L', 6, 2, 12, 7, 'n'], ['P', 11, 2, 'M'], ['P', 12, 3, 'M'], ['P', 6, 5, 'M'], ['P', 7, 7, 'M']],
    alfanje:  [['L', 3, 9, 7, 4, 'M'], ['L', 7, 4, 12, 2, 'M'], ['L', 4, 10, 8, 5, 'm'], ['L', 8, 5, 12, 3, 'm'], ['L', 5, 10, 9, 6, 'm'], ['P', 12, 4, 'n'], ['L', 2, 8, 4, 10, 'y'], ['L', 3, 10, 1, 12, 'h']],
    cadena:   [['L', 1, 12, 3, 10, 'h'], ['P', 4, 9, 's'], ['P', 5, 7, 's'], ['P', 7, 6, 's'], ['P', 8, 4, 's'], ['P', 10, 3, 's'], ['C', 11.5, 2, 1.8, 'm'], ['P', 11, 1, 'M'], ['P', 6, 8, 'n'], ['P', 9, 5, 'n']],
    punal:    [['L', 6, 7, 10, 3, 'M'], ['L', 7, 8, 11, 4, 'm'], ['L', 4, 6, 7, 9, 'y'], ['L', 5, 8, 3, 10, 'h'], ['P', 3, 10, 'm']],
    mazo:     [['L', 1, 12, 7, 6, 'h'], ['R', 6, 0, 7, 6, 'm'], ['R', 6, 0, 7, 1, 'M'], ['R', 6, 5, 7, 1, 'n'], ['R', 5, 1, 1, 4, 'n'], ['R', 13, 1, 1, 4, 'n'], ['P', 8, 2, 'M']],
    repetidora: [['L', 2, 12, 9, 5, 'h'], ['L', 5, 2, 12, 9, 'm'], ['L', 4, 4, 10, 10, 's'], ['R', 5, 6, 3, 3, 'n'], ['P', 5, 2, 'M'], ['P', 12, 9, 'M'], ['P', 6, 7, 'M']],
    buscador: [['C', 7, 7, 5, 'n'], ['C', 7, 7, 4, 'm'], ['C', 7, 7, 2, 'M'], ['P', 7, 7, 'k'], ['P', 2, 2, 'M'], ['P', 12, 2, 'M'], ['P', 2, 12, 'm'], ['P', 12, 12, 'm']],
    chakram:  [['O', 5, 5, 3.6, 'm'], ['O', 9, 9, 3.6, 'm'], ['P', 5, 2, 'M'], ['P', 9, 6, 'M'], ['O', 5, 5, 1.2, 'n'], ['O', 9, 9, 1.2, 'n']],
    arpon:    [['L', 1, 12, 10, 3, 'h'], ['L', 10, 3, 13, 0, 'M'], ['L', 9, 1, 11, 3, 'm'], ['L', 11, 5, 12, 2, 'm'], ['P', 2, 13, 's'], ['P', 3, 13, 's'], ['P', 4, 12, 's'], ['P', 0, 11, 's']],
    rayo:     [['L', 2, 12, 7, 7, 'h'], ['L', 8, 6, 10, 4, 'M'], ['L', 10, 4, 9, 3, 'M'], ['L', 9, 3, 12, 0, 'M'], ['P', 7, 7, 'y'], ['P', 11, 5, 'm'], ['P', 6, 3, 'm']],
    canon:    [['R', 3, 5, 8, 5, 'm'], ['R', 3, 5, 8, 1, 'M'], ['R', 3, 9, 8, 1, 'n'], ['R', 11, 4, 2, 7, 'n'], ['R', 12, 5, 1, 5, 'k'], ['R', 1, 7, 2, 5, 'h'], ['R', 2, 10, 3, 2, 'h'], ['P', 5, 4, 'y']],
    tiara:    [['L', 2, 8, 7, 5, 'y'], ['L', 7, 5, 12, 8, 'y'], ['L', 2, 9, 12, 9, 'y'], ['C', 7, 7, 1.6, 'm'], ['P', 7, 6, 'M'], ['P', 4, 8, 'm'], ['P', 10, 8, 'm']],
    cuernos:  [['C', 7, 8, 4.5, 'm'], ['E', 0, 11, 14, 3], ['R', 3, 9, 8, 2, 'n'], ['L', 2, 6, 0, 2, 'w'], ['L', 11, 6, 13, 2, 'w'], ['P', 1, 3, 'w'], ['P', 12, 3, 'w'], ['L', 5, 5, 6, 4, 'M']],
    turbante: [['C', 7, 6, 4.5, 'm'], ['L', 3, 5, 11, 7, 'M'], ['L', 3, 8, 11, 5, 'n'], ['R', 4, 10, 6, 2, 'h'], ['P', 7, 3, 'y']],
    peto:     [['R', 3, 3, 8, 9, 'h'], ['R', 4, 2, 2, 2, 'h'], ['R', 8, 2, 2, 2, 'h'], ['L', 4, 6, 9, 6, 'm'], ['L', 4, 9, 9, 9, 'm'], ['P', 6, 4, 'w'], ['P', 7, 7, 'M']],
    tabardo:  [['R', 4, 1, 6, 12, 'm'], ['R', 2, 2, 2, 3, 'n'], ['R', 10, 2, 2, 3, 'n'], ['E', 6, 1, 2, 1], ['R', 6, 4, 2, 6, 'y'], ['R', 5, 6, 4, 2, 'y'], ['R', 4, 12, 6, 1, 'n']],
    placas:   [['R', 2, 2, 10, 10, 'm'], ['R', 0, 2, 3, 6, 'm'], ['R', 11, 2, 3, 6, 'm'], ['E', 6, 2, 2, 1], ['R', 0, 2, 3, 1, 'M'], ['R', 11, 2, 3, 1, 'M'], ['R', 2, 6, 10, 1, 'n'], ['R', 2, 9, 10, 1, 'n'], ['L', 7, 3, 7, 11, 'M'], ['P', 4, 4, 'M'], ['P', 9, 4, 'M']],
    zapatillas: [['R', 3, 8, 8, 3, 'm'], ['R', 3, 6, 4, 2, 'm'], ['R', 3, 10, 8, 1, 'n'], ['P', 9, 8, 'M'], ['P', 4, 6, 'M'], ['L', 6, 7, 8, 7, 'w']],
    espuelas: [['R', 4, 2, 4, 8, 'h'], ['R', 4, 9, 7, 3, 'h'], ['R', 4, 11, 7, 1, 'k'], ['R', 4, 2, 4, 1, 'm'], ['L', 1, 10, 3, 10, 'M'], ['P', 0, 9, 'M'], ['P', 0, 11, 'M'], ['P', 2, 10, 'y']],
    broquel:  [['C', 7, 7, 4, 'm'], ['O', 7, 7, 4, 'n'], ['C', 7, 7, 1.4, 'M'], ['P', 7, 7, 'y'], ['P', 5, 5, 'M']],
    torre:    [['R', 1, 0, 12, 13, 'm'], ['R', 1, 0, 12, 1, 'M'], ['R', 1, 0, 1, 13, 'M'], ['R', 12, 1, 1, 12, 'n'], ['R', 1, 12, 12, 1, 'n'], ['R', 6, 2, 2, 9, 'n'], ['R', 3, 5, 8, 2, 'n'], ['P', 3, 2, 'y'], ['P', 10, 2, 'y'], ['P', 3, 10, 'y'], ['P', 10, 10, 'y']],
    mitones:  [['R', 4, 4, 6, 8, 'h'], ['R', 10, 6, 2, 3, 'h'], ['R', 4, 4, 6, 1, 'w'], ['R', 4, 10, 6, 2, 'm'], ['P', 6, 7, 'w'], ['P', 8, 7, 'w']],
    garfios:  [['R', 4, 6, 6, 6, 'h'], ['L', 4, 5, 3, 1, 'M'], ['L', 6, 5, 6, 1, 'M'], ['L', 8, 5, 9, 1, 'M'], ['R', 4, 10, 6, 2, 'm'], ['P', 3, 1, 'm'], ['P', 9, 1, 'm']],
    estola:   [['L', 2, 2, 7, 5, 'm'], ['L', 12, 2, 7, 5, 'm'], ['R', 5, 5, 4, 2, 'm'], ['R', 5, 7, 2, 6, 'm'], ['R', 8, 7, 2, 4, 'n'], ['P', 5, 12, 'M'], ['P', 6, 12, 'M'], ['P', 3, 3, 'M']],
    pieles:   [['R', 3, 2, 8, 10, 'h'], ['R', 2, 5, 10, 7, 'h'], ['R', 3, 1, 8, 2, 'w'], ['P', 2, 3, 'w'], ['P', 11, 3, 'w'], ['P', 4, 12, 'w'], ['P', 7, 12, 'w'], ['P', 10, 12, 'w'], ['P', 6, 2, 'm']],
    alianza:  [['O', 5, 8, 3.4, 'y'], ['O', 9, 8, 3.4, 'm'], ['P', 9, 4, 'M'], ['P', 5, 4, 'M']],
    ojo:      [['L', 2, 1, 7, 5, 's'], ['L', 11, 1, 7, 5, 's'], ['C', 7, 9, 4, 'w'], ['C', 7, 9, 2.4, 'm'], ['C', 7, 9, 1, 'k'], ['P', 6, 8, 'M']],
    capucha:  [['C', 7, 7, 5.5, 'h'], ['R', 4, 6, 6, 5, 'k'], ['R', 2, 11, 10, 2, 'm'], ['L', 3, 4, 5, 2, 'w']],
    casco:    [['C', 7, 7, 5.5, 'm'], ['E', 0, 10, 14, 4], ['R', 2, 8, 10, 2, 'n'], ['L', 4, 4, 6, 2, 'M'], ['R', 6, 5, 2, 3, 'n']],
    yelmo:    [['C', 7, 8, 5.5, 'm'], ['E', 0, 12, 14, 2], ['R', 2, 10, 10, 2, 'n'], ['R', 6, 5, 2, 5, 'k'], ['R', 3, 7, 8, 1, 'k'], ['L', 4, 5, 5, 4, 'M'], ['L', 7, 0, 7, 2, 'M'], ['P', 6, 1, 'M'], ['P', 8, 1, 'M']],
    tunica:   [['R', 4, 2, 6, 10, 'h'], ['R', 1, 2, 3, 4, 'h'], ['R', 10, 2, 3, 4, 'h'], ['E', 6, 2, 2, 1], ['R', 4, 7, 6, 1, 'm'], ['P', 6, 4, 'm'], ['P', 7, 4, 'm'], ['L', 4, 11, 9, 11, 'w']],
    cota:     [['R', 4, 2, 6, 10, 'm'], ['R', 1, 2, 3, 4, 'n'], ['R', 10, 2, 3, 4, 'n'], ['E', 6, 2, 2, 1], ['L', 4, 5, 9, 5, 'n'], ['L', 4, 8, 9, 8, 'n'], ['L', 4, 11, 9, 11, 'n'], ['P', 5, 3, 'M']],
    coraza:   [['R', 3, 2, 8, 10, 'm'], ['R', 0, 2, 3, 5, 'm'], ['R', 11, 2, 3, 5, 'm'], ['E', 6, 2, 2, 1], ['R', 0, 2, 3, 1, 'M'], ['R', 11, 2, 3, 1, 'M'], ['L', 6, 4, 6, 10, 'n'], ['L', 7, 4, 7, 10, 'M'], ['R', 3, 11, 8, 1, 'n']],
    sandalias: [['R', 3, 9, 8, 2, 'h'], ['L', 4, 8, 9, 8, 'm'], ['L', 5, 5, 5, 8, 'w'], ['L', 8, 5, 8, 8, 'w'], ['R', 4, 4, 6, 1, 'm']],
    botas:    [['R', 4, 2, 4, 8, 'h'], ['R', 4, 9, 7, 3, 'h'], ['R', 4, 2, 4, 1, 'm'], ['R', 4, 11, 7, 1, 'k'], ['P', 10, 9, 'm'], ['P', 9, 9, 'm']],
    grebas:   [['R', 4, 1, 5, 9, 'm'], ['R', 4, 9, 8, 3, 'm'], ['R', 4, 1, 5, 1, 'M'], ['L', 6, 3, 6, 8, 'M'], ['R', 4, 11, 8, 1, 'n'], ['R', 4, 5, 5, 1, 'n']],
    anillo:   [['O', 7, 8, 4, 'y'], ['C', 7, 3.5, 2, 'm'], ['P', 6, 3, 'M']],
    amuleto:  [['L', 2, 1, 7, 7, 's'], ['L', 11, 1, 7, 7, 's'], ['O', 7, 10, 3.4, 'y'], ['C', 7, 10, 2.4, 'm'], ['P', 6, 9, 'M']],
    talisman: [['L', 7, 2, 7, 12, 'm'], ['L', 6, 3, 6, 11, 'm'], ['L', 8, 3, 8, 11, 'm'], ['L', 5, 5, 5, 9, 'n'], ['L', 9, 5, 9, 9, 'n'], ['L', 4, 6, 4, 8, 'n'], ['L', 10, 6, 10, 8, 'n'], ['P', 7, 5, 'M'], ['P', 6, 6, 'M'], ['P', 7, 0, 's'], ['P', 7, 1, 's']]
  };
  const iconCache = {}, urlCache = {};
  G.icon = function (base, mat) {
    const k = base + '|' + mat;
    if (!iconCache[k]) { const c = mk(16, 16); drawOps(c.getContext('2d'), ICONS[base], matPal(mat), 1); iconCache[k] = outline(c, OUT); }
    return iconCache[k];
  };
  G.iconURL = function (base, mat) {
    const k = base + '|' + mat;
    if (!urlCache[k]) urlCache[k] = G.icon(base, mat).toDataURL();
    return urlCache[k];
  };
  G.silURL = function (base) {
    const k = base + '|sil';
    if (!urlCache[k]) { const c = mk(16, 16); drawOps(c.getContext('2d'), ICONS[base], {}, 1, '#2a2634'); urlCache[k] = outline(c, '#3a3646').toDataURL(); }
    return urlCache[k];
  };

  // ============================================================
  // ARMAS EN LA MANO: dibujadas apuntando a la derecha; w/h = tamaño, p = punto de agarre.
  // ============================================================
  const HELD = {
    espada:   { w: 20, h: 7, p: [2, 3], ops: [['R', 0, 3, 3, 1, 'h'], ['P', 0, 3, 'y'], ['R', 3, 1, 1, 5, 'n'], ['R', 4, 2, 11, 3, 'm'], ['R', 4, 2, 11, 1, 'M'], ['R', 4, 4, 11, 1, 'n'], ['R', 15, 3, 3, 1, 'M'], ['P', 15, 2, 'm'], ['P', 15, 4, 'n']] },
    mandoble: { w: 26, h: 9, p: [3, 4], ops: [['R', 0, 4, 5, 1, 'h'], ['P', 0, 4, 'y'], ['R', 5, 1, 2, 7, 'n'], ['P', 5, 0, 'n'], ['P', 5, 8, 'n'], ['R', 7, 2, 14, 5, 'm'], ['R', 7, 2, 14, 1, 'M'], ['R', 7, 6, 14, 1, 'n'], ['R', 8, 4, 12, 1, 'n'], ['R', 21, 3, 2, 3, 'm'], ['P', 21, 3, 'M'], ['R', 23, 4, 2, 1, 'M']] },
    daga:     { w: 12, h: 5, p: [2, 2], ops: [['R', 0, 2, 3, 1, 'h'], ['R', 3, 1, 1, 3, 'n'], ['R', 4, 1, 5, 2, 'M'], ['R', 4, 3, 4, 1, 'n'], ['R', 9, 2, 2, 1, 'M']] },
    hacha:    { w: 18, h: 11, p: [3, 7], ops: [['R', 0, 7, 16, 1, 'h'], ['R', 10, 3, 6, 4, 'm'], ['R', 9, 1, 8, 2, 'M'], ['R', 10, 0, 6, 1, 'M'], ['R', 11, 5, 4, 2, 'n'], ['R', 12, 8, 3, 2, 'n']] },
    martillo: { w: 18, h: 11, p: [3, 5], ops: [['R', 0, 5, 13, 1, 'h'], ['R', 12, 1, 5, 9, 'm'], ['R', 12, 1, 5, 1, 'M'], ['R', 12, 2, 1, 7, 'M'], ['R', 16, 2, 1, 8, 'n'], ['R', 12, 9, 5, 1, 'n']] },
    lanza:    { w: 30, h: 5, p: [7, 2], ops: [['R', 0, 2, 23, 1, 'h'], ['R', 21, 1, 1, 3, 'n'], ['R', 22, 1, 4, 3, 'm'], ['R', 22, 1, 4, 1, 'M'], ['R', 26, 2, 3, 1, 'M']] },
    guadana:  { w: 22, h: 14, p: [4, 11], ops: [['R', 0, 11, 19, 1, 'h'], ['L', 18, 10, 16, 3, 'm'], ['L', 17, 10, 15, 3, 'm'], ['L', 16, 3, 9, 0, 'm'], ['L', 15, 3, 8, 1, 'M'], ['L', 14, 4, 9, 2, 'M']] },
    maza:     { w: 16, h: 9, p: [3, 4], ops: [['R', 0, 4, 10, 1, 'h'], ['C', 11.5, 4, 3, 'm'], ['P', 11, 1, 'M'], ['P', 10, 2, 'M'], ['P', 11, 0, 'M'], ['P', 15, 4, 'M'], ['P', 11, 8, 'n'], ['P', 8, 4, 'n']] },
    arco:     { w: 11, h: 21, p: [3, 10], ops: [['L', 3, 0, 6, 3, 'h'], ['L', 6, 3, 8, 8, 'h'], ['R', 8, 8, 1, 5, 'm'], ['L', 8, 12, 6, 17, 'h'], ['L', 6, 17, 3, 20, 'h'], ['P', 3, 0, 'm'], ['P', 3, 20, 'm'], ['L', 3, 1, 3, 19, 's'], ['R', 1, 10, 9, 1, 'w'], ['P', 10, 10, 'M'], ['P', 9, 9, 'M'], ['P', 9, 11, 'M']] },
    ballesta: { w: 18, h: 15, p: [4, 7], ops: [['R', 0, 7, 13, 2, 'h'], ['L', 12, 0, 15, 5, 'm'], ['R', 15, 5, 1, 5, 'm'], ['L', 15, 9, 12, 14, 'm'], ['L', 12, 0, 6, 7, 's'], ['L', 6, 8, 12, 14, 's'], ['R', 6, 6, 10, 1, 'M'], ['P', 16, 6, 'M']] },
    baston:   { w: 26, h: 9, p: [7, 4], ops: [['R', 0, 4, 19, 1, 'h'], ['R', 17, 3, 2, 3, 'n'], ['O', 21.5, 4, 3.4, 'n'], ['C', 21.5, 4, 2.6, 'm'], ['P', 21, 3, 'M'], ['P', 20, 3, 'M']] },
    varita:   { w: 15, h: 7, p: [2, 3], ops: [['R', 0, 3, 9, 1, 'h'], ['P', 9, 3, 'n'], ['P', 11, 3, 'M'], ['P', 10, 3, 'm'], ['P', 12, 3, 'm'], ['P', 11, 2, 'm'], ['P', 11, 4, 'm'], ['P', 13, 1, 'M'], ['P', 13, 5, 'M'], ['P', 9, 1, 'M']] },
    cuchillas: { w: 11, h: 5, p: [1, 2], ops: [['R', 0, 2, 3, 1, 'h'], ['R', 3, 1, 1, 3, 'n'], ['R', 4, 1, 4, 2, 'M'], ['R', 4, 3, 3, 1, 'n'], ['R', 8, 2, 2, 1, 'M']] },
    disco:    { w: 13, h: 13, p: [3, 6], ops: [['O', 6, 6, 5.2, 'm'], ['O', 6, 6, 4.2, 'm'], ['O', 6, 6, 2, 'n'], ['P', 3, 2, 'M'], ['P', 2, 3, 'M'], ['P', 4, 1, 'M']] },
    trabuco:  { w: 22, h: 10, p: [5, 4], ops: [['R', 0, 4, 7, 3, 'h'], ['R', 0, 6, 4, 3, 'h'], ['R', 1, 4, 5, 1, 'w'], ['R', 7, 3, 10, 3, 'm'], ['R', 7, 3, 10, 1, 'M'], ['R', 7, 5, 10, 1, 'n'], ['R', 17, 2, 2, 5, 'm'], ['R', 19, 1, 2, 7, 'm'], ['R', 19, 1, 2, 1, 'M'], ['R', 20, 2, 1, 5, 'k']] },
    sable:    { w: 19, h: 8, p: [2, 4], ops: [['R', 0, 4, 3, 1, 'h'], ['R', 3, 2, 1, 5, 'y'], ['R', 4, 3, 6, 3, 'm'], ['R', 10, 2, 5, 3, 'm'], ['R', 15, 1, 3, 2, 'm'], ['R', 4, 3, 6, 1, 'M'], ['R', 10, 2, 5, 1, 'M'], ['R', 15, 1, 3, 1, 'M'], ['R', 4, 5, 6, 1, 'n'], ['R', 10, 4, 5, 1, 'n']] },
    estoque:  { w: 24, h: 5, p: [2, 2], ops: [['R', 0, 2, 3, 1, 'h'], ['R', 3, 1, 2, 3, 'n'], ['R', 5, 2, 17, 1, 'M'], ['R', 5, 3, 12, 1, 'n'], ['P', 22, 2, 'M']] },
    katana:   { w: 22, h: 6, p: [3, 3], ops: [['R', 0, 3, 5, 1, 'k'], ['P', 1, 3, 'w'], ['P', 3, 3, 'w'], ['R', 5, 1, 1, 5, 'y'], ['R', 6, 2, 10, 2, 'm'], ['R', 16, 1, 4, 2, 'm'], ['R', 6, 2, 10, 1, 'M'], ['R', 16, 1, 4, 1, 'M'], ['P', 20, 1, 'M']] },
    alabarda: { w: 30, h: 11, p: [7, 6], ops: [['R', 0, 6, 24, 1, 'h'], ['R', 19, 2, 5, 4, 'm'], ['R', 18, 1, 6, 1, 'M'], ['R', 20, 0, 3, 1, 'M'], ['R', 20, 7, 3, 2, 'n'], ['R', 24, 5, 2, 3, 'm'], ['R', 26, 6, 3, 1, 'M']] },
    latigo:   { w: 30, h: 7, p: [2, 3], ops: [['R', 0, 3, 5, 1, 'h'], ['P', 5, 3, 'n'], ['L', 6, 3, 12, 1, 'w'], ['L', 12, 1, 18, 5, 'w'], ['L', 18, 5, 24, 2, 'w'], ['L', 24, 2, 28, 3, 'm'], ['P', 29, 3, 'M']] },
    garras:   { w: 11, h: 9, p: [2, 4], ops: [['R', 0, 3, 4, 3, 'h'], ['R', 4, 1, 5, 1, 'M'], ['R', 4, 4, 6, 1, 'M'], ['R', 4, 7, 5, 1, 'M'], ['P', 9, 1, 'm'], ['P', 10, 4, 'm'], ['P', 9, 7, 'm']] },
    garrote:  { w: 18, h: 9, p: [3, 4], ops: [['R', 0, 4, 8, 1, 'h'], ['R', 8, 3, 3, 3, 'h'], ['R', 11, 2, 5, 5, 'h'], ['R', 11, 2, 5, 1, 'w'], ['R', 16, 3, 1, 3, 'h'], ['P', 12, 1, 'm'], ['P', 15, 7, 'm'], ['P', 13, 7, 'm'], ['P', 14, 1, 'm'], ['R', 11, 6, 5, 1, 'k']] },
    arcolargo: { w: 12, h: 27, p: [3, 13], ops: [['L', 3, 0, 7, 4, 'h'], ['L', 7, 4, 9, 10, 'h'], ['R', 9, 10, 1, 7, 'm'], ['L', 9, 16, 7, 22, 'h'], ['L', 7, 22, 3, 26, 'h'], ['P', 3, 0, 'm'], ['P', 3, 26, 'm'], ['L', 3, 1, 3, 25, 's'], ['R', 1, 13, 10, 1, 'w'], ['P', 11, 13, 'M'], ['P', 10, 12, 'M'], ['P', 10, 14, 'M']] },
    jabalina: { w: 26, h: 5, p: [9, 2], ops: [['R', 0, 2, 20, 1, 'h'], ['R', 8, 1, 4, 3, 'w'], ['R', 19, 1, 4, 3, 'm'], ['R', 19, 1, 4, 1, 'M'], ['R', 23, 2, 2, 1, 'M']] },
    cerbatana: { w: 20, h: 5, p: [3, 2], ops: [['R', 0, 1, 18, 3, 'h'], ['R', 0, 1, 18, 1, 'w'], ['R', 5, 1, 1, 3, 'm'], ['R', 12, 1, 1, 3, 'm'], ['R', 18, 2, 1, 1, 'k']] },
    bombas:   { w: 11, h: 11, p: [3, 6], ops: [['C', 5, 6, 4, 'k'], ['C', 4.6, 5.6, 3.2, 'n'], ['P', 3, 4, 'M'], ['L', 7, 3, 9, 1, 'h'], ['P', 10, 0, 'y'], ['P', 9, 0, 'M']] },
    grimorio: { w: 11, h: 11, p: [2, 6], ops: [['R', 1, 1, 9, 9, 'm'], ['R', 1, 1, 2, 9, 'n'], ['R', 3, 2, 6, 7, 'M'], ['R', 4, 4, 4, 1, 'n'], ['R', 4, 6, 4, 1, 'n'], ['P', 6, 8, 'y']] },
    mosquete: { w: 26, h: 9, p: [5, 4], ops: [['R', 0, 4, 7, 3, 'h'], ['R', 0, 6, 4, 3, 'h'], ['R', 1, 4, 5, 1, 'w'], ['R', 7, 3, 17, 2, 'm'], ['R', 7, 3, 17, 1, 'M'], ['R', 7, 5, 9, 1, 'h'], ['R', 24, 3, 1, 2, 'k'], ['P', 8, 2, 'y']] },
    tridente: { w: 30, h: 9, p: [7, 4], ops: [['R', 0, 4, 23, 1, 'h'], ['R', 22, 1, 1, 7, 'n'], ['R', 23, 1, 5, 1, 'M'], ['R', 23, 4, 6, 1, 'M'], ['R', 23, 7, 5, 1, 'M']] },
    hoz:      { w: 16, h: 10, p: [2, 7], ops: [['R', 0, 7, 8, 1, 'h'], ['L', 8, 7, 9, 2, 'm'], ['L', 9, 2, 13, 0, 'M'], ['L', 13, 0, 15, 2, 'm'], ['P', 15, 3, 'n']] },
    mangual:  { w: 22, h: 9, p: [3, 4], ops: [['R', 0, 4, 9, 1, 'h'], ['L', 9, 4, 15, 4, 's'], ['C', 18, 4, 3, 'm'], ['P', 18, 0, 'M'], ['P', 21, 4, 'M'], ['P', 18, 8, 'n'], ['P', 17, 3, 'M']] },
    vara:     { w: 30, h: 3, p: [12, 1], ops: [['R', 0, 1, 30, 1, 'h'], ['R', 0, 0, 3, 3, 'm'], ['R', 27, 0, 3, 3, 'm'], ['R', 13, 0, 4, 3, 'w']] },
    pico:     { w: 16, h: 13, p: [3, 7], ops: [['R', 0, 7, 13, 1, 'h'], ['L', 12, 1, 13, 7, 'm'], ['L', 13, 7, 12, 12, 'm'], ['L', 11, 0, 12, 3, 'M'], ['P', 11, 12, 'n']] },
    arcocorto: { w: 9, h: 15, p: [2, 7], ops: [['L', 2, 0, 5, 2, 'h'], ['L', 5, 2, 6, 6, 'h'], ['R', 6, 6, 1, 3, 'm'], ['L', 6, 8, 5, 12, 'h'], ['L', 5, 12, 2, 14, 'h'], ['L', 2, 1, 2, 13, 's'], ['R', 1, 7, 7, 1, 'w'], ['P', 8, 7, 'M']] },
    tomahawk: { w: 14, h: 9, p: [2, 6], ops: [['R', 0, 6, 12, 1, 'h'], ['R', 8, 2, 4, 4, 'm'], ['R', 7, 1, 6, 1, 'M'], ['R', 9, 0, 3, 1, 'M'], ['R', 9, 7, 2, 1, 'n']] },
    shuriken: { w: 9, h: 9, p: [2, 4], ops: [['R', 4, 0, 1, 9, 'm'], ['R', 0, 4, 9, 1, 'm'], ['L', 2, 2, 6, 6, 'n'], ['L', 6, 2, 2, 6, 'n'], ['R', 3, 3, 3, 3, 'M'], ['P', 4, 4, 'k']] },
    cetro:    { w: 20, h: 9, p: [4, 4], ops: [['R', 0, 4, 13, 1, 'y'], ['O', 15.5, 4, 3.2, 'M'], ['C', 15.5, 4, 2.2, 'm'], ['P', 15, 3, 'M'], ['P', 19, 1, 'M']] },
    boleadoras: { w: 14, h: 11, p: [1, 5], ops: [['L', 0, 5, 8, 2, 's'], ['L', 0, 5, 8, 8, 's'], ['L', 0, 5, 10, 5, 's'], ['C', 10, 1.5, 1.8, 'm'], ['C', 10, 9, 1.8, 'm'], ['C', 12, 5, 1.8, 'm']] },
    gemelas:  { w: 15, h: 6, p: [2, 3], ops: [['R', 0, 3, 3, 1, 'h'], ['R', 3, 1, 1, 5, 'y'], ['R', 4, 2, 8, 2, 'm'], ['R', 4, 2, 8, 1, 'M'], ['R', 12, 2, 2, 1, 'M']] },
    verdugo:  { w: 20, h: 13, p: [3, 6], ops: [['R', 0, 6, 17, 1, 'h'], ['R', 11, 1, 6, 5, 'm'], ['R', 11, 7, 6, 5, 'm'], ['R', 10, 0, 8, 1, 'M'], ['R', 10, 12, 8, 1, 'n'], ['R', 12, 3, 4, 1, 'n'], ['R', 12, 9, 4, 1, 'n']] },
    alfanje:  { w: 20, h: 9, p: [2, 5], ops: [['R', 0, 5, 3, 1, 'h'], ['R', 3, 3, 1, 5, 'y'], ['R', 4, 3, 7, 4, 'm'], ['R', 11, 2, 5, 4, 'm'], ['R', 16, 1, 3, 3, 'm'], ['R', 4, 3, 7, 1, 'M'], ['R', 11, 2, 5, 1, 'M'], ['R', 16, 1, 3, 1, 'M'], ['R', 4, 6, 7, 1, 'n'], ['R', 11, 5, 5, 1, 'n']] },
    cadena:   { w: 30, h: 7, p: [2, 3], ops: [['R', 0, 3, 4, 1, 'h'], ['P', 5, 3, 's'], ['P', 7, 2, 's'], ['P', 9, 3, 's'], ['P', 11, 4, 's'], ['P', 13, 3, 's'], ['P', 15, 2, 's'], ['P', 17, 3, 's'], ['P', 19, 4, 's'], ['P', 21, 3, 's'], ['P', 23, 3, 's'], ['C', 26.5, 3, 2.6, 'm'], ['P', 26, 2, 'M'], ['P', 29, 3, 'M']] },
    punal:    { w: 11, h: 5, p: [2, 2], ops: [['R', 0, 2, 3, 1, 'h'], ['P', 0, 2, 'm'], ['R', 3, 1, 1, 3, 'y'], ['R', 4, 1, 4, 2, 'M'], ['R', 4, 3, 3, 1, 'n'], ['R', 8, 2, 2, 1, 'M']] },
    mazo:     { w: 20, h: 13, p: [3, 6], ops: [['R', 0, 6, 13, 1, 'h'], ['R', 12, 0, 7, 13, 'm'], ['R', 12, 0, 7, 1, 'M'], ['R', 12, 1, 1, 11, 'M'], ['R', 18, 1, 1, 12, 'n'], ['R', 12, 12, 7, 1, 'n'], ['R', 14, 4, 3, 5, 'n']] },
    repetidora: { w: 20, h: 15, p: [4, 7], ops: [['R', 0, 7, 14, 2, 'h'], ['R', 6, 4, 5, 3, 'n'], ['L', 13, 0, 16, 5, 'm'], ['R', 16, 5, 1, 5, 'm'], ['L', 16, 9, 13, 14, 'm'], ['L', 13, 0, 7, 7, 's'], ['L', 7, 8, 13, 14, 's'], ['R', 7, 6, 11, 1, 'M'], ['P', 18, 6, 'M']] },
    buscador: { w: 11, h: 11, p: [2, 5], ops: [['C', 5.5, 5.5, 4.6, 'n'], ['C', 5.5, 5.5, 3.6, 'm'], ['C', 5.5, 5.5, 1.8, 'M'], ['P', 5, 5, 'k']] },
    chakram:  { w: 11, h: 11, p: [2, 5], ops: [['O', 5, 5, 4.4, 'm'], ['O', 5, 5, 3.4, 'm'], ['O', 5, 5, 1.4, 'n'], ['P', 2, 2, 'M'], ['P', 3, 1, 'M']] },
    arpon:    { w: 28, h: 7, p: [8, 3], ops: [['R', 0, 3, 22, 1, 'h'], ['R', 20, 2, 5, 3, 'm'], ['R', 20, 2, 5, 1, 'M'], ['R', 25, 3, 3, 1, 'M'], ['P', 21, 0, 'm'], ['P', 20, 1, 'm'], ['P', 21, 6, 'm'], ['P', 20, 5, 'm']] },
    rayo:     { w: 17, h: 7, p: [2, 3], ops: [['R', 0, 3, 9, 1, 'h'], ['P', 9, 3, 'y'], ['L', 10, 3, 12, 1, 'M'], ['L', 12, 1, 13, 4, 'M'], ['L', 13, 4, 16, 2, 'M'], ['P', 11, 5, 'm']] },
    canon:    { w: 20, h: 11, p: [5, 5], ops: [['R', 0, 5, 6, 3, 'h'], ['R', 1, 7, 3, 4, 'h'], ['R', 6, 2, 10, 7, 'm'], ['R', 6, 2, 10, 1, 'M'], ['R', 6, 8, 10, 1, 'n'], ['R', 16, 1, 3, 9, 'n'], ['R', 18, 2, 1, 7, 'k'], ['P', 8, 1, 'y']] },
    honda:    { w: 14, h: 9, p: [1, 4], ops: [['L', 0, 4, 9, 1, 's'], ['L', 0, 4, 9, 7, 's'], ['C', 10.5, 4, 2.4, 'h'], ['P', 10, 4, 'm'], ['P', 11, 4, 'M'], ['P', 10, 3, 'm']] }
  };
  const heldCache = {}, rotCache = {};
  // Dibujo base del arma + sus pixeles, para poder rotarla sin que se difumine.
  function heldSrc(base, mat) {
    const k = base + '|' + mat;
    if (!heldCache[k]) {
      const d = HELD[base], c = mk(d.w + 2, d.h + 2), x = c.getContext('2d');
      drawOps(x, d.ops, matPal(mat), 1);
      outline(c, OUT);
      heldCache[k] = { w: c.width, h: c.height, px: d.p[0] + 1.5, py: d.p[1] + 1.5, data: x.getImageData(0, 0, c.width, c.height).data };
    }
    return heldCache[k];
  }
  // Escudo pequeño para dibujarlo en la mano izquierda del personaje.
  const shieldCache = {};
  G.shieldSprite = function (base, mat) {
    const k = base + '|' + mat;
    if (!shieldCache[k]) {
      const c = mk(9, 11), x = c.getContext('2d'), m = G.MATS[mat].c, tall = base === 'paves', round = base === 'rodela';
      if (round) { disc(x, 4.5, 5.5, 3.6, m[0]); disc(x, 4.5, 5.5, 1.3, m[1]); }
      else { px(x, m[0], [[1, tall ? 1 : 2, 7, tall ? 8 : 5], [2, tall ? 9 : 7, 5, 1], [3, tall ? 9 : 8, 3, 1]]); px(x, m[1], [[1, tall ? 1 : 2, 7, 1], [1, tall ? 1 : 2, 1, 5]]); px(x, m[2], [[4, 3, 1, 5], [7, 3, 1, 4]]); }
      shieldCache[k] = outline(c, OUT);
    }
    return shieldCache[k];
  };
  const ROT_STEPS = 48;
  // Devuelve el arma ya rotada hacia el ángulo dado (en 48 pasos), con pixeles enteros.
  // mirror = espejo vertical, para que el filo quede hacia arriba al apuntar a la izquierda.
  G.heldRot = function (base, mat, ang, mirror) {
    const idx = ((Math.round(ang / (Math.PI * 2) * ROT_STEPS) % ROT_STEPS) + ROT_STEPS) % ROT_STEPS;
    const k = base + '|' + mat + '|' + idx + (mirror ? 'm' : '');
    if (rotCache[k]) return rotCache[k];
    const s = heldSrc(base, mat), a = idx / ROT_STEPS * Math.PI * 2, cs = Math.cos(a), sn = Math.sin(a);
    const R = Math.ceil(Math.max(Math.hypot(s.px, s.py), Math.hypot(s.w - s.px, s.py), Math.hypot(s.px, s.h - s.py), Math.hypot(s.w - s.px, s.h - s.py))) + 1;
    const D = R * 2, c = mk(D, D), x = c.getContext('2d'), im = x.createImageData(D, D), o = im.data;
    for (let j = 0; j < D; j++) for (let i = 0; i < D; i++) {
      const dx = i + 0.5 - R, dy = j + 0.5 - R;
      const sx = Math.floor(s.px + dx * cs + dy * sn);
      let sy = s.py + (-dx * sn + dy * cs);
      if (mirror) sy = 2 * s.py - sy;
      sy = Math.floor(sy);
      if (sx < 0 || sy < 0 || sx >= s.w || sy >= s.h) continue;
      const si = (sy * s.w + sx) * 4, di = (j * D + i) * 4;
      if (!s.data[si + 3]) continue;
      o[di] = s.data[si]; o[di + 1] = s.data[si + 1]; o[di + 2] = s.data[si + 2]; o[di + 3] = 255;
    }
    x.putImageData(im, 0, 0);
    return (rotCache[k] = { img: c, r: R });
  };

  // ============================================================
  // TERRENO
  // ============================================================
  // Colores base de cada tipo de suelo (mismo orden que G.GT).
  const GBASE = ['#4a9a4a', '#4a9a4a', '#3a78c8', '#b09060', '#2f6b3a', '#5a5a3a', '#3a4a3a', '#4a4450', '#e0521a', '#9a7a50', '#3a3640', '#8a8a94'];
  const SHADES = [-0.035, 0, 0.03];

  function ground(base, specks, seed, extra) {
    const c = mk(16, 16), x = c.getContext('2d'), r = G.rngFrom(seed);
    x.fillStyle = base; x.fillRect(0, 0, 16, 16);
    for (const s of specks) {
      x.fillStyle = s[0];
      for (let i = 0; i < s[1]; i++) x.fillRect((r() * 16) | 0, (r() * 15) | 0, s[3] || 1, s[2] || 1);
    }
    if (extra) extra(x, r);
    return c;
  }
  // 12 variantes por suelo: 3 tonos x 4 dibujos, para que no se vea repetido.
  function groundSet(base, specks, seed, extra) {
    const a = [];
    for (let sh = 0; sh < 3; sh++) for (let v = 0; v < 4; v++) {
      const f = SHADES[sh], t = function (col) { return f ? tint(col, f) : col; };
      a.push(ground(t(base), specks.map(function (s) { return [t(s[0]), s[1], s[2], s[3]]; }), seed + v, extra));
    }
    return a;
  }
  function frames(n, fn) { const a = []; for (let i = 0; i < n; i++) a.push(fn(i)); return a; }

  // Borde irregular de un suelo que "se mete" sobre el vecino.
  function edgeStrip(col, dir, seed) {
    const c = mk(16, 16), x = c.getContext('2d'), r = G.rngFrom(seed), lite = tint(col, 0.12);
    let d = 2;
    for (let i = 0; i < 16; i++) {
      d = G.clamp(d + ((r() * 3) | 0) - 1, 1, 3);
      x.fillStyle = r() < 0.3 ? lite : col;
      if (dir === 0) x.fillRect(i, 0, 1, d); else if (dir === 1) x.fillRect(i, 16 - d, 1, d);
      else if (dir === 2) x.fillRect(0, i, d, 1); else x.fillRect(16 - d, i, d, 1);
      x.fillStyle = 'rgba(10,6,24,0.32)';
      if (dir === 0) x.fillRect(i, d, 1, 1); else if (dir === 1) x.fillRect(i, 15 - d, 1, 1);
      else if (dir === 2) x.fillRect(d, i, 1, 1); else x.fillRect(15 - d, i, 1, 1);
    }
    return c;
  }

  function blob(x, cx, cy, r, col, rng, n) {
    for (let i = 0; i < n; i++) {
      const a = rng() * 6.283, d = rng() * r * 0.45;
      disc(x, cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.8, r * (0.55 + rng() * 0.25), col);
    }
  }
  function treeSprite(seed, col) {
    const c = mk(28, 36), x = c.getContext('2d'), r = G.rngFrom(seed);
    px(x, col.t, [[12, 22, 4, 13], [11, 33, 1, 2], [16, 33, 1, 2]]);
    px(x, tint(col.t, 0.25), [[12, 22, 1, 12]]); px(x, tint(col.t, -0.3), [[15, 23, 1, 12]]);
    blob(x, 14, 13.5, 11, tint(col.l, -0.45), r, 7);
    blob(x, 13, 12, 9.5, col.l, r, 6);
    blob(x, 11.5, 9.5, 6, tint(col.l, 0.3), r, 5);
    for (let i = 0; i < 16; i++) { // hojas sueltas
      const a = r() * 6.283, d = r() * 7;
      x.fillStyle = i % 3 ? tint(col.l, 0.45) : tint(col.l, -0.3);
      x.fillRect(Math.round(12 + Math.cos(a) * d), Math.round(11 + Math.sin(a) * d * 0.8), 1, 1);
    }
    if (col.fruit) for (let i = 0; i < 4; i++) { x.fillStyle = col.fruit; x.fillRect(8 + ((r() * 12) | 0), 8 + ((r() * 9) | 0), 2, 2); }
    return outline(c, OUT);
  }
  function pineSprite(seed, col) {
    const c = mk(22, 38), x = c.getContext('2d'), r = G.rngFrom(seed);
    px(x, '#4a3020', [[10, 31, 3, 7]]); px(x, '#6a4830', [[10, 31, 1, 7]]);
    for (let t = 3; t >= 0; t--) {
      const top = 1 + t * 7, h = 11, maxHalf = 3.5 + t * 2.1;
      for (let j = 0; j < h; j++) {
        const half = Math.max(1, Math.round((j + 1) / h * maxHalf + (j % 3 === 2 ? 0.8 : 0)));
        x.fillStyle = tint(col, -0.35); x.fillRect(11 - half, top + j, half * 2, 1);
        x.fillStyle = col; x.fillRect(11 - half, top + j, half + 1, 1);
        if (j % 2 === 0) { x.fillStyle = tint(col, 0.3); x.fillRect(11 - half + ((r() * 2) | 0), top + j, 2, 1); }
      }
      x.fillStyle = tint(col, -0.55); x.fillRect(11 - Math.round(maxHalf) + 1, top + h, Math.round(maxHalf) * 2 - 2, 1);
    }
    return outline(c, OUT);
  }
  function deadTree(seed, col) {
    const c = mk(22, 30), x = c.getContext('2d'), r = G.rngFrom(seed), w = col || '#4a3a34';
    px(x, w, [[10, 9, 3, 21], [9, 27, 1, 3], [13, 28, 1, 2]]);
    const br = [[10, 16, 4 + r() * 2, 8], [12, 13, 17 - r() * 2, 5], [12, 20, 17, 15], [5, 8, 3, 3], [17, 5, 19, 1], [11, 9, 9 + r() * 4, 1]];
    for (const b of br) { line(x, b[0], b[1], b[2], b[3], w); line(x, b[0], b[1] + 1, b[2], b[3] + 1, w); }
    px(x, tint(w, 0.3), [[10, 10, 1, 18]]); px(x, tint(w, -0.35), [[12, 12, 1, 17]]);
    return outline(c, OUT);
  }
  function rockSprite(seed, col) {
    const c = mk(18, 15), x = c.getContext('2d'), r = G.rngFrom(seed);
    blob(x, 9, 8.5, 6.5, tint(col, -0.35), r, 4);
    blob(x, 8.5, 7.5, 5.5, col, r, 4);
    blob(x, 7, 6, 3, tint(col, 0.3), r, 3);
    x.clearRect(0, 13, 18, 2);
    px(x, tint(col, -0.5), [[6 + ((r() * 4) | 0), 9, 3, 1], [10, 6 + ((r() * 3) | 0), 1, 3]]);
    return outline(c, OUT);
  }
  // cols = [cara clara, cara oscura, brillo, brasa]
  function obsidian(seed, cols) {
    const c = mk(20, 28), x = c.getContext('2d'), r = G.rngFrom(seed), K = cols || ['#3a2a4a', '#1a1024', '#8a6ac0', '#ff6a2a'];
    const crystal = function (cx, base, h, half) {
      for (let j = 0; j < h; j++) {
        const w = Math.max(1, Math.round(Math.min(j * 0.8 + 1, half)));
        px(x, K[1], [[cx - w, base - h + j, w * 2, 1]]);
        px(x, K[0], [[cx - w, base - h + j, w, 1]]);
        if (j % 4 === 1) px(x, K[2], [[cx - w, base - h + j, 1, 2]]);
      }
    };
    crystal(5, 26, 13 + ((r() * 4) | 0), 3); crystal(15, 27, 11 + ((r() * 4) | 0), 3); crystal(10, 27, 23 + ((r() * 3) | 0), 4);
    px(x, K[3], [[10, 14, 1, 2], [9, 20], [14, 22], [5, 21]]); px(x, tint(K[3], 0.5), [[10, 15]]);
    return outline(c, OUT);
  }
  function palisade(seed) {
    const c = mk(16, 26), x = c.getContext('2d'), r = G.rngFrom(seed), w = '#7a5230';
    for (let k = 0; k < 4; k++) {
      const x0 = k * 4, top = 3 + ((r() * 3) | 0);
      px(x, w, [[x0, top, 4, 26 - top], [x0 + 1, top - 2, 2, 2]]);
      px(x, tint(w, 0.3), [[x0, top, 1, 26 - top], [x0 + 1, top - 2, 1, 2]]);
      px(x, tint(w, -0.35), [[x0 + 3, top + 1, 1, 25 - top]]);
      px(x, tint(w, -0.5), [[x0 + 1 + ((r() * 2) | 0), 9 + ((r() * 10) | 0), 1, 2]]);
    }
    px(x, '#3a2a1a', [[0, 13, 16, 1]]); px(x, '#c8a878', [[0, 12, 16, 1]]);
    return outline(c, OUT);
  }

  // ---------- el campamento por niveles: murallas, torres y edificios ----------
  // Un tramo de muralla (una casilla). lvl: 0 palos, 1 madera reforzada, 2 piedra, 3 piedra con almenas, 4 obsidiana.
  function wallSprite(lvl, seed) {
    if (lvl === 0) return palisade(seed);
    const r = G.rngFrom(seed);
    if (lvl === 1) { // tablones parejos con dos cinchos de hierro
      const c = mk(16, 28), x = c.getContext('2d'), w = '#6a4426';
      for (let k = 0; k < 4; k++) {
        const x0 = k * 4;
        px(x, w, [[x0, 4, 4, 24], [x0 + 1, 2, 2, 2]]); px(x, tint(w, 0.3), [[x0, 4, 1, 24], [x0 + 1, 2, 1, 2]]); px(x, tint(w, -0.35), [[x0 + 3, 5, 1, 23]]);
        px(x, tint(w, -0.5), [[x0 + 1 + ((r() * 2) | 0), 12 + ((r() * 10) | 0), 1, 2]]);
      }
      for (const y of [8, 19]) { px(x, '#5a5a66', [[0, y, 16, 2]]); px(x, '#8a8a98', [[0, y, 16, 1]]); px(x, '#c8c8d0', [[2, y, 1, 1], [10, y, 1, 1]]); }
      return outline(c, OUT);
    }
    const obs = lvl === 4, tall = lvl >= 3, h = tall ? 32 : 26, c = mk(16, h), x = c.getContext('2d');
    const st = obs ? '#3a2a4a' : '#8a8a96', L = tint(st, obs ? 0.3 : 0.28), D = tint(st, -0.3), top = tall ? 7 : 3;
    px(x, st, [[0, top, 16, h - top]]);
    for (let j = top; j < h; j += 5) { // hiladas de bloques, alternadas
      px(x, D, [[0, j + 4, 16, 1]]);
      for (let i = (((j - top) / 5) & 1) * 4 + 1; i < 16; i += 8) px(x, D, [[i, j, 1, 4]]);
    }
    px(x, L, [[0, top, 16, 2]]); px(x, tint(st, 0.12), [[0, top + 2, 16, 1]]); px(x, tint(st, -0.2), [[0, h - 5, 16, 4]]); px(x, tint(st, -0.45), [[0, h - 1, 16, 1]]); // remate claro arriba, sombra en la base
    for (let k = 0; k < 2; k++) px(x, tint(st, 0.15), [[1 + ((r() * 12) | 0), top + 2 + ((r() * (h - top - 6)) | 0), 2, 1]]);
    if (tall) { // almenas
      px(x, st, [[0, 1, 5, 7], [8, 1, 5, 7]]); px(x, L, [[0, 1, 5, 1], [8, 1, 5, 1], [0, 1, 1, 6], [8, 1, 1, 6]]); px(x, D, [[4, 2, 1, 6], [12, 2, 1, 6]]);
      px(x, '#14101c', [[7, 14, 2, 6]]);
    }
    if (obs) { px(x, '#ff6a2a', [[3, 11, 1, 3], [4, 14, 1, 3], [11, 18, 1, 4], [12, 22, 1, 2], [5, 24, 2, 1]]); px(x, '#8a6ac0', [[0, 1, 5, 1], [8, 1, 5, 1]]); px(x, '#fff0a0', [[4, 14, 1, 1]]); }
    return outline(c, OUT);
  }
  // Una torre de la muralla. lvl: 1 atalaya de madera, 2 piedra, 3 torreón con tejado y luz, 4 obsidiana con brasero.
  function towerSprite(lvl, f) {
    if (lvl === 1) {
      const c = mk(24, 46), x = c.getContext('2d'), w = '#7a5230', L = tint(w, 0.3), D = tint(w, -0.35);
      px(x, w, [[3, 20, 3, 25], [18, 20, 3, 25]]); px(x, L, [[3, 20, 1, 25], [18, 20, 1, 25]]); px(x, D, [[5, 21, 1, 24], [20, 21, 1, 24]]);
      line(x, 5, 24, 18, 40, D); line(x, 18, 24, 5, 40, D);
      px(x, '#5a3a20', [[10, 22, 1, 23], [13, 22, 1, 23]]); for (let j = 25; j < 44; j += 4) px(x, '#8a5a34', [[10, j, 4, 1]]); // escalera
      px(x, w, [[1, 16, 22, 5]]); px(x, L, [[1, 16, 22, 1]]); px(x, D, [[1, 20, 22, 1]]);
      px(x, w, [[2, 9, 2, 7], [20, 9, 2, 7], [2, 12, 20, 1]]);
      for (let j = 0; j < 7; j++) { const half = 3 + Math.round(j * 1.5); px(x, j === 0 ? tint('#a8502e', 0.3) : j === 6 ? tint('#a8502e', -0.4) : '#a8502e', [[12 - half, 2 + j, half * 2, 1]]); }
      return outline(c, OUT);
    }
    const obs = lvl === 4, h = lvl === 2 ? 46 : 54, c = mk(26, h), x = c.getContext('2d');
    const st = obs ? '#3a2a4a' : '#9a9aa6', L = tint(st, 0.28), D = tint(st, -0.32), roof = lvl === 3 ? 12 : 0, top = roof + 7;
    px(x, st, [[5, top, 16, h - top]]); px(x, L, [[5, top, 2, h - top]]); px(x, D, [[19, top, 2, h - top]]);
    for (let j = top + 4; j < h; j += 5) { px(x, D, [[5, j, 16, 1]]); for (let i = 8 + ((j / 5) & 1) * 4; i < 20; i += 8) px(x, D, [[i, j - 4, 1, 4]]); }
    px(x, tint(st, -0.5), [[5, h - 1, 16, 1]]);
    px(x, st, [[3, top - 2, 20, 5]]); px(x, L, [[3, top - 2, 20, 1]]); px(x, D, [[3, top + 2, 20, 1]]);      // cornisa
    px(x, st, [[3, top - 6, 4, 5], [11, top - 6, 4, 5], [19, top - 6, 4, 5]]); px(x, L, [[3, top - 6, 4, 1], [11, top - 6, 4, 1], [19, top - 6, 4, 1]]); // almenas
    px(x, '#14101c', [[11, top + 9, 4, 8]]); px(x, lvl >= 3 ? '#ffd84a' : '#3a3444', [[12, top + 10, 2, 6]]);   // ventana
    px(x, '#3a2414', [[10, h - 9, 6, 9]]); px(x, '#6a4426', [[11, h - 8, 4, 8]]);                                  // puerta
    if (lvl === 3) { // tejado en punta y banderín
      for (let j = 0; j < 12; j++) { const half = 1 + j; px(x, j === 11 ? '#2a4070' : '#3a5a9a', [[13 - half, 1 + j, half * 2, 1]]); px(x, '#5a7ac0', [[13 - half, 1 + j, 2, 1]]); }
      px(x, '#5a3a20', [[13, 0, 1, 2]]);
    }
    if (obs) { // grietas de brasa y brasero encendido
      px(x, '#ff6a2a', [[8, top + 6, 1, 4], [9, top + 10, 1, 4], [17, top + 18, 1, 5], [16, top + 23, 1, 3]]);
      px(x, '#8a6ac0', [[3, top - 6, 4, 1], [11, top - 6, 4, 1], [19, top - 6, 4, 1]]);
      px(x, '#5a5a66', [[9, top - 5, 8, 2]]); px(x, '#ff7a1a', [[10, top - 8 - f, 6, 3 + f]]); px(x, '#ffd84a', [[11, top - 7, 4, 2]]); px(x, '#fff0a0', [[12, top - 9 - f, 2, 2]]);
    }
    return outline(c, OUT);
  }
  // Los cinco materiales del campamento, los mismos de la muralla: madera, madera reforzada, piedra, piedra con tejado azul y obsidiana.
  const BPAL = [
    { wall: '#b08a5a', roof: '#a8502e' },
    { wall: '#8a5a34', roof: '#6a4426', bands: true },
    { wall: '#9a9aa6', roof: '#a8502e', stone: true },
    { wall: '#a8a8b4', roof: '#3a5a9a', stone: true, flag: '#f2c230' },
    { wall: '#3a2a4a', roof: '#241a34', stone: true, obs: true, flag: '#ff6a2a' }
  ];
  // Un edificio de planta baja (bw x bh) y, si se pide, un piso de arriba más ancho (uw x uh), con su tejado. Devuelve el lienzo sin
  // contorno, con c.geo = dónde quedaron las cosas, para que cada edificio le agregue lo suyo.
  function bigBuild(o) {
    const P = o.pal, top = 8, rw = (o.uh ? o.uw : o.bw) + 6, W = Math.max(o.bw, o.uw || 0, rw) + 2, H = top + o.roofH + (o.uh || 0) + o.bh, c = mk(W, H), x = c.getContext('2d');
    const cx = W >> 1, wc = P.wall, obs = P.obs, glow = obs ? '#ff9a3a' : '#ffd84a';
    const wall = function (x0, y0, w, h, col) {
      px(x, col, [[x0, y0, w, h]]);
      if (P.stone) for (let j = y0; j < y0 + h; j += 4) { px(x, tint(col, -0.25), [[x0, Math.min(j + 3, y0 + h - 1), w, 1]]); for (let i = x0 + 2 + (((j - y0) >> 2) & 1) * 3; i < x0 + w - 1; i += 6) px(x, tint(col, -0.25), [[i, j, 1, Math.min(3, y0 + h - j)]]); }
      else {
        for (let i = x0 + 4; i < x0 + w - 1; i += 5) px(x, tint(col, -0.22), [[i, y0, 1, h]]);
        if (P.bands) { px(x, '#5a5a66', [[x0, y0 + 2, w, 2], [x0, y0 + h - 5, w, 2]]); px(x, '#8a8a98', [[x0, y0 + 2, w, 1], [x0, y0 + h - 5, w, 1]]); }
      }
      px(x, tint(col, 0.25), [[x0, y0, 1, h]]); px(x, tint(col, -0.35), [[x0 + w - 1, y0, 1, h]]);
      if (obs) { const r = G.rngFrom(x0 * 7 + y0 + w); for (let k = 0; k < Math.round(w * h / 110); k++) { const ex = x0 + 2 + ((r() * (w - 5)) | 0), ey = y0 + 1 + ((r() * Math.max(1, h - 6)) | 0); px(x, '#ff6a2a', [[ex, ey, 1, 2], [ex + 1, ey + 2, 1, 2]]); } }
    };
    const win = function (wx, wy) { px(x, '#3a2414', [[wx - 1, wy - 1, 7, 7]]); px(x, glow, [[wx, wy, 5, 5]]); px(x, '#fff0a0', [[wx, wy, 2, 2]]); px(x, '#3a2414', [[wx + 2, wy, 1, 5], [wx, wy + 2, 5, 1]]); };
    const by = H - o.bh, bx = cx - (o.bw >> 1), rbase = by - (o.uh || 0), rx = cx - (rw >> 1);
    for (let k = 0; k < (o.chim || 0); k++) { // chimeneas, detrás del tejado
      const hx = k ? rx + 5 : rx + rw - 12, st = obs ? '#4a3a5a' : '#6a6470';
      px(x, st, [[hx, 1, 6, rbase]]); px(x, tint(st, 0.28), [[hx, 1, 1, rbase], [hx - 1, 0, 8, 2]]); px(x, tint(st, -0.35), [[hx + 5, 2, 1, rbase]]);
    }
    wall(bx, by, o.bw, o.bh, wc);
    if (o.uh) {
      const ux = cx - (o.uw >> 1), uy = by - o.uh, n = o.uw > 46 ? 3 : 2;
      wall(ux, uy, o.uw, o.uh, tint(wc, 0.1)); px(x, tint(wc, -0.5), [[ux, by - 1, o.uw, 1]]);
      if (o.uh >= 11) for (let k = 0; k < n; k++) win(ux + Math.round(o.uw * (k + 1) / (n + 1)) - 2, uy + ((o.uh - 6) >> 1));
    }
    if (!o.noDoor) { const dw = o.door || 8, dh = Math.min(12, o.bh - 4); px(x, '#3a2414', [[cx - (dw >> 1) - 1, H - dh - 1, dw + 2, dh + 1]]); px(x, obs ? '#5a3a6a' : '#6a4426', [[cx - (dw >> 1), H - dh, dw, dh]]); px(x, obs ? '#7a5a8a' : '#8a5a34', [[cx - (dw >> 1), H - dh, 1, dh]]); px(x, '#f2c230', [[cx + (dw >> 1) - 2, H - 6, 1, 2]]); }
    if (o.win !== false && o.bh >= 18) { win(bx + 3, by + 5); win(bx + o.bw - 8, by + 5); }
    for (let j = 0; j < o.roofH; j++) { // tejado
      const inset = Math.round((o.roofH - 1 - j) * 0.6), y = rbase - o.roofH + j + 1;
      let col = P.roof;
      if (j === 0) col = tint(col, 0.3); else if (j === o.roofH - 1) col = obs ? '#8a6ac0' : tint(col, -0.4); else if (j % 3 === 2) col = tint(col, -0.2);
      px(x, col, [[rx + inset, y, rw - inset * 2, 1]]);
      px(x, tint(P.roof, 0.3), [[rx + inset, y, 2, 1]]); px(x, tint(P.roof, -0.35), [[rx + rw - inset - 2, y, 2, 1]]);
      if (j % 3 === 1) for (let i = rx + inset + 3 + (j & 2); i < rx + rw - inset - 3; i += 5) px(x, tint(P.roof, -0.2), [[i, y, 1, 1]]);
    }
    if (P.flag) { const fy = rbase - o.roofH - 6; px(x, '#5a3a20', [[cx, fy, 1, 8]]); px(x, P.flag, [[cx + 1, fy + 1, 7, 5]]); px(x, tint(P.flag, -0.3), [[cx + 1, fy + 5, 7, 1]]); px(x, '#fff0a0', [[cx + 3, fy + 2, 2, 2]]); }
    c.geo = { cx: cx, bx: bx, by: by, H: H, W: W, bw: o.bw };
    return c;
  }
  // El mercado en sus cinco escalones: puesto, puesto surtido, tienda, emporio de dos pisos y gran mercado de obsidiana.
  function shopTier(t) {
    if (t === 0) return stall();
    const o = [null, { bw: 40, bh: 15, roofH: 9, noDoor: true, win: false }, { bw: 40, bh: 22, roofH: 13, door: 10 }, { bw: 40, bh: 22, uw: 46, uh: 12, roofH: 13, door: 10 }, { bw: 44, bh: 24, uw: 54, uh: 15, roofH: 15, door: 12 }][t];
    o.pal = BPAL[t];
    const c = bigBuild(o), x = c.getContext('2d'), g = c.geo, st = t === 4 ? ['#8a6ac0', '#f2c230'] : ['#d84a3a', '#f0e8d8'], aw = o.bw + 4, ax = g.cx - (aw >> 1), ay = g.by - 1;
    for (let j = 0; j < 6; j++) for (let i = 0; i < aw; i++) { // toldo a rayas
      if (j === 5 && ((i + 1) % 4) > 1) continue;
      let col = ((i >> 2) & 1) ? st[0] : st[1];
      if (j >= 4) col = tint(col, -0.25); else if (j === 0) col = tint(col, 0.3);
      x.fillStyle = col; x.fillRect(ax + i, ay + j, 1, 1);
    }
    const cw = t === 1 ? o.bw - 2 : 11, goods = function (x0) { px(x, '#9a6e42', [[x0, g.H - 6, cw, 5]]); px(x, '#c08a50', [[x0, g.H - 7, cw, 1]]); px(x, '#d84a3a', [[x0 + 2, g.H - 10, 2, 3]]); px(x, '#f2c230', [[x0 + 5, g.H - 9, 3, 2]]); if (cw > 12) { px(x, '#3fbf7f', [[x0 + cw - 12, g.H - 10, 2, 3]]); px(x, '#b070ff', [[x0 + cw - 8, g.H - 9, 3, 2]]); px(x, '#e8e8f0', [[x0 + (cw >> 1), g.H - 10, 2, 3]]); } };
    goods(g.bx + 1); if (t > 1) goods(g.bx + o.bw - 12);
    if (t === 4) px(x, '#ff9a3a', [[g.bx - 1, g.by + 8, 2, 3], [g.bx + o.bw - 1, g.by + 8, 2, 3]]); // farolillos de brasa
    return outline(c, OUT);
  }
  // La fragua en sus cinco escalones: horno de campaña, horno con cobertizo, herrería, gran herrería con dos chimeneas y forja de obsidiana.
  function forgeTier(frame, t) {
    if (t === 0) return forge(frame);
    const o = { bw: [0, 30, 34, 36, 40][t], bh: [0, 18, 20, 22, 24][t], roofH: 8 + t, noDoor: true, win: false, chim: t >= 3 ? 2 : 1, pal: BPAL[t] };
    if (t >= 3) { o.uw = o.bw + 8; o.uh = t === 4 ? 12 : 9; }
    const c = bigBuild(o), x = c.getContext('2d'), g = c.geo, mw = Math.round(o.bw * 0.48), mx = g.bx + 3, my = g.H - 14;
    px(x, '#3a3440', [[mx - 1, my - 1, mw + 2, 1]]); px(x, '#1a1018', [[mx, my, mw, 14]]);                                      // boca del horno
    px(x, '#b03010', [[mx + 1, my + 5, mw - 2, 9]]); px(x, '#ff7a1a', [[mx + 2, my + 7 + frame, mw - 4, 7 - frame]]); px(x, '#ffd84a', [[mx + 4, my + 9, mw - 8, 5]]); px(x, '#fff0a0', [[mx + (mw >> 1) - 1, my + 11 - frame, 2, 2]]);
    const ax = g.bx + o.bw - 11;
    px(x, '#3a3444', [[ax, g.H - 9, 8, 3], [ax + 2, g.H - 6, 4, 4], [ax, g.H - 2, 8, 2]]); px(x, '#6a6a78', [[ax, g.H - 9, 8, 1]]);  // yunque
    if (t === 4) px(x, '#f2c230', [[mx - 1, my - 2, mw + 2, 1]]);
    return outline(c, OUT);
  }
  // La taberna: la mesa de la tabernera, taberna de madera, posada de dos pisos y gran posada de obsidiana.
  function tavernTier(t, pl) { // t = tamaño (escalón de la taberna); pl = material (el del campamento)
    if (t === 0) {
      const c = mk(34, 20), x = c.getContext('2d');
      px(x, '#9a6e42', [[4, 8, 18, 3]]); px(x, '#c08a50', [[4, 8, 18, 1]]); px(x, '#6e4a2a', [[5, 11, 2, 8], [19, 11, 2, 8]]);
      px(x, '#e8e0c8', [[7, 5, 3, 3], [14, 5, 3, 3]]); px(x, '#f2c230', [[7, 4, 3, 1], [14, 4, 3, 1]]); px(x, '#8a8a96', [[10, 6, 1, 2], [17, 6, 1, 2]]);
      px(x, '#7a5230', [[25, 6, 7, 13]]); px(x, '#9a6e42', [[25, 6, 2, 13]]); px(x, '#5a5a66', [[25, 9, 7, 1], [25, 15, 7, 1]]); px(x, '#5a3a20', [[26, 5, 5, 1]]);
      return outline(c, OUT);
    }
    const o = [null, { bw: 36, bh: 20, roofH: 12, chim: 1 }, { bw: 42, bh: 22, uw: 48, uh: 13, roofH: 13, door: 10, chim: 1 }, { bw: 46, bh: 24, uw: 56, uh: 17, roofH: 16, door: 12, chim: 2 }][t];
    o.pal = BPAL[Math.max(1, pl)];
    const c = bigBuild(o), x = c.getContext('2d'), g = c.geo, sx = g.cx + (o.door || 8) / 2 + 3, sy = g.H - 19;
    px(x, '#5a3a20', [[sx - 1, sy, 9, 1]]); px(x, '#7a5230', [[sx, sy + 1, 7, 8]]); px(x, '#f2c230', [[sx + 1, sy + 3, 4, 4]]); px(x, '#f0e8d8', [[sx + 1, sy + 2, 4, 2]]); px(x, '#f2c230', [[sx + 5, sy + 4, 1, 2]]); // letrero con un tarro
    px(x, '#7a5230', [[g.bx - 1, g.H - 9, 6, 9]]); px(x, '#9a6e42', [[g.bx - 1, g.H - 9, 2, 9]]); px(x, '#5a5a66', [[g.bx - 1, g.H - 7, 6, 1], [g.bx - 1, g.H - 3, 6, 1]]);                       // barril junto a la puerta
    return outline(c, OUT);
  }
  // Lo que se va sumando alrededor al crecer: otro puesto y una carreta en el mercado, un armero junto a la fragua, una terraza en la taberna.
  function miniStall() {
    const c = mk(28, 24), x = c.getContext('2d');
    px(x, '#5a3a20', [[2, 6, 2, 17], [24, 6, 2, 17]]); px(x, '#7a5230', [[2, 6, 1, 17], [24, 6, 1, 17]]);
    for (let j = 0; j < 7; j++) for (let i = 0; i < 28; i++) { if (j === 6 && ((i + 2) % 4) > 1) continue; let col = ((i >> 2) & 1) ? '#3a6ab0' : '#f0e8d8'; if (j >= 5) col = tint(col, -0.25); else if (j === 0) col = tint(col, 0.3); x.fillStyle = col; x.fillRect(i, j + 1, 1, 1); }
    px(x, '#9a6e42', [[3, 15, 22, 7]]); px(x, '#c08a50', [[2, 13, 24, 2]]); px(x, '#6e4a2a', [[9, 16, 1, 6], [18, 16, 1, 6]]);
    px(x, '#e8a040', [[5, 10, 3, 3], [9, 11, 3, 2]]); px(x, '#c83a3a', [[14, 10, 3, 3]]); px(x, '#8ad07a', [[19, 11, 4, 2]]);
    return outline(c, OUT);
  }
  function cartSprite() {
    const c = mk(30, 22), x = c.getContext('2d');
    px(x, '#7a5230', [[4, 9, 20, 7]]); px(x, '#9a6e42', [[4, 9, 20, 1], [4, 9, 1, 7]]); px(x, '#5a3a20', [[23, 10, 1, 6], [4, 15, 20, 1], [24, 12, 5, 1]]);
    px(x, '#c8a070', [[6, 4, 6, 5]]); px(x, '#a8804a', [[6, 4, 6, 1], [8, 4, 1, 5]]); px(x, '#e0d0b0', [[14, 3, 5, 6]]); px(x, '#b8a888', [[14, 3, 5, 1]]); px(x, '#d84a3a', [[20, 6, 3, 3]]);
    disc(x, 9, 17.5, 3.6, '#3a2414'); disc(x, 9, 17.5, 2.2, '#8a5a34'); disc(x, 20, 17.5, 3.6, '#3a2414'); disc(x, 20, 17.5, 2.2, '#8a5a34');
    return outline(c, OUT);
  }
  function weaponRack() {
    const c = mk(22, 24), x = c.getContext('2d');
    px(x, '#6a4426', [[2, 4, 2, 19], [18, 4, 2, 19], [2, 7, 18, 2], [2, 17, 18, 2]]); px(x, '#8a5a34', [[2, 4, 1, 19], [2, 7, 18, 1]]);
    px(x, '#c8c8d0', [[6, 2, 2, 14]]); px(x, '#ffffff', [[6, 2, 1, 14]]); px(x, '#8a5a2c', [[5, 16, 4, 2], [6, 18, 2, 3]]);
    px(x, '#8a5a2c', [[11, 3, 1, 18]]); px(x, '#9aa3ad', [[9, 3, 5, 4]]); px(x, '#c8c8d0', [[9, 3, 5, 1]]);
    px(x, '#8a5a2c', [[15, 5, 1, 16]]); px(x, '#c8c8d0', [[14, 1, 3, 4]]);
    return outline(c, OUT);
  }
  function terraceSprite() {
    const c = mk(32, 20), x = c.getContext('2d');
    px(x, '#6e4a2a', [[14, 10, 3, 8]]); oval(x, 15.5, 9, 9, 3, '#7a5230'); oval(x, 15.5, 8, 9, 3, '#b08a5a');
    px(x, '#e8e0c8', [[11, 4, 3, 3], [17, 5, 3, 3]]); px(x, '#f2c230', [[11, 3, 3, 1], [17, 4, 3, 1]]);
    px(x, '#7a5230', [[2, 12, 5, 6], [25, 12, 5, 6]]); px(x, '#9a6e42', [[2, 12, 5, 1], [25, 12, 5, 1]]);
    return outline(c, OUT);
  }
  // ---------- el campamento cambia entero con su nivel ----------
  // t = 0 madera, 1 madera reforzada, 2 piedra, 3 piedra con tejado azul, 4 obsidiana (G.campPal).
  function bannerT(frame, col, t) { // estandartes: bandera sencilla, gallardete, estandarte colgado, estandarte largo con fleco, y de obsidiana
    if (t === 0) return banner(frame, col);
    const c = mk(20, 44), x = c.getContext('2d'), obs = t === 4, pole = obs ? '#3a2a4a' : t >= 2 ? '#6a6a78' : '#5a3a20', fin = obs ? '#ff6a2a' : '#f2c230';
    px(x, pole, [[2, 3, 2, 40]]); px(x, tint(pole, 0.35), [[2, 3, 1, 40]]); px(x, fin, [[1, 0, 4, 3]]); px(x, '#fff0a0', [[2, 0, 1, 1]]);
    if (t >= 2) { px(x, tint(pole, -0.3), [[0, 40, 6, 3]]); px(x, pole, [[0, 40, 6, 1]]); }
    if (t === 1) { // gallardete
      for (let j = 0; j < 13; j++) { const w = 13 - j, sh = (j > 6 && frame) ? 1 : 0; px(x, col, [[4, 4 + j + sh, w, 1]]); px(x, tint(col, 0.3), [[4, 4 + j + sh, 2, 1]]); if (w > 3) px(x, tint(col, -0.3), [[2 + w, 4 + j + sh, 2, 1]]); }
      px(x, '#f2c230', [[6, 8, 3, 3]]);
      return outline(c, OUT);
    }
    const len = t === 2 ? 17 : 24, bc = obs ? '#241a34' : col;
    px(x, pole, [[2, 4, 16, 2]]); px(x, tint(pole, 0.35), [[2, 4, 16, 1]]); px(x, fin, [[17, 3, 2, 4]]);
    for (let j = 0; j < len; j++) { const y = 6 + j, sh = (j > len * 0.5 && frame) ? 1 : 0; px(x, bc, [[5 + sh, y, 12, 1]]); px(x, tint(bc, 0.3), [[5 + sh, y, 2, 1]]); px(x, tint(bc, -0.3), [[15 + sh, y, 2, 1]]); }
    if (t >= 3) px(x, fin, [[5, 6 + len - 4, 12, 1]]);
    const b = 6 + len - 1, sh2 = frame ? 1 : 0;
    x.clearRect(9 + sh2, b, 4, 1); x.clearRect(10 + sh2, b - 1, 2, 1); x.clearRect(9 + sh2, b - 1, 4, 1); x.clearRect(10 + sh2, b - 2, 2, 1); // cola en dos puntas
    px(x, obs ? col : '#f2c230', [[10, 11, 2, 6], [8, 13, 6, 2]]); if (obs) px(x, '#fff0a0', [[10, 13, 2, 2]]);
    return outline(c, OUT);
  }
  function benchT(t) { // bancas: tronco, tablones, piedra, piedra con respaldo y cojín, y obsidiana
    if (t === 1) return tpl(BENCH, WOODP);
    const c = mk(18, t >= 3 ? 12 : 8), x = c.getContext('2d'), h = c.height;
    if (t === 0) { px(x, '#6a4426', [[1, 2, 16, 5]]); px(x, '#8a5a34', [[1, 2, 16, 1]]); px(x, '#4a3018', [[1, 6, 16, 1], [5, 3, 1, 2], [11, 4, 1, 2]]); px(x, '#c8a070', [[0, 2, 2, 5], [16, 2, 2, 5]]); px(x, '#8a5a34', [[0, 4, 1, 1], [17, 4, 1, 1]]); return outline(c, OUT); }
    const st = t === 4 ? '#3a2a4a' : '#9a9aa6', L = tint(st, 0.3), D = tint(st, -0.35);
    if (t >= 3) { px(x, st, [[1, 0, 16, 5]]); px(x, L, [[1, 0, 16, 1]]); px(x, D, [[1, 4, 16, 1]]); px(x, t === 4 ? '#ff6a2a' : '#f2c230', [[8, 1, 2, 2]]); }
    px(x, st, [[0, h - 7, 18, 3]]); px(x, L, [[0, h - 7, 18, 1]]); px(x, D, [[0, h - 5, 18, 1], [2, h - 4, 3, 4], [13, h - 4, 3, 4]]);
    if (t >= 3) { px(x, t === 4 ? '#8a6ac0' : '#3a6ab0', [[2, h - 8, 14, 2]]); px(x, t === 4 ? '#b090e0' : '#5a8ad0', [[2, h - 8, 14, 1]]); }
    return outline(c, OUT);
  }
  function fireT(frame, t) { // la fogata: hoguera chica, fogata con piedras, gran fogata, pebetero de piedra y pebetero de obsidiana
    const c = mk(32, 38), x = c.getContext('2d'), F = t === 4 ? ['#7a2ad0', '#ff5a2a', '#ffd84a', '#fff6c0'] : ['#e0421a', '#ff8a1a', '#ffd84a', '#fff6c0'];
    const fh = [11, 15, 19, 17, 21][t], fw = [4.5, 6, 7.5, 6.5, 7.5][t], h = [0, 2, 1][frame], lean = [0, 1, -1][frame];
    let fy = 30;
    if (t <= 2) {
      const n = [6, 10, 14][t], rx = [8, 11, 13.5][t], st = t === 2 ? '#8a8a96' : '#5f5f6c', sr = t === 2 ? 2.9 : 2.4;
      for (let k = 0; k < n; k++) { const a = k / n * 6.283, sx = 16 + Math.cos(a) * rx, sy = 31 + Math.sin(a) * rx * 0.4; disc(x, sx, sy, sr, tint(st, -0.3)); disc(x, sx - 0.5, sy - 0.6, sr - 0.8, st); }
      line(x, 9, 33, 22, 28, '#5a3a20'); line(x, 9, 32, 22, 27, '#7a5230'); line(x, 10, 28, 23, 33, '#5a3a20'); line(x, 10, 27, 23, 32, '#7a5230');
    } else {
      const st = t === 4 ? '#3a2a4a' : '#8a8a96', bw = t === 4 ? '#4a3a5a' : '#5a5a66';
      px(x, tint(st, -0.3), [[8, 33, 16, 4]]); px(x, st, [[8, 33, 16, 1], [12, 25, 8, 9]]); px(x, tint(st, 0.3), [[12, 25, 1, 9]]); px(x, tint(st, -0.35), [[19, 26, 1, 8]]);
      px(x, bw, [[5, 20, 22, 3], [7, 23, 18, 2]]); px(x, tint(bw, 0.4), [[5, 20, 22, 1]]);
      if (t === 4) px(x, '#ff6a2a', [[14, 28, 1, 3], [17, 27, 1, 2], [5, 22, 22, 1]]); else px(x, '#f2c230', [[5, 22, 22, 1]]);
      fy = 20;
    }
    for (let j = 0; j < fh + h; j++) { // llama
      const u = j / (fh + h), half = Math.max(1, Math.round(Math.sin(u * 2.6 + 0.4) * fw)), y = fy - j, cx = 16 + Math.round(lean * u * 2 + Math.sin(j * 0.9 + frame * 2) * 0.8);
      px(x, F[0], [[cx - half, y, half * 2, 1]]);
      if (half > 2) px(x, F[1], [[cx - half + 1, y, half * 2 - 2, 1]]);
      if (half > 3 && j < fh * 0.7) px(x, F[2], [[cx - half + 3, y, half * 2 - 5, 1]]);
      if (half > 4 && j < fh * 0.4) px(x, F[3], [[cx - 1, y, 2, 1]]);
    }
    return outline(c, OUT);
  }
  function torchT(frame, t) { // antorchas: palo, poste de hierro con canasta, farol de vidrio y farol de obsidiana
    if (t <= 1) return torch(frame);
    const c = mk(12, 34), x = c.getContext('2d'), obs = t === 4, st = obs ? '#3a2a4a' : '#5a5a66', L = tint(st, 0.4);
    px(x, st, [[5, 10, 2, 22]]); px(x, L, [[5, 10, 1, 22]]); px(x, tint(st, -0.3), [[3, 31, 6, 2]]); px(x, st, [[3, 30, 6, 1]]);
    if (t === 2) { px(x, st, [[2, 8, 8, 3]]); px(x, L, [[2, 8, 8, 1]]); px(x, '#ff7a1a', [[3, 3 - (frame & 1), 6, 5 + (frame & 1)]]); px(x, '#ffd84a', [[4, 5, 4, 3]]); px(x, '#fff6c0', [[5, 6 - (frame === 2 ? 1 : 0), 2, 2]]); }
    else {
      const g = obs ? '#ff6a2a' : '#ffd84a';
      px(x, st, [[2, 1, 8, 2], [2, 10, 8, 2], [2, 3, 1, 7], [9, 3, 1, 7], [5, 0, 2, 1]]); px(x, L, [[2, 1, 8, 1]]);
      px(x, tint(g, -0.35), [[3, 3, 6, 7]]); px(x, g, [[4, 4 + (frame & 1), 4, 5 - (frame & 1)]]); px(x, '#fff6c0', [[5, 5, 2, 3]]);
      if (obs) px(x, '#8a6ac0', [[5, 14, 2, 1], [5, 20, 2, 1]]);
    }
    return outline(c, OUT);
  }
  function planterT(t) {
    const c = mk(12, 11), x = c.getContext('2d'), b = ['#7a5230', '#6a4426', '#8a8a96', '#a8a8b4', '#3a2a4a'][t];
    px(x, b, [[1, 6, 10, 5]]); px(x, tint(b, 0.3), [[1, 6, 10, 1], [1, 6, 1, 5]]); px(x, tint(b, -0.4), [[10, 7, 1, 4], [1, 10, 10, 1]]);
    if (t === 1) px(x, '#8a8a98', [[1, 8, 10, 1]]); else if (t === 3) px(x, '#3a6ab0', [[1, 7, 10, 1]]); else if (t === 4) px(x, '#ff6a2a', [[3, 8, 1, 2], [8, 7, 1, 2]]);
    px(x, '#3a8040', [[2, 4, 8, 2], [3, 2, 1, 2], [6, 1, 1, 3], [9, 3, 1, 1]]);
    px(x, t === 4 ? '#ff8a3a' : '#f0a0c0', [[2, 1, 2, 2]]); px(x, '#f8e060', [[5, 0, 2, 2], [3, 1]]); px(x, t === 4 ? '#c070ff' : '#ffffff', [[8, 2, 2, 2]]); px(x, '#c0a0ff', [[7, 4]]);
    return outline(c, OUT);
  }
  function wellT(t) { // el pozo, con el material y el tejado de su nivel
    const P = BPAL[t], c = mk(24, 30), x = c.getContext('2d'), st = P.wall, post = P.obs ? '#4a3a5a' : P.stone ? '#6a6a78' : '#6a4426';
    px(x, post, [[4, 8, 2, 15], [18, 8, 2, 15]]); px(x, tint(post, 0.3), [[4, 8, 1, 15], [18, 8, 1, 15]]);
    for (let j = 0; j < 7; j++) { const inset = Math.round((6 - j) * 1.3); px(x, j === 0 ? tint(P.roof, 0.3) : j === 6 ? (P.obs ? '#8a6ac0' : tint(P.roof, -0.4)) : P.roof, [[1 + inset, 2 + j, 22 - inset * 2, 1]]); }
    px(x, '#5a3a20', [[6, 10, 12, 1]]); px(x, '#c8a878', [[12, 11, 1, 6]]); px(x, '#7a5230', [[10, 17, 4, 3]]); px(x, '#9a6e42', [[10, 17, 4, 1]]);
    oval(x, 12, 25, 10.5, 4.5, tint(st, -0.4)); oval(x, 12, 23.5, 10.5, 4.5, st); oval(x, 12, 23, 7.5, 2.7, tint(st, -0.5)); oval(x, 12, 23.4, 6.5, 2, P.obs ? '#ff6a2a' : '#2a5aa0');
    px(x, P.obs ? '#fff0a0' : '#8fc0f0', [[9, 23, 3, 1]]); px(x, tint(st, 0.3), [[3, 22, 4, 1]]);
    if (P.stone) for (let i = 3; i < 21; i += 5) px(x, tint(st, -0.3), [[i, 26, 1, 2]]);
    return outline(c, OUT);
  }
  function stableT(t) { // el establo
    const o = { bw: 34 + t * 2, bh: 20, roofH: 12 + (t > 2 ? 2 : 0), door: 14, win: false, pal: BPAL[t] };
    if (t >= 3) { o.uw = o.bw + 6; o.uh = 9; }
    const c = bigBuild(o), x = c.getContext('2d'), g = c.geo;
    px(x, '#d8b860', [[g.bx + 1, g.H - 6, 7, 6]]); px(x, '#f0d880', [[g.bx + 1, g.H - 6, 7, 1]]); px(x, '#a88a40', [[g.bx + 3, g.H - 5, 1, 5], [g.bx + 6, g.H - 5, 1, 5]]); // paca de heno
    px(x, '#c8c8d0', [[g.cx - 2, g.by + 2, 1, 3], [g.cx + 1, g.by + 2, 1, 3], [g.cx - 2, g.by + 2, 4, 1]]);                                              // herradura
    return outline(c, OUT);
  }
  function houseT(sz, t) { // tu casa: tres tamaños (cabaña, casa, casona) en el material del campamento
    const o = [{ bw: 34, bh: 20, roofH: 13, chim: 1 }, { bw: 38, bh: 22, roofH: 14, door: 10, chim: 1 }, { bw: 40, bh: 22, uw: 46, uh: 13, roofH: 14, door: 10, chim: 1 }][sz];
    return outline(bigBuild(Object.assign({ pal: BPAL[t] }, o)), OUT);
  }
  function hallT(t) { // el ayuntamiento: carpa y luego cuatro edificios, cada vez más grandes
    if (t === 0) return tent('#a83a3a', '#f2c230');
    const o = [null, { bw: 38, bh: 22, roofH: 14, door: 10 }, { bw: 44, bh: 24, roofH: 15, door: 12 }, { bw: 44, bh: 24, uw: 52, uh: 14, roofH: 16, door: 12 }, { bw: 46, bh: 26, uw: 58, uh: 18, roofH: 17, door: 12, chim: 2 }][t];
    o.pal = Object.assign({}, BPAL[t], { flag: t === 4 ? '#ff6a2a' : t === 3 ? '#f2c230' : '#c83a3a' });
    return outline(bigBuild(o), OUT);
  }
  function miniStallT(t, v) { // un puesto chico del mercado, en el material de su nivel
    const P = BPAL[t], c = mk(28, 24), x = c.getContext('2d'), post = P.obs ? '#3a2a4a' : P.stone ? '#6a6a78' : '#5a3a20', aw = P.obs ? ['#8a6ac0', '#f2c230'] : [v ? '#3f9a4f' : '#3a6ab0', '#f0e8d8'];
    px(x, post, [[2, 6, 2, 17], [24, 6, 2, 17]]); px(x, tint(post, 0.3), [[2, 6, 1, 17], [24, 6, 1, 17]]);
    for (let j = 0; j < 7; j++) for (let i = 0; i < 28; i++) { if (j === 6 && ((i + 2) % 4) > 1) continue; let col = ((i >> 2) & 1) ? aw[0] : aw[1]; if (j >= 5) col = tint(col, -0.25); else if (j === 0) col = tint(col, 0.3); x.fillStyle = col; x.fillRect(i, j + 1, 1, 1); }
    px(x, tint(P.wall, -0.1), [[3, 15, 22, 7]]); px(x, tint(P.wall, 0.25), [[2, 13, 24, 2]]); px(x, tint(P.wall, -0.4), [[9, 16, 1, 6], [18, 16, 1, 6], [3, 21, 22, 1]]);
    if (P.obs) px(x, '#ff6a2a', [[6, 17, 1, 2], [21, 18, 1, 2]]);
    if (v) { px(x, '#c8a070', [[5, 9, 4, 4]]); px(x, '#e8e0c8', [[11, 10, 3, 3]]); px(x, '#b070ff', [[16, 9, 2, 4]]); px(x, '#f2c230', [[20, 11, 4, 2]]); }
    else { px(x, '#e8a040', [[5, 10, 3, 3], [9, 11, 3, 2]]); px(x, '#c83a3a', [[14, 10, 3, 3]]); px(x, '#8ad07a', [[19, 11, 4, 2]]); }
    return outline(c, OUT);
  }
  function cratesSprite() { // cajas y costales apilados junto al mercado
    const c = mk(26, 22), x = c.getContext('2d');
    px(x, '#9a6e42', [[1, 10, 11, 11], [13, 12, 10, 9], [6, 1, 10, 9]]); px(x, '#c08a50', [[1, 10, 11, 1], [13, 12, 10, 1], [6, 1, 10, 1]]);
    px(x, '#6e4a2a', [[1, 15, 11, 1], [6, 10, 1, 11], [13, 16, 10, 1], [18, 12, 1, 9], [6, 5, 10, 1], [11, 1, 1, 9], [11, 20, 1, 1]]);
    oval(x, 21, 9, 4, 3.4, '#b8a888'); oval(x, 20.6, 8.6, 3.2, 2.6, '#e0d0b0'); px(x, '#8a7a5a', [[20, 5, 2, 2]]);
    return outline(c, OUT);
  }
  // Un tramo de muralla de tres casillas, para mostrarla en el ayuntamiento.
  function wallIcon(lvl) {
    const a = wallSprite(lvl, 51), c = mk(a.width * 3, a.height), x = c.getContext('2d');
    x.drawImage(a, 0, 0); x.drawImage(wallSprite(lvl, 52), a.width, 0); x.drawImage(wallSprite(lvl, 53), a.width * 2, 0);
    return c;
  }
  // --- piezas del campamento ---
  const WOODP = { b: '#9a6e42', d: '#5a3a20', n: '#6a6a78', m: '#6a6a78', k: '#2a2030', s: '#8a8a94', g: '#55555f', r: '#a84a32', h: '#7a5230' };
  const BARREL = ['..oooooo..', '.obbbbbbo.', 'obbbbbbbbo', 'onnnnnnnno', 'obbbbbbbbo', 'obbbbbbbbo', 'obbbbbbbbo', 'obbbbbbbbo', 'onnnnnnnno', 'obbbbbbbbo', '.obbbbbbo.', '..oooooo..'];
  const CRATE = ['oooooooooooo', 'obbbbbbbbbbo', 'obddbbbbddbo', 'obbddbbddbbo', 'obbbddddbbbo', 'obbbbddbbbbo', 'obbbddddbbbo', 'obbddbbddbbo', 'obddbbbbddbo', 'obbbbbbbbbbo', 'oooooooooooo'];
  const ANVIL = ['.ooooooooooo..', 'ommmmmmmmmmmoo', 'ommmmmmmmmmmmo', '.oooommmmoooo.', '....ommmmo....', '....ommmmo....', '...ommmmmmo...', '..ommmmmmmmo..', '..oooooooooo..'];
  const BENCH = ['.oooooooooooooooo.', 'obbbbbbbbbbbbbbbbo', 'obbdbbbbbdbbbbdbbo', 'obbbbbbbbbbbbbbbbo', '.oooooooooooooooo.', '..oo..........oo..', '..oo..........oo..'];
  const WELL = [
    '....oooooooooooo....', '...orrrrrrrrrrrro...', '..orrrrrrrrrrrrrro..', '.orrrrrrrrrrrrrrrro.', 'oooooooooooooooooooo',
    '..oho..........oho..', '..oho....oo....oho..', '..oho....oo....oho..', '..oho...okko...oho..', '..oho...okko...oho..', '..oho..........oho..',
    '.oooooooooooooooooo.', 'osssssssssssssssssso', 'osgsssgssssgsssgssso', 'osssssssssssssssssso', 'ossgssssgsssgsssssso', 'osssssssssssssssssso', '.oooooooooooooooooo.'
  ];
  const SIGN = [
    '.oooooooooooooo.', 'obbbbbbbbbbbbbbo', 'obwwwbbwwwwbwwbo', 'obwwwbbwwwwbwwbo', 'obwwwbbbbbbbwwbo', 'obbbbbwwwbbbbbbo', 'obbbbbwwwbbbbbbo', 'obbbbbbbbbbbbbbo', '.oooooooooooooo.',
    '..oho.......oho.', '..oho.......oho.', '..oho.......oho.', '..oho.......oho.', '..ooo.......ooo.'
  ];
  const DUMMY = [
    '....oooo....', '...oyyyyo...', '...oykyko...', '...oyyyyo...', '....oooo....', 'oooooooooooo', 'ohhyyyyyyhho', 'oooyyrryyooo', '..oyrwwryo..', '..oyrwwryo..', '..oyyrryyo..', '..oyyyyyyo..', '...oooooo...',
    '....ohho....', '....ohho....', '....ohho....', '....ohho....', '...oooooo...'
  ];

  function stall() {
    const c = mk(34, 30), x = c.getContext('2d');
    px(x, '#5a3a20', [[2, 8, 2, 21], [30, 8, 2, 21]]); px(x, '#7a5230', [[2, 8, 1, 21], [30, 8, 1, 21]]);
    for (let j = 0; j < 9; j++) for (let i = 0; i < 34; i++) { // toldo a rayas
      if (j === 8 && ((i + 2) % 4) > 1) continue;
      let col = ((i >> 2) & 1) ? '#d84a3a' : '#f0e8d8';
      if (j >= 6) col = tint(col, -0.25); else if (j === 0) col = tint(col, 0.3);
      x.fillStyle = col; x.fillRect(i, j + 1, 1, 1);
    }
    px(x, '#9a6e42', [[3, 19, 28, 9]]); px(x, '#c08a50', [[2, 17, 30, 2]]); px(x, '#e0b070', [[2, 17, 30, 1]]);
    px(x, '#6e4a2a', [[9, 20, 1, 8], [16, 20, 1, 8], [23, 20, 1, 8], [3, 27, 28, 1]]);
    px(x, '#d84a3a', [[6, 14, 2, 3], [9, 15, 2, 2]]); px(x, '#e8e8f0', [[6, 13, 2, 1]]);     // pociones
    px(x, '#f2c230', [[14, 15, 3, 2], [15, 14, 2, 1]]); px(x, '#fff0a0', [[14, 15, 1, 1]]);   // monedas
    px(x, '#3fbf7f', [[20, 14, 2, 3]]); px(x, '#b070ff', [[24, 15, 3, 2]]); px(x, '#9aa3ad', [[27, 12, 1, 5]]);
    return outline(c, OUT);
  }
  function forge(frame) {
    const c = mk(24, 30), x = c.getContext('2d'), s = '#6a6470';
    px(x, s, [[2, 11, 20, 18], [14, 1, 6, 11]]);
    px(x, tint(s, 0.28), [[2, 11, 20, 1], [2, 11, 1, 18], [14, 1, 1, 10], [14, 1, 6, 1]]);
    px(x, tint(s, -0.35), [[21, 12, 1, 17], [19, 2, 1, 9], [2, 28, 20, 1]]);
    px(x, tint(s, -0.45), [[5, 15, 4, 1], [12, 14, 5, 1], [16, 19, 4, 1], [3, 22, 3, 1], [15, 6, 3, 1], [17, 24, 3, 1]]);
    px(x, '#1a1018', [[6, 18, 12, 10]]);
    px(x, '#b03010', [[7, 21, 10, 7]]); px(x, '#ff7a1a', [[8, 22 + frame, 8, 6 - frame]]); px(x, '#ffd84a', [[10, 24, 4, 4]]); px(x, '#fff0a0', [[11, 26 - frame, 2, 2]]);
    px(x, '#3a3440', [[5, 17, 14, 1]]);
    return outline(c, OUT);
  }
  function torch(frame) {
    const c = mk(10, 26), x = c.getContext('2d');
    px(x, '#5a3a20', [[4, 10, 2, 16]]); px(x, '#7a5230', [[4, 10, 1, 16]]); px(x, '#3a3a44', [[3, 8, 4, 3]]); px(x, '#6a6a78', [[3, 8, 4, 1]]);
    const f = [[[4, 1], [3, 3], [5, 4]], [[5, 1], [4, 2], [3, 4]], [[4, 0], [5, 3], [3, 3]]][frame];
    disc(x, 5, 6, 2.4, '#ff7a1a'); px(x, '#ff7a1a', f.map(function (p) { return [p[0], p[1], 2, 3]; }));
    px(x, '#ffd84a', [[4, 5, 2, 3], [f[0][0], f[0][1] + 2]]); px(x, '#fff0a0', [[4, 6, 1, 2]]);
    return outline(c, OUT);
  }
  // cols = [borde, medio, centro, núcleo] de la llama; null = apagada
  function bonfire(frame, cols) {
    const c = mk(28, 28), x = c.getContext('2d'), F = cols === undefined ? ['#e0421a', '#ff8a1a', '#ffd84a', '#fff6c0'] : cols;
    for (let k = 0; k < 10; k++) { // anillo de piedras
      const a = k / 10 * 6.283, sx = 14 + Math.cos(a) * 11, sy = 21 + Math.sin(a) * 4.5;
      disc(x, sx, sy, 2.4, '#5f5f6c'); disc(x, sx - 0.5, sy - 0.6, 1.6, '#8a8a96');
    }
    line(x, 7, 23, 20, 18, '#5a3a20'); line(x, 7, 22, 20, 17, '#7a5230'); line(x, 8, 18, 21, 23, '#5a3a20'); line(x, 8, 17, 21, 22, '#7a5230');
    const h = [0, 2, 1][frame], lean = [0, 1, -1][frame];
    if (!F) return outline(c, OUT);
    for (let j = 0; j < 15 + h; j++) { // llama
      const t = j / (15 + h), half = Math.max(1, Math.round(Math.sin(t * 2.6 + 0.4) * 6)), y = 20 - j, cx = 14 + Math.round(lean * t * 2 + Math.sin(j * 0.9 + frame * 2) * 0.8);
      px(x, F[0], [[cx - half, y, half * 2, 1]]);
      if (half > 2) px(x, F[1], [[cx - half + 1, y, half * 2 - 2, 1]]);
      if (half > 3 && j < 11) px(x, F[2], [[cx - half + 3, y, half * 2 - 5, 1]]);
      if (half > 4 && j < 6) px(x, F[3], [[cx - 1, y, 2, 1]]);
    }
    return outline(c, OUT);
  }
  function banner(frame, col) {
    const c = mk(14, 34), x = c.getContext('2d');
    px(x, '#5a3a20', [[1, 2, 2, 32]]); px(x, '#7a5230', [[1, 2, 1, 32]]); px(x, '#f2c230', [[0, 0, 4, 2]]);
    for (let j = 0; j < 17; j++) {
      const sh = (j > 5 && frame) ? 1 : 0, w = j > 13 ? 9 - (j - 13) * 2 : 9;
      px(x, col, [[3 + sh, 3 + j, 9, 1]]);
      if (j > 13) x.clearRect(3 + sh + 4 - (j - 14), 3 + j, (j - 13) * 2 + 1, 1);
      px(x, tint(col, 0.3), [[3 + sh, 3 + j, 2, 1]]); px(x, tint(col, -0.3), [[10 + sh, 3 + j, 2, 1]]);
      if (w < 0) break;
    }
    px(x, '#f2c230', [[7, 8, 2, 4], [6, 9, 4, 2]]);
    return outline(c, OUT);
  }
  function tent(cA, trim) {
    const c = mk(34, 28), x = c.getContext('2d');
    for (let j = 0; j < 24; j++) {
      const half = 2 + Math.round(j * 14 / 24), y = j + 3;
      px(x, cA, [[17 - half, y, half, 1]]); px(x, tint(cA, -0.3), [[17, y, half, 1]]);
      px(x, tint(cA, 0.28), [[17 - half, y, 2, 1]]);
      if (j % 6 === 5) px(x, trim, [[17 - half, y, half * 2, 1]]);
    }
    for (let j = 9; j < 24; j++) { const half = Math.round((j - 9) * 5 / 15); px(x, '#1a1018', [[17 - half, j + 3, half * 2, 1]]); px(x, tint(cA, -0.5), [[17 - half - 1, j + 3, 1, 1], [17 + half, j + 3, 1, 1]]); }
    px(x, '#5a3a20', [[16, 0, 2, 4]]); px(x, trim, [[18, 0, 4, 2]]);
    px(x, '#5a3a20', [[1, 26, 2, 2], [31, 26, 2, 2]]);
    return outline(c, OUT);
  }

  // Edificio visto de frente: techo inclinado, pared con puerta y ventanas iluminadas.
  // o: w, h, top (espacio libre arriba), roofH, wall, roof, stone, win [x de cada ventana], chimney, flag, tower.
  function building(o) {
    const w = o.w, h = o.h, top = o.top || 0, wallY = top + o.roofH, wc = o.wall, c = mk(w, h), x = c.getContext('2d');
    if (o.chimney) { px(x, '#6a6470', [[w - 13, top - 4, 5, 10]]); px(x, '#8a8490', [[w - 13, top - 4, 1, 10], [w - 14, top - 5, 7, 2]]); px(x, '#4a4450', [[w - 9, top - 3, 1, 9]]); }
    // pared
    px(x, wc, [[2, wallY, w - 4, h - wallY]]);
    if (o.stone) {
      for (let j = wallY; j < h; j += 4) {
        px(x, tint(wc, -0.25), [[2, j + 3, w - 4, 1]]);
        for (let i = 4 + ((j >> 2) & 1) * 3; i < w - 3; i += 6) px(x, tint(wc, -0.25), [[i, j, 1, 3]]);
      }
    } else for (let i = 6; i < w - 3; i += 5) px(x, tint(wc, -0.22), [[i, wallY, 1, h - wallY]]);
    px(x, tint(wc, 0.25), [[2, wallY, 1, h - wallY]]); px(x, tint(wc, -0.35), [[w - 3, wallY, 1, h - wallY]]);
    px(x, tint(wc, -0.4), [[2, wallY, w - 4, 2]]); px(x, tint(wc, -0.5), [[2, h - 1, w - 4, 1]]);
    // puerta
    const dw = o.door || 8, dh = 11, dx = (w - dw) >> 1;
    px(x, '#3a2414', [[dx - 1, h - dh - 1, dw + 2, dh + 1]]); px(x, '#6a4426', [[dx, h - dh, dw, dh]]);
    px(x, '#8a5a34', [[dx, h - dh, 1, dh], [dx + (dw >> 1), h - dh, 1, dh]]); px(x, '#f2c230', [[dx + dw - 2, h - 6, 1, 2]]);
    // ventanas
    for (const wx of o.win || []) {
      px(x, '#3a2414', [[wx - 1, wallY + 4, 7, 7]]); px(x, '#ffd84a', [[wx, wallY + 5, 5, 5]]); px(x, '#fff0a0', [[wx, wallY + 5, 2, 2]]);
      px(x, '#3a2414', [[wx + 2, wallY + 5, 1, 5], [wx, wallY + 7, 5, 1]]);
    }
    // techo de tejas
    for (let j = 0; j < o.roofH; j++) {
      const inset = Math.round((o.roofH - 1 - j) * 0.55), y = top + j;
      let col = o.roof;
      if (j === 0) col = tint(col, 0.3); else if (j === o.roofH - 1) col = tint(col, -0.4); else if (j % 3 === 2) col = tint(col, -0.2);
      px(x, col, [[inset, y, w - inset * 2, 1]]);
      px(x, tint(o.roof, 0.3), [[inset, y, 2, 1]]); px(x, tint(o.roof, -0.35), [[w - inset - 2, y, 2, 1]]);
      if (j % 3 === 1) for (let i = inset + 3 + (j & 2); i < w - inset - 3; i += 5) px(x, tint(o.roof, -0.2), [[i, y, 1, 1]]);
    }
    if (o.tower) { // torre de piedra con almenas
      const tw = 11, tx = 3, th = wallY + 5, sc = '#8a8a96';
      px(x, sc, [[tx, 3, tw, th - 3]]); px(x, tint(sc, 0.25), [[tx, 3, 1, th - 3]]); px(x, tint(sc, -0.35), [[tx + tw - 1, 3, 1, th - 3]]);
      for (let j = 7; j < th; j += 4) px(x, tint(sc, -0.25), [[tx, j, tw, 1]]);
      px(x, sc, [[tx - 1, 0, 3, 4], [tx + 4, 0, 3, 4], [tx + 9, 0, 3, 4]]); px(x, tint(sc, 0.25), [[tx - 1, 0, 3, 1], [tx + 4, 0, 3, 1], [tx + 9, 0, 3, 1]]);
      px(x, '#3a2414', [[tx + 3, 9, 5, 7]]); px(x, '#ffd84a', [[tx + 4, 10, 3, 5]]);
    }
    if (o.flag) { // estandarte en lo alto
      const fx = o.tower ? 8 : w >> 1;
      px(x, '#5a3a20', [[fx, 0, 1, top + 2]]); px(x, o.flag, [[fx + 1, 1, 7, 5]]); px(x, tint(o.flag, -0.3), [[fx + 1, 5, 7, 1]]); px(x, '#fff0a0', [[fx + 3, 2, 2, 2]]);
    }
    return outline(c, OUT);
  }
  // La Grieta: un desgarro que brilla, entre piedras.
  function riftSprite(frame) {
    const c = mk(24, 34), x = c.getContext('2d');
    for (let j = 0; j < 29; j++) {
      const half = Math.max(1, Math.round(Math.sin(j / 28 * Math.PI) * 6 + Math.sin(j * 1.7) * 1.3)), cx = 12 + Math.round(Math.sin(j * 0.9) * 1.6), y = 2 + j;
      px(x, '#1a0820', [[cx - half - 1, y, half * 2 + 2, 1]]);
      for (let i = -half; i < half; i++) {
        const v = Math.sin(i * 1.1 + j * 0.6 + frame * 2.1) + Math.cos(j * 0.45 - i * 0.4 + frame * 1.3);
        px(x, v > 0.9 ? '#ffd0f0' : v > 0.2 ? '#ff5ab8' : v > -0.5 ? '#a0206a' : '#3a0a30', [[cx + i, y]]);
      }
    }
    px(x, '#5a5466', [[2, 29, 7, 4], [15, 30, 7, 3]]); px(x, '#7a7488', [[3, 29, 4, 1], [16, 30, 4, 1]]); px(x, '#3a3444', [[2, 32, 7, 1], [15, 32, 7, 1]]);
    return outline(c, OUT);
  }
  function portal(frame) {
    const c = mk(26, 34), x = c.getContext('2d'), st = '#7a7a88';
    for (let j = 0; j < 30; j++) { // arco de piedra
      const half = j < 9 ? Math.round(5 + j * 0.8) : 12, y = 3 + j;
      px(x, st, [[13 - half, y, half * 2, 1]]);
      const inner = j < 4 ? -1 : j < 11 ? Math.round(1.5 + (j - 4) * 0.9) : 8;
      if (inner > 0) {
        px(x, '#2a1040', [[13 - inner, y, inner * 2, 1]]);
        for (let i = -inner; i < inner; i++) { // remolino
          const v = Math.sin(i * 0.9 + j * 0.55 + frame * 2.1) + Math.cos(j * 0.4 - i * 0.3 + frame * 1.3);
          if (v > 0.9) px(x, '#e8c8ff', [[13 + i, y]]); else if (v > 0.2) px(x, '#b070ff', [[13 + i, y]]); else if (v > -0.5) px(x, '#6a30c0', [[13 + i, y]]);
        }
      }
    }
    px(x, tint(st, 0.3), [[1, 12, 1, 20], [8, 3, 10, 1]]); px(x, tint(st, -0.35), [[24, 12, 1, 20]]);
    for (let j = 8; j < 32; j += 5) px(x, tint(st, -0.3), [[1, j, 4, 1], [21, j + 2, 4, 1]]);
    px(x, '#7fd8f0', [[12, 5, 2, 2], [3, 18], [22, 22]]);
    return outline(c, OUT);
  }
  // Hongo gigante: lo que crece en El Reverso en lugar de árboles.
  function shroomSprite(seed, cap, glow) {
    const c = mk(28, 36), x = c.getContext('2d'), r = G.rngFrom(seed), st = '#d8d0e8';
    disc(x, 14.5, 14, 12, tint(cap, -0.35)); disc(x, 14, 13, 11, cap); disc(x, 11.5, 10, 6, tint(cap, 0.3));
    x.clearRect(0, 17, 28, 19);
    px(x, tint(cap, -0.55), [[4, 16, 21, 1]]);
    px(x, st, [[12, 17, 5, 18], [11, 32, 7, 3]]); px(x, tint(st, 0.3), [[12, 17, 1, 17]]); px(x, tint(st, -0.3), [[16, 18, 1, 17]]);
    for (let k = 0; k < 6; k++) px(x, k % 2 ? '#ffffff' : (glow || '#ffffff'), [[5 + ((r() * 17) | 0), 5 + ((r() * 8) | 0), 2, 2]]);
    return outline(c, OUT);
  }
  // Jefes con cuerpo propio, no el de un bandido agrandado. f = 0 o 1 (respiración). p = sus colores.
  function bossLord(f, p) { // Señor del Yermo: armadura con núcleo de brasa, hombreras con púas, cuernos y capa
    const c = mk(34, 40), x = c.getContext('2d'), A = p.b, D = tint(p.b, -0.4), L = tint(p.b, 0.25), E = p.d;
    for (let j = 0; j < 22; j++) px(x, '#2a0e1c', [[6 - (j >> 3), 14 + j, 22 + (j >> 2), 1]]);
    px(x, '#6a1a24', [[5, 30 + f, 3, 6 - f], [26, 30, 3, 6]]);
    px(x, D, [[11, 28, 5, 9], [18, 28, 5, 9]]); px(x, '#1a1018', [[10, 36, 7, 3], [17, 36, 7, 3]]); px(x, L, [[11, 28, 1, 8], [18, 28, 1, 8]]);
    px(x, A, [[9, 14, 16, 15]]); px(x, L, [[9, 14, 16, 1], [9, 14, 1, 14]]); px(x, D, [[24, 15, 1, 14], [9, 27, 16, 2]]);
    px(x, D, [[13, 17, 8, 8]]); px(x, E, [[15, 19 - f, 4, 4]]); px(x, '#fff0a0', [[16, 20 - f, 2, 2]]);
    px(x, '#1a1018', [[9, 25, 16, 1]]); px(x, E, [[16, 25, 2, 1]]);
    px(x, A, [[4, 16, 5, 11], [25, 16, 5, 11]]); px(x, D, [[4, 25, 5, 3], [25, 25, 5, 3]]); px(x, L, [[4, 16, 1, 9]]);
    disc(x, 6.5, 14.5, 4.2, D); disc(x, 27.5, 14.5, 4.2, D); disc(x, 6, 14, 3, A); disc(x, 27, 14, 3, A);
    px(x, p.y, [[4, 8, 1, 4], [6, 7, 1, 4], [27, 7, 1, 4], [29, 8, 1, 4]]);
    px(x, p.h, [[12, 4, 10, 10]]); px(x, tint(p.h, 0.3), [[12, 4, 10, 1], [12, 4, 1, 9]]); px(x, '#0a0608', [[13, 8, 8, 3]]);
    px(x, E, [[14, 9, 2, 1], [18, 9, 2, 1]]); px(x, '#fff0a0', [[14, 9, 1, 1], [19, 9, 1, 1]]); px(x, '#0a0608', [[16, 11, 2, 3]]);
    line(x, 12, 6, 8, 2, p.y); line(x, 8, 2, 7, 0, p.y); line(x, 12, 5, 9, 1, p.y); line(x, 21, 6, 25, 2, p.y); line(x, 25, 2, 26, 0, p.y); line(x, 21, 5, 24, 1, p.y);
    return outline(c, OUT);
  }
  function bossQueen(f, p) { // Reina del Reverso: vestido largo, cabello blanco, corona y hombreras de hielo; flota
    const c = mk(32, 40), x = c.getContext('2d'), A = p.b, L = tint(p.b, 0.3), D = tint(p.b, -0.35), W = p.h;
    px(x, tint(W, -0.2), [[9, 6, 14, 20], [8, 20, 2, 8 + f], [22, 20, 2, 8]]);
    for (let j = 0; j < 22; j++) {
      const half = 4 + Math.round(j * 0.42) + ((j > 17 && ((j + f) & 1)) ? 1 : 0);
      px(x, A, [[16 - half, 17 + j, half * 2, 1]]); px(x, L, [[16 - half, 17 + j, 2, 1]]); px(x, D, [[16 + half - 2, 17 + j, 2, 1]]);
    }
    for (let j = 22; j < 38; j += 4) px(x, p.d, [[12, j, 8, 1]]);
    px(x, '#ffffff', [[5 + f, 38, 22 - f, 1]]);
    px(x, D, [[12, 14, 8, 6]]); px(x, p.d, [[15, 15, 2, 4]]); px(x, p.s, [[9, 15, 3, 8], [20, 15, 3, 8], [8, 22, 3, 2], [21, 22, 3, 2]]);
    px(x, p.y, [[8, 12, 4, 3], [20, 12, 4, 3], [9, 9, 1, 3], [22, 9, 1, 3], [7, 10, 1, 3], [24, 10, 1, 3]]);
    px(x, p.s, [[12, 5, 8, 8]]); px(x, W, [[11, 4, 10, 3], [11, 6, 2, 6], [19, 6, 2, 6]]); px(x, p.e, [[13, 9, 2, 2], [17, 9, 2, 2]]); px(x, D, [[15, 12, 2, 1]]);
    px(x, '#ffd84a', [[11, 3, 10, 2], [11, 1, 1, 2], [15, 0, 2, 3], [20, 1, 1, 2], [13, 2, 1, 1], [18, 2, 1, 1]]); px(x, p.e, [[15, 3, 2, 1]]);
    return outline(c, OUT);
  }
  function bossWarden(f, p) { // Guardián del calabozo: mole de piedra con puños enormes y una sola rendija por ojo
    const c = mk(34, 36), x = c.getContext('2d'), S2 = '#6e6e7c', L = tint(S2, 0.3), D = tint(S2, -0.35), Y = p.y;
    px(x, D, [[9, 26, 7, 8], [18, 26, 7, 8]]); px(x, '#1a1018', [[8, 32, 9, 3], [17, 32, 9, 3]]);
    px(x, S2, [[6, 10, 22, 17]]); px(x, L, [[6, 10, 22, 1], [6, 10, 1, 16]]); px(x, D, [[27, 11, 1, 16], [6, 25, 22, 2]]);
    px(x, p.b, [[11, 13, 12, 10]]); px(x, Y, [[11, 13, 12, 1], [11, 22, 12, 1], [16, 14, 2, 8], [13, 17 + f, 8, 1]]);
    px(x, S2, [[0, 13, 6, 9], [28, 13, 6, 9]]); px(x, D, [[0, 21, 7, 6], [27, 21, 7, 6]]); px(x, L, [[0, 13, 6, 1], [28, 13, 6, 1]]); px(x, Y, [[0, 20, 7, 1], [27, 20, 7, 1]]);
    px(x, D, [[4, 7, 8, 4], [22, 7, 8, 4]]); px(x, Y, [[4, 7, 8, 1], [22, 7, 8, 1]]);
    px(x, S2, [[13, 2, 8, 9]]); px(x, L, [[13, 2, 8, 1], [13, 2, 1, 8]]); px(x, '#0a0608', [[14, 6, 6, 2]]); px(x, p.e, [[15 + f, 6, 3, 2]]); px(x, Y, [[16, 0, 2, 2]]);
    return outline(c, OUT);
  }
  // ---------- la cadena de jefes: jefes de arena, sus defensas y lo que hay en el mapa ----------
  // Óvalo de pixeles enteros (sin bordes suaves).
  function oval(x, cx, cy, rx, ry, col) {
    x.fillStyle = col;
    for (let j = Math.floor(cy - ry); j <= cy + ry; j++) {
      const t = (j + 0.5 - cy) / ry; if (Math.abs(t) > 1) continue;
      const half = Math.round(rx * Math.sqrt(1 - t * t));
      x.fillRect(Math.round(cx - half), j, half * 2, 1);
    }
  }
  function bossMadre(f, p) { // Madre de Raíces: un tocón enorme y retorcido, con un ojo de ámbar en el hueco del tronco y una corona de ramas con espinas
    const c = mk(60, 62), x = c.getContext('2d'), r = G.rngFrom(77), B = p.b, L = p.h, D = tint(B, -0.45), M = p.d;
    for (const q of [[30, 50, 4, 60], [30, 50, 56, 60], [28, 48, 0, 54], [32, 48, 59, 55], [26, 52, 14, 61], [34, 52, 46, 61]]) { // raíces que se abren en la base
      line(x, q[0], q[1], q[2], q[3], B); line(x, q[0], q[1] - 1, q[2], q[3] - 1, L); line(x, q[0], q[1] + 1, q[2], q[3] + 1, D);
    }
    blob(x, 30, 53, 13, D, r, 6); blob(x, 29, 52, 11, B, r, 5);
    x.clearRect(0, 61, 60, 1);
    for (let j = 0; j < 38; j++) { // tronco: más ancho abajo y un poco torcido
      const y = 15 + j, half = 10 + Math.round(j * 0.13) + (j > 31 ? j - 31 : 0), cx = 30 + Math.round(Math.sin(j * 0.33) * 1.3);
      px(x, B, [[cx - half, y, half * 2, 1]]); px(x, L, [[cx - half, y, 3, 1]]); px(x, D, [[cx + half - 3, y, 3, 1]]);
    }
    for (let k = 0; k < 11; k++) px(x, D, [[21 + ((r() * 18) | 0), 18 + ((r() * 28) | 0), 1, 3 + ((r() * 5) | 0)]]); // vetas de la corteza
    px(x, M, [[19, 16, 7, 2], [34, 15, 8, 2], [21, 18, 2, 3], [39, 17, 2, 4], [17, 45, 5, 2], [39, 47, 6, 2]]); px(x, tint(M, 0.35), [[19, 16, 3, 1], [34, 15, 3, 1]]); // musgo
    const ey = 31; // el hueco con el ojo
    oval(x, 30, ey, 9, 11, D); oval(x, 30, ey, 8, 10, '#0a0608');
    oval(x, 30, ey, 6.4, 8.4 - f * 0.6, tint(p.y, -0.35)); oval(x, 30, ey, 5, 7 - f * 0.6, p.y); oval(x, 30, ey, 3.2, 5 - f * 0.5, p.e);
    px(x, '#0a0608', [[29, ey - 5, 2, 10]]); px(x, '#ffffff', [[27, ey - 3, 1, 2]]);
    for (const q of [[24, 16, 14, 6, 8, 0], [22, 17, 8, 10, 2, 6], [29, 15, 29, 6, 27, 0], [36, 16, 44, 5, 50, 0], [38, 17, 50, 10, 57, 7], [27, 16, 20, 4, 18, 0], [33, 16, 39, 3, 42, 0]]) { // corona de ramas
      line(x, q[0], q[1], q[2], q[3], B); line(x, q[0] + 1, q[1], q[2] + 1, q[3], D); line(x, q[2], q[3], q[4], q[5], B); px(x, L, [[q[2], q[3], 1, 1]]);
    }
    px(x, '#d8d0b0', [[13, 5, 1, 2], [9, 9, 1, 2], [45, 4, 1, 2], [51, 9, 1, 2], [30, 4, 1, 2], [19, 3, 1, 2], [40, 2, 1, 2]]); // espinas
    for (const q of [[8, 1], [2, 6], [27, 0], [50, 0], [57, 7], [18, 0], [42, 0]]) { disc(x, q[0] + 0.5, q[1] + 1.8, 2.7, tint(M, -0.4)); disc(x, q[0], q[1] + 1.2, 1.9, M); }
    px(x, M, [[12, 8, 1, 6], [47, 7, 1, 7], [16, 12, 1, 4], [43, 11, 1, 5]]); // lianas que cuelgan
    return outline(c, OUT);
  }
  function partRaiz(f, p) { // una raíz gruesa con espinas y un bulbo que brilla en la punta
    const c = mk(20, 34), x = c.getContext('2d');
    disc(x, 10, 30, 6, '#2a1c14'); disc(x, 9.5, 29.5, 4.4, '#4a3424'); x.clearRect(0, 33, 20, 1);
    let tx = 10;
    for (let j = 0; j < 25; j++) {
      const t = j / 24, cx = 10 + Math.round(Math.sin(t * 4.2 + f * 1.3) * 3.6 * t), w = t < 0.35 ? 5 : t < 0.7 ? 4 : 3, y = 29 - j;
      px(x, tint(p.b, -0.4), [[cx - (w >> 1), y, w, 1]]); px(x, p.b, [[cx - (w >> 1), y, w - 1, 1]]); px(x, tint(p.b, 0.35), [[cx - (w >> 1), y, 1, 1]]);
      if (j % 4 === 2) px(x, p.d, [[cx + (j % 8 === 2 ? w - 1 : -(w >> 1) - 2), y, 2, 1], [cx + (j % 8 === 2 ? w : -(w >> 1) - 2), y - 1, 1, 1]]);
      tx = cx;
    }
    disc(x, tx + 0.5, 3.6, 3, tint(p.e, -0.4)); disc(x, tx + 0.2, 3.2, 2.1, p.e); px(x, '#fff6c0', [[tx - 1, 2]]);
    return outline(c, OUT);
  }
  function bossHeraldo(f, p) { // Heraldo de la Tormenta: una figura encapuchada que flota, con un orbe de rayos en cada mano
    const c = mk(36, 44), x = c.getContext('2d'), A = p.b, L = tint(A, 0.3), D = tint(A, -0.4);
    for (let j = 0; j < 27; j++) { // túnica que se deshace hacia abajo
      const half = j < 15 ? 6 + Math.round(j * 0.28) : Math.max(1, 10 - Math.round((j - 15) * 0.85)) + ((j > 20 && ((j + f) & 1)) ? 1 : 0), y = 15 + j;
      px(x, A, [[18 - half, y, half * 2, 1]]); px(x, L, [[18 - half, y, 2, 1]]); px(x, D, [[18 + half - 2, y, 2, 1]]);
    }
    px(x, p.d, [[17, 19, 2, 14], [14, 23, 8, 1], [15, 28, 6, 1]]);                                 // estola con runas
    px(x, A, [[5, 17, 9, 3], [22, 17, 9, 3]]); px(x, L, [[5, 17, 9, 1]]); px(x, D, [[22, 19, 9, 1]]); // brazos abiertos
    px(x, p.s, [[3, 16, 3, 3], [30, 16, 3, 3]]);
    disc(x, 4.5, 12 - f, 3.6, tint(p.d, -0.3)); disc(x, 4.5, 12 - f, 2.6, p.d); px(x, '#ffffff', [[4, 11 - f, 1, 2]]);
    disc(x, 31.5, 12 + f, 3.6, tint(p.d, -0.3)); disc(x, 31.5, 12 + f, 2.6, p.d); px(x, '#ffffff', [[31, 11 + f, 1, 2]]);
    disc(x, 18.5, 10.5, 7.2, tint(p.h, -0.2)); disc(x, 18, 10, 6.4, p.h); px(x, tint(p.h, 0.35), [[13, 6, 5, 1], [12, 7, 1, 4]]); // capucha
    px(x, '#06060e', [[14, 8, 8, 6]]); px(x, p.e, [[15, 10, 2, 2], [19, 10, 2, 2]]); px(x, p.d, [[15, 12, 1, 1], [20, 12, 1, 1]]);
    line(x, 12, 4, 14, 1, p.y); line(x, 14, 1, 16, 3, p.y); line(x, 16, 3, 18, 0, p.y); line(x, 18, 0, 20, 3, p.y); line(x, 20, 3, 22, 1, p.y); line(x, 22, 1, 24, 4, p.y); // corona de rayos
    return outline(c, OUT);
  }
  function partTotem(f, p) { // tótem de piedra con ojos encendidos
    const c = mk(18, 30), x = c.getContext('2d'), st = p.b, L = tint(st, 0.3), D = tint(st, -0.35);
    px(x, D, [[3, 24, 12, 5]]); px(x, st, [[3, 24, 12, 2]]);
    px(x, st, [[5, 9, 8, 16]]); px(x, L, [[5, 9, 1, 15]]); px(x, D, [[12, 10, 1, 15]]);
    px(x, st, [[2, 3, 14, 7]]); px(x, L, [[2, 3, 14, 1], [2, 3, 1, 6]]); px(x, D, [[15, 4, 1, 6], [2, 9, 14, 1]]);
    px(x, '#0a0a14', [[4, 5, 3, 3], [11, 5, 3, 3], [7, 8, 4, 1]]); px(x, f ? p.e : p.d, [[5, 6, 1, 1], [12, 6, 1, 1]]); px(x, p.d, [[4, 5, 3, 1], [11, 5, 3, 1]]);
    px(x, p.d, [[8, 12, 2, 8], [6, 14, 6, 1], [7, 18, 4, 1]]);
    px(x, f ? p.e : p.d, [[8, 1, 2, 2], [f ? 6 : 11, 0, 1, 1]]);
    return outline(c, OUT);
  }
  function bossCaudillo(f, p) { // Caudillo de la Horda: un guerrero enorme con yelmo de cráneo, astas, pieles y un estandarte a la espalda
    const c = mk(40, 42), x = c.getContext('2d'), A = p.b, L = tint(A, 0.3), D = tint(A, -0.4), FUR = '#8a7a68';
    px(x, '#3a2a20', [[33, 0, 1, 26]]); px(x, '#c83a2a', [[34, 1, 6, 8]]); px(x, '#8a2a20', [[34, 8, 2, 2], [38, 8, 2, 3], [34, 1, 6, 1]]); px(x, p.d, [[36, 3, 2, 3]]);
    px(x, p.l, [[12, 30, 6, 9], [21, 30, 6, 9]]); px(x, '#1a1018', [[11, 37, 8, 4], [20, 37, 8, 4]]);
    px(x, A, [[9, 15, 22, 15 + f]]); px(x, L, [[9, 15, 22, 1], [9, 15, 1, 14]]); px(x, D, [[30, 16, 1, 14], [9, 28, 22, 2]]);
    px(x, p.d, [[9, 26, 22, 2], [18, 25, 4, 4]]); px(x, '#e8e0c8', [[17, 18, 6, 5]]); px(x, '#1a1018', [[18, 19, 1, 2], [21, 19, 1, 2], [19, 22, 2, 1]]);
    px(x, p.s, [[3, 17, 6, 12], [31, 17, 6, 12]]); px(x, tint(p.s, -0.3), [[3, 27, 6, 2], [31, 27, 6, 2]]); px(x, p.d, [[3, 23, 6, 2], [31, 23, 6, 2]]);
    disc(x, 6.5, 14.5, 5, tint(FUR, -0.3)); disc(x, 33.5, 14.5, 5, tint(FUR, -0.3)); disc(x, 6, 14, 4, FUR); disc(x, 33, 14, 4, FUR); px(x, tint(FUR, 0.3), [[4, 11, 3, 1], [31, 11, 3, 1]]);
    px(x, p.h, [[14, 4, 12, 10]]); px(x, tint(p.h, 0.3), [[14, 4, 12, 1], [14, 4, 1, 9]]); px(x, tint(p.h, -0.3), [[25, 5, 1, 9]]);
    px(x, '#0a0608', [[16, 7, 3, 3], [21, 7, 3, 3], [19, 11, 2, 2]]); px(x, p.e, [[17, 8, 1, 1], [22, 8, 1, 1]]);
    px(x, tint(p.h, -0.3), [[16, 13, 1, 2], [18, 13, 1, 2], [21, 13, 1, 2], [23, 13, 1, 2]]);
    line(x, 14, 6, 10, 3, p.y); line(x, 10, 3, 9, 0, p.y); line(x, 11, 4, 7, 4, p.y); line(x, 25, 6, 29, 3, p.y); line(x, 29, 3, 30, 0, p.y); line(x, 28, 4, 32, 5, p.y);
    return outline(c, OUT);
  }
  function partObelisco(f, p) { // obelisco de obsidiana con grietas de brasa
    const c = mk(16, 32), x = c.getContext('2d'), st = p.b, L = tint(st, 0.35), D = tint(st, -0.4);
    for (let j = 0; j < 26; j++) { const half = j < 5 ? 1 + (j >> 1) : Math.min(5, 3 + Math.floor(j / 9)), y = 2 + j; px(x, st, [[8 - half, y, half * 2, 1]]); px(x, L, [[8 - half, y, 1, 1]]); px(x, D, [[8 + half - 1, y, 1, 1]]); }
    px(x, D, [[1, 27, 14, 4]]); px(x, st, [[1, 27, 14, 1]]); px(x, '#2a2034', [[0, 30, 4, 1], [11, 29, 5, 2]]);
    px(x, p.d, [[7, 8, 1, 4], [8, 11, 1, 4], [7, 14, 1, 3], [8, 17, 1, 5], [9, 21, 1, 3], [6, 19, 2, 1]]);
    px(x, f ? p.e : p.d, [[7, 1, 2, 2], [8, 12, 1, 2]]);
    return outline(c, OUT);
  }
  function cuevaSprite(col) { // entrada de una cueva de artefacto: más grande, con musgo, colmillos de piedra y dos piedras con runa
    const c = mk(44, 34), x = c.getContext('2d'), r = G.rngFrom(91);
    blob(x, 22, 20, 16, '#3a3440', r, 8); blob(x, 21, 18, 14, '#5a5262', r, 7); blob(x, 16, 12, 7, '#766c80', r, 4);
    x.clearRect(0, 32, 44, 2);
    px(x, '#0a0810', [[14, 16, 16, 16], [15, 14, 14, 2], [17, 13, 10, 1]]);
    px(x, '#5a5262', [[16, 14, 2, 3], [21, 14, 2, 4], [26, 14, 2, 3]]); px(x, '#766c80', [[16, 14, 1, 2], [21, 14, 1, 3], [26, 14, 1, 2]]);
    px(x, '#2e6a34', [[11, 8, 1, 6], [13, 7, 1, 4], [31, 9, 1, 7], [29, 7, 1, 3], [23, 5, 1, 4], [34, 12, 1, 5]]); px(x, '#4a9a4a', [[11, 8], [31, 9], [23, 5], [13, 7]]);
    px(x, '#44404e', [[5, 21, 6, 11], [33, 21, 6, 11]]); px(x, '#5e586a', [[5, 21, 6, 1], [5, 21, 1, 10], [33, 21, 6, 1], [33, 21, 1, 10]]);
    px(x, col, [[7, 24, 2, 5], [6, 26, 4, 1], [35, 24, 2, 5], [34, 26, 4, 1]]); px(x, '#ffffff', [[7, 26, 1, 1], [35, 26, 1, 1]]);
    px(x, col, [[20, 28, 4, 1], [21, 24, 2, 1]]);
    return outline(c, OUT);
  }
  function invocSprite(col, fin, f) { // altar de invocación: una losa redonda, tres piedras con runa y un pebetero encendido
    const c = mk(40, 40), x = c.getContext('2d'), st = fin ? '#4a3e58' : '#7a7a88', L = tint(st, 0.3), D = tint(st, -0.35);
    oval(x, 20, 32, 19, 7, D); oval(x, 20, 30.5, 18, 6, st); oval(x, 20, 30, 13, 4, tint(st, 0.12));
    px(x, col, [[7, 30, 3, 1], [30, 30, 3, 1], [18, 34, 4, 1]]);
    for (const q of [[5, 11, 16], [30, 11, 16], [17, 2, 14]]) {
      px(x, st, [[q[0], q[1], 5, q[2]]]); px(x, L, [[q[0], q[1], 1, q[2] - 1], [q[0], q[1], 5, 1]]); px(x, D, [[q[0] + 4, q[1] + 1, 1, q[2] - 1]]);
      px(x, col, [[q[0] + 2, q[1] + 3, 1, 6], [q[0] + 1, q[1] + 5, 3, 1]]);
      if (fin) px(x, '#e8e0c8', [[q[0] + 1, q[1] - 2, 3, 2]]);
    }
    px(x, D, [[16, 23, 8, 6]]); px(x, st, [[14, 21, 12, 3]]); px(x, L, [[14, 21, 12, 1]]);
    px(x, tint(col, -0.25), [[15, 17 - f, 10, 4 + f]]); px(x, col, [[16, 16 - f, 8, 5 + f], [18, 13 - f * 2, 4, 3 + f]]); px(x, '#ffffff', [[19, 17, 2, 3]]);
    return outline(c, OUT);
  }
  function tronoSprite() { // el trono del Caudillo: piedra, tela roja y cráneos
    const c = mk(30, 38), x = c.getContext('2d'), st = '#5a4a44', L = tint(st, 0.3), D = tint(st, -0.35);
    px(x, st, [[6, 2, 18, 26]]); px(x, L, [[6, 2, 18, 1], [6, 2, 1, 25]]); px(x, D, [[23, 3, 1, 25]]);
    px(x, st, [[3, 0, 4, 8], [23, 0, 4, 8]]); px(x, L, [[3, 0, 1, 8], [23, 0, 1, 8]]);
    px(x, '#a82a22', [[9, 5, 12, 18]]); px(x, '#c83a2a', [[9, 5, 12, 1], [9, 5, 2, 17]]); px(x, '#f2c230', [[13, 9, 4, 4]]);
    px(x, st, [[2, 22, 26, 10]]); px(x, L, [[2, 22, 26, 1], [2, 22, 1, 9]]); px(x, D, [[27, 23, 1, 9], [2, 31, 26, 1]]);
    px(x, '#7a2a22', [[8, 22, 14, 4]]);
    px(x, D, [[0, 32, 30, 5]]); px(x, st, [[0, 32, 30, 1]]);
    for (const q of [[3, 16], [23, 16]]) { px(x, '#e8e0c8', [[q[0], q[1], 4, 4], [q[0] + 1, q[1] + 4, 2, 1]]); px(x, '#1a1018', [[q[0], q[1] + 1, 1, 1], [q[0] + 2, q[1] + 1, 1, 1]]); }
    return outline(c, OUT);
  }
  function rackSprite() { // percha del campamento: una viga con ganchos de donde cuelgan las cabezas de los jefes
    const c = mk(92, 36), x = c.getContext('2d'), W1 = '#6a4426', L = '#8a5a34', D = '#4a3018';
    px(x, W1, [[3, 2, 4, 33], [85, 2, 4, 33]]); px(x, L, [[3, 2, 1, 32], [85, 2, 1, 32]]); px(x, D, [[6, 3, 1, 32], [88, 3, 1, 32]]);
    px(x, W1, [[0, 4, 92, 4]]); px(x, L, [[0, 4, 92, 1]]); px(x, D, [[0, 7, 92, 1]]);
    px(x, D, [[1, 33, 8, 2], [83, 33, 8, 2]]); px(x, '#8a8a98', [[4, 5, 2, 2], [86, 5, 2, 2]]);
    for (let k = 0; k < 4; k++) px(x, '#3a3440', [[17 + k * 19, 8, 2, 2], [18 + k * 19, 10, 1, 1]]); // ganchos
    return outline(c, OUT);
  }
  // Iconos de los consumibles (16x16): la forma dice qué clase de cosa es y el color cuál.
  function consIcon(shape, col) {
    const c = mk(16, 16), x = c.getContext('2d'), G1 = '#dfe6f2', CK = '#8a5a34', dk = tint(col, -0.35), lt = tint(col, 0.45);
    if (shape === 'flask') { px(x, CK, [[6, 1, 4, 2]]); px(x, G1, [[7, 3, 2, 3]]); disc(x, 8, 10, 4.8, G1); disc(x, 8, 10.6, 3.7, col); px(x, dk, [[5, 12, 6, 1]]); px(x, lt, [[6, 9, 1, 2]]); px(x, '#ffffff', [[5, 7, 1, 2]]); }
    else if (shape === 'vial') { px(x, CK, [[6, 1, 4, 2]]); px(x, G1, [[5, 3, 6, 11]]); px(x, col, [[6, 6, 4, 7]]); px(x, dk, [[6, 12, 4, 1]]); px(x, lt, [[6, 6, 4, 1]]); px(x, '#ffffff', [[6, 4, 1, 2]]); px(x, tint(G1, -0.3), [[5, 13, 6, 1]]); }
    else if (shape === 'cup') { px(x, '#e8e0d0', [[3, 6, 8, 8]]); px(x, '#b8b0a0', [[3, 13, 8, 1], [10, 7, 1, 6]]); px(x, '#e8e0d0', [[11, 7, 2, 1], [13, 8, 1, 3], [11, 11, 2, 1]]); px(x, col, [[4, 6, 6, 2]]); px(x, lt, [[4, 6, 2, 1]]); px(x, '#ffffff', [[5, 2, 1, 3], [8, 1, 1, 3]]); }
    else if (shape === 'bowl') { oval(x, 8, 10.5, 6.5, 3.6, '#6a4426'); oval(x, 8, 9, 6.5, 2.6, '#b07a44'); oval(x, 8, 9, 5.2, 1.7, col); px(x, lt, [[5, 8, 3, 1]]); px(x, dk, [[9, 10, 2, 1]]); px(x, '#ffffff', [[6, 3, 1, 3], [9, 2, 1, 3]]); }
    else if (shape === 'bread') { oval(x, 8, 9.5, 6.5, 4.4, dk); oval(x, 8, 8.8, 6, 3.6, col); px(x, lt, [[4, 7, 4, 1]]); px(x, dk, [[5, 8, 1, 3], [8, 7, 1, 4], [11, 8, 1, 3]]); }
    else if (shape === 'jar') { px(x, CK, [[4, 3, 8, 2]]); px(x, tint(CK, 0.3), [[4, 3, 8, 1]]); px(x, G1, [[4, 5, 8, 9]]); px(x, col, [[5, 7, 6, 6]]); px(x, lt, [[5, 7, 6, 1]]); px(x, dk, [[5, 12, 6, 1]]); px(x, '#ffffff', [[5, 5, 1, 2]]); }
    else if (shape === 'bomb') { px(x, '#c8b890', [[8, 3, 1, 3], [9, 2, 1, 1]]); px(x, '#ffd84a', [[10, 1, 1, 1], [9, 0, 1, 1], [11, 2, 1, 1]]); disc(x, 8, 10, 5, '#3a3440'); disc(x, 7.5, 9.5, 3.6, col); px(x, lt, [[6, 8, 2, 1]]); px(x, dk, [[7, 12, 4, 1]]); }
    else { oval(x, 8, 10.5, 5.4, 4.6, '#8a7450'); oval(x, 8, 10, 5, 4, '#c8b080'); px(x, '#c8b080', [[6, 3, 4, 3]]); px(x, col, [[5, 6, 6, 1]]); px(x, dk, [[5, 9, 1, 2], [9, 11, 2, 1], [10, 8, 1, 1], [7, 12, 1, 1]]); px(x, '#e8d8b0', [[5, 8, 2, 1]]); }
    return outline(c, OUT);
  }
  // Dibujos de los trofeos (c = su color) y de los artefactos.
  const TROPHICON = {
    gota: function (x, c) { disc(x, 8, 10, 4.3, tint(c, -0.35)); disc(x, 7.6, 9.6, 3.3, c); px(x, c, [[7, 4, 2, 3], [8, 3, 1, 1]]); px(x, tint(c, 0.55), [[6, 8, 1, 2]]); },
    colmillo: function (x, c) { px(x, c, [[5, 2, 5, 4], [6, 6, 4, 3], [7, 9, 3, 2], [8, 11, 2, 2], [9, 13, 1, 1]]); px(x, tint(c, 0.4), [[5, 2, 1, 4], [6, 6, 1, 3]]); px(x, tint(c, -0.4), [[9, 3, 1, 6], [9, 9, 1, 3]]); px(x, '#c85a5a', [[5, 2, 5, 1]]); },
    mascara: function (x, c) { px(x, c, [[4, 3, 8, 8], [5, 11, 6, 2], [6, 13, 4, 1]]); px(x, tint(c, 0.4), [[4, 3, 8, 1], [4, 3, 1, 7]]); px(x, tint(c, -0.35), [[11, 4, 1, 7]]); px(x, '#1a1018', [[5, 6, 2, 2], [9, 6, 2, 2], [7, 10, 2, 1]]); },
    arma: function (x, c) { line(x, 3, 13, 11, 5, tint(c, -0.3)); line(x, 4, 13, 12, 5, c); line(x, 4, 12, 12, 4, tint(c, 0.4)); px(x, tint(c, 0.5), [[12, 2, 2, 2]]); px(x, '#6a4426', [[2, 12, 3, 3]]); px(x, '#f2c230', [[4, 10, 3, 1], [5, 9, 1, 3]]); },
    hueso: function (x, c) { px(x, c, [[4, 9, 2, 3], [6, 7, 2, 3], [8, 5, 2, 3], [10, 3, 2, 3], [2, 11, 3, 3], [11, 1, 3, 3]]); px(x, tint(c, 0.4), [[2, 11, 1, 2], [11, 1, 2, 1]]); px(x, tint(c, -0.35), [[5, 11, 1, 1], [7, 9, 1, 1], [9, 7, 1, 1], [11, 5, 1, 1]]); },
    tela: function (x, c) { px(x, c, [[4, 2, 8, 10], [4, 12, 2, 2], [7, 12, 2, 1], [10, 12, 2, 2]]); px(x, tint(c, 0.35), [[4, 2, 8, 1], [4, 2, 1, 10]]); px(x, tint(c, -0.35), [[7, 4, 1, 7], [10, 5, 1, 6], [11, 3, 1, 9]]); },
    garra: function (x, c) { px(x, '#4a3424', [[3, 2, 11, 3]]); for (let i = 0; i < 3; i++) { px(x, c, [[3 + i * 4, 5, 3, 4], [4 + i * 4, 9, 2, 3], [5 + i * 4, 12, 1, 2]]); px(x, tint(c, 0.4), [[3 + i * 4, 5, 1, 4]]); } },
    cuerno: function (x, c) { line(x, 6, 14, 8, 3, c); line(x, 7, 14, 9, 3, tint(c, -0.3)); line(x, 8, 9, 12, 5, c); line(x, 12, 5, 12, 2, c); line(x, 7, 7, 4, 4, c); line(x, 4, 4, 4, 1, c); px(x, tint(c, 0.4), [[8, 2, 1, 2]]); },
    nucleo: function (x, c) { disc(x, 8.4, 8.4, 5.4, tint(c, -0.4)); disc(x, 8, 8, 4.4, c); disc(x, 6.6, 6.6, 1.7, tint(c, 0.6)); px(x, tint(c, -0.3), [[9, 10, 2, 1], [10, 9, 1, 1]]); },
    frasco: function (x, c) { px(x, '#8a5a2c', [[6, 1, 4, 2]]); px(x, '#c8e8f0', [[6, 3, 4, 3]]); disc(x, 8, 10, 4.6, '#c8e8f0'); disc(x, 8, 10.6, 3.5, c); px(x, tint(c, 0.5), [[6, 9, 1, 2]]); px(x, '#ffffff', [[5, 7, 1, 2]]); },
    brasa: function (x, c) { disc(x, 8, 10.5, 4.2, tint(c, -0.3)); px(x, c, [[6, 5, 4, 5], [7, 3, 2, 2], [8, 1, 1, 2], [5, 8, 6, 4]]); px(x, '#fff0a0', [[7, 9, 2, 3], [7, 7, 1, 2]]); },
    pata: function (x, c) { disc(x, 8, 10.5, 3.7, c); disc(x, 4.3, 6, 1.7, c); disc(x, 8, 4, 1.8, c); disc(x, 11.7, 6, 1.7, c); px(x, tint(c, -0.4), [[6, 10, 4, 2]]); px(x, tint(c, 0.4), [[6, 8, 2, 1]]); },
    sello: function (x, c) { px(x, '#a82a22', [[5, 11, 2, 4], [9, 11, 2, 4]]); disc(x, 8.3, 7.3, 5.6, tint(c, -0.4)); disc(x, 8, 7, 4.6, c); px(x, tint(c, -0.5), [[7, 4, 2, 6], [5, 6, 6, 2]]); px(x, tint(c, 0.5), [[5, 4, 2, 1]]); },
    piel: function (x, c) { px(x, c, [[4, 3, 8, 10], [2, 3, 2, 3], [12, 3, 2, 3], [3, 11, 2, 3], [11, 11, 2, 3], [7, 1, 2, 2]]); px(x, tint(c, 0.35), [[4, 3, 8, 1], [4, 3, 1, 9]]); px(x, tint(c, -0.35), [[6, 6, 1, 3], [9, 5, 1, 4], [7, 10, 2, 1]]); },
    esencia: function (x, c) { px(x, c, [[7, 1, 2, 3]]); disc(x, 8, 9, 5.2, tint(c, -0.35)); disc(x, 8, 9, 4.2, c); disc(x, 8, 9, 2, tint(c, 0.55)); px(x, '#ffffff', [[7, 7, 1, 3], [6, 8, 3, 1]]); },
    marca: function (x, c) { px(x, '#6a6a78', [[3, 2, 10, 12]]); px(x, '#8a8a98', [[3, 2, 10, 1], [3, 2, 1, 11]]); px(x, '#4a4a56', [[12, 3, 1, 11], [3, 13, 10, 1]]); px(x, c, [[7, 4, 2, 8], [5, 6, 6, 1], [5, 10, 6, 1]]); px(x, '#ffffff', [[7, 6, 1, 1]]); }
  };
  const ARTICON = {
    semilla: function (x, c) { disc(x, 8.3, 10.3, 4.4, '#4a3018'); disc(x, 8, 10, 3.5, '#8a6a3a'); px(x, '#b89058', [[6, 8, 2, 1]]); px(x, c, [[8, 2, 1, 6], [9, 2, 3, 2], [5, 4, 3, 2]]); px(x, tint(c, 0.5), [[10, 2, 1, 1], [5, 4, 1, 1]]); },
    colmillo: function (x, c) { TROPHICON.colmillo(x, c); px(x, '#9ad0ff', [[12, 1, 2, 2], [2, 9, 1, 1], [13, 11, 1, 1]]); },
    seda: function (x, c) { px(x, '#8a5a2c', [[4, 2, 8, 2], [4, 12, 8, 2]]); px(x, c, [[5, 4, 6, 8]]); px(x, tint(c, -0.25), [[5, 5, 6, 1], [5, 7, 6, 1], [5, 9, 6, 1], [10, 4, 1, 8]]); px(x, c, [[11, 6, 3, 1], [13, 7, 1, 4]]); },
    campana: function (x, c) { px(x, tint(c, -0.3), [[7, 1, 2, 2]]); px(x, c, [[6, 3, 4, 2], [5, 5, 6, 5], [4, 10, 8, 2]]); px(x, tint(c, 0.5), [[5, 5, 1, 5], [6, 3, 1, 2]]); px(x, tint(c, -0.4), [[10, 5, 1, 5], [4, 11, 8, 1]]); px(x, '#4a3018', [[7, 12, 2, 2]]); },
    lagrima: function (x, c) { TROPHICON.gota(x, c); px(x, '#ffffff', [[6, 8, 1, 2], [12, 3, 1, 1], [3, 5, 1, 1]]); },
    vela: function (x, c) { px(x, '#6a6a78', [[4, 13, 8, 2]]); px(x, '#e8e0d0', [[6, 7, 4, 6]]); px(x, '#b8b0a0', [[9, 7, 1, 6]]); px(x, '#ffffff', [[6, 7, 1, 5]]); px(x, c, [[7, 2, 2, 5], [6, 4, 4, 2]]); px(x, '#ffffff', [[7, 4, 2, 2]]); },
    mascara: function (x, c) { px(x, c, [[4, 2, 8, 9], [5, 11, 6, 2], [6, 13, 4, 1]]); px(x, '#ffffff', [[4, 2, 8, 1], [4, 2, 1, 8]]); px(x, tint(c, -0.35), [[11, 3, 1, 8], [6, 12, 4, 1]]); px(x, '#1a1018', [[5, 6, 2, 1], [9, 6, 2, 1]]); },
    corazon: function (x, c) { px(x, '#3a2a34', [[3, 4, 4, 4], [9, 4, 4, 4], [3, 6, 10, 4], [4, 10, 8, 1], [5, 11, 6, 1], [6, 12, 4, 1], [7, 13, 2, 1]]); px(x, '#5a4654', [[3, 4, 4, 1], [9, 4, 4, 1]]); px(x, c, [[6, 5, 1, 3], [7, 7, 2, 1], [9, 8, 1, 3], [5, 9, 2, 1], [8, 11, 1, 2]]); px(x, '#fff0a0', [[7, 7, 1, 1]]); },
    brasa: function (x, c) { TROPHICON.brasa(x, c); px(x, '#ffffff', [[7, 10, 1, 1], [12, 3, 1, 1]]); },
    moneda: function (x, c) { disc(x, 8.3, 8.3, 5.8, tint(c, -0.45)); disc(x, 8, 8, 4.8, c); disc(x, 6.6, 6.6, 1.6, tint(c, 0.5)); px(x, tint(c, -0.5), [[7, 6, 2, 1], [6, 7, 4, 2], [7, 9, 2, 2]]); },
    remo: function (x, c) { line(x, 2, 14, 9, 7, tint(c, -0.3)); line(x, 3, 14, 10, 7, c); px(x, c, [[9, 2, 5, 6]]); px(x, tint(c, 0.4), [[9, 2, 1, 6], [9, 2, 5, 1]]); px(x, tint(c, -0.4), [[13, 3, 1, 5], [11, 4, 1, 3]]); px(x, '#e8e0c8', [[2, 13, 1, 1], [3, 15, 1, 1]]); },
    escama: function (x, c) { px(x, c, [[5, 2, 6, 2], [4, 4, 8, 6], [5, 10, 6, 2], [7, 12, 2, 2]]); px(x, tint(c, 0.5), [[5, 2, 6, 1], [4, 4, 1, 5], [6, 5, 2, 1]]); px(x, tint(c, -0.4), [[11, 5, 1, 5], [8, 6, 1, 6], [6, 11, 4, 1]]); },
    esquirla: function (x, c) { px(x, c, [[8, 1, 2, 3], [7, 4, 4, 4], [6, 8, 5, 4], [7, 12, 3, 2], [8, 14, 1, 1]]); px(x, '#ffffff', [[8, 1, 1, 3], [7, 4, 1, 4], [6, 8, 1, 3]]); px(x, tint(c, -0.4), [[10, 5, 1, 3], [10, 8, 1, 4], [9, 12, 1, 2]]); px(x, '#ff8ad8', [[12, 3, 1, 1], [3, 11, 1, 1]]); }
  };
  // ---------- los jefes del Reverso y sus defensas ----------
  function bossColmena(f, p) { // Colmena Carmesí: un montículo de tres pisos lleno de celdas que brillan, con una boca al centro
    const c = mk(58, 54), x = c.getContext('2d'), A = p.b, L = p.h, D = tint(A, -0.45);
    oval(x, 29, 42, 27, 11, D); oval(x, 29, 40, 25, 10, A);
    oval(x, 29, 30, 21, 12, D); oval(x, 29, 28, 20, 11, A);
    oval(x, 29, 17, 14, 10, D); oval(x, 29, 15, 13, 9, A);
    oval(x, 22, 10, 5, 2.4, L); oval(x, 15, 23, 5, 2.4, L); oval(x, 11, 36, 6, 2.6, L);
    for (const q of [[29, 13], [20, 18], [38, 18], [14, 29], [44, 29], [9, 41], [19, 43], [39, 43], [49, 41], [24, 24], [34, 24]]) {
      oval(x, q[0], q[1], 3.4, 3, '#1a0810'); px(x, (q[0] + q[1] + f) % 3 === 0 ? p.e : p.d, [[q[0] - 1, q[1] - 1, 2, 2]]);
    }
    oval(x, 29, 35, 6, 5 + f * 0.7, '#1a0810'); px(x, p.y, [[26, 34, 6, 2]]); px(x, '#fff6c0', [[28, 34, 2, 1]]);
    px(x, '#f0e0d0', [[24, 31, 1, 2], [28, 30, 1, 2], [32, 31, 1, 2], [26, 38, 1, 2], [30, 39, 1, 2]]);
    line(x, 22, 6, 20, 1, '#e8d0c0'); line(x, 29, 5, 29, 0, '#e8d0c0'); line(x, 36, 6, 38, 1, '#e8d0c0');
    px(x, p.y, [[7, 46, 1, 3 + f], [50, 47, 1, 2 + f], [30, 50, 1, 3]]);
    x.clearRect(0, 53, 58, 1);
    return outline(c, OUT);
  }
  function partCapullo(f, p) { // un capullo que late
    const c = mk(18, 24), x = c.getContext('2d');
    oval(x, 9, 21, 7, 2.6, tint(p.b, -0.55));
    oval(x, 9, 12, 6.4 + f * 0.5, 9.4, tint(p.b, -0.4)); oval(x, 8.6, 11.6, 5.4 + f * 0.5, 8.4, p.b); oval(x, 6.5, 8, 2, 3, tint(p.b, 0.4));
    px(x, tint(p.b, -0.45), [[9, 4, 1, 15], [5, 9, 3, 1], [11, 13, 3, 1], [6, 16, 2, 1]]);
    px(x, f ? p.e : p.d, [[8, 10, 3, 4]]); px(x, '#ffffff', [[8, 10, 1, 1]]);
    return outline(c, OUT);
  }
  function bossBarquero(f, p) { // Barquero de la Marisma: alto y encapuchado, con un remo en una mano y un farol en la otra
    const c = mk(40, 52), x = c.getContext('2d'), A = p.b, L = tint(A, 0.3), D = tint(A, -0.4);
    px(x, p.y, [[32, 6, 2, 45]]); px(x, tint(p.y, -0.35), [[33, 6, 1, 45]]); px(x, p.y, [[30, 0, 6, 10]]); px(x, tint(p.y, 0.3), [[30, 0, 1, 10]]); px(x, tint(p.y, -0.35), [[35, 1, 1, 9]]);
    for (let j = 0; j < 36; j++) { const half = 6 + Math.round(j * 0.2) + ((j > 31 && ((j + f) & 1)) ? 1 : 0), y = 14 + j; px(x, A, [[18 - half, y, half * 2, 1]]); px(x, L, [[18 - half, y, 2, 1]]); px(x, D, [[18 + half - 2, y, 2, 1]]); }
    for (let j = 20; j < 46; j += 5) px(x, D, [[14 + (j % 3), j, 1, 4], [21 - (j % 2), j + 2, 1, 3]]);
    px(x, D, [[10, 49, 2, 2], [16, 50, 2, 1], [23, 49, 2, 2]]);
    px(x, A, [[24, 18, 8, 3]]); px(x, L, [[24, 18, 8, 1]]); px(x, p.s, [[30, 17, 4, 4]]);
    px(x, A, [[5, 19, 8, 3]]); px(x, L, [[5, 19, 8, 1]]); px(x, p.s, [[3, 19, 3, 3]]);
    px(x, '#3a3a44', [[4, 22, 1, 4]]); px(x, '#5a5a66', [[2, 26, 5, 1], [2, 32, 5, 1]]); px(x, tint(p.d, -0.4), [[2, 27, 5, 5]]); px(x, p.d, [[3, 27 + f, 3, 4 - f]]); px(x, '#ffffff', [[4, 28, 1, 2]]);
    disc(x, 18.5, 9.5, 7.6, D); disc(x, 18, 9, 6.8, A); px(x, L, [[13, 4, 5, 1], [12, 6, 1, 4]]);
    px(x, '#04080a', [[14, 7, 8, 7]]); px(x, p.e, [[15, 9, 2, 2], [19, 9, 2, 2]]); px(x, '#ffffff', [[15, 9, 1, 1], [19, 9, 1, 1]]);
    px(x, A, [[13, 13, 10, 2]]);
    return outline(c, OUT);
  }
  function partFarol(f, p) { // un farol de ánimas sobre su poste
    const c = mk(14, 30), x = c.getContext('2d'), st = p.b;
    px(x, st, [[6, 12, 2, 16]]); px(x, tint(st, 0.3), [[6, 12, 1, 16]]); px(x, tint(st, -0.35), [[3, 27, 8, 2]]); px(x, st, [[3, 26, 8, 1]]);
    px(x, st, [[2, 3, 10, 2], [2, 11, 10, 2], [2, 5, 1, 6], [11, 5, 1, 6], [6, 0, 2, 3]]); px(x, tint(st, 0.3), [[2, 3, 10, 1]]);
    px(x, tint(p.d, -0.45), [[3, 5, 8, 6]]); px(x, p.d, [[4, 6 + f, 6, 5 - f]]); px(x, p.e, [[6, 7 + f, 2, 3]]);
    return outline(c, OUT);
  }
  function bossSierpe(f, p) { // Sierpe del Glaciar: una serpiente de hielo enroscada, con el cuello en alto y cuernos
    const c = mk(54, 50), x = c.getContext('2d'), A = p.b, L = tint(A, 0.4), D = tint(A, -0.4);
    const seg = function (cx, cy, r) { disc(x, cx + 0.6, cy + 0.8, r, D); disc(x, cx, cy, r - 0.8, A); disc(x, cx - r * 0.3, cy - r * 0.35, r * 0.38, L); };
    for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283; seg(27 + Math.cos(a) * 17, 40 + Math.sin(a) * 6, 5.2); }
    for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283 + 0.3; seg(27 + Math.cos(a) * 9, 37 + Math.sin(a) * 4, 4.6); }
    for (let k = 0; k <= 14; k++) { // el cuello, en S, con una cresta de púas
      const t = k / 14, cx = 27 + Math.sin(t * 3.3 + f * 0.25) * 7 * (1 - t * 0.3), cy = 35 - t * 23;
      seg(cx, cy, 5 - t * 0.8);
      if (k % 3 === 1) px(x, p.d, [[Math.round(cx + 4), Math.round(cy - 1), 3, 1], [Math.round(cx + 5), Math.round(cy - 2), 1, 1]]);
    }
    const hx = Math.round(27 + Math.sin(3.3 + f * 0.25) * 4.9), hy = 10;
    oval(x, hx - 2, hy, 9, 6, D); oval(x, hx - 3, hy - 1, 8.4, 5.2, A); oval(x, hx - 6, hy - 3, 4, 1.8, L);
    px(x, D, [[hx - 13, hy + 1, 8, 2]]); px(x, '#1a0a18', [[hx - 12, hy + 3, 7, 2]]); px(x, '#ffffff', [[hx - 11, hy + 3, 1, 1], [hx - 8, hy + 3, 1, 1], [hx - 10, hy + 4, 1, 1]]);
    px(x, p.e, [[hx - 6, hy - 2, 2, 2]]); px(x, '#ffffff', [[hx - 6, hy - 2, 1, 1]]);
    line(x, hx + 2, hy - 4, hx + 8, hy - 9, p.d); line(x, hx + 3, hy - 4, hx + 9, hy - 8, p.s); line(x, hx - 1, hy - 5, hx + 2, hy - 10, p.d);
    px(x, p.y, [[hx - 15, hy + 5 + f, 1, 2], [hx - 17, hy + 7 + f, 1, 1], [hx - 13, hy + 6, 1, 1]]);
    x.clearRect(0, 49, 54, 1);
    return outline(c, OUT);
  }
  function partCarambano(f, p) { // un racimo de cristales de hielo
    const c = mk(18, 32), x = c.getContext('2d'), A = p.b, L = p.d, D = tint(A, -0.4);
    const shard = function (cx, top, w, base) { for (let j = top; j < base; j++) { const half = Math.max(1, Math.round(w * Math.min(1, (j - top) / 7 + 0.15))); px(x, A, [[cx - half, j, half * 2, 1]]); px(x, L, [[cx - half, j, Math.max(1, half - 1), 1]]); px(x, D, [[cx + half - 1, j, 1, 1]]); } };
    shard(4, 14, 3, 30); shard(14, 11, 3, 30); shard(9, 1, 4, 30);
    px(x, D, [[1, 29, 16, 2]]); px(x, '#ffffff', [[8, 6 + f * 3, 1, 3], [7, 7 + f * 3, 3, 1], [13, 15, 1, 1], [3, 18, 1, 1]]);
    return outline(c, OUT);
  }
  function partEspejo(f, p) { // un espejo de pie; en el cristal se mueve un reflejo
    const c = mk(16, 32), x = c.getContext('2d'), A = p.b;
    px(x, tint(A, -0.4), [[3, 27, 10, 4]]); px(x, A, [[3, 27, 10, 1], [7, 23, 2, 5]]);
    oval(x, 8, 12, 7, 12, tint(A, -0.35)); oval(x, 8, 12, 6, 11, A); oval(x, 8, 12, 4.6, 9.4, '#1a1030');
    px(x, p.d, [[6 + f * 2, 6 + f * 3, 1, 5], [7 + f * 2, 5 + f * 3, 1, 3]]); px(x, p.e, [[6 + f * 2, 7 + f * 3, 1, 2]]); px(x, tint(p.d, -0.3), [[9 - f, 15 - f * 2, 1, 4]]);
    px(x, '#f2c230', [[7, 0, 2, 2], [1, 11, 1, 2], [14, 11, 1, 2]]);
    return outline(c, OUT);
  }
  function partHombro(f, p) { // una hombrera con púas: pieza de la armadura del Señor del Yermo
    const c = mk(12, 11), x = c.getContext('2d');
    oval(x, 6, 7, 5.5, 4, tint(p.b, -0.35)); oval(x, 6, 6, 5, 3.6, p.b); px(x, tint(p.b, 0.45), [[3, 4, 4, 1]]);
    px(x, p.e, [[2, 1, 1, 3], [5, 0, 1, 3], [9, 1, 1, 3]]); px(x, f ? '#fff0a0' : p.d, [[5, 6, 2, 2]]);
    return outline(c, f ? '#ffd84a' : '#ff8a3a');
  }
  function partYelmo(f, p) { // su yelmo con cuernos
    const c = mk(16, 13), x = c.getContext('2d');
    px(x, p.b, [[4, 3, 8, 9]]); px(x, tint(p.b, 0.4), [[4, 3, 8, 1], [4, 3, 1, 8]]); px(x, tint(p.b, -0.35), [[11, 4, 1, 8]]);
    px(x, '#0a0608', [[5, 7, 6, 2]]); px(x, f ? '#fff0a0' : p.d, [[6, 7, 1, 1], [9, 7, 1, 1]]);
    line(x, 4, 5, 1, 1, p.e); line(x, 1, 1, 0, 0, p.e); line(x, 11, 5, 14, 1, p.e); line(x, 14, 1, 15, 0, p.e);
    return outline(c, f ? '#ffd84a' : '#ff8a3a');
  }
  const BOSS_FN = { pl_hombro: partHombro, pl_yelmo: partYelmo, lord: bossLord, queen: bossQueen, warden: bossWarden, madre: bossMadre, raiz: partRaiz, heraldo: bossHeraldo, totem: partTotem, caudillo: bossCaudillo, obelisco: partObelisco,
    colmena: bossColmena, capullo: partCapullo, barquero: bossBarquero, farol: partFarol, sierpe: function (f, p) { return flip(bossSierpe(f, p)); }, carambano: partCarambano, espejo: partEspejo }; // (la Sierpe se dibuja mirando a la izquierda: se voltea)
  function bossSet(kind, pal) {
    const fn = BOSS_FN[kind] || bossWarden, A = fn(0, pal), B = fn(1, pal), set = spriteSet([A, B, A, B]);
    set.skin = pal.s;
    return set;
  }
  function denSprite() {
    const c = mk(30, 20), x = c.getContext('2d'), r = G.rngFrom(77);
    blob(x, 15, 12, 10, '#4a4038', r, 6); blob(x, 14, 11, 8.5, '#6a5a48', r, 5); blob(x, 11, 8, 4, '#8a7860', r, 3);
    x.clearRect(0, 18, 30, 2);
    px(x, '#120c14', [[11, 10, 8, 8], [12, 9, 6, 1]]);                 // la boca de la guarida
    px(x, '#e8e0c8', [[3, 16, 4, 1], [4, 15, 1, 3], [23, 16, 4, 1], [25, 15, 1, 1]]); // huesos
    return outline(c, OUT);
  }
  // Entrada a un calabozo (lit = false) o la escalera de salida, con luz de afuera (lit = true).
  function caveSprite(lit) {
    const c = mk(34, 30), x = c.getContext('2d'), st = '#6a6a78';
    for (let j = 0; j < 27; j++) { const half = j < 8 ? Math.round(7 + j * 1.1) : 16; px(x, st, [[17 - half, 2 + j, half * 2, 1]]); }
    px(x, tint(st, 0.3), [[9, 2, 16, 1], [1, 11, 1, 18]]); px(x, tint(st, -0.35), [[32, 11, 1, 18]]);
    for (let j = 10; j < 28; j += 5) px(x, tint(st, -0.3), [[2, j, 5, 1], [27, j + 2, 5, 1]]);
    px(x, tint(st, -0.3), [[13, 5, 8, 1]]);
    px(x, lit ? '#fff0c0' : '#0a0810', [[9, 11, 16, 18], [10, 9, 14, 2], [12, 8, 10, 1]]);
    const steps = lit ? ['#e8d8a8', '#d0c090', '#b8a878'] : ['#3a3a48', '#2a2a36', '#1c1c26'];
    px(x, steps[0], [[11, 26, 12, 3]]); px(x, steps[1], [[12, 22, 10, 3]]); px(x, steps[2], [[13, 18, 8, 3]]);
    if (!lit) { px(x, '#5a3a20', [[4, 11, 2, 6], [28, 11, 2, 6]]); px(x, '#ff8a1a', [[4, 7, 2, 4], [28, 7, 2, 4]]); px(x, '#ffd84a', [[4, 9, 1, 2], [28, 9, 1, 2]]); }
    return outline(c, OUT);
  }
  function trapSprite(on) {
    const c = mk(16, 16), x = c.getContext('2d');
    px(x, '#2a2832', [[1, 1, 14, 14]]); px(x, '#3a3844', [[2, 2, 12, 12]]);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
      const sx = 3 + i * 4, sy = 4 + j * 4;
      px(x, '#14121a', [[sx, sy, 2, 2]]);
      if (on) { px(x, '#c8c8d0', [[sx, sy - 3, 2, 4]]); px(x, '#ffffff', [[sx, sy - 3, 1, 2]]); px(x, '#6a6a78', [[sx + 1, sy - 1, 1, 2]]); }
    }
    return c;
  }
  function altar(on) {
    const c = mk(18, 22), x = c.getContext('2d'), st = '#8a8a96';
    px(x, st, [[2, 16, 14, 5], [4, 6, 10, 10], [3, 4, 12, 3]]);
    px(x, tint(st, 0.3), [[3, 4, 12, 1], [4, 6, 1, 10], [2, 16, 14, 1]]); px(x, tint(st, -0.35), [[13, 7, 1, 9], [2, 20, 14, 1]]);
    const g = on ? '#ffd84a' : '#55555f';
    px(x, g, [[8, 8, 2, 6], [6, 10, 6, 2], [7, 2, 4, 2]]);
    if (on) px(x, '#fff6c0', [[8, 9, 1, 3], [8, 2, 2, 1], [8, 0, 2, 1]]);
    return outline(c, OUT);
  }
  function pillar(seed, col) {
    const c = mk(12, 24), x = c.getContext('2d'), r = G.rngFrom(seed), st = col || '#a8a8b4', top = 2 + ((r() * 9) | 0);
    px(x, st, [[3, top, 6, 21 - top], [1, 20, 10, 3]]);
    px(x, tint(st, 0.3), [[3, top, 1, 21 - top], [1, 20, 10, 1]]); px(x, tint(st, -0.35), [[8, top, 1, 20 - top], [1, 22, 10, 1]]);
    px(x, tint(st, -0.2), [[5, top + 1, 1, 19 - top]]);
    if (top < 6) px(x, st, [[2, top, 8, 2]]); else px(x, tint(st, -0.3), [[4 + ((r() * 3) | 0), top, 2, 1]]);
    for (let k = 0; k < 2; k++) px(x, tint(st, -0.45), [[4 + ((r() * 4) | 0), top + 3 + ((r() * (16 - top)) | 0), 1, 2]]);
    return outline(c, OUT);
  }
  // El huerto: una cama de tierra que crece con su nivel. Cada parcela mide 15x13 y encima se dibuja lo sembrado (G.render).
  function huertoBed(cols, rows) {
    const w = cols * 15 + 3, h = rows * 13 + 4, c = mk(w, h), x = c.getContext('2d');
    px(x, OUT, [[0, 0, w, h]]); px(x, '#8a5a34', [[1, 1, w - 2, h - 2]]); px(x, '#b07a44', [[1, 1, w - 2, 1], [1, 1, 1, h - 2]]); px(x, '#6a4426', [[1, h - 2, w - 2, 1]]);
    for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) {
      const ox = 2 + i * 15, oy = 2 + r * 13;
      px(x, '#4a3020', [[ox, oy, 14, 12]]); px(x, '#6e4a2a', [[ox, oy + 1, 14, 10]]); px(x, '#5a3a20', [[ox, oy + 4, 14, 1], [ox, oy + 8, 14, 1]]);
    }
    c.cols = cols;
    return c;
  }
  // Lo sembrado, en tres momentos: brote, creciendo y listo (13x12, el suelo queda abajo).
  const CROPCOL = { bayas: '#3a8040', hongos: '#8a7a5a', trigo: '#a8b84a', flor: '#4a9a40', menta: '#3ab090', raiz: '#5aa040', loto: '#5a7ac0' };
  function cropSprite(k, st) {
    const c = mk(13, 12), x = c.getContext('2d'), g = CROPCOL[k], X = [1, 5, 9];
    if (st === 0) { for (const i of X) px(x, '#6ac05a', [[i + 1, 9, 1, 2], [i, 8, 1, 1], [i + 2, 8, 1, 1]]); return c; }
    if (st === 1) { for (const i of X) { px(x, g, [[i + 1, 5, 1, 6]]); px(x, tint(g, 0.3), [[i, 6, 1, 2], [i + 2, 8, 1, 2]]); } return c; }
    for (const i of X) {
      if (k === 'bayas') { disc(x, i + 1.5, 7.5, 2.6, '#2e6a34'); px(x, '#3a8040', [[i, 5, 2, 1]]); px(x, '#f05a9a', [[i, 7, 1, 1], [i + 2, 6, 1, 1], [i + 1, 9, 1, 1]]); }
      else if (k === 'hongos') { px(x, '#e8e0d0', [[i + 1, 7, 1, 4]]); px(x, '#d84a3a', [[i, 4, 3, 3]]); px(x, '#a82a22', [[i, 6, 3, 1]]); px(x, '#ffffff', [[i + 1, 4, 1, 1]]); }
      else if (k === 'trigo') { px(x, '#c8a040', [[i + 1, 5, 1, 6]]); px(x, '#f2d060', [[i + 1, 0, 1, 5], [i, 1, 1, 3], [i + 2, 1, 1, 3]]); px(x, '#fff0a0', [[i + 1, 1, 1, 1]]); }
      else if (k === 'flor') { px(x, g, [[i + 1, 5, 1, 6], [i + 2, 8, 1, 1], [i, 9, 1, 1]]); px(x, '#ff5a2a', [[i, 2, 3, 3], [i + 1, 1, 1, 1]]); px(x, '#ffd84a', [[i + 1, 3, 1, 1]]); }
      else if (k === 'menta') { px(x, g, [[i + 1, 3, 1, 8], [i, 4, 1, 2], [i + 2, 6, 1, 2], [i, 8, 1, 2]]); px(x, '#c8f8ff', [[i + 1, 2, 1, 1], [i, 4, 1, 1], [i + 2, 6, 1, 1]]); }
      else if (k === 'raiz') { px(x, g, [[i + 1, 4, 1, 4], [i, 3, 1, 3], [i + 2, 4, 1, 3]]); px(x, '#f2c230', [[i + 1, 8, 1, 3], [i, 8, 3, 1]]); px(x, '#fff0a0', [[i + 1, 8, 1, 1]]); }
    }
    if (k === 'loto') { px(x, '#3a5a90', [[1, 10, 11, 1], [3, 9, 7, 1]]); px(x, '#b090e0', [[3, 5, 7, 4], [4, 3, 5, 2]]); px(x, '#8a6ac0', [[3, 8, 7, 1]]); px(x, '#e8d8ff', [[4, 5, 2, 3], [7, 5, 2, 3], [5, 3, 3, 3]]); px(x, '#fff6c0', [[6, 6, 1, 2]]); }
    return c;
  }
  // Iconos de los recursos (16x16).
  const MATICON = {
    trigo: function (x) { for (const i of [4, 8, 12]) { px(x, '#c8a040', [[i, 6, 1, 8]]); px(x, '#f2d060', [[i, 1, 1, 6], [i - 1, 2, 1, 4], [i + 1, 2, 1, 4]]); px(x, '#fff0a0', [[i, 2, 1, 2]]); } px(x, '#8a5a34', [[3, 11, 11, 1]]); },
    flor: function (x) { px(x, '#4a9a40', [[7, 8, 2, 6], [9, 10, 3, 1], [4, 11, 3, 1]]); disc(x, 8, 5, 4.2, '#e0421a'); disc(x, 8, 5, 3, '#ff7a2a'); disc(x, 8, 5, 1.5, '#ffd84a'); px(x, '#fff6c0', [[7, 4, 1, 1]]); },
    menta: function (x) { px(x, '#2a8a70', [[7, 5, 2, 9]]); disc(x, 5, 8, 2.8, '#3ab090'); disc(x, 11, 6.5, 2.8, '#3ab090'); disc(x, 8, 3.5, 2.6, '#4ac8a8'); px(x, '#c8f8ff', [[4, 7, 2, 1], [10, 5, 2, 1], [7, 2, 2, 1], [12, 9, 1, 1], [3, 4, 1, 1]]); },
    loto: function (x) { oval(x, 8, 12, 6, 2, '#3a5a90'); px(x, '#b090e0', [[3, 7, 10, 4], [5, 5, 6, 2]]); px(x, '#8a6ac0', [[3, 10, 10, 1]]); px(x, '#e8d8ff', [[5, 6, 2, 4], [9, 6, 2, 4], [7, 4, 2, 5]]); px(x, '#fff6c0', [[7, 8, 2, 2]]); },
    madera: function (x) { px(x, '#6a4426', [[2, 9, 12, 4], [3, 4, 11, 4]]); px(x, '#8a5a34', [[2, 9, 12, 1], [3, 4, 11, 1]]); px(x, '#c8a070', [[12, 9, 2, 4], [12, 4, 2, 4]]); px(x, '#8a5a34', [[13, 10, 1, 2], [13, 5, 1, 2]]); px(x, '#4a3020', [[4, 11, 5, 1], [5, 6, 4, 1]]); },
    piedra: function (x) { disc(x, 6, 10, 4, '#6e6e7a'); disc(x, 5.5, 9.3, 3, '#9a9aa6'); disc(x, 11, 8.5, 3.2, '#6e6e7a'); disc(x, 10.6, 8, 2.3, '#8a8a96'); px(x, '#c8c8d0', [[4, 7, 2, 1], [10, 6, 1, 1]]); },
    bayas: function (x) { px(x, '#3a8040', [[7, 2, 1, 4], [8, 3, 3, 1], [4, 4, 3, 1]]); disc(x, 5.5, 9.5, 2.6, '#c83a6a'); disc(x, 10.5, 9, 2.6, '#c83a6a'); disc(x, 8, 12, 2.4, '#a82a5a'); px(x, '#ffb0c8', [[4, 8], [9, 8], [7, 11]]); },
    carne: function (x) { disc(x, 7, 8, 4.6, '#b84a3a'); disc(x, 6.4, 7.4, 3.4, '#d86a5a'); px(x, '#f0e8d8', [[11, 11, 3, 2], [13, 10, 1, 1], [13, 13, 1, 1]]); px(x, '#f0a898', [[5, 6, 2, 1]]); },
    hongos: function (x) { px(x, '#e8e0d0', [[6, 9, 3, 5], [11, 11, 2, 3]]); px(x, '#d84a3a', [[3, 6, 9, 3], [4, 4, 7, 2], [10, 9, 4, 2]]); px(x, '#ffffff', [[5, 5, 1, 1], [8, 6, 2, 1], [11, 9, 1, 1]]); px(x, '#a02a22', [[3, 8, 9, 1]]); },
    cristal: function (x) { px(x, '#6a30c0', [[6, 3, 4, 10], [5, 5, 6, 6]]); px(x, '#b070ff', [[6, 3, 2, 10], [5, 5, 1, 6]]); px(x, '#e8d0ff', [[7, 4, 1, 4]]); px(x, '#4a2090', [[11, 8, 2, 5], [3, 9, 2, 4]]); px(x, '#b070ff', [[11, 8, 1, 3], [3, 9, 1, 2]]); },
    manjar: function (x) { px(x, '#8a5a34', [[2, 10, 12, 3]]); px(x, '#c8a070', [[3, 9, 10, 1]]); disc(x, 8, 7, 3.6, '#e8a84a'); disc(x, 7.4, 6.4, 2.4, '#ffd84a'); px(x, '#c83a6a', [[5, 4, 2, 2], [10, 5, 2, 2]]); px(x, '#3a8040', [[8, 2, 1, 2]]); px(x, '#fff6c0', [[7, 5]]); }
  };

  const BAUL = ['..oooooooooooo..', '.obbbbbbbbbbbbo.', 'obbnbbbbbbbbnbbo', 'obbnbbbbbbbbnbbo', 'onnnnnnyynnnnnno', 'obbnbbyyyybbnbbo', 'obbnbbbyybbbnbbo', 'obbnbbbbbbbbnbbo', 'obbnbbbbbbbbnbbo', 'onnnnnnnnnnnnnno', 'oooooooooooooooo'];
  function planter() {
    const c = mk(12, 11), x = c.getContext('2d');
    px(x, '#7a5230', [[1, 6, 10, 5]]); px(x, '#9a6e42', [[1, 6, 10, 1], [1, 6, 1, 5]]); px(x, '#4a3020', [[10, 7, 1, 4], [1, 10, 10, 1]]);
    px(x, '#3a8040', [[2, 4, 8, 2], [3, 2, 1, 2], [6, 1, 1, 3], [9, 3, 1, 1]]);
    px(x, '#f0a0c0', [[2, 1, 2, 2]]); px(x, '#f8e060', [[5, 0, 2, 2], [3, 1]]); px(x, '#ffffff', [[8, 2, 2, 2]]); px(x, '#c0a0ff', [[7, 4]]);
    return outline(c, OUT);
  }

  // --- iconos de la interfaz ---
  const HEART = ['..ooo.ooo..', '.orrrorrro.', 'orwwrrrrrro', 'orwrrrrrrro', 'orrrrrrrrro', '.orrrrrrro.', '..orrrrro..', '...orrro...', '....oro....', '.....o.....'];
  const COIN = ['..ooooo..', '.oyyyyyo.', 'oyYYyyydo', 'oyYyyyydo', 'oyyydyydo', 'oyyydyydo', 'oyyyyyddo', '.oyddddo.', '..ooooo..'];
  const POTION = ['...ooo...', '...oco...', '..ooooo..', '...ogo...', '..ogggo..', '.ogwgggo.', 'orrrrrrro', 'orwrrrrro', 'orrrrrrro', '.orrrrro.', '..ooooo..'];
  G.ui_icons = {};

  // ============================================================
  // CONSTRUIR TODO
  // ============================================================
  G.buildSprites = function () {
    const S = G.spr = { ground: [], edge: [], obj: [], deco: [null], prop: {}, en: {}, npc: {}, glow: [] };
    const T = G.GT, WP = G.world.wd.pal, GB = WP ? WP.ground : GBASE;
    const flowers = function (cols) { return function (x, r) {
      for (let k = 0; k < 3; k++) { const fx = 2 + ((r() * 12) | 0), fy = 2 + ((r() * 11) | 0); px(x, cols[(r() * cols.length) | 0], [[fx, fy, 2, 2]]); px(x, cols[0], [[fx, fy]]); px(x, tint(GB[0], -0.2), [[fx, fy + 2, 1, 2]]); }
    }; };
    const peaks = function (x, r) {
      for (let k = 0; k < 3; k++) { const mx = 1 + ((r() * 11) | 0), my = 3 + ((r() * 9) | 0); for (let j = 0; j < 4; j++) { px(x, tint(GB[10], 0.12), [[mx + 2 - j / 2 | 0, my + j, j + 1, 1]]); px(x, tint(GB[10], -0.3), [[mx + 3 + (j >> 1), my + j, 1 + (j >> 1), 1]]); } }
    };
    if (!WP) {
      S.ground[T.GRASS] = groundSet('#4a9a4a', [['#57a857', 12], ['#3f8a40', 9], ['#62b35e', 6, 2], ['#3a8040', 3, 2]], 100);
      S.ground[T.FLOWER] = groundSet('#4a9a4a', [['#57a857', 12], ['#3f8a40', 9], ['#62b35e', 5, 2]], 120, flowers(['#f8e060', '#f0a0c0', '#ffffff', '#c0a0ff']));
      S.ground[T.WATER] = frames(2, function (i) { return ground('#3a78c8', [['#5a98e0', 6, 1, 4], ['#2f68b4', 6, 1, 3], ['#8fc0f0', 2, 1, 2]], 140 + i); });
      S.ground[T.PATH] = groundSet('#b09060', [['#a08050', 12], ['#c0a070', 8], ['#8a6a40', 3], ['#c8aa78', 2, 1, 2]], 160);
      S.ground[T.FOREST] = groundSet('#2f6b3a', [['#285f33', 14], ['#3a7a45', 8], ['#44854c', 4, 2], ['#5a4a2a', 3]], 180);
      S.ground[T.SWAMP] = groundSet('#5a5a3a', [['#4d4f33', 14], ['#6a6a45', 8], ['#7a4a7a', 2], ['#454a30', 3, 1, 3]], 200);
      S.ground[T.BOG] = frames(2, function (i) { return ground('#3a4a3a', [['#4a5c48', 6, 1, 4], ['#2f3d30', 6, 1, 3], ['#6a8a50', 2]], 220 + i); });
      S.ground[T.ASH] = groundSet('#4a4450', [['#3e3944', 14], ['#5a5462', 8], ['#2e2a36', 3, 1, 3], ['#b0401a', 1]], 240);
      S.ground[T.LAVA] = frames(2, function (i) { return ground('#e0521a', [['#ffb030', 8, 1, 3], ['#b03010', 8, 1, 2], ['#fff0a0', 2]], 260 + i); });
      S.ground[T.CAMP] = groundSet('#9a7a50', [['#8a6a44', 12], ['#aa8a5e', 8], ['#7a5c3a', 3, 1, 2]], 280);
    } else { // otro mundo: los mismos suelos con otros colores
      const auto = function (t, seed, extra) { const c0 = GB[t]; return groundSet(c0, [[tint(c0, -0.12), 12], [tint(c0, 0.1), 9], [tint(c0, 0.2), 5, 2], [tint(c0, -0.22), 3, 2]], seed, extra); };
      const liquid = function (t, seed) { const c0 = GB[t]; return frames(2, function (i) { return ground(c0, [[tint(c0, 0.25), 6, 1, 4], [tint(c0, -0.2), 6, 1, 3], [tint(c0, 0.55), 2, 1, 2]], seed + i); }); };
      S.ground[T.GRASS] = auto(T.GRASS, 100);
      S.ground[T.FLOWER] = auto(T.FLOWER, 120, flowers(['#7affd0', '#ffffff', '#ff7ae0']));
      S.ground[T.WATER] = liquid(T.WATER, 140);
      S.ground[T.PATH] = auto(T.PATH, 160);
      S.ground[T.FOREST] = auto(T.FOREST, 180);
      S.ground[T.SWAMP] = auto(T.SWAMP, 200);
      S.ground[T.BOG] = liquid(T.BOG, 220);
      S.ground[T.ASH] = auto(T.ASH, 240);
      S.ground[T.LAVA] = liquid(T.LAVA, 260);
      S.ground[T.CAMP] = auto(T.CAMP, 280);
    }
    S.ground[T.MOUNT] = groundSet(GB[10], [[tint(GB[10], -0.2), 14]], 300, peaks);
    const PZ = WP ? GB[11] : '#8a8a94'; // el empedrado toma el color del lugar (los calabozos lo cambian)
    const plaza = function (PZ, big, ember) { // big = losas grandes en lugar de adoquines
      return groundSet(PZ, [], 320, function (x, r) {
        px(x, tint(PZ, -0.42), [[0, 0, 16, 16]]);
        if (big) { for (let row = 0; row < 2; row++) for (let col = -1; col < 2; col++) { const sx = col * 8 + (row & 1 ? 4 : 0), sy = row * 8, sc = tint(PZ, (r() - 0.5) * 0.2); px(x, sc, [[sx, sy, 7, 7]]); px(x, tint(sc, 0.25), [[sx, sy, 7, 1]]); px(x, tint(sc, -0.25), [[sx, sy + 6, 7, 1]]); if (ember && r() < 0.25) px(x, '#ff6a2a', [[sx + 2 + ((r() * 3) | 0), sy + 2 + ((r() * 3) | 0), 1, 2]]); } }
        else for (let row = 0; row < 4; row++) for (let col = -1; col < 4; col++) {
          const sx = col * 5 + (row & 1 ? 2 : 0), sy = row * 4, sc = tint(PZ, (r() - 0.5) * 0.24);
          px(x, sc, [[sx, sy, 4, 3]]); px(x, tint(sc, 0.25), [[sx, sy, 4, 1]]); px(x, tint(sc, -0.25), [[sx, sy + 2, 4, 1]]);
        }
      });
    };
    S.ground[T.PLAZA] = plaza(PZ);
    // el empedrado del campamento en sus cinco materiales: tierra apisonada, adoquín, piedra cortada, losas claras y losas de obsidiana
    S.plazaT = WP ? null : [plaza('#9c8466'), plaza('#8a8a94'), plaza('#a4a4b0'), plaza('#b8c0d2', true), plaza('#4c405e', true, true)];
    for (let g = 0; g < GB.length; g++) {
      S.edge[g] = [];
      for (let dir = 0; dir < 4; dir++) S.edge[g][dir] = [edgeStrip(GB[g], dir, 400 + g * 8 + dir), edgeStrip(GB[g], dir, 600 + g * 8 + dir)];
    }

    // objetos del terreno (varias versiones de cada uno)
    if (!WP) {
      S.obj[1] = [treeSprite(1, { t: '#6a4426', l: '#2f7a34' }), treeSprite(2, { t: '#6a4426', l: '#3d8a36' }), treeSprite(3, { t: '#5a3a20', l: '#2a7040', fruit: '#e0503a' }), treeSprite(4, { t: '#6a4426', l: '#4a8a30' })];
      S.obj[3] = [pineSprite(21, '#1f5630'), pineSprite(22, '#245c3a'), pineSprite(23, '#1a4a34')];
      S.obj[4] = [deadTree(31), deadTree(32), deadTree(33)];
      S.obj[5] = [obsidian(41), obsidian(42), obsidian(43)];
    } else {
      S.obj[1] = WP.leaves.map(function (l, i) { return WP.shroom ? shroomSprite(1 + i, l, WP.fruit) : treeSprite(1 + i, { t: WP.trunk, l: l, fruit: i === 2 ? WP.fruit : null }); });
      S.obj[3] = WP.pine.map(function (c, i) { return pineSprite(21 + i, c); });
      S.obj[4] = [deadTree(31, WP.dead), deadTree(32, WP.dead), deadTree(33, WP.dead)];
      S.obj[5] = [obsidian(41, WP.crystal), obsidian(42, WP.crystal), obsidian(43, WP.crystal)];
    }
    S.obj[2] = [rockSprite(11, '#7a7a86'), rockSprite(12, '#84808a'), rockSprite(13, '#6e7480')];
    S.walls = [0, 1, 2, 3, 4].map(function (l) { return [wallSprite(l, 51), wallSprite(l, 52), wallSprite(l, 53)]; }); // la muralla en cada nivel
    S.obj[7] = S.walls[0];
    const PC = WP && WP.pillar;
    S.obj[8] = [pillar(61, PC), pillar(62, PC), pillar(63, PC), pillar(64, PC)];

    // adornos pequeños del suelo (no estorban el paso)
    const deco = function (fn) { const c = mk(16, 16); fn(c.getContext('2d')); S.deco.push(c); };
    deco(function (x) { px(x, '#3a8040', [[5, 11], [7, 11]]); px(x, '#62b35e', [[4, 9, 1, 3], [6, 8, 1, 4], [8, 10, 1, 2]]); px(x, '#8ad07a', [[6, 8]]); });                // 1 pasto
    deco(function (x) { px(x, '#62b35e', [[10, 5, 1, 3], [12, 4, 1, 4], [3, 11, 1, 3], [5, 12, 1, 2]]); px(x, '#8ad07a', [[12, 4], [3, 11]]); });                         // 2 pasto
    deco(function (x) { px(x, '#5f5f6c', [[5, 11, 3, 1], [10, 7, 2, 1]]); px(x, '#8a8a96', [[5, 10, 3, 1], [10, 6, 2, 1]]); px(x, '#b0b0bc', [[5, 10], [10, 6]]); });     // 3 piedritas
    deco(function (x) { px(x, 'rgba(10,6,24,0.3)', [[7, 12, 4, 1]]); px(x, '#e8e0d0', [[8, 10, 1, 2], [12, 8, 1, 1]]); px(x, '#d84a3a', [[7, 8, 3, 2], [11, 7, 3, 1]]); px(x, '#ffffff', [[8, 8], [12, 7]]); px(x, '#a02a22', [[9, 9]]); }); // 4 hongos
    deco(function (x) { px(x, 'rgba(10,6,24,0.3)', [[4, 13, 9, 1]]); disc(x, 8.5, 10, 4.2, '#1f5a28'); disc(x, 7.5, 9, 3.2, '#2f7a34'); disc(x, 6.5, 8, 1.6, '#4a9a48'); px(x, '#e0503a', [[9, 9], [6, 11], [10, 11]]); }); // 5 arbusto
    deco(function (x) { line(x, 8, 12, 4, 7, '#3a8a50'); line(x, 8, 12, 12, 7, '#3a8a50'); line(x, 8, 12, 8, 6, '#3a8a50'); line(x, 8, 12, 5, 10, '#2a6a40'); line(x, 8, 12, 11, 10, '#2a6a40'); px(x, '#6ac080', [[4, 7], [12, 7], [8, 6]]); }); // 6 helecho
    deco(function (x) { px(x, '#b06a2a', [[3, 5, 2, 1], [11, 9, 2, 1]]); px(x, '#8a5a2c', [[7, 12, 2, 1], [13, 4]]); px(x, '#c8a040', [[5, 9], [10, 3, 2, 1]]); });       // 7 hojas secas
    deco(function (x) { px(x, 'rgba(10,6,24,0.3)', [[5, 13, 8, 1]]); px(x, '#5a3a20', [[5, 9, 7, 4]]); px(x, '#3a2414', [[11, 10, 1, 3]]); px(x, '#c08a50', [[5, 8, 7, 2]]); px(x, '#8a5a2c', [[7, 8, 3, 1]]); px(x, '#e0b070', [[5, 8, 2, 1]]); }); // 8 tocón
    deco(function (x) { px(x, '#6a8a50', [[5, 5, 1, 8], [8, 3, 1, 10], [11, 6, 1, 7]]); px(x, '#8aaa68', [[5, 6, 1, 3], [8, 5, 1, 3]]); px(x, '#5a3a20', [[5, 3, 1, 3], [8, 1, 1, 3], [11, 4, 1, 3]]); }); // 9 juncos
    deco(function (x) { line(x, 4, 11, 10, 8, '#e8e8d8'); px(x, '#e8e8d8', [[3, 10, 1, 3], [10, 7, 2, 1], [11, 9]]); px(x, '#a8a898', [[6, 11, 3, 1]]); });                // 10 huesos
    deco(function (x) { px(x, '#2c3a30', [[4, 9, 9, 4], [5, 8, 7, 6]]); px(x, '#3a4e40', [[5, 9, 7, 3]]); px(x, '#6a8a70', [[6, 9, 3, 1]]); });                           // 11 charco
    deco(function (x) { px(x, '#d8c8e8', [[8, 10, 1, 3], [4, 9, 1, 2]]); px(x, '#a05fd0', [[6, 8, 5, 2], [7, 7, 3, 1], [3, 8, 3, 1]]); px(x, '#e8c8ff', [[7, 8], [9, 8], [4, 8]]); }); // 12 hongo morado
    deco(function (x) { line(x, 3, 5, 8, 9, '#2a2430'); line(x, 8, 9, 13, 8, '#2a2430'); line(x, 8, 9, 7, 13, '#2a2430'); px(x, '#ff6a2a', [[8, 9], [5, 7], [11, 8]]); px(x, '#ffd84a', [[8, 9]]); }); // 13 grieta con brasa
    deco(function (x) { px(x, 'rgba(10,6,24,0.3)', [[5, 12, 7, 1]]); disc(x, 8.5, 8.5, 3.2, '#d8d8c8'); px(x, '#d8d8c8', [[7, 11, 3, 1]]); px(x, '#1a1420', [[7, 8], [9, 8], [8, 10]]); px(x, '#f8f8e8', [[7, 6, 2, 1]]); }); // 14 cráneo
    deco(function (x) { px(x, '#2e2a36', [[4, 10, 4, 3], [10, 7, 3, 2], [9, 12, 2, 1]]); px(x, '#5a5462', [[4, 10, 3, 1], [10, 7, 2, 1]]); });                           // 15 escombro
    deco(function (x) { disc(x, 8, 8, 4, '#2a7040'); disc(x, 7.6, 7.6, 3.2, '#3f9a50'); x.clearRect(8, 8, 4, 1); px(x, '#f0a0c0', [[6, 6, 2, 2]]); px(x, '#f8e060', [[6, 6]]); }); // 16 nenúfar
    deco(function (x) { px(x, '#8a6a40', [[4, 6, 2, 1], [10, 11, 3, 1]]); px(x, '#c8aa78', [[4, 5, 2, 1], [10, 10, 2, 1], [12, 4]]); });                                  // 17 piedras del camino
    deco(function (x) { for (const p of [[4, 5], [10, 8], [6, 12]]) { px(x, '#ffffff', [[p[0] - 1, p[1]], [p[0] + 1, p[1]], [p[0], p[1] - 1], [p[0], p[1] + 1]]); px(x, '#f8e060', [[p[0], p[1]]]); } }); // 18 margaritas

    if (WP && WP.decoTint) for (const d of S.deco) { // en otro mundo los adornos toman su color
      if (!d) continue;
      const dx = d.getContext('2d');
      dx.globalCompositeOperation = 'source-atop'; dx.fillStyle = WP.decoTint; dx.fillRect(0, 0, 16, 16); dx.globalCompositeOperation = 'source-over';
    }
    // campamento
    S.prop.bonfire = frames(3, bonfire);
    S.prop.fire = S.prop.bonfire;
    S.prop.torch = frames(3, torch);
    // edificios que cambian al mejorarlos: tres aspectos cada uno (la taberna, cuatro)
    S.prop.forge = [0, 1, 2, 3, 4].map(function (t) { return frames(2, function (i) { return forgeTier(i, t); }); });
    S.prop.stall = [0, 1, 2, 3, 4].map(shopTier);
    S.prop.taberna = [0, 1, 2, 3].map(function (t) { return [0, 1, 2, 3, 4].map(function (pl) { return tavernTier(t, pl); }); });
    S.prop.puesto2 = [0, 1, 2, 3, 4].map(function (t) { return miniStallT(t, 0); }); S.prop.carreta = cartSprite(); S.prop.armero = weaponRack(); S.prop.terraza = terraceSprite();
    S.prop.torre = [1, 2, 3, 4].map(function (l) { return frames(2, function (i) { return towerSprite(l, i); }); });
    S.prop.tent = tent('#c8643a', '#f0e8d8');
    S.prop.tentB = tent('#3a6ab0', '#f2c230');
    S.prop.tent2 = tent('#6a5a6a', '#3a2e3c');
    S.prop.banner = frames(2, function (i) { return banner(i, '#c83a3a'); });
    S.prop.bannerB = frames(2, function (i) { return banner(i, '#3a6ab0'); });
    // tu casa: cabaña, casa y casona (se mejora en la propia casa)
    S.prop.house = [0, 1, 2].map(function (sz) { return [0, 1, 2, 3, 4].map(function (t) { return houseT(sz, t); }); });
    // lo que sigue al nivel del campamento: S.campT[pieza][material]
    const five = function (fn) { return [0, 1, 2, 3, 4].map(fn); };
    S.campT = {
      banner: five(function (t) { return frames(2, function (i) { return bannerT(i, '#c83a3a', t); }); }),
      bannerB: five(function (t) { return frames(2, function (i) { return bannerT(i, '#3a6ab0', t); }); }),
      bench: five(benchT), planter: five(planterT), well: five(wellT), stable: five(stableT),
      bonfire: five(function (t) { return frames(3, function (i) { return fireT(i, t); }); }),
      torch: five(function (t) { return frames(3, function (i) { return torchT(i, t); }); })
    };
    S.prop.puesto3 = five(function (t) { return miniStallT(t, 1); });
    S.prop.cajas = cratesSprite();
    // el ayuntamiento cambia con el nivel del campamento: carpa, casa de madera, casona de piedra con torre
    S.prop.hall = [0, 1, 2, 3, 4].map(hallT); // carpa, madera reforzada, piedra, piedra con tejado azul y obsidiana
    S.prop.baul = tpl(BAUL, { b: '#3a5a9a', n: '#c8c8d0', y: '#f2c230' });
    S.prop.stable = building({ w: 36, h: 34, top: 2, roofH: 14, wall: '#a8502e', roof: '#5a4030', door: 14, win: [] });
    S.prop.portal = frames(3, portal);
    S.prop.rift = frames(3, riftSprite);
    const BLUE = ['#2a6ac8', '#4aa8ff', '#9fe0ff', '#ffffff'];
    S.prop.wayfire = frames(3, function (i) { return bonfire(i, BLUE); });
    S.prop.wayfireOff = bonfire(0, null);
    S.prop.altar = altar(true); S.prop.altarOff = altar(false);
    S.prop.huerto = [huertoBed(2, 1), huertoBed(2, 2), huertoBed(3, 2)];
    S.prop.tumba = (function () { // tu tumba: una lápida con tu espada clavada delante
      const c = mk(18, 20), x = c.getContext('2d');
      px(x, '#6e6e7a', [[4, 4, 10, 14]]); px(x, '#6e6e7a', [[5, 2, 8, 2], [6, 1, 6, 1]]); px(x, '#9a9aa6', [[4, 4, 1, 13], [5, 2, 7, 1], [6, 1, 5, 1]]); px(x, '#4a4a56', [[13, 5, 1, 13], [4, 17, 10, 1]]);
      px(x, '#c8b0ff', [[8, 5, 2, 7], [6, 7, 6, 2]]); px(x, '#e8dcff', [[8, 5, 1, 2]]);
      px(x, '#5a3a20', [[1, 17, 16, 2]]); px(x, '#3a8040', [[2, 16, 2, 1], [14, 16, 2, 1]]);
      px(x, '#c8c8d0', [[15, 8, 1, 9]]); px(x, '#f2c230', [[14, 10, 3, 1]]); px(x, '#8a5a34', [[15, 6, 1, 2]]);
      return outline(c, OUT);
    })();
    S.prop.redpost = (function () { // estaca con calavera: el borde de una zona roja
      const c = mk(10, 20), x = c.getContext('2d');
      px(x, '#5a3a20', [[4, 8, 2, 12]]); px(x, '#7a5230', [[4, 8, 1, 12]]);
      px(x, '#e8e0d0', [[2, 1, 6, 5], [3, 6, 4, 2]]); px(x, '#b8b0a0', [[7, 2, 1, 4], [3, 7, 4, 1]]); px(x, '#1a1420', [[3, 3, 1, 2], [6, 3, 1, 2], [4, 6, 1, 1], [6, 6, 1, 1]]);
      px(x, '#c83a3a', [[3, 9, 4, 1], [6, 10, 2, 3], [7, 13, 1, 2]]);
      return outline(c, OUT);
    })();
    S.crop = {};
    for (const k in CROPCOL) S.crop[k] = [0, 1, 2].map(function (st) { return cropSprite(k, st); });
    S.prop.den = denSprite();
    S.prop.cave = caveSprite(false);
    S.prop.stairs = caveSprite(true);
    // la cadena de jefes: una entrada de cueva y un altar por jefe (con su color), el trono y la percha de cabezas
    for (const k in G.BOSSES) {
      const col = G.CHAIN_PALS[k].ground[8];
      S.prop['cueva_' + k] = cuevaSprite(col);
      S.prop['invoc_' + k] = frames(2, function (i) { return invocSprite(col, !!G.BOSSES[k].final, i); });
    }
    S.prop.trono = tronoSprite();
    S.prop.trofeos = rackSprite();
    S.trap = [trapSprite(false), trapSprite(true)];
    S.prop.planter = planter();
    S.prop.barrel = tpl(BARREL, WOODP);
    S.prop.crate = tpl(CRATE, WOODP);
    S.prop.anvil = tpl(ANVIL, WOODP);
    S.prop.bench = tpl(BENCH, WOODP);
    S.prop.well = tpl(WELL, WOODP);
    S.prop.sign = tpl(SIGN, Object.assign({}, WOODP, { w: '#e8e0c8' }));
    S.prop.dummy = tpl(DUMMY, { y: '#d8b860', k: '#1a1018', h: '#7a5230', r: '#d84a3a', w: '#f0e8d8' });
    S.chest = tpl(['.oooooooooooo.', 'obbbbbbbbbbbbo', 'obddddddddddbo', 'onnnnnyynnnnno', 'obbbbbyybbbbbo', 'obbbbbbbbbbbbo', 'obdbbbbbbbbdbo', 'obbbbbbbbbbbbo', 'oooooooooooooo'], { b: '#a8703a', d: '#6e4420', y: '#f2c230', n: '#8a8a96' });
    S.chestOpen = tpl(['.oooooooooooo.', 'obbbbbbbbbbbbo', 'okkkkkkkkkkkko', 'okyykkyykkyyko', 'oooooooooooooo', 'obbbbbyybbbbbo', 'obdbbbbbbbbdbo', 'obbbbbbbbbbbbo', 'oooooooooooooo'], { b: '#a8703a', d: '#6e4420', y: '#f2c230', k: '#1a1018' });

    // sombra suave y halos de luz
    S.shadow = mk(32, 12);
    let x = S.shadow.getContext('2d');
    x.fillStyle = 'rgba(8,4,24,0.34)'; x.beginPath(); x.ellipse(16, 6, 15, 5, 0, 0, 6.283); x.fill();
    // 0 fuego, 1 jugador, 2 lava, 3 morado, 4 azul, 5 verde, 6 dorado
    for (const col of [[255, 176, 96], [255, 240, 214], [255, 96, 40], [192, 112, 255], [127, 216, 240], [160, 255, 128], [255, 216, 74]]) {
      const c = mk(64, 64), g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32), rgb = col.join(',');
      gr.addColorStop(0, 'rgba(' + rgb + ',1)'); gr.addColorStop(0.35, 'rgba(' + rgb + ',0.55)'); gr.addColorStop(0.7, 'rgba(' + rgb + ',0.16)'); gr.addColorStop(1, 'rgba(' + rgb + ',0)');
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
      S.glow.push(c);
    }

    // personajes
    // cada enemigo y su versión élite; cada bestia domable tiene además su forma de guarida y su forma mítica
    for (const k in G.ENEMIES) {
      const d = G.ENEMIES[k];
      S.en[k] = d.big ? bossSet(d.big, d.pal) : charSet(d.tpl, d.pal, d.head, !!(d.cust || d.champ)); // custodios y campeones llevan el aspecto de élite
      if (d.en) S.en[k + '_e'] = charSet(d.tpl, d.pal, d.head, true);
    }
    for (const k in G.BEASTS) {
      const d = G.ENEMIES[k];
      S.en[k + '_d'] = charSet(d.tpl, G.BEASTS[k].dpal);
      S.en[k + '_m'] = charSet(d.tpl, { b: '#fff0b0', w: '#ffffff', e: '#c83aa0', y: '#ffd84a' });
    }
    S.ally = {};
    for (const k in G.ALLIES) S.ally[k] = charSet('human', G.ALLIES[k].pal, G.ALLIES[k].head);
    S.npc.tabernera = charSet('human', { h: '#a83a5a', b: '#7a3a5a', d: '#f2c230', l: '#4a3040', s: '#f0c8a0', a: '#f0e8d8' });
    S.npc.mercader = charSet('human', { h: '#f2c230', b: '#c86a2a', d: '#6a3a1a', l: '#5a4a3a', s: '#e8b890', a: '#f0e8d8' }, 'hat');
    S.npc.herrera = charSet('human', { h: '#c0502a', b: '#5a4a40', d: '#2a2020', l: '#4a4a54', s: '#d8a880', a: '#d8a880' });
    S.npc.aldeano = charSet('human', { h: '#8a5a2c', b: '#4a8a6a', d: '#2a4a3a', l: '#5a5040', s: '#e8b890' });
    S.npc.aldeana = charSet('human', { h: '#3a2a20', b: '#a070b0', d: '#f2c230', l: '#6a5a70', s: '#f0c8a0' });
    S.npc.guardia = charSet('human', { h: '#9aa3ad', b: '#c83a3a', d: '#f2c230', l: '#4a4a54', s: '#e8b890', e: '#f0c8a0', a: '#9aa3ad' }, 'helm');
    G.buildPlayerSprite();

    // iconos de interfaz
    G.ui_icons.heart = tpl(HEART, { r: '#e8404a', w: '#ffb0b8' }).toDataURL();
    G.ui_icons.heartEmpty = tpl(HEART, { r: '#3a2434', w: '#3a2434' }).toDataURL();
    G.ui_icons.coin = tpl(COIN, { y: '#f2c230', Y: '#fff0a0', d: '#a87a10' }).toDataURL();
    G.ui_icons.potion = tpl(POTION, { c: '#8a5a2c', g: '#c8e8f0', w: '#ffffff', r: '#e8404a' }).toDataURL();
    G.ui_icons.baul = S.prop.baul.toDataURL();
    G.ui_icons.mat = {};
    for (const k in MATICON) { const c = mk(16, 16); MATICON[k](c.getContext('2d')); G.ui_icons.mat[k] = outline(c, OUT).toDataURL(); }
    G.ui_icons.chest = S.chest.toDataURL();
    G.ui_icons.wayfire = S.prop.wayfire[0].toDataURL();
    G.ui_icons.portal = S.prop.portal[0].toDataURL();
    G.ui_icons.rift = S.prop.rift[0].toDataURL();
    G.ui_icons.den = S.prop.den.toDataURL();
    G.ui_icons.cave = S.prop.cave.toDataURL();
    // iconos de la cadena de jefes: artefactos, trofeos, cabezas (una por jefe y dificultad) y retratos
    const ic16 = function (fn, col, fine) {
      const c = mk(16, 16), cx = c.getContext('2d');
      fn(cx, col);
      outline(c, OUT);
      if (fine) px(cx, fine >= 3 ? '#ffffff' : '#ffd84a', fine >= 2 ? [[13, 1, 1, 3], [12, 2, 3, 1], [2, 12, 1, 1]] : [[13, 1, 1, 3], [12, 2, 3, 1]]);
      return c;
    };
    G.ui_icons.art = {}; G.ui_icons.troph = {}; G.ui_icons.head = {}; G.ui_icons.boss = {}; G.ui_icons.cueva = {}; G.ui_icons.invoc = {};
    S.head = {}; S.headHang = {};
    G.ui_icons.cons = {};
    for (const k in G.CONS) G.ui_icons.cons[k] = consIcon(G.CONS[k].ic[0], G.CONS[k].ic[1]).toDataURL();
    for (const k in G.CAVES) { const a = G.CAVES[k].art; G.ui_icons.art[k] = ic16(ARTICON[a[1]], a[2]).toDataURL(); }
    for (const k in G.TROPHIES) { const t = G.TROPHIES[k]; G.ui_icons.troph[k] = ic16(TROPHICON[t.ic[0]], t.ic[1], t.fine || 0).toDataURL(); }
    const HEAD_BOX = { madre: [10, 10, 40, 36], heraldo: [9, 0, 18, 18], caudillo: [6, 0, 28, 16], yermo: [5, 0, 24, 15], colmena: [8, 2, 42, 40], barquero: [8, 0, 22, 18], sierpe: [16, 1, 30, 18], reinaf: [8, 0, 16, 14] };
    for (const k in G.BOSSES) {
      const src = S.en[k].f[0], b = HEAD_BOX[k] || [0, 0, src.width, Math.round(src.height * 0.55)], sc = Math.min(16 / b[2], 14 / b[3]), w = Math.round(b[2] * sc), h = Math.round(b[3] * sc);
      S.head[k] = []; G.ui_icons.head[k] = []; S.headHang[k] = [];
      for (let t = 0; t < 4; t++) { // 0 bronce, 1 plata, 2 oro, 3 = todavía no la tienes (solo su sombra)
        const c = mk(20, 20), cx = c.getContext('2d'), col = t < 3 ? G.TIERS[t].c : '#3a3444';
        cx.imageSmoothingEnabled = false;
        cx.drawImage(src, b[0], b[1], b[2], b[3], 10 - (w >> 1), 10 - (h >> 1), w, h);
        if (t === 3) { cx.globalCompositeOperation = 'source-in'; cx.fillStyle = '#2a2436'; cx.fillRect(0, 0, 20, 20); cx.globalCompositeOperation = 'source-over'; }
        outline(c, col);
        S.head[k].push(c); G.ui_icons.head[k].push(c.toDataURL());
        if (t === 3) continue;
        // colgada: la cuerda, un sello del color de la dificultad y el cuello cortado
        const g = mk(20, 27), gx = g.getContext('2d'), hx = 10 - (w >> 1), hy = 6;
        gx.imageSmoothingEnabled = false;
        px(gx, '#c8b890', [[9, 0, 2, 7]]); px(gx, '#8a7a5a', [[10, 0, 1, 7]]);
        gx.drawImage(src, b[0], b[1], b[2], b[3], hx, hy, w, h);
        px(gx, '#5a1014', [[7, hy + h - 1, 6, 2]]); px(gx, '#a81c22', [[7, hy + h, 6, 1], [8, hy + h + 1, 1, 2], [11, hy + h + 1, 1, 3], [10, hy + h + 1, 1, 1]]);
        outline(g, OUT);
        px(gx, tint(col, -0.4), [[8, 3, 4, 4]]); px(gx, col, [[8, 3, 4, 3]]); px(gx, tint(col, 0.5), [[8, 3, 2, 1]]);
        S.headHang[k].push(g);
      }
      G.ui_icons.boss[k] = src.toDataURL();
      G.ui_icons.cueva[k] = S.prop['cueva_' + k].toDataURL();
      G.ui_icons.invoc[k] = S.prop['invoc_' + k][0].toDataURL();
    }
    G.ui_icons.hall = S.prop.hall.map(function (c) { return c.toDataURL(); });
    // cómo se ve cada edificio en cada escalón, para el ayuntamiento
    const url = function (c) { return c.toDataURL(); };
    G.ui_icons.build = {
      muralla: [0, 1, 2, 3, 4].map(function (l) { return url(wallIcon(l)); }),
      torres: [url(wallIcon(0))].concat(S.prop.torre.map(function (f) { return url(f[0]); })),
      fragua: S.prop.forge.map(function (f) { return url(f[0]); }),
      mercado: S.prop.stall.map(url),
      taberna: S.prop.taberna.map(function (v, t) { return url(v[[0, 1, 3, 4][t]]); })
    };
  };
})();
