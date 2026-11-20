// Google Fonts importieren: Schriften werden von Google geladen, als WOFF2 in den Welt-Ordner hochgeladen und
// danach von deinem Foundry-Server ausgeliefert (Spieler fragen Google nicht an). Liste vorgeprüfter Fantasy-Schriften,
// freie Suche nach jedem Google-Fonts-Namen, Übersicht der importierten Schriften mit Schriftprobe.
import { MODUL_ID, t } from "./konfiguration.mjs";
import { el, icon } from "./dom.mjs";

const { ApplicationV2 } = foundry.applications.api;
const API = "https://fonts.googleapis.com/css2";
const TEILMENGEN = ["latin", "latin-ext"]; // genug für Deutsch, Französisch, Spanisch, Portugiesisch, Italienisch

/** Vorgeprüfte Schriften (alle bei Google Fonts vorhanden, Stand 2026-11). art: titel, zier, text, pixel */
export const FANTASY_SCHRIFTEN = [
  ["Cinzel", "titel"], ["Cinzel Decorative", "titel"], ["Marcellus SC", "titel"], ["Marcellus", "titel"], ["Amarante", "titel"],
  ["Almendra SC", "titel"], ["IM Fell English SC", "titel"], ["Alegreya SC", "titel"], ["Philosopher", "titel"],
  ["MedievalSharp", "zier"], ["Uncial Antiqua", "zier"], ["Pirata One", "zier"], ["UnifrakturMaguntia", "zier"], ["UnifrakturCook", "zier"],
  ["Grenze Gotisch", "zier"], ["Metamorphous", "zier"], ["Eagle Lake", "zier"], ["Macondo", "zier"], ["Fondamento", "zier"],
  ["Berkshire Swash", "zier"], ["Germania One", "zier"], ["New Rocker", "zier"], ["Almendra", "zier"],
  ["EB Garamond", "text"], ["Cormorant Garamond", "text"], ["Spectral", "text"], ["Crimson Pro", "text"], ["Cardo", "text"],
  ["Caudex", "text"], ["Vollkorn", "text"], ["Sorts Mill Goudy", "text"], ["IM Fell English", "text"], ["IM Fell DW Pica", "text"], ["Lora", "text"], ["Alegreya", "text"],
  ["Pixelify Sans", "pixel"], ["Silkscreen", "pixel"], ["Press Start 2P", "pixel"], ["VT323", "pixel"], ["Tiny5", "pixel"], ["Jacquard 24", "pixel"], ["Jacquarda Bastarda 9", "pixel"],
].map(([name, art]) => ({ name, art }));
export const ARTEN = ["alle", "titel", "zier", "text", "pixel"];

export const importierte = () => { try { return game.settings.get(MODUL_ID, "googleSchriften") ?? []; } catch { return []; } };
export const importierteNamen = () => importierte().map((s) => s.familie);

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const css = (s) => String(s).replace(/["\\]/g, "");

/** @font-face aller importierten Schriften in die Seite einfügen (bei jedem Client, aus dem Welt-Ordner). */
export function schriftenEinbinden() {
  let stil = document.getElementById("fhm-google-schriften");
  if (!stil) { stil = document.createElement("style"); stil.id = "fhm-google-schriften"; document.head.append(stil); }
  stil.textContent = importierte().flatMap((s) => s.dateien.map((d) =>
    `@font-face { font-family: "${css(s.familie)}"; src: url("${css(d.pfad)}") format("woff2"); font-weight: ${Number(d.gewicht) || 400}; font-style: ${d.stil === "italic" ? "italic" : "normal"}; font-display: swap;${d.bereich ? ` unicode-range: ${css(d.bereich)};` : ""} }`)).join("\n");
}

/** CSS von Google zerlegen: nur die Teilmengen latin und latin-ext. */
export function cssZerlegen(text) {
  const bloecke = [];
  const muster = /\/\*\s*([\w-]+)\s*\*\/\s*@font-face\s*{([^}]*)}/g;
  let m;
  while ((m = muster.exec(text))) {
    if (!TEILMENGEN.includes(m[1])) continue;
    const feld = (n) => m[2].match(new RegExp(`${n}:\\s*([^;]+);`))?.[1]?.trim();
    const url = m[2].match(/url\(([^)]+)\)\s*format\('woff2'\)/)?.[1];
    if (!url) continue;
    bloecke.push({ teil: m[1], url, gewicht: Number(feld("font-weight")) || 400, stil: feld("font-style") || "normal", bereich: feld("unicode-range") || "" });
  }
  return bloecke;
}

