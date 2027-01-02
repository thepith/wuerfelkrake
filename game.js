/* Würfelameise – Regeln, Blattprüfung und Computergegner, ohne Oberfläche.
   Aufbau der Blätter: docs/blatt-format.md */
(function (root) {
  'use strict';
  const X = root.WKBlocks || require('./bausteine.js'), XT = X.T;
  const FORMAT = 'wuerfelameise-blatt', OLD_NAME = 'wuerfelkrake'; // früherer Name: ältere Blattdateien und Spielstände bleiben lesbar
  const SIMPLE = ['reroll', 'extra', 'treasure', 'weakest', 'return', 'joker', 'shift'];
  const list = x => (x == null ? [] : Array.isArray(x) ? x : [x]);

  const RIFF = {
    format: FORMAT, version: 1, id: 'riff', name: 'Waldboden',
    dice: [
      { id: 'koralle', name: 'Ahorn', color: '#f08a3c' }, { id: 'muschel', name: 'Honig', color: '#f4cf3a' },
      { id: 'tang', name: 'Moos', color: '#52b45a' }, { id: 'krebs', name: 'Tau', color: '#4a90e2' },
      { id: 'tinte', name: 'Veilchen', color: '#9a6fdc' }, { id: 'perle', name: 'Zucker', color: '#fbf7ee', wild: true }
    ],
    rounds: { 1: 6, 2: 6, 3: 5, 4: 5 },
    gifts: ['reroll', 'extra', 'reroll', 'free:*', 'extra', null],
    treasure: { points: 2, min: 12 }, trayFallback: true, level: 'medium',
    areas: [
      { id: 'koralle', name: 'Ameisenhügel', die: 'koralle', type: 'pyramid', half: true,
        rows: [[3, 6, 1, 4, 2, 5], [5, 2, 4, 6, 1], [1, 3, 6, 2]], points: [2, 5, 9],
        bonus: [[null, null, null, null, null, null], [null, 'reroll', null, 'extra', null], ['free:krebs', 'free:tinte', 'free:tang', 'free:muschel']] },
      { id: 'muschel', name: 'Honigvorrat', die: 'muschel', type: 'collect', half: true, numbers: [1, 2, 3, 4, 5, 6], need: 2,
        points: [4, 9, 15, 22, 30, 40], bonus: ['free:tang', 'reroll', 'treasure', 'extra', 'free:tinte', 'free:koralle'] },
      { id: 'tang', name: 'Moospfad', die: 'tang', type: 'row', length: 10, rule: 'wave', score: 'count',
        points: [1, 3, 5, 8, 11, 15, 20, 26, 33, 41], bonus: [null, null, 'reroll', null, 'free:krebs', null, 'extra', 'free:koralle', null, 'treasure'] },
      { id: 'krebs', name: 'Tautropfen', die: 'krebs', type: 'pairs', length: 5, factor: 2, bonus: ['reroll', 'free:muschel', 'extra', 'treasure', 'free:tang'] },
      { id: 'tinte', name: 'Veilchen', die: 'tinte', type: 'row', length: 7, rule: 'none', score: 'sum', doubleSame: true,
        bonus: [null, 'reroll', null, 'free:koralle', 'extra', 'treasure', 'free:muschel'] }
    ]
  };

  /* ---------- Prüfung: liefert Liste verständlicher Fehler ---------- */
  function check(b) { try { return checkAll(b); } catch (e) { return ['Datei: Der Aufbau ist fehlerhaft.']; } }
  function checkAll(b) {
    const E = [], err = (p, t) => { if (E.length < 20) E.push(p + ': ' + t); };
    const isO = o => o && typeof o === 'object' && !Array.isArray(o), int = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;
    if (!isO(b)) return ['Datei: Das ist kein Blatt.'];
    if (b.format !== FORMAT && b.format !== OLD_NAME + '-blatt') err('format', `muss "${FORMAT}" sein`);
    if (b.version !== 1) err('version', 'muss 1 sein');
    const idOk = s => typeof s === 'string' && /^[a-z0-9][a-z0-9_-]{0,39}$/.test(s), nameOk = s => typeof s === 'string' && s.trim() && s.length <= 40;
    if (!idOk(b.id)) err('id', 'nur Kleinbuchstaben a–z, Ziffern, - und _, höchstens 40 Zeichen');
    if (!nameOk(b.name)) err('name', 'fehlt oder ist länger als 40 Zeichen');
    const D = Array.isArray(b.dice) ? b.dice : [], A = Array.isArray(b.areas) ? b.areas : [];
    if (D.length !== 6) err('dice', 'genau 6 Würfel nötig');
    D.forEach((d, i) => {
      const p = `dice[${i}]`;
      if (!isO(d)) return err(p, 'muss ein Objekt sein');
      if (!idOk(d.id)) err(p + '.id', 'fehlt oder ist ungültig');
      if (D.findIndex(e => e && e.id === d.id) !== i) err(p + '.id', `"${d.id}" ist doppelt`);
      if (!nameOk(d.name)) err(p + '.name', 'fehlt');
      if (!/^#[0-9a-f]{6}$/i.test(d.color)) err(p + '.color', 'Farbe als #rrggbb angeben');
    });
    if (A.length < 1 || A.length > 8) err('areas', '1 bis 8 Bereiche nötig');
    const ids = A.map(a => a && a.id), dids = D.map(d => d && d.id);
    const bonus = (x, p) => list(x).forEach(s => {
      if (s === null) return;
      if (SIMPLE.includes(s)) return;
      for (const part of typeof s === 'string' ? s.split('|') : ['']) { // "a|b" = eins davon wählen
        const m = part.match(/^free:(\*|[a-z0-9_-]+)(?::(\d{1,2}))?$/);
        if (!m) return err(p, `unbekannter Bonus ${JSON.stringify(s)}`);
        if (m[1] !== '*' && !ids.includes(m[1])) err(p, `Bereich "${m[1]}" gibt es nicht`);
        if (m[2] && !int(+m[2], 1, 12)) err(p, 'Zahl beim freien Feld muss 1 bis 12 sein');
      }
    });
    const nums = (x, p, len, lo, hi) => {
      if (!Array.isArray(x) || x.length !== len) return err(p, `Liste mit genau ${len} Einträgen nötig`);
      x.forEach((n, i) => { if (!int(n, lo, hi)) err(`${p}[${i}]`, `ganze Zahl von ${lo} bis ${hi} nötig`); });
    };
    const bonusList = (x, p, len) => { if (x === undefined) return; if (!Array.isArray(x) || x.length !== len) return err(p, `Liste mit genau ${len} Einträgen nötig`); x.forEach((s, i) => bonus(s, `${p}[${i}]`)); };
    if (!isO(b.rounds)) err('rounds', 'fehlt'); else for (const n of [1, 2, 3, 4]) if (!int(b.rounds[n], 1, 12)) err(`rounds.${n}`, 'ganze Zahl von 1 bis 12 nötig');
    if (b.gifts !== undefined) {
      const G = Array.isArray(b.gifts) ? { '': b.gifts } : isO(b.gifts) ? b.gifts : null;
      if (!G) err('gifts', 'muss eine Liste sein oder je Spielerzahl eine Liste enthalten');
      else for (const k in G) {
        if (k && !/^[1-4]$/.test(k)) err('gifts', `"${k}" ist keine Spielerzahl von 1 bis 4`);
        if (!Array.isArray(G[k])) err(`gifts${k && '.' + k}`, 'Liste nötig'); else G[k].forEach((s, i) => bonus(s, `gifts${k && '.' + k}[${i}]`));
      }
    }
    if (b.treasure !== undefined && !(isO(b.treasure) && int(b.treasure.points, 0, 100) && int(b.treasure.min, 0, 999))) err('treasure', 'points (0–100) und min (0–999) nötig');
    if (b.tracks !== undefined) {
      if (!isO(b.tracks)) err('tracks', 'muss ein Objekt sein'); else for (const k in b.tracks) {
        const t = b.tracks[k], p = 'tracks.' + k;
        if (!['reroll', 'extra', 'return', 'joker', 'shift'].includes(k)) err(p, 'reroll, extra, return, joker oder shift'); else if (!isO(t)) err(p, 'muss ein Objekt sein');
        else if (k === 'joker') { if (!Array.isArray(t.values) || !t.values.length || t.values.length > 12 || !t.values.every(n => n === null || int(n, 1, 6))) err(p + '.values', '1 bis 12 Einträge nötig: Zahl 1–6 oder null für frei'); } else if (!int(t.size, 1, 20)) err(p + '.size', 'ganze Zahl von 1 bis 20 nötig');
        if (isO(t)) bonus(t.bonus, p + '.bonus');
      }
    }
    if (b.level !== undefined && !['easy', 'medium', 'hard', 'expert'].includes(b.level)) err('level', 'easy, medium, hard oder expert nötig');
    if (b.trayFallback !== undefined && typeof b.trayFallback !== 'boolean') err('trayFallback', 'true oder false nötig');
    A.forEach((a, i) => {
      const p = `areas[${i}]`;
      if (!isO(a)) return err(p, 'muss ein Objekt sein');
      if (!idOk(a.id)) err(p + '.id', 'fehlt oder ist ungültig');
      if (ids.indexOf(a.id) !== i) err(p + '.id', `"${a.id}" ist doppelt`);
      if (!nameOk(a.name)) err(p + '.name', 'fehlt');
      if (!dids.includes(a.die)) err(p + '.die', `Würfel "${a.die}" gibt es nicht`);
      if (a.sum !== undefined && !(Array.isArray(a.sum) && a.sum.length === 2 && a.sum[0] !== a.sum[1] && a.sum.every(d => dids.includes(d)))) err(p + '.sum', 'zwei verschiedene vorhandene Würfel nötig');
      if (a.type === 'grid') {
        const C = a.cells;
        if (!Array.isArray(C) || C.length < 1 || C.length > 8 || !C.every(r => Array.isArray(r) && r.length === C[0].length && r.length >= 1 && r.length <= 8)) return err(p + '.cells', '1 bis 8 gleich lange Reihen mit 1 bis 8 Feldern nötig');
        C.forEach((r, y) => r.forEach((n, x) => { if (!(n === null || n === 'x' || int(n, 1, 12))) err(`${p}.cells[${y}][${x}]`, 'Zahl 1–12, "x" oder null nötig'); }));
        if (!C.flat().some(n => Number.isInteger(n))) err(p + '.cells', 'mindestens ein Zahlenfeld nötig');
        const lines = (L, q, len) => {
          if (L === undefined) return;
          if (!Array.isArray(L) || L.length !== len) return err(q, `Liste mit genau ${len} Einträgen nötig`);
          L.forEach((l, k) => { if (l === null) return; if (!isO(l)) return err(`${q}[${k}]`, 'Objekt oder null nötig'); if (l.points !== undefined && !int(l.points, 0, 999)) err(`${q}[${k}].points`, 'ganze Zahl nötig'); if (l.need !== undefined && !int(l.need, 1, 8)) err(`${q}[${k}].need`, 'ganze Zahl von 1 bis 8 nötig'); bonus(l.bonus, `${q}[${k}].bonus`); });
        };
        lines(a.rows, p + '.rows', C.length); lines(a.columns, p + '.columns', C[0].length);
        if (list(a.diagonals).some(Boolean) && C.length !== C[0].length) err(p + '.diagonals', 'nur bei quadratischem Raster möglich');
        lines(a.diagonals, p + '.diagonals', 2);
        if (a.cellBonus !== undefined) { if (!Array.isArray(a.cellBonus) || a.cellBonus.length !== C.length) err(p + '.cellBonus', 'muss so groß sein wie cells'); else a.cellBonus.forEach((r, y) => bonusList(r, `${p}.cellBonus[${y}]`, C[0].length)); }
        if (a.cellPoints !== undefined) { if (!Array.isArray(a.cellPoints) || a.cellPoints.length !== C.length) err(p + '.cellPoints', 'muss so groß sein wie cells'); else a.cellPoints.forEach((r, y) => nums(r, `${p}.cellPoints[${y}]`, C[0].length, 0, 999)); }
        const mask = k => { if (a[k] !== undefined && (!Array.isArray(a[k]) || a[k].length !== C.length || !a[k].every(r => Array.isArray(r) && r.length === C[0].length && r.every(n => n === 0 || n === 1)))) err(`${p}.${k}`, 'muss so groß sein wie cells und nur 0 und 1 enthalten'); };
        mask('lineCells'); mask('passiveCells');
        for (const k of ['double', 'same', 'sweep', 'rowByPick']) if (a[k] !== undefined && typeof a[k] !== 'boolean') err(`${p}.${k}`, 'true oder false nötig');
        if (a.rowByPick && C.length !== 3) err(p + '.rowByPick', 'nur bei genau 3 Reihen möglich');
        if (a.rowPoints !== undefined) nums(a.rowPoints, p + '.rowPoints', C[0].length, 0, 999);
        if (a.between !== undefined) { if (!Array.isArray(a.between) || a.between.length !== C.length - 1) err(p + '.between', `Liste mit genau ${C.length - 1} Reihen nötig`); else a.between.forEach((r, y) => bonusList(r, `${p}.between[${y}]`, C[0].length)); }
        if (a.rowDice !== undefined && !(Array.isArray(a.rowDice) && a.rowDice.length === C.length && a.rowDice.every(d => dids.includes(d)))) err(p + '.rowDice', `genau ${C.length} vorhandene Würfel nötig`);
        if (a.sweep && !a.rowDice) err(p + '.rowDice', 'bei sweep nötig');
        if (a.cross !== undefined && !(Array.isArray(a.cross) && a.cross.length === 2 && a.cross[0] !== a.cross[1] && a.cross.every(d => dids.includes(d)))) err(p + '.cross', 'zwei verschiedene vorhandene Würfel nötig');
        if (a.cross && (C.length < 6 || C[0].length < 6)) err(p + '.cross', 'nur bei mindestens 6 × 6 Feldern möglich');
        if (a.countPoints !== undefined) nums(a.countPoints, p + '.countPoints', C.flat().filter(n => Number.isInteger(n)).length, 0, 9999);
      } else if (a.type === 'pyramid') {
        if (!Array.isArray(a.rows) || a.rows.length < 1 || a.rows.length > 6) return err(p + '.rows', '1 bis 6 Reihen nötig');
        a.rows.forEach((r, k) => { if (!Array.isArray(r) || r.length < 1 || r.length > 8) return err(`${p}.rows[${k}]`, '1 bis 8 Zahlen nötig'); if (k && r.length !== list(a.rows[k - 1]).length - 1) err(`${p}.rows[${k}]`, 'muss ein Feld kürzer sein als die Reihe davor'); nums(r, `${p}.rows[${k}]`, r.length, 1, 12); });
        nums(a.points, p + '.points', a.rows.length, 0, 999);
        if (a.bonus !== undefined) { if (!Array.isArray(a.bonus) || a.bonus.length !== a.rows.length) err(p + '.bonus', 'muss so groß sein wie rows'); else a.bonus.forEach((r, k) => bonusList(r, `${p}.bonus[${k}]`, list(a.rows[k]).length)); }
      } else if (a.type === 'collect') {
        if (!Array.isArray(a.numbers) || a.numbers.length < 1 || a.numbers.length > 12) return err(p + '.numbers', '1 bis 12 Zahlen nötig');
        nums(a.numbers, p + '.numbers', a.numbers.length, 1, 12);
        if (!int(a.need, 1, 4)) err(p + '.need', 'ganze Zahl von 1 bis 4 nötig');
        nums(a.points, p + '.points', a.numbers.length, 0, 9999); bonusList(a.bonus, p + '.bonus', a.numbers.length);
      } else if (a.type === 'row') {
        if (!int(a.length, 1, 12)) return err(p + '.length', 'ganze Zahl von 1 bis 12 nötig');
        if (!['none', 'up', 'down', 'wave'].includes(a.rule === undefined ? 'none' : a.rule)) err(p + '.rule', 'none, up, down oder wave');
        if (!['sum', 'count'].includes(a.score)) err(p + '.score', 'sum oder count');
        if (a.score === 'count') nums(a.points, p + '.points', a.length, 0, 9999);
        if (a.min !== undefined) nums(a.min, p + '.min', a.length, 1, 12);
        if (a.factor !== undefined) nums(a.factor, p + '.factor', a.length, a.choice ? 0 : 1, 9);
        if (a.choice !== undefined && typeof a.choice !== 'boolean') err(p + '.choice', 'true oder false nötig');
        if (a.choice && a.factor === undefined) err(p + '.factor', 'bei choice nötig');
        if (a.choice && (a.score !== 'sum' || a.doubleSame || a.effects)) err(p + '.choice', 'nur mit score "sum", ohne doubleSame und effects');
        if (a.bonusMin !== undefined) nums(a.bonusMin, p + '.bonusMin', a.length, 1, 12);
        if (a.effects !== undefined) { if (!isO(a.effects)) err(p + '.effects', 'Objekt nötig'); else for (const k in a.effects) { const e = a.effects[k]; if (!/^([1-9]|1[0-2])$/.test(k) || !isO(e)) err(`${p}.effects.${k}`, 'Zahl 1–12 mit einem Objekt nötig'); else { if (e.points !== undefined && !int(e.points, -99, 99)) err(`${p}.effects.${k}.points`, 'ganze Zahl nötig'); for (const q of ['bonus', 'repeat']) if (e[q] !== undefined && typeof e[q] !== 'boolean') err(`${p}.effects.${k}.${q}`, 'true oder false nötig'); } } }
        if (a.resetAfter !== undefined && !int(a.resetAfter, 1, 12)) err(p + '.resetAfter', 'ganze Zahl von 1 bis 12 nötig');
        bonusList(a.bonus, p + '.bonus', a.length);
      } else if (a.type === 'pairs') {
        if (!int(a.length, 1, 6)) return err(p + '.length', 'ganze Zahl von 1 bis 6 nötig');
        if (a.factors !== undefined) nums(a.factors, p + '.factors', a.length * 2, 1, 9); else if (!int(a.factor, 1, 9)) err(p + '.factor', 'ganze Zahl von 1 bis 9 nötig');
        if (a.signed !== undefined && typeof a.signed !== 'boolean') err(p + '.signed', 'true oder false nötig');
        bonusList(a.cellBonus, p + '.cellBonus', a.length * 2);
        bonusList(a.bonus, p + '.bonus', a.length);
      } else if (Object.prototype.hasOwnProperty.call(X.CHECK, a.type)) X.CHECK[a.type](a, p, { err, int, nums, bonusList, bonus });
      else err(p + '.type', 'grid, pyramid, collect, row, pairs, bridge, skip, lanes, regions oder split nötig');
    });
    return E;
  }

  /* ---------- Bereiche ---------- */
  const lineCache = new WeakMap();
  function linesOf(a) { // alle wertbaren Linien eines Rasters
    let L = lineCache.get(a);
    if (L) return L;
    const C = a.cells, h = C.length, w = C[0].length, real = cs => cs.filter(([y, x]) => C[y][x] !== null && (!a.lineCells || a.lineCells[y][x]));
    const add = (l, cells) => { if (l && (cells = real(cells)).length) L.push({ cells, points: l.points || 0, bonus: list(l.bonus), need: Math.min(l.need || 99, cells.length) }); };
    L = [];
    (a.rows || []).forEach((l, y) => add(l, C[0].map((_, x) => [y, x])));
    (a.columns || []).forEach((l, x) => add(l, C.map((_, y) => [y, x])));
    const d = a.diagonals || [];
    if (h === w) { add(d[0], C.map((_, k) => [k, k])); add(d[1], C.map((_, k) => [h - 1 - k, k])); }
    lineCache.set(a, L);
    return L;
  }
  const areaOf = (b, id) => b.areas.find(a => a.id === id);
  const emptyArea = a => XT[a.type] ? XT[a.type].empty(a) : a.type === 'grid' ? a.cells.map(r => r.map(n => (n === 'x' ? (a.double ? 2 : 1) : 0))) : a.type === 'pyramid' ? a.rows.map(r => r.map(() => 0)) : a.type === 'collect' ? a.numbers.map(() => 0) : [];
  const newSheet = b => Object.fromEntries(b.areas.map(a => [a.id, emptyArea(a)]));
  const cloneSheet = sh => { const o = {}; for (const k in sh) o[k] = sh[k].map(r => (Array.isArray(r) ? r.slice() : r)); return o; };

  function rowOk(a, st, n) { const k = st.length; return !(k >= a.length || (a.min && n < a.min[k])) && X.ruleOk(a, k, st[k - 1], n); }
  const entered = (a, s) => (a.choice ? (s.m === 'half' ? Math.ceil(s.v / 2) : s.v * a.factor[s.i]) : s.v); // was in der Zahlenreihe steht
  /* Gültige Felder im Bereich a für Wert v (0 = freie Wahl). W grenzt ein: row = nur diese Reihe, tray = Würfel vom Tablett, at = Reihe und Spalte aus zwei Würfeln */
  function spotsIn(a, st, v, W) {
    const c = a.id, out = [];
    if (XT[a.type]) return XT[a.type].spots(a, st, v);
    if (a.type === 'grid') a.cells.forEach((r, y) => {
      if (W && W.row !== undefined && y !== W.row) return;
      r.forEach((n, x) => {
        if (n === null || n === 'x' || st[y][x] >= (a.double ? 2 : 1)) return;
        if (W && W.tray && a.passiveCells && !a.passiveCells[y][x]) return;
        if (W && W.at ? W.at[0] === y && W.at[1] === x : !v || n === v) out.push({ c, v: n, r: y, i: x });
      });
    });
    else if (a.type === 'pyramid') a.rows.forEach((r, y) => r.forEach((n, x) => { if (!st[y][x] && (!v || n === v) && (!y || (st[y - 1][x] && st[y - 1][x + 1]))) out.push({ c, v: n, r: y, i: x }); }));
    else if (a.type === 'collect') a.numbers.forEach((n, i) => { if (st[i] < a.need && (!v || n === v)) out.push({ c, v: n, i }); });
    else {
      const max = a.sum ? 12 : 6, i = st.length, ok = n => (a.type === 'pairs' ? i < a.length * 2 : rowOk(a, st, n));
      const add = n => { if (!ok(n)) return; if (!a.choice) return out.push({ c, v: n, i }); out.push({ c, v: n, i, m: 'half' }); if (a.factor[i]) out.push({ c, v: n, i, m: 'times' }); };
      if (v) add(v);
      else if (a.score === 'count' && (!a.rule || a.rule === 'none') && !a.effects && !a.bonusMin) { if (ok(max)) out.push({ c, v: max, i }); } // Zahl ist egal
      else for (let n = a.sum ? 2 : 1; n <= max; n++) add(n);
    }
    return out;
  }
  /* picks = Nummer des Wurfs, falls der Würfel gerade erst gewählt wird */
  function spotsForDie(b, sh, dice, d, picks) {
    const wild = b.dice.find(x => x.id === d.c).wild, out = [];
    for (const a of b.areas) if (wild || a.die === d.c) {
      let v = d.v, W = null;
      if (a.sum) { v = 0; for (const e of dice) if (a.sum.includes(e.c)) v += e.v; }
      if (a.cross) W = { at: a.cross.map(c => dice.find(e => e.c === c).v - 1) };
      if (a.rowByPick || a.passiveCells) { W = W || {}; if (d.at === 'tray') W.tray = true; else if (a.rowByPick) W.row = d.at === 'pool' ? Math.min(2, picks || 0) : d.n || 0; }
      out.push(...spotsIn(a, sh[a.id], v, W));
    }
    return out;
  }
  /* Offene Boni: free:BEREICH[:ZAHL], mit | zur Auswahl; same:BEREICH:ZAHL und sweep:BEREICH:ZAHL:REIHE sind freiwillige Zusatzfelder */
  function freeSpots(b, sh, bonus) {
    const P = bonus.split('|'), out = [];
    for (const part of P) { const [kind, id, v, row] = part.split(':'); for (const a of b.areas) if (id === '*' || a.id === id) out.push(...spotsIn(a, sh[a.id], +v || 0, kind === 'sweep' && row ? { row: +row } : null)); }
    if (P.length < 2) return out;
    const seen = new Set();
    return out.filter(s => { const k = JSON.stringify(s); return !seen.has(k) && seen.add(k); });
  }
  const optional = x => !!x && (x.startsWith('same:') || x.startsWith('sweep:'));
  /* Zusatzfelder nach der Wahl von Würfel d: gleiche Zahlen (same) oder gerade aufs Tablett gelegte Würfel (sweep) */
  function follow(b, dice, d, s, from, moved) {
    const a = areaOf(b, s.c), out = [];
    if (a.same) for (const e of dice) if (e !== d && e.v === s.v && (from === 'tray' ? e.at === 'tray' : e.at === 'arm' || e.at === 'away')) out.push(`same:${a.id}:${s.v}`);
    if (a.sweep) for (const e of moved) { const row = a.rowDice.indexOf(e.c), any = e.c === a.die || b.dice.find(x => x.id === e.c).wild; if (any || row >= 0) out.push(`sweep:${a.id}:${e.v}:${any ? '' : row}`); }
    return out;
  }
  function mark(b, sh, s) { // trägt ein, liefert Liste der Boni
    const a = areaOf(b, s.c), st = sh[s.c];
    if (XT[a.type]) return XT[a.type].put(a, st, s);
    if (a.type === 'grid') {
      const first = !st[s.r][s.i]; st[s.r][s.i]++;
      if (!first) return [];
      const out = a.cellBonus ? list(a.cellBonus[s.r][s.i]).slice() : [];
      for (const l of linesOf(a)) { let n = 0, hit = false; for (const [y, x] of l.cells) { if (st[y][x]) n++; if (y === s.r && x === s.i) hit = true; } if (hit && n === l.need) out.push(...l.bonus); }
      if (a.between) { if (s.r && st[s.r - 1][s.i]) out.push(...list(a.between[s.r - 1][s.i])); if (a.between[s.r] && st[s.r + 1][s.i]) out.push(...list(a.between[s.r][s.i])); }
      return out.filter(Boolean);
    }
    const B = a.bonus || [];
    if (a.type === 'pyramid') { st[s.r][s.i] = 1; return list(B[s.r] && B[s.r][s.i]); }
    if (a.type === 'collect') return ++st[s.i] === a.need ? list(B[s.i]) : [];
    if (a.type === 'pairs') { st.push(s.v); return list((a.cellBonus || [])[s.i]).concat(st.length % 2 ? [] : list(B[st.length / 2 - 1])).filter(Boolean); }
    const out = [], put = n => { const i = st.length, e = (a.effects || {})[n]; st.push(a.choice ? entered(a, s) : n); if (a.choice ? s.m === 'half' : a.effects ? e && e.bonus : !a.bonusMin || n >= a.bonusMin[i]) out.push(...list(B[i])); return e; };
    const e = put(s.v); if (e && e.repeat && st.length < a.length) put(s.v);
    return out.filter(Boolean);
  }
  function areaScore(a, st) {
    let t = 0;
    if (XT[a.type]) return XT[a.type].points(a, st);
    if (a.type === 'grid') {
      let n = 0; const full = a.double ? 2 : 1;
      a.cells.forEach((r, y) => { let m = 0; r.forEach((c, x) => { if (c !== null && st[y][x] >= full) { m++; if (c !== 'x') { n++; if (a.cellPoints) t += a.cellPoints[y][x]; } } }); if (a.rowPoints && m) t += a.rowPoints[m - 1]; });
      for (const l of linesOf(a)) if (l.points) { let k = 0; for (const [y, x] of l.cells) if (st[y][x] >= full) k++; if (k >= l.need) t += l.points; }
      return t + (a.countPoints && n ? a.countPoints[n - 1] : 0);
    }
    if (a.type === 'pyramid') { st.forEach((r, y) => r.forEach(n => { t += n * a.points[y]; })); return t; }
    if (a.type === 'collect') { const n = st.filter(x => x >= a.need).length; return n ? a.points[n - 1] : 0; }
    if (a.type === 'pairs') { for (let i = 0; i + 1 < st.length; i += 2) { const d = a.factors ? st[i] * a.factors[i] - st[i + 1] * a.factors[i + 1] : a.factor * (st[i] - st[i + 1]); t += a.signed ? d : Math.abs(d); } return t; }
    if (a.effects) for (const v of st) t += (a.effects[v] && a.effects[v].points) || 0;
    if (a.score === 'count') return t + (st.length ? a.points[st.length - 1] : 0);
    if (a.choice) return t + st.reduce((x, y) => x + y, 0);
    st.forEach((v, i) => { t += v * (a.factor ? a.factor[i] : 1) * (a.doubleSame && i && st[i - 1] === v ? 2 : 1); });
    return t;
  }
  function score(b, p) {
    const o = { areas: {}, treasure: 0, weakest: 0, total: 0 };
    let min = Infinity, good = 0;
    const T = b.treasure || { points: 0, min: 0 };
    for (const a of b.areas) { const s = o.areas[a.id] = areaScore(a, p.sheet[a.id]); o.total += s; if (s < min) min = s; if (s >= T.min) good++; }
    o.treasure = (p.s || 0) * T.points * good; o.weakest = (p.w || 0) * min;
    o.total += o.treasure + o.weakest;
    return o;
  }

  /* ---------- Ablauf ---------- */
  const KEY = { reroll: 'r', extra: 'x', treasure: 's', weakest: 'w', return: 'b', joker: 'j', shift: 'h' };
  /* Vorrat erhöhen; am Ende einer Leiste (tracks) gibt es deren Bonus, danach verfällt Weiteres. j = Liste der Zahlenjoker, 0 = frei */
  function addRes(b, p, x) {
    const T = (b.tracks || {})[x], size = T ? (x === 'joker' ? T.values.length : T.size) : Infinity, n = ((p.t || (p.t = {}))[x] || 0) + 1;
    if (n > size) return [];
    p.t[x] = n;
    if (x === 'joker') (p.j || (p.j = [])).push((T && T.values[n - 1]) || 0); else p[KEY[x]] = (p[KEY[x]] || 0) + 1;
    return n === size ? list(T.bonus).filter(Boolean) : [];
  }
  /* Alle Eintragungen mit Würfel k, auch mit Zahlenjoker (j) oder verschobener Zahl (h = Schritte). Gleiche Felder nur auf dem billigsten Weg. */
  function choices(b, p, dice, k, picks) {
    const d = dice[k], out = spotsForDie(b, p.sheet, dice, d, picks).map(s => ({ t: 'die', k, s }));
    if (!p.h && !(p.j && p.j.length)) return out;
    const seen = new Set(out.map(a => JSON.stringify(a.s)));
    const alt = (t, n, extra, only) => { const D = dice.map((e, i) => (i === t ? { ...e, v: n } : e)); for (const s of spotsForDie(b, p.sheet, D, D[k], picks)) { if (only && !only(areaOf(b, s.c))) continue; const q = JSON.stringify(s); if (!seen.has(q)) { seen.add(q); out.push({ t: 'die', k, s, ...extra }); } } };
    for (let h = 1; h <= Math.min(5, p.h || 0); h++) for (const e of [-h, h]) {
      if (d.at === 'tray' && d.v + e >= 1 && d.v + e <= 6) alt(k, d.v + e, { h });
      dice.forEach((q, t) => { if (t !== k && q.at === 'tray' && q.v + e >= 1 && q.v + e <= 6) { const pair = a => (a.sum || a.cross || []).includes(q.c) && (a.sum || a.cross).includes(d.c); if (b.areas.some(pair)) alt(t, q.v + e, { h }, pair); } });
    }
    for (const j of [...new Set(p.j || [])].sort((x, y) => (x ? 0 : 1) - (y ? 0 : 1))) for (const n of j ? [j] : [1, 2, 3, 4, 5, 6]) if (n !== d.v) alt(k, n, { j });
    return out;
  }
  const pay = (p, a) => { if (a.j !== undefined) p.j.splice(p.j.indexOf(a.j), 1); if (a.h) p.h -= a.h; };
  const giftsFor = (b, n, round) => list((Array.isArray(b.gifts) ? b.gifts : (b.gifts || {})[n] || [])[round]).filter(Boolean);

  /* first: wer jede Runde beginnt (0 = Mensch); ältere Spielstände ohne first beginnen bei 0 */
  function newGame(opponents, board, first) {
    const b = JSON.parse(JSON.stringify(board || RIFF)), names = ['Du', 'Emsa', 'Toni', 'Krabbel'], n = opponents + 1;
    const g = {
      v: 2, board: b, round: 0, rounds: b.rounds[n], first: (first || 0) % n, active: 0, cur: 0, phase: 'roll', picks: 0, solo: n === 1,
      players: names.slice(0, n).map((name, i) => ({ name, ai: i > 0, sheet: newSheet(b), r: 0, x: 0, s: 0, w: 0, b: 0, j: [], h: 0, t: {} })),
      dice: b.dice.map(d => ({ c: d.id, v: 0, at: 'pool' })), pending: [], used: [], queue: []
    };
    startRound(g);
    return g;
  }
  /* Laufende Partie aus der ersten Version übernehmen */
  function migrate(g) {
    if (!g || !g.players || (g.v !== 1 && g.v !== 2)) return null;
    if (g.v === 2) return g;
    const f = x => 'free:' + (x === 'frei' ? '*' : x);
    g.v = 2; g.board = JSON.parse(JSON.stringify(RIFF));
    g.players.forEach(p => { p.w = 0; });
    g.pending = g.pending.map(f);
    g.gifts = g.gifts ? g.gifts.map(x => (x ? ['free:*'] : [])) : null;
    return g;
  }
  function startRound(g) {
    const G = giftsFor(g.board, g.players.length, g.round), free = G.filter(x => !KEY[x]);
    const more = g.players.map(p => G.flatMap(x => (KEY[x] ? addRes(g.board, p, x) : []))); // Boni vom Ende einer Leiste
    const n = g.players.length, first = g.first || 0;
    g.gifts = null; g.active = first; g.picks = 0; g.used = [];
    g.dice.forEach(d => { d.v = 0; d.at = 'pool'; });
    g.free = free; g.more = more; g.giftQ = free.length || more.some(m => m.length) ? g.players.map((_, i) => (first + i) % n) : [];
    nextGift(g);
  }
  function nextGift(g) { // freie Felder aus Geschenken sofort reihum einlösen, dann beginnt der erste Zug
    while (g.giftQ.length) {
      g.cur = g.giftQ.shift(); g.phase = 'gift'; g.pending = g.free.slice(); gain(g, (g.more && g.more[g.cur]) || []);
      cleanPending(g);
      if (g.pending.length) return;
    }
    startTurn(g);
  }
  function startTurn(g) {
    g.cur = g.active; g.picks = 0; g.used = []; g.phase = 'roll';
    g.dice.forEach(d => { d.v = 0; d.at = 'pool'; });
    if (g.gifts && g.gifts[g.cur]) { // nur noch für Spielstände vor Version 3 der App
      g.pending.push(...g.gifts[g.cur]); g.gifts[g.cur] = []; }
    cleanPending(g);
  }
  const roll = (g, rng) => g.dice.forEach(d => { if (d.at === 'pool') d.v = 1 + Math.floor(rng() * 6); });
  function gain(g, B) { for (const q = B.slice(); q.length;) { const x = q.shift(); if (KEY[x]) q.push(...addRes(g.board, g.players[g.cur], x)); else g.pending.push(x); } }
  const bonusSpots = g => (g.pending.length ? freeSpots(g.board, g.players[g.cur].sheet, g.pending[0]) : []);
  function cleanPending(g) { while (g.pending.length && !bonusSpots(g).length) g.pending.shift(); } // Boni ohne freies Feld verfallen

  /* Alle möglichen Aktionen der Person, die gerade entscheidet */
  function legal(g) {
    if (g.phase === 'over') return [];
    if (g.pending.length) return bonusSpots(g).map(s => ({ t: 'bonus', s })).concat(optional(g.pending[0]) ? [{ t: 'skip' }] : []);
    const p = g.players[g.cur], out = [];
    if (g.phase === 'roll') { // vor dem 2. und 3. Wurf darf man Würfel vom Tablett zurückholen
      const pool = g.dice.some(d => d.at === 'pool');
      if (pool) out.push({ t: 'roll' });
      if (g.picks && p.b > 0) g.dice.forEach((d, k) => { if (d.at === 'tray') out.push({ t: 'return', k }); });
      if (!pool) out.push({ t: 'pass' });
      return out;
    }
    g.dice.forEach((d, k) => {
      const ok = g.phase === 'pick' ? d.at === 'pool' : g.phase === 'passive' ? d.at === 'tray' : p.x > 0 && !g.used.includes(k);
      if (ok) out.push(...choices(g.board, p, g.dice, k, g.picks));
    });
    const plain = () => out.some(a => a.t === 'die' && a.j === undefined && !a.h);
    if (g.phase === 'passive' && g.board.trayFallback && !plain())
      g.dice.forEach((d, k) => { if (d.at !== 'tray') out.push(...choices(g.board, p, g.dice, k, g.picks)); });
    if (g.phase === 'pick' && p.r > 0) out.push({ t: 'reroll' });
    if (g.phase === 'extra' || !plain()) out.push({ t: 'pass' });
    return out;
  }
  function apply(g, a, rng) {
    rng = rng || Math.random;
    const p = g.players[g.cur];
    if (a.t === 'roll') { roll(g, rng); g.phase = 'pick'; return; }
    if (a.t === 'reroll') { p.r--; roll(g, rng); return; }
    if (a.t === 'return') { p.b--; g.dice[a.k].at = 'pool'; g.dice[a.k].v = 0; return; }
    if (a.t === 'skip') g.pending.shift();
    else if (a.t === 'bonus') { g.pending.shift(); gain(g, mark(g.board, p.sheet, a.s)); }
    else if (a.t === 'die') {
      const d = g.dice[a.k], from = d.at, moved = [];
      pay(p, a);
      if (g.phase === 'pick') {
        g.dice.forEach(e => { if (e !== d && e.at === 'pool' && e.v < d.v) { e.at = 'tray'; moved.push(e); } });
        d.at = 'arm'; d.n = g.picks; g.picks++; g.step = 'picked';
      } else if (g.phase === 'passive') g.step = 'passived';
      else { p.x--; g.used.push(a.k); g.step = 'extraed'; }
      gain(g, mark(g.board, p.sheet, a.s)); gain(g, follow(g.board, g.dice, d, a.s, from, moved));
    } else if (a.t === 'pass') {
      if (g.phase === 'roll') { g.picks = 3; g.step = 'picked'; } else if (g.phase === 'pick') { g.picks++; g.step = 'picked'; } else g.step = g.phase === 'passive' ? 'passived' : 'done';
    }
    cleanPending(g);
    if (!g.pending.length) { if (g.phase === 'gift') nextGift(g); else advance(g, rng); }
  }
  function advance(g, rng) {
    const st = g.step; g.step = null;
    if (!st) return;
    if (st === 'picked') {
      if (g.picks < 3 && (g.dice.some(d => d.at === 'pool') || (g.players[g.cur].b > 0 && g.dice.some(d => d.at === 'tray')))) { g.phase = 'roll'; return; }
      g.dice.forEach(d => { if (d.at === 'pool') d.at = 'tray'; });
      return toExtra(g, rng);
    }
    if (st === 'passived' || st === 'extraed') return toExtra(g, rng);
    if (g.cur === g.active && !g.inPassive) {
      g.inPassive = true;
      if (g.solo) {
        g.dice.forEach(d => { d.at = 'pool'; }); roll(g, rng);
        g.dice.map((d, k) => k).sort((a, b) => g.dice[a].v - g.dice[b].v).forEach((k, i) => { g.dice[k].at = i < 3 ? 'tray' : 'away'; g.dice[k].n = i - 3; });
        g.queue = [0];
      } else g.queue = g.players.map((_, i) => (g.active + i) % g.players.length).slice(1);
    }
    if (g.queue.length) { g.cur = g.queue.shift(); g.used = []; g.phase = 'passive'; return; }
    g.inPassive = false;
    const nx = (g.active + 1) % g.players.length;
    if (nx !== (g.first || 0)) { g.active = nx; return startTurn(g); }
    if (++g.round < g.rounds) return startRound(g);
    g.phase = 'over';
  }
  function toExtra(g, rng) {
    g.phase = 'extra';
    if (!legal(g).some(a => a.t === 'die')) { g.step = 'done'; advance(g, rng); }
  }

  /* ---------- Computergegner: schnelle Schätzung + ausgespielte Partien ---------- */
  /* Gewichte der schnellen Spielweise, mit der Partien zu Ende gespielt werden; abgestimmt mit test/abstimmen.js */
  const Q = { reroll: 0.54, extra: 5.26, treasure: 0.105, weakest: 3.1, free: 7.1, line: 1, pyrBoth: 0.294, pyrOne: 0.045, half: 1.05, pairEnd: 2.94, pairOpen: 3.63, pairBonus: 0.4,
    next: 0.35, slot: 0.45, rule: 15.8, wave: 1.63, same: 0.016, loss: 2.19, lossLate: 3.93, empty: 8.77, reThr: -0.12, reLast: 8.4, exThr: 6.1, exLast: 0.21, exTurn: 0.27 };
  function worth(b, B) {
    let t = 0;
    for (const x of list(B)) if (x) t += x === 'reroll' ? Q.reroll : x === 'extra' ? Q.extra : x === 'treasure' ? (b.treasure ? b.treasure.points * b.areas.length * Q.treasure : 0) : x === 'weakest' ? Q.weakest : x === 'return' ? 2.5 : x === 'joker' ? 5 : x === 'shift' ? 2.5 : Q.free;
    return t;
  }
  function est(b, sh, s) { // ungefährer Nutzen eines Eintrags
    const a = areaOf(b, s.c), st = sh[s.c], B = a.bonus || [];
    if (XT[a.type]) { const q = st.map(r => (Array.isArray(r) ? r.slice() : r)), B2 = XT[a.type].put(a, q, s); return areaScore(a, q) - areaScore(a, st) + worth(b, B2) + XT[a.type].guess(a, st, s, x => worth(b, x)); }
    if (a.type === 'grid') {
      if (a.double && st[s.r][s.i]) { let n = 0; for (const r of st) for (const x of r) if (x === 2) n++; return marg(a.countPoints || [0], n) + (a.cellPoints ? a.cellPoints[s.r][s.i] : 0); }
      let v = (a.cellPoints ? a.cellPoints[s.r][s.i] : 0) + worth(b, a.cellBonus && a.cellBonus[s.r][s.i]);
      if (a.countPoints) { let n = 0; a.cells.forEach((r, y) => r.forEach((c, x) => { if (c !== 'x' && st[y][x] >= (a.double ? 2 : 1)) n++; })); v += marg(a.countPoints, n) * (a.double ? 0.45 : 1); }
      if (a.rowPoints) v += marg(a.rowPoints, st[s.r].filter(Boolean).length);
      if (a.between) for (const [y, o] of [[s.r - 1, s.r - 1], [s.r, s.r + 1]]) if (a.between[y] && a.between[y][s.i]) v += worth(b, a.between[y][s.i]) * (st[o][s.i] ? 1 : 0.35);
      for (const l of linesOf(a)) {
        let k = 0, hit = false;
        for (const [y, x] of l.cells) { if (y === s.r && x === s.i) hit = true; else if (st[y][x]) k++; }
        if (hit && k < l.need) v += (l.points + worth(b, l.bonus)) * Q.line * (2 * k + 1) / (l.need ** 2);
      }
      return v;
    }
    if (a.type === 'pyramid') {
      let v = a.points[s.r] + worth(b, B[s.r] && B[s.r][s.i]);
      if (a.rows[s.r + 1]) for (const i of [s.i - 1, s.i]) if (a.rows[s.r + 1][i] !== undefined) {
        const other = st[s.r][i === s.i ? i + 1 : i];
        v += (a.points[s.r + 1] + worth(b, B[s.r + 1] && B[s.r + 1][i])) * (other ? Q.pyrBoth : Q.pyrOne);
      }
      return v;
    }
    if (a.type === 'collect') {
      const n = st.filter(x => x >= a.need).length, full = marg(a.points, n) + worth(b, B[s.i]), k = st[s.i];
      return full * (2 * k + 1) / (a.need ** 2) + (k + 1 < a.need ? Q.half : 0);
    }
    if (a.type === 'pairs') {
      const k = st.length;
      if (a.signed || a.factors) { const f = a.factors ? a.factors[k] : a.factor, c = worth(b, (a.cellBonus || [])[k]), mid = a.sum ? 7 : 3.5; if (a.signed) return c + f * (k % 2 ? mid - s.v : s.v - mid) + (k % 2 ? worth(b, B[(k - 1) / 2]) : 0); if (k % 2) return c + Math.abs(st[k - 1] * (a.factors ? a.factors[k - 1] : a.factor) - s.v * f) - f * 2 + worth(b, B[(k - 1) / 2]); return c + Math.abs(s.v - mid) * f * 0.6; }
      if (k % 2) return a.factor * (Math.abs(st[k - 1] - s.v) - Q.pairEnd) + worth(b, B[(k - 1) / 2]);
      const m = a.sum ? 12 : 6;
      return a.factor * (Math.max(s.v - 1, m - s.v) - Q.pairOpen) + Q.pairBonus * worth(b, B[k / 2]);
    }
    const k = st.length, m = a.sum ? 12 : 6;
    if (a.choice) return entered(a, s) - 3 * Math.max(1, a.factor[k]) * Q.slot * 1.2 + (s.m === 'half' ? worth(b, B[k]) : 0);
    if (a.effects || a.bonusMin) { const q = st.slice(), sh2 = { [a.id]: q }, B2 = mark(b, sh2, s); return areaScore(a, q) - areaScore(a, st) + worth(b, B2) - (a.score === 'sum' ? m * Q.slot : 0); }
    let v = worth(b, B[k]) + Q.next * worth(b, B[k + 1]);
    if (a.score === 'count') v += marg(a.points, k); else v += (a.factor ? a.factor[k] : 1) * (s.v * (a.doubleSame && k && st[k - 1] === s.v ? 2 : 1) - m * Q.slot) + (a.doubleSame ? Q.same * s.v : 0);
    if (a.rule && a.rule !== 'none' && k + 1 < a.length && s.v !== a.resetAfter) {
      const up = a.rule === 'up' || (a.rule === 'wave' && k % 2 === 0);
      v += ((up ? m - s.v : s.v - 1) / (m - 1) - 0.5) * (a.rule === 'wave' ? Q.wave : Q.rule);
    }
    return v;
  }
  const marg = (P, n) => { const d = (P[n] || 0) - (n ? P[n - 1] : 0); return n + 1 < P.length ? (d + (P[n + 1] - P[n])) / 2 : d; };
  const rngOf = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  function simGain(b, p, B) { // Boni sofort und gierig einlösen
    const q = B.slice();
    while (q.length) {
      const x = q.shift();
      if (KEY[x]) { q.push(...addRes(b, p, x)); continue; }
      let best = null, bv = -1e9;
      for (const s of freeSpots(b, p.sheet, x)) { const v = est(b, p.sheet, s); if (v > bv) { bv = v; best = s; } }
      if (best) q.push(...mark(b, p.sheet, best));
    }
  }
  const price = a => (a.j !== undefined ? (a.j ? 4 : 5.5) : 0) + (a.h || 0) * 2.5;
  function bestDie(b, p, dice, ok, cost, picks) {
    let best = null, bv = -1e9;
    for (let k = 0; k < 6; k++) if (ok(k)) {
      const c = cost ? cost(k) : 0;
      for (const a of choices(b, p, dice, k, picks)) { const v = est(b, p.sheet, a.s) - c - price(a); if (v > bv) { bv = v; best = a; } }
    }
    return { best, v: bv };
  }
  function lossOf(dice, picks) { // was ein hoher Würfel an späterer Auswahl kostet
    return k => {
      if (picks >= 2) return 0;
      let pool = 0, lost = 0;
      for (let j = 0; j < 6; j++) if (j !== k && dice[j].at === 'pool') { pool++; if (dice[j].v < dice[k].v) lost++; }
      return lost * (pool <= 2 ? Q.lossLate : Q.loss) + (pool && lost === pool ? Q.empty * (2 - picks) : 0);
    };
  }
  function simExtras(b, p, dice, used, last, turns) {
    while (p.x > 0) {
      const { best, v } = bestDie(b, p, dice, k => !used.includes(k));
      if (!best || v < (last ? Q.exLast : Q.exThr + Q.exTurn * (turns || 0))) return;
      p.x--; used.push(best.k); pay(p, best); simGain(b, p, mark(b, p.sheet, best.s).concat(follow(b, dice, dice[best.k], best.s, dice[best.k].at, [])));
    }
  }
  function simActive(b, p, dice, picks, rng, last) {
    while (picks < 3) {
      let pool = dice.filter(d => d.at === 'pool');
      while (picks && p.b > 0 && pool.length < 3) { const t = dice.find(d => d.at === 'tray'); if (!t) break; t.at = 'pool'; p.b--; pool = dice.filter(d => d.at === 'pool'); }
      if (!pool.length) break;
      pool.forEach(d => { d.v = 1 + Math.floor(rng() * 6); });
      const { best, v } = bestDie(b, p, dice, k => dice[k].at === 'pool', lossOf(dice, picks), picks);
      if (p.r > 0 && v < (last ? Q.reLast : Q.reThr)) { p.r--; continue; }
      picks++;
      if (!best) continue;
      const d = dice[best.k], moved = [];
      for (const e of pool) if (e !== d && e.v < d.v) { e.at = 'tray'; moved.push(e); }
      d.at = 'arm'; d.n = picks - 1; pay(p, best); simGain(b, p, mark(b, p.sheet, best.s).concat(follow(b, dice, d, best.s, 'pool', moved)));
    }
  }
  function simPassive(b, p, dice, rng) {
    dice.forEach(d => { d.v = 1 + Math.floor(rng() * 6); });
    const ord = [0, 1, 2, 3, 4, 5].sort((x, y) => dice[x].v - dice[y].v), low = ord.slice(0, 3);
    ord.forEach((k, i) => { dice[k].at = i < 3 ? 'tray' : 'arm'; dice[k].n = i - 3; });
    let { best } = bestDie(b, p, dice, k => low.includes(k));
    if (!best && b.trayFallback) best = bestDie(b, p, dice, () => true).best;
    if (best) { pay(p, best); simGain(b, p, mark(b, p.sheet, best.s).concat(follow(b, dice, dice[best.k], best.s, dice[best.k].at, []))); }
  }
  function planOf(g) { // verbleibende Züge aus Sicht der Person am Zug: A = eigener Zug, P = Tablett, Liste = Geschenke
    const n = g.players.length, first = g.first || 0, me = g.cur, plan = [], turns = from => { for (let q = from; q < n; q++) plan.push((first + q) % n === me ? 'A' : 'P'); };
    if (g.phase === 'gift') { turns(0); if (n === 1) plan.push('P'); }
    else if (n === 1) { if (!g.inPassive) plan.push('P'); } else turns((g.active - first + n) % n + 1);
    for (let r = g.round + 1; r < g.rounds; r++) { plan.push(giftsFor(g.board, n, r)); turns(0); if (n === 1) plan.push('P'); }
    return plan;
  }
  function playout(g, a, plan, rng, full) {
    const b = g.board, o = g.players[g.cur], p = { sheet: cloneSheet(o.sheet), r: o.r, x: o.x, s: o.s, w: o.w, b: o.b || 0, j: (o.j || []).slice(), h: o.h || 0, t: { ...o.t } };
    let dice = g.dice.map(d => ({ c: d.c, v: d.v, at: d.at, n: d.n })), picks = g.picks, used = g.used.slice(), last = !plan.length;
    let mode = g.phase === 'roll' || g.phase === 'pick' ? 'active' : g.phase === 'gift' ? 'none' : 'extra';
    if (a.t === 'reroll') p.r--;
    else if (a.t === 'return') { p.b--; dice[a.k].at = 'pool'; }
    else if (a.t === 'skip') simGain(b, p, g.pending.slice(1));
    else if (a.t === 'pass') { if (g.phase === 'roll') { picks = 3; if (!g.pending.length) for (const e of dice) if (e.at === 'pool') e.at = 'tray'; } else if (g.phase === 'pick') picks++; else if (g.phase === 'extra') mode = 'none'; }
    else if (a.s) {
      const moved = [], from = a.t === 'die' ? dice[a.k].at : '';
      if (a.t === 'die') {
        if (g.phase === 'pick') { const d = dice[a.k]; for (const e of dice) if (e !== d && e.at === 'pool' && e.v < d.v) { e.at = 'tray'; moved.push(e); } d.at = 'arm'; d.n = picks; picks++; }
        else if (g.phase === 'extra') { p.x--; used.push(a.k); }
      }
      pay(p, a);
      simGain(b, p, mark(b, p.sheet, a.s).concat(a.t === 'bonus' ? g.pending.slice(1) : follow(b, dice, dice[a.k], a.s, from, moved)));
    }
    if (mode === 'active') simActive(b, p, dice, picks, rng, last);
    if (mode !== 'none') simExtras(b, p, dice, used, last, plan.length);
    plan.forEach((t, i) => {
      if (Array.isArray(t)) return simGain(b, p, t);
      const end = i === plan.length - 1;
      dice = dice.map(d => ({ c: d.c, v: 0, at: 'pool' }));
      if (t === 'A') simActive(b, p, dice, 0, rng, end); else simPassive(b, p, dice, rng);
      simExtras(b, p, dice, [], end, plan.length - 1 - i);
    });
    return full ? p : score(b, p).total;
  }
  /* Ist Zahl v im selben Feld sicher mindestens so gut wie w? Nur wo das ohne Schätzung beweisbar ist:
     gleich viele oder mehr Punkte, und danach ist alles erlaubt, was auch nach w erlaubt wäre. */
  function dominates(a, st, v, w) {
    if (v === w || XT[a.type] || a.type === 'grid' || a.type === 'pyramid' || a.type === 'collect' || a.choice || a.effects || a.bonusMin || a.signed || a.factors) return false;
    const pts = x => areaScore(a, st.concat(x)), d = pts(v) - pts(w);
    if (d < 0) return false;
    if (a.type === 'pairs') return st.length % 2 === 1 && (d > 0 || v > w); // zweite Zahl schließt das Paar ab
    if (a.type !== 'row' || a.doubleSame) return false;
    let more = d > 0;
    for (let n = 1; n <= (a.sum ? 12 : 6); n++) {
      const x = rowOk(a, st.concat(v), n), y = rowOk(a, st.concat(w), n);
      if (y && !x) return false;
      if (x && !y) more = true;
    }
    return more || v > w; // völlig gleichwertig: nur eine davon behalten
  }
  /* Bewertet alle sinnvollen Aktionen; beste zuerst. ms begrenzt die Rechenzeit. */
  function analyse(g, n, ms, keep) {
    const b = g.board, p = g.players[g.cur], loss = g.phase === 'pick' && !g.pending.length ? lossOf(g.dice, g.picks) : () => 0;
    const all = legal(g).map(a => ({ a, e: a.s ? est(b, p.sheet, a.s) - price(a) - (a.t === 'die' ? loss(a.k) : 0) : 0, sum: 0, n: 0 }));
    const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
    const beaten = x => x.a.t === 'bonus' && all.some(y => y.a.s && y.a.s.c === x.a.s.c && y.a.s.i === x.a.s.i && y.a.s.r === x.a.s.r && dominates(areaOf(b, x.a.s.c), p.sheet[x.a.s.c], y.a.s.v, x.a.s.v));
    let C = all.filter(x => x.a.s && ((keep && same(x.a, keep)) || !beaten(x))).sort((x, y) => y.e - x.e);
    C = C.filter((x, i) => i < 7 || (keep && same(x.a, keep))).concat(all.filter(x => !x.a.s));
    if (C.length > 1) {
      const plan = planOf(g), t0 = Date.now(), seed = (Math.random() * 1e9) | 0;
      for (let i = 0; i < n; i++) {
        if (ms && i >= 8 && Date.now() - t0 > ms) break;
        for (const c of C) { c.sum += playout(g, c.a, plan, rngOf(seed + i * 7919)); c.n++; }
      }
    }
    C.forEach(c => { c.value = c.n ? c.sum / c.n : 0; });
    C.forEach(c => { c.beaten = !!c.a.s && beaten(c); }); // sicher schlechtere Züge nie an die Spitze
    return C.sort((x, y) => x.beaten - y.beaten || y.value - x.value);
  }
  /* Was ein Zug sofort bewirkt: Punkte, Boni, Würfel fürs Tablett */
  function effect(g, a) {
    const b = g.board, o = g.players[g.cur], p = { ...o, sheet: cloneSheet(o.sheet) }, before = score(b, p).total;
    const B = a.s ? mark(b, p.sheet, a.s) : [], pick = a.t === 'die' && g.phase === 'pick', d = pick && g.dice[a.k];
    const pool = pick ? g.dice.filter(e => e !== d && e.at === 'pool') : [], gone = pool.filter(e => e.v < d.v);
    return { now: score(b, p).total - before, bonus: B, pick, gone: gone.map(e => ({ c: e.c, v: e.v })), left: pool.length - gone.length };
  }
  /* Vergleicht zwei Züge mit denselben Würfelfolgen bis zum Partieende (Mittelwerte; se = Unsicherheit der Differenz) */
  function compare(g, x, y, n, ms) {
    const b = g.board, plan = planOf(g), t0 = Date.now(), seed = (Math.random() * 1e9) | 0, R = [x, y].map(() => ({ areas: {}, treasure: 0, weakest: 0, total: 0, fields: 0, len: {} }));
    const count = sh => b.areas.reduce((s, a) => s + (Array.isArray(sh[a.id][0]) ? sh[a.id].flat().filter(Boolean).length : a.type === 'collect' || a.type === 'skip' ? sh[a.id].reduce((q, v) => q + v, 0) : sh[a.id].length), 0);
    let k = 0, s1 = 0, s2 = 0;
    for (; k < n && !(k >= 20 && Date.now() - t0 > ms); k++) {
      const T = [x, y].map((a, i) => {
        const p = playout(g, a, plan, rngOf(seed + k * 7919), true), o = score(b, p), r = R[i];
        for (const id in o.areas) r.areas[id] = (r.areas[id] || 0) + o.areas[id];
        r.treasure += o.treasure; r.weakest += o.weakest; r.total += o.total; r.fields += count(p.sheet);
        for (const ar of b.areas) if (ar.type === 'row') r.len[ar.id] = (r.len[ar.id] || 0) + p.sheet[ar.id].length;
        return o.total;
      });
      s1 += T[1] - T[0]; s2 += (T[1] - T[0]) ** 2;
    }
    R.forEach(r => { for (const id in r.areas) r.areas[id] /= k; for (const id in r.len) r.len[id] /= k; for (const q of ['treasure', 'weakest', 'total', 'fields']) r[q] /= k; });
    const diff = s1 / k;
    return { n: k, a: R[0], b: R[1], diff, se: Math.sqrt(Math.max(0, s2 / k - diff * diff) / k) };
  }
  const decide = (g, n, ms) => { const L = legal(g); return L.length === 1 ? L[0] : analyse(g, n || 60, ms)[0].a; };

  /* Spielstärke: easy verschätzt sich und verschwendet Würfel, medium folgt Faustregeln,
     hard spielt wenige, expert viele Partien im Kopf zu Ende */
  const LEVELS = ['easy', 'medium', 'hard', 'expert'];
  const levelOf = b => (LEVELS.includes(b.level) ? b.level : 'expert');
  function play(g, level, rng) {
    const L = legal(g);
    if (L.length === 1) return L[0];
    if (level === 'hard') return decide(g, 8, 250);
    if (level !== 'easy' && level !== 'medium') return decide(g, 60, 250);
    const b = g.board, p = g.players[g.cur], easy = level === 'easy', R = rng || Math.random, pick = g.phase === 'pick' && !g.pending.length, loss = pick ? lossOf(g.dice, g.picks) : () => 0, turns = planOf(g).length;
    if (g.phase === 'roll' && !g.pending.length) { const ret = L.find(a => a.t === 'return'); return ret && g.dice.filter(d => d.at === 'pool').length < 3 ? ret : L.find(a => a.t === 'roll') || ret || L[0]; }
    let best = null, bv = -1e9;
    for (const a of L) if (a.s) { const v = est(b, p.sheet, a.s) - price(a) - loss(a.k) * (easy ? 0.35 : 1) + (easy ? (R() - 0.5) * 12 : 0); if (v > bv) { bv = v; best = a; } }
    if (pick && p.r > 0 && (!best || bv < (turns ? Q.reThr : Q.reLast))) return { t: 'reroll' };
    if (g.phase === 'extra' && !g.pending.length && bv < (turns ? (easy ? 2 : Q.exThr + Q.exTurn * turns) : Q.exLast)) return { t: 'pass' };
    return best || L[L.length - 1];
  }

  const nextOf = (a, st) => Array.from({ length: a.sum ? 11 : 6 }, (_, i) => i + (a.sum ? 2 : 1)).filter(n => rowOk(a, st, n)); // welche Zahlen im nächsten Feld erlaubt sind
  root.WK = { OLD_NAME, nextOf, LEVELS, levelOf, play, Q, playout, planOf, rngOf, FORMAT, RIFF, check, list, newGame, migrate, legal, apply, decide, dominates, analyse, effect, compare, giftsFor, score, areaOf, newSheet, optional, entered, mark };
  if (typeof module !== 'undefined') module.exports = root.WK;
})(typeof window !== 'undefined' ? window : globalThis);
