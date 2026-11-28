"""
Konfigurasi Rigorous Mathematical Thinking (RMT) untuk Asisten Belajar.

SUMBER (diberikan pengguna/dosen): Kinard, J. T. & Kozulin, A. (2008). *Rigorous Mathematical Thinking:
Conceptual Formation in the Mathematics Classroom*. Cambridge University Press.

Aturan pengisian:
- NAMA, FASE, TUJUAN, AKTIVITAS SISWA pada TAHAPAN diterjemahkan dari bagian "The RMT Process for Concept
  Formation" (hlm. 122–123): 3 fase, 6 langkah. Tidak ada tahap yang ditambah/dikarang.
- KRITERIA_MEDIASI dari Bab 4 (hlm. 77–81), FUNGSI_KOGNITIF dari Tabel 4.1 (hlm. 86–88),
  KONSEP_INTI dari Tabel 5.5 (hlm. 120), ALAT_KHUSUS_MATEMATIKA dari hlm. 110–118 & 123,
  RIGOR dari hlm. 32–34 & 123–124, AKTIVITAS_BELAJAR dari hlm. 25 & 65.
- "peran_ai", "contoh_pertanyaan_pemantik", dan MODE_KE_TAHAP adalah PENERAPAN aplikasi ini untuk materi
  bilangan berpangkat (bukan kutipan buku). Buku menegaskan prosesnya "tidak berlangsung kaku-linear" (hlm. 122),
  sehingga pemetaan mode → langkah hanya penekanan per giliran.
"""

STATUS = "AKTIF"
SUMBER = (
    "Kinard, J. T. & Kozulin, A. (2008). Rigorous Mathematical Thinking: Conceptual Formation "
    "in the Mathematics Classroom. Cambridge University Press."
)

