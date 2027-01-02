// node test/kampagne-werte.js blatt.json [Partien] [Gegner] [Stufe der Gegner]: spielt ein Kampagnenblatt mit jeder Stufe und nennt Punktwerte je Siegquote
const W = require('../game.js'), fs = require('fs'), b = JSON.parse(fs.readFileSync(process.argv[2])), N = +process.argv[3] || 400, opp = +process.argv[4] || 0, foe = process.argv[5] || 'medium';
if (W.check(b).length) { console.log(W.check(b)); process.exit(1); }
console.log(b.name);
for (const lv of ['zufall', ...W.LEVELS]) {
  const n = lv === 'expert' ? N / 4 : N, P = [], all = [];
  for (let i = 0; i < n; i++) { const g = W.newGame(opp, b, i % (opp + 1)), r = W.rngOf(i * 7919 + 5); while (g.phase !== 'over') { const L = W.legal(g); if (g.cur) { W.apply(g, W.play(g, foe, r), r); continue; } W.apply(g, lv === 'zufall' ? L[Math.floor(r() * L.length)] : lv === 'easy' || lv === 'medium' ? W.play(g, lv, r) : W.decide(g, lv === 'hard' ? 8 : 40, 0), r); } const S = g.players.map(p => W.score(b, p).total); P.push(S[0] >= Math.max(...S) ? S[0] : -1); all.push(S[0]); } // mit Gegnern zählt nur, wer mindestens gleichauf ist
  P.sort((x, y) => x - y); const q = p => P[Math.min(P.length - 1, Math.floor(P.length * (1 - p)))];
  console.log(lv.padEnd(7), 'Schnitt', (all.reduce((x, y) => x + y) / n).toFixed(1), '| erreichen', [95, 90, 85, 80, 75, 70, 65, 60, 55, 50, 45, 40, 30, 20, 10].map(p => `${p}%:${q(p / 100)}`).join(' '));
}
