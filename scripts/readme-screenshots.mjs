/**
 * Mengambil ulang seluruh screenshot dokumentasi README dari aplikasi yang sedang berjalan.
 *   E2E_CHANNEL=msedge node --import ./scripts/alias-loader.mjs scripts/readme-screenshots.mjs <baseUrl> <state.json> [folder]
 * <state.json>: isi localStorage siswa contoh yang sudah menyelesaikan perjalanan lewat UI
 * (dibuat dengan journey-e2e; tidak ada data yang dikarang).
 */
import { chromium } from "playwright";
import { readFileSync, mkdirSync } from "node:fs";
import { REGIONS } from "../src/data/regions";
import { PRETEST, POSTTEST } from "../src/data/exams";
import { QUESTION_BANK } from "../src/data/questionBank";

const BASE = process.argv[2] ?? "http://localhost:3123";
const STATE = readFileSync(process.argv[3], "utf8");
const OUT = process.argv[4] ?? "docs/screenshots";
mkdirSync(OUT, { recursive: true });
const ALL = new Map([...QUESTION_BANK, ...PRETEST, ...POSTTEST, ...REGIONS.flatMap((r) => r.mission.questions)].map((q) => [q.id, q]));
const DESKTOP = { width: 1280, height: 800 };
const HP = { width: 390, height: 844 };
const UA = {
  iphone: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
  android: "Mozilla/5.0 (Linux; Android 14; SM-A546E) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
};
const b = await chromium.launch({ ...(process.env.E2E_CHANNEL ? { channel: process.env.E2E_CHANNEL } : {}), args: ["--autoplay-policy=no-user-gesture-required"] });
const errors = [];
const dibuat = [];

async function buka({ vp = DESKTOP, state = STATE, ua, mobile = vp.width < 768, init } = {}) {
  const c = await b.newContext({ viewport: vp, ...(ua ? { userAgent: ua } : {}), isMobile: mobile, hasTouch: mobile });
  if (init) await c.addInitScript(init);
  const p = await c.newPage();
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(BASE + "/");
  await p.evaluate((s) => { localStorage.clear(); sessionStorage.clear(); if (s) localStorage.setItem("jejak-sang-eksponen", s); }, state);
  return p;
}
const tunggu = (p, ms = 2600) => p.waitForTimeout(ms);
async function foto(p, nama, opsi = {}) {
  await p.screenshot({ path: `${OUT}/${nama}.png`, ...opsi });
  dibuat.push(nama);
  console.log("ok", nama);
}
/** Gulir agar elemen berada sedikit di bawah header. */
async function gulirKe(p, locator, offset = 90) {
  await locator.first().evaluate((el, off) => window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - off, behavior: "instant" }), offset);
  await p.waitForTimeout(700);
}
async function jawab(p, q, salah = false) {
  const box = p.locator(`[data-qid="${q.id}"]`).last();
  if (q.kind === "mcq") await box.getByRole("radio").nth(salah ? (q.answer + 1) % q.options.length : q.answer).click();
  else if (q.kind === "tf") await box.getByRole("button", { name: (salah ? !q.answer : q.answer) ? "BENAR" : "SALAH", exact: true }).click();
  else if (q.kind === "short") await box.getByLabel("Jawaban").fill(salah ? "0" : q.accept[0]);
  else if (q.kind === "identify") await box.getByRole("button", { name: q.target === "base" ? /^Bagian bawah/ : /^Bagian atas/ }).click();
  else if (q.kind === "findError") await box.getByRole("button", { name: new RegExp(`^Langkah ${q.wrongStep + 1}`) }).click();
  else throw new Error("jenis soal dilewati: " + q.kind);
}
const soalSekarang = async (p) => ALL.get(await p.locator("[data-qid]").last().getAttribute("data-qid"));

// ── 1. Halaman awal, tawaran install, masuk ──
let p = await buka({ state: null });
await p.goto(BASE + "/"); await tunggu(p); await foto(p, "01-beranda");
await p.goto(BASE + "/mulai"); await tunggu(p); await foto(p, "04-masuk-penjelajah");
await p.context().close();
p = await buka({ vp: HP, state: null });
await p.goto(BASE + "/"); await tunggu(p); await foto(p, "02-beranda-hp");
await p.context().close();
p = await buka({ vp: HP, state: null, ua: UA.android, init: () => { window.__jseUjiTawaran = true; } });
await p.goto(BASE + "/"); await tunggu(p, 2800); await foto(p, "03-tawaran-install-hp");
await p.context().close();

