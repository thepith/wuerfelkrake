# Kampagne selbst ergänzen

Die Story-Kampagne steht in [`kampagne/kampagne.json`](../kampagne/kampagne.json), die Spielblätter der Kapitel liegen daneben im selben Ordner. Nach einem Push holt die App den neuen Stand selbst. Offline gilt der zuletzt geladene.

## Namen der Figuren

Alle Namen stehen genau einmal, ganz oben unter `names`. Texte nennen Figuren nur mit ihrer Kennung in geschweiften Klammern, zum Beispiel `"{ameise} winkt."` Die Kennungen links bleiben immer gleich, denn sie gehören zu den Zeichnungen. Ändern lässt sich nur der Name rechts.

```
"names": { "ameise": "Lilly", "blattlaus": "Perli" }
```

## Ein Kapitel

| Feld | Bedeutung |
|---|---|
| `id` | Kennung aus `a`–`z`, `0`–`9`, `-`, `_`. Darunter wird der Fortschritt gespeichert, also später nicht mehr ändern. |
| `name` | Überschrift |
| `sheet` | Dateiname des Blatts, z. B. `"3-weide.json"`. Aufbau wie in [blatt-format.md](blatt-format.md), im Editor baubar. |
| `icon` | Zeichen auf der Karte: `hill`, `fog`, `leaf`, `stones`, `storm`, `wind`, `pond`, `rainbow`, `night`, `home` |
| `map` | Platz auf der Waldkarte: `[x, y]`, x 40–320, y 50–510. Der Pfad folgt der Reihenfolge der Kapitel. |
| `colors` | `background`, `panel`, `accent`, `text` als `#rrggbb` |
| `mood` | Stimmung im Spiel: Liste aus `dust`, `fog`, `drip`, `rays`, `clouds`, `rain`, `gust` |
| `goals` | Punkte für 1, 2 und 3 Sterne. Der erste Stern gewinnt das Kapitel. |
| `opponents`, `level`, `beat` | freiwillig: Zahl der Computergegner (1–3), ihre Stärke (`easy` bis `expert`), und ob man sie auch schlagen muss (`true`, Gleichstand genügt) |
| `help` | Hilfe nach 3 Niederlagen: `reroll`, `extra`, `return`, `shift` mit Anzahl, oder `null` für keine |
| `intro` | neue Regeln vor dem ersten Spiel: Liste aus `{ "demo": …, "text": … }`. `demo` ist `pick`, `tray`, `row`, `up`, `reroll`, `collect`, `extra`, `skip`, `free`, `pairs`, `treasure`, `lanes`, `shift`, `regions`, `back`, `stop`, `bridge`, `choice` oder `down`. |
| `before`, `after` | Bilder vor und nach dem Kapitel |
| `soon` | `true`: Kapitel erscheint auf der Karte, ist aber noch nicht spielbar. Dann genügen `id`, `name`, `icon`, `map`, `colors`. |

## Ein Bild

```
{
  "place": "hill", "fx": ["dust"],
  "cast": [{ "who": "ameise", "x": 70, "y": 87, "size": 1.2, "mood": "happy", "do": "wave" }],
  "props": [{ "what": "die", "x": 88, "y": 88, "value": 5 }],
  "text": "Höchstens ein bis zwei kurze Sätze."
}
```

- `place`: `hill` (Ameisenhaufen), `nest` (Kammer im Bau), `trail` (Waldweg), `fog` (Nebelwiese), `dew` (Tautropfen), `clearing` (Lichtung), `pasture` (Blattlausweide), `brook` (Bach, mit `"dark": true` kurz vor dem Gewitter), `stump` (Baumstumpf im Gewitter), `cave` (trocken im Stumpf), `sky` (hoch im Wind), `pond` (Teich), `rainbow` (Regenbogen, mit `"earth": true` liegt Lehmerde da), `dusk` (Sonnenuntergang)
- `fx`: `dust`, `fog`, `drip`, `rays`, `clouds` (dunkle Wolken mit Blitz), `rain`, `gust` (Windböen)
- `who`: `ameise`, `assel`, `blattlaus`, `laus`, `schnecke`, `wasserlaeufer`, `emsa`, `toni`, `krabbel`
- `mood`: `happy`, `worried`, `wow`, `sleepy`
- `do`: `hop`, `walk`, `wave`, `cheer`, `shake` oder weglassen
- `what`: `die`, `bundle`, `honey`, `umbrella`, `flyleaf`, `splash`, `earth`, `arrow`, `feelers`, `thought` (Gedankenblase, `show` nennt den Inhalt)
- `x` und `y` sind Prozent der Bildfläche, `y` ist die Stelle der Füße. `size` vergrößert, `flip: true` spiegelt, `back: true` stellt ein Requisit hinter die Figuren.

## Punkteziele finden

`node test/kampagne-werte.js kampagne/1-bau.json 400` spielt das Blatt mit jeder Stufe und zeigt, mit welcher Punktzahl wie viel Prozent gewinnen. Richtwert ist die Siegquote der Stufe Mittel für den ersten Stern. Der zweite Stern entspricht etwa einer mittleren Partie von Schwer, der dritte einer guten von Profi.

`node test/kampagne.js` prüft danach die ganze Kampagne. Neue Blattdateien bitte auch in die Liste `FILES` in `sw.js` eintragen, damit sie sofort offline da sind.
