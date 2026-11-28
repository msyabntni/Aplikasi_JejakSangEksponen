/**
 * Uji PWA Jejak Sang Eksponen (Playwright + Microsoft Edge/Chromium).
 *   E2E_CHANNEL=msedge node scripts/pwa-e2e.mjs [baseUrl] [folderScreenshot]
 * Memeriksa: manifest & kelayakan install (Chromium DevTools), service worker & salinan offline,
 * semua halaman saat OFFLINE, navigasi offline, Lab offline, musik offline, pemberitahuan offline,
 * status Asisten AI offline, mode aplikasi terpasang (splash, tombol install tersembunyi),
 * dan panduan install untuk iPhone, iPad, Android, Windows.
 */
import { chromium } from "playwright";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const BASE = process.argv[2] ?? "http://localhost:3123";
const OUT = process.argv[3] ?? "";
let pass = 0, fail = 0;
const cek = (n, ok, x = "") => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"}  ${n}${x ? "  — " + x : ""}`); };
const foto = async (p, nama) => OUT && p.screenshot({ path: `${OUT}/${nama}.png` });
const b = await chromium.launch({ ...(process.env.E2E_CHANNEL ? { channel: process.env.E2E_CHANNEL } : {}), args: ["--autoplay-policy=no-user-gesture-required"] });

const now = new Date().toISOString();
const st = { version: 2, activeJourneyId: "j1", journeys: [{ id: "j1", startedAt: now, explorer: { name: "Dimas", kelas: "VIII A", avatar: "daun", createdAt: now }, regions: { 1: { read: ["pembuka"], missionBest: 100, completedAt: now } }, rewards: [], practice: [], games: [], gamesWon: [], labTried: [], challenge: [], missions: [], activity: [], seenBadges: ["langkah-pertama"], seenLevel: 1 }],
  pretests: [{ id: "p", journeyId: "j1", explorerName: "Dimas", startedAt: now, finishedAt: now, answers: {}, perQuestion: [], correct: 5, wrong: 5, score: 50, byIndicator: {} }], posttests: [], settings: { sound: true, motion: "auto", music: true, musicVolume: 0.18 }, importedTo: [] };

// ── 1. manifest & kelayakan install ──
const ctx = await chromium.launchPersistentContext(mkdtempSync(join(tmpdir(), "jse-pwa-")), { ...(process.env.E2E_CHANNEL ? { channel: process.env.E2E_CHANNEL } : {}), viewport: { width: 1280, height: 800 }, args: ["--autoplay-policy=no-user-gesture-required"] });
const p = ctx.pages()[0] ?? (await ctx.newPage());
const err = []; p.on("pageerror", (e) => err.push(e.message));
await p.goto(BASE + "/");
const cdp = await ctx.newCDPSession(p);
const man = await cdp.send("Page.getAppManifest");
cek("manifest ditautkan & terbaca", man.url.endsWith("/manifest.webmanifest") && man.errors.length === 0, man.errors.map((e) => e.message).join("; "));
const m = JSON.parse(man.data || "{}");
cek("nama, nama pendek, display standalone", m.name === "Jejak Sang Eksponen" && m.short_name === "Jejak Eksponen" && m.display === "standalone");
cek("ikon 192 & 512 + maskable", ["192x192", "512x512"].every((s) => m.icons.some((i) => i.sizes === s && i.purpose === "any")) && m.icons.some((i) => i.purpose === "maskable"));
for (const i of m.icons) {
  const r = await p.request.get(BASE + i.src);
  cek(`ikon dapat diunduh ${i.src}`, r.ok() && /image/.test(r.headers()["content-type"] || ""));
}
const appleIcon = await p.locator('link[rel="apple-touch-icon"]').getAttribute("href");
cek("ikon iPhone/iPad (apple-touch-icon)", appleIcon === "/icons/apple-touch-icon.png" && (await p.request.get(BASE + appleIcon)).ok());
cek("meta iPhone/iPad: mobile-web-app-capable", (await p.locator('meta[name="mobile-web-app-capable"], meta[name="apple-mobile-web-app-capable"]').count()) > 0);
const swHead = (await p.request.get(BASE + "/sw.js")).headers();
cek("sw.js tidak di-cache browser", /no-cache/.test(swHead["cache-control"] || ""), swHead["cache-control"]);