TAHAPAN: list[dict] = [
    {
        "id": "I-1",
        "fase": "Fase I — Pengembangan Kognitif (Cognitive Development)",
        "nama": "Mengapropriasi alat psikologis umum",
        "halaman": "123",
        "tujuan_pembelajaran": "Siswa memiliki model dalam tugas kognitif sebagai alat psikologis umum berdasarkan hubungan struktur/fungsinya.",
        "aktivitas_siswa": "Mengamati struktur sebuah alat (mis. tabel, kode/label, daftar) lalu menjelaskan kegunaannya.",
        "peran_ai": "Mediasi: ajak siswa memakai alat umum (tabel dua kolom, label/kode) dan menyebut struktur serta fungsinya, bukan sekadar mengisinya.",
        "contoh_pertanyaan_pemantik": [
            "Kalau kita buat tabel dua kolom 'banyak faktor 2' dan 'hasil', apa gunanya masing-masing kolom?",
            "Huruf a pada a^n itu kode untuk apa, dan n kode untuk apa?",
        ],
        "indikator_keberhasilan": "Siswa dapat menyebut bagian-bagian alat dan apa fungsinya.",
    },
    {
        "id": "I-2",
        "fase": "Fase I — Pengembangan Kognitif (Cognitive Development)",
        "nama": "Mengerjakan tugas kognitif untuk membangun proses berpikir tingkat tinggi",
        "halaman": "123",
        "tujuan_pembelajaran": "Siswa membangun proses kognitif tingkat tinggi dengan mengerjakan tugas kognitif memakai alat psikologis.",
        "aktivitas_siswa": "Melakukan tindakan berpikir (membandingkan, mencari informasi secara sistematis, mendefinisikan masalah) dan menamai tindakan berpikir yang dipakai.",
        "peran_ai": "Minta siswa melakukan SATU tindakan berpikir (fungsi kognitif) dan menyebut apa yang sedang ia lakukan, dengan bahasa sederhana.",
        "contoh_pertanyaan_pemantik": [
            "Bandingkan 2^3 × 2^2 dengan 2^3 + 2^2: kita membandingkan berdasarkan apa, dan apa yang sama atau berbeda?",
            "Sebelum menghitung, apa sebenarnya yang diminta soal ini?",
        ],
        "indikator_keberhasilan": "Siswa menjalankan dan dapat menamai tindakan berpikir yang ia pakai.",
    },
    {
        "id": "II-1",
        "fase": "Fase II — Konten sebagai Proses (Content as Process Development)",
        "nama": "Membangun konsep dasar dari pengalaman dan bahasa sehari-hari",
        "halaman": "123",
        "tujuan_pembelajaran": "Siswa membangun konsep dasar matematika secara sistemik berangkat dari pengalaman dan bahasa sehari-hari.",
        "aktivitas_siswa": "Menghubungkan kejadian sehari-hari (melipat, membelah, menggandakan) dengan konsep, lalu mengubah bahasanya menjadi bahasa matematika.",
        "peran_ai": "Mulai dari pengalaman/bahasa sehari-hari siswa, lalu bimbing menuju istilah dan simbol matematika yang tepat.",
        "contoh_pertanyaan_pemantik": [
            "Selembar kertas dilipat dua, dilipat dua lagi, lalu sekali lagi. Ada berapa lapis, dan bagaimana menuliskannya sebagai perkalian?",
            "Dengan kata-katamu sendiri, apa artinya '2 dipangkatkan 3'?",
        ],
        "indikator_keberhasilan": "Siswa merumuskan arti konsep dengan kata-katanya sendiri lalu dengan bahasa matematika.",
    },
    {
        "id": "II-2",
        "fase": "Fase II — Konten sebagai Proses (Content as Process Development)",
        "nama": "Menemukan dan merumuskan pola serta hubungan matematis",
        "halaman": "123",
        "tujuan_pembelajaran": "Siswa menemukan dan merumuskan pola dan hubungan matematis dari latihan kognitif.",
        "aktivitas_siswa": "Mengamati beberapa contoh, menemukan pola, merumuskan hubungan/sifat sendiri, dan memberi bukti logis.",
        "peran_ai": "Sajikan beberapa contoh kecil berurutan dan minta siswa menemukan polanya; jangan memberi definisi/rumus jadi lebih dulu.",
        "contoh_pertanyaan_pemantik": [
            "2^4 = 16, 2^3 = 8, 2^2 = 4. Apa yang terjadi setiap pangkatnya turun satu? Lalu berapa tebakanmu untuk 2^0?",
            "Dari 2^2 × 2^3 dan 3^2 × 3^4, apa hubungan pangkat hasilnya dengan pangkat-pangkat awalnya?",
        ],
        "indikator_keberhasilan": "Siswa merumuskan pola/sifat sendiri dan memberi bukti logis untuknya.",
    },
    {
        "id": "II-3",
        "fase": "Fase II — Konten sebagai Proses (Content as Process Development)",
        "nama": "Mengapropriasi alat psikologis khusus matematika",
        "halaman": "123",
        "tujuan_pembelajaran": "Siswa memiliki alat khusus matematika (sistem bilangan bernilai tempat, garis bilangan, tabel, bidang koordinat x-y, bahasa matematika) berdasarkan hubungan struktur/fungsinya.",
        "aktivitas_siswa": "Memakai alat matematika (notasi pangkat, tabel, nilai tempat 10^n) sebagai alat bantu berpikir dan menjelaskan cara kerjanya.",
        "peran_ai": "Perlakukan notasi pangkat, tabel, dan nilai tempat sebagai ALAT yang punya struktur dan fungsi, bukan hafalan.",
        "contoh_pertanyaan_pemantik": [
            "Satuan = 10^0, puluhan = 10^1, ratusan = 10^2. Apa yang kamu simpulkan tentang 10^n dan banyak angka nolnya?",
            "Dalam tulisan a^m, apa tugas bilangan pokok dan apa tugas pangkatnya?",
        ],
        "indikator_keberhasilan": "Siswa dapat menjelaskan struktur alat dan memakainya untuk menyelesaikan soal.",
    },
    {
        "id": "III-1",
        "fase": "Fase III — Praktik Konstruksi Konseptual Kognitif (Cognitive Conceptual Construction Practice)",
        "nama": "Berlatih memakai alat khusus matematika untuk membangun pemahaman konsep",
        "halaman": "123",
        "tujuan_pembelajaran": "Siswa berlatih memakai tiap alat khusus matematika untuk mengatur dan memadukan fungsi kognitif guna membangun pemahaman konsep.",
        "aktivitas_siswa": "Menyelesaikan soal baru/serupa, menjelaskan langkah dan tindakan berpikirnya, memberi bukti logis, dan menghubungkan ke situasi lain.",
        "peran_ai": "Beri SATU soal serupa atau konteks baru; minta siswa menjelaskan langkah, alasan (bukti logis), dan penerapannya di situasi lain.",
        "contoh_pertanyaan_pemantik": [
            "Coba 5^3 × 5^4. Langkah apa yang kamu lakukan, dan apa bukti bahwa cara itu benar?",
            "Di mana lagi kamu bisa menemukan perkalian berulang seperti ini?",
        ],
        "indikator_keberhasilan": "Siswa menyelesaikan soal baru dengan bukti logis dan dapat memindahkan konsep ke situasi lain.",
    },
]

