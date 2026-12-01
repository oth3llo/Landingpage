# Fantasy-Hauptmenü für Foundry VTT

Startbildschirm im Stil moderner Rollenspiele, unabhängig vom Spielsystem (Midgard 5, Pathfinder 2e, D&D, Sci-Fi-, Cyberpunk- und Gegenwartssysteme). Erscheint beim Betreten der Welt als Vollbild über Foundry; „Abenteuer fortsetzen“ blendet es aus.

Für Foundry VTT 13 und 14. Modul-ID `fantasy-hauptmenue`.

## Was es kann

- Hintergrund: eigenes Bild oder Video (webm, mp4), sonst das Hintergrundbild der Welt, sonst eine eingebaute Berglandschaft mit Mond. Langsame Kamerafahrt über den Hintergrund.
- **Akte der Kampagne:** je Akt Name, Hintergrundbild (oder Video) und auf Wunsch eine eigene Akzentfarbe. Der laufende Akt bestimmt Hintergrund und Untertitel; umschalten im Einstellungsfenster oder per Makro `game.modules.get("fantasy-hauptmenue").api.aktSetzen(3)`. Mit „Titel aus dem Akt“ wird der Aktname zum großen Titel; `{nr}` bzw. `{roem}` in Zeile darüber und Untertitel setzen die Aktnummer ein. Lange Titel werden automatisch eingepasst (erst weniger Sperrung, dann kleinere Schrift, höchstens zwei Zeilen).
- Vorlage für den PF2e-Abenteuerpfad „Zeit der Asche“: `beispiele/zeit-der-asche.js` als Skript-Makro ausführen.
- Effekte: aufsteigende Glut, schwebender Staub, ziehender Nebel, Glühwürmchen, Schneefall oder keine.
- Titel als Text mit Goldglanz oder als eigenes Logo, Untertitel, Zierlinie.
- Fünf Farbthemen (Pergament und Gold, Karmesin, Asche, Smaragd, Frost), Akzentfarbe frei wählbar, Schrift aus Foundrys Schriften.
- Anordnung links (Gruppe rechts), mittig oder als **Leiste unten**: waagerechtes Menü über einer Zierlinie, auf der ein Doppel-Diamant unter den gewählten Eintrag gleitet; Titel rechts, links oder mittig, wahlweise oben (hält die Bildmitte frei), mit weichem Schatten für helle Bilder.
- **Nur eigene Knöpfe:** Solange die Startseite offen ist, sind Foundrys Bedienelemente (Werkzeuge, Seitenleiste, Hotbar, Chat, Spielerliste, Pausenbild) ausgeblendet; „Fortsetzen“ bringt sie zurück. In der Leiste gibt es außer ihren Einträgen keine Knöpfe (kein Gruppenkasten, kein Stummschalter). Fenster wie Charakterbögen und Journale öffnen sich darüber, Meldungen bleiben sichtbar.
- **Tastatur** wahlweise im Menü (Pfeiltasten, Enter, Esc) oder bei Foundry: Dann nimmt die Startseite keinen Fokus und Esc gehört weiter Foundry.
- Titel mit kleiner Zeile darüber und Untertitel; Titelstil Goldglanz, Leuchten (gesperrt, mit wanderndem Lichtfleck) oder schlicht; Schriftstärke dünn, normal oder fett. Eigene Schriften (z. B. eine dünne Groteske) in Foundrys Einstellungen unter „Schriften“ hinzufügen, dann stehen sie hier zur Wahl.
- Menüeinträge frei zusammenstellbar und sortierbar: Fortsetzen, eigener Charakter, Untermenü, Journal, Szene, Makro, Verweis, Einstellungen, Spiel verlassen. Eingerückte Einträge erscheinen erst nach Wahl ihres Untermenüs, darunter „Zurück (Home)“ (Esc oder Rücktaste führen ebenfalls zurück). Jeder Eintrag für alle, nur Spieler oder nur die Spielleitung. Journale öffnen sich lesbar direkt im Menü (Seitenliste und Text; Geheimnisblöcke sehen nur Besitzer).
- **Stil nach Spielsystem:** Die Einstellung „Stil“ steht auf „automatisch“ und erkennt das Spielsystem an seiner Kennung (`SYSTEM_STILE` in `module/konfiguration.mjs`). Pathfinder (`pf2e`, `pf1`) und Midgard (Kennung mit „midgard“, z. B. `midgard5-cmt`) haben eigene Sonder-Designs. Bekannte Systeme ohne Sonder-Design bekommen das passende Basis-Design: Sci-Fi z. B. für Starfinder, Alien, Traveller, Lancer, Star Wars FFG; Cyberpunk für Cyberpunk RED und Shadowrun; Modern für Call of Cthulhu, Delta Green, Vampire 5e, City of Mist; alles andere (auch D&D 5e, DSA, Warhammer) Fantasy. Jeder Stil ist von Hand wählbar, auch ein Sonder-Design in einem fremden System. Das Farbthema „passend zum Stil“ (Vorgabe) folgt mit: Gold für Fantasy, Pathfinder und Midgard, Orbit für Sci-Fi, Neon für Cyberpunk, Grafit und Signalrot für Modern.
  - *Fantasy:* neutrales Abenteuerbuch ohne Pathfinder-Karmesin: abgeschrägte Goldrahmen mit doppelter Zierlinie, Flächen in Leder und Bronze aus Thema und Akzent, Inschriften in Cinzel, Fließtext in Alegreya, runde Stufenplakette.
  - *Sci-Fi:* Schiffskonsole: dünne Linien, gekappte Ecken oben links und unten rechts, Messraster auf den Flächen, sechseckige Stufe und Porträts, segmentierte Leisten, Exo 2 mit weiter Sperrung; Begriffe „Datenbank“, „Missionen“, „Sternkarte“, „Kontakte“.
  - *Cyberpunk:* Neon und Hartschnitt: große Kappung oben rechts, schräge Knöpfe mit gelber Kante, Menüauswahl als invertierter Block, Titel mit versetztem Farbsaum, Rasterzeilen, Warnstreifen, Chakra Petch; Begriffe „Datenbank“, „Gigs“, „Stadtplan“, „Kontakte“.
  - *Modern:* Gestaltung heutiger Regelwerke und Spieloberflächen: eine Grotesk (Inter Tight), Satzschreibung statt Versalien, ruhige Flächen mit Haarlinie und runden Ecken, Pillenknöpfe, keine Rauten und kein Zierrat, ein Signalakzent; Begriffe „Akten“, „Fälle“, „Karte“, „Beteiligte“.
  - Die Basis-Designs nutzen nur mitgelieferte Schriften (SIL OFL, `schriften/`) und keine Grafiken, damit sie in jedem System gleich aussehen. Charakterkarten lesen Stufe, Abstammung, Klasse und Trefferpunkte aus PF2e, Midgard und D&D 5e; andere Systeme zeigen, was sie in denselben Feldern führen.
  - *Pathfinder:* Karmesin und abgeschrägte Goldrahmen, Merkmal-Knöpfe, Modesto Condensed; Karten mit Stufe, Abstammung, Klasse und Trefferpunkten.
  - *Midgard:* Buch statt Rüstung: Pergamentflächen mit dunkler Tinte, nachtblaue Rahmen mit Goldlinie (wie der Midgard-Bogen), Siegellack statt Karmesin, Kapitälchen in Alegreya SC. Karten als Figurenblatt im Stil der späten 90er: Metallrahmen mit Lederband und Goldlinie, Namensbanner, Porträt im Bogenfenster vor der Landschaft der Startseite (sichtbar bei freigestellten Token), Grad als Wachssiegel, Rasse und Typ, LP und AP, Knöpfe in Metallfassung; Begriffe „Grad“, „Weltwissen“, „Aufträge“. Vorlage „Midgard“ im Fenster setzt Stil, Farbthema „Nachtblau und Gold“ und Titel passend.
  - Schriften: Alegreya und Alegreya SC liegen dem Modul bei (SIL Open Font License, `schriften/OFL-Alegreya.txt`).
  - Gemalte Kartenrahmen je Stil: `grafiken/midgard/karte.webp` und `grafiken/pathfinder/karte.webp` (Porträt hinter dem Fenster, Grad bzw. Stufe als Zahl im Siegel (geprägte Siegel der Grafik werden mit glatter Wachsfläche abgedeckt), Rasse/Typ bzw. Abstammung/Klasse darunter, LP/AP bzw. TP in der roten Platte, Knöpfe auf den blauen Platten). Maße je Grafik in `styles/hauptmenue.css`, siehe `grafiken/midgard/LIESMICH.md`.
  - Pixelschrift Pixelify Sans (SIL OFL, liegt bei): auf den Midgard-Karten, und für Titel und Menü wählbar („Schrift für Titel und Menü“). Mit Pixelschrift entfallen Versalien und weite Sperrung, damit sie lesbar bleibt.
  - Lesbarkeit der Karten: Kartentexte nie unter 10 px, LP und AP (Midgard) bzw. TP (PF2e) als Wertfelder in der roten Platte, knappe Werte (≤ ¼) rötlich mit „!“, alle Karten in einer Reihe, solange sie mit mindestens 230 px nebeneinander passen, sonst gleichmäßig verteilt (3 + 3 statt 4 + 2); reicht die Höhe nicht, scrollt der Bereich. LP/AP ohne Höchstwert erscheinen als „–“.
  - Belwe: Ist in Foundrys Schriftverwaltung eine Schrift namens „Belwe“ angelegt, nimmt der Midgard-Stil sie für Titel und Leiste. Sie liegt dem Modul nicht bei (kommerzielle Schrift).
