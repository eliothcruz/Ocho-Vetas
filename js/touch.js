'use strict';
// ============================================================
// CELULAR: controles táctiles. Aparecen al tocar la pantalla y se quitan al mover el mouse,
// así una laptop con pantalla táctil se puede jugar de las dos formas.
// on = el equipo tiene pantalla táctil. using = ahora mismo se está jugando con los dedos.
// Mitad izquierda = palanca para moverte. Mitad derecha = palanca para apuntar; mientras la tocas, atacas.
// Un toque corto del lado derecho apunta solo al enemigo más cercano.
// ============================================================
(function () {
  const T = G.touch = { on: false, using: false, move: null, aim: null, last: 0, lastTouch: -9999 };
  const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0 || /[?&]touch\b/.test(location.search);
  // Teléfonos y tabletas: no tienen mouse ni nada parecido, así que nunca se regresa al modo de mouse.
  const onlyTouch = isTouch && window.matchMedia && !matchMedia('(any-pointer: fine)').matches;
  const R = 46; // radio de las palancas, en pixeles de pantalla

  // Hacia dónde apunta el personaje. mx, my = hacia dónde se mueve.
  T.aimAngle = function (mx, my) {
    const P = G.P;
    if (T.aim) {
      if (T.aim.mag > 0.35) return (T.last = T.aim.ang);
      let best = null, bd = 170;
      for (const e of G.active) { if (e.dead || e.def.neutral) continue; const d = Math.hypot(e.x - P.x, e.y - P.y); if (d < bd) { bd = d; best = e; } }
      if (best) T.last = Math.atan2(best.y - 3 - P.y, best.x - P.x);
      return T.last;
    }
    if (mx || my) T.last = Math.atan2(my, mx);
    return T.last;
  };

  T.init = function () {
    if (!isTouch) return;
    T.on = true;
    const mk = function (id, html, cls) { const d = document.createElement('div'); d.id = id; d.className = cls || ''; d.innerHTML = html || ''; document.body.appendChild(d); return d; };
    const sl = mk('tc-l', '<i></i>', 'stick'), sr = mk('tc-r', '<i></i>', 'stick');
    const bDash = mk('tb-dash', 'Esquivar', 'tbtn'), bE = mk('tb-e', '', 'tbtn hidden'), bClose = mk('tb-close', '✕ Cerrar', 'tbtn hidden');
    const bar = mk('tb-bar', '<div data-a="inv">Mochila</div><div data-a="codex">Códice</div><div data-a="help">Manual</div>');
    mk('rot', 'Gira tu teléfono: se juega mejor acostado', 'hidden');
    const I = G.input;
    const place = function (el, t) { el.style.left = (t.cx - R) + 'px'; el.style.top = (t.cy - R) + 'px'; el.firstChild.style.transform = 'translate(' + t.dx + 'px,' + t.dy + 'px)'; el.classList.add('show'); };
    const setStick = function (t, x, y) {
      let dx = x - t.cx, dy = y - t.cy;
      const d = Math.hypot(dx, dy);
      if (d > R) { dx = dx / d * R; dy = dy / d * R; }
      t.dx = dx; t.dy = dy; t.mag = Math.min(1, d / R); t.ang = Math.atan2(dy, dx);
    };
    const sync = function () {
      const m = T.move;
      if (m && m.mag > 0.2) { I.ax = Math.cos(m.ang); I.ay = Math.sin(m.ang); } else { I.ax = 0; I.ay = 0; }
      I.mouseDown = !!T.aim;
      if (m) place(sl, m); else sl.classList.remove('show');
      if (T.aim) place(sr, T.aim); else sr.classList.remove('show');
    };
    const free = function (el) { return el === G.cv || el === document.body || el === sl || el === sr; }; // toques sobre el juego, no sobre un botón
    const setUsing = function (v) { if (T.using !== v) { T.using = v; document.body.classList.toggle('touch', v); if (!v) { T.move = null; T.aim = null; sync(); G.$('tip').classList.remove('sheet'); } } };
    document.addEventListener('touchstart', function () { T.lastTouch = performance.now(); setUsing(true); }, true);
    // el navegador inventa un movimiento de mouse al soltar el dedo: se cuenta el tiempo desde ahí, no desde que empezó el toque
    for (const ev of ['touchmove', 'touchend', 'touchcancel']) document.addEventListener(ev, function () { T.lastTouch = performance.now(); }, true);
    if (onlyTouch) setUsing(true);
    // un movimiento de mouse de verdad (no el que el navegador inventa tras un toque) regresa al modo de mouse
    addEventListener('mousemove', function () { if (!onlyTouch && T.using && performance.now() - T.lastTouch > 1200) setUsing(false); });
    document.addEventListener('touchstart', function (ev) {
      if (!free(ev.target)) return;
      ev.preventDefault();
      if (G.ui.open || G.P.dead) return;
      for (const c of ev.changedTouches) {
        const t = { id: c.identifier, cx: c.clientX, cy: c.clientY, dx: 0, dy: 0, mag: 0, ang: 0 };
        if (c.clientX < innerWidth * 0.5) { if (!T.move) T.move = t; } else if (!T.aim) T.aim = t;
      }
      sync();
    }, { passive: false });
    document.addEventListener('touchmove', function (ev) {
      for (const c of ev.changedTouches) {
        if (T.move && c.identifier === T.move.id) setStick(T.move, c.clientX, c.clientY);
        else if (T.aim && c.identifier === T.aim.id) setStick(T.aim, c.clientX, c.clientY);
        else continue;
        ev.preventDefault();
      }
      sync();
    }, { passive: false });
    const end = function (ev) {
      for (const c of ev.changedTouches) {
        if (T.move && c.identifier === T.move.id) T.move = null;
        if (T.aim && c.identifier === T.aim.id) T.aim = null;
      }
      sync();
    };
    document.addEventListener('touchend', end);
    document.addEventListener('touchcancel', end);
    // botones
    const tap = function (el, fn, up) {
      el.addEventListener('touchstart', function (ev) { ev.preventDefault(); ev.stopPropagation(); fn(ev); }, { passive: false });
      if (up) { el.addEventListener('touchend', up); el.addEventListener('touchcancel', up); }
      el.addEventListener('click', fn); // para probar con mouse
    };
    tap(bDash, function () { I.dash = true; });
    tap(bE, function () { if (!G.ui.open) { G.interact(); I.keys.e = true; } }, function () { I.keys.e = false; });
    tap(bClose, function () { G.ui.close(); G.ui.bigMap = false; });
    tap(bar, function (ev) { const a = ev.target.dataset.a; if (a && G.started) G.ui.toggle(a); });
    tap(G.$('pslot'), function () { G.usePotion(); });
    tap(G.$('guia'), function () { G.$('guia').classList.toggle('open'); });
    for (let i = 0; i < G.BAR_N; i++) tap(G.$('c' + i), function () { G.useBar(i); });
    tap(G.$('mslot'), function () { G.toggleMount(); });
    tap(G.$('mini'), function () { G.ui.bigMap = !G.ui.bigMap; });
    // lo que cambia con el juego: el botón de acción y el de cerrar
    let lastLabel = null;
    T.update = function () {
      const open = !!G.ui.open, lab = !open && G.near && !G.P.dead ? G.near.label : '';
      if (lab !== lastLabel) { lastLabel = lab; bE.textContent = lab; bE.classList.toggle('hidden', !lab); }
      bClose.classList.toggle('hidden', !(open && G.started) && !G.ui.bigMap);
      bDash.classList.toggle('hidden', open);
      bar.classList.toggle('hidden', open || !G.started);
      G.$('rot').classList.toggle('hidden', innerWidth >= innerHeight);
      if (open && (T.move || T.aim)) { T.move = null; T.aim = null; sync(); }
    };
  };
  T.update = function () {};
})();
