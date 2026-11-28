/* Service Worker — Jejak Sang Eksponen (PWA)
 *
 * Strategi:
 * - Halaman (navigasi)       : jaringan dulu, jatuh ke salinan tersimpan saat offline.
 * - /_next/static/* & font   : simpan permanen (nama file berisi hash, tidak pernah berubah).
 * - Ikon, manifest, gambar   : salinan tersimpan dulu, diperbarui di latar belakang.
 * - Audio (musik & efek)     : jaringan dulu, salinan tersimpan saat offline.
 * - /api/* (nilai, tutor AI) : TIDAK disentuh — selalu lewat internet. Penilaian punya cadangan di browser,
 *                              sedangkan Asisten Belajar AI memang memerlukan internet.
 * Saat dipasang, semua halaman aplikasi + berkas yang dirujuknya diunduh agar bisa dibuka tanpa internet.
 */
const VERSI = "jse-v1";
const C_HALAMAN = `${VERSI}-halaman`;
const C_ASET = `${VERSI}-aset`;
const C_AUDIO = `${VERSI}-audio`;
const C_META = `${VERSI}-meta`;

const WILAYAH = [1, 2, 3, 4, 5, 6, 7].map((n) => `/wilayah/${n}`);
const GAME = ["power-match", "jungle-bridge", "exponent-puzzle", "mystery-chest", "wrong-or-right", "rescue-naru"].map((s) => `/game/${s}`);
const HALAMAN = [
  "/", "/mulai", "/karakter",
  "/pretest", "/pretest/hasil", "/camp", "/peta", ...WILAYAH,
  "/lab", "/latihan", "/game", ...GAME, "/challenge",
  "/posttest", "/posttest/hasil", "/perkembangan", "/profil", "/riwayat",
];
const ASET_TETAP = [
  "/manifest.webmanifest", "/icon.svg",
  "/icons/icon-192.png", "/icons/icon-512.png", "/icons/maskable-192.png", "/icons/maskable-512.png", "/icons/apple-touch-icon.png",
];
const AUDIO = [
  "https://mp3tourl.com/audio/1794652154846-925cd5a1-20e2-48c0-a981-291eb73a030c.mp3",
  "https://mp3tourl.com/audio/1794662801605-ce192545-cc76-4092-b143-3f5644b2d74b.mp3",
  "https://mp3tourl.com/audio/1794662829499-43897551-516a-4dd5-a840-b694017d08be.mp3",
  "https://mp3tourl.com/audio/1794662945511-d49936df-757f-42fb-9717-6e857d461a86.mp3",
  "https://pdftourl.net/audio/1794663109835-7b9e8038-4e5e-41b0-8474-089635da03b6.mp3",
  "https://pdftourl.net/audio/1794668451189-427d1fe6-39ad-46d0-a553-05749fc11f95.mp3",
];
const SEGARKAN_SETIAP_MS = 6 * 60 * 60 * 1000; // salinan offline diperbarui paling sering tiap 6 jam

const kunciHalaman = (url) => {
  const u = new URL(url, self.location.origin);
  return u.origin + (u.pathname.replace(/\/+$/, "") || "/");
};

