/* Würfelameise – Story-Kampagne: Waldkarte, Cartoons, Ziele und Fortschritt. Inhalt steht in kampagne/kampagne.json */
window.WKCampaign = function (ctx) {
  'use strict';
  const { app, esc, load, save, open, close } = ctx, { check, score } = WK, S = WKScenes;
  const DIR = 'kampagne/', DATA = 'wuerfelameise-kampagne-daten', STATE = 'wuerfelameise-kampagne', GAME = 'wuerfelameise-kampagne-spiel';
  const HEX = /^#[0-9a-f]{6}$/i, isO = x => x && typeof x === 'object' && !Array.isArray(x);
  let data = null, errors = [], sel = null, film = null;

  /* ---------- Daten ---------- */
  /* Namen stehen nur einmal in "names"; Texte nennen Figuren als {kennung} */
  const named = (K, t) => String(t).replace(/\{([a-z]+)\}/g, (m, k) => (isO(K.names) && typeof K.names[k] === 'string' && K.names[k]) || m);
  const say = t => named(data ? data.K : {}, t);
  const strangers = (K, t) => (named(K, t).match(/\{[a-z]+\}/g) || []);
  function verify(K, sheets) {
    const E = [], err = t => E.length < 12 && E.push(t);
    if (!isO(K) || K.format !== 'wuerfelameise-kampagne' || !Array.isArray(K.chapters) || !K.chapters.length) return ['kampagne.json: format oder chapters fehlt'];
    const ids = new Set();
    strangers(K, K.name || '').forEach(x => err(`name: ${x} fehlt in names`));
    K.chapters.forEach((c, i) => {
      const p = `Kapitel ${i + 1}${c && c.name ? ` „${c.name}“` : ''}: `;
      if (!isO(c) || !/^[a-z0-9][a-z0-9_-]{0,29}$/.test(c.id || '') || ids.has(c.id)) return err(p + 'id fehlt, ist doppelt oder enthält unerlaubte Zeichen');
      ids.add(c.id);
      if (!c.name) err(p + 'name fehlt');
      if (!Array.isArray(c.map) || c.map.length !== 2 || !c.map.every(Number.isFinite)) err(p + 'map braucht zwei Zahlen');
      if (!isO(c.colors) || !['background', 'panel', 'accent', 'text'].every(k => HEX.test(c.colors[k] || ''))) err(p + 'colors braucht background, panel, accent und text als #rrggbb');
      for (const s of [c.name, ...[...(c.before || []), ...(c.after || []), ...(c.intro || [])].map(s => s && s.text)]) if (typeof s === 'string') strangers(K, s).forEach(x => err(`${p}${x} fehlt in names`));
      if (c.soon) return;
      if (!Array.isArray(c.goals) || c.goals.length !== 3 || !c.goals.every(Number.isInteger) || c.goals[0] < 1 || c.goals[0] > c.goals[1] || c.goals[1] > c.goals[2]) err(p + 'goals braucht drei steigende ganze Zahlen');
      for (const k of ['before', 'after']) if (c[k] !== undefined && !(Array.isArray(c[k]) && c[k].every(s => isO(s) && typeof s.text === 'string'))) err(`${p}${k} braucht eine Liste von Bildern mit text`);
      const b = sheets[c.sheet]; if (!b) err(`${p}Blatt ${c.sheet} fehlt oder ist kein gültiges JSON`); else check(b).slice(0, 3).forEach(t => err(`${p}${c.sheet}: ${t}`));
    });
    return E;
  }
  const take = D => { errors = D ? verify(D.K, D.sheets) : []; if (D && !errors.length) data = D; return D && !errors.length; };
  take(load(DATA, null));
  async function sync() {
    try {
      const get = async f => { const r = await fetch(DIR + f, { cache: 'no-cache' }); if (!r.ok) throw Error(r.status); return r.json(); };
      const K = await get('kampagne.json'), sheets = {};
      await Promise.all((K.chapters || []).filter(c => c && c.sheet).map(async c => { try { sheets[c.sheet] = await get(encodeURIComponent(c.sheet)); } catch (e) { /* meldet verify */ } }));
      if (take({ K, sheets })) save(DATA, data);
    } catch (e) { if (!data) errors = ['Die Kampagne konnte nicht geladen werden. Öffne die App einmal mit Internet.']; }
  }
  const chapters = () => (data ? data.K.chapters : []), chapter = id => chapters().find(c => c.id === id);
  const state = () => { const s = load(STATE, null); return isO(s) && isO(s.done) ? s : { v: 1, done: {} }; };
  const of = id => Object.assign({ stars: 0, best: 0, lost: 0, seen: 0 }, state().done[id]);
  const put = (id, o) => { const s = state(); s.done[id] = Object.assign(of(id), o); save(STATE, s); };
  const openTo = () => { const L = chapters(); let n = 0; while (n < L.length && !L[n].soon && of(L[n].id).stars) n++; return n; }; // erstes noch nicht gewonnenes Kapitel
  const starSum = () => chapters().reduce((t, c) => t + of(c.id).stars, 0), starMax = () => chapters().filter(c => !c.soon).length * 3;
  const board = c => Object.assign(JSON.parse(JSON.stringify(data.sheets[c.sheet])), { id: 'kamp-' + c.id, name: say(c.name) });
  const boards = () => chapters().filter(c => !c.soon && of(c.id).stars).map(board); // gewonnene Kapitel fürs freie Spiel
  const saved = () => { const g = load(GAME, null); return g && g.camp && chapter(g.camp.id) && g.phase !== 'over' ? g : null; };

  /* ---------- Farben ---------- */
  function paint(c) {
    const R = document.documentElement.style, m = document.getElementById('mood') || document.body.insertAdjacentElement('afterbegin', Object.assign(document.createElement('div'), { id: 'mood' }));
    const meta = document.querySelector('meta[name=theme-color]');
    if (!c) { for (const k of ['--sea', '--deep', '--foam', '--sun']) R.removeProperty(k); delete document.body.dataset.camp; m.innerHTML = ''; meta.content = '#35522c'; return; }
    R.setProperty('--sea', c.colors.background); R.setProperty('--deep', c.colors.panel); R.setProperty('--foam', c.colors.text); R.setProperty('--sun', c.colors.accent);
    document.body.dataset.camp = c.id; m.innerHTML = S.mood(c.mood); meta.content = c.colors.background;
  }

  /* ---------- Waldkarte ---------- */
  const STAR = 'M0-9 2.700-3 9-2.300 4.300 2.100 5.600 8.500 0 5.300-5.600 8.500-4.300 2.100-9-2.300-2.700-3Z';
  const stars = (n, k, x, y, gap) => [0, 1, 2].map(i => `<path d="${STAR}" transform="translate(${x + (i - 1) * gap} ${y}) scale(${k})" fill="${i < n ? '#ffd45e' : '#00000055'}" stroke="${i < n ? '#8a5a00' : '#ffffff66'}" stroke-width="1"/>`).join('');
  const starRow = n => `<svg class="k-stars" viewBox="0 0 96 28" role="img" aria-label="${n} von 3 Sternen">${stars(n, 1.35, 48, 14, 31)}</svg>`;
  function mapSvg() {
    const L = chapters(), now = Math.min(openTo(), L.length - 1), r = S.rnd('karte'), P = L.map(c => c.map);
    const [gd, gu] = S.grad([[0, '#16260f'], [0.55, '#2d4a1c'], [1, '#4a3a16']]);
    const blobs = L.map(c => { const [d, u] = S.soft(c.colors.background, 1); return d + `<circle cx="${c.map[0]}" cy="${c.map[1]}" r="112" fill="${u}"/>`; }).join('');
    const tree = (x, y, k) => `<path d="M${x} ${y}l${-9 * k} ${20 * k}h${18 * k}ZM${x} ${y + 11 * k}l${-12 * k} ${22 * k}h${24 * k}Z" fill="#0f1c0a" opacity=".75"/>`;
    const trees = Array.from({ length: 90 }, () => [r() * 360, r() * 580, 0.6 + r() * 0.7]).filter(([x, y]) => P.every(([a, b]) => Math.hypot(a - x, b - y - 24) > 62)).sort((a, b) => a[1] - b[1]).map(t => tree(t[0].toFixed(0), t[1].toFixed(0), +t[2].toFixed(2))).join('');
    const C = []; // glatter Pfad durch alle Stationen
    for (let i = 0; i + 1 < P.length; i++) { const a = P[i - 1] || P[i], b = P[i], c = P[i + 1], d = P[i + 2] || c, q = 0.19; C.push(`M${b[0]} ${b[1]}C${b[0] + (c[0] - a[0]) * q} ${b[1] + (c[1] - a[1]) * q} ${c[0] - (d[0] - b[0]) * q} ${c[1] - (d[1] - b[1]) * q} ${c[0]} ${c[1]}`); }
    const path = C.map((d, i) => `<path d="${d}" fill="none" stroke="#1a1208" stroke-width="15" stroke-linecap="round" opacity=".5"/><path d="${d}" fill="none" stroke="${i < now ? '#d9a85a' : '#6f5a34'}" stroke-width="10" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#2a1809" stroke-width="3" stroke-linecap="round" stroke-dasharray=".1 11" opacity="${i < now ? 0.8 : 0.35}"/>`).join('');
    const spots = L.map((c, i) => {
      const o = of(c.id), openNow = i <= now && !c.soon, t = `${say(c.name)}, Kapitel ${i + 1}, ${c.soon ? 'kommt noch' : openNow ? o.stars + ' von 3 Sternen' : 'noch gesperrt'}`;
      return `<g class="k-spot ${openNow ? '' : 'shut'} ${sel === c.id ? 'sel' : ''} ${i === now && openNow ? 'now' : ''}" data-k="spot" data-id="${c.id}" role="button" tabindex="0" aria-label="${esc(t)}" transform="translate(${c.map[0]} ${c.map[1]})"><circle r="40" fill="#000" opacity="0"/><circle class="ring" r="33" fill="none" stroke="${c.colors.accent}" stroke-width="3"/><circle r="28" fill="${c.colors.panel}" stroke="${openNow ? c.colors.accent : '#ffffff55'}" stroke-width="3.500"/><g ${openNow ? '' : 'opacity=".45"'}>${S.ICONS[c.icon] || S.ICONS.leaf}</g>${openNow ? '' : `<g transform="translate(20 -20)" color="#fff"><circle r="12" fill="#2a2a22" stroke="#ffffff88"/><g transform="scale(.62)">${S.ICONS.lock}</g></g>`}${openNow ? stars(o.stars, 0.95, 0, 39, 18) : ''}</g>`;
    }).join('');
    const h = L[now] && !L[now].soon ? L[now].map : (L[Math.max(0, now - 1)] || L[0]).map, side = h[0] > 180 ? -1 : 1;
    return `<svg class="k-map" viewBox="0 0 360 560" role="group" aria-label="Waldkarte">${gd}<rect x="-700" y="-300" width="1760" height="1160" fill="${gu}"/>${blobs}${trees}${path}${spots}<g transform="translate(${h[0] + side * 52} ${h[1] + 26}) scale(${0.62 * -side} .62)" pointer-events="none"><g class="sz-breathe">${S.WHO.ameise('happy')}</g></g></svg>`;
  }
  function card() {
    const L = chapters(), i = L.findIndex(c => c.id === sel), c = L[i]; if (!c) return '';
    const o = of(c.id), now = openTo(), g = saved();
    if (c.soon) return `<div class="k-card"><b>${i + 1} ${esc(say(c.name))}</b><p>Dieses Kapitel kommt noch.</p></div>`;
    if (i > now) return `<div class="k-card"><b>${i + 1} ${esc(say(c.name))}</b><p>Gewinne zuerst „${esc(say(L[i - 1].name))}“.</p></div>`;
    const seen = (o.seen & 1 && (c.before || []).length) || (o.stars && (c.after || []).length);
    return `<div class="k-card" style="--a:${c.colors.accent}"><div class="k-head"><b>${i + 1} ${esc(say(c.name))}</b>${starRow(o.stars)}</div>
      <p>Ziel: <b>${c.goals[0]}</b> Punkte, mehr Sterne ab ${c.goals[1]} und ${c.goals[2]}.${c.beat ? ' Und du musst besser sein als der Gegner.' : ''}${o.best ? ` Bestwert: ${o.best}` : ''}</p>
      <div class="acts">${seen ? `<button class="btn" data-k="story" data-id="${c.id}">Geschichte</button>` : ''}<button class="btn go" data-k="play" data-id="${c.id}">${g && g.camp.id === c.id ? 'Weiterspielen' : o.stars ? 'Nochmal spielen' : 'Spielen'}</button></div></div>`;
  }
  function map(id) {
    ctx.leave(); paint(null); film = null; stopFilm(); document.body.dataset.k = 'map';
    if (!data) { app.className = ''; app.innerHTML = `<div class="home"><h1>Kampagne</h1><p>${errors.length ? errors.map(esc).join('<br>') : 'Lädt …'}</p><button class="btn" data-k="leave" style="flex:none">Startseite</button></div>`; if (!errors.length) sync().then(() => { if (document.body.dataset.k === 'map') map(id); }); return; }
    const L = chapters(), n = openTo(), run = saved(); sel = id || sel || (run && run.camp.id) || (L[Math.min(n, L.length - 1)].soon && n ? L[n - 1] : L[Math.min(n, L.length - 1)]).id;
    app.className = ''; app.innerHTML = `<div class="k-view"><header class="k-top"><button class="btn sm" data-k="leave">‹ Start</button><h1>${esc(say(data.K.name || 'Kampagne'))}</h1><button class="btn sm" data-k="data" aria-label="Fortschritt: ${starSum()} von ${starMax()} Sternen">★ ${starSum()}/${starMax()}</button></header>${mapSvg()}<div class="k-cards" aria-live="polite">${card()}</div>${errors.length ? `<p class="fine">${errors.map(esc).join('<br>')}</p>` : ''}</div>`;
    app.scrollTop = 0;
  }

  /* ---------- Cartoons ---------- */
  const stopFilm = () => { const e = document.getElementById('cine'); if (e) e.remove(); };
  function show(c, frames, then, last) { film = { c, frames, i: 0, then, last }; frame(); }
  function frame() {
    const f = film, s = f.frames[f.i], end = f.i === f.frames.length - 1, C = f.c.colors;
    stopFilm();
    const d = document.createElement('div'); d.id = 'cine'; d.className = s.demos ? 'how' : ''; d.dataset.k = 'next'; d.style.cssText = `--bg:${C.background};--panel:${C.panel};--a:${C.accent};--t:${C.text}`;
    const dots = `<span class="dots" aria-hidden="true">${f.frames.map((_, i) => `<i class="${i === f.i ? 'on' : ''}"></i>`).join('')}</span>`;
    d.innerHTML = s.demos ? `<div class="how-box"><h2>${esc(say(f.c.name))}</h2>${s.demos.map(x => `<div class="how-row">${(S.DEMOS[x.demo] || (() => ''))()}<p>${esc(say(x.text))}</p></div>`).join('')}<p class="how-goal">${starRow(1)}<span>Ziel: <b>${f.c.goals[0]} Punkte</b>${f.c.beat ? ' und Platz 1' : ''}</span></p></div><div class="cap"><div class="cap-row"><span></span><button class="btn go" data-k="next">${f.last}</button></div></div>`
      : `<div class="pic">${S.picture(s)}</div><div class="cap"><p aria-live="polite">${esc(say(s.text))}</p><div class="cap-row"><button class="btn" data-k="skip">Überspringen</button>${dots}<button class="btn go" data-k="next">${end ? f.last : 'Weiter'}</button></div></div>`;
    document.body.append(d); const b = d.querySelector('.go'); if (b) b.focus({ preventScroll: true });
  }
  const how = c => ((c.intro || []).length ? [{ demos: c.intro }] : []);
  function step() { if (!film) return; if (++film.i < film.frames.length) { WKSound.play('pick', 0.2); return frame(); } finish(); }
  function finish() { const f = film; film = null; stopFilm(); if (f && f.then) f.then(); }
  function skip() { // überspringt die Bilder, nicht aber die neue Regel
    if (!film) return; const k = film.frames.findIndex((s, i) => i > film.i && s.demos); if (k > 0) { film.i = k; frame(); } else finish();
  }

  /* ---------- Spielen ---------- */
  function play(id, help) {
    const c = chapter(id), g = saved(); if (!c || c.soon || chapters().indexOf(c) > openTo()) return;
    if (g && g.camp.id === id && !help) return enter(g);
    const o = of(id), first = !(o.seen & 1), F = first ? [...(c.before || []), ...how(c)] : [];
    const go = () => { put(id, { seen: of(id).seen | 1 }); begin(c, help); };
    if (F.length) show(c, F, go, 'Los geht’s'); else go();
  }
  function begin(c, help) {
    const n = c.opponents || 0, g = WK.newGame(n, board(c), n ? Math.floor(Math.random() * (n + 1)) : 0);
    g.level = c.level || WK.levelOf(g.board); g.camp = { id: c.id, goals: c.goals, beat: !!(n && c.beat) };
    const N = data.K.names || {}; ['emsa', 'toni', 'krabbel'].forEach((k, i) => { if (g.players[i + 1] && N[k]) g.players[i + 1].name = N[k]; });
    if (help) { g.camp.help = true; for (const [k, v] of Object.entries(c.help || { reroll: 2 })) { const q = { reroll: 'r', extra: 'x', return: 'b', shift: 'h' }[k]; if (q) g.players[0][q] += v; } }
    enter(g);
  }
  function enter(g) { delete document.body.dataset.k; paint(chapter(g.camp.id)); ctx.playCamp(g); }
  const rate = (g, t) => { const P = g.players.map(p => score(g.board, p).total); return (g.camp.beat && P.slice(1).some(x => x > t)) ? 0 : g.camp.goals.filter(x => t >= x).length; };
  /* Zielleiste im Spiel: Füllstand und drei Sterne */
  function goal(g) {
    const t = score(g.board, g.players[0]).total, G = g.camp.goals, X = [[0, 0], [G[0], 52], [G[1], 74], [G[2], 95]]; // Sterne in festem Abstand, damit sie sich nie überdecken
    const w = x => { for (let i = 1; i < 4; i++) if (x <= X[i][0]) return (X[i - 1][1] + (x - X[i - 1][0]) / Math.max(1, X[i][0] - X[i - 1][0]) * (X[i][1] - X[i - 1][1])).toFixed(1); return 100; };
    return `<div class="who k-goal" role="img" aria-label="${t} Punkte, Ziel ${G[0]}, Sterne bei ${G.join(', ')}"><div class="k-bar"><u style="width:${w(t)}%"></u>${G.map((x, i) => `<i style="left:${X[i + 1][1]}%" class="${t >= x ? 'on' : ''}"><svg viewBox="-10 -10 20 20"><path d="${STAR}"/></svg><em>${x}</em></i>`).join('')}</div></div>`;
  }
  function result(g) {
    const c = chapter(g.camp.id), t = score(g.board, g.players[0]).total, n = rate(g, t), o = of(c.id);
    if (!g.camp.counted) { g.camp.counted = true; save(GAME, null); put(c.id, n ? { stars: Math.max(o.stars, n), best: Math.max(o.best, t), lost: 0 } : { lost: o.lost + 1, best: Math.max(o.best, t) }); g.camp.newAfter = n && !(o.seen & 2); g.camp.more = n > o.stars && o.stars > 0; }
    const q = of(c.id), i = chapters().indexOf(c), nx = chapters()[i + 1], next = n && !(q.seen & 2 && !g.camp.newAfter);
    const lead = g.camp.beat && t >= g.camp.goals[0] && !n ? g.players.slice(1).sort((a, b) => score(g.board, b).total - score(g.board, a).total)[0] : null;
    open(`<div class="k-res">${starRow(n)}<h2>${n ? 'Kapitel geschafft!' : lead ? `${esc(lead.name)} war besser` : `Noch ${Math.max(1, g.camp.goals[0] - t)} ${g.camp.goals[0] - t === 1 ? 'Punkt' : 'Punkte'} gefehlt`}</h2><p><b>${t} Punkte</b>${n ? (n < 3 ? `, der nächste Stern kommt bei ${g.camp.goals[n]}` : ', alle Sterne geholt') : lead ? `, ${esc(lead.name)} hat ${score(g.board, lead).total}` : `, das Ziel ist ${g.camp.goals[0]}`}.${n && g.camp.beat ? ` ${esc(g.players[1].name)} hat ${score(g.board, g.players[1]).total}.` : ''}</p>
      <table>${g.board.areas.map(a => `<tr><td>${esc(a.name)}</td><td>${score(g.board, g.players[0]).areas[a.id]}</td></tr>`).join('')}</table>
      ${!n && q.lost >= 3 && c.help !== null ? `<p class="k-help">Kleine Hilfe gefällig? Dann startest du mit ${Object.entries(c.help || { reroll: 2 }).map(([k, v]) => `${v}× ${{ reroll: 'Nachwürfeln', extra: 'Extrawürfel', return: 'Rückholen', shift: 'Zahl ±1' }[k] || k}`).join(' und ')}.</p><button class="btn go" data-k="help" data-id="${c.id}">Mit Hilfe versuchen</button>` : ''}
      ${next ? `<button class="btn go" data-k="after" data-id="${c.id}">Weiter${nx && !nx.soon ? '' : ' in der Geschichte'}</button>` : ''}<button class="btn ${n || q.lost >= 3 ? '' : 'go'}" data-k="again" data-id="${c.id}">Nochmal</button><button class="btn" data-k="map">Zur Karte</button></div>`);
  }
  function after(id) {
    const c = chapter(id), L = chapters(), nx = L[L.indexOf(c) + 1]; close(); put(id, { seen: of(id).seen | 2 });
    const go = () => map(nx ? nx.id : id); if ((c.after || []).length) show(c, c.after, go, 'Zur Karte'); else go();
  }
  function story(id) { const c = chapter(id), o = of(id); show(c, [...(c.before || []), ...how(c), ...(o.stars ? c.after || [] : [])], () => map(id), 'Fertig'); }

  /* ---------- Fortschritt sichern ---------- */
  function manage() {
    open(`<h2>Fortschritt</h2><p>${starSum()} von ${starMax()} Sternen. Gespeichert wird nur auf diesem Gerät.</p><button class="btn go" data-k="export">Sichern als Datei</button><label class="btn file">Datei laden<input type="file" id="kfile" accept=".json,application/json,text/plain"></label><button class="btn" data-k="askreset">Zurücksetzen</button><button class="btn" data-do="close">Schließen</button>`);
  }
  async function exportState() {
    const f = new File([JSON.stringify({ format: 'wuerfelameise-fortschritt', version: 1, done: state().done }, null, 1) + '\n'], 'Wuerfelameise Kampagne.json', { type: 'application/json' });
    if (/iPhone|iPad|Android/.test(navigator.userAgent) && navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
  function importState(text) {
    let o; try { o = JSON.parse(text.replace(/^\uFEFF/, '')); } catch (e) { o = null; }
    if (!isO(o) || o.format !== 'wuerfelameise-fortschritt' || !isO(o.done)) return open('<h2>Laden nicht möglich</h2><p>Das ist keine Fortschritt-Datei der Würfelameise.</p><button class="btn go" data-k="data">Zurück</button>');
    const int = (v, hi) => (Number.isInteger(v) ? Math.max(0, Math.min(hi, v)) : 0), done = {};
    for (const [k, v] of Object.entries(o.done)) if (/^[a-z0-9][a-z0-9_-]{0,29}$/.test(k) && isO(v)) done[k] = { stars: int(v.stars, 3), best: int(v.best, 9999), lost: int(v.lost, 999), seen: int(v.seen, 3) };
    save(STATE, { v: 1, done }); save(GAME, null); sel = null; close(); map();
  }

  const K = {
    map() { close(); map(); }, leave() { delete document.body.dataset.k; paint(null); ctx.back(); },
    spot(d) { sel = d.id; map(d.id); const e = app.querySelector(`[data-k=spot][data-id="${d.id}"]`); if (e) e.focus({ preventScroll: true }); },
    play(d) { play(d.id); }, again(d) { close(); begin(chapter(d.id)); }, help(d) { close(); begin(chapter(d.id), true); }, story(d) { story(d.id); }, after(d) { after(d.id); }, next: step, skip,
    data: manage, export: exportState, askreset() { open('<h2>Fortschritt löschen?</h2><p>Alle Sterne und freigeschalteten Kapitel gehen verloren. Das freie Spiel bleibt, wie es ist.</p><button class="btn go" data-k="data">Behalten</button><button class="btn" data-k="reset">Löschen</button>'); },
    reset() { save(STATE, null); save(GAME, null); sel = null; close(); map(); }, rules(d) { close(); show(chapter(d.id), how(chapter(d.id)), () => {}, 'Weiter'); }
  };
  document.addEventListener('click', e => { const t = e.target.closest('[data-k]'); if (!t || t === document.body || !K[t.dataset.k] || e.target.closest('.file')) return; e.preventDefault(); K[t.dataset.k](t.dataset); });
  document.addEventListener('keydown', e => {
    if (film && (e.key === 'Escape')) return skip();
    if (film && e.key === 'ArrowRight') return step();
    if ((e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('g[data-k]')) { e.preventDefault(); K.spot(e.target.closest('g[data-k]').dataset); }
  });
  document.addEventListener('change', e => { if (e.target.id !== 'kfile') return; const f = e.target.files[0]; if (f && f.size < 200000) f.text().then(importState); else if (f) importState(''); });
  const button = () => { const n = starSum(), g = saved(); return `<button class="btn k-open" data-k="map"><svg viewBox="-20 -20 40 40" aria-hidden="true">${S.ICONS.hill}</svg><span><b>Kampagne</b><small>${g ? `Partie läuft: ${esc(say(chapter(g.camp.id).name))}` : n ? `${n} von ${starMax()} Sternen` : data && data.K.name ? esc(say(data.K.name)) : 'Die Geschichte'}</small></span></button>`; };
  return { sync, boards, goal, result, map, paint, enter, saved, button, hasHow: g => how(chapter(g.camp.id) || {}).length > 0, GAME, verify };
};
