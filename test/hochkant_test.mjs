// Prüft das Hochformat-Design: hochkant gestellte Bildschirme (etwa flach auf dem Tisch), automatische Erkennung,
// Umschalten beim Drehen, feste Wahl je Browser und die eigene Anordnung „Menü im Hochformat“.
// Aufruf:  node test/hochkant_test.mjs [Ordner für Bildschirmfotos]
import { createRequire } from "node:module";
import { join } from "node:path";
import { browser, fehler, seite } from "./umgebung.mjs";

const { devices } = createRequire(import.meta.url)("playwright");
const FOTOS = process.argv[2] ?? null;
let fehl = 0;
const pruefe = (bed, text) => { console.log(`${bed ? "ok  " : "FEHL"} ${text}`); if (!bed) fehl++; };

const konf = (extra = "") => `await game.settings.set("fantasy-hauptmenue", "konfiguration", { titel: "Gegen die Scharlachrote Triade", obertitel: "Zeit der Asche · Kapitel 2", untertitel: "Band II", gruppe: ["Actor.ailinn", "Actor.borin"], personen: [{ uuid: "Actor.haendler", sichtbar: true }], eintraege: [{ art: "fortsetzen" }, { art: "gruppe" }, { art: "spalten", ziel: "JournalEntry.konzepte JournalEntry.orgs" }, { art: "karte", ziel: "/icons/karte.svg" }, { art: "personen" }, { art: "auftraege", ziel: "JournalEntry.quests" }, { art: "einstellungen" }, { art: "abmelden" }]${extra} });`;

/** Lage von Titel, Menü und Seite; alles muss im Bild liegen, das Menü mittig unter dem Titel */
const messen = (page) => page.evaluate(() => {
  const w = document.getElementById("fantasy-hauptmenue");
  const r = (e) => e?.getBoundingClientRect();
  const sichtbar = (e) => { const b = r(e), st = getComputedStyle(e); return b.width > 0 && b.height > 0 && st.display !== "none" && st.visibility !== "hidden"; };
  const eintraege = [...w.querySelectorAll(".fhm-eintrag")].filter(sichtbar).map(r);
  const titel = r(w.querySelector(".fhm-titel")), fuss = r(w.querySelector(".fhm-fuss"));
  const mitte = innerWidth / 2;
  const links = Math.min(...eintraege.map((b) => b.left)), rechts = Math.max(...eintraege.map((b) => b.right));
  const unten = Math.max(...eintraege.map((b) => b.bottom));
  const ragt = [...w.querySelectorAll(".fhm-kopf *, .fhm-menue *, .fhm-seite *")].filter(sichtbar).filter((e) => { const b = r(e); return b.left < -1 || b.right > innerWidth + 1; }).map((e) => e.className);
  return {
    hoch: w.classList.contains("fhm-hoch"), quer: w.classList.contains("fhm-quer"), format: w.dataset.format,
    leiste: w.classList.contains("fhm-hoch-leiste"), mitteKl: w.classList.contains("fhm-hoch-mitte"),
    versatz: Math.abs((links + rechts) / 2 - mitte), titelVersatz: Math.abs(titel.left + titel.width / 2 - mitte),
    unterTitel: Math.min(...eintraege.map((b) => b.top)) > titel.bottom, imBild: unten <= (fuss?.top ?? innerHeight) + 1,
    schrift: Math.min(...[...w.querySelectorAll(".fhm-eintrag")].filter(sichtbar).map((e) => parseFloat(getComputedStyle(e).fontSize))),
    titelSchrift: parseFloat(getComputedStyle(w.querySelector(".fhm-titel")).fontSize),
    zeilen: new Set(eintraege.map((b) => Math.round(b.top / 8))).size, anzahl: eintraege.length, // 8-px-Raster: angehobener Fokus zählt nicht als Reihe
    seiteQuer: document.documentElement.scrollWidth > innerWidth, ragt,
    api: game.modules.get("fantasy-hauptmenue").api.format(),
  };
});

