// Makro (Typ „Skript“, als Spielleitung ausführen): richtet das Fantasy-Hauptmenü für den
// PF2e-Abenteuerpfad „Zeit der Asche“ ein. Menüeinträge und übrige Einstellungen bleiben erhalten.
//
// Vorher die sechs Bilder in den Welt-Ordner hochladen: worlds/<welt>/zeit-der-asche/akt1.webp … akt6.webp
// (andere Endung: unten bei „endung“ eintragen)
// Danach den laufenden Akt im Fenster „Hauptmenü gestalten“ wählen oder z. B. mit
//   game.modules.get("fantasy-hauptmenue").api.aktSetzen(2)

const ordner = `worlds/${game.world.id}/zeit-der-asche`;
const endung = "webp"; // oder "jpg", "png"
const akte = [
  { name: "Höllenritterhügel", akzent: "#e05a4a" },
  { name: "Kult der Asche", akzent: "#c9d98a" },
  { name: "Morgen muss brennen", akzent: "#e0654f" },
  { name: "Feuer der Spukstadt", akzent: "#8fd0ff" },
  { name: "Gegen die Scharlachrote Triade", akzent: "#f0c070" },
  { name: "Gebrochene Versprechen", akzent: "#ff7a3c" },
].map((a, i) => ({ ...a, bild: `${ordner}/akt${i + 1}.${endung}` }));

const alt = game.settings.get("fantasy-hauptmenue", "konfiguration") ?? {};
await game.settings.set("fantasy-hauptmenue", "konfiguration", {
  ...alt,
  akte,
  aktuellerAkt: Number.isInteger(alt.aktuellerAkt) && alt.aktuellerAkt >= 0 ? Math.min(alt.aktuellerAkt, 5) : 0,
  titel: "",
  titelAusAkt: true,
  obertitel: "Zeit der Asche · Kapitel {nr}",
  untertitel: "",
  position: "leiste",
  titelAusrichtung: "rechts",
  titelHoehe: "mitte",
  titelStil: "leuchten",
  gewicht: "300",
  oberflaeche: "sichtbar",
  effekt: "glut",
  vignette: 45,
});
ui.notifications.info("Hauptmenü für „Zeit der Asche“ eingerichtet.");
game.modules.get("fantasy-hauptmenue").api.oeffnen();