async function cssHolen(familie) {
  const name = encodeURIComponent(familie.trim()).replace(/%20/g, "+");
  for (const url of [`${API}?family=${name}:wght@400;700&display=swap`, `${API}?family=${name}&display=swap`]) {
    const antwort = await fetch(url);
    if (antwort.ok) return antwort.text();
    if (antwort.status !== 400) throw new Error(`${antwort.status}`);
  }
  return null; // gibt es bei Google Fonts nicht
}

async function ordnerAnlegen(FP, pfad) {
  let teil = "";
  for (const stueck of pfad.split("/")) {
    teil = teil ? `${teil}/${stueck}` : stueck;
    try { await FP.createDirectory("data", teil, {}); } catch { /* gibt es schon */ }
  }
}

/** Importiert eine Schrift (nur Spielleitung). Gibt die Zahl der Dateien zurück, wirft bei Fehlern. */
export async function schriftImportieren(familie) {
  familie = familie.trim();
  if (!familie) throw new Error(t("Schriften.Leer"));
  if (!game.user.isGM) throw new Error(t("NurSL"));
  if (importierteNamen().some((n) => n.toLowerCase() === familie.toLowerCase())) throw new Error(t("Schriften.SchonDa", { name: familie }));
  const text = await cssHolen(familie);
  if (!text) throw new Error(t("Schriften.Unbekannt", { name: familie }));
  const echt = text.match(/font-family:\s*'([^']+)'/)?.[1] ?? familie; // Schreibweise wie bei Google
  const bloecke = cssZerlegen(text);
  if (!bloecke.length) throw new Error(t("Schriften.KeineDateien", { name: echt }));
  const FP = foundry.applications?.apps?.FilePicker?.implementation ?? globalThis.FilePicker;
  const ordner = `worlds/${game.world.id}/${MODUL_ID}/schriften`;
  await ordnerAnlegen(FP, ordner);
  const dateien = [];
  for (const b of bloecke) {
    const daten = await (await fetch(b.url)).blob();
    const name = `${slug(echt)}-${b.gewicht}${b.stil === "italic" ? "i" : ""}-${b.teil}.woff2`;
    const ergebnis = await FP.upload("data", ordner, new File([daten], name, { type: "font/woff2" }), {}, { notify: false });
    const pfad = ergebnis?.path ?? `${ordner}/${name}`;
    dateien.push({ pfad, gewicht: b.gewicht, stil: b.stil, bereich: b.bereich });
  }
  await game.settings.set(MODUL_ID, "googleSchriften", [...importierte(), { familie: echt, dateien }]);
  schriftenEinbinden();
  return { familie: echt, anzahl: dateien.length };
}

export async function schriftEntfernen(familie) {
  await game.settings.set(MODUL_ID, "googleSchriften", importierte().filter((s) => s.familie !== familie));
  schriftenEinbinden();
}

/** Vorschau der Liste: lädt nur die Buchstaben der Namen von Google (klein, nur im Fenster der Spielleitung). */
function vorschauLaden(namen) {
  if (document.getElementById("fhm-schrift-vorschau")) return;
  const zeichen = [...new Set(namen.join("").replace(/\s/g, "") + " Aa")].join("");
  const link = document.createElement("link");
  link.id = "fhm-schrift-vorschau"; link.rel = "stylesheet";
  link.href = `${API}?${namen.map((n) => `family=${encodeURIComponent(n).replace(/%20/g, "+")}`).join("&")}&text=${encodeURIComponent(zeichen)}&display=swap`;
  document.head.append(link);
}

