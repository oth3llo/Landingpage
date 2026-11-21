/**
 * Kontur und Schatten als CSS. Titel per filter (SVG-Dilatation, funktioniert auch bei Verlaufsfüllung und
 * beliebiger Breite), alle anderen Texte per text-shadow: ein Ring aus Schatten ohne Weichzeichnung.
 */

export const rgba = (hex, a) => {
  const n = parseInt(String(hex).slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${Math.round(a * 1000) / 1000})`;
};

/** Effekt sichtbar? */
export const effektAktiv = (t) => (t.kontur.an && t.kontur.breite > 0) || (t.schatten.an && t.schatten.deckkraft > 0);

const px = (n) => `${Math.round(n * 100) / 100}px`;

/** Ring aus text-shadows; pixel: ganze Pixel, also harte, eckige Kontur */
function ring(breite, farbe, pixel) {
  if (!(breite > 0)) return [];
  const radien = breite > 2.5 ? [breite, breite * 0.5] : [breite];
  const teile = [];
  for (const r of radien) {
    const n = Math.min(32, Math.max(8, Math.ceil((2 * Math.PI * r) / 1.5)));
    for (let i = 0; i < n; i++) {
      let x = Math.cos((2 * Math.PI * i) / n) * r, y = Math.sin((2 * Math.PI * i) / n) * r;
      if (pixel) { x = Math.round(x); y = Math.round(y); }
      teile.push(`${px(x)} ${px(y)} 0 ${farbe}`);
    }
  }
  return [...new Set(teile)];
}

const schattenTeil = (s) => (s.an && s.deckkraft > 0 ? `${px(s.x)} ${px(s.y)} ${px(s.weich)} ${rgba(s.farbe, s.deckkraft / 100)}` : "");

/** text-shadow für normale Texte */
export function textSchatten(t, pixel = false) {
  return [...(t.kontur.an ? ring(t.kontur.breite, t.kontur.farbe, pixel) : []), schattenTeil(t.schatten)].filter(Boolean).join(", ") || "none";
}

/** filter für den Titel; id: SVG-Filter mit der Kontur (siehe konturSvg) */
export function titelFilter(t, id) {
  const s = t.schatten;
  return [t.kontur.an && t.kontur.breite > 0 ? `url(#${id})` : "",
    s.an && s.deckkraft > 0 ? `drop-shadow(${px(s.x)} ${px(s.y)} ${px(s.weich)} ${rgba(s.farbe, s.deckkraft / 100)})` : ""].filter(Boolean).join(" ") || "none";
}

/** Unsichtbares SVG mit dem Konturfilter des Titels */
export function konturSvg(t, id) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("class", "fhm-svgfilter");
  svg.setAttribute("width", "0");
  svg.setAttribute("height", "0");
  svg.style.cssText = "position:absolute;width:0;height:0;overflow:hidden;pointer-events:none";
  const r = t.kontur.breite;
  svg.innerHTML = `<filter id="${id}" x="-20%" y="-40%" width="140%" height="180%" color-interpolation-filters="sRGB">
    <feMorphology in="SourceAlpha" operator="dilate" radius="${r}" result="dick"/>
    <feFlood flood-color="${t.kontur.farbe}"/>
    <feComposite in2="dick" operator="in" result="rand"/>
    <feMerge><feMergeNode in="rand"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
  return svg;
}
