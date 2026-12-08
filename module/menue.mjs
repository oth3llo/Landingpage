// Das Hauptmenü selbst: Vollbild-Überlagerung über Foundrys Oberfläche.
import { ARTEN, FORMATE, FREITEXTE, SCHRIFTPLAETZE, MODUL_ID, farben, istVideo, konfigurationLesen, t, tippsAus, vervollstaendigen, wirksam } from "./konfiguration.mjs";
import { partikelStarten } from "./partikel.mjs";
import { el, icon, wenigBewegung } from "./dom.mjs";
import { akteurOeffnen, besitzer, charakterOeffnen, eigenerCharakter, gruppenAkteure, istHandy, spielerVon } from "./akteure.mjs";
import { BEREICHE, SYSTEMKARTE, systemkarteDa, bereichKlick, bereichZeichnen, kartenRaster, leserSchliessen } from "./bereiche.mjs";
import { effektAktiv, konturSvg, textSchatten, titelFilter } from "./texteffekte.mjs";
import { PROFILE, begriff, effekteWirksam, istPixelschrift, schriften, stilVon } from "./stile.mjs";
import { AUSGEBLENDET, gesperrt, tischAn, tischSetzen } from "./tisch.mjs";

export { el };
let offen = null; // { wurzel, k, stopp: [], musik, ... }

export const istOffen = () => !!offen;
export const oeffnungsgrund = () => offen?.grund ?? null;

function darfSehen(e, nutzer) {
  if (!e.aktiv) return false;
  if (e.sichtbar === "sl" && !nutzer.isGM) return false;
  if (e.sichtbar === "spieler" && nutzer.isGM) return false;
  if (e.art === "charakter" && !eigenerCharakter(nutzer)) return false;
  if (ARTEN[e.art].ziel && !e.ziel) return false;
  return true;
}

/** Welche Einträge dieser Nutzer sieht: oberste Ebene, Untermenüs mit ihren sichtbaren Untereinträgen. */
export function sichtbareEintraege(k, nutzer = game.user) {
  const oben = [];
  let menue = null;
  const ohneFortsetzen = fortsetzenGesperrt(k, nutzer);
  const tisch = gesperrt(nutzer);
  // Handy und Tischmodus: „Mein Charakter“ gehört ins Menü (statt eines schwebenden Knopfs), auch wenn er nicht eingetragen ist
  let eintraege = k.eintraege;
  if ((istHandy() || tisch) && !eintraege.some((e) => e.art === "charakter" && e.aktiv)) {
    const nach = eintraege.findIndex((e) => e.art === "fortsetzen" && !e.ebene);
    const neu = { art: "charakter", name: "", ziel: "", sichtbar: "alle", aktiv: true, ebene: 0 };
    eintraege = nach >= 0 ? [...eintraege.slice(0, nach + 1), neu, ...eintraege.slice(nach + 1)] : [neu, ...eintraege];
  }
  for (const e of eintraege) {
    if (ohneFortsetzen && e.art === "fortsetzen") continue;
    if (tisch && AUSGEBLENDET.has(e.art)) continue; // Tischmodus: nichts, was zu Foundrys Oberfläche führt
    if (e.ebene === 1) { if (menue && darfSehen(e, nutzer)) menue.kinder.push(e); continue; }
    menue = null;
    if (!darfSehen(e, nutzer)) continue;
    if (e.art === "untermenue") { menue = { ...e, kinder: [] }; oben.push(menue); }
    else oben.push(e);
  }
  const baum = oben.filter((e) => e.art !== "untermenue" || e.kinder.length);
  // Tischmodus: „Spiel verlassen“ immer erreichbar, auch wenn die Spielleitung den Eintrag nicht angelegt hat
  if (tisch && !baum.some((e) => e.art === "abmelden" || e.kinder?.some((x) => x.art === "abmelden"))) {
    baum.push({ art: "abmelden", name: "", ziel: "", sichtbar: "alle", aktiv: true, ebene: 0 });
  }
  return baum;
}

/**
 * „Fortsetzen“ an die Szene gekoppelt: Solange die Startszene die aktive Szene ist, gibt es für Spieler nichts,
 * wozu sie fortsetzen könnten. Die Spielleitung behält den Knopf, sonst käme sie nicht mehr an Foundrys Oberfläche.
 */
export function fortsetzenGesperrt(k, nutzer = game.user) {
  if (!k.fortsetzenAnSzene || !k.startSzene || nutzer?.isGM) return false;
  const aktiv = game.scenes?.active;
  return !aktiv || aktiv.uuid === k.startSzene || `Scene.${aktiv.id}` === k.startSzene;
}

// Standardbeschriftung je Stil (Midgard sagt z. B. „Weltwissen“ statt „Lore“)
const beschriftung = (e) => e.name || begriff(offen?.k ?? konfigurationLesen(), `Art.${e.art}`);

/** Eingebaute Landschaft, falls weder eigenes Bild noch Weltbild vorhanden ist. */
function landschaft(f) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 1600 900");
  svg.setAttribute("preserveAspectRatio", "xMidYMid slice");
  svg.setAttribute("class", "fhm-landschaft");
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = `
    <defs>
      <linearGradient id="fhm-himmel" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${f.schatten}"/><stop offset=".55" stop-color="${f.tiefe}"/><stop offset="1" stop-color="${f.akzent}" stop-opacity=".35"/>
      </linearGradient>
      <radialGradient id="fhm-mond" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stop-color="${f.text}" stop-opacity=".9"/><stop offset=".25" stop-color="${f.akzent}" stop-opacity=".35"/><stop offset="1" stop-color="${f.akzent}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="1600" height="900" fill="url(#fhm-himmel)"/>
    <circle cx="1130" cy="300" r="260" fill="url(#fhm-mond)"/>
    <g class="fhm-ebene fhm-ebene-1" fill="${f.tiefe}" opacity=".75"><path d="M0 560 L120 470 L210 520 L340 380 L450 500 L560 430 L700 540 L820 400 L930 470 L1050 350 L1180 480 L1300 410 L1430 500 L1600 420 L1600 900 L0 900Z"/></g>
    <g class="fhm-ebene fhm-ebene-2" fill="${f.schatten}" opacity=".85"><path d="M0 650 L160 560 L260 610 L400 500 L520 600 L640 540 L780 640 L900 560 L1010 620 L1150 520 L1280 610 L1400 560 L1600 640 L1600 900 L0 900Z"/></g>
    <g class="fhm-ebene fhm-ebene-3" fill="#000" opacity=".9"><path d="M0 760 Q200 690 380 740 T760 730 T1140 760 T1600 720 L1600 900 L0 900Z"/>
      <path d="M1240 735 l14 -60 l14 60z M1270 740 l10 -44 l10 44z M300 745 l12 -52 l12 52z M330 748 l9 -38 l9 38z"/></g>`;
  return svg;
}

function hintergrund(k, f, format = formatErkennen()) {
  const quelle = wirksam(k, format).hintergrund || game.world?.background || "";
  const huelle = el("div", { class: `fhm-hintergrund${k.kamerafahrt && !wenigBewegung() ? " fhm-kamerafahrt" : ""}`, "data-quelle": quelle });
  if (!quelle) huelle.append(landschaft(f));
  else if (istVideo(quelle)) huelle.append(el("video", { src: quelle, autoplay: true, muted: true, loop: true, playsinline: true, "aria-hidden": "true" }));
  else huelle.append(el("img", { src: quelle, alt: "", draggable: "false", decoding: "async", fetchpriority: "high" }));
  const v = huelle.querySelector("video");
  if (v) v.muted = true; // Attribut allein reicht für Autoplay nicht in jedem Browser
  return huelle;
}

