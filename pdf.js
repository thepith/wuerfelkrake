/* Würfelameise – druckbare Blätter als PDF (A4), nur Umrisse und Schrift, ohne Bibliothek */
(function (root) {
  'use strict';
  const W = root.WK || require('./game.js'), X = root.WKBlocks || require('./bausteine.js'), list = W.list;
  const INK = [0.13, 0.13, 0.13], GREY = [0.55, 0.55, 0.55];
  // Zeichenbreiten Helvetica / Helvetica-Bold (1/1000), sonst Näherung
  const wide = (t, size, bold) => { let w = 0; for (const c of String(t)) w += /[0-9]/.test(c) ? 556 : /[ .,:;|!iljI()'’ftr\-]/.test(c) ? (c === 'r' ? 333 : 278) : /[mM]/.test(c) ? 850 : /[wW]/.test(c) ? 800 : /[A-ZÄÖÜ]/.test(c) ? 690 : c === '×' || c === '+' || c === '=' ? 584 : c === '–' ? 556 : 545; return w * size / 1000 * (bold ? 1.05 : 1); };
  const WIN = { '–': 0x96, '—': 0x97, '„': 0x84, '“': 0x93, '”': 0x94, '’': 0x92, '…': 0x85, '€': 0x80, '•': 0x95 };
  const enc = t => [...String(t)].map(c => { const k = WIN[c] || (c.codePointAt(0) < 256 ? c.codePointAt(0) : 63); return k < 32 ? ' ' : k > 126 || k === 40 || k === 41 || k === 92 ? '\\' + k.toString(8).padStart(3, '0') : String.fromCharCode(k); }).join('');
  const n2 = x => (Math.round(x * 100) / 100).toString();
  const dark = hex => { const v = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255), l = 0.3 * v[0] + 0.59 * v[1] + 0.11 * v[2], f = l > 0.5 ? 0.5 / l : 1; return v.map(x => x * f); }; // helle Farben dunkler, damit Linien sichtbar sind

  /* Zeichenfläche: y zeigt nach unten, Einheit Punkt */
  function canvas() {
    const o = [], rgb = (c, op) => o.push(c.map(n2).join(' ') + ' ' + op);
    const C = {
      o, line(x1, y1, x2, y2, w, c) { rgb(c || INK, 'RG'); o.push(`${n2(w || 0.8)} w ${n2(x1)} ${n2(-y1)} m ${n2(x2)} ${n2(-y2)} l S`); },
      poly(P, w, c, open) { rgb(c || INK, 'RG'); o.push(`${n2(w || 0.8)} w 1 j ` + P.map(([x, y], i) => `${n2(x)} ${n2(-y)} ${i ? 'l' : 'm'}`).join(' ') + (open ? ' S' : ' s')); },
      rect(x, y, w, h, r, lw, c) {
        const k = r * 0.552, X = x + w, Y = y + h, p = (a, b) => `${n2(a)} ${n2(-b)}`; rgb(c || INK, 'RG');
        o.push(`${n2(lw || 0.8)} w ${p(x + r, y)} m ${p(X - r, y)} l ${p(X - r + k, y)} ${p(X, y + r - k)} ${p(X, y + r)} c ${p(X, Y - r)} l ${p(X, Y - r + k)} ${p(X - r + k, Y)} ${p(X - r, Y)} c ${p(x + r, Y)} l ${p(x + r - k, Y)} ${p(x, Y - r + k)} ${p(x, Y - r)} c ${p(x, y + r)} l ${p(x, y + r - k)} ${p(x + r - k, y)} ${p(x + r, y)} c s`);
      },
      circle(x, y, r, lw, c) { C.rect(x - r, y - r, 2 * r, 2 * r, r, lw, c); },
      text(t, x, y, size, opt) { // align: l, c, r; y = Grundlinie
        const q = opt || {}, w = wide(t, size, q.bold), X = q.align === 'c' ? x - w / 2 : q.align === 'r' ? x - w : x;
        rgb(q.color || INK, 'rg'); o.push(`BT /${q.sym ? 'F3' : q.bold ? 'F2' : 'F1'} ${n2(size)} Tf ${n2(X)} ${n2(-y)} Td (${q.sym ? t : enc(t)}) Tj ET`); return w;
      }
    };
    return C;
  }
  const fitText = (t, size, max, bold) => { while (size > 5 && wide(t, size, bold) > max) size -= 0.25; return size; };

  /* Bonuszeichen um (x, y); freie Felder tragen den Buchstaben des Bereichs, damit es auch schwarzweiß lesbar ist */
  function drawBonus(C, b, B, x, y, s) {
    const L = list(B).filter(Boolean), cells = L.map(v => ({ v, w: v.includes('|') ? wide(label(b, v), s * 0.95, true) + s * 0.5 : s * (/^free/.test(v) && label(b, v).length > 1 ? 1.5 : 1.15) })), gap = s * 0.25;
    let X = x - (cells.reduce((t, c) => t + c.w, 0) + gap * (cells.length - 1)) / 2;
    for (const { v, w } of cells) { const cx = X + w / 2, r = s / 2; X += w + gap;
      if (v === 'reroll') {
        const P = []; for (let a = -50; a <= 240; a += 29) P.push([cx + r * 0.72 * Math.cos(a * Math.PI / 180), y + r * 0.72 * Math.sin(a * Math.PI / 180)]);
        C.poly(P, s * 0.11, INK, true); const [ax, ay] = P[0]; C.poly([[ax - r * 0.55, ay + r * 0.02], [ax + r * 0.08, ay + r * 0.08], [ax + r * 0.1, ay - r * 0.6]], s * 0.11, INK, true);
      } else if (v === 'extra') C.text('+1', cx, y + s * 0.34, s * 0.95, { bold: true, align: 'c' });
      else if (v === 'treasure') C.poly([[cx, y - r * 0.9], [cx + r * 0.8, y], [cx, y + r * 0.9], [cx - r * 0.8, y]], s * 0.1);
      else if (v === 'weakest') C.poly([[cx - r * 0.9, y + r * 0.7], [cx - r, y - r * 0.5], [cx - r * 0.45, y], [cx, y - r * 0.85], [cx + r * 0.45, y], [cx + r, y - r * 0.5], [cx + r * 0.9, y + r * 0.7]], s * 0.1);
      else if (v === 'return') { C.line(cx + r * 0.7, y + r * 0.6, cx + r * 0.7, y - r * 0.25, s * 0.11); C.line(cx + r * 0.7, y - r * 0.25, cx - r * 0.75, y - r * 0.25, s * 0.11); C.poly([[cx - r * 0.2, y - r * 0.85], [cx - r * 0.85, y - r * 0.25], [cx - r * 0.2, y + r * 0.35]], s * 0.11, INK, true); }
      else if (v === 'joker') { C.circle(cx, y, r * 0.9, s * 0.08); C.text('J', cx, y + s * 0.28, s * 0.75, { bold: true, align: 'c' }); }
      else if (v === 'shift') C.text('±1', cx, y + s * 0.34, s * 0.9, { bold: true, align: 'c' });
      else { const one = !v.includes('|') && v.split(':')[1] !== '*'; C.rect(cx - w / 2, y - r, w, s, s * 0.22, s * 0.09, one ? dark(colorOf(b, v.split(':')[1])) : INK); C.text(label(b, v), cx, y + s * 0.3, s * 0.82, { bold: true, align: 'c' }); }
    }
  }
  const letter = (b, id) => String.fromCharCode(65 + b.areas.findIndex(a => a.id === id));
  const label = (b, v) => v.split('|').map(p => { const [, id, n] = p.split(':'); return (id === '*' ? '?' : letter(b, id)) + (n || ''); }).join('/');
  const colorOf = (b, id) => { const a = W.areaOf(b, id); return b.dice.find(d => d.id === a.die).color; };
  const has = (b, x) => JSON.stringify([b.areas, b.gifts || [], Object.values(b.tracks || {})]).includes(x);
  const any = B => list(B).some(Boolean);
  function info(b, a) {
    const s = a.sum ? 'Summe ' + a.sum.map(d => b.dice.find(x => x.id === d).name).join(' + ') : '', eq = a.strict ? '' : ' oder gleich', t = [];
    const nm = d => b.dice.find(x => x.id === d).name;
    if (a.type === 'bridge') t.push(`ab ${a.start}: links genau 1 tiefer, rechts genau 1 höher, ${a.start} geht immer` + (a.extra || []).map(e => `, je ${e.from}–${e.to}: ${e.points > 0 ? '+' : ''}${e.points} P`).join(''));
    else if (a.type === 'skip') t.push('nur nach rechts, Überspringen erlaubt'); else if (a.type === 'lanes') t.push('Zeile frei wählbar'); else if (a.type === 'split') t.push('oben und unten getrennt füllen'); else if (a.type === 'regions') t.push('Würfel mindestens so hoch wie Größe, Start bei >');
    else if (a.cross) t.push(`Reihe ${nm(a.cross[0])}, Spalte ${nm(a.cross[1])}`);
    else if (a.type === 'grid') { if (a.double) t.push('erst einkreisen, dann ankreuzen'); if (a.rowByPick) t.push('Reihe = 1., 2., 3. Wahl'); if (a.passiveCells) t.push('vom Tablett nur Felder mit Punkt'); if (a.sweep) t.push('kleinere Würfel mitnehmen'); if (a.same) t.push('gleiche Zahlen mitnehmen'); if (a.rowPoints) t.push('Punkte je Reihe'); if (a.lineCells) t.push('Linien nur über dicke Felder'); }
    else if (a.type === 'pairs') t.push((a.signed ? 'erste minus zweite' : 'Unterschied') + (!a.factors && a.factor > 1 ? ' ×' + a.factor : '')); else if (a.type === 'collect') t.push(`jede Zahl ${a.need}-mal`); else if (a.type === 'pyramid') t.push('oben erst, wenn beide darunter voll sind');
    else if (a.type === 'row') { if (a.choice) t.push('halbe Zahl mit Bonus oder ×-Wert ohne'); if (a.effects) t.push(Object.entries(a.effects).map(([n, e]) => `${n}: ${[e.points ? (e.points > 0 ? '+' : '') + e.points + ' P' : '', e.bonus ? 'Bonus' : '', e.repeat ? 'doppelt eintragen' : ''].filter(Boolean).join(' ')}`).join(', ')); if (a.rule === 'up' || a.rule === 'down') t.push((a.rule === 'up' ? 'höher' : 'tiefer') + eq + ' als davor' + (a.resetAfter ? `, nach ${a.resetAfter} neu` : '')); if (a.rule === 'wave') t.push('abwechselnd höher und tiefer' + eq); if (a.score === 'sum' && !a.choice) t.push('Zahlen addieren' + (a.doubleSame ? ', gleiche Zahl wie davor ×2' : '')); }
    return [s, ...t].filter(Boolean).join(', ');
  }

  /* Ein Bereich; w = Breite, draw = false misst nur die Höhe */
  function area(C, b, a, x, y, w, c) {
    const pad = 7, iw = w - 2 * pad, x0 = x + pad; let Y = y + 21; const B = a.bonus || [];
    const head = `${letter(b, a.id)}  ${a.name}`, hs = fitText(head, 10.5, iw * 0.6, true), hw = C.text(head, x0, y + 13, hs, { bold: true }), joker = b.dice.find(d => d.id === a.die).name, t = (joker === a.name ? '' : joker + (info(b, a) ? ': ' : '')) + info(b, a);
    C.text(t, x + w - pad, y + 12.5, fitText(t, 7.5, iw - hw - 8), { align: 'r', color: GREY });
    const scale = (P, cells) => { const cw = iw / P.length; P.forEach((v, i) => C.text(v, x0 + cw * (i + 0.5), Y + 6, fitText(String(v), 7.5, cw - 1), { align: 'c', color: GREY })); Y += cells ? 9 : 11; };
    const box = (X, Yy, cw, ch, t2, cross) => { C.rect(X, Yy, cw, ch, 4, 0.9, c); if (cross) { C.line(X + cw / 2 - 6, Yy + ch / 2 - 6, X + cw / 2 + 6, Yy + ch / 2 + 6, 1.4); C.line(X + cw / 2 + 6, Yy + ch / 2 - 6, X + cw / 2 - 6, Yy + ch / 2 + 6, 1.4); } else if (t2 !== undefined) C.text(t2, X + cw / 2, Yy + ch / 2 + 4, 11, { align: 'c' }); };
    if (a.type === 'row') {
      const cw = iw / a.length, ch = 24;
      if (a.score === 'count') scale(a.points, true);
      for (let i = 0; i < a.length; i++) {
        const X = x0 + cw * i + 1.2, bw = cw - 2.4, my = Y + 7.5;
        C.rect(X, Y, bw, ch, 4, 0.9, c);
        if (a.factor && a.factor[i] > 1) C.text('×' + a.factor[i], X + bw - 2.5, Y + 8.5, 7.5, { align: 'r', color: GREY });
        if (a.min && a.min[i] > 1) { C.text('\\263', X + 3, Y + 8.5, 8, { sym: true, color: GREY }); C.text(a.min[i], X + 8.2, Y + 8.5, 8, { color: GREY }); }
        if (a.choice) C.text('½', X + 3, Y + 8.5, 7.5, { color: GREY });
        const up = i && (a.rule === 'up' || (a.rule === 'wave' && i % 2)), down = i && (a.rule === 'down' || (a.rule === 'wave' && !(i % 2)));
        if (up || down) { const d = up ? 1 : -1; C.poly([[X + 3, my - 1.5 + 2.2 * d], [X + 9, my - 1.5 + 2.2 * d], [X + 6, my - 1.5 - 3 * d]], 0.7, GREY); }
      }
      Y += ch;
      if (B.some(any)) { B.forEach((v, i) => { if (!any(v)) return; const mn = a.bonusMin && a.bonusMin[i] > 1; if (mn) { C.text('\\263', x0 + cw * (i + 0.5) - 15, Y + 10.5, 7.5, { sym: true, color: GREY }); C.text(a.bonusMin[i], x0 + cw * (i + 0.5) - 10.5, Y + 10.5, 7.5, { color: GREY }); } drawBonus(C, b, v, x0 + cw * (i + 0.5) + (mn ? 6 : 0), Y + 8, 10); }); Y += 15; }
    } else if (a.type === 'bridge') {
      const [L, Q] = a.sides, n = L.points.length, m = n + 1 + Q.points.length, cw = Math.min(iw / m, 46), ch = 24, left = x0 + (iw - cw * m) / 2, at = (r, i) => left + cw * (r ? n + 1 + i : n - 1 - i);
      a.sides.forEach((S, r) => S.points.forEach((v, i) => { const X = at(r, i); C.text(v, X + cw / 2, Y + 6, 7.5, { align: 'c', color: GREY }); C.rect(X + 1.2, Y + 9, cw - 2.4, ch, 4, 0.9, c); const z = S.bonus && S.bonus[i]; if (any(z)) drawBonus(C, b, z, X + cw / 2, Y + ch + 17, 10); }));
      C.circle(left + cw * (n + 0.5), Y + 9 + ch / 2, 10, 1.2); C.text(a.start, left + cw * (n + 0.5), Y + 9 + ch / 2 + 4, 11, { align: 'c', bold: true }); Y += ch + 24;
    } else if (a.type === 'skip') {
      const m = a.numbers.length, cw = iw / m, ch = 24; scale(a.points, true);
      a.numbers.forEach((v, i) => { const X = x0 + cw * i; box(X + 1.2, Y, cw - 2.4, ch, v); if (any(B[i])) drawBonus(C, b, B[i], X + cw / 2, Y + ch + 8, 10); const z = a.between && a.between[i]; if (any(z)) { C.line(X + cw, Y + ch - 3, X + cw, Y + ch + 2, 0.7, GREY); drawBonus(C, b, z, X + cw, Y + ch + 8, 10); } });
      Y += ch + (B.some(any) || (a.between || []).some(any) ? 15 : 0);
    } else if (a.type === 'lanes') {
      const cw = (iw - 26) / a.length, ch = 22;
      a.lanes.forEach((R, r) => { const up = R.rule === 'up' ? '>' : R.rule === 'down' ? '<' : R.rule === 'wave' ? '> <' : ''; C.text((R.sign ? (R.sign > 0 ? '+' : '–') : '') + up || '0', x0 + 11, Y + ch / 2 + 4, 11, { align: 'c', bold: true }); for (let i = 0; i < a.length; i++) { C.rect(x0 + 26 + cw * i + 1.2, Y, cw - 2.4, ch, 4, 0.9, c); const z = R.bonus && R.bonus[i]; if (any(z)) drawBonus(C, b, z, x0 + 26 + cw * (i + 1) - 10, Y + ch - 7, 9); } Y += ch + 2.4; });
      if (a.columnPoints) { a.columnPoints.forEach((v, i) => C.text(v, x0 + 26 + cw * (i + 0.5), Y + 8, 9, { align: 'c', bold: true })); Y += 11; }
    } else if (a.type === 'split') {
      const cw = iw / a.length, ch = 21;
      for (let i = 0; i < a.length; i++) { const X = x0 + cw * i + 1.2, z = B[i]; C.rect(X, Y, cw - 2.4, ch * 2, 4, 0.9, c); C.line(X, Y + ch, X + cw - 2.4, Y + ch, 0.7, c); if (any(z)) drawBonus(C, b, z, X + cw - 11, Y + ch * 2 - 7.5, 9); C.text((a.factor && a.factor[i] > 1 ? '×' + a.factor[i] + ' ' : '') + '=', X + 4, Y + ch * 2 + 10, 8, { color: GREY }); C.line(X + cw * 0.42, Y + ch * 2 + 11, X + cw - 6, Y + ch * 2 + 11, 0.6, GREY); }
      Y += ch * 2 + 14;
    } else if (a.type === 'regions') {
      const M = a.map, m = M[0].length, cw = Math.min(iw / m, 40), ch = 24, left = x0 + (iw - cw * m) / 2, G = X.regionsOf(a), at = (r, i) => (M[r] && M[r][i] && M[r][i] !== ' ' ? M[r][i] : '.'), names = [...new Set(Object.values(a.groups || {}))];
      M.forEach((row, r) => [...row].forEach((g, i) => {
        const q = at(r, i), x1 = left + cw * i, y1 = Y + ch * r; if (q !== at(r - 1, i)) C.line(x1, y1, x1 + cw, y1, 1.6); if (q !== at(r, i - 1)) C.line(x1, y1, x1, y1 + ch, 1.6); if (q !== '.' && at(r + 1, i) === '.') C.line(x1, y1 + ch, x1 + cw, y1 + ch, 1.6); if (q !== '.' && at(r, i + 1) === '.') C.line(x1 + cw, y1, x1 + cw, y1 + ch, 1.6);
        if (q === '.') return; if (q === at(r - 1, i)) C.line(x1, y1, x1 + cw, y1, 0.3, GREY); if (q === at(r, i - 1)) C.line(x1, y1, x1, y1 + ch, 0.3, GREY);
        if (G[q][0][0] === r && G[q][0][1] === i) { const k = names.indexOf((a.groups || {})[q]); C.text((a.start.includes(q) ? '> ' : '') + G[q].length, x1 + 4, y1 + 11, 10, { bold: true }); if (k >= 0) C.text(String.fromCharCode(97 + k), x1 + 4, y1 + ch - 3, 8, { color: GREY }); }
        const z = a.cellBonus && a.cellBonus[r][i]; if (any(z)) drawBonus(C, b, z, x1 + cw - 9, y1 + ch - 8, 9);
      }));
      Y += ch * M.length + 2; if (a.columnPoints) { a.columnPoints.forEach((v, i) => C.text(v, left + cw * (i + 0.5), Y + 8, 9, { align: 'c', bold: true })); Y += 11; }
      const GB = Object.entries(a.groupBonus || {}); if (GB.length) { GB.forEach(([n, z], k) => { const X1 = x0 + iw * k / GB.length, tw = C.text(`alle ${String.fromCharCode(97 + names.indexOf(n))}:`, X1 + 4, Y + 9, 8, { color: GREY }); drawBonus(C, b, z, X1 + tw + 14, Y + 6, 9.5); }); Y += 13; }
    } else if (a.type === 'pairs') {
      const cw = iw / a.length, ch = 24;
      for (let i = 0; i < a.length; i++) { C.rect(x0 + cw * i + 1.5, Y, cw - 3, ch, 4, 0.9, c); C.line(x0 + cw * (i + 0.5), Y, x0 + cw * (i + 0.5), Y + ch, 0.7, c); for (const h of [0, 1]) { const q = 2 * i + h, X = x0 + cw * (i + h / 2); if (a.factors && a.factors[q] > 1) C.text('×' + a.factors[q], X + 4, Y + 8.5, 7.5, { color: GREY }); const z = a.cellBonus && a.cellBonus[q]; if (any(z)) drawBonus(C, b, z, X + cw / 2 - 10, Y + ch - 7.5, 9); } if (any(B[i])) drawBonus(C, b, B[i], x0 + cw * (i + 0.25), Y + ch + 8, 10); C.text('=', x0 + cw * (i + 0.5) + 2, Y + ch + 11, 9, { color: GREY }); C.line(x0 + cw * (i + 0.5) + 9, Y + ch + 12, x0 + cw * (i + 1) - 5, Y + ch + 12, 0.6, GREY); }
      Y += ch + 15;
    } else if (a.type === 'collect') {
      scale(a.points);
      const per = Math.min(a.numbers.length, iw > 300 ? 6 : 3), cw = iw / per, ch = 35;
      a.numbers.forEach((v, i) => {
        const X = x0 + cw * (i % per) + 1.5, yy = Y + Math.floor(i / per) * (ch + 3), bw = cw - 3; C.rect(X, yy, bw, ch, 7, 0.9, c); C.text(v, X + bw / 2, yy + 12, 11, { align: 'c' });
        const q = 8, tot = a.need * (q + 2) - 2, bo = any(B[i]), cx = X + bw * (bo ? 0.34 : 0.5); for (let k = 0; k < a.need; k++) C.rect(cx - tot / 2 + k * (q + 2), yy + 20, q, q, 1.5, 0.8); if (bo) drawBonus(C, b, B[i], X + bw * 0.76, yy + 24, 10);
      });
      Y += Math.ceil(a.numbers.length / per) * (ch + 3) - 3;
    } else if (a.type === 'pyramid') {
      const m = a.rows[0].length, side = 22, cw = Math.min((iw - side) / m, 46), ch = 25, mid = x0 + (iw - side) / 2;
      for (let r = a.rows.length - 1; r >= 0; r--) {
        const L = a.rows[r].length; a.rows[r].forEach((v, i) => { const X = mid + (i - L / 2) * cw + 1, z = B[r] && B[r][i]; C.rect(X, Y, cw - 2, ch, 4, 0.9, c); C.text(v, X + (any(z) ? 8 : cw / 2 - 1), Y + (any(z) ? 11 : ch / 2 + 4), 11, { align: 'c' }); if (any(z)) drawBonus(C, b, z, X + cw - 2 - 9.5, Y + ch - 7.5, 9); });
        C.text('je ' + a.points[r], x + w - pad, Y + ch / 2 + 3, 8, { align: 'r', color: GREY }); Y += ch + 2.5;
      }
      Y -= 2.5;
    } else {
      const R = a.rows || [], K = a.columns || [], D = a.diagonals || [], m = a.cells[0].length, side = R.some(Boolean) ? (a.rowPoints || a.rowDice || R.some(l => l && l.need) ? 52 : 30) : a.rowDice ? 44 : 0, ax = a.cross ? 12 : 0, cw = Math.min((iw - side - ax) / m, 70), ch = 24, left = x0 + ax + (iw - side - ax - cw * m) / 2;
      if (a.countPoints) scale(a.countPoints); if (a.rowPoints) { a.rowPoints.forEach((v, i) => C.text(v, left + cw * (i + 0.5), Y + 6, 7.5, { align: 'c', color: GREY })); Y += 11; }
      if (a.cross) { a.cells[0].forEach((_, i) => C.text(i + 1, left + cw * (i + 0.5), Y + 6, 7.5, { align: 'c', bold: true })); Y += 9; }
      const gain = (l, cx, cy) => { if (!l) return; const p = l.points, z = any(l.bonus); if (l.need) { C.text('ab ' + l.need, cx - 9, cy + 2.5, 6, { align: 'c', color: GREY }); cx += 9; } if (p) C.text(p, cx - (z ? 7 : 0), cy + 3, 9, { align: 'c', bold: true }); if (z) drawBonus(C, b, l.bonus, cx + (p ? 7 : 0), cy, 9.5); };
      a.cells.forEach((row, r) => {
        row.forEach((v, i) => { if (v === null) return; const z = a.cellBonus && a.cellBonus[r][i], e = a.cellPoints && a.cellPoints[r][i], X = left + cw * i + 1.2, ex = any(z) || e; box(X, Y, cw - 2.4, ch, ex || a.cross ? undefined : v, v === 'x'); if (a.lineCells && a.lineCells[r][i]) C.rect(X, Y, cw - 2.4, ch, 4, 2.2, c); if (a.passiveCells && a.passiveCells[r][i]) C.circle(X + 5, Y + ch - 5, 1.6, 1.6); if (a.cross && !i) C.text(r + 1, X - 6, Y + ch / 2 + 3, 7.5, { align: 'c', bold: true }); if (ex && v !== 'x') C.text(v, X + 9, Y + 11, 11, { align: 'c' }); if (any(z)) drawBonus(C, b, z, X + cw - 2.4 - 8.5, Y + ch - 7.5, 9); if (e) C.text(e + 'P', X + 3, Y + ch - 2.5, 6.5, { color: GREY }); });
        if (side) gain(R[r], left + cw * m + side / 2 + 1, Y + ch / 2); if (a.rowDice) C.text(b.dice.find(d => d.id === a.rowDice[r]).name.slice(0, 7), left + cw * m + 3, Y + (R[r] ? ch : ch / 2 + 3), 7, { color: GREY }); Y += ch + 2.4;
        const T = a.between && a.between[r]; if (T && T.some(any)) { T.forEach((z, i) => any(z) && drawBonus(C, b, z, left + cw * (i + 0.5), Y + 3.5, 9)); Y += 10; }
      });
      if (K.some(Boolean)) { K.forEach((l, i) => gain(l, left + cw * (i + 0.5), Y + 6)); Y += 14; }
      const dg = D.map((l, i) => [l, i]).filter(d => d[0]);
      if (dg.length) { dg.forEach(([l, i], k) => { const cx = x0 + iw * (k + 0.5) / dg.length, s = i ? -1 : 1; C.line(cx - 18, Y + 6 - 4 * s, cx - 10, Y + 6 + 4 * s, 0.9); C.poly([[cx - 14.5, Y + 6 + 4 * s], [cx - 10, Y + 6 + 4 * s], [cx - 10, Y + 6 - 0.5 * s]], 0.9, INK, true); gain(l, cx + 4, Y + 6); }); Y += 13; }
    }
    return Y + 6 - y;
  }

  /* Ganzes Blatt in 500 Punkt Breite; liefert Zeichenbefehle und Höhe */
  function sheet(b) {
    const C = canvas(), w = 500; let y = 0;
    C.text(b.name, 0, 15, fitText(b.name, 17, 230, true), { bold: true }); C.text('Name', 262, 14, 9, { color: GREY }); C.line(290, 15, 400, 15, 0.6, GREY); C.text('Datum', 408, 14, 9, { color: GREY }); C.line(438, 15, 500, 15, 0.6, GREY); y = 24;
    // Runden: Zahl der Runden je Spielerzahl, darunter die Geschenke
    const sets = Array.isArray(b.gifts) || !b.gifts ? [[null, b.gifts || []]] : Object.entries(b.gifts).reduce((S, [n, G]) => { const k = JSON.stringify(G.slice(0, b.rounds[n])), f = S.find(s => s[2] === k); if (f) f[0] += '/' + n; else S.push([n, G, k]); return S; }, []);
    const last = Math.max(...Object.values(b.rounds));
    for (const [who, G] of sets) {
      const R = who ? Math.max(...who.split('/').map(n => b.rounds[n])) : last, lab = who && sets.length > 1 ? 58 : 0, cw = (w - lab) / R;
      if (lab) C.text(who + ' Spieler', 0, y + 12, 8, { color: GREY });
      for (let r = 0; r < R; r++) { const X = lab + cw * r, n = [1, 2, 3, 4].filter(k => b.rounds[k] === r + 1 && (!who || who.includes(k))), z = any(G[r]); C.rect(X + 1, y, cw - 2, 18, 4, 0.7, GREY); C.text(r + 1, X + 8, y + 12.5, 9.5, { align: 'c', bold: true });
        if (z) { const lw = list(G[r]).reduce((t, v) => t + (v.includes('|') ? wide(label(b, v), 8.5, true) + 8 : 13), 0), s = Math.min(9.5, 9.5 * (cw - 18) / lw); drawBonus(C, b, G[r], X + 8 + (cw - 10) / 2, y + 9, s); }
        if (n.length && n.length < 4) C.text(`Ende bei ${n.join('/')}`, X + cw - 2, y + 24.5, 6, { align: 'r', color: GREY }); }
      y += 27;
    }
    // Vorräte zum Abstreichen
    const TR = b.tracks || {}, len = (k, n) => (TR[k] ? (TR[k].values ? TR[k].values.length : TR[k].size) : n), more = [['return', 5], ['joker', 5], ['shift', 5]].filter(s => has(b, `"${s[0]}"`) || TR[s[0]]).map(([k, n]) => [k, len(k, n)]);
    const S = [['reroll', len('reroll', 8)], ['extra', len('extra', 8)], ...more, ...(has(b, '"treasure"') && b.treasure ? [['treasure', 5]] : []), ...(has(b, '"weakest"') ? [['weakest', 5]] : [])], rowsOf = L => { const tot = L.reduce((t, s) => t + s[1] + (TR[s[0]] && TR[s[0]].bonus ? 2.6 : 1.6), 0), u = Math.min(w / tot, 21); let X = (w - u * tot) / 2 + u * 0.6;
      for (const [v, n] of L) { const t = TR[v]; drawBonus(C, b, v, X, y + 8, 12); for (let i = 0; i < n; i++) { const q = Math.min(6, u * 0.36); C.circle(X + u * (i + 1), y + 8, q, 0.7); if (t && t.values) C.text(t.values[i] || '?', X + u * (i + 1), y + 10.8, Math.min(8, q * 1.4), { align: 'c' }); } if (t && t.bonus) { C.text('>', X + u * (n + 0.72), y + 11, 8, { align: 'c', color: GREY }); drawBonus(C, b, t.bonus, X + u * (n + 1.45), y + 8, 9); } X += u * (n + (t && t.bonus ? 2.6 : 1.6)); } y += 21; };
    if (S.length > 4) { rowsOf(S.slice(0, 2 + more.length)); if (S.length > 2 + more.length) rowsOf(S.slice(2 + more.length)); } else rowsOf(S);
    for (let i = 0; i < b.areas.length; i++) {
      const pair = b.areas[i].half && b.areas[i + 1] && b.areas[i + 1].half || (!b.areas[i].half && b.areas[i + 1] && !b.areas[i + 1].half && slim(b.areas[i]) && slim(b.areas[i + 1])), row = pair ? [b.areas[i], b.areas[i + 1]] : [b.areas[i]], aw = pair ? (w - 6) / 2 : w;
      const hs = row.map((a, k) => area(C, b, a, k * (aw + 6), y, aw, dark(colorOf(b, a.id)))), h = Math.max(...hs);
      row.forEach((a, k) => C.rect(k * (aw + 6), y, aw, h, 8, 1.3, dark(colorOf(b, a.id)))); y += h + 5; if (pair) i++;
    }
    // Wertung und Zeichenerklärung
    const F = [...b.areas.map(a => letter(b, a.id)), ...(S.some(s => s[0] === 'treasure') ? ['treasure'] : []), ...(S.some(s => s[0] === 'weakest') ? ['weakest'] : []), 'Summe'], cw = w / (F.length + 0.6);
    F.forEach((f, i) => { const bw = (f === 'Summe' ? cw * 1.6 : cw) - 4, X2 = cw * i + 2; C.rect(X2, y, bw, 24, 4, f === 'Summe' ? 1.4 : 0.8); if (f === 'treasure' || f === 'weakest') drawBonus(C, b, f, X2 + 9, y + 8, 9); else C.text(f, X2 + 4, y + 10, f === 'Summe' ? 7.5 : 9, { bold: true, color: GREY }); });
    y += 33;
    const J = b.dice.filter(d => d.wild).map(d => d.name), items = [['reroll', 'Nachwürfeln'], ['extra', 'Extrawürfel'], ...more.map(([v]) => [v, { return: 'Rückholen', joker: 'Zahlenjoker', shift: 'Zahl ±1' }[v]]), ...S.slice(2 + more.length).map(([v]) => [v, v === 'treasure' ? `${b.treasure.points} P je Bereich ab ${b.treasure.min}` : 'wie schwächster Bereich']), ...(b.areas.length ? [['free:' + b.areas[0].id, 'Feld in Bereich A']] : []), ...(has(b, 'free:*') ? [['free:*', 'beliebiges Feld']] : [])];
    const size = Math.min(7.5, 7.5 * (w - (J.length ? 8 : 0)) / (items.reduce((t, i) => t + wide(i[1], 7.5) + 24, 0) + (J.length ? wide('Joker: ' + J.join(', '), 7.5) : 0))); let lx = 5;
    for (const [v, t] of items) { drawBonus(C, b, v, lx, y - 2.5, size * 1.15); lx += size * 1.1; lx += C.text(t, lx, y, size, { color: GREY }) + size * 1.9; }
    if (J.length) C.text('Joker: ' + J.join(', '), lx - size * 0.6, y, size, { color: GREY });
    return { ops: C.o.join('\n'), h: y + 4, w };
  }
  const slim = a => a.type === 'regions' ? a.map[0].length <= 7 : a.type === 'lanes' ? a.length <= 5 : a.type === 'grid' ? a.cells[0].length <= 4 : a.type === 'collect' ? a.numbers.length <= 6 : a.type === 'pyramid' && a.rows[0].length <= 5;

  /* per = 1 oder 2 Blätter je A4-Seite; liefert den PDF-Text (nur ASCII) */
  function make(b, per) {
    const S = sheet(b), PW = 595.28, PH = 841.89, m = 28, slot = PH / per, k = Math.min((PW - 2 * m) / S.w, (slot - 2 * (per === 2 ? 16 : m)) / S.h, 1.25);
    let body = '';
    for (let i = 0; i < per; i++) { const x = (PW - S.w * k) / 2, top = PH - slot * i - (per === 1 ? m : (slot - S.h * k) / 2); body += `q ${n2(k)} 0 0 ${n2(k)} ${n2(x)} ${n2(top)} cm\n${S.ops}\nQ\n`; }
    if (per === 2) body += `0.7 0.7 0.7 RG 0.4 w [4 4] 0 d 20 ${n2(PH / 2)} m ${n2(PW - 20)} ${n2(PH / 2)} l S\n`;
    const O = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /Font << /F1 5 0 R /F2 6 0 R /F3 7 0 R >> >> /Contents 4 0 R >>`,
      `<< /Length ${body.length} >>\nstream\n${body}\nendstream`, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Symbol >>', `<< /Title (${enc(b.name)}) /Creator (${enc('Würfelameise')}) >>`];
    let out = '%PDF-1.4\n'; const pos = O.map((o, i) => { const p = out.length; out += `${i + 1} 0 obj\n${o}\nendobj\n`; return p; }), x = out.length;
    return out + `xref\n0 ${O.length + 1}\n0000000000 65535 f \n` + pos.map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('') + `trailer\n<< /Size ${O.length + 1} /Root 1 0 R /Info 8 0 R >>\nstartxref\n${x}\n%%EOF\n`;
  }
  root.WKPdf = { make, sheet };
  if (typeof module !== 'undefined') module.exports = root.WKPdf;
})(typeof window !== 'undefined' ? window : globalThis);
