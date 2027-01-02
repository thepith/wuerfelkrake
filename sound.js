/* Würfelameise – Töne, im Browser erzeugt, ohne Audiodateien */
window.WKSound = (function () {
  'use strict';
  let on = false, ac = null, out = null, noise = null, seen = null;
  const live = new Set(); // laufende Klänge, damit keiner hängen bleiben kann
  function cut(n) { live.delete(n); clearTimeout(n.timer); try { n.src.onended = null; n.src.stop(); } catch (e) { /* schon beendet */ } try { n.src.disconnect(); n.g.disconnect(); } catch (e) { /* schon getrennt */ } }
  const hush = () => { for (const n of [...live]) cut(n); };
  /* Ende doppelt absichern: über die Audio-Uhr und über die normale Uhr, falls die Audio-Uhr stehen bleibt */
  function keep(src, g, end) { const n = { src, g }; live.add(n); src.onended = () => cut(n); n.timer = setTimeout(() => cut(n), (end - ac.currentTime) * 1000 + 250); }
  function drop() { hush(); const old = ac; ac = null; seen = null; if (old) try { old.close().catch(() => {}); } catch (e) { /* egal */ } }
  /* iOS kann nach Anruf, Sperren oder App-Wechsel „running“ melden, obwohl die Uhr steht. Dann neu anlegen. */
  function stuck() {
    if (!ac || ac.state !== 'running') { seen = null; return false; }
    const now = performance.now(), was = seen;
    if (was && was.ac === ac && was.t === ac.currentTime) return now - was.now > 400;
    seen = { ac, t: ac.currentTime, now }; return false;
  }
  /* iOS gibt Ton erst nach einer Berührung frei: wird bei jedem Tippen aufgerufen */
  function unlock() {
    if (!on) return;
    try {
      if (ac && (ac.state === 'closed' || stuck())) drop();
      if (!ac) {
        if (navigator.audioSession) navigator.audioSession.type = 'ambient'; // laufende Musik nicht unterbrechen
        ac = new (window.AudioContext || window.webkitAudioContext)();
        out = ac.createGain(); out.gain.value = 0.5; out.connect(ac.destination);
        noise = ac.createBuffer(1, ac.sampleRate * 0.1, ac.sampleRate);
        const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ac.state !== 'running') { hush(); const p = ac.resume(); if (p && p.catch) p.catch(() => {}); }
    } catch (e) { ac = null; }
  }
  /* Beim Verlassen der App alles beenden, sonst friert ein Ton ein und klingt später weiter */
  const away = () => { hush(); if (ac && ac.state === 'running') try { ac.suspend().catch(() => {}); } catch (e) { /* egal */ } };
  document.addEventListener('visibilitychange', () => { if (document.hidden) away(); else unlock(); });
  window.addEventListener('pagehide', away);
  function tone(f, at, len, vol, type, to) {
    const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + len + 0.02); keep(o, g, t + len + 0.02);
  }
  function knock(f, at, len, vol) { // Holzklacken
    const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 5; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(b).connect(g).connect(out); s.start(t); s.stop(t + len); keep(s, g, t + len);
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
    set(x) { on = x; if (on) unlock(); else drop(); }, unlock,
    play(name, vol) { if (stuck()) { drop(); return; } if (on && ac && ac.state === 'running' && !document.hidden) { try { S[name](vol || 0.6); } catch (e) { /* ohne Ton weiterspielen */ } } }
  };
})();
