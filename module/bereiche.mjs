// Bereiche der Startseite: erscheinen über der Leiste, ohne die Startseite zu verlassen.
// Gruppe (Charakterkarten), Lore (Journalspalten), Weltkarte, Wichtige Personen, Quests.
// Dazu ein Lesefenster im Stil der Startseite und persönliche Notizen.
import { BEZIEHUNGEN, MODUL_ID, QUESTSTATUS, STATUS, konfigurationLesen, t, wirksam } from "./konfiguration.mjs";
import { anreichern, el, icon, textAus, uuidListe } from "./dom.mjs";
import { begriff } from "./stile.mjs";
import { gesperrt } from "./tisch.mjs";
import { spielerVon, akteurHolen, akteurOeffnen, besitzer, darfBearbeiten, darfSehen, gruppenAkteure, gruppenNotiz, gruppenNotizSchreiben, notizLesen, notizSchreiben, persoenlicheNotiz, steckbrief } from "./akteure.mjs";

export const BEREICHE = ["gruppe", "spalten", "karte", "personen", "auftraege"];
const STATUS_ICON = { lebt: "fa-solid fa-heart", tot: "fa-solid fa-heart-crack", unbekannt: "fa-solid fa-circle-question" };
const BEZIEHUNG_ICON = { freundlich: "fa-solid fa-handshake", neutral: "fa-solid fa-scale-balanced", feindlich: "fa-solid fa-hand-fist", unbekannt: "fa-solid fa-circle-question" };

const sichtbar = (p) => p.testUserPermission?.(game.user, "OBSERVER") ?? true;
const sortiert = (l) => [...l].sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0));
const leer = (text) => el("p", { class: "fhm-bereich-leer", text });

/** Kategorien der wichtigen Personen: eigene Zeilen aus dem Fenster, sonst die Vorgabe der Sprache. */
export const kategorien = (k) => (String(k.personenKategorien ?? "").split(/\r?\n/).map((z) => z.trim()).filter(Boolean).length
  ? String(k.personenKategorien).split(/\r?\n/).map((z) => z.trim()).filter(Boolean)
  : t("Bereich.KategorienStandard").split("|"));

/** Baut den Inhalt eines Bereichs. kontext: { k, wurzel, eintrag, zustand } */
export async function bereichZeichnen(kontext) {
  const { eintrag: e } = kontext;
  switch (e.art) {
    case "gruppe": return gruppeBereich(kontext);
    case "spalten": return spaltenBereich(kontext);
    case "karte": return await karteBereich(kontext);
    case "personen": return personenBereich(kontext);
    case "auftraege": return auftraegeBereich(kontext);
  }
  return leer("");
}

