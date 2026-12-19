'use strict';
// ============================================================
// SONIDO: efectos y música hechos con osciladores, sin archivos externos.
// El navegador solo deja sonar después del primer clic o tecla. Con N se apaga y se enciende.
// ============================================================
(function () {
  let ac = null, master = null, music = null, noiseBuf = null;
  const last = {};

  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { ac = new AC(); } catch (err) { ac = null; return; }
    master = ac.createGain(); master.gain.value = G.opts.mute ? 0 : 0.5; master.connect(ac.destination);
    music = ac.createGain(); music.gain.value = 0.22; music.connect(master);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  addEventListener('mousedown', init);
  addEventListener('keydown', init);
  addEventListener('touchstart', init);

  // Una nota: frecuencia, duración, forma de onda, volumen, cuánto sube o baja el tono, retraso.
  function tone(freq, dur, type, vol, slide, delay, out, attack) {
    const t = ac.currentTime + (delay || 0), o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'triangle';
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.linearRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + (attack || 0.008));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(out || master);
    o.start(t); o.stop(t + dur + 0.02);
  }
  // Un soplido de ruido (golpes, cortes): duración, volumen y qué tan agudo.
  function noise(dur, vol, hp, delay) {
    const t = ac.currentTime + (delay || 0), s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; f.type = 'highpass'; f.frequency.value = hp || 800;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(master);
    s.start(t); s.stop(t + dur + 0.02);
  }
  function arp(notes, gap, type, vol) { notes.forEach(function (n, i) { tone(n, 0.16, type || 'triangle', vol || 0.12, 0, i * gap); }); }

  const SFX = {
    swing: function () { noise(0.09, 0.1, 2200); },
    shoot: function () { tone(540, 0.08, 'triangle', 0.1, -220); },
    hit: function () { noise(0.05, 0.13, 700); tone(170, 0.06, 'square', 0.06, -70); },
    crit: function () { tone(880, 0.13, 'square', 0.1, 420); noise(0.09, 0.16, 500); },
    kill: function () { tone(230, 0.17, 'sawtooth', 0.07, -160); },
    hurt: function () { tone(150, 0.2, 'sawtooth', 0.14, -80); noise(0.08, 0.1, 300); },
    block: function () { tone(720, 0.07, 'square', 0.09, -120); },
    pickup: function () { tone(660, 0.07, 'triangle', 0.11, 240); },
    rare: function () { arp([660, 880, 1320], 0.07, 'triangle', 0.13); },
    chest: function () { arp([392, 523, 659], 0.08, 'square', 0.07); },
    level: function () { arp([523, 659, 784, 1047], 0.09, 'triangle', 0.14); },
    ui: function () { tone(440, 0.04, 'triangle', 0.05); },
    chop: function () { noise(0.06, 0.15, 350); tone(120, 0.05, 'square', 0.05, -40); },
    craft: function () { arp([330, 440], 0.08, 'triangle', 0.1); },
    travel: function () { tone(300, 0.4, 'sine', 0.12, 900); noise(0.3, 0.05, 3000); },
    mount: function () { tone(260, 0.1, 'triangle', 0.1, 120); tone(390, 0.1, 'triangle', 0.1, 0, 0.09); }
  };
  G.sfx = function (name) {
    if (!ac || G.opts.mute || !SFX[name]) return;
    const now = ac.currentTime;
    if (now - (last[name] || 0) < 0.045) return; // que no se encimen cien golpes a la vez
    last[name] = now;
    SFX[name]();
  };
  G.audioMute = function () { if (master) master.gain.value = G.opts.mute ? 0 : 0.5; };

  // --- música: notas sueltas en la escala de la zona; más viva si hay pelea ---
  const SCALES = [[0, 2, 4, 7, 9, 12], [0, 2, 4, 7, 9, 12], [0, 3, 5, 7, 10, 12], [0, 2, 3, 7, 8, 12], [0, 1, 5, 7, 8, 12]];
  const ROOTS = [[220, 196, 174.6, 155.6, 146.8], [185, 164.8, 155.6, 138.6, 130.8]];
  let nextT = 1.5, beat = 0, deg = 2;
  G.updateAudio = function (dt) {
    if (!ac || G.opts.mute || ac.state !== 'running') return;
    nextT -= dt;
    if (nextT > 0) return;
    const P = G.P, z = Math.ceil(G.levelAt(P.x, P.y) / 2), sc = G.wi ? [0, 2, 4, 6, 8, 10] : SCALES[z], root = ROOTS[Math.min(G.wi, 1)][z] * (G.wi === 2 ? 0.75 : 1);
    let fight = false;
    for (const e of G.active) if (e.aggro && !e.dead) { fight = true; break; }
    nextT = fight ? 0.32 : 0.62 + Math.random() * 0.25;
    beat++;
    deg = G.clamp(deg + ((Math.random() * 3) | 0) - 1, 0, sc.length - 1);
    const f = root * Math.pow(2, sc[deg] / 12) * (G.nightK > 0.5 ? 1 : 2);
    if (fight || Math.random() < 0.8) tone(f, fight ? 0.35 : 1.1, 'triangle', 0.5, 0, 0, music, fight ? 0.01 : 0.08);
    if (beat % 4 === 0) tone(root / 2, fight ? 0.5 : 1.8, 'sine', 0.7, 0, 0, music, 0.05);
    if (fight && beat % 2 === 0) noise(0.04, 0.05, 4000);
  };
})();
