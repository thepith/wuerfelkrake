const W = require('../game.js');
const N = +process.argv[2] || 1500;
for (const opp of [0, 1, 2, 3]) {
  const sum = {}, tot = [], rnd = []; let maxSteps = 0, wins = 0;
  for (let k = 0; k < N; k++) {
    const g = W.newGame(opp); let st = 0;
    while (g.phase !== 'over') {
      const L = W.legal(g);
      if (!L.length) throw Error('stuck ' + JSON.stringify(g));
      // Mitspieler 0 spielt in jeder zweiten Partie zufällig
      const a = k % 2 && g.cur === 0 ? L[Math.floor(Math.random() * L.length)] : W.decide(g);
      if (!L.some(x => JSON.stringify(x) === JSON.stringify(a))) throw Error('illegal');
      W.apply(g, a); JSON.parse(JSON.stringify(g));
      if (++st > 2000) throw Error('loop');
    }
    maxSteps = Math.max(maxSteps, st);
    const s = W.score(g.players[0]);
    if (k % 2) rnd.push(s.total);
    else { tot.push(s.total); for (const c in s) sum[c] = (sum[c] || 0) + s[c]; }
  }
  tot.sort((a, b) => a - b);
  const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
  console.log(opp, 'KI', avg(tot).toFixed(1), 'p10', tot[tot.length * .1 | 0], 'p90', tot[tot.length * .9 | 0], 'Zufall', avg(rnd).toFixed(1), 'steps', maxSteps,
    Object.entries(sum).map(([c, v]) => c + ' ' + (v / tot.length).toFixed(1)).join(', '));
}