/** Unduh satu halaman + semua berkas /_next/static yang dirujuknya. */
async function simpanHalaman(path, cHal, cAset) {
  const res = await fetch(path, { cache: "no-store", credentials: "same-origin" });
  if (!res.ok || !(res.headers.get("content-type") || "").includes("text/html")) return;
  const html = await res.clone().text();
  await cHal.put(kunciHalaman(path), res);
  const aset = new Set([...html.matchAll(/["'(](\/_next\/static\/[^"'()\s\\]+)/g)].map((m) => m[1]));
  await Promise.allSettled(
    [...aset].map(async (a) => {
      if (await cAset.match(a)) return;
      const r = await fetch(a);
      if (r.ok) await cAset.put(a, r);
    }),
  );
}

async function simpanSemua() {
  const [cHal, cAset, cAudio, cMeta] = await Promise.all([caches.open(C_HALAMAN), caches.open(C_ASET), caches.open(C_AUDIO), caches.open(C_META)]);
  await Promise.allSettled(ASET_TETAP.map(async (a) => { const r = await fetch(a, { cache: "no-store" }); if (r.ok) await cAset.put(a, r); }));
  // satu per satu agar tidak membebani jaringan HP
  for (const p of HALAMAN) {
    try { await simpanHalaman(p, cHal, cAset); } catch { /* lanjut ke halaman berikutnya */ }
  }
  await Promise.allSettled(
    AUDIO.map(async (u) => {
      if (await cAudio.match(u)) return;
      const r = await fetch(u, { mode: "no-cors" });
      if (r.ok || r.type === "opaque") await cAudio.put(u, r);
    }),
  );
  await cMeta.put("/__terakhir-disimpan", new Response(String(Date.now())));
}

self.addEventListener("install", (e) => {
  e.waitUntil(simpanSemua().catch(() => {}).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    (async () => {
      const nama = await caches.keys();
      await Promise.all(nama.filter((n) => !n.startsWith(VERSI)).map((n) => caches.delete(n)));
      await self.clients.claim();
    })(),
  );
});

// halaman meminta salinan offline diperbarui (dipanggil saat aplikasi dibuka & online)
self.addEventListener("message", (e) => {
  if (e.data !== "segarkan") return;
  e.waitUntil(
    (async () => {
      const r = await (await caches.open(C_META)).match("/__terakhir-disimpan");
      const terakhir = r ? Number(await r.text()) : 0;
      if (Date.now() - terakhir > SEGARKAN_SETIAP_MS) await simpanSemua().catch(() => {});
    })(),
  );
});

async function halamanDulu(req) {
  const cHal = await caches.open(C_HALAMAN);
  try {
    const res = await fetch(req);
    if (res.ok && (res.headers.get("content-type") || "").includes("text/html")) await cHal.put(kunciHalaman(req.url), res.clone());
    return res;
  } catch {
    const simpan = (await cHal.match(kunciHalaman(req.url))) || (await cHal.match(kunciHalaman("/")));
    return simpan || new Response("<h1>Sedang offline</h1><p>Halaman ini belum tersimpan. Sambungkan ke internet lalu coba lagi.</p>", { status: 503, headers: { "content-type": "text/html; charset=utf-8" } });
  }
}

async function simpanPermanen(req) {
  const cAset = await caches.open(C_ASET);
  const ada = await cAset.match(req, { ignoreSearch: true });
  if (ada) return ada;
  const res = await fetch(req);
  if (res.ok) await cAset.put(req, res.clone());
  return res;
}

async function tersimpanLaluPerbarui(req) {
  const cAset = await caches.open(C_ASET);
  const ada = await cAset.match(req, { ignoreSearch: true });
  const baru = fetch(req).then(async (res) => { if (res.ok) await cAset.put(req, res.clone()); return res; }).catch(() => null);
  return ada || (await baru) || new Response("", { status: 504 });
}

async function audioDulu(req) {
  const cAudio = await caches.open(C_AUDIO);
  try {
    return await fetch(req);
  } catch {
    const ada = await cAudio.match(req.url, { ignoreVary: true });
    if (ada) return ada;
    throw new Error("audio offline belum tersimpan");
  }
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  if (AUDIO.includes(url.origin + url.pathname)) {
    e.respondWith(audioDulu(req));
    return;
  }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return; // selalu lewat internet

  if (req.mode === "navigate") {
    e.respondWith(halamanDulu(req));
    return;
  }
  // permintaan data navigasi Next.js (RSC): biarkan lewat internet; jika gagal, Next.js memuat halaman penuh dari salinan
  if (req.headers.get("RSC") || url.searchParams.has("_rsc")) return;

  if (url.pathname.startsWith("/_next/static/")) {
    e.respondWith(simpanPermanen(req));
    return;
  }
  if (/\.(png|svg|ico|webmanifest|json|woff2?)$/.test(url.pathname) || url.pathname === "/manifest.webmanifest") {
    e.respondWith(tersimpanLaluPerbarui(req));
  }
});