/**
 * Titelblock. Frei platzierte Texte (k.textLage) stehen als eigene Boxen in einer Ebene über der Inhaltsfläche,
 * die übrigen wie gewohnt im Kopf. Die Zierlinie gehört zum Titel und wandert mit ihm.
 */
function kopf(k) {
  const w = wirksam(k);
  const titel = w.titel || game.world?.title || "Foundry VTT";
  const zier = () => el("div", { class: "fhm-zier", "aria-hidden": "true" }, el("span"), el("i"), el("span"));
  const teile = {
    ober: w.obertitel && !k.logo ? el("p", { class: "fhm-obertitel", text: w.obertitel }) : null,
    titel: k.logo ? el("img", { class: "fhm-logo", src: k.logo, alt: titel }) : el("h1", { class: "fhm-titel", text: titel }),
    unter: w.untertitel ? el("p", { class: "fhm-untertitel", text: w.untertitel }) : null,
  };
  const frei = (p) => !!(teile[p] && k.textLage?.[p]);
  const box = (p) => {
    const l = k.textLage[p];
    return el("div", { class: `fhm-frei fhm-anker-${l.anker}`, "data-text": p, style: { left: `${l.x}%`, top: `${l.y}%` } },
      teile[p], p === "titel" ? zier() : null);
  };
  const stil = `fhm-titelstil-${k.titelStil}`;
  const kopfEl = el("header", { class: `fhm-kopf ${stil}` },
    ...FREITEXTE.filter((p) => !frei(p)).map((p) => teile[p]),
    frei("titel") ? null : zier());
  const ebene = FREITEXTE.some(frei) ? el("div", { class: `fhm-kopf fhm-freitexte ${stil}` }, ...FREITEXTE.filter(frei).map(box)) : null;
  return [kopfEl, ebene];
}

function gruppe(k) {
  const akteure = gruppenAkteure(k);
  if (!akteure.length) return null;
  return el("section", { class: "fhm-gruppe", "aria-label": t("Gruppe") },
    el("h2", { text: t("Gruppe") }),
    el("ul", {}, akteure.map((a) => {
      const spieler = spielerVon(a, k);
      const da = spieler.some((u) => u.active);
      const farbe = spieler.find((u) => u.active)?.color ?? spieler[0]?.color;
      return el("li", { class: spieler.length ? (da ? "fhm-da" : "fhm-fort") : "fhm-nsc" },
        el("button", { type: "button", class: "fhm-mitglied", "data-akteur": a.uuid, title: spieler.length ? (da ? t("Online") : t("Offline")) : t("NSC") },
          el("img", { src: a.img || "icons/svg/mystery-man.svg", alt: "" }),
          el("span", { class: "fhm-name" }, el("b", { text: a.name }), el("small", { text: spieler.length ? spieler.map((u) => u.name).join(", ") : t("NSC") })),
          spieler.length ? el("i", { class: "fhm-status", style: { "--fhm-farbe": farbe?.css ?? String(farbe ?? "#888") }, "aria-hidden": "true" }) : null));
    })));
}

function tippElement(k) {
  const tipps = tippsAus(k.tipps);
  return tipps.length ? el("p", { class: "fhm-tipp", "aria-live": "polite", text: tipps[Math.floor(Math.random() * tipps.length)] }) : null;
}

function fuss(k) {
  const tippEl = k.oberflaeche === "verdecken" ? tippElement(k) ?? el("span") : el("span");
  const sys = game.system ? `${game.system.title} ${game.system.version ?? ""}`.trim() : "";
  return el("footer", { class: "fhm-fuss" },
    el("span", { class: "fhm-info", text: [game.world?.title, sys].filter(Boolean).join(" · ") }),
    tippEl,
    el("span", { class: "fhm-tasten" },
      game.user?.isGM ? el("button", { type: "button", class: `fhm-tischknopf${tischAn() ? " fhm-an" : ""}`, "data-aktion": "tisch", "aria-pressed": String(tischAn()), title: t("Tisch.Knopf") },
        icon("fa-solid fa-chess-board"), el("span", { text: t(tischAn() ? "Tisch.KnopfAn" : "Tisch.KnopfAus") })) : null,
      gesperrt() ? el("span", { class: "fhm-tischmarke", title: t("Tisch.MarkeHinweis") }, icon("fa-solid fa-chess-board"), el("span", { text: t("Tisch.Marke") })) : null,
      musikQuelle(k) && k.position !== "leiste" ? el("button", { type: "button", class: "fhm-ton", "data-aktion": "ton", title: t("Stumm"), "aria-label": t("Stumm") }, icon("fa-solid fa-volume-high")) : null));
}

