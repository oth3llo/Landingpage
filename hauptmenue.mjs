// Fantasy-Hauptmenü: Startbildschirm im Stil moderner Fantasy-Rollenspiele für Foundry VTT.
import { FORMATE, MODUL_ID, STANDARD, bereicheErgaenzen, istVideo, konfigurationLesen, t, wirksam } from "./module/konfiguration.mjs";
import { bereichZeigen, formatErkennen, istOffen, offeneSeite, oeffnen, oeffnungsgrund, schliessen } from "./module/menue.mjs";
import { KonfigFenster } from "./module/konfig-fenster.mjs";
import { SchriftenFenster, schriftenEinbinden } from "./module/schriftimport.mjs";
import { EINSTELLUNG as TISCH, gesperrt, steuerungEinbauen, tischAn, tischSetzen } from "./module/tisch.mjs";

const SITZUNG = `${MODUL_ID}.gezeigt`;

Hooks.once("init", () => {
  game.settings.registerMenu(MODUL_ID, "gestalten", {
    name: "HAUPTMENUE.Einstellung.Gestalten", label: "HAUPTMENUE.Einstellung.GestaltenKnopf", hint: "HAUPTMENUE.Einstellung.GestaltenHinweis",
    icon: "fa-solid fa-dungeon", type: KonfigFenster, restricted: true,
  });
  game.settings.register(MODUL_ID, "konfiguration", { scope: "world", config: false, type: Object, default: STANDARD });
  game.settings.registerMenu(MODUL_ID, "schriften", {
    name: "HAUPTMENUE.Schriften.Menue", label: "HAUPTMENUE.Schriften.MenueKnopf", hint: "HAUPTMENUE.Schriften.MenueHinweis",
    icon: "fa-brands fa-google", type: SchriftenFenster, restricted: true,
  });
  // importierte Google Fonts: Liste der Familien mit den hochgeladenen Dateien im Welt-Ordner
  game.settings.register(MODUL_ID, "googleSchriften", { scope: "world", config: false, type: Array, default: [], onChange: () => schriftenEinbinden() });
  game.settings.register(MODUL_ID, "ueberspringen", {
    name: "HAUPTMENUE.Einstellung.Ueberspringen", hint: "HAUPTMENUE.Einstellung.UeberspringenHinweis",
    scope: "client", config: true, type: Boolean, default: false,
  });
  game.settings.register(MODUL_ID, "sparsam", {
    name: "HAUPTMENUE.Einstellung.Sparsam", hint: "HAUPTMENUE.Einstellung.SparsamHinweis",
    scope: "client", config: true, type: Boolean, default: false,
  });
  // Bildschirmformat je Browser: automatisch (hochkant gedrehter Bildschirm → Hochformat-Design) oder fest
  game.settings.register(MODUL_ID, "format", {
    name: "HAUPTMENUE.Einstellung.Format", hint: "HAUPTMENUE.Einstellung.FormatHinweis",
    scope: "client", config: true, type: String, default: "auto",
    choices: Object.fromEntries(FORMATE.map((f) => [f, `HAUPTMENUE.Format.${f}`])),
    onChange: () => offeneSeite()?.passen?.(),
  });
  // Tischmodus: Spieler bleiben im Hauptmenü und sehen nur nach (Knopf für die Spielleitung in der Werkzeugleiste)
  game.settings.register(MODUL_ID, TISCH, { scope: "world", config: false, type: Boolean, default: false, onChange: (an) => tischGeaendert(an) });
  game.keybindings.register(MODUL_ID, "umschalten", {
    name: "HAUPTMENUE.Einstellung.Taste", hint: "HAUPTMENUE.Einstellung.TasteHinweis",
    editable: [{ key: "KeyM", modifiers: ["Shift"] }],
    // Spieler öffnen damit nur; verlassen geht für sie bewusst nur über „Fortsetzen“
    onDown: () => { if (!istOffen()) oeffnen(); else if (game.user.isGM) schliessen(); return true; },
  });
});

Hooks.on("getSceneControlButtons", (controls) => steuerungEinbauen(controls, t("Tisch.Knopf")));
// Foundrys eigenes Menü (Esc ohne offenes Fenster: Einstellungen, Abmelden …) gibt es im Tischmodus nicht
Hooks.on("renderMainMenu", (app) => { if (gesperrt()) app.close?.(); });