- **Grundidee:** Spieler können jederzeit in die Welt, solange der Server läuft, und von der Startseite aus Journale, Lore, Handouts und Charaktere ansehen. Bögen und Journale öffnen sich als Foundry-Fenster **über** der Startseite; verlassen wird sie nur über „Fortsetzen“ (oder indem man eine Szene betrachtet). Esc bleibt bei Foundry und schließt dort Fenster.
- **Gruppe:** Im Fenster Charaktere und NSCs per Ziehen aus der Akteur-Seitenleiste festlegen (oder „Spielercharaktere übernehmen“). Ohne Festlegung: die PF2e-Gruppe bzw. die den Spielern zugewiesenen Charaktere, nie Konten ohne Charakter. Sie erscheinen im Gruppenkasten und im Menüeintrag „Die Gruppe“ als Untermenü; ein Klick öffnet den Bogen (ohne Leserecht nur das Bild).
- **Bereiche über der Leiste** (die Startseite bleibt offen, der Hintergrund tritt zurück):
  - *Gruppe:* Charakterkarten mit Porträt, Stufe, Abstammung, Klasse und Trefferpunkten (PF2e-Werte, sonst nur Name und Bild). „Bogen“ bzw. beim eigenen Charakter „Bearbeiten“, dazu „Notizen“. Knopf „Rechte für die Gruppe setzen“ im Fenster: Besitzer bleiben Besitzer, alle anderen Spieler werden Beobachter.
  - *Notizen:* Zu Spielercharakteren schreibt jeder Spieler eigene Notizen (am eigenen Benutzer gespeichert, nur für ihn sichtbar). Notizen zu NSCs sind Gruppenwissen: Sie liegen im Journal „Gruppennotizen“ (eine Seite je NSC, gehört allen Spielern) und jeder sieht und bearbeitet sie. Das Journal legt die Spielleitung im Fenster mit „Anlegen“ an.
  - *Lore:* mehrere Journale als Spalten (z. B. Konzepte, Organisationen, Ereignisse). Spieler sehen nur Seiten mit Leserecht; gibst du eine Seite frei, erscheint sie sofort. Seiten öffnen sich im Lesefenster der Startseite.
  - *Weltkarte:* ein Bild (z. B. deine Golarion-Karte) zum Ziehen und Zoomen.
  - *Wichtige Personen:* NSCs nach Kategorien, mit Status (lebt, tot, unbekannt) und Beziehung (freundlich, neutral, feindlich). Neue Einträge sind zunächst verborgen; die Spielleitung schaltet sie frei und ändert Status und Beziehung per Klick direkt auf der Startseite.
  - *Quests:* ein Journal, das den Spielern gehört; jede Seite ist ein Auftrag mit Status offen, erledigt oder gescheitert. Spieler legen neue Aufträge an und bearbeiten sie.
