// node test/debug.js text.txt [Partien]: liest „Stellung als Text kopieren“ ein und bewertet alle Züge neu
const W = require('../game.js'), fs = require('fs'), path = require('path');
const T = fs.readFileSync(process.argv[2], 'utf8'), D = JSON.parse(T.slice(T.indexOf('{', T.lastIndexOf('Daten:')))), g = D.g, N = +process.argv[3] || 1500;
if (!g.board) {
  const dir = path.join(__dirname, '../blaetter'), slug = f => 'repo-' + f.replace(/\.json$/i, '').toLowerCase().replace(/[^a-z0-9_-]+/g, '-').slice(0, 30);
  g.board = D.blatt === 'riff' ? W.RIFF : JSON.parse(fs.readFileSync(path.join(dir, fs.readdirSync(dir).find(f => f.endsWith('.json') && slug(f) === D.blatt)), 'utf8'));
}
const show = a => a.t + (a.t === 'die' ? ` ${g.dice[a.k].c}=${g.dice[a.k].v}` : '') + (a.s ? ` -> ${W.areaOf(g.board, a.s.c).name} ${a.s.r === undefined ? '' : 'R' + (a.s.r + 1) + ' '}F${a.s.i + 1} Zahl ${a.s.v}` : '');
const L = W.legal(g), same = (x, y) => JSON.stringify(x) === JSON.stringify(y), key = o => [o.t, o.k, o.s && [o.s.c, o.s.v, o.s.r, o.s.i]];
if (!D.a) { // aus dem Menü kopiert: nur die Stellung
  if (L.length > 1) W.analyse(g, 300, 0).forEach(c => console.log(c.value.toFixed(1), show(c.a), c.beaten ? '(nie besser)' : '')); else console.log('Nur ein Zug möglich:', L[0] ? show(L[0]) : 'Partie beendet');
  process.exit();
}
const a = L.find(x => same(key(x), key(D.a))), A = L.find(x => same(key(x), key(D.A)));
if (!a || !A) throw Error('Zug ist in dieser Stellung nicht erlaubt');
const C = W.compare(g, a, A, N, 1e9);
console.log('Spieler :', show(a), C.a.total.toFixed(1), '\nComputer:', show(A), C.b.total.toFixed(1), '\nUnterschied', C.diff.toFixed(2), '±', (2 * C.se).toFixed(2));
W.analyse(g, 300, 0, a).forEach(c => console.log(c.value.toFixed(1), show(c.a), c.beaten ? '(nie besser)' : ''));
