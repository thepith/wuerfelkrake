/* Würfelameise – Oberfläche */
(function () {
  'use strict';
  const { RIFF, check, list, newGame, migrate, legal, apply, decide, dominates, analyse, effect, compare, score, areaOf, giftsFor, LEVELS, levelOf, play, entered, nextOf } = WK;
  const { regionsOf } = WKBlocks;
  const APP = 26; // gleiche Nummer wie VERSION in sw.js
  const STAND = '02.01.2027, 21:24'; // Zeitpunkt der letzten Änderung, deutsche Zeit
  const KEY = 'wuerfelameise-spiel', BEST = 'wuerfelameise-best', OPP = 'wuerfelameise-gegner', SHEETS = 'wuerfelameise-blaetter', USE = 'wuerfelameise-blatt', TIP = 'wuerfelameise-tipp', TON = 'wuerfelameise-ton', FOLLOW = 'wuerfelameise-folgen', LEVEL = 'wuerfelameise-staerke';
  const LNAME = { easy: 'Leicht', medium: 'Mittel', hard: 'Schwer', expert: 'Profi' };
  /* Daten aus der Zeit vor der Umbenennung einmalig übernehmen */
  try {
    for (const k of Object.keys(localStorage).filter(k => k.startsWith(WK.OLD_NAME + '-'))) {
      const n = k.replace(WK.OLD_NAME, 'wuerfelameise'), v = localStorage.getItem(k).split(WK.OLD_NAME).join('wuerfelameise').split('repo-brandung').join('repo-wiese');
      if (localStorage.getItem(n) === null) localStorage.setItem(n, v);
      localStorage.removeItem(k);
    }
  } catch (e) { /* ohne Speicher spielbar */ }
  const $ = s => document.querySelector(s), app = $('#app'), layer = $('#layer');
  const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v === null ? d : v; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; /* ohne Speicher spielbar */ } };

  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

  let g = migrate(load(KEY, null)), opp = load(OPP, 1), tip = load(TIP, false), ton = load(TON, false), follow = load(FOLLOW, false), hint = '', why = null, T = null, sel = null, view = 0, note = '', spin = false, fresh = null, timer = 0;
  let taken = { turn: '', L: [] }, aim = null; // wer hat welchen Würfel vom Tablett genommen; aim = Würfel, den ein Gegner gerade nimmt
  const own = () => { const o = load(SHEETS, {}); return Object.values(o).filter(b => !check(b).length); };
  /* Blätter aus dem Ordner blaetter/ des Repos; zuletzt geladener Stand bleibt offline verfügbar */
  const REPO = 'wuerfelameise-repo';
  const repo = () => Object.values(load(REPO, {})).filter(b => b && !check(b).length);
  const broken = []; // Dateien mit Fehlern, für die Übersicht
  async function syncRepo() {
    const get = async f => { const r = await fetch('blaetter/' + encodeURIComponent(f), { cache: 'no-cache' }); if (!r.ok) throw Error(r.status); return r.text(); };
    let names;
    try { names = JSON.parse(await get('index.json')); if (!Array.isArray(names)) return; } catch (e) { return; }
    const old = load(REPO, {}), out = {}, used = new Set(), bad = [], idOf = {};
    const start = await get('startblatt.txt').then(t => t.trim().toLowerCase().replace(/\.json$/, ''), () => null);
    const files = await Promise.all(names.filter(n => typeof n === 'string').sort().map(async n => { try { return [n, await get(n)]; } catch (e) { return [n, null]; } }));
    for (const [n, text] of files) {
      let id = 'repo-' + n.replace(/\.json$/i, '').toLowerCase().replace(/[^a-z0-9_-]+/g, '-').slice(0, 30);
      if (id === 'repo-waldboden') id = 'riff';
      for (let k = 2, base = id; used.has(id); k++) id = base + '-' + k;
      used.add(id); idOf[n.trim().toLowerCase().replace(/\.json$/, '')] = id;
      if (text === null) { if (old[id]) out[id] = old[id]; continue; }
      let b; try { b = JSON.parse(text.replace(/^\uFEFF/, '')); } catch (e) { bad.push([n, ['Kein gültiges JSON. ' + e.message]]); continue; }
      const E = check(b); if (E.length) { bad.push([n, E]); continue; }
      b.id = id; b.format = WK.FORMAT; out[id] = b;
    }
    broken.splice(0, broken.length, ...bad);
    save(REPO, out);
    if (start !== null) save(START, idOf[start] || 'riff');
  }
  // „Waldboden“ kommt aus blaetter/waldboden.json, eingebaut ist er nur als Rückfall
  const boards = () => [repo().find(b => b.id === 'riff') || RIFF, ...repo().filter(b => b.id !== 'riff'), ...(Campaign ? Campaign.boards() : []), ...own()];
  let Campaign = null; // weiter unten angelegt
  const keep = () => save(g && g.camp ? Campaign.GAME : KEY, g);
  /* Reihenfolge: eigene Auswahl, Startblatt aus blaetter/startblatt.txt, Riff */
  const START = 'wuerfelameise-start';
  const chosen = () => { const B = boards(), f = id => id && B.find(b => b.id === id); return f(load(USE, null)) || f(load(START, null)) || RIFF; };
  const store = b => { b.format = WK.FORMAT; const o = load(SHEETS, {}); o[b.id] = b; return save(SHEETS, o); };
  /* ---------- Zeichnungen ---------- */
  const PIPS = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  const lum = h => { const n = parseInt(h.slice(1), 16); return (0.3 * (n >> 16) + 0.59 * (n >> 8 & 255) + 0.11 * (n & 255)) / 255; };
  const inkOn = h => (lum(h) > 0.42 ? '#1f2a17' : '#ffffff');
  const face = (h, v) => `<svg viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="12" fill="${h}"/>` +
    (PIPS[v] ? PIPS[v].map(p => `<circle cx="${12 + p % 3 * 12}" cy="${12 + Math.floor(p / 3) * 12}" r="4.4" fill="${inkOn(h)}"/>`).join('') : v ? `<text x="24" y="32" text-anchor="middle" font-size="24" font-weight="700" fill="${inkOn(h)}">${v}</text>` : '') + '</svg>';
  const dieOf = (b, c) => b.dice.find(d => d.id === c), colorOf = (b, ar) => dieOf(b, ar.die).color;
  /* Ameise: auf der Startseite trägt jedes ihrer sechs Beine einen Würfel, im Spiel hält sie die gewählten */
  const BAND = ['#f4f8ea', '#dcb5ae', '#b5cbd2', '#d8caa4']; // Spielerfarben wie in style.css
  const ant = band => `<svg viewBox="0 0 158 74" aria-hidden="true"><g fill="none" stroke="#8a3b22" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
    <path d="M70 50 46 38 22 46"/><path d="M88 50 112 38 136 46"/><path d="M70 56 50 56 40 71"/><path d="M88 56 108 56 118 71"/><path d="M73 62 64 72"/><path d="M85 62 94 72"/></g>
    <g fill="none" stroke="#8a3b22" stroke-width="3" stroke-linecap="round"><path d="M70 12C66 4 60 3 55 4"/><path d="M88 12C92 4 98 3 103 4"/></g><circle cx="54" cy="4" r="3" fill="#8a3b22"/><circle cx="104" cy="4" r="3" fill="#8a3b22"/>
    <ellipse cx="79" cy="56" rx="13" ry="14" fill="#a94a2b"/><ellipse cx="79" cy="26" rx="23" ry="19" fill="#c65b35"/><path d="M100 15.5 110 9.5 107 18 113 23 101 20Z" fill="${band}" stroke="#1f2a17" stroke-width="1" stroke-linejoin="round"/><path d="M58.5 17Q79 9.5 99.5 17L101.3 21.5Q79 13.5 56.7 21.5Z" fill="${band}" stroke="#1f2a17" stroke-width="1" stroke-linejoin="round"/><circle cx="70" cy="26" r="6.5" fill="#fff"/><circle cx="88" cy="26" r="6.5" fill="#fff"/><circle cx="71.5" cy="27" r="3.2" fill="#1f2a17"/><circle cx="86.5" cy="27" r="3.2" fill="#1f2a17"/><path d="M73 37.5q6 4 12 0" fill="none" stroke="#1f2a17" stroke-width="2.4" stroke-linecap="round"/></svg>`;
  const antBig = `<svg viewBox="0 0 320 280" role="img" aria-label="Ameise, die auf jedem ihrer sechs Beine einen Würfel trägt">
    <g fill="none" stroke="#8a3b22" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"><path d="M142 134 96 104 54 92"/><path d="M178 134 224 104 266 92"/><path d="M140 148 90 152 44 168"/><path d="M180 148 230 152 276 168"/><path d="M144 162 102 194 72 244"/><path d="M176 162 218 194 248 244"/></g>
    <g fill="none" stroke="#8a3b22" stroke-width="6" stroke-linecap="round"><path d="M140 38C132 16 116 10 102 14"/><path d="M180 38C188 16 204 10 218 14"/></g><circle cx="100" cy="15" r="7" fill="#8a3b22"/><circle cx="220" cy="15" r="7" fill="#8a3b22"/>
    <ellipse cx="160" cy="216" rx="42" ry="54" fill="#a94a2b"/><path d="M122 200q38 16 76 0M120 226q40 16 80 0" fill="none" stroke="#8a3b22" stroke-width="5" stroke-linecap="round"/><ellipse cx="160" cy="144" rx="25" ry="27" fill="#b8502e"/>
    <ellipse cx="160" cy="78" rx="52" ry="44" fill="#c65b35"/><ellipse cx="132" cy="50" rx="11" ry="6" fill="#dc7d57" transform="rotate(-35 132 50)"/>
    <circle cx="140" cy="74" r="15" fill="#fff"/><circle cx="180" cy="74" r="15" fill="#fff"/><circle cx="143" cy="77" r="7.5" fill="#1f2a17"/><circle cx="177" cy="77" r="7.5" fill="#1f2a17"/><path d="M145 102q15 12 30 0" fill="none" stroke="#1f2a17" stroke-width="5" stroke-linecap="round"/>
    ${[['#f08a3c', 28, 66, 5], ['#9a6fdc', 248, 66, 3], ['#f4cf3a', 14, 146, 4], ['#4a90e2', 262, 146, 6], ['#52b45a', 46, 228, 2], ['#fbf7ee', 230, 228, 1]].map(([c, x, y, v]) => `<svg x="${x}" y="${y}" width="44" height="44" viewBox="0 0 48 48">${face(c, v)}</svg>`).join('')}</svg>`;
  /* Zeichen in den Kreisen: als Bild, damit sie unabhängig von der Schrift genau mittig sitzen */
  const pic = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const txt = t => { const n = String(t).length, f = n > 1 ? 14.5 : 18; return pic(`<text x="12" y="${12 + f * 0.36}" text-anchor="middle" font-size="${f}" font-weight="800" fill="currentColor">${t}</text>`); };
  const strk = d => pic(`<path d="${d}" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`);
  const PLUS = strk('M12 6.5V17.5M6.5 12H17.5'), PLUSW = pic('<path d="M12 6.5V17.5M6.5 12H17.5" stroke="#fff" stroke-width="6.5" stroke-linecap="round"/><path d="M12 6.5V17.5M6.5 12H17.5" stroke="#1f2a17" stroke-width="3.4" stroke-linecap="round"/>');
  const GLYPH = { reroll: pic('<path d="M17.2 9.2A6 6 0 1 0 18 12" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M18.9 4.9V10.6H13.2Z" fill="currentColor"/>'), extra: txt('+1'), treasure: pic('<path d="M12 5 18.5 12 12 19 5.5 12Z" fill="currentColor"/>'), return: strk('M9.5 6 5.8 9.7 9.5 13.4M6.2 9.7H14A3.9 3.9 0 0 1 14 17.5H10'), joker: txt('J'), shift: txt('±1'), weakest: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19 2.5 7.5 8 12 12 4 16 12 21.5 7.5 20 19Z" fill="#ffd45e" stroke="#8a5a00" stroke-width="1.6" stroke-linejoin="round"/><circle cx="12" cy="15.4" r="1.5" fill="#c0392b"/></svg>' };
  const BNAME = { reroll: 'Nachwürfeln', extra: 'Extrawürfel', treasure: 'Schatz', weakest: 'Königin', return: 'Rückholen', joker: 'Zahlenjoker', shift: 'Zahl ±1' };
  const bname = (b, x) => { if (BNAME[x]) return BNAME[x]; if (x.includes('|')) return 'Wähle ' + x.split('|').map(y => bname(b, y).replace('Freies Feld ', '')).join(' oder '); const [kind, id, v] = x.split(':'), what = kind === 'free' ? 'Freies Feld' : 'Zusatzfeld'; return (id === '*' ? what : what + ' ' + areaOf(b, id).name) + (v ? ` mit ${v}` : ''); };
  const bo = (b, B) => list(B).filter(Boolean).map(x => {
    if (GLYPH[x]) return `<span class="bo ${x === 'weakest' ? 'star' : ''}" title="${BNAME[x]}">${GLYPH[x]}</span>`;
    if (x.includes('|')) return `<span class="bo col" style="background:#ffffff;color:#1f2a17" title="${esc(bname(b, x))}">${txt('?')}</span>`;
    const [, id, v] = x.split(':'), c = id === '*' ? '#ffffff' : colorOf(b, areaOf(b, id));
    return `<span class="bo col" style="background:${id === '*' ? 'conic-gradient(#f4cf3a 0 20%,#52b45a 0 40%,#4a90e2 0 60%,#9a6fdc 0 80%,#f08a3c 0)' : c};color:${inkOn(c)}" title="${esc(bname(b, x))}">${v ? txt(v) : id === '*' ? PLUSW : PLUS}</span>`;
  }).join('');

  /* ---------- Ansicht ---------- */
  // T: laufende Tutor-Übung. Dann ist g nur eine Übungsstellung und wird nie gespeichert.
  const human = () => !(T && T.done) && g && g.phase !== 'over' && !g.players[g.cur].ai;
  function moves() { // Züge für den gewählten Würfel oder offenen Bonus
    if (!human() || view !== g.cur) return [];
    const L = legal(g).filter(a => a.s);
    return g.pending.length ? L : sel === null ? [] : L.filter(a => a.k === sel);
  }
  const hits = () => moves().map(a => a.s); // markierte Felder
  function dieBtn(k, cls) {
    const d = g.dice[k], can = human() && !g.pending.length && legal(g).some(a => (a.t === 'die' || a.t === 'return') && a.k === k);
    const act = human() && d.v && !can && !g.pending.length && (g.phase === 'extra' || g.phase === 'pick' ? g.phase === 'extra' || d.at === 'pool' : g.phase === 'passive' && d.at === 'tray');
    return `<button class="die ${cls || ''} ${can ? 'can' : ''} ${sel === k ? 'sel' : ''} ${act ? 'no' : ''} ${spin && d.at === 'pool' ? 'spin' : ''} ${aim === k ? 'aim' : ''}" data-die="${k}" aria-label="${esc(dieOf(g.board, d.c).name)} ${d.v || ''}" ${can ? '' : 'tabindex="-1"'}>${face(dieOf(g.board, d.c).color, d.v)}${g.inPassive && taken.turn === turnId() ? `<span class="tags">${taken.L.filter(t => t.k === k).map(t => `<i class="p${t.p}">${g.players[t.p].name[0]}</i>`).join('')}</span>` : ''}</button>`;
  }
  const turnId = () => g.round + '-' + g.active;
  const prevTurn = () => (g.active === (g.first || 0) ? g.round - 1 : g.round) + '-' + (g.active + g.players.length - 1) % g.players.length;
  const opening = () => g.players.length > 1 && !g.round && !g.picks && g.phase === 'roll' && g.active === (g.first || 0);
  const recap = () => taken.L.length && taken.turn === prevTurn() ? '<br>' + taken.L.map(t => `<span class="rec"><i class="p${t.p}">${g.players[t.p].name}</i>${face(t.h, t.v)}</span>`).join('') : '';
  function say() {
    if (T) return `<span>${T.done ? T.done.text : sel !== null ? 'Tippe auf ein leuchtendes Feld.' : `<b>${T.L.name}:</b> ${T.L.task}`}</span>`;
    if (g.phase === 'over') return 'Partie beendet';
    const p = g.players[g.cur];
    if (p.ai) return opening() ? `Ausgelost: ${p.name} beginnt.` : note || `${p.name} überlegt …`;
    if (g.pending.length) return `<span>${WK.optional(g.pending[0]) ? 'Zusatz' : 'Bonus'}: ${bonusIcon(g.board, g.pending[0])}<br>Tippe auf ein leuchtendes Feld.</span>`;
    if (sel !== null) return 'Tippe auf ein leuchtendes Feld.';
    const L = legal(g), none = !L.some(a => a.t === 'die');
    if (g.phase === 'roll' && L.some(a => a.t === 'return')) return `<span>Tippe auf einen Würfel vom Tablett, um ihn zurückzuholen ${bo(g.board, 'return')} ${p.b}</span>`;
    if (g.phase === 'roll') return g.picks ? `Noch ${3 - g.picks} ${g.picks === 2 ? 'Wurf' : 'Würfe'}.` : opening() ? 'Ausgelost: Du beginnst.' : 'Du bist dran.' + recap();
    if (g.phase === 'pick') return none ? 'Kein Würfel passt.' : 'Wähle einen Würfel. Kleinere wandern aufs Tablett.';
    if (g.phase === 'passive') return none ? 'Vom Tablett passt nichts.' : L.some(a => a.t === 'die' && g.dice[a.k].at !== 'tray') ? 'Vom Tablett passt nichts. Nimm einen anderen Würfel.' : 'Nimm einen Würfel vom Tablett.';
    return 'Extrawürfel einsetzen? Wähle irgendeinen Würfel.';
  }
  function acts() {
    if (T && T.done) return `<button class="btn" data-t="list">Übersicht</button><button class="btn go" data-t="go" data-id="${T.L.id}">Nächste Übung</button>`;
    if (g.phase === 'over') return '<button class="btn go" data-do="result">Ergebnis</button>';
    if (!human()) return '<button class="btn" disabled>Gegner spielt</button>';
    const L = legal(g), p = g.players[g.cur];
    if (g.pending.length) return L.some(a => a.t === 'skip') ? '<button class="btn" data-do="skip">Auslassen</button>' : '';
    if (g.phase === 'roll') return L.some(a => a.t === 'roll') ? '<button class="btn go" data-do="roll">Würfeln</button>' : '<button class="btn go" data-do="pass">Weiter</button>';
    let h = '';
    if (g.phase === 'pick' && !(g.camp && !p.r && !JSON.stringify(g.board).includes('"reroll"'))) h += `<button class="btn" data-do="reroll" ${p.r ? '' : 'disabled'}>↻ Nachwürfeln (${p.r})</button>`;
    if (L.some(a => a.t === 'pass')) h += `<button class="btn go" data-do="pass">${g.phase === 'extra' ? 'Fertig' : 'Weiter'}</button>`;
    return h;
  }
  const sameNeed = ar => { const L = (ar.rows || []).concat(ar.columns || [], ar.diagonals || []).filter(Boolean); return L.length && L.every(l => l.need === L[0].need) ? L[0].need : 0; }; // alle Linien mit derselben Mindestzahl
  const effText = ar => Object.entries(ar.effects).map(([n, e]) => `${n}: ${[e.points ? (e.points > 0 ? '+' : '') + e.points + '★\uFE0E' : '', e.bonus ? 'Bonus' : '', e.repeat ? '2×' : ''].filter(Boolean).join(' ') || '–'}`).join(', ');
  const ends = ar => (ar.strict && !ar.resetAfter && ar.rule === 'up' ? `, nach ${ar.sum ? 12 : 6} Schluss` : ''); // höher als der höchste Wurf geht nicht
  const RULE = { up: '▲ höher', down: '▼ tiefer' };
  function info(b, ar) { // Kurzregel in der Kopfzeile
    const s = ar.sum ? ar.sum.map(d => esc(dieOf(b, d).name)).join(' + ') : '', eq = ar.strict ? '' : ' oder gleich';
    let t = '';
    const need = ar.type === 'grid' && sameNeed(ar); const nm = d => esc(dieOf(b, d).name);
    if (ar.type === 'bridge') t = `ab ${ar.start}: links −1, rechts +1`;
    else if (ar.type === 'skip') t = 'nur nach rechts';
    else if (ar.type === 'lanes') t = 'Zeile frei wählbar';
    else if (ar.type === 'regions') t = 'Würfel ≥ Größe';
    else if (ar.type === 'split') t = 'oben + unten';
    else if (ar.cross) t = `↓ ${nm(ar.cross[0])}, → ${nm(ar.cross[1])}${sameNeed(ar) ? `, ab ${sameNeed(ar)}` : ''}`;
    else if (ar.type === 'grid' && (ar.double || ar.rowByPick || ar.sweep || ar.same)) t = [ar.double && 'erst ○, dann ×', ar.rowByPick && 'Reihe = Wurf', ar.sweep && 'Kleinere mitnehmen', ar.same && 'gleiche Zahlen mitnehmen'].filter(Boolean).join(', ');
    else if (ar.type === 'pyramid') t = ar.points.map(p => vp(p)).join('');
    else if (ar.type === 'collect') t = `je ${ar.need}×`;
    else if (ar.type === 'pairs') t = (ar.signed ? 'erste minus zweite' : 'Unterschied') + (ar.factors ? '' : ar.factor > 1 ? ` ×${ar.factor}` : '');
    else if (ar.type === 'row' && ar.choice) t = '½ mit Bonus oder ×';
    else if (ar.type === 'row' && ar.effects) t = effText(ar);
    else if (ar.type === 'row') t = ar.rule === 'wave' ? `▲ höher${eq}, ▼ tiefer${eq}` : RULE[ar.rule] ? RULE[ar.rule] + eq + ends(ar) + (ar.resetAfter ? `, nach ${ar.resetAfter} neu` : '') : ar.score === 'sum' ? (ar.doubleSame ? 'Summe, gleiche Zahl wie davor ×2' : 'Summe') : '';
    else if (ar.countPoints) t = 'nach Anzahl';
    else if (need) t = `Linien ab ${need}`;
    else if (ar.type === 'grid' && (ar.rows || []).concat(ar.columns || [], ar.diagonals || []).some(Boolean)) t = 'volle Linien';
    return [s, t].filter(Boolean).join(', ');
  }
  /* Siegpunkte stehen überall in einem Stern; now = gerade erreicht, past = schon überholt */
  const VP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.0 1.0L15.9 7.2L23.0 9.0L18.4 14.7L18.8 22.0L12.0 19.3L5.2 22.0L5.6 14.7L1.0 9.0L8.1 7.2Z" stroke-linejoin="round"/></svg>';
  const vp = (v, cls) => `<span class="vp ${cls || ''} ${String(v).length > 2 ? 'long' : ''}">${VP}<b>${v}</b></span>`;
  /* Punkteleiste: n erreichte Schritte, der aktuelle Stand ist hervorgehoben */
  const scale = (P, n) => `<div class="scale ${P.length > 8 ? 'many' : ''}">${P.map((v, i) => `<span>${vp(v, i === n - 1 ? 'now' : i < n ? 'past' : '')}</span>`).join('')}</div>`;
  /* Punkte je Reihe: so viele Kreuze in einer Reihe, so viele Punkte; erreichte Stufen sind dunkel */
  const CROSS = '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M1.800 1.800l6.400 6.400M8.200 1.800l-6.400 6.400" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/></svg>';
  const perRow = (P, have) => `<div class="rp" aria-label="Punkte je Reihe">${P.map((v, i) => `<span class="${have.includes(i + 1) ? 'on' : ''}" aria-label="${i + 1} Kreuze: ${v}"><i>${P.length < 5 ? CROSS.repeat(i + 1) : `<u>${i + 1}</u>` + CROSS}</i>${vp(v, have.includes(i + 1) ? 'now' : '')}</span>`).join('')}</div>`;
  /* Zeichnet ein Blatt; im Editor als Vorschau ohne markierte Felder */
  function sheet(p, b, H, marks) { // marks: [[Feld, Klasse, Text]] für den Zugtipp
    const o = score(b, p);
    const cell = (c, i, r, inner, cls, st) => {
      const h = H.some(s => s.c === c && s.i === i && (r === undefined || s.r === r));
      const nu = fresh && fresh.p === view && fresh.s.c === c && fresh.s.i === i && (r === undefined || fresh.s.r === r);
      const K = (marks || []).filter(([s]) => s.c === c && s.i === i && (r === undefined || s.r === r));
      if (K.length) inner += `<span class="mk ${K.length > 1 ? 'both' : K[0][1]}">${K.map(m => m[2]).join('+')}</span>`;
      return `<button class="cell ${cls || ''} ${K.map(m => 'm-' + m[1]).join(' ')} ${h ? 'hit' : ''} ${nu ? 'new' : ''}" data-c="${c}" data-i="${i}" ${r === undefined ? '' : `data-r="${r}"`} ${st ? `style="${st}"` : ''} ${h ? '' : 'tabindex="-1"'}>${inner}</button>`;
    };
    const WKScore = (ar, st) => score({ areas: [ar] }, { sheet: { [ar.id]: st } }).total;
    const draws = {
      pyramid(ar, st) {
        let h = '';
        const w = ar.rows[0].length;
        for (let r = ar.rows.length - 1; r >= 0; r--) h += '<div class="row">' + ar.rows[r].map((n, i) => {
          const on = st[r][i], open = !r || (st[r - 1][i] && st[r - 1][i + 1]);
          return cell(ar.id, i, r, n + (on ? '' : bo(b, ar.bonus && ar.bonus[r][i])), on ? 'on x' : open ? '' : 'lock', `flex:0 0 calc((100% - ${3 * (w - 1)}px)/${w})`);
        }).join('') + '</div>';
        return h;
      },
      collect(ar, st) {
        return scale(ar.points, st.filter(x => x >= ar.need).length) + `<div class="shells" style="grid-template-columns:repeat(${ar.half ? Math.min(3, ar.numbers.length) : Math.min(6, ar.numbers.length)},1fr)">` + ar.numbers.map((v, i) => {
          const q = Math.min(1, st[i] / ar.need) * 100;
          return cell(ar.id, i, undefined, `<span>${v}</span>` + (q >= 100 ? '<span>✓</span>' : bo(b, ar.bonus && ar.bonus[i])), 'shell' + (q >= 100 ? ' on' : ''), q > 0 && q < 100 ? `background-image:repeating-linear-gradient(45deg,#1f2a178c 0 2px,transparent 2px 6px);background-size:${q}% 100%;background-repeat:no-repeat` : '');
        }).join('') + '</div>' + (ar.half ? '' : '');
      },
      pairs(ar, st) {
        let h = '', k = '';
        for (let q = 0; q < ar.length; q++) {
          const x = st[2 * q], y = st[2 * q + 1];
          const cb = ar.cellBonus || [], fc = ar.factors || [];
          h += '<div class="pair">' + [x, y].map((v, j) => cell(ar.id, 2 * q + j, undefined, v || ((fc[2 * q + j] > 1 ? `<small>×${fc[2 * q + j]}</small>` : '') + bo(b, cb[2 * q + j])), v ? 'on' : 2 * q + j === st.length ? '' : 'lock')).join('') + '</div>';
          k += `<span>${y ? vp(WKScore(ar, [x, y]), 'now') : bo(b, ar.bonus && ar.bonus[q])}</span>`;
        }
        return `<div class="row">${h}</div><div class="under">${k}</div>`;
      },
      row(ar, st) {
        const I = Array.from({ length: ar.length }, (_, i) => i);
        return (ar.score === 'count' ? scale(ar.points, st.length) : '') + '<div class="row">' + I.map(i => {
          const v = st[i], f = ar.factor ? ar.factor[i] : 1, m = (ar.choice ? 1 : f) * (v && i && ar.doubleSame && st[i - 1] === v ? 2 : 1);
          // Pfeil: nächste Zahl höher oder tiefer; nach der Neustart-Zahl entfällt er
          const dir = !i || (ar.resetAfter && st[i - 1] === ar.resetAfter) ? '' : ar.rule === 'up' || (ar.rule === 'wave' && i % 2) ? '▲' : ar.rule === 'down' || ar.rule === 'wave' ? '▼' : '';
          const empty = [dir, ar.min && ar.min[i] > 1 ? '≥' + ar.min[i] : '', ar.choice ? (f ? `½|×${f}` : '½') : f > 1 ? '×' + f : ''].filter(Boolean).join(' ');
          return cell(ar.id, i, undefined, v ? (ar.score === 'count' && !ar.effects && !(ar.rule && ar.rule !== 'none') ? '✓' : v) + (m > 1 ? `<small>×${m}</small>` : '') : empty, v ? 'on' : i === st.length ? '' : 'lock');
        }).join('') + '</div><div class="under">' + I.map(i => { return `<span>${st[i] || !bo(b, ar.bonus && ar.bonus[i]) ? '' : (ar.bonusMin && ar.bonusMin[i] > 1 ? `≥${ar.bonusMin[i]} ` : '') + bo(b, ar.bonus[i])}</span>`; }).join('') + '</div>';
      },
      grid(ar, st) {
        const w = ar.cells[0].length, R = ar.rows || [], C = ar.columns || [], D = ar.diagonals || [], full = ar.double ? 2 : 1, side = R.some(Boolean) || ar.rowPoints || ar.rowDice, X = ar.cross;
        const gain = (l, cells, dir) => { // Fortschritt als Punkte, Wert erst dunkel, wenn die Linie voll ist
          if (!l || !(l.points || bo(b, l.bonus))) return '';
          const C = cells.filter(([y, x]) => ar.cells[y] && ar.cells[y][x] !== null && ar.cells[y][x] !== undefined && (!ar.lineCells || ar.lineCells[y][x])), have = C.filter(([y, x]) => st[y][x]).length, n = Math.min(l.need || 99, C.length), done = have >= n;
          return `<span class="ln2 ${dir || ''} ${done ? 'on' : ''}" aria-label="${done ? 'volle Linie' : `noch ${n - have} bis zur vollen Linie`}"><i>${Array.from({ length: n }, (_, k) => `<s class="${k < have ? 'on' : ''}" ${dir === 'dia' || dir === 'dia2' ? `style="top:${((k - (n - 1) / 2) * (dir === 'dia' ? 3.5 : -3.5)).toFixed(1)}px"` : ''}></s>`).join('')}</i><span>${l.points ? vp(l.points, done ? 'now' : '') : ''}${done ? '' : bo(b, l.bonus)}${done && !l.points ? '<em>✓</em>' : ''}</span></span>`;
        };
        const g1 = `grid-template-columns:${X ? '12px ' : ''}repeat(${w},minmax(0,1fr))${side ? ' minmax(22px,auto)' : ''}`;
        const one = (n, x, y) => {
          const v = st[y][x], q = ar.cellPoints && ar.cellPoints[y][x], cls = [v >= full ? 'on x' : v ? 'ring' : '', ar.passiveCells && ar.passiveCells[y][x] ? 'psv' : '', ar.lineCells && ar.lineCells[y][x] ? 'ln' : ''].join(' ');
          return n === null ? '<span></span>' : cell(ar.id, x, y, n === 'x' || X ? '' : n + (q ? vp(q, v ? 'now' : '') : '') + (v ? '' : bo(b, ar.cellBonus && ar.cellBonus[y][x])), cls);
        };
        let h = `<div class="grid" style="${g1}">` + (X ? '<span></span>' + ar.cells[0].map((_, x) => `<span class="ax">${x + 1}</span>`).join('') + (side ? '<span></span>' : '') : '') + ar.cells.map((r, y) => {
          const m = st[y].filter(v => v >= full).length, tw = ar.between && ar.between[y] && ar.between[y].some(Boolean);
          return (X ? `<span class="ax">${y + 1}</span>` : '') + r.map((n, x) => one(n, x, y)).join('') + (side ? `<span class="gain">${ar.rowDice ? `<i class="dot" style="background:${dieOf(b, ar.rowDice[y]).color}"></i>` : ''}${gain(R[y], r.map((_, x) => [y, x]))}${ar.rowPoints ? `<span class="rpv">${vp(m ? ar.rowPoints[m - 1] : 0, m ? 'now' : '')}</span>` : ''}</span>` : '') +
            (tw ? ar.between[y].map((B, x) => `<span class="tw">${st[y][x] && st[y + 1][x] ? '' : bo(b, B)}</span>`).join('') + (side ? '<span></span>' : '') : '');
        }).join('');
        if (C.some(Boolean)) h += (X ? '<span></span>' : '') + ar.cells[0].map((_, x) => `<span class="gain">${gain(C[x], ar.cells.map((_, y) => [y, x]), 'col')}</span>`).join('') + (side ? '<span></span>' : '');
        h += '</div>';
        const ex = [D[0] && '↘\uFE0E ' + gain(D[0], ar.cells.map((_, k) => [k, k]), 'dia'), D[1] && '↗\uFE0E ' + gain(D[1], ar.cells.map((_, k) => [w - 1 - k, k]), 'dia2')].filter(Boolean);
        return (ar.countPoints ? scale(ar.countPoints, st.flat().filter(v => v >= full).length - ar.cells.flat().filter(c => c === 'x').length) : '') + (ar.rowPoints ? perRow(ar.rowPoints, st.map(r => r.filter(v => v >= full).length)) : '') + h + (ex.length ? `<div class="gain wide">${ex.join(' &nbsp; ')}</div>` : '');
      },
      bridge(ar, st) {
        const S = ar.sides, idx = [...S[0].points.map((_, i) => [0, i]).reverse(), null, ...S[1].points.map((_, i) => [1, i])];
        const line = (f, mid, cls) => `<div class="${cls}">${idx.map(q => (q ? f(...q) : mid)).join('')}</div>`, X = ar.extra || [];
        return line((r, i) => `<span>${vp(S[r].points[i], i === st[r].length - 1 ? 'now' : i < st[r].length ? 'past' : '')}</span>`, '<span></span>', 'scale') +
          line((r, i) => { const v = st[r][i]; return cell(ar.id, i, r, v || (i === st[r].length ? (r ? '+1' : '−1') : ''), v ? 'on' : i === st[r].length ? '' : 'lock'); }, `<b class="mid">${ar.start}</b>`, 'row') +
          line((r, i) => `<span>${st[r][i] ? '' : bo(b, (S[r].bonus || [])[i])}</span>`, '<span></span>', 'under') + (X.length ? `<div class="gain wide">${X.map(e => `je Zahl ${e.from}–${e.to}: ${vp((e.points > 0 ? '+' : '') + e.points)}`).join(' &nbsp; ')}</div>` : '');
      },
      skip(ar, st) {
        const last = st.lastIndexOf(1), I = ar.numbers.map((n, i) => i);
        return scale(ar.points, st.filter(Boolean).length) + '<div class="row">' + I.map(i => cell(ar.id, i, undefined, ar.numbers[i], st[i] ? 'on x' : i < last ? 'lock' : '')).join('') + '</div>' +
          `<div class="under betw">${I.map(i => `<span>${st[i] || i < last ? '' : bo(b, (ar.bonus || [])[i])}<i>${i + 1 < I.length && !(st[i] && st[i + 1]) && !(i < last && !st[i]) ? bo(b, (ar.between || [])[i]) : ''}</i></span>`).join('')}</div>`;
      },
      lanes(ar, st) {
        const P = ar.columnPoints, sg = R => (R.sign ? (R.sign > 0 ? '+' : '−') : '') + (R.rule && R.rule !== 'none' ? { up: '▲', down: '▼', wave: '▲▼' }[R.rule] : '') || '○';
        return ar.lanes.map((R, r) => `<div class="row lane"><b class="ax">${sg(R)}</b>${Array.from({ length: ar.length }, (_, i) => { const v = st[r][i]; return cell(ar.id, i, r, v || bo(b, (R.bonus || [])[i]), v ? 'on' : i === st[r].length ? '' : 'lock'); }).join('')}</div>`).join('') +
          (P ? `<div class="scale lane"><b class="ax"></b>${P.map((p, i) => `<span>${vp(p, st.every(L => L.length > i) ? 'now' : '')}</span>`).join('')}</div>` : '');
      },
      regions(ar, st) {
        const G = regionsOf(ar), M = ar.map, at = (y, x) => (M[y] && M[y][x]) || '.', names = [...new Set(Object.values(ar.groups || {}))];
        const look = ['none', 'repeating-linear-gradient(45deg,#1f2a1726 0 2px,transparent 2px 6px)', 'radial-gradient(#1f2a1738 1.3px,transparent 1.5px) 0 0/6px 6px', 'repeating-linear-gradient(90deg,#1f2a1726 0 2px,transparent 2px 6px)', 'repeating-linear-gradient(-45deg,#1f2a1726 0 1px,transparent 1px 4px)'];
        let h = `<div class="map" style="grid-template-columns:repeat(${M[0].length},minmax(0,1fr))">` + M.map((row, y) => [...row].map((c, x) => {
          if (c === '.' || c === ' ') return '<span></span>';
          const [r, i] = G[c][0], on = st[y][x], first = r === y && i === x, e = (a, q) => (a === c ? '0' : q), B = (ar.cellBonus || [])[y], n = names.indexOf((ar.groups || {})[c]) + 1;
          const edge = `border-width:${e(at(y - 1, x), '2px')} ${e(at(y, x + 1), '2px')} ${e(at(y + 1, x), '2px')} ${e(at(y, x - 1), '2px')}`;
          return cell(ar.id, i, r, (first ? (ar.start.includes(c) && !on ? '▸' : '') + G[c].length : '') + (on ? '' : bo(b, B && B[x])), on ? 'on' : '', edge + (on || !n ? '' : `;background-image:${look[n % 5].replace(/\) 0 0\/6px 6px/, ')')};${n % 5 === 2 ? 'background-size:6px 6px' : ''}`));
        }).join('')).join('') + '</div>';
        if (ar.columnPoints) h += `<div class="scale">${ar.columnPoints.map((p, x) => `<span>${vp(p, M.every((r, y) => at(y, x) === '.' || st[y][x]) ? 'now' : '')}</span>`).join('')}</div>`;
        if (ar.groupBonus) h += `<div class="gain wide">${Object.entries(ar.groupBonus).map(([n, B]) => { const k = names.indexOf(n) + 1, done = Object.keys(G).every(c => ar.groups[c] !== n || st[G[c][0][0]][G[c][0][1]]); return `<span class="grp${done ? ' done' : ''}"><i style="background-image:${look[k % 5].replace(/\) 0 0\/6px 6px/, ')')}${k % 5 === 2 ? ';background-size:6px 6px' : ''}"></i>${esc(n)} ${done ? '✓' : bo(b, B)}</span>`; }).join(' ')}</div>`;
        return h;
      },
      split(ar, st) {
        const I = Array.from({ length: ar.length }, (_, i) => i), f = i => (ar.factor ? ar.factor[i] : 1);
        return '<div class="row">' + I.map(i => `<div class="two2">${[0, 1].map(r => cell(ar.id, i, r, st[r][i] || (r ? bo(b, (ar.bonus || [])[i]) : ''), st[r][i] ? 'on' : i === st[r].length ? '' : 'lock')).join('')}</div>`).join('') + '</div>' +
          `<div class="under">${I.map(i => `<span>${st[0][i] && st[1][i] ? vp((st[0][i] + st[1][i]) * f(i), 'now') : f(i) > 1 ? '×' + f(i) : ''}</span>`).join('')}</div>`;
      }
    };
    const T = b.treasure && JSON.stringify(b).includes('"treasure"', JSON.stringify(b).indexOf('"areas"')), K = JSON.stringify(b).includes('"weakest"');
    // zwei benachbarte breite Raster dürfen bei Platzmangel nebeneinander stehen
    const duo = new Set(), slim = ar => !ar.half && (ar.type === 'grid' ? ar.cells[0].length <= 5 : ar.type === 'regions' ? ar.map[0].length <= 8 : ar.type === 'lanes' ? ar.length <= 6 : ar.type === 'split' ? ar.length <= 6 : ar.type === 'collect' ? ar.numbers.length <= 6 : ar.type === 'pyramid' && ar.rows[0].length <= 6);
    for (let n = 0; n + 1 < b.areas.length; n++) if (slim(b.areas[n]) && slim(b.areas[n + 1])) { duo.add(n); duo.add(n + 1); n++; }
    const J = JSON.stringify(b), tr = (k, n) => { const t = (b.tracks || {})[k], u = ((p.t || {})[k]) || 0, size = t && (t.values ? t.values.length : t.size); return `${n}${t ? ` <small>${u}/${size}${t.bonus && u < size ? ' ' + bo(b, t.bonus) : ''}</small>` : ''}`; };
    const hide = (k, n) => b.id.startsWith('kamp-') && !n && !J.includes(`"${k}"`); // Kampagne zeigt nur, was es im Kapitel gibt
    const more = ['return', 'joker', 'shift'].filter(k => J.includes(`"${k}"`)), tight = more.length || b.tracks || (T && K);
    const val = { return: p.b || 0, joker: (p.j || []).map(n => n || '?').join(' ') || 0, shift: p.h || 0 };
    return `<section class="sheet" aria-label="Blatt von ${esc(p.name || '')}">
      <div class="stock ${b.id.startsWith('kamp-') ? 'lean' : ''}">${p.ai ? `<b class="owner">${esc(p.name)}</b>` : ''}${hide('reroll', p.r) ? '' : `<span>${bo(b, 'reroll')} ${tr('reroll', p.r)}${tight ? '' : ' Nachwürfeln'}</span>`}${hide('extra', p.x) ? '' : `<span>${bo(b, 'extra')} ${tr('extra', p.x)}${tight ? '' : ' Extrawürfel'}</span>`}${more.map(k => `<span>${bo(b, k)} ${tr(k, val[k])}</span>`).join('')}${T ? `<span>${bo(b, 'treasure')} ${p.s} = ${vp(o.treasure)}</span>` : ''}${K ? `<span>${bo(b, 'weakest')} ${p.w} = ${vp(o.weakest)}</span>` : ''}</div>
      ${b.areas.map((ar, n) => { const c = colorOf(b, ar); return `<div class="area ${ar.half ? '' : 'wide'} ${duo.has(n) ? 'duo' : ''} t-${ar.type}" style="--c:${c}"><h2>${esc(ar.name)} <i>${info(b, ar)}</i> ${vp(o.areas[ar.id], 'sum')}</h2>${draws[ar.type](ar, p.sheet[ar.id])}</div>`; }).join('')}
    </section>`;
  }
  /* Passt die Ansicht an die Bildschirmhöhe an. Die gefundene Stufe gilt weiter, damit nichts springt. */
  // Klassen, Raster nebeneinander, Mindesthöhe der Felder
  const STEPS = [['', 0, 34], ['c1', 0, 27], ['', 1, 34], ['c1', 1, 27], ['c1 c2', 1, 25], ['c1 c2 c3', 1, 22]], fits = {};
  let fitKey = 'start';
  /* Große Fenster: zwei Spalten und alles im Maßstab des Fensters, damit Schrift und Symbole scharf und groß sind */
  function room() {
    const w = innerWidth, h = innerHeight, wide = w >= 860 && w > h * 1.15, z = wide ? Math.min(w / 1000, h / 640, 3) : Math.min(w / 500, h / 860, 2.5);
    document.body.classList.toggle('wide', wide); document.documentElement.style.setProperty('--z', Math.max(1, Math.round(z * 100) / 100));
  }
  room();
  function fit(key) {
    fitKey = key || fitKey;
    const k = [fitKey, innerWidth, innerHeight, tip || !!T].join('|'), sh = app.querySelector('.sheet'), known = fits[k], F = known || (fits[k] = { n: 0, h: 34, z: 1 });
    const set = () => {
      app.className = STEPS[F.n][0];
      if (sh) { sh.classList.add('fit'); sh.classList.toggle('pairs', !!STEPS[F.n][1]); sh.style.setProperty('--h', F.h + 'px'); sh.style.zoom = F.z === 1 ? '' : F.z; }
    };
    const over = () => app.scrollHeight > app.clientHeight;
    set();
    while (over()) {
      if (F.h > STEPS[F.n][2]) F.h--;
      else if (F.n < STEPS.length - 1) F.h = STEPS[++F.n][2];
      else if (sh && F.z > 0.66) F.z = Math.round((F.z - 0.03) * 100) / 100;
      else break;
      set();
    }
    if (!known && sh && F.z === 1) { // übrigen Platz für größere Felder nutzen
      while (F.h < (document.body.classList.contains('wide') ? 58 : 40)) { F.h++; set(); if (over()) { F.h--; set(); break; } }
    }
  }
  const refit = () => { room(); if (!app.querySelector('.ed')) { for (const k in fits) delete fits[k]; if (app.querySelector('.sheet,.opp')) fit(); } };
  let resized = 0;
  addEventListener('resize', () => { clearTimeout(resized); resized = setTimeout(refit, 120); });
  addEventListener('load', refit); // Ränder des Geräts stehen erst jetzt sicher fest
  /* Spieler in Zugreihenfolge: done = Zug dieser Runde vorbei, now = am Zug; nach dem letzten endet die Runde */
  function seats() {
    const n = g.players.length, f = g.first || 0, pos = i => (i - f + n) % n, over = g.phase === 'over';
    return g.players.map((_, k) => (f + k) % n).map(i => ({ p: g.players[i], i, st: n === 1 ? '' : over || (g.phase !== 'gift' && pos(i) < pos(g.active)) ? 'done' : g.phase !== 'gift' && i === g.active ? 'now' : '' }));
  }
  function rounds() {
    const b = g.board, n = g.players.length;
    open(`<h2>Rundenboni</h2><p>Zu Beginn jeder Runde bekommen alle den gleichen Bonus.</p><table class="rb">${Array.from({ length: g.rounds }, (_, r) => { const G = giftsFor(b, n, r); return `<tr class="${r === g.round && g.phase !== 'over' ? 'cur' : ''}"><td>Runde ${r + 1}</td><td>${G.length ? G.map(x => bo(b, x) + ' ' + esc(bname(b, x))).join('<br>') : 'kein Bonus'}</td></tr>`; }).join('')}</table>
      ${n > 1 ? `<p class="fine">Oben stehen die Spieler in Zugreihenfolge. ▶ ist am Zug, ✓ war in dieser Runde schon dran. Nach ${esc(seats()[n - 1].p.name === 'Du' ? 'dir' : seats()[n - 1].p.name)} endet die Runde.</p>` : ''}<button class="btn go" data-do="close">Alles klar</button>`);
  }
  function draw() {
    if (!g) return home();
    document.body.dataset.p = view; // Farbe der Person, deren Blatt zu sehen ist
    const arms = g.dice.map((d, k) => ({ d, k })).filter(e => e.d.at === 'arm').sort((a, b) => a.d.n - b.d.n);
    const pos = [[5, 26], [64, 44], [123, 26]];
    const tray = g.dice.map((d, k) => k).filter(k => g.dice[k].at === 'tray');
    const st = app.scrollTop;
    app.innerHTML = `<header class="top">${seats().map(({ p, i, st }) => `<button class="who p${i} ${i === view ? 'view' : ''} ${st} ${i === g.cur && g.phase !== 'over' ? 'turn' : ''}" data-view="${i}" aria-label="${esc(p.name)}, ${score(g.board, p).total} Punkte${{ done: ', Zug in dieser Runde fertig', now: ', am Zug' }[st] || ''}"><span>${{ done: '✓ ', now: '▶ ' }[st] || ''}${esc(p.name)}</span><b>${score(g.board, p).total}</b></button>`).join('')}${g.camp ? Campaign.goal(g) : ''}<button class="menu" data-do="menu" aria-label="Menü">☰</button></header>
      <button class="rounds" data-do="rounds" aria-label="Runde ${Math.min(g.round + 1, g.rounds)} von ${g.rounds}, Rundenboni erklären">${Array.from({ length: g.rounds }, (_, r) => `<span class="${g.phase === 'over' || r < g.round ? 'past' : r === g.round ? 'cur' : ''}"><em>${r === g.round && g.phase !== 'over' ? 'Runde ' : ''}${r + 1}</em>${bo(g.board, giftsFor(g.board, g.players.length, r)) || (g.camp ? '' : '<small>–</small>')}</span>`).join('')}</button>
      <section class="sea ${g.phase === 'over' ? '' : 'q' + g.cur}"><div class="pool">${g.dice.map((d, k) => `<div class="slot">${d.at === 'pool' || d.at === 'away' ? dieBtn(k, d.at === 'away' && g.phase !== 'extra' ? 'no' : '') : ''}</div>`).join('')}</div>
      <div class="low"><div class="kr">${ant(BAND[g.active] || BAND[0])}${arms.map((e, i) => `<div class="arm" style="left:${pos[i][0]}px;top:${pos[i][1]}px">${dieBtn(e.k)}</div>`).join('')}</div>
      <div class="tray ${tray.length < 5 && g.phase !== 'pick' ? 'big' : ''}"><small>${g.inPassive && g.players.length > 1 && g.cur !== g.active ? `<b>${g.players[g.cur].name === 'Du' ? 'Du wählst' : g.players[g.cur].name + ' wählt'}</b>` : 'Tablett'}</small><div>${tray.map(k => dieBtn(k)).join('')}</div></div></div></section>
      <div class="say ${T ? 't' : ''}" aria-live="polite">${say()}</div>${tip || T ? `<button class="hint ${hint ? '' : 'none'}" ${why ? 'data-do="why"' : 'disabled'}>${hint}</button>` : ''}<div class="acts">${acts()}</div>${sheet(g.players[view], g.board, hits(), view === 0 && T && T.done && why ? [[why.a.s, 'me', 'Du'], [why.A.s, 'pc', 'PC']].filter(m => m[0]) : view === 0 && tip && why && why.A.s ? [[why.A.s, 'pc', 'PC']] : null)}`;
    fit(g.board.id + g.board.areas.length); app.scrollTop = st; spin = false; fresh = null;
  }
  /* Spielstärke: eigene Wahl je Blatt, sonst Vorgabe des Blatts */
  const level = b => { const v = load(LEVEL, {})[b.id]; return LEVELS.includes(v) ? v : levelOf(b); };
  const levels = b => { const now = g && !T ? g.level || 'expert' : level(b); return `<div class="opp lev">${LEVELS.map(l => `<button data-level="${l}" aria-pressed="${l === now}">${LNAME[l]}${l === levelOf(b) ? '<small>Standard</small>' : ''}</button>`).join('')}</div>`; };
  function setLevel(l) {
    const b = g ? g.board : chosen(), o = load(LEVEL, {});
    if (l === levelOf(b)) delete o[b.id]; else o[b.id] = l;
    save(LEVEL, o); if (g) { g.level = l; keep(); } shown();
  }
  function home() {
    document.body.dataset.p = 0;
    const b = chosen(), best = load(BEST, {})[b.id + '-' + opp];
    app.innerHTML = `<div class="home">${antBig}<h1>Würfelameise</h1>${Campaign.button()}<p>Freies Spiel: Wie viele Computergegner?</p>
      <div class="opp">${[0, 1, 2, 3].map(n => `<button data-opp="${n}" aria-pressed="${n === opp}">${n}</button>`).join('')}</div>${opp ? levels(b) : ''}
      <button class="btn pickb" data-do="sheets">Blatt: ${esc(b.name)} <span>ändern</span></button>
      <p>${best ? 'Dein Bestwert: ' + best : 'Noch kein Bestwert'}</p>
      <button class="btn go" data-do="start" style="flex:none">Neue Partie</button><div class="sets">${[['tip', 'Zugtipp', tip], ['ton', 'Töne', ton], ['follow', 'Gegnerblätter', follow]].map(([d, n, on]) => `<button class="opt" role="switch" aria-checked="${on}" data-do="${d}"><span>${n}</span><i></i></button>`).join('')}</div><div class="acts"><button class="btn" data-do="tutor">Tutor</button><button class="btn" data-do="rules">Regeln</button></div><p class="ver">Version ${APP}, Stand ${STAND} Uhr</p></div>`;
    fit('start');
  }
  function open(html) { layer.innerHTML = `<div class="box" role="dialog" aria-modal="true">${html}</div>`; layer.hidden = false; }
  const close = () => { layer.hidden = true; layer.innerHTML = ''; };
  const P = (a) => a.join(', ');
  function ruleText(b, ar) {
    const B = [], S = ar.sum ? `Es zählt die Summe aus ${ar.sum.map(d => esc(dieOf(b, d).name)).join(' und ')}, egal wo die beiden Würfel liegen. ` : '';
    const dn = d => esc(dieOf(b, d).name);
    if (ar.type === 'bridge') return S + `Von der Mitte (${ar.start}) aus trägst du links immer genau 1 weniger ein, rechts genau 1 mehr als im Feld davor. Eine ${ar.start} geht auf beiden Seiten jederzeit, danach geht es wieder von dort weiter. Je Seite zählt die Zahl über dem äußersten vollen Feld.${(ar.extra || []).map(e => ` Jede Zahl von ${e.from} bis ${e.to} bringt ${e.points > 0 ? '+' : ''}${e.points}.`).join('')}`;
    if (ar.type === 'skip') return S + `Kreuze Zahlen von links nach rechts an. Du darfst Felder überspringen, aber nicht mehr zurück. Boni zwischen zwei Feldern gibt es, wenn beide angekreuzt sind. Es zählt die Anzahl: ${P(ar.points)} Punkte.`;
    if (ar.type === 'lanes') return S + `Wähle bei jedem Eintrag eine Zeile und fülle sie von links nach rechts. ${ar.lanes.map((R, r) => `Zeile ${r + 1}: ${[R.rule === 'up' ? 'jede Zahl höher' + (R.strict ? '' : ' oder gleich') : R.rule === 'down' ? 'jede Zahl tiefer' + (R.strict ? '' : ' oder gleich') : R.rule === 'wave' ? 'abwechselnd höher und tiefer' : 'jede Zahl', R.resetAfter && R.rule !== 'none' ? `nach ${R.resetAfter} neu` : '', R.sign ? (R.sign > 0 ? 'Summe sind Pluspunkte' : 'Summe sind Minuspunkte') : 'zählt nicht einzeln'].filter(Boolean).join(', ')}.`).join(' ')}${ar.columnPoints ? ` Volle Spalten bringen ${P(ar.columnPoints)} Punkte.` : ''}`;
    if (ar.type === 'regions') return S + `Ein Würfel füllt einen ganzen Teil, wenn er mindestens so hoch ist wie die Zahl darin. Beginne bei einem Teil mit ▸. Danach muss jeder neue Teil einen vollen an einer Seite berühren.${ar.columnPoints ? ` Volle Spalten bringen ${P(ar.columnPoints)} Punkte.` : ''}${ar.fieldPoints ? ` Jedes volle Feld zählt ${ar.fieldPoints}.` : ''}${ar.groupBonus ? ' Sind alle Teile mit demselben Muster voll, gibt es den Bonus darunter.' : ''}`;
    if (ar.type === 'split') return S + `Fülle oben und unten getrennt, jeweils von links nach rechts. Boni gibt es nur unten. Sind beide Hälften voll, zählt ihre Summe${ar.factor ? ', bei ×-Feldern vervielfacht' : ''}.`;
    if (ar.type === 'pyramid') return S + `Kreuze die Zahl an. Ein oberes Feld geht erst, wenn beide Felder darunter angekreuzt sind. Punkte je Feld von unten nach oben: ${P(ar.points)}.`;
    if (ar.type === 'collect') return S + `Jede Zahl brauchst du ${ar.need}-mal. Für 1 bis ${ar.numbers.length} volle Zahlen gibt es ${P(ar.points)} Punkte.`;
    if (ar.type === 'pairs') return S + `Zwei Zahlen bilden ein Paar. ${ar.factors ? 'Jede Zahl wird mit dem × im Feld malgenommen. ' : ''}${ar.signed ? 'Es zählt die erste minus die zweite, auch ins Minus' : 'Es zählt der Unterschied'}${ar.factors || ar.factor === 1 ? '' : `, ${ar.factor}-fach`}. Ein halbes Paar zählt nicht.`;
    if (ar.type === 'grid') {
      const N = (ar.rows || []).concat(ar.columns || [], ar.diagonals || []).some(l => l && l.need);
      B.push(ar.cross ? `Zwei Würfel bestimmen das Feld: ${dn(ar.cross[0])} die Reihe, ${dn(ar.cross[1])} die Spalte.` : 'Kreuze die passende Zahl an.');
      if (ar.double) B.push('Jedes Feld wird erst eingekreist und beim zweiten Mal angekreuzt. Linien zählen für Boni schon mit Kreisen, Punkte gibt es nur für Kreuze.');
      if (ar.rowByPick) B.push('Die Reihe richtet sich danach, ob es dein erster, zweiter oder dritter gewählter Würfel ist.');
      if (ar.passiveCells) B.push('Mit einem Würfel vom Tablett gehen nur die gepunkteten Felder.');
      if (ar.same) B.push('Für jeden weiteren Würfel mit gleicher Zahl, den du schon gewählt hast, darfst du ein weiteres Feld dieser Zahl ankreuzen. Beim Tablett zählen die Würfel dort.');
      if (ar.sweep) B.push(`Alle Würfel, die durch deine Wahl aufs Tablett wandern, darfst du hier auch ankreuzen: ${ar.rowDice.map((d, y) => `${dn(d)} in Reihe ${y + 1}`).join(', ')}, Joker überall.`);
      if (ar.between) B.push('Boni zwischen zwei Feldern gibt es, wenn beide darüber und darunter voll sind.');
      if (ar.rowPoints) B.push(`Je Reihe zählt die Anzahl der Kreuze: ${P(ar.rowPoints)} Punkte.`);
      if (ar.lineCells) B.push('Für Linien zählen nur die dick umrandeten Felder.');
      if (N) B.push(sameNeed(ar) ? `Linien zählen schon ab ${sameNeed(ar)} Kreuzen.` : 'Linien mit „ab“ zählen schon ab so vielen Kreuzen.');
      if ((ar.rows || []).concat(ar.columns || [], ar.diagonals || []).some(Boolean)) B.push('Volle Linien bringen die Punkte und Boni am Rand.');
      if (ar.countPoints) B.push(`Nach Anzahl der Kreuze gibt es ${P(ar.countPoints)} Punkte.`);
      return S + B.join(' ');
    }
    const eq = ar.strict ? '' : ' oder gleich';
    B.push('Trage von links nach rechts ein.');
    if (ar.rule === 'up') B.push(`Jede Zahl muss höher${eq} sein als die davor.`);
    if (ar.rule === 'down') B.push(`Jede Zahl muss tiefer${eq} sein als die davor.`);
    if (ar.rule === 'wave') B.push(`Abwechselnd höher${eq} (▲) und tiefer${eq} (▼) als die Zahl davor.`);
    if (ar.resetAfter && ar.rule !== 'none') B.push(`Nach einer ${ar.resetAfter} ist jede Zahl erlaubt.`);
    if (ends(ar)) B.push(`Nach einer ${ar.sum ? 12 : 6} ist die Reihe zu Ende.`);
    if (ar.choice) B.push('Wähle bei jedem Eintrag: halbe Zahl (aufgerundet) mit Bonus oder die Zahl mal dem Wert im Feld ohne Bonus.');
    if (ar.bonusMin) B.push('Einen Bonus mit ≥ gibt es nur, wenn die Zahl mindestens so hoch ist.');
    if (ar.effects) B.push(`Jede Zahl hat eine Wirkung: ${effText(ar)}.${Object.values(ar.effects).some(e => e.repeat) ? ' 2× heißt: sofort auch ins nächste Feld.' : ''}`);
    if (ar.min) B.push('Die Zahl muss mindestens den Wert im Feld haben.');
    B.push(ar.score === 'sum' ? 'Alle Zahlen werden addiert' + (ar.factor && !ar.choice ? ', bei ×-Feldern vervielfacht.' : '.') : `Es zählt die Anzahl: ${P(ar.points)} Punkte.`);
    if (ar.doubleSame) B.push('Steht dieselbe Zahl direkt davor, zählt sie doppelt.');
    return S + B.join(' ');
  }
  function rules() {
    const b = g ? g.board : chosen(), W = b.dice.filter(d => d.wild).map(d => esc(d.name)), J = JSON.stringify(b);
    open(`<h2>Regeln</h2>
      <p>Bist du dran, würfelst du bis zu dreimal und wählst jedes Mal einen Würfel. Alle kleineren wandern aufs Tablett, mit dem Rest würfelst du weiter.</p>
      <p>Danach nimmt jede andere Person einen Würfel vom Tablett. Mehrere dürfen denselben nehmen. Spielst du allein, wird nach deinem Zug neu gewürfelt, und du wählst aus den drei kleinsten.${b.trayFallback ? ' Passt davon keiner, darfst du einen der anderen Würfel nehmen.' : ''}</p>
      <p>Blatt „${esc(b.name)}“: ${[1, 2, 3, 4].map(n => b.rounds[n]).join('/')} Runden bei 1/2/3/4 Spielern.</p>
      ${b.areas.map(ar => `<h3>${esc(ar.name)}</h3><p>${ruleText(b, ar)}</p>`).join('')}
      <h3>Joker und Boni</h3>${W.length ? `<p>In jedem Bereich einsetzbar: ${W.join(', ')}.</p>` : ''}
      <p>${bo(b, 'reroll')} Nachwürfeln: alle freien Würfel neu werfen.</p><p>${bo(b, 'extra')} Extrawürfel: am Ende des Zuges zusätzlich irgendeinen Würfel nutzen, jeden nur einmal.</p>
      ${J.includes('"return"') ? `<p>${bo(b, 'return')} Rückholen: vor deinem 2. oder 3. Wurf einen Würfel vom Tablett wieder mitwürfeln.</p>` : ''}${J.includes('"joker"') ? `<p>${bo(b, 'joker')} Zahlenjoker: den gewählten Würfel mit der Zahl auf dem Joker eintragen, bei ? mit jeder Zahl.</p>` : ''}${J.includes('"shift"') ? `<p>${bo(b, 'shift')} Zahl ±1: die Zahl eines Würfels vom Tablett um 1 ändern, auch mehrmals.</p>` : ''}${b.tracks ? '<p>Kleine Zahlen neben dem Vorrat zeigen, wie viele du schon bekommen hast. Am Ende der Leiste gibt es den Bonus daneben, danach verfallen weitere.</p>' : ''}
      ${b.treasure ? `<p>${bo(b, 'treasure')} Schatz: ${b.treasure.points} Punkte für jeden Bereich mit mindestens ${b.treasure.min} Punkten.</p>` : ''}${J.includes('"weakest"') ? `<p>${bo(b, 'weakest')} Königin: zählt so viel wie dein schwächster Bereich.</p>` : ''}
      <p>${bo(b, 'free:' + b.areas[0].id)} Farbfeld: ein Feld dort frei füllen. Steht eine Zahl darauf, gilt genau diese.${J.includes('|free:') ? ' Bei ? wählst du zwischen mehreren Bereichen.' : ''}</p>
      <button class="btn go" data-do="close">Alles klar</button>`);
  }
  function result() {
    if (g.camp) return Campaign.result(g);
    const P = g.players.map(p => ({ p, o: score(g.board, p) })), top = Math.max(...P.map(x => x.o.total)), me = P[0].o.total;
    const tie = P.filter(x => x.o.total === top).length > 1;
    const title = g.solo ? `${me} Punkte` : me === top ? (tie ? 'Gleichstand an der Spitze' : 'Du gewinnst!') : `${P.find(x => x.o.total === top).p.name} gewinnt`;
    open(`<h2>${title}</h2>${g.record ? '<p>Neuer Bestwert!</p>' : ''}<table><tr><th></th>${P.map(x => `<th>${x.p.name}</th>`).join('')}</tr>
      ${[...g.board.areas.map(a => [a.name, o => o.areas[a.id]]), ['◆ Schätze', o => o.treasure, 1], ['Königinnen', o => o.weakest, 1], ['Summe', o => o.total]].filter(([, f, opt]) => !opt || P.some(x => f(x.o))).map(([n, f]) => `<tr><td>${esc(n)}</td>${P.map(x => `<td>${f(x.o)}</td>`).join('')}</tr>`).join('')}</table>
      <button class="btn go" data-do="start">Noch eine Partie</button><button class="btn" data-do="close">Blätter ansehen</button><button class="btn" data-do="home">Startseite</button>`);
  }

  /* ---------- Ablauf ---------- */
  function act(a) {
    const who = g.cur, before = g.phase, vol = g.players[who].ai ? 0.25 : 0.6, gain = a.s && effect(g, a).bonus.length;
    if (a.s) fresh = { p: who, s: a.s };
    apply(g, a);
    sel = null; spin = a.t === 'roll' || a.t === 'reroll' || (g.solo && g.phase === 'passive' && before !== 'passive');
    if (g.phase === 'over' && !g.done) {
      g.done = true;
      const b = load(BEST, {}), k = g.board.id + '-' + (g.players.length - 1), t = score(g.board, g.players[0]).total;
      if (!b[k] || t > b[k]) { g.record = !!b[k]; b[k] = t; save(BEST, b); }
    }
    keep();
    WKSound.play(a.t === 'roll' || a.t === 'reroll' ? 'roll' : a.s ? 'mark' : 'pick', vol);
    if (gain) WKSound.play('bonus', vol);
    if (g.phase === 'over') { const P = g.players.map(p => score(g.board, p).total); WKSound.play(g.solo || P[0] === Math.max(...P) ? 'win' : 'end'); }
    else if (g.players[who].ai && !g.players[g.cur].ai) WKSound.play('turn');
    if (human()) view = g.cur;
  }
  const later = (f, ms) => { timer = setTimeout(() => (layer.querySelector('[data-why]') ? later(f, 300) : f()), ms); };
  function next() {
    clearTimeout(timer); draw();
    if (!g) return;
    if (g.phase === 'over') { later(result, 700); return; }
    if (human()) return;
    later(() => {
      const a = play(g, g.level || 'expert'), p = g.players[g.cur], d = a.t === 'die' ? g.dice[a.k] : null;
      const nm = `<i class="pn p${g.cur}">${esc(p.name)}</i> `;
      note = a.t === 'roll' ? nm + 'würfelt' : a.t === 'reroll' ? nm + bo(g.board, 'reroll') + ' würfelt nach' : a.t === 'pass' ? nm + 'ist fertig' :
        (a.t === 'bonus' ? nm + 'Bonus ' : g.phase === 'extra' ? nm + bo(g.board, 'extra') : nm) + moveIcon(g, a);
      if (follow) view = g.cur; // sonst bleibt das gerade gezeigte Blatt stehen
      const go = () => {
        aim = null;
        if (d && g.phase === 'passive') { if (taken.turn !== turnId()) taken = { turn: turnId(), L: [] }; taken.L.push({ p: g.cur, k: a.k, v: d.v, h: dieOf(g.board, d.c).color }); }
        act(a); after();
      };
      // Wahl vom Tablett oder als Extrawürfel erst am Würfel zeigen, dann eintragen
      if (d && g.phase !== 'pick') { aim = a.k; WKSound.play('pick', 0.25); draw(); timer = setTimeout(go, 1100); } else go();
      function after() { if (human() && a.s) { if (follow) view = fresh.p; draw(); timer = setTimeout(() => { view = g.cur; note = ''; next(); }, 900); return; }
      next(); }
    }, opening() ? 1600 : g.phase === 'roll' ? 600 : g.phase === 'passive' ? 300 : g.phase === 'extra' ? 500 : 950);
  }
  const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  /* ---------- Zugtipp ---------- */
  function fieldName(b, s) {
    const ar = areaOf(b, s.c), n = esc(ar.name);
    if (ar.type === 'regions') return `${n}, Teil mit ${regionsOf(ar)[s.g].length} Feldern ab Reihe ${s.r + 1}, Spalte ${s.i + 1}`;
    if (ar.type === 'bridge') return `${n}, ${s.r ? 'rechts' : 'links'}, Feld ${s.i + 1}`;
    if (ar.type === 'lanes' || ar.type === 'split') return `${n}, Zeile ${s.r + 1}, Feld ${s.i + 1}`;
    if (ar.type === 'grid') return `${n}, Reihe ${s.r + 1}, Spalte ${s.i + 1}`;
    if (ar.type === 'pyramid') return `${n}, Reihe ${s.r + 1} von unten, Feld ${s.i + 1}`;
    if (ar.type === 'collect') return `${n}, Zahl ${ar.numbers[s.i]}`;
    if (ar.type === 'pairs') return `${n}, Paar ${(s.i >> 1) + 1}`;
    return `${n}, Feld ${s.i + 1}`;
  }
  const how = a => (a.s && a.s.m ? (a.s.m === 'half' ? ' ½' : ' ×') : '') + (a.j !== undefined ? ` J${a.s.v}` : '') + (a.h ? ` ±${a.h}` : ''); // Zusatz: halbiert, vervielfacht, Joker, verschoben
  const moveName = (q, a) => a.t === 'skip' ? 'Zusatzfeld auslassen' : a.t === 'roll' ? 'würfeln' : a.t === 'return' ? `${esc(dieOf(q.board, q.dice[a.k].c).name)} ${q.dice[a.k].v} zurückholen` : a.t === 'reroll' ? 'nachwürfeln' : a.t === 'pass' ? (q.phase === 'extra' ? 'keinen Extrawürfel einsetzen' : 'aussetzen')
    : (a.t === 'die' ? `${esc(dieOf(q.board, q.dice[a.k].c).name)} ${q.dice[a.k].v}` : `Zahl ${a.s.v}`) + how(a) + ' → ' + fieldName(q.board, a.s);
  /* Zug als Symbole: Würfel → farbiges Schild des Bereichs; der Text bleibt für Vorlesen und Kopieren */
  const mini = (c, v) => `<span class="mini">${face(c, v)}</span>`;
  const chip = (b, id) => { const ar = areaOf(b, id), c = colorOf(b, ar); return `<span class="chip" style="background:${c};color:${inkOn(c)}">${esc(ar.name)}</span>`; };
  const moveIcon = (q, a) => `<span class="mv" role="img" aria-label="${moveName(q, a)}">` + (a.t === 'skip' ? 'auslassen' : a.t === 'roll' ? 'würfeln' : a.t === 'return' ? bo(q.board, 'return') + mini(dieOf(q.board, q.dice[a.k].c).color, q.dice[a.k].v) + ' zurück' : a.t === 'reroll' ? bo(q.board, 'reroll') + ' nachwürfeln' : a.t === 'pass' ? (q.phase === 'extra' ? bo(q.board, 'extra') + ' aufheben' : 'aussetzen')
    : (a.t === 'die' ? mini(dieOf(q.board, q.dice[a.k].c).color, q.dice[a.k].v) : mini(colorOf(q.board, areaOf(q.board, a.s.c)), a.s.v)) + how(a) + '→' + chip(q.board, a.s.c)) + '</span>';
  const pcTag = '<b class="pct">PC</b>';
  const bonusIcon = (b, x) => x.includes('|') ? x.split('|').map(y => bonusIcon(b, y)).join(' oder ') : bo(b, x) + (x.includes(':') && x.split(':')[1] !== '*' ? chip(b, x.split(':')[1]) : ' ' + esc(bname(b, x)));
  const points = n => `${n} ${n === 1 ? 'Punkt' : 'Punkte'}`;
  // Zahl im selben Feld, die beweisbar nie schlechter ist (siehe dominates in game.js)
  const surely = (q, a, A) => a.t === 'bonus' && A.t === 'bonus' && a.s.c === A.s.c && a.s.i === A.s.i && a.s.r === A.s.r && dominates(areaOf(q.board, a.s.c), q.players[q.cur].sheet[a.s.c], A.s.v, a.s.v);
  function tell(a) { // eigene Wahl mit der Empfehlung vergleichen
    const top = analyse(g, 150, 450, a)[0].a;
    why = null;
    if (same(top, a)) return `<span>${pcTag} ✓ genauso</span>`;
    if (surely(g, a, top)) {
      why = { g: JSON.parse(JSON.stringify(g)), a, A: top };
      return `<span>${pcTag} ${moveIcon(g, top)} nie schlechter <u>Warum?</u></span>`;
    }
    // Gegenprobe mit neuen Würfelfolgen: nur ein klarer Unterschied wird zum Vorschlag
    const D = compare(g, a, top, 300, 450);
    if (D.diff < 1 || D.diff < 2 * D.se) return `<span>${pcTag} ✓ Gute Wahl, nichts klar Besseres</span>`;
    why = { g: JSON.parse(JSON.stringify(g)), a, A: top };
    return `<span>${pcTag} ${moveIcon(g, top)} <b>+${Math.round(D.diff)} P</b> <u>Warum?</u></span>`;
  }
  const num = (x, sign) => { const r = Math.round(x * 10) / 10; return (sign && r > 0 ? '+' : r < 0 ? '−' : '') + Math.abs(r).toFixed(1).replace('.', ','); };
  const und = L => L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' und ' + L[L.length - 1];
  /* Stellung als Text zum Einfügen in einen Chat: lesbarer Teil und genauer Spielstand (test/debug.js liest ihn ein) */
  function debugText(w) {
    const q = w.g, b = q.board, plain = t => { const d = document.createElement('div'); d.innerHTML = t; return d.textContent; }, C = w.C;
    const dice = at => q.dice.filter(d => d.at === at).map(d => `${dieOf(b, d.c).name} ${d.v}`).join(', ') || '–';
    const cells = (ar, st) => ['bridge', 'lanes', 'split'].includes(ar.type) ? st.map(L => L.join(' ') || 'leer').join(' / ') : ar.type === 'regions' ? st.map((r, y) => r.map((v, x) => (v ? `[${ar.map[y][x]}]` : ar.map[y][x])).join('')).join(' / ') : ar.type === 'skip' ? ar.numbers.map((n, i) => (st[i] ? `[${n}]` : n)).join(' ') : ar.type === 'grid' || ar.type === 'pyramid' ? st.map((r, y) => r.map((v, x) => { const n = (ar.cells || ar.rows)[y][x]; return n === null ? '·' : n === 'x' ? 'X' : v ? (ar.double && v < 2 ? `(${n})` : `[${n}]`) : n; }).join(' ')).join(' / ') : ar.type === 'collect' ? ar.numbers.map((n, i) => `${n}:${st[i]}/${ar.need}`).join(' ') : st.join(' ') || 'leer';
    const fixed = (b.id === 'riff' && JSON.stringify(b.areas) === JSON.stringify(RIFF.areas)) || b.id.startsWith('repo-'), { board, ...state } = q;
    return [`Würfelameise-Stellung, App ${APP} (${STAND})`, `Blatt: ${b.name} (${b.id}), Runde ${q.round + 1}/${q.rounds}, Phase ${q.phase}, Wahl ${q.picks + 1}, am Zug: ${q.players[q.active].name}${q.solo ? '' : ', Gegner ' + LNAME[q.level || 'expert']}`,
      `Reihenfolge: ${q.players.map((_, k) => q.players[((q.first || 0) + k) % q.players.length].name).join(', ')}`,
      `Würfel frei: ${dice('pool')} | Ameise: ${dice('arm')} | Tablett: ${dice('tray')}${q.dice.some(d => d.at === 'away') ? ' | Rest: ' + dice('away') : ''}`, q.pending.length ? `Offener Bonus: ${q.pending.map(x => bname(b, x)).join(', ')}` : '',
      ...q.players.map(p => `\n${p.name}: ${score(b, p).total} Punkte, Nachwürfeln ${p.r}, Extrawürfel ${p.x}, Schätze ${p.s}, Königinnen ${p.w}${p.b ? `, Rückholen ${p.b}` : ''}${p.j && p.j.length ? `, Zahlenjoker ${p.j.map(n => n || 'frei').join('/')}` : ''}${p.h ? `, ±1 ${p.h}` : ''}\n` + b.areas.map(ar => `  ${ar.name}: ${cells(ar, p.sheet[ar.id])}`).join('\n')),
      w.a ? `\nMein Zug: ${plain(moveName(q, w.a))}\nComputer: ${plain(moveName(q, w.A))}` : '',
      C ? `Vergleich (${C.n} Partien): ich ${C.a.total.toFixed(1)}, Computer ${C.b.total.toFixed(1)}, Unterschied ${C.diff.toFixed(2)} ± ${(2 * C.se).toFixed(2)}\n` + b.areas.map(ar => `  ${ar.name}: ${C.a.areas[ar.id].toFixed(1)} / ${C.b.areas[ar.id].toFixed(1)}`).join('\n') : '',
      '\nDaten:', JSON.stringify({ app: APP, blatt: b.id, a: w.a, A: w.A, g: fixed ? state : q })].filter(Boolean).join('\n');
  }
  /* in „Warum?“ die Stellung vor dem Zug samt Vergleich, im Menü die aktuelle Stellung */
  async function copyState() {
    const w = layer.querySelector('[data-why]') ? why : g && { g };
    if (!w) return;
    const text = debugText(w), btn = layer.querySelector('[data-do="copystate"]'), box = layer.querySelector('#state');
    try { await navigator.clipboard.writeText(text); if (btn) btn.textContent = '✓ Kopiert'; }
    catch (e) { if (box) { box.hidden = false; box.value = text; box.focus(); box.select(); } if (btn) btn.textContent = 'Text unten markieren und kopieren'; }
  }
  function explain() {
    if (!why) return;
    const w = why, q = w.g, b = q.board;
    open('<div data-why><h2>Warum dieser Zug?</h2><p>Ich spiele beide Züge bis zum Ende durch …</p></div>');
    setTimeout(() => {
      if (why !== w || !layer.querySelector('[data-why]')) return;
      const C = compare(q, w.a, w.A, 600, 1200), M = (w.C = C, effect(q, w.a)), P = effect(q, w.A), sure = C.diff > 2 * C.se && C.diff >= 0.5;
      const rows = [...b.areas.map(ar => [esc(ar.name), C.a.areas[ar.id], C.b.areas[ar.id]]), ['Schätze', C.a.treasure, C.b.treasure], ['Königinnen', C.a.weakest, C.b.weakest]].filter(r => r[1] || r[2]);
      const byDiff = rows.map(r => [r[0], r[2] - r[1]]).filter(r => Math.abs(r[1]) >= 0.5).sort((x, y) => Math.abs(y[1]) - Math.abs(x[1]));
      const plus = byDiff.filter(r => r[1] > 0).slice(0, 3), minus = byDiff.filter(r => r[1] < 0).slice(0, 2), part = r => `${r[0]} (${num(r[1], true)})`;
      const T = [], safe = surely(q, w.a, w.A);
      if (safe) { const ar = areaOf(b, w.a.s.c); T.push(`<b>Spielraum:</b> ${ar.type === 'row' && ar.rule && ar.rule !== 'none' ? `Nach der ${w.A.s.v} ist im nächsten Feld jede Zahl erlaubt, die auch nach der ${w.a.s.v} ginge, und die Punkte sind mindestens gleich.` : `Die ${w.A.s.v} bringt in diesem Feld mindestens so viele Punkte und hat keinen Nachteil.`}`); }
      if (M.now !== P.now) T.push(`<b>Sofort:</b> Dein Zug bringt direkt ${points(M.now)}, der des Computers ${points(P.now)}.${P.now < M.now && sure ? ' Sein Vorteil kommt also erst später.' : ''}`);
      const bon = e => e.bonus.length ? und(e.bonus.map(x => bonusIcon(b, x))) : 'keinen';
      if (M.bonus.length || P.bonus.length) T.push(`<b>Bonus:</b> Du löst ${bon(M)} aus, der Computer ${bon(P)}.`);
      if (M.pick && P.pick && q.picks < 2 && M.left !== P.left) T.push(`<b>Würfel:</b> Nach deinem Zug bleiben dir ${M.left} zum Weiterwürfeln, nach dem des Computers ${P.left}. Kleinere Würfel wandern aufs Tablett.`);
      if (w.A.t === 'reroll') T.push('<b>Nachwürfeln:</b> Der Computer erwartet von einem neuen Wurf mehr als von den jetzigen Würfeln.');
      if (w.A.t === 'pass' && q.phase === 'extra') T.push('<b>Aufheben:</b> Der Computer erwartet, dass der Extrawürfel später mehr bringt.');
      if (sure && plus.length) T.push(`<b>Bis zum Ende:</b> Der Vorsprung entsteht vor allem bei ${und(plus.map(part))}.${minus.length ? ` Dafür holt er weniger bei ${und(minus.map(part))}.` : ''}`);
      // schränkt der empfohlene Zug die eigene Reihe stark ein, das offen sagen
      if (w.A.s) { const ar = areaOf(b, w.A.s.c); if (ar.type === 'row' && !ar.choice && !ar.effects) { const st = q.players[q.cur].sheet[ar.id].concat(w.A.s.v), N = nextOf(ar, st); if (N.length && N.length <= (ar.sum ? 4 : 2)) T.push(`<b>Engpass:</b> Bei ${esc(ar.name)} ${N.length > 1 ? 'gehen' : 'geht'} danach erst mal nur noch ${N.join(' oder ')}. Nötig ist das nur einmal, auch ein Joker oder Bonusfeld hilft. Bis zum Ende werden im Schnitt trotzdem ${num(C.b.len[ar.id])} von ${ar.length} Feldern voll, nach deinem Zug ${num(C.a.len[ar.id])}.`); } }
      if (Math.abs(C.b.fields - C.a.fields) >= 0.3) T.push(`<b>Ketten:</b> Mit dem Zug des Computers werden bis zum Ende im Schnitt ${num(Math.abs(C.b.fields - C.a.fields))} Felder ${C.b.fields > C.a.fields ? 'mehr' : 'weniger'} gefüllt.`);
      const verdict = safe && !sure ? `Die ${w.A.s.v} ist hier <b>nie schlechter</b> als die ${w.a.s.v}. Im Schnitt macht es in dieser Lage aber nur wenig aus.` : sure ? `Der Zug des Computers bringt im Schnitt etwa <b>${num(C.diff)} Punkte mehr</b>.` : C.diff < -2 * C.se && C.diff <= -0.5 ? `Genauer nachgerechnet ist <b>dein Zug besser</b>, im Schnitt um etwa ${num(-C.diff)} Punkte.` : 'Genauer nachgerechnet sind beide Züge <b>etwa gleich gut</b>. Der Unterschied liegt im Bereich des Zufalls.';
      const fieldOf = a => a.s ? fieldName(b, a.s).slice(esc(areaOf(b, a.s.c).name).length + 2) : '';
      const marks = [[w.a.s, 'me', 'Du'], [w.A.s, 'pc', 'PC']].filter(m => m[0]);
      open(`<div data-why><h2>Warum dieser Zug?</h2><p>${verdict}</p>
        <dl class="moves"><dt class="me">Du</dt><dd>${moveIcon(q, w.a)}<small>${fieldOf(w.a)}</small></dd><dt class="pc">PC</dt><dd>${moveIcon(q, w.A)}<small>${fieldOf(w.A)}</small></dd></dl>
        ${T.length ? `<ul class="why">${T.map(t => `<li>${t}</li>`).join('')}</ul>` : ''}
        <h3>Punkte am Ende, im Schnitt</h3><table class="cmp"><tr><th></th><th>Du</th><th>PC</th><th>Diff.</th></tr>${[...rows, ['Summe', C.a.total, C.b.total]].map(r => `<tr><td>${r[0]}</td><td>${num(r[1])}</td><td>${num(r[2])}</td><td class="${r[2] - r[1] >= 0.5 ? 'up' : r[2] - r[1] <= -0.5 ? 'down' : ''}">${num(r[2] - r[1], true)}</td></tr>`).join('')}</table>
        <h3>Blatt vor dem Zug</h3><div class="prev">${sheet(q.players[q.cur], b, [], marks)}</div>
        <p class="fine">Geschätzt aus ${C.n} durchgespielten Partien je Zug, beide mit denselben Würfelfolgen. Das Ergebnis ist ein Richtwert und kann vom ersten Tipp etwas abweichen.</p>
        <button class="btn" data-do="copystate">Stellung als Text kopieren</button><textarea id="state" rows="8" readonly hidden aria-label="Stellung als Text"></textarea>
        <button class="btn go" data-do="close">Schließen</button></div>`);
    }, 50);
  }
  function answer(a) {
    T.done = Tutor.judge(T, a); sel = null; view = 0; WKSound.play(T.done.good ? 'bonus' : 'end');
    why = T.done.same ? null : { g: JSON.parse(JSON.stringify(g)), a, A: T.top };
    hint = why ? `<span>${pcTag} ${moveIcon(g, T.top)} <u>Warum?</u></span>` : `<span>${T.L.rule}</span>`;
    draw(); app.scrollTop = 0;
  }
  function mine(a) {
    if (T) return T.done ? undefined : answer(a);
    if (tip && (a.t !== 'roll' || legal(g).some(x => x.t === 'return')) && legal(g).length > 1) hint = tell(a); else if (a.t === 'roll' && !g.picks) { hint = ''; why = null; } act(a); next(); }
  const choose = a => mine(a);

  const shown = () => { if (g) { draw(); DO.menu(); } else home(); }; // nach dem Umschalten: Menü im Spiel oder Startseite
  const DO = {
    start() { close(); clearTimeout(timer); g = newGame(opp, chosen(), Math.floor(Math.random() * (opp + 1))); g.level = level(g.board); view = 0; sel = null; hint = ''; why = null; note = ''; taken = { turn: '', L: [] }; aim = null; save(KEY, g); next(); },
    home() { if (g && g.camp) return Campaign.map(); close(); clearTimeout(timer); aim = null; if (g && g.phase === 'over') { g = null; save(KEY, null); } sel = null; if (g) next(); else home(); },
    quit() { if (g && g.camp) { save(Campaign.GAME, null); return Campaign.map(); } g = null; hint = ''; why = null; save(KEY, null); DO.home(); },
    rounds, copystate: copyState, why: explain, tutor() { Tutor.list(); },
    roll() { mine({ t: 'roll' }); }, reroll() { mine({ t: 'reroll' }); }, pass() { mine({ t: 'pass' }); }, skip() { mine({ t: 'skip' }); },
    tip() { tip = !tip; save(TIP, tip); if (!tip) { hint = ''; why = null; } shown(); }, sheets() { Editor.list(); syncRepo().then(() => { if (app.querySelector('[data-list]') && layer.hidden) Editor.list(true); }); },
    ton() { ton = !ton; save(TON, ton); WKSound.set(ton); shown(); if (ton) setTimeout(() => WKSound.play('bonus'), 150); },
    follow() { follow = !follow; save(FOLLOW, follow); view = follow && g ? g.cur : 0; shown(); },
    menu() {
      if (T) return open('<h2>Tutor</h2><button class="btn go" data-do="close">Weiter üben</button><button class="btn" data-do="rules">Regeln</button><button class="btn" data-do="copystate">Stellung als Text kopieren</button><textarea id="state" rows="6" readonly hidden aria-label="Stellung als Text"></textarea><button class="btn" data-t="list">Zur Übersicht</button>');
      const sw = (act, name, on, text) => `<button class="opt" role="switch" aria-checked="${on}" data-do="${act}"><span><b>${name}</b><small>${text}</small></span><i></i></button>`;
      open(`<h2>Pause</h2><button class="btn go" data-do="close">Weiterspielen</button>${g.camp ? `<button class="btn" data-do="home">Zur Waldkarte</button>${Campaign.hasHow(g) ? `<button class="btn" data-k="rules" data-id="${g.camp.id}">Neu in diesem Kapitel</button>` : ''}` : '<button class="btn" data-k="map">Zur Kampagne</button>'}${g.solo || g.camp ? '' : `<p class="lab">Spielstärke der Gegner</p>${levels(g.board)}`}
        ${sw('tip', 'Zugtipp', tip, 'zeigt nach deiner Wahl den Zug des Computers')}${sw('ton', 'Töne', ton, 'Würfel, Kreuze, Boni und dein Zug')}${g.solo ? '' : sw('follow', 'Gegnerblätter zeigen', follow, 'wechselt zum Blatt, das gerade dran ist')}
        <button class="btn" data-do="rules">Regeln</button><button class="btn" data-do="copystate">Stellung als Text kopieren</button><textarea id="state" rows="6" readonly hidden aria-label="Stellung als Text"></textarea><button class="btn" data-do="ask">Partie abbrechen</button>`); },
    ask() { open('<h2>Partie abbrechen?</h2><p>Der Spielstand dieser Partie geht verloren. Bestwerte bleiben erhalten.</p><button class="btn go" data-do="close">Weiterspielen</button><button class="btn" data-do="quit">Abbrechen</button>'); },
    rules, close, result
  };
  WKSound.set(ton);
  for (const ev of ['pointerdown', 'touchend', 'click']) document.addEventListener(ev, WKSound.unlock, { capture: true, passive: true });
  document.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (e.target === layer) return close();
    if (b && b.dataset.e) return Editor.click(b);
    if (b && b.dataset.t) { if (!b.disabled) { if (!layer.hidden) close(); Tutor.click(b); } return; }
    if (!b || b.disabled || b.dataset.k) return;
    const D = b.dataset;
    if (D.do) return DO[D.do]();
    if (D.level) return setLevel(D.level);
    if (D.opp) { opp = +D.opp; save(OPP, opp); return home(); }
    if (D.view) { view = +D.view; return draw(); }
    if (D.val) { const s = layer.opts[+D.val]; close(); return choose(s); }
    if (!human()) return;
    if (D.die) {
      const k = +D.die;
      if (g.pending.length) return;
      if (legal(g).some(a => a.t === 'return' && a.k === k)) return mine({ t: 'return', k });
      if (!legal(g).some(a => a.t === 'die' && a.k === k)) return;
      sel = sel === k ? null : k; view = g.cur; WKSound.play('pick'); return draw();
    }
    if (D.c) {
      const opts = moves().filter(({ s }) => s.c === D.c && s.i === +D.i && (D.r === undefined || s.r === +D.r));
      if (opts.length === 1) return choose(opts[0]);
      if (opts.length) {
        layer.opts = opts;
        const ar = areaOf(g.board, D.c), cap = a => [a.s.m ? (a.s.m === 'half' ? `½ = ${entered(ar, a.s)}, mit Bonus` : `×${ar.factor[a.s.i]} = ${entered(ar, a.s)}`) : '', a.j !== undefined ? 'mit Zahlenjoker' : '', a.h ? `mit ${a.h}× ±1` : ''].filter(Boolean).join('<br>');
        open(`<h2>${opts.some(a => a.s.m) ? 'Wie eintragen?' : 'Welche Zahl?'}</h2><div class="vals">${opts.map((a, i) => `<div><button class="die" data-val="${i}" aria-label="${a.s.v} ${cap(a).replace('<br>', ' ')}">${face(colorOf(g.board, ar), a.s.v)}</button><small>${cap(a)}</small></div>`).join('')}</div><button class="btn" data-do="close">Zurück</button>`);
      }
    }
  });
  const ctx = { $, app, layer, esc, load, save, own, repo, broken, syncRepo, boards, chosen, store, sheet, open, close, home, bname, colorOf, KEYS: { SHEETS, USE }, DO };
  const Editor = window.WKEditor(ctx);
  const leave = () => { clearTimeout(timer); close(); g = null; fitKey = ''; T = null; sel = null; hint = ''; why = null; document.body.dataset.p = 0; };
  const Tutor = window.WKTutor({ ...ctx, ant: antBig, opp: () => opp, leave, play(x) { leave(); T = x; g = JSON.parse(JSON.stringify(x.g)); view = 0; taken = { turn: '', L: [] }; draw(); app.scrollTop = 0; } });
  Campaign = window.WKCampaign({ app, esc, load, save, open, close, leave,
    playCamp(x) { leave(); g = x; view = 0; note = ''; taken = { turn: '', L: [] }; aim = null; keep(); next(); },
    back() { leave(); g = migrate(load(KEY, null)); if (g && g.phase === 'over') { g = null; save(KEY, null); } next(); } });
  const refresh = () => { if (!g && layer.hidden && !document.body.dataset.k && !app.querySelector('.ed')) home(); };
  Campaign.sync().then(() => refresh());
  if (g || load(START, null) || boards().some(b => b.id === load(USE, null))) { next(); syncRepo().then(refresh); }
  else { // erster Besuch: Startblatt laden, bevor etwas erscheint, höchstens 6 Sekunden
    app.innerHTML = `<div class="home">${antBig}<p>Lädt …</p></div>`;
    Promise.race([syncRepo(), new Promise(r => setTimeout(r, 6000))]).catch(() => {}).then(() => { next(); });
  }
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