- **Tischmodus** (für Runden am echten Tisch): Die Spielleitung schaltet ihn mit dem Knopf „Tischmodus“ in Foundrys Werkzeugleiste (Token-Werkzeuge, Schachbrett-Symbol) oder unten rechts auf der Startseite um; die Einstellung gilt für die ganze Welt und sofort bei allen. Solange er an ist, landen Spieler immer im Hauptmenü (auch mit „Überspringen“) und kommen nicht heraus: kein „Fortsetzen“, keine Szenen, Makros oder Einstellungen, Umschalt+M und Foundrys eigenes Esc-Menü wirken nicht. „Mein Charakter“ und „Spiel verlassen“ sind immer da. Alles ist nur zum Nachsehen: keine Notizen (vorhandene erscheinen zum Lesen), keine neuen Quests, kein Status ändern, kein „Im Journal öffnen“, Journale nur im Lesefeld. Online den Modus einfach auslassen, dann gilt alles wie gewohnt. Spielleitung und Anzeigekonten sind nie gesperrt. Spielsysteme lesen den Zustand über `game.settings.get("fantasy-hauptmenue", "tischModus")` bzw. `api.tischModus()`; Midgard 5 CMT schaltet damit die Felder des Charakterbogens auf Nur-Lesen; Lernen und Grad-Aufstiege gehen dort weiter. Die Sperre ist Bedienung, keine Rechteverwaltung: was ein Spieler darf, regeln weiterhin Foundrys Rollen und Besitzrechte.
- **Pause:** Pausiert die Spielleitung das Spiel, springt die Startseite auf (Vorgabe: bei Spielern) und schließt sich mit dem Ende der Pause wieder, sofern sie durch die Pause geöffnet wurde. Einstellbar unter „Beim Betreten der Welt“.
- **Schließen-X** oben rechts: erscheint nur, solange ein Bereich offen ist, und schließt ihn. Die Startseite verlässt man über „Fortsetzen“.
- Gruppe, Lore, Weltkarte, Wichtige Personen und Quests gehören zur Vorgabe; ältere Einstellungen ergänzt das Modul beim ersten Start der Spielleitung einmalig. Lore, Weltkarte und Quests erscheinen, sobald ihr Ziel eingetragen ist.
- **Makro-Kompendium** „Fantasy-Hauptmenü: Makros“: *Startseite öffnen oder schließen*, *Startseite allen zeigen (Spielleitung)*, *Nächster Akt (Spielleitung)*. Einfach aus dem Kompendium in die Hotbar ziehen.
- **Google Fonts importieren** (Moduleinstellungen › Schriften, oder Knopf neben „Schrift für Titel und Menü“): eigenes Fenster mit 42 vorgeprüften Fantasy-Schriften (Titel, Zierschrift, Lesetext, Pixel) samt Schriftprobe, Suche und freiem Import jedes Namens von fonts.google.com, darunter die importierten Schriften mit Probe und Entfernen. Die Dateien (latin, latin-ext; Schnitte 400/700, soweit vorhanden) werden in `worlds/<welt>/fantasy-hauptmenue/schriften/` hochgeladen und von dort an alle ausgeliefert. Wählbar für Titel und Menü, Karten und Fließtext.
- **Gruppe in den Einstellungen:** je Mitglied ein zugeordneter Spieler (automatisch, kein Spieler, oder ein bestimmter Benutzer) und ein Porträt-Editor (Klick aufs Vorschaubild): Ausschnitt ziehen, zoomen, wahlweise anderes Bild. Zweisprachige Namen aus Übersetzungsmodulen („Mensch/Human“) erscheinen nur in Foundrys Sprache.
- **Anzeigekonten** (Spielbrett, Tischbildschirm) lassen sich ausnehmen: Ihnen erscheint die Startseite nie von selbst.
- **Vorlagen** im Fenster: „Kino-Leiste“ und „Zeit der Asche (PF2e)“ setzen Anordnung, Titel und Oberfläche mit einem Klick; Menüeinträge bleiben erhalten.
- Seitenleiste: Ankündigung (z. B. nächste Sitzung) und die Gruppe mit Bild, Spielername und Anwesenheit (bei der Leiste nur die Ankündigung).
- Fußzeile mit wechselnden Tipps oder Zitaten wie auf einem Ladebildschirm.
- Musik in Schleife (Playlist-Lautstärke mal eigenem Regler in Prozent, blendet beim Fortsetzen aus, Stummschalter außer bei der Leiste), Klänge beim Auswählen und Bestätigen (Oberflächen-Lautstärke).
- Standardbeschriftungen in Foundrys Sprache: Deutsch, Englisch, Französisch, Spanisch, Portugiesisch (Brasilien), Italienisch. Eigene Beschriftungen ersetzen sie.
- Bedienung mit Maus oder Tastatur: Pfeile oder W/S wählen (bei der Leiste auch links/rechts), Enter bestätigt, Esc setzt fort bzw. schließt das Lesefeld. Foundry erhält die Tasten währenddessen nicht.
- „Bewegung reduzieren“ des Betriebssystems schaltet Kamerafahrt, Partikel und Einblendungen ab.