export class SchriftenFenster extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "fantasy-hauptmenue-schriften",
    classes: ["fhm-schriften"],
    window: { title: "HAUPTMENUE.Schriften.Titel", icon: "fa-brands fa-google", resizable: true },
    position: { width: 640, height: 720 },
  };

  filter = "alle";
  suche = "";
  meldung = null;
  arbeitet = false;

  async _renderHTML() {
    const da = new Set(importierteNamen().map((n) => n.toLowerCase()));
    const suche = this.suche.trim().toLowerCase();
    const liste = FANTASY_SCHRIFTEN.filter((s) => (this.filter === "alle" || s.art === this.filter) && (!suche || s.name.toLowerCase().includes(suche)));
    vorschauLaden(FANTASY_SCHRIFTEN.map((s) => s.name));
    const exakt = this.suche.trim() && !FANTASY_SCHRIFTEN.some((s) => s.name.toLowerCase() === suche);
    return el("div", { class: "fhm-schriften-inhalt" },
      el("p", { class: "hint", text: t("Schriften.Hinweis") }),
      el("div", { class: "fhm-schriften-suche" },
        el("input", { type: "search", name: "suche", value: this.suche, placeholder: t("Schriften.Suche"), "aria-label": t("Schriften.Suche"), autocomplete: "off" }),
        el("button", { type: "button", "data-schrift-aktion": "importieren", "data-name": this.suche.trim(), disabled: !this.suche.trim() || this.arbeitet },
          icon("fa-solid fa-file-import"), el("span", { text: t("Schriften.Importieren") }))),
      exakt ? el("p", { class: "hint", text: t("Schriften.ExaktHinweis", { name: this.suche.trim() }) }) : null,
      this.meldung ? el("p", { class: `fhm-schriften-meldung fhm-${this.meldung.art}`, role: this.meldung.art === "fehler" ? "alert" : "status", text: this.meldung.text }) : null,
      el("nav", { class: "fhm-schriften-filter" }, ARTEN.map((a) => el("button", { type: "button", "data-schrift-filter": a, "aria-pressed": String(this.filter === a), text: t(`Schriften.Art.${a}`) }))),
      el("ul", { class: "fhm-schriften-liste" }, liste.length ? liste.map((s) => el("li", {},
        el("span", { class: "fhm-schriftprobe", style: { "font-family": `"${s.name}", serif` }, text: s.name }),
        el("small", { text: t(`Schriften.Art.${s.art}`) }),
        da.has(s.name.toLowerCase())
          ? el("span", { class: "fhm-schrift-da" }, icon("fa-solid fa-check"), el("span", { text: t("Schriften.Importiert") }))
          : el("button", { type: "button", "data-schrift-aktion": "importieren", "data-name": s.name, disabled: this.arbeitet, title: t("Schriften.Importieren"), "aria-label": `${t("Schriften.Importieren")}: ${s.name}` }, icon("fa-solid fa-download"))))
        : el("li", { class: "fhm-schriften-leer", text: t("Schriften.NichtsGefunden") })),
      el("fieldset", { class: "fhm-schriften-importiert" }, el("legend", { text: t("Schriften.ImportierteTitel") }),
        importierte().length ? el("ul", {}, importierte().map((s) => el("li", {},
          el("div", {},
            el("strong", { style: { "font-family": `"${s.familie}", serif` }, text: s.familie }),
            el("p", { class: "fhm-schriftprobe-text", style: { "font-family": `"${s.familie}", serif` }, text: t("Schriften.Probe") }),
            el("small", { text: t("Schriften.Schnitte", { schnitte: [...new Set(s.dateien.map((d) => d.gewicht))].sort().join(", ") }) })),
          el("button", { type: "button", "data-schrift-aktion": "entfernen", "data-name": s.familie, title: t("Konfig.Entfernen"), "aria-label": `${t("Konfig.Entfernen")}: ${s.familie}` }, icon("fa-solid fa-trash")))))
          : el("p", { class: "hint", text: t("Schriften.KeineImportiert") })));
  }

  _replaceHTML(inhalt, ziel) {
    const fokus = document.activeElement?.name === "suche" ? document.activeElement.selectionStart : null;
    ziel.replaceChildren(inhalt);
    if (fokus !== null) { const f = ziel.querySelector('input[name="suche"]'); f?.focus(); f?.setSelectionRange(fokus, fokus); }
  }

  _onFirstRender(...args) {
    super._onFirstRender?.(...args);
    this.element.addEventListener("input", (ev) => { if (ev.target.name === "suche") { this.suche = ev.target.value; this.meldung = null; this.render(); } });
    this.element.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" && ev.target.name === "suche" && this.suche.trim()) { ev.preventDefault(); this.#importieren(this.suche.trim()); }
    });
    this.element.addEventListener("click", async (ev) => {
      const f = ev.target.closest("[data-schrift-filter]");
      if (f) { this.filter = f.dataset.schriftFilter; return this.render(); }
      const b = ev.target.closest("[data-schrift-aktion]");
      if (!b) return;
      if (b.dataset.schriftAktion === "importieren") return this.#importieren(b.dataset.name);
      if (b.dataset.schriftAktion === "entfernen") {
        await schriftEntfernen(b.dataset.name);
        this.meldung = { art: "ok", text: t("Schriften.Entfernt", { name: b.dataset.name }) };
        this.render();
      }
    });
  }

  async #importieren(name) {
    if (!name || this.arbeitet) return;
    this.arbeitet = true;
    this.meldung = { art: "info", text: t("Schriften.Laedt", { name }) };
    await this.render();
    try {
      const r = await schriftImportieren(name);
      this.meldung = { art: "ok", text: t("Schriften.Fertig", { name: r.familie, anzahl: r.anzahl }) };
      this.suche = "";
    } catch (err) {
      this.meldung = { art: "fehler", text: err.message || t("Schriften.Fehler") };
    }
    this.arbeitet = false;
    this.render();
    Hooks.callAll("fantasyHauptmenueSchriften");
  }
}
