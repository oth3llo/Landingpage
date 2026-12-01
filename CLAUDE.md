# Hinweise für Claude

Foundry-VTT-Modul „Fantasy-Hauptmenü“ (Modul-ID `fantasy-hauptmenue`): Startbildschirm über der Welt. Systemunabhängig: Sonder-Designs für Pathfinder und Midgard, Basis-Designs Fantasy, Sci-Fi, Cyberpunk und Modern für alle übrigen Systeme. Erkennung über `SYSTEM_STILE` in `module/konfiguration.mjs`, Rückfall Fantasy; Basis-Designs nur mit mitgelieferten OFL-Schriften und ohne Grafiken. Projektsprache ist Deutsch, auch in Commits und Kommentaren.

Das Spielsystem Midgard 5 liegt getrennt in `oth3llo/Midgard`; hier keine systemspezifischen Abhängigkeiten einbauen, die ohne dieses System brechen (Erkennung über die Systemkennung, Rückfall auf einen neutralen Stil).

## Wo Änderungen hingehören

- Wird direkt aus diesen Dateien geladen, kein Bauschritt: `hauptmenue.mjs`, `module/`, `styles/`, `lang/`, `grafiken/`, `schriften/`, `beispiele/`, `module.json`.
- `python3 packen.py` erzeugt `fantasy-hauptmenue.zip` (Paket zum Installieren, ohne Tests).
- Das Makro-Kompendium `packs/makros` wird aus `packs-quelle/makros/*.json` mit `werkzeuge/makros_bauen.mjs` gebaut (braucht `@foundryvtt/foundryvtt-cli`), nie von Hand bearbeiten.
- Das Repo ist öffentlich: keine fremden Bilder, Klänge oder kommerziellen Schriften (z. B. Belwe) und keine Regeltexte einchecken.

## Testen

```bash
node test/hauptmenue_test.mjs
node test/mobil_test.mjs        # Smartphones (Hoch-/Querformat, Touch)
node test/tisch_test.mjs        # Tischmodus (Spieler bleiben im Menü, nur lesen)
```

Playwright gegen eine Foundry-Attrappe (`test/attrappe.js`), direkt auf den Quelldateien.

## Einspielen

`python3 einspielen.py` kopiert das Modul in den Foundry-Datenordner des eigenen Servers (Standard `%LOCALAPPDATA%\FoundryVTT\Data\modules\fantasy-hauptmenue`, Sicherung in `.einspielen-sicherung/`). Nur auf ausdrücklichen Wunsch, nie während einer laufenden Spielsitzung. Neue Version: `version` in `module.json` erhöhen. Kein `manifest`/`download` eintragen, solange nur eingespielt wird. Keine persönlichen Pfade oder Namen ins Repo schreiben, es ist öffentlich.