// tunggu service worker aktif + salinan offline selesai
await p.waitForFunction(() => navigator.serviceWorker?.controller || navigator.serviceWorker?.ready, null, { timeout: 30000 });
const selesai = await p.waitForFunction(async () => (await caches.open("jse-v1-meta").then((c) => c.match("/__terakhir-disimpan"))) != null, null, { timeout: 180000, polling: 1000 }).then(() => true, () => false);
cek("service worker aktif & penyimpanan offline selesai", selesai);
const isi = await p.evaluate(async () => ({ halaman: (await (await caches.open("jse-v1-halaman")).keys()).map((r) => new URL(r.url).pathname), aset: (await (await caches.open("jse-v1-aset")).keys()).length, audio: (await (await caches.open("jse-v1-audio")).keys()).length }));
cek("26 halaman tersimpan untuk offline", isi.halaman.length >= 26, `${isi.halaman.length} halaman, ${isi.aset} berkas aset, ${isi.audio} audio`);
cek("musik & 5 efek suara tersimpan untuk offline", isi.audio === 6, `${isi.audio}`);
const errors = await cdp.send("Page.getInstallabilityErrors");
cek("LAYAK DIPASANG menurut Chromium/Edge (0 kendala)", errors.installabilityErrors.length === 0, errors.installabilityErrors.map((e) => e.errorId).join(", "));
await p.reload(); await p.waitForTimeout(3000);
cek("info: event beforeinstallprompt (pemasangan 1-klik)", true, (await p.evaluate(() => window.__jsePwaPrompt === true)) ? "terpicu" : "tidak terpicu di mode otomatis (wajar untuk browser tanpa layar)");
await p.close();

// ── 2. OFFLINE ──
const p2 = await ctx.newPage();
p2.on("pageerror", (e) => err.push(e.message));
await p2.goto(BASE + "/"); await p2.evaluate((s) => { localStorage.setItem("jejak-sang-eksponen", JSON.stringify(s)); sessionStorage.clear(); }, st);
await ctx.setOffline(true);
const HAL = [["/", "SANG EKSPONEN"], ["/mulai", "MASUK PENJELAJAH"], ["/camp", "Dimas"], ["/peta", "Jejak Sang Eksponen"], ...[1, 2, 3, 4, 5, 6, 7].map((n) => [`/wilayah/${n}`, `WILAYAH 0${n}`]), ["/lab", "Laboratorium"], ["/latihan", "Latihan"], ["/game", "Main Sambil Belajar"], ["/game/power-match", "Power Match"], ["/game/rescue-naru", "Rescue Naru"], ["/challenge", "Challenge"], ["/perkembangan", "Hasil"], ["/profil", "Dimas"], ["/riwayat", "Riwayat"], ["/pretest/hasil", "Hasil"]];
for (const [u, teks] of HAL) {
  const r = await p2.goto(BASE + u).catch((e) => ({ status: () => 0, e }));
  await p2.waitForTimeout(900);
  const body = await p2.locator("body").innerText().catch(() => "");
  cek(`OFFLINE buka ${u}`, r.status() === 200 && body.toLowerCase().includes(teks.toLowerCase()) && !body.includes("Halaman ini belum tersimpan"), r.status() !== 200 ? `status ${r.status()}` : "");
}
await p2.goto(BASE + "/camp"); await p2.waitForTimeout(1200);
cek("OFFLINE pemberitahuan offline tampil", await p2.locator("[data-pwa-offline]").isVisible());
await foto(p2, "pwa-offline");
// navigasi di dalam aplikasi saat offline
await p2.locator("a[href='/peta']:visible").first().click(); await p2.waitForURL("**/peta", { timeout: 15000 }).catch(() => {});
await p2.waitForTimeout(1500);
cek("OFFLINE pindah halaman lewat menu (Camp → Peta)", p2.url().endsWith("/peta") && (await p2.locator("body").innerText()).includes("Syarat wilayah selesai"));
// Lab: perhitungan tetap berjalan (cadangan di browser)
await p2.goto(BASE + "/lab"); await p2.waitForTimeout(1200);
await p2.getByRole("button", { name: "Bangun!" }).click(); await p2.waitForTimeout(1500);
cek("OFFLINE Laboratorium menghitung 2³ = 8", /=\s*8\b|\b8\b/.test(await p2.locator("main").innerText()));
// Asisten AI: status offline
await p2.locator("[data-asisten-fab]").click(); await p2.waitForTimeout(800);
const stA = await p2.locator("[data-asisten-status]").innerText().catch(() => "");
cek("OFFLINE Asisten AI memberi tahu butuh internet", /Offline/.test(stA), stA);
await foto(p2, "pwa-offline-asisten");
// musik offline dari salinan
await p2.goto(BASE + "/camp"); await p2.waitForTimeout(500);
await p2.mouse.click(640, 200);
const musik = await p2.waitForFunction(() => window.__jseMusic && !window.__jseMusic.paused && window.__jseMusic.currentTime > 0.5, null, { timeout: 20000 }).then(() => true, () => false);
cek("OFFLINE musik latar diputar dari salinan", musik);
await ctx.setOffline(false);
await p2.close();
await ctx.close();

