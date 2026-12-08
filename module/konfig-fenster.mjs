// Einstellungsfenster (Spieleinstellungen › Fantasy-Hauptmenü › Hauptmenü gestalten), nur für Spielleiter.
import { ARTEN, HOCH_MENUE, BEZIEHUNGEN, STATUS, STILE, SCHRIFTPLAETZE, GRENZEN, EFFEKT_WAHL, farben, wirksam, EFFEKT_FARBEN, AUSRICHTUNGEN, EFFEKTE, GEWICHTE, HOEHEN, VORLAGEN, vorlageAnwenden, MODUL_ID, OBERFLAECHE, POSITIONEN, SICHTBAR, STANDARD, THEMEN, TITELSTILE, istVideo, konfigurationLesen, t, vervollstaendigen } from "./konfiguration.mjs";
import { el, istOffen, oeffnen, vorschauAktualisieren } from "./menue.mjs";
import { konturSvg, textSchatten, titelFilter } from "./texteffekte.mjs";
import { akteurHolen, gruppenAkteure, gruppenNotizJournalAnlegen, gruppenRechteSetzen } from "./akteure.mjs";
import { kategorien } from "./bereiche.mjs";
import { effekteWirksam, schriften as schriftFamilien, stilVon } from "./stile.mjs";
import { PortraitEditor } from "./portrait-editor.mjs";
import { layoutBearbeiten } from "./layout.mjs";
import { SchriftenFenster, importierteNamen } from "./schriftimport.mjs";

const { ApplicationV2 } = foundry.applications.api;
const icon = (klasse) => el("i", { class: klasse, "aria-hidden": "true" });

const REITER_ICON = { start: "fa-solid fa-flag", bild: "fa-solid fa-image", schrift: "fa-solid fa-font", menue: "fa-solid fa-bars", gruppe: "fa-solid fa-users", ton: "fa-solid fa-music" };

const auswahl = (name, werte, aktuell, beschriften) => el("select", { name },
  werte.map((w) => el("option", { value: w, selected: w === aktuell, text: beschriften(w) })));

function zeile(label, feld, hinweis) {
  return el("div", { class: "form-group" },
    el("label", { text: label }),
    el("div", { class: "form-fields" }, feld),
    hinweis ? el("p", { class: "hint", text: hinweis }) : null);
}