## Einstellen

Das Fenster „Hauptmenü gestalten“ ist in Reiter gegliedert: Start (Vorlage, Stil, Farben, wann es erscheint), Bild & Akte, Effekte & Linien (Darstellungsprofil glatt/pixel mit Kontur, Schatten, Linienstil, Menü-Markierung, Band hinter dem Menü, Bewegung und Partikel, jeweils mit Farbwahl; „automatisch“ folgt dem Profil), Titel & Schrift (je eine Schrift für Titel, Zeile darüber, Untertitel, Menü, Karten und Fließtext, jeweils mit Größe in Prozent, Stärke Standard/dünn/normal/fett als Knöpfe und frei wählbarer Farbe), Menü & Inhalte, Gruppe & Personen, Ton.

Spieleinstellungen › Moduleinstellungen › Fantasy-Hauptmenü › **Hauptmenü gestalten** (nur Spielleitung). Dort auch:

- **Vorschau** zeigt das Menü mit den ungespeicherten Eingaben.
- **Speichern und allen zeigen** schickt das Menü an alle verbundenen Spieler, etwa zu Sitzungsbeginn oder als Pausenbildschirm.
- Journale, Szenen und Makros einfach aus der Seitenleiste auf das Zielfeld eines Eintrags ziehen.
- Beim Betreten der Welt zeigen: allen, nur Spielern, nur der Spielleitung oder niemandem; wahlweise nur einmal pro Sitzung.

