"""
Mesin keputusan pedagogis (algoritma eksplisit, dapat diuji) — dijalankan SEBELUM memanggil Gemini.

Masukan : aksi siswa, pesan, tingkat petunjuk terakhir, jejak sesi, hasil analisis eksak.
Keluaran: LangkahPedagogis = mode giliran ini, tingkat petunjuk baru (0–5), jejak sesi baru,
          dan instruksi konkret yang wajib diikuti Gemini.

Tingkat scaffolding (bantuan bertingkat):
  0  belum ada bantuan khusus
  1  pertanyaan pemantik  — ajak siswa mengamati soal
  2  petunjuk konsep      — ingatkan konsep/sifat yang relevan
  3  petunjuk strategi    — bantu menentukan langkah penyelesaian
  4  contoh terbimbing    — contoh SERUPA (angka berbeda) dibahas langkah demi langkah
  5  penjelasan lengkap   — penyelesaian sistematis + soal serupa untuk dicoba

Aturan adaptif:
  - minta petunjuk / bilang bingung / minta jawaban langsung  → tingkat naik 1 (tidak melompat ke 5)
  - jawaban salah (diperiksa eksak)                           → tingkat naik 1, sebutkan letak kesalahan
  - miskonsepsi yang SAMA muncul ≥ 2 kali, atau salah 3× beruntun → kembali ke konsep dasar (tingkat ≥ 4)
  - jawaban benar                                             → tingkat kembali 0, minta alasan, tantangan sedikit lebih sulit
  - SOAL CERITA (literasi matematis) → satu tahap per giliran, berurutan:
      diketahui → ditanyakan → model matematika → strategi/sifat → perhitungan → tafsir sesuai konteks → cek kewajaran
    soal cerita baru selalu dimulai dari tahap "diketahui"; hasil benar pada soal cerita → minta tafsir + cek kewajaran
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field

from .analisis import MISKONSEPSI, ekspresi_ditanya, periksa_pernyataan

TINGKAT_MAKS = 5

NAMA_TINGKAT = {
    0: "belum ada bantuan khusus",
    1: "PERTANYAAN PEMANTIK",
    2: "PETUNJUK KONSEP",
    3: "PETUNJUK STRATEGI",
    4: "CONTOH TERBIMBING",
    5: "PENJELASAN LENGKAP",
}

INSTRUKSI_TINGKAT = {
    1: "Beri SATU pertanyaan pemantik yang mengajak siswa mengamati soal (mis. basisnya sama atau tidak). Jangan beri rumus maupun jawaban.",
    2: "Ingatkan konsep/sifat yang relevan secara singkat (boleh menyebut bentuk umum sifatnya), lalu minta siswa mencoba. Jangan hitung soalnya.",
    3: "Beri petunjuk strategi: langkah pertama yang perlu dilakukan pada soal ini dan alasannya. Jangan sebutkan hasil akhirnya.",
    4: "Beri CONTOH TERBIMBING dengan angka BERBEDA dari soal siswa, jelaskan tiap langkah dan alasannya, lalu minta siswa menerapkannya pada soalnya sendiri.",
    5: "Siswa sudah dibimbing bertahap: sekarang berikan penyelesaian LENGKAP dan sistematis (langkah + alasan), lalu berikan SATU soal serupa untuk dicoba sendiri.",
}

_BINGUNG = re.compile(r"\b(bingung|ga(k)? ?(ngerti|paham|tau|tahu)|nggak? ?(ngerti|paham)|tidak (paham|mengerti|tahu)|belum (paham|mengerti|ngerti)|susah|sulit|pusing|gimana|bagaimana caranya)\b", re.I)
_TANYA_ALASAN = re.compile(r"\b(kenapa|mengapa|kok|knp|apa alasan(nya)?|dari mana|bagaimana bisa|gimana bisa|bukannya)\b", re.I)
_MINTA_JAWABAN = re.compile(r"(langsung|kasih|beri(kan)?|kasi|minta|apa|sebut(kan)?)\s+(aja\s+)?(jawab(an)?(nya)?|hasil(nya)?)|jawabannya\s+(apa|berapa)|kunci jawaban", re.I)

GILIRAN_CERITA = 10  # berapa giliran sebuah soal cerita dianggap masih dibahas

TAHAP_LITERASI = (
    "informasi yang DIKETAHUI",
    "yang DITANYAKAN",
    "MODEL matematika",
    "STRATEGI/sifat yang dipakai",
    "PERHITUNGAN",
    "MENAFSIRKAN hasil sesuai konteks soal",
    "MEMERIKSA KEWAJARAN hasil",
)
_KATA_CERITA = re.compile(
    r"\b(mula-mula|awalnya|semula|setiap|tiap|setelah|selama|berapa banyak|berapa jumlah|banyaknya|membelah|bakteri|amoeba|virus|sel|"
    r"tabungan|uang|rupiah|lipat|dilipat|jam|menit|detik|hari|minggu|bulan|tahun|cm|meter|km|kg|gram|byte|kb|mb|gb|orang|buah|kotak|lantai)\b",
    re.I,
)


def soal_cerita(teks: str) -> bool:
    """Heuristik: pesan berupa soal cerita/kontekstual (bukan sekadar ekspresi angka)."""
    return len(teks) >= 60 and len(set(m.lower() for m in _KATA_CERITA.findall(teks))) >= 2 and bool(re.search(r"\?|berapa|tentukan|hitung", teks, re.I))


# pertanyaan cepat dari UI → mode
MODE_CEPAT = {
    "belum-paham": "pengenalan",
    "sifat": "ikhtisar-sifat",
    "bingung-soal": "bingung-soal",
    "materi-ini": "materi-halaman",
    "latihan": "latihan",
}


@dataclass
class Jejak:
    """Catatan sesi (dikirim bolak-balik dengan klien; divalidasi server)."""

    salah_beruntun: int = 0
    benar_beruntun: int = 0
    petunjuk: int = 0
    miskonsepsi: dict[str, int] = field(default_factory=dict)
    cerita: int = 0  # sisa giliran pembahasan SOAL CERITA yang sedang aktif (tidak ikut terpotong seperti riwayat)

    @classmethod
    def dari(cls, data) -> "Jejak":
        if not isinstance(data, dict):
            return cls()

        def angka(k):
            v = data.get(k, 0)
            return max(0, min(int(v), 99)) if isinstance(v, (int, float)) and not isinstance(v, bool) else 0

        mk = data.get("miskonsepsi", {})
        mk = {k: max(0, min(int(v), 99)) for k, v in mk.items() if k in MISKONSEPSI and isinstance(v, (int, float))} if isinstance(mk, dict) else {}
        return cls(angka("salah_beruntun"), angka("benar_beruntun"), angka("petunjuk"), mk, angka("cerita"))

    def ke_dict(self) -> dict:
        return {"salah_beruntun": self.salah_beruntun, "benar_beruntun": self.benar_beruntun, "petunjuk": self.petunjuk, "miskonsepsi": dict(self.miskonsepsi), "cerita": self.cerita}


@dataclass
class LangkahPedagogis:
    mode: str
    tingkat: int
    jejak: Jejak
    instruksi: list[str]
    fakta: list[str]
    jawaban_dirahasiakan: list[str]  # nilai akhir yang TIDAK boleh muncul sebelum tingkat 4
    analisis: list[dict]


def tentukan_langkah(aksi: str, pesan: str, tingkat: int, jejak: Jejak, cepat: str | None = None, riwayat: list[dict] | None = None) -> LangkahPedagogis:
    tingkat = max(0, min(int(tingkat), TINGKAT_MAKS))
    cerita_baru = aksi == "chat" and not cepat and soal_cerita(pesan)
    if aksi == "topik" or cepat:
        jejak.cerita = 0  # siswa berganti arah: soal cerita sebelumnya tidak lagi aktif
    elif cerita_baru:
        jejak.cerita = GILIRAN_CERITA
    cerita_sesi = cerita_baru or jejak.cerita > 0 or any(m.get("peran") == "siswa" and soal_cerita(m.get("teks", "")) for m in (riwayat or []))
    if not cerita_baru and jejak.cerita > 0:
        jejak.cerita -= 1
    instruksi: list[str] = []
    fakta: list[str] = []
    rahasia: list[str] = []
    analisis: list[dict] = []
    mode = "percakapan"

    if aksi == "topik":
        mode, tingkat = "pengenalan-topik", 0
        instruksi.append(
            "Siswa baru memilih topik. Naru menyambut singkat. Kaciro membuka dengan SATU pertanyaan pemantik yang sederhana "
            "(mulai dari bentuk perkalian berulang/contoh angka kecil), BUKAN langsung memberi rumus."
        )
    elif aksi == "petunjuk":
        mode = "petunjuk"
        tingkat = min(tingkat + 1, TINGKAT_MAKS)
        jejak.petunjuk += 1
        instruksi.append(f"Siswa meminta petunjuk. Berikan bantuan tingkat {tingkat} ({NAMA_TINGKAT[tingkat]}) untuk soal/topik yang sedang dibahas di percakapan.")
        instruksi.append(INSTRUKSI_TINGKAT[tingkat])
    elif cepat in MODE_CEPAT:
        mode = MODE_CEPAT[cepat]
        tingkat = 0
        instruksi.append(
            {
                "pengenalan": "Siswa belum memahami bilangan berpangkat. Naru menenangkan. Kaciro mulai dari arti perkalian berulang dengan contoh angka kecil, lalu SATU pertanyaan pemantik.",
                "ikhtisar-sifat": "Siswa meminta penjelasan sifat-sifat. Kaciro memberi DAFTAR RINGKAS sifat-sifat (satu baris per sifat, tanpa pembuktian), lalu mengajak membahas SATU sifat dulu dan bertanya mau mulai dari mana. Jangan membahas semua sifat sekaligus.",
                "bingung-soal": "Siswa bingung mengerjakan soal tetapi belum menuliskan soalnya. Naru menyemangati. Kaciro meminta siswa menuliskan soalnya dan mengajak mengidentifikasi apa yang DIKETAHUI dan DITANYAKAN.",
                "materi-halaman": "Siswa meminta penjelasan materi yang sedang dibukanya (lihat KONTEKS HALAMAN). Jelaskan inti materi itu secara bertahap: satu konsep, satu contoh angka kecil, lalu satu pertanyaan cek pemahaman.",
                "latihan": "Siswa ingin latihan. Kaciro memberi SATU soal latihan sesuai topik yang sedang dibahas/halaman yang dibuka, tingkat mudah–sedang. JANGAN sertakan jawabannya; minta siswa mengirim jawabannya.",
            }[mode]
        )
    elif cerita_baru:
        mode = "soal-cerita"
        tingkat = max(tingkat, 1)
        instruksi.append(
            "Siswa memberikan SOAL CERITA. Terapkan literasi matematis tahap demi tahap. Giliran ini HANYA tahap 1: Naru menyemangati singkat; "
            "Kaciro meminta siswa menyebutkan informasi yang DIKETAHUI dari soal (boleh mencontohkan cara menulis SATU informasi). "
            "JANGAN menghitung, JANGAN menyebut berapa kali membelah/model/jawaban, JANGAN melompat ke strategi."
        )
    else:
        pernyataan = periksa_pernyataan(pesan)
        for p in pernyataan:
            analisis.append({"pernyataan": p.teks, "benar": p.benar, "nilai_kiri": p.nilai_kiri, "nilai_kanan": p.nilai_kanan, "miskonsepsi": p.miskonsepsi})
        salah = [p for p in pernyataan if not p.benar]
        if pernyataan and not salah and _TANYA_ALASAN.search(pesan):
            # siswa BERTANYA mengapa suatu fakta benar (mis. "kenapa 5^0 = 1?"), bukan sedang menjawab soal
            mode = "tanya-alasan"
            for p in pernyataan:
                fakta.append(f"Pemeriksaan eksak: {p.teks} memang BENAR (keduanya bernilai {p.nilai_kiri}).")
            instruksi.append(
                "Siswa BERTANYA mengapa fakta itu benar (ia tidak sedang menjawab soal) — jangan memujinya seolah menjawab benar. "
                "Kaciro menjelaskan ALASANNYA dengan satu pola/contoh angka kecil (satu konsep saja), lalu satu pertanyaan cek pemahaman. "
                "Bila siswa menyebut dugaan keliru (mis. 'bukannya 0?'), luruskan dengan ramah."
            )
        elif pernyataan and not salah:
            mode = "jawaban-benar"
            tingkat = 0
            jejak.salah_beruntun, jejak.benar_beruntun = 0, jejak.benar_beruntun + 1
            for p in pernyataan:
                fakta.append(f"Pemeriksaan eksak: {p.teks} BENAR (keduanya bernilai {p.nilai_kiri}).")
            if cerita_sesi:
                instruksi.append(
                    "Perhitungan siswa pada SOAL CERITA ini BENAR. Naru memuji singkat. Kaciro meminta siswa MENAFSIRKAN hasil sesuai konteks soal "
                    "(menulis kalimat kesimpulan dengan satuan/objek soal) dan MEMERIKSA KEWAJARAN hasil (mis. cek beberapa langkah awal pola). "
                    "Jangan langsung memberi soal baru pada giliran ini."
                )
            else:
                instruksi.append(
                    "Jawaban siswa BENAR. Naru memuji singkat dan tulus. Kaciro meminta siswa menjelaskan ALASAN/sifat yang dipakai "
                    "(refleksi), lalu memberi SATU soal yang sedikit lebih menantang."
                )
            if jejak.benar_beruntun >= 3:
                instruksi.append("Siswa sudah benar beberapa kali berturut-turut: tantangannya boleh berupa soal cerita sederhana atau gabungan dua sifat.")
        elif salah:
            mode = "jawaban-salah"
            jejak.benar_beruntun = 0
            jejak.salah_beruntun += 1
            tingkat = min(tingkat + 1, TINGKAT_MAKS)
            for p in salah:
                fakta.append(f"Pemeriksaan eksak: {p.teks} SALAH — ruas kiri bernilai {p.nilai_kiri}, ruas kanan bernilai {p.nilai_kanan}.")
                rahasia.append(p.nilai_kiri)
                for m in p.miskonsepsi:
                    jejak.miskonsepsi[m] = jejak.miskonsepsi.get(m, 0) + 1
                    fakta.append(f"Kemungkinan miskonsepsi: {MISKONSEPSI[m]}")
            berulang = [m for m in {m for p in salah for m in p.miskonsepsi} if jejak.miskonsepsi.get(m, 0) >= 2]
            if berulang or jejak.salah_beruntun >= 3:
                mode = "kembali-ke-dasar"
                tingkat = max(tingkat, 4)
                instruksi.append(
                    "Siswa mengalami kesulitan yang SAMA berulang kali. Naru menenangkan (tidak menghakimi). Kaciro KEMBALI KE KONSEP DASAR: "
                    "tulis ulang bentuk pangkat sebagai perkalian berulang dengan angka kecil, tunjukkan polanya, baru hubungkan ke sifatnya."
                )
            else:
                instruksi.append(
                    "Jawaban siswa SALAH. Jangan langsung memberi jawaban benar. Naru menyemangati singkat. Kaciro menunjukkan BAGIAN mana yang "
                    "perlu dicek ulang (berdasarkan fakta pemeriksaan & miskonsepsi), lalu memberi bantuan sesuai tingkat di bawah."
                )
            instruksi.append(f"Tingkat bantuan: {tingkat} ({NAMA_TINGKAT[tingkat]}). {INSTRUKSI_TINGKAT.get(tingkat, '')}")
        else:
            ditanya = ekspresi_ditanya(pesan)
            bingung = bool(_BINGUNG.search(pesan))
            minta_jawaban = bool(_MINTA_JAWABAN.search(pesan))
            if ditanya:
                ekspr, nilai = ditanya
                fakta.append(f"Pemeriksaan eksak: nilai {ekspr} adalah {nilai} (untuk pegangan Kaciro; JANGAN langsung disebutkan kecuali tingkat ≥ 4).")
                rahasia.append(nilai)
                mode = "soal-ditanyakan"
                tingkat = min(max(tingkat, 0) + 1, TINGKAT_MAKS) if (bingung or minta_jawaban) else max(tingkat, 1)
            elif bingung or minta_jawaban:
                mode = "bingung"
                tingkat = min(tingkat + 1, TINGKAT_MAKS)
            if minta_jawaban:
                instruksi.append(
                    "Siswa meminta jawaban langsung. Tolak dengan ramah (Naru), jelaskan bahwa kita akan menemukannya bersama, lalu berikan bantuan sesuai tingkat."
                )
            elif bingung:
                instruksi.append("Siswa merasa bingung. Naru menenangkan. Kaciro menyederhanakan penjelasan (kalimat lebih pendek, contoh angka lebih kecil).")
            if mode in ("soal-ditanyakan", "bingung") and tingkat:
                instruksi.append(f"Tingkat bantuan: {tingkat} ({NAMA_TINGKAT[tingkat]}). {INSTRUKSI_TINGKAT[tingkat]}")
            if mode == "percakapan":
                instruksi.append("Tanggapi pesan siswa sesuai aturan umum. Bila berupa pertanyaan konsep, jelaskan satu konsep dengan satu contoh lalu cek pemahaman.")

    if cerita_sesi and not cerita_baru and mode in ("percakapan", "soal-ditanyakan", "bingung", "jawaban-salah", "petunjuk"):
        instruksi.append(
            "Percakapan ini membahas SOAL CERITA. Tentukan dari riwayat tahap literasi mana yang sudah dilalui siswa ("
            + " → ".join(TAHAP_LITERASI)
            + "), akui tahap yang sudah benar, lalu bimbing HANYA tahap berikutnya. Satu tahap per giliran."
        )

    if tingkat >= 4:
        rahasia = []  # sudah boleh menunjukkan jawaban lengkap
    return LangkahPedagogis(mode, tingkat, jejak, instruksi, fakta, rahasia, analisis)