/** Öffnet das Menü. vorschau: Konfiguration aus dem Fenster statt aus der Einstellung. */
/** grund: "start", "pause", "hand" … (eine durch die Pause geöffnete Startseite schließt sich mit deren Ende) */
export async function oeffnen(vorschau = null, { grund = "hand", sofort = false, musik = null, nurBereich = null } = {}) {
  if (offen || oeffnetGerade) return;
  const k = vorschau ? vervollstaendigen(vorschau) : konfigurationLesen();
  // Szene als Hintergrund: diesen Client auf die Startszene schauen lassen (nur lokal), danach die Seite darüber legen
  let ueberSzene = false;
  if (k.szeneHintergrund && k.startSzene && !nurBereich) {
    oeffnetGerade = true;
    try { ueberSzene = await startszeneZeigen(k); } finally { oeffnetGerade = false; }
    if (offen) return;
  }
  const f = farben(k);
  const baum = sichtbareEintraege(k);
  const sichtbar = k.oberflaeche === "sichtbar";
  const klassen = ["fhm", `fhm-thema-${k.thema}`, `fhm-pos-${k.position}`, `fhm-titel-${k.titelAusrichtung}`, `fhm-hoehe-${k.titelHoehe}`, `fhm-oberflaeche-${k.oberflaeche}`, `fhm-stil-${stilVon(k)}`, ...SCHRIFTPLAETZE.flatMap((p) => [k.schriftStil[p].gewicht ? `fhm-gew-${p}` : "", k.schriftStil[p].farbe ? `fhm-farbe-${p}` : ""]), PROFILE[stilVon(k)].kartengrafik ? "fhm-kartengrafik" : "", PROFILE[stilVon(k)].siegelAbdecken ? "fhm-siegel-abdecken" : "", ...[["titel", k.schrift], ["ober", k.schriftOber || k.schrift], ["unter", k.schriftUnter || k.schrift], ["menue", k.schriftMenue || k.schrift]].map(([teil, s]) => (/pixel/i.test(s) ? `fhm-pixel-${teil}` : "")), wenigBewegung() ? "fhm-ruhig" : ""];
  const sch = schriften(k);
  if (sofort) klassen.push("fhm-sofort"); // Neuaufbau nach Einstellungsänderung: ohne Einblendung
  if (ueberSzene) klassen.push("fhm-ueber-szene"); // eigener Hintergrund aus, die Szene (Kacheln, FXMaster …) scheint durch
  if (nurBereich) klassen.push("fhm-nur-bereich"); // nur ein Bereich über der Szene (etwa per Knopf auf einer Startszene)
  const fx = effekteWirksam(k);
  klassen.push(`fhm-profil-${fx.profil}`, `fhm-linie-${fx.linie}`, `fhm-zeiger-${fx.zeiger}`, `fhm-bewegung-${fx.bewegung}`,
    fx.band ? "fhm-band" : "", fx.titelLinie ? "" : "fhm-ohne-titellinie", fx.stufen ? "fhm-titelfuellung-stufen" : "",
    ...Object.entries(fx.text).map(([p, t]) => (effektAktiv(t) ? `fhm-fx-${p}` : "")));
  const wurzel = el("div", {
    id: "fantasy-hauptmenue", class: klassen.filter(Boolean).join(" "),
    role: sichtbar ? "region" : "dialog", "aria-modal": sichtbar ? null : "true", "aria-label": k.titel || game.world?.title || "",
    style: { "--fhm-akzent": f.akzent, "--fhm-text": f.text, "--fhm-schatten": f.schatten, "--fhm-tiefe": f.tiefe, ...effektVariablen(fx, f), "--fhm-schrift": sch.titel, "--fhm-schrift-ober": sch.ober, "--fhm-schrift-unter": sch.unter, "--fhm-schrift-menue": sch.menue, "--fhm-lese": sch.lese, "--fhm-tag-schrift": sch.marke, "--fhm-karte-name": sch.karteName, "--fhm-karte-text": sch.karteText, "--fhm-gewicht": k.gewicht, "--fhm-gr-karten": String((k.schriftStil.karten.groesse ?? 100) / 100), "--fhm-gr-lese": String((k.schriftStil.lese.groesse ?? 100) / 100), ...Object.fromEntries(SCHRIFTPLAETZE.flatMap((p) => [[`--fhm-gew-${p}`, k.schriftStil[p].gewicht || "inherit"], [`--fhm-farbe-${p}`, k.schriftStil[p].farbe || "inherit"]])), "--fhm-vignette": String(k.vignette / 100) },
  },
  hintergrund(k, f),
  k.effekt === "nebel" ? el("div", { class: "fhm-nebel", "aria-hidden": "true" }, el("i"), el("i")) : null,
  el("canvas", { class: "fhm-partikel", "aria-hidden": "true" }),
  el("div", { class: "fhm-vignette", "aria-hidden": "true" }),
  el("div", { class: "fhm-inhalt" },
    ...kopf(k),
    el("nav", { class: "fhm-menue", "aria-label": t("Menue") },
      el("p", { class: "fhm-ebenentitel", hidden: true }),
      el("ul"),
      el("div", { class: "fhm-linie", "aria-hidden": "true" }),
      el("div", { class: "fhm-unter" },
        el("button", { type: "button", class: "fhm-heim", "data-aktion": "heim", hidden: true }, icon("fa-solid fa-chevron-left"), el("span", { text: t("ZurueckHome") })),
        sichtbar ? tippElement(k) : null)),
    el("aside", { class: "fhm-seite" },
      k.ankuendigung ? el("section", { class: "fhm-ankuendigung" }, el("h2", { text: t("Ankuendigung") }), el("p", { text: k.ankuendigung })) : null,
      // Leiste: außer ihren Einträgen keine Knöpfe; die Gruppe steht dort im eigenen Bereich
      k.gruppeZeigen && k.position !== "leiste" ? gruppe(k) : null),
    el("section", { class: "fhm-panel", hidden: true, "aria-live": "polite" })),
  el("button", { type: "button", class: "fhm-zu", "data-aktion": "zu", title: t("BereichSchliessen"), "aria-label": t("BereichSchliessen") }, icon("fa-solid fa-xmark")),
  fuss(k));
  if (fx.text.titel.kontur.an && fx.text.titel.kontur.breite > 0) wurzel.prepend(konturSvg(fx.text.titel, "fhm-kontur-titel"));

  offen = { wurzel, k, baum, liste: baum, ebene: null, bereich: null, zustand: {}, vorschau: !!vorschau, grund, stopp: [], musik: null, zuletzt: -1, nurBereich };
  menueZeichnen();
  viewportSetzen();
  einhaengen(wurzel);
  if (!nurBereich) document.body.classList.add("fhm-ohne-oberflaeche"); // über einer Szene bestimmt die Szene, ob Foundrys Oberfläche sichtbar ist
  // Reihenfolge: eingestellte Größen, dann Titel und Leiste einpassen, dann Pixelschriften runden
  const passen = () => { if (!wurzel.isConnected) return; formatSetzen(wurzel, k); groessenAnwenden(wurzel, k); titelEinpassen(wurzel); leisteEinpassen(wurzel); pixelRunden(wurzel); if (offen?.bereich?.art === "gruppe") kartenRaster(wurzel.querySelector(".fhm-panel")); };
  offen.passen = passen;
  passen();
  window.addEventListener("resize", passen);
  // Schriften werden erst beim ersten Gebrauch geladen; mit der Ersatzschrift gemessen wäre die Leiste falsch eingepasst.
  // Daher die verwendeten Familien ausdrücklich laden und danach (und bei jedem späteren Nachladen) neu einpassen.
  const nachgeladen = () => passen();
  document.fonts?.addEventListener?.("loadingdone", nachgeladen);
  offen.stopp.push(() => { window.removeEventListener("resize", passen); document.fonts?.removeEventListener?.("loadingdone", nachgeladen); });
  schriftenLaden(wurzel).then(passen);
  document.body.classList.add("fhm-aktiv");

  // Bedienung
  wurzel.addEventListener("click", async (ev) => {
    if (offen && await bereichKlick(ev, { wurzel, k: offen.k, zustand: offen.zustand, neu: bereichNeu })) { klang(offen?.k.klangKlick, klangLautstaerke(offen?.k, "klick")); return; }
    const knopf = ev.target.closest("[data-index], [data-aktion], [data-akteur]");
    if (!knopf) return;
    if (knopf.dataset.aktion) return aktion(knopf.dataset.aktion, knopf);
    if (knopf.dataset.akteur) { klang(offen?.k.klangKlick, klangLautstaerke(offen?.k, "klick")); return akteurOeffnen(globalThis.fromUuidSync?.(knopf.dataset.akteur)); }
    ausfuehren(offen?.liste[Number(knopf.dataset.index)]);
  });
  wurzel.addEventListener("pointerover", (ev) => { const b = ev.target.closest(".fhm-eintrag"); if (b && document.activeElement !== b) b.focus({ preventScroll: true }); });
  wurzel.addEventListener("focusin", (ev) => {
    const b = ev.target.closest(".fhm-eintrag");
    if (!b || !offen) return;
    const i = Number(b.dataset.index);
    if (i !== offen.zuletzt) { offen.zuletzt = i; klang(k.klangHover, klangLautstaerke(k, "hover")); }
  });
  const tasten = (ev) => tastatur(ev);
  window.addEventListener("keydown", tasten, true);
  offen.stopp.push(() => window.removeEventListener("keydown", tasten, true));

  // Tipps wechseln
  const tipps = tippsAus(k.tipps);
  if (tipps.length > 1) {
    const tippEl = wurzel.querySelector(".fhm-tipp");
    let n = tipps.indexOf(tippEl.textContent);
    const takt = setInterval(() => {
      tippEl.classList.add("fhm-blende");
      setTimeout(() => { n = (n + 1) % tipps.length; tippEl.textContent = tipps[n]; tippEl.classList.remove("fhm-blende"); }, 600);
    }, 9000);
    offen.stopp.push(() => clearInterval(takt));
  }

  // Gruppe aktuell halten
  if (k.gruppeZeigen) {
    const neu = () => { const alt = wurzel.querySelector(".fhm-gruppe"); const g = gruppe(k); if (alt && g) alt.replaceWith(g); };
    const id = Hooks.on("userConnected", neu);
    offen.stopp.push(() => Hooks.off("userConnected", id));
  }

  // Offenen Bereich aktuell halten: freigegebene Journalseiten, neue Quests, Bögen, Personen
  let takt = null;
  const spaeter = () => { clearTimeout(takt); takt = setTimeout(() => bereichNeu(), 250); };
  for (const name of ["updateActor", "createJournalEntryPage", "updateJournalEntryPage", "deleteJournalEntryPage", "updateJournalEntry", "userConnected"]) {
    const id = Hooks.on(name, spaeter);
    offen.stopp.push(() => Hooks.off(name, id));
  }
  // Andere Szene aktiviert: „Fortsetzen“ erscheint bzw. verschwindet sofort
  const szeneHaken = Hooks.on("updateScene", (_s, aenderung) => {
    if (!offen || offen.vorschau || !("active" in (aenderung ?? {}))) return;
    clearTimeout(takt);
    takt = setTimeout(() => neuAufbauen(), 60);
  });
  offen.stopp.push(() => Hooks.off("updateScene", szeneHaken));
  // Einstellungen geändert (Foundry verteilt sie an alle Clients): Startseite ohne Neuladen neu aufbauen
  const einst = Hooks.on("updateSetting", (s) => {
    if (![`${MODUL_ID}.konfiguration`, `${MODUL_ID}.tischModus`].includes(s?.key) || !offen || offen.vorschau) return;
    clearTimeout(takt);
    takt = setTimeout(() => neuAufbauen(), 60);
  });
  offen.stopp.push(() => Hooks.off("updateSetting", einst), () => clearTimeout(takt));
  wurzel.addEventListener("fhm-leser-zu", () => bereichNeu());

  if (!nurBereich && !wenigBewegung() && k.effekt !== "keine" && k.effekt !== "nebel") offen.stopp.push(partikelStarten(wurzel.querySelector(".fhm-partikel"), k.effekt, f.akzent, fx.partikel, { pausiert: () => wurzel.classList.contains("fhm-im-bereich") }));
  if (musik && musik.src === musikQuelle(k)) { offen.musik = musik.sound; if (musik.sound) musik.sound.volume = musikLautstaerke(k); }
  else if (grund !== "layout" && !nurBereich) { if (musik?.sound) musikBeenden(musik.sound); if (musikQuelle(k)) musikStarten(k); } // beim Anordnen still

  requestAnimationFrame(() => wurzel.classList.add("fhm-sichtbar"));
  // Erster Eintrag bekommt den Fokus, sobald die Einblendung läuft (Tastatur sofort nutzbar).
  // Bei sichtbarer Oberfläche nicht: dort soll Foundry die Tastatur behalten.
  if (!sichtbar) setTimeout(() => wurzel.querySelector(".fhm-eintrag")?.focus({ preventScroll: true }), 50);
  Hooks.callAll("fantasyHauptmenueGeoeffnet", wurzel);
}

