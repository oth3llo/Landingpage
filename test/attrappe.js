// Kleinste Foundry-Attrappe für das Hauptmenü-Modul: Einstellungen, Nutzer, Hooks, ApplicationV2, Ton, Journale.
(() => {
  const haken = {};
  let hakenId = 0;
  window.Hooks = {
    on(n, f) { (haken[n] ??= []).push({ id: ++hakenId, f }); return hakenId; },
    once(n, f) { return this.on(n, f); },
    off(n, id) { haken[n] = (haken[n] ?? []).filter((h) => h.id !== id && h.f !== id); },
    callAll(n, ...a) { for (const h of haken[n] ?? []) h.f(...a); return true; },
  };

  const werte = {}, defs = {};
  window.__settingDefs = defs; window.__menues = {}; window.__tasten = {}; window.__socket = { gesendet: [], hoerer: {} };
  window.__geoeffnet = []; window.__toene = []; window.__abgemeldet = false;

  let sprache = {};
  const lookup = (k) => k.split(".").reduce((o, t) => o?.[t], sprache);

  // Punktpfade wie in Foundrys update() anwenden
  const setzePfad = (ziel, pfad, wert) => { const t = pfad.split("."); let o = ziel; for (const x of t.slice(0, -1)) o = (o[x] ??= {}); o[t.at(-1)] = wert; };
  const nutzer = (id, name, isGM, character = null, active = true, color = "#c33") => ({
    id, name, isGM, character, active, avatar: "icons/svg/mystery-man.svg", color: { css: color }, flags: {},
    getFlag(m, k) { return this.flags[m]?.[k]; },
    async update(d) { if (window.__benutzerSperre) throw new Error("gesperrt"); for (const [k, v] of Object.entries(d)) setzePfad(this, k, v); return this; },
  });
  // Akteure: besitzer = Benutzer-IDs mit Besitzrecht, lesen = weitere Benutzer mit Leserecht
  const akteur = (id, name, besitzer = [], lesen = [], pf = null) => ({
    id, uuid: `Actor.${id}`, documentName: "Actor", name, img: "icons/svg/mystery-man.svg",
    ownership: Object.fromEntries([...besitzer.map((u) => [u, 3]), ...lesen.map((u) => [u, 2])]),
    testUserPermission(u, stufe) { const r = this.ownership[u.id] ?? 0; return u.isGM || r >= 3 || (stufe !== "OWNER" && r >= 1); },
    async update(d) { window.__aktualisiert = [...(window.__aktualisiert ?? []), id]; Object.assign(this, d); return this; },
    sheet: { render: () => window.__geoeffnet.push(`bogen:${id}`) },
    ...(pf ? { system: { details: { level: { value: pf.stufe } }, attributes: { hp: { value: pf.tp, max: pf.max } } }, ancestry: { name: pf.abst }, class: { name: pf.klasse } } : {}),
  });
  const held = akteur("ailinn", "Ailinn Sturmfeder", ["a"], [], { stufe: 6, tp: 54, max: 78, abst: "Elfe", klasse: "Klerikerin" });
  const borin = akteur("borin", "Borin Eisenfaust", ["b"], [], { stufe: 6, tp: 90, max: 90, abst: "Zwerg", klasse: "Kämpfer" });
  const haendler = akteur("haendler", "Händler Ostrich", [], ["a", "b", "c"]);
  const schurke = akteur("schurke", "Die Maske", []);

  window.CONST = { DOCUMENT_OWNERSHIP_LEVELS: { NONE: 0, LIMITED: 1, OBSERVER: 2, OWNER: 3 } };
  window.CONFIG = { fontDefinitions: { "Modesto Condensed": {}, Amiri: {}, Signika: {} } };
  window.ui = { notifications: { info: (m) => (window.__meldungen ??= []).push(m), warn: (m) => (window.__meldungen ??= []).push(m) } };

  const dokumente = {
    "Scene.karte": { documentName: "Scene", view: () => window.__geoeffnet.push("szene") },
    "Macro.wurf": { documentName: "Macro", execute: () => window.__geoeffnet.push("makro") },
  };
  // Journale: Seiten [id, name, html, sort, nurSL, flags]; spielerBesitz: Spieler dürfen Seiten anlegen und bearbeiten
  const seiteBauen = (j, [id, name, html, sort, nurSL = false, flags = {}]) => {
    const p = {
      id, uuid: `${j.uuid}.JournalEntryPage.${id}`, documentName: "JournalEntryPage", parent: j, name, type: "text", sort, text: { content: html }, flags,
      get isOwner() { return game.user.isGM || j.spielerBesitz; },
      testUserPermission(u) { return u.isGM || !nurSL; },
      getFlag(m, k) { return this.flags[m]?.[k]; },
      async setFlag(m, k, v) { (this.flags[m] ??= {})[k] = v; return this; },
      async update(d) { for (const [k, v] of Object.entries(d)) setzePfad(this, k, v); return this; },
      sheet: { render: () => window.__geoeffnet.push(`seite:${id}`) },
    };
    dokumente[p.uuid] = p;
    return p;
  };
  const journalBauen = (id, name, seiten, spielerBesitz = false) => {
    const j = { id, uuid: `JournalEntry.${id}`, documentName: "JournalEntry", name, spielerBesitz, pages: [],
      get isOwner() { return game.user.isGM || this.spielerBesitz; },
      sheet: { render: (_, o) => window.__geoeffnet.push(o?.pageId ? `journal:${o.pageId}` : "journal") },
      async createEmbeddedDocuments(_, daten) { const neu = daten.map((d, i) => seiteBauen(j, [`neu${j.pages.length + i}`, d.name, d.text?.content ?? "", 99, false, d.flags ?? {}])); j.pages.push(...neu); return neu; },
    };
    j.pages = seiten.map((s) => seiteBauen(j, s));
    dokumente[j.uuid] = j;
    return j;
  };
  journalBauen("chronik", "Chronik der Sturmwacht", [["p2", "Kapitel II: Der Pass", "<p>Schnee lag auf dem Pass.</p>", 2], ["p1", "Kapitel I: Aufbruch", "<h2>Corrinis</h2><p>Die Gruppe verließ die Stadt im Morgengrauen.</p><blockquote>Wer wandert, lernt.</blockquote>", 1]]);
  journalBauen("konzepte", "Konzepte", [["k1", "Die Ascheklauen", "<p>Ein Kult, der Feuer verehrt.</p>", 1], ["k2", "Das Geheimnis von Dahak", "<p>Nur für die Spielleitung.</p>", 2, true]]);
  journalBauen("orgs", "Organisationen", []);
  journalBauen("ereignisse", "Ereignisse", [["e1", "Der Brand von Breachill", "<p>Vor zwölf Jahren brannte die Stadt.</p>", 1]]);
  journalBauen("quests", "Aufträge der Gruppe", [
    ["q1", "Die Zitadelle säubern", "<p>Alak Stagram bittet um Hilfe, die Zitadelle Altaerein zu befreien.</p>", 1, false, { "fantasy-hauptmenue": { status: "offen" } }],
    ["q2", "Warbal finden", "<p>Der Goblinhäuptling ist verschwunden.</p>", 2, false, { "fantasy-hauptmenue": { status: "erledigt" } }],
    ["q3", "Ohne Status", "<p>Alter Eintrag.</p>", 3],
  ], true);
  journalBauen("notizen", "Gruppennotizen", [], true);
  window.JournalEntry = { create: async (d) => { window.__journalAngelegt = d; return journalBauen("neuesjournal", d.name, [], d.ownership?.default === 3); } };
  for (const a of [held, borin, haendler, schurke]) dokumente[a.uuid] = a;
  // Playlist mit drei Stücken (Reihenfolge über sort)
  const stueck = (id, name, sort) => ({ id, name, path: `musik/${id}.ogg`, sort });
  const taverne = { id: "taverne", uuid: "Playlist.taverne", documentName: "Playlist", name: "Taverne", sounds: { contents: [stueck("b", "Zweites", 2), stueck("a", "Erstes", 1), stueck("c", "Drittes", 3)] } };
  dokumente[taverne.uuid] = taverne;
  window.__playlists = { contents: [taverne], get: (id) => (id === "taverne" ? taverne : undefined) };
  window.fromUuid = async (u) => dokumente[u] ?? null;
  window.fromUuidSync = (u) => dokumente[u] ?? null;

  class ApplicationV2 {
    static DEFAULT_OPTIONS = {};
    constructor() { this.options = this.constructor.DEFAULT_OPTIONS; this.element = null; this.rendered = false; }
    async render() {
      const erstes = !this.element;
      if (erstes) {
        this.element = document.createElement(this.options.tag ?? "div");
        this.element.id = this.options.id ?? "";
        this.element.className = `application ${(this.options.classes ?? []).join(" ")}`;
        this.element.innerHTML = `<header class="window-header">${game.i18n.localize(this.options.window?.title ?? "")}</header><section class="window-content"></section>`;
        document.body.append(this.element);
      }
      this._replaceHTML(await this._renderHTML(), this.element.querySelector(".window-content"));
      if (erstes) this._onFirstRender?.();
      this._onRender?.();
      this.rendered = true;
      return this;
    }
    async close() { this.element?.remove(); this.element = null; this.rendered = false; }
  }

  window.foundry = {
    applications: {
      api: { ApplicationV2, DialogV2: { confirm: async () => { window.__nachgefragt = true; return true; } } },
      apps: {
        FilePicker: { implementation: class {
          constructor(o) { window.__dateiwahl = o; } render() { return this; }
          static async createDirectory(quelle, pfad) { (window.__ordner ??= []).push(pfad); }
          static async upload(quelle, pfad, datei) { (window.__hochgeladen ??= []).push({ pfad, name: datei.name, typ: datei.type, groesse: datei.size }); return { status: "success", path: `/hochgeladen/${pfad}/${datei.name}` }; }
        } },
        ImagePopout: class { constructor(o) { this.o = o; } render() { window.__geoeffnet.push(`bild:${this.o.window?.title}`); return this; } },
      },
      settings: { SettingsConfig: class { render() { window.__geoeffnet.push("einstellungen"); } } },
      ux: { TextEditor: { implementation: { enrichHTML: async (h) => h } } },
    },
    audio: { AudioHelper: { play: async (o) => {
      window.__toene.push(o);
      const s = { src: o.src, loop: o.loop, volume: o.volume, horcher: {}, fade: async () => {}, stop() { this.gestoppt = true; },
        addEventListener(n, f) { (this.horcher[n] ??= []).push(f); }, ende() { for (const f of this.horcher.end ?? []) f(); } };
      (window.__klaenge ??= []).push(s);
      return s;
    } } },
  };

  window.game = {
    world: { id: "welt", title: "Die Sturmwacht", background: "" },
    system: { id: "pf2e", title: "Pathfinder Second Edition", version: "7.0.0" }, // die Testakteure tragen PF2e-Werte
    i18n: {
      lang: "de",
      localize: (k) => lookup(k) ?? k,
      format: (k, d) => String(lookup(k) ?? k).replace(/\{(\w+)\}/g, (_, n) => d[n] ?? ""),
    },
    settings: {
      register(m, k, o) { defs[`${m}.${k}`] = o; if (!(`${m}.${k}` in werte)) werte[`${m}.${k}`] = structuredClone(o.default); },
      registerMenu(m, k, o) { window.__menues[`${m}.${k}`] = o; },
      get(m, k) { if (m === "core") return 0.5; return structuredClone(werte[`${m}.${k}`]); },
      async set(m, k, v) { werte[`${m}.${k}`] = structuredClone(v); defs[`${m}.${k}`]?.onChange?.(structuredClone(v)); Hooks.callAll("updateSetting", { key: `${m}.${k}`, value: v }); return v; },
      sheet: null,
    },
    keybindings: { register(m, k, o) { window.__tasten[`${m}.${k}`] = o; } },
    socket: { on(n, f) { window.__socket.hoerer[n] = f; }, emit(n, d) { window.__socket.gesendet.push([n, d]); } },
    modules: new Map([["fantasy-hauptmenue", { id: "fantasy-hauptmenue" }]]),
    logOut() { window.__abgemeldet = true; },
  };
  game.users = [nutzer("sl", "Spielleitung", true), nutzer("a", "Jana", false, held, true, "#3a8"), nutzer("b", "Tom", false, borin, false, "#58c"), nutzer("c", "Mia", false, null, true, "#c84"), nutzer("tisch", "Spielbrett", false, null, true, "#888")];
  game.actors = { party: null };
  game.playlists = window.__playlists;
  game.user = game.users[1];
  window.__held = held;

  // Foundrys Oberfläche nachgebaut: #interface über der Spielfläche, in der Mitte klickdurchlässig
  window.__oberflaecheBauen = () => {
    const board = document.createElement("canvas");
    board.id = "board";
    Object.assign(board.style, { position: "fixed", inset: "0", width: "100%", height: "100%", background: "#264", zIndex: "0" });
    const ui = document.createElement("div");
    ui.id = "interface";
    ui.innerHTML = `<div id="ui-left" style="position:absolute;left:0;top:0;bottom:0;width:100px;background:#222c;pointer-events:all"></div>
      <div id="sidebar" style="position:absolute;right:0;top:0;bottom:0;width:300px;background:#222c;pointer-events:all"></div>
      <div id="hotbar" style="position:absolute;left:400px;right:400px;bottom:0;height:60px;background:#222c;pointer-events:all"></div>`;
    Object.assign(ui.style, { position: "fixed", inset: "0", zIndex: "30", pointerEvents: "none" });
    document.body.append(board, ui);
  };
  // Foundry 14: #interface ohne Stapelhöhe, seine Abschnitte tragen sie (30); #board und #pause stehen dahinter
  window.__oberflaecheBauen14 = () => {
    const ui = document.createElement("div");
    ui.id = "interface";
    Object.assign(ui.style, { position: "relative", width: "100%", height: "100vh", pointerEvents: "none" });
    // #spielerzeile setzt visibility selbst, wie Foundrys Spielerliste
    ui.innerHTML = `<section id="ui-left" style="position:absolute;left:0;top:0;bottom:0;width:100px;z-index:30;background:#222c;pointer-events:all"><button id="werkzeug">W</button><button id="spielerzeile" style="visibility:visible">Spieler</button></section>
      <section id="ui-middle" style="position:absolute;left:400px;right:400px;bottom:0;height:60px;z-index:30"><div id="hotbar" style="height:60px;background:#222c;pointer-events:all"><button>1</button></div></section>
      <section id="ui-right" style="position:absolute;right:0;top:0;bottom:0;width:300px;z-index:30"><aside id="sidebar" style="height:100%;background:#222c;pointer-events:all"></aside></section>`;
    const board = document.createElement("canvas");
    board.id = "board";
    Object.assign(board.style, { position: "absolute", inset: "0", width: "100%", height: "100%", background: "#264", zIndex: "0" });
    const pause = document.createElement("figure");
    pause.id = "pause";
    Object.assign(pause.style, { position: "fixed", inset: "0", margin: "0", zIndex: "1", pointerEvents: "none", background: "#0008" });
    document.body.append(ui, board, pause);
  };

  window.__spracheLaden = async (pfad) => { sprache = await (await fetch(pfad)).json(); };
})();
