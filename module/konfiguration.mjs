// Gespeicherte Gestaltung des Hauptmenüs: Vorgaben, Themen, Eintragsarten und Lesen der Einstellung.
export const MODUL_ID = "fantasy-hauptmenue";

/** Farbthemen. Jede Farbe lässt sich im Fenster über „Akzentfarbe“ übersteuern. */
export const THEMEN = {
  gold: { akzent: "#d9b56c", text: "#efe6d2", schatten: "#120c06", tiefe: "#1d140b" },     // Pergament und Gold
  nachtblau: { akzent: "#d2a54e", text: "#f0e5c9", schatten: "#070a14", tiefe: "#18213a" }, // Nachtblau und Gold (Midgard, wie der Bogen)
  karmesin: { akzent: "#d4473a", text: "#f3e3cf", schatten: "#140506", tiefe: "#2a0b0d" }, // Rot und Gold (Pathfinder)
  asche: { akzent: "#cfc8b6", text: "#e6e3dc", schatten: "#08090a", tiefe: "#15171a" },    // düster, entsättigt
  smaragd: { akzent: "#7fd1a2", text: "#e4f2e8", schatten: "#03100a", tiefe: "#0b2117" },  // Elfenwald
  frost: { akzent: "#9fd3ff", text: "#e8f3fb", schatten: "#050b14", tiefe: "#0e1c2c" },    // Nordlande
  orbit: { akzent: "#5fd4ff", text: "#e6f4fb", schatten: "#03070d", tiefe: "#0a1724" },    // Raumschiff-Konsole (Sci-Fi)
  neon: { akzent: "#ff2e88", text: "#f4ecff", schatten: "#06030b", tiefe: "#160a24" },     // Neonnacht (Cyberpunk)
  grafit: { akzent: "#ff5a3c", text: "#f3f2ef", schatten: "#0a0b0d", tiefe: "#1a1c20" },   // Grafit und Signalrot (Modern)
};
/** Auswahl im Fenster: „auto“ nimmt das Farbthema, das zum wirksamen Stil passt. */
export const THEMA_WAHL = ["auto", ...Object.keys(THEMEN)];

export const STATUS = ["lebt", "tot", "unbekannt"];
export const BEZIEHUNGEN = ["freundlich", "neutral", "feindlich", "unbekannt"];
export const QUESTSTATUS = ["offen", "erledigt", "gescheitert"];
/**
 * Gestaltung. Sonder-Designs gehören zu einem Spielsystem (eigene Kartengrafik, Begriffe) und werden erkannt;
 * Basis-Designs sind genreweit und gelten für alle übrigen Systeme. Jeder Stil lässt sich auch fest wählen.
 */
export const SONDERSTILE = ["pathfinder", "midgard"];
export const BASISSTILE = ["fantasy", "scifi", "cyberpunk", "modern"];
export const STILE = ["auto", ...SONDERSTILE, ...BASISSTILE];
/**
 * Erkennung über game.system.id, erster Treffer gewinnt. Bekannte Systeme ohne Sonder-Design bekommen das
 * passende Basis-Design; alles Unbekannte fällt auf „fantasy“ zurück.
 */