/** Tischmodus geändert (Foundry meldet das allen Clients): Startseite öffnen bzw. neu aufbauen, Knopf nachziehen. */
function tischGeaendert(an) {
  document.body.classList.toggle("fhm-tisch", gesperrt());
  Hooks.callAll("fantasyHauptmenueTischmodus", !!an);
  if (game.user.isGM) {
    try { ui.controls?.render?.(); } catch { /* ältere Foundry */ }
    ui.notifications?.info(t(an ? "Tisch.AnSL" : "Tisch.AusSL"));
    return;
  }
  if (ausgenommen()) return;
  ui.notifications?.info(t(an ? "Tisch.An" : "Tisch.Aus"));
  if (an && !istOffen()) oeffnen(null, { grund: "tisch" }); // offene Startseite baut sich über updateSetting selbst neu auf
}

// Früh (vor dem Aufbau der Spielfläche): Vorhang mit dem Hintergrund zeigen und das Bild vorladen,
// damit beim Betreten der Welt nicht erst die Szene aufblitzt und die Startseite ohne Wartezeit erscheint.
Hooks.once("setup", () => {
  try {
    if (!sollBeimStartZeigen()) return;
    const k = konfigurationLesen();
    const quelle = wirksam(k, formatErkennen()).hintergrund || game.world?.background || "";
    const vorhang = document.createElement("div");
    vorhang.id = "fhm-vorhang";
    if (quelle && !istVideo(quelle)) {
      vorhang.style.backgroundImage = `url("${quelle.replace(/"/g, "%22")}")`;
      const bild = new Image(); bild.decoding = "async"; bild.src = quelle; // landet im Zwischenspeicher für die Startseite
    }
    document.body.append(vorhang);
    setTimeout(() => vorhangWeg(), 30000); // Rückfall, falls „ready“ nie kommt
  } catch { /* Vorhang ist nur Kosmetik */ }
});

function vorhangWeg() {
  const v = document.getElementById("fhm-vorhang");
  if (!v) return;
  v.classList.add("fhm-weg");
  setTimeout(() => v.remove(), 400);
}

/**
 * Eigene Startszene: solange sie angezeigt wird, Foundrys Oberfläche ausblenden (für Spieler oder alle).
 * Knöpfe auf der Szene (Monk's Active Tiles, Makros) öffnen Bereiche mit api.bereich("gruppe") usw.
 */
function szeneAnwenden(szene = globalThis.canvas?.scene) {
  let k;
  try { k = konfigurationLesen(); } catch { return; }
  const treffer = !!k.startSzene && !!szene && (szene.uuid === k.startSzene || `Scene.${szene.id}` === k.startSzene);
  const aus = treffer && (k.startSzeneOberflaeche === "alle" || (k.startSzeneOberflaeche === "spieler" && !game.user?.isGM));
  document.body.classList.toggle("fhm-szene-ohne-oberflaeche", aus);
}
Hooks.on("canvasReady", (c) => szeneAnwenden(c?.scene));
Hooks.on("updateSetting", (s) => { if (s?.key === `${MODUL_ID}.konfiguration`) szeneAnwenden(); });

Hooks.once("ready", async () => {
  schriftenEinbinden();
  // Einmalig: Einstellungen aus Fassungen vor den Bereichen um Gruppe, Lore, Karte, Personen, Quests ergänzen
  if (game.user.isGM) {
    const roh = game.settings.get(MODUL_ID, "konfiguration");
    if (roh && typeof roh === "object" && !(Number(roh.stand) >= STANDARD.stand)) {
      await game.settings.set(MODUL_ID, "konfiguration", bereicheErgaenzen(konfigurationLesen())).catch(() => {});
    }
  }
  const modul = game.modules.get(MODUL_ID);
  if (modul) modul.api = { oeffnen: () => oeffnen(), schliessen, istOffen, anAlle, aktSetzen, bereich: bereichZeigen, tischModus: tischAn, tischSetzen, gesperrt: () => gesperrt(), format: formatErkennen };
  szeneAnwenden();
  document.body.classList.toggle("fhm-tisch", gesperrt());
  game.socket.on(`module.${MODUL_ID}`, (daten) => { if (daten?.aktion === "zeigen" && !ausgenommen()) oeffnen(); });
  if (sollBeimStartZeigen()) {
    try { sessionStorage.setItem(SITZUNG, "1"); } catch { /* privates Fenster */ }
    await oeffnen(null, { grund: "start" });
    startAnsichtSichern();
  }
  // Vorhang erst nach dem ersten Bild der Startseite entfernen (kein Aufblitzen der Szene)
  requestAnimationFrame(() => requestAnimationFrame(vorhangWeg));
  // Pause: Startseite zeigen; endet die Pause, schließt sich eine dadurch geöffnete Startseite wieder
  Hooks.on("pauseGame", (pausiert) => {
    const k = konfigurationLesen();
    if (pausiert) {
      if (k.pauseZeigen === "aus" || (k.pauseZeigen === "spieler" && game.user.isGM) || ausgenommen()) return;
      oeffnen(null, { grund: "pause" });
    } else if (k.pauseSchliessen && istOffen() && oeffnungsgrund() === "pause") schliessen();
  });
});

