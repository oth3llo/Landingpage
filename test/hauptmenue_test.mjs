// Prüft das Fantasy-Hauptmenü gegen eine Foundry-Attrappe (Playwright).
// Aufruf:  node test/hauptmenue_test.mjs [Ordner für Bildschirmfotos]
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { dirname, join, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { vervollstaendigen, STANDARD, tippsAus, istVideo, wirksam, farben, stilFuerSystem, stilVon, themaVon, THEMEN } from "../module/konfiguration.mjs";
import { steckbrief } from "../module/akteure.mjs";

const HIER = dirname(fileURLToPath(import.meta.url));
const MODUL = join(HIER, "..");
const FOTOS = process.argv[2] ?? null;

let fehl = 0;
const pruefe = (bed, text) => { console.log(`${bed ? "ok  " : "FEHL"} ${text}`); if (!bed) fehl++; };

// ------------------------------------------------------------ ohne Browser
{
  const k = vervollstaendigen({ thema: "gibtsnicht", vignette: 300, akzent: "rot", eintraege: [{ art: "url", ziel: " https://x " }, { art: "quatsch" }, null] });
  pruefe(k.thema === "auto" && k.vignette === 100 && k.akzent === "", "unbekannte Werte fallen auf Vorgaben zurück");
  pruefe(k.eintraege.length === 1 && k.eintraege[0].ziel === "https://x" && k.eintraege[0].sichtbar === "alle" && k.eintraege[0].aktiv, "Einträge werden bereinigt");
  // Stil nach Systemkennung: Sonder-Designs, bekannte Systeme auf Basis-Designs, Rückfall Fantasy
  const erkannt = Object.fromEntries(["pf2e", "pf1", "midgard5-cmt", "dnd5e", "sfrpg", "sf2e", "alienrpg", "cyberpunk-red-core", "shadowrun6-eden", "CoC7", "vtm5e", "gibtsnicht", "", undefined].map((id) => [String(id), stilFuerSystem(id)]));
  pruefe(JSON.stringify(erkannt) === JSON.stringify({ pf2e: "pathfinder", pf1: "pathfinder", "midgard5-cmt": "midgard", dnd5e: "fantasy", sfrpg: "scifi", sf2e: "scifi", alienrpg: "scifi", "cyberpunk-red-core": "cyberpunk", "shadowrun6-eden": "cyberpunk", CoC7: "modern", vtm5e: "modern", gibtsnicht: "fantasy", "": "fantasy", undefined: "fantasy" }), `Systeme werden ihrem Stil zugeordnet (${JSON.stringify(erkannt)})`);
  globalThis.game = { system: { id: "cyberpunk-red-core" }, i18n: { lang: "de" } };
  const cp = vervollstaendigen({});
  pruefe(stilVon(cp) === "cyberpunk" && themaVon(cp) === "neon" && farben(cp).akzent === THEMEN.neon.akzent, "Automatik: Cyberpunk-System bekommt Cyberpunk-Stil und Neon-Thema");
  pruefe(stilVon({ ...cp, stil: "modern" }) === "modern" && themaVon({ ...cp, stil: "modern" }) === "grafit" && themaVon({ ...cp, thema: "frost" }) === "frost", "fester Stil und festes Thema gehen der Erkennung vor");
  pruefe(vervollstaendigen({ stil: "steampunk" }).stil === "auto", "unbekannter Stil fällt auf Automatik zurück");
  // dnd5e: Stufe als Zahl, Abstammung als Item „race“
  const item = (type, name) => ({ type, name });
  const d5 = steckbrief({ system: { details: { level: 4 }, attributes: { hp: { value: 21, max: 30 } } }, items: [item("race", "Halbling"), item("class", "Schurke")] });
  pruefe(d5.stufe === 4 && d5.abstammung === "Halbling" && d5.klasse === "Schurke" && d5.hp?.wert === 21 && d5.hp?.max === 30, "dnd5e: Stufe, Abstammung, Klasse und Trefferpunkte");
  delete globalThis.game;
  pruefe(vervollstaendigen(null).eintraege.length === STANDARD.eintraege.length, "leere Einstellung ergibt Vorgaben");
  const st = vervollstaendigen({ gewicht: "700", schriftStil: undefined }).schriftStil;
  pruefe(st.titel.gewicht === "700" && st.menue.gewicht === "" && st.titel.farbe === "", "frühere gemeinsame Schriftstärke wird zur Stärke des Titels");
  const st2 = vervollstaendigen({ gewicht: "700", schriftStil: { menue: { gewicht: "300", farbe: "#ff0000" }, karten: { gewicht: "dick", farbe: "rot" }, lese: { gewicht: "999", groesse: 900 }, unter: { kontur: { breite: 50, farbe: "x" }, schatten: { an: false, x: -99 } } } }).schriftStil;
  pruefe(st2.titel.gewicht === "" && st2.menue.gewicht === "300" && st2.menue.farbe === "#ff0000" && st2.karten.gewicht === "" && st2.karten.farbe === "", "Stärke und Farbe je Schrift, ungültige Werte verworfen");
  pruefe(st2.lese.gewicht === "900" && st2.lese.groesse === 300 && st2.unter.kontur.breite === 20 && st2.unter.kontur.farbe === "#120a05" && st2.unter.schatten.an === false && st2.unter.schatten.x === -40 && st2.titel.kontur === null, "stufenlose Werte begrenzt, ausgeschalteter Schatten behält seine Werte");
  pruefe(STANDARD.eintraege.map((e) => e.art).join() === "fortsetzen,gruppe,spalten,karte,personen,auftraege,einstellungen,abmelden", "Bereiche gehören zur Vorgabe");
  pruefe(tippsAus("a\n\n  b \r\n").join("|") === "a|b", "Tipps: eine Zeile je Tipp");
  pruefe(istVideo("x/hall.webm") && istVideo("a.MP4?v=2") && !istVideo("bild.webp"), "Videoerkennung an der Endung");
  const e = vervollstaendigen({ eintraege: [{ art: "journal", ziel: "x", ebene: 1 }, { art: "untermenue", ebene: 1 }, { art: "url", ziel: "y", ebene: 1 }, { art: "fortsetzen" }, { art: "einstellungen", ebene: 1 }] }).eintraege;
  pruefe(e.map((x) => x.ebene).join() === "0,0,1,0,0", "Einrückung nur direkt unter einem Untermenü, Untermenüs nie eingerückt");
  const akte = [{ name: "Der Dschungel", bild: "akt1.jpg", akzent: "#88cc44" }, { name: "Der Hafen", bild: "akt2.jpg", akzent: "falsch" }];
  const mitAkt = vervollstaendigen({ hintergrund: "allgemein.jpg", akte, aktuellerAkt: 1 });
  pruefe(wirksam(mitAkt).hintergrund === "akt2.jpg" && wirksam(mitAkt).untertitel === "Der Hafen" && mitAkt.akte[1].akzent === "", "laufender Akt: Bild und Name, ungültige Farbe verworfen");
  pruefe(farben(vervollstaendigen({ akte, aktuellerAkt: 0, akzent: "#000000" })).akzent === "#88cc44", "Farbe des Akts vor allgemeiner Akzentfarbe");
  pruefe(wirksam(vervollstaendigen({ untertitel: "Fest", akte, aktuellerAkt: 0 })).untertitel === "Fest", "eigener Untertitel bleibt");
  pruefe(vervollstaendigen({ akte, aktuellerAkt: 7 }).aktuellerAkt === 1 && vervollstaendigen({ akte: [], aktuellerAkt: 3 }).aktuellerAkt === -1, "Aktnummer wird begrenzt");
  pruefe(wirksam(vervollstaendigen({ hintergrund: "allgemein.jpg", akte, aktuellerAkt: -1 })).hintergrund === "allgemein.jpg", "ohne laufenden Akt der allgemeine Hintergrund");
  const aus = wirksam(vervollstaendigen({ titel: "Welt", titelAusAkt: true, obertitel: "Zeit der Asche · Kapitel {nr}", untertitel: "Band {roem}", akte, aktuellerAkt: 1 }));
  pruefe(aus.titel === "Der Hafen" && aus.obertitel === "Zeit der Asche · Kapitel 2" && aus.untertitel === "Band II", "Titel aus dem Akt, {nr} und {roem}");
  pruefe(wirksam(vervollstaendigen({ titelAusAkt: true, akte, aktuellerAkt: 0 })).untertitel === "", "Aktname nicht doppelt als Untertitel");
  pruefe(wirksam(vervollstaendigen({ titel: "Welt", titelAusAkt: true, obertitel: "Teil {nr}", akte: [] })).titel === "Welt" && wirksam(vervollstaendigen({ obertitel: "Teil {nr}" })).obertitel === "Teil", "ohne Akt: eigener Titel, Platzhalter leer");
  pruefe(vervollstaendigen({ position: "leiste", gewicht: 300, oberflaeche: "quatsch" }).gewicht === "300" && vervollstaendigen({ oberflaeche: "quatsch" }).oberflaeche === "verdecken", "Schriftstärke als Text, unbekannte Oberfläche fällt zurück");
}

{
  const m = JSON.parse(readFileSync(join(MODUL, "module.json"), "utf8"));
  const pack = m.packs?.find((p) => p.name === "makros");
  pruefe(pack?.type === "Macro" && existsSync(join(MODUL, pack.path, "CURRENT")), "Makro-Kompendium im Manifest und gebaut");
  const quellen = readdirSync(join(MODUL, "packs-quelle", "makros")).map((f) => JSON.parse(readFileSync(join(MODUL, "packs-quelle", "makros", f), "utf8")));
  pruefe(quellen.length === 8 && quellen.every((q) => q._id.length === 16 && q._key === `!macros!${q._id}` && q.type === "script"), "Makroquellen gültig (IDs, Schlüssel, Skript)");
  pruefe(quellen.every((q) => { try { new Function(`return (async () => { ${q.command} })`); return true; } catch { return false; } }), "Makrocode ist gültiges JavaScript");
}

// ------------------------------------------------------------ Browser
// Im Einstellungsfenster alle Reiter zugleich zeigen (für Tests, die Felder aus mehreren Reitern bedienen)
const alleReiter = (page) => page.addStyleTag({ content: "#fantasy-hauptmenue-konfig :is(.fhm-reiterseite, .fhm-element)[hidden] { display: flex !important; }" });

// Lage eines Kartentexts in Prozent der Karte und ob der Text ganz in seiner Fläche liegt
const kartenLage = (page, sel) => page.$eval(".fhm-karte", (karte, sel) => {
  const k = karte.getBoundingClientRect(), e = karte.querySelector(sel), r = e.getBoundingClientRect();
  const bereich = document.createRange(); bereich.selectNodeContents(e); const t = bereich.getBoundingClientRect();
  return { oben: (r.top - k.top) / k.height * 100, unten: (r.bottom - k.top) / k.height * 100, mitte: ((t.top + t.bottom) / 2 - k.top) / k.height * 100,
    groesse: parseFloat(getComputedStyle(e).fontSize), text: e.textContent, drin: t.top >= r.top - 1 && t.bottom <= r.bottom + 1 && t.left >= r.left - 1 && t.right <= r.right + 1 };
}, sel);

import { browser, fehler, seite } from "./umgebung.mjs";

const eintraege = (page) => page.$$eval("#fantasy-hauptmenue .fhm-eintrag", (l) => l.map((b) => b.dataset.art));
const offen = (page) => page.evaluate(() => !!document.getElementById("fantasy-hauptmenue"));
const zu = (page) => page.waitForFunction(() => !document.getElementById("fantasy-hauptmenue"), null, { timeout: 3000 }).then(() => true, () => false);

// --- Spieler mit Charakter, Einträge wie in älteren Welten (Charakter, Journal ohne Ziel)
{
  const page = await seite({ vorher: `await game.settings.set("fantasy-hauptmenue", "konfiguration", { eintraege: [{ art: "fortsetzen" }, { art: "charakter" }, { art: "journal" }, { art: "einstellungen" }, { art: "abmelden" }] });` });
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
  pruefe(gruppe.join("|") === "Ailinn Sturmfeder:fhm-da|Borin Eisenfaust:fhm-fort", "Gruppe ohne Festlegung: nur zugewiesene Charaktere, keine Konten wie Spielbrett");
  pruefe(await page.$eval(".fhm-info", (e) => e.textContent) === "Die Sturmwacht · Pathfinder Second Edition 7.0.0", "Fußzeile mit Welt und System");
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
  await page.waitForTimeout(800);
  pruefe(await offen(page) && (await page.evaluate(() => window.__geoeffnet.includes("bogen:ailinn"))), "Charakter: Bogen öffnet über der Startseite, die offen bleibt");

  // Esc verlässt die Startseite nicht, sondern bleibt bei Foundry; Umschalt+M schließt für Spieler nicht
  await page.evaluate(() => { window.__escFoundry = 0; window.addEventListener("keydown", (e) => { if (e.key === "Escape") window.__escFoundry++; }); });
  await page.keyboard.press("Escape");
  await page.waitForTimeout(800);
  pruefe(await offen(page) && (await page.evaluate(() => window.__escFoundry)) === 1, "Esc schließt die Startseite nicht und erreicht Foundry");
  await page.evaluate(() => window.__tasten["fantasy-hauptmenue.umschalten"].onDown());
  await page.waitForTimeout(800);
  pruefe(await offen(page), "Umschalt+M schließt für Spieler nicht");

  // Einstellungen, Gruppenmitglied, Fortsetzen
  await page.click('.fhm-eintrag[data-art="einstellungen"]');
  pruefe(await offen(page) && (await page.evaluate(() => window.__geoeffnet.includes("einstellungen"))), "Einstellungen öffnen über der Startseite");
  await page.click('.fhm-mitglied[data-akteur="Actor.borin"]');
  pruefe(await page.evaluate(() => window.__geoeffnet.includes("bild:Borin Eisenfaust")), "Klick auf fremden Charakter ohne Leserecht: nur das Bild");
  await page.click('.fhm-eintrag[data-art="fortsetzen"]');
  pruefe(await zu(page), "nur „Fortsetzen“ verlässt die Startseite");
  await page.evaluate(() => window.__tasten["fantasy-hauptmenue.umschalten"].onDown());
  pruefe(await offen(page), "Umschalt+M öffnet erneut");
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
    ...STANDARD, journalAnzeige: "menue", thema: "karmesin", position: "mitte", effekt: "gluehwuermchen", hintergrund: "welt/hallen.webm", musik: "musik/thema.ogg",
    untertitel: "Ein Midgard-Abenteuer", ankuendigung: "Nächste Sitzung: Freitag, 19 Uhr\nTreffpunkt: Corrinis", tipps: "Ein Zwerg vergisst nie eine Schuld.\nRast an einem Feuer, wenn du kannst.",
    eintraege: [{ art: "fortsetzen" }, { art: "charakter" }, { art: "journal", ziel: "JournalEntry.chronik" }, { art: "einstellungen" }, { art: "abmelden" }, { art: "szene", name: "Weltkarte", ziel: "Scene.karte", sichtbar: "sl", aktiv: true }],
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
  pruefe(await offen(page) && (await page.evaluate(() => window.__geoeffnet.includes("journal"))), "„Im Journal öffnen“ öffnet das Journal über der Startseite");
  await page.close();
}

// --- Gruppe aus Akteuren, Gruppen-Untermenü, Journal als Fenster, Vollbild unter Foundrys Fenstern
{
  const k = { ...STANDARD, gruppe: ["Actor.ailinn", "Actor.haendler", "Actor.schurke", "Actor.gibtsnicht"],
    eintraege: [{ art: "fortsetzen" }, { art: "gruppe" }, { art: "journal", ziel: "JournalEntry.chronik.JournalEntryPage.p2" }, { art: "akteur", name: "Gegenspieler", ziel: "Actor.schurke" }] };
  const page = await seite({ vorher: `window.__oberflaecheBauen(); await game.settings.set("fantasy-hauptmenue", "konfiguration", ${JSON.stringify(k)});` });
  const lage = await page.evaluate(() => { const w = document.getElementById("fantasy-hauptmenue"); return [w.previousElementSibling?.id, w.style.zIndex]; });
  pruefe(lage[0] === "interface" && lage[1] === "30", "Vollbild: direkt hinter #interface, gleiche Stapelhöhe (Fenster liegen darüber)");
  const mitglieder = await page.$$eval(".fhm-gruppe li", (l) => l.map((li) => `${li.querySelector("b").textContent}:${li.className}:${li.querySelector("small").textContent}`));
  pruefe(mitglieder.join("|") === "Ailinn Sturmfeder:fhm-da:Jana|Händler Ostrich:fhm-nsc:NSC|Die Maske:fhm-nsc:NSC", "Gruppe aus festgelegten Akteuren in Reihenfolge, NSCs gekennzeichnet, Unbekanntes entfällt");
  await page.waitForTimeout(2600);
  await page.click('.fhm-mitglied[data-akteur="Actor.schurke"]');
  pruefe(await page.evaluate(() => window.__geoeffnet.includes("bild:Die Maske") && !window.__geoeffnet.includes("bogen:schurke")), "ohne Leserecht nur das Bild");
  await page.click('.fhm-mitglied[data-akteur="Actor.haendler"]');
  pruefe(await page.evaluate(() => window.__geoeffnet.includes("bogen:haendler")), "mit Leserecht der Bogen des NSC");
  await page.click('.fhm-eintrag[data-art="journal"]');
  pruefe(await offen(page) && (await page.evaluate(() => window.__geoeffnet.includes("journal:p2"))) && (await page.$eval(".fhm-panel", (p) => p.hidden)), "Journal als Foundry-Fenster auf der verknüpften Seite, kein Lesefeld");
  await page.click('.fhm-eintrag[data-art="akteur"]');
  pruefe(await page.evaluate(() => window.__geoeffnet.filter((x) => x === "bild:Die Maske").length === 2), "Eintrag „Akteur anzeigen“ beachtet die Rechte");
  await page.close();

  const p2 = await seite({ vorher: `game.user = game.users.find((u) => u.id === "tisch"); await game.settings.set("fantasy-hauptmenue", "konfiguration", { ausgenommen: ["tisch"] });` });
  pruefe(!(await offen(p2)), "Anzeigekonto: Startseite erscheint nicht von selbst");
  await p2.evaluate(() => window.__socket.hoerer["module.fantasy-hauptmenue"]({ aktion: "zeigen" }));
  pruefe(!(await offen(p2)), "… auch nicht über „allen zeigen“");
  await p2.close();
}

// --- Bereiche: Gruppe, Lore, Weltkarte, Wichtige Personen, Quests, Notizen
{
  const k = { ...STANDARD, position: "leiste", oberflaeche: "sichtbar", gruppeZeigen: false, gruppe: ["Actor.ailinn", "Actor.borin"],
    personen: [{ uuid: "Actor.haendler", kategorie: 0, status: "lebt", beziehung: "freundlich", sichtbar: true }, { uuid: "Actor.schurke", kategorie: 1, status: "unbekannt", beziehung: "feindlich", sichtbar: false }],
    notizJournal: "JournalEntry.notizen",
    eintraege: [{ art: "fortsetzen" }, { art: "gruppe" }, { art: "spalten", ziel: "JournalEntry.konzepte JournalEntry.orgs JournalEntry.ereignisse" }, { art: "karte", ziel: "/icons/karte.svg" }, { art: "personen" }, { art: "auftraege", ziel: "JournalEntry.quests" }] };
  const vorher = `window.__oberflaecheBauen(); await game.settings.set("fantasy-hauptmenue", "konfiguration", ${JSON.stringify(k)});`;
  const page = await seite({ vorher, breite: 1920, hoehe: 1080 });
  await page.waitForTimeout(1500);

  // Gruppe
  await page.click('.fhm-eintrag[data-art="gruppe"]');
  await page.waitForSelector(".fhm-karte");
  const karten = await page.$$eval(".fhm-karte", (l) => l.map((c) => [c.querySelector("h3").textContent, c.querySelector(".fhm-stufe span")?.textContent, c.querySelector(".fhm-herkunft").textContent, c.querySelector(".fhm-tp span")?.textContent, c.classList.contains("fhm-eigen")].join("|")));
  pruefe(karten.join(" / ") === "Ailinn Sturmfeder|6|Elfe · Klerikerin|54 / 78|true / Borin Eisenfaust|6|Zwerg · Kämpfer|90 / 90|false", "Gruppe: Karten mit Stufe, Abstammung, Klasse, Trefferpunkten; eigener Charakter erkannt");
  pruefe(new Set(await page.$$eval(".fhm-menue li", (l) => l.map((li) => li.offsetTop))).size === 1, "Leiste bleibt bei sechs Einträgen einzeilig");
  await page.waitForTimeout(900);
  const herkunftP = await kartenLage(page, ".fhm-herkunft");
  const siegelP = await kartenLage(page, ".fhm-stufe span");
  pruefe(siegelP.text === "6" && Math.abs(siegelP.mitte - 933 / 15.36) < 0.8 && siegelP.groesse >= 16, `Pathfinder: Stufe als Zahl im Siegel (Mitte ${siegelP.mitte.toFixed(1)} %)`);
  // aggressives System-CSS wie in PF2e: Knöpfe müssen trotzdem genau in ihren Feldern sitzen
  await page.addStyleTag({ content: "button { display: flex; justify-content: flex-start; text-align: left; gap: 2px; width: auto; min-width: 200px; margin: 0 8px; padding: 0 24px; flex: 1 0 auto; }" });
  await page.waitForTimeout(200);
  const knoepfe = await page.$eval(".fhm-karte", (karte) => { const k = karte.getBoundingClientRect(), f = karte.querySelector(".fhm-karte-knoepfe").getBoundingClientRect();
    return [...karte.querySelectorAll(".fhm-karte-knoepfe button")].map((b) => { const r = b.getBoundingClientRect(); const ico = b.querySelector("i").getBoundingClientRect(), txt = b.querySelector("span").getBoundingClientRect();
      const inhaltMitte = (ico.left + txt.right) / 2, knopfMitte = (r.left + r.right) / 2;
      return { l: (r.left - k.left) / k.width * 1024, r: (r.right - k.left) / k.width * 1024, drin: r.left >= f.left - 1 && r.right <= f.right + 1, mittig: Math.abs(inhaltMitte - knopfMitte) < 3 }; }); });
  pruefe(knoepfe.length === 2 && knoepfe.every((b) => b.drin && b.mittig) && Math.abs(knoepfe[0].l - 81) < 6 && Math.abs(knoepfe[1].r - 941) < 6, `Knöpfe sitzen auch mit Foundrys Knopfregeln mittig in den blauen Feldern (${knoepfe.map((b) => `${b.l.toFixed(0)}–${b.r.toFixed(0)}`).join(", ")})`);
  const fensterP = await kartenLage(page, ".fhm-karte-fenster");
  pruefe(Math.abs(fensterP.oben - 298 / 15.36) < 0.5 && Math.abs(fensterP.unten - 918 / 15.36) < 0.5, `Porträt sitzt im Fenster des Rahmens (${fensterP.oben.toFixed(1)}–${fensterP.unten.toFixed(1)} %)`);
  pruefe(herkunftP.text === "Elfe · Klerikerin" && Math.abs(herkunftP.oben - 1049 / 15.36) < 0.5 && herkunftP.drin, "Pathfinder: Abstammung und Klasse in der breiten Platte darunter");
  pruefe(await page.evaluate(async () => { const b = getComputedStyle(document.querySelector(".fhm-karte-innen"), "::before").backgroundImage; const u = b.match(/url\("?([^")]+)"?\)/)?.[1]; return !!u && u.endsWith("grafiken/pathfinder/karte.webp") && (await fetch(u)).ok; }), "Pathfinder: gemalter Kartenrahmen wird geladen");
  pruefe(await page.$eval(".fhm-eintrag.fhm-aktiv", (b) => b.dataset.art) === "gruppe" && !(await page.$eval(".fhm-heim", (b) => b.hidden)), "aktiver Eintrag markiert, „Zurück (Home)“ sichtbar");
  pruefe(await page.$$eval(".fhm-karte-knoepfe button[data-bereich-aktion=bogen] span", (l) => l.map((e) => e.textContent).join()) === "Bearbeiten,Bogen", "eigener Bogen „Bearbeiten“, fremder „Bogen“");
  await page.waitForTimeout(1200);
  if (FOTOS) await page.screenshot({ path: join(FOTOS, "test-bereich-gruppe.png") });
  await page.click('.fhm-karte:nth-child(2) [data-bereich-aktion="bogen"]');
  pruefe(await offen(page) && (await page.evaluate(() => window.__geoeffnet.includes("bild:Borin Eisenfaust"))), "fremder Bogen ohne Leserecht: Bild, Startseite bleibt");

  // Notizen
  await page.click('.fhm-karte:nth-child(2) [data-bereich-aktion="notizen"]');
  await page.waitForSelector(".fhm-leser textarea.fhm-notiz");
  await page.fill(".fhm-leser textarea.fhm-notiz", "Schuldet uns 20 Gold.");
  await page.waitForFunction(() => document.querySelector(".fhm-notiz-stand")?.textContent === "Gespeichert.");
  pruefe(await page.evaluate(() => game.user.flags["fantasy-hauptmenue"]?.notizen?.Actor_borin) === "Schuldet uns 20 Gold.", "Notiz am eigenen Benutzer gespeichert (Schlüssel ohne Punkte)");
  if (FOTOS) await page.screenshot({ path: join(FOTOS, "test-bereich-notiz.png") });
  await page.keyboard.press("Escape");
  pruefe(!(await page.$(".fhm-leser")) && (await page.$(".fhm-karte")), "Esc schließt erst das Lesefenster, der Bereich bleibt");
  await page.waitForTimeout(400);
  pruefe(await page.$eval('.fhm-karte:nth-child(2) [data-bereich-aktion="notizen"]', (b) => b.classList.contains("fhm-hat-notiz")), "Karte zeigt vorhandene Notiz an");
  await page.evaluate(() => { window.__benutzerSperre = true; });
  await page.click('.fhm-karte:nth-child(1) [data-bereich-aktion="notizen"]');
  await page.fill(".fhm-leser textarea.fhm-notiz", "Lokal.");
  await page.waitForFunction(() => document.querySelector(".fhm-notiz-stand")?.textContent === "Nur in diesem Browser gespeichert.");
  pruefe(true, "ohne Schreibrecht am Benutzer: Notiz im Browser");
  await page.evaluate(() => { window.__benutzerSperre = false; });
  await page.click(".fhm-leser-zu");

  // Lore
  await page.click('.fhm-eintrag[data-art="spalten"]');
  await page.waitForSelector(".fhm-spalte");
  const spalten = await page.$$eval(".fhm-spalte", (l) => l.map((sp) => `${sp.querySelector("h3").textContent}:${[...sp.querySelectorAll("li")].map((li) => li.textContent).join("+") || sp.querySelector(".fhm-spalte-leer")?.textContent}`));
  pruefe(spalten.join(" | ") === "Konzepte:Die Ascheklauen | Organisationen:Noch nichts bekannt. | Ereignisse:Der Brand von Breachill", "Lore: Journale als Spalten, nur freigegebene Seiten, leere Spalte mit Hinweis");
  await page.click('.fhm-spalte button[data-uuid="JournalEntry.konzepte.JournalEntryPage.k1"]');
  await page.waitForSelector(".fhm-leser .fhm-text p");
  pruefe(await page.$eval(".fhm-leser h2", (h) => h.textContent) === "Die Ascheklauen" && (await page.$eval(".fhm-leser .fhm-text", (d) => d.textContent)).includes("Feuer"), "Lore-Seite im Lesefenster der Startseite");
  if (FOTOS) { await page.waitForTimeout(400); await page.screenshot({ path: join(FOTOS, "test-bereich-lore.png") }); }
  await page.click('.fhm-leser [data-bereich-aktion="journal"]');
  pruefe(await page.evaluate(() => window.__geoeffnet.includes("journal:k1")), "„Im Journal öffnen“ aus dem Lesefenster");
  await page.click(".fhm-leser-zu");
  // Spielleitung gibt eine Seite frei: Spalte aktualisiert sich von selbst
  await page.evaluate(async () => {
    const p = await fromUuid("JournalEntry.konzepte.JournalEntryPage.k2");
    p.testUserPermission = () => true;
    Hooks.callAll("updateJournalEntryPage", p);
  });
  await page.waitForFunction(() => [...document.querySelectorAll(".fhm-spalte li")].some((li) => li.textContent === "Das Geheimnis von Dahak"));
  pruefe(true, "freigegebene Seite erscheint ohne Neuladen");

  // Weltkarte
  await page.click('.fhm-eintrag[data-art="karte"]');
  await page.waitForSelector(".fhm-landkarte-bild");
  await page.waitForTimeout(300);
  const vorZoom = await page.$eval(".fhm-landkarte-bild", (i) => i.style.transform);
  await page.click('.fhm-landkarte-knoepfe button[title="Näher heran"]');
  const nachZoom = await page.$eval(".fhm-landkarte-bild", (i) => i.style.transform);
  pruefe(vorZoom.includes("scale") && vorZoom !== nachZoom, "Weltkarte eingepasst und zoombar");
  const box = await page.$eval(".fhm-landkarte-rahmen", (r) => { const b = r.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; });
  await page.mouse.move(box.x, box.y); await page.mouse.down(); await page.mouse.move(box.x + 120, box.y + 40); await page.mouse.up();
  pruefe(await page.$eval(".fhm-landkarte-bild", (i) => i.style.transform) !== nachZoom, "Weltkarte lässt sich ziehen");

  // Wichtige Personen (Spieler: verborgene erscheinen nicht)
  await page.click('.fhm-eintrag[data-art="personen"]');
  await page.waitForSelector(".fhm-person");
  pruefe(await page.$$eval(".fhm-person .fhm-person-name", (l) => l.map((e) => e.textContent).join()) === "Händler Ostrich" && (await page.$$eval(".fhm-personen-kategorien button", (l) => l.map((b) => b.textContent).join())) === "Wichtige NSCs", "Personen: nur sichtbare, nur belegte Kategorien");
  pruefe(await page.$eval(".fhm-person .fhm-zeichen.fhm-status-lebt", (b) => b.disabled) && (await page.$$(".fhm-person [data-bereich-aktion=person-sichtbar]")).length === 0, "Spieler können Status nicht ändern");
  await page.click(".fhm-person-bild");
  await page.waitForSelector(".fhm-leser .fhm-person-daten");
  pruefe(await page.$eval(".fhm-leser .fhm-person-daten", (u) => u.textContent) === "lebtfreundlich" && (await page.$eval(".fhm-leser .fhm-notizblock h3", (h) => h.textContent)) === "Notizen der Gruppe", "Personendetail: Status, Beziehung, Notizen der Gruppe (NSC)");
  await page.fill(".fhm-leser textarea.fhm-gruppennotiz", "Verkauft gestohlene Ware.\nNicht trauen.");
  await page.waitForFunction(() => document.querySelector(".fhm-notiz-stand")?.textContent === "Für die Gruppe gespeichert.");
  const gn = await page.evaluate(async () => { const j = await fromUuid("JournalEntry.notizen"); const p = j.pages[0]; return [j.pages.length, p.name, p.flags["fantasy-hauptmenue"].akteur, p.flags["fantasy-hauptmenue"].notiz, p.text.content]; });
  pruefe(gn[0] === 1 && gn[1] === "Händler Ostrich" && gn[2] === "Actor.haendler" && gn[3] === "Verkauft gestohlene Ware.\nNicht trauen." && gn[4] === "<p>Verkauft gestohlene Ware.</p><p>Nicht trauen.</p>", "Gruppennotiz als Journalseite je NSC (mit lesbarem Text)");
  await page.fill(".fhm-leser textarea.fhm-gruppennotiz", "Verkauft gestohlene Ware.");
  await page.waitForFunction(async () => (await fromUuid("JournalEntry.notizen")).pages[0].flags["fantasy-hauptmenue"].notiz === "Verkauft gestohlene Ware.");
  pruefe(await page.evaluate(async () => (await fromUuid("JournalEntry.notizen")).pages.length) === 1, "weitere Änderung aktualisiert dieselbe Seite");
  pruefe(await page.evaluate(() => !game.user.flags["fantasy-hauptmenue"]?.notizen?.Actor_haendler), "NSC-Notiz landet nicht am Benutzer");
  await page.click(".fhm-leser-zu");

  // Quests
  await page.click('.fhm-eintrag[data-art="auftraege"]');
  await page.waitForSelector(".fhm-auftraege");
  pruefe(await page.$$eval(".fhm-auftrag h4", (l) => l.map((h) => h.textContent).join()) === "Die Zitadelle säubern,Ohne Status"
    && (await page.$$eval(".fhm-auftraege-kopf nav b", (l) => l.map((b) => b.textContent).join())) === "2,1,0", "Quests: offene Aufträge (ohne Status zählt als offen), Zähler je Status");
  if (FOTOS) { await page.waitForTimeout(500); await page.screenshot({ path: join(FOTOS, "test-bereich-quests.png") }); }
  await page.click(".fhm-auftrag");
  await page.click('.fhm-leser [data-bereich-aktion="quest-status"][data-status="erledigt"]');
  await page.waitForFunction(() => document.querySelector('.fhm-auftraege-kopf nav button[aria-pressed="true"]')?.dataset.filter === "erledigt");
  pruefe(await page.$$eval(".fhm-auftrag h4", (l) => l.map((h) => h.textContent).join()) === "Die Zitadelle säubern,Warbal finden", "Quest als erledigt markiert, Ansicht wechselt");
  await page.click('.fhm-auftraege [data-bereich-aktion="quest-neu"]');
  await page.waitForFunction(() => window.__geoeffnet.some((x) => x.startsWith("seite:neu")));
  pruefe(await page.$$eval(".fhm-auftrag h4", (l) => l.map((h) => h.textContent).join()).then((t) => t.includes("Neuer Auftrag")), "Neuer Auftrag angelegt und zum Bearbeiten geöffnet");

  await page.click(".fhm-heim");
  pruefe(await page.$eval(".fhm-panel", (p) => p.hidden) && !(await page.$(".fhm-eintrag.fhm-aktiv")) && (await offen(page)), "„Zurück (Home)“ schließt den Bereich");
  pruefe(await page.$eval(".fhm-zu", (b) => getComputedStyle(b).display) === "none", "ohne offenen Bereich kein X");
  await page.click('.fhm-eintrag[data-art="gruppe"]');
  pruefe(await page.$eval(".fhm-zu", (b) => getComputedStyle(b).display !== "none" && b.title === "Bereich schließen"), "X erscheint mit dem Bereich");
  await page.click(".fhm-zu");
  pruefe(await page.$eval(".fhm-panel", (p) => p.hidden) && (await offen(page)) && (await page.$eval(".fhm-zu", (b) => getComputedStyle(b).display)) === "none", "X schließt den Bereich, die Startseite bleibt");
  await page.click('.fhm-eintrag[data-art="fortsetzen"]');
  pruefe(await zu(page), "Startseite verlässt man über „Fortsetzen“");

  // Pause: Startseite springt auf und schließt sich nach der Pause wieder
  await page.evaluate(() => Hooks.callAll("pauseGame", true, {}));
  pruefe(await offen(page), "Pause öffnet die Startseite (Spieler)");
  await page.evaluate(() => Hooks.callAll("pauseGame", false, {}));
  pruefe(await zu(page), "Ende der Pause schließt eine durch die Pause geöffnete Startseite");
  await page.evaluate(() => game.modules.get("fantasy-hauptmenue").api.oeffnen());
  await page.evaluate(() => Hooks.callAll("pauseGame", false, {}));
  await page.waitForTimeout(900);
  pruefe(await offen(page), "von Hand geöffnete Startseite bleibt nach Pausenende offen");
  await page.close();

  // Spielleitung: verborgene Personen sehen, Status per Klick ändern
  const sl = await seite({ vorher: `game.user = game.users[0]; ${vorher}`, breite: 1920, hoehe: 1080 });
  await sl.evaluate(async () => { const m = await import("/modules/fantasy-hauptmenue/module/menue.mjs"); await m.schliessen(); Hooks.callAll("pauseGame", true, {}); });
  await sl.waitForTimeout(300);
  pruefe(!(await offen(sl)), "Pause: Spielleitung bekommt die Startseite standardmäßig nicht");
  await sl.evaluate(() => game.modules.get("fantasy-hauptmenue").api.oeffnen());
  await sl.click('.fhm-eintrag[data-art="personen"]');
  await sl.waitForSelector(".fhm-person");
  pruefe((await sl.$$eval(".fhm-personen-kategorien button", (l) => l.length)) === 2, "Spielleitung sieht auch Kategorien mit verborgenen Personen");
  await sl.click('.fhm-personen-kategorien button[data-kategorie="1"]');
  await sl.waitForSelector(".fhm-person.fhm-verborgen");
  await sl.click('.fhm-person [data-bereich-aktion="person-status"]');
  await sl.waitForSelector(".fhm-person .fhm-status-lebt");
  await sl.click('.fhm-person [data-bereich-aktion="person-sichtbar"]');
  await sl.waitForSelector(".fhm-person:not(.fhm-verborgen)");
  const gesp = await sl.evaluate(() => game.settings.get("fantasy-hauptmenue", "konfiguration").personen[1]);
  pruefe(gesp.status === "lebt" && gesp.sichtbar === true, "Status-Klick (unbekannt → lebt) und Freigabe werden gespeichert");
  if (FOTOS) { await sl.waitForTimeout(500); await sl.screenshot({ path: join(FOTOS, "test-bereich-personen.png") }); }
  await sl.close();
}

// --- Einmalige Ergänzung älterer Einstellungen um die Bereiche (nur Spielleitung)
{
  const alt = `await game.settings.set("fantasy-hauptmenue", "konfiguration", { titel: "Alt", eintraege: [{ art: "fortsetzen" }, { art: "charakter" }, { art: "journal" }, { art: "einstellungen" }, { art: "abmelden" }] });`;
  const sl = await seite({ vorher: `game.user = game.users[0]; ${alt}` });
  const k = await sl.evaluate(() => game.settings.get("fantasy-hauptmenue", "konfiguration"));
  pruefe(k.stand === 2 && k.titel === "Alt" && k.eintraege.map((e) => e.art).join() === "fortsetzen,gruppe,spalten,karte,personen,auftraege,charakter,journal,einstellungen,abmelden", "ältere Einstellung: Bereiche nach „Fortsetzen“ ergänzt, Rest unverändert");
  pruefe((await eintraege(sl)).includes("gruppe") && (await eintraege(sl)).includes("personen"), "Gruppe und Wichtige Personen erscheinen danach im Menü");
  await sl.evaluate(async () => { const k = game.settings.get("fantasy-hauptmenue", "konfiguration"); k.eintraege = k.eintraege.filter((e) => e.art !== "personen"); await game.settings.set("fantasy-hauptmenue", "konfiguration", k); });
  await sl.close();
  const sp = await seite({ vorher: `${alt}` });
  pruefe(!(await sp.evaluate(() => game.settings.get("fantasy-hauptmenue", "konfiguration").stand)), "Spieler schreiben keine Einstellungen");
  await sp.close();
}

// --- Stil nach Spielsystem: Midgard erkannt, Begriffe, Schriften, Grad, LP und AP
{
  const vorher = `
    game.system = { id: "midgard5-cmt", title: "Midgard 5", version: "0.9.7" };
    const m = (id, name, besitzer, sys) => ({ id, uuid: "Actor." + id, documentName: "Actor", name, img: "icons/svg/mystery-man.svg", ownership: { [besitzer]: 3 },
      testUserPermission(u, s) { return u.isGM || (this.ownership[u.id] ?? 0) >= (s === "OWNER" ? 3 : 1); }, sheet: { render() {} }, items: { find: () => null }, system: sys });
    const akteure = { "Actor.gwen": m("gwen", "Gwen ap Ruadh", "a", { grad: 4, rasse: "Mensch", typName: "Barde", lp: { wert: 11, max: 14 }, ap: { wert: 20, max: 31 } }) };
    const altS = window.fromUuidSync, altA = window.fromUuid;
    window.fromUuidSync = (u) => akteure[u] ?? altS(u); window.fromUuid = async (u) => akteure[u] ?? altA(u);
    await game.settings.set("fantasy-hauptmenue", "konfiguration", { position: "leiste", gruppe: ["Actor.gwen"], eintraege: [{ art: "fortsetzen" }, { art: "gruppe" }, { art: "spalten", ziel: "JournalEntry.konzepte" }, { art: "auftraege", ziel: "JournalEntry.quests" }] });`;
  const page = await seite({ vorher, breite: 1600, hoehe: 900 });
  const wurzel = await page.$eval("#fantasy-hauptmenue", (w) => ({ midgard: w.classList.contains("fhm-stil-midgard"), schrift: w.style.getPropertyValue("--fhm-schrift"), marke: w.style.getPropertyValue("--fhm-tag-schrift") }));
  pruefe(wurzel.midgard && wurzel.schrift.startsWith('"Belwe"') && wurzel.schrift.includes('"Alegreya SC"') && wurzel.marke.includes("Alegreya SC"), "Midgard-System erkannt: Belwe, falls vorhanden, sonst Alegreya SC");
  pruefe((await page.$$eval(".fhm-eintrag .fhm-text", (l) => l.map((e) => e.textContent).join())) === "Abenteuer fortsetzen,Gruppe,Weltwissen,Aufträge", "Midgard-Begriffe: Weltwissen, Aufträge");
  await page.click('.fhm-eintrag[data-art="gruppe"]');
  await page.waitForSelector(".fhm-karte");
  const karte = await page.$eval(".fhm-karte", (c) => ({ grad: c.querySelector(".fhm-stufe").dataset.titel + " " + c.querySelector(".fhm-stufe span").textContent, herkunft: c.querySelector(".fhm-herkunft").textContent, leisten: [...c.querySelectorAll(".fhm-tp span")].map((e) => e.textContent).join(" | ") }));
  pruefe(karte.grad === "Grad 4" && karte.herkunft === "Mensch · Barde" && karte.leisten === "LP 11 / 14 | AP 20 / 31", "Midgard-Karte: Grad, Rasse und Typ, LP und AP");
  const schriftGeladen = await page.evaluate(async () => { await document.fonts.load('700 20px "Alegreya SC"'); return document.fonts.check('700 20px "Alegreya SC"'); });
  pruefe(schriftGeladen, "mitgelieferte Schrift Alegreya SC lädt");
  await page.waitForTimeout(1200); // Einblenden (mit Kippung) abwarten
  const rahmen = await page.evaluate(async () => {
    const innen = document.querySelector(".fhm-karte-innen");
    const bild = getComputedStyle(innen, "::before").backgroundImage;
    const url = bild.match(/url\("?([^")]+)"?\)/)?.[1];
    const antwort = url ? await fetch(url) : null;
    const k = document.querySelector(".fhm-karte").getBoundingClientRect();
    return { grafik: document.getElementById("fantasy-hauptmenue").classList.contains("fhm-kartengrafik"), url, ok: antwort?.ok, verhaeltnis: k.width / k.height };
  });
  pruefe(rahmen.grafik && rahmen.url?.endsWith("grafiken/midgard/karte.webp") && rahmen.ok, "Midgard: gemalter Kartenrahmen wird geladen");
  pruefe(Math.abs(rahmen.verhaeltnis - 2 / 3) < 0.01, `Karte im Seitenverhältnis 2:3 (${rahmen.verhaeltnis.toFixed(3)})`);
  const herkunftM = await kartenLage(page, ".fhm-herkunft");
  const siegel = await kartenLage(page, ".fhm-stufe span");
  pruefe(siegel.text === "4" && Math.abs(siegel.mitte - 936 / 15.36) < 0.8 && siegel.groesse >= 16, `Midgard: Grad als Zahl im Siegel (Mitte ${siegel.mitte.toFixed(1)} %, ${siegel.groesse.toFixed(1)} px)`);
  pruefe(await page.$eval(".fhm-karte .fhm-stufe span", (e) => getComputedStyle(e).fontFamily.startsWith('"Alegreya SC"') && getComputedStyle(e).fontVariantNumeric.includes("lining-nums")), "Midgard: Zahlen in eindeutiger Schrift (Alegreya SC, Versalziffern)");
  pruefe(await page.$eval(".fhm-karte .fhm-stufe-titel", (e) => getComputedStyle(e).display) === "none" && (await page.$eval(".fhm-karte .fhm-stufe", (e) => e.title)) === "Grad", "keine eigene Grad-Zeile mehr; Bezeichnung als Hinweis am Siegel");
  pruefe(herkunftM.text === "Mensch · Barde" && Math.abs(herkunftM.oben - 1057 / 15.36) < 0.5 && herkunftM.drin, "Midgard: Rasse und Typ in der breiten Platte darunter");
  pruefe(await page.$eval(".fhm-karte-kopf h3", (h) => getComputedStyle(h).fontFamily.startsWith('"Pixelify Sans"')) && (await page.evaluate(async () => { await document.fonts.load('700 20px "Pixelify Sans"'); return document.fonts.check('700 20px "Pixelify Sans"'); })), "Midgard-Karten: gut lesbare Pixelschrift (Pixelify Sans) geladen");
  const felder = await page.$$eval(".fhm-karte:first-child .fhm-wert", (l) => l.map((f) => ({ text: f.textContent, groesse: parseFloat(getComputedStyle(f.querySelector("b")).fontSize), sichtbar: f.getBoundingClientRect().width > 20 })));
  const werteLage = await kartenLage(page, ".fhm-werte");
  pruefe(felder.map((f) => f.text).join(" | ") === "LP11/14 | AP20/31" && felder.every((f) => f.sichtbar && f.groesse >= 13), "LP und AP als zwei Felder nebeneinander, Werte mindestens 13 px");
  pruefe(Math.abs(werteLage.mitte - (1179 + 1260) / 2 / 15.36) < 0.8 && werteLage.drin, "Felder liegen in der roten Platte");
  pruefe(await page.$eval(".fhm-karte:first-child .fhm-tp", (t) => getComputedStyle(t).display) === "none", "keine Leisten im Kartenrahmen");
  await page.waitForTimeout(1200);
  if (FOTOS) await page.screenshot({ path: join(FOTOS, "test-midgard-gruppe.png") });
  await page.close();

  const pf = await seite({ vorher: `game.system = { id: "pf2e", title: "Pathfinder Second Edition", version: "8.7.1" };` });
  pruefe(await pf.$eval("#fantasy-hauptmenue", (w) => w.classList.contains("fhm-stil-pathfinder") && w.style.getPropertyValue("--fhm-schrift").startsWith('"Modesto Condensed"')), "PF2e erkannt: Pathfinder-Stil");
  await pf.close();
  const fest = await seite({ vorher: `game.system = { id: "pf2e" }; await game.settings.set("fantasy-hauptmenue", "konfiguration", { stil: "midgard", schrift: "Signika" });` });
  pruefe(await fest.$eval("#fantasy-hauptmenue", (w) => w.classList.contains("fhm-stil-midgard") && w.style.getPropertyValue("--fhm-schrift").startsWith('"Signika"')), "Stil fest einstellbar, eigene Schrift geht vor");
  await fest.close();
  const pixel = await seite({ vorher: `game.system = { id: "pf2e" }; await game.settings.set("fantasy-hauptmenue", "konfiguration", { schrift: "Pixelify Sans", position: "leiste", titelStil: "leuchten", titel: "Kult der Asche" });` });
  const px = await pixel.$eval("#fantasy-hauptmenue", (w) => { const t = w.querySelector(".fhm-titel"), e = w.querySelector(".fhm-eintrag"); return { klasse: w.classList.contains("fhm-pixel-titel") && w.classList.contains("fhm-pixel-menue"), schrift: getComputedStyle(t).fontFamily, gross: [getComputedStyle(t).textTransform, getComputedStyle(e).textTransform], sperr: parseFloat(getComputedStyle(t).letterSpacing) / parseFloat(getComputedStyle(t).fontSize) }; });
  pruefe(px.klasse && px.schrift.startsWith('"Pixelify Sans"') && px.gross.join() === "none,none" && px.sperr <= 0.03, "Pixelschrift für Titel und Menü: ohne Versalien, enge Sperrung");
  await pixel.close();

  // Basis-Designs: erkannt oder fest gewählt, eigene Schriften liegen bei, Begriffe je Genre
  const lore = `await game.settings.set("fantasy-hauptmenue", "konfiguration", { position: "links", eintraege: [{ art: "fortsetzen" }, { art: "spalten", ziel: "JournalEntry.konzepte" }, { art: "auftraege", ziel: "JournalEntry.quests" }, { art: "gruppe" }] });`;
  const basisFaelle = [
    ["gibtsnicht", "fantasy", "Cinzel", THEMEN.gold.akzent, "Lore"],
    ["sfrpg", "scifi", "Exo 2", THEMEN.orbit.akzent, "Datenbank"],
    ["cyberpunk-red-core", "cyberpunk", "Chakra Petch", THEMEN.neon.akzent, "Datenbank"],
    ["CoC7", "modern", "Inter Tight", THEMEN.grafit.akzent, "Akten"],
  ];
  for (const [id, stil, schrift, akzent, loreName] of basisFaelle) {
    const b = await seite({ vorher: `game.system = { id: "${id}", title: "${id}" }; ${lore}` });
    await b.waitForTimeout(600);
    const w = await b.evaluate(async (schrift) => {
      const wurzel = document.getElementById("fantasy-hauptmenue");
      await document.fonts.load(`700 32px "${schrift}"`);
      return {
        klassen: [...wurzel.classList].filter((c) => c.startsWith("fhm-stil-")), schrift: wurzel.style.getPropertyValue("--fhm-schrift"),
        akzent: wurzel.style.getPropertyValue("--fhm-akzent"), geladen: document.fonts.check(`700 32px "${schrift}"`),
        lore: document.querySelector('.fhm-eintrag[data-art="spalten"]')?.textContent.trim(),
      };
    }, schrift);
    pruefe(w.klassen.join() === `fhm-stil-${stil}` && w.schrift.startsWith(`"${schrift}"`) && w.akzent === akzent && w.geladen && w.lore === loreName,
      `${id}: Basis-Design ${stil}, Schrift ${schrift} geladen, Thema passend, Lore heißt „${loreName}“ (${JSON.stringify(w)})`);
    // Gruppe öffnen: Karten ohne Kartengrafik, Stufe sichtbar, nichts ragt aus der Karte
    await b.click('.fhm-eintrag[data-art="gruppe"]');
    await b.waitForSelector(".fhm-karte");
    await b.waitForTimeout(900);
    const karte = await b.$eval(".fhm-karte", (c) => {
      const r = c.getBoundingClientRect(), s = c.querySelector(".fhm-stufe")?.getBoundingClientRect(), k = c.querySelector(".fhm-karte-knoepfe").getBoundingClientRect();
      return { grafik: document.getElementById("fantasy-hauptmenue").classList.contains("fhm-kartengrafik"), stufe: !!s && s.width > 10 && s.top >= r.top && s.bottom <= r.bottom, knoepfe: k.bottom <= r.bottom + 1 && k.left >= r.left - 1 && k.right <= r.right + 1 };
    });
    pruefe(!karte.grafik && karte.stufe && karte.knoepfe, `${stil}: Charakterkarte im CSS-Rahmen, Stufe und Knöpfe in der Karte (${JSON.stringify(karte)})`);
    if (FOTOS) await b.screenshot({ path: join(FOTOS, `test-basis-${stil}.png`) });
    await b.close();
  }
  const handwahl = await seite({ vorher: `game.system = { id: "pf2e" }; await game.settings.set("fantasy-hauptmenue", "konfiguration", { stil: "scifi", thema: "karmesin" });` });
  pruefe(await handwahl.$eval("#fantasy-hauptmenue", (w) => w.classList.contains("fhm-stil-scifi") && w.style.getPropertyValue("--fhm-akzent") === "#d4473a"), "PF2e-Welt mit fest gewähltem Sci-Fi-Stil und eigenem Thema");
  await handwahl.close();
}

// --- Lesbarkeit bei vielen Charakteren auf kleinem Bildschirm
{
  const vorher = `
    game.system = { id: "midgard5-cmt", title: "Midgard 5" };
    const m = (i) => ({ id: "h" + i, uuid: "Actor.h" + i, documentName: "Actor", name: "Held Nummer " + i, img: "icons/svg/mystery-man.svg", ownership: { a: 3 },
      testUserPermission: () => true, sheet: { render() {} }, items: { find: () => null }, system: { grad: i, rasse: "Mensch", typName: "Krieger", lp: { wert: 10, max: 15 }, ap: { wert: 5, max: 20 } } });
    const liste = Object.fromEntries([1, 2, 3, 4, 5, 6].map((i) => ["Actor.h" + i, m(i)]));
    const altS = window.fromUuidSync; window.fromUuidSync = (u) => liste[u] ?? altS(u);
    await game.settings.set("fantasy-hauptmenue", "konfiguration", { position: "leiste", gruppe: Object.keys(liste), eintraege: [{ art: "fortsetzen" }, { art: "gruppe" }] });`;
  const page = await seite({ vorher, breite: 1366, hoehe: 768 });
  await page.click('.fhm-eintrag[data-art="gruppe"]');
  await page.waitForSelector(".fhm-karte");
  await page.waitForTimeout(1200);
  const lage = await page.$$eval(".fhm-karte", (l) => ({ breite: Math.min(...l.map((k) => k.getBoundingClientRect().width)), reihen: new Set(l.map((k) => k.offsetTop)).size, proReihe: l.filter((k) => k.offsetTop === l[0].offsetTop).length }));
  const kleinste = await page.$eval(".fhm-karten", (c) => Math.min(...[...c.querySelectorAll(".fhm-karte-kopf h3, .fhm-spieler, .fhm-stufe span, .fhm-herkunft, .fhm-wert span, .fhm-wert b, .fhm-karte-knoepfe button")].map((e) => parseFloat(getComputedStyle(e).fontSize))));
  pruefe(lage.reihen === 2 && lage.proReihe === 3 && lage.breite >= 229, `sechs Charaktere auf 1366 × 768: zwei Reihen zu je drei, Karten mindestens 230 px (${lage.breite.toFixed(0)} px)`);
  pruefe(await page.$$eval(".fhm-wert.fhm-knapp", (l) => l.length) === 6, "AP von 5/20 als knapp markiert (Farbe und Zeichen)");
  pruefe(kleinste >= 10, `kein Kartentext unter 10 px (${kleinste.toFixed(1)} px)`);
  if (FOTOS) await page.screenshot({ path: join(FOTOS, "test-sechs-karten.png") });
  await page.close();
}

// --- Fünf Charaktere bei normaler Fenstergröße in einer Reihe; LP/AP ohne Höchstwert
{
  const vorher = `
    game.system = { id: "midgard5-cmt", title: "Midgard 5" };
    const m = (i, lpmax) => ({ id: "f" + i, uuid: "Actor.f" + i, documentName: "Actor", name: "Held " + i, img: "icons/svg/mystery-man.svg", ownership: { a: 3 },
      testUserPermission: () => true, sheet: { render() {} }, items: { find: () => null }, system: { grad: 1, rasse: "Mensch", typName: "", lp: { wert: 0, max: lpmax }, ap: { wert: 0, max: 0 } } });
    const liste = Object.fromEntries([1, 2, 3, 4, 5].map((i) => ["Actor.f" + i, m(i, i === 1 ? 14 : 0)]));
    const altS = window.fromUuidSync; window.fromUuidSync = (u) => liste[u] ?? altS(u);
    await game.settings.set("fantasy-hauptmenue", "konfiguration", { position: "leiste", gruppe: Object.keys(liste), eintraege: [{ art: "fortsetzen" }, { art: "gruppe" }] });`;
  const page = await seite({ vorher, breite: 1920, hoehe: 1080 });
  await page.click('.fhm-eintrag[data-art="gruppe"]');
  await page.waitForSelector(".fhm-karte");
  await page.waitForTimeout(1200);
  const tops = await page.$$eval(".fhm-karte", (l) => new Set(l.map((k) => k.offsetTop)).size);
  pruefe(tops === 1, "fünf Charaktere auf 1920 × 1080 in einer Reihe");
  const werte = await page.$$eval(".fhm-karte:nth-child(2) .fhm-wert", (l) => l.map((f) => f.textContent).join(" | "));
  pruefe(werte === "LP– | AP–", `ohne Höchstwert steht „–“ in den LP/AP-Feldern statt nichts (${werte})`);
  pruefe(await page.$eval(".fhm-karte:nth-child(1) .fhm-wert-lp", (f) => f.textContent === "LP0/14" && f.classList.contains("fhm-knapp")), "mit Höchstwert: Wert und Markierung");
  await page.setViewportSize({ width: 1100, height: 900 });
  await page.waitForTimeout(400);
  pruefe(await page.$$eval(".fhm-karte", (l) => new Set(l.map((k) => k.offsetTop)).size) === 2, "schmaleres Fenster: Karten verteilen sich auf zwei Reihen");
  await page.close();
}

// --- PF2e-Namen in Foundrys Sprache, Spielerzuordnung, Porträt-Ausschnitt
{
  const vorher = `
    game.system = { id: "pf2e", title: "Pathfinder Second Edition" };
    const ak = (id, name, besitzer, anc, cls) => ({ id, uuid: "Actor." + id, documentName: "Actor", name, img: "icons/svg/mystery-man.svg",
      ownership: Object.fromEntries(besitzer.map((u) => [u, 3])), testUserPermission(u, s) { return u.isGM || (this.ownership[u.id] ?? 0) >= (s === "OWNER" ? 3 : 1); },
      sheet: { render() {} }, items: { find: () => null }, ancestry: { name: anc }, class: { name: cls }, system: { details: { level: { value: 7 } }, attributes: { hp: { value: 50, max: 80 } } } });
    const liste = { "Actor.g1": ak("g1", "Grim", ["c", "tisch"], "Mensch/Human", "Kleriker/Cleric"), "Actor.g2": ak("g2", "Ohrmuz", ["b", "tisch"], "Leshy", "Druide/Druid") };
    const altS = window.fromUuidSync, altA = window.fromUuid;
    window.fromUuidSync = (u) => liste[u] ?? altS(u); window.fromUuid = async (u) => liste[u] ?? altA(u);
    game.users.find((u) => u.id === "c").character = null;
    await game.settings.set("fantasy-hauptmenue", "konfiguration", { position: "leiste", gruppe: Object.keys(liste), ausgenommen: ["tisch"],
      gruppeSpieler: { "Actor.g2": "a" }, portraits: { "Actor.g1": { zoom: 2, x: 30, y: 10 } }, eintraege: [{ art: "fortsetzen" }, { art: "gruppe" }] });`;
  const page = await seite({ vorher, breite: 1600, hoehe: 900 });
  await page.click('.fhm-eintrag[data-art="gruppe"]');
  await page.waitForSelector(".fhm-karte");
  const karten = await page.$$eval(".fhm-karte", (l) => l.map((c) => [c.querySelector(".fhm-herkunft").textContent, c.querySelector(".fhm-spieler").textContent].join(" | ")));
  pruefe(karten[0].startsWith("Mensch · Kleriker"), `Namen aus „Mensch/Human“ nur in Foundrys Sprache (${karten[0]})`);
  pruefe(karten[0].endsWith("Mia") && !karten[0].includes("Spielbrett"), "automatisch: Besitzer ohne Anzeigekonten");
  pruefe(karten[1].endsWith("Jana") && !karten[1].includes("Tom"), "feste Spielerzuordnung geht vor");
  const bild = await page.$eval(".fhm-karte:first-child .fhm-karte-bild", (i) => { const c = getComputedStyle(i); return [c.objectFit, c.objectPosition, c.transform]; });
  pruefe(bild[0] === "cover" && bild[1] === "30% 10%" && bild[2].startsWith("matrix(2"), `Porträt-Ausschnitt angewandt (${bild.join(", ")})`);
  await page.close();

  const sl = await seite({ vorher: `game.user = game.users[0]; ${vorher.replace('position: "leiste"', 'anzeigen: "aus", stand: 2, position: "leiste"')}` });
  await sl.evaluate(() => new window.__menues["fantasy-hauptmenue.gestalten"].type().render(true));
  await sl.waitForSelector('#fantasy-hauptmenue-konfig .fhm-mitglied-zeile', { state: "attached" });
  await sl.addStyleTag({ content: "#fantasy-hauptmenue-konfig .fhm-reiterseite[hidden] { display: flex !important; }" });
  pruefe(await sl.$eval('#fantasy-hauptmenue-konfig select[name="gs.1"]', (e) => e.value) === "a", "Einstellungen: zugeordneter Spieler vorbelegt");
  await sl.selectOption('#fantasy-hauptmenue-konfig select[name="gs.0"]', "c");
  await sl.click('#fantasy-hauptmenue-konfig [data-portrait-oeffnen="Actor.g2"]');
  await sl.waitForSelector(".fhm-portrait-editor .fhm-portrait-buehne img");
  const box = await sl.$eval(".fhm-portrait-buehne", (b) => { b.scrollIntoView({ block: "center" }); const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  await sl.mouse.move(box.x, box.y); await sl.mouse.down(); await sl.mouse.move(box.x + 60, box.y + 30); await sl.mouse.up();
  await sl.fill('.fhm-portrait-editor input[name="zoom"]', "1.5");
  await sl.click('.fhm-portrait-editor [data-portrait="uebernehmen"]');
  await sl.waitForFunction(() => !document.querySelector(".fhm-portrait-editor"));
  pruefe(await sl.$eval('#fantasy-hauptmenue-konfig select[name="gs.0"]', (e) => e.value) === "c", "Zuordnung bleibt nach dem Editor erhalten");
  await sl.click('#fantasy-hauptmenue-konfig [data-knopf="speichern"]');
  const k = await sl.evaluate(() => game.settings.get("fantasy-hauptmenue", "konfiguration"));
  const p = k.portraits["Actor.g2"];
  pruefe(p && p.zoom === 1.5 && p.x < 50 && p.y < 18 && k.portraits["Actor.g1"].zoom === 2, `Porträt-Editor: Ziehen und Zoom gespeichert (x ${p?.x}, y ${p?.y}, ${p?.zoom}×)`);
  pruefe(k.gruppeSpieler["Actor.g1"] === "c" && k.gruppeSpieler["Actor.g2"] === "a", "Spielerzuordnung gespeichert");
  await sl.close();
}

// --- Effekte & Linien: Profile, Automatik, Übersteuerung, Einstellungsfenster
{
  const { effekteWirksam } = await import("../module/stile.mjs").catch(() => ({}));
  const basis = `await game.settings.set("fantasy-hauptmenue", "konfiguration", { position: "leiste", titelStil: "glanz", effekt: "glut", eintraege: [{ art: "fortsetzen" }, { art: "einstellungen" }] `;
  // glatt (PF2e ohne Pixelschrift)
  const glatt = await seite({ vorher: `game.system = { id: "pf2e" }; ${basis}});` });
  const g = await glatt.$eval("#fantasy-hauptmenue", (w) => ({ k: w.className, filter: getComputedStyle(w.querySelector(".fhm-titel")).filter, linie: getComputedStyle(w.querySelector(".fhm-linie")).height }));
  pruefe(g.k.includes("fhm-profil-glatt") && g.k.includes("fhm-linie-graviert") && g.k.includes("fhm-zeiger-leuchten") && !g.k.includes("fhm-band") && !g.k.includes("fhm-titelfuellung-stufen"), "PF2e: Profil „glatt“ mit gravierter Linie, Leuchten, ohne Band");
  pruefe(g.filter.includes("drop-shadow") && g.linie === "4px", `glatt: Kontur und weicher Schatten am Titel, Linie 4 px (${g.linie})`);
  await glatt.close();
  // pixel automatisch über Pixelschrift
  const pixel = await seite({ vorher: `game.system = { id: "pf2e" }; ${basis}, schriftMenue: "Pixelify Sans" });` });
  const p = await pixel.$eval("#fantasy-hauptmenue", (w) => { const e = w.querySelector(".fhm-eintrag"); return { k: w.className, ts: getComputedStyle(e).textShadow, band: getComputedStyle(w.querySelector(".fhm-menue"), "::before").content, linie: getComputedStyle(w.querySelector(".fhm-linie")).height, fs: parseFloat(getComputedStyle(e).fontSize) }; });
  pruefe(p.k.includes("fhm-profil-pixel") && p.k.includes("fhm-linie-pixel") && p.k.includes("fhm-zeiger-pfeil") && p.k.includes("fhm-band") && p.k.includes("fhm-titelfuellung-stufen"), "Pixelschrift gewählt: Profil „pixel“ automatisch (gestufte Linie, Zeiger, Band, Farbstufen)");
  pruefe(/0px 0px|2px 0px 0px/.test(p.ts) && !/\d+px \d+px [1-9]\d*px/.test(p.ts.replace(/rgb[^)]*\)/g, "")) && p.band !== "none" && p.linie === "6px" && Number.isInteger(p.fs), `pixel: harte Kontur ohne Weichzeichnung, Band, Linie 6 px, Menüschrift in ganzen Pixeln (${p.fs}px)`);
  await pixel.focus(".fhm-eintrag");
  pruefe(await pixel.$eval(".fhm-eintrag:focus", (e) => getComputedStyle(e, "::before").opacity === "1" || getComputedStyle(e, "::before").animationName === "fhm-blinken"), "Pixel-Zeiger am gewählten Eintrag");
  await pixel.close();
  // einzeln übersteuert, eigene Farben
  const eigen = await seite({ vorher: `game.system = { id: "pf2e" }; ${basis}, effekte: { profil: "pixel", band: "aus", linie: "fein", kontur: "3", konturFarbe: "#ff0000", linienFarbe: "#00ff00", schatten: "aus" } });` });
  const e = await eigen.$eval("#fantasy-hauptmenue", (w) => ({ k: w.className, filter: getComputedStyle(w.querySelector(".fhm-titel")).filter, lf: w.style.getPropertyValue("--fhm-linie-farbe") }));
  pruefe(e.k.includes("fhm-profil-pixel") && !e.k.includes("fhm-band") && e.k.includes("fhm-linie-fein") && e.filter.includes("url(") && e.lf === "#00ff00", "einzelne Effekte und Farben übersteuern das Profil");
  pruefe(await eigen.$eval("#fhm-kontur-titel", (f) => f.querySelector("feMorphology").getAttribute("radius") === "3" && f.querySelector("feFlood").getAttribute("flood-color") === "#ff0000"), "frühere Kontur (3 px, rot) wird übernommen, als SVG-Kontur des Titels");
  await eigen.close();
  // je Schrift: Titel ohne Kontur, Menü mit 3 px und hartem Schatten, Untertitel ganz ohne, Zeile darüber wie allgemein
  const jeSchrift = await seite({ vorher: `game.system = { id: "pf2e" }; ${basis}, obertitel: "Oben", effekte: { profil: "glatt", kontur: "1", konturFarbe: "#ff0000", schatten: "weich", text: { titel: { kontur: "0" }, menue: { kontur: "3", schatten: "hart" }, unter: { kontur: "0", schatten: "aus" } } } });` });
  const js = await jeSchrift.$eval("#fantasy-hauptmenue", (w) => ({ k: w.className, titel: getComputedStyle(w.querySelector(".fhm-titel")).filter, ober: getComputedStyle(w.querySelector(".fhm-obertitel")).textShadow, menue: getComputedStyle(w.querySelector(".fhm-eintrag")).textShadow }));
  pruefe(!js.titel.includes("url(") && js.titel.includes("drop-shadow"), "je Schrift (frühere Fassung): Titel ohne Kontur, Schatten wie allgemein");
  pruefe(js.ober.includes("rgb(255, 0, 0) 1px 0px 0px"), "je Schrift: Zeile darüber folgt der allgemeinen Wahl");
  pruefe(js.menue.includes("rgb(255, 0, 0) 3px 0px 0px") && js.menue.includes("4px 4px 0px"), "je Schrift: Menü mit eigener Kontur und hartem Schatten");
  pruefe(js.k.includes("fhm-fx-titel") && js.k.includes("fhm-fx-menue") && !js.k.includes("fhm-fx-unter"), "je Schrift: Untertitel ganz ohne Effekt");
  await jeSchrift.close();
  // Einstellungsfenster
  const sl = await seite({ vorher: `game.user = game.users[0]; await game.settings.set("fantasy-hauptmenue", "konfiguration", { anzeigen: "aus", stand: 2, schrift: "Pixelify Sans", schriftOber: "Alegreya SC", schriftUnter: "Cinzel" });` });
  await sl.evaluate(() => new window.__menues["fantasy-hauptmenue.gestalten"].type().render(true));
  await sl.waitForSelector(".fhm-reiter");
  await sl.click('#fantasy-hauptmenue-konfig [data-reiter-knopf="schrift"]');
  pruefe(await sl.$$eval('#fantasy-hauptmenue-konfig [data-reiter="schrift"] .hint', (l) => l.some((h) => h.textContent.includes("Moment: pixel"))), "Reiter zeigt das automatisch ermittelte Profil");
  await sl.click('#fantasy-hauptmenue-konfig input[name="fx.linie"][value="graviert"]');
  await sl.fill('#fantasy-hauptmenue-konfig input[data-farbfeld="fx.bandFarbe"]', "#223344");
  await sl.fill('#fantasy-hauptmenue-konfig input[name="fx.bandDeckkraft"]', "80");
  pruefe(await sl.$eval('#fantasy-hauptmenue-konfig .fhm-schriftwarnung', (w) => w.textContent.includes("3")), "Hinweis bei mehr als zwei Schriftfamilien");
  await sl.click('#fantasy-hauptmenue-konfig [data-element-knopf="unter"]');
  await sl.fill('#fantasy-hauptmenue-konfig input[name="ts.unter.schatten.x"]', "6");
  pruefe(await sl.$eval('#fantasy-hauptmenue-konfig .fhm-element[data-element="unter"] [data-abschnitt="schatten"] .fhm-quelle', (e) => e.textContent) === "eigene Werte", "Bearbeiten macht aus „folgt dem Profil“ eigene Werte");
  await sl.click('#fantasy-hauptmenue-konfig [data-element-knopf="menue"]');
  await sl.click('#fantasy-hauptmenue-konfig input[name="ts.menue.kontur.an"]');
  await sl.click('#fantasy-hauptmenue-konfig [data-knopf="speichern"]');
  const fx = await sl.evaluate(() => game.settings.get("fantasy-hauptmenue", "konfiguration").effekte);
  const ss = await sl.evaluate(() => game.settings.get("fantasy-hauptmenue", "konfiguration").schriftStil);
  pruefe(ss.unter.schatten?.x === 6 && ss.unter.schatten.an === true && ss.menue.kontur?.an === false && ss.titel.kontur === null && ss.titel.schatten === null, "Kontur und Schatten je Element gespeichert, Rest folgt dem Profil");
  pruefe(fx.linie === "graviert" && !("kontur" in fx) && fx.bandFarbe === "#223344" && fx.bandDeckkraft === 80 && fx.profil === "auto", "Effekt-Einstellungen gespeichert");
  await sl.close();
}

// --- Typografie-Panel: Regler, Live-Probe, Live-Vorschau der Startseite, Stil kopieren, zurück zum Profil
{
  const page = await seite({ vorher: `game.user = game.users[0]; game.system = { id: "pf2e" }; await game.settings.set("fantasy-hauptmenue", "konfiguration", { anzeigen: "aus", stand: 2, titel: "Probe", position: "leiste", effekte: { profil: "glatt" }, eintraege: [{ art: "fortsetzen" }, { art: "einstellungen" }] });` });
  await page.evaluate(() => new window.__menues["fantasy-hauptmenue.gestalten"].type().render(true));
  await page.waitForSelector(".fhm-reiter");
  await page.click('#fantasy-hauptmenue-konfig [data-reiter-knopf="schrift"]');
  const sichtbar = await page.$$eval("#fantasy-hauptmenue-konfig .fhm-element", (l) => l.filter((e) => !e.hidden).map((e) => e.dataset.element).join());
  pruefe(sichtbar === "titel", "Panel zeigt genau ein Element (Titel)");
  pruefe(await page.$eval('#fantasy-hauptmenue-konfig .fhm-element[data-element="titel"]', (e) => ["typo", "kontur", "schatten"].every((a) => e.querySelector(`[data-abschnitt="${a}"]`)) && !!e.querySelector('select[name="schrift"]') && !!e.querySelector('input[name="gr.titel"]') && !!e.querySelector('input[name="ts.titel.schatten.weich"]')), "Schrift, Größe, Kontur und Schatten auf einen Blick");
  await page.$eval('#fantasy-hauptmenue-konfig input[data-paar="ts.titel.kontur.breite"]', (r) => { r.value = "6"; r.dispatchEvent(new Event("input", { bubbles: true })); });
  pruefe(await page.$eval('#fantasy-hauptmenue-konfig input[name="ts.titel.kontur.breite"]', (e) => e.value) === "6", "Schieber stellt das Zahlenfeld");
  await page.waitForFunction(() => document.querySelector("#fhm-kontur-probe feMorphology")?.getAttribute("radius") === "6");
  pruefe(await page.$eval("#fantasy-hauptmenue-konfig .fhm-probe", (e) => e.style.filter.includes("url(") && e.textContent === "Probe"), "Live-Probe zeigt den Titel mit 6 px Kontur");
  await page.click('#fantasy-hauptmenue-konfig [data-knopf="vorschau"]');
  await page.waitForSelector("#fantasy-hauptmenue .fhm-titel");
  await page.fill('#fantasy-hauptmenue-konfig input[name="ts.titel.kontur.breite"]', "9");
  await page.waitForFunction(() => document.querySelector("#fhm-kontur-titel feMorphology")?.getAttribute("radius") === "9", null, { timeout: 3000 }).catch(() => {});
  pruefe(await page.evaluate(() => document.querySelector("#fhm-kontur-titel feMorphology")?.getAttribute("radius") === "9" && document.querySelectorAll("#fantasy-hauptmenue").length === 1), "offene Vorschau übernimmt Änderungen sofort");
  await page.evaluate(() => game.modules.get("fantasy-hauptmenue").api.schliessen());
  await page.waitForFunction(() => !document.getElementById("fantasy-hauptmenue"));
  await page.fill('#fantasy-hauptmenue-konfig input[name="gr.titel"]', "140");
  await page.click('#fantasy-hauptmenue-konfig [data-knopf="stilKopieren"]');
  await page.click('#fantasy-hauptmenue-konfig [data-element-knopf="menue"]');
  await page.click('#fantasy-hauptmenue-konfig [data-knopf="stilEinfuegen"]');
  await page.waitForFunction(() => document.querySelector('#fantasy-hauptmenue-konfig input[name="ts.menue.kontur.breite"]')?.value === "9");
  pruefe(await page.evaluate(() => { const f = document.getElementById("fantasy-hauptmenue-konfig"); return f.querySelector('input[name="gr.menue"]').value === "140" && !f.querySelector('.fhm-element[data-element="menue"]').hidden; }), "Stil vom Titel aufs Menü übertragen (Größe, Kontur), Menü bleibt gewählt");
  await page.click('#fantasy-hauptmenue-konfig [data-profil="menue.kontur"]');
  await page.waitForFunction(() => document.querySelector('#fantasy-hauptmenue-konfig input[name="ts.menue.kontur.eigen"]')?.value === "");
  pruefe(await page.$eval('#fantasy-hauptmenue-konfig input[name="ts.menue.kontur.breite"]', (e) => e.value) === "1", "„zurück zum Profil“ verwirft eigene Werte (glatt: 1 px)");
  await page.click('#fantasy-hauptmenue-konfig .fhm-element:not([hidden]) [data-klapp="schatten"]');
  pruefe(await page.$$eval('#fantasy-hauptmenue-konfig [data-abschnitt="schatten"]', (l) => l.every((a) => a.classList.contains("fhm-zu"))), "Abschnitt einklappen gilt für alle Elemente");
  if (FOTOS) {
    await page.click('#fantasy-hauptmenue-konfig .fhm-element:not([hidden]) [data-klapp="schatten"]');
    await page.click('#fantasy-hauptmenue-konfig [data-element-knopf="titel"]');
    await page.evaluate(() => { const f = document.getElementById("fantasy-hauptmenue-konfig"); Object.assign(f.style, { position: "fixed", left: "20px", top: "20px", zIndex: 999, display: "flex", flexDirection: "column", height: "900px", width: "720px", background: "#1b1714", color: "#e8dcc0", padding: "8px" }); Object.assign(f.querySelector(".window-content").style, { flex: "1", minHeight: "0" }); f.querySelector(".fhm-textpanel").scrollIntoView(); });
    await page.waitForTimeout(300);
    await (await page.$("#fantasy-hauptmenue-konfig")).screenshot({ path: join(FOTOS, "test-typopanel.png") });
  }
  await page.close();
}

// --- Menü rechts untereinander, frei platzierte Texte, Anordnen-Modus
{
  const r = await seite({ vorher: `await game.settings.set("fantasy-hauptmenue", "konfiguration", { position: "rechts", gruppeZeigen: false, titel: "Rechts", eintraege: [{ art: "fortsetzen" }, { art: "einstellungen" }] });`, breite: 1600, hoehe: 900 });
  const lr = await r.evaluate(() => { const m = document.querySelector(".fhm-menue").getBoundingClientRect(), e = document.querySelector(".fhm-eintrag"); return { links: m.left, breite: innerWidth, richtung: getComputedStyle(e).flexDirection, gruppe: !!document.querySelector(".fhm-gruppe") }; });
  pruefe(lr.links > lr.breite * 0.5 && lr.richtung === "row-reverse" && !lr.gruppe, "Menü rechts untereinander, ohne Gruppe");
  await r.close();

  const f = await seite({ vorher: `await game.settings.set("fantasy-hauptmenue", "konfiguration", { position: "leiste", titel: "Frei", untertitel: "Unten", textLage: { titel: { x: 50, y: 30, anker: "mitte" } }, eintraege: [{ art: "fortsetzen" }] });`, breite: 1600, hoehe: 900 });
  await f.waitForTimeout(900); // Einblendung abwarten
  const fr = await f.evaluate(() => {
    const i = document.querySelector(".fhm-inhalt").getBoundingClientRect(), box = document.querySelector('.fhm-frei[data-text="titel"]'), h = box?.querySelector(".fhm-titel")?.getBoundingClientRect();
    return { mitte: h ? (h.left + h.width / 2 - i.left) / i.width : 0, oben: box ? (box.getBoundingClientRect().top - i.top) / i.height : 0, zier: !!box?.querySelector(".fhm-zier"), kopfOhne: !document.querySelector("header.fhm-kopf .fhm-titel"), unterImKopf: !!document.querySelector("header.fhm-kopf .fhm-untertitel") };
  });
  pruefe(Math.abs(fr.mitte - 0.5) < 0.01 && Math.abs(fr.oben - 0.3) < 0.01 && fr.zier && fr.kopfOhne && fr.unterImKopf, "frei platzierter Titel (mit Zierlinie) bei 50 % / 30 %, Untertitel bleibt im Kopf");
  await f.close();

  const page = await seite({ vorher: `game.user = game.users[0]; await game.settings.set("fantasy-hauptmenue", "konfiguration", { anzeigen: "aus", stand: 2, position: "links", titel: "Anordnen", obertitel: "Oben", untertitel: "Unten", eintraege: [{ art: "fortsetzen" }] });`, breite: 1600, hoehe: 900 });
  await page.evaluate(() => new window.__menues["fantasy-hauptmenue.gestalten"].type().render(true));
  await page.waitForSelector('#fantasy-hauptmenue-konfig [data-knopf="layout"]', { state: "attached" });
  await page.$eval('#fantasy-hauptmenue-konfig [data-knopf="layout"]', (b) => b.click());
  await page.waitForSelector("#fantasy-hauptmenue.fhm-layout .fhm-layoutleiste");
  const vorher = await page.evaluate(() => [...document.querySelectorAll(".fhm-frei")].map((b) => b.dataset.text).join());
  pruefe(vorher === "ober,titel,unter", "Anordnen: alle drei Texte werden zu Boxen");
  const lage = (p) => page.evaluate((p) => { const i = document.querySelector(".fhm-inhalt").getBoundingClientRect(), r = document.querySelector(`.fhm-frei[data-text="${p}"]`).getBoundingClientRect(); return { l: r.left - i.left, m: r.left + r.width / 2 - i.left, r: r.right - i.left, t: r.top, w: i.width, cx: r.left + r.width / 2, cy: r.top + r.height / 2, breite: r.width }; }, p);
  // Titel in die Nähe der Bildschirmmitte ziehen: rastet auf Mitte ein
  let a = await lage("titel");
  await page.mouse.move(a.cx, a.cy); await page.mouse.down();
  await page.mouse.move(a.cx + (a.w / 2 - a.m) / 2, a.cy + 40, { steps: 4 });
  await page.mouse.move(a.cx + (a.w / 2 - a.m) + 5, a.cy + 60, { steps: 4 });
  const linieDa = await page.evaluate(() => !!document.querySelector(".fhm-hilfslinie.fhm-senkrecht"));
  await page.mouse.up();
  a = await lage("titel");
  pruefe(Math.abs(a.m - a.w / 2) < 1 && linieDa && await page.evaluate(() => document.querySelector('.fhm-frei[data-text="titel"]').classList.contains("fhm-anker-mitte")), "Titel rastet auf der Bildschirmmitte ein (mit Hilfslinie)");
  // Zeile darüber mit ihrer linken Kante an die linke Kante des Titels: rastet ein und wird linksbündig
  let o = await lage("ober");
  await page.mouse.move(o.cx, o.cy); await page.mouse.down();
  await page.mouse.move(o.cx + (a.l - o.l) + 4, o.cy + 3, { steps: 6 });
  await page.mouse.up();
  o = await lage("ober");
  pruefe(Math.abs(o.l - a.l) < 1 && await page.evaluate(() => document.querySelector('.fhm-frei[data-text="ober"]').classList.contains("fhm-anker-links")), "Zeile darüber rastet linksbündig am Titel ein");
  // Untertitel mit Umschalt frei, ohne Einrasten
  let u = await lage("unter");
  await page.keyboard.down("Shift");
  await page.mouse.move(u.cx, u.cy); await page.mouse.down(); await page.mouse.move(u.cx + 3, u.cy + 2, { steps: 2 }); await page.mouse.up();
  await page.keyboard.up("Shift");
  // Titel über die Ecke vergrößern
  await page.click('.fhm-frei[data-text="titel"]');
  const g = await page.$eval('.fhm-frei[data-text="titel"] .fhm-griff[data-griff="se"]', (e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await page.mouse.move(g.x, g.y); await page.mouse.down(); await page.mouse.move(g.x + a.breite * 0.15, g.y, { steps: 5 }); await page.mouse.up();
  // Pfeiltaste schiebt die gewählte Box
  const vorPfeil = await lage("titel");
  await page.keyboard.press("ArrowDown");
  const nachPfeil = await lage("titel");
  pruefe(Math.abs(nachPfeil.t - vorPfeil.t - 1) < 0.6, "Pfeiltaste schiebt die gewählte Box um 1 px");
  if (FOTOS) { await page.mouse.move(a.cx, a.cy); await page.mouse.down(); await page.mouse.move(a.cx + 3, a.cy + 1); await page.screenshot({ path: join(FOTOS, "test-anordnen.png") }); await page.mouse.up(); }
  await page.click('.fhm-layoutleiste [data-l="uebernehmen"]');
  await page.waitForFunction(() => !document.getElementById("fantasy-hauptmenue"));
  await page.waitForTimeout(100);
  await page.$eval('#fantasy-hauptmenue-konfig [data-knopf="speichern"]', (b) => b.click());
  await page.waitForTimeout(100);
  const k = await page.evaluate(() => game.settings.get("fantasy-hauptmenue", "konfiguration"));
  pruefe(k.textLage.titel?.anker === "mitte" && Math.abs(k.textLage.titel.x - 50) < 0.01 && k.textLage.ober?.anker === "links" && !!k.textLage.unter, "Lagen übernommen und gespeichert");
  pruefe(k.schriftStil.titel.groesse > 120, `Ecke ziehen vergrößert den Titel (${k.schriftStil.titel.groesse} %)`);
  // Gespeicherte Lage auf der Startseite
  await page.evaluate(() => game.modules.get("fantasy-hauptmenue").api.oeffnen());
  await page.waitForSelector('#fantasy-hauptmenue .fhm-frei[data-text="titel"]');
  const st = await lage("titel");
  pruefe(Math.abs(st.m - st.w / 2) < 2 && !(await page.evaluate(() => document.getElementById("fantasy-hauptmenue").classList.contains("fhm-layout"))), "Startseite zeigt den Titel an der gespeicherten Stelle, ohne Bearbeitungsrahmen");
  await page.evaluate(() => game.modules.get("fantasy-hauptmenue").api.schliessen());
  await page.waitForFunction(() => !document.getElementById("fantasy-hauptmenue"));
  // Esc bricht ab und lässt alles wie es war
  await page.evaluate(() => new window.__menues["fantasy-hauptmenue.gestalten"].type().render(true));
  await page.waitForSelector('#fantasy-hauptmenue-konfig [data-knopf="layoutAuto"]', { state: "attached" });
  pruefe(await page.$eval('#fantasy-hauptmenue-konfig [data-knopf="layoutAuto"]', (b) => !b.disabled), "„Automatisch anordnen“ ist bei frei platzierten Texten verfügbar");
  await page.$eval('#fantasy-hauptmenue-konfig [data-knopf="layout"]', (b) => b.click());
  await page.waitForSelector("#fantasy-hauptmenue.fhm-layout");
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => !document.getElementById("fantasy-hauptmenue"));
  await page.$eval('#fantasy-hauptmenue-konfig [data-knopf="layoutAuto"]', (b) => b.click());
  await page.waitForTimeout(50);
  await page.$eval('#fantasy-hauptmenue-konfig [data-knopf="speichern"]', (b) => b.click());
  await page.waitForTimeout(100);
  pruefe(await page.evaluate(() => Object.values(game.settings.get("fantasy-hauptmenue", "konfiguration").textLage).every((l) => l === null)), "Esc bricht ab; „Automatisch anordnen“ setzt alle Lagen zurück");
  await page.close();
}

// --- Logo skalieren, Texte von Hand umbrechen (Einstellungen und direkt im Anordnen-Modus)
{
  const st = vervollstaendigen({ titel: "Eins\r\nZwei  \n\n\n\nDrei", logoGroesse: 999 });
  pruefe(st.titel === "Eins\nZwei\n\nDrei" && st.logoGroesse === 300, "Umbrüche bleiben (gesäubert), Logo-Größe begrenzt");
  const logo = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="100"><rect width="400" height="100" fill="gold"/></svg>');
  const page = await seite({ vorher: `game.user = game.users[0]; await game.settings.set("fantasy-hauptmenue", "konfiguration", { anzeigen: "aus", stand: 2, position: "mitte", logo: ${JSON.stringify(logo)}, untertitel: "Unten", eintraege: [{ art: "fortsetzen" }] });`, breite: 1600, hoehe: 900 });
  await page.evaluate(() => game.modules.get("fantasy-hauptmenue").api.oeffnen());
  await page.waitForFunction(() => document.querySelector(".fhm-logo")?.complete);
  await page.waitForTimeout(300);
  const b100 = await page.$eval(".fhm-logo", (e) => e.getBoundingClientRect().width);
  await page.evaluate(async () => { const k = game.settings.get("fantasy-hauptmenue", "konfiguration"); k.logoGroesse = 150; await game.settings.set("fantasy-hauptmenue", "konfiguration", k); });
  await page.waitForTimeout(400);
  const b150 = await page.$eval(".fhm-logo", (e) => e.getBoundingClientRect().width);
  pruefe(Math.abs(b150 / b100 - 1.5) < 0.02, `Logo-Größe 150 % macht das Logo anderthalbmal so breit (${Math.round(b100)} → ${Math.round(b150)} px)`);
  await page.evaluate(() => game.modules.get("fantasy-hauptmenue").api.schliessen());
  await page.waitForFunction(() => !document.getElementById("fantasy-hauptmenue"));

  // Anordnen: Logo über die Ecke skalieren, Untertitel per Doppelklick zweizeilig machen
  await page.evaluate(() => new window.__menues["fantasy-hauptmenue.gestalten"].type().render(true));
  await page.waitForSelector('#fantasy-hauptmenue-konfig textarea[name="untertitel"]', { state: "attached" });
  await page.$eval('#fantasy-hauptmenue-konfig [data-knopf="layout"]', (b) => b.click());
  await page.waitForSelector("#fantasy-hauptmenue.fhm-layout .fhm-frei .fhm-logo");
  await page.waitForTimeout(200);
  await page.click('.fhm-frei[data-text="titel"]');
  const g = await page.$eval('.fhm-frei[data-text="titel"] .fhm-griff[data-griff="se"]', (e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, sichtbar: getComputedStyle(e).display !== "none" }; });
  pruefe(g.sichtbar, "Logo hat Eckgriffe");
  const vorLogo = await page.$eval(".fhm-logo", (e) => e.getBoundingClientRect().width);
  await page.mouse.move(g.x, g.y); await page.mouse.down(); await page.mouse.move(g.x + 60, g.y, { steps: 5 }); await page.mouse.up();
  const nachLogo = await page.$eval(".fhm-logo", (e) => e.getBoundingClientRect().width);
  pruefe(nachLogo > vorLogo + 60, "Ecke ziehen vergrößert das Logo sichtbar");
  await page.dblclick('.fhm-frei[data-text="unter"] .fhm-untertitel');
  await page.waitForSelector(".fhm-untertitel.fhm-bearbeitet");
  await page.keyboard.type("Erste");
  await page.keyboard.press("Enter");
  await page.keyboard.type("Zweite");
  await page.keyboard.press("Control+Enter");
  const zeilen = await page.$eval('.fhm-frei[data-text="unter"] .fhm-untertitel', (e) => ({ text: e.textContent, hoch: e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).fontSize), offen: e.isContentEditable }));
  pruefe(zeilen.text === "Erste\nZweite" && !zeilen.offen && zeilen.hoch > 1.8, `Doppelklick bearbeitet den Text, Enter bricht um (${JSON.stringify(zeilen.text)})`);
  await page.click('.fhm-layoutleiste [data-l="uebernehmen"]');
  await page.waitForFunction(() => !document.getElementById("fantasy-hauptmenue"));
  await page.waitForTimeout(100);
  pruefe(await page.$eval('#fantasy-hauptmenue-konfig textarea[name="untertitel"]', (e) => e.value) === "Erste\nZweite", "bearbeiteter Text steht im Einstellungsfenster");
  await page.$eval('#fantasy-hauptmenue-konfig [data-knopf="speichern"]', (b) => b.click());
  await page.waitForTimeout(100);
  const k = await page.evaluate(() => game.settings.get("fantasy-hauptmenue", "konfiguration"));
  pruefe(k.untertitel === "Erste\nZweite" && k.logoGroesse > 150, `Umbruch und Logo-Größe gespeichert (${k.logoGroesse} %)`);
  await page.close();

  const t2 = await seite({ vorher: `await game.settings.set("fantasy-hauptmenue", "konfiguration", { position: "mitte", titel: "Lange Reise\\nzum Ende\\nder Welt", eintraege: [{ art: "fortsetzen" }] });`, breite: 1600, hoehe: 900 });
  await t2.waitForTimeout(800);
  const z = await t2.$eval(".fhm-titel", (e) => Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight)));
  pruefe(z === 3, `von Hand umbrochener Titel zeigt drei Zeilen (${z})`);
  await t2.close();
}

