# Mathe-Übungsplatz

Browser-App zum Üben von Mathematik (Klasse 5 und 6). Rechnen im Heft, Ergebnis im Kästchenraster eintragen, Bericht als PDF.

## Starten
`app/index.html` im Browser öffnen (Doppelklick genügt). Es wird kein Server gebraucht.

## Ordner
- `app/`: die fertige App (dieser Ordner wird später über GitHub Pages veröffentlicht)
- `app/js/topics/`: Aufgaben-Erzeuger je Klassenstufe
- `tests/run.js`: Prüfprogramm. `node tests/run.js` rechnet alle 65 536 Aufgaben jedes Themas unabhängig nach.
- `tools/`: Browser-Durchläufe für Tests (Playwright)

## Vor dem Veröffentlichen ersetzen
- `app/js/config.js`: Feedback-Mailadresse und Prüfwert des Zugangsworts (Platzhalter-Wort: Uebungsplatz)
- `app/impressum.html`: Impressum und Hosting-Angaben