// ── 3. mode aplikasi terpasang (standalone) ──
const c3 = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
const p3 = await c3.newPage();
const cdp3 = await c3.newCDPSession(p3);
await cdp3.send("Emulation.setEmulatedMedia", { features: [{ name: "display-mode", value: "standalone" }] }).catch(() => {});
await p3.addInitScript(() => Object.defineProperty(navigator, "standalone", { get: () => true }));
await p3.goto(BASE + "/"); await p3.waitForTimeout(400);
cek("TERPASANG splash screen tampil saat dibuka", await p3.locator("[data-pwa-splash]").isVisible());
await foto(p3, "pwa-splash");
await p3.waitForTimeout(2200);
cek("TERPASANG splash hilang sendiri", (await p3.locator("[data-pwa-splash]").count()) === 0);
cek("TERPASANG tombol Install disembunyikan", (await p3.locator("[data-pwa-install]").count()) === 0);
cek("TERPASANG bubble AI & tombol tetap ada", await p3.locator("[data-asisten-fab]").isVisible());
await c3.close();

// ── 4. tombol install + panduan per perangkat ──
const UA = {
  iphone: ["Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1", 390, 844, true, "ios"],
  ipad: ["Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1", 820, 1180, true, "ios"],
  android: ["Mozilla/5.0 (Linux; Android 14; SM-A546E) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36", 390, 844, true, "android"],
  windows: [undefined, 1280, 800, false, "desktop"],
};
for (const [nama, [ua, w, h, mobile, tab]] of Object.entries(UA)) {
  const c = await b.newContext({ viewport: { width: w, height: h }, ...(ua ? { userAgent: ua } : {}), isMobile: mobile, hasTouch: mobile });
  const q = await c.newPage();
  await q.goto(BASE + "/"); await q.waitForTimeout(1500);
  const tombol = q.locator("[data-pwa-install]");
  cek(`[${nama}] tombol INSTALL APLIKASI tampil di halaman pembuka`, await tombol.isVisible());
  if (nama === "android" || nama === "windows") await foto(q, `pwa-tombol-${nama}`);
  const pakaiPrompt = await q.evaluate(() => window.__jsePwaPrompt === true);
  if (!pakaiPrompt) {
    await tombol.click(); await q.waitForTimeout(600);
    const tabAktif = await q.locator("[data-pwa-panduan]").getAttribute("data-pwa-panduan").catch(() => null);
    cek(`[${nama}] panduan install terbuka di tab yang sesuai (${tab})`, tabAktif === tab, String(tabAktif));
    const teks = await q.locator("[data-pwa-panduan]").innerText();
    const kunci = { ios: "Tambah ke Layar Utama", android: "Instal aplikasi", desktop: "Instal" }[tab];
    cek(`[${nama}] langkah memuat "${kunci}"`, teks.includes(kunci));
    await foto(q, `pwa-panduan-${nama}`);
  }
  // tombol install juga ada di jendela Informasi (semua halaman)
  await q.goto(BASE + "/"); await q.waitForTimeout(800);
  await q.getByRole("button", { name: "Informasi aplikasi" }).click(); await q.waitForTimeout(400);
  cek(`[${nama}] tombol install di jendela Informasi`, (await q.locator("[role=dialog] [data-pwa-install]").count()) === 1);
  await c.close();
}
// ── 5. jendela tawaran install yang muncul otomatis ──
for (const [nama, [ua, w, h, mobile, tab]] of Object.entries(UA)) {
  if (nama === "ipad") continue;
  const c = await b.newContext({ viewport: { width: w, height: h }, ...(ua ? { userAgent: ua } : {}), isMobile: mobile, hasTouch: mobile });
  await c.addInitScript(() => { window.__jseUjiTawaran = true; });
  const q = await c.newPage();
  q.on("pageerror", (e) => err.push(e.message));
  await q.goto(BASE + "/"); await q.waitForTimeout(500);
  cek(`[${nama}] tawaran belum menutupi layar di detik pertama`, (await q.locator("[data-pwa-tawaran]").count()) === 0);
  await q.waitForTimeout(1600);
  cek(`[${nama}] tawaran install MUNCUL OTOMATIS saat web dibuka`, await q.locator("[data-pwa-tawaran]").isVisible());
  if (nama !== "android") await foto(q, `pwa-tawaran-${nama}`);
  else await foto(q, "pwa-tawaran-android");
  await q.locator("[data-pwa-tawaran-install]").click(); await q.waitForTimeout(600);
  const tabAktif = await q.locator("[data-pwa-panduan]").getAttribute("data-pwa-panduan").catch(() => null);
  cek(`[${nama}] INSTALL SEKARANG → petunjuk ${tab}`, tabAktif === tab, String(tabAktif));
  // sesi baru: "Nanti saja" → tidak muncul lagi sampai browser dibuka ulang
  await q.evaluate(() => sessionStorage.clear()); await q.goto(BASE + "/"); await q.waitForTimeout(2200);
  await q.locator("[data-pwa-tawaran-nanti]").click(); await q.waitForTimeout(300);
  cek(`[${nama}] "Nanti saja" menutup tawaran`, (await q.locator("[data-pwa-tawaran]").count()) === 0);
  await q.goto(BASE + "/mulai"); await q.waitForTimeout(2200);
  cek(`[${nama}] tidak muncul lagi di sesi yang sama`, (await q.locator("[data-pwa-tawaran]").count()) === 0);
  await c.close();
}
{
  const c = await b.newContext({ viewport: { width: 390, height: 844 } });
  await c.addInitScript(() => { window.__jseUjiTawaran = true; });
  const q = await c.newPage();
  await q.goto(BASE + "/"); await q.evaluate((s) => localStorage.setItem("jejak-sang-eksponen", JSON.stringify({ ...s, pretests: [] })), st);
  await q.goto(BASE + "/pretest"); await q.waitForTimeout(2500);
  cek("tawaran tidak muncul saat mengerjakan pretest", (await q.locator("[data-pwa-tawaran]").count()) === 0);
  await c.close();
  const c2 = await b.newContext({ viewport: { width: 390, height: 844 } });
  await c2.addInitScript(() => { window.__jseUjiTawaran = true; Object.defineProperty(navigator, "standalone", { get: () => true }); });
  const q2 = await c2.newPage();
  await q2.goto(BASE + "/"); await q2.waitForTimeout(3500);
  cek("tawaran tidak muncul bila aplikasi sudah terpasang", (await q2.locator("[data-pwa-tawaran]").count()) === 0);
  await c2.close();
}
cek("tanpa error JavaScript", err.length === 0, err.slice(0, 3).join(" | "));
await b.close();
console.log(`\n${pass}/${pass + fail} pemeriksaan PWA lulus`);
process.exit(fail ? 1 : 0);