// --- Eigene Startszene: Bereiche einzeln über der Szene, Foundrys Oberfläche dort ausblenden
{
  const page = await seite({ vorher: `game.scenes = { contents: [{ id: "start", uuid: "Scene.start", name: "Startszene" }, { id: "kampf", uuid: "Scene.kampf", name: "Kampf" }] }; await game.settings.set("fantasy-hauptmenue", "konfiguration", { anzeigen: "aus", stand: 2, startSzene: "Scene.start", gruppe: ["Actor.ailinn"], eintraege: [{ art: "fortsetzen" }, { art: "gruppe" }] });` });
  await page.evaluate(() => game.modules.get("fantasy-hauptmenue").api.bereich("gruppe"));
  await page.waitForSelector("#fantasy-hauptmenue.fhm-nur-bereich .fhm-karte");
  const nb = await page.evaluate(() => {
    const w = document.getElementById("fantasy-hauptmenue"), sicht = (s) => { const e = w.querySelector(s); return !!e && getComputedStyle(e).display !== "none"; };
    return { menue: sicht(".fhm-menue"), kopf: sicht(".fhm-kopf"), hg: sicht(".fhm-hintergrund"), x: sicht(".fhm-zu"), ui: document.body.classList.contains("fhm-ohne-oberflaeche"), toene: window.__toene.length };
  });
  pruefe(!nb.menue && !nb.kopf && !nb.hg && nb.x && !nb.ui && nb.toene === 0, "api.bereich: nur die Gruppe über der Szene, ohne Menü, Titel, Hintergrund und Musik");
  await page.click("#fantasy-hauptmenue .fhm-zu");
  await page.waitForFunction(() => !document.getElementById("fantasy-hauptmenue"));
  pruefe(true, "Schließen-X beendet die Bereichsansicht ganz");
  await page.evaluate(() => game.modules.get("fantasy-hauptmenue").api.bereich("spalten"));
  pruefe(await page.evaluate(() => !document.getElementById("fantasy-hauptmenue") && (window.__meldungen ?? []).some((m) => /nicht eingerichtet/.test(m))), "nicht eingerichteter Bereich öffnet nichts");
  // Spieler auf der Startszene: Oberfläche weg; andere Szene: wieder da
  await page.evaluate(() => { if (!document.querySelector("#sidebar")) document.body.insertAdjacentHTML("beforeend", '<div id="interface"><aside id="sidebar">S</aside></div>'); });
  await page.evaluate(() => { game.user = game.users[1]; Hooks.callAll("canvasReady", { scene: { id: "start", uuid: "Scene.start" } }); });
  const weg = await page.evaluate(() => document.body.classList.contains("fhm-szene-ohne-oberflaeche") && getComputedStyle(document.querySelector("#sidebar")).visibility === "hidden");
  await page.evaluate(() => Hooks.callAll("canvasReady", { scene: { id: "kampf", uuid: "Scene.kampf" } }));
  const da = await page.evaluate(() => !document.body.classList.contains("fhm-szene-ohne-oberflaeche"));
  await page.evaluate(() => { game.user = game.users[0]; Hooks.callAll("canvasReady", { scene: { id: "start", uuid: "Scene.start" } }); });
  const sl = await page.evaluate(() => !document.body.classList.contains("fhm-szene-ohne-oberflaeche"));
  pruefe(weg && da && sl, "Startszene blendet Foundrys Oberfläche für Spieler aus, nicht für die Spielleitung, andere Szenen unberührt");
  await page.evaluate(() => new window.__menues["fantasy-hauptmenue.gestalten"].type().render(true));
  await page.waitForSelector('#fantasy-hauptmenue-konfig select[name="startSzene"]', { state: "attached" });
  pruefe(await page.$eval('#fantasy-hauptmenue-konfig select[name="startSzene"]', (s) => s.value === "Scene.start" && [...s.options].some((o) => o.textContent === "Kampf")), "Einstellungen: Startszene aus den Szenen der Welt");
  await page.selectOption('#fantasy-hauptmenue-konfig select[name="startSzeneOberflaeche"]', "alle");
  await page.evaluate(() => { window.canvas = { scene: { id: "start", uuid: "Scene.start" } }; });
  await page.$eval('#fantasy-hauptmenue-konfig [data-knopf="speichern"]', (b) => b.click());
  await page.waitForTimeout(100);
  pruefe(await page.evaluate(() => document.body.classList.contains("fhm-szene-ohne-oberflaeche")), "„für alle“ blendet auch für die Spielleitung aus, sofort nach dem Speichern");
  await page.close();
}