Jeder Spieler kann es für seinen Browser mit „Hauptmenü beim Start überspringen“ abschalten. Ruckelt die Startseite auf einem Gerät, schaltet **Effekte sparen** dort Partikel, Kamerafahrt und bewegte Titel ab (wie die Systemeinstellung „Bewegung reduzieren“). Unabhängig davon stehen Hintergrund, Partikel und Titel still, solange ein Bereich (Gruppe, Lore …) offen ist. **Umschalt+M** öffnet und schließt es jederzeit (in den Steuerungseinstellungen änderbar).

Für Makros und andere Module:

```js
game.modules.get("fantasy-hauptmenue").api.oeffnen();
game.modules.get("fantasy-hauptmenue").api.anAlle();   // nur Spielleitung
game.modules.get("fantasy-hauptmenue").api.tischSetzen(true);   // Tischmodus an (nur Spielleitung), ohne Angabe umschalten
```

Hooks: `fantasyHauptmenueGeoeffnet` (mit dem Wurzelelement), `fantasyHauptmenueGeschlossen` und `fantasyHauptmenueTischmodus` (an).

## Installieren

Auf dem eigenen Foundry-Server: `python3 einspielen.py` kopiert das Modul nach `%LOCALAPPDATA%\FoundryVTT\Data\modules\fantasy-hauptmenue` (anderer Ort als Argument oder in `HAUPTMENUE_ZIEL`) und sichert den vorherigen Stand. Danach in der Welt unter „Module verwalten“ aktivieren bzw. die Welt neu laden. Alternativ erzeugt `python3 packen.py` das Paket `fantasy-hauptmenue.zip`; so entpacken, dass `Data/modules/fantasy-hauptmenue/module.json` existiert.

## Ohne Neuladen

Gespeicherte Einstellungen wirken sofort bei allen verbundenen Spielern: Eine offene Startseite baut sich ohne Einblendung neu auf, ein offener Bereich bleibt offen, laufende Musik läuft weiter (neue Lautstärke greift sofort). Beim Betreten der Welt verdeckt ein Vorhang mit dem Hintergrundbild den Aufbau der Spielfläche; Einblendungen dauern höchstens etwa eine halbe Sekunde.

## Aktualisieren

Ohne Manifest-Adresse kann Foundry das Modul nicht selbst aktualisieren. Von Hand:

- Nur Code oder Stile geändert (der übliche Fall): Dateien in `Data/modules/fantasy-hauptmenue/` ersetzen, dann im Browser neu laden (F5, notfalls Strg+F5). Jeder Spieler bekommt die neue Fassung beim nächsten Laden. Kein Neustart von Foundry nötig.
- `module.json` geändert (neue Version, neue Sprache, neue Dateien): zusätzlich die Welt einmal verlassen und neu starten („Zurück zur Einrichtung“), Foundry selbst muss nicht neu starten.

Mit einer öffentlich erreichbaren `module.json` (Manifest) und einem ZIP je Version bietet Foundry Updates in der Einrichtung selbst an.

## Makro-Kompendium bauen

Die Makros liegen als JSON in `packs-quelle/makros/`; daraus entsteht `packs/makros` (LevelDB, wie Foundry 13/14 es erwartet):

```bash
npm install @foundryvtt/foundryvtt-cli
node werkzeuge/makros_bauen.mjs node_modules/@foundryvtt/foundryvtt-cli
```

## Testen

```bash
node test/hauptmenue_test.mjs
```

Läuft mit Playwright gegen eine kleine Foundry-Attrappe (`test/attrappe.js`) direkt auf den Quelldateien. Ein Ordner als Argument speichert Bildschirmfotos.

Eigene Hintergründe, Musik und Logos bringt die Spielleitung selbst mit; das Modul enthält keine fremden Bilder oder Klänge.
