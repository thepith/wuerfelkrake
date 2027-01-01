// node test/doku.js: alle JSON-Beispiele der Dokumentation müssen gültig sein
const W = require('../game.js'), fs = require('fs'), assert = require('assert');
const T = fs.readFileSync(__dirname + '/../docs/blatt-format.md', 'utf8'), L = [...T.matchAll(/```json\n([\s\S]*?)```/g)].map(m => m[1].trim());
const mini = JSON.parse(L[0]);
for (const x of L) {
  const o = JSON.parse(x.startsWith('"') ? `{${x}}` : x), b = o.format ? o : o.type ? { ...mini, areas: [o] } : { ...mini, ...o };
  assert.deepStrictEqual(W.check(b), [], x);
  const g = W.newGame(0, b); while (g.phase !== 'over') { const A = W.legal(g); W.apply(g, A[Math.floor(Math.random() * A.length)]); }
}
console.log(L.length, 'Beispiele gültig und spielbar');