// --- Szene als Hintergrund: Startseite über der Startszene, Klicks auf freie Stellen gehen an die Szene
{
  const szenen = `window.__angesehen = []; const sz = (id, name) => ({ id, uuid: "Scene." + id, name, async view() { window.canvas = { scene: this }; window.__angesehen.push(id); Hooks.callAll("canvasReady", window.canvas); } });
    game.scenes = { contents: [sz("start", "Startszene"), sz("kampf", "Kampf")], get(id) { return this.contents.find((x) => x.id === id); } };
    game.scenes.active = game.scenes.get("kampf"); window.canvas = { scene: game.scenes.get("kampf") };
    window.Scene = { create: async (d) => { window.__szeneAngelegt = d; const s = sz("neu", d.name); game.scenes.contents.push(s); return s; } };`;
  const page = await seite({ vorher: `${szenen} await game.settings.set("fantasy-hauptmenue", "konfiguration", { position: "links", titel: "Über der Szene", szeneHintergrund: true, startSzene: "Scene.start", eintraege: [{ art: "fortsetzen" }, { art: "einstellungen" }] });`, breite: 1600, hoehe: 900 });
  await page.waitForSelector("#fantasy-hauptmenue.fhm-ueber-szene");
  const u = await page.evaluate(() => {
    const w = document.getElementById("fantasy-hauptmenue"), hg = w.querySelector(".fhm-hintergrund");
    const frei = document.elementFromPoint(innerWidth * 0.62, innerHeight * 0.55);
    const knopf = document.querySelector(".fhm-eintrag").getBoundingClientRect();
    const aufKnopf = document.elementFromPoint(knopf.left + knopf.width / 2, knopf.top + knopf.height / 2);
    return { szene: canvas.scene.id, hg: !hg || getComputedStyle(hg).display === "none", frei: !w.contains(frei), knopf: !!aufKnopf?.closest(".fhm-eintrag") };
  });
  pruefe(u.szene === "start" && u.hg, "Startseite schaltet diesen Client auf die Startszene, eigener Hintergrund aus");
  pruefe(u.frei && u.knopf, "Klicks auf freie Stellen gehen an die Szene, Menüeinträge bleiben klickbar");
  await page.click('.fhm-eintrag[data-art="fortsetzen"]');
  await page.waitForFunction(() => !document.getElementById("fantasy-hauptmenue"));
  await page.waitForFunction(() => canvas.scene.id === "kampf", null, { timeout: 2000 }).catch(() => {});
  pruefe(await page.evaluate(() => canvas.scene.id === "kampf" && window.__angesehen.join() === "start,kampf"), "„Fortsetzen“ kehrt zur vorher gesehenen Szene zurück");
  await page.close();

  const sl = await seite({ vorher: `${szenen} game.user = game.users[0]; await game.settings.set("fantasy-hauptmenue", "konfiguration", { anzeigen: "aus", stand: 2, titel: "Sturmwacht", hintergrund: "data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900"/>')}" });` });
  await sl.evaluate(() => new window.__menues["fantasy-hauptmenue.gestalten"].type().render(true));
  await sl.waitForSelector('#fantasy-hauptmenue-konfig [data-knopf="szeneAnlegen"]', { state: "attached" });
  await sl.$eval('#fantasy-hauptmenue-konfig [data-knopf="szeneAnlegen"]', (b) => b.click());
  await sl.waitForFunction(() => document.querySelector('#fantasy-hauptmenue-konfig select[name="startSzene"]')?.value === "Scene.neu");
  const d = await sl.evaluate(() => ({ ...window.__szeneAngelegt, haken: document.querySelector('#fantasy-hauptmenue-konfig input[name="szeneHintergrund"]').checked }));
  pruefe(d.width === 1600 && d.height === 900 && d.background.src.startsWith("data:image/svg") && d.grid.type === 0 && d.padding === 0 && d.tokenVision === false && d.name === "Sturmwacht" && d.haken, "„Szene aus dem Startbild anlegen“: randlose Szene in Bildgröße, ohne Raster und Sicht, gleich gewählt");
  await sl.close();
}

