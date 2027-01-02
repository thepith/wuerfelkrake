// node test/tutor.js [Blatt.json]: findet jede Lektion passende Übungen?
const W = require('../game.js'), { LESSONS, finder } = require('../tutor.js'), fs = require('fs'), assert = require('assert');
const files = process.argv[2] ? [process.argv[2]] : [null, __dirname + '/../blaetter/brandung.json'];
for (const f of files) {
  const B = f ? JSON.parse(fs.readFileSync(f, 'utf8')) : W.RIFF;
  for (const L of LESSONS) {
    if (L.need && !L.need(B)) { console.log(B.name, L.name, '– nicht verfügbar'); continue; }
    const times = [], diff = []; let miss = 0;
    for (let i = 0; i < 3; i++) {
      const F = finder(L, B, [3, 1, 0][i]), t0 = Date.now(); let x = null;
      while (!x && Date.now() - t0 < 15000) { const r = F.step(); x = r.done || (Date.now() - t0 > 9000 && r.best); }
      if (!x) { miss++; continue; }
      times.push(Date.now() - t0); diff.push(+x.diff.toFixed(1));
      const A = W.legal(x.g).map(a => JSON.stringify(a)); assert(A.includes(JSON.stringify(x.top)) && A.includes(JSON.stringify(x.rival)) && x.g.cur === 0);
    }
    console.log(B.name, L.name, 'ms', times.join('/'), 'Unterschied', diff.join('/'), miss ? 'ohne Fund: ' + miss : '');
  }
}
