# Anforderung: Gestaltung der Charakterkarten (Gruppenansicht)

Dieses Dokument beschreibt, was das Modul „Fantasy-Hauptmenü“ (Foundry VTT) für neue Kartenrahmen und Zusatzelemente braucht. Es ist als Auftrag an ein Grafik- und Code-Werkzeug gedacht. Die Ergebnisse (SVG, HTML/CSS) werden danach in das Modul eingebaut.

## 1. Worum es geht

Die Gruppenansicht zeigt je Charakter eine Karte im Hochformat (Seitenverhältnis 2:3, auf dem Bildschirm 230 bis 400 px breit). Bisher ist der Rahmen ein gemaltes Bild (`grafiken/<stil>/karte.webp`, 1024 × 1536). Stattdessen sollen Rahmen und Zierelemente fest codiert werden (SVG und CSS), damit sie scharf skalieren, ohne Bilddateien auskommen und sich an wechselnde Inhalte anpassen.

Das Modul ist systemunabhängig (Midgard, Pathfinder 2e, später Sci-Fi und anderes). Die Karte muss deshalb mit unterschiedlich vielen Werten zurechtkommen.

## 2. Was auf einer Karte steht

Immer vorhanden:

| Platz | Inhalt | Länge |
|---|---|---|
| Name | Name des Charakters | bis ca. 24 Zeichen, einzeilig, wird sonst mit „…“ gekürzt |
| Spieler | Name des Spielers und Online-Punkt, nur bei Spielercharakteren | bis ca. 20 Zeichen |
| Porträt | Bild des Charakters, beliebiges Format, wird zugeschnitten | Fenster mit Rundung oder Zierrand |

Standardfelder, die jeder Stil vorbelegt, die sich aber ausblenden lassen (nicht jedes System hat sie):

| Platz | Inhalt | Beispiel |
|---|---|---|
| Stufe | Zahl, 1 bis 3 Stellen | 7, 12, 100 |
| Volk und Klasse | zwei Texte, durch Punkt getrennt | „Elfe · Klerikerin“, bis ca. 32 Zeichen zusammen |
| Vorräte | 0 bis 4 Werte aus aktuellem Wert und Höchstwert | LP 54/78, AP 12/20, Ausdauer 8/10, Mana 30/45 |

Optional, nach Einstellung des Spielleiters:

| Platz | Inhalt |
|---|---|
| Zusatzwerte | 0 bis 3 kleine Felder mit Kurzbeschriftung und Zahl oder Kurztext (RK, Ruf, Beruf, Heldenpunkte) |
| Knöpfe | zwei Schaltflächen unten: „Bogen“ und „Notizen“ (Text und Symbol), echte Buttons |

Alle Texte sind echter Text, kein Teil der Grafik. Die Grafik liefert nur Rahmen, Platten, Siegel, Zierlinien und Leistenhintergründe.

## 3. Was der Rahmen leisten muss

1. **Variable Inhalte.** Die Vorräte-Zone muss mit 0, 1, 2, 3 oder 4 Werten gut aussehen. Empfehlung: eine Platte, die sich gleichmäßig teilen lässt (Trennlinien erscheinen nur zwischen vorhandenen Werten), oder mehrere Plattenvarianten (`werte-0` bis `werte-4`). Ohne Werte entfällt die Platte oder schrumpft.
2. **Optionale Zusatzzeile.** Unter den Vorräten kann eine schmale Zeile mit bis zu drei kleinen Feldern erscheinen. Sie muss entfallen können, ohne dass die Karte leer oder unfertig wirkt.
3. **Stufe nicht erzwingen.** Das Siegel für die Stufe muss sich weglassen lassen. Der Rest der Karte darf dann nicht aus dem Gleichgewicht geraten (eigene Variante `ohne-siegel`).
4. **Skalierung.** Alles skaliert mit der Kartenbreite. Texte werden später in `cqw` (Prozent der Kartenbreite) gesetzt. Keine festen Pixelmaße im Entwurf, außer Linienstärken, die bei 230 px Breite noch sichtbar sein müssen (mindestens 1 px effektiv).
5. **Lesbarkeit.** Kontrast zwischen Text und Platte mindestens 4,5:1 (WCAG AA). Die kleinste Schrift auf der Karte ist rund 10 px groß, die Platten müssen dafür genug Höhe haben.
6. **Porträtfenster.** Das Fenster ist transparent ausgeschnitten, das Porträt liegt darunter. Der Rahmen liegt über dem Porträt, Text und Knöpfe über dem Rahmen.
7. **Farben als Variablen.** Keine festen Farbwerte für Akzente. Der Rahmen nutzt CSS-Variablen: `--fhm-akzent` (Hauptakzent, vom Spielleiter wählbar), `--fhm-text` (Textfarbe), `--fhm-schatten` (sehr dunkel), `--fhm-tiefe` (dunkle Fläche). Weitere Farben dürfen als Ableitung davon gebildet werden (`color-mix(...)`).
8. **Zustände.** Bei Hover hebt sich die Karte um 10 px und bekommt einen Schein in `--fhm-akzent`. Das macht das Modul selbst; der Rahmen braucht nichts dafür, darf aber nichts dagegen tun (kein `overflow: hidden` am äußeren Element, das den Schein abschneidet).
9. **Ecken und Kanten.** Der Umriss darf unregelmäßig sein (Zinnen, Schnörkel), muss aber in ein Rechteck mit Seitenverhältnis 2:3 passen und innen mit transparentem oder festem Hintergrund enden.