// --- „Fortsetzen“ an die Szene gekoppelt
{
  const vorher = (extra = "") => `const sz = (id) => ({ id, uuid: "Scene." + id, name: id, async view() { window.canvas = { scene: this }; } });
    game.scenes = { contents: [sz("start"), sz("kampf")], get(id) { return this.contents.find((x) => x.id === id); } }; game.scenes.active = game.scenes.get("start");
    await game.settings.set("fantasy-hauptmenue", "konfiguration", { position: "leiste", startSzene: "Scene.start"${extra}, eintraege: [{ art: "fortsetzen" }, { art: "einstellungen" }] });`;
  const page = await seite({ vorher: vorher() });
  const hat = () => page.evaluate(() => !!document.querySelector('#fantasy-hauptmenue .fhm-eintrag[data-art="fortsetzen"]'));
  pruefe(!(await hat()), "Startszene aktiv: Spieler sehen kein „Fortsetzen“");
  await page.evaluate(() => { game.scenes.active = game.scenes.get("kampf"); Hooks.callAll("updateScene", game.scenes.active, { active: true }); });
  await page.waitForFunction(() => !!document.querySelector('#fantasy-hauptmenue .fhm-eintrag[data-art="fortsetzen"]'), null, { timeout: 2000 }).catch(() => {});
  pruefe(await hat(), "Spielszene aktiviert: „Fortsetzen“ erscheint sofort");
  await page.evaluate(() => { game.scenes.active = game.scenes.get("start"); Hooks.callAll("updateScene", game.scenes.active, { active: true }); });
  await page.waitForFunction(() => !document.querySelector('#fantasy-hauptmenue .fhm-eintrag[data-art="fortsetzen"]'), null, { timeout: 2000 }).catch(() => {});
  pruefe(!(await hat()), "Startszene wieder aktiv: „Fortsetzen“ verschwindet");
  await page.close();
  const sl = await seite({ vorher: `game.user = game.users[0]; ${vorher(', anzeigen: "alle"')}` });
  pruefe(await sl.evaluate(() => !!document.querySelector('#fantasy-hauptmenue .fhm-eintrag[data-art="fortsetzen"]')), "Spielleitung behält „Fortsetzen“ auch auf der Startszene");
  await sl.close();
  const aus = await seite({ vorher: vorher(", fortsetzenAnSzene: false") });
  pruefe(await aus.evaluate(() => !!document.querySelector('#fantasy-hauptmenue .fhm-eintrag[data-art="fortsetzen"]')), "abgeschaltet: „Fortsetzen“ immer sichtbar");
  await aus.close();
}

