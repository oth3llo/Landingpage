#!/usr/bin/env python3
"""Packt das Modul als foundry/fantasy-hauptmenue.zip (ohne Tests) zum Installieren.

Aufruf (aus dem Repo-Wurzelverzeichnis):
    python3 foundry/hauptmenue/packen.py
"""
import os
import zipfile

HIER = os.path.dirname(os.path.abspath(__file__))
ZIEL = os.path.join(HIER, "..", "fantasy-hauptmenue.zip")
TEILE = ["module.json", "hauptmenue.mjs", "module", "styles", "lang", "schriften", "grafiken", "packs", "beispiele", "README.md"]

with zipfile.ZipFile(ZIEL, "w", zipfile.ZIP_DEFLATED) as z:
    for teil in TEILE:
        pfad = os.path.join(HIER, teil)
        if os.path.isfile(pfad):
            z.write(pfad, teil)
            continue
        for wurzel, _, dateien in os.walk(pfad):
            for d in sorted(dateien):
                voll = os.path.join(wurzel, d)
                z.write(voll, os.path.relpath(voll, HIER))
print("gepackt:", os.path.normpath(ZIEL))
