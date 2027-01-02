# Würfelameise

**▶ Spielen: https://thepith.github.io/wuerfelameise/**

Eigenständiges Würfelspiel mit Ameise: allein oder gegen 1–3 Computergegner. Würfel wählen, Felder ankreuzen, Kombos auslösen. Offline spielbar als Web-App.

Eigene Spielblätter lassen sich in der App bauen und als JSON speichern und laden. Der Aufbau steht in [docs/blatt-format.md](docs/blatt-format.md), ein Beispiel in [blaetter/wiese.json](blaetter/wiese.json). Jede JSON-Datei im Ordner `blaetter/` erscheint nach dem Push automatisch in der App.

- `bausteine.js`: weitere Bereichsarten (Brücke, Sprungreihe, mehrere Zeilen, Karte, Doppelfelder)
- `kampagne.js`, `szenen.js`, `kampagne/`: Story-Kampagne mit Waldkarte und Cartoons. Kapitel selbst ergänzen: [docs/kampagne.md](docs/kampagne.md)
- `game.js`: Regeln, Blattprüfung, Standardblatt „Waldboden“ und Computergegner
- `app.js`, `style.css`: Spieloberfläche
- `editor.js`: Blätter verwalten, bearbeiten, laden und speichern
- `sound.js`: im Browser erzeugte Töne
- `pdf.js`: druckbare Blätter als PDF
- `tutor.js`: Lektionen mit Übungsstellungen auf dem gewählten Blatt
- `sw.js`: Offline-Betrieb, bei Änderungen `VERSION` erhöhen (und `APP` samt Zeitpunkt `STAND` in `app.js`)
- `node test/debug.js text.txt`: wertet eine in der App kopierte Stellung aus
- `node test/bausteine.js`: prüft die Bausteine ab Version 20 mit den Probeblättern aus `test/probe.js`
- `node test/kampagne.js`: prüft Kampagne und Kapitelblätter, `node test/kampagne-werte.js kampagne/1-bau.json 400`: misst Punkte je Spielstärke für die Ziele
- `node test/regeln.js`: prüft alle Mechaniken, `node test/sim.js 300 [Blatt.json]`: Testpartien
