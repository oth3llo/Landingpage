// Das Hauptmenü selbst: Vollbild-Überlagerung über Foundrys Oberfläche.
import { ARTEN, farben, istVideo, konfigurationLesen, t, tippsAus } from "./konfiguration.mjs";
import { partikelStarten } from "./partikel.mjs";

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
const icon = (klasse) => el("i", { class: klasse, "aria-hidden": "true" });
const wenigBewegung = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

let offen = null; // { wurzel, k, stopp: [], musik, ... }

export const istOffen = () => !!offen;

/** Welche Einträge dieser Nutzer sieht. */
export function sichtbareEintraege(k, nutzer = game.user) {
  return k.eintraege.filter((e) => {
    if (!e.aktiv) return false;
    if (e.sichtbar === "sl" && !nutzer.isGM) return false;
    if (e.sichtbar === "spieler" && nutzer.isGM) return false;
    if (e.art === "charakter" && !nutzer.character) return false;
    if (ARTEN[e.art].ziel && !e.ziel) return false;
    return true;
  });
}

const beschriftung = (e) => e.name || t(`Art.${e.art}`);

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

function hintergrund(k, f) {
  const quelle = k.hintergrund || game.world?.background || "";
  const huelle = el("div", { class: `fhm-hintergrund${k.kamerafahrt && !wenigBewegung() ? " fhm-kamerafahrt" : ""}` });
  if (!quelle) huelle.append(landschaft(f));
  else if (istVideo(quelle)) huelle.append(el("video", { src: quelle, autoplay: true, muted: true, loop: true, playsinline: true, "aria-hidden": "true" }));
  else huelle.append(el("img", { src: quelle, alt: "", draggable: "false" }));
  const v = huelle.querySelector("video");
  if (v) v.muted = true; // Attribut allein reicht für Autoplay nicht in jedem Browser
  return huelle;
}

function kopf(k) {
  const titel = k.titel || game.world?.title || "Foundry VTT";
  return el("header", { class: "fhm-kopf" },
    k.logo ? el("img", { class: "fhm-logo", src: k.logo, alt: titel }) : el("h1", { class: "fhm-titel", text: titel }),
    k.untertitel ? el("p", { class: "fhm-untertitel", text: k.untertitel }) : null,
    el("div", { class: "fhm-zier", "aria-hidden": "true" }, el("span"), el("i"), el("span")));
}

function gruppe() {
  const spieler = game.users.filter((u) => !u.isGM);
  if (!spieler.length) return null;
  return el("section", { class: "fhm-gruppe", "aria-label": t("Gruppe") },
    el("h2", { text: t("Gruppe") }),
    el("ul", {}, spieler.map((u) => el("li", { class: u.active ? "fhm-da" : "fhm-fort", title: u.active ? t("Online") : t("Offline") },
      el("img", { src: u.character?.img || u.avatar || "icons/svg/mystery-man.svg", alt: "" }),
      el("span", { class: "fhm-name" }, el("b", { text: u.character?.name || u.name }), u.character ? el("small", { text: u.name }) : null),
      el("i", { class: "fhm-status", style: { "--fhm-farbe": u.color?.css ?? String(u.color ?? "#888") }, "aria-hidden": "true" })))));
}

function fuss(k) {
  const tipps = tippsAus(k.tipps);
  const tippEl = tipps.length ? el("p", { class: "fhm-tipp", "aria-live": "polite", text: tipps[Math.floor(Math.random() * tipps.length)] }) : el("span");
  const sys = game.system ? `${game.system.title} ${game.system.version ?? ""}`.trim() : "";
  return el("footer", { class: "fhm-fuss" },
    el("span", { class: "fhm-info", text: [game.world?.title, sys].filter(Boolean).join(" · ") }),
    tippEl,
    el("span", { class: "fhm-tasten" },
      k.musik ? el("button", { type: "button", class: "fhm-ton", "data-aktion": "ton", title: t("Stumm"), "aria-label": t("Stumm") }, icon("fa-solid fa-volume-high")) : null,
      el("kbd", { text: "Esc" }), el("span", { text: t("Fortsetzen") })));
}

