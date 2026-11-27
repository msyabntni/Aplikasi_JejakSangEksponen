import { describe, expect, it, vi } from "vitest";
import { afterEach } from "vitest";
import { BATAS_PESAN, GalatAsisten, normalisasiBalasan, PERTANYAAN_CEPAT, statusAsisten, tanyaAsisten, validasiPesan } from "./client";
import { konteksHalaman, naruBolehTampil } from "./konteks";
import { TOPIK, topikWilayah } from "./topik";

describe("konteks halaman Naru", () => {
  it("mengenali wilayah dan topik yang disarankan", () => {
    const k = konteksHalaman("/wilayah/2");
    expect(k.halaman).toBe("wilayah");
    expect(k.label).toBe("Wilayah 02 · MULTIPLICATION VALLEY");
    expect(k.wilayah).toMatchObject({ id: 2, kode: "02", judul: "Perkalian Bilangan Berpangkat dengan Basis Sama" });
    expect(k.topikSaran).toBe("perkalian");
  });
  it("setiap wilayah 1–7 punya topik saran", () => {
    for (let i = 1; i <= 7; i++) expect(konteksHalaman(`/wilayah/${i}`).topikSaran).toBeTruthy();
  });
  it("mengenali halaman lain dan tidak membawa identitas siswa", () => {
    expect(konteksHalaman("/peta").label).toBe("Peta Petualangan");
    expect(konteksHalaman("/game/power-match").label).toBe("Arena Mini-Game");
    expect(konteksHalaman("/pretest/hasil").label).toBe("Hasil Pretest");
    expect(Object.keys(konteksHalaman("/camp")).sort()).toEqual(["halaman", "label", "topikSaran", "wilayah"]);
  });
  it("wilayah tak dikenal tidak membuat galat", () => {
    expect(konteksHalaman("/wilayah/99").wilayah).toBeNull();
  });
  it("Naru disembunyikan hanya saat MENGERJAKAN pretest/posttest", () => {
    expect(naruBolehTampil("/pretest")).toBe(false);
    expect(naruBolehTampil("/posttest")).toBe(false);
    expect(naruBolehTampil("/pretest/hasil")).toBe(true);
    expect(naruBolehTampil("/wilayah/3")).toBe(true);
  });
});

describe("validasi pesan siswa", () => {
  it("menolak pesan kosong / spasi saja", () => {
    expect(validasiPesan("")).toMatch(/Tulis/);
    expect(validasiPesan("   \n ")).toMatch(/Tulis/);
  });
  it("menolak pesan terlalu panjang", () => {
    expect(validasiPesan("a".repeat(BATAS_PESAN + 1))).toMatch(/terlalu panjang/);
    expect(validasiPesan("a".repeat(BATAS_PESAN))).toBeNull();
  });
});

describe("balasan dua pembicara (Kaciro & Naru)", () => {
  it("menyeragamkan balasan: string → Kaciro, pembicara tak dikenal → Kaciro, kosong dibuang", () => {
    expect(normalisasiBalasan("halo")).toEqual([{ pembicara: "kaciro", teks: "halo" }]);
    expect(normalisasiBalasan([{ pembicara: "naru", teks: " semangat " }, { pembicara: "x", teks: "a" }, { teks: "" }, null])).toEqual([
      { pembicara: "naru", teks: "semangat" },
      { pembicara: "kaciro", teks: "a" },
    ]);
    expect(normalisasiBalasan(undefined)).toEqual([]);
  });
});

describe("klien Gemini (lewat server /api/tutor)", () => {
  const balas = (status, body) => vi.fn(async () => ({ ok: status < 400, status, json: async () => body }));
  afterEach(() => vi.unstubAllGlobals());

  it("lima pertanyaan cepat sesuai permintaan", () => {
    expect(PERTANYAAN_CEPAT.map((q) => q.teks)).toEqual([
      "Aku belum memahami bilangan berpangkat.",
      "Jelaskan sifat-sifat bilangan berpangkat.",
      "Aku bingung mengerjakan soal.",
      "Tolong jelaskan materi yang sedang kupelajari.",
      "Aku ingin latihan soal.",
    ]);
  });

  it("mengirim kontrak yang benar (tanpa identitas siswa) dan menerima balasan dua pembicara", async () => {
    const f = balas(200, { balasan: [{ pembicara: "naru", teks: "Semangat!" }, { pembicara: "kaciro", teks: "Basisnya sama?" }], topik: "perkalian", tingkat: 1, jejak: { petunjuk: 1 } });
    vi.stubGlobal("fetch", f);
    const r = await tanyaAsisten({ aksi: "chat", pesan: " 2^3 × 2^2? ", riwayat: Array.from({ length: 12 }, (_, i) => ({ peran: "siswa", teks: String(i) })), konteks: konteksHalaman("/wilayah/2") });
    const [url, opt] = f.mock.calls[0];
    const body = JSON.parse(opt.body);
    expect(url).toBe("/api/tutor");
    expect(body).toMatchObject({ aksi: "chat", pesan: "2^3 × 2^2?", konteks: { label: "Wilayah 02 · MULTIPLICATION VALLEY" } });
    expect(body.riwayat).toHaveLength(8);
    expect(JSON.stringify(body)).not.toMatch(/name|kelas|explorer/i);
    expect(r).toMatchObject({ topik: "perkalian", tingkat: 1, jejak: { petunjuk: 1 } });
    expect(r.balasan.map((b) => b.pembicara)).toEqual(["naru", "kaciro"]);
  });

  it("galat server diteruskan sebagai pesan ramah + penanda bisa diulang", async () => {
    vi.stubGlobal("fetch", balas(429, { error: "Batas penggunaan Gemini sedang tercapai.", kode: "kuota-habis", bisa_diulang: true }));
    await expect(tanyaAsisten({ pesan: "hai" })).rejects.toMatchObject({ message: "Batas penggunaan Gemini sedang tercapai.", kode: "kuota-habis", bisaDiulang: true });
    vi.stubGlobal("fetch", balas(503, { error: "API key Gemini belum dipasang.", kode: "belum-dikonfigurasi", bisa_diulang: false }));
    await expect(tanyaAsisten({ pesan: "hai" })).rejects.toMatchObject({ kode: "belum-dikonfigurasi", bisaDiulang: false });
  });

  it("koneksi putus → pesan mudah dipahami", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("Failed to fetch"); }));
    const e = await tanyaAsisten({ pesan: "hai" }).catch((x) => x);
    expect(e).toBeInstanceOf(GalatAsisten);
    expect(e.message).toMatch(/koneksi internet/);
  });

  it("status: siap / belum dikonfigurasi / tidak terjangkau", async () => {
    vi.stubGlobal("fetch", balas(200, { siap: true, model: "gemini-3.5-flash-lite" }));
    expect((await statusAsisten()).siap).toBe(true);
    vi.stubGlobal("fetch", balas(200, { siap: false }));
    expect((await statusAsisten()).siap).toBe(false);
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("x"); }));
    expect(await statusAsisten()).toBeNull();
  });
});
