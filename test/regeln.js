// node test/regeln.js: prüft jede Mechanik einzeln an kleinen Testblättern
const W = require('../game.js'), assert = require('assert'), fs = require('fs');
const board = (area, more) => { const b = { ...JSON.parse(JSON.stringify(W.RIFF)), id: 't', name: 'T', gifts: [], areas: [{ id: 'a', name: 'A', die: 'krebs', ...area }], ...more }; assert.deepStrictEqual(W.check(b), []); return b; };
const game = (b, vals, phase = 'pick') => { const g = W.newGame(0, b); g.phase = phase; g.dice.forEach((d, k) => { d.v = vals[k]; }); return g; };
const opts = (g, k) => W.legal(g).filter(a => a.t === 'die' && a.k === k).map(a => a.s);
const put = (g, k) => { const a = W.legal(g).find(a => a.t === 'die' && a.k === k); assert(a, 'kein Feld'); W.apply(g, a, () => 0.5); };
const val = (b, st, extra) => W.score(b, { sheet: { a: st }, s: 0, w: 0, ...extra });
let n = 0; const t = (name, f) => { f(); n++; console.log('ok', name); };

t('Raster: Reihe, Spalte, Diagonale, vorab gekreuzt, Linienbonus', () => {
  const b = board({ type: 'grid', cells: [['x', 2], [3, 4]], rows: [{ points: 5, bonus: 'extra' }, null], columns: [null, { points: 7 }], diagonals: [{ points: 11, bonus: ['reroll', 'weakest'] }, null] });
  assert.equal(val(b, [[1, 1], [0, 0]]).total, 5); assert.equal(val(b, [[1, 0], [0, 1]]).total, 11); assert.equal(val(b, [[1, 1], [1, 1]]).total, 23);
  const g = game(b, [1, 1, 1, 4, 1, 1]); put(g, 3); const p = g.players[0]; assert.deepEqual([p.r, p.w, p.x], [1, 1, 0]);
});
t('Raster mit Würfelsumme und Punkten nach Anzahl, Lücke', () => {
  const b = board({ type: 'grid', sum: ['krebs', 'perle'], cells: [[null, 2, 3], [7, 8, 9]], countPoints: [1, 2, 4, 7, 11], rows: [{ bonus: 'reroll' }, null] });
  const g = game(b, [1, 1, 1, 4, 1, 3]); assert.equal(opts(g, 3)[0].v, 7); assert.equal(opts(g, 5)[0].v, 7);
  assert.equal(val(b, [[0, 1, 1], [1, 0, 0]]).total, 4);
  g.dice[5].at = 'tray'; assert.equal(opts(g, 3)[0].v, 7); // egal, wo der zweite Würfel liegt
});
t('Mindestwerte je Feld, Punkte nach Anzahl', () => {
  const b = board({ type: 'row', length: 3, min: [2, 5, 1], score: 'count', points: [1, 4, 9] });
  const g = game(b, [1, 1, 1, 4, 1, 1]); assert.equal(opts(g, 3).length, 1); g.players[0].sheet.a = [4]; assert.equal(opts(g, 3).length, 0); assert.equal(val(b, [4, 5, 1]).total, 9);
});
t('Zahlenreihe mit Multiplikatoren', () => { const b = board({ type: 'row', length: 3, factor: [1, 2, 3], score: 'sum' }); assert.equal(val(b, [4, 5, 6]).total, 32); });
t('Aufsteigend mit Neustart', () => {
  const b = board({ type: 'row', length: 6, rule: 'up', strict: true, resetAfter: 6, score: 'sum' });
  const ok = (st, v) => { const g = game(b, [1, 1, 1, v, 1, 1]); g.players[0].sheet.a = st; return opts(g, 3).length; };
  assert.deepEqual([ok([], 1), ok([3], 3), ok([3], 4), ok([6], 1), ok([6], 6), ok([5], 2)], [1, 0, 1, 1, 1, 0]);
});
t('Freie Felder: fester Wert, freie Wahl, alle Bereiche', () => {
  const b = board({ type: 'row', length: 4, score: 'sum' });
  const g = game(b, [1, 1, 1, 4, 1, 1]);
  for (const [x, k] of [['free:a:6', 1], ['free:a', 6], ['free:*', 6], ['free:*:3', 1]]) { g.pending = [x]; assert.equal(W.legal(g).length, k); }
});
t('Schwächster Bereich und Schätze', () => {
  const r = { die: 'krebs', type: 'row', length: 4, score: 'sum' }, b = { ...board(r), areas: [{ id: 'a', name: 'A', ...r }, { id: 'b', name: 'B', ...r }] };
  const s = W.score(b, { sheet: { a: [6, 6], b: [5] }, s: 1, w: 2 }); assert.deepEqual([s.weakest, s.treasure, s.total], [10, 2, 29]);
});
t('Ausweichen, wenn vom Tablett nichts passt', () => {
  for (const f of [false, true]) { const g = game(board({ type: 'row', length: 4, score: 'sum' }, { trayFallback: f }), [1, 1, 1, 6, 1, 6], 'passive'); g.dice.forEach((d, k) => { d.at = k < 3 ? 'tray' : 'away'; }); assert.equal(opts(g, 3).length, f ? 1 : 0); }
});
t('Kleinere Würfel aufs Tablett, Extrawürfel nur je einmal', () => {
  const g = game(board({ type: 'row', length: 8, score: 'sum' }), [1, 2, 5, 4, 4, 6]); put(g, 3); assert.deepEqual(g.dice.map(d => d.at), ['tray', 'tray', 'pool', 'arm', 'pool', 'pool']);
  g.phase = 'extra'; g.players[0].x = 2; put(g, 3); assert.equal(opts(g, 3).length, 0); assert.equal(opts(g, 5).length, 1);
});
t('Geschenke je Spielerzahl und Runde', () => {
  const b = board({ type: 'row', length: 8, score: 'sum' }, { gifts: { 1: [['reroll', 'extra']], 2: ['free:a:6'] } });
  let p = W.newGame(0, b).players[0]; assert.deepEqual([p.r, p.x], [1, 1]); assert.deepEqual(W.newGame(1, b).pending, ['free:a:6']);
});
t('Auswahl zwischen freien Feldern', () => {
  const r = { die: 'krebs', type: 'row', length: 4, score: 'sum' }, b = { ...board(r), areas: ['a', 'b', 'c'].map(id => ({ id, name: id, ...r })) };
  const g = game(b, [1, 1, 1, 4, 1, 1]); g.pending = ['free:a|free:c:5']; const L = W.legal(g).map(a => a.s.c + a.s.v);
  assert.deepEqual(L, ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'c5']); g.pending = ['free:a|free:*']; assert.equal(W.legal(g).length, 18);
  for (const x of ['free:a|reroll', 'free:a|', 'free:a|free:zz', '|']) { b.gifts = [x]; assert(W.check(b).length, x); }
});
t('Geschenke werden von allen vor dem ersten Wurf eingelöst', () => {
  const b = board({ type: 'row', length: 12, score: 'sum' }, { gifts: [null, 'free:a:6'] }), g = W.newGame(2, b), seen = [];
  while (g.round < 1) W.apply(g, W.legal(g)[0]);
  while (g.phase === 'gift') { seen.push(g.cur); W.apply(g, W.decide(g, 5)); }
  assert.deepEqual(seen, [0, 1, 2]); assert.deepEqual([g.cur, g.phase], [0, 'roll']);
});
t('Spielstand der zweiten Version mit offenem Geschenk', () => {
  const g = W.newGame(1); while (g.round < 3) W.apply(g, W.decide(g, 3)); while (g.phase === 'gift') W.apply(g, W.legal(g)[0]);
  delete g.giftQ; delete g.free; g.gifts = [[], ['free:*']]; while (g.pending[0] !== 'free:*') W.apply(g, W.decide(g, 3)); assert.equal(g.pending[0], 'free:*'); while (g.phase !== 'over') W.apply(g, W.decide(g, 3));
});
t('Zugvergleich: gleiche Züge ohne Unterschied, Summen stimmen, Spielstand bleibt unverändert', () => {
  for (const n of [0, 2]) { const g = W.newGame(n); let k = 0;
    while (g.phase !== 'over') {
      const L = W.legal(g), S = JSON.stringify(g);
      if (L.length > 1 && k++ % 6 === 0) {
        const c = W.compare(g, L[0], L[0], 5, 1e9); assert.equal(c.diff, 0);
        const d = W.compare(g, L[0], L[L.length - 1], 20, 1e9), sum = x => Object.values(x.areas).reduce((p, q) => p + q, 0) + x.treasure + x.weakest;
        for (const x of [d.a, d.b]) assert(Math.abs(sum(x) - x.total) < 1e-6); assert(Math.abs(d.b.total - d.a.total - d.diff) < 1e-6);
        L.forEach(a => W.effect(g, a)); assert.equal(JSON.stringify(g), S);
      }
      W.apply(g, L[Math.floor(Math.random() * L.length)]);
    } }
});
t('Beliebiger Startspieler: Reihenfolge, gleich viele Züge, Geschenke beim Startspieler zuerst', () => {
  const b = board({ type: 'row', length: 12, score: 'sum' }, { gifts: ['free:a:6'] });
  for (const opp of [0, 1, 2, 3]) for (let f = 0; f <= opp; f++) {
    const n = opp + 1, g = W.newGame(opp, b, f), order = [...Array(n).keys()].map(i => (f + i) % n), gift = [], turns = [];
    while (g.phase === 'gift') { gift.push(g.cur); W.apply(g, W.legal(g)[0]); }
    while (g.phase !== 'over') { if (g.phase === 'roll' && !g.picks) turns.push(g.cur); W.apply(g, turns.length % 5 ? W.legal(g)[0] : W.decide(g, 2)); }
    assert.deepEqual(gift, order); assert.deepEqual(turns, Array(b.rounds[n]).fill(order).flat());
  }
});
t('Sicher schlechtere Zahlen werden nie empfohlen', () => {
  const A = id => W.areaOf(W.RIFF, id), up = { type: 'row', length: 6, rule: 'up', strict: true, resetAfter: 6, score: 'sum' };
  assert(W.dominates(A('tang'), [1], 6, 1)); assert(!W.dominates(A('tang'), [1], 1, 6)); assert(W.dominates(A('tang'), [1, 5], 1, 4)); // Feld 3: tiefer ist besser
  assert(W.dominates(up, [2], 6, 3)); assert(!W.dominates(up, [], 4, 2)); assert(W.dominates(A('krebs'), [1], 6, 5)); assert(!W.dominates(A('krebs'), [], 6, 5));
  for (let i = 0; i < 25; i++) { // gemeldete Stellung: 1 steht in Tang, freies Feld
    const g = W.newGame(3); while (g.round < 1 || g.cur || g.phase !== 'extra' || g.pending.length) W.apply(g, W.legal(g)[0]);
    g.players[0].sheet.tang = [1]; g.pending = ['free:tang']; g.step = 'extraed'; assert.equal(W.analyse(g, 3)[0].a.s.v, 6);
    for (const x of W.legal(g)) assert.equal(W.analyse(g, 3, 0, x)[0].a.s.v, 6); // auch wenn der eigene Zug mitbewertet wird
  }
});
t('Partie der ersten Version lässt sich weiterspielen', () => {
  const V1 = require('vm').runInNewContext(fs.readFileSync(__dirname + '/stand-v1.json', 'utf8'));
  const g = W.migrate(JSON.parse(JSON.stringify(V1.g))); g.players.forEach((p, i) => assert.equal(W.score(g.board, p).total, V1.totals[i]));
  while (g.phase !== 'over') W.apply(g, W.decide(g, 5));
});
t('Fehlerhafte Blätter werden gemeldet, nichts stürzt ab', () => {
  const R = JSON.stringify(W.RIFF); let bad = 0;
  for (const x of [null, 5, [], {}, { format: W.FORMAT }]) assert(W.check(x).length);
  const walk = (o, path) => { for (const k in o) { for (const v of [undefined, null, -1, 'zzz', [], {}]) { const b = JSON.parse(R); let q = b; path.forEach(s => { q = q[s]; }); q[k] = v; const c = JSON.parse(JSON.stringify(b)); if (W.check(c).length) bad++; else { const g = W.newGame(0, c); for (let i = 0; i < 400 && g.phase !== 'over'; i++) { const L = W.legal(g); W.apply(g, L[i % L.length]); } assert.equal(g.phase, 'over'); } } if (o[k] && typeof o[k] === 'object') walk(o[k], path.concat(k)); } };
  walk(JSON.parse(R), []); assert(bad > 300);
});
t('Blätter im Ordner blaetter/ sind gültig', () => { const D = __dirname + '/../blaetter/'; fs.readdirSync(D).filter(f => f.endsWith('.json') && f !== 'index.json').forEach(f => assert.deepEqual(W.check(JSON.parse(fs.readFileSync(D + f, 'utf8'))), [], f)); });
t('Versionsnummer in app.js und sw.js gleich', () => { const R = f => fs.readFileSync(__dirname + '/../' + f, 'utf8'); assert.equal(R('app.js').match(/const APP = (\d+)/)[1], R('sw.js').match(/wuerfelkrake-(\d+)'/)[1]); });
t('PDF: für alle Blätter erzeugbar, nur ASCII, Verweise stimmen', () => {
  const P = require('../pdf.js'), D = __dirname + '/../blaetter/', L = [W.RIFF, ...fs.readdirSync(D).filter(f => f.endsWith('.json') && f !== 'index.json').map(f => JSON.parse(fs.readFileSync(D + f, 'utf8')))];
  for (const b of L) for (const k of [1, 2]) { const s = P.make(b, k); assert(/^[\x00-\x7f]*$/.test(s)); assert(!/NaN|undefined|null/.test(s)); const x = +s.match(/startxref\n(\d+)/)[1]; assert.equal(s.slice(x, x + 4), 'xref'); [...s.slice(x).matchAll(/(\d{10}) 00000 n/g)].forEach((m, i) => assert(s.slice(+m[1]).startsWith(i + 1 + ' 0 obj'))); }
});
t('Eingebautes Blatt und Wiese nutzen die Standardfarben', () => {
  const S = ['#4a90e2', '#52b45a', '#9a6fdc', '#f08a3c', '#f4cf3a', '#fbf7ee'];
  for (const b of [W.RIFF, JSON.parse(fs.readFileSync(__dirname + '/../blaetter/brandung.json', 'utf8'))]) assert.deepEqual(b.dice.map(d => d.color).sort(), S);
});
t('Spielstärken: nur gültige Züge, Vorgabe des Blatts', () => {
  assert.equal(W.levelOf(W.RIFF), 'medium'); assert.equal(W.levelOf({}), 'expert'); assert(W.check({ ...W.RIFF, level: 'x' }).length);
  for (const l of ['easy', 'medium', 'hard']) { const g = W.newGame(2); while (g.phase !== 'over') { const a = W.play(g, l); assert(W.legal(g).some(x => JSON.stringify(x) === JSON.stringify(a))); W.apply(g, a); } }
});
console.log(n, 'Tests bestanden');