## 4. Stile

Je Spielsystem ein eigener Stil. Vorhanden sind Midgard (Pixelschrift, Blau und Gold) und Pathfinder (Rot und Gold, gemalter Stil). Gewünscht werden weitere Stile, sobald das Grundgerüst steht. Mehrere Entwürfe pro Stil sind willkommen. Bitte je Stil angeben: Name, Stimmung in einem Satz, Farbpalette (als Variablen), Schriftempfehlung (siehe 6).

## 5. Lieferformat

- **Rahmen:** eine SVG-Datei je Stil und Variante, `viewBox="0 0 1024 1536"`, ohne feste `width`/`height`, ohne eingebettete Bitmaps (`<image>` ist nicht erlaubt), keine externen Verweise. Farben über `var(--fhm-akzent)` und Ableitungen, nicht als feste Werte.
- **Alternativ reines CSS** (Verläufe, `clip-path`, `border-image` mit Inline-SVG als `data:`-URI) für Elemente, die im SVG schwer zu bauen sind.
- **Dateinamen:** `karte-<stil>.svg`, Varianten als `karte-<stil>-werte-2.svg`, `karte-<stil>-ohne-siegel.svg` usw.
- **Lagebeschreibung:** zu jedem Rahmen eine Tabelle mit den Flächen für Name, Spieler, Porträtfenster, Siegel, Volk/Klasse, Wertezone (je Variante), Zusatzzeile und Knöpfe, jeweils in **Prozent der Kartenbreite und -höhe** (links, oben, Breite, Höhe). Der Einbau übernimmt diese Werte direkt in die CSS-Tabelle des Moduls.
- **Gewicht:** ein Rahmen unter 60 KB, alle zusammen unter 400 KB.
- **Barrierefreiheit:** reine Zierelemente mit `aria-hidden="true"` oder als Hintergrund. Keine Information nur über Farbe (der Zustand „knapp“ bei niedrigen Werten wird zusätzlich durch ein Ausrufezeichen angezeigt).

## 6. Schriften

Nur Schriften, die im öffentlichen Repository erlaubt sind: eigene Schriften des Moduls (`schriften/`, zurzeit Pixelify Sans unter SIL OFL und Systemschriften) oder freie Lizenzen (OFL, Apache 2.0). Keine kommerziellen Schriften (zum Beispiel Belwe). Bitte bei jedem Vorschlag die Lizenz nennen.

## 7. Rechtliches

Das Repository ist öffentlich. Alle gelieferten Grafiken und Texte müssen eigenes Werk sein oder unter einer freien Lizenz stehen, die Weitergabe erlaubt. Keine Logos, Zeichen, Rahmen oder Schriften fremder Spiele und Verlage. Keine Regeltexte. Bitte bei jeder Lieferung bestätigen, dass dies erfüllt ist.

## 8. Technischer Stand im Modul (zur Orientierung)

- Aufbau einer Karte (HTML): `article.fhm-karte` enthält `.fhm-karte-innen` mit `.fhm-karte-fenster` (Porträt), `.fhm-karte-kopf` (`h3` Name, `.fhm-spieler`) und `.fhm-karte-fuss` (`.fhm-siegelzeile` mit `.fhm-stufe`, `.fhm-herkunft`, `.fhm-werte` mit `.fhm-wert`-Feldern, `.fhm-tp`-Leisten, `.fhm-karte-knoepfe`).
- Im Rahmenmodus liegen alle diese Teile absolut positioniert über dem Rahmen; die Flächen stehen als Prozentwerte in `styles/hauptmenue.css` (Abschnitt „Gemalte Kartenrahmen“).
- **Felderliste:** Welche Werte angezeigt werden, regelt eine Liste je Spielsystem (`module/kartenfelder.mjs`, Einstellung `kartenFelder`). Stand jetzt versorgt sie die festen Plätze Stufe, Volk, Klasse und die Vorräte. Weitere Zahl- und Textfelder (Zusatzwerte) und die Bedienung im Einstellungsfenster sind noch nicht eingebaut. Der Rahmen soll sie trotzdem schon vorsehen (siehe 3.2).
- Vorräte tragen die Kennung des Wertes als Klasse (`fhm-balken-tp`, `fhm-balken-lp`, `fhm-balken-ap`, später beliebige weitere). Der Rahmen sollte für unbekannte Kennungen eine neutrale Leistenfarbe vorsehen (Akzentfarbe).

## 9. Was ich vom Ergebnis erwarte

1. Eine kurze Beschreibung des Entwurfs mit Stimmung und Farbvariablen.
2. Die SVG- und CSS-Dateien nach Abschnitt 5.
3. Die Lagetabelle je Rahmen und Variante.
4. Eine Vorschau (HTML-Seite) mit Karten für diese Fälle: Midgard-Charakter (Grad, LP und AP), PF2e-Charakter (Stufe, TP), System ohne Stufe und Klasse mit vier Vorräten, Karte mit langem Namen und langem Volk/Klasse-Text, Karte ohne Spieler (NSC), Breite 230 px und 400 px.
5. Die Bestätigung nach Abschnitt 7.
