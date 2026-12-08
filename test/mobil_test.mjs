// Prüft das Fantasy-Hauptmenü auf Smartphones (Touch, hohe Pixeldichte, Hoch- und Querformat).
// Aufruf:  node test/mobil_test.mjs [Ordner für Bildschirmfotos]
import { createRequire } from "node:module";
import { join } from "node:path";
import { browser, fehler, seite } from "./umgebung.mjs";

const { devices } = createRequire(import.meta.url)("playwright");
const FOTOS = process.argv[2] ?? null;
let fehl = 0;
const pruefe = (bed, text) => { console.log(`${bed ? "ok  " : "FEHL"} ${text}`); if (!bed) fehl++; };

const GERAETE = { hoch: devices["iPhone 13"], quer: devices["iPhone 13 landscape"], klein: devices["iPhone SE"], android: devices["Pixel 7"], midgard: devices["iPhone 13"] };
const konf = (extra = "") => `await game.settings.set("fantasy-hauptmenue", "konfiguration", { position: "leiste", titel: "Gegen die Scharlachrote Triade", obertitel: "Zeit der Asche · Kapitel 2", untertitel: "Band II", gruppe: ["Actor.ailinn", "Actor.borin"], personen: [{ uuid: "Actor.haendler", sichtbar: true }], eintraege: [{ art: "fortsetzen" }, { art: "gruppe" }, { art: "spalten", ziel: "JournalEntry.konzepte JournalEntry.orgs" }, { art: "karte", ziel: "/icons/karte.svg" }, { art: "personen" }, { art: "auftraege", ziel: "JournalEntry.quests" }, { art: "einstellungen" }, { art: "abmelden" }]${extra} });`;

/** Messungen, die auf dem Handy stimmen müssen */
const messen = (page) => page.evaluate(() => {
  const w = document.getElementById("fantasy-hauptmenue");
  const vw = innerWidth, vh = innerHeight;
  const sichtbar = (e) => { const r = e.getBoundingClientRect(), st = getComputedStyle(e); return r.width > 0 && r.height > 0 && st.visibility !== "hidden" && st.display !== "none"; };
  const knoepfe = [...w.querySelectorAll("button, a, [role=button]")].filter(sichtbar);
  const treffer = (b) => { const r = b.getBoundingClientRect(), v = getComputedStyle(b, "::before"); const da = v.content !== "none" && v.position === "absolute"; const ey = da ? -parseFloat(v.top || "0") * 2 : 0, ex = da ? -parseFloat(v.left || "0") * 2 : 0; return { w: r.width + Math.max(0, ex), h: r.height + Math.max(0, ey) }; };
  const klein = knoepfe.filter((b) => { const r = treffer(b); return r.h < 40 || r.w < 40; }).map((b) => `${b.className || b.tagName}:${Math.round(b.getBoundingClientRect().width)}x${Math.round(b.getBoundingClientRect().height)}`);
  const ueber = [...w.querySelectorAll("*")].filter((e) => sichtbar(e) && !e.closest(".fhm-hintergrund, .fhm-partikel, .fhm-vignette, .fhm-nebel, svg, .fhm-landkarte-rahmen, .fhm-auftraege-kopf nav")).filter((e) => { const r = e.getBoundingClientRect(); return r.right > vw + 1 || r.left < -1; }).slice(0, 8).map((e) => `${e.tagName}.${e.getAttribute("class")} ${Math.round(e.getBoundingClientRect().left)}–${Math.round(e.getBoundingClientRect().right)}`);
  const schrift = [...w.querySelectorAll(".fhm-eintrag, .fhm-leser-text, .fhm-spalte li button, .fhm-auftrag p, .fhm-name b, .fhm-tipp")].filter(sichtbar).map((e) => parseFloat(getComputedStyle(e).fontSize));
  return { vw, vh, klein, ueber, schriftMin: schrift.length ? Math.min(...schrift) : null, seiteQuer: document.documentElement.scrollWidth > vw };
});

