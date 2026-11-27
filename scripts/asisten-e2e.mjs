/**
 * Uji browser Asisten Belajar Kaciro & Naru (tombol melayang + panel chat + Gemini lewat server) di HP & laptop.
 *
 * Mode tiruan (tanpa biaya): backend Python diarahkan ke scripts/gemini-tiruan.py
 *   python scripts/gemini-tiruan.py 5399
 *   (backend) GEMINI_API_BASE=http://127.0.0.1:5399/v1beta GEMINI_API_KEY=kunci-tiruan-e2e-123 python backend/dev_server.py
 *   node scripts/asisten-e2e.mjs http://localhost:3123
 * KUNCI_UJI (env) = nilai API key yang dipakai backend, untuk memastikan kunci TIDAK pernah sampai ke browser.
 */
import { chromium } from "playwright";

const BASE = process.argv[2] ?? "http://localhost:3123";
const KUNCI_UJI = process.env.KUNCI_UJI ?? "kunci-tiruan-e2e-123";
const browser = await chromium.launch(process.env.E2E_CHANNEL ? { channel: process.env.E2E_CHANNEL } : {});
let lulus = 0;
let gagal = 0;
function check(nama, ok, info = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${nama}${info ? "  — " + info : ""}`);
  ok ? lulus++ : gagal++;
}

function state(pretestSelesai = true) {
  const now = new Date().toISOString();
  const read = ["pembuka", "konsep", "rumus", "contoh", "waspada", "misi", "rangkuman"];
  return {
    version: 2,
    activeJourneyId: "j1",
    journeys: [
      {
        id: "j1",
        startedAt: now,
        explorer: { name: "Uji Asisten", kelas: "VIII A", avatar: "daun", createdAt: now },
        regions: { 1: { read, missionBest: 100, completedAt: now } },
        rewards: [], practice: [], games: [], gamesWon: [], labTried: [], challenge: [], missions: [], activity: [],
        seenBadges: ["langkah-pertama"], seenLevel: 1,
      },
    ],
    pretests: pretestSelesai ? [{ id: "p", journeyId: "j1", explorerName: "Uji Asisten", startedAt: now, finishedAt: now, answers: {}, perQuestion: [], correct: 5, wrong: 5, score: 50, byIndicator: {} }] : [],
    posttests: [],
    settings: { sound: false, motion: "off", music: false, musicVolume: 0.18 },
    importedTo: [],
  };
}

const kotak = (loc) => loc.boundingBox();
const iris = (a, b) => a && b && a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
const jumlahBalasan = (page) => page.locator('[data-asisten-panel] [data-sumber="ai"]').count();
async function tungguBalasanBertambah(page, sebelum, minimal = 1) {
  await page.waitForFunction(
    ([n, m]) => document.querySelectorAll('[data-asisten-panel] [data-sumber="ai"]').length >= n + m && !document.querySelector("[data-berpikir]"),
    [sebelum, minimal],
    { timeout: 30000 },
  );
}

for (const [w, h, tag] of [[390, 844, "HP"], [1280, 800, "laptop"]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  // kumpulkan semua teks yang diterima browser untuk memastikan API key tidak pernah bocor
  const diterima = [];
  page.on("response", async (r) => {
    try {
      if (/javascript|json|html|css/.test(r.headers()["content-type"] ?? "")) diterima.push(await r.text());
    } catch {
      /* respons tanpa badan */
    }
  });
  await page.goto(BASE + "/");

  // sebelum pretest selesai: asisten tidak muncul
  await page.evaluate((s) => localStorage.setItem("jejak-sang-eksponen", JSON.stringify(s)), state(false));
  await page.goto(BASE + "/pretest");
  await page.waitForTimeout(800);
  check(`[${tag}] asisten tidak tampil sebelum/selama pretest`, (await page.locator("[data-asisten-fab]").count()) === 0);

  await page.evaluate((s) => { localStorage.setItem("jejak-sang-eksponen", JSON.stringify(s)); sessionStorage.clear(); }, state(true));
  await page.goto(BASE + "/wilayah/2");
  await page.getByText("WILAYAH 02 dari 07 ·").waitFor();
  const fab = page.locator("[data-asisten-fab]");
  check(`[${tag}] tombol melayang muncul`, await fab.isVisible());
  const fb = await kotak(fab);
  check(`[${tag}] tombol di pojok kanan bawah`, fb && fb.x + fb.width > w - 40 && fb.y + fb.height > h - 160, JSON.stringify(fb));
  check(`[${tag}] tombol bergambar Kaciro DAN Naru`, (await fab.locator("svg").count()) === 2);
  if (tag === "HP") {
    const nb = await kotak(page.locator('nav[aria-label="Navigasi utama"]'));
    check("[HP] tombol tidak bertabrakan dengan navigasi bawah", fb.y + fb.height <= nb.y - 4, `tombol bawah=${Math.round(fb.y + fb.height)} nav atas=${Math.round(nb.y)}`);
  }

  // buka panel
  await fab.click();
  const panel = page.locator("[data-asisten-panel]");
  await panel.waitFor();
  await page.waitForTimeout(2200); // sapaan bergantian selesai muncul
  check(`[${tag}] panel chat terbuka`, await panel.isVisible());
  check(`[${tag}] header 'Asisten Belajar' + Kaciro & Naru + status`, (await panel.getByRole("heading", { name: "Asisten Belajar" }).isVisible()) && /Kaciro & Naru/.test(await panel.locator("header").innerText()));
  check(`[${tag}] status: terhubung ke Gemini`, /Terhubung ke Gemini/.test(await panel.locator("[data-asisten-status]").innerText()), await panel.locator("[data-asisten-status]").innerText());
  check(`[${tag}] tidak ada peringatan konfigurasi saat API key terpasang`, (await panel.locator("[data-asisten-konfigurasi]").count()) === 0);

  // kedua maskot besar & berdampingan
  const kaciro = panel.locator('[data-panggung] svg[aria-label="Kaciro menyapamu"]');
  const naru = panel.locator('[data-panggung] svg[aria-label="Naru menyapamu"]');
  const kb = await kotak(kaciro);
  const nb2 = await kotak(naru);
  check(`[${tag}] Kaciro & Naru tampil bersamaan`, (await kaciro.isVisible()) && (await naru.isVisible()));
  check(`[${tag}] kedua maskot berukuran besar (≥130 px)`, kb.width >= 130 && nb2.width >= 130, `Kaciro ${Math.round(kb.width)}×${Math.round(kb.height)}, Naru ${Math.round(nb2.width)}×${Math.round(nb2.height)}`);
  check(`[${tag}] berdampingan (sejajar, Kaciro di kiri Naru)`, kb.x + kb.width <= nb2.x + 8 && Math.abs(kb.y + kb.height - (nb2.y + nb2.height)) < 30);
  const formB = await kotak(panel.locator("form"));
  check(`[${tag}] maskot tidak menutupi kolom chat`, !iris(kb, formB) && !iris(nb2, formB));

  // sapaan pembuka 3 gelembung bergantian
  const sapaan = panel.locator("[data-sapaan] > div");
  const urutan = await sapaan.evaluateAll((els) => els.map((e) => e.dataset.peran));
  const teksSapaan = await panel.locator("[data-sapaan]").innerText();
  check(`[${tag}] sapaan: Kaciro → Naru → Kaciro`, JSON.stringify(urutan) === '["kaciro","naru","kaciro"]', JSON.stringify(urutan));
  check(
    `[${tag}] teks sapaan sesuai`,
    teksSapaan.includes("Hai, Petualang! Selamat datang di Asisten Belajar Jejak Sang Eksponen!") &&
      teksSapaan.includes("Hore! Ada yang ingin kamu tanyakan hari ini? Kami siap menemanimu belajar!") &&
      teksSapaan.includes("Kalau ada soal yang membingungkan, jangan khawatir. Kita pelajari bersama langkah demi langkah!"),
  );
  check(`[${tag}] judul 'Mau bertanya tentang apa hari ini?'`, await panel.getByRole("heading", { name: "Mau bertanya tentang apa hari ini?" }).isVisible());
  const cepat = panel.locator("[data-cepat]");
  check(`[${tag}] 5 pertanyaan cepat`, (await cepat.count()) === 5);
  check(`[${tag}] Naru/Kaciro tahu wilayah yang dibuka`, /Wilayah 02 · MULTIPLICATION VALLEY/.test(await panel.locator("[data-asisten-konteks]").innerText()));
  check(`[${tag}] kolom pesan 'Ketik pertanyaanmu di sini...'`, (await panel.getByPlaceholder("Ketik pertanyaanmu di sini...").count()) === 1);

  const pb = await kotak(panel);
  if (tag === "HP") check("[HP] panel layar penuh", pb.width >= w - 1 && pb.height >= h - 1, JSON.stringify(pb));
  else check("[laptop] panel mengambang di kanan, di bawah header, di atas tombol", pb.x > w / 2 && pb.y >= 64 && pb.y + pb.height <= fb.y, JSON.stringify(pb));

  // klik pertanyaan cepat → masuk percakapan, indikator berpikir, balasan Naru + Kaciro
  let n0 = await jumlahBalasan(page);
  await cepat.filter({ hasText: "Tolong jelaskan materi yang sedang kupelajari." }).click();
  const berpikir = await page.locator("[data-berpikir]").isVisible();
  await tungguBalasanBertambah(page, n0, 2);
  const siswa = panel.locator('[data-peran="siswa"]');
  check(`[${tag}] pertanyaan cepat masuk ke percakapan`, (await siswa.count()) === 1 && /Tolong jelaskan materi yang sedang kupelajari\./.test(await siswa.first().innerText()));
  check(`[${tag}] indikator 'sedang berpikir' muncul`, berpikir);
  const peranBalasan = await panel.locator('[data-sumber="ai"]').evaluateAll((els) => els.map((e) => e.dataset.peran));
  check(`[${tag}] balasan dari Naru lalu Kaciro (dua gelembung berbeda)`, JSON.stringify(peranBalasan) === '["naru","kaciro"]', JSON.stringify(peranBalasan));

  const warna = await panel.evaluate((p) => {
    const bg = (sel) => getComputedStyle(p.querySelector(sel).querySelector("[data-gelembung]")).backgroundColor;
    return [bg('[data-peran="siswa"]'), bg('[data-sumber="ai"][data-peran="kaciro"]'), bg('[data-sumber="ai"][data-peran="naru"]')];
  });
  check(`[${tag}] warna gelembung siswa, Kaciro, Naru berbeda`, new Set(warna).size === 3, warna.join(" | "));
  check(`[${tag}] notasi pangkat tampil superskrip`, (await panel.locator('[data-sumber="ai"] sup').count()) >= 2);

  // validasi input + kirim manual
  const input = panel.getByLabel("Pesan untuk Kaciro dan Naru");
  await panel.getByRole("button", { name: "Kirim pesan" }).click();
  check(`[${tag}] pesan kosong ditolak dengan ramah`, /Tulis pertanyaanmu/.test(await panel.locator("#asisten-galat").innerText()));
  await input.fill("a".repeat(520));
  await input.press("Enter");
  check(`[${tag}] pesan terlalu panjang ditolak`, /terlalu panjang/.test(await panel.locator("#asisten-galat").innerText()) && (await siswa.count()) === 1);
  n0 = await jumlahBalasan(page);
  await input.fill("Aku bingung 3^2 × 3^3");
  await panel.getByRole("button", { name: "Kirim pesan" }).click();
  await tungguBalasanBertambah(page, n0);
  check(`[${tag}] tombol kirim → pesan terkirim & dibalas`, (await siswa.count()) === 2 && (await input.inputValue()) === "");

  // petunjuk bertahap dari Kaciro
  n0 = await jumlahBalasan(page);
  await panel.getByRole("button", { name: "Petunjuk" }).click();
  await tungguBalasanBertambah(page, n0);
  check(`[${tag}] Petunjuk → Kaciro memberi petunjuk`, /Petunjuk/.test(await panel.locator('[data-sumber="ai"][data-peran="kaciro"]').last().innerText()));

  // percakapan berlanjut: jawaban salah → pemeriksaan eksak di server
  n0 = await jumlahBalasan(page);
  const respSalah = page.waitForResponse((r) => r.url().endsWith("/api/tutor") && r.request().method() === "POST");
  await input.fill("2^3 × 2^2 = 2^6");
  await input.press("Enter");
  const dataSalah = await (await respSalah).json();
  await tungguBalasanBertambah(page, n0);
  check(`[${tag}] jawaban salah diperiksa eksak & miskonsepsi terdeteksi`, dataSalah.mode === "jawaban-salah" && dataSalah.analisis?.[0]?.miskonsepsi?.includes("kali-pangkat-dikali"), JSON.stringify(dataSalah.analisis));

  // gagal sementara → tombol "Coba lagi" → berhasil tanpa menggandakan pesan siswa
  n0 = await jumlahBalasan(page);
  const siswaSebelum = await siswa.count();
  await input.fill(`Tolong bantu soal ini #gagalsekali ${tag} ${Date.now()}`);
  await input.press("Enter");
  const galat = panel.locator('[data-sumber="error"]');
  await galat.waitFor({ timeout: 30000 });
  check(`[${tag}] gagal kirim → pesan ramah + tombol 'Coba lagi'`, /sibuk/i.test(await galat.innerText()) && (await galat.locator("[data-coba-lagi]").count()) === 1, await galat.innerText());
  await galat.locator("[data-coba-lagi]").click();
  await tungguBalasanBertambah(page, n0);
  check(`[${tag}] 'Coba lagi' berhasil, pesan siswa tidak dobel`, (await galat.count()) === 0 && (await siswa.count()) === siswaSebelum + 1);

  // riwayat bertahan saat pindah halaman + konteks berubah
  await panel.getByRole("button", { name: "Tutup Asisten Belajar" }).first().click();
  await page.goto(BASE + "/peta");
  await page.locator("[data-asisten-fab]").click();
  await panel.waitFor();
  check(`[${tag}] riwayat percakapan tetap ada setelah pindah halaman`, (await siswa.count()) === 5);
  check(`[${tag}] konteks ikut berubah (Peta)`, /Peta Petualangan/.test(await panel.locator("[data-asisten-konteks]").innerText()));
  if (tag === "HP") {
    const lebar = await page.evaluate(() => document.documentElement.scrollWidth);
    check("[HP] tidak ada scroll horizontal saat panel terbuka", lebar <= w, `scrollWidth=${lebar}`);
  }

  // percakapan baru & Esc
  await panel.getByRole("button", { name: "Mulai percakapan baru" }).click();
  check(`[${tag}] 'Percakapan baru' mengosongkan riwayat, sapaan tetap ada`, (await siswa.count()) === 0 && (await panel.locator("[data-sapaan] > div").count()) === 3);
  await page.keyboard.press("Escape");
  await panel.waitFor({ state: "detached" });
  check(`[${tag}] Esc menutup panel`, (await panel.count()) === 0);

  // di akhir halaman, tombol tidak menutupi teks footer
  await page.goto(BASE + "/camp");
  await page.waitForTimeout(700);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(300);
  const fb2 = await kotak(page.locator("[data-asisten-fab]"));
  const teksFooter = await page.evaluate(() => {
    const f = document.querySelector('footer[aria-label="Identitas pengembang"]');
    const r = [];
    const tw = document.createTreeWalker(f, NodeFilter.SHOW_TEXT);
    for (let n = tw.nextNode(); n; n = tw.nextNode()) {
      if (!n.textContent.trim()) continue;
      const g = document.createRange();
      g.selectNodeContents(n);
      for (const b of g.getClientRects()) r.push({ x: b.x, y: b.y, width: b.width, height: b.height });
    }
    return r;
  });
  const tabrak = teksFooter.filter((b) => iris(b, fb2));
  check(`[${tag}] di akhir halaman tombol tidak menutupi teks footer`, tabrak.length === 0, JSON.stringify(tabrak.slice(0, 2)));

  // galat lain dari server (disimulasikan di jaringan browser): kuota & API key belum dipasang
  await page.goto(BASE + "/camp");
  await page.route("**/api/tutor", (r) =>
    r.request().method() === "GET"
      ? r.fulfill({ json: { siap: true, model: "x", rmt: "x" } })
      : r.fulfill({ status: 429, json: { error: "Batas penggunaan Gemini sedang tercapai. Tunggu sebentar, lalu coba lagi.", kode: "kuota-habis", bisa_diulang: true } }),
  );
  await page.locator("[data-asisten-fab]").click();
  await panel.getByLabel("Pesan untuk Kaciro dan Naru").fill("halo");
  await panel.getByLabel("Pesan untuk Kaciro dan Naru").press("Enter");
  await panel.locator('[data-sumber="error"]').waitFor();
  check(`[${tag}] kuota habis → informasi yang sesuai`, /Batas penggunaan Gemini/.test(await panel.locator('[data-sumber="error"]').last().innerText()));
  await page.unroute("**/api/tutor");
  await page.route("**/api/tutor", (r) =>
    r.request().method() === "GET"
      ? r.fulfill({ json: { siap: false, model: "x", rmt: "x" } })
      : r.fulfill({ status: 503, json: { error: "Asisten belum terhubung: API key Gemini belum dipasang.", kode: "belum-dikonfigurasi", bisa_diulang: false } }),
  );
  await page.keyboard.press("Escape");
  await page.locator("[data-asisten-fab]").click();
  await panel.locator("[data-asisten-konfigurasi]").waitFor();
  check(`[${tag}] API key belum ada → pesan konfigurasi jelas`, /belum terhubung ke Gemini/.test(await panel.locator("[data-asisten-konfigurasi]").innerText()) && /belum dikonfigurasi/.test(await panel.locator("[data-asisten-status]").innerText()));
  await page.unroute("**/api/tutor");

  check(`[${tag}] API key tidak pernah sampai ke browser`, diterima.length > 5 && !diterima.some((t) => t.includes(KUNCI_UJI)), `${diterima.length} respons diperiksa`);
  check(`[${tag}] tidak ada error JavaScript`, errors.length === 0, errors.slice(0, 2).join(" | "));
  await page.close();
}

await browser.close();
console.log(`\n${lulus}/${lulus + gagal} pemeriksaan Asisten Belajar lulus`);
process.exit(gagal ? 1 : 0);
