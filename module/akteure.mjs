// Akteure der Gruppe und der wichtigen Personen: Auswahl, Rechte, PF2e-Werte, persönliche Notizen.
import { MODUL_ID } from "./konfiguration.mjs";

const holen = (uuid) => { try { return globalThis.fromUuidSync?.(uuid) ?? null; } catch { return null; } };
export const akteurHolen = (uuid) => { const a = holen(uuid); return a?.documentName === "Actor" ? a : null; };

/**
 * Mitglieder der Gruppe: die im Fenster festgelegten Akteure; ohne Festlegung die PF2e-Gruppe
 * (game.actors.party) und sonst die den Spielern zugewiesenen Charaktere. Benutzerkonten ohne
 * Charakter (etwa Anzeigekonten) erscheinen nie.
 */
export function gruppenAkteure(k) {
  if (k.gruppe.length) return k.gruppe.map(akteurHolen).filter(Boolean);
  const pf2e = game.actors?.party?.members;
  if (pf2e && [...pf2e].length) return [...pf2e];
  return [...new Set(game.users.filter((u) => !u.isGM && u.character).map((u) => u.character))];
}

/** Besitzende Spieler eines Akteurs (ohne Spielleitung). */
export const besitzer = (a) => game.users.filter((u) => !u.isGM && (a.testUserPermission?.(u, "OWNER") || u.character === a));

/**
 * Spieler eines Gruppenmitglieds für die Anzeige: feste Zuordnung aus den Einstellungen, sonst wem der
 * Charakter zugewiesen ist, sonst die Besitzer ohne Anzeigekonten (Spielbrett, Theater …).
 */
export function spielerVon(a, k) {
  const fest = k?.gruppeSpieler?.[a.uuid];
  if (fest === "-") return [];
  if (fest) { const u = game.users.get?.(fest) ?? game.users.find((x) => x.id === fest); if (u) return [u]; }
  const zugewiesen = game.users.filter((u) => !u.isGM && u.character === a);
  if (zugewiesen.length) return zugewiesen;
  return besitzer(a).filter((u) => !(k?.ausgenommen ?? []).includes(u.id));
}

/** Zweisprachige Namen aus Übersetzungsmodulen („Mensch/Human“): nur die Sprache von Foundry zeigen. */
export function sprachName(name) {
  const n = String(name ?? "").trim();
  const m = n.match(/^(.+?)\s*\/\s*(.+)$/);
  if (!m || /\d/.test(n)) return n;
  return (game.i18n?.lang ?? "de").startsWith("en") ? m[2].trim() : m[1].trim();
}
export const darfSehen = (a) => a?.testUserPermission?.(game.user, "LIMITED") ?? true;
export const darfBearbeiten = (a) => a?.testUserPermission?.(game.user, "OWNER") ?? false;

/** Bogen öffnen (erscheint über der Startseite); ohne Leserecht nur das Bild. */
/** Eigener Charakter: zugewiesener, sonst der einzige eigene Spielercharakter (Spielleitung: nur zugewiesen) */
export function eigenerCharakter(nutzer = game.user) {
  if (nutzer?.character) return nutzer.character;
  if (nutzer?.isGM) return null;
  const typen = ["character", "abenteurer"];
  const eigene = (game.actors?.contents ?? [...(game.actors ?? [])]).filter((a) => typen.includes(a?.type) && (a.testUserPermission?.(nutzer, "OWNER") ?? a.isOwner));
  return eigene.length === 1 ? eigene[0] : null;
}

/** Auf dem Handy (Touch, schmal)? */
export const istHandy = () => (globalThis.matchMedia?.("(pointer: coarse)").matches ?? false) && Math.min(innerWidth, screen?.width || innerWidth) < 820;

/** „Mein Charakter“: auf dem Handy der Handy-Bogen des Systems (Midgard 5 CMT), sonst der normale Bogen */
export function charakterOeffnen() {
  if (istHandy() && typeof game.midgard?.handyBogen === "function") return game.midgard.handyBogen();
  return akteurOeffnen(eigenerCharakter());
}

export function akteurOeffnen(a) {
  if (!a) return;
  if (darfSehen(a)) return a.sheet?.render(true);
  const Popout = foundry.applications?.apps?.ImagePopout ?? globalThis.ImagePopout;
  if (Popout) new Popout({ src: a.img, uuid: a.uuid, window: { title: a.name } }).render(true);
}

/**
 * Stufe bzw. Grad, Abstammung bzw. Rasse, Klasse bzw. Typ und Leisten (PF2e: Trefferpunkte; Midgard: LP und AP).
 * PF2e liefert actor.level/ancestry/class und system.attributes.hp, Midgard system.grad, rasse, typName, lp, ap,
 * dnd5e system.details.level (Zahl), Items race/species und class sowie system.attributes.hp.
 */