for (const [name, geraet] of Object.entries(GERAETE)) {
  const page = await seite({ geraet, vorher: (name === "midgard" ? 'game.system = { id: "midgard5" }; ' : "") + konf(name === "midgard" ? ', schrift: "Pixelify Sans"' : "") });
  await page.waitForTimeout(900);
  const m = await messen(page);
  pruefe(m.vw < 900 && !m.seiteQuer && !m.ueber.length && !m.klein.length && m.schriftMin >= 14, `${name} (${m.vw}×${m.vh}): Startseite in Gerätebreite, nichts ragt heraus, Ziele ≥ 40 px, Schrift ≥ 14 px ${JSON.stringify({ klein: m.klein, ueber: m.ueber, schrift: m.schriftMin })}`);
  const alle = await page.evaluate(() => { const i = document.querySelector(".fhm-inhalt"); i.scrollTop = i.scrollHeight; const l = [...document.querySelectorAll(".fhm-eintrag")].at(-1).getBoundingClientRect(); const fuss = document.querySelector(".fhm-fuss").getBoundingClientRect(); return l.bottom <= fuss.top + 1; });
  pruefe(alle, `${name}: alle Menüeinträge erreichbar (notfalls durch Rollen)`);
  await page.evaluate(() => { document.querySelector(".fhm-inhalt").scrollTop = 0; });
  if (FOTOS) await page.screenshot({ path: join(FOTOS, `mobil-${name}-start.png`) });
  for (const art of ["gruppe", "spalten", "karte", "personen", "auftraege"]) {
    const knopf = await page.$(`.fhm-eintrag[data-art="${art}"]`);
    if (!knopf) { console.log(name, art, "kein Knopf"); continue; }
    await knopf.tap().catch(async () => knopf.click());
    await page.waitForTimeout(700);
    const mb = await messen(page);
    const bereich = await page.evaluate(() => { const p = document.querySelector(".fhm-panel"), m = document.querySelector(".fhm-menue"), x = document.querySelector(".fhm-zu").getBoundingClientRect(); return { breit: p.getBoundingClientRect().width >= innerWidth - 40, menue: getComputedStyle(m).display === "none", x: x.right <= innerWidth + 1 && x.top >= -1 && x.width >= 40 }; });
    pruefe(!mb.seiteQuer && !mb.ueber.length && !mb.klein.length && bereich.breit && bereich.menue && bereich.x, `${name} › ${art}: Bereich füllt den Schirm, Menü weg, X erreichbar ${JSON.stringify({ klein: mb.klein, ueber: mb.ueber, ...bereich })}`);
    if (FOTOS) await page.screenshot({ path: join(FOTOS, `mobil-${name}-${art}.png`) });
    if (art === "spalten") {
      await page.tap(".fhm-spalte li button").catch(() => {});
      await page.waitForTimeout(600);
      if (FOTOS) await page.screenshot({ path: join(FOTOS, `mobil-${name}-leser.png`) });
      pruefe(await page.evaluate(() => { const b = document.querySelector(".fhm-leser-zu"); if (!b) return false; const r = b.getBoundingClientRect(); return r.width >= 40 && r.height >= 40 && r.right <= innerWidth && r.top >= 0; }), `${name}: Lesefenster mit erreichbarem Schließen-Knopf`);
      await page.tap(".fhm-leser-zu").catch(() => {});
      await page.waitForTimeout(400);
    }
    await page.tap(".fhm-zu").catch(() => page.click(".fhm-zu"));
    await page.waitForTimeout(400);
  }
  await page.close();
}

