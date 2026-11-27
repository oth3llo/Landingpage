// Gemeinsames Gerüst der Hauptmenü-Tests: Browser, Foundry-Attrappe, Google-Fonts-Nachbildung.
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { dirname, join, extname } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const HIER = dirname(fileURLToPath(import.meta.url));
const MODUL = join(HIER, "..");
const BASIS = "http://foundry.test/";
const TYP = { ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json" };

export const browser = await chromium.launch();
export const fehler = [];

/** Neue Seite mit geladenem Modul. geraet: Playwright-Gerätebeschreibung (z. B. devices["iPhone 13"]) statt breite/hoehe. */
export async function seite({ vorher = "", breite = 1600, hoehe = 900, ruhig = false, skala = 1, langsam = null, geraet = null } = {}) {
  const page = await browser.newPage({ ...(geraet ?? { viewport: { width: breite, height: hoehe }, deviceScaleFactor: skala }), reducedMotion: ruhig ? "reduce" : "no-preference" });
  page.on("pageerror", (e) => { console.log("Seitenfehler:", e.message); fehler.push(e.message); });
  // Google Fonts nachgebildet: CSS mit Teilmengen (kyrillisch wird verworfen), Schnitte je nach Anfrage, 400 bei unbekanntem Namen
  await page.route("https://fonts.googleapis.com/**", (route) => {
    const u = new URL(route.request().url());
    const familie = (u.searchParams.getAll("family")[0] ?? "").split(":")[0];
    if (/Gibtsnicht/.test(familie)) return route.fulfill({ status: 400, body: "" });
    const gewichte = /wght@400;700/.test(u.search) && familie !== "MedievalSharp" ? [400, 700] : [400];
    const block = (teil, g) => `/* ${teil} */\n@font-face {\n  font-family: '${familie}';\n  font-style: normal;\n  font-weight: ${g};\n  font-display: swap;\n  src: url(https://fonts.gstatic.com/s/x/${teil}-${g}.woff2) format('woff2');\n  unicode-range: U+0000-00FF;\n}\n`;
    route.fulfill({ contentType: "text/css", headers: { "access-control-allow-origin": "*" }, body: gewichte.flatMap((g) => ["cyrillic", "latin-ext", "latin"].map((t) => block(t, g))).join("") });
  });
  await page.route("https://fonts.gstatic.com/**", (route) => route.fulfill({ contentType: "font/woff2", headers: { "access-control-allow-origin": "*" }, body: readFileSync(join(MODUL, "schriften", "Alegreya-400.woff2")) }));
  await page.route(`${BASIS}**`, (route) => {
    const pfad = decodeURIComponent(new URL(route.request().url()).pathname);
    if (pfad === "/") return route.fulfill({ contentType: "text/html", body: `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="/modules/fantasy-hauptmenue/styles/hauptmenue.css"><script src="/attrappe.js"></script></head><body style="margin:0;font:14px sans-serif;background:#333"></body></html>` });
    if (pfad.startsWith("/hochgeladen/")) return route.fulfill({ contentType: "font/woff2", body: readFileSync(join(MODUL, "schriften", "Alegreya-400.woff2")) });
    if (pfad.startsWith("/icons/")) return route.fulfill({ contentType: "image/svg+xml", body: "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 10'><rect width='10' height='10' fill='#6b5a45'/><circle cx='5' cy='4' r='2' fill='#2a2118'/><rect x='2' y='7' width='6' height='3' fill='#2a2118'/></svg>" });
    const datei = pfad === "/attrappe.js" ? join(HIER, "attrappe.js") : join(MODUL, pfad.replace(/^\/modules\/fantasy-hauptmenue\//, ""));
    if (!existsSync(datei)) return route.fulfill({ status: 404, body: "" });
    route.fulfill({ contentType: TYP[extname(datei)] ?? "application/octet-stream", body: readFileSync(datei) });
  });
  // langsam: Dateien, deren Pfad passt, kommen erst nach 1,5 s (z. B. Schriften beim Betreten der Welt)
  if (langsam) await page.route((url) => langsam.test(url.pathname), async (route) => {
    await new Promise((r) => setTimeout(r, 1500));
    const pfad = decodeURIComponent(new URL(route.request().url()).pathname);
    route.fulfill({ contentType: "font/woff2", body: readFileSync(join(MODUL, pfad.replace(/^\/modules\/fantasy-hauptmenue\//, ""))) });
  });
  await page.goto(BASIS);
  await page.evaluate(() => window.__spracheLaden("/modules/fantasy-hauptmenue/lang/de.json"));
  await page.addScriptTag({ type: "module", content: "import('/modules/fantasy-hauptmenue/hauptmenue.mjs').then(() => window.__geladen = true, (e) => window.__ladefehler = String(e))" });
  await page.waitForFunction(() => window.__geladen || window.__ladefehler);
  const lf = await page.evaluate(() => window.__ladefehler);
  if (lf) throw new Error(lf);
  await page.evaluate(async (vorher) => {
    Hooks.callAll("init");
    window.__vorhangNachSetup = (() => { Hooks.callAll("setup"); return !!document.getElementById("fhm-vorhang"); });
    if (vorher) await (new Function(`return (async () => { ${vorher} })()`))();
    Hooks.callAll("ready");
  }, vorher);
  return page;
}
