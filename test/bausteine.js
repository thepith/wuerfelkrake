// node test/bausteine.js: Regeln der Bausteine ab Version 20, von Hand nachgerechnet
const W = require('../game.js'), P = require('./probe.js'), assert = require('assert'), eq = assert.deepStrictEqual;
const area = (b, id) => W.areaOf(b, id), fresh = b => W.newSheet(b), pts = (b, id, sh) => W.score(b, { sheet: sh }).areas[id];
let n = 0; const t = (name, f) => { f(); n++; console.log('ok', name); };
const put = (b, sh, c, s) => W.mark(b, sh, { c, ...s });
/* Partie mit Solo-Ablauf und gesetzten Würfeln in einer Auswahl */
function pos(b, vals, phase, at) { const g = W.newGame(1, b, 0); g.pending = []; g.giftQ = []; g.cur = 0; g.players.forEach(p => Object.assign(p, { r: 0, x: 0, s: 0, w: 0, b: 0, j: [], h: 0, t: {} })); g.phase = phase || 'pick'; g.dice.forEach((d, i) => { d.v = vals[i]; d.at = at ? at[i] : 'pool'; }); return g; }
const die = (g, k, c) => W.legal(g).filter(a => a.t === 'die' && a.k === k && a.s.c === c);

t('Prüfung: beide Probeblätter gültig, Fehler werden gemeldet', () => {
  eq(W.check(P.A), []); eq(W.check(P.B), []);
  const bad = (B, id, o) => { const b = JSON.parse(JSON.stringify(B)); Object.assign(area(b, id), o); assert(W.check(b).length, JSON.stringify(o)); };
  bad(P.A, 'ernte', { rowDice: ['x'] }); bad(P.A, 'kreise', { rowByPick: true }); bad(P.A, 'wurf', { passiveCells: [[1]] }); bad(P.A, 'wahl', { score: 'count', points: [1, 2, 3, 4, 5, 6] }); bad(P.A, 'paare', { factors: [1] }); bad(P.A, 'wirkung', { effects: { 2: { points: 'x' } } });
  bad(P.B, 'bruecke', { sides: [] }); bad(P.B, 'sprung', { points: [1] }); bad(P.B, 'zeilen', { lanes: [{ sign: 3 }] }); bad(P.B, 'karte', { map: ['aba'], cellBonus: undefined, columnPoints: undefined }); bad(P.B, 'karte', { start: ['z'] }); bad(P.B, 'doppel', { factor: [1] }); bad(P.B, 'kreuzung', { cross: ['x', 'y'] });
  const b = JSON.parse(JSON.stringify(P.A)); b.tracks.joker.values = [7]; assert(W.check(b).length);
});
t('Mitnahme: kleinere Würfel dürfen in ihre Reihe, freiwillig', () => {
  const g = pos(P.A, [5, 4, 2, 6, 1, 3]); // Orange 5; Gelb 4, Grün 2, Lila 1, Weiß 3 wandern
  W.apply(g, die(g, 0, 'ernte')[0]);
  eq(g.pending, ['sweep:ernte:3:']); // Gelb 4 steht nicht in Reihe 1, Grün 2 nicht in Reihe 2, Lila hat keine Reihe; Weiß 3 ist frei
  const L = W.legal(g); eq(L.filter(a => a.t === 'bonus').length, 2); assert(L.some(a => a.t === 'skip')); W.apply(g, { t: 'skip' }); eq(g.pending, []); eq(g.phase, 'roll');
  const sh = fresh(P.A); put(P.A, sh, 'ernte', { r: 0, i: 0 }); put(P.A, sh, 'ernte', { r: 0, i: 1 }); put(P.A, sh, 'ernte', { r: 2, i: 1 }); eq(pts(P.A, 'ernte', sh), 7);
});
t('Kreis und Kreuz: Bonus beim Kreis, Punkte erst beim Kreuz', () => {
  const sh = fresh(P.A); put(P.A, sh, 'kreise', { r: 0, i: 0 }); put(P.A, sh, 'kreise', { r: 0, i: 1 }); eq(put(P.A, sh, 'kreise', { r: 0, i: 2 }), ['reroll']); eq(pts(P.A, 'kreise', sh), 0);
  eq(put(P.A, sh, 'kreise', { r: 0, i: 2 }), []); eq(pts(P.A, 'kreise', sh), 2);
});
t('Reihe nach Wurf, Tablett nur markierte Felder, Bonus zwischen Feldern', () => {
  const g = pos(P.A, [1, 1, 6, 1, 1, 1]); eq(die(g, 2, 'wurf').map(a => [a.s.r, a.s.i]), [[0, 3]]); g.picks = 1; eq(die(g, 2, 'wurf').map(a => [a.s.r, a.s.i]), [[1, 2]]); g.picks = 2; eq(die(g, 2, 'wurf'), []);
  const q = pos(P.A, [1, 1, 6, 1, 1, 1], 'passive', ['arm', 'arm', 'tray', 'arm', 'arm', 'arm']); eq(die(q, 2, 'wurf').map(a => [a.s.r, a.s.i]), [[0, 3], [1, 2]]);
  const sh = fresh(P.A); eq(put(P.A, sh, 'wurf', { r: 0, i: 0 }), []); eq(put(P.A, sh, 'wurf', { r: 1, i: 0 }), ['extra']);
});
t('Zahl mit Wirkung', () => {
  const sh = fresh(P.A); eq(put(P.A, sh, 'wirkung', { v: 3, i: 0 }), []); eq(sh.wirkung, [3, 3]); eq(put(P.A, sh, 'wirkung', { v: 6, i: 2 }), ['joker']); eq(put(P.A, sh, 'wirkung', { v: 4, i: 3 }), []); eq(pts(P.A, 'wirkung', sh), 6 + 2 + 3);
});
t('Paare mit Vorzeichen und Faktor je Feld', () => { const sh = fresh(P.A); for (const v of [2, 5, 6, 1, 4]) put(P.A, sh, 'paare', { v }); eq(pts(P.A, 'paare', sh), (2 - 5) + (12 - 1)); const s2 = fresh(P.A); put(P.A, s2, 'paare', { v: 1, i: 0 }); eq(put(P.A, s2, 'paare', { v: 1, i: 1 }), ['reroll']); });
t('Halb mit Bonus oder vervielfacht', () => {
  const g = pos(P.A, [1, 1, 1, 1, 1, 5]); eq(die(g, 5, 'wahl').map(a => a.s.m), ['half']); const sh = g.players[0].sheet; eq(put(P.A, sh, 'wahl', { v: 5, i: 0, m: 'half' }), []); eq(die(g, 5, 'wahl').map(a => a.s.m), ['half', 'times']);
  eq(put(P.A, sh, 'wahl', { v: 5, i: 1, m: 'times' }), []); eq(sh.wahl, [3, 10]); eq(put(P.A, sh, 'wahl', { v: 4, i: 2, m: 'half' }), ['reroll']); eq(pts(P.A, 'wahl', sh), 15);
});
t('Brücke: nur Nachbarzahlen, Startzahl geht immer', () => {
  const sh = fresh(P.B), g = pos(P.B, [3, 1, 1, 1, 1, 5]); let L = die(g, 0, 'bruecke'); eq(L.map(a => [a.s.r, a.s.v]), [[1, 8]]); // Summe 8: rechts genau 1 höher als 7
  g.dice[5].v = 4; eq(die(g, 0, 'bruecke').map(a => a.s.r), [0, 1]); g.dice[5].v = 3; eq(die(g, 0, 'bruecke').map(a => a.s.r), [0]);
  for (const v of [6, 5, 4, 3]) put(P.B, sh, 'bruecke', { r: 0, v }); eq(pts(P.B, 'bruecke', sh), 15); eq(put(P.B, sh, 'bruecke', { r: 1, v: 8 }), ['return']); eq(pts(P.B, 'bruecke', sh), 16);
});
t('Sprünge: nur nach rechts, Bonus zwischen Nachbarn', () => { const sh = fresh(P.B), g = pos(P.B, [1, 5, 1, 1, 1, 1]); eq(die(g, 1, 'sprung').map(a => a.s.i), [1, 6]); eq(put(P.B, sh, 'sprung', { i: 2 }), []); eq(put(P.B, sh, 'sprung', { i: 3 }), ['extra']); eq(pts(P.B, 'sprung', sh), 3); g.players[0].sheet = sh; eq(die(g, 1, 'sprung').map(a => a.s.i), [6]); });
t('Zeilen: Regel, Minus, Plus und volle Spalten', () => { const sh = fresh(P.B), b = P.B; put(b, sh, 'zeilen', { r: 0, v: 3 }); put(b, sh, 'zeilen', { r: 1, v: 2 }); put(b, sh, 'zeilen', { r: 2, v: 6 }); eq(pts(b, 'zeilen', sh), 6 - 2 + 3); const g = pos(b, [1, 1, 3, 1, 1, 1]); g.players[0].sheet = sh; eq(die(g, 2, 'zeilen').map(a => a.s.r), [1, 2]); });
t('Kreuzung: zwei Würfel bestimmen das Feld, Linien ab 2', () => { const g = pos(P.B, [1, 1, 1, 4, 1, 2]); eq(die(g, 3, 'kreuzung').map(a => [a.s.r, a.s.i]), [[3, 1]]); eq(die(g, 5, 'kreuzung').map(a => [a.s.r, a.s.i]), [[3, 1]]); const sh = fresh(P.B); put(P.B, sh, 'kreuzung', { r: 3, i: 1 }); eq(put(P.B, sh, 'kreuzung', { r: 3, i: 4 }), ['joker']); eq(put(P.B, sh, 'kreuzung', { r: 3, i: 5 }), []); put(P.B, sh, 'kreuzung', { r: 0, i: 1 }); eq(pts(P.B, 'kreuzung', sh), 6); });
t('Karte: Größe, Nachbarschaft, Gruppen, Spalten', () => {
  const g = pos(P.B, [1, 1, 1, 1, 2, 1]), sh = g.players[0].sheet, G = () => die(g, 4, 'karte').map(a => a.s.g); eq(G(), ['g']); g.dice[4].v = 3; eq(G(), ['a', 'd', 'g']);
  const s = W.legal(g).find(a => a.s && a.s.g === 'a').s; eq(W.mark(P.B, sh, s), ['reroll']); g.dice[4].v = 2; eq(G(), ['b']); eq(sh.karte[0], [1, 1, 0, 0, 0]);
  for (const x of 'bdge') { const S = W.legal(Object.assign(g, { dice: g.dice.map(d => ({ ...d, v: 6 })) })).find(a => a.s && a.s.g === x).s; const r = W.mark(P.B, sh, S); if (x === 'e') eq(r, ['extra', ]); } eq(pts(P.B, 'karte', sh), 3);
});
t('Doppelfelder: erst beide Zahlen zählen', () => { const sh = fresh(P.B); put(P.B, sh, 'doppel', { r: 0, v: 5, i: 0 }); eq(pts(P.B, 'doppel', sh), 0); put(P.B, sh, 'doppel', { r: 1, v: 2, i: 0 }); eq(pts(P.B, 'doppel', sh), 7); eq(put(P.B, sh, 'doppel', { r: 1, v: 1, i: 1 }), ['extra']); });
t('Bonus erst ab Mindestzahl', () => { const sh = fresh(P.B); eq(put(P.B, sh, 'stufen', { v: 3, i: 0 }), []); eq(put(P.B, sh, 'stufen', { v: 6, i: 1 }), ['extra']); });
t('Gleiche Zahl: je weiterem Würfel ein Zusatzfeld', () => { const g = pos(P.B, [4, 1, 4, 4, 6, 4], 'pick', ['arm', 'tray', 'pool', 'arm', 'pool', 'tray']); W.apply(g, die(g, 2, 'zusatz')[0]); eq(g.pending, ['same:zusatz:4', 'same:zusatz:4']); const q = pos(P.B, [4, 1, 4, 4, 6, 4], 'passive', ['arm', 'tray', 'tray', 'arm', 'arm', 'tray']); W.apply(q, die(q, 2, 'zusatz')[0]); eq(q.pending, ['same:zusatz:4']); });
t('Linien nur über markierte Felder', () => { const sh = fresh(P.B), M = [0, 2, 4, 6].map(i => put(P.B, sh, 'zusatz', { r: 0, i })); eq(M, [[], [], [], ['extra']]); });
t('Rückholen, Zahlenjoker, ±1 und Leistenende', () => {
  const g = pos(P.A, [1, 1, 1, 1, 1, 1], 'roll', ['arm', 'tray', 'tray', 'pool', 'pool', 'pool']), p = g.players[0]; g.picks = 1; eq(W.legal(g).length, 1); p.b = 1; eq(W.legal(g).filter(a => a.t === 'return').length, 2); W.apply(g, { t: 'return', k: 1 }); eq([p.b, g.dice[1].at], [0, 'pool']);
  const q = pos(P.B, [1, 3, 1, 1, 1, 1]), r = q.players[0]; r.j = [5]; const A = die(q, 1, 'sprung').filter(a => a.j); eq(A.map(a => [a.s.i, a.j]), [[1, 5], [6, 5]]); W.apply(q, A[0]); eq(r.j, []); eq(q.dice[1].v, 3);
  const k = pos(P.B, [1, 3, 1, 1, 1, 1], 'passive', ['arm', 'tray', 'arm', 'arm', 'arm', 'arm']), u = k.players[0]; u.h = 1; eq([...new Set(die(k, 1, 'sprung').filter(a => a.h).map(a => a.s.v))].sort(), [2, 4]); W.apply(k, die(k, 1, 'sprung').find(a => a.h)); eq(u.h, 0);
  const m = W.newGame(0, P.A, 0), w = m.players[0]; eq(w.b, 1); w.t.reroll = 3; m.phase = 'pick'; m.pending = []; m.dice.forEach(d => { d.v = 2; }); const y = { t: 'bonus', s: { c: 'kreise', r: 0, i: 2 } }; w.sheet.kreise[0] = [1, 1, 0]; m.pending = ['free:kreise:6']; W.apply(m, y); eq(m.pending, ['free:*']); eq(w.r, 1);
});
t('200 Partien ohne Hänger, alle Stufen gültig', () => { for (const b of [P.A, P.B]) for (let i = 0; i < 100; i++) { const g = W.newGame(i % 4, b, 0); let k = 0; while (g.phase !== 'over') { const L = W.legal(g); assert(L.length && k++ < 3000); const a = i < 12 ? W.play(g, W.LEVELS[i % 4 === 3 ? 2 : i % 4]) : L[Math.floor(Math.random() * L.length)]; assert(L.some(x => JSON.stringify(x) === JSON.stringify(a))); W.apply(g, a); } for (const p of g.players) assert(Number.isFinite(W.score(b, p).total)); } });
if (process.argv[2]) for (const b of [P.A, P.B]) for (const lv of ['zufall', 'medium', 'hard', 'expert']) { let s = 0, N = +process.argv[2]; for (let i = 0; i < N; i++) { const g = W.newGame(1, b, 0); while (g.phase !== 'over') { const L = W.legal(g); W.apply(g, lv === 'zufall' ? L[Math.floor(Math.random() * L.length)] : W.play(g, lv)); } s += g.players.reduce((q, p) => q + W.score(b, p).total, 0) / 2; } console.log(b.name, lv, (s / N).toFixed(1)); }
console.log(n, 'Tests bestanden');
