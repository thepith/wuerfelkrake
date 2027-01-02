/* Würfelameise – Tutor: Lektionen mit Übungsstellungen, die auf dem gewählten Blatt erzeugt werden */
(function (root) {
  'use strict';
  const W = root.WK || require('./game.js');
  const die = (g, a) => g.dice[a.k], isDie = c => c.a.t === 'die', lost = (g, a) => W.effect(g, a).gone.length;
  const weakestOf = g => { const o = W.score(g.board, g.players[g.cur]).areas; return Object.keys(o).sort((x, y) => o[x] - o[y])[0]; };
  const isReset = (g, a) => { const r = a.s && W.areaOf(g.board, a.s.c); return !!r && r.type === 'row' && !!r.resetAfter && (r.rule === 'up' || r.rule === 'down') && a.s.v === r.resetAfter; };
  const has = (b, x) => JSON.stringify([b.areas, b.gifts || []]).includes(x);

  /* phase/when: günstige Vorauswahl; rival: verlockende, aber schwächere Wahl, aus der die Übung lernt (null = ungeeignet) */
  const LESSONS = [
    { id: 'frueh', name: 'Früh klein', rule: 'Nimm bei den ersten beiden Würfen einen Würfel, der höchstens zwei andere aufs Tablett schickt.',
      why: 'Jeder weggelegte Würfel fehlt dir bei den nächsten Würfen. Mit vielen Würfeln findest du später eher die Zahl, die du brauchst.',
      task: 'Welchen Würfel nimmst du jetzt?', phase: 'pick', when: g => g.picks < 2 && g.dice.filter(d => d.at === 'pool').length > 3,
      rival: (g, C) => isDie(C[0]) && lost(g, C[0].a) <= 1 ? C.find(c => isDie(c) && lost(g, c.a) >= 3) : null,
      say: (g, a) => a.t === 'die' ? (n => n === 1 ? 'Damit geht 1 Würfel aufs Tablett.' : `Damit gehen ${n || 'keine'} Würfel aufs Tablett.`)(lost(g, a)) : '' },
    { id: 'spaet', name: 'Spät groß', rule: 'Beim dritten Wurf darfst du hohe Zahlen nehmen, ohne auf die übrigen Würfel zu achten.',
      why: 'Nach der dritten Wahl würfelst du nicht mehr. Weggelegte Würfel kosten dich dann nichts.',
      task: 'Dritter Wurf: Welchen Würfel nimmst du?', phase: 'pick', when: g => g.picks === 2 && g.dice.filter(d => d.at === 'pool').length > 1,
      rival: (g, C) => isDie(C[0]) && lost(g, C[0].a) >= 1 ? C.find(c => isDie(c) && die(g, c.a).v <= die(g, C[0].a).v - 2) : null },
    { id: 'schwach', name: 'Schwächster Bereich', rule: 'Hast du Königinnen, dann stärke deinen schwächsten Bereich.',
      why: 'Jeder Königin zählt so viel wie dieser Bereich. Bei zwei Königinnen bringt dort jeder Punkt also bis zu drei.',
      task: 'Du hast Königinnen. Wo trägst du ein?', need: b => has(b, '"weakest"'), missing: 'Dieses Blatt hat keine Königinnen.', when: g => g.players[g.cur].w > 0 && g.phase !== 'extra',
      rival: (g, C) => { const w = weakestOf(g); return C[0].a.s && C[0].a.s.c === w ? C.find(c => c.a.s && c.a.s.c !== w) : null; },
      say: g => `Dein schwächster Bereich ist „${W.areaOf(g.board, weakestOf(g)).name}“.` },
    { id: 'bonus', name: 'Boni vor Punkten', rule: 'Nimm lieber einen Bonus als ein paar Punkte mehr.',
      why: 'Ein Bonus füllt oft gleich das nächste Feld oder gibt dir einen Würfel mehr. Daraus entstehen Ketten, die am Ende mehr bringen als der schnelle Punkt.',
      task: 'Punkte jetzt oder Bonus?', when: g => g.phase !== 'extra',
      rival: (g, C) => { if (!C[0].a.s) return null; const t = W.effect(g, C[0].a); return t.bonus.length ? C.find(c => { if (!c.a.s) return false; const e = W.effect(g, c.a); return !e.bonus.length && e.now > t.now; }) : null; } },
    { id: 'neustart', name: 'Die Neustart-Zahl', rule: 'In Reihen mit Neustart ist die Neustart-Zahl besonders wertvoll.',
      why: 'Danach ist wieder jede Zahl erlaubt. Bei aufsteigenden Reihen bringt sie außerdem viele Punkte. Alle anderen Zahlen engen dich ein.',
      task: 'Was trägst du ein?', need: b => b.areas.some(a => a.type === 'row' && a.resetAfter), missing: 'Dieses Blatt hat keine Reihe mit Neustart.', when: g => g.phase !== 'extra',
      rival: (g, C) => isReset(g, C[0].a) ? C.find(c => !isReset(g, c.a)) : null },
    { id: 'extra', name: 'Extrawürfel', rule: 'Heb +1 früh eher auf, aber lass am Ende keinen übrig.',
      why: 'Spät schließt ein einzelnes Kreuz öfter eine Reihe ab oder startet eine Kette. Löst es schon jetzt etwas Gutes aus, darfst du +1 sofort nutzen.',
      task: 'Extrawürfel einsetzen oder mit „Fertig“ aufheben?', phase: 'extra', when: () => true,
      rival: (g, C) => C.find(c => (c.a.t === 'pass') !== (C[0].a.t === 'pass')),
      say: g => { const n = g.rounds - g.round; return n === 1 ? 'Es läuft die letzte Runde.' : `Mit dieser sind es noch ${n} Runden.`; } },
    { id: 'tablett', name: 'Vom Tablett', rule: 'Plane Felder für kleine Zahlen ein, die du vom Tablett füllst.',
      why: 'Auf dem Tablett liegen meist kleine Zahlen. Wer dafür passende Felder offen hat, bekommt jede Runde zusätzliche Kreuze.',
      task: 'Welchen Würfel nimmst du vom Tablett?', phase: 'passive', when: () => true,
      rival: (g, C) => C[0].a.s ? C.find(c => c.a.s && c.a.s.c !== C[0].a.s.c) : null },
    { id: 'mix', name: 'Gemischt', rule: 'Alles zusammen, ohne Hinweis auf die passende Regel.', why: 'Im Spiel sagt dir auch niemand, worauf es gerade ankommt.',
      task: 'Was ist hier der beste Zug?', when: g => W.legal(g).length > 3, rival: (g, C) => C[Math.min(3, C.length - 1)] }
  ];

  /* Sucht schrittweise eine lehrreiche Stellung für die Person 0. Jeder Aufruf von step() rechnet nur kurz. */
  function finder(L, board, opp, quick) {
    let g = null, best = null, seen = 0;
    const n = quick ? 20 : 80, ms = 300;
    function step() {
      for (let i = 0; i < 60; i++) {
        if (!g || g.phase === 'over') { g = W.newGame(opp, board, Math.floor(Math.random() * (opp + 1))); seen = 0; }
        const acts = W.legal(g);
        if (g.cur === 0 && !g.pending.length && g.phase !== 'roll' && acts.length > 1 && (!L.phase || g.phase === L.phase) && L.when(g) && Math.random() < 0.6) {
          const C = W.analyse(g, n, ms), r = L.rival(g, C);
          const pos = r ? JSON.parse(JSON.stringify(g)) : null, top = C[0].a;
          W.apply(g, top);
          if (r) {
            const D = W.compare(pos, r.a, top, quick ? 40 : 200, 400);
            if (D.diff > 2 * D.se && D.diff > 0 && (!best || D.diff > best.diff)) best = { g: pos, top, rival: r.a, diff: D.diff };
            // nach einer Übung neue Partie, damit die Stellungen wechseln
            if (best && best.diff >= 2) return { done: best };
          }
          if (++seen > 6) g = null;
          return { best };
        }
        W.apply(g, acts.length === 1 ? acts[0] : W.decide(g, 3));
      }
      return { best };
    }
    return { step };
  }
  root.WKTutorCore = { LESSONS, finder };
  if (typeof module !== 'undefined') { module.exports = root.WKTutorCore; return; }

  root.WKTutor = function (ctx) {
    const { app, esc, load, save, chosen, open, close } = ctx, KEY = 'wuerfelkrake-tutor';
    let run = 0;
    const stats = () => load(KEY, {});
    function list() {
      run++; ctx.leave();
      const b = chosen(), S = stats();
      app.className = ''; app.innerHTML = `<div class="ed tutor"><header><button class="btn sm" data-t="home">‹ Start</button><h1>Tutor</h1></header>
        <p>Übungen auf dem Blatt „${esc(b.name)}“, ${ctx.opp() ? `gegen ${ctx.opp()} Gegner` : 'allein'}. Beides stellst du auf der Startseite ein.</p>
        ${LESSONS.map((L, i) => { const ok = !L.need || L.need(b), s = S[L.id]; return `<button class="card les" data-t="lesson" data-id="${L.id}" ${ok ? '' : 'disabled'}><b>${i + 1}. ${L.name}</b><small>${ok ? L.rule : L.missing}</small>${s ? `<i class="bar"><u style="width:${Math.round(100 * s.ok / s.n)}%"></u></i><small>${s.ok} von ${s.n} richtig</small>` : ''}</button>`; }).join('')}
        <p class="fine">Die Regeln stammen aus vielen Testpartien des Computers. Sie sind gute Faustregeln, aber nicht in jeder Lage richtig. Bewertet wird deshalb immer die konkrete Stellung.</p></div>`;
      app.scrollTop = 0;
    }
    function lesson(id) {
      const L = LESSONS.find(l => l.id === id);
      open(`<h2>${L.name}</h2><p><b>${L.rule}</b></p><h3>Warum?</h3><p>${L.why}</p><button class="btn go" data-t="go" data-id="${id}">Üben</button><button class="btn" data-do="close">Zurück</button>`);
    }
    function go(id) {
      const L = LESSONS.find(l => l.id === id), F = finder(L, chosen(), ctx.opp()), me = ++run, t0 = Date.now();
      close(); ctx.leave();
      app.className = ''; app.innerHTML = `<div class="home">${ctx.krake}<p>Ich suche eine passende Übung …</p><button class="btn" data-t="list" style="flex:none">Abbrechen</button></div>`;
      const tick = () => {
        if (me !== run) return;
        const r = F.step(), late = Date.now() - t0 > 9000, x = r.done || (late && r.best);
        if (x) return ctx.play({ L, ...x });
        if (Date.now() - t0 > 25000) { list(); return open('<h2>Keine Übung gefunden</h2><p>Auf diesem Blatt kommt so eine Stellung selten vor. Versuch es noch einmal oder nimm eine andere Lektion.</p><button class="btn go" data-do="close">Gut</button>'); }
        setTimeout(tick, 0);
      };
      setTimeout(tick, 40);
    }
    /* Antwort bewerten: Vergleich der beiden Züge mit denselben Würfelfolgen */
    function judge(T, a) {
      const same = JSON.stringify(a) === JSON.stringify(T.top), D = same ? { diff: 0, se: 0 } : W.compare(T.g, a, T.top, 300, 700);
      const good = same || D.diff < 1 || D.diff < 2 * D.se, S = stats(), s = S[T.L.id] || { n: 0, ok: 0 };
      s.n++; if (good) s.ok++; S[T.L.id] = s; save(KEY, S);
      const p = Math.round(D.diff), extra = T.L.say ? ' ' + esc(T.L.say(T.g, a)) : '';
      return { same, good, text: same ? `<b>Genau richtig!</b>${extra}` : good ? `<b>Gute Wahl,</b> etwa so stark wie die des Computers.${extra}` : `<b>Nicht ganz:</b> Das kostet etwa ${p} ${p === 1 ? 'Punkt' : 'Punkte'}.${extra}` };
    }
    const A = { home: () => { run++; ctx.leave(); ctx.home(); }, list, lesson: d => lesson(d.id), go: d => go(d.id) };
    return { list, judge, click(b) { const f = A[b.dataset.t]; if (f) f(b.dataset); } };
  };
})(typeof window !== 'undefined' ? window : globalThis);
