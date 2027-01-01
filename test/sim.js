// node test/sim.js [Partien] [Blatt.json]: Zufall und Computer spielen, Zustände werden geprüft
const W = require('../game.js'), fs = require('fs');
const N = +process.argv[2] || 200, B = process.argv[3] ? JSON.parse(fs.readFileSync(process.argv[3])) : W.RIFF;
const E = W.check(B); if (E.length) { console.log(E.join('\n')); process.exit(1); }
const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
for (const opp of [0, 1, 3]) for (const smart of [false, true]) {
  const M = smart ? Math.ceil(N / 10) : N, tot = [], parts = {}; let t0 = Date.now(), dec = 0, worst = 0;
  for (let k = 0; k < M; k++) {
    const g = W.newGame(opp, B); let st = 0;
    while (g.phase !== 'over') {
      const L = W.legal(g); if (!L.length) throw Error('Sackgasse');
      const t = Date.now(), a = smart ? W.decide(g, 40) : L[Math.floor(Math.random() * L.length)];
      worst = Math.max(worst, Date.now() - t); dec++;
      if (!L.some(x => JSON.stringify(x) === JSON.stringify(a))) throw Error('ungültig');
      W.apply(g, a); if (++st > 3000) throw Error('Endlosschleife');
    }
    g.players.forEach(p => { const s = W.score(B, p); tot.push(s.total); Object.entries({ ...s.areas, treasure: s.treasure, weakest: s.weakest }).forEach(([c, v]) => { parts[c] = (parts[c] || 0) + v; }); });
  }
  console.log(`${B.name} ${opp} Gegner`, smart ? 'Computer' : 'Zufall  ', avg(tot).toFixed(1), smart ? `${((Date.now() - t0) / dec).toFixed(1)} ms/Entscheidung, max ${worst}` : '', Object.entries(parts).map(([c, v]) => c + ' ' + (v / tot.length).toFixed(0)).join(' '));
}
