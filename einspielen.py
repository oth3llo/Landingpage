#!/usr/bin/env python3
"""Kopiert das Modul in den Foundry-Datenordner des eigenen Servers.

Aufruf (aus dem Repo-Wurzelverzeichnis):
    python3 einspielen.py [Zielordner]

Ohne Angabe gilt %LOCALAPPDATA%\\FoundryVTT\\Data\\modules\\fantasy-hauptmenue (Standardort von
Foundry unter Windows); auch die Umgebungsvariable HAUPTMENUE_ZIEL setzt den Zielordner.

Kopiert werden dieselben Teile wie im Paket (packen.py), ohne Tests und Werkzeuge. Der
bisherige Inhalt des Zielordners wird vorher nach .einspielen-sicherung/ im Repo gesichert
(nur die jeweils letzte Fassung, nicht im Git). Der Zielordner muss fantasy-hauptmenue heißen
und in einem Ordner „modules“ liegen; andere Ordner fasst das Skript nie an.

Danach: Welt im Browser neu laden (F5). Hat sich module.json geändert, Foundry neu starten.
"""
import json
import os
import shutil
import sys

HIER = os.path.dirname(os.path.abspath(__file__))
NAME = "fantasy-hauptmenue"
TEILE = ["module.json", "hauptmenue.mjs", "module", "styles", "lang", "schriften", "grafiken", "packs", "beispiele", "README.md"]
SICHERUNG = os.path.join(HIER, ".einspielen-sicherung", NAME)


def zielordner():
    if len(sys.argv) > 2:
        sys.exit(__doc__)
    if len(sys.argv) == 2:
        return sys.argv[1]
    if os.environ.get("HAUPTMENUE_ZIEL"):
        return os.environ["HAUPTMENUE_ZIEL"]
    lokal = os.environ.get("LOCALAPPDATA")
    if not lokal:
        sys.exit("Kein Zielordner angegeben und LOCALAPPDATA nicht gesetzt (kein Windows?).\n\n" + __doc__)
    return os.path.join(lokal, "FoundryVTT", "Data", "modules", NAME)


def main():
    ziel = os.path.abspath(zielordner())
    if os.path.basename(ziel) != NAME or os.path.basename(os.path.dirname(ziel)) != "modules":
        sys.exit(f"Zielordner muss modules{os.sep}{NAME} sein, ist aber: {ziel}")
    with open(os.path.join(HIER, "module.json"), encoding="utf-8") as f:
        neu = json.load(f)["version"]

    alt = None
    if os.path.isdir(ziel):
        try:
            with open(os.path.join(ziel, "module.json"), encoding="utf-8") as f:
                alt = json.load(f).get("version")
        except (OSError, ValueError):
            pass
        if os.path.isdir(SICHERUNG):
            shutil.rmtree(SICHERUNG)
        shutil.copytree(ziel, SICHERUNG)
    try:
        if os.path.isdir(ziel):
            shutil.rmtree(ziel)
        os.makedirs(ziel)
        for teil in TEILE:
            quelle = os.path.join(HIER, teil)
            if os.path.isdir(quelle):
                shutil.copytree(quelle, os.path.join(ziel, teil))
            elif os.path.isfile(quelle):
                shutil.copy2(quelle, ziel)
    except OSError as fehler:
        # z. B. eine Datei, die Windows gerade gesperrt hält (Kompendium packs/): Ziel kann halb leer sein
        sys.exit(f"Kopieren fehlgeschlagen: {fehler}\nFoundry beenden und erneut aufrufen; "
                 f"der vorherige Stand liegt in {SICHERUNG}.")

    print(f"{NAME} {neu} eingespielt nach {ziel}" + (f" (vorher {alt}, gesichert in {SICHERUNG})" if alt else ""))
    print("Jetzt die Welt im Browser neu laden; bei geänderter module.json Foundry neu starten.")


if __name__ == "__main__":
    main()
