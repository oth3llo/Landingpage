// Prüft den Tischmodus: Spieler bleiben im Hauptmenü und sehen nur nach; Spielleitung schaltet um.
// Aufruf:  node test/tisch_test.mjs
import { browser, fehler, seite } from "./umgebung.mjs";

let fehl = 0;
const pruefe = (bed, text) => { console.log(`${bed ? "ok  " : "FEHL"} ${text}`); if (!bed) fehl++; };
const eintraege = (page) => page.$$eval("#fantasy-hauptmenue .fhm-eintrag", (l) => l.map((b) => b.dataset.art));
const offen = (page) => page.evaluate(() => !!document.getElementById("fantasy-hauptmenue"));

const KONFIG = {
  anzeigen: "sl", // ohne Tischmodus bekämen Spieler das Menü gar nicht von selbst
  eintraege: [
    { art: "fortsetzen" }, { art: "gruppe" }, { art: "auftraege", ziel: "JournalEntry.quests" },
    { art: "journal", ziel: "JournalEntry.chronik" }, { art: "szene", ziel: "Scene.karte" }, { art: "makro", ziel: "Macro.wurf" }, { art: "einstellungen" },
  ],
};
const vorher = (extra = "") => `await game.settings.set("fantasy-hauptmenue", "konfiguration", ${JSON.stringify(KONFIG)}); ${extra}`;

// --- Spieler im Tischmodus
{
  const page = await seite({ vorher: vorher(`await game.settings.set("fantasy-hauptmenue", "ueberspringen", true); await game.settings.set("fantasy-hauptmenue", "tischModus", true);`) });
  const def = await page.evaluate(() => window.__settingDefs["fantasy-hauptmenue.tischModus"]);
  pruefe(def?.scope === "world" && def?.config === false && def?.default === false, "Tischmodus ist eine verborgene Welteinstellung, vorgegeben aus");
  pruefe(await offen(page), "Tischmodus: Menü erscheint trotz „Überspringen“ und „nur Spielleitung“");
  pruefe((await eintraege(page)).join() === "charakter,gruppe,auftraege,journal,abmelden", "ohne Fortsetzen, Szene, Makro, Einstellungen; mit Charakter und Spiel verlassen");
  pruefe(await page.evaluate(() => document.body.classList.contains("fhm-tisch")), "Klasse fhm-tisch am body");
  pruefe(!!(await page.$(".fhm-tischmarke")) && !(await page.$(".fhm-tischknopf")), "Spieler sehen die Marke, keinen Umschalter");
  await page.evaluate(async () => { const m = await import("/modules/fantasy-hauptmenue/module/menue.mjs"); await m.schliessen(); });
  await page.evaluate(() => window.__tasten["fantasy-hauptmenue.umschalten"].onDown());
  await page.waitForTimeout(500);
  pruefe(await offen(page), "weder schliessen() noch Umschalt+M verlassen die Startseite");
  const api = await page.evaluate(() => { const a = game.modules.get("fantasy-hauptmenue").api; return [a.tischModus(), a.gesperrt()]; });
  pruefe(api.join() === "true,true", "API: tischModus() und gesperrt()");
  const menu = await page.evaluate(() => { const app = { zu: false, close() { this.zu = true; } }; Hooks.callAll("renderMainMenu", app); return app.zu; });
  pruefe(menu, "Foundrys eigenes Menü (Esc) schließt sich sofort");

  // Gruppe: eigener Bogen nur zum Ansehen, kein Notizknopf ohne Notiz
  await page.click('.fhm-eintrag[data-art="gruppe"]');
  await page.waitForSelector(".fhm-karte");
  const knoepfe = await page.$$eval(".fhm-karte", (l) => l.map((k) => [...k.querySelectorAll(".fhm-karte-knoepfe button")].map((b) => b.dataset.bereichAktion + ":" + b.textContent.trim()).join("|")));
  pruefe(knoepfe.length === 2 && knoepfe.every((k) => k === "bogen:Bogen"), `Gruppe: nur „Bogen“, keine Notizen, kein „Bearbeiten“ (${knoepfe.join(" / ")})`);
  pruefe(!(await page.$(".fhm-karte.fhm-eigen")), "eigene Karte nicht als bearbeitbar markiert");

  // Quests: nichts anlegen, Status nicht ändern, nicht im Journal öffnen
  await page.click('.fhm-eintrag[data-art="auftraege"]');
  await page.waitForSelector(".fhm-auftraege");
  pruefe(!(await page.$('[data-bereich-aktion="quest-neu"]')), "Quests: kein „Neuer Auftrag“");
  await page.click(".fhm-auftrag");
  await page.waitForSelector(".fhm-leser");
  const leser = await page.$$eval(".fhm-leser-fuss button", (l) => l.map((b) => b.dataset.bereichAktion));
  pruefe(leser.length === 0, `Quest lesen: keine Knöpfe zum Bearbeiten, Status oder Journal (${leser.join()})`);
  await page.click(".fhm-leser-zu");

  // Journal: Lesefeld im Menü statt Foundrys Fenster, ohne „Im Journal öffnen“
  await page.click('.fhm-eintrag[data-art="journal"]');
  await page.waitForSelector(".fhm-seitentext h3");
  pruefe(!(await page.evaluate(() => window.__geoeffnet.includes("journal"))) && !(await page.$('[data-aktion="journalOeffnen"]')), "Journal im Lesefeld, ohne Weg in Foundrys Journal");

  // Spielleitung schaltet aus: Fortsetzen erscheint, die Seite lässt sich verlassen
  await page.evaluate(() => game.settings.set("fantasy-hauptmenue", "tischModus", false));
  await page.waitForTimeout(400);
  pruefe((await eintraege(page)).includes("fortsetzen") && !(await page.$(".fhm-tischmarke")), "aus: Fortsetzen wieder da, Marke weg");
  pruefe(!(await page.evaluate(() => document.body.classList.contains("fhm-tisch"))), "aus: Klasse fhm-tisch entfernt");
  await page.click('.fhm-eintrag[data-art="fortsetzen"]');
  await page.waitForFunction(() => !document.getElementById("fantasy-hauptmenue"), null, { timeout: 3000 }).catch(() => {});
  pruefe(!(await offen(page)), "aus: Fortsetzen verlässt die Startseite");
  // und wieder an: Startseite öffnet sich bei den Spielern von selbst
  await page.evaluate(() => game.settings.set("fantasy-hauptmenue", "tischModus", true));
  await page.waitForTimeout(400);
  pruefe(await offen(page) && !(await eintraege(page)).includes("fortsetzen"), "an: Startseite öffnet sich bei Spielern von selbst");
  const meldungen = await page.evaluate(() => window.__meldungen ?? []);
  pruefe(meldungen.some((m) => /Am Tisch/.test(m)) && meldungen.some((m) => /beendet/.test(m)), "Spieler bekommen eine Meldung beim Umschalten");
  await page.close();
}