// Frei platzierte Texte (Desktop-Lage): auf dem Handy über dem Menü im Fluss, nichts überlappt
for (const [name, geraet] of [["hoch", GERAETE.hoch], ["quer", GERAETE.quer]]) {
  const page = await seite({ geraet, vorher: konf(', titel: "Wie Helden\\ngemacht werden", obertitel: "Midgard", textLage: { ober: { x: 50, y: 12, anker: "mitte" }, titel: { x: 55, y: 22, anker: "mitte" }, unter: { x: 50, y: 40, anker: "mitte" } }') + 'document.body.insertAdjacentHTML("beforeend", \'<button class="midgard-handy-knopf" style="position:fixed;right:10px;bottom:10px;z-index:200">Mein Charakter</button>\');' });
  await page.waitForTimeout(900);
  const r = await page.evaluate(() => {
    const rect = (e) => e.getBoundingClientRect();
    const texte = [...document.querySelectorAll(".fhm-frei")].map(rect), menue = [...document.querySelectorAll(".fhm-eintrag")].map(rect);
    const schneidet = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    return { texte: texte.length, ueberlapp: texte.some((t) => menue.some((m) => schneidet(t, m))), ueber: Math.max(...texte.map((t) => t.bottom)) <= Math.min(...menue.map((m) => m.top)) + 1, breit: texte.every((t) => t.right <= innerWidth + 1 && t.left >= -1), knopf: getComputedStyle(document.querySelector(".midgard-handy-knopf")).display === "none" };
  });
  pruefe(r.texte === 3 && !r.ueberlapp && r.ueber && r.breit, `${name}: frei platzierte Texte stehen über dem Menü, ohne Überlappung ${JSON.stringify(r)}`);
  pruefe(r.knopf, `${name}: Midgard-Knopf „Mein Charakter“ ist ausgeblendet, solange die Startseite offen ist`);
  if (FOTOS) await page.screenshot({ path: join(FOTOS, `mobil-${name}-frei.png`) });
  await page.close();
}

// „Mein Charakter“ als Menüpunkt (Handy-Bogen des Systems), Menü zentriert unter dem Titel
{
  const page = await seite({ geraet: GERAETE.hoch, vorher: `window.__handyBogen = 0; game.midgard = { handyBogen: () => window.__handyBogen++ }; ${konf()}` });
  await page.waitForTimeout(900);
  const m = await page.evaluate(() => {
    const arten = [...document.querySelectorAll(".fhm-eintrag")].map((b) => b.dataset.art);
    const mitte = innerWidth / 2;
    const versatz = [...document.querySelectorAll(".fhm-eintrag, .fhm-titel")].map((e) => { const r = e.getBoundingClientRect(); return Math.abs(r.left + r.width / 2 - mitte); });
    const titelUnten = document.querySelector(".fhm-titel").getBoundingClientRect().bottom, menueOben = document.querySelector(".fhm-eintrag").getBoundingClientRect().top;
    return { arten: arten.slice(0, 3).join(), versatz: Math.max(...versatz), unter: menueOben > titelUnten };
  });
  pruefe(m.arten === "fortsetzen,charakter,gruppe", `Handy: „Mein Charakter“ steht als Menüpunkt nach „Fortsetzen“ (${m.arten})`);
  pruefe(m.versatz < 3 && m.unter, `Handy: Titel und Menü zentriert, Menü unter dem Titel (größter Versatz ${m.versatz.toFixed(1)} px)`);
  await page.tap('.fhm-eintrag[data-art="charakter"]');
  pruefe(await page.evaluate(() => window.__handyBogen === 1), "„Mein Charakter“ öffnet den Handy-Bogen des Systems");
  if (FOTOS) await page.screenshot({ path: join(FOTOS, "mobil-hoch-zentriert.png") });
  await page.close();
}

