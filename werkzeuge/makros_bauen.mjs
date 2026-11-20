// Baut das Makro-Kompendium packs/makros (LevelDB) aus packs-quelle/makros/*.json.
// Braucht Foundrys Kommandozeilenwerkzeug:  npm install @foundryvtt/foundryvtt-cli
// Aufruf:  node foundry/hauptmenue/werkzeuge/makros_bauen.mjs [Pfad zu node_modules/@foundryvtt/foundryvtt-cli]
import { rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HIER = dirname(fileURLToPath(import.meta.url));
const MODUL = join(HIER, "..");
const cli = process.argv[2] ? await import(pathToFileURL(join(resolve(process.argv[2]), "index.mjs")).href) : await import("@foundryvtt/foundryvtt-cli");
const ziel = join(MODUL, "packs", "makros");
rmSync(ziel, { recursive: true, force: true });
await cli.compilePack(join(MODUL, "packs-quelle", "makros"), ziel, { log: true });
console.log("gebaut:", ziel);