/**
 * Lange Titel (etwa „Gegen die Scharlachrote Triade“) verkleinern, bis sie in höchstens zwei Zeilen
 * in ihre Spalte passen. Ausgangsgröße ist immer die aus dem Stylesheet.
 */
function titelEinpassen(wurzel) {
  const h = wurzel.querySelector(".fhm-titel");
  const kopfEl = h?.closest(".fhm-kopf");
  if (!h || !kopfEl) return;
  h.style.letterSpacing = ""; h.style.marginRight = ""; // Schriftgröße setzt groessenAnwenden() vorher zurück
  const stil = getComputedStyle(h);
  let groesse = parseFloat(stil.fontSize);
  let sperrung = (parseFloat(stil.letterSpacing) || 0) / groesse; // in em
  const zeilen = () => Math.round(h.getBoundingClientRect().height / (parseFloat(getComputedStyle(h).lineHeight) || groesse));
  // von Hand umbrochene Titel dürfen so viele Zeilen haben, wie sie Umbrüche haben
  const erlaubt = Math.max(2, h.textContent.split("\n").length);
  const zuGross = () => h.scrollWidth > kopfEl.clientWidth + 1 || zeilen() > erlaubt;
  // Erst die Sperrung zurücknehmen (bis 0,06 em), dann die Schrift verkleinern
  for (let i = 0; i < 40 && groesse > 22 && zuGross(); i++) {
    if (sperrung > 0.07) sperrung -= 0.04; else groesse *= 0.93;
    h.style.fontSize = `${groesse}px`;
    h.style.letterSpacing = `${sperrung}em`;
    if (h.closest(".fhm-titelstil-leuchten")) h.style.marginRight = `${-sperrung}em`;
  }
}

/** Öffnet einen Bereich (Gruppe, Lore, Karte, Personen, Quests) über der Leiste. */
async function bereichOeffnen(e) {
  if (!offen) return;
  leserSchliessen(offen.wurzel);
  if (offen.bereich !== e) offen.zustand = {};
  offen.bereich = e;
  await bereichNeu(true);
}

async function bereichNeu(neuEingeblendet = false) {
  if (!offen?.bereich) return;
  const { wurzel, bereich: e } = offen;
  const inhalt = await bereichZeichnen({ k: offen.k, wurzel, eintrag: e, zustand: offen.zustand });
  if (!offen || offen.bereich !== e) return; // inzwischen gewechselt
  const panel = wurzel.querySelector(".fhm-panel");
  panel.className = `fhm-panel fhm-panel-frei fhm-bereich fhm-bereich-${e.art}${neuEingeblendet ? " fhm-einblenden" : ""}`;
  panel.replaceChildren(inhalt);
  panel.hidden = false;
  if (e.art === "gruppe") kartenRaster(panel);
  pixelRunden(wurzel);
  wurzel.classList.add("fhm-liest", "fhm-im-bereich");
  const i = offen.liste.indexOf(e);
  for (const b of wurzel.querySelectorAll(".fhm-eintrag")) b.classList.toggle("fhm-aktiv", Number(b.dataset.index) === i);
  wurzel.querySelector(".fhm-heim").hidden = false;
}

/** Kontur und Schatten je Schrift, Linien- und Bandfarbe als CSS-Variablen */
function effektVariablen(fx, f) {
  const pixel = fx.profil === "pixel";
  return {
    "--fhm-titel-filter": titelFilter(fx.text.titel, "fhm-kontur-titel"),
    ...Object.fromEntries(["ober", "unter", "menue", "karten", "lese"].map((p) => [`--fhm-schatten-${p}`, textSchatten(fx.text[p], pixel)])),
    "--fhm-linie-farbe": fx.linienFarbe || f.akzent,
    "--fhm-band-farbe": fx.bandFarbe || f.schatten,
    "--fhm-band-alpha": String(fx.bandDeckkraft / 100),
  };
}

