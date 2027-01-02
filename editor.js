/* Würfelameise – Blätter verwalten, bearbeiten, laden und speichern */
window.WKEditor = function (ctx) {
  'use strict';
  const { app, esc, load, save, own, repo, broken, chosen, store, sheet, open, close, KEYS, DO } = ctx, { RIFF, FORMAT, check, newSheet } = WK;
  const DRAFT = 'wuerfelameise-entwurf';
  const copy = o => JSON.parse(JSON.stringify(o));
  let B = null, opened = new Set(), cellSel = {};
  const fit = (x, n, d) => Array.from({ length: n }, (_, i) => (x && x[i] !== undefined ? x[i] : d));
  const TYPES = { grid: 'Raster', row: 'Zahlenreihe', collect: 'Sammlung', pyramid: 'Pyramide', pairs: 'Paare', bridge: 'Brücke', skip: 'Sprungreihe', lanes: 'Mehrere Zeilen', regions: 'Karte', split: 'Doppelfelder' };

  /* ---------- Dateien ---------- */
  const fileName = b => b.id + '.json';
  /* Übersichtlicher Text: kurze Listen und Objekte bleiben in einer Zeile */
  function pretty(x, ind) {
    ind = ind || '';
    const one = JSON.stringify(x);
    if (x === null || typeof x !== 'object' || one.length < 90) return Array.isArray(x) || (x && typeof x === 'object') ? one.replace(/("(?:[^"\\]|\\.)*")|([,:])/g, (m, s, p) => s || p + ' ') : one;
    const A = Array.isArray(x), n = ind + '  ';
    return (A ? '[' : '{') + '\n' + Object.keys(x).map(k => n + (A ? '' : JSON.stringify(k) + ': ') + pretty(x[k], n)).join(',\n') + '\n' + ind + (A ? ']' : '}');
  }
  const exportBoard = b => share(new File([pretty(b) + '\n'], fileName(b), { type: 'application/json' }));
  const pdfName = b => b.name.replace(/[^\p{L}\d._ -]+/gu, ' ').trim().replace(/\s+/g, ' ') || 'Blatt';
  const exportPdf = (b, per) => share(new File([WKPdf.make(b, per)], `${pdfName(b)} Spielblatt.pdf`, { type: 'application/pdf' }));
  async function share(file) {
    if (/iPhone|iPad|Android/.test(navigator.userAgent) && navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file); a.download = file.name; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
  const freeId = id => { id = id.replace(/^repo-(?=[a-z0-9])/, ''); const used = [RIFF.id, ...Object.keys(load(KEYS.SHEETS, {}))]; if (!used.includes(id)) return id; let n = 2; while (used.includes(id.slice(0, 34) + '-' + n)) n++; return id.slice(0, 34) + '-' + n; };
  const problems = (E, title) => open(`<h2>${title}</h2><ul class="errs">${E.map(e => `<li>${esc(e)}</li>`).join('')}</ul><button class="btn go" data-do="close">Schließen</button>`);
  function importText(text) {
    let b;
    try { b = JSON.parse(text.replace(/^\uFEFF/, '')); } catch (e) { return problems(['Das ist kein gültiges JSON. ' + e.message], 'Laden nicht möglich'); }
    const E = check(b);
    if (E.length) return problems(E, 'Laden nicht möglich');
    const had = b.id === 'riff' || own().some(x => x.id === b.id.replace(/^repo-(?=[a-z0-9])/, ''));
    b.id = freeId(b.id); if (had) b.name = (b.name + ' ' + b.id.match(/\d+$/)[0]).slice(0, 40);
    if (!store(b)) return problems(['Der Speicher im Browser ist voll oder gesperrt.'], 'Speichern nicht möglich');
    save(KEYS.USE, b.id); list();
    open(`<h2>„${esc(b.name)}“ ist geladen</h2><p>Das Blatt ist für die nächste Partie ausgewählt.</p><button class="btn go" data-do="close">Gut</button>`);
  }

  /* ---------- Übersicht ---------- */
  const mineOnly = b => own().some(x => x.id === b.id);
  function list(keepScroll) {
    B = null; const y = app.scrollTop;
    const cur = chosen().id, D = load(DRAFT, null);
    app.className = ''; app.innerHTML = `<div class="ed" data-list><header><button class="btn sm" data-e="home">‹ Start</button><h1>Blätter</h1></header>
      ${D ? `<div class="card warn"><b>Nicht gespeicherter Entwurf: ${esc(D.name || 'ohne Namen')}</b><div class="btns"><button class="btn sm go" data-e="resume">Weiter bearbeiten</button><button class="btn sm" data-e="drop">Verwerfen</button></div></div>` : ''}
      ${ctx.boards().map(b => `<div class="card ${b.id === cur ? 'cur' : ''}"><b>${esc(b.name)}</b>${mineOnly(b) ? '' : `<i class="src">${b.id === 'riff' ? 'Standard' : b.id.startsWith('kamp-') ? 'Kampagne' : 'aus dem Repo'}</i>`}<small>${b.areas.map(a => esc(a.name)).join(', ')}</small>
        <div class="btns"><button class="btn sm ${b.id === cur ? 'go' : ''}" data-e="use" data-id="${b.id}">${b.id === cur ? 'Ausgewählt' : 'Auswählen'}</button>${!mineOnly(b) ? '' : `<button class="btn sm" data-e="edit" data-id="${b.id}">Bearbeiten</button>`}
        <button class="btn sm" data-e="copy" data-id="${b.id}">Kopieren</button><button class="btn sm" data-e="export" data-id="${b.id}">Speichern als Datei</button><button class="btn sm" data-e="print" data-id="${b.id}">Drucken (PDF)</button>${!mineOnly(b) ? '' : `<button class="btn sm" data-e="askdel" data-id="${b.id}">Löschen</button>`}</div></div>`).join('')}
      ${broken.map(([n, E]) => `<div class="card warn"><b>blaetter/${esc(n)}</b><small>Diese Datei im Repo ist fehlerhaft:</small><ul class="errs">${E.slice(0, 5).map(e => `<li>${esc(e)}</li>`).join('')}</ul></div>`).join('')}
      <button class="btn go" data-e="new">Neues Blatt</button>
      <label class="btn file">JSON-Datei laden<input type="file" id="file" accept=".json,application/json,text/plain"></label>
      <button class="btn" data-e="paste">JSON-Text einfügen</button>
      <p class="fine">Selbst erstellte Blätter liegen nur auf diesem Gerät. Sichere sie als Datei, denn beim Löschen der Browserdaten gehen sie verloren.</p></div>`;
    app.scrollTop = keepScroll === true ? y : 0;
  }

  /* ---------- Editor ---------- */
  const at = path => path.split('.').reduce((o, k) => (o == null ? o : o[k]), B);
  function set(path, v) {
    const K = path.split('.'), last = K.pop(); let o = B;
    K.forEach((k, i) => { if (o[k] == null || typeof o[k] !== 'object') o[k] = /^\d+$/.test(K[i + 1] || last) ? [] : {}; o = o[k]; });
    if (v === undefined && !Array.isArray(o)) delete o[last]; else o[last] = v === undefined ? null : v;
  }
  const inp = (label, path, kind, more) => { const v = at(path); return `<label><span>${label}</span><input id="f-${path}" data-p="${path}" data-k="${kind}" ${more || ''} ${kind === 'num' ? 'inputmode="numeric"' : ''} value="${esc(v == null ? '' : Array.isArray(v) ? v.map(x => (kind === 'jokers' && x === null ? '?' : x)).join(', ') : v)}"></label>`; };
  const chk = (label, path) => `<label class="chk"><input type="checkbox" id="f-${path}" data-p="${path}" data-k="bool" ${at(path) ? 'checked' : ''}><span>${label}</span></label>`;
  const opt = (v, t, cur) => `<option value="${esc(v)}" ${String(cur) === String(v) ? 'selected' : ''}>${esc(t)}</option>`;
  const sel = (label, path, O, kind, cur) => `<label><span>${label}</span><select id="f-${path}" data-p="${path}" data-k="${kind || 'text'}">${O.map(([v, t]) => opt(v, t, cur === undefined ? at(path) : cur)).join('')}</select></label>`;
  function bonusSel(label, path) { // bis zu zwei Boni je Stelle
    const v = at(path), L = WK.list(v).filter(Boolean);
    const one = (k, lab) => {
      const cur = L[k] || '', many = cur.includes('|'), [f, id, n] = many ? [] : cur.split(':'), base = many ? 'choice' : f === 'free' ? 'free:' + id : cur;
      const parts = Object.fromEntries(many ? cur.split('|').map(x => { const [, a, v] = x.split(':'); return [a, v || 'frei']; }) : []);
      return `<label><span>${lab}</span><select id="f-${path}-${k}" data-p="${path}" data-k="bonus" data-n="${k}">${[['', '–'], ['reroll', '↻ Nachwürfeln'], ['extra', '+1 Extrawürfel'], ['treasure', '◆ Schatz'], ['weakest', 'Königin: wie schwächster Bereich'], ['return', '↩ Rückholen'], ['joker', 'J Zahlenjoker'], ['shift', '±1 Zahl ändern'], ['free:*', '★ freies Feld, egal wo'], ...B.areas.map(a => ['free:' + a.id, 'freies Feld: ' + a.name]), ...(B.areas.length > 1 ? [['choice', '? Auswahl aus mehreren Bereichen']] : [])].map(([a, t]) => opt(a, t, base)).join('')}</select>${f === 'free' ? `<select aria-label="Zahl" data-p="${path}" data-k="bonusnum" data-n="${k}" id="f-${path}-${k}n">${opt('', 'Zahl frei wählbar', n || '')}${Array.from({ length: 12 }, (_, i) => opt(i + 1, 'Zahl ' + (i + 1), n || '')).join('')}</select>` : ''}</label>` + (many ? `<fieldset><legend>Zur Auswahl</legend>${[...B.areas.map(a => [a.id, a.name]), ...(parts['*'] ? [['*', 'Alle Bereiche']] : [])].map(([a, t]) => `<label><span>${esc(t)}</span><select data-p="${path}" data-k="choice" data-n="${k}" data-area="${a}" id="f-${path}-${k}-${a}">${[['', 'nein'], ['frei', 'ja, Zahl frei wählbar'], ...Array.from({ length: 12 }, (_, i) => [i + 1, 'ja, Zahl ' + (i + 1)])].map(([v, x]) => opt(v, x, parts[a] || '')).join('')}</select></label>`).join('')}</fieldset>` : '');
    };
    return one(0, label) + (L.length ? one(1, 'und') : '');
  }
  const perSlot = (title, n, path, name) => `<details data-d="${path}" ${opened.has(path) ? 'open' : ''}><summary>${title}</summary>${Array.from({ length: n }, (_, i) => bonusSel(name(i), `${path}.${i}`)).join('')}</details>`;
  const clampNum = (a, k, lo, hi) => Math.max(lo, Math.min(hi, a[k] | 0 || lo));

  const block = (key, title, inner) => `<details data-d="${key}" ${opened.has(key) ? 'open' : ''}><summary>${title}</summary>${inner}</details>`;
  const maskForm = (title, path, a) => block(path, title, `<div class="mask" style="grid-template-columns:repeat(${a.cells[0].length},minmax(0,1fr))">${a.cells.map((r, y) => r.map((n, x) => `<label>${n === null ? '' : `${n}<input type="checkbox" id="f-${path}.${y}.${x}" data-p="${path}.${y}.${x}" data-k="mask" ${((at(path) || [])[y] || [])[x] ? 'checked' : ''}>`}</label>`).join('')).join('')}</div>`);
  function areaForm(a, i) {
    const p = `areas.${i}`, dice = B.dice.map(d => [d.id, d.name]), feld = k => `Feld ${k + 1}`;
    let h = inp('Name', p + '.name', 'text', 'maxlength="40"') + sel('Würfel', p + '.die', dice) + sel('Art', p + '.type', Object.entries(TYPES), 'type') +
      sel('Wert', p + '.sum', [['', 'Zahl des Würfels'], ...B.dice.flatMap((d, x) => B.dice.slice(x + 1).map(e => [d.id + ',' + e.id, `Summe ${d.name} + ${e.name}`]))], 'sum', a.sum ? (B.dice.findIndex(d => d.id === a.sum[0]) < B.dice.findIndex(d => d.id === a.sum[1]) ? a.sum : [a.sum[1], a.sum[0]]).join(',') : '') + chk('Halbe Breite (zwei Bereiche nebeneinander)', p + '.half');
    if (a.type === 'grid') {
      const H = a.cells.length, W = a.cells[0].length, [y, x] = cellSel[i] || [0, 0], ok = y < H && x < W;
      h += `<div class="two">${inp('Reihen', p + '._h', 'dim', `value="${H}"`).replace('value=""', '')}${inp('Spalten', p + '._w', 'dim', `value="${W}"`).replace('value=""', '')}</div>
        <p class="fine">Zahl 1–12, x = schon angekreuzt, leer = Lücke</p><div class="edgrid" style="grid-template-columns:repeat(${W},minmax(0,1fr))">${a.cells.map((r, yy) => r.map((n, xx) => `<input id="f-${p}.cells.${yy}.${xx}" aria-label="Reihe ${yy + 1}, Spalte ${xx + 1}" data-p="${p}.cells.${yy}.${xx}" data-k="cell" autocapitalize="off" value="${n === null ? '' : n}">`).join('')).join('')}</div>`;
      const line = (title, key, n, name) => `<details data-d="${p}.${key}" ${opened.has(p + '.' + key) ? 'open' : ''}><summary>${title}</summary>${Array.from({ length: n }, (_, k) => `<fieldset><legend>${name(k)}</legend>${inp('Punkte', `${p}.${key}.${k}.points`, 'num')}${inp('Schon ab so vielen Kreuzen (leer = volle Linie)', `${p}.${key}.${k}.need`, 'num')}${bonusSel('Bonus', `${p}.${key}.${k}.bonus`)}</fieldset>`).join('')}</details>`;
      h += line('Volle Reihen', 'rows', H, k => `Reihe ${k + 1}`) + line('Volle Spalten', 'columns', W, k => `Spalte ${k + 1}`) + (H === W ? line('Volle Diagonalen', 'diagonals', 2, k => (k ? '↗ von unten links' : '↘ von oben links')) : '');
      h += `<details data-d="${p}.cb" ${opened.has(p + '.cb') ? 'open' : ''}><summary>Bonus oder Punkte auf einzelnen Feldern</summary><div class="two"><label><span>Reihe</span><select data-k="cy" data-a="${i}">${a.cells.map((_, k) => opt(k, k + 1, ok ? y : 0)).join('')}</select></label><label><span>Spalte</span><select data-k="cx" data-a="${i}">${a.cells[0].map((_, k) => opt(k, k + 1, ok ? x : 0)).join('')}</select></label></div>${bonusSel('Bonus', `${p}.cellBonus.${ok ? y : 0}.${ok ? x : 0}`)}${inp('Punkte', `${p}.cellPoints.${ok ? y : 0}.${ok ? x : 0}`, 'num')}</details>`;
      h += inp(`Punkte nach Anzahl der Kreuze (${a.cells.flat().filter(Number.isInteger).length} Zahlen, leer = keine)`, p + '.countPoints', 'nums') + inp(`Punkte nach Anzahl der Kreuze je Reihe (${W} Zahlen, leer = keine)`, p + '.rowPoints', 'nums');
      h += block(p + '.more', 'Besondere Regeln', chk('Erst einkreisen, dann ankreuzen', p + '.double') + chk('Für jeden weiteren Würfel gleicher Zahl ein Zusatzfeld', p + '.same') + (H === 3 ? chk('1., 2., 3. gewählter Würfel nur in Reihe 1, 2, 3', p + '.rowByPick') : '') +
        chk('Würfel, die aufs Tablett wandern, auch ankreuzen', p + '.sweep') + (a.sweep ? a.cells.map((_, k) => sel(`Würfel für Reihe ${k + 1}`, `${p}.rowDice.${k}`, dice)).join('') : '') +
        sel('Feld aus zwei Würfeln', p + '.cross.0', [['', 'nein'], ...dice.map(([d, n]) => [d, 'Reihe: ' + n])], 'cross', a.cross ? a.cross[0] : '') + (a.cross ? sel('Spalte', p + '.cross.1', dice) : ''));
      h += maskForm('Nur diese Felder mit Würfeln vom Tablett', p + '.passiveCells', a) + maskForm('Nur diese Felder zählen für Linien', p + '.lineCells', a);
      if (H > 1) h += block(p + '.between', 'Boni zwischen zwei Feldern übereinander', a.cells.slice(1).map((_, y) => a.cells[0].map((_, x) => bonusSel(`Zwischen Reihe ${y + 1} und ${y + 2}, Spalte ${x + 1}`, `${p}.between.${y}.${x}`)).join('')).join(''));
    } else if (a.type === 'row') {
      const n = a.length;
      h += inp('Anzahl Felder (1–12)', p + '.length', 'len') + sel('Regel', p + '.rule', [['none', 'keine'], ['up', 'höher als davor'], ['down', 'tiefer als davor'], ['wave', 'abwechselnd höher und tiefer']]);
      if (a.rule && a.rule !== 'none') h += chk('Gleiche Zahl verboten', p + '.strict') + inp('Neustart nach dieser Zahl (leer = nie)', p + '.resetAfter', 'num');
      h += sel('Wertung', p + '.score', [['sum', 'Summe der Zahlen'], ['count', 'Punkte nach Anzahl']]);
      h += a.score === 'count' ? inp(`Punkte für 1 bis ${n} Felder (${n} Zahlen)`, p + '.points', 'nums') : inp(`Multiplikatoren (${n} Zahlen, leer = alle ×1)`, p + '.factor', 'nums') + (a.choice ? '<p class="fine">0 heißt: hier geht nur die halbe Zahl.</p>' : chk('Gleiche Zahl wie davor zählt doppelt', p + '.doubleSame')) + chk('Wahl: halbe Zahl mit Bonus oder Zahl mal Multiplikator', p + '.choice');
      h += inp(`Bonus erst ab dieser Zahl (${n} Zahlen, leer = immer)`, p + '.bonusMin', 'nums');
      if (!a.choice) h += block(p + '.effects', 'Wirkung je Zahl', chk('Zahlen haben eine Wirkung', p + '.effects').replace('data-k="bool"', 'data-k="effects"') + (a.effects ? Array.from({ length: a.sum ? 11 : 6 }, (_, k) => k + (a.sum ? 2 : 1)).map(v => `<fieldset><legend>Zahl ${v}</legend>${inp('Punkte extra', `${p}.effects.${v}.points`, 'num')}${chk('gibt den Bonus des Felds', `${p}.effects.${v}.bonus`)}${chk('auch ins nächste Feld eintragen', `${p}.effects.${v}.repeat`)}</fieldset>`).join('') : ''));
      h += inp(`Mindestwerte (${n} Zahlen, leer = keine)`, p + '.min', 'nums') + perSlot('Boni der Felder', n, p + '.bonus', feld);
    } else if (a.type === 'collect') {
      h += inp('Zahlen', p + '.numbers', 'numbers') + inp('So oft nötig (1–4)', p + '.need', 'num') + inp(`Punkte für 1 bis ${a.numbers.length} volle Zahlen (${a.numbers.length} Zahlen)`, p + '.points', 'nums') + perSlot('Boni für volle Zahlen', a.numbers.length, p + '.bonus', k => 'Zahl ' + a.numbers[k]);
    } else if (a.type === 'pyramid') {
      h += inp('Anzahl Reihen (1–6)', p + '._rows', 'prow', `value="${a.rows.length}"`).replace('value=""', '') + a.rows.map((r, k) => inp(`Reihe ${k + 1}${k ? '' : ', ganz unten'} (${a.rows[0].length - k} Zahlen)`, `${p}.rows.${k}`, k ? 'nums' : 'base')).join('') + inp('Punkte je Feld, von unten nach oben', p + '.points', 'nums');
      h += a.rows.map((r, k) => perSlot(`Boni Reihe ${k + 1}`, r.length, `${p}.bonus.${k}`, feld)).join('');
    } else if (a.type === 'bridge') {
      h += inp('Startzahl in der Mitte', p + '.start', 'num') + a.sides.map((S, r) => `<h3>${r ? 'Rechts (immer 1 höher)' : 'Links (immer 1 tiefer)'}</h3>` + inp('Punkte von innen nach außen (1–8 Zahlen)', `${p}.sides.${r}.points`, 'nums') + perSlot('Boni von innen nach außen', S.points.length, `${p}.sides.${r}.bonus`, feld)).join('');
      h += block(p + '.extra', 'Zusatzpunkte für bestimmte Zahlen', [0, 1, 2].map(k => `<div class="two">${inp('von', `${p}.extra.${k}.from`, 'num')}${inp('bis', `${p}.extra.${k}.to`, 'num')}</div>${inp('Punkte je Zahl', `${p}.extra.${k}.points`, 'num')}`).join(''));
    } else if (a.type === 'skip') {
      const m = a.numbers.length; h += inp('Zahlen von links nach rechts (1–16)', p + '.numbers', 'numbers') + inp(`Punkte für 1 bis ${m} Kreuze (${m} Zahlen)`, p + '.points', 'nums') + perSlot('Boni zwischen zwei Feldern', m - 1, p + '.between', k => `Zwischen Feld ${k + 1} (${a.numbers[k]}) und ${k + 2} (${a.numbers[k + 1]})`) + perSlot('Boni der Felder', m, p + '.bonus', feld);
    } else if (a.type === 'lanes') {
      h += inp('Felder je Zeile (1–12)', p + '.length', 'len') + inp('Anzahl Zeilen (1–5)', p + '._l', 'lanes', `value="${a.lanes.length}"`).replace('value=""', '') + a.lanes.map((R, r) => `<fieldset><legend>Zeile ${r + 1}</legend>${sel('Regel', `${p}.lanes.${r}.rule`, [['none', 'keine'], ['up', 'höher als davor'], ['down', 'tiefer als davor'], ['wave', 'abwechselnd höher und tiefer']])}${R.rule && R.rule !== 'none' ? chk('Gleiche Zahl verboten', `${p}.lanes.${r}.strict`) + inp('Neustart nach dieser Zahl (leer = nie)', `${p}.lanes.${r}.resetAfter`, 'num') : ''}${sel('Summe der Zeile', `${p}.lanes.${r}.sign`, [[0, 'zählt nicht'], [1, 'Pluspunkte'], [-1, 'Minuspunkte']], 'num', R.sign || 0)}${perSlot('Boni der Felder', a.length, `${p}.lanes.${r}.bonus`, feld)}</fieldset>`).join('') + inp(`Punkte für volle Spalten (${a.length} Zahlen, leer = keine)`, p + '.columnPoints', 'nums');
    } else if (a.type === 'regions') {
      const G = WKBlocks.regionsOf({ map: a.map }), K = Object.keys(G).sort(), N = [...new Set(Object.values(a.groups || {}))], W = a.map[0].length, H = a.map.length, [y, x] = cellSel[i] || [0, 0], ok = y < H && x < W;
      h += `<label><span>Karte: gleiche Buchstaben bilden einen Teil, Punkt = Lücke</span><textarea id="f-${p}.map" data-p="${p}.map" data-k="map" rows="${H + 1}" spellcheck="false" autocapitalize="off">${esc(a.map.join('\n'))}</textarea></label>` + inp('Hier darf man anfangen (Buchstaben)', p + '.start', 'letters') +
        inp(`Punkte für volle Spalten (${W} Zahlen, leer = keine)`, p + '.columnPoints', 'nums') + inp('Punkte je volles Feld (leer = keine)', p + '.fieldPoints', 'num') +
        block(p + '.groups', 'Gruppen mit gemeinsamem Bonus', '<p class="fine">Teile mit demselben Gruppennamen geben einen Bonus, sobald alle voll sind.</p>' + K.map(g => inp(`Teil ${esc(g)} (${G[g].length} Felder), Gruppe`, `${p}.groups.${g}`, 'text', 'maxlength="20"')).join('') + N.map(n => bonusSel(`Bonus für „${esc(n)}“`, `${p}.groupBonus.${n}`)).join('')) +
        block(p + '.cb', 'Boni auf einzelnen Feldern', `<div class="two"><label><span>Reihe</span><select data-k="cy" data-a="${i}">${a.map.map((_, k) => opt(k, k + 1, ok ? y : 0)).join('')}</select></label><label><span>Spalte</span><select data-k="cx" data-a="${i}">${[...a.map[0]].map((_, k) => opt(k, k + 1, ok ? x : 0)).join('')}</select></label></div>${bonusSel('Bonus', `${p}.cellBonus.${ok ? y : 0}.${ok ? x : 0}`)}`);
    } else if (a.type === 'split') {
      h += inp('Anzahl Doppelfelder (1–12)', p + '.length', 'len') + inp(`Multiplikatoren (${a.length} Zahlen, leer = alle ×1)`, p + '.factor', 'nums') + perSlot('Boni der unteren Hälften', a.length, p + '.bonus', feld);
    } else h += inp('Anzahl Paare (1–6)', p + '.length', 'len') + inp('Unterschied mal', p + '.factor', 'num') + inp(`Oder Multiplikator je Zahl (${a.length * 2} Zahlen, leer = keine)`, p + '.factors', 'nums') + chk('Erste minus zweite Zahl, auch Minuspunkte möglich', p + '.signed') + perSlot('Boni der einzelnen Felder', a.length * 2, p + '.cellBonus', feld) + perSlot('Boni für volle Paare', a.length, p + '.bonus', k => `Paar ${k + 1}`);
    return h + `<div class="btns"><button class="btn sm" data-e="up" data-i="${i}" ${i ? '' : 'disabled'}>Nach oben</button><button class="btn sm" data-e="down" data-i="${i}" ${i < B.areas.length - 1 ? '' : 'disabled'}>Nach unten</button><button class="btn sm" data-e="delarea" data-i="${i}" ${B.areas.length > 1 ? '' : 'disabled'}>Bereich löschen</button></div>`;
  }
  function form() {
    const y = app.scrollTop, E = check(clean()), G = Array.isArray(B.gifts) ? { '': B.gifts } : B.gifts || {}, max = Math.max(...[1, 2, 3, 4].map(n => B.rounds[n] || 1));
    const box = (id, title, inner) => `<details class="card" data-d="${id}" ${opened.has(id) ? 'open' : ''}><summary>${title}</summary>${inner}</details>`;
    app.className = ''; app.innerHTML = `<div class="ed"><header><button class="btn sm" data-e="list">‹ Blätter</button><h1>Bearbeiten</h1><button class="btn sm go" data-e="save">Speichern</button></header>
      ${inp('Name des Blatts', 'name', 'text', 'maxlength="40"')}
      ${box('dice', 'Würfel', B.dice.map((d, i) => `<div class="dice"><input type="color" aria-label="Farbe" id="f-dice.${i}.color" data-p="dice.${i}.color" data-k="text" value="${esc(d.color)}"><input aria-label="Name" id="f-dice.${i}.name" data-p="dice.${i}.name" data-k="text" maxlength="40" value="${esc(d.name)}">${chk('Joker', `dice.${i}.wild`)}</div>`).join(''))}
      ${box('game', 'Runden und Sonderregeln', `<div class="two">${[1, 2, 3, 4].map(n => inp(`Runden mit ${n} Spieler${n > 1 ? 'n' : ''}`, `rounds.${n}`, 'num')).join('')}</div>${sel('Spielstärke der Gegner, Vorgabe', 'level', [['easy', 'Leicht'], ['medium', 'Mittel'], ['hard', 'Schwer'], ['expert', 'Profi']], 'text', WK.levelOf(B))}${chk('Passt vom Tablett nichts, darf ein anderer Würfel genommen werden', 'trayFallback')}<div class="two">${inp('◆ Punkte je Bereich', 'treasure.points', 'num')}${inp('◆ ab Punkten', 'treasure.min', 'num')}</div>` + block('tracks', 'Begrenzte Leisten mit Bonus am Ende', '<p class="fine">Leer = unbegrenzt und ohne Bonus.</p>' + [['reroll', '↻ Nachwürfeln'], ['extra', '+1 Extrawürfel'], ['return', '↩ Rückholen'], ['shift', '±1 Zahl ändern']].map(([k, t]) => inp(`${t}, Felder (1–20)`, `tracks.${k}.size`, 'num') + ((B.tracks || {})[k] && B.tracks[k].size ? bonusSel('Bonus am letzten Feld', `tracks.${k}.bonus`) : '')).join('') + inp('J Zahlenjoker der Reihe nach (1–6, ? = frei)', 'tracks.joker.values', 'jokers') + ((B.tracks || {}).joker && B.tracks.joker.values ? bonusSel('Bonus am letzten Joker', 'tracks.joker.bonus') : '')))}
      ${box('gifts', 'Geschenke zum Rundenbeginn', `<label class="chk"><input type="checkbox" data-k="giftmode" ${Array.isArray(B.gifts) || !B.gifts ? '' : 'checked'}><span>Je nach Spielerzahl verschieden</span></label>` + Object.keys(G).map(k => (k ? `<h3>${k} Spieler</h3>` : '') + Array.from({ length: k ? B.rounds[k] || 1 : max }, (_, r) => bonusSel(`Runde ${r + 1}`, `gifts.${k ? k + '.' : ''}${r}`)).join('')).join(''))}
      <h2>Bereiche</h2>${B.areas.map((a, i) => box('area-' + a.id, `<i style="background:${esc((B.dice.find(d => d.id === a.die) || {}).color || '#fff')}"></i>${esc(a.name || 'ohne Namen')} <small>${TYPES[a.type]}</small>`, opened.has('area-' + a.id) ? areaForm(a, i) : '')).join('')}
      <button class="btn" data-e="addarea" ${B.areas.length < 8 ? '' : 'disabled'}>Bereich hinzufügen</button>
      ${E.length ? `<div class="card warn"><b>Noch zu klären</b><ul class="errs">${E.map(e => `<li>${esc(human(e))}</li>`).join('')}</ul></div>` : `<h2>Vorschau</h2><div class="prev">${sheet({ sheet: newSheet(clean()), r: 0, x: 0, s: 0, w: 0 }, clean(), [])}</div>`}
      <button class="btn" data-e="text">Als JSON-Text bearbeiten</button></div>`;
    app.scrollTop = y;
  }
  const human = e => e.replace(/^areas\[(\d+)\]\.?/, (m, i) => `Bereich „${(B.areas[i] || {}).name || +i + 1}“, `).replace(/^dice\[(\d+)\]/, (m, i) => `Würfel ${+i + 1}`)
    .replace(/, countPoints/, ', Punkte nach Anzahl').replace(/, points/, ', Punkte').replace(/, factor/, ', Multiplikatoren').replace(/, min/, ', Mindestwerte').replace(/, numbers/, ', Zahlen').replace(/, need/, ', so oft nötig').replace(/, length/, ', Anzahl').replace(/, cells/, ', Felder').replace(/, rowPoints/, ', Punkte je Reihe').replace(/, columnPoints/, ', Punkte für Spalten').replace(/, map/, ', Karte').replace(/, start/, ', Start').replace(/, rowDice/, ', Würfel je Reihe').replace(/, sides\[0\]/, ', links').replace(/, sides\[1\]/, ', rechts').replace(/, rows/, ', Reihen').replace(/^name/, 'Name des Blatts');
  /* Entfernt leere Angaben und passt Listenlängen an, damit das JSON schlank bleibt */
  function clean() {
    const b = copy(B), has = x => WK.list(x).some(Boolean), anyB = L => (L || []).some(has);
    if (b.gifts && !Array.isArray(b.gifts)) for (const k in b.gifts) b.gifts[k] = fit(b.gifts[k], b.rounds[k] || 1, null);
    else b.gifts = fit(b.gifts, Math.max(...[1, 2, 3, 4].map(n => b.rounds[n] || 1)), null);
    if (b.trayFallback === false) delete b.trayFallback;
    b.dice.forEach(d => { if (!d.wild) delete d.wild; });
    if (b.tracks) { for (const k in b.tracks) { const t = b.tracks[k]; if (!t || (k === 'joker' ? !t.values : t.size === undefined)) delete b.tracks[k]; else if (!has(t.bonus)) delete t.bonus; } if (!Object.keys(b.tracks).length) delete b.tracks; }
    const list1 = (o, k, n) => { if (!o[k]) return; o[k] = fit(o[k], n, null); if (!anyB(o[k])) delete o[k]; };
    const list2 = (o, k, h, w) => { if (!o[k]) return; o[k] = fit(o[k], h, null).map(r => fit(r, w, null)); if (!o[k].some(anyB)) delete o[k]; };
    b.areas.forEach(a => {
      for (const k of ['double', 'same', 'rowByPick', 'sweep', 'choice', 'signed']) if (!a[k]) delete a[k];
      if (a.type === 'bridge') { a.sides.forEach(S => list1(S, 'bonus', S.points.length)); if (a.extra) { a.extra = a.extra.filter(e => e && Object.values(e).some(v => v != null)); if (!a.extra.length) delete a.extra; } return; }
      if (a.type === 'skip') { list1(a, 'between', a.numbers.length - 1); list1(a, 'bonus', a.numbers.length); return; }
      if (a.type === 'lanes') { a.lanes.forEach(R => { list1(R, 'bonus', a.length); if (!R.rule || R.rule === 'none') { delete R.rule; delete R.strict; delete R.resetAfter; } if (!R.strict) delete R.strict; if (!R.sign) delete R.sign; }); return; }
      if (a.type === 'regions') { list2(a, 'cellBonus', a.map.length, a.map[0].length); const G = WKBlocks.regionsOf({ map: a.map }); if (a.groups) for (const g in a.groups) if (!a.groups[g] || !G[g]) delete a.groups[g]; if (a.groups && !Object.keys(a.groups).length) delete a.groups; if (a.groupBonus) { for (const n in a.groupBonus) if (!has(a.groupBonus[n]) || !Object.values(a.groups || {}).includes(n)) delete a.groupBonus[n]; if (!Object.keys(a.groupBonus).length) delete a.groupBonus; } return; }
      if (a.type === 'pairs') list1(a, 'cellBonus', a.length * 2);
      if (a.type === 'grid') {
        const H = a.cells.length, W = a.cells[0].length; list2(a, 'between', H - 1, W); if (H !== 3) delete a.rowByPick;
        for (const k of ['passiveCells', 'lineCells']) if (a[k]) { a[k] = fit(a[k], H, null).map(r => fit(r, W, 0).map(n => (n ? 1 : 0))); if (!a[k].flat().some(Boolean)) delete a[k]; }
        if (a.sweep) a.rowDice = fit(a.rowDice, H, null).map(d => d || b.dice[0].id); else delete a.rowDice;
      }
      if (a.type === 'row' && a.effects) for (const v in a.effects) { const e = a.effects[v]; for (const k in e) if (!e[k]) delete e[k]; if (!Object.keys(e).length) delete a.effects[v]; }
      if (a.type === 'row' && a.choice) { delete a.doubleSame; delete a.effects; if (!a.factor) a.factor = Array(a.length).fill(1); }
      if (!a.half) delete a.half;
      if (a.type === 'grid') {
        const H = a.cells.length, W = a.cells[0].length, L = (k, n) => { if (!a[k]) return; a[k] = fit(a[k], n, null).map(l => { if (!l) return null; const o = {}; if (l.points) o.points = l.points; if (l.need) o.need = l.need; if (has(l.bonus)) o.bonus = l.bonus; return o.points || o.bonus ? o : null; }); if (!a[k].some(Boolean)) delete a[k]; };
        L('rows', H); L('columns', W); if (H === W) L('diagonals', 2); else delete a.diagonals;
        if (a.cellBonus) { a.cellBonus = fit(a.cellBonus, H, null).map(r => fit(r, W, null)); if (!a.cellBonus.some(anyB)) delete a.cellBonus; }
        if (a.cellPoints) { a.cellPoints = fit(a.cellPoints, H, null).map(r => fit(r, W, 0).map(n => n || 0)); if (!a.cellPoints.flat().some(Boolean)) delete a.cellPoints; }
      } else if (a.type === 'pyramid') { if (a.bonus) { a.bonus = a.rows.map((r, k) => fit(a.bonus[k], (r || []).length, null)); if (!a.bonus.some(anyB)) delete a.bonus; } } else if (a.bonus) { a.bonus = fit(a.bonus, a.type === 'collect' ? a.numbers.length : a.length, null); if (!anyB(a.bonus)) delete a.bonus; }
      if (a.type === 'row') { if (!a.rule || a.rule === 'none') { delete a.strict; delete a.resetAfter; } if (!a.strict) delete a.strict; if (a.score === 'count') { delete a.factor; delete a.doubleSame; delete a.choice; } else delete a.points; if (!a.doubleSame) delete a.doubleSame; }
    });
    return b;
  }
  const newArea = (type, old) => {
    const a = { id: old.id, name: old.name, die: old.die, type }; if (old.half) a.half = true; if (old.sum) a.sum = old.sum;
    return Object.assign(a, { grid: { cells: [[1, 2, 3], [4, 5, 6]], rows: [{ points: 5 }, { points: 5 }] }, row: { length: 6, rule: 'none', score: 'sum' }, collect: { numbers: [1, 2, 3, 4, 5, 6], need: 2, points: [3, 7, 12, 18, 25, 33] }, pyramid: { rows: [[1, 2, 3], [4, 5], [6]], points: [2, 4, 8] }, pairs: { length: 4, factor: 2 },
      bridge: { start: old.sum ? 7 : 4, sides: old.sum ? [{ points: [1, 3, 6, 10, 15] }, { points: [1, 3, 6, 10, 15] }] : [{ points: [2, 6, 12] }, { points: [3, 9] }] }, skip: { numbers: [3, 1, 5, 2, 6, 4, 1, 3], points: [1, 3, 6, 10, 14, 19, 25, 32] },
      lanes: { length: 5, lanes: [{ rule: 'up' }, { sign: 1 }], columnPoints: [2, 4, 7, 11, 16] }, regions: { map: ['aabb', 'acbd', 'ccdd'], start: ['a', 'c'], columnPoints: [4, 5, 6, 8] }, split: { length: 5 } }[type]);
  };
  const keep = () => save(DRAFT, B);
  function edit(b) { B = copy(b); opened = new Set(); cellSel = {}; form(); app.scrollTop = 0; }

  app.addEventListener('toggle', e => {
    const d = e.target.dataset && e.target.dataset.d; if (!d || !B) return;
    const was = opened.has(d);
    if (e.target.open) opened.add(d); else opened.delete(d);
    if (!was && e.target.open && d.startsWith('area-')) form();
  }, true);
  app.addEventListener('change', e => {
    const t = e.target, { p, k, n } = t.dataset;
    if (t.id === 'file') { const f = t.files[0]; if (f) { if (f.size > 500000) problems(['Die Datei ist zu groß für ein Blatt.'], 'Laden nicht möglich'); else f.text().then(importText); } t.value = ''; return; }
    if (!B || !k) return;
    const s = t.value.trim(), num = x => (/^-?\d+$/.test(x) ? +x : x), nums = s ? s.split(/[\s,;]+/).filter(Boolean).map(num) : undefined, a = p && p.startsWith('areas.') ? B.areas[p.split('.')[1]] : null;
    if (k === 'text') set(p, /\.groups\./.test(p) ? s.replace(/\./g, '') : s);
    else if (k === 'bool') set(p, t.checked);
    else if (k === 'num') { const v = s === '' ? undefined : num(s); set(p, v); }
    else if (k === 'nums') set(p, nums || (/\.(countPoints|factor|min|rowPoints|columnPoints|factors|bonusMin)$/.test(p) ? undefined : []));
    else if (k === 'numbers') { if (nums) a.numbers = nums.slice(0, a.type === 'skip' ? 16 : 12); }
    else if (k === 'mask') { const [, i, key, y, x] = p.split('.'), A = B.areas[i]; A[key] = fit(A[key], A.cells.length, null).map(r => fit(r, A.cells[0].length, 0)); A[key][y][x] = t.checked ? 1 : 0; }
    else if (k === 'effects') { if (t.checked) a.effects = a.effects || {}; else delete a.effects; }
    else if (k === 'cross') { if (s) a.cross = [s, a.cross && a.cross[1] !== s ? a.cross[1] : B.dice.find(d => d.id !== s).id]; else delete a.cross; if (a.cross && (a.cells.length < 6 || a.cells[0].length < 6)) a.cells = Array.from({ length: 6 }, () => [1, 1, 1, 1, 1, 1]); }
    else if (k === 'lanes') { const m = Math.max(1, Math.min(5, +s | 0 || 1)); a.lanes = Array.from({ length: m }, (_, r) => a.lanes[r] || { sign: 1 }); }
    else if (k === 'letters') a.start = [...new Set(s.replace(/[\s,;]+/g, ''))];
    else if (k === 'map') { const L = s.split(/\n/).map(r => r.trim()).filter(Boolean).slice(0, 8), m = Math.min(16, Math.max(1, ...L.map(r => r.length))); if (L.length) a.map = L.map(r => r.slice(0, 16).padEnd(m, '.')); }
    else if (k === 'jokers') set(p, s ? s.split(/[\s,;]+/).filter(Boolean).map(x => (x === '?' ? null : num(x))) : undefined);
    else if (k === 'len') { a.length = Math.max(1, Math.min(a.type === 'pairs' ? 6 : 12, +s | 0 || 1)); }
    else if (k === 'dim') { const H = p.endsWith('_h') ? Math.max(1, Math.min(8, +s | 0)) : a.cells.length, W = p.endsWith('_w') ? Math.max(1, Math.min(8, +s | 0)) : a.cells[0].length; a.cells = fit(a.cells, H, null).map(r => fit(r, W, null)); }
    else if (k === 'prow') { const w = a.rows[0].length, H = Math.max(1, Math.min(6, w, +s | 0)); a.rows = Array.from({ length: H }, (_, y) => fit(a.rows[y], w - y, 1)); a.points = fit(a.points, H, 1); }
    else if (k === 'base') { if (nums) { a.rows[0] = nums.slice(0, 8); const w = a.rows[0].length; a.rows = a.rows.slice(0, w).map((r, y) => (y ? fit(r, w - y, 1) : r)); a.points = fit(a.points, a.rows.length, 1); } }
    else if (k === 'cell') set(p, s === '' ? null : /^x$/i.test(s) ? 'x' : num(s));
    else if (k === 'type') { const i = +p.split('.')[1]; B.areas[i] = newArea(s, B.areas[i]); }
    else if (k === 'sum') { if (s) a.sum = s.split(','); else delete a.sum; }
    else if (k === 'cy' || k === 'cx') { const i = t.dataset.a, c = cellSel[i] || [0, 0]; c[k === 'cy' ? 0 : 1] = +s; cellSel[i] = c; }
    else if (k === 'bonus' || k === 'bonusnum' || k === 'choice') {
      const L = WK.list(at(p)).filter(Boolean);
      if (k === 'choice') {
        const C = (L[+n] || '').split('|').filter(x => x && x.split(':')[1] !== t.dataset.area);
        if (s) C.push('free:' + t.dataset.area + (s === 'frei' ? '' : ':' + s));
        const ord = x => B.areas.findIndex(y => y.id === x.split(':')[1]);
        L[+n] = C.sort((x, y) => ord(x) - ord(y)).join('|');
      } else if (k === 'bonus') L[+n] = s === 'choice' ? B.areas.slice(0, 2).map(x => 'free:' + x.id).join('|') : s; else L[+n] = L[+n].split(':').slice(0, 2).join(':') + (s ? ':' + s : '');
      const M = L.filter(Boolean); set(p, M.length > 1 ? M : M[0] || null);
    } else if (k === 'giftmode') { if (t.checked) { const G = B.gifts || []; B.gifts = { 1: copy(G), 2: copy(G), 3: copy(G), 4: copy(G) }; } else B.gifts = copy(B.gifts[1] || []); }
    keep();
    const id = document.activeElement && document.activeElement.id;
    setTimeout(() => { const f = (document.activeElement && document.activeElement.id) || id; form(); const el = f && document.getElementById(f); if (el) el.focus({ preventScroll: true }); }, 0);
  });

  const E = {
    home() { ctx.home(); }, list() { list(); },
    use(d) { save(KEYS.USE, d.id); list(); },
    edit(d) { const b = own().find(x => x.id === d.id); if (load(DRAFT, null)) return E.conflict(d.id); edit(b); },
    conflict() { open('<h2>Es gibt noch einen Entwurf</h2><p>Bearbeite ihn zuerst weiter oder verwirf ihn in der Übersicht.</p><button class="btn go" data-do="close">Gut</button>'); },
    copy(d) { const b = copy(ctx.boards().find(x => x.id === d.id)); b.id = freeId(b.id); b.name = (b.name + ' Kopie').slice(0, 40); store(b); list(); },
    export(d) { exportBoard(ctx.boards().find(x => x.id === d.id)); },
    print(d) { const b = ctx.boards().find(x => x.id === d.id); open(`<h2>„${esc(b.name)}“ drucken</h2><p>Das PDF hat nur Umrisse und Schrift, damit wenig Tinte verbraucht wird. Die Buchstaben A, B, C … stehen für die Bereiche, es ist also auch schwarzweiß lesbar.</p><button class="btn go" data-e="pdf" data-per="2" data-id="${b.id}">2 Blätter pro A4-Seite</button><button class="btn" data-e="pdf" data-per="1" data-id="${b.id}">1 großes Blatt pro Seite</button><button class="btn" data-do="close">Zurück</button>`); },
    pdf(d) { const b = ctx.boards().find(x => x.id === d.id); close(); exportPdf(b, +d.per); },
    askdel(d) { const b = own().find(x => x.id === d.id); open(`<h2>„${esc(b.name)}“ löschen?</h2><p>Das Blatt ist dann weg, wenn du es nicht als Datei gesichert hast. Eine laufende Partie damit kannst du noch zu Ende spielen.</p><button class="btn go" data-do="close">Behalten</button><button class="btn" data-e="del" data-id="${b.id}">Löschen</button>`); },
    del(d) { const o = load(KEYS.SHEETS, {}); delete o[d.id]; save(KEYS.SHEETS, o); close(); list(); },
    new() {
      if (load(DRAFT, null)) return E.conflict();
      edit({ format: FORMAT, version: 1, id: freeId('blatt'), name: 'Mein Blatt', dice: ['Orange', 'Gelb', 'Grün', 'Blau', 'Lila', 'Weiß'].map((n, i) => ({ id: 'w' + (i + 1), name: n, color: RIFF.dice[i].color, ...(i === 5 ? { wild: true } : {}) })), rounds: { 1: 6, 2: 6, 3: 5, 4: 5 }, gifts: [null, null, null, null, null, null], treasure: { points: 2, min: 12 }, areas: [newArea('grid', { id: 'b1', name: 'Bereich 1', die: 'w1' })] }); keep();
    },
    resume() { edit(load(DRAFT, null)); }, drop() { save(DRAFT, null); list(); },
    save() {
      const b = clean(), P = check(b); if (P.length) return problems(P.map(human), 'So noch nicht spielbar');
      if (!store(b)) return problems(['Der Speicher im Browser ist voll oder gesperrt. Sichere das Blatt als JSON-Text.'], 'Speichern nicht möglich');
      save(DRAFT, null); save(KEYS.USE, b.id); list();
    },
    addarea() { let n = B.areas.length + 1; while (B.areas.some(a => a.id === 'b' + n)) n++; const d = B.dice.find(x => !x.wild && !B.areas.some(a => a.die === x.id)) || B.dice[0]; B.areas.push(newArea('row', { id: 'b' + n, name: 'Bereich ' + n, die: d.id })); opened.add('area-b' + n); keep(); form(); },
    delarea(d) {
      const id = B.areas[d.i].id, drop = x => { if (x === null || typeof x !== 'object') return typeof x === 'string' && x.startsWith('free:') ? x.split('|').filter(y => y.split(':')[1] !== id).join('|') || null : x; for (const k in x) x[k] = drop(x[k]); return x; };
      B.areas.splice(d.i, 1); drop(B); cellSel = {}; keep(); form();
    },
    move(i, j) { const A = B.areas; [A[i], A[j]] = [A[j], A[i]]; cellSel = {}; keep(); form(); }, up(d) { E.move(+d.i, d.i - 1); }, down(d) { E.move(+d.i, +d.i + 1); },
    paste() { open('<h2>JSON-Text einfügen</h2><textarea id="json" rows="12" spellcheck="false" autocapitalize="off" aria-label="JSON-Text"></textarea><button class="btn go" data-e="load">Laden</button><button class="btn" data-do="close">Zurück</button>'); },
    load() { importText(document.getElementById('json').value); },
    text() { open(`<h2>JSON-Text</h2><textarea id="json" rows="16" spellcheck="false" autocapitalize="off" aria-label="JSON-Text">${esc(pretty(clean()))}</textarea><p class="fine" id="jerr"></p><button class="btn go" data-e="takes">Übernehmen</button><button class="btn" data-do="close">Zurück</button>`); },
    takes() {
      let b; const out = t => { document.getElementById('jerr').textContent = t; };
      try { b = JSON.parse(document.getElementById('json').value); } catch (e) { return out('Kein gültiges JSON. ' + e.message); }
      const P = check(b); if (P.length) return out(P.slice(0, 5).join(' | '));
      b.id = B.id; B = b; keep(); close(); form();
    }
  };
  return { list, click(b) { const f = E[b.dataset.e]; if (f) f(b.dataset); } };
};
