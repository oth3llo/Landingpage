// Kleine Helfer für den Aufbau der Oberfläche (ohne Foundry-Vorlagen).
export const el = (tag, attrs = {}, ...kinder) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === "text") e.textContent = v;
    else if (k === "style" && typeof v === "object") for (const [n, w] of Object.entries(v)) e.style.setProperty(n, w); // auch --Variablen
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? "" : v);
  }
  for (const k of kinder.flat(Infinity)) if (k !== null && k !== undefined && k !== false) e.append(k);
  return e;
};

export const icon = (klasse) => el("i", { class: klasse, "aria-hidden": "true" });
// Bewegung reduzieren: Systemeinstellung des Geräts oder Einstellung „Effekte sparen“ dieses Browsers
export const wenigBewegung = () => {
  try { if (globalThis.game?.settings?.get?.("fantasy-hauptmenue", "sparsam")) return true; } catch { /* vor der Registrierung */ }
  return !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
};

/** Reiner Text aus HTML, ohne es auszuführen (DOMParser lädt keine Bilder und startet keine Skripte). */
export const textAus = (html) => new DOMParser().parseFromString(String(html ?? ""), "text/html").body.textContent.replace(/\s+/g, " ").trim();

/** Journaltext mit Foundrys Verweisen, Würfelformeln usw. aufbereiten. */
export async function anreichern(html, relativeTo) {
  const editor = foundry.applications?.ux?.TextEditor?.implementation ?? globalThis.TextEditor;
  try { return editor?.enrichHTML ? await editor.enrichHTML(html ?? "", { relativeTo, secrets: relativeTo?.isOwner ?? false }) : html ?? ""; } catch { return html ?? ""; }
}

/** Liste von UUIDs aus einem Zielfeld (durch Leerzeichen, Komma oder Zeilenumbruch getrennt). */
export const uuidListe = (text) => String(text ?? "").split(/[\s,;]+/).map((s) => s.trim()).filter(Boolean);