const GROESSEN_ZIELE = { titel: ".fhm-titel", ober: ".fhm-obertitel", unter: ".fhm-untertitel", menue: ".fhm-eintrag, .fhm-heim, .fhm-ebenentitel" };

/** Eingestellte Schriftgröße je Element (Prozent der Vorgabe) als feste Größe setzen; vorher alles zurücksetzen. */
function groessenAnwenden(wurzel, k) {
  // Logo: Vorgabegröße messen (Stylesheet-Grenzen), dann im eingestellten Verhältnis als feste Breite setzen
  for (const img of wurzel.querySelectorAll(".fhm-logo")) {
    for (const n of ["width", "max-width", "max-height"]) img.style.removeProperty(n);
    const f = (k.logoGroesse ?? 100) / 100;
    if (f === 1) continue;
    if (!img.complete || !img.naturalWidth) { img.addEventListener("load", () => offen?.passen?.(), { once: true }); continue; }
    const b = img.getBoundingClientRect().width;
    if (!b) continue;
    Object.assign(img.style, { width: `${b * f}px`, maxWidth: "92vw", maxHeight: "none" });
  }
  for (const [platz, sel] of Object.entries(GROESSEN_ZIELE)) {
    const faktor = (k.schriftStil?.[platz]?.groesse ?? 100) / 100;
    for (const e of wurzel.querySelectorAll(sel)) {
      e.style.removeProperty("font-size");
      if (faktor !== 1) e.style.fontSize = `${parseFloat(getComputedStyle(e).fontSize) * faktor}px`;
    }
  }
}

/** Die tatsächlich verwendeten Schriftfamilien laden (Titel, Zeilen, Menü, Karten); höchstens 3 s warten. */
function schriftenLaden(wurzel) {
  if (!document.fonts?.load) return Promise.resolve();
  const proben = [...wurzel.querySelectorAll(".fhm-titel, .fhm-obertitel, .fhm-untertitel, .fhm-eintrag")].map((e) => {
    const st = getComputedStyle(e);
    return `${st.fontWeight} 32px ${st.fontFamily}`;
  });
  const laden = Promise.all([...new Set(proben)].map((p) => document.fonts.load(p, e2Text(wurzel)).catch(() => null)));
  return Promise.race([laden, new Promise((r) => setTimeout(r, 3000))]);
}
const e2Text = (wurzel) => [...wurzel.querySelectorAll(".fhm-titel, .fhm-eintrag")].map((e) => e.textContent).join(" ").slice(0, 400) || "Aa";

/** Pixelschriften nur in ganzen Pixeln setzen, sonst verschmieren sie (Größen hängen teils an der Kartenbreite). */
function pixelRunden(wurzel) {
  if (!wurzel.classList.contains("fhm-profil-pixel")) return;
  for (const e of wurzel.querySelectorAll(".fhm-eintrag, .fhm-heim, .fhm-obertitel, .fhm-untertitel, .fhm-karte-kopf h3, .fhm-spieler, .fhm-herkunft, .fhm-wert span, .fhm-wert b, .fhm-karte-knoepfe button")) {
    const st = getComputedStyle(e);
    if (!istPixelschrift(st.fontFamily.split(",")[0])) continue;
    const px = parseFloat(st.fontSize);
    if (px && Math.abs(px - Math.round(px)) > 0.01) e.style.setProperty("font-size", `${Math.round(px)}px`);
  }
}

/**
 * Bildschirmformat dieses Browsers: Einstellung „format“ (auto, quer, hoch). Automatisch gilt das Hochformat, wenn das
 * Fenster höher als breit ist und breiter als ein Handy (bis 900 px greift die Handy-Ansicht), etwa bei einem flach auf
 * den Tisch gelegten, hochkant gedrehten Bildschirm. Wird bei jeder Größenänderung neu bestimmt, also auch nach dem Drehen.
 */
export function formatErkennen() {
  let wahl = "auto";
  try { wahl = game.settings.get(MODUL_ID, "format"); } catch { /* vor „init“ */ }
  if (FORMATE.includes(wahl) && wahl !== "auto") return wahl;
  return innerHeight > innerWidth && innerWidth > 900 ? "hoch" : "quer";
}

/** Setzt fhm-hoch bzw. fhm-quer und die Anordnung im Hochformat; meldet einen Wechsel per Hook. */
function formatSetzen(wurzel, k) {
  const format = formatErkennen();
  const vorher = wurzel.dataset.format;
  wurzel.dataset.format = format;
  wurzel.classList.toggle("fhm-hoch", format === "hoch");
  wurzel.classList.toggle("fhm-quer", format === "quer");
  for (const m of ["mitte", "leiste"]) wurzel.classList.toggle(`fhm-hoch-${m}`, format === "hoch" && k.hochMenue === m);
  // Eigenes Hintergrundbild je Format: beim Drehen das passende Bild einsetzen (nur wenn es sich wirklich unterscheidet)
  const alt = wurzel.querySelector(":scope > .fhm-hintergrund");
  if (alt && alt.dataset.quelle !== (wirksam(k, format).hintergrund || game.world?.background || "")) alt.replaceWith(hintergrund(k, farben(k), format));
  if (vorher && vorher !== format) Hooks.callAll("fantasyHauptmenueFormat", format, wurzel);
}

/** Leiste einzeilig halten: Schrift verkleinern, bis alle Einträge in einer Reihe stehen. */
function leisteEinpassen(wurzel) {
  const ul = wurzel.querySelector(".fhm-menue ul");
  if (!ul || !wurzel.classList.contains("fhm-pos-leiste")) return;
  if (wurzel.classList.contains("fhm-hoch")) return; // im Hochformat darf die Leiste umbrechen, die Schrift bleibt groß
  const punkte = [...ul.children];
  if (punkte.length < 2 || getComputedStyle(ul).flexDirection !== "row") return;
  const knoepfe = punkte.map((li) => li.firstElementChild);
  let groesse = parseFloat(getComputedStyle(knoepfe[0]).fontSize);
  const einzeilig = () => { const oben = punkte.map((li) => li.offsetTop); return Math.max(...oben) - Math.min(...oben) < 4; };
  for (let i = 0; i < 30 && groesse > 12 && !einzeilig(); i++) {
    groesse *= 0.95;
    for (const b of knoepfe) b.style.fontSize = `${groesse}px`;
  }
}

/** Zeichnet die aktuelle Ebene des Menüs (oberste Ebene oder ein Untermenü). */
function menueZeichnen() {
  const { wurzel, liste, ebene } = offen;
  const nav = wurzel.querySelector(".fhm-menue");
  nav.querySelector("ul").replaceChildren(...liste.map((e, i) => el("li", { style: { "--fhm-i": String(i) } },
    el("button", { type: "button", class: "fhm-eintrag", "data-index": String(i), "data-art": e.art },
      el("span", { class: "fhm-marke", "aria-hidden": "true" }), icon(ARTEN[e.art].icon), el("span", { class: "fhm-text", text: beschriftung(e) })))));
  const titel = nav.querySelector(".fhm-ebenentitel");
  titel.hidden = !ebene;
  titel.textContent = ebene ? beschriftung(ebene) : "";
  nav.querySelector(".fhm-heim").hidden = !ebene;
  if (offen.passen) offen.passen(); else leisteEinpassen(wurzel);
  nav.classList.toggle("fhm-in-ebene", !!ebene);
  offen.zuletzt = -1;
}