// Full-HD hochkant (1080 × 1920), alle Anordnungen des Querformats: im Hochformat gilt die eigene Anordnung
for (const pos of ["links", "rechts", "mitte", "leiste"]) {
  const page = await seite({ breite: 1080, hoehe: 1920, vorher: konf(`, position: "${pos}"`) });
  await page.waitForTimeout(900);
  const m = await messen(page);
  pruefe(m.hoch && !m.quer && m.mitteKl && m.format === "hoch" && m.api === "hoch", `${pos}: 1080×1920 wird als Hochformat erkannt (Menü mittig)`);
  pruefe(m.versatz < 3 && m.titelVersatz < 3 && m.unterTitel, `${pos}: Titel und Menü zentriert, Menü unter dem Titel (Versatz ${m.versatz.toFixed(1)} / ${m.titelVersatz.toFixed(1)} px)`);
  pruefe(m.imBild && !m.seiteQuer && !m.ragt.length, `${pos}: alle Einträge im Bild, nichts ragt seitlich heraus ${JSON.stringify(m.ragt)}`);
  pruefe(m.schrift >= 30 && m.titelSchrift >= 60 && m.zeilen === m.anzahl, `${pos}: große Schrift (Menü ${m.schrift.toFixed(0)} px, Titel ${m.titelSchrift.toFixed(0)} px), ein Eintrag je Zeile`);
  if (FOTOS) await page.screenshot({ path: join(FOTOS, `hoch-${pos}.png`) });
  await page.close();
}

// Anordnung „Leiste unten“ im Hochformat: bricht um statt die Schrift zu verkleinern
{
  const page = await seite({ breite: 1080, hoehe: 1920, vorher: konf(', position: "leiste", hochMenue: "leiste"') });
  await page.waitForTimeout(900);
  const m = await messen(page);
  const lage = await page.evaluate(() => { const l = [...document.querySelectorAll(".fhm-eintrag")].map((e) => e.getBoundingClientRect()); return Math.min(...l.map((b) => b.top)) > innerHeight * 0.6; });
  pruefe(m.hoch && m.leiste && !m.mitteKl, "Leiste: Klasse fhm-hoch-leiste gesetzt");
  pruefe(lage && m.zeilen > 1 && m.zeilen < m.anzahl && m.schrift >= 22 && m.imBild && !m.ragt.length, `Leiste: unten, in ${m.zeilen} Reihen umbrochen, Schrift ${m.schrift.toFixed(0)} px, nichts ragt heraus`);
  if (FOTOS) await page.screenshot({ path: join(FOTOS, "hoch-leiste-unten.png") });
  await page.close();
}

// Drehen: Querformat ↔ Hochformat wird bei der Größenänderung neu bestimmt, ohne Neuladen
{
  const page = await seite({ breite: 1920, hoehe: 1080, vorher: konf(', position: "leiste"') });
  await page.waitForTimeout(700);
  const quer = await messen(page);
  await page.setViewportSize({ width: 1080, height: 1920 });
  await page.waitForTimeout(400);
  const hoch = await messen(page);
  await page.evaluate(() => { window.__formate = []; Hooks.on("fantasyHauptmenueFormat", (f) => window.__formate.push(f)); });
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.waitForTimeout(400);
  const zurueck = await messen(page);
  const gemeldet = await page.evaluate(() => window.__formate.join());
  pruefe(quer.quer && !quer.hoch && hoch.hoch && zurueck.quer && !zurueck.hoch, "Drehen: Quer → Hoch → Quer, die Startseite stellt sich jedes Mal um");
  pruefe(gemeldet === "quer", `Drehen: Hook „fantasyHauptmenueFormat“ meldet den Wechsel (${gemeldet})`);
  pruefe(zurueck.zeilen === 1 && Math.abs(zurueck.schrift - quer.schrift) < 0.5, `Drehen: zurück im Querformat steht die Leiste wieder einzeilig in alter Größe (${quer.schrift.toFixed(1)} → ${zurueck.schrift.toFixed(1)} px)`);
  await page.close();
}

// Eigenes Hintergrundbild je Format: wechselt beim Drehen mit; Aktbilder haben Vorrang, im Hochformat das Hochformat-Bild des Akts
{
  const bild = (page) => page.evaluate(() => document.querySelector("#fantasy-hauptmenue .fhm-hintergrund > img")?.getAttribute("src") ?? "");
  const page = await seite({ breite: 1920, hoehe: 1080, vorher: konf(', hintergrund: "/bilder/quer.webp", hintergrundHoch: "/bilder/hoch.webp"') });
  await page.waitForTimeout(500);
  const quer = await bild(page);
  await page.setViewportSize({ width: 1080, height: 1920 });
  await page.waitForTimeout(400);
  const hoch = await bild(page);
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.waitForTimeout(400);
  const zurueck = await bild(page);
  pruefe(quer === "/bilder/quer.webp" && hoch === "/bilder/hoch.webp" && zurueck === quer, `Hintergrund je Format: ${quer} → ${hoch} → ${zurueck}`);
  const api = await page.evaluate(async () => {
    const { vervollstaendigen, wirksam } = await import("/modules/fantasy-hauptmenue/module/konfiguration.mjs");
    const k = (akt) => vervollstaendigen({ hintergrund: "q", hintergrundHoch: "h", akte: [akt], aktuellerAkt: 0 });
    return [wirksam(k({ bild: "a" }), "hoch").hintergrund, wirksam(k({ bild: "a", bildHoch: "ah" }), "hoch").hintergrund, wirksam(k({ bild: "a", bildHoch: "ah" }), "quer").hintergrund,
      wirksam(vervollstaendigen({ hintergrund: "q" }), "hoch").hintergrund].join();
  });
  pruefe(api === "a,ah,a,q", `Hintergrund je Format: Vorrang Akt vor allgemein, leeres Hochformat-Bild fällt aufs Querformat zurück (${api})`);
  await page.close();
}