export const SYSTEM_STILE = [
  [/^(pf2e|pf1)$/i, "pathfinder"],
  [/midgard/i, "midgard"],
  [/^(sfrpg|sf2e|starfinder|starwarsffg|swse|alienrpg|mgt2e?|twodsix|lancer|yzecoriolis|coriolis|stars-without-number|swnr|mosh|mothership)/i, "scifi"],
  [/cyberpunk|shadowrun|^(cpr|sr5|sr6)$/i, "cyberpunk"],
  [/^(coc7|cthulhu|delta-?green|vtm5e|wod5e|worldofdarkness|cofd|city-of-mist|kids-on-bikes|tftl|tales-from-the-loop|vaesen|monsterhearts|monster-of-the-week)/i, "modern"],
];
export const STANDARD_STIL = "fantasy";
/** Stil zu einer Systemkennung (ohne Treffer: fantasy). */
export const stilFuerSystem = (id) => SYSTEM_STILE.find(([muster]) => muster.test(String(id ?? "")))?.[1] ?? STANDARD_STIL;
/** Wirksamer Stil: fest gewählt oder erkannt. */
export const stilVon = (k) => (k?.stil && k.stil !== "auto" && STILE.includes(k.stil) ? k.stil : stilFuerSystem(globalThis.game?.system?.id));
/** Farbthema, das ohne eigene Wahl zum Stil gehört */
export const STIL_THEMA = { pathfinder: "gold", midgard: "gold", fantasy: "gold", scifi: "orbit", cyberpunk: "neon", modern: "grafit" };
export const themaVon = (k) => (THEMEN[k?.thema] ? k.thema : STIL_THEMA[stilVon(k)] ?? "gold");
/** Schriftplätze mit eigener Stärke und Farbe */
export const SCHRIFTPLAETZE = ["titel", "ober", "unter", "menue", "karten", "lese"];
export const EFFEKTE = ["glut", "staub", "nebel", "gluehwuermchen", "schnee", "keine"];
export const POSITIONEN = ["links", "rechts", "mitte", "leiste"];
/** Frei platzierbare Texte; Lage in Prozent der Inhaltsfläche, anker: welche Kante bzw. Mitte auf x liegt */
export const FREITEXTE = ["ober", "titel", "unter"];
export const ANKER = ["links", "mitte", "rechts"];
export const TITELSTILE = ["glanz", "stufen", "leuchten", "schlicht"];
/** Effekte: jeder Wert "auto" folgt dem Darstellungsprofil (glatt bzw. pixel) */
export const EFFEKT_WAHL = {
  profil: ["auto", "glatt", "pixel"],
  titelLinie: ["auto", "aus", "an"],
  linie: ["auto", "fein", "graviert", "pixel", "aus"],
  zeiger: ["auto", "leuchten", "pfeil"],
  band: ["auto", "aus", "an"],
  bewegung: ["auto", "weich", "stufig"],
  partikel: ["auto", "rund", "pixel"],
};
/** Schriften, deren Kontur und Schatten ohne eigene Wahl dem Darstellungsprofil folgen (Karten und Fließtext: dem Stil) */
export const TEXTPLAETZE = ["titel", "ober", "unter", "menue"];
export const EFFEKT_FARBEN = ["linienFarbe", "bandFarbe"];
/** Grenzen der stufenlosen Regler */
export const GRENZEN = { groesse: [25, 300], gewicht: [100, 900], breite: [0, 20], deckkraft: [0, 100], weich: [0, 50], versatz: [-40, 40] };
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
  gruppe: { icon: "fa-solid fa-users", ziel: null },            // Bereich: Charakterkarten der Gruppe
  spalten: { icon: "fa-solid fa-book-open-reader", ziel: "uuids" }, // Bereich: Journale als Spalten (Lore)
  karte: { icon: "fa-solid fa-map-location-dot", ziel: "karte" },  // Bereich: Weltkarte aus Bild, Journal (Bildseiten) oder System-Weltkarte
  personen: { icon: "fa-solid fa-masks-theater", ziel: null },     // Bereich: wichtige Personen
  auftraege: { icon: "fa-solid fa-scroll", ziel: "uuid" },         // Bereich: Quests aus einem Journal der Gruppe
  akteur: { icon: "fa-solid fa-user", ziel: "uuid" },
  journal: { icon: "fa-solid fa-book-open", ziel: "uuid" },
  szene: { icon: "fa-solid fa-map", ziel: "uuid" },
  makro: { icon: "fa-solid fa-wand-sparkles", ziel: "uuid" },
  url: { icon: "fa-solid fa-arrow-up-right-from-square", ziel: "url" },
  einstellungen: { icon: "fa-solid fa-gear", ziel: null },
  abmelden: { icon: "fa-solid fa-door-open", ziel: null },
};