function ebeneWechseln(menue) {
  if (!offen) return;
  if (!offen.wurzel.querySelector(".fhm-panel").hidden) panelSchliessen();
  // Vor dem Neuzeichnen merken: der fokussierte Knopf verschwindet dabei aus dem Dokument
  const hatteFokus = offen.wurzel.contains(document.activeElement);
  offen.ebene = menue;
  offen.liste = menue ? menue.kinder : offen.baum;
  menueZeichnen();
  const ziel = offen.wurzel.querySelector(".fhm-eintrag");
  if (offen.k.oberflaeche === "verdecken" || hatteFokus) ziel?.focus({ preventScroll: true });
}

/**
 * Über Spielfläche und Foundrys Oberfläche, unter allen Fenstern: Foundrys Fenster (Bögen, Journale) liegen
 * am Ende von body mit eigener, höherer Stapelhöhe und damit darüber. Die Oberfläche selbst (Werkzeuge,
 * Seitenleiste, Hotbar, Chat, Spielerliste) blendet das Stylesheet aus, solange die Startseite offen ist
 * (Klasse fhm-ohne-oberflaeche an body); so stehen auf der Startseite nur ihre eigenen Knöpfe.
 */
function einhaengen(wurzel) {
  const oberflaeche = document.getElementById("interface");
  if (!oberflaeche) { document.body.append(wurzel); return; }
  const zahl = (e) => { const z = e ? parseInt(getComputedStyle(e).zIndex, 10) : NaN; return Number.isFinite(z) ? z : null; };
  const eigen = zahl(oberflaeche);
  if (eigen !== null) {
    // Foundry 13: #interface hat eine eigene Stapelhöhe; mit gleicher Höhe dahinter eingefügt liegt die Startseite darüber.
    wurzel.style.zIndex = String(eigen);
    oberflaeche.after(wurzel);
    return;
  }
  // Foundry 14: #interface ohne Stapelhöhe; die tragen seine Abschnitte (#ui-left, #ui-middle, #ui-right).
  // #board, #hud und #pause stehen im DOM dahinter, die Startseite muss über allen liegen.
  const ui = Math.max(0, ...[...oberflaeche.children].map(zahl).filter((z) => z !== null));
  (document.getElementById("board") ?? oberflaeche).after(wurzel);
  wurzel.style.zIndex = String(ui + 1);
}

/** Neu aufbauen mit der gespeicherten Konfiguration; offener Bereich, Öffnungsgrund und laufende Musik bleiben. */
/** Für den Anordnen-Modus: die offene Seite und ein sofortiger Neuaufbau der Vorschau */
export const offeneSeite = () => offen;
export const vorschauNeu = (entwurf) => neuAufbauen(entwurf);

async function neuAufbauen(vorschau = null) {
  if (!offen || !!offen.vorschau !== !!vorschau) return;
  const o = offen, art = o.bereich?.art ?? null, grund = o.grund, zustand = o.zustand;
  offen = null;
  for (const s of o.stopp) s();
  o.wurzel.remove();
  await oeffnen(vorschau, { grund, sofort: true, musik: { src: musikQuelle(o.k) || null, sound: o.musik }, nurBereich: o.nurBereich });
  const e = art && (eintragFinden(offen?.liste ?? [], art) ?? (o.nurBereich ? o.bereich : null));
  if (e) { offen.bereich = e; offen.zustand = zustand; await bereichNeu(true); }
}

/** Offene Vorschau aus dem Einstellungsfenster mit dem aktuellen Entwurf neu aufbauen (Live-Vorschau) */
let vorschauTakt = null;
export function vorschauAktualisieren(entwurf) {
  if (!offen?.vorschau) return;
  clearTimeout(vorschauTakt);
  vorschauTakt = setTimeout(() => neuAufbauen(entwurf), 120);
}

let oeffnetGerade = false;

/**
 * Touch-Geräte: Solange die Startseite offen ist, in Gerätebreite darstellen (ohne die Angabe legt der Browser die
 * Seite 980 px breit an und verkleinert alles auf ein Drittel). Beim Schließen bekommt Foundry seine Angabe zurück.
 */
let viewportVorher;
function viewportSetzen() {
  const touch = matchMedia?.("(pointer: coarse)").matches || navigator.maxTouchPoints > 0;
  if (!touch || viewportVorher !== undefined) return;
  let meta = document.querySelector('meta[name="viewport"]');
  viewportVorher = meta ? meta.getAttribute("content") : null;
  if (!meta) { meta = document.createElement("meta"); meta.name = "viewport"; meta.dataset.fhm = "1"; document.head.append(meta); }
  meta.setAttribute("content", "width=device-width, initial-scale=1, viewport-fit=cover");
}
function viewportZurueck() {
  if (viewportVorher === undefined) return;
  const meta = document.querySelector('meta[name="viewport"]');
  if (meta?.dataset.fhm) meta.remove();
  else if (meta && viewportVorher !== null) meta.setAttribute("content", viewportVorher);
  viewportVorher = undefined;
}
let szeneVorher = null; // Szene, die dieser Client vor dem Wechsel auf die Startszene sah

const startszeneVon = (k) => game.scenes?.get?.(String(k.startSzene).replace(/^Scene\./, "")) ?? null;

/** Startszene lokal anzeigen; true, wenn sie danach angezeigt wird. Spieler brauchen dafür Leserechte an der Szene. */
async function startszeneZeigen(k) {
  const sz = startszeneVon(k);
  if (!sz) return false;
  const jetzt = globalThis.canvas?.scene;
  if (jetzt?.id === sz.id) return true;
  try {
    await sz.view();
    if (szeneVorher === null) szeneVorher = jetzt?.id ?? "";
  } catch (err) { console.warn("Fantasy-Hauptmenü | Startszene", err); }
  return globalThis.canvas?.scene?.id === sz.id;
}

/** Nach „Fortsetzen“: zurück zur vorher gesehenen Szene, sonst zur aktiven */
async function startszeneVerlassen(k) {
  if (szeneVorher === null) return;
  const zurueck = szeneVorher;
  szeneVorher = null;
  const sz = startszeneVon(k);
  if (!sz || globalThis.canvas?.scene?.id !== sz.id) return;
  // lieber zur aktiven Szene (dorthin hat die Spielleitung gerade geschaltet), sonst zur vorher gesehenen
  const aktiv = game.scenes?.active;
  const ziel = (aktiv && aktiv.id !== sz.id ? aktiv : null) ?? game.scenes?.get?.(zurueck) ?? null;
  if (ziel && ziel.id !== sz.id) await ziel.view()?.catch?.(() => {});
}

export async function schliessen() {
  if (!offen) return;
  if (gesperrt() && !offen.vorschau && !offen.nurBereich) return; // Tischmodus: Spieler bleiben auf der Startseite
  const o = offen;
  offen = null;
  startszeneVerlassen(o.k);
  for (const s of o.stopp) s();
  if (o.musik) musikBeenden(o.musik);
  document.body.classList.remove("fhm-ohne-oberflaeche"); // Foundrys Oberfläche kehrt zurück, während die Startseite ausblendet
  o.wurzel.classList.remove("fhm-sichtbar");
  o.wurzel.classList.add("fhm-schliesst");
  await new Promise((r) => setTimeout(r, wenigBewegung() ? 0 : 350));
  o.wurzel.remove();
  if (!offen) viewportZurueck();
  document.body.classList.remove("fhm-aktiv");
  Hooks.callAll("fantasyHauptmenueGeschlossen");
}