// --- Weltkarte aus Bild, Journal (Bildseiten) oder der Weltkarte des Systems
{
  const svg = (farbe) => "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500"><rect width="800" height="500" fill="${farbe}"/></svg>`);
  const journal = `const kj = { uuid: "JournalEntry.karten", documentName: "JournalEntry", name: "Karten", sheet: { render: () => window.__geoeffnet.push("kartenjournal") }, pages: [
      { uuid: "JournalEntry.karten.JournalEntryPage.r", name: "Region", type: "image", src: ${JSON.stringify(svg("#226"))}, sort: 2 },
      { uuid: "JournalEntry.karten.JournalEntryPage.w", name: "Welt", type: "image", src: ${JSON.stringify(svg("#262"))}, sort: 1, image: { caption: "Die bekannte Welt" } },
      { uuid: "JournalEntry.karten.JournalEntryPage.g", name: "Geheim", type: "image", src: ${JSON.stringify(svg("#622"))}, sort: 3, testUserPermission: () => false },
      { uuid: "JournalEntry.karten.JournalEntryPage.t", name: "Text", type: "text", sort: 4 }] };
    const nurText = { uuid: "JournalEntry.text", documentName: "JournalEntry", name: "Nur Text", sheet: { render: () => window.__geoeffnet.push("textjournal") }, pages: [{ uuid: "x", name: "T", type: "text" }] };
    const alt = window.fromUuid; window.fromUuid = async (u) => (u === kj.uuid ? kj : u === nurText.uuid ? nurText : alt(u));`;
  const page = await seite({ vorher: `${journal} await game.settings.set("fantasy-hauptmenue", "konfiguration", { position: "leiste", eintraege: [{ art: "karte", ziel: "JournalEntry.karten" }, { art: "karte", name: "Leer", ziel: "JournalEntry.text" }, { art: "karte", name: "System", ziel: "system:weltkarte" }] });` });
  await page.click('.fhm-eintrag[data-index="0"]');
  await page.waitForSelector(".fhm-kartenreiter");
  const k1 = await page.evaluate(() => ({ reiter: [...document.querySelectorAll(".fhm-kartenreiter button")].map((b) => b.textContent).join(), bild: document.querySelector(".fhm-landkarte-bild").getAttribute("src").includes("%23262"), alt: document.querySelector(".fhm-landkarte-bild").alt }));
  pruefe(k1.reiter === "Welt,Region" && k1.bild && k1.alt === "Die bekannte Welt", "Journal als Weltkarte: sichtbare Bildseiten in Reihenfolge als Auswahl, Geheimes und Text fehlen");
  await page.click('.fhm-kartenreiter button[data-karte="1"]');
  await page.waitForFunction(() => document.querySelector(".fhm-landkarte-bild")?.getAttribute("src").includes("%23226"));
  pruefe(true, "Auswahl wechselt die Karte");
  await page.click(".fhm-zu");
  await page.click('.fhm-eintrag[data-index="1"]');
  await page.waitForSelector(".fhm-bereich-leer-mit-knopf");
  await page.click('.fhm-bereich-leer-mit-knopf [data-bereich-aktion="journal-ganz"]');
  pruefe(await page.evaluate(() => window.__geoeffnet.includes("textjournal")), "Journal ohne Bildseite: Hinweis und Knopf zum Journal");
  await page.click(".fhm-zu");
  await page.click('.fhm-eintrag[data-index="2"]');
  await page.waitForTimeout(200);
  pruefe(await page.evaluate(() => (window.__meldungen ?? []).some((m) => /nicht verfügbar/.test(m)) && document.querySelector(".fhm-panel").hidden), "System-Weltkarte ohne Midgard: Hinweis, kein leerer Bereich");
  await page.evaluate(() => { window.__weltkarte = 0; game.midgard = { weltkarte: () => window.__weltkarte++ }; });
  await page.click('.fhm-eintrag[data-index="2"]');
  pruefe(await page.evaluate(() => window.__weltkarte === 1 && document.querySelector(".fhm-panel").hidden), "System-Weltkarte (Midgard 5 CMT): öffnet game.midgard.weltkarte() als eigenes Fenster");
  await page.close();
  const api = await seite({ vorher: `window.__weltkarte = 0; game.midgard = { weltkarte: () => window.__weltkarte++ }; await game.settings.set("fantasy-hauptmenue", "konfiguration", { anzeigen: "aus", stand: 2, eintraege: [{ art: "karte", ziel: "system:weltkarte" }] });` });
  await api.evaluate(() => game.modules.get("fantasy-hauptmenue").api.bereich("karte"));
  pruefe(await api.evaluate(() => window.__weltkarte === 1 && !document.getElementById("fantasy-hauptmenue")), "auch über api.bereich(\"karte\") für Szenenknöpfe, ohne leere Startseite");
  await api.close();

  const sl = await seite({ vorher: `game.user = game.users[0]; game.midgard = { weltkarte() {} }; await game.settings.set("fantasy-hauptmenue", "konfiguration", { anzeigen: "aus", stand: 2, eintraege: [{ art: "karte", ziel: "" }] });` });
  await sl.evaluate(() => new window.__menues["fantasy-hauptmenue.gestalten"].type().render(true));
  await sl.waitForSelector('#fantasy-hauptmenue-konfig [data-systemkarte="e.0.ziel"]', { state: "attached" });
  await sl.$eval('#fantasy-hauptmenue-konfig [data-systemkarte="e.0.ziel"]', (b) => b.click());
  pruefe(await sl.$eval('#fantasy-hauptmenue-konfig input[name="e.0.ziel"]', (e) => e.value === "system:weltkarte" && e.classList.contains("fhm-ziel")), "Einstellungen: Knopf „Weltkarte des Spielsystems“, Zielfeld nimmt auch Journale an");
  await sl.close();
}

// --- Musik aus einer Playlist: nacheinander, von vorn, gemischt, nur lokal, endet beim Schließen
{
  const spur = () => window.__klaenge.filter((k) => k.src?.startsWith("musik/")).map((k) => k.src.slice(6, -4)).join("");
  const page = await seite({ vorher: `await game.settings.set("fantasy-hauptmenue", "konfiguration", { position: "leiste", titel: "Alt", musik: "musik/thema.ogg", musikListe: "Playlist.taverne", eintraege: [{ art: "fortsetzen" }, { art: "einstellungen" }] });` });
  await page.waitForFunction(() => window.__klaenge?.some((k) => k.src === "musik/a.ogg"));
  pruefe(await page.evaluate(() => { const k = window.__klaenge.find((x) => x.src === "musik/a.ogg"); return k.loop === false && !window.__klaenge.some((x) => x.src === "musik/thema.ogg"); }), "Playlist hat Vorrang, erstes Stück ohne Schleife");
  for (const n of [1, 2, 3]) {
    await page.evaluate(() => window.__klaenge.filter((k) => k.src?.startsWith("musik/")).at(-1).ende());
    await page.waitForFunction((n) => window.__klaenge.filter((k) => k.src?.startsWith("musik/")).length === n + 1, n);
  }
  pruefe(await page.evaluate(spur) === "abca", "Stücke in der Reihenfolge der Playlist, danach von vorn");
  await page.evaluate(async () => { const k = game.settings.get("fantasy-hauptmenue", "konfiguration"); k.titel = "Neu"; await game.settings.set("fantasy-hauptmenue", "konfiguration", k); });
  await page.waitForFunction(() => document.querySelector(".fhm-titel")?.textContent === "Neu");
  pruefe(await page.evaluate(spur) === "abca", "Neuaufbau nach Einstellungsänderung startet die Playlist nicht neu");
  await page.evaluate(() => game.modules.get("fantasy-hauptmenue").api.schliessen());
  await page.waitForFunction(() => !document.getElementById("fantasy-hauptmenue"));
  const nachher = await page.evaluate(() => { const l = window.__klaenge.at(-1); l.ende(); return window.__klaenge.length; });
  await page.waitForTimeout(150);
  pruefe(await page.evaluate((n) => window.__klaenge.length === n, nachher), "nach dem Schließen spielt kein weiteres Stück");
  await page.close();

  const z = await seite({ vorher: `await game.settings.set("fantasy-hauptmenue", "konfiguration", { position: "leiste", musikListe: "Playlist.taverne", musikZufall: true, eintraege: [{ art: "fortsetzen" }] });` });
  await z.waitForFunction(() => window.__klaenge?.some((k) => k.src?.startsWith("musik/")));
  for (const n of [1, 2]) {
    await z.evaluate(() => window.__klaenge.filter((k) => k.src?.startsWith("musik/")).at(-1).ende());
    await z.waitForFunction((n) => window.__klaenge.filter((k) => k.src?.startsWith("musik/")).length === n + 1, n);
  }
  pruefe(await z.evaluate(spur).then((r) => [...r].sort().join("") === "abc"), "gemischt: jede Runde spielt jedes Stück einmal");
  await z.close();

  const sl = await seite({ vorher: `game.user = game.users[0]; await game.settings.set("fantasy-hauptmenue", "konfiguration", { anzeigen: "aus", stand: 2 });` });
  await sl.evaluate(() => new window.__menues["fantasy-hauptmenue.gestalten"].type().render(true));
  await sl.waitForSelector('#fantasy-hauptmenue-konfig select[name="musikListe"]', { state: "attached" });
  pruefe(await sl.$eval('#fantasy-hauptmenue-konfig select[name="musikListe"]', (s) => [...s.options].some((o) => o.value === "Playlist.taverne" && o.textContent === "Taverne")), "Einstellungen bieten die Playlists der Welt an");
  await sl.click('#fantasy-hauptmenue-konfig [data-reiter-knopf="ton"]');
  await sl.selectOption('#fantasy-hauptmenue-konfig select[name="musikListe"]', "Playlist.taverne");
  await sl.check('#fantasy-hauptmenue-konfig input[name="musikZufall"]');
  await sl.click('#fantasy-hauptmenue-konfig [data-ton-probe="musik"]');
  await sl.waitForFunction(() => window.__klaenge?.some((k) => k.src === "musik/a.ogg"));
  await sl.click('#fantasy-hauptmenue-konfig [data-knopf="speichern"]');
  pruefe(await sl.evaluate(() => { const k = game.settings.get("fantasy-hauptmenue", "konfiguration"); return k.musikListe === "Playlist.taverne" && k.musikZufall === true; }), "Playlist und „gemischt“ gespeichert, Probe spielt das erste Stück");
  await sl.close();
}

// --- Ohne Neuladen: Einstellungen wirken sofort; Lautstärke je Ton; Vorhang beim Laden
{
  const page = await seite({ vorher: `await game.settings.set("fantasy-hauptmenue", "konfiguration", { position: "leiste", titel: "Alt", musik: "musik/thema.ogg", klangHover: "klang/hover.ogg", lautstaerke: { musik: 40, hover: 25, klick: 100 }, gruppe: ["Actor.ailinn"], eintraege: [{ art: "fortsetzen" }, { art: "gruppe" }, { art: "einstellungen" }] });` });
  await page.waitForFunction(() => window.__toene.some((t) => t.src === "musik/thema.ogg"));
  pruefe(await page.evaluate(() => Math.abs(window.__toene.find((t) => t.src === "musik/thema.ogg").volume - 0.5 * 0.4) < 0.001), "Musik: Foundrys Playlist-Regler mal 40 %");
  await page.hover('.fhm-eintrag[data-index="1"]');
  await page.waitForFunction(() => window.__toene.some((t) => t.src === "klang/hover.ogg"));
  pruefe(await page.evaluate(() => Math.abs(window.__toene.find((t) => t.src === "klang/hover.ogg").volume - 0.5 * 0.25) < 0.001), "Auswahlklang: Oberflächen-Regler mal 25 %");
  await page.click('.fhm-eintrag[data-art="gruppe"]');
  await page.waitForSelector(".fhm-karte");
  const tonAnzahl = await page.evaluate(() => window.__toene.filter((t) => t.src === "musik/thema.ogg").length);
  await page.evaluate(async () => { const k = game.settings.get("fantasy-hauptmenue", "konfiguration"); k.titel = "Neu"; k.thema = "frost"; k.lautstaerke.musik = 80; await game.settings.set("fantasy-hauptmenue", "konfiguration", k); });
  await page.waitForFunction(() => document.querySelector(".fhm-titel")?.textContent === "Neu");
  const nach = await page.evaluate(() => ({ thema: document.getElementById("fantasy-hauptmenue").className.includes("fhm-thema-frost"), bereich: !!document.querySelector(".fhm-karte"), sofort: document.getElementById("fantasy-hauptmenue").classList.contains("fhm-sofort"), anzahl: document.querySelectorAll("#fantasy-hauptmenue").length }));
  pruefe(nach.thema && nach.bereich && nach.sofort && nach.anzahl === 1, "gespeicherte Einstellungen wirken sofort, offener Bereich bleibt offen, ohne erneute Einblendung");
  pruefe(await page.evaluate((n) => window.__toene.filter((t) => t.src === "musik/thema.ogg").length === n, tonAnzahl), "Musik läuft beim Neuaufbau weiter (kein Neustart)");
  await page.close();

  const v = await seite({ vorher: `await game.settings.set("fantasy-hauptmenue", "konfiguration", { hintergrund: "/icons/bg.svg" });` });
  pruefe(await v.evaluate(() => window.__vorhangNachSetup()), "Vorhang erscheint schon beim Setup");
  await v.waitForFunction(() => !document.getElementById("fhm-vorhang"), null, { timeout: 3000 }).catch(() => {});
  await v.close();

  const sl = await seite({ vorher: `game.user = game.users[0]; await game.settings.set("fantasy-hauptmenue", "konfiguration", { anzeigen: "aus", stand: 2, klangKlick: "klang/klick.ogg" });` });
  await sl.evaluate(() => new window.__menues["fantasy-hauptmenue.gestalten"].type().render(true));
  await sl.waitForSelector(".fhm-reiter");
  await sl.click('#fantasy-hauptmenue-konfig [data-reiter-knopf="ton"]');
  await sl.fill('#fantasy-hauptmenue-konfig input[name="ton.klick"]', "35");
  pruefe(await sl.$eval('#fantasy-hauptmenue-konfig [data-ton-anzeige="klick"]', (o) => o.textContent) === "35 %", "Lautstärkeregler zeigt den Wert");
  await sl.click('#fantasy-hauptmenue-konfig [data-ton-probe="klick"]');
  await sl.waitForFunction(() => window.__toene.some((t) => t.src === "klang/klick.ogg"));
  pruefe(await sl.evaluate(() => Math.abs(window.__toene.find((t) => t.src === "klang/klick.ogg").volume - 0.5 * 0.35) < 0.001), "Probehören mit eingestellter Lautstärke");
  await sl.click('#fantasy-hauptmenue-konfig [data-knopf="speichern"]');
  pruefe(await sl.evaluate(() => game.settings.get("fantasy-hauptmenue", "konfiguration").lautstaerke.klick === 35), "Lautstärke gespeichert");
  await sl.close();
}

// --- Schriftgrößen je Element; Leiste gleich groß, egal wann die Schrift lädt
{
  const konf = `await game.settings.set("fantasy-hauptmenue", "konfiguration", { position: "leiste", schriftMenue: "Pixelify Sans", eintraege: ["fortsetzen", "gruppe", "personen", "einstellungen", "abmelden"].map((art) => ({ art })), gruppe: ["Actor.ailinn"] });`;
  const messe = (p) => p.$$eval(".fhm-menue li", (l) => ({ reihen: new Set(l.map((li) => li.offsetTop)).size, groesse: parseFloat(getComputedStyle(l[0].firstElementChild).fontSize) }));
  const schnell = await seite({ vorher: konf, breite: 1920, hoehe: 1050 });
  await schnell.waitForTimeout(1800);
  const a = await messe(schnell);
  await schnell.close();
  const lahm = await seite({ vorher: konf, breite: 1920, hoehe: 1050, langsam: /PixelifySans/ });
  await lahm.waitForTimeout(3500);
  const b = await messe(lahm);
  pruefe(a.reihen === 1 && b.reihen === 1 && Math.abs(a.groesse - b.groesse) < 1.5, `Leiste einzeilig und gleich groß, auch wenn die Schrift spät lädt (${a.groesse.toFixed(1)} / ${b.groesse.toFixed(1)} px)`);
  await lahm.close();

  const gr = await seite({ vorher: konf.replace('position: "leiste",', 'position: "leiste", titel: "Titel", obertitel: "Ober", untertitel: "Unter", schriftStil: { titel: { groesse: 50 }, ober: { groesse: 150 }, unter: { groesse: 200 }, menue: { groesse: 70 }, karten: { groesse: 130 } },'), breite: 1920, hoehe: 1050 });
  const basis = await seite({ vorher: konf.replace('position: "leiste",', 'position: "leiste", titel: "Titel", obertitel: "Ober", untertitel: "Unter",'), breite: 1920, hoehe: 1050 });
  await gr.waitForTimeout(800); await basis.waitForTimeout(800);
  const groessen = (p) => p.evaluate(() => Object.fromEntries([["titel", ".fhm-titel"], ["ober", ".fhm-obertitel"], ["unter", ".fhm-untertitel"], ["menue", ".fhm-eintrag"]].map(([n, s]) => [n, parseFloat(getComputedStyle(document.querySelector(s)).fontSize)])));
  const g = await groessen(gr), o = await groessen(basis);
  const q = (n) => g[n] / o[n];
  pruefe(Math.abs(q("titel") - 0.5) < 0.05 && Math.abs(q("ober") - 1.5) < 0.08 && Math.abs(q("unter") - 2) < 0.1 && q("menue") < 0.75, `Schriftgrößen je Element (Titel ${q("titel").toFixed(2)}, Zeile ${q("ober").toFixed(2)}, Untertitel ${q("unter").toFixed(2)}, Menü ${q("menue").toFixed(2)})`);
  await gr.click('.fhm-eintrag[data-art="gruppe"]'); await basis.click('.fhm-eintrag[data-art="gruppe"]');
  await gr.waitForSelector(".fhm-karte"); await basis.waitForSelector(".fhm-karte"); await gr.waitForTimeout(900); await basis.waitForTimeout(900);
  const kn = (p) => p.$eval(".fhm-karte-kopf h3", (h) => parseFloat(getComputedStyle(h).fontSize));
  pruefe(Math.abs((await kn(gr)) / (await kn(basis)) - 1.3) < 0.12, "Kartenschrift mit 130 %");
  await gr.close(); await basis.close();
}

// --- Leiste unten, Foundry-Oberfläche sichtbar, Untermenü
{
  const k = {
    ...STANDARD, position: "leiste", oberflaeche: "sichtbar", titelStil: "leuchten", gewicht: "300", obertitel: "Die Ketten von", titel: "Astrea", untertitel: "",
    akte: [{ name: "Akt I: Der Dschungel", bild: "welt/akt1.jpg", akzent: "#9fd36c" }, { name: "Akt II: Der Hafen", bild: "welt/akt2.jpg", akzent: "" }], aktuellerAkt: 0,
    gruppeZeigen: false, tipps: "Ein Zwerg vergisst nie eine Schuld.",
    eintraege: [
      { art: "untermenue", name: "Gruppe" }, { art: "charakter", ebene: 1 }, { art: "url", name: "Bogenvorlage", ziel: "https://example.org/bogen", ebene: 1 },
      { art: "untermenue", name: "Lore" }, { art: "journal", name: "Chronik", ziel: "JournalEntry.chronik", ebene: 1 }, { art: "makro", name: "Gerücht", ziel: "Macro.wurf", ebene: 1, sichtbar: "sl" },
      { art: "untermenue", name: "Leer" }, { art: "makro", ziel: "Macro.wurf", ebene: 1, sichtbar: "sl" },
      { art: "szene", name: "Welt", ziel: "Scene.karte" }, { art: "einstellungen", name: "Systeme" }, { art: "fortsetzen", name: "Spielen" },
    ],
  };
  const page = await seite({ vorher: `window.__oberflaecheBauen(); await game.settings.set("fantasy-hauptmenue", "konfiguration", ${JSON.stringify(k)});` });
  const lage = await page.evaluate(() => {
    const w = document.getElementById("fantasy-hauptmenue");
    return { dahinter: w.previousElementSibling?.id, z: w.style.zIndex, versteckt: ["#interface", "#ui-left", "#sidebar", "#hotbar"].every((s) => getComputedStyle(document.querySelector(s)).visibility === "hidden"), rolle: w.getAttribute("role") };
  });
  pruefe(lage.dahinter === "interface" && lage.z === "30", "Foundry 13: direkt hinter #interface mit gleicher Stapelhöhe");
  pruefe(lage.versteckt, "Werkzeuge, Seitenleiste und Hotbar auf der Startseite ausgeblendet");
  pruefe(lage.rolle === "region", "keine modale Rolle, wenn Foundry bedienbar bleibt");
  pruefe(await page.$eval(".fhm-hintergrund img", (i) => i.getAttribute("src")) === "welt/akt1.jpg" && (await page.$eval(".fhm-untertitel", (e) => e.textContent)) === "Akt I: Der Dschungel", "Hintergrund und Untertitel aus dem laufenden Akt");
  pruefe(await page.$eval("#fantasy-hauptmenue", (e) => e.style.getPropertyValue("--fhm-akzent")) === "#9fd36c", "Akzentfarbe des Akts");
  pruefe((await eintraege(page)).join() === "untermenue,untermenue,szene,einstellungen,fortsetzen", "oberste Ebene; Untermenü ohne sichtbare Einträge entfällt");
  pruefe(await page.$eval(".fhm-obertitel", (e) => e.textContent) === "Die Ketten von" && (await page.$eval(".fhm-kopf", (e) => e.classList.contains("fhm-titelstil-leuchten"))), "Obertitel und Titelstil Leuchten");
  pruefe(await page.$eval("#fantasy-hauptmenue", (e) => e.style.getPropertyValue("--fhm-gewicht")) === "300", "Schriftstärke als Variable");
  pruefe(await page.$eval(".fhm-unter .fhm-tipp", (e) => !!e.textContent) && (await page.$eval(".fhm-fuss", (e) => getComputedStyle(e).display)) === "none", "Tipp unter der Leiste, keine Fußzeile über der Hotbar");
  pruefe(await page.evaluate(() => !document.getElementById("fantasy-hauptmenue").contains(document.activeElement)), "kein Fokusraub: Tastatur bleibt bei Foundry");
  await page.waitForTimeout(2600);
  const reihe = await page.$$eval(".fhm-eintrag", (l) => l.map((b) => Math.round(b.getBoundingClientRect().top)));
  pruefe(new Set(reihe).size === 1, `Einträge stehen in einer Reihe (${reihe})`);
  if (FOTOS) await page.screenshot({ path: join(FOTOS, "test-leiste.png") });

  await page.evaluate(() => { window.__escFoundry = 0; window.addEventListener("keydown", (e) => { if (e.key === "Escape") window.__escFoundry++; }); });
  await page.keyboard.press("Escape");
  pruefe(await offen(page) && (await page.evaluate(() => window.__escFoundry)) === 1, "Esc außerhalb des Menüs geht an Foundry, Startseite bleibt");

  await page.hover('.fhm-eintrag[data-index="2"]');
  pruefe(await page.evaluate(() => { const l = document.querySelector(".fhm-linie"); return !!l && l.children.length === 0 && !document.querySelector(".fhm-zeiger"); }), "Linie ohne Perle bzw. Markierung");

  await page.click('.fhm-eintrag[data-index="1"]'); // durch #interface hindurch klickbar
  pruefe((await eintraege(page)).join() === "journal" && (await page.$eval(".fhm-ebenentitel", (e) => e.textContent)) === "Lore", "Untermenü „Lore“: nur der Eintrag für Spieler, Ebenentitel");
  pruefe(await page.$eval(".fhm-heim", (b) => !b.hidden && b.textContent.includes("Zurück (Home)")), "„Zurück (Home)“ erscheint");
  pruefe(await page.$eval(".fhm-unter .fhm-tipp", (e) => getComputedStyle(e).display) === "none", "Tipp weicht im Untermenü");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Escape");
  pruefe((await eintraege(page)).length === 5 && (await page.evaluate(() => window.__escFoundry)) === 1, "Esc im Untermenü führt zurück, ohne Foundry zu erreichen");
  await page.click('.fhm-eintrag[data-index="0"]');
  await page.click('.fhm-eintrag[data-art="charakter"]');
  pruefe(await offen(page) && (await page.evaluate(() => window.__geoeffnet.includes("bogen:ailinn"))), "sichtbar: Bogen öffnet über der Startseite, die offen bleibt");
  await page.click(".fhm-heim");
  pruefe((await eintraege(page)).length === 5, "„Zurück (Home)“ führt zur obersten Ebene");
  await page.click('.fhm-eintrag[data-art="szene"]');
  pruefe(await zu(page) && (await page.evaluate(() => window.__geoeffnet.includes("szene"))), "Szene: Startseite schließt, Szene wird betrachtet");
  await page.evaluate(async () => {
    const m = await import("/modules/fantasy-hauptmenue/module/menue.mjs");
    await m.schliessen();
    const k = game.settings.get("fantasy-hauptmenue", "konfiguration");
    await m.oeffnen({ ...k, titelAusAkt: true, obertitel: "Zeit der Asche · Kapitel {nr}", akte: [{ name: "Gegen die Scharlachrote Triade", bild: "welt/akt1.jpg", akzent: "" }], aktuellerAkt: 0 });
  });
  const passt = await page.evaluate(() => { const h = document.querySelector(".fhm-titel"), k = document.querySelector(".fhm-kopf"); const lh = parseFloat(getComputedStyle(h).lineHeight); return { text: h.textContent, ober: document.querySelector(".fhm-obertitel").textContent, zeilen: Math.round(h.getBoundingClientRect().height / lh), breit: h.scrollWidth <= k.clientWidth + 1 }; });
  pruefe(passt.text === "Gegen die Scharlachrote Triade" && passt.ober === "Zeit der Asche · Kapitel 1", "Aktname als großer Titel, Nummer im Obertitel");
  pruefe(passt.zeilen <= 2 && passt.breit, `langer Titel passt in höchstens zwei Zeilen (${passt.zeilen})`);
  await page.close();
}

// --- Foundry 14: #interface ohne Stapelhöhe, #board und #pause dahinter im DOM
{
  const oben = (sel) => { const e = document.querySelector(sel), r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return e === t || e.contains(t); };
  // Alle sichtbaren Bedienelemente außerhalb der Leiste (Foundrys wie die eigenen)
  const fremdeKnoepfe = () => [...document.querySelectorAll("button, a, input, textarea, select, [role=button]")]
    // erlaubt: die Leiste und das Schließen-X oben rechts (ausdrücklich gewünscht)
    .filter((e) => !e.closest(".fhm-menue") && !e.matches(".fhm-zu") && e.getBoundingClientRect().width > 1 && getComputedStyle(e).visibility !== "hidden")
    .map((e) => e.id || e.className || e.tagName);
  const k = { ...STANDARD, position: "leiste", oberflaeche: "sichtbar", effekt: "keine", gruppeZeigen: true, gruppe: ["Actor.ailinn"], musik: "musik.ogg", ankuendigung: "Freitag",
    eintraege: [{ art: "fortsetzen" }, { art: "charakter" }, { art: "einstellungen" }] };
  for (const modus of ["sichtbar", "verdecken"]) {
    const page = await seite({ vorher: `window.__oberflaecheBauen14(); await game.settings.set("fantasy-hauptmenue", "konfiguration", ${JSON.stringify({ ...k, oberflaeche: modus })});` });
    await page.waitForTimeout(2600);
    const lage = await page.evaluate(([o, f]) => {
      const oben = new Function(`return (${o})`)(), fremde = new Function(`return (${f})`)();
      const w = document.getElementById("fantasy-hauptmenue");
      return { dahinter: w.previousElementSibling?.id, z: w.style.zIndex, eintraege: [...w.querySelectorAll(".fhm-eintrag")].every((b, i) => oben(`.fhm-eintrag[data-index="${i}"]`)), fremde: fremde(), ankuendigung: !!w.querySelector(".fhm-ankuendigung") };
    }, [oben.toString(), fremdeKnoepfe.toString()]);
    pruefe(lage.dahinter === "board" && lage.z === "31", `Foundry 14 (${modus}): hinter #board, über der Oberfläche, unter den Fenstern (z ${lage.z})`);
    pruefe(lage.eintraege, `Foundry 14 (${modus}): Einträge liegen über Spielfläche und Pausenbild`);
    pruefe(!lage.fremde.length && lage.ankuendigung, `Foundry 14 (${modus}): außer Leiste und Schließen-X keine Knöpfe, auch nicht Foundrys eigene (${lage.fremde.join()})`);
    await page.click('.fhm-eintrag[data-art="charakter"]');
    pruefe(await offen(page) && (await page.evaluate(() => window.__geoeffnet.includes("bogen:ailinn"))), `Foundry 14 (${modus}): Klick auf einen Eintrag kommt an`);
    await page.click('.fhm-eintrag[data-art="fortsetzen"]');
    await page.waitForTimeout(100);
    pruefe(await page.evaluate(() => ["#ui-left", "#hotbar", "#sidebar", "#spielerzeile"].every((s) => getComputedStyle(document.querySelector(s)).visibility === "visible")), `Foundry 14 (${modus}): nach „Fortsetzen“ ist Foundrys Oberfläche zurück`);
    await page.close();
  }
}

