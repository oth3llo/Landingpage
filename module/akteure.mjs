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
export const darfSehen = (a) => a?.testUserPermission?.(game.user, "LIMITED") ?? true;
export const darfBearbeiten = (a) => a?.testUserPermission?.(game.user, "OWNER") ?? false;

/** Bogen öffnen (erscheint über der Startseite); ohne Leserecht nur das Bild. */
export function akteurOeffnen(a) {
  if (!a) return;
  if (darfSehen(a)) return a.sheet?.render(true);
  const Popout = foundry.applications?.apps?.ImagePopout ?? globalThis.ImagePopout;
  if (Popout) new Popout({ src: a.img, uuid: a.uuid, window: { title: a.name } }).render(true);
}

/** Stufe, Abstammung, Klasse und Trefferpunkte; PF2e zuerst, sonst allgemeine Felder. */
export function steckbrief(a) {
  const art = (typ) => a.items?.find?.((i) => i.type === typ)?.name ?? "";
  const stufe = a.system?.details?.level?.value ?? a.level ?? a.system?.level ?? null;
  const hp = a.system?.attributes?.hp;
  return {
    stufe: Number.isFinite(Number(stufe)) && stufe !== null ? Number(stufe) : null,
    abstammung: a.ancestry?.name ?? art("ancestry"),
    klasse: a.class?.name ?? art("class"),
    hp: hp && Number.isFinite(Number(hp.max)) && Number(hp.max) > 0 ? { wert: Number(hp.value) || 0, max: Number(hp.max) } : null,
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
