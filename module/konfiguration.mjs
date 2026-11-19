// Gespeicherte Gestaltung des Hauptmenüs: Vorgaben, Themen, Eintragsarten und Lesen der Einstellung.
export const MODUL_ID = "fantasy-hauptmenue";

/** Farbthemen. Jede Farbe lässt sich im Fenster über „Akzentfarbe“ übersteuern. */
export const THEMEN = {
  gold: { akzent: "#d9b56c", text: "#efe6d2", schatten: "#120c06", tiefe: "#1d140b" },     // Pergament und Gold (Midgard)
  karmesin: { akzent: "#d4473a", text: "#f3e3cf", schatten: "#140506", tiefe: "#2a0b0d" }, // Rot und Gold (Pathfinder)
  asche: { akzent: "#cfc8b6", text: "#e6e3dc", schatten: "#08090a", tiefe: "#15171a" },    // düster, entsättigt
  smaragd: { akzent: "#7fd1a2", text: "#e4f2e8", schatten: "#03100a", tiefe: "#0b2117" },  // Elfenwald
  frost: { akzent: "#9fd3ff", text: "#e8f3fb", schatten: "#050b14", tiefe: "#0e1c2c" },    // Nordlande
};

export const EFFEKTE = ["glut", "staub", "nebel", "gluehwuermchen", "schnee", "keine"];
export const POSITIONEN = ["links", "mitte", "leiste"];
export const TITELSTILE = ["glanz", "leuchten", "schlicht"];
export const AUSRICHTUNGEN = ["links", "mitte", "rechts"];
export const GEWICHTE = ["300", "400", "700"];
export const OBERFLAECHE = ["verdecken", "sichtbar"];
export const HOEHEN = ["oben", "mitte"];
export const SICHTBAR = ["alle", "spieler", "sl"];

/** Eintragsarten. ziel: welche Angabe die Art braucht (UUID oder Adresse). */
export const ARTEN = {
  fortsetzen: { icon: "fa-solid fa-play", ziel: null },
  charakter: { icon: "fa-solid fa-user-shield", ziel: null },
  untermenue: { icon: "fa-solid fa-folder-open", ziel: null },
  journal: { icon: "fa-solid fa-book-open", ziel: "uuid" },
  szene: { icon: "fa-solid fa-map", ziel: "uuid" },
  makro: { icon: "fa-solid fa-wand-sparkles", ziel: "uuid" },
  url: { icon: "fa-solid fa-arrow-up-right-from-square", ziel: "url" },
  einstellungen: { icon: "fa-solid fa-gear", ziel: null },
  abmelden: { icon: "fa-solid fa-door-open", ziel: null },
};

/** Ein leerer Name heißt: übersetzte Standardbeschriftung der Art verwenden. */
export const STANDARD = {
  thema: "gold",
  akzent: "",
  schrift: "Modesto Condensed",
  gewicht: "400",           // Schriftstärke für Titel und Menü (300 für dünne Schriften)
  oberflaeche: "verdecken", // verdecken: Vollbild über allem; sichtbar: unter Foundrys Bedienelementen
  obertitel: "",            // kleine Zeile über dem Titel
  titelStil: "glanz",
  titelAusrichtung: "rechts", // nur bei der Leiste
  titelHoehe: "mitte",        // nur bei der Leiste: oben oder mittig über der Leiste
  hintergrund: "",          // leer: Weltbild aus der Einrichtung, sonst eingebaute Berglandschaft
  akte: [],                 // Kapitel der Kampagne: { name, bild, akzent }; der aktuelle Akt bestimmt Hintergrund und Untertitel
  aktuellerAkt: -1,         // Index in akte, -1: keiner
  titelAusAkt: false,       // großer Titel = Name des laufenden Akts (statt Titel bzw. Weltname)
  logo: "",
  titel: "",                // leer: Name der Welt
  untertitel: "",
  position: "links",
  effekt: "glut",
  kamerafahrt: true,
  vignette: 60,
  musik: "",
  klangHover: "",
  klangKlick: "",
  ankuendigung: "",
  tipps: "",
  gruppeZeigen: true,
  anzeigen: "alle",         // wem das Menü beim Betreten der Welt erscheint: alle, spieler, sl, aus
  einmalProSitzung: false,  // nach Neuladen im selben Tab nicht erneut zeigen
  eintraege: [
    { art: "fortsetzen", name: "", ziel: "", sichtbar: "alle", aktiv: true },
    { art: "charakter", name: "", ziel: "", sichtbar: "alle", aktiv: true },
    { art: "journal", name: "", ziel: "", sichtbar: "alle", aktiv: true },
    { art: "einstellungen", name: "", ziel: "", sichtbar: "alle", aktiv: true },
    { art: "abmelden", name: "", ziel: "", sichtbar: "alle", aktiv: true },
  ],
};

const kopie = (o) => JSON.parse(JSON.stringify(o));