// --- Persönliche Notiz vorhanden: nur lesen
{
  const page = await seite({ vorher: vorher(`game.user.flags["fantasy-hauptmenue"] = { notizen: { "Actor_ailinn": "Schuldet Borin 3 GS" } }; await game.settings.set("fantasy-hauptmenue", "tischModus", true);`) });
  await page.click('.fhm-eintrag[data-art="gruppe"]');
  await page.waitForSelector(".fhm-karte");
  const knopf = await page.$('[data-bereich-aktion="notizen"][data-uuid="Actor.ailinn"]');
  if (knopf) {
    await knopf.click();
    await page.waitForSelector(".fhm-leser");
    pruefe(!(await page.$(".fhm-leser textarea")) && /Schuldet Borin/.test(await page.$eval(".fhm-leser", (e) => e.textContent)), "vorhandene Notiz: nur lesen, kein Eingabefeld");
  } else {
    const schl = await page.evaluate(() => Object.keys(game.user.flags["fantasy-hauptmenue"].notizen));
    pruefe(false, `Notizknopf erscheint bei vorhandener Notiz (Schlüssel ${schl})`);
  }
  await page.close();
}

// --- Anzeigekonto: nie gesperrt
{
  const page = await seite({ vorher: `game.user = game.users[4]; ${vorher(`const k = game.settings.get("fantasy-hauptmenue", "konfiguration"); k.ausgenommen = ["tisch"]; await game.settings.set("fantasy-hauptmenue", "konfiguration", k); await game.settings.set("fantasy-hauptmenue", "tischModus", true);`)}` });
  pruefe(!(await offen(page)) && !(await page.evaluate(() => document.body.classList.contains("fhm-tisch"))), "Anzeigekonto: kein Menü, keine Sperre");
  await page.close();
}

// --- Spielleitung: Umschalter im Fuß und in der Werkzeugleiste
{
  const page = await seite({ vorher: `game.user = game.users[0]; ${vorher(`const k = game.settings.get("fantasy-hauptmenue", "konfiguration"); k.anzeigen = "alle"; await game.settings.set("fantasy-hauptmenue", "konfiguration", k);`)}` });
  pruefe((await eintraege(page)).includes("fortsetzen") && !(await page.evaluate(() => document.body.classList.contains("fhm-tisch"))), "Spielleitung ist nie gesperrt");
  pruefe(await page.$eval(".fhm-tischknopf", (b) => b.getAttribute("aria-pressed")) === "false", "Umschalter im Fuß, aus");
  await page.click(".fhm-tischknopf");
  await page.waitForTimeout(400);
  pruefe(await page.evaluate(() => game.settings.get("fantasy-hauptmenue", "tischModus")) === true, "Klick schaltet den Tischmodus ein");
  pruefe(await page.$eval(".fhm-tischknopf", (b) => b.getAttribute("aria-pressed")) === "true" && (await eintraege(page)).includes("fortsetzen"), "Knopf zeigt „an“, Spielleitung behält Fortsetzen");
  const werkzeuge = await page.evaluate(async () => {
    const v13 = { tokens: { tools: {} } }, v12 = [{ name: "token", tools: [] }];
    Hooks.callAll("getSceneControlButtons", v13);
    Hooks.callAll("getSceneControlButtons", v12);
    const t13 = v13.tokens.tools.fhmTisch, t12 = v12[0].tools.find((t) => t.name === "fhmTisch");
    await t13.onChange(null, false);
    const nach13 = game.settings.get("fantasy-hauptmenue", "tischModus");
    await t12.onClick(true);
    return { an: t13.active, toggle: t13.toggle && t12.toggle, nach13, nach12: game.settings.get("fantasy-hauptmenue", "tischModus") };
  });
  pruefe(werkzeuge.an === true && werkzeuge.toggle && werkzeuge.nach13 === false && werkzeuge.nach12 === true, "Knopf in der Werkzeugleiste (Foundry 13/14 und 12) schaltet um");
  const spieler = await page.evaluate(() => { const v = { tokens: { tools: {} } }; game.user = game.users[1]; Hooks.callAll("getSceneControlButtons", v); game.user = game.users[0]; return Object.keys(v.tokens.tools).length; });
  pruefe(spieler === 0, "Spieler bekommen keinen Knopf in der Werkzeugleiste");
  await page.close();
}

await browser.close();
pruefe(fehler.length === 0, `keine Seitenfehler (${fehler.length})`);
console.log(fehl ? `\n${fehl} Prüfung(en) fehlgeschlagen` : "\nalle Prüfungen bestanden");
process.exit(fehl ? 1 : 0);
