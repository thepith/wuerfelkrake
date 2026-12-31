/* Würfelkrake – Oberfläche */
(function () {
  'use strict';
  const { COLORS, RIFF, newGame, legal, apply, decide, score } = WK;
  const NAME = { koralle: 'Koralle', muschel: 'Muscheln', tang: 'Tang', krebs: 'Krebs', tinte: 'Tinte', perle: 'Perle', schatz: 'Schätze', total: 'Summe' };
  const HEX = { koralle: '#f0695a', muschel: '#f2b03d', tang: '#5cb85a', krebs: '#35b3cf', tinte: '#8b7be0', perle: '#fbf7ee' };
  const KEY = 'wuerfelkrake-spiel', BEST = 'wuerfelkrake-best', OPP = 'wuerfelkrake-gegner';
  const $ = s => document.querySelector(s), app = $('#app'), layer = $('#layer');
  const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v === null ? d : v; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ohne Speicher spielbar */ } };

  let g = load(KEY, null), opp = load(OPP, 1), sel = null, view = 0, note = '', spin = false, fresh = null, timer = 0;

  /* ---------- Zeichnungen ---------- */
  const PIPS = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  const face = (c, v) => `<svg viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="12" fill="${HEX[c]}"/>` +
    (v ? PIPS[v].map(p => `<circle cx="${12 + p % 3 * 12}" cy="${12 + Math.floor(p / 3) * 12}" r="4.4" fill="#0a2e36"/>`).join('') : '') + '</svg>';
  const krakeSmall = `<svg viewBox="0 0 158 74" aria-hidden="true"><g fill="none" stroke="#d9709b" stroke-width="9" stroke-linecap="round">
    <path d="M66 50C50 74 30 66 20 48"/><path d="M79 56C79 66 79 66 79 68"/><path d="M92 50C108 74 128 66 138 48"/><path d="M60 46C46 56 48 70 40 70" opacity=".75"/><path d="M98 46C112 56 110 70 118 70" opacity=".75"/></g>
    <path d="M55 34C55 10 66 3 79 3s24 7 24 31c0 14-10 20-24 20s-24-6-24-20z" fill="#e887ae"/>
    <circle cx="71" cy="25" r="6" fill="#fff"/><circle cx="87" cy="25" r="6" fill="#fff"/><circle cx="72" cy="26" r="3" fill="#0a2e36"/><circle cx="86" cy="26" r="3" fill="#0a2e36"/></svg>`;
  const krakeBig = `<svg viewBox="0 0 320 280" role="img" aria-label="Krake mit sechs Würfeln">
    <g fill="none" stroke="#d9709b" stroke-width="22" stroke-linecap="round"><path d="M118 160C80 220 40 190 40 130"/><path d="M202 160C240 220 280 190 280 130"/>
    <path d="M128 176C110 250 70 252 58 232"/><path d="M192 176C210 250 250 252 262 232"/><path d="M148 184C146 226 132 240 128 246"/><path d="M172 184C174 226 188 240 192 246"/></g>
    <path d="M96 116C96 48 124 22 160 22s64 26 64 94c0 48-28 72-64 72s-64-24-64-72z" fill="#e887ae"/>
    <g fill="#f3a9c6"><circle cx="126" cy="60" r="7"/><circle cx="142" cy="44" r="5"/><circle cx="200" cy="70" r="6"/></g>
    <circle cx="138" cy="104" r="17" fill="#fff"/><circle cx="182" cy="104" r="17" fill="#fff"/><circle cx="141" cy="107" r="8.5" fill="#0a2e36"/><circle cx="179" cy="107" r="8.5" fill="#0a2e36"/>
    <path d="M144 140q16 14 32 0" fill="none" stroke="#0a2e36" stroke-width="5" stroke-linecap="round"/>
    ${[['koralle', 18, 88, 5], ['tinte', 258, 88, 3], ['muschel', 32, 214, 4], ['krebs', 244, 214, 6], ['tang', 106, 232, 2], ['perle', 172, 232, 1]].map(([c, x, y, v]) => `<svg x="${x}" y="${y}" width="44" height="44" viewBox="0 0 48 48">${face(c, v)}</svg>`).join('')}</svg>`;
  const GLYPH = { r: '↻', x: '+1', s: '◆', frei: '★' };
  const BNAME = { r: 'Nachwürfeln', x: 'Extrawürfel', s: 'Schatz' };
  const bo = b => !b ? '' : GLYPH[b] ? `<span class="bo" title="${BNAME[b] || 'Freies Feld'}">${GLYPH[b]}</span>` : `<span class="bo col" style="--b:var(--${b})" title="Freies Feld ${NAME[b]}">+</span>`;

  /* ---------- Ansicht ---------- */
  const human = () => g && g.phase !== 'over' && !g.players[g.cur].ai;
  function hits() { // markierte Felder für den gewählten Würfel oder Bonus
    if (!human() || view !== g.cur) return [];
    const L = legal(g);
    if (g.pending.length) return L.map(a => a.s);
    return sel === null ? [] : L.filter(a => a.t === 'die' && a.k === sel).map(a => a.s);
  }
  function dieBtn(k, cls) {
    const d = g.dice[k], can = human() && !g.pending.length && legal(g).some(a => a.t === 'die' && a.k === k);
    const act = human() && d.v && !can && (g.phase === 'pick' ? d.at === 'pool' : g.phase === 'passive' && d.at === 'tray');
    return `<button class="die ${cls || ''} ${can ? 'can' : ''} ${sel === k ? 'sel' : ''} ${act ? 'no' : ''} ${spin && d.at === 'pool' ? 'spin' : ''}" data-die="${k}" aria-label="${NAME[d.c]} ${d.v || ''}" ${can ? '' : 'tabindex="-1"'}>${face(d.c, d.v)}</button>`;
  }
  function say() {
    if (g.phase === 'over') return 'Partie beendet';
    const p = g.players[g.cur];
    if (p.ai) return note || `${p.name} überlegt …`;
    if (g.pending.length) return g.pending[0] === 'frei' ? 'Geschenk: Fülle ein beliebiges freies Feld.' : `Bonus: Fülle ein freies Feld bei ${NAME[g.pending[0]]}.`;
    if (sel !== null) return 'Tippe auf ein leuchtendes Feld.';
    const L = legal(g), none = !L.some(a => a.t === 'die');
    if (g.phase === 'roll') return g.picks ? `Noch ${3 - g.picks} ${g.picks === 2 ? 'Wurf' : 'Würfe'}.` : 'Du bist dran.';
    if (g.phase === 'pick') return none ? 'Kein Würfel passt.' : 'Wähle einen Würfel. Kleinere wandern aufs Tablett.';
    if (g.phase === 'passive') return none ? 'Vom Tablett passt nichts.' : 'Nimm einen Würfel vom Tablett.';
    return 'Extrawürfel einsetzen? Wähle irgendeinen Würfel.';
  }
  function acts() {
    if (g.phase === 'over') return '<button class="btn go" data-do="result">Ergebnis</button>';
    if (!human()) return '<button class="btn" disabled>Gegner spielt</button>';
    if (g.pending.length) return '';
    const L = legal(g), p = g.players[g.cur];
    if (g.phase === 'roll') return '<button class="btn go" data-do="roll">Würfeln</button>';
    let h = '';
    if (g.phase === 'pick') h += `<button class="btn" data-do="reroll" ${p.r ? '' : 'disabled'}>↻ Nachwürfeln (${p.r})</button>`;
    if (L.some(a => a.t === 'pass')) h += `<button class="btn go" data-do="pass">${g.phase === 'extra' ? 'Fertig' : 'Weiter'}</button>`;
    return h;
  }
  function sheet(p) {
    const sh = p.sheet, o = score(p), H = hits();
    const cell = (c, i, r, inner, cls) => {
      const h = H.some(s => s.c === c && s.i === i && (r === undefined || s.r === r));
      const nu = fresh && fresh.p === view && fresh.s.c === c && fresh.s.i === i && (r === undefined || fresh.s.r === r);
      return `<button class="cell ${cls || ''} ${h ? 'hit' : ''} ${nu ? 'new' : ''}" data-c="${c}" data-i="${i}" ${r === undefined ? '' : `data-r="${r}"`} ${h ? '' : 'tabindex="-1"'}>${inner}</button>`;
    };
    const head = (c, t) => `<h2>${NAME[c]} <i>${t}</i> <b>${o[c]}</b></h2>`;
    let kor = '';
    for (let r = 2; r >= 0; r--) kor += '<div class="row">' + RIFF.koralle.rows[r].map((n, i) => {
      const on = sh.koralle[r][i], open = !r || (sh.koralle[r - 1][i] && sh.koralle[r - 1][i + 1]);
      return cell('koralle', i, r, n + (on ? '' : bo(RIFF.koralle.bonus[r][i])), on ? 'on x' : open ? '' : 'lock');
    }).join('') + '</div>';
    const shells = sh.muschel.map((n, i) => cell('muschel', i, undefined, (n ? '<span class="h l"></span>' : '') + (n > 1 ? '<span class="h r"></span>' : '') + `<span>${i + 1}</span>` + (n > 1 ? '<span>✓</span>' : bo(RIFF.muschel.bonus[i])), 'shell')).join('');
    const tang = Array.from({ length: 10 }, (_, i) => cell('tang', i, undefined, sh.tang[i] || (i % 2 ? '▲' : i ? '▼' : ''), sh.tang[i] ? 'on' : i === sh.tang.length ? '' : 'lock')).join('');
    let krebs = '', kb = '';
    for (let q = 0; q < 5; q++) {
      const a = sh.krebs[2 * q], b = sh.krebs[2 * q + 1];
      krebs += '<div class="pair">' + [a, b].map((v, j) => cell('krebs', 2 * q + j, undefined, v || '', v ? 'on' : 2 * q + j === sh.krebs.length ? '' : 'lock')).join('') + '</div>';
      kb += `<span>${b ? '= ' + 2 * Math.abs(a - b) : bo(RIFF.krebs.bonus[q])}</span>`;
    }
    const tinte = Array.from({ length: RIFF.tinte.len }, (_, i) => { const v = sh.tinte[i], dbl = v && i && sh.tinte[i - 1] === v; return cell('tinte', i, undefined, v ? v + (dbl ? '<small>×2</small>' : '') : '', v ? 'on' : i === sh.tinte.length ? '' : 'lock'); }).join('');
    const under = (b, len, fn) => '<div class="under">' + Array.from({ length: len }, (_, i) => `<span>${fn(i)}</span>`).join('') + '</div>';
    return `<section class="sheet" aria-label="Blatt von ${p.name}">
      <div class="stock"><span>${bo('r')} ${p.r} Nachwürfeln</span><span>${bo('x')} ${p.x} Extrawürfel</span><span>${bo('s')} ${p.s} = ${o.schatz}</span></div>
      <div class="area kor" style="--c:var(--koralle)">${head('koralle', '2 · 5 · 9')}${kor}</div>
      <div class="area" style="--c:var(--muschel)">${head('muschel', 'je 2×')}<div class="shells">${shells}</div></div>
      <div class="area wide" style="--c:var(--tang)">${head('tang', '▲ höher oder gleich, ▼ tiefer oder gleich')}<div class="row">${tang}</div>${under(0, 10, i => sh.tang[i] || !RIFF.tang.bonus[i] ? RIFF.tang.pts[i + 1] : bo(RIFF.tang.bonus[i]))}</div>
      <div class="area wide" style="--c:var(--krebs)">${head('krebs', 'Unterschied zählt doppelt')}<div class="row">${krebs}</div><div class="under">${kb}</div></div>
      <div class="area wide" style="--c:var(--tinte)">${head('tinte', 'Summe, gleiche Zahl wie davor ×2')}<div class="row">${tinte}</div>${under(0, RIFF.tinte.len, i => sh.tinte[i] ? '' : bo(RIFF.tinte.bonus[i]))}</div>
    </section>`;
  }
  function draw() {
    if (!g) return home();
    const arms = g.dice.map((d, k) => ({ d, k })).filter(e => e.d.at === 'arm').sort((a, b) => a.d.n - b.d.n);
    const pos = [[5, 26], [64, 44], [123, 26]];
    const tray = g.dice.map((d, k) => k).filter(k => g.dice[k].at === 'tray');
    const st = app.scrollTop;
    app.innerHTML = `<header class="top">${g.players.map((p, i) => `<button class="who ${i === view ? 'view' : ''} ${i === g.cur && g.phase !== 'over' ? 'turn' : ''}" data-view="${i}"><span>${p.name}</span><b>${score(p).total}</b></button>`).join('')}
      <div class="who"><span>Runde</span><b>${Math.min(g.round + 1, g.rounds)}/${g.rounds}</b></div><button class="menu" data-do="menu" aria-label="Menü">☰</button></header>
      <section class="sea"><div class="pool">${g.dice.map((d, k) => `<div class="slot">${d.at === 'pool' || d.at === 'away' ? dieBtn(k, d.at === 'away' && g.phase !== 'extra' ? 'no' : '') : ''}</div>`).join('')}</div>
      <div class="low"><div class="kr">${krakeSmall}${arms.map((e, i) => `<div class="arm" style="left:${pos[i][0]}px;top:${pos[i][1]}px">${dieBtn(e.k)}</div>`).join('')}</div>
      <div class="tray ${tray.length < 5 && g.phase !== 'pick' ? 'big' : ''}"><small>Tablett</small><div>${tray.map(k => dieBtn(k)).join('')}</div></div></div></section>
      <div class="say" aria-live="polite">${say()}</div><div class="acts">${acts()}</div>${sheet(g.players[view])}`;
    app.scrollTop = st; spin = false; fresh = null;
  }
  function home() {
    const best = load(BEST, {})['riff-' + opp];
    app.innerHTML = `<div class="home">${krakeBig}<h1>Würfelkrake</h1><p>Wie viele Computergegner?</p>
      <div class="opp">${[0, 1, 2, 3].map(n => `<button data-opp="${n}" aria-pressed="${n === opp}">${n}</button>`).join('')}</div>
      <p>${best ? 'Dein Bestwert: ' + best : 'Noch kein Bestwert'}</p>
      <button class="btn go" data-do="start" style="flex:none">Neue Partie</button><button class="btn" data-do="rules" style="flex:none">Regeln</button></div>`;
  }
  function open(html) { layer.innerHTML = `<div class="box" role="dialog" aria-modal="true">${html}</div>`; layer.hidden = false; }
  const close = () => { layer.hidden = true; layer.innerHTML = ''; };
  function rules() {
    open(`<h2>Regeln</h2>
      <p>Bist du dran, würfelst du bis zu dreimal und wählst jedes Mal einen Würfel. Alle kleineren wandern aufs Tablett, mit dem Rest würfelst du weiter.</p>
      <p>Danach nimmt jede andere Person einen Würfel vom Tablett. Mehrere dürfen denselben nehmen. Spielst du allein, wird nach deinem Zug neu gewürfelt, und du wählst aus den drei kleinsten.</p>
      <p>Mit 0 oder 1 Gegner geht es über 6 Runden, sonst über 5. Zu Beginn der Runden 1 bis 5 gibt es ein Geschenk.</p>
      <h3>Koralle</h3><p>Kreuze die gewürfelte Zahl an. Ein oberes Feld geht erst, wenn beide Felder darunter angekreuzt sind. Punkte je Feld: unten 2, Mitte 5, oben 9.</p>
      <h3>Muscheln</h3><p>Jede Zahl brauchst du zweimal, dann ist die Muschel zu. 1 bis 6 Muscheln bringen ${RIFF.muschel.pts.slice(1).join(', ')} Punkte.</p>
      <h3>Tang</h3><p>Trage von links nach rechts ein, abwechselnd höher oder gleich (▲) und tiefer oder gleich (▼). Es zählt die Zahl unter dem letzten vollen Feld: ${RIFF.tang.pts.slice(1).join(', ')}.</p>
      <h3>Krebs</h3><p>Zwei Zahlen bilden ein Paar. Der Unterschied zählt doppelt.</p>
      <h3>Tinte</h3><p>Alle Zahlen werden addiert. Steht dieselbe Zahl direkt davor, zählt sie doppelt.</p>
      <h3>Perle und Boni</h3><p>Die weiße Perle gilt für jeden Bereich.</p>
      <p>${bo('r')} Nachwürfeln: alle freien Würfel neu werfen.</p><p>${bo('x')} Extrawürfel: am Ende des Zuges zusätzlich irgendeinen Würfel nutzen, jeden nur einmal.</p>
      <p>${bo('s')} Schatz: 2 Punkte für jeden Bereich mit mindestens 12 Punkten.</p><p>${bo('tang')} Farbfeld: ein Feld dort frei füllen, mit einer Zahl deiner Wahl.</p>
      <button class="btn go" data-do="close">Alles klar</button>`);
  }
  function result() {
    const P = g.players.map(p => ({ p, o: score(p) })), top = Math.max(...P.map(x => x.o.total)), me = P[0].o.total;
    const tie = P.filter(x => x.o.total === top).length > 1;
    const title = g.solo ? `${me} Punkte` : me === top ? (tie ? 'Gleichstand an der Spitze' : 'Du gewinnst!') : `${P.find(x => x.o.total === top).p.name} gewinnt`;
    open(`<h2>${title}</h2>${g.record ? '<p>Neuer Bestwert!</p>' : ''}<table><tr><th></th>${P.map(x => `<th>${x.p.name}</th>`).join('')}</tr>
      ${[...COLORS, 'schatz', 'total'].map(c => `<tr><td>${NAME[c]}</td>${P.map(x => `<td>${x.o[c]}</td>`).join('')}</tr>`).join('')}</table>
      <button class="btn go" data-do="start">Noch eine Partie</button><button class="btn" data-do="close">Blätter ansehen</button><button class="btn" data-do="home">Startseite</button>`);
  }

  /* ---------- Ablauf ---------- */
  function act(a) {
    const who = g.cur, before = g.phase;
    if (a.s) fresh = { p: who, s: a.s };
    apply(g, a);
    sel = null; spin = a.t === 'roll' || a.t === 'reroll' || (g.solo && g.phase === 'passive' && before !== 'passive');
    if (g.phase === 'over' && !g.done) {
      g.done = true;
      const b = load(BEST, {}), k = 'riff-' + (g.players.length - 1), t = score(g.players[0]).total;
      if (!b[k] || t > b[k]) { g.record = !!b[k]; b[k] = t; save(BEST, b); }
    }
    save(KEY, g);
    if (human()) view = g.cur;
  }
  function next() {
    clearTimeout(timer); draw();
    if (!g) return;
    if (g.phase === 'over') { timer = setTimeout(result, 700); return; }
    if (human()) return;
    timer = setTimeout(() => {
      const a = decide(g), p = g.players[g.cur], d = a.t === 'die' ? g.dice[a.k] : null;
      note = a.t === 'roll' ? `${p.name} würfelt.` : a.t === 'reroll' ? `${p.name} würfelt nach.` : a.t === 'pass' ? `${p.name} ist fertig.` :
        a.t === 'bonus' ? `${p.name} nutzt einen Bonus: ${NAME[a.s.c]} ${a.s.v}.` : `${p.name} nimmt ${NAME[d.c]} ${d.v}${d.c === 'perle' ? ' für ' + NAME[a.s.c] : ''}${g.phase === 'extra' ? ' als Extrawürfel' : ''}.`;
      view = g.cur;
      act(a); if (human() && a.s) { view = fresh.p; draw(); timer = setTimeout(() => { view = g.cur; note = ''; next(); }, 900); return; }
      next();
    }, g.phase === 'roll' ? 600 : 950);
  }
  function choose(s) { act(g.pending.length ? { t: 'bonus', s } : { t: 'die', k: sel, s }); next(); }

  const DO = {
    start() { close(); clearTimeout(timer); g = newGame(opp); view = 0; sel = null; note = ''; save(KEY, g); next(); },
    home() { close(); clearTimeout(timer); if (g && g.phase === 'over') { g = null; save(KEY, null); } sel = null; if (g) next(); else home(); },
    quit() { g = null; save(KEY, null); DO.home(); },
    roll() { act({ t: 'roll' }); next(); }, reroll() { act({ t: 'reroll' }); next(); }, pass() { act({ t: 'pass' }); next(); },
    menu() { open('<h2>Pause</h2><button class="btn go" data-do="close">Weiterspielen</button><button class="btn" data-do="rules">Regeln</button><button class="btn" data-do="ask">Partie abbrechen</button>'); },
    ask() { open('<h2>Partie abbrechen?</h2><p>Der Spielstand dieser Partie geht verloren. Bestwerte bleiben erhalten.</p><button class="btn go" data-do="close">Weiterspielen</button><button class="btn" data-do="quit">Abbrechen</button>'); },
    rules, close, result
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (e.target === layer) return close();
    if (!b || b.disabled) return;
    const D = b.dataset;
    if (D.do) return DO[D.do]();
    if (D.opp) { opp = +D.opp; save(OPP, opp); return home(); }
    if (D.view) { view = +D.view; return draw(); }
    if (D.val) { const s = layer.opts[+D.val]; close(); return choose(s); }
    if (!human()) return;
    if (D.die) {
      const k = +D.die;
      if (g.pending.length || !legal(g).some(a => a.t === 'die' && a.k === k)) return;
      sel = sel === k ? null : k; view = g.cur; return draw();
    }
    if (D.c) {
      const opts = hits().filter(s => s.c === D.c && s.i === +D.i && (D.r === undefined || s.r === +D.r));
      if (opts.length === 1) return choose(opts[0]);
      if (opts.length) {
        layer.opts = opts;
        open(`<h2>Welche Zahl?</h2><div class="vals">${opts.map((s, i) => `<button class="die" data-val="${i}" aria-label="${s.v}">${face(s.c, s.v)}</button>`).join('')}</div><button class="btn" data-do="close">Zurück</button>`);
      }
    }
  });
  if (g && (g.v !== 1 || !g.players)) g = null;
  next();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