/** Ein leerer Name heißt: übersetzte Standardbeschriftung der Art verwenden. */
export const STANDARD = {
  thema: "auto",            // auto: passend zum Stil (Fantasy/Pathfinder/Midgard Gold, Sci-Fi Orbit, Cyberpunk Neon, Modern Grafit)
  akzent: "",
  stil: "auto",
  schrift: "",              // leer: passend zum Stil (Pathfinder: Modesto Condensed, Midgard: Alegreya SC, Basis-Designs: mitgelieferte Schriften)
  schriftOber: "",          // Zeile über dem Titel; leer: wie der Titel
  schriftUnter: "",         // Untertitel; leer: wie der Titel
  schriftMenue: "",         // Menüeinträge der Leiste; leer: wie der Titel
  kartenSchrift: "",        // leer: passend zum Stil (Midgard: Pixelify Sans)
  leseSchrift: "",          // Fließtext (Lesefenster, Notizen, Tipps); leer: passend zum Stil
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
  logoGroesse: 100,
  startSzene: "",                // UUID einer eigenen Startszene (Kacheln, FXMaster, Monk's Active Tiles …)
  startSzeneOberflaeche: "spieler", // Foundrys Oberfläche auf dieser Szene ausblenden: spieler, alle, aus
  szeneHintergrund: false,
  fortsetzenAnSzene: true,       // „Fortsetzen“ für Spieler nur, wenn eine andere als die Startszene aktiv ist       // Startseite über der Startszene zeigen (Szene statt Bild als Hintergrund) // Prozent der Vorgabegröße (über die Eckgriffe im Anordnen-Modus oder den Regler)
  titel: "",                // leer: Name der Welt
  untertitel: "",
  position: "links",
  effekt: "glut",
  kamerafahrt: true,
  vignette: 60,
  musik: "",
  musikListe: "",     // Playlist (UUID); hat Vorrang vor der einzelnen Datei
  musikZufall: false, // Stücke der Playlist gemischt statt in ihrer Reihenfolge
  klangHover: "",
  klangKlick: "",
  ankuendigung: "",
  tipps: "",
  gruppeZeigen: true,
  gruppe: [],               // UUIDs der Akteure (Charaktere und NSCs); leer: PF2e-Gruppe bzw. zugewiesene Spielercharaktere
  journalAnzeige: "fenster", // fenster: Foundrys Journalfenster über der Startseite; menue: Lesefeld im Menü
  ausgenommen: [],          // Benutzer-IDs, denen die Startseite nie von selbst erscheint (z. B. Anzeigekonten)
  personen: [],             // wichtige Personen: { uuid, kategorie, status, beziehung, sichtbar }
  personenKategorien: "",   // eine Kategorie je Zeile; leer: Vorgabe der Sprache
  notizJournal: "",         // Journal für gemeinsame Notizen zu NSCs (gehört allen Spielern)
  pauseZeigen: "spieler",   // bei Pause zeigen: spieler, alle, aus
  pauseSchliessen: true,    // eine durch die Pause geöffnete Startseite schließt sich, wenn die Pause endet
  anzeigen: "alle",         // wem das Menü beim Betreten der Welt erscheint: alle, spieler, sl, aus
  einmalProSitzung: false,  // nach Neuladen im selben Tab nicht erneut zeigen
  // Bereiche gehören zur Vorgabe; Lore, Weltkarte und Quests erscheinen erst mit eingetragenem Ziel
  eintraege: [
    { art: "fortsetzen", name: "", ziel: "", sichtbar: "alle", aktiv: true },
    { art: "gruppe", name: "", ziel: "", sichtbar: "alle", aktiv: true },
    { art: "spalten", name: "", ziel: "", sichtbar: "alle", aktiv: true },
    { art: "karte", name: "", ziel: "", sichtbar: "alle", aktiv: true },
    { art: "personen", name: "", ziel: "", sichtbar: "alle", aktiv: true },
    { art: "auftraege", name: "", ziel: "", sichtbar: "alle", aktiv: true },
    { art: "einstellungen", name: "", ziel: "", sichtbar: "alle", aktiv: true },
    { art: "abmelden", name: "", ziel: "", sichtbar: "alle", aktiv: true },
  ],
  stand: 2,                 // Stand der gespeicherten Einstellung (2: Bereiche ergänzt)

};

const kopie = (o) => JSON.parse(JSON.stringify(o));

