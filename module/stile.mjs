// Gestaltung nach Spielsystem: Schriften, Begriffe und die Werte auf den Charakterkarten.
// „auto“ erkennt den Stil an der Systemkennung (SYSTEM_STILE in konfiguration.mjs): Sonder-Designs für
// Pathfinder und Midgard, sonst das passende Basis-Design (Fantasy, Sci-Fi, Cyberpunk, Modern), Rückfall Fantasy.
import { stilVon, t } from "./konfiguration.mjs";

export { stilVon };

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
  // Basis-Designs: nur mitgelieferte Schriften (schriften/, SIL OFL), damit sie in jedem System gleich aussehen
  fantasy: {
    titel: '"Cinzel", "Alegreya SC", "Palatino Linotype", Georgia, serif',
    lese: '"Alegreya", "Palatino Linotype", Georgia, serif',
    marke: '"Alegreya SC", "Alegreya", Georgia, serif',
    kartengrafik: false,
    siegelAbdecken: false,
    karteName: '"Cinzel", "Alegreya SC", Georgia, serif',
    karteText: '"Alegreya SC", "Alegreya", Georgia, serif',
  },
  scifi: {
    titel: '"Exo 2", "Segoe UI", "Roboto", sans-serif',
    lese: '"Exo 2", "Segoe UI", "Roboto", sans-serif',
    marke: '"Exo 2", "Segoe UI", "Roboto", sans-serif',
    kartengrafik: false,
    siegelAbdecken: false,
    karteName: '"Exo 2", "Segoe UI", sans-serif',
    karteText: '"Exo 2", "Segoe UI", sans-serif',
  },
  cyberpunk: {
    titel: '"Chakra Petch", "Bahnschrift", "Roboto Condensed", sans-serif',
    lese: '"Chakra Petch", "Segoe UI", "Roboto", sans-serif',
    marke: '"Chakra Petch", "Consolas", monospace',
    kartengrafik: false,
    siegelAbdecken: false,
    karteName: '"Chakra Petch", "Bahnschrift", sans-serif',
    karteText: '"Chakra Petch", "Consolas", monospace',
  },
  modern: {
    titel: '"Inter Tight", "Helvetica Neue", "Segoe UI", Arial, sans-serif',
    lese: '"Inter Tight", "Helvetica Neue", "Segoe UI", Arial, sans-serif',
    marke: '"Inter Tight", "Helvetica Neue", "Segoe UI", Arial, sans-serif',
    kartengrafik: false,
    siegelAbdecken: false,
    karteName: '"Inter Tight", "Helvetica Neue", Arial, sans-serif',
    karteText: '"Inter Tight", "Helvetica Neue", Arial, sans-serif',
  },
};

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

const PIXEL_SCHRIFT = /pixel|silkscreen|press start|vt323|tiny5|jacquard/i;
export const istPixelschrift = (name) => PIXEL_SCHRIFT.test(String(name ?? ""));

/** Voreinstellungen je Darstellungsprofil */
const PROFILWERTE = {
  glatt: { titelLinie: "an", linie: "graviert", zeiger: "leuchten", band: "aus", bewegung: "weich", partikel: "rund" },
  pixel: { titelLinie: "an", linie: "pixel", zeiger: "pfeil", band: "an", bewegung: "stufig", partikel: "pixel" },
};

/**
 * Kontur und Schatten, wie das Profil sie ohne eigene Wahl vorsieht. Karten und Fließtext liegen auf gemalten
 * Platten bzw. Pergament und behalten dann die Schatten des Stils (beides aus).
 */
export function textVorgabe(profil, platz) {
  const titel = platz === "titel", eigenerStil = platz === "karten" || platz === "lese";
  const pixel = profil === "pixel";
  return {
    kontur: { an: !eigenerStil, breite: pixel ? 2 : 1, farbe: "#120a05" },
    schatten: { an: !eigenerStil, deckkraft: pixel ? 100 : titel ? 75 : 85, weich: pixel ? 0 : titel ? 12 : eigenerStil ? 4 : 8, x: pixel ? 4 : 0, y: pixel ? 4 : titel ? 4 : 2, farbe: "#000000" },
  };
}

/**
 * Effekte mit aufgelöster Automatik. Profil „auto“: pixel, sobald eine Pixelschrift gewählt ist oder der Stil einen
 * Pixel-Kartenrahmen nutzt (Midgard), sonst glatt. Farben "" = Vorgabe aus Thema bzw. Akzent.
 */
export function effekteWirksam(k) {
  const e = k.effekte;
  const pixel = [k.schrift, k.schriftOber, k.schriftUnter, k.schriftMenue, k.kartenSchrift].some(istPixelschrift)
    || (stilVon(k) === "midgard" && !k.kartenSchrift);
  const profil = e.profil === "auto" ? (pixel ? "pixel" : "glatt") : e.profil;
  const v = PROFILWERTE[profil];
  const wert = (n) => (e[n] === "auto" ? v[n] : e[n]);
  return {
    profil, titelLinie: wert("titelLinie") === "an",
    linie: wert("linie"), zeiger: wert("zeiger"), band: wert("band") === "an", bewegung: wert("bewegung"), partikel: wert("partikel"),
    linienFarbe: e.linienFarbe, bandFarbe: e.bandFarbe, bandDeckkraft: e.bandDeckkraft,
    // je Schrift: eigene Werte oder die Vorgabe des Profils
    text: Object.fromEntries(Object.entries(k.schriftStil ?? {}).map(([p, st]) => {
      const v = textVorgabe(profil, p);
      return [p, { kontur: st.kontur ?? v.kontur, schatten: st.schatten ?? v.schatten }];
    })),
    // „Goldglanz“ wird im Pixelprofil zu harten Farbstufen
    stufen: k.titelStil === "stufen" || (profil === "pixel" && k.titelStil === "glanz"),
  };
}
