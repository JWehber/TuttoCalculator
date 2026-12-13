# Tutto Calculator

**[Tutto Calculator öffnen](https://jwehber.github.io/TuttoCalculator/)**

Die App läuft im Browser ohne Anmeldung. Öffne den Link auf dem Handy, wähle „Neues Spiel“ und trage die Namen ein. Ein gemeinsames Handy reicht für die ganze Runde.

Deutschsprachiger Spielzettel für 2–10 Personen auf einem gemeinsamen Gerät. Ihr spielt mit physischen Würfeln und Karten und gebt die Würfelpunkte pro Karte ein. Die App rechnet die Karten, die Runde und den Gesamtstand aus. Sie enthält eine kurze Regelhilfe und verlinkt auf die [deutsche Anleitung von ABACUSSPIELE](https://abacusspiele.de/wp-content/uploads/2024/08/Tutto2024_Regel_DE_080524_klein.pdf).

## Lokal starten

Node.js 24 und npm verwenden. Im Projektordner ausführen.

```sh
npm ci
npm run dev
```

Der Entwicklungsserver aktiviert keinen Service Worker. Die installierbare Version lässt sich auf dem Mac mit folgenden Befehlen testen.

```sh
npm test
npm run build
npm run preview -- --host 127.0.0.1 --port 4173
```

Danach [lokale Vorschau](http://127.0.0.1:4173/) öffnen.

## Am Tisch

- Mit „Neues Spiel“ die Personen in Sitzreihenfolge eintragen. Die Pfeile ändern die Reihenfolge. Die erste Person beginnt.
- Pro Karte die reine Würfelsumme in 50er-Schritten eingeben. Bonus und Verdopplung rechnet die App nach dem Markieren von „Tutto erreicht“ aus. Bei Feuerwerk die Summe aller Würfe dieser Karte bis zur Niete eintragen.
- Mit **+** und **−** wechselst du zwischen Addieren und Abziehen. Die Schnelltasten ändern nur die Würfelpunkte der angezeigten Karte und gehen höchstens bis null.
- Die Person am Zug ist gelb markiert. Tippe eine andere Person an, um direkt zu ihr zu wechseln. Die Sitzfolge bleibt dabei erhalten, offene Eingaben warten bei der jeweiligen Person. Ein Tipp auf die gelbe Zeile öffnet die Zugeingabe.
- Über „Reihenfolge“ kannst du am Kreis neben dem Namen wählen, wer gerade dran ist. Die Markierung bleibt beim Sortieren bei der gewählten Person. Du kannst alle offenen Plätze am Griff verschieben, mit den Pfeilen sortieren und Namen antippen, um sie zu ändern. „Speichern“ übernimmt die Änderungen, „Abbrechen“ verwirft sie. Punkte und Verlauf bleiben den Personen zugeordnet.
- Jede Person hat im Verlauf eine eigene Spalte. Die erste Runde enthält jeweils den ersten Zug, die zweite den zweiten und so weiter. In der Schlussrunde dürfen nur noch Personen mit ausstehenden Zügen verschoben werden. Die Partie endet, sobald alle gleich oft dran waren, außer beim Sofortsieg.
- „Weitere Karte“ lässt das Ergebnis im laufenden Zug. Der Zurück-Pfeil in der Kartenwahl führt zur letzten Karte. Das Kreuz zeigt die Übersicht, ohne die Eingabe zu verwerfen.
- „Verlauf“ zeigt die Rundenwerte einschließlich Abzügen und darunter jeden Zug im Detail. „Rückgängig“ entfernt den letzten abgeschlossenen Zug mit allen Änderungen. Bei einer Revanche oder neuen Partie wird der lokale Spielstand nach Bestätigung ersetzt.

Die App speichert eine Partie inklusive offener Eingabe im LocalStorage dieses Browsers. Es gibt keine Synchronisation. Ein privates Fenster, das Löschen der Websitedaten oder ein Wechsel der Adresse können dazu führen, dass die Partie nicht mehr verfügbar ist.

## Wertung und Annahmen

Die Logik in `src/game.ts` berechnet den Stand aus den abgeschlossenen Zügen. Feste Werte für Bonus, Straße und Plus/Minus bleiben bei ×2 unverändert. Mehrere erfolgreiche Verdopplungen wirken jeweils auf die bisherige Würfelsumme einschließlich früherer Verdopplungen. Plus/Minus betrifft die anderen Führenden vor Beginn des Zugs und wird erst beim Sichern gebucht. Auch mehrere Abzüge gehen höchstens bis null. Eine ausgelöste Schlussrunde bleibt bestehen, wenn der Stand anschließend wieder unter 6.000 fällt. Bei gleicher höchster Punktzahl gibt es einen geteilten Sieg. Das Kleeblatt beendet die Partie sofort.

## Mobil und offline testen

`npm test` startet die Regeltests. Für den zusätzlichen Browsertest die gebaute Vorschau starten und eine frische Playwright-CLI-Sitzung verwenden. Der Test trägt eine eigene Partie ein.

```sh
npx --yes @playwright/cli -s=tuttotest open http://127.0.0.1:4173/
npx --yes @playwright/cli -s=tuttotest run-code --filename=tests/mobile.js
npx --yes @playwright/cli -s=tuttotest close
```

Die Web-App lädt Schriften und Grafiken lokal. Der Build erzeugt einen Service Worker mit einer eigenen Cache-Version pro Build. Für die Offlinefunktion wird HTTPS oder localhost benötigt. Einmal online laden, dann die App ohne Netz erneut öffnen. Bei einem Update alle offenen Fenster dieser App schließen und neu starten.

Auf dem iPhone in Safari „Teilen“ und „Zum Home-Bildschirm“ wählen. Auf Android in Chrome im Menü „Zum Startbildschirm hinzufügen“ auswählen. Die Partie am besten gleich in der installierten App beginnen.

## Aktualisierungen auf GitHub Pages veröffentlichen

Die App verwendet relative Pfade und läuft unter dem Projektpfad `/TuttoCalculator/`.

1. Änderungen auf den Branch `main` übertragen.
2. Unter [Actions → GitHub Pages](https://github.com/JWehber/TuttoCalculator/actions/workflows/pages.yml) auf **Run workflow** klicken und `main` wählen.
3. Nach dem Deployment die [App](https://jwehber.github.io/TuttoCalculator/) aufrufen und einen Spielzug testen.

Der [Workflow](.github/workflows/pages.yml) startet ausschließlich manuell. Er installiert die Abhängigkeiten, testet, baut und veröffentlicht nur `dist/`. Siehe [GitHub-Dokumentation zu Pages-Workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

## Gestaltung

Eigene Kartensymbole, [Lucide](https://lucide.dev/) für Bedienelemente, Nunito und Lilita One via Fontsource. Die Würfelillustration in `public/dice.webp` und die daraus abgeleiteten App-Symbole wurden mit dem integrierten Bildgenerator erstellt. Der verwendete Prompt ist in [DESIGN.md](DESIGN.md) dokumentiert. Dies ist ein unabhängiger Spielzettel.