KRITERIA_MEDIASI = [
    "Intensionalitas–resiprositas: arahkan perhatian siswa pada tujuan yang jelas dan pastikan siswa ikut terlibat (hlm. 77–78).",
    "Transendensi: bawa pelajaran melampaui soal saat ini ke prinsip umum dan situasi lain (hlm. 78–80).",
    "Mediasi makna: jelaskan MENGAPA langkah/konsep itu penting (hlm. 80–81).",
    "Mediasi rasa kompeten: tunjukkan bagian yang sudah benar dan alasannya (hlm. 81).",
]

FUNGSI_KOGNITIF = {
    "Tingkat 1 (berpikir kualitatif)": "melabel-memvisualisasi, membandingkan, mencari informasi secara sistematis, memakai lebih dari satu sumber informasi, mengode-mendekode",
    "Tingkat 2 (berpikir kuantitatif dan presisi)": "konservasi keajekan, mengkuantifikasi ruang, mengkuantifikasi waktu, menganalisis-mengintegrasikan, menggeneralisasi, bersikap presisi",
    "Tingkat 3 (berpikir relasional matematis)": "mengaktifkan pengetahuan matematika sebelumnya, memberi bukti logis matematis, mendefinisikan masalah, berpikir inferensial-hipotetis, memproyeksikan dan menata ulang hubungan, hubungan kuantitatif proporsional, hubungan fungsional, berpikir induktif-deduktif, analogis, silogistik, transitif, mengelaborasi aktivitas matematika dengan kategori kognitif",
}

KONSEP_INTI = "kuantitas, hubungan, representasi, generalisasi-abstraksi, presisi, logika/bukti"

ALAT_KHUSUS_MATEMATIKA = "tanda dan simbol, sistem bilangan bernilai tempat, garis bilangan, tabel, bidang koordinat x-y, rumus dan persamaan, bahasa matematika"

RIGOR = (
    "Rigor: dorong keinginan kuat untuk benar-benar memahami; fokus tajam, definisi jelas dan lengkap, presisi dan akurasi, "
    "pemahaman mendalam, serta ketekunan menghadapi tantangan (hlm. 32–34, 123–124)."
)

AKTIVITAS_BELAJAR = "Inti aktivitas belajar: analisis tugas, perencanaan tindakan, dan refleksi (hlm. 65)."

# Penerapan aplikasi (bukan kutipan buku): penekanan langkah RMT untuk tiap mode pedagogis.
MODE_KE_TAHAP: dict[str, list[str]] = {
    "pengenalan-topik": ["II-1"],
    "pengenalan": ["II-1"],
    "materi-halaman": ["II-1", "II-2"],
    "ikhtisar-sifat": ["II-2", "II-3"],
    "bingung-soal": ["I-2"],
    "soal-cerita": ["I-2", "II-1"],
    "soal-ditanyakan": ["I-2"],
    "petunjuk": ["II-2", "II-3"],
    "latihan": ["III-1"],
    "tanya-alasan": ["II-2", "II-3"],
    "jawaban-benar": ["III-1"],
    "jawaban-salah": ["I-2", "II-2"],
    "kembali-ke-dasar": ["II-1", "I-1"],
    "bingung": ["I-1", "II-1"],
    "percakapan": [],
}