/** Öffnet das Menü. vorschau: Konfiguration aus dem Fenster statt aus der Einstellung. */
export async function oeffnen(vorschau = null) {
  if (offen) return;
  const k = vorschau ?? konfigurationLesen();
  const f = farben(k);
  const eintraege = sichtbareEintraege(k);
  const wurzel = el("div", {
    id: "fantasy-hauptmenue", class: `fhm fhm-thema-${k.thema} fhm-pos-${k.position}${wenigBewegung() ? " fhm-ruhig" : ""}`,
    role: "dialog", "aria-modal": "true", "aria-label": k.titel || game.world?.title || "",
    style: { "--fhm-akzent": f.akzent, "--fhm-text": f.text, "--fhm-schatten": f.schatten, "--fhm-tiefe": f.tiefe, "--fhm-schrift": `"${k.schrift}", "Modesto Condensed", serif`, "--fhm-vignette": String(k.vignette / 100) },
  },
  hintergrund(k, f),
  k.effekt === "nebel" ? el("div", { class: "fhm-nebel", "aria-hidden": "true" }, el("i"), el("i")) : null,
  el("canvas", { class: "fhm-partikel", "aria-hidden": "true" }),
  el("div", { class: "fhm-vignette", "aria-hidden": "true" }),
  el("div", { class: "fhm-inhalt" },
    kopf(k),
    el("nav", { class: "fhm-menue", "aria-label": t("Menue") },
      el("ul", {}, eintraege.map((e, i) => el("li", { style: { "--fhm-i": String(i) } },
        el("button", { type: "button", class: "fhm-eintrag", "data-index": String(i), "data-art": e.art },
          el("span", { class: "fhm-marke", "aria-hidden": "true" }), icon(ARTEN[e.art].icon), el("span", { class: "fhm-text", text: beschriftung(e) })))))),
    el("aside", { class: "fhm-seite" },
      k.ankuendigung ? el("section", { class: "fhm-ankuendigung" }, el("h2", { text: t("Ankuendigung") }), el("p", { text: k.ankuendigung })) : null,
      k.gruppeZeigen ? gruppe() : null),
    el("section", { class: "fhm-panel", hidden: true, "aria-live": "polite" })),
  fuss(k));

  offen = { wurzel, k, eintraege, stopp: [], musik: null, zuletzt: -1 };
  document.body.append(wurzel);
  document.body.classList.add("fhm-aktiv");

  // Bedienung
  wurzel.addEventListener("click", (ev) => {
    const knopf = ev.target.closest("[data-index], [data-aktion]");
    if (!knopf) return;
    if (knopf.dataset.aktion) return aktion(knopf.dataset.aktion, knopf);
    ausfuehren(eintraege[Number(knopf.dataset.index)]);
  });
  wurzel.addEventListener("pointerover", (ev) => { const b = ev.target.closest(".fhm-eintrag"); if (b && document.activeElement !== b) b.focus({ preventScroll: true }); });
  wurzel.addEventListener("focusin", (ev) => {
    const b = ev.target.closest(".fhm-eintrag");
    if (!b || !offen) return;
    const i = Number(b.dataset.index);
    if (i !== offen.zuletzt) { offen.zuletzt = i; klang(k.klangHover); }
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
    const neu = () => { const alt = wurzel.querySelector(".fhm-gruppe"); const g = gruppe(); if (alt && g) alt.replaceWith(g); };
    const id = Hooks.on("userConnected", neu);
    offen.stopp.push(() => Hooks.off("userConnected", id));
  }

  if (!wenigBewegung() && k.effekt !== "keine" && k.effekt !== "nebel") offen.stopp.push(partikelStarten(wurzel.querySelector(".fhm-partikel"), k.effekt, f.akzent));
  if (k.musik) musikStarten(k.musik);

  requestAnimationFrame(() => wurzel.classList.add("fhm-sichtbar"));
  // Erster Eintrag bekommt den Fokus, sobald die Einblendung läuft (Tastatur sofort nutzbar)
  setTimeout(() => wurzel.querySelector(".fhm-eintrag")?.focus({ preventScroll: true }), 50);
  Hooks.callAll("fantasyHauptmenueGeoeffnet", wurzel);
}

export async function schliessen() {
  if (!offen) return;
  const o = offen;
  offen = null;
  for (const s of o.stopp) s();
  if (o.musik) musikBeenden(o.musik);
  o.wurzel.classList.remove("fhm-sichtbar");
  o.wurzel.classList.add("fhm-schliesst");
  await new Promise((r) => setTimeout(r, wenigBewegung() ? 0 : 700));
  o.wurzel.remove();
  document.body.classList.remove("fhm-aktiv");
  Hooks.callAll("fantasyHauptmenueGeschlossen");
}

function tastatur(ev) {
  if (!offen) return;
  const w = offen.wurzel;
  // Foundry soll die Tasten nicht zusätzlich verarbeiten (Esc öffnet sonst sein eigenes Menü)
  const knoepfe = [...w.querySelectorAll(".fhm-eintrag")];
  const panel = w.querySelector(".fhm-panel");
  const imPanel = !panel.hidden;
  const i = knoepfe.indexOf(document.activeElement);
  if (ev.key === "Escape") {
    ev.preventDefault(); ev.stopImmediatePropagation();
    if (imPanel) panelSchliessen(); else schliessen();
    return;
  }
  if (["ArrowDown", "ArrowUp", "s", "w"].includes(ev.key) && !imPanel && !ev.target.closest?.("input, textarea")) {
    ev.preventDefault(); ev.stopImmediatePropagation();
    const runter = ev.key === "ArrowDown" || ev.key === "s";
    const n = i < 0 ? 0 : (i + (runter ? 1 : -1) + knoepfe.length) % knoepfe.length;
    knoepfe[n]?.focus({ preventScroll: true });
    return;
  }
  if (w.contains(ev.target) || ev.target === document.body) ev.stopImmediatePropagation();
}

function aktion(name, knopf) {
  if (name === "ton" && offen?.musik) {
    const gedaempft = knopf.classList.toggle("fhm-stumm");
    offen.musik.volume = gedaempft ? 0 : lautstaerke("globalPlaylistVolume");
    knopf.querySelector("i").className = `fa-solid ${gedaempft ? "fa-volume-xmark" : "fa-volume-high"}`;
  }
  if (name === "zurueck") panelSchliessen();
  if (name === "journalOeffnen") { const doc = offen?.journal; schliessen().then(() => doc?.sheet.render(true)); }
}

async function ausfuehren(e) {
  if (!e) return;
  klang(offen?.k.klangKlick);
  switch (e.art) {
    case "fortsetzen": return schliessen();
    case "charakter": { const a = game.user.character; await schliessen(); return a?.sheet.render(true); }
    case "journal": return journalZeigen(e);
    case "szene": { const s = await fromUuid(e.ziel); if (!s) return fehlt(e); await schliessen(); return s.view(); }
    case "makro": { const m = await fromUuid(e.ziel); if (!m) return fehlt(e); await schliessen(); return m.execute(); }
    case "url": return window.open(e.ziel, "_blank", "noopener");
    case "einstellungen": {
      await schliessen();
      const fenster = game.settings.sheet ?? new foundry.applications.settings.SettingsConfig();
      return fenster.render(true);
    }
    case "abmelden": return game.logOut();
  }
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
      el("button", { type: "button", class: "fhm-zurueck", "data-aktion": "journalOeffnen" }, el("span", { text: t("ImJournalOeffnen") }), icon("fa-solid fa-up-right-from-square"))),
    el("div", { class: "fhm-panelkoerper" }, seiten.length > 1 ? liste : null, inhalt));
  panel.hidden = false;
  offen.wurzel.classList.add("fhm-liest");
  await zeige(start ?? seiten[0].id);
  panel.querySelector(".fhm-zurueck")?.focus({ preventScroll: true });
}

