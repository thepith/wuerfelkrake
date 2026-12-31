// Solo-Partien mit sturen Strategien: eine Farbe bevorzugen (+6) oder meiden (-6)
const W = require('../game.js'), N = +process.argv[2] || 600;
function run(bias) {
  const t = [];
  for (let k = 0; k < N; k++) { const g = W.newGame(0); g.players[0].bias = bias; while (g.phase !== 'over') W.apply(g, W.decide(g)); t.push(W.score(g.players[0]).total); }
  const m = t.reduce((a, b) => a + b) / N, sd = Math.sqrt(t.reduce((a, b) => a + (b - m) ** 2, 0) / N);
  return `${m.toFixed(1)} (Streuung ${sd.toFixed(1)}, min ${Math.min(...t)}, max ${Math.max(...t)})`;
}
console.log('ausgewogen'.padEnd(18), run(null));
for (const c of W.COLORS) for (const b of [6, -6]) console.log(((b > 0 ? 'stur ' : 'ohne ') + c).padEnd(18), run({ [c]: b }));