/** Ergänzt fehlende Felder aus den Vorgaben und verwirft unbekannte Werte. */
export function vervollstaendigen(roh) {
  const k = { ...kopie(STANDARD), ...(roh && typeof roh === "object" ? kopie(roh) : {}) };
  if (!THEMA_WAHL.includes(k.thema)) k.thema = STANDARD.thema;
  if (!STILE.includes(k.stil)) k.stil = STANDARD.stil;
  k.schrift = String(k.schrift ?? "");
  k.kartenSchrift = String(k.kartenSchrift ?? "");
  for (const f of ["schriftOber", "schriftUnter", "schriftMenue"]) k[f] = String(k[f] ?? "");
  // Stärke ("" = Standard des Stils, 300, 400, 700) und Farbe ("" = Standard) je Schriftplatz
  const altStil = roh && typeof roh === "object" && roh.schriftStil && typeof roh.schriftStil === "object" ? roh.schriftStil : null;
  // Lautstärke je Ton in Prozent, multipliziert mit Foundrys Reglern (Playlist bzw. Oberfläche)
  const lt = k.lautstaerke && typeof k.lautstaerke === "object" ? k.lautstaerke : {};
  k.lautstaerke = Object.fromEntries(["musik", "hover", "klick"].map((n) => [n, Number.isFinite(Number(lt[n])) ? Math.min(100, Math.max(0, Math.round(Number(lt[n])))) : 100]));
  k.musikListe = typeof k.musikListe === "string" ? k.musikListe.trim() : "";
  k.startSzene = typeof k.startSzene === "string" ? k.startSzene.trim() : "";
  if (!["spieler", "alle", "aus"].includes(k.startSzeneOberflaeche)) k.startSzeneOberflaeche = "spieler";
  k.szeneHintergrund = k.szeneHintergrund === true;
  k.fortsetzenAnSzene = k.fortsetzenAnSzene !== false;
  k.logoGroesse = Number.isFinite(Number(k.logoGroesse)) ? Math.min(GRENZEN.groesse[1], Math.max(GRENZEN.groesse[0], Math.round(Number(k.logoGroesse)))) : 100;
  // Texte dürfen von Hand umbrochen werden (Zeilenumbrüche bleiben), nur Zeilenenden säubern
  for (const f of ["titel", "obertitel", "untertitel"]) k[f] = String(k[f] ?? "").replace(/\r\n?/g, "\n").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  const tl = k.textLage && typeof k.textLage === "object" ? k.textLage : {};
  k.textLage = Object.fromEntries(FREITEXTE.map((p) => {
    const l = tl[p];
    if (!l || typeof l !== "object" || !Number.isFinite(Number(l.x)) || !Number.isFinite(Number(l.y))) return [p, null];
    const pct = (w) => Math.min(100, Math.max(0, Math.round(Number(w) * 100) / 100));
    return [p, { x: pct(l.x), y: pct(l.y), anker: ANKER.includes(l.anker) ? l.anker : "mitte" }];
  }));
  k.musikZufall = k.musikZufall === true;
  const ef = k.effekte && typeof k.effekte === "object" ? k.effekte : {};
  const farbe = (w, vorgabe) => (/^#[0-9a-f]{6}$/i.test(w ?? "") ? w : vorgabe);
  const zahl = (w, [min, max], vorgabe) => (w !== "" && w !== null && Number.isFinite(Number(w)) ? Math.min(max, Math.max(min, Math.round(Number(w) * 10) / 10)) : vorgabe);
  // Kontur und Schatten je Schrift: null = folgt dem Profil, sonst eigene Werte (bleiben auch ausgeschaltet erhalten)
  const konturLesen = (e) => (e && typeof e === "object" ? { an: e.an !== false, breite: zahl(e.breite, GRENZEN.breite, 1), farbe: farbe(e.farbe, "#120a05") } : null);
  const schattenLesen = (e) => (e && typeof e === "object" ? { an: e.an !== false, deckkraft: zahl(e.deckkraft, GRENZEN.deckkraft, 75), weich: zahl(e.weich, GRENZEN.weich, 8), x: zahl(e.x, GRENZEN.versatz, 0), y: zahl(e.y, GRENZEN.versatz, 3), farbe: farbe(e.farbe, "#000000") } : null);
  // frühere Fassungen: Kontur (0–3 px) und Schatten (aus/weich/hart) allgemein oder je Schrift
  const altKontur = (p) => { const w = ef.text?.[p]?.kontur || (ef.kontur && ef.kontur !== "auto" ? ef.kontur : ""); return w === "" || w === undefined ? null : { an: Number(w) > 0, breite: Number(w) || 1, farbe: farbe(ef.konturFarbe, "#120a05") }; };
  const altSchatten = (p) => {
    const w = ef.text?.[p]?.schatten || (ef.schatten && ef.schatten !== "auto" ? ef.schatten : "");
    if (!w) return null;
    const titel = p === "titel";
    return { an: w !== "aus", deckkraft: w === "hart" ? 100 : titel ? 75 : 85, weich: w === "hart" ? 0 : titel ? 12 : 8, x: w === "hart" ? 4 : 0, y: w === "hart" ? 4 : titel ? 4 : 2, farbe: farbe(ef.schattenFarbe, "#000000") };
  };
  k.effekte = {
    ...Object.fromEntries(Object.entries(EFFEKT_WAHL).map(([n, werte]) => [n, werte.includes(String(ef[n])) ? String(ef[n]) : "auto"])),
    ...Object.fromEntries(EFFEKT_FARBEN.map((n) => [n, /^#[0-9a-f]{6}$/i.test(ef[n] ?? "") ? ef[n] : ""])),
    bandDeckkraft: Number.isFinite(Number(ef.bandDeckkraft)) ? Math.min(100, Math.max(0, Math.round(Number(ef.bandDeckkraft)))) : 55,
  };
  k.schriftStil = Object.fromEntries(SCHRIFTPLAETZE.map((p) => {
    const e = altStil?.[p] ?? {};
    const g = Number(e.gewicht);
    let gewicht = e.gewicht !== "" && Number.isFinite(g) && g >= 100 ? String(Math.min(900, Math.round(g / 100) * 100)) : "";
    if (!altStil && p === "titel" && ["300", "700"].includes(String(k.gewicht))) gewicht = String(k.gewicht); // frühere gemeinsame Schriftstärke
    const groesse = Math.round(zahl(e.groesse, GRENZEN.groesse, 100));
    const kontur = "kontur" in e ? konturLesen(e.kontur) : TEXTPLAETZE.includes(p) ? altKontur(p) : null;
    const schatten = "schatten" in e ? schattenLesen(e.schatten) : TEXTPLAETZE.includes(p) ? altSchatten(p) : null;
    return [p, { gewicht, farbe: farbe(e.farbe, ""), groesse, kontur, schatten }];
  }));
  k.leseSchrift = String(k.leseSchrift ?? "");
  if (!EFFEKTE.includes(k.effekt)) k.effekt = STANDARD.effekt;
  if (!POSITIONEN.includes(k.position)) k.position = STANDARD.position;
  if (![...SICHTBAR, "aus"].includes(k.anzeigen)) k.anzeigen = STANDARD.anzeigen;
  if (!TITELSTILE.includes(k.titelStil)) k.titelStil = STANDARD.titelStil;
  if (!AUSRICHTUNGEN.includes(k.titelAusrichtung)) k.titelAusrichtung = STANDARD.titelAusrichtung;
  if (!OBERFLAECHE.includes(k.oberflaeche)) k.oberflaeche = STANDARD.oberflaeche;
  if (!HOEHEN.includes(k.titelHoehe)) k.titelHoehe = STANDARD.titelHoehe;
  k.titelAusAkt = k.titelAusAkt === true;
  const uuids = (l) => (Array.isArray(l) ? [...new Set(l.filter((x) => typeof x === "string" && x.trim()).map((x) => x.trim()))] : []);
  k.gruppe = uuids(k.gruppe);
  // Spielerzuordnung je Gruppenmitglied: "" automatisch, "-" kein Spieler (NSC), sonst Benutzer-ID
  const zuord = k.gruppeSpieler && typeof k.gruppeSpieler === "object" ? k.gruppeSpieler : {};
  k.gruppeSpieler = Object.fromEntries(Object.entries(zuord).filter(([u, v]) => typeof u === "string" && typeof v === "string" && v));
  // Porträtausschnitt je Akteur: eigenes Bild (optional), Zoom 1–4, Lage x/y in Prozent
  const port = k.portraits && typeof k.portraits === "object" ? k.portraits : {};
  const zahlIn = (v, min, max, std) => (Number.isFinite(Number(v)) ? Math.min(max, Math.max(min, Number(v))) : std);
  k.portraits = Object.fromEntries(Object.entries(port).filter(([, p]) => p && typeof p === "object").map(([u, p]) => [u, {
    bild: String(p.bild ?? "").trim(), zoom: zahlIn(p.zoom, 1, 4, 1), x: zahlIn(p.x, 0, 100, 50), y: zahlIn(p.y, 0, 100, 18),
  }]));
  k.ausgenommen = uuids(k.ausgenommen);
  if (!["fenster", "menue"].includes(k.journalAnzeige)) k.journalAnzeige = STANDARD.journalAnzeige;
  k.personenKategorien = String(k.personenKategorien ?? "");
  k.notizJournal = String(k.notizJournal ?? "").trim();
  if (!["spieler", "alle", "aus"].includes(k.pauseZeigen)) k.pauseZeigen = STANDARD.pauseZeigen;
  k.pauseSchliessen = k.pauseSchliessen !== false;
  const gesehen = new Set();
  k.personen = (Array.isArray(k.personen) ? k.personen : []).filter((p) => p && typeof p.uuid === "string" && p.uuid && !gesehen.has(p.uuid) && gesehen.add(p.uuid)).map((p) => ({
    uuid: p.uuid, kategorie: Math.max(0, Math.floor(Number(p.kategorie) || 0)),
    status: STATUS.includes(p.status) ? p.status : "lebt", beziehung: BEZIEHUNGEN.includes(p.beziehung) ? p.beziehung : "unbekannt",
    sichtbar: p.sichtbar !== false,
  }));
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
  const f = { ...THEMEN[themaVon(k)] };
  const akzent = wirksam(k).akzent;
  if (akzent) f.akzent = akzent;
  return f;
}

export const t = (schluessel, daten) => (daten ? game.i18n.format(`HAUPTMENUE.${schluessel}`, daten) : game.i18n.localize(`HAUPTMENUE.${schluessel}`));

export const istVideo = (pfad) => /\.(webm|mp4|m4v|ogv)(\?.*)?$/i.test(pfad ?? "");

/** Tipps: eine Zeile je Tipp, Leerzeilen zählen nicht. */
export const tippsAus = (text) => String(text ?? "").split(/\r?\n/).map((z) => z.trim()).filter(Boolean);

/** Vorlagen für das Einstellungsfenster. Menüeinträge bleiben erhalten; fehlt ein Gruppen-Eintrag, kommt er hinzu. */
export const VORLAGEN = ["kino", "zda", "midgard"];

const ZDA_AKTE = [
  ["Höllenritterhügel", "#e05a4a"], ["Kult der Asche", "#c9d98a"], ["Morgen muss brennen", "#e0654f"],
  ["Feuer der Spukstadt", "#8fd0ff"], ["Gegen die Scharlachrote Triade", "#f0c070"], ["Gebrochene Versprechen", "#ff7a3c"],
];

export function vorlageAnwenden(roh, name, weltId = "welt") {
  const k = vervollstaendigen(roh);
  Object.assign(k, {
    position: "leiste", oberflaeche: "sichtbar", titelStil: "leuchten", titelAusrichtung: "rechts", titelHoehe: "mitte",
    effekt: "glut", vignette: 45, kamerafahrt: true, gruppeZeigen: false, journalAnzeige: "fenster",
  });
  if (name === "zda") {
    k.akte = ZDA_AKTE.map(([n, akzent], i) => ({ name: n, akzent, bild: k.akte[i]?.bild || `worlds/${weltId}/zeit-der-asche/akt${i + 1}.webp` }));
    if (k.aktuellerAkt < 0) k.aktuellerAkt = 0;
    Object.assign(k, { stil: "pathfinder", thema: "gold", akzent: "", titel: "", titelAusAkt: true, obertitel: "Zeit der Asche · Kapitel {nr}", untertitel: "" });
  }
  if (name === "midgard") {
    // Buch statt Rüstung: Pergament, Tinte, Nachtblau und Gold, Siegellack; Titel in Kapitälchen
    k.schriftStil = { ...k.schriftStil, titel: { ...k.schriftStil.titel, gewicht: "700" } };
    Object.assign(k, { stil: "midgard", thema: "nachtblau", akzent: "", schrift: "", gewicht: "700", titelStil: "glanz", effekt: "staub", vignette: 55 });
  }
  bereicheErgaenzen(k);
  return vervollstaendigen(k);
}

/** Fehlende Bereiche nach „Fortsetzen“ ergänzen (Ziele trägt die Spielleitung danach ein). */
export function bereicheErgaenzen(k) {
  let nach = k.eintraege.findIndex((e) => e.art === "fortsetzen");
  for (const art of ["gruppe", "spalten", "karte", "personen", "auftraege"]) {
    const da = k.eintraege.findIndex((e) => e.art === art);
    if (da >= 0) { nach = Math.max(nach, da); continue; }
    k.eintraege.splice(++nach, 0, { art, name: "", ziel: "", sichtbar: "alle", aktiv: true, ebene: 0 });
  }
  k.stand = STANDARD.stand;
  return k;
}