// ── 2. Pretest (soal & hasil) ──
const st = JSON.parse(STATE);
const tanpaPretest = JSON.stringify({ ...st, pretests: [], posttests: [], journeys: st.journeys.map((j) => ({ ...j, regions: {}, rewards: [], missions: [], practice: [], challenge: [], activity: [] })) });
p = await buka({ state: tanpaPretest });
await p.goto(BASE + "/pretest"); await tunggu(p, 1500);
await p.getByRole("button", { name: "MULAI PRETEST" }).click(); await tunggu(p, 1500);
await jawab(p, await soalSekarang(p)); await p.waitForTimeout(500);
await foto(p, "05-pretest-soal");
await p.context().close();
p = await buka();
await p.goto(BASE + "/pretest/hasil"); await tunggu(p); await foto(p, "06-pretest-hasil");

// ── 3. Camp & peta ──
await p.goto(BASE + "/camp"); await tunggu(p); await foto(p, "07-camp");
await p.goto(BASE + "/peta"); await tunggu(p); await foto(p, "09-peta-petualangan");

// ── 4. Materi wilayah (Wilayah 02) ──
await p.goto(BASE + "/wilayah/2"); await tunggu(p); await foto(p, "10-wilayah-pembuka");
const BAGIAN = [["Konsep", "11-wilayah-konsep-simulasi"], ["Rumus", "12-wilayah-rumus"], ["Contoh", "13-wilayah-contoh-soal-pembahasan"], ["Waspada!", "14-wilayah-waspada"]];
for (const [tab, nama] of BAGIAN) {
  const tombolTab = p.getByRole("button", { name: tab, exact: true }).first();
  const yTab = await tombolTab.evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
  await tombolTab.click(); await p.waitForTimeout(900);
  if (tab === "Contoh") {
    // buka seluruh langkah pembahasan Contoh 1
    await p.getByRole("button", { name: "Tampilkan semua" }).first().click(); await p.waitForTimeout(900);
  }
  await p.evaluate((y) => window.scrollTo({ top: y - 80, behavior: "instant" }), yTab); await p.waitForTimeout(700);
  await foto(p, nama);
}
await p.getByRole("button", { name: "Misi", exact: true }).first().click(); await p.waitForTimeout(1200);
const qm = await soalSekarang(p);
await jawab(p, qm); await p.getByRole("button", { name: "PERIKSA" }).click();
await p.getByText(/YEAH! Jawabanmu tepat!|Hampir!/).first().waitFor(); await p.waitForTimeout(900);
await gulirKe(p, p.locator(`[data-qid="${qm.id}"]`), 120);
await foto(p, "15-wilayah-misi-umpan-balik");
await p.goto(BASE + "/wilayah/2"); await tunggu(p, 1500);
{
  const t = p.getByRole("button", { name: "Rangkuman", exact: true }).first();
  const y = await t.evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
  await t.click(); await p.waitForTimeout(900);
  await p.evaluate((yy) => window.scrollTo({ top: yy - 80, behavior: "instant" }), y); await p.waitForTimeout(700);
}
await foto(p, "16-wilayah-rangkuman");

// ── 5. Laboratorium, latihan, mini-game, challenge ──
await p.goto(BASE + "/lab"); await tunggu(p, 1800);
await p.getByRole("button", { name: "Bangun!" }).click(); await p.waitForTimeout(1500);
await gulirKe(p, p.getByText("Pilih eksperimen"), 80);
await foto(p, "17-laboratorium");
await p.goto(BASE + "/latihan"); await tunggu(p, 1500);
await p.getByRole("button", { name: "5", exact: true }).click();
await p.getByRole("button", { name: "MULAI LATIHAN" }).click(); await p.waitForTimeout(1200);
for (let i = 0; i < 5; i++) {
  const q = await soalSekarang(p);
  if (["mcq", "tf", "short"].includes(q.kind)) {
    await jawab(p, q, true);
    await p.getByRole("button", { name: "PERIKSA" }).click(); await p.waitForTimeout(1200);
    await gulirKe(p, p.locator(`[data-qid="${q.id}"]`), 120);
    break;
  }
  await jawab(p, q); await p.getByRole("button", { name: "PERIKSA" }).click(); await p.waitForTimeout(500);
  await p.getByRole("button", { name: /LANJUT/ }).click(); await p.waitForTimeout(700);
}
await foto(p, "18-latihan-umpan-balik");
await p.goto(BASE + "/game"); await tunggu(p); await foto(p, "19-mini-game");
await p.goto(BASE + "/game/power-match"); await tunggu(p, 1800);
const mulaiGame = p.getByRole("button", { name: /MULAI|Mulai|MAIN/ }).first();
if (await mulaiGame.count()) { await mulaiGame.click(); await p.waitForTimeout(1500); }
await foto(p, "20-game-power-match");
await p.goto(BASE + "/challenge"); await tunggu(p); await foto(p, "21-jungle-challenge");