// Feste Wahl je Browser (Einstellung „Bildschirmformat“) übersteuert die Erkennung, sofort wirksam
{
  const page = await seite({ breite: 1080, hoehe: 1920, vorher: konf() });
  await page.waitForTimeout(600);
  const def = await page.evaluate(() => window.__menues && game.settings.get("fantasy-hauptmenue", "format"));
  await page.evaluate(() => game.settings.set("fantasy-hauptmenue", "format", "quer"));
  await page.waitForTimeout(200);
  const quer = await messen(page);
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.evaluate(() => game.settings.set("fantasy-hauptmenue", "format", "hoch"));
  await page.waitForTimeout(300);
  const hoch = await messen(page);
  await page.evaluate(() => game.settings.set("fantasy-hauptmenue", "format", "auto"));
  await page.waitForTimeout(200);
  const auto = await messen(page);
  pruefe(def === "auto", "Bildschirmformat: Vorgabe „auto“");
  pruefe(quer.quer && !quer.hoch, "Bildschirmformat „quer“: hochkant trotzdem Querformat");
  pruefe(hoch.hoch && hoch.imBild && !hoch.ragt.length, "Bildschirmformat „hoch“: auch im Querfenster Hochformat, nichts ragt heraus");
  pruefe(auto.quer, "Bildschirmformat „auto“: wieder nach Seitenverhältnis");
  await page.close();
}

// Handy bleibt bei seiner eigenen Ansicht (die Handy-Regeln greifen bis 900 px Breite)
{
  const page = await seite({ geraet: devices["iPhone 13"], vorher: konf() });
  await page.waitForTimeout(700);
  const m = await messen(page);
  pruefe(!m.hoch && m.quer, "Handy hochkant: keine Hochformat-Klasse, die Handy-Ansicht gilt weiter");
  await page.close();
}

// Bereiche im Hochformat: Bereich über dem Menü, Titel weg, Menü bleibt als Leiste zum Wechseln
{
  const page = await seite({ breite: 1080, hoehe: 1920, vorher: konf(', position: "links"') });
  await page.waitForTimeout(800);
  for (const art of ["gruppe", "spalten", "karte", "personen", "auftraege"]) {
    await page.click(`.fhm-eintrag[data-art="${art}"]`);
    await page.waitForTimeout(700);
    const b = await page.evaluate(() => {
      const r = (s) => document.querySelector(s)?.getBoundingClientRect();
      const p = r(".fhm-panel"), x = r(".fhm-zu"), eintraege = [...document.querySelectorAll(".fhm-eintrag")].map((e) => e.getBoundingClientRect());
      const kopf = getComputedStyle(document.querySelector(".fhm-kopf")).display;
      const ragt = [...document.querySelectorAll(".fhm-panel *")].filter((e) => !e.closest(".fhm-landkarte-rahmen")).filter((e) => { const q = e.getBoundingClientRect(); return q.width > 0 && (q.left < -1 || q.right > innerWidth + 1); }).length;
      return { breit: p.width > innerWidth * 0.8, hoch: p.height > innerHeight * 0.5, ueber: p.bottom <= Math.min(...eintraege.map((q) => q.top)) + 1,
        kopf, x: x.width > 0 && x.right <= innerWidth && x.top >= 0, zeilen: new Set(eintraege.map((q) => Math.round(q.top))).size, anzahl: eintraege.length, ragt };
    });
    pruefe(b.breit && b.hoch && b.ueber && b.kopf === "none" && b.x && b.zeilen < b.anzahl && !b.ragt, `Bereich ${art}: füllt die Fläche über dem Menü, Titel weg, Menü als Leiste (${b.zeilen} Reihen), X erreichbar ${JSON.stringify(b)}`);
    if (art === "personen") {
      const kat = await page.evaluate(() => { const k = document.querySelector(".fhm-personen-kategorien")?.getBoundingClientRect(), f = document.querySelector(".fhm-personen-feld")?.getBoundingClientRect(); return !k || !f || k.bottom <= f.top + 1; });
      pruefe(kat, "Personen: Kategorien stehen über der Liste statt daneben");
    }
    if (FOTOS) await page.screenshot({ path: join(FOTOS, `hoch-bereich-${art}.png`) });
  }
  await page.click(".fhm-zu");
  await page.waitForTimeout(400);
  pruefe(await page.evaluate(() => getComputedStyle(document.querySelector(".fhm-kopf")).display !== "none"), "Bereich schließen: Titel ist wieder da");
  await page.close();
}

