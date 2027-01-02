// node test/abstimmen.js [Sekunden]: sucht bessere Gewichte für die schnelle Spielweise (Riff und alle Blätter im Ordner)
const W = require('../game.js'), fs = require('fs'), D = __dirname + '/../blaetter/';
const B = [W.RIFF, ...fs.readdirSync(D).filter(f => f.endsWith('.json') && f !== 'index.json').map(f => JSON.parse(fs.readFileSync(D + f, 'utf8')))], Q = W.Q;
const start = { ...Q }, G = B.flatMap(b => [0, 1, 3].map(o => { const g = W.newGame(o, b); g.pending = []; g.phase = 'roll'; return [b.name + ' ' + o, g, W.planOf(g)]; }));
const ev = (n, off) => G.map(([, g, plan]) => { let t = 0; for (let i = 0; i < n; i++) t += W.score(g.board, W.playout(g, { t: 'pass' }, plan, W.rngOf(off + i * 7919), true)).total; return t / n; });
const base = ev(600, 1), rel = r => r.reduce((s, x, i) => s + x / base[i], 0) / r.length;
const T = (+process.argv[2] || 300) * 1000, t0 = Date.now(), seed = +process.argv[3] || 1; let R = W.rngOf(seed * 101), round = 0;
while (Date.now() - t0 < T) {
  const keys = Object.keys(Q), off = 5e6 + seed * 1e6 + round++ * 1e5, k = [keys[Math.floor(R() * keys.length)]]; if (R() < 0.4) k.push(keys[Math.floor(R() * keys.length)]);
  const old = { ...Q }, a = rel(ev(150, off));
  k.forEach(x => { Q[x] = R() < 0.25 ? Q[x] + (R() - 0.5) * 2 : Q[x] * Math.exp((R() - 0.5) * 1.6) + (Q[x] === 0 ? (R() - 0.3) * 0.6 : 0); });
  if (rel(ev(150, off)) <= a + 0.001) { Object.assign(Q, old); continue; }
  const neu = { ...Q }, c = rel(ev(450, off + 5e4)); Object.assign(Q, old); const d = rel(ev(450, off + 5e4)); if (c > d + 0.0008) Object.assign(Q, neu);
}
const end = ev(3000, 9e7), tuned = { ...Q }; Object.assign(Q, start); const ref = ev(3000, 9e7);
G.forEach(([n], i) => console.log(n.padEnd(14), ref[i].toFixed(1), '->', end[i].toFixed(1))); console.log(round, 'Versuche', JSON.stringify(Object.fromEntries(Object.entries(tuned).map(([k, v]) => [k, +v.toFixed(3)]))));