/** Ergänzt fehlende Felder aus den Vorgaben und verwirft unbekannte Werte. */
export function vervollstaendigen(roh) {
  const k = { ...kopie(STANDARD), ...(roh && typeof roh === "object" ? kopie(roh) : {}) };
  if (!THEMEN[k.thema]) k.thema = STANDARD.thema;
  if (!EFFEKTE.includes(k.effekt)) k.effekt = STANDARD.effekt;
  if (!POSITIONEN.includes(k.position)) k.position = STANDARD.position;
  if (![...SICHTBAR, "aus"].includes(k.anzeigen)) k.anzeigen = STANDARD.anzeigen;
  if (!TITELSTILE.includes(k.titelStil)) k.titelStil = STANDARD.titelStil;
  if (!AUSRICHTUNGEN.includes(k.titelAusrichtung)) k.titelAusrichtung = STANDARD.titelAusrichtung;
  if (!OBERFLAECHE.includes(k.oberflaeche)) k.oberflaeche = STANDARD.oberflaeche;
  if (!HOEHEN.includes(k.titelHoehe)) k.titelHoehe = STANDARD.titelHoehe;
  k.titelAusAkt = k.titelAusAkt === true;
  k.gewicht = String(k.gewicht);
  if (!GEWICHTE.includes(k.gewicht)) k.gewicht = STANDARD.gewicht;
  k.vignette = Math.min(100, Math.max(0, Number(k.vignette) || 0));
  if (!/^#[0-9a-f]{6}$/i.test(k.akzent)) k.akzent = "";
  if (!Array.isArray(k.akte)) k.akte = [];
  k.akte = k.akte.filter((a) => a && typeof a === "object").map((a) => ({
    name: String(a.name ?? "").trim(), bild: String(a.bild ?? "").trim(), akzent: /^#[0-9a-f]{6}$/i.test(a.akzent ?? "") ? a.akzent : "",
  }));
  k.aktuellerAkt = Number.isInteger(Number(k.aktuellerAkt)) ? Number(k.aktuellerAkt) : -1;
  if (k.aktuellerAkt < 0 || k.aktuellerAkt >= k.akte.length) k.aktuellerAkt = k.akte.length ? Math.min(Math.max(k.aktuellerAkt, -1), k.akte.length - 1) : -1;
  if (!Array.isArray(k.eintraege)) k.eintraege = kopie(STANDARD.eintraege);
  k.eintraege = k.eintraege
    .filter((e) => e && ARTEN[e.art])
    .map((e) => ({
      art: e.art, name: String(e.name ?? ""), ziel: String(e.ziel ?? "").trim(),
      sichtbar: SICHTBAR.includes(e.sichtbar) ? e.sichtbar : "alle", aktiv: e.aktiv !== false,
      ebene: e.ebene === 1 ? 1 : 0,
    }));
  // Untereinträge gehören zum nächsten Untermenü darüber; Untermenüs selbst sind nie eingerückt
  let elter = false;
  for (const e of k.eintraege) {
    if (e.art === "untermenue") { e.ebene = 0; elter = true; }
    else if (e.ebene === 1 && !elter) e.ebene = 0;
    else if (e.ebene === 0) elter = false;
  }
  return k;
}

export function konfigurationLesen() {
  return vervollstaendigen(game.settings.get(MODUL_ID, "konfiguration"));
}

/** Der laufende Akt oder null. */
export const aktiverAkt = (k) => k.akte[k.aktuellerAkt] ?? null;

/** Was tatsächlich angezeigt wird: Akt vor allgemeiner Einstellung. */
export function wirksam(k) {
  const akt = aktiverAkt(k);
  const ausAkt = k.titelAusAkt && !!akt?.name;
  // {nr} und {roem} in Ober- und Untertitel: Nummer des laufenden Akts
  const nr = akt ? k.aktuellerAkt + 1 : "";
  const ersetzen = (text) => String(text ?? "").replace(/\{nr\}/g, String(nr)).replace(/\{roem\}/g, nr ? roemisch(nr) : "").trim();
  return {
    hintergrund: akt?.bild || k.hintergrund,
    titel: ausAkt ? akt.name : k.titel,
    obertitel: ersetzen(k.obertitel),
    untertitel: ersetzen(k.untertitel) || (ausAkt ? "" : akt?.name || ""),
    akzent: akt?.akzent || k.akzent,
  };
}

function roemisch(n) {
  const z = [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
  let r = "";
  for (const [w, s] of z) while (n >= w) { r += s; n -= w; }
  return r;
}

/** Farben eines Themas, mit übersteuerter Akzentfarbe (eigene Farbe des Akts zuerst). */
export function farben(k) {
  const f = { ...THEMEN[k.thema] };
  const akzent = wirksam(k).akzent;
  if (akzent) f.akzent = akzent;
  return f;
}

export const t = (schluessel, daten) => (daten ? game.i18n.format(`HAUPTMENUE.${schluessel}`, daten) : game.i18n.localize(`HAUPTMENUE.${schluessel}`));

export const istVideo = (pfad) => /\.(webm|mp4|m4v|ogv)(\?.*)?$/i.test(pfad ?? "");

/** Tipps: eine Zeile je Tipp, Leerzeilen zählen nicht. */
export const tippsAus = (text) => String(text ?? "").split(/\r?\n/).map((z) => z.trim()).filter(Boolean);