// Frei platzierte Texte: Prozent-Lage gilt fürs Querformat, im Hochformat stehen sie im Fluss über dem Menü
{
  const page = await seite({ breite: 1080, hoehe: 1920, vorher: konf(', titel: "Wie Helden\\ngemacht werden", obertitel: "Midgard", textLage: { ober: { x: 30, y: 12, anker: "links" }, titel: { x: 70, y: 22, anker: "rechts" }, unter: { x: 50, y: 40, anker: "mitte" } }') });
  await page.waitForTimeout(800);
  const r = await page.evaluate(() => {
    const rect = (e) => e.getBoundingClientRect();
    const texte = [...document.querySelectorAll(".fhm-frei")].map(rect), menue = [...document.querySelectorAll(".fhm-eintrag")].map(rect);
    const mitte = innerWidth / 2;
    return { n: texte.length, ueber: Math.max(...texte.map((t) => t.bottom)) <= Math.min(...menue.map((m) => m.top)) + 1, mittig: texte.every((t) => Math.abs(t.left + t.width / 2 - mitte) < 3) };
  });
  pruefe(r.n === 3 && r.ueber && r.mittig, `Freie Texte: im Fluss, mittig, über dem Menü ${JSON.stringify(r)}`);
  if (FOTOS) await page.screenshot({ path: join(FOTOS, "hoch-frei.png") });
  await page.close();
}

// Großer 4K-Schirm hochkant (2160 × 3840, Skalierung 100 %) und Midgard-Stil: Schrift wächst mit
{
  const page = await seite({ breite: 2160, hoehe: 3840, vorher: 'game.system = { id: "midgard5" }; ' + konf(', position: "mitte"') });
  await page.waitForTimeout(2000); // große Fläche: Einblenden dauert länger
  const m = await messen(page);
  pruefe(m.hoch && m.schrift >= 48 && m.titelSchrift >= 120 && m.imBild && !m.ragt.length && m.versatz < 3, `4K hochkant (Midgard): Menü ${m.schrift.toFixed(0)} px, Titel ${m.titelSchrift.toFixed(0)} px, zentriert, im Bild ${JSON.stringify({ imBild: m.imBild, ragt: m.ragt, versatz: m.versatz })}`);
  if (FOTOS) await page.screenshot({ path: join(FOTOS, "hoch-4k-midgard.png"), scale: "css" });
  await page.close();
}

// Einstellungsfenster: „Menü im Hochformat“ wählbar und gespeichert
{
  const page = await seite({ breite: 1600, hoehe: 900, vorher: `game.user = game.users[0]; ${konf(', anzeigen: "aus", stand: 2')}` });
  await page.evaluate(() => new window.__menues["fantasy-hauptmenue.gestalten"].type().render(true));
  await page.waitForSelector("#fantasy-hauptmenue-konfig");
  await page.click('#fantasy-hauptmenue-konfig [data-reiter-knopf="bild"]').catch(() => {});
  const da = await page.$eval('#fantasy-hauptmenue-konfig select[name="hochMenue"]', (s) => [...s.options].map((o) => o.value).join()).catch(() => "");
  pruefe(da === "mitte,leiste", `Einstellungsfenster: Auswahl „Menü im Hochformat“ (${da})`);
  await page.selectOption('#fantasy-hauptmenue-konfig select[name="hochMenue"]', "leiste");
  await page.fill('#fantasy-hauptmenue-konfig input[name="hintergrundHoch"]', "/bilder/hoch.webp");
  await page.$eval('#fantasy-hauptmenue-konfig [data-knopf="speichern"]', (b) => b.click());
  await page.waitForTimeout(300);
  pruefe(await page.evaluate(() => game.settings.get("fantasy-hauptmenue", "konfiguration").hochMenue) === "leiste", "Einstellungsfenster: Wahl wird gespeichert");
  pruefe(await page.evaluate(() => game.settings.get("fantasy-hauptmenue", "konfiguration").hintergrundHoch) === "/bilder/hoch.webp", "Einstellungsfenster: Hintergrund im Hochformat wird gespeichert");
  await page.close();
}

await browser.close();
pruefe(fehler.length === 0, `keine Seitenfehler (${fehler.length})`);
console.log(fehl ? `\n${fehl} Prüfung(en) fehlgeschlagen` : "\nalle Prüfungen bestanden");
process.exit(fehl ? 1 : 0);
