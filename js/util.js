'use strict';
// Espacio global del juego. Todos los archivos cuelgan sus cosas de G.
var G = {};

// Generador de números aleatorios con semilla (mulberry32).
G.rngFrom = function (seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

// Hash determinista de una casilla: mismo (x, y, semilla) => mismo número entre 0 y 1.
G.hash2 = function (x, y, s) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
};

// Ruido suave para generar el terreno.
G.noise = function (x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = G.hash2(xi, yi, s), b = G.hash2(xi + 1, yi, s), c = G.hash2(xi, yi + 1, s), d = G.hash2(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
G.fbm = function (x, y, s) {
  return G.noise(x, y, s) * 0.6 + G.noise(x * 2.1, y * 2.1, s + 7) * 0.3 + G.noise(x * 4.3, y * 4.3, s + 13) * 0.1;
};

G.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
G.pick = function (a) { return a[(Math.random() * a.length) | 0]; };
// Elige un índice según pesos. rnd es opcional (para usar semilla).
G.wpick = function (w, rnd) {
  let t = 0;
  for (const x of w) t += x;
  let r = (rnd ? rnd() : Math.random()) * t;
  for (let i = 0; i < w.length; i++) { r -= w[i]; if (r < 0) return i; }
  return w.length - 1;
};
G.fmt = function (n) { return Math.round(n).toLocaleString('es-MX'); };