function tastatur(ev) {
  if (!offen || offen.wurzel.classList.contains("fhm-layout")) return; // beim Anordnen gehört die Tastatur dem Anordnen-Modus
  const w = offen.wurzel;
  const innen = w.contains(ev.target);
  // Die Tastatur gehört Foundry, solange der Fokus nicht im Menü liegt (z. B. in einem geöffneten Bogen)
  if (!innen) return;
  const halt = () => { ev.preventDefault(); ev.stopImmediatePropagation(); };
  const knoepfe = [...w.querySelectorAll(".fhm-eintrag")];
  const imPanel = !w.querySelector(".fhm-panel").hidden;
  const i = knoepfe.indexOf(document.activeElement);
  if (ev.key === "Escape" && leserSchliessen(w)) { halt(); return; }
  if (ev.target.closest?.("input, textarea")) { ev.stopImmediatePropagation(); return; } // Notizen tippen
  if (ev.key === "Escape" || (ev.key === "Backspace" && (offen.ebene || imPanel))) {
    if (imPanel) { halt(); return panelSchliessen(); }
    if (offen.ebene) { halt(); return ebeneWechseln(null); }
    return; // Verlassen nur über „Fortsetzen“; Esc bleibt bei Foundry (schließt dort Fenster)
  }
  const leiste = offen.k.position === "leiste";
  const vor = leiste ? ["ArrowRight", "d", "ArrowDown", "s"] : ["ArrowDown", "s"];
  const zurueck = leiste ? ["ArrowLeft", "a", "ArrowUp", "w"] : ["ArrowUp", "w"];
  if ([...vor, ...zurueck].includes(ev.key) && !imPanel && !ev.target.closest?.("input, textarea")) {
    halt();
    const n = i < 0 ? 0 : (i + (vor.includes(ev.key) ? 1 : -1) + knoepfe.length) % knoepfe.length;
    knoepfe[n]?.focus({ preventScroll: true });
    return;
  }
  ev.stopImmediatePropagation();
}

function aktion(name, knopf) {
  if (name === "ton" && offen?.musik) {
    const gedaempft = knopf.classList.toggle("fhm-stumm");
    offen.musik.volume = gedaempft ? 0 : musikLautstaerke(offen.k);
    knopf.querySelector("i").className = `fa-solid ${gedaempft ? "fa-volume-xmark" : "fa-volume-high"}`;
  }
  if (name === "zurueck") panelSchliessen();
  if (name === "heim") { if (offen?.ebene) ebeneWechseln(null); else panelSchliessen(); }
  // X oben rechts: nur sichtbar, solange ein Bereich offen ist; schließt ihn
  if (name === "zu") panelSchliessen();
  if (name === "journalOeffnen" && !gesperrt()) offen?.journal?.sheet.render(true);
  if (name === "tisch" && game.user.isGM) tischSetzen();
}

async function ausfuehren(e) {
  if (!e) return;
  klang(offen?.k.klangKlick, klangLautstaerke(offen?.k, "klick"));
  switch (e.art) {
    case "fortsetzen": return schliessen();
    case "untermenue": return ebeneWechseln(e);
    case "karte": if (e.ziel === SYSTEMKARTE) return systemkarteOeffnen(); return bereichOeffnen(e);
    case "gruppe": case "spalten": case "personen": case "auftraege": return bereichOeffnen(e);
    case "charakter": return charakterOeffnen();
    case "akteur": { const a = await fromUuid(e.ziel); return a ? akteurOeffnen(a) : fehlt(e); }
    case "journal": return offen?.k.journalAnzeige === "menue" || gesperrt() ? journalZeigen(e) : journalFenster(e); // Tischmodus: nur das Lesefeld
    case "szene": { const s = await fromUuid(e.ziel); if (!s) return fehlt(e); await schliessen(); return s.view(); }
    case "makro": { const m = await fromUuid(e.ziel); return m ? m.execute() : fehlt(e); }
    case "url": return window.open(e.ziel, "_blank", "noopener");
    case "einstellungen": {
      const fenster = game.settings.sheet ?? new foundry.applications.settings.SettingsConfig();
      return fenster.render(true);
    }
    case "abmelden": return game.logOut();
  }
}

/** Journal als Foundry-Fenster über der Startseite (alle Seitenarten, Verweise, PDFs). */
async function journalFenster(e) {
  const doc = await fromUuid(e.ziel);
  if (!doc) return fehlt(e);
  if (doc.documentName === "JournalEntryPage") return doc.parent?.sheet.render(true, { pageId: doc.id });
  return doc.sheet?.render(true);
}

function fehlt(e) { ui.notifications?.warn(t("ZielFehlt", { name: beschriftung(e) })); }

/** Journal im Menü lesen: Seitenliste links, Text rechts. */
async function journalZeigen(e) {
  let doc = await fromUuid(e.ziel);
  let start = null;
  if (doc?.documentName === "JournalEntryPage") { start = doc.id; doc = doc.parent; }
  if (!doc || !offen) return fehlt(e);
  const seiten = [...doc.pages].filter((p) => p.testUserPermission?.(game.user, "OBSERVER") ?? true).sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0));
  if (!seiten.length) return fehlt(e);
  offen.journal = doc;
  const panel = offen.wurzel.querySelector(".fhm-panel");
  const inhalt = el("article", { class: "fhm-seitentext" });
  const liste = el("ul", { class: "fhm-seitenliste", role: "tablist" }, seiten.map((p) => el("li", {},
    el("button", { type: "button", role: "tab", "data-seite": p.id, text: p.name }))));
  const zeige = async (id) => {
    const p = seiten.find((s) => s.id === id) ?? seiten[0];
    for (const b of liste.querySelectorAll("button")) b.setAttribute("aria-selected", String(b.dataset.seite === p.id));
    inhalt.replaceChildren(el("h3", { text: p.name }));
    if (p.type === "image" && p.src) inhalt.append(el("img", { src: p.src, alt: p.name }));
    else if (p.type === "text") {
      const roh = p.text?.content ?? "";
      const editor = foundry.applications?.ux?.TextEditor?.implementation;
      const html = editor ? await editor.enrichHTML(roh, { relativeTo: p, secrets: p.isOwner }) : roh;
      const div = el("div", { class: "fhm-text" }); div.innerHTML = html; inhalt.append(div);
    } else inhalt.append(el("p", { class: "fhm-hinweis", text: t("SeiteNurImJournal") }));
    inhalt.scrollTop = 0;
  };
  liste.addEventListener("click", (ev) => { const b = ev.target.closest("[data-seite]"); if (b) zeige(b.dataset.seite); });
  panel.replaceChildren(
    el("div", { class: "fhm-panelkopf" },
      el("button", { type: "button", class: "fhm-zurueck", "data-aktion": "zurueck" }, icon("fa-solid fa-chevron-left"), el("span", { text: t("Zurueck") })),
      el("h2", { text: beschriftung(e) === t("Art.journal") ? doc.name : beschriftung(e) }),
      gesperrt() ? el("span") : el("button", { type: "button", class: "fhm-zurueck", "data-aktion": "journalOeffnen" }, el("span", { text: t("ImJournalOeffnen") }), icon("fa-solid fa-up-right-from-square"))),
    el("div", { class: "fhm-panelkoerper" }, seiten.length > 1 ? liste : null, inhalt));
  panel.hidden = false;
  offen.wurzel.classList.add("fhm-liest");
  await zeige(start ?? seiten[0].id);
  panel.querySelector(".fhm-zurueck")?.focus({ preventScroll: true });
}

