/**
 * Klien Asisten Belajar Kaciro & Naru (frontend → backend Python api/tutor.py → Gemini API).
 * API key Gemini TIDAK pernah ada di frontend; hanya dibaca server dari environment GEMINI_API_KEY.
 *
 * KONTRAK
 *   GET  /api/tutor → { siap: boolean, model: string, rmt: string }
 *   POST /api/tutor
 *   body: {
 *     aksi: "chat" | "petunjuk" | "topik",
 *     pesan: string,                      // ≤ BATAS_PESAN karakter (kosong untuk "petunjuk"/"topik")
 *     cepat: string | null,               // id pertanyaan cepat (PERTANYAAN_CEPAT), bila dipakai
 *     topik: string | null,               // id dari topik.js
 *     tingkat: number,                    // tingkat petunjuk terakhir (0–5)
 *     riwayat: [{ peran: "siswa" | "kaciro" | "naru", teks }],  // maks. BATAS_RIWAYAT pesan terakhir
 *     konteks: { halaman, label, wilayah, topikSaran },          // dari konteks.js, tanpa identitas siswa
 *     jejak: { salah_beruntun, benar_beruntun, petunjuk, miskonsepsi }  // catatan sesi dari balasan sebelumnya
 *   }
 *   200 → { balasan: [{ pembicara: "kaciro" | "naru", teks }], topik, tingkat, jejak, mode }
 *   4xx/5xx → { error: string, kode: string, bisa_diulang: boolean }
 */

export const BATAS_PESAN = 500;
export const BATAS_RIWAYAT = 8;
const BATAS_WAKTU_MS = 60000;

/** Pertanyaan cepat yang bisa diklik siswa. */
export const PERTANYAAN_CEPAT = [
  { id: "belum-paham", teks: "Aku belum memahami bilangan berpangkat." },
  { id: "sifat", teks: "Jelaskan sifat-sifat bilangan berpangkat." },
  { id: "bingung-soal", teks: "Aku bingung mengerjakan soal." },
  { id: "materi-ini", teks: "Tolong jelaskan materi yang sedang kupelajari." },
  { id: "latihan", teks: "Aku ingin latihan soal." },
];

/** Kesalahan yang aman ditampilkan ke siswa. */
export class GalatAsisten extends Error {
  constructor(pesan, kode = "galat", bisaDiulang = true) {
    super(pesan);
    this.kode = kode;
    this.bisaDiulang = bisaDiulang;
  }
}

/** Validasi pesan siswa. Mengembalikan pesan kesalahan, atau null bila valid. */
export function validasiPesan(teks) {
  const t = (teks ?? "").trim();
  if (!t) return "Tulis pertanyaanmu dulu, ya.";
  if (t.length > BATAS_PESAN) return `Pesanmu terlalu panjang (maks. ${BATAS_PESAN} karakter). Coba dipersingkat.`;
  return null;
}

/** Menyeragamkan balasan menjadi daftar { pembicara, teks } yang aman ditampilkan. */
export function normalisasiBalasan(b) {
  const arr = Array.isArray(b) ? b : typeof b === "string" ? [{ pembicara: "kaciro", teks: b }] : [];
  return arr
    .filter((x) => x && typeof x.teks === "string" && x.teks.trim())
    .map((x) => ({ pembicara: x.pembicara === "naru" ? "naru" : "kaciro", teks: x.teks.trim().slice(0, 2000) }));
}

/** Status asisten: { siap, model } atau null bila server asisten tidak terjangkau. */
export async function statusAsisten() {
  try {
    const res = await fetch("/api/tutor", { cache: "no-store" });
    if (!res.ok) return null;
    const d = await res.json();
    return typeof d?.siap === "boolean" ? d : null;
  } catch {
    return null;
  }
}

/**
 * Mengirim permintaan ke asisten (Gemini lewat server).
 * @returns {Promise<{ balasan: {pembicara: string, teks: string}[], topik, tingkat, jejak, mode }>}
 * @throws {GalatAsisten} dengan pesan ramah
 */
export async function tanyaAsisten({ aksi = "chat", pesan = "", cepat = null, topik = null, tingkat = 0, riwayat = [], konteks = null, jejak = null }) {
  const body = {
    aksi,
    pesan: pesan.trim().slice(0, BATAS_PESAN),
    cepat,
    topik,
    tingkat,
    riwayat: riwayat.slice(-BATAS_RIWAYAT).map((m) => ({ peran: m.peran, teks: m.teks.slice(0, 600) })),
    konteks,
    jejak,
  };
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), BATAS_WAKTU_MS);
  let res;
  try {
    res = await fetch("/api/tutor", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: ctrl.signal,
      cache: "no-store",
    });
  } catch (e) {
    if (e.name === "AbortError") throw new GalatAsisten("Kaciro dan Naru terlalu lama berpikir. Coba kirim lagi, ya.", "waktu-habis");
    throw new GalatAsisten("Tidak dapat terhubung. Periksa koneksi internetmu, lalu coba lagi.", "koneksi-gagal");
  } finally {
    clearTimeout(t);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) {
    if (data?.error) throw new GalatAsisten(data.error, data.kode, data.bisa_diulang !== false);
    throw new GalatAsisten("Server asisten sedang bermasalah. Coba lagi sebentar lagi, ya.", `http-${res.status}`);
  }
  const balasan = normalisasiBalasan(data.balasan);
  if (!balasan.length) throw new GalatAsisten("Kaciro dan Naru belum bisa menjawab. Coba tanyakan dengan kalimat lain, ya.", "jawaban-kosong");
  return { balasan, topik: data.topik ?? topik, tingkat: data.tingkat ?? tingkat, jejak: data.jejak ?? jejak, mode: data.mode ?? null };
}
