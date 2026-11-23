// Anordnen-Modus: Zeile über dem Titel, Titel und Untertitel als Boxen frei verschieben, an Kanten und Mitten
// einrasten und über die Eckgriffe skalieren. Ergebnis: Lage in Prozent der Inhaltsfläche plus Schriftgröße.
import { FREITEXTE, GRENZEN, t, vervollstaendigen } from "./konfiguration.mjs";
import { el, icon } from "./dom.mjs";
import { offeneSeite, oeffnen, schliessen, vorschauNeu } from "./menue.mjs";

const FANG = 8; // Einrasten innerhalb von 8 px; mit gedrückter Umschalttaste aus
const naechsterFrame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

/** Lage eines Textes aus seiner jetzigen Position (Kopf oder freie Box) */
function lageMessen(e, bezug) {
  const r = e.getBoundingClientRect();
  const box = e.closest(".fhm-frei");
  const ausrichtung = box ? (box.classList.contains("fhm-anker-links") ? "left" : box.classList.contains("fhm-anker-rechts") ? "right" : "center") : getComputedStyle(e).textAlign;
  const anker = /left|start/.test(ausrichtung) ? "links" : /right|end/.test(ausrichtung) ? "rechts" : "mitte";
  const x = anker === "links" ? r.left : anker === "rechts" ? r.right : r.left + r.width / 2;
  return { x: ((x - bezug.left) / bezug.width) * 100, y: ((r.top - bezug.top) / bezug.height) * 100, anker };
}

/**
 * Startet den Anordnen-Modus mit dem Entwurf aus dem Einstellungsfenster.
 * fertig({ textLage, groessen }) beim Übernehmen, fertig(null) beim Abbrechen.
 */
