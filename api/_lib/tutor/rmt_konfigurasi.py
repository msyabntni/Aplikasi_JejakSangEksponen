"""
Konfigurasi Rigorous Mathematical Thinking (RMT) untuk Asisten Belajar.

⚠️ Tahapan RMT TIDAK dikarang. Isi TAHAPAN persis berdasarkan dokumen/ringkasan RMT dari dosen,
lalu ubah STATUS menjadi "AKTIF". Selama STATUS belum "AKTIF", Gemini diminta tidak menyebut tahapan RMT apa pun.

Format setiap tahap:
    {
        "nama": "...",
        "tujuan_pembelajaran": "...",
        "aktivitas_siswa": "...",
        "peran_ai": "...",
        "contoh_pertanyaan_pemantik": ["...", "..."],
        "indikator_keberhasilan": "...",
    }
"""

STATUS = "MENUNGGU_SUMBER_DOSEN"
SUMBER = ""  # judul/penulis dokumen RMT dari dosen
TAHAPAN: list[dict] = []
