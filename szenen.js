/* Würfelameise – Bilder der Kampagne: Orte, Figuren, Requisiten und Stimmungen als SVG.
   Bildfläche 360 × 520. Angaben x und y einer Szene sind Prozent der Bildfläche, y ist die Stelle der Füße. */
window.WKScenes = (function () {
  'use strict';
  const W = 360, H = 520; let uid = 0;
  const rnd = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return WK.rngOf(h); };
  const box = f => `<rect width="${W}" height="${H}" fill="${f}"/>`;
  /* Verlauf: senkrecht, oder mit at = [x, y, Radius] als Lichtschein. Liefert [Definition, Verweis] */
  function grad(stops, at) {
    const id = 'sz' + (++uid), S = stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a === undefined ? 1 : a}"/>`).join('');
    return [at ? `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${at[0]}" cy="${at[1]}" r="${at[2]}">${S}</radialGradient>` : `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${S}</linearGradient>`, `url(#${id})`];
  }
  const sky = S => { const [d, u] = grad(S); return d + box(u); };
  const glow = (c, x, y, r, cls, mid) => { const [d, u] = grad([[0, '#fffbe0', 1], [0.25, c, 0.8], [0.55, c, mid === undefined ? 0.28 : mid], [1, c, 0]], [x, y, r]); return d + `<g class="${cls || 'sz-pulse'}">${box(u)}</g>`; };
  const soft = (c, a) => { const id = 'sz' + (++uid); return [`<radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity="${a}"/><stop offset=".55" stop-color="${c}" stop-opacity="${a * 0.55}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`, `url(#${id})`]; };
  function bokeh(r, cs, n, y0, y1) { const P = cs.map(c => soft(c, 0.6)); return P.map(p => p[0]).join('') + Array.from({ length: n }, () => `<circle cx="${(r() * W).toFixed(0)}" cy="${(y0 + r() * (y1 - y0)).toFixed(0)}" r="${(9 + r() * 24).toFixed(0)}" fill="${P[Math.floor(r() * P.length)][1]}"/>`).join(''); }
  const grass = (r, x0, x1, step, y, h, c, w) => { let s = ''; for (let x = x0; x < x1; x += step) { const k = (r() - 0.5) * 34, t = h * (0.65 + r() * 0.5); s += `M${x - w / 2} ${y}Q${x} ${(y - t * 0.6).toFixed(0)} ${(x + k).toFixed(0)} ${(y - t).toFixed(0)}Q${x + w * 0.8} ${(y - t * 0.5).toFixed(0)} ${x + w / 2} ${y}Z`; } return `<path d="${s}" fill="${c}"/>`; };
  function needles(r, xm, half, top, base, n, cs) { // Nadelhaufen, je Farbe ein Pfad
    const D = cs.map(() => '');
    for (let k = 0; k < n;) { const y = top + r() * (base - top), x = xm + (r() * 2 - 1) * half; if (Math.abs(x - xm) > half * Math.pow((y - top + 10) / (base - top + 10), 0.85)) continue; k++; const dx = (r() - 0.5) * 46, dy = (r() - 0.5) * 22; D[Math.floor(r() * cs.length)] += `M${x.toFixed(0)} ${y.toFixed(0)}q${(dx / 2 + 4).toFixed(0)} ${(dy / 2 - 6).toFixed(0)} ${dx.toFixed(0)} ${dy.toFixed(0)}`; }
    return D.map((d, i) => `<path d="${d}" stroke="${cs[i]}" stroke-width="${3.4 + i % 3}" stroke-linecap="round" fill="none"/>`).join('');
  }
  const drop = (x, y, r, u) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${u}" stroke="#f1ecff" stroke-width="1.2"/><path d="M${x - r * 0.62} ${y + r * 0.3}a${r * 0.7} ${r * 0.7} 0 0 0 ${r * 0.8} ${r * 0.45}" stroke="#facf13" stroke-width="${r * 0.14}" fill="none" stroke-linecap="round" opacity=".8"/><circle cx="${x - r * 0.32}" cy="${y - r * 0.36}" r="${r * 0.22}" fill="#fff"/>`;
  const stem = (x, y, q, r, u) => `<path d="M${x} ${H}Q${x + q * 0.1} ${y + 90} ${x + q} ${y - r}" stroke="#7a3f1e" stroke-width="4.5" fill="none"/>${drop(x + q, y, r, u)}`;
  const dewFill = () => { const id = 'sz' + (++uid); return [`<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".55" stop-color="#c9c1ee" stop-opacity=".5"/><stop offset="1" stop-color="#6e66a8" stop-opacity=".8"/></linearGradient>`, `url(#${id})`]; };
  const violet = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0-4C-26-34-44-8-22 4-40 22-14 38 0 14 14 38 40 22 22 4 44-8 26-34 0-4Z" fill="#8a70d6"/><path d="M0-2C-12-14-20-4-10 4M0-2C12-14 20-4 10 4" stroke="#5f48ab" stroke-width="2" fill="none"/><circle r="5.5" cy="4" fill="#facf13"/></g>`;

  const PLACES = {
    hill(r) { // Ameisenhaufen am Morgen
      return sky([[0, '#182208'], [0.45, '#5f5418'], [0.72, '#c08a34']]) + bokeh(r, ['#7f9a2e', '#3c5414', '#d9a53c'], 26, 0, 270) + glow('#f7a131', 300, 96, 250) +
        '<path d="M0 372Q180 330 360 362V520H0Z" fill="#a8702c"/><path d="M-60 440 96 120q22-32 50 0L310 440Z" fill="#3a230c"/>' + needles(r, 122, 186, 108, 440, 520, ['#a46c2b', '#e1a256', '#7a4c1b', '#c98a3c', '#f4d697']) +
        '<ellipse cx="122" cy="330" rx="30" ry="38" fill="#120a03"/><path d="M0 424Q200 388 360 420V520H0Z" fill="#6c4818"/><path d="M0 470Q190 440 360 468V520H0Z" fill="#4a3110"/>' + grass(r, 236, 362, 9, 440, 56, '#3d5a14', 6) +
        '<path d="M0 0H150Q60 26 0 110Z" fill="#0b0b02"/><path d="M360 520V400Q318 440 296 520Z" fill="#0b0b02"/>' + grass(r, -4, 60, 12, 524, 90, '#0b0b02', 9);
    },
    nest(r) { // Kammer im Bau, Licht fällt durch ein Loch
      const [d, u] = grad([[0, '#ffe6ac', 0.85], [0.7, '#f7a131', 0.16], [1, '#f7a131', 0]]);
      return box('#2a1809') + needles(r, 180, 330, -260, 540, 300, ['#3d2610', '#4b2f14', '#331e0b', '#5b3a19']) + '<path d="M180 470C20 470 24 330 44 240 66 138 110 96 184 96S306 138 322 240C340 350 330 470 180 470Z" fill="#6f4719"/><path d="M180 452C52 452 50 330 66 250 84 160 122 120 184 120S286 160 300 250C314 346 308 452 180 452Z" fill="#8a5b22"/>' +
        d + `<path class="sz-pulse" d="M168 100H214L292 440H92Z" fill="${u}"/><path d="M160 104 172 84l10 14 14-18 10 16 14-10 2 20Z" fill="#fff3cf"/>` +
        '<path d="M186 120l-10 26 12 16-14 24 8 22M176 146l-18 10M174 186l16 12" stroke="#2a1809" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M34 430Q180 400 326 430V520H34Z" fill="#4a2d10"/><path d="M0 520V400Q40 420 64 520ZM360 520V390Q320 420 292 520Z" fill="#140b04"/>' +
        '<ellipse cx="184" cy="440" rx="30" ry="7" fill="#9ec3cf" opacity=".75"/>' + needles(r, 60, 50, 400, 470, 22, ['#a46c2b', '#c98a3c']) + needles(r, 306, 44, 400, 470, 18, ['#a46c2b', '#e1a256']);
    },
    trail(r) { // Waldweg
      const birch = (x, w) => `<path d="M${x} -4h${w}q4 220 8 400h-${w + 16}q6-200 8-400Z" fill="#d9cfb4"/>` + Array.from({ length: 11 }, (_, k) => `<path d="M${(x + r() * w * 0.5).toFixed(0)} ${(14 + k * 34 + r() * 14).toFixed(0)}q${w / 4} 7 ${w / 2} 0q-${w / 4}-7-${w / 2} 0Z" fill="#2a2218"/>`).join('');
      return sky([[0, '#0d1406'], [0.5, '#4c5a22'], [0.75, '#a9a06a']]) + bokeh(r, ['#8b9a3a', '#2c4712', '#d8c67a'], 22, 0, 300) + glow('#d8c67a', 196, 210, 210) +
        [[70, 20], [120, 14], [236, 16], [286, 22]].map(([x, w]) => `<path d="M${x} 0h${w}l6 360h-${w + 12}Z" fill="#20180a" opacity=".8"/>`).join('') + '<path d="M0 350Q180 326 360 350V520H0Z" fill="#3a4416"/><path d="M168 344Q190 340 212 344 220 390 150 430T96 520H300Q240 460 250 410T212 344Z" fill="#c29a58"/><path d="M190 346Q200 392 190 424T204 520" stroke="#e6c88c" stroke-width="7" fill="none" opacity=".45"/>' +
        birch(6, 40) + birch(322, 30) + grass(r, 40, 130, 9, 420, 46, '#54701d', 5) + grass(r, 262, 352, 9, 410, 46, '#54701d', 5) + grass(r, -4, 80, 11, 526, 120, '#0b1206', 9) + grass(r, 290, 366, 11, 526, 100, '#0b1206', 9);
    },
    fog(r) { // Nebelwiese
      const [d, u] = dewFill();
      return sky([[0, '#5b5c34'], [0.45, '#4b5a50'], [1, '#17221e']]) + bokeh(r, ['#8e87b1', '#64659f', '#686724'], 24, 20, 330) + glow('#e9dca0', 288, 76, 190) + d +
        [[30, 190, 20, 15], [74, 120, 26, 21], [112, 250, 4, 12], [300, 210, -12, 17], [338, 300, -8, 13]].map(a => stem(a[0], a[1], a[2], a[3], u)).join('') + '<path d="M0 430Q170 396 360 424V520H0Z" fill="#1b2a22"/>' + grass(r, 4, 360, 15, 446, 60, '#26392d', 6) + '<path d="M214 520Q270 430 360 420V520Z" fill="#0d1512"/>' + violet(306, 452, 1.1) + grass(r, -4, 70, 12, 526, 90, '#0d1512', 9);
    },
    dew(r) { // Tautropfen der Größe nach
      const [d, u] = dewFill();
      return sky([[0, '#6e6a3a'], [0.5, '#4a574c'], [1, '#131d19']]) + bokeh(r, ['#8e87b1', '#64659f', '#8a7a2c'], 24, 0, 380) + glow('#f0e3ad', 300, 64, 220) + d + '<path d="M-10 420Q160 372 372 150" stroke="#55301a" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M-10 417Q160 369 372 147" stroke="#a7663a" stroke-width="2.5" fill="none"/>' +
        [[44, 400, 11], [110, 370, 16], [180, 326, 22], [254, 264, 29]].map(([x, y, k], i) => `<g class="sz-swing" style="animation-delay:${-i * 0.7}s"><path d="M${x} ${y - 4}v${k * 0.9}" stroke="#a7663a" stroke-width="3"/>${drop(x, y + k * 1.8, k, u)}</g>`).join('') + '<path d="M0 520V470Q180 430 360 474V520Z" fill="#0d1512"/>' + grass(r, 0, 360, 13, 524, 84, '#0d1512', 8);
    },
    pasture(r) { // Blattlausweide auf einem großen Blatt
      const [d, u] = grad([[0, '#b4d83e'], [1, '#3d7a1a']]), [e, v] = grad([[0, '#fff3c2', 0.95], [1, '#f0a62c', 0.85]]);
      const dew = (x, y, k) => `<path d="M${x} ${y - k * 1.5}q${k} ${k} ${k * 0.9} ${k * 1.8}a${k * 0.9} ${k * 0.9} 0 0 1-${k * 1.8} 0q0-${k * 0.8} ${k * 0.9}-${k * 1.8}Z" fill="${v}"/><circle cx="${x - k * 0.3}" cy="${y + k * 0.3}" r="${k * 0.2}" fill="#fff"/>`;
      return sky([[0, '#9a9a34'], [0.45, '#4b7619'], [1, '#173409']]) + bokeh(r, ['#cfe03a', '#e2974b', '#296717'], 30, 0, 300) + glow('#dfe65a', 84, 70, 260) + d + e + '<path d="M-60 520Q-70 330 130 300T420 214Q380 440 250 540Z" fill="' + u + '"/><path d="M-40 500Q150 380 400 236" stroke="#e3f07c" stroke-width="6" fill="none"/><path d="M60 436Q90 480 84 530M130 394Q176 440 170 520M206 350Q256 396 256 470M280 304Q324 340 326 400M100 412Q92 360 120 312M190 360Q188 314 214 282M268 312Q270 280 292 256" stroke="#2f6414" stroke-width="3.4" fill="none" opacity=".75"/>' +
        [[52, 462, 9], [226, 452, 11], [304, 372, 8], [196, 318, 7], [298, 276, 9]].map(a => dew(...a)).join('') + '<path d="M360 520V408Q300 440 268 520Z" fill="#0b1c07"/><path d="M0 0H110Q40 30 0 100Z" fill="#0b1c07"/>';
    },
    brook(r, o) { // Bach mit Trittsteinen
      const [d, u] = grad([[0, '#8fb3a0'], [0.4, '#3f6f6c'], [1, '#14302f']]), dark = o && o.dark;
      const stone = (x, y, k) => `<ellipse cx="${x}" cy="${y + 9 * k}" rx="${44 * k}" ry="${13 * k}" fill="#0c2220" opacity=".55"/><path d="M${x - 40 * k} ${y}q${6 * k}-${18 * k} ${40 * k}-${18 * k}t${40 * k} ${18 * k}q-${4 * k} ${14 * k}-${40 * k} ${14 * k}t-${40 * k}-${14 * k}Z" fill="#6f6a5c"/><path d="M${x - 34 * k} ${y - 2 * k}q${8 * k}-${13 * k} ${34 * k}-${13 * k}t${33 * k} ${12 * k}q-${30 * k} ${8 * k}-${67 * k} ${k}Z" fill="#b5ab90"/><path d="M${x - 50 * k} ${y + 13 * k}q${50 * k} ${10 * k} ${100 * k} 0" stroke="#dff2ea" stroke-width="2" fill="none" opacity=".6"/>`;
      return (dark ? sky([[0, '#26242e'], [0.5, '#565462'], [1, '#2c3a36']]) + bokeh(r, ['#565462', '#3a3846'], 18, 0, 200) + glow('#a79cc8', 300, 40, 170) : sky([[0, '#2c4712'], [0.4, '#8a8f3c'], [1, '#33560f']]) + bokeh(r, ['#cfe03a', '#d8c67a', '#2c4712'], 24, 0, 210) + glow('#f0e3ad', 284, 90, 200)) +
        '<path d="M0 232Q120 206 230 220T360 212V300H0Z" fill="' + (dark ? '#2d3a22' : '#4f7d1e') + '"/>' + grass(r, 0, 360, 9, 244, 46, dark ? '#25321b' : '#5f8f26', 5) + d + `<path d="M0 250Q160 226 360 244V470Q200 500 0 462Z" fill="${u}"/>` + (dark ? '<path d="M0 250Q160 226 360 244V470Q200 500 0 462Z" fill="#14121c" opacity=".38"/>' : '') +
        [[20, 284, 90], [190, 268, 70], [250, 318, 100], [30, 356, 70], [180, 404, 110], [20, 430, 100], [286, 372, 60]].map(([x, y, q], i) => `<path class="sz-drift" style="animation-delay:${-i * 2}s;animation-duration:${9 + i}s" d="M${x} ${y}q${q / 4}-5 ${q / 2} 0t${q / 2} 0" stroke="#e3f4ec" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".5"/>`).join('') +
        stone(292, 276, 0.62) + stone(214, 306, 0.78) + stone(136, 348, 0.95) + stone(214, 402, 1.15) + '<path d="M0 456Q180 498 360 462V520H0Z" fill="#33260f"/>' + grass(r, 0, 90, 10, 526, 92, '#0b1206', 9) + grass(r, 290, 366, 11, 526, 104, '#0b1206', 9);
    },
    clearing(r) { // Nebel reißt auf, großes Blatt im Vordergrund
      return sky([[0, '#8fa04a'], [0.5, '#9fae5e'], [1, '#31521a']]) + bokeh(r, ['#cfe03a', '#f6e9a0', '#5f8a24'], 24, 0, 320) + glow('#fde58a', 92, 100, 270) + '<path d="M0 400Q180 356 360 390V520H0Z" fill="#4f7d1e"/>' + grass(r, 0, 360, 11, 420, 54, '#5f8f26', 6) +
        '<path d="M0 450Q180 420 360 452V520H0Z" fill="#33560f"/><g class="sz-swing" style="transform-origin:360px 520px"><path d="M372 520Q210 470 214 300 320 290 372 400Z" fill="#79ad2a"/><path d="M372 520Q300 420 214 300M262 364l52-14M292 408l60-16M258 358l-20 40M290 404l-22 56" stroke="#33560f" stroke-width="4" fill="none" stroke-linecap="round"/></g>' + grass(r, -4, 90, 12, 526, 90, '#12220a', 9);
    }
  };

  /* ---------- Figuren: Füße bei 0/0 ---------- */
  const MOUTH = { happy: 'M-7-45q8 7 16 0', worried: 'M-6-41q7-6 14 0', wow: '', sleepy: 'M-5-43h11' };
  function eyes(L, mood, big) {
    return L.map(([x, y, r]) => `<g class="sz-blink"><circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${x + r * 0.26}" cy="${y + (mood === 'wow' ? 0 : r * 0.12)}" r="${r * (mood === 'wow' ? 0.4 : 0.5)}" fill="#1f2a17"/></g>${mood === 'sleepy' ? `<path d="M${x - r} ${y}a${r} ${r} 0 0 1 ${2 * r} 0Z" fill="${big}"/>` : mood === 'worried' ? `<path d="M${x - r} ${y - r - (x < 4 ? 1 : 4)}l${2 * r} ${x < 4 ? -4 : 4}" stroke="#1f2a17" stroke-width="2.4" stroke-linecap="round"/>` : ''}`).join('');
  }
  const ant = (band, body, dark) => (mood, act) => {
    const up = act === 'wave' || act === 'cheer';
    return `<g fill="none" stroke="${dark}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="${act === 'cheer' ? 'M-10-28-28-44-34-66' : 'M-10-28-26-34-38-22'}"/><path class="${up ? 'sz-wave' : ''}" style="transform-origin:10px -28px" d="${up ? 'M10-28 28-44 34-66' : 'M10-28 26-34 38-22'}"/><path d="M-10-20-26-16-32 0M10-20 26-16 32 0M-7-12-13 2M7-12 13 2"/><g class="sz-feel" stroke-width="3.2"><path d="M-9-76C-13-86-20-88-26-86M9-76C13-86 20-88 26-86"/><circle cx="-27" cy="-86" r="1.8" stroke-width="3.6"/><circle cx="27" cy="-86" r="1.8" stroke-width="3.6"/></g></g><ellipse cy="-18" rx="15" ry="18" fill="${body}"/><ellipse cy="-56" rx="26" ry="22" fill="${body}"/><path d="M-23.5-66Q0-77 23.5-66L25.5-60Q0-71-25.5-60Z" fill="${band}"/><path class="sz-flag" style="transform-origin:24px -62px" d="M23-65 36-73 32-62 40-56 25-59Z" fill="${band}"/>` +
      eyes([[-9, -55, 7.5], [10, -55, 7.5]], mood, body) + (mood === 'wow' ? '<ellipse cx="1" cy="-41" rx="4" ry="5" fill="#1f2a17"/>' : `<path d="${MOUTH[mood] || MOUTH.happy}" fill="none" stroke="#1f2a17" stroke-width="2.6" stroke-linecap="round"/>`);
  };
  const WHO = {
    pippa: ant('#f4f8ea', '#c65b35', '#8a3b22'), emsa: ant('#dcb5ae', '#b8604a', '#7c3527'), toni: ant('#b5cbd2', '#96503a', '#5f2c1d'), krabbel: ant('#d8caa4', '#cf7a45', '#8f4a22'),
    broesel: mood => '<path d="M-34-4v10M-18-2v10M0-1v10M18-2v10M34-4v10" stroke="#4d5560" stroke-width="5" stroke-linecap="round" transform="translate(0 -8)"/><path d="M-50-8Q-50-64 0-64T50-8Q0 8-50-8Z" fill="#8b95a3"/><g fill="none" stroke="#5f6874" stroke-width="4"><path d="M-22-58q-9 28 0 56M2-64v66M26-58q9 28 0 54"/></g><path d="M-54-38q16-28 42-20l-4 12Z" fill="#f4cf3a"/><path d="M-60-37h20" stroke="#c9a51d" stroke-width="5" stroke-linecap="round"/><g class="sz-feel"><path d="M-46-30q-14 0-18-12" stroke="#4d5560" stroke-width="3.4" fill="none" stroke-linecap="round"/></g>' + eyes([[-36, -28, 8]], mood, '#8b95a3') + `<path d="${mood === 'worried' ? 'M-46-12q8-6 15 0' : 'M-46-15q8 6 15 0'}" stroke="#1f2a17" stroke-width="2.8" fill="none" stroke-linecap="round"/>`,
    laus: mood => WHO.perli(mood).split('#ef9a86').join('#f6c27a').split('#9a4636').join('#a3662a'), perli: mood => '<path d="M-14-12v13M0-9v11M14-12v13" stroke="#9a4636" stroke-width="3.4" stroke-linecap="round"/><g class="sz-feel"><path d="M-10-36l-10-13M8-37l9-14" stroke="#9a4636" stroke-width="3.2" stroke-linecap="round"/></g><ellipse cy="-24" rx="27" ry="19" fill="#ef9a86"/><path d="M19-18q12-3 13-12" stroke="#9a4636" stroke-width="3.2" fill="none" stroke-linecap="round"/>' + eyes([[-13, -28, 7], [3, -28, 7]], mood, '#ef9a86') + `<path d="${mood === 'worried' ? 'M-11-14q6-5 12 0' : 'M-11-17q6 5 12 0'}" stroke="#1f2a17" stroke-width="2.6" fill="none" stroke-linecap="round"/>`
  };
  const die = (c, v) => `<g class="sz-tilt"><rect x="-17" y="-36" width="34" height="34" rx="8" fill="${c || '#f08a3c'}"/>${({ 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }[v || 5]).map(p => `<circle cx="${-9.5 + 9.5 * (p % 3)}" cy="${-28.5 + 9.5 * Math.floor(p / 3)}" r="3.3" fill="#1f2a17"/>`).join('')}</g>`;
  const PROPS = {
    die: o => die(o.color, o.value),
    bundle: () => '<path d="M-30-4Q-40-40 0-44T30-4Q0 6-30-4Z" fill="#7f9a2e"/><path d="M-12-42Q0-60 12-42" stroke="#54701d" stroke-width="6" fill="none"/><path d="M-32-20Q0-10 32-20M-4-44V2" stroke="#54701d" stroke-width="4" fill="none"/><path d="M-22-46l10 8M20-50l-8 12M6-56l-2 14" stroke="#e1a256" stroke-width="4.5" stroke-linecap="round"/>',
    earth: () => '<circle cy="-22" r="40" fill="#f7a131" opacity=".25" class="sz-pulse"/><path d="M-26 0Q-36-22-16-32T14-38 30-14 22 0Z" fill="#9c5a24"/><path d="M-16-10l8-6M2-24l9 3M8-8l8-4M-10-26l5 2" stroke="#f4cf3a" stroke-width="4" stroke-linecap="round"/>',
    thought: o => `<circle cx="${o.flip ? 34 : -34}" cy="14" r="6" fill="#fffdf2"/><circle cx="${o.flip ? 24 : -24}" cy="-2" r="10" fill="#fffdf2"/><path d="M-58-50a30 30 0 0 1 44-34 34 34 0 0 1 56 8 28 28 0 0 1 8 52H-34a26 26 0 0 1-24-26Z" fill="#fffdf2"/><g transform="translate(0 -34) scale(.9)">${PROPS[o.show] ? PROPS[o.show](o) : ''}</g>`,
    feelers: () => '<g class="sz-peek"><path d="M-10 0l-10-22M8 0l10-24" stroke="#9a4636" stroke-width="4" stroke-linecap="round"/><path d="M-30 14a30 24 0 0 1 60 0Z" fill="#ef9a86"/><circle cx="-10" cy="4" r="7.5" fill="#fff"/><circle cx="9" cy="4" r="7.5" fill="#fff"/><circle cx="-11" cy="5" r="3.8" fill="#1f2a17"/><circle cx="8" cy="5" r="3.8" fill="#1f2a17"/></g>',
    honey: () => '<path d="M-26-40H26V-6Q26 2 18 2H-18Q-26 2-26-6Z" fill="#f0a62c"/><path d="M-26-40H26V-26Q16-18 8-26T-10-24-26-28Z" fill="#fff0bd"/><rect x="-30" y="-48" width="60" height="10" rx="5" fill="#a3662a"/><circle cx="-12" cy="-12" r="4" fill="#fff3c2"/>',
    arrow: () => '<path class="sz-nudge" d="M-50 0 40-46M40-46l-26 0M40-46l-12 24" stroke="#facf13" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
  };
  /* ---------- Stimmungen ---------- */
  const FX = {
    dust: r => Array.from({ length: 16 }, () => `<circle class="sz-float" style="animation-delay:${(-r() * 9).toFixed(1)}s" cx="${(r() * W).toFixed(0)}" cy="${(80 + r() * 380).toFixed(0)}" r="${(1.2 + r() * 2.4).toFixed(1)}" fill="#ffe9b0"/>`).join(''),
    fog: () => { const [d, u] = soft('#dcdbee', 0.75); return d + [[60, 210, 260, 34, 0], [300, 300, 260, 40, -7], [120, 390, 280, 36, -13], [280, 130, 220, 24, -4]].map(([x, y, a, b, t]) => `<ellipse class="sz-drift" style="animation-delay:${t}s" cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${u}"/>`).join(''); },
    drip: () => [0, -0.9].map(t => `<path class="sz-drip" style="animation-delay:${t}s" d="M182 212q-6 11 0 15 6-4 0-15Z" fill="#bfe3ee"/>`).join('') + '<ellipse class="sz-ring" cx="184" cy="440" rx="20" ry="5" fill="none" stroke="#e5f6fb" stroke-width="2"/>',
    clouds: () => { const [d, u] = soft('#1d1b25', 0.95); return d + [[40, 30, 190, 60, 0], [250, 10, 230, 62, -6], [330, 70, 130, 34, -11]].map(([x, y, a, b, t]) => `<ellipse class="sz-drift" style="animation-delay:${t}s" cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${u}"/>`).join('') + `<rect class="sz-flash" width="${W}" height="${H}" fill="#e6dcff"/>`; },
    rays: () => '<g class="sz-pulse" opacity=".35" fill="#fff6cf"><path d="M92 100 340 470 390 380ZM92 100 150 520 230 520ZM92 100-20 470-20 360Z"/></g>'
  };

  const at = (o, s) => `<g transform="translate(${(o.x === undefined ? 50 : o.x) * W / 100} ${(o.y === undefined ? 85 : o.y) * H / 100}) scale(${(o.flip ? -1 : 1) * (o.size || 1)} ${o.size || 1})">${s}</g>`;
  const figure = o => at(o, `<ellipse rx="34" ry="6" fill="#000" opacity=".32"/><g class="sz-${{ walk: 'walk', hop: 'hop', cheer: 'hop', shake: 'shake' }[o.do] || 'breathe'}">${(WHO[o.who] || WHO.pippa)(o.mood || 'happy', o.do)}</g>`);
  const picture = s => { uid = (uid + 100) % 1e6; const r = rnd(s.place + (s.text || '')); return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${(PLACES[s.place] || PLACES.hill)(r, s)}${(s.props || []).filter(p => p.back).map(p => at(p, (PROPS[p.what] || (() => ''))(p))).join('')}${(s.cast || []).map(figure).join('')}${(s.props || []).filter(p => !p.back).map(p => at(p, (PROPS[p.what] || (() => ''))(p))).join('')}${(s.fx || []).map(f => (FX[f] ? FX[f](r) : '')).join('')}</svg>`; };
  const mood = f => `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${(f || []).map(x => (FX[x] ? FX[x](rnd(x)) : '')).join('')}</svg>`;

  /* ---------- Kurze Vorführungen neuer Regeln, 300 × 84 ---------- */
  const mini = (x, y, c, v, cls, s) => `<g transform="translate(${x} ${y}) scale(${s || 1})"><g class="${cls || ''}"><rect x="-17" y="-17" width="34" height="34" rx="8.5" fill="${c}"/>${({ 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }[v]).map(p => `<circle cx="${-9 + 9 * (p % 3)}" cy="${-9 + 9 * Math.floor(p / 3)}" r="3.2" fill="#1f2a17"/>`).join('')}</g></g>`;
  const cell = (x, t, cls, w) => `<rect x="${x}" y="24" width="${w || 36}" height="36" rx="9" fill="#fff8e6"/><text x="${x + (w || 36) / 2}" y="49" text-anchor="middle" font-size="18" font-weight="800" fill="#1f2a17">${t}</text>${cls === null ? '' : `<g class="${cls || ''}"><rect x="${x}" y="24" width="${w || 36}" height="36" rx="9" fill="#1f2a17"/><text x="${x + (w || 36) / 2}" y="49" text-anchor="middle" font-size="18" font-weight="800" fill="#ffd9a8">${t}</text><path d="M${x + 5} 29l${(w || 36) - 10} 26M${x + 5} 55l${(w || 36) - 10}-26" stroke="#ffd9a8" stroke-width="1.8" opacity=".7"/></g>`}`;
  const O = '#f08a3c', Y = '#f4cf3a', G = '#52b45a', B = '#4a90e2', L = '#9a6fdc', svg = s => `<svg viewBox="0 0 300 84" aria-hidden="true">${s}</svg>`;
  const num = (x, t, cls) => `<rect x="${x}" y="24" width="36" height="36" rx="9" fill="#bfe3c1"/><text x="${x + 18}" y="49" text-anchor="middle" font-size="15" font-weight="800" fill="#1f2a17">${t === 1 || x < 120 ? '' : '▲'}</text><g class="${cls}"><rect x="${x}" y="24" width="36" height="36" rx="9" fill="#1f2a17"/><text x="${x + 18}" y="49" text-anchor="middle" font-size="18" font-weight="800" fill="#a9dcae">${t}</text></g>`;
  const DEMOS = {
    pick: () => svg(mini(40, 42, O, 4, 'dm-a') + '<path d="M72 42h38M98 32l12 10-12 10" stroke="currentColor" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' + `<rect x="126" y="14" width="140" height="56" rx="14" fill="${O}"/>` + cell(134, 2, null) + cell(178, 4, 'dm-b') + cell(222, 6, null)),
    tray: () => svg(mini(34, 42, B, 5, 'dm-a') + '<rect x="154" y="12" width="138" height="60" rx="14" fill="#e0e4cd"/>' + mini(84, 42, Y, 2, 'dm-t1') + mini(128, 42, L, 3, 'dm-t2')),
    row: () => svg(`<rect x="20" y="14" width="140" height="56" rx="14" fill="${G}"/>` + cell(28, 3, 'dm-1') + cell(72, 5, 'dm-2') + cell(116, 2, 'dm-3') + '<path d="M176 42h34M198 32l12 10-12 10" stroke="currentColor" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><g class="dm-4"><path d="M250 14l8.5 18 20 2.500-15 13.500 4 20-17.500-10-17.500 10 4-20-15-13.500 20-2.500Z" fill="#ffd45e"/></g>'),
    up: () => svg(`<rect x="56" y="14" width="188" height="56" rx="14" fill="${G}"/>` + num(66, 2, 'dm-1') + num(110, 2, 'dm-2') + num(154, 4, 'dm-3') + num(198, 6, 'dm-4')),
    collect: () => svg(mini(36, 42, Y, 4, 'dm-a') + mini(82, 42, Y, 4, 'dm-a') + '<path d="M112 42h30M130 32l12 10-12 10" stroke="currentColor" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' + `<rect x="160" y="10" width="112" height="64" rx="14" fill="${Y}"/><rect x="184" y="18" width="64" height="48" rx="14" fill="#fff8e6"/><path class="dm-2" d="M198 18h18v48h-18q-14 0-14-14V32q0-14 14-14Z" fill="#8a8f72"/><text x="216" y="50" text-anchor="middle" font-size="22" font-weight="800" fill="#1f2a17">4</text><g class="dm-4"><rect x="184" y="18" width="64" height="48" rx="14" fill="#1f2a17"/><path d="M203 43l9 9 17-20" stroke="#ffe9a8" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`),
    extra: () => svg(mini(36, 42, O, 3, '') + mini(82, 42, G, 5, '') + mini(128, 42, L, 2, '') + '<path class="dm-1" d="M16 72h40" stroke="#ffd45e" stroke-width="6" stroke-linecap="round"/><path class="dm-4" d="M108 72h40" stroke="#ffd45e" stroke-width="6" stroke-linecap="round"/><g class="dm-2"><circle cx="222" cy="42" r="27" fill="#1f2a17"/><text x="222" y="51" text-anchor="middle" font-size="25" font-weight="800" fill="#fff">+1</text></g>'),
    skip: () => svg(`<rect x="18" y="14" width="264" height="56" rx="14" fill="${B}"/>` + cell(26, 2, 'dm-1') + cell(69, 5, null) + cell(112, 3, 'dm-2') + cell(155, 6, 'dm-3') + cell(198, 1, null) + cell(241, 4, 'dm-4') + '<path class="dm-2" d="M44 22Q88-4 130 20" stroke="currentColor" stroke-width="3" fill="none" stroke-dasharray="5 5"/><path class="dm-4" d="M174 22Q216-4 258 20" stroke="currentColor" stroke-width="3" fill="none" stroke-dasharray="5 5"/>'),
    free: () => svg(`<rect x="14" y="14" width="96" height="56" rx="14" fill="${B}"/>` + cell(22, 5, 'dm-1') + cell(66, 3, 'dm-2') + `<g class="dm-3"><circle cx="146" cy="42" r="17" fill="${G}" stroke="#1f2a17" stroke-width="3"/><path d="M146 34v16M138 42h16" stroke="#1f2a17" stroke-width="4" stroke-linecap="round"/></g><rect x="182" y="14" width="100" height="56" rx="14" fill="${G}"/>` + cell(192, 4, 'dm-4') + cell(236, 6, null)),
    reroll: () => svg(mini(64, 42, O, 1, 'dm-o') + mini(112, 42, B, 2, 'dm-o') + mini(64, 42, O, 5, 'dm-n') + mini(112, 42, B, 6, 'dm-n') + '<g transform="translate(210 42)"><circle r="27" fill="#1f2a17"/><g class="dm-r"><path d="M12-7A14 14 0 1 0 14 2" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M17-17V-3H3Z" fill="#fff"/></g></g>')
  };
  /* ---------- Zeichen auf der Waldkarte ---------- */
  const ICONS = {
    hill: '<path d="M-17 13-4-13q4-5 8 0L17 13Z" fill="#a46c2b"/><path d="M-11 9l7-5M-2-5l6 4M3 8l7-3M-4 3l8 3" stroke="#f4d697" stroke-width="2.4" stroke-linecap="round"/><ellipse cy="8" rx="4" ry="5" fill="#120a03"/>',
    fog: '<circle cx="-7" cy="-5" r="7" fill="#c9c1ee"/><circle cx="8" cy="-8" r="5" fill="#efeaff"/><path d="M-15 6H11M-9 13H16" stroke="#efeaff" stroke-width="3.6" stroke-linecap="round"/>',
    leaf: '<path d="M-15 11Q-16-14 15-13 15 14-15 11Z" fill="#a8cf3a"/><path d="M-15 11 8-7" stroke="#3d6a12" stroke-width="2.6"/>', storm: '<path d="M3-17-9 3h8l-4 14L11-4H2L8-17Z" fill="#e9ddff"/>',
    stones: '<ellipse cx="-9" cy="8" rx="9" ry="6" fill="#b5ab90"/><ellipse cx="5" cy="-2" rx="7" ry="4.500" fill="#b5ab90"/><ellipse cx="14" cy="-11" rx="5" ry="3.400" fill="#b5ab90"/><path d="M-18 17q5-4 9 0t9 0 9 0 9 0M-18 0q3-3 6 0M12 6q3-3 6 0" stroke="#8fd0d8" stroke-width="2.600" fill="none" stroke-linecap="round"/>',
    rainbow: ['#ee4a22', '#ffdb00', '#52b45a', '#4a90e2'].map((c, i) => `<path d="M${-17 + i * 4} 10a${17 - i * 4} ${17 - i * 4} 0 0 1 ${34 - i * 8} 0" stroke="${c}" stroke-width="4" fill="none"/>`).join(''),
    wind: '<path d="M-16-6H4q8-1 7-6t-7-3M-16 2H11q6 1 5 7t-7 3M-12 10H0" stroke="#e4eff3" stroke-width="3.2" fill="none" stroke-linecap="round"/>', pond: [0, 72, 144, 216, 288].map(a => `<ellipse cy="-9" rx="6" ry="8" fill="#ffdb00" transform="rotate(${a})"/>`).join('') + '<circle r="5" fill="#d98a10"/>',
    night: '<path d="M6-15A15 15 0 1 0 14 9 13 13 0 0 1 6-15Z" fill="#f4f6ff"/><circle cx="9" cy="-4" r="4" fill="#c8f55a"/>', home: '<path d="M-16 1 0-14 16 1V14H-16Z" fill="#f1e8d8"/><path d="M-9 4h8v5h-8zM1 4h8v5H1zM-4-3h8v5h-8z" fill="#c9773a"/>', lock: '<rect x="-9" y="-3" width="18" height="14" rx="3.500" fill="currentColor"/><path d="M-5.500-3v-4a5.500 5.500 0 0 1 11 0v4" stroke="currentColor" stroke-width="3" fill="none"/>'
  };
  return { picture, mood, DEMOS, ICONS, PLACES, WHO, PROPS, FX, figure, rnd, soft, grad, needles, grass, bokeh };
})();
