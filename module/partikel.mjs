// Partikel im Hintergrund des Hauptmenüs (Canvas 2D). Bei „Bewegung reduzieren“ nicht gestartet.
const ARTEN = {
  glut: { anzahl: 70, neu: (b, h) => ({ x: Math.random() * b, y: h + Math.random() * h * 0.3, r: 0.8 + Math.random() * 2.2, vx: (Math.random() - 0.5) * 0.3, vy: -(0.3 + Math.random() * 0.9), leben: 1, abnahme: 0.0012 + Math.random() * 0.002, phase: Math.random() * 6.3 }) },
  staub: { anzahl: 90, neu: (b, h) => ({ x: Math.random() * b, y: Math.random() * h, r: 0.5 + Math.random() * 1.6, vx: 0.05 + Math.random() * 0.2, vy: (Math.random() - 0.5) * 0.08, leben: 1, abnahme: 0.0006 + Math.random() * 0.0012, phase: Math.random() * 6.3 }) },
  gluehwuermchen: { anzahl: 40, neu: (b, h) => ({ x: Math.random() * b, y: h * 0.35 + Math.random() * h * 0.65, r: 1.2 + Math.random() * 1.8, vx: (Math.random() - 0.5) * 0.35, vy: (Math.random() - 0.5) * 0.25, leben: 1, abnahme: 0.0008 + Math.random() * 0.001, phase: Math.random() * 6.3 }) },
  schnee: { anzahl: 120, neu: (b, h) => ({ x: Math.random() * b, y: -10 - Math.random() * h, r: 0.8 + Math.random() * 2.4, vx: (Math.random() - 0.5) * 0.4, vy: 0.4 + Math.random() * 0.9, leben: 1, abnahme: 0, phase: Math.random() * 6.3 }) },
};

/** Startet die Partikel auf der Leinwand; gibt eine Stoppfunktion zurück. */
export function partikelStarten(leinwand, art, farbe, form = "rund") {
  const def = ARTEN[art];
  if (!def || !leinwand.getContext) return () => {};
  const ctx = leinwand.getContext("2d");
  let b = 0, h = 0, laeuft = true, bild = 0;
  const groesse = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    b = leinwand.clientWidth; h = leinwand.clientHeight;
    leinwand.width = b * dpr; leinwand.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  groesse();
  window.addEventListener("resize", groesse);
  // Erste Füllung über die ganze Fläche verteilt, damit es nicht „leer“ beginnt
  const teile = Array.from({ length: def.anzahl }, () => { const p = def.neu(b, h); p.y = Math.random() * h; p.leben = 0.3 + Math.random() * 0.7; return p; });
  const schritt = (zeit) => {
    if (!laeuft) return;
    ctx.clearRect(0, 0, b, h);
    ctx.globalCompositeOperation = art === "schnee" ? "source-over" : "lighter";
    for (const p of teile) {
      p.x += p.vx + (art === "glut" ? Math.sin(zeit / 900 + p.phase) * 0.25 : 0);
      p.y += p.vy;
      p.leben -= p.abnahme;
      if (art === "gluehwuermchen") { p.vx += (Math.random() - 0.5) * 0.02; p.vy += (Math.random() - 0.5) * 0.02; p.vx *= 0.99; p.vy *= 0.99; }
      if (p.leben <= 0 || p.y < -20 || p.y > h + 20 || p.x < -20 || p.x > b + 20) Object.assign(p, def.neu(b, h));
      let alpha = Math.min(1, p.leben * 1.5);
      if (art === "gluehwuermchen") alpha *= 0.5 + 0.5 * Math.sin(zeit / 400 + p.phase);
      if (art === "staub") alpha *= 0.45;
      if (alpha <= 0.01) continue;
      if (form === "pixel") {
        // quadratische Pixel auf 2-px-Raster, harte Kanten, Deckkraft in drei Stufen
        const g = Math.max(2, Math.round(p.r * 1.5) * 2), x = Math.round(p.x / 2) * 2, y = Math.round(p.y / 2) * 2;
        const stufe = alpha > 0.66 ? 1 : alpha > 0.33 ? 0.66 : 0.33;
        ctx.globalCompositeOperation = "source-over";
        ctx.fillStyle = art === "schnee" ? `rgba(255,255,255,${stufe})` : farbeMitAlpha(farbe, stufe);
        ctx.fillRect(x, y, g, g);
        continue;
      }
      const verlauf = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4);
      verlauf.addColorStop(0, art === "schnee" ? `rgba(255,255,255,${alpha * 0.9})` : farbeMitAlpha(farbe, alpha));
      verlauf.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = verlauf;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 4, 0, Math.PI * 2);
      ctx.fill();
    }
    bild = requestAnimationFrame(schritt);
  };
  bild = requestAnimationFrame(schritt);
  return () => { laeuft = false; cancelAnimationFrame(bild); window.removeEventListener("resize", groesse); };
}

function farbeMitAlpha(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
