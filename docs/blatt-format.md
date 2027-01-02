# Blattformat der Würfelameise (JSON)

Ein Spielblatt ist eine JSON-Datei. Du kannst sie im Editor der App erstellen oder von Hand schreiben und in der App unter **Blatt ändern → JSON-Datei laden** öffnen. Ein vollständiges Beispiel liegt in [`blaetter/wiese.json`](../blaetter/wiese.json).

Diese Seite beschreibt Version 1 des Formats.

**Inhalt**

1. [Kleinstes gültiges Blatt](#1-kleinstes-gültiges-blatt)
2. [Grundlagen](#2-grundlagen)
3. [Oberste Ebene](#3-oberste-ebene)
4. [Würfel](#4-würfel-dice)
5. [Runden und Geschenke](#5-runden-und-geschenke)
6. [Boni](#6-boni)
7. [Bereiche: gemeinsame Felder](#7-bereiche-gemeinsame-felder)
8. [Art `grid`: Raster](#8-art-grid-raster)
9. [Art `row`: Zahlenreihe](#9-art-row-zahlenreihe)
10. [Art `collect`: Sammlung](#10-art-collect-sammlung)
11. [Art `pyramid`: Pyramide](#11-art-pyramid-pyramide)
12. [Art `pairs`: Paare](#12-art-pairs-paare)
13. [Wertung am Ende](#13-wertung-am-ende)
14. [Ein Blatt vom Papier übertragen](#14-ein-blatt-vom-papier-übertragen)
15. [Fehlermeldungen](#15-fehlermeldungen)
16. [Speicherort und Weitergabe](#16-speicherort-und-weitergabe)
17. [Blätter über das Repo bereitstellen](#17-blätter-über-das-repo-bereitstellen)
18. [Blätter drucken](#18-blätter-drucken)

## 1. Kleinstes gültiges Blatt

```json
{
  "format": "wuerfelameise-blatt",
  "version": 1,
  "id": "mini",
  "name": "Mini",
  "dice": [
    { "id": "rot",   "name": "Rot",   "color": "#e8745f" },
    { "id": "gelb",  "name": "Gelb",  "color": "#e6bd57" },
    { "id": "gruen", "name": "Grün",  "color": "#6fcfae" },
    { "id": "blau",  "name": "Blau",  "color": "#4d9de0" },
    { "id": "grau",  "name": "Grau",  "color": "#a9b4bd" },
    { "id": "weiss", "name": "Weiß",  "color": "#ffffff", "wild": true }
  ],
  "rounds": { "1": 6, "2": 6, "3": 5, "4": 5 },
  "areas": [
    { "id": "summe", "name": "Summe", "die": "blau", "type": "row", "length": 8, "score": "sum" }
  ]
}
```

## 2. Grundlagen

- **Kennungen (`id`)** bestehen aus Kleinbuchstaben `a`–`z`, Ziffern, `-` und `_`, beginnen mit Buchstabe oder Ziffer und sind höchstens 40 Zeichen lang. Umlaute sind nur in `name` erlaubt.
- **Zahlen** sind ganze Zahlen ohne Anführungszeichen.
- **`null`** bedeutet „nichts“: kein Bonus, keine Linie oder eine Lücke im Raster.
- **Listen** mit einem Eintrag je Feld müssen genau so lang sein wie die Zahl der Felder. Felder ohne Bonus bekommen `null`.
- **Gezählt** wird von links nach rechts und im Raster von oben nach unten. Nur bei der Pyramide steht die unterste Reihe zuerst.
- JSON erlaubt keine Kommentare und kein Komma nach dem letzten Eintrag.

## 3. Oberste Ebene

| Feld | Pflicht | Bedeutung |
|---|---|---|
| `format` | ja | immer `"wuerfelameise-blatt"` |
| `version` | ja | immer `1` |
| `id` | ja | Kennung des Blatts. Bestwerte werden darunter gespeichert. Ist sie schon vergeben, hängt die App beim Laden eine Nummer an. |
| `name` | ja | angezeigter Name, höchstens 40 Zeichen |
| `dice` | ja | genau 6 Würfel, siehe Abschnitt 4 |
| `rounds` | ja | Rundenzahl je Spielerzahl, siehe Abschnitt 5 |
| `gifts` | nein | Geschenke zum Rundenbeginn, siehe Abschnitt 5 |
| `treasure` | nein | Wert der Schätze, siehe Abschnitt 6 |
| `trayFallback` | nein | `true`: Passt kein Würfel vom Tablett, darf man einen der übrigen Würfel nehmen. Standard ist `false`. |
| `level` | nein | Vorgabe für die Spielstärke der Computergegner: `"easy"` (Leicht), `"medium"` (Mittel), `"hard"` (Schwer) oder `"expert"` (Profi, Standard). In der App lässt sie sich je Blatt ändern. |
| `areas` | ja | 1 bis 8 Bereiche, siehe ab Abschnitt 7 |

## 4. Würfel (`dice`)

| Feld | Pflicht | Bedeutung |
|---|---|---|
| `id` | ja | Kennung, auf die sich Bereiche beziehen |
| `name` | ja | angezeigter Name |
| `color` | ja | Farbe als `#rrggbb`. Bereiche übernehmen die Farbe ihres Würfels. |
| `wild` | nein | `true`: Joker, darf in jedem Bereich eingesetzt werden |

Es sind immer sechsseitige Würfel. Mehrere Joker sind erlaubt, gar keiner auch.

**Standardfarben:** Alle Blätter benutzen dieselben sechs Farben, außer ein Blatt hat einen besonderen Kniff, der andere verlangt. So passen auch gedruckte Blätter zu einem üblichen Würfelsatz. Neue Blätter im Editor beginnen damit.

| Farbe | `color` |
|---|---|
| Orange | `"#f08a3c"` |
| Gelb | `"#f4cf3a"` |
| Grün | `"#52b45a"` |
| Blau | `"#4a90e2"` |
| Lila | `"#9a6fdc"` |
| Weiß (Joker) | `"#fbf7ee"` |

## 5. Runden und Geschenke

`rounds` nennt die Rundenzahl (1–12) für 1, 2, 3 und 4 Spieler. Der Mensch zählt mit, `"1"` ist also das Spiel allein.

```json
"rounds": { "1": 6, "2": 6, "3": 5, "4": 5 }
```

`gifts` verteilt zu Beginn jeder Runde Boni an alle. Der erste Eintrag gilt für Runde 1, der zweite für Runde 2 und so weiter.

**Gleich für jede Spielerzahl:**

```json
"gifts": ["reroll", null, ["reroll", "extra"]]
```

**Je Spielerzahl verschieden:**

```json
"gifts": {
  "1": ["reroll", "extra"],
  "2": ["reroll", "extra"],
  "3": [["reroll", "extra"]],
  "4": [["reroll", "extra"]]
}
```

Fehlende Runden oder Spielerzahlen bedeuten „kein Geschenk“, überzählige Einträge werden ignoriert. Freie Felder aus Geschenken lösen alle sofort zu Beginn der Runde ein, reihum und vor dem ersten Wurf. Wer beginnt, wird zu Beginn der Partie ausgelost und bleibt für alle Runden gleich.

## 6. Boni

Ein Bonus ist ein Text. An jeder Stelle darf statt eines Bonus auch eine Liste stehen: `["extra", "free:blau"]`.

| Bonus | Wirkung |
|---|---|
| `"reroll"` | ↻ einmal alle noch freien Würfel neu werfen |
| `"extra"` | +1 am Ende des eigenen Zuges oder nach der Wahl vom Tablett einen beliebigen der sechs Würfel zusätzlich nutzen, jeden nur einmal |
| `"treasure"` | ◆ Schatz, Wert siehe unten |
| `"weakest"` | Königin: zählt am Ende so viele Punkte wie der schwächste Bereich |
| `"free:BEREICH"` | sofort ein Feld in diesem Bereich füllen, Zahl frei wählbar |
| `"free:BEREICH:ZAHL"` | sofort genau diese Zahl (1–12) in diesem Bereich eintragen |
| `"free:*"` | sofort ein Feld in einem beliebigen Bereich füllen |
| `"free:*:ZAHL"` | sofort genau diese Zahl in einem beliebigen Bereich eintragen |
| `"free:A\|free:B:ZAHL"` | **Auswahl:** genau eine der genannten Möglichkeiten nutzen |

- Eine Auswahl verbindet zwei oder mehr `free:`-Boni mit einem senkrechten Strich `|` ohne Leerzeichen. Andere Boni wie `reroll` gehen darin nicht. Unterschied zur Liste: Bei `["free:a", "free:b"]` bekommt man beides, bei `"free:a|free:b"` nur eins.
- `BEREICH` ist die `id` eines Bereichs, nicht die des Würfels.
- Für freie Felder gelten die Regeln des Bereichs weiter. Gibt es kein passendes Feld, verfällt der Bonus.
- Löst ein freies Feld selbst einen Bonus aus, geht die Kette weiter.
- Bei Reihen, die nur die Anzahl werten und keine Reihenfolge verlangen, ist die Zahl egal. Die App fragt dann nicht danach.

`treasure` legt den Wert der Schätze fest. Jeder Schatz bringt `points` Punkte für jeden Bereich, der mindestens `min` Punkte hat. Ohne diese Angabe sind Schätze nichts wert.

```json
"treasure": { "points": 2, "min": 12 }
```

## 7. Bereiche: gemeinsame Felder

| Feld | Pflicht | Bedeutung |
|---|---|---|
| `id` | ja | Kennung, auf die sich Boni beziehen |
| `name` | ja | Überschrift |
| `die` | ja | `id` des Würfels, der hier eingesetzt wird. Joker gehen immer. |
| `type` | ja | `grid`, `row`, `collect`, `pyramid` oder `pairs` |
| `half` | nein | `true`: halbe Breite, zwei solche Bereiche stehen nebeneinander |
| `sum` | nein | zwei Würfel-`id`s: Statt der gewählten Zahl zählt ihre Summe |

**Würfelsumme:** Mit `"sum": ["blau", "weiss"]` zählt immer Blau plus Weiß. Gewählt wird trotzdem nur ein Würfel, nämlich der aus `die` oder ein Joker. Der andere zählt mit seiner aktuellen Zahl, egal wo er liegt. Zahlen von 2 bis 12 sind möglich.

Mehrere Bereiche dürfen denselben Würfel benutzen. Man wählt dann beim Eintragen.

## 8. Art `grid`: Raster

Felder mit festen Zahlen, die man in beliebiger Reihenfolge ankreuzt.

| Feld | Pflicht | Bedeutung |
|---|---|---|
| `cells` | ja | 1–8 gleich lange Reihen mit 1–8 Feldern |
| `rows` | nein | je Reihe eine Linie oder `null` |
| `columns` | nein | je Spalte eine Linie oder `null` |
| `diagonals` | nein | genau zwei Einträge: von oben links ↘, von unten links ↗. Nur bei quadratischem Raster. |
| `countPoints` | nein | Punkte nach Anzahl der Kreuze, ein Eintrag je Zahlenfeld |
| `cellPoints` | nein | Punkte je Feld, gleiche Form wie `cells`, `0` für nichts |
| `cellBonus` | nein | Bonus je Feld, gleiche Form wie `cells` |

Werte in `cells`:

- Zahl `1`–`12`: Diese Zahl ist nötig.
- `"x"`: von Anfang an angekreuzt. Zählt für volle Linien, aber nicht für `countPoints` und `cellPoints`.
- `null`: Lücke. Linien laufen darüber hinweg.

Eine Linie ist `{ "points": ZAHL, "bonus": BONUS }`, beides ist freiwillig. Punkte und Bonus gibt es, sobald alle Felder der Linie angekreuzt sind. Alle Wertungen werden addiert.

```json
{
  "id": "sterne", "name": "Mohnfeld", "die": "rot", "type": "grid", "half": true,
  "cells": [
    [2, 5, 1],
    [6, "x", 3],
    [4, 1, 5]
  ],
  "rows": [{ "points": 7 }, { "points": 7 }, { "points": 7, "bonus": "extra" }],
  "columns": [{ "bonus": "reroll" }, null, { "bonus": "treasure" }],
  "diagonals": [{ "points": 9 }, null]
}
```

Raster mit Würfelsumme, Lücke und Punkten nach Anzahl (5 Zahlenfelder, also 5 Einträge):

```json
{
  "id": "netz", "name": "Netz", "die": "blau", "sum": ["blau", "weiss"], "type": "grid",
  "cells": [[null, 4, 7], [9, 6, 11]],
  "countPoints": [1, 3, 6, 10, 15]
}
```

## 9. Art `row`: Zahlenreihe

Felder, die von links nach rechts gefüllt werden. Keins darf übersprungen werden.

| Feld | Pflicht | Bedeutung |
|---|---|---|
| `length` | ja | Anzahl der Felder, 1–12 |
| `score` | ja | `"sum"`: Zahlen addieren, `"count"`: Punkte nach Anzahl der gefüllten Felder |
| `points` | bei `count` | Gesamtpunkte bei 1, 2, 3 … gefüllten Feldern, `length` Einträge |
| `rule` | nein | Vergleich mit der Zahl davor, siehe unten. Standard ist `"none"`. |
| `strict` | nein | `true`: Gleiche Zahl ist verboten. Sonst ist sie erlaubt. |
| `resetAfter` | nein | Nach dieser Zahl ist wieder jede Zahl erlaubt. |
| `min` | nein | Mindestwert je Feld, `length` Einträge, `1` für keinen |
| `factor` | nein | Multiplikator je Feld (1–9) bei `sum`, `length` Einträge |
| `doubleSame` | nein | `true`: Bei `sum` zählt eine Zahl doppelt, wenn dieselbe direkt davor steht. |
| `bonus` | nein | Bonus je Feld, `length` Einträge |

| `rule` | Bedeutung |
|---|---|
| `"none"` | jede Zahl ist erlaubt |
| `"up"` | höher als die Zahl davor |
| `"down"` | tiefer als die Zahl davor |
| `"wave"` | abwechselnd höher (2., 4., 6. … Feld) und tiefer (3., 5., 7. … Feld) |

**Drei übliche Spielarten steigender und fallender Reihen:** `"rule": "up", "strict": true, "resetAfter": 6` beginnt nach einer 6 neu. Ohne `resetAfter` ist nach einer 6 Schluss, denn höher geht es nicht. `"rule": "down"` mit `sum` fällt mit der Summe zweier Würfel, gleiche Zahlen sind erlaubt.

`points` nennt immer den Gesamtstand, nicht den Zuwachs: Bei `[1, 3, 6]` sind drei volle Felder 6 Punkte wert. Dasselbe gilt für `countPoints` und die Punkte der Sammlung.

`min` wird mit dem Würfelwert verglichen, nicht mit dem vervielfachten Wert. Auch `rule` vergleicht die Würfelwerte.

Mindestwerte, Punkte nach Anzahl:

```json
{
  "id": "gischt", "name": "Kleewiese", "die": "gruen", "type": "row", "length": 5,
  "min": [2, 4, 1, 3, 5], "score": "count", "points": [2, 5, 9, 14, 20],
  "bonus": [null, null, "extra", null, "treasure"]
}
```

Summe mit Multiplikatoren:

```json
{
  "id": "kiesel", "name": "Kieselweg", "die": "grau", "type": "row", "length": 5,
  "factor": [1, 1, 2, 1, 3], "score": "sum"
}
```

Immer höher, nach einer 5 von vorn:

```json
{
  "id": "leiter", "name": "Leiter", "die": "gelb", "type": "row", "length": 6,
  "rule": "up", "strict": true, "resetAfter": 5, "score": "sum"
}
```

## 10. Art `collect`: Sammlung

Jede Zahl muss mehrmals gewählt werden, bis sie voll ist.

| Feld | Pflicht | Bedeutung |
|---|---|---|
| `numbers` | ja | 1–12 Zahlen zwischen 1 und 12 |
| `need` | ja | so oft ist jede Zahl nötig, 1–4 |
| `points` | ja | Gesamtpunkte bei 1, 2, 3 … vollen Zahlen, ein Eintrag je Zahl |
| `bonus` | nein | Bonus für jede volle Zahl, ein Eintrag je Zahl |

```json
{
  "id": "burgen", "name": "Pollenkammern", "die": "gelb", "type": "collect",
  "numbers": [1, 2, 3, 4, 5, 6], "need": 2,
  "points": [5, 11, 18, 26, 35, 45],
  "bonus": ["reroll", null, "extra", null, "weakest", "treasure"]
}
```

## 11. Art `pyramid`: Pyramide

Ein Feld ist erst erreichbar, wenn die beiden Felder darunter angekreuzt sind.

| Feld | Pflicht | Bedeutung |
|---|---|---|
| `rows` | ja | 1–6 Reihen, **unterste zuerst**, jede ein Feld kürzer als die davor, höchstens 8 Felder |
| `points` | ja | Punkte je Feld, ein Eintrag je Reihe |
| `bonus` | nein | Bonus je Feld, gleiche Form wie `rows` |

```json
{
  "id": "riff", "name": "Hügel", "die": "rot", "type": "pyramid",
  "rows": [[3, 6, 1, 4], [5, 2, 4], [1, 3]],
  "points": [2, 5, 9],
  "bonus": [[null, null, null, null], [null, "reroll", null], ["extra", "treasure"]]
}
```

## 12. Art `pairs`: Paare

Zahlen werden von links nach rechts eingetragen, je zwei bilden ein Paar. Es zählt der Unterschied.

| Feld | Pflicht | Bedeutung |
|---|---|---|
| `length` | ja | Anzahl der Paare, 1–6 |
| `factor` | ja | Der Unterschied wird damit malgenommen, 1–9. |
| `bonus` | nein | Bonus je volles Paar, `length` Einträge |

```json
{ "id": "krebs", "name": "Tautropfen", "die": "blau", "type": "pairs", "length": 4, "factor": 2 }
```

Ein Paar aus 6 und 1 bringt hier (6 − 1) × 2 = 10 Punkte. Ein halbes Paar zählt nicht.

## 13. Wertung am Ende

1. Punkte aller Bereiche addieren.
2. Je Schatz `treasure.points` für jeden Bereich mit mindestens `treasure.min` Punkten.
3. Je Königin (`weakest`) die Punkte des schwächsten Bereichs. Hat ein Bereich 0 Punkte, sind alle Königinnen wertlos.

Übrige Nachwürfel- und Extrawürfel-Boni zählen nicht.

## 14. Ein Blatt vom Papier übertragen

Für ein Blatt, das du besitzt und für dich zum Üben eingeben möchtest:

1. **Würfel** anlegen und Joker markieren.
2. **Runden und Geschenke** aus der Anleitung eintragen.
3. **Bereiche** zuerst ohne Boni anlegen. Diese Tabelle hilft bei der Wahl der Art.
4. **Boni** ergänzen, sobald alle Bereiche existieren, denn erst dann lassen sie sich auswählen.
5. **Vorschau** mit dem Papier vergleichen, als Datei speichern und eine Proberunde spielen.

| Auf dem Papier | Im Blatt |
|---|---|
| Zahlen ankreuzen, volle Reihen oder Spalten bringen etwas | `grid` mit `rows`, `columns`, `diagonals` |
| einzelne Felder sind schon angekreuzt | `"x"` in `cells` |
| Punkte nach Anzahl der Kreuze | `grid` mit `countPoints` |
| zwei Würfel zusammenzählen | `sum` |
| Felder mit ≥ | `row` mit `min` |
| Felder mit ×2 oder ×3 | `row` mit `factor` |
| jede Zahl muss höher sein, Neustart nach einer bestimmten Zahl | `row` mit `rule`, `strict`, `resetAfter` |
| Bonus zählt wie der schwächste Bereich | `weakest` |
| Bonus gibt eine feste Zahl vor | `free:BEREICH:ZAHL` |
| man darf sich den Bereich aussuchen | Auswahl mit `\|` oder `free:*` |
| vom Tablett passt nichts, anderen Würfel nehmen | `trayFallback` |

**Festgelegt und nicht einstellbar** ist der Zugablauf: bis zu drei Würfe, kleinere Würfel aufs Tablett, danach wählen die anderen je einen Würfel. Allein wird nach dem eigenen Zug neu gewürfelt, und die drei kleinsten Würfel liegen auf dem Tablett.

## 15. Fehlermeldungen

Beim Laden prüft die App die ganze Datei und nennt jede Fehlerstelle mit ihrem Pfad, höchstens 20 auf einmal. Gezählt wird dabei ab 0: `areas[2].points[4]` ist im dritten Bereich der fünfte Punktewert.

| Meldung | Ursache |
|---|---|
| Das ist kein gültiges JSON | Komma, Klammer oder Anführungszeichen fehlt oder ist zu viel |
| Liste mit genau N Einträgen nötig | Liste passt nicht zur Anzahl der Felder, oft fehlt ein `null` |
| Bereich "…" gibt es nicht | Ein `free:`-Bonus nennt eine unbekannte `id`. |
| Würfel "…" gibt es nicht | `die` oder `sum` nennt eine unbekannte `id`. |
| unbekannter Bonus | Tippfehler, siehe Abschnitt 6 |

Unbekannte zusätzliche Felder werden ignoriert. Tippfehler in freiwilligen Feldern, zum Beispiel `colums`, fallen deshalb nur in der Vorschau auf.

## 16. Speicherort und Weitergabe

- Geladene Blätter liegen nur im Browser auf deinem Gerät. Die App überträgt sie nirgendwohin. Sichere wichtige Blätter mit **Speichern als Datei**.
- Eine laufende Partie behält das Blatt, mit dem sie begonnen wurde, auch wenn du es danach änderst oder löschst.
- Blätter gekaufter Spiele sind meist urheberrechtlich geschützt. Behalte solche Dateien für dich und lade sie nicht in dieses öffentliche Repo hoch.

## 17. Blätter über das Repo bereitstellen

Jede `.json`-Datei direkt im Ordner [`blaetter/`](../blaetter) erscheint automatisch in der App, mit dem Hinweis „aus dem Repo“. Eine Liste muss niemand pflegen.

1. Blatt in der App mit **Speichern als Datei** sichern.
2. Datei in den Ordner `blaetter/` auf `main` legen.
3. Nach dem Push ein bis zwei Minuten warten, bis GitHub Pages fertig ist, dann in der App die Blattübersicht öffnen.

- **Der Dateiname ist die Kennung.** Die `id` in der Datei spielt hier keine Rolle. Benennst du die Datei um, beginnt ein neuer Bestwert.
- **Dateinamen** am besten nur mit Kleinbuchstaben, Ziffern und `-`. Dateien, die mit `_` oder `.` beginnen, und Unterordner werden nicht beachtet.
- **Fehlerhafte Dateien** zeigt die App in der Übersicht mit der Fehlerstelle an. Alle anderen Blätter funktionieren weiter.
- **Offline** steht der zuletzt geladene Stand zur Verfügung.
- **Ändern** geht über eine neue Fassung der Datei oder in der App über **Kopieren**.
- `blaetter/index.json` erzeugt GitHub Pages selbst. Bitte nicht ändern.
- Das Repo und die App sind öffentlich. Lege hier nur eigene Entwürfe ab, keine Blätter gekaufter Spiele.

**Waldboden:** Das Standardblatt liegt in `blaetter/waldboden.json`. Änderungen dort gelten für alle. In der App ist zusätzlich eine feste Kopie eingebaut, falls die Datei fehlt oder fehlerhaft ist.

**Startblatt:** In `blaetter/startblatt.txt` steht, welches Blatt alle sehen, die noch keins ausgewählt haben. Trage dort nur den Dateinamen ohne `.json` ein, zum Beispiel `wiese`, oder `waldboden` für das Standardblatt. Wer selbst ein Blatt ausgewählt hat, behält es. Gibt es die Datei nicht oder ist sie fehlerhaft, gilt „Waldboden“.

## 18. Blätter drucken

In der Blattübersicht erzeugt **Drucken (PDF)** eine A4-Seite mit einem großen oder zwei kleinen Blättern. Gedruckt werden nur Umrisse und Schrift. Jeder Bereich hat einen Buchstaben, ein Kästchen mit `B5` bedeutet also: in Bereich B eine 5 eintragen. `?` steht für einen beliebigen Bereich.

## 19. Weitere Bausteine

Alles hier ist freiwillig und im Editor einstellbar. Die Beispiele haben eigene, erfundene Werte.

### Raster: Zusatzregeln für `grid`

| Feld | Bedeutung |
|---|---|
| `rowPoints` | Punkte nach Anzahl der Kreuze **je Reihe**, ein Eintrag je Spalte |
| `double` | `true`: Felder werden erst eingekreist, dann angekreuzt. Linienboni gibt es schon für Kreise, Punkte nur für Kreuze. |
| `sweep` + `rowDice` | Würfel, die durch die Wahl in diesem Bereich aufs Tablett wandern, dürfen hier sofort auch angekreuzt werden. `rowDice` nennt je Reihe den Würfel. Der Würfel des Bereichs und Joker dürfen in jede Reihe. Gilt nur für die drei eigenen Wahlen. |
| `rowByPick` | `true`, nur bei 3 Reihen: Der erste gewählte Würfel gehört in Reihe 1, der zweite in Reihe 2, der dritte in Reihe 3. Bei Extrawürfeln gilt der Platz, an dem der Würfel liegt. |
| `passiveCells` | gleiche Form wie `cells` aus `0` und `1`: Mit Würfeln vom Tablett gehen nur die Felder mit `1`. |
| `between` | Boni zwischen zwei Feldern übereinander, eine Reihe weniger als `cells`. Es gibt sie, wenn beide Felder voll sind. |
| `same` | `true`: Für jeden weiteren bereits gewählten Würfel mit derselben Zahl darf man ein weiteres Feld mit dieser Zahl ankreuzen. Bei einem Würfel vom Tablett zählen die Würfel dort. |
| `lineCells` | `0` und `1` in der Form von `cells`: Nur Felder mit `1` zählen für Linien. |
| `cross` | zwei Würfel, zum Beispiel `["blau", "weiss"]`: Der erste bestimmt die Reihe, der zweite die Spalte. Mindestens 6 × 6 Felder, die Zahlen in `cells` sind dann egal. |

Jede Linie in `rows`, `columns` und `diagonals` kann zusätzlich `need` haben: Mit `"need": 2` zählt sie schon ab 2 Kreuzen.

```json
{
  "id": "stein", "name": "Steingarten", "die": "rot", "type": "grid",
  "cells": [[4, 1, 6], [2, 5, 3], [3, 6, 1]],
  "sweep": true, "rowDice": ["gelb", "gruen", "blau"],
  "rowPoints": [2, 6, 13],
  "columns": [{ "bonus": "extra" }, { "bonus": "return", "need": 2 }, null]
}
```

```json
{
  "id": "wurf", "name": "Wurfreihen", "die": "gruen", "type": "grid",
  "cells": [[1, 4, 5], [2, 3, 6], [5, 1, 2]], "rowByPick": true,
  "passiveCells": [[1, 0, 1], [0, 1, 0], [1, 0, 1]],
  "between": [["reroll", null, "extra"], [null, "joker", null]],
  "rowPoints": [3, 7, 12]
}
```

### Zahlenreihe: Zusatzregeln für `row`

| Feld | Bedeutung |
|---|---|
| `bonusMin` | Mindestzahl je Feld für den **Bonus**. Eintragen darf man auch kleinere Zahlen. |
| `choice` | `true`, nur mit `score: "sum"` und `factor`: Man wählt bei jedem Eintrag die halbe Zahl (aufgerundet) mit Bonus oder die Zahl mal `factor` ohne Bonus. Bei Faktor `0` geht nur die halbe. |
| `effects` | Wirkung je Zahl: `points` gibt Punkte, `bonus: true` den Bonus des Felds, `repeat: true` trägt die Zahl sofort auch ins nächste Feld ein. Ist `effects` gesetzt, gibt es Feldboni nur noch bei Zahlen mit `bonus: true`. |

```json
{
  "id": "halbe", "name": "Halbe Sachen", "die": "grau", "type": "row", "length": 4,
  "score": "sum", "choice": true, "factor": [0, 2, 1, 3], "bonus": [null, "reroll", "extra", "shift"]
}
```

```json
{
  "id": "wetter", "name": "Wetter", "die": "blau", "type": "row", "length": 5,
  "score": "count", "points": [1, 3, 5, 8, 12],
  "effects": { "2": { "repeat": true }, "5": { "points": 3 }, "6": { "bonus": true } },
  "bonus": ["extra", "reroll", "treasure", "extra", "joker"]
}
```

### Paare: Zusatzregeln für `pairs`

`factors` ersetzt `factor` und nennt je **Zahl** einen Multiplikator, also doppelt so viele Einträge wie Paare. Mit `"signed": true` zählt die erste minus die zweite Zahl, auch ins Minus. `cellBonus` gibt je Zahl einen Bonus.

```json
{
  "id": "waage", "name": "Waage", "die": "gelb", "type": "pairs", "length": 3, "signed": true,
  "factors": [1, 1, 2, 1, 1, 2], "cellBonus": [null, "extra", null, "reroll", null, "joker"]
}
```

### Art `bridge`: Brücke

Von der Startzahl in der Mitte aus ist links jede Zahl genau 1 tiefer, rechts genau 1 höher als im Feld davor. Die Startzahl selbst geht auf beiden Seiten jederzeit und setzt die Folge zurück. `sides` beschreibt erst links, dann rechts, jeweils von innen nach außen. Es zählen die Punkte am äußersten vollen Feld jeder Seite. `extra` gibt Zusatzpunkte für jede eingetragene Zahl in einem Bereich.

```json
{
  "id": "bogen", "name": "Bogen", "die": "blau", "sum": ["blau", "weiss"], "type": "bridge", "start": 7,
  "sides": [
    { "points": [2, 5, 9], "bonus": [null, "extra", "treasure"] },
    { "points": [2, 5, 9], "bonus": ["reroll", null, "joker"] }
  ],
  "extra": [{ "from": 2, "to": 3, "points": 6 }]
}
```

### Art `skip`: Sprungreihe

Gedruckte Zahlen werden von links nach rechts angekreuzt. Überspringen ist erlaubt, zurück geht es nicht. `points` zählt die Kreuze. `between` nennt Boni zwischen zwei Nachbarfeldern (ein Eintrag weniger als `numbers`), die es gibt, wenn beide angekreuzt sind. `bonus` gibt es je Feld.

```json
{
  "id": "trittstein", "name": "Trittsteine", "die": "gelb", "type": "skip",
  "numbers": [4, 2, 6, 1, 5, 3], "points": [1, 4, 8, 13, 19, 26],
  "between": ["reroll", null, "extra", null, "treasure"]
}
```

### Art `lanes`: Mehrere Zeilen

Mehrere Zeilen für denselben Würfel, bei jedem Eintrag ist die Zeile frei wählbar. Jede Zeile kann `rule`, `strict` und `resetAfter` wie `row` haben, dazu `bonus`. `sign` sagt, was ihre Summe zählt: `1` Pluspunkte, `-1` Minuspunkte, `0` nichts. `columnPoints` gibt es für Spalten, in denen alle Zeilen gefüllt sind.

```json
{
  "id": "beete", "name": "Beete", "die": "gruen", "type": "lanes", "length": 4,
  "lanes": [{ "rule": "down" }, { "sign": -1, "bonus": ["extra", null, "extra", null] }, { "sign": 1 }],
  "columnPoints": [4, 6, 9, 13]
}
```

### Art `regions`: Karte

`map` zeichnet die Karte: Gleiche Zeichen bilden einen Teil, `.` ist eine Lücke. Ein Teil muss zusammenhängen und hat höchstens 6 Felder. Ein Würfel füllt einen ganzen Teil, wenn seine Zahl mindestens so groß ist wie der Teil. Der erste Teil muss in `start` stehen, jeder weitere einen vollen an einer Seite berühren.

`columnPoints` gibt Punkte für volle Spalten, `fieldPoints` für jedes volle Feld, `cellBonus` Boni auf einzelnen Feldern. `groups` ordnet Teilen Gruppennamen zu, `groupBonus` gibt den Bonus, sobald alle Teile einer Gruppe voll sind.

```json
{
  "id": "insel", "name": "Insel", "die": "rot", "type": "regions",
  "map": ["aabb", "acb.", "ccdd"], "start": ["a"],
  "groups": { "b": "Sand", "d": "Sand" }, "groupBonus": { "Sand": "weakest" },
  "columnPoints": [4, 5, 7, 9]
}
```

### Art `split`: Doppelfelder

Jedes Feld hat eine obere und eine untere Hälfte. Beide Zeilen werden unabhängig von links nach rechts gefüllt. Sind beide Hälften voll, zählt ihre Summe mal `factor`. `bonus` gibt es nur für die untere Hälfte.

```json
{
  "id": "schalen", "name": "Schalen", "die": "blau", "type": "split", "length": 4,
  "factor": [1, 2, 1, 2], "bonus": ["extra", null, "reroll", "treasure"]
}
```

### Leisten: `tracks`

Ohne `tracks` sind Aktionen unbegrenzt. Mit `size` gibt es jede Aktion nur so oft, beim letzten Feld kommt der `bonus` dazu, danach verfallen weitere. Möglich für `reroll`, `extra`, `return` und `shift`. Bei `joker` nennt `values` der Reihe nach die Zahlen, `null` steht für eine freie Zahl.

```json
"tracks": {
  "reroll": { "size": 5, "bonus": "free:*" },
  "joker": { "values": [4, 1, null] }
}
```
