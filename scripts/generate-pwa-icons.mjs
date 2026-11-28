/**
 * Membuat ikon PWA Jejak Sang Eksponen (PNG) dari SVG kompas yang sama dengan logo aplikasi.
 *   node scripts/generate-pwa-icons.mjs          (butuh Playwright + Microsoft Edge/Chromium)
 * Hasil: public/icons/*.png
 */
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const OUT = "public/icons";
mkdirSync(OUT, { recursive: true });

/** Kompas (sama dengan logo header) di tengah kanvas 512, skala s. */
const kompas = (s) => `
  <g transform="translate(256 256) scale(${s})">
    <circle r="150" fill="#F4D77A" stroke="#754B35" stroke-width="22"/>
    <circle r="112" fill="#fbf3dc"/>
    <g stroke="#754B35" stroke-width="8" stroke-linecap="round" opacity="0.55">
      <line x1="0" y1="-104" x2="0" y2="-86"/><line x1="0" y1="104" x2="0" y2="86"/>
      <line x1="-104" y1="0" x2="-86" y2="0"/><line x1="104" y1="0" x2="86" y2="0"/>
    </g>
    <path d="M0 -100 L30 0 L0 18 L-30 0Z" fill="#d9534f"/>
    <path d="M0 100 L30 0 L0 -18 L-30 0Z" fill="#246B45"/>
    <circle r="12" fill="#754B35"/>
    <text x="118" y="-96" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="74" fill="#F39B57" stroke="#3e2718" stroke-width="6" paint-order="stroke">n</text>
  </g>`;

const daun = `
  <path d="M-10 70 C 70 40, 150 70, 190 150 C 110 170, 30 140, -10 70Z" fill="#62A66B" opacity="0.55"/>
  <path d="M522 440 C 440 470, 360 440, 320 362 C 400 342, 480 372, 522 440Z" fill="#62A66B" opacity="0.5"/>
  <path d="M440 -10 C 470 60, 450 120, 390 150 C 370 90, 390 30, 440 -10Z" fill="#b7d98a" opacity="0.35"/>`;

const latar = `<defs><radialGradient id="g" cx="50%" cy="42%" r="70%"><stop offset="0" stop-color="#2f7d50"/><stop offset="1" stop-color="#173F2A"/></radialGradient></defs>`;

const SVG = {
  // biasa: sudut membulat, transparan di luar
  any: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${latar}<clipPath id="c"><rect width="512" height="512" rx="112"/></clipPath><g clip-path="url(#c)"><rect width="512" height="512" fill="url(#g)"/>${daun}</g>${kompas(1.05)}</svg>`,
  // maskable & apple: latar penuh, kompas di zona aman (lingkaran 80%)
  full: (s) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${latar}<rect width="512" height="512" fill="url(#g)"/>${daun}${kompas(s)}</svg>`,
};

const FILES = [
  ["icon-192.png", 192, SVG.any],
  ["icon-512.png", 512, SVG.any],
  ["maskable-192.png", 192, SVG.full(0.82)],
  ["maskable-512.png", 512, SVG.full(0.82)],
  ["apple-touch-icon.png", 180, SVG.full(0.95)],
];

const b = await chromium.launch({ channel: process.env.E2E_CHANNEL || "msedge" });
for (const [nama, ukuran, svg] of FILES) {
  const p = await b.newPage({ viewport: { width: ukuran, height: ukuran }, deviceScaleFactor: 1 });
  await p.setContent(`<html><body style="margin:0;background:transparent">${svg.replace("<svg ", `<svg width="${ukuran}" height="${ukuran}" `)}</body></html>`);
  await p.screenshot({ path: `${OUT}/${nama}`, omitBackground: true, clip: { x: 0, y: 0, width: ukuran, height: ukuran } });
  await p.close();
  console.log("dibuat", `${OUT}/${nama}`);
}
await b.close();