// Start auf dem Handy: zuerst das Menü. Bögen, die System oder Module beim Laden selbst öffnen, gehen zu;
// was der Nutzer danach selbst öffnet, bleibt offen
{
  const vorher = `
    class Fenster { constructor(name, dok = true) { this.id = name; this.document = dok ? { documentName: "Actor" } : null; this.zu = false; } close() { this.zu = true; foundry.applications.instances.delete(this.id); } }
    class HandyBogen extends Fenster {}
    window.__boegen = { frueh: new Fenster("frueh"), spaet: new HandyBogen("spaet", false), anderes: new Fenster("anderes", false) };
    window.__boegen.anderes.document = null;
    foundry.applications.instances = new Map([["frueh", __boegen.frueh], ["anderes", __boegen.anderes]]);
    setTimeout(() => Hooks.callAll("renderApplicationV2", __boegen.spaet), 400);
    window.__handyBogen = 0; game.midgard = { handyBogen: () => { window.__handyBogen++; const b = new Fenster("selbst"); window.__boegen.selbst = b; Hooks.callAll("renderApplicationV2", b); } };
    ${konf()}`;
  const page = await seite({ geraet: GERAETE.hoch, vorher });
  await page.waitForTimeout(900);
  const start = await page.evaluate(() => ({ frueh: __boegen.frueh.zu, spaet: __boegen.spaet.zu, anderes: __boegen.anderes.zu,
    menue: !!document.querySelector(".fhm-eintrag") && !document.getElementById("fantasy-hauptmenue").classList.contains("fhm-im-bereich") }));
  pruefe(start.frueh && start.spaet && !start.anderes && start.menue, `Handy-Start: Menü in der Grundansicht, selbst geöffnete Bögen geschlossen, andere Fenster bleiben ${JSON.stringify(start)}`);
  await page.tap('.fhm-eintrag[data-art="charakter"]');
  await page.waitForTimeout(100);
  pruefe(await page.evaluate(() => window.__handyBogen === 1 && __boegen.selbst && !__boegen.selbst.zu), "Handy-Start: „Mein Charakter“ danach bleibt offen");
  await page.close();
}

// Weltkarte: zwei Finger zoomen (Pinch), ein Finger verschiebt
{
  const page = await seite({ geraet: GERAETE.hoch, vorher: konf() });
  await page.tap('.fhm-eintrag[data-art="karte"]');
  await page.waitForSelector(".fhm-landkarte-rahmen");
  await page.waitForTimeout(500);
  const vorher = await page.$eval(".fhm-landkarte-bild", (b) => new DOMMatrix(getComputedStyle(b).transform).a);
  await page.evaluate(() => {
    const r = document.querySelector(".fhm-landkarte-rahmen"), b = r.getBoundingClientRect(), mx = b.left + b.width / 2, my = b.top + b.height / 2;
    const ev = (typ, id, x, y) => r.dispatchEvent(new PointerEvent(typ, { pointerId: id, clientX: x, clientY: y, pointerType: "touch", bubbles: true, isPrimary: id === 1 }));
    ev("pointerdown", 1, mx - 20, my); ev("pointerdown", 2, mx + 20, my);
    for (let i = 1; i <= 5; i++) { ev("pointermove", 1, mx - 20 - i * 12, my); ev("pointermove", 2, mx + 20 + i * 12, my); }
    ev("pointerup", 2, mx + 80, my); ev("pointerup", 1, mx - 80, my);
  });
  const nachher = await page.$eval(".fhm-landkarte-bild", (b) => new DOMMatrix(getComputedStyle(b).transform).a);
  pruefe(nachher > vorher * 2.5, `Weltkarte: Pinch mit zwei Fingern zoomt (${vorher.toFixed(2)} → ${nachher.toFixed(2)})`);
  await page.close();
}

// Foundry bekommt seine Viewport-Angabe nach dem Schließen zurück
{
  const page = await seite({ geraet: GERAETE.hoch, vorher: konf() });
  const offen = await page.evaluate(() => document.querySelector('meta[name="viewport"]')?.content ?? "");
  await page.evaluate(() => game.modules.get("fantasy-hauptmenue").api.schliessen());
  await page.waitForFunction(() => !document.getElementById("fantasy-hauptmenue"));
  pruefe(offen.includes("width=device-width"), "Startseite stellt auf Gerätebreite");
  pruefe(await page.evaluate(() => !document.querySelector('meta[name="viewport"]')), "Viewport-Angabe nur, solange die Startseite offen ist");
  await page.close();
}

await browser.close();
pruefe(fehler.length === 0, `keine Seitenfehler (${fehler.length})`);
console.log(fehl ? `\n${fehl} Prüfung(en) fehlgeschlagen` : "\nalle Prüfungen bestanden");
process.exit(fehl ? 1 : 0);