// ------------------------------------------------------------ Gruppe: Charakterkarten
function gruppeBereich({ k }) {
  const akteure = gruppenAkteure(k);
  // Hinter dem Porträt die Landschaft der Startseite (sichtbar bei freigestellten Bildern)
  const format = document.getElementById("fantasy-hauptmenue")?.dataset.format;
  const kulisse = wirksam(k, format).hintergrund || game.world?.background || "";
  const fensterStil = kulisse ? { "--fhm-fenster-bild": `url("${kulisse.replace(/"/g, "%22")}")` } : null;
  if (!akteure.length) return leer(t("Bereich.GruppeLeer"));
  // Reihe zunächst mit allen Karten; kartenRaster() passt sie nach dem Einfügen an die verfügbare Breite an
  const n = akteure.length, reihe = n;
  return el("div", { class: "fhm-karten", style: { "--fhm-anzahl": String(n), "--fhm-reihe": String(reihe), "--fhm-zeilen": String(Math.ceil(n / reihe)) } }, akteure.map((a, i) => {
    const s = steckbrief(a);
    const spieler = spielerVon(a, k);
    const p = k.portraits[a.uuid];
    const da = spieler.some((u) => u.active);
    const eigen = darfBearbeiten(a) && !gesperrt(); // Tischmodus: der eigene Bogen ist nur zum Ansehen
    return el("article", { class: `fhm-karte${eigen ? " fhm-eigen" : ""}`, style: { "--fhm-i": String(i) } },
      el("div", { class: "fhm-karte-innen" },
        el("div", { class: "fhm-karte-fenster", style: fensterStil }, el("img", { class: "fhm-karte-bild", src: p?.bild || a.img || "icons/svg/mystery-man.svg", alt: "",
          style: p ? { "--fhm-zoom": String(p.zoom), "--fhm-px": `${p.x}%`, "--fhm-py": `${p.y}%` } : null })),
        el("header", { class: "fhm-karte-kopf" },
          el("h3", { text: a.name }),
          spieler.length ? el("p", { class: `fhm-spieler ${da ? "fhm-da" : "fhm-fort"}` }, el("i", { class: "fhm-status", "aria-hidden": "true" }), el("span", { text: spieler.map((u) => u.name).join(", ") })) : null),
        el("div", { class: "fhm-karte-fuss" },
          s.stufe !== null ? el("div", { class: "fhm-siegelzeile" }, el("div", { class: "fhm-stufe", title: begriff(k, "Bereich.Stufe"), "data-titel": begriff(k, "Bereich.Stufe") }, el("span", { text: String(s.stufe) }))) : null,
          s.stufe !== null ? el("p", { class: "fhm-stufe-titel" }, el("span", { text: begriff(k, "Bereich.Stufe") }), el("b", { text: ` ${s.stufe}` })) : null,
          el("p", { class: "fhm-herkunft", text: [s.abstammung, s.klasse].filter(Boolean).join(" · ") }),
          // Werte als Felder (Kartengrafik); die Leisten darunter dienen dem CSS-Rahmen ohne Grafik
          s.balken.length ? el("div", { class: `fhm-werte fhm-werte-${s.balken.length}` }, s.balken.map((v) => {
            const name = begriff(k, `Bereich.${v.art.toUpperCase()}`), kurz = begriff(k, `Bereich.${v.art.toUpperCase()}Kurz`);
            if (v.max === null) return el("div", { class: `fhm-wert fhm-wert-${v.art} fhm-wert-offen`, title: `${name}: ${t("Bereich.NochKeinWert")}` }, el("span", { text: kurz }), el("b", { text: "–" }));
            return el("div", { class: `fhm-wert fhm-wert-${v.art}${v.wert <= v.max / 4 ? " fhm-knapp" : ""}`, title: `${name} ${v.wert}/${v.max}` },
              el("span", { text: kurz }), el("b", {}, String(v.wert ?? 0), el("small", { text: `/${v.max}` })));
          })) : null,
          s.balken.map((v) => {
            const name = begriff(k, `Bereich.${v.art.toUpperCase()}`);
            return el("div", { class: `fhm-tp fhm-balken-${v.art}`, title: `${name} ${v.wert}/${v.max}` },
              el("i", { style: { width: `${v.max ? Math.max(0, Math.min(100, ((v.wert ?? 0) / v.max) * 100)) : 0}%` } }),
              el("span", { text: v.max === null ? `${name} –` : v.art === "tp" ? `${v.wert} / ${v.max}` : `${name} ${v.wert} / ${v.max}` }));
          }),
          el("div", { class: "fhm-karte-knoepfe" },
            el("button", { type: "button", "data-bereich-aktion": "bogen", "data-uuid": a.uuid },
              icon(eigen ? "fa-solid fa-pen-to-square" : "fa-solid fa-scroll"), el("span", { text: eigen ? t("Bereich.BogenBearbeiten") : t("Bereich.BogenAnsehen") })),
            gesperrt() && !notizLesen(a.uuid) ? null : el("button", { type: "button", "data-bereich-aktion": "notizen", "data-uuid": a.uuid, class: notizLesen(a.uuid) ? "fhm-hat-notiz" : null },
              icon("fa-solid fa-feather-pointed"), el("span", { text: t("Bereich.Notizen") }))))));
  }));
}

