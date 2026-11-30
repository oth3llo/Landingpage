// Tischmodus: Am Spieltisch bleiben Spieler im Hauptmenü. Sie sehen ihren Charakter, die Gruppe, Weltkarte,
// Lore, Personen und Quests ein, schreiben aber nichts (keine Notizen, keine neuen Quests, keine Bearbeitung)
// und kommen nicht an Foundrys Oberfläche: kein „Fortsetzen“, keine Szenen, Makros oder Einstellungen.
// „Spiel verlassen“ ist immer da. Die Spielleitung schaltet ihn mit einem Knopf in der Werkzeugleiste
// (Token-Werkzeuge) oder im Fuß der Startseite um; online bleibt er aus und alles ist wie gewohnt.
// Anzeigekonten (Einstellung „ausgenommen“) und die Spielleitung sind nie gesperrt.
// Spielsysteme können den Zustand lesen: game.settings.get("fantasy-hauptmenue", "tischModus") bzw.
// api.tischModus() und api.gesperrt(); Hook „fantasyHauptmenueTischmodus“ (an) bei jeder Änderung.
import { MODUL_ID, konfigurationLesen } from "./konfiguration.mjs";

export const EINSTELLUNG = "tischModus";

/** Menüeinträge, die im Tischmodus für Spieler fehlen (sie führen zu Foundrys Oberfläche). */
export const AUSGEBLENDET = new Set(["fortsetzen", "szene", "makro", "einstellungen"]);

/** Ist der Tischmodus für die Welt eingeschaltet? */
export function tischAn() {
  try { return !!game.settings.get(MODUL_ID, EINSTELLUNG); } catch { return false; }
}

/** Ist dieser Nutzer gerade im Tischmodus gesperrt (Spieler, kein Anzeigekonto)? */
export function gesperrt(nutzer = game.user) {
  if (!nutzer || nutzer.isGM || !tischAn()) return false;
  try { return !konfigurationLesen().ausgenommen.includes(nutzer.id); } catch { return true; }
}

/** Schaltet den Tischmodus um (nur Spielleitung); an: true/false, ohne Angabe umschalten. */
export async function tischSetzen(an) {
  if (!game.user?.isGM) return tischAn();
  const neu = an === undefined ? !tischAn() : !!an;
  if (neu !== tischAn()) await game.settings.set(MODUL_ID, EINSTELLUNG, neu);
  return neu;
}

/**
 * Knopf in Foundrys Werkzeugleiste (Token-Werkzeuge), nur für die Spielleitung.
 * Foundry 13/14: controls ist ein Objekt mit tools als Objekt; Foundry 12: Feld mit tools als Feld.
 */
export function steuerungEinbauen(controls, text) {
  if (!game.user?.isGM) return;
  const knopf = { name: "fhmTisch", title: text, icon: "fa-solid fa-chess-board", toggle: true, active: tischAn(), visible: true, order: 99 };
  try {
    if (Array.isArray(controls)) {
      const token = controls.find((c) => c.name === "token" || c.name === "tokens");
      token?.tools?.push({ ...knopf, onClick: (an) => tischSetzen(an) });
    } else {
      const token = controls?.tokens ?? controls?.token;
      if (token?.tools) token.tools.fhmTisch = { ...knopf, onChange: (_ev, an) => tischSetzen(an) };
    }
  } catch (err) { console.warn("Fantasy-Hauptmenü | Knopf für den Tischmodus", err); }
}
