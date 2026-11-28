/**
 * Mengenali halaman/wilayah yang sedang dibuka siswa agar Naru bisa menyesuaikan bantuan.
 * Hanya data materi yang dipakai — TIDAK ada nama, kelas, atau identitas siswa.
 */
import { getRegion } from "@/data/regions";
import { topikWilayah } from "./topik";

const HALAMAN = [
  ["/camp", "Camp"],
  ["/peta", "Peta Petualangan"],
  ["/lab", "Laboratorium"],
  ["/latihan", "Latihan"],
  ["/game", "Arena Mini-Game"],
  ["/challenge", "Jungle Challenge"],
  ["/pretest/hasil", "Hasil Pretest"],
  ["/posttest/hasil", "Hasil Posttest"],
  ["/perkembangan", "Hasil Belajar"],
  ["/profil", "Profil"],
  ["/riwayat", "Riwayat Aktivitas"],
  ["/mulai", "Halaman Masuk Penjelajah"],
];

/**
 * @param {string} pathname
 * @returns {{ halaman: string, label: string, wilayah: null | { id: number, kode: string, nama: string, judul: string }, topikSaran: string | null }}
 */
export function konteksHalaman(pathname = "") {
  const m = pathname.match(/^\/wilayah\/(\d+)/);
  if (m) {
    const r = getRegion(Number(m[1]));
    if (r) {
      return {
        halaman: "wilayah",
        label: `Wilayah ${r.code} · ${r.name}`,
        wilayah: { id: r.id, kode: r.code, nama: r.name, judul: r.title },
        topikSaran: topikWilayah(r.id)?.id ?? null,
      };
    }
  }
  if (pathname === "/") return { halaman: "pembuka", label: "Halaman Pembuka", wilayah: null, topikSaran: null };
  const h = HALAMAN.find(([p]) => pathname === p || pathname.startsWith(p + "/"));
  return { halaman: h ? h[0].slice(1) : "lainnya", label: h ? h[1] : "Jejak Sang Eksponen", wilayah: null, topikSaran: null };
}

/** Naru disembunyikan saat siswa sedang MENGERJAKAN pretest/posttest (bukan halaman hasilnya). */
export function naruBolehTampil(pathname = "") {
  return !/^\/(pretest|posttest)\/?$/.test(pathname);
}