// --- Spielleitung: Anzeige-Regeln und Einstellungsfenster
{
  const page = await seite({ vorher: `game.user = game.users[0]; await game.settings.set("fantasy-hauptmenue", "konfiguration", { anzeigen: "spieler", stand: 2, eintraege: [{ art: "fortsetzen" }, { art: "charakter" }, { art: "journal" }, { art: "einstellungen" }, { art: "abmelden" }] });` });
  pruefe(!(await offen(page)), "„nur Spielern“: Spielleitung sieht es beim Start nicht");

  await page.evaluate(() => new window.__menues["fantasy-hauptmenue.gestalten"].type().render(true));
  await page.waitForSelector("#fantasy-hauptmenue-konfig .fhm-konfig-inhalt");
  await alleReiter(page);
  pruefe(await page.$$eval("#fantasy-hauptmenue-konfig [data-reiter-knopf]", (l) => l.map((b) => b.dataset.reiterKnopf).join()) === "start,bild,schrift,menue,gruppe,ton", "Einstellungen in sechs Reitern, Schrift und Effekte in einem");
  await page.addStyleTag({ content: "#fantasy-hauptmenue-konfig .fhm-reiterseite[hidden] { display: none !important; }" });
  pruefe(await page.$eval('#fantasy-hauptmenue-konfig select[name="schriftMenue"]', (e) => e.offsetParent === null), "Felder anderer Reiter sind verborgen");
  await page.click('#fantasy-hauptmenue-konfig [data-reiter-knopf="schrift"]');
  const sichtbar = await page.$eval('#fantasy-hauptmenue-konfig select[name="schriftMenue"]', (e) => e.offsetParent !== null);
  await page.fill('#fantasy-hauptmenue-konfig textarea[name="untertitel"]', "Reitertest");
  await page.click('#fantasy-hauptmenue-konfig [data-reiter-knopf="start"]');
  const weg = await page.$eval('#fantasy-hauptmenue-konfig textarea[name="untertitel"]', (e) => e.offsetParent === null);
  await page.click('#fantasy-hauptmenue-konfig [data-reiter-knopf="schrift"]');
  pruefe(sichtbar && weg && (await page.$eval('#fantasy-hauptmenue-konfig textarea[name="untertitel"]', (e) => e.value)) === "Reitertest", "Reiterwechsel zeigt die Felder, Eingaben bleiben erhalten");
  pruefe(await page.$$eval('#fantasy-hauptmenue-konfig select[name="schriftOber"] option, #fantasy-hauptmenue-konfig select[name="schriftUnter"] option', (l) => l.some((o) => o.value === "" && o.textContent === "wie der Titel")), "Überschrift, Untertitel, Menü: Vorgabe „wie der Titel“");
  // Reiter und Knopfleiste liegen fest, nur die Seite dazwischen rollt (Fenster so hoch wie in Foundry begrenzt)
  const band = await page.evaluate(async () => {
    const f = document.getElementById("fantasy-hauptmenue-konfig");
    Object.assign(f.style, { display: "flex", flexDirection: "column", height: "420px", width: "720px" });
    Object.assign(f.querySelector(".window-content").style, { flex: "1", minHeight: "0" });
    const lage = () => [f.querySelector(".fhm-reiter").getBoundingClientRect().top, f.querySelector(".fhm-konfig-fuss").getBoundingClientRect().top];
    const rolle = f.querySelector(".fhm-reiterseiten");
    const vorher = lage();
    rolle.scrollTop = 300;
    await new Promise((r) => requestAnimationFrame(r));
    const nachher = lage();
    const fuss = f.querySelector(".fhm-konfig-fuss").getBoundingClientRect();
    const res = { gerollt: rolle.scrollTop > 0, fest: vorher.every((v, i) => Math.abs(v - nachher[i]) < 1), imFenster: fuss.bottom <= f.getBoundingClientRect().bottom + 1 };
    f.style.cssText = ""; f.querySelector(".window-content").style.cssText = "";
    return res;
  });
  pruefe(band.gerollt && band.fest && band.imFenster, "Reiter oben und Knöpfe unten bleiben beim Rollen stehen");
  await page.fill('#fantasy-hauptmenue-konfig textarea[name="untertitel"]', "");
  await page.addStyleTag({ content: "#fantasy-hauptmenue-konfig .fhm-reiterseite[hidden] { display: flex !important; }" });
  pruefe(await page.$eval("#fantasy-hauptmenue-konfig", (f) => f.tagName === "FORM" && f.querySelectorAll(".fhm-eintraege li").length === 5), "Fenster mit fünf Vorgabe-Einträgen");
  pruefe(await page.$eval('#fantasy-hauptmenue-konfig select[name="anzeigen"]', (s) => s.value) === "spieler", "gespeicherter Wert vorbelegt");
  await page.click('#fantasy-hauptmenue-konfig [data-zug="neu"]');
  pruefe(await page.$$eval("#fantasy-hauptmenue-konfig .fhm-eintraege li", (l) => l.length) === 6, "Eintrag hinzufügen");
  await page.selectOption('#fantasy-hauptmenue-konfig select[name="e.5.art"]', "url");
  await page.waitForSelector('#fantasy-hauptmenue-konfig input[name="e.5.ziel"][placeholder^="https"]');
  await page.fill('#fantasy-hauptmenue-konfig input[name="e.5.ziel"]', "https://example.org/regeln");
  await page.fill('#fantasy-hauptmenue-konfig input[name="e.5.name"]', "Hausregeln");
  pruefe(await page.$eval('#fantasy-hauptmenue-konfig [data-zug="ebene"][data-i="1"]', (b) => b.disabled), "Einrücken ohne Untermenü darüber gesperrt");
  await page.click('#fantasy-hauptmenue-konfig [data-zug="hoch"][data-i="5"]');
  pruefe(await page.$eval('#fantasy-hauptmenue-konfig input[name="e.4.name"]', (i) => i.value) === "Hausregeln", "Eintrag nach oben verschieben behält Eingaben");
  await page.selectOption('#fantasy-hauptmenue-konfig select[name="e.2.art"]', "untermenue");
  await page.waitForSelector('#fantasy-hauptmenue-konfig [data-zug="ebene"][data-i="3"]:not([disabled])');
  await page.click('#fantasy-hauptmenue-konfig [data-zug="ebene"][data-i="3"]');
  pruefe(await page.$eval('#fantasy-hauptmenue-konfig li[data-zeile="3"]', (li) => li.classList.contains("fhm-eingerueckt")), "Eintrag unter ein Untermenü einrücken");
  await page.selectOption('#fantasy-hauptmenue-konfig select[name="position"]', "leiste");
  await page.waitForSelector('#fantasy-hauptmenue-konfig select[name="titelAusrichtung"]');
  pruefe(true, "Titelausrichtung erscheint bei der Leiste");
  await page.selectOption('#fantasy-hauptmenue-konfig select[name="titelAusrichtung"]', "links");
  await page.selectOption('#fantasy-hauptmenue-konfig select[name="oberflaeche"]', "sichtbar");
  await page.selectOption('#fantasy-hauptmenue-konfig select[name="anzeigen"]', "alle");
  await page.selectOption('#fantasy-hauptmenue-konfig select[name="effekt"]', "schnee");
  await page.fill('#fantasy-hauptmenue-konfig textarea[name="titel"]', "Das Erbe der Sturmwacht");
  await page.fill('#fantasy-hauptmenue-konfig input[type="color"]', "#ff8800");
  pruefe(await page.$eval('#fantasy-hauptmenue-konfig input[name="akzent"]', (i) => i.value) === "#ff8800", "Farbwähler füllt das Akzentfeld");
  await page.click('#fantasy-hauptmenue-konfig [data-datei="hintergrund"]');
  pruefe(await page.evaluate(() => window.__dateiwahl?.type) === "imagevideo", "Dateiwahl für Bild oder Video");

  await page.click('#fantasy-hauptmenue-konfig [data-akt-zug="neu"]');
  pruefe(await page.$eval('#fantasy-hauptmenue-konfig input[name="aktuellerAkt"][value="0"]', (r) => r.checked), "erster Akt wird gleich der laufende");
  await page.fill('#fantasy-hauptmenue-konfig input[name="a.0.name"]', "Akt I");
  await page.fill('#fantasy-hauptmenue-konfig input[name="a.0.bild"]', "welt/akt1.jpg");
  await page.click('#fantasy-hauptmenue-konfig [data-akt-zug="neu"]');
  await page.fill('#fantasy-hauptmenue-konfig input[name="a.1.name"]', "Akt II");
  await page.fill('#fantasy-hauptmenue-konfig input[name="a.1.bild"]', "welt/akt2.jpg");
  await page.click('#fantasy-hauptmenue-konfig [data-akt-zug="runter"][data-i="0"]');
  pruefe(await page.$eval('#fantasy-hauptmenue-konfig input[name="a.0.name"]', (i) => i.value) === "Akt II" && (await page.$eval('#fantasy-hauptmenue-konfig input[name="aktuellerAkt"][value="1"]', (r) => r.checked)), "Verschieben: laufender Akt wandert mit");
  await page.check('#fantasy-hauptmenue-konfig input[name="aktuellerAkt"][value="0"]');
  await page.click('#fantasy-hauptmenue-konfig [data-datei="a.0.bild"]');
  pruefe(await page.evaluate(() => window.__dateiwahl?.current) === "welt/akt2.jpg", "Dateiwahl für das Aktbild");

  await page.click('#fantasy-hauptmenue-konfig [data-knopf="vorschau"]');
  pruefe(await offen(page) && (await page.$eval(".fhm-titel", (e) => e.textContent)) === "Das Erbe der Sturmwacht", "Vorschau zeigt ungespeicherte Eingaben");
  pruefe((await eintraege(page)).includes("url"), "Vorschau mit neuem Eintrag");
  // Bei sichtbarer Oberfläche bleibt Esc bei Foundry; in Foundry läge die Vorschau unter dem Fenster
  await page.evaluate(async () => (await import("/modules/fantasy-hauptmenue/module/menue.mjs")).schliessen());
  await zu(page);

  // Gruppe: übernehmen, ablegen, entfernen; Anzeigekonto ausnehmen
  await page.click('#fantasy-hauptmenue-konfig [data-gruppe-zug="uebernehmen"]');
  pruefe(await page.$$eval("#fantasy-hauptmenue-konfig .fhm-gruppenliste .fhm-mitglied-name", (l) => l.map((e) => e.textContent).join("|")) === "Ailinn Sturmfeder|Borin Eisenfaust", "Spielercharaktere übernehmen");
  await page.evaluate(() => {
    const ziel = document.querySelector('#fantasy-hauptmenue-konfig [data-ablage="gruppe"]');
    const dt = new DataTransfer(); dt.setData("text/plain", JSON.stringify({ type: "Actor", uuid: "Actor.haendler" }));
    ziel.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer: dt }));
  });
  await page.waitForSelector('#fantasy-hauptmenue-konfig .fhm-gruppenliste li[data-mitglied="2"]');
  pruefe(await page.$eval('#fantasy-hauptmenue-konfig li[data-mitglied="2"] .fhm-mitglied-name', (e) => e.textContent) === "Händler Ostrich", "NSC per Ablegen hinzugefügt");
  await page.click('#fantasy-hauptmenue-konfig [data-gruppe-zug="weg"][data-i="1"]');
  await page.check('#fantasy-hauptmenue-konfig input[name="ausgenommen"][value="tisch"]');
  // Rechte setzen (mit Rückfrage)
  await page.click('#fantasy-hauptmenue-konfig [data-knopf="rechte"]');
  await page.waitForFunction(() => window.__aktualisiert?.length);
  pruefe(await page.evaluate(async () => window.__nachgefragt && (await fromUuid("Actor.ailinn")).ownership.b === 2 && (await fromUuid("Actor.ailinn")).ownership.a === 3 && (await fromUuid("Actor.haendler")).ownership.c === 2), "Rechte: andere Spieler Beobachter, Besitzer bleiben Besitzer");
  // Wichtige Personen anlegen
  await page.evaluate(() => {
    const ziel = document.querySelector('#fantasy-hauptmenue-konfig [data-ablage="personen"]');
    const dt = new DataTransfer(); dt.setData("text/plain", JSON.stringify({ type: "Actor", uuid: "Actor.schurke" }));
    ziel.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer: dt }));
  });
  await page.waitForSelector('#fantasy-hauptmenue-konfig li[data-person="0"]');
  await page.selectOption('#fantasy-hauptmenue-konfig select[name="p.0.beziehung"]', "feindlich");
  pruefe(!(await page.$eval('#fantasy-hauptmenue-konfig input[name="p.0.sichtbar"]', (c) => c.checked)), "neue Person zunächst verborgen");
  await page.click('#fantasy-hauptmenue-konfig [data-knopf="notizjournal"]');
  await page.waitForFunction(() => document.querySelector('#fantasy-hauptmenue-konfig input[name="notizJournal"]').value === "JournalEntry.neuesjournal");
  pruefe(await page.evaluate(() => window.__journalAngelegt?.ownership?.default === 3), "Gruppennotiz-Journal angelegt, alle Spieler Besitzer");
  await page.selectOption('#fantasy-hauptmenue-konfig select[name="pauseZeigen"]', "alle");
  await page.uncheck('#fantasy-hauptmenue-konfig input[name="pauseSchliessen"]');
  // Vorlage „Zeit der Asche“
  await page.selectOption('#fantasy-hauptmenue-konfig select[name="vorlage"]', "zda");
  await page.click('#fantasy-hauptmenue-konfig [data-knopf="vorlage"]');
  pruefe(await page.$eval('#fantasy-hauptmenue-konfig input[name="a.5.name"]', (i) => i.value) === "Gebrochene Versprechen" && (await page.$eval('#fantasy-hauptmenue-konfig input[name="a.0.bild"]', (i) => i.value)) === "welt/akt2.jpg", "Vorlage trägt die Kapitel ein, vorhandene Aktbilder bleiben");
  pruefe(await page.$eval('#fantasy-hauptmenue-konfig select[name="position"]', (e) => e.value) === "leiste" && (await page.$eval('#fantasy-hauptmenue-konfig select[name="oberflaeche"]', (e) => e.value)) === "sichtbar" && (await page.$eval('#fantasy-hauptmenue-konfig input[name="titelAusAkt"]', (e) => e.checked)), "Vorlage: Leiste, sichtbare Oberfläche, Titel aus dem Akt");
  pruefe(await page.$$eval('#fantasy-hauptmenue-konfig select[name$=".art"]', (l) => l.map((s) => s.value).includes("gruppe")), "Vorlage ergänzt den Eintrag „Die Gruppe“");
  pruefe(await page.$eval('#fantasy-hauptmenue-konfig select[name="stil"]', (e) => e.value) === "pathfinder", "ZdA-Vorlage setzt den Pathfinder-Stil");

  await page.click('#fantasy-hauptmenue-konfig [data-knopf="alle"]');
  const gespeichert = await page.evaluate(() => game.settings.get("fantasy-hauptmenue", "konfiguration"));
  // Die Vorlage hat Effekt, Akzentfarbe und Titelausrichtung gesetzt und „Die Gruppe“ nach „Fortsetzen“ eingefügt
  const arten = gespeichert.eintraege.map((e) => e.art);
  pruefe(gespeichert.anzeigen === "alle" && gespeichert.effekt === "glut" && gespeichert.akzent === "" && gespeichert.eintraege.find((e) => e.art === "url")?.ziel === "https://example.org/regeln"
    && arten.slice(0, 6).join() === "fortsetzen,gruppe,spalten,karte,personen,auftraege", "„Speichern und allen zeigen“ speichert, Vorlage ergänzt die Bereiche nach „Fortsetzen“");
  pruefe(gespeichert.akte[0].name === "Höllenritterhügel" && gespeichert.akte[0].bild === "welt/akt2.jpg", "Akte aus der Vorlage gespeichert");
  pruefe(gespeichert.gruppe.join() === "Actor.ailinn,Actor.haendler" && gespeichert.ausgenommen.join() === "tisch", "Gruppe und ausgenommene Konten gespeichert");
  pruefe(gespeichert.notizJournal === "JournalEntry.neuesjournal" && gespeichert.pauseZeigen === "alle" && gespeichert.pauseSchliessen === false, "Gruppennotiz-Journal und Pause-Einstellungen gespeichert");
  pruefe(gespeichert.personen.length === 1 && gespeichert.personen[0].beziehung === "feindlich" && gespeichert.personen[0].sichtbar === false, "wichtige Personen gespeichert");
  pruefe(await page.evaluate(async () => { const n = await game.modules.get("fantasy-hauptmenue").api.aktSetzen(2); return n === 2 && game.settings.get("fantasy-hauptmenue", "konfiguration").aktuellerAkt === 1; }), "aktSetzen(2) per Makro");
  const um = arten.indexOf("untermenue");
  pruefe(gespeichert.position === "leiste" && gespeichert.titelAusrichtung === "rechts" && gespeichert.oberflaeche === "sichtbar" && um > 0 && gespeichert.eintraege[um + 1].ebene === 1, "… mit Leiste, Ausrichtung, Oberfläche und Einrückung");
  pruefe(await page.evaluate(() => window.__socket.gesendet.some(([n, d]) => n === "module.fantasy-hauptmenue" && d.aktion === "zeigen")), "… und sendet an alle");
  await page.click('#fantasy-hauptmenue-konfig [data-knopf="speichern"]');
  pruefe(!(await page.$("#fantasy-hauptmenue-konfig")), "Speichern schließt das Fenster");
  if (FOTOS) {
    await page.evaluate(() => new window.__menues["fantasy-hauptmenue.gestalten"].type().render(true));
    await page.waitForSelector("#fantasy-hauptmenue-konfig .fhm-konfig-inhalt");
  await alleReiter(page);
  }
  await page.close();
}

