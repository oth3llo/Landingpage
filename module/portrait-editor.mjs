// Porträt-Editor: Ausschnitt des Charakterbilds für die Gruppenkarte festlegen (Ziehen, Zoom, eigenes Bild).
import { t } from "./konfiguration.mjs";
import { el, icon } from "./dom.mjs";

const { ApplicationV2 } = foundry.applications.api;
export const STANDARD_PORTRAIT = { bild: "", zoom: 1, x: 50, y: 18 };

export class PortraitEditor extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    classes: ["fhm-portrait-editor"],
    window: { title: "HAUPTMENUE.Portrait.Titel", icon: "fa-solid fa-crop-simple", resizable: false },
    position: { width: 520, height: "auto" },
  };

  /** akteur: Actor; wert: bisheriger Ausschnitt; fertig(wert | null): null heißt zurücksetzen */
  constructor({ akteur, wert, fertig }) {
    super({ id: `fhm-portrait-${akteur.id ?? Math.random().toString(36).slice(2)}` });
    this.akteur = akteur;
    this.wert = { ...STANDARD_PORTRAIT, ...(wert ?? {}) };
    this.fertig = fertig;
  }

  get title() { return `${t("Portrait.Titel")}: ${this.akteur.name}`; }

  async _renderHTML() {
    const w = this.wert;
    return el("div", { class: "fhm-portrait-inhalt" },
      el("p", { class: "hint", text: t("Portrait.Hinweis") }),
      el("div", { class: "fhm-portrait-buehne", "data-buehne": "" },
        el("img", { src: w.bild || this.akteur.img || "icons/svg/mystery-man.svg", alt: "", draggable: "false" })),
      el("div", { class: "form-group" }, el("label", { text: t("Portrait.Zoom") }),
        el("div", { class: "form-fields" }, el("input", { type: "range", name: "zoom", min: "1", max: "4", step: "0.05", value: String(w.zoom) }), el("output", { text: `${w.zoom.toFixed(2)}×` }))),
      el("div", { class: "form-group" }, el("label", { text: t("Portrait.Bild") }),
        el("div", { class: "form-fields" },
          el("input", { type: "text", name: "bild", value: w.bild, placeholder: t("Portrait.BildPlatzhalter") }),
          el("button", { type: "button", "data-portrait": "datei", title: t("Konfig.Durchsuchen"), "aria-label": t("Konfig.Durchsuchen") }, icon("fa-solid fa-file-import")))),
      el("footer", { class: "form-footer" },
        el("button", { type: "button", "data-portrait": "zuruecksetzen" }, icon("fa-solid fa-rotate-left"), el("span", { text: t("Portrait.Zuruecksetzen") })),
        el("button", { type: "button", "data-portrait": "uebernehmen", class: "fhm-speichern" }, icon("fa-solid fa-check"), el("span", { text: t("Portrait.Uebernehmen") }))));
  }

  _replaceHTML(inhalt, ziel) { ziel.replaceChildren(inhalt); }

  /** Vorschau mit denselben Regeln wie auf der Karte (object-position + Zoom um denselben Punkt) */
  #anwenden() {
    const img = this.element.querySelector("[data-buehne] img");
    const w = this.wert;
    img.style.objectPosition = `${w.x}% ${w.y}%`;
    img.style.transformOrigin = `${w.x}% ${w.y}%`;
    img.style.transform = `scale(${w.zoom})`;
    const out = this.element.querySelector("output");
    if (out) out.textContent = `${w.zoom.toFixed(2)}×`;
  }

  _onRender(...args) {
    super._onRender?.(...args);
    this.#anwenden();
    const buehne = this.element.querySelector("[data-buehne]");
    let zug = null;
    buehne.addEventListener("pointerdown", (ev) => { zug = { x: ev.clientX, y: ev.clientY, wx: this.wert.x, wy: this.wert.y }; buehne.setPointerCapture?.(ev.pointerId); buehne.classList.add("fhm-zieht"); });
    buehne.addEventListener("pointermove", (ev) => {
      if (!zug) return;
      const r = buehne.getBoundingClientRect();
      // Ziehen nach rechts zeigt mehr von links: Lage entgegen der Bewegung, gedämpft durch den Zoom
      this.wert.x = Math.min(100, Math.max(0, zug.wx - ((ev.clientX - zug.x) / r.width) * 100 / this.wert.zoom));
      this.wert.y = Math.min(100, Math.max(0, zug.wy - ((ev.clientY - zug.y) / r.height) * 100 / this.wert.zoom));
      this.#anwenden();
    });
    const los = () => { zug = null; buehne.classList.remove("fhm-zieht"); };
    buehne.addEventListener("pointerup", los); buehne.addEventListener("pointercancel", los);
    buehne.addEventListener("wheel", (ev) => {
      ev.preventDefault();
      this.wert.zoom = Math.min(4, Math.max(1, this.wert.zoom * (ev.deltaY < 0 ? 1.08 : 1 / 1.08)));
      this.element.querySelector('input[name="zoom"]').value = String(this.wert.zoom);
      this.#anwenden();
    }, { passive: false });
    this.element.querySelector('input[name="zoom"]').addEventListener("input", (ev) => { this.wert.zoom = Number(ev.target.value); this.#anwenden(); });
    this.element.querySelector('input[name="bild"]').addEventListener("change", (ev) => { this.wert.bild = ev.target.value.trim(); this.element.querySelector("[data-buehne] img").src = this.wert.bild || this.akteur.img; });
    this.element.querySelector("footer").parentElement.addEventListener("click", (ev) => {
      const b = ev.target.closest("[data-portrait]");
      if (!b) return;
      if (b.dataset.portrait === "datei") {
        const FP = foundry.applications?.apps?.FilePicker?.implementation ?? globalThis.FilePicker;
        new FP({ type: "image", current: this.wert.bild || this.akteur.img, callback: (pfad) => {
          this.wert.bild = pfad; this.element.querySelector('input[name="bild"]').value = pfad; this.element.querySelector("[data-buehne] img").src = pfad;
        } }).render(true);
      }
      if (b.dataset.portrait === "zuruecksetzen") { this.wert = { ...STANDARD_PORTRAIT }; this.render(); }
      if (b.dataset.portrait === "uebernehmen") {
        const w = this.wert, standard = !w.bild && w.zoom === 1 && w.x === 50 && w.y === 18;
        this.fertig?.(standard ? null : { ...w, zoom: Math.round(w.zoom * 100) / 100, x: Math.round(w.x * 10) / 10, y: Math.round(w.y * 10) / 10 });
        this.close();
      }
    });
  }
}
