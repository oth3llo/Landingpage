// Gestaltung nach Spielsystem: Schriften, Begriffe und die Werte auf den Charakterkarten.
// „auto“ erkennt Midgard am System (z. B. midgard5-cmt), alles andere bekommt den Pathfinder-Stil.
import { t } from "./konfiguration.mjs";

export const PROFILE = {
  pathfinder: {
    titel: '"Modesto Condensed", "Amiri", serif',
    lese: '"Amiri", "Signika", Georgia, serif',
    marke: '"Signika", "Roboto", sans-serif',
    kartengrafik: true, // grafiken/pathfinder/karte.webp
    siegelAbdecken: false, // Siegel der Grafik ist geprägt: glatte Wachsfläche darüberlegen, sonst nur die Zahl
    karteName: '"Modesto Condensed", "Amiri", serif',
    karteText: '"Signika", "Roboto", sans-serif',
  },
  midgard: {
    // Belwe zuerst, falls in Foundrys Schriftverwaltung (oder auf dem Rechner) vorhanden; sie liegt dem Modul nicht bei
    titel: '"Belwe", "Belwe Medium BT", "Belwe Lt BT", "Alegreya SC", "Alegreya", "Palatino Linotype", Georgia, serif',
    lese: '"Alegreya", "Palatino Linotype", Georgia, serif',
    marke: '"Alegreya SC", "Alegreya", Georgia, serif',
    kartengrafik: true, // grafiken/midgard/karte.webp: gemalter Kartenrahmen statt CSS-Rahmen
    siegelAbdecken: false,
    // Pixelschrift passend zum Pixel-Rahmen; bewusst eine gut lesbare (Pixelify Sans, SIL OFL, liegt bei)
    karteName: '"Pixelify Sans", "Alegreya SC", sans-serif',
    karteText: '"Pixelify Sans", "Alegreya SC", sans-serif',
  },
};

export function stilVon(k) {
  if (k.stil && k.stil !== "auto") return k.stil;
  return /midgard/i.test(game.system?.id ?? "") ? "midgard" : "pathfinder";
}

/** Schriften als CSS-Variablen; eine eigene Wahl im Fenster geht für Titel und Leiste vor. */
export function schriften(k) {
  const p = PROFILE[stilVon(k)];
  const eigen = (name, rueckfall) => (name ? `"${name.replace(/"/g, "")}", ${rueckfall}` : rueckfall);
  return {
    titel: eigen(k.schrift, p.titel), lese: eigen(k.leseSchrift, p.lese), marke: p.marke,
    ober: eigen(k.schriftOber || k.schrift, p.titel), unter: eigen(k.schriftUnter || k.schrift, p.titel), menue: eigen(k.schriftMenue || k.schrift, p.titel),
    karteName: eigen(k.kartenSchrift, p.karteName), karteText: eigen(k.kartenSchrift, p.karteText),
  };
}

/** Begriff je Stil: zuerst HAUPTMENUE.Stil.<stil>.<schluessel>, sonst der allgemeine. */
export function begriff(k, schluessel) {
  const eigen = `HAUPTMENUE.Stil.${stilVon(k)}.${schluessel}`;
  const text = game.i18n.localize(eigen);
  return text !== eigen ? text : t(schluessel);
}