export function steckbrief(a) {
  const s = a.system ?? {};
  const art = (typ) => a.items?.find?.((i) => i.type === typ)?.name ?? "";
  const zahl = (v) => (v === null || v === undefined || v === "" || !Number.isFinite(Number(v)) ? null : Number(v));
  const vorrat = (v) => (v && zahl(v.max) > 0 ? { wert: zahl(v.value ?? v.wert) ?? 0, max: zahl(v.max) } : null);
  const hp = vorrat(s.attributes?.hp);
  // Midgard: LP/AP auch ohne Höchstwert zeigen (frisch angelegte Abenteurer, Erschaffung läuft noch)
  const vorratOffen = (v) => (v && typeof v === "object" ? { wert: zahl(v.wert ?? v.value), max: zahl(v.max) > 0 ? zahl(v.max) : null } : null);
  const lp = vorratOffen(s.lp), ap = vorratOffen(s.ap);
  return {
    // dnd5e: details.level ist eine Zahl, Abstammung als Item „race“ (ab 4.0 „species“)
    stufe: zahl(s.details?.level?.value ?? (typeof s.details?.level === "number" ? s.details.level : null) ?? a.level ?? s.grad ?? s.level),
    abstammung: sprachName(a.ancestry?.name || art("ancestry") || art("race") || art("species") || (typeof s.rasse === "string" ? s.rasse : "")),
    klasse: sprachName(a.class?.name || art("class") || s.typName || (typeof s.typ === "string" ? s.typ : "")),
    hp,
    balken: hp ? [{ art: "tp", ...hp }] : [lp && { art: "lp", ...lp }, ap && { art: "ap", ...ap }].filter(Boolean),
  };
}

/**
 * Spielleitung: Für alle Gruppenmitglieder werden die übrigen Spieler mindestens Beobachter,
 * Besitzer bleiben Besitzer. So sieht jeder alle Bögen und bearbeitet nur den eigenen.
 */
export async function gruppenRechteSetzen(akteure) {
  const BEOBACHTER = globalThis.CONST?.DOCUMENT_OWNERSHIP_LEVELS?.OBSERVER ?? 2;
  let geaendert = 0;
  for (const a of akteure) {
    const rechte = { ...(a.ownership ?? {}) };
    let neu = false;
    for (const u of game.users) {
      if (u.isGM || (rechte[u.id] ?? -1) >= BEOBACHTER) continue;
      rechte[u.id] = BEOBACHTER;
      neu = true;
    }
    if (neu) { await a.update({ ownership: rechte }); geaendert++; }
  }
  return geaendert;
}

// ------------------------------------------------------------ persönliche Notizen (nur für den eigenen Benutzer)
const schluessel = (uuid) => uuid.replace(/\./g, "_");
const lokal = (uuid) => `${MODUL_ID}.notiz.${game.user.id}.${uuid}`;

export function notizLesen(uuid) {
  const ausFlag = game.user.getFlag?.(MODUL_ID, "notizen")?.[schluessel(uuid)];
  if (typeof ausFlag === "string") return ausFlag;
  try { return localStorage.getItem(lokal(uuid)) ?? ""; } catch { return ""; }
}

/** Speichert am eigenen Benutzer (wandert mit auf andere Rechner); klappt das nicht, im Browser. */
export async function notizSchreiben(uuid, text) {
  try {
    await game.user.update({ [`flags.${MODUL_ID}.notizen.${schluessel(uuid)}`]: text });
    return "benutzer";
  } catch {
    try { localStorage.setItem(lokal(uuid), text); return "browser"; } catch { return null; }
  }
}

// ------------------------------------------------------------ gemeinsame Notizen zu NSCs (Journal, das allen Spielern gehört)
/** Spielercharaktere (Spielerbesitz oder Gruppenmitglied) bekommen persönliche Notizen, alle anderen gemeinsame. */
export const persoenlicheNotiz = (a, k) => spielerVon(a, k).length > 0 || gruppenAkteure(k).includes(a);

const escape = (text) => String(text).replace(/[&<>"]/g, (z) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[z]);

export async function gruppenNotiz(k, a) {
  const j = k.notizJournal ? await fromUuid(k.notizJournal) : null;
  if (j?.documentName !== "JournalEntry") return { journal: null, seite: null, text: "", schreibbar: false };
  const seite = [...(j.pages ?? [])].find((p) => p.getFlag?.(MODUL_ID, "akteur") === a.uuid) ?? null;
  const roh = seite?.getFlag?.(MODUL_ID, "notiz");
  const text = typeof roh === "string" ? roh : (seite ? new DOMParser().parseFromString(seite.text?.content ?? "", "text/html").body.innerText ?? "" : "");
  return { journal: j, seite, text, schreibbar: !!(j.isOwner ?? j.testUserPermission?.(game.user, "OWNER")) };
}

/** Legt die Seite des NSC an oder aktualisiert sie; Text zusätzlich als lesbares HTML fürs Journal. */
export async function gruppenNotizSchreiben(k, a, text) {
  const { journal, seite, schreibbar } = await gruppenNotiz(k, a);
  if (!journal || !schreibbar) return null;
  const html = text.split(/\r?\n/).map((z) => `<p>${escape(z)}</p>`).join("");
  if (seite) await seite.update({ name: a.name, "text.content": html, [`flags.${MODUL_ID}.notiz`]: text });
  else await journal.createEmbeddedDocuments("JournalEntryPage", [{ name: a.name, type: "text", text: { content: html }, flags: { [MODUL_ID]: { akteur: a.uuid, notiz: text } } }]);
  return "gruppe";
}

/** Spielleitung: Journal für Gruppennotizen anlegen, alle Spieler sind Besitzer. */
export async function gruppenNotizJournalAnlegen(name) {
  const Klasse = foundry.documents?.JournalEntry ?? globalThis.JournalEntry;
  const BESITZER = globalThis.CONST?.DOCUMENT_OWNERSHIP_LEVELS?.OWNER ?? 3;
  return Klasse.create({ name, ownership: { default: BESITZER } });
}