export class KonfigFenster extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "fantasy-hauptmenue-konfig",
    tag: "form",
    classes: ["fhm-konfig"],
    window: { title: "HAUPTMENUE.Konfig.Titel", icon: "fa-solid fa-dungeon", resizable: true },
    position: { width: 720, height: 760 },
  };

  entwurf = konfigurationLesen();
  reiter = "start";
  textElement = "titel"; // im Typografie-Panel gewähltes Textelement
  zu = new Set();        // eingeklappte Abschnitte (gelten für alle Elemente)
  ablage = null;         // kopierter Stil { von, stil, familie }

  async _renderHTML() {
    const k = this.entwurf;
    // Foundrys Schriften und die in Einstellungen › Schriften selbst hinzugefügten
    let eigene = {};
    try { eigene = game.settings.get("core", "fonts") ?? {}; } catch { /* ältere Fassungen */ }
    // Mitgelieferte Schriften zuerst (Pixelify Sans: gut lesbare Pixelschrift), dann Foundrys und eigene
    const MITGELIEFERT = ["Pixelify Sans", "Alegreya SC", "Alegreya"];
    const google = importierteNamen();
    const schriften = [...new Set(["", ...MITGELIEFERT, ...google, ...Object.keys(globalThis.CONFIG?.fontDefinitions ?? {}), ...Object.keys(eigene && typeof eigene === "object" ? eigene : {}), k.schrift, k.schriftOber, k.schriftUnter, k.schriftMenue, k.kartenSchrift, k.leseSchrift].filter((w) => w !== undefined))];
    const schriftName = (w) => (!w ? t("Konfig.SchriftAuto") : w === "Pixelify Sans" ? t("Konfig.SchriftPixel") : MITGELIEFERT.includes(w) ? `${w} (${t("Konfig.SchriftMitgeliefert")})` : google.includes(w) ? `${w} (Google Fonts)` : w);
    const schriftNameWie = (w) => (!w ? t("Konfig.SchriftWieTitel") : schriftName(w));
    // Stufenloser Regler: Schieber und Zahlenfeld, beide zeigen denselben Wert (Name nur am Zahlenfeld)
    const regler = (name, [min, max], step, wert, einheit, label, platzhalter) => el("div", { class: "fhm-regler" },
      el("span", { class: "fhm-regler-titel", text: label }),
      el("input", { type: "range", min: String(min), max: String(max), step: String(step), value: String(wert === "" ? platzhalter ?? min : wert), "data-paar": name, "aria-label": label, class: wert === "" ? "fhm-standard" : null }),
      el("span", { class: "fhm-zahl" },
        el("input", { type: "number", name, min: String(min), max: String(max), step: String(step), value: String(wert), placeholder: wert === "" ? t("Konfig.Standard") : null, "aria-label": label }),
        el("span", { text: einheit })));
    // Farbe: Farbfläche, HEX-Wert und Pipette nebeneinander; mitStandard: leer = Farbe des Stils
    const pipette = typeof globalThis.EyeDropper === "function";
    const farbwahl = (name, wert, vorgabe, label, mitStandard) => el("div", { class: "fhm-farbwahl" },
      el("span", { class: "fhm-regler-titel", text: label }),
      el("input", { type: "color", "data-hex": name, value: wert || vorgabe, class: wert ? null : "fhm-farbe-standard", "aria-label": label }),
      el("input", { type: "text", name, value: wert, placeholder: mitStandard ? t("Konfig.Standard") : vorgabe, maxlength: "7", spellcheck: "false", class: "fhm-hex", "aria-label": `${label} (HEX)` }),
      pipette ? el("button", { type: "button", "data-pipette": name, title: t("Konfig.Pipette"), "aria-label": t("Konfig.Pipette") }, icon("fa-solid fa-eye-dropper")) : null,
      mitStandard ? el("button", { type: "button", "data-hex-zurueck": name, disabled: !wert, title: t("Konfig.FarbeStandard"), "aria-label": t("Konfig.FarbeStandard") }, icon("fa-solid fa-rotate-left")) : null);
    // Einklappbarer Abschnitt; schalter: Ein/Aus des Effekts, eigen: eigene Werte statt Profil
    const abschnitt = (art, titel, inhalt, { p, schalter, eigen } = {}) => el("section", { class: `fhm-abschnitt${this.zu.has(art) ? " fhm-zu" : ""}`, "data-abschnitt": art, "data-eigen": eigen === undefined ? null : String(eigen) },
      el("header", {},
        el("button", { type: "button", class: "fhm-klapp", "data-klapp": art, "aria-expanded": String(!this.zu.has(art)) }, icon("fa-solid fa-chevron-down"), el("span", { text: titel })),
        eigen === undefined ? null : el("input", { type: "hidden", name: `ts.${p}.${art}.eigen`, value: eigen ? "1" : "" }),
        eigen === undefined ? null : el("span", { class: "fhm-quelle", text: eigen ? t("Konfig.EigeneWerte") : t(p === "karten" || p === "lese" ? "Konfig.WieStil" : "Konfig.WieProfil") }),
        eigen ? el("button", { type: "button", class: "fhm-profil-zurueck", "data-profil": `${p}.${art}`, title: t("Konfig.ZumProfil"), "aria-label": t("Konfig.ZumProfil") }, icon("fa-solid fa-rotate-left")) : null,
        schalter ? el("label", { class: "fhm-schalter", title: titel }, el("input", { type: "checkbox", name: schalter.name, checked: schalter.an, "aria-label": titel }), el("span")) : null),
      el("div", { class: "fhm-abschnitt-inhalt" }, ...inhalt));
    const FAMILIE = { titel: "schrift", ober: "schriftOber", unter: "schriftUnter", menue: "schriftMenue", karten: "kartenSchrift", lese: "leseSchrift" };
    const elementTafel = (p) => {
      const st = k.schriftStil[p], tx = fxw.text[p];
      const wie = ["ober", "unter", "menue"].includes(p);
      return el("div", { class: "fhm-element", "data-element": p, hidden: this.textElement !== p },
        abschnitt("typo", t("Konfig.Typografie"), [
          el("div", { class: "fhm-familie" },
            el("span", { class: "fhm-regler-titel", text: t("Konfig.Schriftfamilie") }),
            auswahl(FAMILIE[p], schriften, k[FAMILIE[p]], wie ? schriftNameWie : schriftName), googleKnopf()),
          regler(`gew.${p}`, GRENZEN.gewicht, 100, st.gewicht, "", t("Konfig.Gewicht"), p === "titel" ? 700 : 400),
          regler(`gr.${p}`, GRENZEN.groesse, 1, st.groesse, "%", t("Konfig.Groesse")),
          farbwahl(`farbe.${p}`, st.farbe, "#e8dcc0", t("Konfig.Textfarbe"), true),
          p === "lese" ? el("p", { class: "hint", text: t("Konfig.LeseSchriftHinweis") }) : null]),
        abschnitt("kontur", t("Konfig.Kontur"), [
          regler(`ts.${p}.kontur.breite`, GRENZEN.breite, 0.5, tx.kontur.breite, "px", t("Konfig.Staerke")),
          farbwahl(`ts.${p}.kontur.farbe`, tx.kontur.farbe, "#120a05", t("Konfig.Konturfarbe"))],
        { p, eigen: !!st.kontur, schalter: { name: `ts.${p}.kontur.an`, an: tx.kontur.an } }),
        abschnitt("schatten", t("Konfig.Schatten"), [
          regler(`ts.${p}.schatten.deckkraft`, GRENZEN.deckkraft, 1, tx.schatten.deckkraft, "%", t("Konfig.Deckkraft")),
          regler(`ts.${p}.schatten.weich`, GRENZEN.weich, 0.5, tx.schatten.weich, "px", t("Konfig.Weich")),
          regler(`ts.${p}.schatten.x`, GRENZEN.versatz, 0.5, tx.schatten.x, "px", t("Konfig.VersatzX")),
          regler(`ts.${p}.schatten.y`, GRENZEN.versatz, 0.5, tx.schatten.y, "px", t("Konfig.VersatzY")),
          farbwahl(`ts.${p}.schatten.farbe`, tx.schatten.farbe, "#000000", t("Konfig.Schattenfarbe"))],
        { p, eigen: !!st.schatten, schalter: { name: `ts.${p}.schatten.an`, an: tx.schatten.an } }),
        p === "karten" || p === "lese" ? el("p", { class: "hint", text: t("Konfig.EffektStilHinweis") }) : null);
    };
    // Knopfreihe (Optionsfelder) und Farbfeld mit „Standard“ für die Effekte
    const knopfwahl = (name, werte, aktuell, beschriften) => el("div", { class: "fhm-knopfwahl", role: "radiogroup" }, werte.map((w) => el("label", {},
      el("input", { type: "radio", name, value: w, checked: aktuell === w }), el("span", { text: beschriften(w) }))));
    const farbfeld = (name, wert, vorgabe) => el("span", { class: "fhm-schriftfarbe" },
      el("input", { type: "hidden", name, value: wert }),
      el("input", { type: "color", "data-farbfeld": name, value: wert || vorgabe, class: wert ? null : "fhm-farbe-standard", title: t("Konfig.Schriftfarbe"), "aria-label": t("Konfig.Schriftfarbe") }),
      el("button", { type: "button", "data-farbfeld-zurueck": name, disabled: !wert, title: t("Konfig.FarbeStandard"), "aria-label": t("Konfig.FarbeStandard") }, icon("fa-solid fa-rotate-left")));
    const ef = k.effekte, fxw = effekteWirksam(k);
    const effZeile = (n, farbe, vorgabe, hinweis) => zeile(t(`Effekte.${n}`), el("div", { class: "fhm-effektfelder" },
      knopfwahl(`fx.${n}`, EFFEKT_WAHL[n], ef[n], (w) => (w === "auto" ? t("Effekte.Auto") : t(`Effekte.Wert.${n}.${w}`))),
      farbe ? farbfeld(`fx.${farbe}`, ef[farbe], vorgabe) : null), hinweis);
    // mehr als zwei Schriftfamilien in Titel, Zeile darüber, Untertitel und Menü?
    const familien = new Set([k.schrift, k.schriftOber || k.schrift, k.schriftUnter || k.schrift, k.schriftMenue || k.schrift].map((s) => s || "stil"));
    // Ton: Datei, Lautstärke in Prozent (mal Foundrys Regler), Probehören
    const tonZeile = (feld, art) => el("div", { class: "fhm-tonzeile" },
      pfad(feld, "audio"),
      el("input", { type: "range", name: `ton.${art}`, min: "0", max: "100", step: "5", value: String(k.lautstaerke[art]), "aria-label": `${t("Konfig.Lautstaerke")}: ${t(`Konfig.${feld === "musik" ? "Musik" : feld === "klangHover" ? "KlangHover" : "KlangKlick"}`)}` }),
      el("output", { "data-ton-anzeige": art, text: `${k.lautstaerke[art]} %` }),
      el("button", { type: "button", "data-ton-probe": art, "data-feld": feld, title: t("Konfig.Probe"), "aria-label": t("Konfig.Probe") }, icon("fa-solid fa-play")));
    const googleKnopf = () => el("button", { type: "button", "data-knopf": "schriften", class: "fhm-google-knopf", title: t("Schriften.MenueKnopf") }, icon("fa-brands fa-google"), el("span", { text: t("Schriften.Kurz") }));
    const pfad = (name, typ) => el("span", { class: "fhm-pfad" },
      el("input", { type: "text", name, value: k[name], placeholder: t(`Konfig.Platzhalter.${name}`) }),
      el("button", { type: "button", "data-datei": name, "data-typ": typ, title: t("Konfig.Durchsuchen"), "aria-label": t("Konfig.Durchsuchen") }, icon("fa-solid fa-file-import")));

    const akteur = (uuid) => { try { return globalThis.fromUuidSync?.(uuid) ?? null; } catch { return null; } };
    const automatisch = k.gruppe.length ? [] : gruppenAkteure(k);
    return el("div", { class: "fhm-konfig-inhalt" },
      el("nav", { class: "fhm-reiter", role: "tablist" }, ["start", "bild", "schrift", "menue", "gruppe", "ton"].map((r) => el("button", {
        type: "button", role: "tab", "data-reiter-knopf": r, "aria-selected": String(this.reiter === r) }, icon(REITER_ICON[r]), el("span", { text: t(`Konfig.Reiter.${r}`) })))),
      el("div", { class: "fhm-reiterseiten" },
      el("section", { class: "fhm-reiterseite", "data-reiter": "start", hidden: this.reiter !== "start" },
      el("div", { class: "fhm-vorlage" },
        el("label", { text: t("Konfig.Vorlage") }),
        auswahl("vorlage", VORLAGEN, "kino", (w) => t(`Vorlage.${w}`)),
        el("button", { type: "button", "data-knopf": "vorlage" }, icon("fa-solid fa-wand-magic-sparkles"), el("span", { text: t("Konfig.VorlageAnwenden") })),
        el("p", { class: "hint", text: t("Konfig.VorlageHinweis") })),
      el("fieldset", { class: "fhm-startszene" }, el("legend", { text: t("Konfig.StartSzeneTitel") }),
        el("p", { class: "hint", text: t("Konfig.StartSzeneHinweis") }),
        zeile(t("Konfig.StartSzene"), auswahl("startSzene", ["", ...new Set([...(game.scenes?.contents ?? []).map((x) => x.uuid), k.startSzene].filter(Boolean))], k.startSzene,
          (u) => (!u ? t("Konfig.StartSzeneKeine") : (game.scenes?.contents ?? []).find((x) => x.uuid === u)?.name ?? `${u} (${t("Konfig.Fehlt")})`))),
        zeile(t("Konfig.StartSzeneOberflaeche"), auswahl("startSzeneOberflaeche", ["spieler", "alle", "aus"], k.startSzeneOberflaeche, (w) => t(`SzeneOberflaeche.${w}`))),
        zeile(t("Konfig.FortsetzenAnSzene"), el("input", { type: "checkbox", name: "fortsetzenAnSzene", checked: k.fortsetzenAnSzene }), t("Konfig.FortsetzenAnSzeneHinweis")),
        zeile(t("Konfig.SzeneHintergrund"), el("input", { type: "checkbox", name: "szeneHintergrund", checked: k.szeneHintergrund }), t("Konfig.SzeneHintergrundHinweis")),
        zeile("", el("button", { type: "button", "data-knopf": "szeneAnlegen" }, icon("fa-solid fa-map"), el("span", { text: t("Konfig.SzeneAnlegen") })), t("Konfig.SzeneAnlegenHinweis"))),
      el("fieldset", {}, el("legend", { text: t("Konfig.StilFarben") }),
        zeile(t("Konfig.Stil"), auswahl("stil", STILE, k.stil, (w) => (w === "auto" ? t("StilName.auto", { stil: t(`StilName.${stilVon({ stil: "auto" })}`), system: game.system?.title ?? "–" }) : t(`StilName.${w}`))), t("Konfig.StilHinweis")),
        zeile(t("Konfig.Thema"), auswahl("thema", Object.keys(THEMEN), k.thema, (w) => t(`Thema.${w}`))),
        zeile(t("Konfig.Akzent"), el("span", { class: "fhm-farbe" },
          el("input", { type: "text", name: "akzent", value: k.akzent, placeholder: THEMEN[k.thema].akzent, pattern: "#[0-9a-fA-F]{6}" }),
          el("input", { type: "color", "data-farbe": "akzent", value: k.akzent || THEMEN[k.thema].akzent })), t("Konfig.AkzentHinweis"))),
      el("fieldset", {}, el("legend", { text: t("Konfig.Anzeige") }),
        zeile(t("Konfig.Anzeigen"), auswahl("anzeigen", [...SICHTBAR, "aus"], k.anzeigen, (w) => t(`Anzeigen.${w}`))),
        zeile(t("Konfig.PauseZeigen"), auswahl("pauseZeigen", ["spieler", "alle", "aus"], k.pauseZeigen, (w) => t(`Pause.${w}`)), t("Konfig.PauseZeigenHinweis")),
        zeile(t("Konfig.PauseSchliessen"), el("input", { type: "checkbox", name: "pauseSchliessen", checked: k.pauseSchliessen })),
        zeile(t("Konfig.EinmalProSitzung"), el("input", { type: "checkbox", name: "einmalProSitzung", checked: k.einmalProSitzung }), t("Konfig.EinmalHinweis")),
        zeile(t("Konfig.Ausgenommen"), el("span", { class: "fhm-nutzerliste" }, game.users.filter((u) => !u.isGM).map((u) => el("label", {},
          el("input", { type: "checkbox", name: "ausgenommen", value: u.id, checked: k.ausgenommen.includes(u.id) }), el("span", { text: u.name })))), t("Konfig.AusgenommenHinweis")))),
      el("section", { class: "fhm-reiterseite", "data-reiter": "bild", hidden: this.reiter !== "bild" },
      el("fieldset", {}, el("legend", { text: t("Konfig.HintergrundEffekte") }),
        zeile(t("Konfig.Hintergrund"), pfad("hintergrund", "imagevideo"), t("Konfig.HintergrundHinweis")),
        zeile(t("Konfig.HintergrundHoch"), pfad("hintergrundHoch", "imagevideo"), t("Konfig.HintergrundHochHinweis")),
        zeile(t("Konfig.Effekt"), auswahl("effekt", EFFEKTE, k.effekt, (w) => t(`Effekt.${w}`))),
        zeile(t("Konfig.Kamerafahrt"), el("input", { type: "checkbox", name: "kamerafahrt", checked: k.kamerafahrt }), t("Konfig.KamerafahrtHinweis")),
        zeile(t("Konfig.Vignette"), el("input", { type: "range", name: "vignette", min: "0", max: "100", step: "5", value: String(k.vignette) }))),
      el("fieldset", {}, el("legend", { text: t("Konfig.Anordnung") }),
        zeile(t("Konfig.Position"), auswahl("position", POSITIONEN, k.position, (w) => t(`Position.${w}`))),
        k.position === "leiste" ? zeile(t("Konfig.TitelAusrichtung"), el("span", { class: "fhm-farbe" },
          auswahl("titelAusrichtung", AUSRICHTUNGEN, k.titelAusrichtung, (w) => t(`Ausrichtung.${w}`)),
          auswahl("titelHoehe", HOEHEN, k.titelHoehe, (w) => t(`Hoehe.${w}`))), t("Konfig.TitelAusrichtungHinweis")) : null,
        zeile(t("Konfig.HochMenue"), auswahl("hochMenue", HOCH_MENUE, k.hochMenue, (w) => t(`HochMenue.${w}`)), t("Konfig.HochMenueHinweis")),
        zeile(t("Konfig.Oberflaeche"), auswahl("oberflaeche", OBERFLAECHE, k.oberflaeche, (w) => t(`Oberflaeche.${w}`)), t("Konfig.OberflaecheHinweis"))),
      el("fieldset", { class: "fhm-akte" }, el("legend", { text: t("Konfig.Akte") }),
        el("p", { class: "hint", text: t("Konfig.AkteHinweis") }),
        el("label", { class: "fhm-kein-akt" }, el("input", { type: "radio", name: "aktuellerAkt", value: "-1", checked: k.aktuellerAkt === -1 }), el("span", { text: t("Konfig.KeinAkt") })),
        el("ol", {}, k.akte.map((a, i) => el("li", { "data-akt": String(i) },
          el("input", { type: "radio", name: "aktuellerAkt", value: String(i), checked: k.aktuellerAkt === i, title: t("Konfig.AktAktuell"), "aria-label": t("Konfig.AktAktuell") }),
          el("span", { class: "fhm-aktnr", text: t("Konfig.AktNr", { n: i + 1 }) }),
          el("input", { type: "text", name: `a.${i}.name`, value: a.name, placeholder: t("Konfig.Platzhalter.aktname"), "aria-label": t("Konfig.Name") }),
          el("span", { class: "fhm-pfad" },
            el("input", { type: "text", name: `a.${i}.bild`, value: a.bild, placeholder: t("Konfig.Platzhalter.aktbild"), "aria-label": t("Konfig.Hintergrund") }),
            el("button", { type: "button", "data-datei": `a.${i}.bild`, "data-typ": "imagevideo", title: t("Konfig.Durchsuchen"), "aria-label": t("Konfig.Durchsuchen") }, icon("fa-solid fa-file-import"))),
          el("span", { class: "fhm-pfad" },
            el("input", { type: "text", name: `a.${i}.bildHoch`, value: a.bildHoch, placeholder: t("Konfig.Platzhalter.aktbildHoch"), "aria-label": t("Konfig.HintergrundHoch"), title: t("Konfig.HintergrundHoch") }),
            el("button", { type: "button", "data-datei": `a.${i}.bildHoch`, "data-typ": "imagevideo", title: t("Konfig.Durchsuchen"), "aria-label": t("Konfig.Durchsuchen") }, icon("fa-solid fa-file-import"))),
          el("input", { type: "text", name: `a.${i}.akzent`, value: a.akzent, placeholder: t("Konfig.Akzent"), pattern: "#[0-9a-fA-F]{6}", class: "fhm-aktfarbe", "aria-label": t("Konfig.Akzent") }),
          el("span", { class: "fhm-zeilenknoepfe" },
            el("button", { type: "button", "data-akt-zug": "hoch", "data-i": String(i), disabled: i === 0, title: t("Konfig.Hoch"), "aria-label": t("Konfig.Hoch") }, icon("fa-solid fa-arrow-up")),
            el("button", { type: "button", "data-akt-zug": "runter", "data-i": String(i), disabled: i === k.akte.length - 1, title: t("Konfig.Runter"), "aria-label": t("Konfig.Runter") }, icon("fa-solid fa-arrow-down")),
            el("button", { type: "button", "data-akt-zug": "weg", "data-i": String(i), title: t("Konfig.Entfernen"), "aria-label": t("Konfig.Entfernen") }, icon("fa-solid fa-trash")))))),
        el("button", { type: "button", "data-akt-zug": "neu" }, icon("fa-solid fa-plus"), el("span", { text: t("Konfig.AktNeu") })))),
      el("section", { class: "fhm-reiterseite", "data-reiter": "menue", hidden: this.reiter !== "menue" },
      el("fieldset", { class: "fhm-eintraege" }, el("legend", { text: t("Konfig.Eintraege") }),
        el("p", { class: "hint", text: t("Konfig.EintraegeHinweis") }),
        el("ol", {}, k.eintraege.map((e, i) => el("li", { "data-zeile": String(i), class: e.ebene ? "fhm-eingerueckt" : null },
          el("input", { type: "checkbox", name: `e.${i}.aktiv`, checked: e.aktiv, title: t("Konfig.Aktiv"), "aria-label": t("Konfig.Aktiv") }),
          auswahl(`e.${i}.art`, Object.keys(ARTEN), e.art, (w) => t(`Art.${w}`)),
          el("input", { type: "text", name: `e.${i}.name`, value: e.name, placeholder: t(`Art.${e.art}`), "aria-label": t("Konfig.Name") }),
          ARTEN[e.art].ziel === "karte"
            ? el("span", { class: "fhm-pfad fhm-ziel-pfad" },
              el("input", { type: "text", name: `e.${i}.ziel`, value: e.ziel, class: "fhm-ziel", placeholder: t("Konfig.Platzhalter.karte"), "aria-label": t("Konfig.Ziel") }),
              el("button", { type: "button", "data-datei": `e.${i}.ziel`, "data-typ": "image", title: t("Konfig.Durchsuchen"), "aria-label": t("Konfig.Durchsuchen") }, icon("fa-solid fa-file-import")),
              typeof game.midgard?.weltkarte === "function" ? el("button", { type: "button", "data-systemkarte": `e.${i}.ziel`, title: t("Konfig.SystemKarte"), "aria-label": t("Konfig.SystemKarte") }, icon("fa-solid fa-earth-europe")) : null)
          : ARTEN[e.art].ziel === "datei"
            ? el("span", { class: "fhm-pfad fhm-ziel-pfad" },
              el("input", { type: "text", name: `e.${i}.ziel`, value: e.ziel, placeholder: t("Konfig.Platzhalter.datei"), "aria-label": t("Konfig.Ziel") }),
              el("button", { type: "button", "data-datei": `e.${i}.ziel`, "data-typ": "image", title: t("Konfig.Durchsuchen"), "aria-label": t("Konfig.Durchsuchen") }, icon("fa-solid fa-file-import")))
            : ARTEN[e.art].ziel
              ? el("input", { type: "text", name: `e.${i}.ziel`, value: e.ziel, class: `fhm-ziel${ARTEN[e.art].ziel === "uuids" ? " fhm-ziel-mehrere" : ""}`, placeholder: t(`Konfig.Platzhalter.${ARTEN[e.art].ziel}`), "aria-label": t("Konfig.Ziel") })
              : el("span", { class: "fhm-ziel fhm-leer" }),
          auswahl(`e.${i}.sichtbar`, SICHTBAR, e.sichtbar, (w) => t(`Sichtbar.${w}`)),
          el("span", { class: "fhm-zeilenknoepfe" },
            el("button", { type: "button", "data-zug": "ebene", "data-i": String(i), disabled: !this.#einrueckbar(i), title: t(e.ebene ? "Konfig.Ausruecken" : "Konfig.Einruecken"), "aria-label": t(e.ebene ? "Konfig.Ausruecken" : "Konfig.Einruecken") }, icon(e.ebene ? "fa-solid fa-outdent" : "fa-solid fa-indent")),
            el("button", { type: "button", "data-zug": "hoch", "data-i": String(i), disabled: i === 0, title: t("Konfig.Hoch"), "aria-label": t("Konfig.Hoch") }, icon("fa-solid fa-arrow-up")),
            el("button", { type: "button", "data-zug": "runter", "data-i": String(i), disabled: i === k.eintraege.length - 1, title: t("Konfig.Runter"), "aria-label": t("Konfig.Runter") }, icon("fa-solid fa-arrow-down")),
            el("button", { type: "button", "data-zug": "weg", "data-i": String(i), title: t("Konfig.Entfernen"), "aria-label": t("Konfig.Entfernen") }, icon("fa-solid fa-trash")))))),
        el("button", { type: "button", "data-zug": "neu" }, icon("fa-solid fa-plus"), el("span", { text: t("Konfig.Neu") }))),
      el("fieldset", {}, el("legend", { text: t("Konfig.Inhalte") }),
        zeile(t("Konfig.Ankuendigung"), el("textarea", { name: "ankuendigung", rows: "2", placeholder: t("Konfig.Platzhalter.ankuendigung") }, k.ankuendigung)),
        zeile(t("Konfig.Tipps"), el("textarea", { name: "tipps", rows: "4", placeholder: t("Konfig.Platzhalter.tipps") }, k.tipps), t("Konfig.TippsHinweis")),
        zeile(t("Konfig.JournalAnzeige"), auswahl("journalAnzeige", ["fenster", "menue"], k.journalAnzeige, (w) => t(`JournalAnzeige.${w}`)), t("Konfig.JournalAnzeigeHinweis")))),
      el("section", { class: "fhm-reiterseite", "data-reiter": "gruppe", hidden: this.reiter !== "gruppe" },
      el("fieldset", { class: "fhm-gruppenfeld" }, el("legend", { text: t("Konfig.GruppeTitel") }),
        el("p", { class: "hint", text: t("Konfig.GruppeHinweis") }),
        zeile(t("Konfig.GruppeZeigen"), el("input", { type: "checkbox", name: "gruppeZeigen", checked: k.gruppeZeigen })),
        k.gruppe.length
          ? el("ol", { class: "fhm-gruppenliste" }, k.gruppe.map((uuid, i) => {
            const a = akteur(uuid);
            const p = k.portraits[uuid];
            const spielerWahl = ["", "-", ...game.users.filter((u) => !u.isGM).map((u) => u.id)];
            return el("li", { "data-mitglied": String(i), class: "fhm-mitglied-zeile" },
              el("button", { type: "button", class: "fhm-portrait-vorschau", "data-portrait-oeffnen": uuid, disabled: !a, title: t("Portrait.Bearbeiten"), "aria-label": `${t("Portrait.Bearbeiten")}: ${a?.name ?? uuid}` },
                el("img", { src: p?.bild || a?.img || "icons/svg/mystery-man.svg", alt: "", style: p ? { "object-position": `${p.x}% ${p.y}%`, "transform-origin": `${p.x}% ${p.y}%`, transform: `scale(${p.zoom})` } : null }),
                el("i", { class: "fa-solid fa-crop-simple", "aria-hidden": "true" })),
              el("span", { class: "fhm-mitglied-name", text: a?.name ?? `${uuid} (${t("Konfig.GruppeFehlt")})` }),
              auswahl(`gs.${i}`, spielerWahl, k.gruppeSpieler[uuid] ?? "", (w) => (w === "" ? t("Konfig.SpielerAuto") : w === "-" ? t("Konfig.SpielerKeiner") : game.users.find((u) => u.id === w)?.name ?? w)),
              el("span", { class: "fhm-zeilenknoepfe" },
                el("button", { type: "button", "data-gruppe-zug": "hoch", "data-i": String(i), disabled: i === 0, title: t("Konfig.Hoch"), "aria-label": t("Konfig.Hoch") }, icon("fa-solid fa-arrow-up")),
                el("button", { type: "button", "data-gruppe-zug": "runter", "data-i": String(i), disabled: i === k.gruppe.length - 1, title: t("Konfig.Runter"), "aria-label": t("Konfig.Runter") }, icon("fa-solid fa-arrow-down")),
                el("button", { type: "button", "data-gruppe-zug": "weg", "data-i": String(i), title: t("Konfig.Entfernen"), "aria-label": t("Konfig.Entfernen") }, icon("fa-solid fa-trash"))));
          }))
          : el("p", { class: "hint", text: t("Konfig.GruppeLeer", { namen: automatisch.map((a) => a.name).join(", ") || "–" }) }),
        el("div", { class: "fhm-ablage", "data-ablage": "gruppe", text: t("Konfig.GruppeAblegen") }),
        el("div", { class: "fhm-knopfreihe" },
          el("button", { type: "button", "data-gruppe-zug": "uebernehmen" }, icon("fa-solid fa-user-plus"), el("span", { text: t("Konfig.GruppeUebernehmen") })),
          el("button", { type: "button", "data-knopf": "rechte" }, icon("fa-solid fa-user-lock"), el("span", { text: t("Konfig.GruppeRechte") }))),
        el("p", { class: "hint", text: t("Konfig.GruppeRechteHinweis") })),
      el("fieldset", { class: "fhm-personenfeld" }, el("legend", { text: t("Konfig.Personen") }),
        el("p", { class: "hint", text: t("Konfig.PersonenHinweis") }),
        zeile(t("Konfig.PersonenKategorien"), el("textarea", { name: "personenKategorien", rows: "3", placeholder: t("Bereich.KategorienStandard").split("|").join("\n") }, k.personenKategorien)),
        k.personen.length ? el("ol", { class: "fhm-gruppenliste fhm-personenliste" }, k.personen.map((p, i) => {
          const a = akteurHolen(p.uuid);
          const kats = kategorien(k);
          return el("li", { "data-person": String(i) },
            el("img", { src: a?.img || "icons/svg/mystery-man.svg", alt: "" }),
            el("span", { text: a?.name ?? `${p.uuid} (${t("Konfig.GruppeFehlt")})` }),
            auswahl(`p.${i}.kategorie`, kats.map((_, n) => String(n)), String(Math.min(p.kategorie, kats.length - 1)), (n) => kats[Number(n)]),
            auswahl(`p.${i}.status`, STATUS, p.status, (w) => t(`Bereich.Status.${w}`)),
            auswahl(`p.${i}.beziehung`, BEZIEHUNGEN, p.beziehung, (w) => t(`Bereich.Beziehung.${w}`)),
            el("label", { class: "fhm-sichtbar-schalter", title: t("Konfig.PersonSichtbar") }, el("input", { type: "checkbox", name: `p.${i}.sichtbar`, checked: p.sichtbar }), icon("fa-solid fa-eye")),
            el("button", { type: "button", "data-person-zug": "weg", "data-i": String(i), title: t("Konfig.Entfernen"), "aria-label": t("Konfig.Entfernen") }, icon("fa-solid fa-trash")));
        })) : null,
        el("div", { class: "fhm-ablage", "data-ablage": "personen", text: t("Konfig.PersonenAblegen") }),
        zeile(t("Konfig.NotizJournal"), el("span", { class: "fhm-pfad" },
          el("input", { type: "text", name: "notizJournal", value: k.notizJournal, class: "fhm-ziel", placeholder: t("Konfig.Platzhalter.uuid") }),
          el("button", { type: "button", "data-knopf": "notizjournal", title: t("Konfig.NotizJournalAnlegen") }, icon("fa-solid fa-book-medical"), el("span", { text: t("Konfig.NotizJournalAnlegen") }))), t("Konfig.NotizJournalHinweis")))),
      el("section", { class: "fhm-reiterseite", "data-reiter": "schrift", hidden: this.reiter !== "schrift" },
      el("fieldset", {}, el("legend", { text: t("Konfig.Texte") }),
        zeile(t("Konfig.Logo"), pfad("logo", "image"), t("Konfig.LogoHinweis")),
        regler("logoGroesse", GRENZEN.groesse, 1, k.logoGroesse, "%", t("Konfig.LogoGroesse")),
        el("p", { class: "hint fhm-umbruch-hinweis", text: t("Konfig.UmbruchHinweis") }),
        zeile(t("Konfig.Obertitel"), el("textarea", { name: "obertitel", rows: "1", text: k.obertitel, placeholder: t("Konfig.Platzhalter.obertitel"), class: "fhm-mehrzeilig" })),
        zeile(t("Konfig.TitelText"), el("textarea", { name: "titel", rows: "1", text: k.titel, placeholder: game.world?.title ?? "", class: "fhm-mehrzeilig" })),
        zeile(t("Konfig.TitelAusAkt"), el("input", { type: "checkbox", name: "titelAusAkt", checked: k.titelAusAkt }), t("Konfig.TitelAusAktHinweis")),
        zeile(t("Konfig.Untertitel"), el("textarea", { name: "untertitel", rows: "1", text: k.untertitel, class: "fhm-mehrzeilig" })),
        zeile(t("Konfig.TitelStil"), auswahl("titelStil", TITELSTILE, k.titelStil, (w) => t(`TitelStil.${w}`))),
        zeile(t("Konfig.Lage"), el("div", { class: "fhm-knopfreihe fhm-lageknoepfe" },
          el("button", { type: "button", "data-knopf": "layout" }, icon("fa-solid fa-up-down-left-right"), el("span", { text: t("Konfig.LageVerschieben") })),
          el("button", { type: "button", "data-knopf": "layoutAuto", disabled: !Object.values(k.textLage).some(Boolean) }, icon("fa-solid fa-wand-magic"), el("span", { text: t("Konfig.LageAuto") }))),
          Object.values(k.textLage).some(Boolean) ? t("Konfig.LageFrei", { n: Object.values(k.textLage).filter(Boolean).length }) : t("Konfig.LageHinweis"))),
        el("fieldset", {}, el("legend", { text: t("Effekte.Profil") }),
          el("p", { class: "hint", text: t("Effekte.ProfilHinweis", { profil: t(`Effekte.Wert.profil.${fxw.profil}`) }) }),
          effZeile("profil")),
        el("fieldset", { class: "fhm-textpanel" }, el("legend", { text: t("Konfig.Textelemente") }),
          familien.size > 2 ? el("p", { class: "fhm-schriftwarnung", role: "status", text: t("Konfig.SchriftWarnung", { n: familien.size }) }) : null,
          el("div", { class: "fhm-elementwahl", role: "tablist", "aria-label": t("Konfig.Element") }, SCHRIFTPLAETZE.map((p) => el("button", {
            type: "button", role: "tab", "data-element-knopf": p, "aria-selected": String(this.textElement === p), text: t(`Konfig.Platz.${p}`) }))),
          el("div", { class: "fhm-livevorschau", "aria-hidden": "true" }, el("span", { class: "fhm-probe" })),
          el("div", { class: "fhm-stilknoepfe" },
            el("span", { class: "fhm-live-hinweis" }, icon("fa-solid fa-rotate"), el("span", { text: t("Konfig.LiveHinweis") })),
            el("button", { type: "button", "data-knopf": "stilKopieren" }, icon("fa-regular fa-copy"), el("span", { text: t("Konfig.StilKopieren") })),
            el("button", { type: "button", "data-knopf": "stilEinfuegen", disabled: !this.ablage, title: this.ablage ? t("Konfig.StilVon", { name: t(`Konfig.Platz.${this.ablage.von}`) }) : null }, icon("fa-solid fa-paste"), el("span", { text: t("Konfig.StilEinfuegen") }))),
          ...SCHRIFTPLAETZE.map(elementTafel)),
        el("fieldset", {}, el("legend", { text: t("Effekte.Linien") }),
          effZeile("titelLinie"),
          effZeile("linie", "linienFarbe", "#d9b56c", t("Effekte.LinieHinweis"))),
        el("fieldset", {}, el("legend", { text: t("Effekte.Menue") }),
          effZeile("zeiger"),
          effZeile("band", "bandFarbe", "#120c06"),
          zeile(t("Effekte.bandDeckkraft"), el("div", { class: "fhm-effektfelder" }, el("input", { type: "range", name: "fx.bandDeckkraft", min: "0", max: "100", step: "5", value: String(ef.bandDeckkraft) })))),
        el("fieldset", {}, el("legend", { text: t("Effekte.BewegungTitel") }),
          effZeile("bewegung"),
          effZeile("partikel"))),
      el("section", { class: "fhm-reiterseite", "data-reiter": "ton", hidden: this.reiter !== "ton" },
      el("fieldset", {}, el("legend", { text: t("Konfig.Ton") }),
        el("p", { class: "hint", text: t("Konfig.LautstaerkeHinweis") }),
        zeile(t("Konfig.MusikListe"), el("div", { class: "fhm-musikliste" },
          auswahl("musikListe", ["", ...new Set([...(game.playlists?.contents ?? []).map((p) => p.uuid), k.musikListe].filter((u) => u !== undefined))], k.musikListe,
            (u) => (!u ? t("Konfig.KeineListe") : (game.playlists?.contents ?? []).find((p) => p.uuid === u)?.name ?? `${u} (${t("Konfig.Fehlt")})`)),
          el("label", { class: "fhm-zufall" }, el("input", { type: "checkbox", name: "musikZufall", checked: k.musikZufall }), el("span", { text: t("Konfig.Zufall") }))),
          t("Konfig.MusikListeHinweis")),
        zeile(t("Konfig.Musik"), tonZeile("musik", "musik"), t("Konfig.MusikHinweis")),
        zeile(t("Konfig.KlangHover"), tonZeile("klangHover", "hover")),
        zeile(t("Konfig.KlangKlick"), tonZeile("klangKlick", "klick"))))),
      el("footer", { class: "form-footer fhm-konfig-fuss" },
        el("button", { type: "button", "data-knopf": "zuruecksetzen" }, icon("fa-solid fa-rotate-left"), el("span", { text: t("Konfig.Zuruecksetzen") })),
        el("button", { type: "button", "data-knopf": "vorschau" }, icon("fa-solid fa-eye"), el("span", { text: t("Konfig.Vorschau") })),
        el("button", { type: "button", "data-knopf": "alle" }, icon("fa-solid fa-tower-broadcast"), el("span", { text: t("Konfig.AnAlle") })),
        el("button", { type: "button", "data-knopf": "speichern", class: "fhm-speichern" }, icon("fa-solid fa-floppy-disk"), el("span", { text: t("Konfig.Speichern") }))));
  }

  // Rollposition beim Neuzeichnen behalten (etwa nach Schriftwahl mitten auf der Seite)
  _replaceHTML(inhalt, ziel) {
    const oben = ziel.querySelector(".fhm-reiterseiten")?.scrollTop ?? 0;
    ziel.replaceChildren(inhalt);
    const r = ziel.querySelector(".fhm-reiterseiten");
    if (r) r.scrollTop = oben;
  }

  _onRender(...args) {
    super._onRender?.(...args);
    this.#probeZeichnen();
  }

  /** Probetext des gewählten Elements mit Schrift, Farbe, Kontur und Schatten aus dem Entwurf */
  #probeZeichnen(k = this.lesen()) {
    const kasten = this.element?.querySelector(".fhm-livevorschau");
    if (!kasten) return;
    const p = this.textElement, st = k.schriftStil[p], fx = effekteWirksam(k), tx = fx.text[p], f = farben(k), w = wirksam(k);
    const sch = schriftFamilien(k);
    const familie = { titel: sch.titel, ober: sch.ober, unter: sch.unter, menue: sch.menue, karten: sch.karteName, lese: sch.lese }[p];
    const basis = { titel: 46, ober: 17, unter: 20, menue: 20, karten: 20, lese: 16 }[p];
    const text = { titel: w.titel || game.world?.title || t("Konfig.Platz.titel"), ober: w.obertitel || t("Konfig.Platz.ober"), unter: w.untertitel || t("Konfig.Platz.unter"),
      menue: t("Konfig.ProbeMenue"), karten: t("Konfig.ProbeKarte"), lese: t("Konfig.ProbeLese") }[p];
    const probe = kasten.querySelector(".fhm-probe");
    probe.textContent = text;
    Object.assign(probe.style, {
      fontFamily: familie, fontWeight: st.gewicht || (p === "titel" ? "700" : "400"), color: st.farbe || (p === "titel" ? f.akzent : f.text),
      fontSize: `${Math.min(96, basis * st.groesse / 100)}px`, textTransform: p === "ober" || p === "menue" ? "uppercase" : "none",
      letterSpacing: p === "ober" || p === "menue" ? "0.12em" : "normal",
      filter: p === "titel" ? titelFilter(tx, "fhm-kontur-probe") : "none",
      textShadow: p === "titel" ? "none" : textSchatten(tx, fx.profil === "pixel"),
    });
    kasten.querySelector(".fhm-svgfilter")?.remove();
    if (p === "titel" && tx.kontur.an && tx.kontur.breite > 0) kasten.prepend(konturSvg(tx, "fhm-kontur-probe"));
    kasten.style.setProperty("--fhm-probe-bild", k.hintergrund && !/\.(webm|mp4|m4v|ogv)$/i.test(k.hintergrund) ? `url("${k.hintergrund}")` : "none");
    kasten.style.setProperty("--fhm-probe-tiefe", f.tiefe);
  }

  /** Kontur bzw. Schatten eines Elements wurde bearbeitet: ab jetzt eigene Werte statt Profil */
  #eigenMarkieren(ziel) {
    const ab = ziel.closest?.(".fhm-abschnitt[data-eigen]");
    if (!ab || ab.dataset.eigen === "true") return;
    ab.dataset.eigen = "true";
    ab.querySelector('input[type="hidden"][name$=".eigen"]').value = "1";
    ab.querySelector(".fhm-quelle").textContent = t("Konfig.EigeneWerte");
  }

  /** Probe im Panel sofort, offene Vorschau der Startseite kurz danach */
  #live() {
    clearTimeout(this.liveTakt);
    this.liveTakt = setTimeout(() => {
      if (!this.rendered) return;
      const k = this.lesen();
      this.#probeZeichnen(k);
      vorschauAktualisieren(k);
    }, 30);
  }

  /** Einrücken geht nur unter einem Untermenü (oder unter einem bereits eingerückten Eintrag). */
  #einrueckbar(i) {
    const e = this.entwurf.eintraege;
    if (e[i].ebene === 1) return true;
    if (e[i].art === "untermenue" || i === 0) return false;
    return e[i - 1].art === "untermenue" || e[i - 1].ebene === 1;
  }

  // Das Formularelement bleibt über alle Neuzeichnungen bestehen: Ereignisse nur einmal anbinden.
  _onFirstRender(...args) {
    super._onFirstRender?.(...args);
    const form = this.element;
    form.addEventListener("input", (ev) => {
      const m = /^ton\.(\w+)$/.exec(ev.target.name ?? "");
      if (m) form.querySelector(`[data-ton-anzeige="${m[1]}"]`).textContent = `${ev.target.value} %`;
      const z = ev.target;
      // Schieber und Zahlenfeld gleichziehen
      if (z.dataset.paar) { const n = form.elements[z.dataset.paar]; n.value = z.value; z.classList.remove("fhm-standard"); n.placeholder = ""; }
      else if (z.type === "number" && z.closest(".fhm-regler")) {
        const r = z.closest(".fhm-regler").querySelector("input[type=range]");
        if (z.value !== "") { r.value = z.value; r.classList.remove("fhm-standard"); }
      }
      // Farbfläche und HEX-Wert gleichziehen
      if (z.dataset.hex) {
        form.elements[z.dataset.hex].value = z.value;
        z.classList.remove("fhm-farbe-standard");
        const zurueck = form.querySelector(`[data-hex-zurueck="${z.dataset.hex}"]`);
        if (zurueck) zurueck.disabled = false;
      } else if (z.classList.contains("fhm-hex") && /^#[0-9a-f]{6}$/i.test(z.value)) {
        const c = form.querySelector(`[data-hex="${z.name}"]`);
        c.value = z.value; c.classList.remove("fhm-farbe-standard");
        const zurueck = form.querySelector(`[data-hex-zurueck="${z.name}"]`);
        if (zurueck) zurueck.disabled = false;
      }
      if (z.closest(".fhm-abschnitt[data-eigen]") && !z.matches('[name$=".an"]')) this.#eigenMarkieren(z);
      this.#live();
    });
    form.addEventListener("submit", (ev) => ev.preventDefault());
    // Ein/Aus von Kontur und Schatten zählt auch als eigene Wahl; jede Auswahl wirkt live
    form.addEventListener("change", (ev) => {
      if (ev.target.matches?.(".fhm-schalter input")) this.#eigenMarkieren(ev.target);
      this.#live();
    });
    form.addEventListener("click", (ev) => { if (ev.target.closest(".fhm-konfig-inhalt")) this.#klick(ev); });
    form.addEventListener("change", (ev) => {
      const n = ev.target.name ?? "";
      if (ev.target.dataset.farbe) form.elements.akzent.value = ev.target.value;
      if (ev.target.dataset.farbfeld) {
        form.elements[ev.target.dataset.farbfeld].value = ev.target.value;
        ev.target.classList.remove("fhm-farbe-standard");
        form.querySelector(`[data-farbfeld-zurueck="${ev.target.dataset.farbfeld}"]`).disabled = false;
      }
      // Profil oder Schriften geändert: Hinweise (aufgelöstes Profil, Schriftwarnung) aktualisieren
      if (n === "fx.profil" || ["schrift", "schriftOber", "schriftUnter", "schriftMenue", "kartenSchrift"].includes(n)) { this.entwurf = this.lesen(); this.render(); return; }
      if (n === "akzent" && /^#[0-9a-f]{6}$/i.test(ev.target.value)) form.querySelector("[data-farbe]").value = ev.target.value;
      // Art geändert: Zielfeld erscheint oder verschwindet
      if (/^e\.\d+\.art$/.test(n) || n === "thema" || n === "position") { this.entwurf = this.lesen(); this.render(); }
    });
    // Journal, Szene oder Makro aus der Seitenleiste auf das Zielfeld ziehen
    form.addEventListener("dragover", (ev) => {
      if (!ev.target.closest?.(".fhm-ziel, [data-ablage]")) return;
      ev.preventDefault();
      ev.target.closest("[data-ablage]")?.classList.add("fhm-drueber");
    });
    form.addEventListener("dragleave", (ev) => ev.target.closest?.("[data-ablage]")?.classList.remove("fhm-drueber"));
    form.addEventListener("drop", (ev) => {
      const ablage = ev.target.closest?.("[data-ablage]");
      const feld = ev.target.closest?.("input.fhm-ziel");
      if (!ablage && !feld) return;
      ev.preventDefault();
      let d = null;
      try { d = JSON.parse(ev.dataTransfer.getData("text/plain")); } catch { return; /* kein Foundry-Dokument */ }
      if (feld && d?.uuid) {
        // Lore: mehrere Journale nacheinander ablegen
        if (feld.classList.contains("fhm-ziel-mehrere")) { if (!feld.value.split(/\s+/).includes(d.uuid)) feld.value = `${feld.value.trim()} ${d.uuid}`.trim(); }
        else feld.value = d.uuid;
      }
      if (ablage && d?.uuid) {
        if (d.type !== "Actor") return ui.notifications?.warn(t("Konfig.NurAkteure"));
        const k = this.lesen();
        if (ablage.dataset.ablage === "gruppe" && !k.gruppe.includes(d.uuid)) k.gruppe.push(d.uuid);
        if (ablage.dataset.ablage === "personen" && !k.personen.some((p) => p.uuid === d.uuid)) k.personen.push({ uuid: d.uuid, kategorie: 0, status: "lebt", beziehung: "unbekannt", sichtbar: false });
        this.entwurf = vervollstaendigen(k);
        this.render();
      }
    });
  }

  /** Formular in eine Konfiguration übersetzen. */
  lesen() {
    const f = this.element.elements;
    const wert = (n) => f[n]?.value ?? "";
    const k = {
      stil: wert("stil"), thema: wert("thema"), akzent: wert("akzent").trim(), schrift: wert("schrift"), gewicht: wert("gewicht"), kartenSchrift: wert("kartenSchrift"), leseSchrift: wert("leseSchrift"),
      schriftOber: wert("schriftOber"), schriftUnter: wert("schriftUnter"), schriftMenue: wert("schriftMenue"),
      lautstaerke: { musik: Number(wert("ton.musik") || 0), hover: Number(wert("ton.hover") || 0), klick: Number(wert("ton.klick") || 0) },
      effekte: {
        ...Object.fromEntries(Object.keys(EFFEKT_WAHL).map((n) => [n, this.element.querySelector(`input[name="fx.${n}"]:checked`)?.value ?? "auto"])),
        ...Object.fromEntries(EFFEKT_FARBEN.map((n) => [n, wert(`fx.${n}`)])),
        bandDeckkraft: Number(wert("fx.bandDeckkraft") || 55),
      },
      schriftStil: Object.fromEntries(SCHRIFTPLAETZE.map((p) => {
        const effekt = (art, felder) => (wert(`ts.${p}.${art}.eigen`) !== "1" ? null
          : { an: !!f[`ts.${p}.${art}.an`]?.checked, ...Object.fromEntries(felder.map((n) => [n, wert(`ts.${p}.${art}.${n}`)])) });
        return [p, { gewicht: wert(`gew.${p}`), farbe: wert(`farbe.${p}`).trim(), groesse: Number(wert(`gr.${p}`) || 100),
          kontur: effekt("kontur", ["breite", "farbe"]), schatten: effekt("schatten", ["deckkraft", "weich", "x", "y", "farbe"]) }];
      })),
      obertitel: wert("obertitel").trim(), titelStil: wert("titelStil"), oberflaeche: wert("oberflaeche"), titelAusAkt: f.titelAusAkt.checked,
      titelAusrichtung: f.titelAusrichtung ? wert("titelAusrichtung") : this.entwurf.titelAusrichtung,
      titelHoehe: f.titelHoehe ? wert("titelHoehe") : this.entwurf.titelHoehe,
      hintergrund: wert("hintergrund").trim(), hintergrundHoch: wert("hintergrundHoch").trim(), logo: wert("logo").trim(), titel: wert("titel").trim(), untertitel: wert("untertitel").trim(),
      position: wert("position"), hochMenue: wert("hochMenue"), effekt: wert("effekt"), kamerafahrt: f.kamerafahrt.checked, vignette: Number(wert("vignette")),
      musik: wert("musik").trim(), musikListe: wert("musikListe"), musikZufall: !!f.musikZufall?.checked, klangHover: wert("klangHover").trim(), klangKlick: wert("klangKlick").trim(),
      ankuendigung: wert("ankuendigung").trim(), tipps: wert("tipps"), gruppeZeigen: f.gruppeZeigen.checked,
      startSzene: wert("startSzene"), startSzeneOberflaeche: wert("startSzeneOberflaeche"), szeneHintergrund: !!f.szeneHintergrund?.checked, fortsetzenAnSzene: !!f.fortsetzenAnSzene?.checked,
      textLage: this.entwurf.textLage, logoGroesse: Number(wert("logoGroesse") || 100),
      gruppe: this.entwurf.gruppe, journalAnzeige: wert("journalAnzeige"), portraits: this.entwurf.portraits,
      gruppeSpieler: Object.fromEntries(this.entwurf.gruppe.map((u, i) => [u, f[`gs.${i}`]?.value ?? this.entwurf.gruppeSpieler[u] ?? ""]).filter(([, v]) => v)),
      personenKategorien: wert("personenKategorien"), notizJournal: wert("notizJournal").trim(),
      pauseZeigen: wert("pauseZeigen"), pauseSchliessen: f.pauseSchliessen.checked,
      personen: this.entwurf.personen.map((p, i) => ({
        uuid: p.uuid, kategorie: Number(wert(`p.${i}.kategorie`) || 0), status: wert(`p.${i}.status`), beziehung: wert(`p.${i}.beziehung`), sichtbar: f[`p.${i}.sichtbar`]?.checked ?? p.sichtbar,
      })),
      ausgenommen: [...this.element.querySelectorAll('input[name="ausgenommen"]:checked')].map((c) => c.value),
      anzeigen: wert("anzeigen"), einmalProSitzung: f.einmalProSitzung.checked,
      akte: this.entwurf.akte.map((_, i) => ({ name: wert(`a.${i}.name`), bild: wert(`a.${i}.bild`), bildHoch: wert(`a.${i}.bildHoch`), akzent: wert(`a.${i}.akzent`).trim() })),
      aktuellerAkt: Number(this.element.querySelector('input[name="aktuellerAkt"]:checked')?.value ?? -1),
      eintraege: this.entwurf.eintraege.map((_, i) => ({
        aktiv: f[`e.${i}.aktiv`].checked, art: wert(`e.${i}.art`), name: wert(`e.${i}.name`).trim(),
        ziel: wert(`e.${i}.ziel`), sichtbar: wert(`e.${i}.sichtbar`), ebene: this.entwurf.eintraege[i].ebene,
      })),
    };
    return vervollstaendigen(k);
  }

  async #klick(ev) {
    const b = ev.target.closest("button");
    if (!b) return;
    if (b.dataset.portraitOeffnen) {
      const uuid = b.dataset.portraitOeffnen, a = akteurHolen(uuid);
      if (!a) return;
      return new PortraitEditor({ akteur: a, wert: this.entwurf.portraits[uuid], fertig: (wert) => {
        if (!this.rendered) return;
        const k = this.lesen();
        if (wert) k.portraits[uuid] = wert; else delete k.portraits[uuid];
        this.entwurf = vervollstaendigen(k);
        this.render();
      } }).render(true);
    }
    if (b.dataset.tonProbe) {
      const art = b.dataset.tonProbe;
      let src = this.element.elements[b.dataset.feld].value.trim();
      // Musik: bei gewählter Playlist deren erstes Stück
      const liste = art === "musik" ? this.element.elements.musikListe?.value : "";
      if (liste) { const pl = globalThis.fromUuidSync?.(liste); src = [...(pl?.sounds?.contents ?? [])].sort((x, y) => (x.sort ?? 0) - (y.sort ?? 0))[0]?.path || src; }
      if (!src) return ui.notifications?.warn(t("Konfig.ProbeLeer"));
      const prozent = Number(this.element.elements[`ton.${art}`].value) / 100;
      const regler = (n) => { try { return Number(game.settings.get("core", n)) || 0; } catch { return 0.5; } };
      const v = prozent * regler(art === "musik" ? "globalPlaylistVolume" : "globalInterfaceVolume");
      this.probe?.stop?.();
      const s = await foundry.audio?.AudioHelper?.play({ src, volume: v, loop: false }, false)?.catch?.(() => null);
      this.probe = s;
      if (art === "musik" && s) setTimeout(() => { if (this.probe === s) s.fade ? s.fade(0, { duration: 600 }).then(() => s.stop?.()) : s.stop?.(); }, 6000);
      return;
    }
    if (b.dataset.elementKnopf) {
      this.textElement = b.dataset.elementKnopf;
      for (const x of this.element.querySelectorAll("[data-element-knopf]")) x.setAttribute("aria-selected", String(x === b));
      for (const x of this.element.querySelectorAll(".fhm-element")) x.hidden = x.dataset.element !== this.textElement;
      return this.#probeZeichnen();
    }
    if (b.dataset.klapp) {
      const art = b.dataset.klapp, zu = !this.zu.has(art);
      zu ? this.zu.add(art) : this.zu.delete(art);
      for (const a of this.element.querySelectorAll(`.fhm-abschnitt[data-abschnitt="${art}"]`)) {
        a.classList.toggle("fhm-zu", zu);
        a.querySelector(".fhm-klapp").setAttribute("aria-expanded", String(!zu));
      }
      return;
    }
    if (b.dataset.hexZurueck) {
      const n = b.dataset.hexZurueck;
      this.element.elements[n].value = "";
      this.element.querySelector(`[data-hex="${n}"]`).classList.add("fhm-farbe-standard");
      b.disabled = true;
      return this.#live();
    }
    if (b.dataset.pipette) {
      try {
        const { sRGBHex } = await new globalThis.EyeDropper().open();
        const hex = /^#/.test(sRGBHex) ? sRGBHex : `#${(sRGBHex.match(/\d+/g) ?? []).slice(0, 3).map((n) => Number(n).toString(16).padStart(2, "0")).join("")}`;
        const feld = this.element.elements[b.dataset.pipette];
        feld.value = hex;
        feld.dispatchEvent(new Event("input", { bubbles: true }));
      } catch { /* abgebrochen */ }
      return;
    }
    if (b.dataset.profil) {
      const [p, art] = b.dataset.profil.split(".");
      const k = this.lesen();
      k.schriftStil[p][art] = null;
      this.entwurf = vervollstaendigen(k);
      await this.render();
      return vorschauAktualisieren(this.entwurf);
    }
    if (b.dataset.farbfeldZurueck) {
      const n = b.dataset.farbfeldZurueck;
      this.element.elements[n].value = "";
      this.element.querySelector(`[data-farbfeld="${n}"]`).classList.add("fhm-farbe-standard");
      b.disabled = true;
      return;
    }
    if (b.dataset.reiterKnopf) {
      // Reiter wechseln ohne Neuzeichnen: alle Felder bleiben im Formular, Eingaben gehen nicht verloren
      this.reiter = b.dataset.reiterKnopf;
      for (const k of this.element.querySelectorAll("[data-reiter-knopf]")) k.setAttribute("aria-selected", String(k === b));
      for (const sec of this.element.querySelectorAll(".fhm-reiterseite")) sec.hidden = sec.dataset.reiter !== this.reiter;
      return;
    }
    if (b.dataset.systemkarte) { this.element.elements[b.dataset.systemkarte].value = "system:weltkarte"; return; }
    if (b.dataset.datei) {
      const feld = this.element.elements[b.dataset.datei];
      const FP = foundry.applications.apps?.FilePicker?.implementation ?? globalThis.FilePicker;
      return new FP({ type: b.dataset.typ, current: feld.value, callback: (p) => { feld.value = p; } }).render(true);
    }
    if (b.dataset.personZug) {
      const k = this.lesen();
      k.personen.splice(Number(b.dataset.i), 1);
      this.entwurf = vervollstaendigen(k);
      return this.render();
    }
    if (b.dataset.gruppeZug) {
      const k = this.lesen(), i = Number(b.dataset.i), g = k.gruppe;
      if (b.dataset.gruppeZug === "weg") g.splice(i, 1);
      if (b.dataset.gruppeZug === "hoch" && i > 0) [g[i - 1], g[i]] = [g[i], g[i - 1]];
      if (b.dataset.gruppeZug === "runter" && i < g.length - 1) [g[i + 1], g[i]] = [g[i], g[i + 1]];
      // Spielercharaktere (bzw. PF2e-Gruppe) als Ausgangspunkt übernehmen, danach frei ergänzen
      if (b.dataset.gruppeZug === "uebernehmen") for (const a of gruppenAkteure({ ...k, gruppe: [] })) if (!g.includes(a.uuid)) g.push(a.uuid);
      this.entwurf = vervollstaendigen(k);
      return this.render();
    }
    if (b.dataset.aktZug) {
      const k = this.lesen(), i = Number(b.dataset.i), a = k.akte, aktuell = a[k.aktuellerAkt];
      if (b.dataset.aktZug === "neu") a.push({ name: "", bild: "", bildHoch: "", akzent: "" });
      if (b.dataset.aktZug === "weg") a.splice(i, 1);
      if (b.dataset.aktZug === "hoch" && i > 0) [a[i - 1], a[i]] = [a[i], a[i - 1]];
      if (b.dataset.aktZug === "runter" && i < a.length - 1) [a[i + 1], a[i]] = [a[i], a[i + 1]];
      // Der laufende Akt bleibt derselbe, auch wenn er verschoben wurde; der erste neue Akt wird gleich der laufende
      k.aktuellerAkt = aktuell ? a.indexOf(aktuell) : (b.dataset.aktZug === "neu" && a.length === 1 ? 0 : -1);
      this.entwurf = vervollstaendigen(k);
      return this.render();
    }
    if (b.dataset.zug) {
      const k = this.lesen(), i = Number(b.dataset.i), e = k.eintraege;
      if (b.dataset.zug === "neu") e.push({ art: "journal", name: "", ziel: "", sichtbar: "alle", aktiv: true, ebene: 0 });
      if (b.dataset.zug === "weg") e.splice(i, 1);
      if (b.dataset.zug === "ebene") e[i].ebene = e[i].ebene ? 0 : 1;
      if (b.dataset.zug === "hoch" && i > 0) [e[i - 1], e[i]] = [e[i], e[i - 1]];
      if (b.dataset.zug === "runter" && i < e.length - 1) [e[i + 1], e[i]] = [e[i], e[i + 1]];
      this.entwurf = k;
      return this.render();
    }
    const FAMILIE = { titel: "schrift", ober: "schriftOber", unter: "schriftUnter", menue: "schriftMenue", karten: "kartenSchrift", lese: "leseSchrift" };
    switch (b.dataset.knopf) {
      case "stilKopieren": {
        const k = this.lesen(), p = this.textElement, tx = effekteWirksam(k).text[p];
        // „wie der Titel“ als tatsächliche Schrift mitnehmen, Kontur und Schatten so, wie sie gerade wirken
        const familie = k[FAMILIE[p]] || (["ober", "unter", "menue"].includes(p) ? k.schrift : "");
        this.ablage = { von: p, familie, stil: { ...k.schriftStil[p], kontur: { ...tx.kontur }, schatten: { ...tx.schatten } } };
        const ein = this.element.querySelector('[data-knopf="stilEinfuegen"]');
        ein.disabled = false;
        ein.title = t("Konfig.StilVon", { name: t(`Konfig.Platz.${p}`) });
        ui.notifications?.info(t("Konfig.StilKopiert", { name: t(`Konfig.Platz.${p}`) }));
        return;
      }
      case "stilEinfuegen": {
        if (!this.ablage) return;
        const k = this.lesen(), p = this.textElement;
        k.schriftStil[p] = JSON.parse(JSON.stringify(this.ablage.stil));
        k[FAMILIE[p]] = this.ablage.familie;
        this.entwurf = vervollstaendigen(k);
        await this.render();
        return vorschauAktualisieren(this.entwurf);
      }
      case "vorschau": if (!istOffen()) oeffnen(this.lesen()); return;
      case "speichern":
        await game.settings.set(MODUL_ID, "konfiguration", this.lesen());
        ui.notifications?.info(t("Konfig.Gespeichert"));
        return this.close();
      case "alle":
        await game.settings.set(MODUL_ID, "konfiguration", this.lesen());
        game.socket.emit(`module.${MODUL_ID}`, { aktion: "zeigen" });
        ui.notifications?.info(t("Konfig.AnAlleGesendet"));
        return;
      case "schriften": {
        // nach dem Import Auswahl neu aufbauen, Eingaben bleiben erhalten
        this.entwurf = this.lesen();
        if (!this.schriftHaken) this.schriftHaken = Hooks.on("fantasyHauptmenueSchriften", () => { if (this.rendered) { this.entwurf = this.lesen(); this.render(); } });
        return new SchriftenFenster().render(true);
      }
      case "notizjournal": {
        const j = await gruppenNotizJournalAnlegen(t("Bereich.GruppenNotizenName"));
        if (j?.uuid) { this.element.elements.notizJournal.value = j.uuid; ui.notifications?.info(t("Konfig.NotizJournalAngelegt")); }
        return;
      }
      case "rechte": {
        const akteure = gruppenAkteure(this.lesen());
        const Dialog = foundry.applications?.api?.DialogV2;
        const ja = Dialog?.confirm ? await Dialog.confirm({ window: { title: t("Konfig.GruppeRechte") }, content: `<p>${t("Konfig.GruppeRechteFrage", { namen: akteure.map((a) => a.name).join(", ") })}</p>` }) : true;
        if (!ja) return;
        const n = await gruppenRechteSetzen(akteure);
        ui.notifications?.info(t("Konfig.GruppeRechteFertig", { n }));
        return;
      }
      case "vorlage":
        this.entwurf = vorlageAnwenden(this.lesen(), this.element.elements.vorlage.value, game.world?.id);
        ui.notifications?.info(t("Konfig.VorlageAngewendet"));
        return this.render();
      case "layout": {
        // Startseite im Anordnen-Modus öffnen; das Fenster macht so lange Platz
        this.entwurf = this.lesen();
        await this.minimize?.();
        return layoutBearbeiten(this.entwurf, async (erg) => {
          if (!this.rendered) return;
          await this.maximize?.();
          if (!erg) return;
          const k = this.lesen();
          k.textLage = erg.textLage;
          for (const [p, g] of Object.entries(erg.groessen)) k.schriftStil[p].groesse = g;
          k.logoGroesse = erg.logoGroesse;
          Object.assign(k, erg.texte);
          this.entwurf = vervollstaendigen(k);
          this.render();
          ui.notifications?.info(t("Konfig.LageUebernommen"));
        });
      }
      case "szeneAnlegen": {
        // Szene aus dem Startbild (bzw. dem Bild des laufenden Akts): randlos, ohne Raster, Sicht und Nebel, für alle sichtbar
        const k = this.lesen(), src = wirksam(k).hintergrund || k.hintergrund;
        if (!src) return ui.notifications?.warn(t("Konfig.SzeneOhneBild"));
        const masse = await new Promise((fertig) => {
          if (istVideo(src)) {
            const v = document.createElement("video");
            v.onloadedmetadata = () => fertig([v.videoWidth || 1920, v.videoHeight || 1080]);
            v.onerror = () => fertig([1920, 1080]);
            v.src = src;
          } else {
            const i = new Image();
            i.onload = () => fertig([i.naturalWidth || 1920, i.naturalHeight || 1080]);
            i.onerror = () => fertig([1920, 1080]);
            i.src = src;
          }
          setTimeout(() => fertig([1920, 1080]), 8000);
        });
        const SzeneKlasse = foundry.documents?.Scene ?? globalThis.Scene;
        const beobachter = globalThis.CONST?.DOCUMENT_OWNERSHIP_LEVELS?.OBSERVER ?? 2;
        let sz = null;
        try {
          sz = await SzeneKlasse.create({
            name: k.titel || game.world?.title || t("Konfig.SzeneName"), background: { src }, width: masse[0], height: masse[1], padding: 0,
            grid: { type: 0 }, tokenVision: false, fog: { exploration: false }, environment: { globalLight: { enabled: true } },
            navigation: false, ownership: { default: beobachter },
          });
        } catch (err) { console.error(err); }
        if (!sz) return ui.notifications?.error(t("Konfig.SzeneFehler"));
        const neu = this.lesen();
        neu.startSzene = sz.uuid; neu.szeneHintergrund = true;
        this.entwurf = vervollstaendigen(neu);
        await this.render();
        ui.notifications?.info(t("Konfig.SzeneAngelegt", { name: sz.name }));
        return;
      }
      case "layoutAuto": {
        const k = this.lesen();
        k.textLage = {};
        this.entwurf = vervollstaendigen(k);
        this.render();
        return vorschauAktualisieren(this.entwurf);
      }
      case "zuruecksetzen":
        this.entwurf = vervollstaendigen(STANDARD);
        return this.render();
    }
  }
}
