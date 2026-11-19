// Prüft das Fantasy-Hauptmenü gegen eine Foundry-Attrappe (Playwright).
// Aufruf:  node foundry/hauptmenue/test/hauptmenue_test.mjs [Ordner für Bildschirmfotos]
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { dirname, join, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { vervollstaendigen, STANDARD, tippsAus, istVideo } from "../module/konfiguration.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const HIER = dirname(fileURLToPath(import.meta.url));
const MODUL = join(HIER, "..");
const BASIS = "http://foundry.test/";
const TYP = { ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json" };
const FOTOS = process.argv[2] ?? null;

let fehl = 0;
const pruefe = (bed, text) => { console.log(`${bed ? "ok  " : "FEHL"} ${text}`); if (!bed) fehl++; };

// ------------------------------------------------------------ ohne Browser
{
  const k = vervollstaendigen({ thema: "gibtsnicht", vignette: 300, akzent: "rot", eintraege: [{ art: "url", ziel: " https://x " }, { art: "quatsch" }, null] });
  pruefe(k.thema === "gold" && k.vignette === 100 && k.akzent === "", "unbekannte Werte fallen auf Vorgaben zurück");
  pruefe(k.eintraege.length === 1 && k.eintraege[0].ziel === "https://x" && k.eintraege[0].sichtbar === "alle" && k.eintraege[0].aktiv, "Einträge werden bereinigt");
  pruefe(vervollstaendigen(null).eintraege.length === STANDARD.eintraege.length, "leere Einstellung ergibt Vorgaben");
  pruefe(tippsAus("a\n\n  b \r\n").join("|") === "a|b", "Tipps: eine Zeile je Tipp");
  pruefe(istVideo("x/hall.webm") && istVideo("a.MP4?v=2") && !istVideo("bild.webp"), "Videoerkennung an der Endung");
}

// ------------------------------------------------------------ Browser
const browser = await chromium.launch();
const fehler = [];

async function seite({ vorher = "", breite = 1600, hoehe = 900, ruhig = false, skala = 1 } = {}) {
  const page = await browser.newPage({ viewport: { width: breite, height: hoehe }, deviceScaleFactor: skala, reducedMotion: ruhig ? "reduce" : "no-preference" });
  page.on("pageerror", (e) => { console.log("Seitenfehler:", e.message); fehler.push(e.message); });
  await page.route(`${BASIS}**`, (route) => {
    const pfad = decodeURIComponent(new URL(route.request().url()).pathname);
    if (pfad === "/") return route.fulfill({ contentType: "text/html", body: `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="/modules/fantasy-hauptmenue/styles/hauptmenue.css"><script src="/attrappe.js"></script></head><body style="margin:0;font:14px sans-serif;background:#333"></body></html>` });
    if (pfad.startsWith("/icons/")) return route.fulfill({ contentType: "image/svg+xml", body: "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 10'><rect width='10' height='10' fill='#6b5a45'/><circle cx='5' cy='4' r='2' fill='#2a2118'/><rect x='2' y='7' width='6' height='3' fill='#2a2118'/></svg>" });
    const datei = pfad === "/attrappe.js" ? join(HIER, "attrappe.js") : join(MODUL, pfad.replace(/^\/modules\/fantasy-hauptmenue\//, ""));
    if (!existsSync(datei)) return route.fulfill({ status: 404, body: "" });
    route.fulfill({ contentType: TYP[extname(datei)] ?? "application/octet-stream", body: readFileSync(datei) });
  });
  await page.goto(BASIS);
  await page.evaluate(() => window.__spracheLaden("/modules/fantasy-hauptmenue/lang/de.json"));
  await page.addScriptTag({ type: "module", content: "import('/modules/fantasy-hauptmenue/hauptmenue.mjs').then(() => window.__geladen = true, (e) => window.__ladefehler = String(e))" });
  await page.waitForFunction(() => window.__geladen || window.__ladefehler);
  const lf = await page.evaluate(() => window.__ladefehler);
  if (lf) throw new Error(lf);
  await page.evaluate(async (vorher) => {
    Hooks.callAll("init");
    if (vorher) await (new Function(`return (async () => { ${vorher} })()`))();
    Hooks.callAll("ready");
  }, vorher);
  return page;
}

const eintraege = (page) => page.$$eval("#fantasy-hauptmenue .fhm-eintrag", (l) => l.map((b) => b.dataset.art));
const offen = (page) => page.evaluate(() => !!document.getElementById("fantasy-hauptmenue"));
const zu = (page) => page.waitForFunction(() => !document.getElementById("fantasy-hauptmenue"), null, { timeout: 3000 }).then(() => true, () => false);

// --- Spieler mit Charakter, Vorgaben
{
  const page = await seite();
  const reg = await page.evaluate(() => {
    const d = window.__settingDefs;
    return { menue: window.__menues["fantasy-hauptmenue.gestalten"], konfig: d["fantasy-hauptmenue.konfiguration"], ueber: d["fantasy-hauptmenue.ueberspringen"], taste: window.__tasten["fantasy-hauptmenue.umschalten"] };
  });
  pruefe(reg.menue?.restricted === true && reg.konfig?.config === false && reg.konfig?.scope === "world", "Gestaltung als Menü nur für die Spielleitung, Daten als Welteinstellung");
  pruefe(reg.ueber?.scope === "client" && reg.ueber?.config === true, "Überspringen ist eine sichtbare Browser-Einstellung");
  pruefe(reg.taste?.editable?.[0]?.key === "KeyM" && reg.taste.editable[0].modifiers.includes("Shift"), "Tastenbelegung Umschalt+M");

  pruefe(await offen(page), "Menü erscheint beim Betreten der Welt");
  pruefe((await eintraege(page)).join() === "fortsetzen,charakter,einstellungen,abmelden", "Journal ohne Ziel bleibt verborgen, Charakter sichtbar");
  pruefe(await page.$eval(".fhm-titel", (e) => e.textContent) === "Die Sturmwacht", "Titel: Name der Welt");
  pruefe(!!(await page.$(".fhm-hintergrund svg.fhm-landschaft")), "ohne Bild: eingebaute Landschaft");
  pruefe(!!(await page.$(".fhm-kamerafahrt")), "Kamerafahrt eingeschaltet");
  const gruppe = await page.$$eval(".fhm-gruppe li", (l) => l.map((li) => `${li.querySelector("b").textContent}:${li.className}`));
  pruefe(gruppe.join("|") === "Ailinn Sturmfeder:fhm-da|Borin Eisenfaust:fhm-fort|Mia:fhm-da", "Gruppe: Charaktername, Anwesenheit");
  pruefe(await page.$eval(".fhm-info", (e) => e.textContent) === "Die Sturmwacht · Midgard 5 0.9.7", "Fußzeile mit Welt und System");
  pruefe(!(await page.$(".fhm-ton")) && (await page.evaluate(() => window.__toene.length)) === 0, "ohne Musik kein Tonknopf und kein Ton");

  await page.waitForTimeout(2600);
  if (FOTOS) await page.screenshot({ path: join(FOTOS, "test-links.png") });

  // Tastatur
  await page.waitForFunction(() => document.activeElement?.classList.contains("fhm-eintrag"));
  pruefe(await page.evaluate(() => document.activeElement.dataset.art) === "fortsetzen", "erster Eintrag hat den Fokus");
  await page.keyboard.press("ArrowDown");
  pruefe(await page.evaluate(() => document.activeElement.dataset.art) === "charakter", "Pfeil runter wählt den nächsten Eintrag");
  await page.keyboard.press("ArrowUp"); await page.keyboard.press("ArrowUp");
  pruefe(await page.evaluate(() => document.activeElement.dataset.art) === "abmelden", "Pfeil hoch läuft am Anfang ans Ende");
  await page.hover('.fhm-eintrag[data-art="charakter"]');
  pruefe(await page.evaluate(() => document.activeElement.dataset.art) === "charakter", "Darüberfahren wählt aus");
  await page.keyboard.press("Enter");
  pruefe(await zu(page) && (await page.evaluate(() => window.__geoeffnet.includes("bogen"))), "Charakter: Menü schließt, Bogen öffnet");

  // Wieder öffnen über die Taste, Esc schließt und erreicht Foundry nicht
  await page.evaluate(() => { window.__escFoundry = 0; window.addEventListener("keydown", (e) => { if (e.key === "Escape") window.__escFoundry++; }); window.__tasten["fantasy-hauptmenue.umschalten"].onDown(); });
  pruefe(await offen(page), "Umschalt+M öffnet erneut");
  await page.waitForTimeout(100);
  await page.keyboard.press("Escape");
  pruefe(await zu(page) && (await page.evaluate(() => window.__escFoundry)) === 0, "Esc schließt, Foundry sieht die Taste nicht");

  // Einstellungen und Abmelden
  await page.evaluate(() => game.modules.get("fantasy-hauptmenue").api.oeffnen());
  await page.click('.fhm-eintrag[data-art="einstellungen"]');
  pruefe(await zu(page) && (await page.evaluate(() => window.__geoeffnet.includes("einstellungen"))), "Einstellungen öffnen Foundrys Einstellungsfenster");
  await page.evaluate(() => game.modules.get("fantasy-hauptmenue").api.oeffnen());
  await page.click('.fhm-eintrag[data-art="abmelden"]');
  pruefe(await page.evaluate(() => window.__abgemeldet), "Spiel verlassen meldet ab");

  // Socket: Spielleitung zeigt allen das Menü
  await page.evaluate(() => document.getElementById("fantasy-hauptmenue")?.remove());
  await page.evaluate(async () => { const m = await import("/modules/fantasy-hauptmenue/module/menue.mjs"); await m.schliessen(); });
  await page.evaluate(() => window.__socket.hoerer["module.fantasy-hauptmenue"]({ aktion: "zeigen" }));
  pruefe(await offen(page), "Nachricht über den Socket öffnet das Menü");
  await page.close();
}

// --- Spieler, eingerichtetes Menü: Journal, Video, Musik, Tipps, mittig
{
  const k = {
    ...STANDARD, thema: "karmesin", position: "mitte", effekt: "gluehwuermchen", hintergrund: "welt/hallen.webm", musik: "musik/thema.ogg",
    untertitel: "Ein Midgard-Abenteuer", ankuendigung: "Nächste Sitzung: Freitag, 19 Uhr\nTreffpunkt: Corrinis", tipps: "Ein Zwerg vergisst nie eine Schuld.\nRast an einem Feuer, wenn du kannst.",
    eintraege: [...STANDARD.eintraege.map((e) => (e.art === "journal" ? { ...e, ziel: "JournalEntry.chronik" } : e)), { art: "szene", name: "Weltkarte", ziel: "Scene.karte", sichtbar: "sl", aktiv: true }],
  };
  const page = await seite({ vorher: `await game.settings.set("fantasy-hauptmenue", "konfiguration", ${JSON.stringify(k)});` });
  pruefe((await eintraege(page)).join() === "fortsetzen,charakter,journal,einstellungen,abmelden", "Journal mit Ziel sichtbar, SL-Eintrag für Spieler verborgen");
  pruefe(await page.$eval("#fantasy-hauptmenue", (e) => e.className.includes("fhm-thema-karmesin") && e.className.includes("fhm-pos-mitte") && e.style.getPropertyValue("--fhm-akzent") === "#d4473a"), "Thema und Anordnung als Klassen und Farben");
  pruefe(await page.$eval(".fhm-hintergrund video", (v) => v.muted && v.loop && v.getAttribute("src") === "welt/hallen.webm"), "Video als Hintergrund, stumm und in Schleife");
  pruefe(await page.evaluate(() => window.__toene.some((t) => t.src === "musik/thema.ogg" && t.loop)), "Musik startet in Schleife");
  pruefe(await page.$eval(".fhm-ankuendigung p", (p) => p.textContent.includes("\n")), "Ankündigung behält Zeilenumbrüche");
  pruefe(["Ein Zwerg vergisst nie eine Schuld.", "Rast an einem Feuer, wenn du kannst."].includes(await page.$eval(".fhm-tipp", (p) => p.textContent)), "ein Tipp steht in der Fußzeile");

  await page.waitForTimeout(2600);
  if (FOTOS) await page.screenshot({ path: join(FOTOS, "test-mitte.png") });

  await page.click('.fhm-eintrag[data-art="journal"]');
  await page.waitForSelector(".fhm-panel:not([hidden]) .fhm-seitentext h3");
  pruefe(await page.$$eval(".fhm-seitenliste button", (l) => l.map((b) => b.textContent).join("|")) === "Kapitel I: Aufbruch|Kapitel II: Der Pass", "Journal im Menü: Seiten nach Reihenfolge");
  pruefe(await page.$eval(".fhm-seitentext", (a) => a.querySelector("h3").textContent === "Kapitel I: Aufbruch" && !!a.querySelector("blockquote")), "erste Seite mit Text");
  pruefe(await page.$eval(".fhm-panelkopf h2", (h) => h.textContent) === "Chronik der Sturmwacht", "Kopf zeigt den Journalnamen");
  await page.click('[data-seite="p2"]');
  pruefe(await page.$eval(".fhm-seitentext h3", (h) => h.textContent) === "Kapitel II: Der Pass", "Seitenwechsel");
  await page.waitForTimeout(600);
  if (FOTOS) await page.screenshot({ path: join(FOTOS, "test-journal.png") });
  await page.keyboard.press("Escape");
  pruefe(await page.$eval(".fhm-panel", (p) => p.hidden) && (await offen(page)), "Esc schließt erst das Lesefeld, das Menü bleibt");
  await page.click('.fhm-eintrag[data-art="journal"]');
  await page.waitForSelector(".fhm-panel:not([hidden])");
  await page.click('[data-aktion="journalOeffnen"]');
  pruefe(await zu(page) && (await page.evaluate(() => window.__geoeffnet.includes("journal"))), "„Im Journal öffnen“ schließt das Menü und öffnet das Journal");
  await page.close();
}

// --- Spielleitung: Anzeige-Regeln und Einstellungsfenster
{
  const page = await seite({ vorher: `game.user = game.users[0]; await game.settings.set("fantasy-hauptmenue", "konfiguration", { anzeigen: "spieler" });` });
  pruefe(!(await offen(page)), "„nur Spielern“: Spielleitung sieht es beim Start nicht");

  await page.evaluate(() => new window.__menues["fantasy-hauptmenue.gestalten"].type().render(true));
  await page.waitForSelector("#fantasy-hauptmenue-konfig .fhm-konfig-inhalt");
  pruefe(await page.$eval("#fantasy-hauptmenue-konfig", (f) => f.tagName === "FORM" && f.querySelectorAll(".fhm-eintraege li").length === 5), "Fenster mit fünf Vorgabe-Einträgen");
  pruefe(await page.$eval('#fantasy-hauptmenue-konfig select[name="anzeigen"]', (s) => s.value) === "spieler", "gespeicherter Wert vorbelegt");
  await page.click('#fantasy-hauptmenue-konfig [data-zug="neu"]');
  pruefe(await page.$$eval("#fantasy-hauptmenue-konfig .fhm-eintraege li", (l) => l.length) === 6, "Eintrag hinzufügen");
  await page.selectOption('#fantasy-hauptmenue-konfig select[name="e.5.art"]', "url");
  await page.waitForSelector('#fantasy-hauptmenue-konfig input[name="e.5.ziel"][placeholder^="https"]');
  await page.fill('#fantasy-hauptmenue-konfig input[name="e.5.ziel"]', "https://example.org/regeln");
  await page.fill('#fantasy-hauptmenue-konfig input[name="e.5.name"]', "Hausregeln");
  await page.click('#fantasy-hauptmenue-konfig [data-zug="hoch"][data-i="5"]');
  pruefe(await page.$eval('#fantasy-hauptmenue-konfig input[name="e.4.name"]', (i) => i.value) === "Hausregeln", "Eintrag nach oben verschieben behält Eingaben");
  await page.selectOption('#fantasy-hauptmenue-konfig select[name="anzeigen"]', "alle");
  await page.selectOption('#fantasy-hauptmenue-konfig select[name="effekt"]', "schnee");
  await page.fill('#fantasy-hauptmenue-konfig input[name="titel"]', "Das Erbe der Sturmwacht");
  await page.fill('#fantasy-hauptmenue-konfig input[type="color"]', "#ff8800");
  pruefe(await page.$eval('#fantasy-hauptmenue-konfig input[name="akzent"]', (i) => i.value) === "#ff8800", "Farbwähler füllt das Akzentfeld");
  await page.click('#fantasy-hauptmenue-konfig [data-datei="hintergrund"]');
  pruefe(await page.evaluate(() => window.__dateiwahl?.type) === "imagevideo", "Dateiwahl für Bild oder Video");

  await page.click('#fantasy-hauptmenue-konfig [data-knopf="vorschau"]');
  pruefe(await offen(page) && (await page.$eval(".fhm-titel", (e) => e.textContent)) === "Das Erbe der Sturmwacht", "Vorschau zeigt ungespeicherte Eingaben");
  pruefe((await eintraege(page)).includes("url"), "Vorschau mit neuem Eintrag");
  await page.keyboard.press("Escape");
  await zu(page);

  await page.click('#fantasy-hauptmenue-konfig [data-knopf="alle"]');
  const gespeichert = await page.evaluate(() => game.settings.get("fantasy-hauptmenue", "konfiguration"));
  pruefe(gespeichert.anzeigen === "alle" && gespeichert.effekt === "schnee" && gespeichert.akzent === "#ff8800" && gespeichert.eintraege[4].ziel === "https://example.org/regeln", "„Speichern und allen zeigen“ speichert");
  pruefe(await page.evaluate(() => window.__socket.gesendet.some(([n, d]) => n === "module.fantasy-hauptmenue" && d.aktion === "zeigen")), "… und sendet an alle");
  await page.click('#fantasy-hauptmenue-konfig [data-knopf="speichern"]');
  pruefe(!(await page.$("#fantasy-hauptmenue-konfig")), "Speichern schließt das Fenster");
  if (FOTOS) {
    await page.evaluate(() => new window.__menues["fantasy-hauptmenue.gestalten"].type().render(true));
    await page.waitForSelector("#fantasy-hauptmenue-konfig .fhm-konfig-inhalt");
  }
  await page.close();
}

// --- Überspringen, einmal pro Sitzung, Bewegung reduzieren, schmales Fenster
{
  const page = await seite({ vorher: `await game.settings.set("fantasy-hauptmenue", "ueberspringen", true);` });
  pruefe(!(await offen(page)), "„überspringen“ im Browser verhindert die Anzeige");
  await page.close();
  const p2 = await seite({ vorher: `sessionStorage.setItem("fantasy-hauptmenue.gezeigt", "1"); await game.settings.set("fantasy-hauptmenue", "konfiguration", { einmalProSitzung: true });` });
  pruefe(!(await offen(p2)), "einmal pro Sitzung: nach Neuladen nicht erneut");
  await p2.close();
  const p3 = await seite({ ruhig: true });
  pruefe(await p3.$eval("#fantasy-hauptmenue", (e) => e.classList.contains("fhm-ruhig")) && !(await p3.$(".fhm-kamerafahrt")), "Bewegung reduzieren: keine Kamerafahrt, ruhige Darstellung");
  await p3.close();
  const p4 = await seite({ breite: 390, hoehe: 800 });
  await p4.waitForTimeout(2600);
  // Hintergrund ist absichtlich größer skaliert und wird abgeschnitten; maßgeblich sind Seite und Inhaltsbereich
  const quer = await p4.evaluate(() => { const i = document.querySelector(".fhm-inhalt"); return document.documentElement.scrollWidth <= window.innerWidth && i.scrollWidth <= i.clientWidth + 1; });
  if (!quer) console.log(await p4.evaluate(() => { const i = document.querySelector(".fhm-inhalt"); return [document.documentElement.scrollWidth, i.scrollWidth, i.clientWidth, ...[...i.querySelectorAll("*")].filter((e) => e.getBoundingClientRect().right > i.getBoundingClientRect().right + 1).slice(0, 6).map((e) => `${e.tagName}.${e.getAttribute("class")} ${Math.round(e.getBoundingClientRect().right)}`)]; }));
  pruefe(quer, "schmales Fenster ohne waagerechtes Scrollen");
  if (FOTOS) await p4.screenshot({ path: join(FOTOS, "test-schmal.png") });
  await p4.close();
}

await browser.close();
pruefe(fehler.length === 0, `keine Seitenfehler (${fehler.length})`);
console.log(fehl ? `\n${fehl} Prüfung(en) fehlgeschlagen` : "\nalle Prüfungen bestanden");
process.exit(fehl ? 1 : 0);