// ── 6. Evaluasi & hasil belajar ──
await p.goto(BASE + "/posttest/hasil"); await tunggu(p); await foto(p, "22-posttest-hasil");
const pembahasan = p.getByText(/Pembahasan/i);
if (await pembahasan.count()) {
  await p.locator("li button[aria-expanded]").first().click(); await p.waitForTimeout(800); // buka pembahasan soal 1
  await gulirKe(p, pembahasan, 90); await foto(p, "23-posttest-pembahasan");
}
await p.goto(BASE + "/perkembangan"); await tunggu(p); await foto(p, "24-hasil-belajar-rapor");
const grafik = p.locator(".recharts-wrapper");
if (await grafik.count()) { await gulirKe(p, grafik, 220); await foto(p, "25-hasil-belajar-grafik"); }
await p.goto(BASE + "/profil"); await tunggu(p); await foto(p, "26-profil-level");
const lencana = p.getByText(/Lencana/).first();
if (await lencana.count()) { await gulirKe(p, lencana, 90); await foto(p, "27-profil-lencana"); }
await p.goto(BASE + "/riwayat"); await tunggu(p); await foto(p, "28-riwayat-aktivitas");
await p.goto(BASE + "/karakter"); await tunggu(p); await foto(p, "29-maskot-naru-kaciro");

// ── 7. Musik latar & efek suara ──
await p.goto(BASE + "/camp"); await tunggu(p);
await p.getByRole("button", { name: "Pengaturan musik latar" }).click(); await p.waitForTimeout(800);
await foto(p, "30-musik-dan-suara");
await p.keyboard.press("Escape");

// ── 8. Asisten Belajar AI ──
await p.goto(BASE + "/wilayah/2"); await tunggu(p);
await p.locator("[data-asisten-fab]").click(); await p.waitForTimeout(2500);
await foto(p, "31-asisten-sambutan");
const kirim = async (q, teks) => {
  const sebelum = await q.locator('[data-asisten-panel] [data-sumber="ai"]').count();
  const input = q.getByLabel("Pesan untuk Kaciro dan Naru");
  await input.fill(teks); await input.press("Enter");
  await q.waitForFunction((n) => document.querySelectorAll('[data-asisten-panel] [data-sumber="ai"]').length > n && !document.querySelector("[data-berpikir]"), sebelum, { timeout: 60000 });
  await q.waitForTimeout(2200);
};
await kirim(p, "Aku bingung mengerjakan 2^3 × 2^4");
await foto(p, "32-asisten-bimbingan-gemini");
await p.context().close();
p = await buka({ vp: HP });
await p.goto(BASE + "/camp"); await tunggu(p); await foto(p, "08-camp-hp");
await p.goto(BASE + "/wilayah/5"); await tunggu(p);
await foto(p, "33-bubble-asisten-hp");
await p.locator("[data-asisten-fab]").click(); await p.waitForTimeout(2200);
await kirim(p, "kenapa 2^0 = 1?");
await foto(p, "34-asisten-hp");
await p.context().close();

// ── 9. Instalasi PWA ──
for (const [nama, ua, vp] of [["35-panduan-install-iphone", UA.iphone, HP], ["36-panduan-install-android", UA.android, HP], ["37-panduan-install-windows", undefined, DESKTOP]]) {
  p = await buka({ vp, ua, state: null });
  await p.goto(BASE + "/"); await tunggu(p, 2000);
  await p.locator("[data-pwa-install]").first().click(); await p.waitForTimeout(800);
  await foto(p, nama);
  await p.context().close();
}
p = await buka({ vp: HP, init: () => Object.defineProperty(navigator, "standalone", { get: () => true }) });
await p.goto(BASE + "/camp"); await p.waitForTimeout(500); await foto(p, "38-splash-aplikasi");
await p.context().close();
p = await buka();
await p.goto(BASE + "/camp"); await tunggu(p, 1500);
await p.context().setOffline(true); await p.waitForTimeout(1200);
await foto(p, "39-mode-offline");
await p.context().setOffline(false);
await p.context().close();

await b.close();
console.log(`\n${dibuat.length} screenshot dibuat · error JS: ${errors.length}`, errors.slice(0, 3));