/**
 * Beim Betreten der Welt steht zuerst das Menü da, auch auf dem Handy: Bögen und andere Dokumentfenster, die Foundry,
 * das Spielsystem (etwa ein Handy-Bogen) oder ein Modul beim Laden von selbst öffnen, werden geschlossen. Das gilt,
 * bis der Nutzer zum ersten Mal selbst tippt, klickt oder eine Taste drückt, die Startseite schließt oder 15 s vergangen sind.
 * Was er danach selbst öffnet (etwa „Mein Charakter“), bleibt offen.
 */
function startAnsichtSichern() {
  if (!istOffen()) return;
  const SELBST = /hauptmenue|fhm-/i;
  const istBogen = (app) => {
    if (!app || SELBST.test(`${app.id ?? ""} ${app.options?.id ?? ""} ${app.constructor?.name ?? ""}`)) return false;
    return !!(app.document ?? app.object)?.documentName || /sheet|bogen|handy/i.test(app.constructor?.name ?? "");
  };
  const zu = (app) => { if (istBogen(app)) { try { app.close?.({ animate: false }); } catch { /* schon zu */ } } };
  const offeneFenster = () => [...Object.values(globalThis.ui?.windows ?? {}), ...(foundry.applications?.instances?.values?.() ?? [])];
  for (const app of offeneFenster()) zu(app);
  const haken = ["renderApplication", "renderApplicationV2"].map((n) => [n, Hooks.on(n, (app) => { if (istOffen()) setTimeout(() => zu(app), 0); else ende(); })]);
  const eingabe = (ev) => { if (ev.isTrusted) ende(); };
  const arten = ["pointerdown", "keydown"];
  for (const a of arten) document.addEventListener(a, eingabe, { capture: true });
  const uhr = setTimeout(() => ende(), 15000);
  let fertig = false;
  function ende() {
    if (fertig) return;
    fertig = true;
    clearTimeout(uhr);
    for (const [n, id] of haken) Hooks.off(n, id);
    for (const a of arten) document.removeEventListener(a, eingabe, { capture: true });
  }
}

function sollBeimStartZeigen() {
  if (gesperrt()) return true; // Tischmodus: Spieler landen immer im Hauptmenü
  if (game.settings.get(MODUL_ID, "ueberspringen") || ausgenommen()) return false;
  const k = konfigurationLesen();
  if (k.anzeigen === "aus") return false;
  if (k.anzeigen === "spieler" && game.user.isGM) return false;
  if (k.anzeigen === "sl" && !game.user.isGM) return false;
  if (k.einmalProSitzung) { try { if (sessionStorage.getItem(SITZUNG)) return false; } catch { /* privates Fenster */ } }
  return true;
}

/** Anzeigekonten u. Ä., denen die Startseite nie von selbst erscheint. */
const ausgenommen = () => konfigurationLesen().ausgenommen.includes(game.user.id);

/** Zeigt allen verbundenen Spielern das Menü (z. B. zu Sitzungsbeginn oder als Pausenbildschirm). */
function anAlle() {
  if (!game.user.isGM) return ui.notifications?.warn(t("NurSL"));
  game.socket.emit(`module.${MODUL_ID}`, { aktion: "zeigen" });
  oeffnen();
}

/** Wechselt den laufenden Akt (Nummer ab 1, 0 für keinen), z. B. per Makro zu Beginn eines neuen Kapitels. */
async function aktSetzen(nummer) {
  if (!game.user.isGM) return ui.notifications?.warn(t("NurSL"));
  const k = konfigurationLesen();
  k.aktuellerAkt = Number(nummer) - 1;
  await game.settings.set(MODUL_ID, "konfiguration", k);
  return konfigurationLesen().aktuellerAkt + 1;
}