function panelSchliessen() {
  if (!offen) return;
  const panel = offen.wurzel.querySelector(".fhm-panel");
  panel.hidden = true;
  panel.replaceChildren();
  offen.wurzel.classList.remove("fhm-liest");
  offen.wurzel.querySelectorAll(".fhm-eintrag")[Math.max(0, offen.zuletzt)]?.focus({ preventScroll: true });
}

// ------------------------------------------------------------ Ton
const lautstaerke = (name) => { try { return Number(game.settings.get("core", name)) || 0; } catch { return 0.5; } };

function klang(src) {
  if (!src) return;
  foundry.audio?.AudioHelper?.play({ src, volume: lautstaerke("globalInterfaceVolume"), loop: false }, false)?.catch?.(() => {});
}

async function musikStarten(src) {
  const o = offen;
  try {
    const s = await foundry.audio.AudioHelper.play({ src, volume: lautstaerke("globalPlaylistVolume"), loop: true }, false);
    if (offen === o && o) o.musik = s; else musikBeenden(s); // inzwischen geschlossen
  } catch (err) { console.warn("Fantasy-Hauptmenü | Musik", err); }
}

function musikBeenden(s) {
  if (!s) return;
  if (typeof s.fade === "function") s.fade(0, { duration: 1200 }).then(() => s.stop?.(), () => s.stop?.());
  else s.stop?.();
}
