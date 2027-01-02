/* Würfelameise – weitere Bereichsarten: bridge, skip, lanes, regions, split.
   Jede Art liefert: empty, spots(v = 0: freie Wahl), put (trägt ein, gibt Boni zurück), points, guess (Zusatznutzen für den Computer), check */
(function (root) {
  'use strict';
  const list = x => (x == null ? [] : Array.isArray(x) ? x : [x]).filter(Boolean);
  const max = a => (a.sum ? 12 : 6), nums = a => Array.from({ length: max(a) - (a.sum ? 1 : 0) }, (_, i) => i + (a.sum ? 2 : 1));
  const avg = a => (a.sum ? 7 : 3.5);
  /* Regel zwischen zwei Nachbarfeldern, auch von row benutzt */
  function ruleOk(R, k, last, n) {
    if (!k || !R.rule || R.rule === 'none' || (R.resetAfter && last === R.resetAfter)) return true;
    const up = R.rule === 'up' || (R.rule === 'wave' && k % 2 === 1);
    return n === last ? !R.strict : up === n > last;
  }
  const grp = a => { // Teilbereiche einer Karte: Buchstabe -> Felder
    const G = {};
    a.map.forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.' && c !== ' ') (G[c] = G[c] || []).push([y, x]); }));
    return G;
  };
  const cache = new WeakMap(), regionsOf = a => { let G = cache.get(a); if (!G) cache.set(a, G = grp(a)); return G; };
  const ends = { from: -1, to: 1 };

  const T = {
    /* Von der Mitte nach außen: links genau 1 tiefer, rechts genau 1 höher, die Startzahl geht immer */
    bridge: {
      empty: () => [[], []],
      spots(a, st, v) {
        const out = [];
        a.sides.forEach((S, r) => {
          const L = st[r]; if (L.length >= S.points.length) return;
          const want = (L.length ? L[L.length - 1] : a.start) + (r ? 1 : -1);
          for (const n of new Set([want, a.start])) if (n >= (a.sum ? 2 : 1) && n <= max(a) && (!v || n === v)) out.push({ c: a.id, v: n, r, i: L.length });
        });
        return out;
      },
      put(a, st, s) { st[s.r].push(s.v); return list((a.sides[s.r].bonus || [])[st[s.r].length - 1]); },
      points(a, st) {
        let t = 0;
        st.forEach((L, r) => { if (L.length) t += a.sides[r].points[L.length - 1]; for (const n of L) for (const e of a.extra || []) if (n >= e.from && n <= e.to) t += e.points; });
        return t;
      },
      guess: (a, st, s) => (s.v === a.start ? -0.5 : -Math.abs(s.v - a.start) * 0.5)
    },
    /* Gedruckte Zahlenreihe, nur nach rechts; Übersprungenes ist verloren */
    skip: {
      empty: a => a.numbers.map(() => 0),
      spots(a, st, v) { const from = st.lastIndexOf(1) + 1, out = []; a.numbers.forEach((n, i) => { if (i >= from && (!v || n === v)) out.push({ c: a.id, v: n, i }); }); return out; },
      put(a, st, s) { st[s.i] = 1; const B = a.between || []; return [...(st[s.i - 1] ? list(B[s.i - 1]) : []), ...(st[s.i + 1] ? list(B[s.i]) : []), ...list((a.bonus || [])[s.i])]; },
      points: (a, st) => { const n = st.filter(Boolean).length; return n ? a.points[n - 1] : 0; },
      guess: (a, st, s, w) => -(s.i - st.lastIndexOf(1) - 1) * 4 + 0.4 * w(list((a.between || [])[s.i]))
    },
    /* Mehrere Zeilen für denselben Würfel, jede mit eigener Regel und Wertung */
    lanes: {
      empty: a => a.lanes.map(() => []),
      spots(a, st, v) { const out = []; a.lanes.forEach((R, r) => { const L = st[r]; if (L.length < a.length) for (const n of v ? [v] : nums(a)) if (ruleOk(R, L.length, L[L.length - 1], n)) out.push({ c: a.id, v: n, r, i: L.length }); }); return out; },
      put(a, st, s) { st[s.r].push(s.v); return list((a.lanes[s.r].bonus || [])[st[s.r].length - 1]); },
      points(a, st) {
        let t = 0; a.lanes.forEach((R, r) => { t += (R.sign || 0) * st[r].reduce((x, y) => x + y, 0); });
        (a.columnPoints || []).forEach((p, i) => { if (st.every(L => L.length > i)) t += p; });
        return t;
      },
      guess(a, st, s) {
        const R = a.lanes[s.r], n = st.filter((L, r) => r !== s.r && L.length > s.i).length, m = a.lanes.length; let t = ((a.columnPoints || [])[s.i] || 0) * (n === m - 1 ? 0 : (2 * n + 1) / (m * m));
        if ((R.rule === 'up' || R.rule === 'down') && s.i + 1 < a.length && s.v !== R.resetAfter) t -= (R.rule === 'up' ? s.v - 1 : max(a) - s.v) * 1.6;
        return t - (R.sign || 0) * avg(a) * 0.5;
      }
    },
    /* Karte aus Teilbereichen: ein Würfel füllt einen ganzen, höchstens so großen Teilbereich neben schon gefüllten */
    regions: {
      empty: a => a.map.map(r => [...r].map(() => 0)),
      spots(a, st, v) {
        const G = regionsOf(a), any = st.some(r => r.some(Boolean)), out = [];
        for (const g in G) {
          const C = G[g], [r, i] = C[0]; if (st[r][i] || (v && C.length > v) || C.length > max(a)) continue;
          if (!any ? !a.start.includes(g) : !C.some(([y, x]) => [[y - 1, x], [y + 1, x], [y, x - 1], [y, x + 1]].some(([p, q]) => st[p] && st[p][q]))) continue;
          out.push({ c: a.id, v: v || C.length, r, i, g });
        }
        return out;
      },
      put(a, st, s) {
        const G = regionsOf(a), B = []; for (const [y, x] of G[s.g]) { st[y][x] = 1; B.push(...list(((a.cellBonus || [])[y] || [])[x])); }
        const grpOf = (a.groups || {})[s.g];
        if (grpOf && a.groupBonus && a.groupBonus[grpOf] && Object.keys(G).every(g => a.groups[g] !== grpOf || st[G[g][0][0]][G[g][0][1]])) B.push(...list(a.groupBonus[grpOf]));
        return B;
      },
      points(a, st) { let t = 0; (a.columnPoints || []).forEach((p, x) => { if (a.map.every((r, y) => r[x] === '.' || r[x] === ' ' || st[y][x])) t += p; }); return t + st.flat().filter(Boolean).length * (a.fieldPoints || 0); },
      guess(a, st, s) { let t = 0; for (const [, x] of regionsOf(a)[s.g]) { let n = 0, m = 0; a.map.forEach((r, y) => { if (r[x] !== '.' && r[x] !== ' ') { m++; if (st[y][x]) n++; } }); t += ((a.columnPoints || [])[x] || 0) * (2 * n + 1) / (m * m) * 0.8; } return t; }
    },
    /* Jedes Feld nimmt zwei Zahlen auf, oben und unten; erst beide zusammen zählen */
    split: {
      empty: () => [[], []],
      spots(a, st, v) { const out = []; st.forEach((L, r) => { if (L.length < a.length) for (const n of v ? [v] : nums(a)) out.push({ c: a.id, v: n, r, i: L.length }); }); return out; },
      put(a, st, s) { st[s.r].push(s.v); return s.r ? list((a.bonus || [])[s.i]) : []; },
      points(a, st) { let t = 0; for (let i = 0; i < a.length; i++) if (st[0][i] && st[1][i]) t += (st[0][i] + st[1][i]) * (a.factor ? a.factor[i] : 1); return t; },
      guess(a, st, s, w) { const f = a.factor ? a.factor[s.i] : 1; return (st[1 - s.r].length > s.i ? 0 : s.v * f * 0.7) - avg(a) * f * 0.9 + (s.r ? 0 : 0.3 * w(list((a.bonus || [])[st[1].length]))); }
    }
  };

  /* Prüfungen; H enthält err, int, nums, bonusList, bonus aus game.js */
  const CHECK = {
    bridge(a, p, H) {
      if (!H.int(a.start, 1, 12)) H.err(p + '.start', 'ganze Zahl von 1 bis 12 nötig');
      if (!Array.isArray(a.sides) || a.sides.length !== 2) return H.err(p + '.sides', 'genau zwei Seiten nötig: links und rechts');
      a.sides.forEach((S, r) => { const q = `${p}.sides[${r}]`; if (!S || !Array.isArray(S.points) || S.points.length < 1 || S.points.length > 8) return H.err(q + '.points', '1 bis 8 Zahlen nötig'); H.nums(S.points, q + '.points', S.points.length, 0, 999); H.bonusList(S.bonus, q + '.bonus', S.points.length); });
      if (a.extra !== undefined) { if (!Array.isArray(a.extra)) H.err(p + '.extra', 'Liste nötig'); else a.extra.forEach((e, k) => { if (!e || !H.int(e.from, 1, 12) || !H.int(e.to, 1, 12) || !H.int(e.points, -99, 99)) H.err(`${p}.extra[${k}]`, 'from, to (1–12) und points nötig'); }); }
    },
    skip(a, p, H) {
      if (!Array.isArray(a.numbers) || a.numbers.length < 1 || a.numbers.length > 16) return H.err(p + '.numbers', '1 bis 16 Zahlen nötig');
      H.nums(a.numbers, p + '.numbers', a.numbers.length, 1, 12); H.nums(a.points, p + '.points', a.numbers.length, 0, 9999);
      H.bonusList(a.between, p + '.between', a.numbers.length - 1); H.bonusList(a.bonus, p + '.bonus', a.numbers.length);
    },
    lanes(a, p, H) {
      if (!H.int(a.length, 1, 12)) return H.err(p + '.length', 'ganze Zahl von 1 bis 12 nötig');
      if (!Array.isArray(a.lanes) || a.lanes.length < 1 || a.lanes.length > 5) return H.err(p + '.lanes', '1 bis 5 Zeilen nötig');
      a.lanes.forEach((R, r) => { const q = `${p}.lanes[${r}]`; if (!R || typeof R !== 'object') return H.err(q, 'muss ein Objekt sein'); if (R.rule !== undefined && !['none', 'up', 'down', 'wave'].includes(R.rule)) H.err(q + '.rule', 'none, up, down oder wave'); if (R.sign !== undefined && ![-1, 0, 1].includes(R.sign)) H.err(q + '.sign', '-1, 0 oder 1'); if (R.resetAfter !== undefined && !H.int(R.resetAfter, 1, 12)) H.err(q + '.resetAfter', 'ganze Zahl von 1 bis 12 nötig'); H.bonusList(R.bonus, q + '.bonus', a.length); });
      if (a.columnPoints !== undefined) H.nums(a.columnPoints, p + '.columnPoints', a.length, 0, 999);
    },
    regions(a, p, H) {
      const M = a.map;
      if (!Array.isArray(M) || M.length < 1 || M.length > 8 || !M.every(r => typeof r === 'string' && r.length === M[0].length && r.length >= 1 && r.length <= 16)) return H.err(p + '.map', '1 bis 8 gleich lange Zeilen mit 1 bis 16 Zeichen nötig');
      const G = grp(a), ks = Object.keys(G); if (!ks.length) return H.err(p + '.map', 'mindestens ein Teilbereich nötig');
      for (const g of ks) {
        if (G[g].length > (a.sum ? 12 : 6)) H.err(p + '.map', `Teilbereich "${g}" hat mehr als ${a.sum ? 12 : 6} Felder`);
        const S = new Set(G[g].map(String)), q = [G[g][0]]; S.delete(String(q[0])); while (q.length) { const [y, x] = q.pop(); for (const n of [[y - 1, x], [y + 1, x], [y, x - 1], [y, x + 1]]) if (S.delete(String(n))) q.push(n); }
        if (S.size) H.err(p + '.map', `Teilbereich "${g}" hängt nicht zusammen`);
      }
      if (!Array.isArray(a.start) || !a.start.length || !a.start.every(g => G[g])) H.err(p + '.start', 'mindestens ein vorhandener Teilbereich nötig');
      if (a.groups !== undefined && (typeof a.groups !== 'object' || !a.groups || Object.entries(a.groups).some(([g, n]) => !G[g] || typeof n !== 'string'))) H.err(p + '.groups', 'ordnet vorhandenen Teilbereichen Namen zu');
      if (a.groupBonus !== undefined) { if (typeof a.groupBonus !== 'object' || !a.groupBonus) H.err(p + '.groupBonus', 'Objekt nötig'); else for (const n in a.groupBonus) { if (!Object.values(a.groups || {}).includes(n)) H.err(p + '.groupBonus', `Gruppe "${n}" gibt es nicht`); H.bonus(a.groupBonus[n], `${p}.groupBonus.${n}`); } }
      if (a.columnPoints !== undefined) H.nums(a.columnPoints, p + '.columnPoints', M[0].length, 0, 999);
      if (a.fieldPoints !== undefined && !H.int(a.fieldPoints, 0, 99)) H.err(p + '.fieldPoints', 'ganze Zahl nötig');
      if (a.cellBonus !== undefined) { if (!Array.isArray(a.cellBonus) || a.cellBonus.length !== M.length) H.err(p + '.cellBonus', 'muss so groß sein wie map'); else a.cellBonus.forEach((r, y) => H.bonusList(r, `${p}.cellBonus[${y}]`, M[0].length)); }
    },
    split(a, p, H) { if (!H.int(a.length, 1, 12)) return H.err(p + '.length', 'ganze Zahl von 1 bis 12 nötig'); if (a.factor !== undefined) H.nums(a.factor, p + '.factor', a.length, 1, 9); H.bonusList(a.bonus, p + '.bonus', a.length); }
  };
  root.WKBlocks = { T, CHECK, ruleOk, regionsOf };
  if (typeof module !== 'undefined') module.exports = root.WKBlocks;
})(typeof window !== 'undefined' ? window : globalThis);