// --- Google Fonts importieren
{
  // Startseite beim Start nicht zeigen (in der Attrappe hätten Fenster sonst keine Stapelhöhe über ihr)
  const page = await seite({ vorher: `game.user = game.users[0]; await game.settings.set("fantasy-hauptmenue", "konfiguration", { anzeigen: "aus", stand: 2 });` });
  pruefe(await page.evaluate(() => window.__menues["fantasy-hauptmenue.schriften"]?.restricted === true), "Menü „Google Fonts importieren“ nur für die Spielleitung");
  await page.evaluate(() => new window.__menues["fantasy-hauptmenue.schriften"].type().render(true));
  await page.waitForSelector("#fantasy-hauptmenue-schriften .fhm-schriften-liste li");
  const anzahl = await page.$$eval("#fantasy-hauptmenue-schriften .fhm-schriften-liste li", (l) => l.length);
  pruefe(anzahl >= 40 && (await page.$eval('#fantasy-hauptmenue-schriften .fhm-schriften-liste li .fhm-schriftprobe', (e) => e.style.fontFamily.includes("Cinzel"))), `vorgeprüfte Fantasy-Liste mit Schriftprobe (${anzahl})`);
  await page.click('#fantasy-hauptmenue-schriften [data-schrift-filter="pixel"]');
  pruefe((await page.$$eval("#fantasy-hauptmenue-schriften .fhm-schriften-liste .fhm-schriftprobe", (l) => l.map((e) => e.textContent))).includes("Press Start 2P"), "Filter „Pixel“");
  await page.click('#fantasy-hauptmenue-schriften [data-schrift-filter="alle"]');
  await page.fill('#fantasy-hauptmenue-schriften input[name="suche"]', "cinz");
  await page.waitForFunction(() => document.querySelectorAll("#fantasy-hauptmenue-schriften .fhm-schriften-liste li").length === 2);
  pruefe(await page.$$eval("#fantasy-hauptmenue-schriften .fhm-schriften-liste .fhm-schriftprobe", (l) => l.map((e) => e.textContent).join()) === "Cinzel,Cinzel Decorative", "Suche filtert die Liste");
  await page.click('#fantasy-hauptmenue-schriften .fhm-schriften-liste button[data-name="Cinzel"]');
  await page.waitForSelector("#fantasy-hauptmenue-schriften .fhm-ok");
  const imp = await page.evaluate(() => ({ s: game.settings.get("fantasy-hauptmenue", "googleSchriften"), hoch: window.__hochgeladen, ordner: window.__ordner, css: document.getElementById("fhm-google-schriften")?.textContent ?? "" }));
  pruefe(imp.s.length === 1 && imp.s[0].familie === "Cinzel" && imp.s[0].dateien.length === 4 && imp.hoch.every((h) => h.pfad === "worlds/welt/fantasy-hauptmenue/schriften" && h.typ === "font/woff2" && !h.name.includes("cyrillic")), "Import: latin und latin-ext je Schnitt in den Welt-Ordner hochgeladen, kyrillisch verworfen");
  pruefe(imp.ordner.join() === "worlds,worlds/welt,worlds/welt/fantasy-hauptmenue,worlds/welt/fantasy-hauptmenue/schriften", "Ordner werden Stufe für Stufe angelegt");
  pruefe(imp.css.includes('font-family: "Cinzel"') && imp.css.includes("/hochgeladen/worlds/welt/fantasy-hauptmenue/schriften/cinzel-700-latin.woff2"), "@font-face zeigt auf die Dateien im Welt-Ordner");
  pruefe(await page.evaluate(async () => { await document.fonts.load('16px "Cinzel"'); return document.fonts.check('16px "Cinzel"'); }), "importierte Schrift lädt");
  pruefe(await page.$eval("#fantasy-hauptmenue-schriften .fhm-schriften-importiert li", (li) => li.querySelector("strong").textContent === "Cinzel" && li.querySelector(".fhm-schriftprobe-text").style.fontFamily.includes("Cinzel") && li.textContent.includes("400, 700")), "importierte Schrift mit Schriftprobe und Schnitten");
  await page.fill('#fantasy-hauptmenue-schriften input[name="suche"]', "MedievalSharp");
  await page.press('#fantasy-hauptmenue-schriften input[name="suche"]', "Enter");
  await page.waitForFunction(() => game.settings.get("fantasy-hauptmenue", "googleSchriften").length === 2);
  pruefe(await page.evaluate(() => game.settings.get("fantasy-hauptmenue", "googleSchriften")[1].dateien.length === 2), "Schrift mit nur einem Schnitt: zweiter Versuch ohne Schnittangabe");
  await page.fill('#fantasy-hauptmenue-schriften input[name="suche"]', "Gibtsnicht Schrift");
  await page.click('#fantasy-hauptmenue-schriften .fhm-schriften-suche button');
  await page.waitForSelector("#fantasy-hauptmenue-schriften .fhm-fehler");
  pruefe((await page.$eval("#fantasy-hauptmenue-schriften .fhm-fehler", (e) => e.textContent)).includes("gibt es bei Google Fonts nicht"), "unbekannter Name: verständliche Fehlermeldung");
  await page.fill('#fantasy-hauptmenue-schriften input[name="suche"]', "cinzel");
  await page.click('#fantasy-hauptmenue-schriften .fhm-schriften-suche button');
  await page.waitForSelector("#fantasy-hauptmenue-schriften .fhm-fehler");
  pruefe((await page.$eval("#fantasy-hauptmenue-schriften .fhm-fehler", (e) => e.textContent)).includes("bereits importiert"), "doppelter Import wird abgefangen");
  if (FOTOS) { await page.fill('#fantasy-hauptmenue-schriften input[name="suche"]', ""); await page.waitForTimeout(300); await (await page.$("#fantasy-hauptmenue-schriften")).screenshot({ path: join(FOTOS, "test-schriften.png") }); }

  // Auswahl im Gestaltungsfenster, Wirkung auf die Startseite
  await page.evaluate(() => new window.__menues["fantasy-hauptmenue.gestalten"].type().render(true));
  await page.waitForSelector('#fantasy-hauptmenue-konfig select[name="leseSchrift"]', { state: "attached" });
  await alleReiter(page);
  pruefe(await page.$eval('#fantasy-hauptmenue-konfig select[name="kartenSchrift"]', (s) => [...s.options].some((o) => o.value === "Cinzel" && o.textContent.includes("Google Fonts"))), "importierte Schriften in den Auswahlen (Titel, Karten, Fließtext)");
  await page.selectOption('#fantasy-hauptmenue-konfig select[name="leseSchrift"]', "Cinzel");
  await page.fill('#fantasy-hauptmenue-konfig input[name="gew.menue"]', "300");
  await page.fill('#fantasy-hauptmenue-konfig input[data-hex="farbe.menue"]', "#33aaff");
  pruefe(await page.$eval('#fantasy-hauptmenue-konfig input[name="farbe.menue"]', (e) => e.value) === "#33aaff", "Farbfläche schreibt den HEX-Wert");
  await page.fill('#fantasy-hauptmenue-konfig input[name="farbe.titel"]', "#aa3311");
  pruefe(await page.$eval('#fantasy-hauptmenue-konfig input[data-hex="farbe.titel"]', (e) => e.value) === "#aa3311", "HEX-Eingabe stellt die Farbfläche");
  await page.click('#fantasy-hauptmenue-konfig [data-hex-zurueck="farbe.titel"]');
  pruefe(await page.$eval('#fantasy-hauptmenue-konfig input[name="farbe.titel"]', (e) => e.value) === "" && (await page.$eval('#fantasy-hauptmenue-konfig input[name="farbe.menue"]', (e) => e.value)) === "#33aaff", "Farbwähler setzt Farbe, „Standard“ setzt sie zurück");
  await page.selectOption('#fantasy-hauptmenue-konfig select[name="kartenSchrift"]', "MedievalSharp");
  await page.click('#fantasy-hauptmenue-konfig [data-knopf="speichern"]');
  await page.evaluate(() => game.modules.get("fantasy-hauptmenue").api.oeffnen());
  pruefe(await page.$eval("#fantasy-hauptmenue", (w) => w.style.getPropertyValue("--fhm-lese").startsWith('"Cinzel"') && w.style.getPropertyValue("--fhm-karte-name").startsWith('"MedievalSharp"')), "Fließtext- und Kartenschrift greifen");
  const menue = await page.$eval("#fantasy-hauptmenue .fhm-eintrag", (e) => ({ gew: getComputedStyle(e).fontWeight, farbe: getComputedStyle(e).color, root: e.closest("#fantasy-hauptmenue").className }));
  pruefe(menue.gew === "300" && menue.farbe === "rgb(51, 170, 255)" && !menue.root.includes("fhm-farbe-titel") && !menue.root.includes("fhm-gew-titel"), `Menü dünn und in eigener Farbe, Titel unverändert (${menue.gew}, ${menue.farbe})`);
  await page.evaluate(async () => { const { schriftEntfernen } = await import("/modules/fantasy-hauptmenue/module/schriftimport.mjs"); await schriftEntfernen("Cinzel"); });
  pruefe(await page.evaluate(() => game.settings.get("fantasy-hauptmenue", "googleSchriften").map((s) => s.familie).join() === "MedievalSharp" && !document.getElementById("fhm-google-schriften").textContent.includes("Cinzel")), "Entfernen nimmt die Schrift aus Liste und Seite");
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