// ------------------------------------------------------------ Lore: Journale als Spalten, Seiten werden schrittweise freigegeben
async function spaltenBereich({ eintrag }) {
  const journale = (await Promise.all(uuidListe(eintrag.ziel).map((u) => fromUuid(u)))).filter((j) => j?.documentName === "JournalEntry");
  if (!journale.length) return leer(t("Bereich.NochNichts"));
  return el("div", { class: "fhm-spalten", style: { "--fhm-spalten": String(Math.min(journale.length, 4)) } }, journale.map((j, i) => {
    const seiten = sortiert(j.pages ?? []).filter(sichtbar);
    return el("section", { class: "fhm-spalte fhm-rahmen", style: { "--fhm-i": String(i) } },
      el("h3", { text: j.name }),
      el("div", { class: "fhm-spalte-zier", "aria-hidden": "true" }, el("span"), el("i"), el("span")),
      seiten.length
        ? el("ul", {}, seiten.map((p) => el("li", {}, el("button", { type: "button", "data-bereich-aktion": "seite", "data-uuid": p.uuid }, el("span", { text: p.name })))))
        : el("p", { class: "fhm-spalte-leer", text: t("Bereich.NochNichts") }));
  }));
}

// ------------------------------------------------------------ Weltkarte: Bild mit Ziehen und Zoomen
/** Ziel der Weltkarte: "system:weltkarte" (eigenes Fenster des Systems), Journal bzw. Journalseite (Bildseiten) oder Bildpfad */
export const SYSTEMKARTE = "system:weltkarte";
export const systemkarteDa = () => typeof game.midgard?.weltkarte === "function";

async function karteBereich({ eintrag, zustand }) {
  if (eintrag.ziel === SYSTEMKARTE) return leer(t(systemkarteDa() ? "Bereich.SystemKarteFenster" : "Bereich.SystemKarteFehlt"));
  if (!/^(Compendium\.[^ ]+\.)?JournalEntry\./.test(eintrag.ziel)) return karteAnzeige(eintrag.ziel);
  // Journal: jede sichtbare Bildseite ist eine Karte (Welt, Regionen, Städte …), mehrere mit Auswahl
  const doc = await fromUuid(eintrag.ziel);
  const seiten = doc?.documentName === "JournalEntryPage" ? [doc] : sortiert(doc?.pages ?? []).filter(sichtbar);
  const bilder = seiten.filter((p) => p.type === "image" && p.src && sichtbar(p));
  if (!doc) return leer(t("ZielFehlt", { name: t("Art.karte") }));
  if (!bilder.length) {
    return el("div", { class: "fhm-bereich-leer-mit-knopf" }, leer(t("Bereich.KarteKeinBild")),
      gesperrt() ? null : el("button", { type: "button", class: "fhm-neu", "data-bereich-aktion": "journal-ganz", "data-uuid": doc.uuid }, icon("fa-solid fa-book-open"), el("span", { text: t("ImJournalOeffnen") })));
  }
  zustand.karte = Math.min(Math.max(0, zustand.karte ?? 0), bilder.length - 1);
  const seite = bilder[zustand.karte];
  return el("div", { class: "fhm-karten-wahl" },
    bilder.length > 1 ? el("nav", { class: "fhm-kartenreiter" }, bilder.map((p, i) => el("button", {
      type: "button", "data-bereich-aktion": "karte-wahl", "data-karte": String(i), "aria-pressed": String(i === zustand.karte), text: p.name }))) : null,
    karteAnzeige(seite.src, seite.image?.caption || seite.name));
}