export async function layoutBearbeiten(entwurf, fertig) {
  if (offeneSeite()) await schliessen();
  let k = vervollstaendigen(entwurf);
  await oeffnen(k, { grund: "layout", sofort: true });
  await naechsterFrame();
  let seite = offeneSeite();
  if (!seite) return fertig(null);
  // Alles, was noch im Kopf steht, an seiner jetzigen Stelle zur freien Box machen, damit nichts springt
  const bezug0 = seite.wurzel.querySelector(".fhm-inhalt").getBoundingClientRect();
  const SEL = { ober: ".fhm-obertitel", titel: ".fhm-titel, .fhm-logo", unter: ".fhm-untertitel" };
  const lagen = { ...k.textLage };
  for (const p of FREITEXTE) {
    const e = seite.wurzel.querySelector(SEL[p]);
    if (e && !lagen[p]) lagen[p] = lageMessen(e, bezug0);
  }
  const anfang = JSON.parse(JSON.stringify(lagen));
  const groessen = Object.fromEntries(FREITEXTE.map((p) => [p, k.schriftStil[p].groesse]));
  k = vervollstaendigen({ ...k, textLage: lagen });
  await vorschauNeu(k);
  await naechsterFrame();
  seite = offeneSeite();
  if (!seite) return fertig(null);
  const w = seite.wurzel;
  w.classList.add("fhm-layout");
  const inhalt = w.querySelector(".fhm-inhalt");
  const ebene = w.querySelector(".fhm-freitexte");
  const boxen = () => [...w.querySelectorAll(".fhm-frei")];
  let gewaehlt = null;

  for (const b of boxen()) for (const g of ["nw", "ne", "sw", "se"]) b.append(el("span", { class: "fhm-griff", "data-griff": g, "aria-hidden": "true" }));

  // Werkzeugleiste
  const ankerKnopf = (a, ic) => el("button", { type: "button", "data-anker": a, title: t(`Layout.Anker.${a}`), "aria-label": t(`Layout.Anker.${a}`), "aria-pressed": "false", disabled: true }, icon(ic));
  const leiste = el("div", { class: "fhm-layoutleiste", role: "toolbar", "aria-label": t("Layout.Titel") },
    el("span", { class: "fhm-layouthinweis", text: t("Layout.Hinweis") }),
    el("span", { class: "fhm-trenner" }),
    ankerKnopf("links", "fa-solid fa-align-left"), ankerKnopf("mitte", "fa-solid fa-align-center"), ankerKnopf("rechts", "fa-solid fa-align-right"),
    el("button", { type: "button", "data-l": "zentrieren", disabled: true, title: t("Layout.Zentrieren") }, icon("fa-solid fa-arrows-left-right-to-line"), el("span", { text: t("Layout.Zentrieren") })),
    el("span", { class: "fhm-trenner" }),
    el("button", { type: "button", "data-l": "zurueck", title: t("Layout.Zuruecksetzen") }, icon("fa-solid fa-rotate-left"), el("span", { text: t("Layout.Zuruecksetzen") })),
    el("button", { type: "button", "data-l": "abbrechen" }, el("span", { text: t("Layout.Abbrechen") })),
    el("button", { type: "button", "data-l": "uebernehmen", class: "fhm-uebernehmen" }, icon("fa-solid fa-check"), el("span", { text: t("Layout.Uebernehmen") })));
  w.append(leiste);

  const bezug = () => inhalt.getBoundingClientRect();
  const setzen = (b, l) => {
    b.style.left = `${l.x}%`; b.style.top = `${l.y}%`;
    b.classList.remove("fhm-anker-links", "fhm-anker-mitte", "fhm-anker-rechts");
    b.classList.add(`fhm-anker-${l.anker}`);
    lagen[b.dataset.text] = { ...l };
  };
  const waehlen = (b) => {
    gewaehlt = b;
    for (const x of boxen()) x.classList.toggle("fhm-gewaehlt", x === b);
    for (const k2 of leiste.querySelectorAll("[data-anker], [data-l=zentrieren]")) k2.disabled = !b;
    for (const k2 of leiste.querySelectorAll("[data-anker]")) k2.setAttribute("aria-pressed", String(!!b && lagen[b.dataset.text].anker === k2.dataset.anker));
  };
  const linienWeg = () => { for (const l of w.querySelectorAll(".fhm-hilfslinie")) l.remove(); };
  const linie = (art, px) => ebene.append(el("div", { class: `fhm-hilfslinie fhm-${art}`, style: art === "senkrecht" ? { left: `${px}px` } : { top: `${px}px` } }));

  /** Neue Lage für Box b, wenn ihre linke obere Ecke bei (links, oben) läge (px relativ zur Fläche) */
  function einrasten(b, links, oben, breite, hoehe, frei) {
    const B = bezug(), st = getComputedStyle(inhalt);
    const xKand = [B.width / 2, parseFloat(st.paddingLeft) || 0, B.width - (parseFloat(st.paddingRight) || 0)];
    const yKand = [];
    for (const o of boxen()) {
      if (o === b) continue;
      const r = o.getBoundingClientRect(), l = r.left - B.left, tp = r.top - B.top;
      xKand.push(l, l + r.width / 2, l + r.width);
      yKand.push({ y: tp, art: "oben" }, { y: tp + r.height, art: "unten" });
    }
    const kanten = { links, mitte: links + breite / 2, rechts: links + breite };
    let anker = lagen[b.dataset.text].anker, x = kanten[anker], fx = null;
    if (!frei) {
      let best = FANG + 1;
      for (const [a, wert] of Object.entries(kanten)) for (const c of xKand) if (Math.abs(wert - c) < best) { best = Math.abs(wert - c); anker = a; x = c; fx = c; }
    }
    let y = oben, fy = null;
    if (!frei) {
      let best = FANG + 1;
      const mitte = B.height / 2;
      if (Math.abs(oben + hoehe / 2 - mitte) < best) { best = Math.abs(oben + hoehe / 2 - mitte); y = mitte - hoehe / 2; fy = mitte; }
      for (const c of yKand) for (const [kante, wert] of [["oben", oben], ["unten", oben + hoehe]]) {
        if (Math.abs(wert - c.y) < best) { best = Math.abs(wert - c.y); y = kante === "oben" ? c.y : c.y - hoehe; fy = c.y; }
      }
    }
    linienWeg();
    if (fx !== null) linie("senkrecht", fx);
    if (fy !== null) linie("waagerecht", fy);
    return { x: (x / B.width) * 100, y: (y / B.height) * 100, anker };
  }

  // Ziehen und Skalieren
  let zug = null;
  const runter = (ev) => {
    const b = ev.target.closest(".fhm-frei");
    if (!b || ev.button !== 0) return;
    ev.preventDefault(); ev.stopPropagation();
    waehlen(b);
    const r = b.getBoundingClientRect(), B = bezug();
    const griff = ev.target.closest(".fhm-griff")?.dataset.griff ?? null;
    const text = b.querySelector(".fhm-titel, .fhm-obertitel, .fhm-untertitel, .fhm-logo");
    zug = { b, griff, sx: ev.clientX, sy: ev.clientY, links: r.left - B.left, oben: r.top - B.top, breite: r.width, hoehe: r.height, text,
      schrift: parseFloat(getComputedStyle(text).fontSize), logoBreite: text.classList.contains("fhm-logo") ? text.getBoundingClientRect().width : 0, groesse: groessen[b.dataset.text], faktor: 1 };
    b.setPointerCapture?.(ev.pointerId);
  };
  const ziehen = (ev) => {
    if (!zug) return;
    const dx = ev.clientX - zug.sx, dy = ev.clientY - zug.sy;
    if (zug.griff) {
      // Ecke ziehen: Breite ändert sich, Schrift wächst im selben Verhältnis (bei Mitte-Anker zu beiden Seiten)
      const osten = zug.griff.endsWith("e"), a = lagen[zug.b.dataset.text].anker;
      const wachs = (osten ? dx : -dx) * (a === "mitte" ? 2 : 1);
      const faktor = Math.max(0.2, (zug.breite + wachs) / zug.breite);
      const gr = Math.min(GRENZEN.groesse[1], Math.max(GRENZEN.groesse[0], Math.round(zug.groesse * faktor)));
      zug.faktor = gr / zug.groesse;
      if (zug.logoBreite) { zug.text.style.width = `${zug.logoBreite * zug.faktor}px`; zug.text.style.maxWidth = "none"; }
      else zug.text.style.fontSize = `${zug.schrift * zug.faktor}px`;
      groessen[zug.b.dataset.text] = gr;
      return;
    }
    setzen(zug.b, einrasten(zug.b, zug.links + dx, zug.oben + dy, zug.breite, zug.hoehe, ev.shiftKey));
  };
  const hoch = () => { if (!zug) return; zug = null; linienWeg(); waehlen(gewaehlt); };
  ebene.addEventListener("pointerdown", runter);
  window.addEventListener("pointermove", ziehen);
  window.addEventListener("pointerup", hoch);
  // Klick daneben hebt die Auswahl auf
  const daneben = (ev) => { if (!ev.target.closest(".fhm-frei, .fhm-layoutleiste")) waehlen(null); };
  w.addEventListener("pointerdown", daneben);

  // Tastatur: Pfeile schieben (mit Umschalt 10 px), Esc bricht ab, Enter übernimmt
  const tasten = (ev) => {
    if (ev.key === "Escape") { ev.preventDefault(); ev.stopImmediatePropagation(); return ende(false); }
    if (ev.key === "Enter" && !ev.target.closest?.("button")) { ev.preventDefault(); ev.stopImmediatePropagation(); return ende(true); }
    const schritt = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[ev.key];
    if (!schritt || !gewaehlt) return;
    ev.preventDefault(); ev.stopImmediatePropagation();
    const B = bezug(), n = ev.shiftKey ? 10 : 1, l = lagen[gewaehlt.dataset.text];
    setzen(gewaehlt, { ...l, x: l.x + (schritt[0] * n / B.width) * 100, y: l.y + (schritt[1] * n / B.height) * 100 });
  };
  window.addEventListener("keydown", tasten, true);

  leiste.addEventListener("click", async (ev) => {
    const k2 = ev.target.closest("button");
    if (!k2) return;
    if (k2.dataset.anker && gewaehlt) {
      // Ausrichtung wechseln, ohne dass die Box springt: x auf die neue Kante setzen
      const B = bezug(), r = gewaehlt.getBoundingClientRect(), l = r.left - B.left;
      const x = { links: l, mitte: l + r.width / 2, rechts: l + r.width }[k2.dataset.anker];
      setzen(gewaehlt, { ...lagen[gewaehlt.dataset.text], anker: k2.dataset.anker, x: (x / B.width) * 100 });
      return waehlen(gewaehlt);
    }
    if (k2.dataset.l === "zentrieren" && gewaehlt) { setzen(gewaehlt, { ...lagen[gewaehlt.dataset.text], anker: "mitte", x: 50 }); return waehlen(gewaehlt); }
    if (k2.dataset.l === "zurueck") {
      for (const b of boxen()) if (anfang[b.dataset.text]) setzen(b, anfang[b.dataset.text]);
      for (const p of FREITEXTE) groessen[p] = k.schriftStil[p].groesse;
      for (const e of w.querySelectorAll(".fhm-frei > .fhm-titel, .fhm-frei > .fhm-obertitel, .fhm-frei > .fhm-untertitel")) e.style.removeProperty("font-size");
      for (const e of w.querySelectorAll(".fhm-frei > .fhm-logo")) { e.style.removeProperty("width"); e.style.removeProperty("max-width"); }
      seite.passen?.();
      return waehlen(null);
    }
    if (k2.dataset.l === "abbrechen") return ende(false);
    if (k2.dataset.l === "uebernehmen") return ende(true);
  });

  let vorbei = false;
  async function ende(ok) {
    if (vorbei) return;
    vorbei = true;
    window.removeEventListener("pointermove", ziehen);
    window.removeEventListener("pointerup", hoch);
    window.removeEventListener("keydown", tasten, true);
    const textLage = Object.fromEntries(FREITEXTE.map((p) => [p, lagen[p] ?? null]));
    await schliessen();
    fertig(ok ? { textLage, groessen: { ...groessen } } : null);
  }
}