/** Weltkarte des Spielsystems (Midgard 5 CMT ab 0.10) als eigenes Fenster über der Startseite */
function systemkarteOeffnen() {
  if (!systemkarteDa()) return ui.notifications?.warn(t("Bereich.SystemKarteFehlt"));
  try { game.midgard.weltkarte(); } catch (err) { console.error("Fantasy-Hauptmenü | Weltkarte des Systems", err); }
}

/** Eintrag einer Art im Menübaum suchen (auch in Untermenüs) */
function eintragFinden(liste, art) {
  for (const e of liste) {
    if (e.art === art) return e;
    const k = e.kinder && eintragFinden(e.kinder, art);
    if (k) return k;
  }
  return null;
}

/**
 * Öffnet einen Bereich (Gruppe, Lore, Weltkarte, Personen, Aufträge) allein, ohne Titel, Menü und Hintergrund:
 * für Knöpfe auf einer eigenen Startszene (Makro, Monk's Active Tiles). Schließen beendet die Ansicht ganz.
 * Lore, Karte und Aufträge brauchen ihren Eintrag im Menü (dort stehen Journale bzw. Bild).
 */
export async function bereichZeigen(art) {
  if (!BEREICHE.includes(art)) return ui.notifications?.warn(t("Bereich.Unbekannt", { art: String(art) }));
  const k = konfigurationLesen();
  const e = eintragFinden(sichtbareEintraege(k), art) ?? (["gruppe", "personen"].includes(art) ? { art, name: "" } : null);
  if (!e) return ui.notifications?.warn(t("Bereich.NichtEingerichtet"));
  if (e.art === "karte" && e.ziel === SYSTEMKARTE) return systemkarteOeffnen();
  if (offen && !offen.nurBereich) return bereichOeffnen(e); // Startseite ist schon offen: dort öffnen
  if (!offen) await oeffnen(null, { grund: "bereich", nurBereich: art });
  if (offen) await bereichOeffnen(e);
}

function panelSchliessen() {
  if (!offen) return;
  if (offen.nurBereich) return schliessen();
  const panel = offen.wurzel.querySelector(".fhm-panel");
  leserSchliessen(offen.wurzel);
  panel.hidden = true;
  panel.className = "fhm-panel";
  panel.replaceChildren();
  offen.bereich = null;
  offen.wurzel.classList.remove("fhm-liest", "fhm-im-bereich");
  for (const b of offen.wurzel.querySelectorAll(".fhm-eintrag.fhm-aktiv")) b.classList.remove("fhm-aktiv");
  offen.wurzel.querySelector(".fhm-heim").hidden = !offen.ebene;
  offen.wurzel.querySelectorAll(".fhm-eintrag")[Math.max(0, offen.zuletzt)]?.focus({ preventScroll: true });
}

// ------------------------------------------------------------ Ton
const lautstaerke = (name) => { try { return Number(game.settings.get("core", name)) || 0; } catch { return 0.5; } };
/** Foundrys Regler mal eigener Regler je Ton (Prozent) */
export const musikLautstaerke = (k) => lautstaerke("globalPlaylistVolume") * ((k?.lautstaerke?.musik ?? 100) / 100);
export const klangLautstaerke = (k, art) => lautstaerke("globalInterfaceVolume") * ((k?.lautstaerke?.[art] ?? 100) / 100);

export function klang(src, volume) {
  if (!src) return;
  const v = volume ?? klangLautstaerke(offen?.k, "klick");
  if (v <= 0) return;
  return foundry.audio?.AudioHelper?.play({ src, volume: v, loop: false }, false)?.catch?.(() => {});
}

/** Woher die Musik kommt: Playlist (Vorrang) oder einzelne Datei; dient auch zum Vergleich beim Neuaufbau */
export const musikQuelle = (k) => (k.musikListe && musikSpuren(k).length ? `liste:${k.musikListe}:${k.musikZufall ? "z" : "r"}` : k.musik || "");

/** Pfade der Stücke: Playlist in ihrer Reihenfolge (sort), sonst die einzelne Datei */
function musikSpuren(k) {
  if (k.musikListe) {
    let pl = null;
    try { pl = globalThis.fromUuidSync?.(k.musikListe) ?? game.playlists?.get?.(k.musikListe.replace(/^Playlist\./, "")) ?? null; } catch { pl = null; }
    const stuecke = [...(pl?.sounds?.contents ?? pl?.sounds ?? [])].filter((s) => s?.path).sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0));
    if (stuecke.length) return stuecke.map((s) => s.path);
  }
  return k.musik ? [k.musik] : [];
}

const mischen = (l) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/**
 * Startet die Musik nur auf diesem Client (Foundrys eigene Playlist-Wiedergabe liefe bei allen und über die Startseite
 * hinaus). Eine Datei läuft in Schleife, eine Playlist Stück für Stück und danach von vorn (gemischt: jede Runde neu).
 * Ergebnis ist ein Abspieler mit volume, fade und stop, wie ein einzelner Klang.
 */
async function musikStarten(k) {
  const o = offen, spuren = musikSpuren(k);
  if (!spuren.length) return;
  const abspieler = {
    klang: null, aus: false, lautstaerke: musikLautstaerke(k), reihe: [], i: 0,
    get volume() { return this.lautstaerke; },
    set volume(v) { this.lautstaerke = v; if (this.klang) this.klang.volume = v; },
    fade(ziel, opt) { this.aus = true; return this.klang?.fade ? this.klang.fade(ziel, opt) : Promise.resolve(); },
    stop() { this.aus = true; this.klang?.stop?.(); },
    async weiter() {
      if (this.aus) return;
      if (this.i >= this.reihe.length) { this.reihe = k.musikZufall ? mischen(spuren) : spuren; this.i = 0; }
      const src = this.reihe[this.i++], einzeln = spuren.length === 1;
      try {
        const s = await foundry.audio.AudioHelper.play({ src, volume: this.lautstaerke, loop: einzeln }, false);
        if (this.aus || offen !== o) { s?.stop?.(); return; } // inzwischen geschlossen oder neu aufgebaut
        this.klang = s;
        if (!einzeln) s?.addEventListener?.("end", () => { if (this.klang === s) this.weiter(); });
      } catch (err) {
        console.warn("Fantasy-Hauptmenü | Musik", src, err);
        if (!einzeln) setTimeout(() => this.weiter(), 500); // defektes Stück überspringen
      }
    },
  };
  if (o) o.musik = abspieler;
  await abspieler.weiter();
}

function musikBeenden(s) {
  if (!s) return;
  if (typeof s.fade === "function") s.fade(0, { duration: 1200 }).then(() => s.stop?.(), () => s.stop?.());
  else s.stop?.();
}