function karteAnzeige(src, titel = t("Art.karte")) {
  const bild = el("img", { class: "fhm-landkarte-bild", src, alt: titel, draggable: "false" });
  const rahmen = el("div", { class: "fhm-landkarte-rahmen" }, bild);
  const z = { x: 0, y: 0, s: 1, min: 0.1, max: 8 };
  const setzen = () => { bild.style.transform = `translate(${z.x}px, ${z.y}px) scale(${z.s})`; };
  const einpassen = () => {
    const b = rahmen.clientWidth, h = rahmen.clientHeight, iw = bild.naturalWidth || 1, ih = bild.naturalHeight || 1;
    z.s = Math.min(b / iw, h / ih) || 1; z.min = z.s * 0.8; z.max = z.s * 12;
    z.x = (b - iw * z.s) / 2; z.y = (h - ih * z.s) / 2; setzen();
  };
  const zoomen = (faktor, px = rahmen.clientWidth / 2, py = rahmen.clientHeight / 2) => {
    const s = Math.min(z.max, Math.max(z.min, z.s * faktor));
    z.x = px - (px - z.x) * (s / z.s); z.y = py - (py - z.y) * (s / z.s); z.s = s; setzen();
  };
  bild.addEventListener("load", einpassen);
  rahmen.addEventListener("wheel", (ev) => { ev.preventDefault(); const r = rahmen.getBoundingClientRect(); zoomen(ev.deltaY < 0 ? 1.15 : 1 / 1.15, ev.clientX - r.left, ev.clientY - r.top); }, { passive: false });
  // Ziehen mit einem Finger bzw. der Maus, Zoomen mit zwei Fingern (Pinch) um ihre Mitte
  let zug = null;
  const finger = new Map();
  let pinch = null;
  const abstand = () => { const [a, b] = [...finger.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
  rahmen.addEventListener("pointerdown", (ev) => {
    finger.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    try { rahmen.setPointerCapture?.(ev.pointerId); } catch { /* Zeiger schon weg */ }
    if (finger.size === 2) { zug = null; pinch = abstand(); return; }
    zug = { x: ev.clientX - z.x, y: ev.clientY - z.y }; rahmen.classList.add("fhm-zieht");
  });
  rahmen.addEventListener("pointermove", (ev) => {
    if (finger.has(ev.pointerId)) finger.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (pinch && finger.size === 2) {
      const jetzt = abstand(), r = rahmen.getBoundingClientRect();
      z.x += jetzt.x - pinch.x; z.y += jetzt.y - pinch.y; // mitwandern
      zoomen(jetzt.d / (pinch.d || 1), jetzt.x - r.left, jetzt.y - r.top);
      pinch = jetzt;
      return;
    }
    if (!zug) return; z.x = ev.clientX - zug.x; z.y = ev.clientY - zug.y; setzen();
  });
  const los = (ev) => {
    finger.delete(ev.pointerId);
    if (finger.size < 2) pinch = null;
    // nach dem Pinch mit dem verbliebenen Finger ohne Sprung weiterziehen
    if (finger.size === 1) { const [p] = finger.values(); zug = { x: p.x - z.x, y: p.y - z.y }; return; }
    zug = null; rahmen.classList.remove("fhm-zieht");
  };
  rahmen.addEventListener("pointerup", los); rahmen.addEventListener("pointercancel", los);
  rahmen.addEventListener("dblclick", (ev) => { const r = rahmen.getBoundingClientRect(); zoomen(1.6, ev.clientX - r.left, ev.clientY - r.top); });
  const knopf = (ic, titel, f) => el("button", { type: "button", title: titel, "aria-label": titel, onclick: f }, icon(ic));
  return el("div", { class: "fhm-landkarte fhm-rahmen" }, rahmen,
    el("div", { class: "fhm-landkarte-knoepfe" },
      knopf("fa-solid fa-plus", t("Bereich.Naeher"), () => zoomen(1.3)),
      knopf("fa-solid fa-minus", t("Bereich.Weiter"), () => zoomen(1 / 1.3)),
      knopf("fa-solid fa-expand", t("Bereich.Einpassen"), einpassen)));
}

// ------------------------------------------------------------ Wichtige Personen
function personenBereich(kontext) {
  const { k, zustand } = kontext;
  const sl = game.user.isGM;
  const kats = kategorien(k);
  const alle = k.personen.map((p) => ({ ...p, akteur: akteurHolen(p.uuid) })).filter((p) => p.akteur && (sl || p.sichtbar));
  if (!alle.length) return leer(t("Bereich.PersonenLeer"));
  const belegt = kats.map((_, i) => i).filter((i) => alle.some((p) => p.kategorie === i));
  if (!belegt.includes(zustand.kategorie)) zustand.kategorie = belegt[0] ?? 0;
  const liste = alle.filter((p) => p.kategorie === zustand.kategorie);
  const symbol = (feld, wert, ic) => el("button", {
    type: "button", class: `fhm-zeichen fhm-${feld}-${wert}`, title: `${t(`Bereich.${feld === "status" ? "Status" : "Beziehung"}.${wert}`)}${sl ? ` · ${t("Bereich.KlickAendern")}` : ""}`,
    "data-bereich-aktion": sl ? `person-${feld}` : null, disabled: !sl, "aria-label": t(`Bereich.${feld === "status" ? "Status" : "Beziehung"}.${wert}`),
  }, icon(ic));
  return el("div", { class: "fhm-personen" },
    el("nav", { class: "fhm-personen-kategorien" }, belegt.map((i) => el("button", {
      type: "button", "data-bereich-aktion": "kategorie", "data-kategorie": String(i), "aria-pressed": String(i === zustand.kategorie), text: kats[i],
    }))),
    el("div", { class: "fhm-personen-feld fhm-rahmen" },
      el("ul", { class: "fhm-personen-liste" }, liste.map((p, n) => el("li", { class: `fhm-person${p.sichtbar ? "" : " fhm-verborgen"}`, style: { "--fhm-i": String(n) }, "data-uuid": p.uuid },
        el("div", { class: "fhm-person-zeichen" },
          symbol("status", p.status, STATUS_ICON[p.status]),
          symbol("beziehung", p.beziehung, BEZIEHUNG_ICON[p.beziehung]),
          sl ? el("button", { type: "button", class: "fhm-zeichen", "data-bereich-aktion": "person-sichtbar", title: t(p.sichtbar ? "Bereich.Verbergen" : "Bereich.Zeigen"), "aria-label": t(p.sichtbar ? "Bereich.Verbergen" : "Bereich.Zeigen") }, icon(p.sichtbar ? "fa-solid fa-eye" : "fa-solid fa-eye-slash")) : null),
        el("button", { type: "button", class: "fhm-person-bild", "data-bereich-aktion": "person", "data-uuid": p.uuid },
          el("span", { class: "fhm-person-name", text: p.akteur.name }),
          el("img", { src: p.akteur.img || "icons/svg/mystery-man.svg", alt: "" }))))),
      el("footer", { class: "fhm-legende" },
        STATUS.map((s) => el("span", { class: `fhm-status-${s}` }, icon(STATUS_ICON[s]), el("span", { text: t(`Bereich.Status.${s}`) }))),
        BEZIEHUNGEN.slice(0, 3).map((b) => el("span", { class: `fhm-beziehung-${b}` }, icon(BEZIEHUNG_ICON[b]), el("span", { text: t(`Bereich.Beziehung.${b}`) }))))));
}

// ------------------------------------------------------------ Quests: Journal der Gruppe, Seiten als Aufträge
async function auftraegeBereich({ eintrag, zustand }) {
  const j = await fromUuid(eintrag.ziel);
  if (j?.documentName !== "JournalEntry") return leer(t("ZielFehlt", { name: t("Art.auftraege") }));
  const status = (p) => (QUESTSTATUS.includes(p.getFlag?.(MODUL_ID, "status")) ? p.getFlag(MODUL_ID, "status") : "offen");
  const seiten = sortiert(j.pages ?? []).filter(sichtbar);
  zustand.filter ??= "offen";
  const liste = seiten.filter((p) => status(p) === zustand.filter);
  const darfAnlegen = j.isOwner ?? j.testUserPermission?.(game.user, "OWNER");
  return el("div", { class: "fhm-auftraege fhm-rahmen" },
    el("header", { class: "fhm-auftraege-kopf" },
      el("nav", {}, QUESTSTATUS.map((s) => el("button", {
        type: "button", "data-bereich-aktion": "filter", "data-filter": s, "aria-pressed": String(s === zustand.filter),
      }, el("span", { text: t(`Bereich.Quest.${s}`) }), el("b", { text: String(seiten.filter((p) => status(p) === s).length) })))),
      darfAnlegen && !gesperrt() ? el("button", { type: "button", class: "fhm-neu", "data-bereich-aktion": "quest-neu", "data-uuid": j.uuid }, icon("fa-solid fa-plus"), el("span", { text: t("Bereich.QuestNeu") })) : null),
    liste.length
      ? el("ul", { class: "fhm-auftraege-liste" }, liste.map((p, i) => el("li", { style: { "--fhm-i": String(i) } },
        el("button", { type: "button", class: `fhm-auftrag fhm-quest-${status(p)}`, "data-bereich-aktion": "seite", "data-uuid": p.uuid },
          el("h4", { text: p.name }),
          el("p", { text: textAus(p.text?.content).slice(0, 180) || t("Bereich.QuestOhneText") })))))
      : leer(t(`Bereich.QuestLeer.${zustand.filter}`)));
}

// ------------------------------------------------------------ Lesefenster (über dem Bereich, unter Foundrys Fenstern)
export function leserOffen(wurzel) { return !!wurzel.querySelector(".fhm-leser"); }
export function leserSchliessen(wurzel) {
  const l = wurzel.querySelector(".fhm-leser");
  if (!l) return false;
  l.remove();
  wurzel.dispatchEvent(new CustomEvent("fhm-leser-zu")); // Bereich auffrischen (z. B. Notizpunkt auf der Karte)
  return true;
}

function leserZeigen(wurzel, { titel, untertitel, bild, inhalt, knoepfe = [] }) {
  leserSchliessen(wurzel);
  const fenster = el("div", { class: "fhm-leser", role: "dialog", "aria-label": titel },
    el("div", { class: "fhm-leser-rahmen fhm-rahmen" },
      el("header", { class: "fhm-leser-kopf" },
        el("div", {}, el("h2", { text: titel }), untertitel ? el("p", { text: untertitel }) : null),
        el("button", { type: "button", class: "fhm-leser-zu", "data-bereich-aktion": "leser-zu", title: t("Zurueck"), "aria-label": t("Zurueck") }, icon("fa-solid fa-xmark"))),
      el("div", { class: `fhm-leser-koerper${bild ? " fhm-mit-bild" : ""}` },
        bild ? el("img", { class: "fhm-leser-bild", src: bild, alt: "" }) : null,
        el("div", { class: "fhm-leser-text" }, inhalt)),
      knoepfe.length ? el("footer", { class: "fhm-leser-fuss" }, knoepfe) : null));
  fenster.addEventListener("click", (ev) => { if (ev.target === fenster) leserSchliessen(wurzel); });
  wurzel.append(fenster);
  fenster.querySelector(".fhm-leser-zu")?.focus({ preventScroll: true });
  return fenster;
}

async function seiteLesen(wurzel, p) {
  const inhalt = el("div", { class: "fhm-text" });
  if (p.type === "text") inhalt.innerHTML = await anreichern(p.text?.content, p);
  else if (p.type === "image" && p.src) inhalt.append(el("img", { src: p.src, alt: p.name }));
  else inhalt.append(el("p", { class: "fhm-hinweis", text: t("SeiteNurImJournal") }));
  const knoepfe = [];
  const schreiben = p.isOwner && !gesperrt(); // Tischmodus: nur lesen
  if (schreiben && p.type === "text") {
    knoepfe.push(el("button", { type: "button", "data-bereich-aktion": "bearbeiten", "data-uuid": p.uuid }, icon("fa-solid fa-pen"), el("span", { text: t("Bereich.Bearbeiten") })));
  }
  if (schreiben && p.getFlag && p.parent && wurzel.querySelector(".fhm-auftraege")) {
    for (const s of QUESTSTATUS) knoepfe.push(el("button", { type: "button", class: `fhm-quest-${s}`, "data-bereich-aktion": "quest-status", "data-status": s, "data-uuid": p.uuid, "aria-pressed": String((p.getFlag(MODUL_ID, "status") ?? "offen") === s) }, el("span", { text: t(`Bereich.Quest.${s}`) })));
  }
  if (!gesperrt()) knoepfe.push(el("button", { type: "button", "data-bereich-aktion": "journal", "data-uuid": p.uuid }, icon("fa-solid fa-up-right-from-square"), el("span", { text: t("ImJournalOeffnen") })));
  leserZeigen(wurzel, { titel: p.name, untertitel: p.parent?.name, inhalt, knoepfe });
}

/** Tischmodus: vorhandene Notiz nur zum Lesen, ohne Notiz gar kein Feld */
function notizNurLesen(titel, text) {
  if (!text) return null;
  return el("div", { class: "fhm-notizblock fhm-nur-lesen" }, el("h3", { text: titel }), el("p", { class: "fhm-notiz-text", text }));
}

function notizfeld(uuid) {
  if (gesperrt()) return notizNurLesen(t("Bereich.MeineNotizen"), notizLesen(uuid));
  const anzeige = el("small", { class: "fhm-notiz-stand", text: t("Bereich.NotizHinweis") });
  const feld = el("textarea", { class: "fhm-notiz", rows: "10", placeholder: t("Bereich.NotizPlatzhalter"), "data-uuid": uuid });
  feld.value = notizLesen(uuid);
  let takt = null;
  feld.addEventListener("input", () => {
    anzeige.textContent = t("Bereich.NotizSpeichert");
    clearTimeout(takt);
    takt = setTimeout(async () => {
      const wo = await notizSchreiben(uuid, feld.value);
      anzeige.textContent = wo === "browser" ? t("Bereich.NotizBrowser") : wo ? t("Bereich.NotizGespeichert") : t("Bereich.NotizFehler");
    }, 600);
  });
  return el("div", { class: "fhm-notizblock" }, el("h3", { text: t("Bereich.MeineNotizen") }), feld, anzeige);
}

function notizenZeigen(wurzel, a, k) {
  const s = steckbrief(a);
  leserZeigen(wurzel, {
    titel: a.name, untertitel: [s.stufe !== null ? `${begriff(k, "Bereich.Stufe")} ${s.stufe}` : "", s.abstammung, s.klasse].filter(Boolean).join(" · "),
    bild: a.img, inhalt: notizfeld(a.uuid),
    knoepfe: [el("button", { type: "button", "data-bereich-aktion": "bogen", "data-uuid": a.uuid }, icon("fa-solid fa-scroll"), el("span", { text: darfBearbeiten(a) && !gesperrt() ? t("Bereich.BogenBearbeiten") : t("Bereich.BogenAnsehen") }))],
  });
}

/** Gemeinsame Notiz der Gruppe zu einem NSC: alle Spieler lesen und schreiben. */
async function gruppenNotizfeld(k, a) {
  const stand = await gruppenNotiz(k, a);
  if (gesperrt()) return notizNurLesen(t("Bereich.GruppenNotizen"), stand.text);
  const anzeige = el("small", { class: "fhm-notiz-stand", text: !stand.journal ? t("Bereich.GruppenNotizKeinJournal") : stand.schreibbar ? t("Bereich.GruppenNotizHinweis") : t("Bereich.GruppenNotizNurLesen") });
  const feld = el("textarea", { class: "fhm-notiz fhm-gruppennotiz", rows: "10", placeholder: t("Bereich.GruppenNotizPlatzhalter"), "data-uuid": a.uuid, readonly: !stand.schreibbar });
  feld.value = stand.text;
  // Beim Hineinklicken den neuesten Stand holen, damit niemand die Änderung eines anderen überschreibt
  feld.addEventListener("focus", async () => { if (feld.dataset.geaendert) return; feld.value = (await gruppenNotiz(k, a)).text; });
  let takt = null;
  feld.addEventListener("input", () => {
    feld.dataset.geaendert = "1";
    anzeige.textContent = t("Bereich.NotizSpeichert");
    clearTimeout(takt);
    takt = setTimeout(async () => {
      const ok = await gruppenNotizSchreiben(k, a, feld.value).catch(() => null);
      delete feld.dataset.geaendert;
      anzeige.textContent = ok ? t("Bereich.GruppenNotizGespeichert") : t("Bereich.NotizFehler");
    }, 700);
  });
  return el("div", { class: "fhm-notizblock" }, el("h3", { text: t("Bereich.GruppenNotizen") }), feld, anzeige);
}

async function personZeigen(wurzel, k, uuid) {
  const p = k.personen.find((x) => x.uuid === uuid);
  const a = akteurHolen(uuid);
  if (!p || !a) return;
  const inhalt = el("div", {},
    el("ul", { class: "fhm-person-daten" },
      el("li", { class: `fhm-status-${p.status}` }, icon(STATUS_ICON[p.status]), el("span", { text: t(`Bereich.Status.${p.status}`) })),
      el("li", { class: `fhm-beziehung-${p.beziehung}` }, icon(BEZIEHUNG_ICON[p.beziehung]), el("span", { text: t(`Bereich.Beziehung.${p.beziehung}`) }))),
    persoenlicheNotiz(a, k) ? notizfeld(uuid) : await gruppenNotizfeld(k, a));
  leserZeigen(wurzel, {
    titel: a.name, untertitel: kategorien(k)[p.kategorie] ?? "", bild: a.img, inhalt,
    knoepfe: darfSehen(a) ? [el("button", { type: "button", "data-bereich-aktion": "bogen", "data-uuid": uuid }, icon("fa-solid fa-scroll"), el("span", { text: t("Bereich.BogenAnsehen") }))] : [],
  });
}

// ------------------------------------------------------------ Klicks in Bereichen und im Lesefenster
/**
 * Gibt true zurück, wenn der Klick hier behandelt wurde. neu(): Bereich neu zeichnen.
 * Änderungen an Personen (Spielleitung) gehen in die Welteinstellung.
 */
export async function bereichKlick(ev, { wurzel, k, zustand, neu }) {
  const b = ev.target.closest?.("[data-bereich-aktion]");
  if (!b || !wurzel.contains(b)) return false;
  const uuid = b.dataset.uuid ?? b.closest("[data-uuid]")?.dataset.uuid;
  // Tischmodus: nichts anlegen, bearbeiten oder in Foundrys Journal öffnen
  if (gesperrt() && ["journal", "bearbeiten", "journal-ganz", "quest-neu", "quest-status"].includes(b.dataset.bereichAktion)) return true;
  switch (b.dataset.bereichAktion) {
    case "leser-zu": leserSchliessen(wurzel); break;
    case "bogen": akteurOeffnen(akteurHolen(uuid) ?? await fromUuid(uuid)); break;
    case "notizen": { const a = akteurHolen(uuid); if (a) notizenZeigen(wurzel, a, k); break; }
    case "seite": { const p = await fromUuid(uuid); if (p) await seiteLesen(wurzel, p); break; }
    case "journal": { const p = await fromUuid(uuid); p?.parent?.sheet?.render(true, { pageId: p.id }); break; }
    case "bearbeiten": { const p = await fromUuid(uuid); p?.sheet?.render(true); break; }
    case "kategorie": zustand.kategorie = Number(b.dataset.kategorie); await neu(); break;
    case "karte-wahl": zustand.karte = Number(b.dataset.karte); await neu(); break;
    case "journal-ganz": { const j = await fromUuid(uuid); j?.sheet?.render(true); break; }
    case "filter": zustand.filter = b.dataset.filter; await neu(); break;
    case "person": await personZeigen(wurzel, k, uuid); break;
    case "person-status": case "person-beziehung": case "person-sichtbar": {
      if (!game.user.isGM) break;
      const aktuell = konfigurationLesen();
      const p = aktuell.personen.find((x) => x.uuid === uuid);
      if (!p) break;
      const weiter = (liste, wert) => liste[(liste.indexOf(wert) + 1) % liste.length];
      if (b.dataset.bereichAktion === "person-status") p.status = weiter(STATUS, p.status);
      if (b.dataset.bereichAktion === "person-beziehung") p.beziehung = weiter(BEZIEHUNGEN, p.beziehung);
      if (b.dataset.bereichAktion === "person-sichtbar") p.sichtbar = !p.sichtbar;
      await game.settings.set(MODUL_ID, "konfiguration", aktuell);
      k.personen = aktuell.personen;
      await neu();
      break;
    }
    case "quest-neu": {
      const j = await fromUuid(uuid);
      const [p] = (await j?.createEmbeddedDocuments?.("JournalEntryPage", [{ name: t("Bereich.QuestNeuName"), type: "text", text: { content: "" }, flags: { [MODUL_ID]: { status: "offen" } } }])) ?? [];
      zustand.filter = "offen";
      await neu();
      p?.sheet?.render(true);
      break;
    }
    case "quest-status": {
      const p = await fromUuid(uuid);
      if (!p?.isOwner) break;
      await p.setFlag(MODUL_ID, "status", b.dataset.status);
      leserSchliessen(wurzel);
      zustand.filter = b.dataset.status;
      await neu();
      break;
    }
    default: return false;
  }
  return true;
}

/**
 * Kartenraster an die Breite anpassen: alle Karten in eine Reihe, wenn sie mit mindestens 230 px nebeneinander passen;
 * sonst gleichmäßig auf Reihen verteilen (z. B. 3 + 3 statt 4 + 2).
 */
export function kartenRaster(behaelter) {
  const karten = behaelter?.querySelector(".fhm-karten");
  if (!karten) return;
  const n = karten.children.length, LUECKE = 24, MIN = 230;
  const breite = karten.clientWidth || behaelter.clientWidth;
  const passt = Math.max(1, Math.floor((breite + LUECKE) / (MIN + LUECKE)));
  const zeilen = Math.ceil(n / passt), reihe = Math.ceil(n / zeilen);
  karten.style.setProperty("--fhm-reihe", String(reihe));
  karten.style.setProperty("--fhm-zeilen", String(zeilen));
}
