// Felder der Charakterkarte: welche Werte eines Akteurs die Karte zeigt und woher sie stammen.
// Eine Feldliste gilt je Spielsystem. Ohne eigene Liste in der Einstellung greift die Vorlage des Systems.
//
// Feld:  { id, art, beschriftung?, sichtbar?, ... }
//   art "zahl"   : pfade[]                  erster Pfad mit Zahl gewinnt (Stufe, Grad, Rang)
//   art "text"   : pfade[]                  erster nichtleerer Text gewinnt (Volk, Klasse, Beruf)
//   art "vorrat" : wert[], max[], offen?    Wert mit Höchstwert (TP, LP, AP, Ausdauer, Mana)
//                  offen=false: nur mit Höchstwert über 0 (sonst ausgeblendet)
//                  offen=true : auch ohne Höchstwert, solange der Wert im Akteur vorgesehen ist (frische Midgard-Abenteurer)
// Pfade lesen vom Akteur aus („system.attributes.hp.value“, „level“) oder nehmen den Namen des ersten
// Gegenstands einer Art („item:ancestry“).
// Die Kennungen stufe, abstammung und klasse belegen die festen Plätze der Karte; alle anderen Kennungen
// einer Zahl oder eines Textes erscheinen als weitere Felder, Vorräte als Leisten bzw. Werte.

export const FELDARTEN = ["zahl", "text", "vorrat"];

const STUFE = { id: "stufe", art: "zahl", pfade: ["system.details.level.value", "level", "system.grad", "system.level"] };
const ABSTAMMUNG = { id: "abstammung", art: "text", pfade: ["ancestry.name", "item:ancestry", "item:race", "system.rasse"] };
const KLASSE = { id: "klasse", art: "text", pfade: ["class.name", "item:class", "system.typName", "system.typ"] };
const TP = { id: "tp", art: "vorrat", wert: ["system.attributes.hp.value", "system.attributes.hp.wert"], max: ["system.attributes.hp.max"], offen: false };
const LP = { id: "lp", art: "vorrat", wert: ["system.lp.wert", "system.lp.value"], max: ["system.lp.max"], offen: true };
const AP = { id: "ap", art: "vorrat", wert: ["system.ap.wert", "system.ap.value"], max: ["system.ap.max"], offen: true };

/** Vorlagen je Spielsystem (Systemkennung passt auf den Ausdruck); unbekannte Systeme probieren alle Pfade. */
export const VORLAGEN = [
  { passt: /^pf2e$/i, felder: [STUFE, ABSTAMMUNG, KLASSE, TP] },
  { passt: /midgard/i, felder: [STUFE, ABSTAMMUNG, KLASSE, LP, AP] },
];
export const NEUTRAL = [STUFE, ABSTAMMUNG, KLASSE, TP, LP, AP];

export const vorlageFuer = (systemId) => VORLAGEN.find((v) => v.passt.test(systemId ?? ""))?.felder ?? NEUTRAL;

/** Gültige Feldliste dieses Systems: die eigene aus der Einstellung, sonst die Vorlage. */
export function felderFuer(k, systemId) {
  const eigen = k?.kartenFelder && Object.hasOwn(k.kartenFelder, systemId ?? "") ? k.kartenFelder[systemId] : null;
  return eigen ?? vorlageFuer(systemId);
}

// ------------------------------------------------------------ Lesen
const zahl = (v) => (v === null || v === undefined || v === "" || !Number.isFinite(Number(v)) ? null : Number(v));
const vorhanden = (v) => v !== null && v !== undefined;

/** Wert unter einem Pfad ab dem Akteur; undefined, wenn der Weg ins Leere führt. */
function lese(a, pfad) {
  if (pfad.startsWith("item:")) return a.items?.find?.((i) => i.type === pfad.slice(5))?.name;
  let o = a;
  for (const teil of pfad.split(".")) {
    if (!vorhanden(o)) return undefined;
    o = o[teil];
  }
  return o;
}
const ersterWert = (a, pfade) => { for (const p of pfade) { const v = lese(a, p); if (vorhanden(v)) return v; } return undefined; };
/** Gibt es das Objekt, in dem der Pfad liegt (z. B. system.lp für system.lp.wert)? */
const elternDa = (a, pfad) => { const i = pfad.lastIndexOf("."); return i < 0 || (typeof lese(a, pfad.slice(0, i)) === "object" && lese(a, pfad.slice(0, i)) !== null); };

function feldLesen(a, f) {
  if (f.art === "zahl") {
    for (const p of f.pfade) { const v = zahl(lese(a, p)); if (v !== null) return { wert: v }; }
    return null;
  }
  if (f.art === "text") {
    for (const p of f.pfade) { const v = lese(a, p); if (typeof v === "string" ? v.trim() : typeof v === "number") return { wert: String(v).trim() }; }
    return null;
  }
  const max = zahl(ersterWert(a, f.max));
  const wert = zahl(ersterWert(a, f.wert));
  if (f.offen) return [...f.wert, ...f.max].some((p) => elternDa(a, p)) ? { wert, max: max > 0 ? max : null } : null;
  return max > 0 ? { wert: wert ?? 0, max } : null;
}

/** Liest alle sichtbaren Felder; Felder ohne Wert fehlen im Ergebnis. */
export function felderLesen(a, felder) {
  return felder.filter((f) => f.sichtbar !== false).map((f) => {
    const w = feldLesen(a, f);
    return w && { id: f.id, art: f.art, beschriftung: f.beschriftung ?? "", ...w };
  }).filter(Boolean);
}

// ------------------------------------------------------------ Bereinigen (Einstellung)
const PFAD = /^(item:[\w-]+|[A-Za-z_$][\w$-]*(\.[\w$-]+)*)$/;
const GESPERRT = new Set(["__proto__", "constructor", "prototype"]);
const pfadOk = (p) => typeof p === "string" && PFAD.test(p) && !p.split(".").some((t) => GESPERRT.has(t));
const pfadListe = (l) => (Array.isArray(l) ? [...new Set(l.map((p) => String(p ?? "").trim()).filter(pfadOk))].slice(0, 8) : []);

/** Prüft eine gespeicherte Feldliste. Null: keine Liste (dann gilt die Vorlage); Felder ohne brauchbaren Pfad entfallen. */
export function feldeSaeubern(liste) {
  if (!Array.isArray(liste)) return null;
  const ids = new Set();
  const aus = [];
  for (const f of liste.slice(0, 20)) {
    if (!f || typeof f !== "object" || !FELDARTEN.includes(f.art)) continue;
    const id = String(f.id ?? "").trim().replace(/[^\w-]/g, "").slice(0, 32);
    if (!id || ids.has(id)) continue;
    const basis = { id, art: f.art, beschriftung: String(f.beschriftung ?? "").trim().slice(0, 40), sichtbar: f.sichtbar !== false };
    if (f.art === "vorrat") {
      const wert = pfadListe(f.wert), max = pfadListe(f.max);
      if (!wert.length) continue;
      aus.push({ ...basis, wert, max, offen: f.offen === true });
    } else {
      const pfade = pfadListe(f.pfade);
      if (!pfade.length) continue;
      aus.push({ ...basis, pfade });
    }
    ids.add(id);
  }
  return aus;
}
