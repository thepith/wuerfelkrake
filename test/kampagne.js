// node test/kampagne.js: kampagne/kampagne.json und alle Kapitelblätter gültig, Bilder zeichenbar, Blätter spielbar
const fs = require('fs'), assert = require('assert'), D = __dirname + '/../';
globalThis.window = globalThis; globalThis.document = { addEventListener() {}, body: {} };
globalThis.WKBlocks = require('../bausteine.js'); globalThis.WK = require('../game.js');
for (const f of ['szenen.js', 'kampagne.js']) (0, eval)(fs.readFileSync(D + f, 'utf8'));
const K = JSON.parse(fs.readFileSync(D + 'kampagne/kampagne.json', 'utf8')), C = WKCampaign({ load: () => null }), sheets = {};
for (const c of K.chapters) if (c.sheet) sheets[c.sheet] = JSON.parse(fs.readFileSync(D + 'kampagne/' + c.sheet, 'utf8'));
assert.deepStrictEqual(C.verify(K, sheets), []);
const sw = fs.readFileSync(D + 'sw.js', 'utf8'); let n = 0;
for (const c of K.chapters) {
  assert(WKScenes.ICONS[c.icon], 'Zeichen ' + c.icon); if (c.soon) continue;
  assert(sw.includes('kampagne/' + c.sheet), c.sheet + ' fehlt in sw.js');
  for (const s of [...(c.before || []), ...(c.after || [])]) {
    n++; assert(WKScenes.PLACES[s.place], 'Ort ' + s.place); assert(s.text.length <= 130, 'Text zu lang: ' + s.text);
    for (const x of s.cast || []) assert(WKScenes.WHO[x.who], 'Figur ' + x.who); for (const x of s.props || []) assert(WKScenes.PROPS[x.what], 'Requisite ' + x.what); for (const x of s.fx || []) assert(WKScenes.FX[x], 'Stimmung ' + x);
    assert(!/NaN|undefined/.test(WKScenes.picture(s)), 'Bild: ' + s.text);
  }
  for (const x of c.intro || []) assert(WKScenes.DEMOS[x.demo], 'Vorführung ' + x.demo);
  for (let i = 0; i < 20; i++) { const g = WK.newGame(c.opponents || 0, sheets[c.sheet], 0); while (g.phase !== 'over') WK.apply(g, WK.play(g, 'medium')); }
}
const no = JSON.parse(JSON.stringify(K)); delete no.names.ameise; assert(C.verify(no, sheets).some(t => t.includes('{ameise} fehlt')));
for (const c of K.chapters) for (const s of [...(c.before || []), ...(c.after || [])]) for (const v of Object.values(K.names)) assert(!s.text.includes(v), 'Name statt Kennung: ' + s.text);
const bad = JSON.parse(JSON.stringify(K)); bad.chapters[0].goals = [5, 4, 3]; assert(C.verify(bad, sheets).length === 1); assert(C.verify(K, {}).length === K.chapters.filter(c => !c.soon).length); assert(C.verify({}, {}).length);
console.log(K.chapters.length, 'Kapitel,', n, 'Bilder geprüft');
