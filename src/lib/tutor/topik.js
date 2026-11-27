/**
 * Topik materi bilangan berpangkat kelas VIII yang dilayani Asisten Belajar Naru.
 * `wilayah` = nomor wilayah aplikasi yang membahas topik itu (null = belum ada wilayahnya).
 */
export const TOPIK = [
  { id: "pengertian", label: "Pengertian bilangan berpangkat", singkat: "Pengertian", wilayah: 1 },
  { id: "perkalian", label: "Perkalian basis sama", singkat: "Perkalian", wilayah: 2 },
  { id: "pembagian", label: "Pembagian basis sama", singkat: "Pembagian", wilayah: 3 },
  { id: "pangkat-pangkat", label: "Pangkat dari pangkat", singkat: "Pangkat dari pangkat", wilayah: 4 },
  { id: "pangkat-perkalian", label: "Pangkat dari perkalian", singkat: "(a × b)ⁿ", wilayah: null },
  { id: "pangkat-pembagian", label: "Pangkat dari pembagian", singkat: "(a : b)ⁿ", wilayah: null },
  { id: "nol", label: "Pangkat nol", singkat: "Pangkat nol", wilayah: 5 },
  { id: "negatif", label: "Pangkat negatif", singkat: "Pangkat negatif", wilayah: 6 },
  { id: "kontekstual", label: "Soal cerita (masalah sehari-hari)", singkat: "Soal cerita", wilayah: 7 },
];

export const getTopik = (id) => TOPIK.find((t) => t.id === id) ?? null;

/** Topik utama sebuah wilayah (wilayah 7 = gabungan → soal cerita). */
export const topikWilayah = (wilayahId) => TOPIK.find((t) => t.wilayah === wilayahId) ?? null;
