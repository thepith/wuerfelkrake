/* Würfelameise – Töne, im Browser erzeugt, ohne Audiodateien */
window.WKSound = (function () {
  'use strict';
  let on = false, ac = null, out = null, noise = null;
  /* iOS gibt Ton erst nach einer Berührung frei: wird bei jedem Tippen aufgerufen */
  function unlock() {
    if (!on) return;
    try {
      if (!ac) {
        if (navigator.audioSession) navigator.audioSession.type = 'ambient'; // laufende Musik nicht unterbrechen
        ac = new (window.AudioContext || window.webkitAudioContext)();
        out = ac.createGain(); out.gain.value = 0.5; out.connect(ac.destination);
        noise = ac.createBuffer(1, ac.sampleRate * 0.1, ac.sampleRate);
        const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ac.state !== 'running') ac.resume();
    } catch (e) { ac = null; }
  }
  function tone(f, at, len, vol, type, to) {
    const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.02);
  }
  function knock(f, at, len, vol) { // Holzklacken
    const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 5; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(b).connect(g).connect(out); s.start(t); s.stop(t + len);
  }
  const S = {
    roll: v => { let t = 0; for (let i = 0; i < 8; i++) { knock(900 + Math.random() * 1600, t, 0.05, v * (1.5 - i * 0.12)); t += 0.03 + i * 0.008 + Math.random() * 0.02; } },
    pick: v => { knock(1500, 0, 0.05, v * 1.4); tone(420, 0, 0.07, v * 0.25, 'triangle'); },
    mark: v => { tone(620, 0, 0.09, v * 0.35, 'triangle'); tone(830, 0.06, 0.12, v * 0.3, 'triangle'); },
    bonus: v => [660, 830, 990, 1320].forEach((f, i) => tone(f, 0.08 + i * 0.07, 0.18, v * 0.3, 'triangle')),
    turn: v => { tone(523, 0.05, 0.16, v * 0.35); tone(784, 0.19, 0.26, v * 0.35); },
    win: v => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.12, 0.4, v * 0.35, 'triangle')),
    end: v => [659, 587, 523].forEach((f, i) => tone(f, i * 0.16, 0.35, v * 0.3, 'triangle'))
  };
  return {
    set(x) { on = x; if (on) unlock(); else if (ac) ac.suspend(); }, unlock,
    play(name, vol) { if (on && ac && ac.state === 'running' && !document.hidden) { try { S[name](vol || 0.6); } catch (e) { /* ohne Ton weiterspielen */ } } }
  };
})();
