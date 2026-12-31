/* Würfelkrake – Spielregeln und Computergegner, ohne Oberfläche */
(function (root) {
  'use strict';
  const COLORS = ['koralle', 'muschel', 'tang', 'krebs', 'tinte'];
  const DICE = [...COLORS, 'perle'];

  // Blatt „Riff“. Boni: r = Nachwürfeln, x = Extrawürfel, s = Schatz, Farbname = freies Feld
  const RIFF = {
    id: 'riff', name: 'Riff',
    koralle: {
      rows: [[3, 6, 1, 4, 2, 5], [5, 2, 4, 6, 1], [1, 3, 6, 2]],
      pts: [2, 5, 9],
      bonus: [[null, null, null, null, null, null], [null, 'r', null, 'x', null], ['krebs', 'tinte', 'tang', 'muschel']]
    },
    muschel: { pts: [0, 4, 9, 15, 22, 30, 40], bonus: ['tang', 'r', 's', 'x', 'tinte', 'koralle'] },
    tang: { pts: [0, 1, 3, 5, 8, 11, 15, 20, 26, 33, 41], bonus: [null, null, 'r', null, 'krebs', null, 'x', 'koralle', null, 's'] },
    krebs: { factor: 2, bonus: ['r', 'muschel', 'x', 's', 'tang'] },
    tinte: { len: 7, bonus: [null, 'r', null, 'koralle', 'x', 's', 'muschel'] }
  };
  const ROUND_GIFT = ['r', 'x', 'r', 'frei', 'x', null];
  const roundsFor = n => (n <= 2 ? 6 : 5);

  const newSheet = () => ({ koralle: RIFF.koralle.rows.map(r => r.map(() => 0)), muschel: [0, 0, 0, 0, 0, 0], tang: [], krebs: [], tinte: [] });

  /* Gültige Felder für Farbe c und Wert v (v = 0: beliebiger Wert) */
  function spots(sh, c, v) {
    const out = [];
    if (c === 'koralle') {
      RIFF.koralle.rows.forEach((row, r) => row.forEach((n, i) => {
        if (sh.koralle[r][i] || (v && n !== v)) return;
        if (r && !(sh.koralle[r - 1][i] && sh.koralle[r - 1][i + 1])) return;
        out.push({ c, v: n, r, i });
      }));
      return out;
    }
    for (const n of v ? [v] : [1, 2, 3, 4, 5, 6]) {
      if (c === 'muschel') { if (sh.muschel[n - 1] < 2) out.push({ c, v: n, i: n - 1 }); }
      else if (c === 'tang') {
        const k = sh.tang.length;
        if (k >= 10) continue;
        const last = sh.tang[k - 1];
        if (k && (k % 2 ? n < last : n > last)) continue; // 2., 4., … Feld: Flut
        out.push({ c, v: n, i: k });
      } else if (c === 'krebs') { if (sh.krebs.length < 10) out.push({ c, v: n, i: sh.krebs.length }); }
      else if (sh.tinte.length < RIFF.tinte.len) out.push({ c, v: n, i: sh.tinte.length });
    }
    return out;
  }
  const spotsForDie = (sh, d) => (d.c === 'perle' ? COLORS : [d.c]).flatMap(c => spots(sh, c, d.v));

  function mark(sh, s) { // trägt ein, gibt Bonus zurück
    if (s.c === 'koralle') { sh.koralle[s.r][s.i] = 1; return RIFF.koralle.bonus[s.r][s.i]; }
    if (s.c === 'muschel') { sh.muschel[s.i]++; return sh.muschel[s.i] === 2 ? RIFF.muschel.bonus[s.i] : null; }
    sh[s.c].push(s.v);
    const n = sh[s.c].length;
    if (s.c === 'krebs') return n % 2 ? null : RIFF.krebs.bonus[n / 2 - 1];
    return RIFF[s.c].bonus[n - 1];
  }

  function score(p) {
    const sh = p.sheet, o = {};
    o.koralle = sh.koralle.reduce((a, r, k) => a + r.filter(Boolean).length * RIFF.koralle.pts[k], 0);
    o.muschel = RIFF.muschel.pts[sh.muschel.filter(n => n === 2).length];
    o.tang = RIFF.tang.pts[sh.tang.length];
    o.krebs = 0;
    for (let i = 0; i + 1 < sh.krebs.length; i += 2) o.krebs += RIFF.krebs.factor * Math.abs(sh.krebs[i] - sh.krebs[i + 1]);
    o.tinte = sh.tinte.reduce((a, v, i) => a + v * (i && sh.tinte[i - 1] === v ? 2 : 1), 0);
    o.schatz = p.s * 2 * COLORS.filter(c => o[c] >= 12).length;
    o.total = COLORS.reduce((a, c) => a + o[c], 0) + o.schatz;
    return o;
  }

  function newGame(opponents) {
    const names = ['Du', 'Koralla', 'Toni', 'Blubb'];
    const n = opponents + 1;
    const g = {
      v: 1, sheetId: 'riff', round: 0, rounds: roundsFor(n), active: 0, cur: 0, phase: 'roll', picks: 0, solo: n === 1,
      players: names.slice(0, n).map((name, i) => ({ name, ai: i > 0, sheet: newSheet(), r: 0, x: 0, s: 0 })),
      dice: DICE.map(c => ({ c, v: 0, at: 'pool' })), pending: [], used: [], queue: []
    };
    startRound(g);
    return g;
  }
  function startRound(g) {
    const gift = ROUND_GIFT[g.round];
    g.gifts = gift === 'frei' ? g.players.map(() => true) : null;
    if (gift && gift !== 'frei') g.players.forEach(p => p[gift]++);
    g.active = 0;
    startTurn(g);
  }
  function startTurn(g) {
    g.cur = g.active; g.picks = 0; g.used = []; g.phase = 'roll';
    g.dice.forEach(d => { d.v = 0; d.at = 'pool'; });
    if (g.gifts && g.gifts[g.cur]) { g.gifts[g.cur] = false; g.pending.push('frei'); }
  }
  const roll = (g, rng) => g.dice.forEach(d => { if (d.at === 'pool') d.v = 1 + Math.floor(rng() * 6); });

  function gain(g, b) {
    const p = g.players[g.cur];
    if (!b) return;
    if (b === 'r' || b === 'x' || b === 's') p[b]++;
    else g.pending.push(b);
  }
  function cleanPending(g) { // Boni ohne freies Feld verfallen
    while (g.pending.length && !bonusSpots(g).length) g.pending.shift();
  }
  function bonusSpots(g) {
    const b = g.pending[0], sh = g.players[g.cur].sheet;
    return b ? (b === 'frei' ? COLORS : [b]).flatMap(c => spots(sh, c, 0)) : [];
  }

  /* Alle möglichen Aktionen der Person, die gerade entscheidet */
  function legal(g) {
    if (g.phase === 'over') return [];
    if (g.pending.length) return bonusSpots(g).map(s => ({ t: 'bonus', s }));
    const p = g.players[g.cur], out = [];
    if (g.phase === 'roll') return [{ t: 'roll' }];
    g.dice.forEach((d, k) => {
      const ok = g.phase === 'pick' ? d.at === 'pool' : g.phase === 'passive' ? d.at === 'tray' : p.x > 0 && !g.used.includes(k);
      if (ok) spotsForDie(p.sheet, d).forEach(s => out.push({ t: 'die', k, s }));
    });
    if (g.phase === 'pick' && p.r > 0) out.push({ t: 'reroll' });
    if (g.phase === 'extra' || !out.some(a => a.t === 'die')) out.push({ t: 'pass' });
    return out;
  }

  function apply(g, a, rng) {
    rng = rng || Math.random;
    const p = g.players[g.cur];
    if (a.t === 'roll') { roll(g, rng); g.phase = 'pick'; return; }
    if (a.t === 'reroll') { p.r--; roll(g, rng); return; }
    if (a.t === 'bonus') { g.pending.shift(); gain(g, mark(p.sheet, a.s)); }
    else if (a.t === 'die') {
      const d = g.dice[a.k];
      if (g.phase === 'pick') {
        g.dice.forEach(e => { if (e !== d && e.at === 'pool' && e.v < d.v) e.at = 'tray'; });
        d.at = 'arm'; d.n = g.picks; g.picks++;
        g.step = 'picked';
      } else if (g.phase === 'passive') g.step = 'passived';
      else { p.x--; g.used.push(a.k); g.step = 'extraed'; }
      gain(g, mark(p.sheet, a.s));
    } else if (a.t === 'pass') {
      if (g.phase === 'pick') { g.picks++; g.step = 'picked'; }
      else if (g.phase === 'passive') g.step = 'passived';
      else g.step = 'done';
    }
    cleanPending(g);
    if (!g.pending.length) advance(g, rng);
  }

  function advance(g, rng) {
    const st = g.step; g.step = null;
    if (!st) return;
    if (st === 'picked') {
      if (g.picks < 3 && g.dice.some(d => d.at === 'pool')) { g.phase = 'roll'; return; }
      g.dice.forEach(d => { if (d.at === 'pool') d.at = 'tray'; });
      return toExtra(g, rng);
    }
    if (st === 'passived' || st === 'extraed') return toExtra(g, rng);
    // Entscheidung der aktuellen Person ist fertig: nächste Person am Tablett
    if (g.cur === g.active && !g.inPassive) {
      g.inPassive = true;
      if (g.solo) {
        g.dice.forEach(d => { d.at = 'pool'; }); roll(g, rng);
        const order = g.dice.map((d, k) => k).sort((a, b) => g.dice[a].v - g.dice[b].v);
        order.forEach((k, i) => { g.dice[k].at = i < 3 ? 'tray' : 'away'; });
        g.queue = [0];
      } else g.queue = g.players.map((_, i) => (g.active + i) % g.players.length).slice(1);
    }
    if (g.queue.length) { g.cur = g.queue.shift(); g.used = []; g.phase = 'passive'; return; }
    g.inPassive = false;
    if (++g.active < g.players.length) return startTurn(g);
    if (++g.round < g.rounds) return startRound(g);
    g.phase = 'over';
  }
  function toExtra(g, rng) {
    g.phase = 'extra';
    if (!legal(g).some(a => a.t === 'die')) { g.step = 'done'; advance(g, rng); }
  }

  /* ---------- Computergegner ---------- */
  const W = { r: 2.2, x: 4.2 };
  const bonusWorth = (b, left) => (!b ? 0 : b === 's' ? 6.5 : b === 'r' ? W.r * left : b === 'x' ? W.x : b === 'frei' ? 6 : 5);
  function potential(p, left) { // left: Anteil der Partie, der noch kommt (0..1)
    const sh = p.sheet, o = score(p);
    let v = o.total - o.schatz + p.s * 6.5 + p.r * W.r * Math.min(1, left * 2) + p.x * W.x * (left > 0 ? 1 : 0.6);
    RIFF.koralle.rows.forEach((row, r) => { if (r) row.forEach((n, i) => {
      if (sh.koralle[r][i]) return;
      const have = sh.koralle[r - 1][i] + sh.koralle[r - 1][i + 1];
      v += left * have * have * 0.22 * (RIFF.koralle.pts[r] + bonusWorth(RIFF.koralle.bonus[r][i], 1));
    }); });
    sh.muschel.forEach((n, i) => { if (n === 1) v += Math.min(1, left * 1.6) * (3 + bonusWorth(RIFF.muschel.bonus[i], 1) * 0.35); });
    const k = sh.tang.length;
    if (k && k < 10) { const l = sh.tang[k - 1], free = k % 2 ? 7 - l : l; v += left * (free - 3.5) * 1.1; }
    [['tang', 10], ['tinte', RIFF.tinte.len]].forEach(([c, len]) => {
      for (let i = sh[c].length, f = 0.45; i < len; i++, f *= 0.55) v += left * f * bonusWorth(RIFF[c].bonus[i], 1);
    });
    if (sh.krebs.length % 2) {
      const l = sh.krebs[sh.krebs.length - 1];
      v += Math.min(1, left * 1.6) * (RIFF.krebs.factor * (Math.max(l - 1, 6 - l) - 1.3) + 0.35 * bonusWorth(RIFF.krebs.bonus[(sh.krebs.length - 1) / 2], 1));
    }
    v -= left * sh.tinte.length * 3.2; // Plätze sind knapp
    return v;
  }
  function decide(g) {
    const acts = legal(g);
    if (acts.length === 1) return acts[0];
    const p = g.players[g.cur], left = 1 - (g.round + (g.active + 1) / g.players.length * 0.9) / g.rounds;
    const base = potential(p, left);
    let best = null, bv = -1e9;
    for (const a of acts) {
      let v;
      if (a.t === 'reroll' || a.t === 'pass') continue;
      const q = { r: p.r, x: p.x, s: p.s, sheet: JSON.parse(JSON.stringify(p.sheet)) };
      const b = mark(q.sheet, a.s);
      let extra = 0;
      if (b === 'r' || b === 'x' || b === 's') q[b]++; else extra = bonusWorth(b, 1);
      v = potential(q, left) + extra - base + ((p.bias && p.bias[a.s.c]) || 0); // bias: nur für Balance-Tests
      if (a.t === 'die' && g.phase === 'pick' && g.picks < 2) {
        const pool = g.dice.filter((d, k) => d.at === 'pool' && k !== a.k);
        const lost = pool.filter(d => d.v < g.dice[a.k].v).length;
        v -= lost * (pool.length <= 2 ? 1.9 : 1.1);
        if (pool.length && lost === pool.length) v -= 3 * (2 - g.picks);
      }
      if (v > bv) { bv = v; best = a; }
    }
    if (!g.pending.length && g.phase === 'pick' && p.r > 0 && bv < (left < 0.2 ? 5 : 3.2)) return { t: 'reroll' };
    if (g.phase === 'extra' && acts.some(a => a.t === 'pass') && bv < (left < 0.12 ? 0.1 : 5)) return { t: 'pass' };
    return best || acts[acts.length - 1];
  }

  root.WK = { COLORS, DICE, RIFF, newGame, legal, apply, decide, score, spots, spotsForDie, bonusSpots };
  if (typeof module !== 'undefined') module.exports = root.WK;
})(typeof window !== 'undefined' ? window : globalThis);
