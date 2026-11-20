# Kartenrahmen (Midgard und Pathfinder)

`midgard/karte.webp` und `pathfinder/karte.webp` (je 1024 × 1536, 2:3): gemalte Rahmen der Charakterkarten, von der Nutzerin bereitgestellt.
Das Porträtfenster wurde aus der Vorlage freigestellt (helle, farblose Pixel von der Mitte aus bis zum Goldrahmen).

Die Flächen für Name, Spieler, Grad, Rasse/Typ, LP/AP und Knöpfe sind in `styles/hauptmenue.css`
(Abschnitt „Gemalte Kartenrahmen“, Tabelle je Stil) als Prozentwerte dieser Vorlage hinterlegt. Bei einer neuen Grafik
mit anderem Aufbau müssen diese Werte angepasst werden.

Schablonen für überarbeitete Rahmen: `midgard/schablone.png` und `pathfinder/schablone.png` (glattes Siegel für die Zahl, keine Grad-Platte, LP/AP-Felder bzw. ein TP-Feld). Nach dem Einbau einer neuen Grafik die Flächen in `styles/hauptmenue.css` neu ausmessen und `siegelAbdecken` im Profil (`module/stile.mjs`) abschalten.

Stand 1.11.0: beide Rahmen nach den Schablonen überarbeitet (glattes Siegel, LP/AP- bzw. TP-Feld, keine Grad-Platte), neu ausgemessen; `siegelAbdecken` ist aus.
