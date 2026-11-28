<div align="center">

# 🧭 JEJAK SANG EKSPONEN

**Ikuti Jejaknya, Taklukkan Kekuatan Pangkat!**

Media pembelajaran matematika berbasis web bertema petualangan hutan untuk materi
**Sifat-Sifat Bilangan Berpangkat** (SMP kelas VIII), dilengkapi **Asisten Belajar berbasis Google Gemini**.

[![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![JavaScript](https://img.shields.io/badge/JavaScript-JSX-F7DF1E?logo=javascript&logoColor=black)](https://developer.mozilla.org/docs/Web/JavaScript)
[![Python](https://img.shields.io/badge/Python-3.9%2B-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![Google Gemini](https://img.shields.io/badge/Google_Gemini-API-8E75B2?logo=googlegemini&logoColor=white)](https://ai.google.dev/)
[![Vercel](https://img.shields.io/badge/Deploy-Vercel-000000?logo=vercel&logoColor=white)](https://vercel.com/)
[![Supabase](https://img.shields.io/badge/Supabase-opsional-3FCF8E?logo=supabase&logoColor=white)](https://supabase.com/)
[![PWA](https://img.shields.io/badge/PWA-bisa_di--install-5A0FC8?logo=pwa&logoColor=white)](#10-install-aplikasi-di-hp-tablet-dan-laptop)

**[🌐 Buka Aplikasi](https://jejak-sang-eksponen.vercel.app)** · **[📲 Cara Install di HP/Laptop](#10-install-aplikasi-di-hp-tablet-dan-laptop)**

<img src="docs/screenshots/01-beranda.png" alt="Halaman pembuka Jejak Sang Eksponen" width="860">

</div>

---

## Daftar Isi

1. [Tentang Aplikasi](#1-tentang-aplikasi)
2. [Tujuan Pengembangan](#2-tujuan-pengembangan)
3. [Fitur Utama](#3-fitur-utama)
4. [Landasan Teori Pembelajaran](#4-landasan-teori-pembelajaran)
5. [Integrasi Artificial Intelligence](#5-integrasi-artificial-intelligence)
6. [Teknologi yang Digunakan](#6-teknologi-yang-digunakan)
7. [Tampilan Aplikasi](#7-tampilan-aplikasi)
8. [Struktur Folder](#8-struktur-folder)
9. [Instalasi dan Cara Menjalankan](#9-instalasi-dan-cara-menjalankan)
10. [Install Aplikasi di HP, Tablet, dan Laptop](#10-install-aplikasi-di-hp-tablet-dan-laptop)
11. [Konfigurasi Keamanan API Key](#11-konfigurasi-keamanan-api-key)
12. [Pengujian](#12-pengujian)
13. [Pengembangan Proyek](#13-pengembangan-proyek)
14. [Penutup](#14-penutup)

---

## 1. Tentang Aplikasi

**Jejak Sang Eksponen** adalah aplikasi pembelajaran matematika berbasis web untuk siswa **SMP kelas VIII**, khusus
materi **Sifat-Sifat Bilangan Berpangkat**. Aplikasi ini memakai konsep **petualangan hutan (*Jungle Adventure*)**:
siswa menjelajahi tujuh wilayah, dan setiap wilayah membahas satu sifat bilangan berpangkat. Perjalanan diawali
pretest dan diakhiri posttest, sehingga perkembangan belajar siswa dapat dibandingkan.

Siswa ditemani dua maskot:

| Maskot | Peran |
|---|---|
| **Naru**, monyet penjelajah berselendang merah muda | Memandu perjalanan dan menyemangati siswa |
| **Kaciro**, kancil cerdas berkacamata dan berompi hijau | Menjelaskan konsep, rumus, dan pembahasan secara bertahap |

## 2. Tujuan Pengembangan

1. **Meningkatkan *Mathematical Literacy*** siswa, yaitu kemampuan memahami masalah, memodelkannya dengan bilangan
   berpangkat, menghitung, lalu menafsirkan hasilnya sesuai konteks.
2. **Membantu siswa memahami konsep** bilangan berpangkat dan sifat-sifatnya, bukan sekadar menghafal rumus.
3. **Membimbing proses berpikir matematis** melalui pertanyaan pemantik, petunjuk bertahap, dan permintaan bukti logis.
4. **Mengelola beban kognitif** dengan membagi materi menjadi langkah-langkah kecil dan tampilan yang tidak berlebihan.
5. **Menghadirkan pengalaman belajar yang interaktif dan menyenangkan** melalui cerita petualangan, permainan, dan maskot.

## 3. Fitur Utama

Semua fitur berikut sudah diimplementasikan dan berjalan di versi online.

| Fitur | Keterangan |
|---|---|
| **Masuk penjelajah** | Masuk cukup dengan **nama dan kelas, tanpa password**. Nama dan kelas yang sama melanjutkan progres sebelumnya, dan satu perangkat dapat dipakai bergantian oleh beberapa siswa. |
| **Pretest wajib** | 10 soal (pilihan ganda dan isian) yang harus dikerjakan sebelum materi terbuka. Hasilnya disimpan terpisah, lengkap dengan ringkasan per indikator. |
| **Camp Penjelajah** | Beranda berisi sapaan, level/XP, misi berikutnya, rekomendasi dari hasil pretest, dan lencana. |
| **Peta petualangan** | Peta interaktif berisi 7 wilayah yang terbuka secara berurutan. |
| **7 wilayah materi** | Setiap wilayah terdiri atas 7 bagian: Pembuka, Konsep (dengan simulasi), Rumus, Contoh, Waspada! (kesalahan umum), Misi, dan Rangkuman. |
| **Laboratorium** | 8 eksperimen interaktif, misalnya Power Builder, Exponent Multiplier, Zero & Negative, dan Animasi Perkalian, dengan perhitungan pangkat eksak. |
| **Latihan soal** | Bank soal dengan 3 tingkat kesulitan dan 7 jenis soal yang diacak setiap sesi. Jumlah soal dapat dipilih (5, 10, atau 15), dan setiap jawaban mendapat umpan balik. |
| **6 mini-game** | Power Match, Jungle Bridge, Exponent Puzzle, Mystery Chest, Wrong or Right?, dan Rescue Naru, masing-masing dengan mekanik yang berbeda. |
| **Jungle Challenge** | 3 level berurutan setelah ketujuh wilayah selesai, dilengkapi bantuan Kaciro dan pembahasan. |
| **Posttest dan rapor** | Posttest yang paralel dengan pretest. Rapor menampilkan perbandingan nilai, grafik per indikator, dan tombol cetak/simpan PDF. |
| **Asisten Belajar Kaciro & Naru** | Chatbot berbasis **Google Gemini** yang membimbing siswa memahami soal secara bertahap (lihat [Bagian 5](#5-integrasi-artificial-intelligence)). |
| **Petunjuk dan umpan balik bertahap** | Umpan balik per soal dan petunjuk 5 tingkat di Asisten Belajar, dari pertanyaan pemantik sampai penjelasan lengkap. |
| **Gamifikasi** | XP yang tidak bertambah ganda saat halaman dimuat ulang, 7 level, permata, dan 9 lencana. |
| **Audio dan animasi** | Musik latar dan efek suara (benar, salah, lencana, klik, selesai) yang bisa dimatikan, serta animasi yang dapat dikurangi. |
| **Profil dan riwayat** | Ubah nama, kelas, dan avatar, serta lihat riwayat aktivitas belajar. |
| **Aplikasi yang bisa di-install (PWA)** | Jendela tawaran install muncul otomatis saat website dibuka, serta tombol **INSTALL APLIKASI** di halaman pembuka dan jendela Informasi (ⓘ). Setelah dipasang, aplikasi dibuka dari ikon kompas *Jejak Eksponen* di layar utama, tampil layar penuh dengan splash screen bertema hutan (lihat [Bagian 10](#10-install-aplikasi-di-hp-tablet-dan-laptop)). |
| **Mode offline** | Seluruh halaman, materi 7 wilayah, latihan, mini-game, laboratorium, musik, dan efek suara disimpan oleh *service worker* sehingga tetap bisa dibuka tanpa internet. Saat offline muncul pemberitahuan; Asisten Belajar AI tetap memerlukan internet. |
| **Mode akun (opsional)** | Masuk dengan Supabase Auth dan PostgreSQL. Fitur ini nonaktif selama Supabase belum dikonfigurasi, sehingga aplikasi berjalan dalam mode tamu. |

**Tujuh wilayah petualangan:**

| Kode | Wilayah | Materi |
|---|---|---|
| 01 | Forest Camp | Mengenal Bilangan Berpangkat |
| 02 | Multiplication Valley | Perkalian Bilangan Berpangkat dengan Basis Sama |
| 03 | Division River | Pembagian Bilangan Berpangkat dengan Basis Sama |
| 04 | Power Cave | Pangkat dari Bilangan Berpangkat |
| 05 | Zero Tree | Pangkat Nol |
| 06 | Negative Mountain | Pangkat Negatif |
| 07 | Treasure Temple | Tantangan Gabungan Sifat Bilangan Berpangkat |

## 4. Landasan Teori Pembelajaran

### A. *Mathematical Literacy*

*Mathematical literacy* adalah kemampuan memahami masalah, merumuskannya secara matematis, memakai konsep untuk
menyelesaikannya, lalu menafsirkan hasilnya kembali ke konteks. Penerapannya dalam aplikasi:

- **Masalah kontekstual di setiap wilayah.** Misalnya "Bakteri yang Membelah Diri" (Wilayah 01), "Luas Taman Persegi"
  (Wilayah 04), dan "Satu Milimeter" (Wilayah 06). Treasure Temple menggabungkan semua sifat dalam tantangan terpadu.
- **Soal cerita di Asisten Belajar dibimbing tahap demi tahap.** Urutannya: yang diketahui → yang ditanyakan →
  model matematika → strategi/sifat → perhitungan → menafsirkan hasil sesuai konteks → memeriksa kewajaran. Setiap
  giliran hanya membahas satu tahap. Setelah perhitungan benar, siswa diminta menulis kesimpulan beserta satuannya.
- **Representasi beragam.** Konsep ditampilkan sebagai perkalian berulang, simulasi visual, dan notasi pangkat.

### B. *Cognitive Load Theory*

| Jenis beban | Penerapan dalam aplikasi |
|---|---|
| ***Intrinsic load*** (kompleksitas materi) | Satu sifat dibahas di satu wilayah, dan wilayah terbuka berurutan dari yang paling dasar. Materi dipecah menjadi 7 bagian kecil. Latihan tersedia dalam 3 tingkat kesulitan. Asisten Belajar memakai *scaffolding* 5 tingkat dan kembali ke konsep dasar jika siswa mengulang kesalahan yang sama. |
| ***Extraneous load*** (beban yang tidak perlu) | Notasi pangkat ditampilkan rapi (aᵐ). Soal pretest dan posttest ditampilkan satu per satu dengan navigasi nomor. Balasan asisten dibatasi maksimal 3 gelembung pendek tanpa simbol LaTeX dan markdown, berisi satu pertanyaan per giliran. Asisten otomatis mengetahui wilayah yang sedang dibuka siswa. Animasi dapat dikurangi. |
| ***Germane load*** (beban yang membangun skema) | Laboratorium untuk bereksperimen, bagian Waspada! tentang kesalahan umum, Rangkuman, dan pembahasan. Di Asisten Belajar, jawaban benar ditanggapi dengan permintaan alasan (refleksi) dan satu tantangan baru. |

### C. *Rigorous Mathematical Thinking* (RMT)

RMT diterapkan berdasarkan sumber yang diberikan untuk proyek ini:

> Kinard, J. T. & Kozulin, A. (2008). *Rigorous Mathematical Thinking: Conceptual Formation in the Mathematics
> Classroom*. Cambridge University Press.

Ringkasan sumber disimpan di [`api/_lib/tutor/rmt_konfigurasi.py`](api/_lib/tutor/rmt_konfigurasi.py), lengkap
dengan nomor halaman. RMT memadukan teori alat psikologis (*psychological tools*) dari Vygotsky dan pengalaman
belajar termediasi (*Mediated Learning Experience*) dari Feuerstein. Proses pembentukan konsep RMT terdiri atas
**3 fase dan 6 langkah** (hlm. 122–123):

| Fase | Langkah |
|---|---|
| **I. Pengembangan Kognitif** (*Cognitive Development*) | **I-1** Mengapropriasi model dalam tugas kognitif sebagai alat psikologis umum berdasarkan hubungan struktur/fungsinya<br>**I-2** Mengerjakan tugas kognitif dengan alat psikologis untuk membangun proses kognitif tingkat tinggi |
| **II. Konten sebagai Proses** (*Content as Process Development*) | **II-1** Membangun konsep dasar matematika dari pengalaman dan bahasa sehari-hari<br>**II-2** Menemukan dan merumuskan pola serta hubungan matematis<br>**II-3** Mengapropriasi alat psikologis khusus matematika (sistem bilangan bernilai tempat, garis bilangan, tabel, bidang koordinat, bahasa matematika) |
| **III. Praktik Konstruksi Konseptual Kognitif** (*Cognitive Conceptual Construction Practice*) | **III-1** Berlatih memakai alat khusus matematika untuk mengatur fungsi kognitif dalam membangun pemahaman konsep |

Unsur RMT lain yang juga dipakai dari sumber tersebut:

- **Kriteria mediasi** (hlm. 77–81): intensionalitas–resiprositas, transendensi, mediasi makna, dan mediasi rasa kompeten.
- **Fungsi kognitif tiga tingkat** (Tabel 4.1, hlm. 86–88), misalnya membandingkan, mendefinisikan masalah, dan memberi
  bukti logis matematis.
- **Enam konsep inti** (hlm. 120): kuantitas, hubungan, representasi, generalisasi-abstraksi, presisi, dan logika/bukti.

**Penerapan di Asisten Belajar.** Kaciro berperan sebagai **mediator**, bukan pemberi jawaban jadi. Pada setiap
giliran, server menambahkan penekanan langkah RMT sesuai situasi siswa. Contohnya:

- Pertanyaan "kenapa 2⁰ = 1?" dijawab dengan mengajak siswa mengamati pola 2³ → 2² → 2¹ (langkah II-2).
- Jawaban benar ditanggapi dengan permintaan bukti logis dan soal baru (langkah III-1).

Pemetaan situasi ke langkah RMT dan contoh pertanyaan pemantik merupakan **penerapan aplikasi ini** untuk materi
bilangan berpangkat, bukan kutipan buku, dan ditandai demikian di kode. Buku menegaskan bahwa proses RMT tidak
berlangsung kaku-linear (hlm. 122). Asisten juga dilarang menambah tahap atau teori RMT di luar sumber.

## 5. Integrasi Artificial Intelligence

Fitur **Asisten Belajar Kaciro & Naru** memakai **Google Gemini API** (model bawaan `gemini-3.5-flash-lite`). Siswa
membukanya lewat tombol melayang di pojok kanan bawah. Kaciro membimbing, sedangkan Naru menyemangati.

AI berfungsi sebagai **pendamping belajar**, bukan mesin pencari jawaban. Aturannya ditegakkan oleh **backend
Python**, bukan hanya oleh instruksi ke Gemini:

| Peran | Cara kerja |
|---|---|
| **Memberi pertanyaan pemantik** | Respons pertama terhadap soal berupa satu pertanyaan yang mengajak siswa mengamati soal. |
| **Membimbing bertahap** | 5 tingkat bantuan: pemantik → konsep → strategi → contoh terbimbing (dengan angka berbeda) → penjelasan lengkap. Tingkat naik satu per satu. |
| **Petunjuk sesuai kesulitan** | Backend memeriksa jawaban siswa secara **eksak** dan mendeteksi miskonsepsi, misalnya aᵐ × aⁿ = aᵐˣⁿ atau a⁰ = 0. Jika kesalahan yang sama berulang, asisten kembali ke konsep dasar. |
| **Tidak langsung memberi jawaban akhir** | Nilai akhir dihitung server dan dilarang muncul sebelum tingkat 4. Jika Gemini tetap menyebutkannya, server meminta Gemini mengulang jawabannya. |
| **Mendukung pengelolaan *Cognitive Load*** | Balasan maksimal 3 gelembung pendek, satu langkah per giliran, dan tanpa simbol yang membingungkan. |
| **Mengikuti pendekatan RMT** | Setiap giliran mendapat fokus langkah RMT (lihat [Bagian 4C](#c-rigorous-mathematical-thinking-rmt)). |

**Alur data:** browser → `POST /api/tutor` (Python) → validasi dan batas laju → analisis pedagogis → Google Gemini →
pembersihan dan pemeriksaan balasan → browser. Identitas siswa tidak dikirim ke Gemini, hanya isi percakapan dan
nama wilayah yang sedang dibuka. Jika kuota Gemini habis, koneksi gagal, atau kunci belum dipasang, siswa melihat
pesan yang ramah dan tombol **Coba lagi**. Detail lengkap ada di [docs/ASISTEN-BELAJAR-GEMINI.md](docs/ASISTEN-BELAJAR-GEMINI.md).

## 6. Teknologi yang Digunakan

| Bagian | Teknologi |
|---|---|
| **Bahasa pemrograman** | JavaScript (frontend), Python 3 (backend) |
| **Frontend** | Next.js 16 (App Router), React 19, Tailwind CSS 4, Framer Motion, Lucide React, Recharts, ilustrasi SVG buatan sendiri |
| **Backend** | Fungsi serverless Python di `api/` yang hanya memakai pustaka standar: penilaian jawaban (`/api/nilai`), perhitungan pangkat (`/api/pangkat`), status (`/api/status`), dan Asisten Belajar (`/api/tutor`) |
| **Kecerdasan buatan** | Google Gemini API (REST, dipanggil hanya dari server) |
| **Penyimpanan** | `localStorage` browser (mode tamu, bawaan). Supabase Auth dan PostgreSQL dengan Row Level Security (mode akun, opsional) |
| **Progressive Web App** | Web App Manifest (`src/app/manifest.js`), Service Worker dan Cache Storage (`public/sw.js`), ikon PNG/maskable/Apple |
| **Hosting** | Vercel (frontend dan fungsi Python) |
| **Pengujian** | Vitest, Python `unittest`, Playwright (uji browser), PGlite (uji SQL) |
| **Alat pengembangan** | Visual Studio Code, Git dan GitHub, Node.js, npm |

## 7. Tampilan Aplikasi

Semua gambar berikut adalah tangkapan layar **asli dari aplikasi versi terbaru** yang sedang berjalan, diambil otomatis dengan
[`scripts/readme-screenshots.mjs`](scripts/readme-screenshots.mjs). Data siswa contoh **“Ayu Lestari”** berasal dari perjalanan
belajar yang benar-benar dimainkan lewat tampilan aplikasi (pretest → 7 wilayah → Jungle Challenge → posttest → latihan),
bukan data yang dikarang. Musik latar dan efek suara tidak dapat ditampilkan dalam gambar; pengaturannya terlihat pada panel musik.

### 7.1 Halaman awal dan masuk

| | |
|:---:|:---:|
| **Halaman pembuka (desktop)** | **Halaman pembuka (HP)** |
| <img src="docs/screenshots/01-beranda.png" alt="Halaman pembuka (desktop)" width="420"><br><sub>Hero hutan bersama Naru & Kaciro, tombol Mulai/Lanjutkan, tombol INSTALL APLIKASI, dan bubble Asisten AI di kanan atas.</sub> | <img src="docs/screenshots/02-beranda-hp.png" alt="Halaman pembuka (HP)" width="200"><br><sub>Tata letak responsif; bubble AI berada di area kosong agar tidak menutupi tombol.</sub> |
| **Masuk penjelajah** | **Tawaran install otomatis** |
| <img src="docs/screenshots/04-masuk-penjelajah.png" alt="Masuk penjelajah" width="420"><br><sub>Masuk cukup dengan nama dan kelas, tanpa password.</sub> | <img src="docs/screenshots/03-tawaran-install-hp.png" alt="Tawaran install otomatis" width="200"><br><sub>Muncul sesaat setelah website dibuka; INSTALL SEKARANG atau Nanti saja.</sub> |

### 7.2 Pretest dan peta Jungle Adventure

| | |
|:---:|:---:|
| **Pretest** | **Hasil pretest** |
| <img src="docs/screenshots/05-pretest-soal.png" alt="Pretest" width="420"><br><sub>10 soal sebelum materi terbuka; satu soal per layar dengan navigasi nomor. Asisten AI disembunyikan selama tes.</sub> | <img src="docs/screenshots/06-pretest-hasil.png" alt="Hasil pretest" width="420"><br><sub>Skor, jumlah benar/salah, dan ringkasan kemampuan per indikator.</sub> |
| **Peta petualangan** | **Camp Penjelajah** |
| <img src="docs/screenshots/09-peta-petualangan.png" alt="Peta petualangan" width="420"><br><sub>Tujuh wilayah di satu jalur hutan dengan status terkunci, berlangsung, dan selesai.</sub> | <img src="docs/screenshots/07-camp.png" alt="Camp Penjelajah" width="420"><br><sub>Beranda siswa: sapaan maskot, level/XP, papan misi, dan koleksi lencana.</sub> |

### 7.3 Materi dan pos pembelajaran (contoh: Wilayah 02 Multiplication Valley)

| | |
|:---:|:---:|
| **Pembuka** | **Konsep dengan simulasi** |
| <img src="docs/screenshots/10-wilayah-pembuka.png" alt="Pembuka" width="420"><br><sub>Ilustrasi wilayah, tujuan pembelajaran, dan cerita pembuka.</sub> | <img src="docs/screenshots/11-wilayah-konsep-simulasi.png" alt="Konsep dengan simulasi" width="420"><br><sub>Konsep dijelaskan bertahap disertai simulasi interaktif.</sub> |
| **Rumus** | **Contoh soal dan pembahasan** |
| <img src="docs/screenshots/12-wilayah-rumus.png" alt="Rumus" width="420"><br><sub>Rumus sifat beserta arti setiap simbol dan tips mengingat.</sub> | <img src="docs/screenshots/13-wilayah-contoh-soal-pembahasan.png" alt="Contoh soal dan pembahasan" width="420"><br><sub>Penyelesaian dibuka langkah demi langkah sampai jawaban akhir.</sub> |
| **Waspada! (kesalahan umum)** | **Misi wilayah** |
| <img src="docs/screenshots/14-wilayah-waspada.png" alt="Waspada! (kesalahan umum)" width="420"><br><sub>Membandingkan cara yang salah dan benar, ditambah fakta menarik dari Kaciro.</sub> | <img src="docs/screenshots/15-wilayah-misi-umpan-balik.png" alt="Misi wilayah" width="420"><br><sub>Lima soal misi dengan umpan balik langsung setelah tombol PERIKSA.</sub> |
| **Rangkuman** | **Laboratorium** |
| <img src="docs/screenshots/16-wilayah-rangkuman.png" alt="Rangkuman" width="420"><br><sub>Ringkasan inti sifat dan syarat menyelesaikan wilayah.</sub> | <img src="docs/screenshots/17-laboratorium.png" alt="Laboratorium" width="420"><br><sub>Delapan eksperimen; contoh Power Builder menghitung 2³ = 8 beserta langkahnya.</sub> |

### 7.4 Latihan, permainan, dan evaluasi

| | |
|:---:|:---:|
| **Latihan soal** | **Arena mini-game** |
| <img src="docs/screenshots/18-latihan-umpan-balik.png" alt="Latihan soal" width="420"><br><sub>Bank soal tiga tingkat; jawaban keliru langsung dijelaskan oleh Kaciro.</sub> | <img src="docs/screenshots/19-mini-game.png" alt="Arena mini-game" width="420"><br><sub>Enam mini-game dengan mekanik berbeda.</sub> |
| **Mini-game Power Match** | **Jungle Challenge** |
| <img src="docs/screenshots/20-game-power-match.png" alt="Mini-game Power Match" width="420"><br><sub>Mencocokkan perkalian berulang dengan bentuk pangkatnya.</sub> | <img src="docs/screenshots/21-jungle-challenge.png" alt="Jungle Challenge" width="420"><br><sub>Tiga level tantangan akhir setelah ketujuh wilayah selesai.</sub> |
| **Hasil posttest** | **Pembahasan posttest** |
| <img src="docs/screenshots/22-posttest-hasil.png" alt="Hasil posttest" width="420"><br><sub>Nilai posttest dibandingkan dengan pretest.</sub> | <img src="docs/screenshots/23-posttest-pembahasan.png" alt="Pembahasan posttest" width="420"><br><sub>Setiap soal dapat dibuka untuk melihat pembahasan Kaciro.</sub> |

### 7.5 Hasil belajar, skor, dan badge

| | |
|:---:|:---:|
| **Rapor penjelajah** | **Grafik per indikator** |
| <img src="docs/screenshots/24-hasil-belajar-rapor.png" alt="Rapor penjelajah" width="420"><br><sub>Identitas, level, nilai pretest 60 → posttest 100 (+40), dan tombol cetak/simpan PDF.</sub> | <img src="docs/screenshots/25-hasil-belajar-grafik.png" alt="Grafik per indikator" width="420"><br><sub>Perbandingan persentase benar pretest dan posttest untuk setiap indikator materi.</sub> |
| **Profil dan statistik** | **Koleksi lencana (badge)** |
| <img src="docs/screenshots/26-profil-level.png" alt="Profil dan statistik" width="420"><br><sub>XP, level, wilayah selesai, nilai latihan, dan nilai pretest/posttest.</sub> | <img src="docs/screenshots/27-profil-lencana.png" alt="Koleksi lencana (badge)" width="420"><br><sub>Lencana yang diperoleh dan yang masih terkunci.</sub> |
| **Riwayat aktivitas** | **Maskot Naru dan Kaciro** |
| <img src="docs/screenshots/28-riwayat-aktivitas.png" alt="Riwayat aktivitas" width="420"><br><sub>Catatan perjalanan belajar yang dapat difilter.</sub> | <img src="docs/screenshots/29-maskot-naru-kaciro.png" alt="Maskot Naru dan Kaciro" width="420"><br><sub>Lembar referensi karakter beserta pose-posenya.</sub> |

### 7.6 Asisten Belajar AI, musik, dan efek suara

| | |
|:---:|:---:|
| **Asisten Belajar: sambutan** | **Asisten Belajar: bimbingan Gemini** |
| <img src="docs/screenshots/31-asisten-sambutan.png" alt="Asisten Belajar: sambutan" width="420"><br><sub>Panel chat dengan Kaciro & Naru, status koneksi Gemini, dan pertanyaan cepat.</sub> | <img src="docs/screenshots/32-asisten-bimbingan-gemini.png" alt="Asisten Belajar: bimbingan Gemini" width="420"><br><sub>Balasan asli Gemini: Kaciro membimbing dengan pertanyaan, tidak langsung memberi jawaban.</sub> |
| **Bubble AI di HP** | **Asisten Belajar di HP** |
| <img src="docs/screenshots/33-bubble-asisten-hp.png" alt="Bubble AI di HP" width="200"><br><sub>Bubble “Ada yang mau ditanyakan? Tanya kita yuk! ✨” selalu tampil di samping tombol asisten.</sub> | <img src="docs/screenshots/34-asisten-hp.png" alt="Asisten Belajar di HP" width="200"><br><sub>Pertanyaan “kenapa 2⁰ = 1?” dijawab dengan mengajak siswa mengamati pola.</sub> |
| **Musik latar dan efek suara** | **Tampilan HP** |
| <img src="docs/screenshots/30-musik-dan-suara.png" alt="Musik latar dan efek suara" width="420"><br><sub>Panel musik (ON/OFF dan volume); tombol speaker mengatur efek suara benar, salah, lencana, dan klik.</sub> | <img src="docs/screenshots/08-camp-hp.png" alt="Tampilan HP" width="200"><br><sub>Navigasi bawah, tombol asisten, dan bubble AI pada layar ponsel.</sub> |

### 7.7 Instalasi aplikasi (PWA)

| | |
|:---:|:---:|
| **Panduan iPhone/iPad** | **Panduan Android** |
| <img src="docs/screenshots/35-panduan-install-iphone.png" alt="Panduan iPhone/iPad" width="200"><br><sub>Bagikan → Tambah ke Layar Utama → Tambah.</sub> | <img src="docs/screenshots/36-panduan-install-android.png" alt="Panduan Android" width="200"><br><sub>Menu ⋮ → Instal aplikasi.</sub> |
| **Panduan Windows/Mac** | **Tawaran install di laptop** |
| <img src="docs/screenshots/37-panduan-install-windows.png" alt="Panduan Windows/Mac" width="420"><br><sub>Ikon Instal di kolom alamat Edge/Chrome, atau Tambahkan ke Dock di Safari.</sub> | <img src="docs/screenshots/40-tawaran-install-laptop.png" alt="Tawaran install di laptop" width="420"><br><sub>Jendela tawaran install yang muncul otomatis di desktop.</sub> |
| **Splash screen** | **Mode offline** |
| <img src="docs/screenshots/38-splash-aplikasi.png" alt="Splash screen" width="200"><br><sub>Tampil saat aplikasi dibuka dari ikon di layar utama.</sub> | <img src="docs/screenshots/39-mode-offline.png" alt="Mode offline" width="420"><br><sub>Pemberitahuan saat offline; materi, latihan, dan game tetap bisa dipakai.</sub> |

## 8. Struktur Folder

```
Aplikasi_JejakSangEksponen/
├── api/                        Backend Python (fungsi serverless Vercel)
│   ├── nilai.py                POST /api/nilai: menilai jawaban
│   ├── pangkat.py              /api/pangkat: perhitungan pangkat eksak untuk Laboratorium
│   ├── status.py               GET /api/status: cek kesehatan backend
│   ├── tutor.py                /api/tutor: Asisten Belajar (Gemini)
│   └── _lib/
│       ├── penilaian.py        Logika penilaian (normalisasi isian, pecahan setara)
│       ├── pangkat.py          Perhitungan pangkat eksak
│       ├── data_soal.py        Kunci soal (dibuat otomatis: npm run py:data)
│       └── tutor/
│           ├── gemini.py           Klien REST Gemini dan penanganan error
│           ├── prompt.py           Instruksi sistem (persona, Cognitive Load, literasi)
│           ├── pedagogi.py         Mesin scaffolding dan soal cerita
│           ├── analisis.py         Pemeriksa jawaban eksak dan detektor miskonsepsi
│           ├── sesi.py             Validasi, riwayat, batas laju
│           ├── rmt.py              Penyusun bagian RMT untuk prompt
│           └── rmt_konfigurasi.py  Ringkasan RMT dari Kinard & Kozulin (2008)
├── backend/dev_server.py       Server Python lokal (port 5328), membaca .env.local
├── src/                        Frontend JavaScript (Next.js)
│   ├── app/                    Halaman: landing, mulai, pretest, camp, peta, wilayah,
│   │                           lab, latihan, game, challenge, posttest, perkembangan, profil;
│   │                           manifest.js (Web App Manifest)
│   ├── components/             characters, scenery, map, region, quiz, lab, games,
│   │                           tutor (Asisten Belajar), pwa (install & offline), layout, ui, results, auth
│   ├── data/                   Materi 7 wilayah, pretest/posttest, bank soal, game, challenge
│   └── lib/                    Logika pangkat, penilaian, gamifikasi, penyimpanan, suara, klien tutor
├── tests/                      Uji Python (backend, Asisten Belajar)
├── scripts/                    Uji browser (Playwright), generator data, Gemini tiruan untuk uji
├── supabase/                   Skema dan seed database (mode akun, opsional)
├── docs/                       Dokumentasi tambahan dan screenshot
├── public/
│   ├── sw.js                   Service worker PWA (salinan offline)
│   ├── icons/                  Ikon aplikasi 192/512, maskable, Apple (npm run pwa:icons)
│   └── pwa/                    Screenshot untuk dialog install
├── .env.example                Contoh konfigurasi tanpa nilai rahasia
├── jalankan.cmd                Menjalankan aplikasi di Windows dengan sekali klik
├── jalankan-dev.cmd            Mode pengembangan di Windows
└── package.json / requirements.txt
```

## 9. Instalasi dan Cara Menjalankan

### Prasyarat

- **Node.js 20 atau lebih baru** (diuji dengan Node.js 26)
- **Python 3.9 atau lebih baru** (diuji dengan Python 3.14). Backend tidak memerlukan `pip install`.
- **API key Google Gemini** (gratis) dari <https://aistudio.google.com/apikey>. Ini hanya dibutuhkan untuk Asisten Belajar;
  fitur lain tetap berjalan tanpa kunci.

### Langkah-langkah

**1. Clone repository dan instal dependency**

```bash
git clone https://github.com/msyabntni/Aplikasi_JejakSangEksponen.git
cd Aplikasi_JejakSangEksponen
npm install
```

**2. Buat file konfigurasi `.env.local`** dari contoh yang tersedia:

```bash
cp .env.example .env.local        # Windows (Command Prompt): copy .env.example .env.local
```

**3. Isi Gemini API key** di `.env.local` (file ini tidak ikut terunggah ke GitHub):

```env
GEMINI_API_KEY=isi_dengan_api_key_anda
```

**4. Jalankan backend Python** (terminal pertama):

```bash
python backend/dev_server.py
```

Server berjalan di `http://127.0.0.1:5328` dan menampilkan `GEMINI_API_KEY: terpasang` jika kunci sudah terbaca.

**5. Jalankan frontend** (terminal kedua):

```bash
npm run dev
```

**6. Buka aplikasi** di <http://localhost:3000>. Semua permintaan `/api/*` otomatis diteruskan ke backend Python.

> **Cara cepat di Windows:** klik dua kali `jalankan.cmd` (mode produksi) atau `jalankan-dev.cmd` (mode pengembangan).
> Skrip ini menginstal dependency dan membuka aplikasi secara otomatis. Skrip memakai Node.js portable di
> `%LOCALAPPDATA%\node-portable\node-v26.13.1-win-x64`, jadi Node.js tidak perlu dipasang ke sistem.

Untuk mode produksi secara manual, gunakan `npm run build` lalu `npm start`.

### Deployment ke Vercel

1. Hubungkan repository ini ke Vercel. Vercel otomatis mengenali Next.js dan fungsi Python di folder `api/`.
2. Buka **Project → Settings → Environment Variables**, tambahkan `GEMINI_API_KEY`, lalu deploy ulang.

Panduan lengkap: [docs/DEPLOY-VERCEL.md](docs/DEPLOY-VERCEL.md) dan [docs/ASISTEN-BELAJAR-GEMINI.md](docs/ASISTEN-BELAJAR-GEMINI.md).
Mode akun Supabase (opsional) dijelaskan di [docs/SUPABASE.md](docs/SUPABASE.md).

## 10. Install Aplikasi di HP, Tablet, dan Laptop

Jejak Sang Eksponen adalah **Progressive Web App (PWA)**. Aplikasi ini tetap bisa dibuka lewat link
<https://jejak-sang-eksponen.vercel.app>, sekaligus bisa **di-install seperti aplikasi biasa** tanpa Play Store
atau App Store. Setelah dipasang, aplikasi dibuka dari **ikon kompas *Jejak Eksponen*** di layar utama, tampil
layar penuh dengan splash screen bertema hutan, dan **tetap bisa dipakai tanpa internet** (kecuali Asisten Belajar AI).

<p align="center"><img src="public/icons/icon-192.png" alt="Ikon aplikasi Jejak Sang Eksponen" width="96"></p>

Cara termudah: **buka websitenya**. Sesaat kemudian muncul jendela **"Pasang Jejak Sang Eksponen"**, lalu tekan
**INSTALL SEKARANG**. Di Android dan Windows, tombol ini langsung memunculkan dialog pemasangan dari browser; di
iPhone/iPad, tombol ini menampilkan petunjuk *Tambah ke Layar Utama*. Jendela ini tidak muncul bila aplikasi sudah
terpasang atau saat siswa mengerjakan pretest/posttest. Jika dipilih *Nanti saja*, jendela tidak muncul lagi sampai
browser dibuka ulang. Tombol **INSTALL APLIKASI** juga selalu tersedia di halaman pembuka dan di jendela Informasi ⓘ.

| Jendela tawaran install di HP | Jendela tawaran install di laptop |
|:---:|:---:|
| <img src="docs/screenshots/03-tawaran-install-hp.png" alt="Tawaran install di HP" width="200"> | <img src="docs/screenshots/40-tawaran-install-laptop.png" alt="Tawaran install di laptop" width="420"> |

| Perangkat | Langkah pemasangan |
|---|---|
| **HP / tablet Android** (Chrome, Edge, Samsung Internet) | Tekan **INSTALL APLIKASI** → **Instal**. Atau menu **⋮** → **Instal aplikasi** / **Tambahkan ke layar utama**. Di Samsung Internet: menu → **Tambahkan halaman ke** → **Layar utama**. |
| **iPhone / iPad** (Safari) | Buka link di **Safari** → ketuk **Bagikan** (kotak dengan panah ke atas) → **Tambah ke Layar Utama** → **Tambah**. iPhone/iPad tidak menyediakan pemasangan satu klik, jadi tombol INSTALL APLIKASI menampilkan langkah ini. |
| **Laptop / komputer Windows** (Edge, Chrome) | Tekan **INSTALL APLIKASI** → **Instal**. Atau klik ikon **Instal** di ujung kanan kolom alamat. Aplikasi muncul di menu Start dan dapat disematkan ke taskbar. |
| **Mac** | Chrome/Edge: sama seperti Windows. Safari 17+: menu **File** → **Tambahkan ke Dock**. |
| **Firefox (desktop)** | Belum mendukung pemasangan aplikasi web; gunakan Edge atau Chrome. Website tetap bisa dipakai lewat link. |

**Yang tersimpan untuk offline:**

- Semua halaman: pembuka, masuk, pretest, camp, peta, 7 wilayah, laboratorium, latihan, 6 mini-game, Jungle Challenge, posttest, hasil belajar, profil, dan riwayat.
- Kode dan font aplikasi, ikon, musik latar, dan efek suara.
- Progres belajar, yang memang tersimpan di perangkat (localStorage).

Penilaian jawaban punya cadangan di browser sehingga tetap berjalan offline. Salinan offline diperbarui otomatis
setiap kali aplikasi dibuka dalam keadaan online.

**Asisten Belajar AI memerlukan internet** karena memanggil Google Gemini. Saat offline, aplikasi menampilkan
pemberitahuan dan status asisten berubah menjadi *"Offline · Asisten Belajar AI memerlukan internet"*.

**Status pengujian per perangkat** (ditulis apa adanya):

| Pengujian | Hasil | Cara diuji |
|---|---|---|
| Kelayakan install (manifest, ikon, service worker) | ✅ 0 kendala | Microsoft Edge (mesin Chromium, sama dengan Chrome di Windows & Android) lewat DevTools Protocol, juga di website online |
| Dialog install satu klik | ✅ event `beforeinstallprompt` terpicu | Microsoft Edge di Windows |
| Semua halaman, navigasi, Lab, musik saat **offline** | ✅ lulus | Edge, jaringan dimatikan (`npm run test:pwa`) |
| Mode aplikasi terpasang (splash, tombol install tersembunyi) | ✅ lulus | Edge, mode *standalone* ditiru |
| Jendela tawaran install muncul otomatis, "Nanti saja", tidak muncul saat pretest/terpasang | ✅ lulus | Edge, ukuran layar HP & laptop |
| Panduan install iPhone, iPad, Android, Windows | ✅ tampil sesuai perangkat | Edge dengan *user agent* & ukuran layar perangkat tersebut |
| Instalasi langsung di HP Android, iPhone, dan iPad fisik | ⏳ **belum diuji di perangkat fisik** | Perlu dicoba langsung oleh pengguna mengikuti tabel di atas |

## 11. Konfigurasi Keamanan API Key

- API key Gemini **hanya dibaca oleh server Python** (`api/_lib/tutor/gemini.py`) melalui variabel lingkungan
  `GEMINI_API_KEY`. Kunci ini **tidak pernah dikirim ke browser** dan tidak ada di kode frontend.
- `.env`, `.env.local`, dan variasinya tercantum di [`.gitignore`](.gitignore), sehingga tidak ikut terunggah ke GitHub.
- Di Vercel, kunci disimpan sebagai *Environment Variable* dan tidak tertulis di kode.
- Endpoint status (`GET /api/tutor`) hanya melaporkan apakah kunci sudah terpasang, tidak pernah nilainya.
- Server membatasi jumlah pesan per alamat IP (bawaan 40 per menit dan 800 per jam) untuk mencegah penyalahgunaan kuota.

Isi [`.env.example`](.env.example) (tanpa nilai rahasia):

```env
# Mode akun (opsional). Kosongkan untuk mode tamu saja.
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=

# Asisten Belajar (Gemini API): hanya dibaca server, tidak pernah dikirim ke browser
GEMINI_API_KEY=
GEMINI_MODEL=                 # opsional, bawaan: gemini-3.5-flash-lite
TUTOR_BATAS_PER_MENIT=        # opsional, bawaan: 40
TUTOR_BATAS_PER_JAM=          # opsional, bawaan: 800
```

> Jangan pernah menuliskan API key asli di README, kode, atau commit. Jika kunci terlanjur tersebar, hapus kunci
> tersebut di Google AI Studio lalu buat kunci baru.

## 12. Pengujian

| Perintah | Yang diuji |
|---|---|
| `npm test` | Unit test JavaScript (Vitest): logika pangkat, penilaian, gamifikasi, penyimpanan, klien tutor |
| `npm run test:py` | Backend Python: penilaian, kesetaraan hasil JavaScript dan Python, Asisten Belajar (analisis, scaffolding, RMT, klien Gemini) |
| `npm run test:e2e` | Alur lengkap di browser (Playwright) |
| `npm run test:journey` | Seluruh perjalanan lewat UI: pretest, 7 wilayah, challenge, posttest |
| `npm run test:games` | Keenam mini-game sampai halaman hasil |
| `npm run test:asisten` | Asisten Belajar di ponsel dan laptop dengan Gemini tiruan (tanpa biaya kuota) |
| `npm run test:pwa` | PWA: manifest dan ikon, kelayakan install (Chromium/Edge), service worker, semua halaman dalam keadaan **offline**, musik offline, splash screen, panduan install per perangkat |
| `npm run test:sql` | Skema, RLS, dan fungsi database di PostgreSQL WASM |

Panduan lengkap: [docs/PENGUJIAN.md](docs/PENGUJIAN.md).

## 13. Pengembangan Proyek

Aplikasi ini dikembangkan sebagai **proyek pembelajaran mata kuliah Algoritma dan Pemrograman** oleh:

**Masya Bantani**
Program Studi Pendidikan Matematika, Fakultas Keguruan dan Ilmu Pendidikan,
Universitas Sultan Ageng Tirtayasa (2026)

Pengembangan memperhatikan tiga landasan: ***Mathematical Literacy***, ***Cognitive Load Theory***, dan
***Rigorous Mathematical Thinking* (RMT)**. Dari sisi algoritma dan pemrograman, proyek ini mencakup:

- Perhitungan pangkat eksak dengan bilangan bulat besar dan pecahan
- Normalisasi dan penilaian jawaban isian
- Aturan buka-kunci wilayah
- Sistem XP yang tidak bertambah ganda
- Mesin keputusan *scaffolding*
- Detektor miskonsepsi berbasis parser ekspresi
- Integrasi API kecerdasan buatan yang aman

## 14. Penutup

Jejak Sang Eksponen diharapkan menjadi media pembelajaran matematika yang interaktif, menyenangkan, dan bermakna.
Siswa tidak hanya menghafal rumus sifat bilangan berpangkat, tetapi juga memahami asal-usulnya, menerapkannya pada
masalah nyata, dan terbiasa berpikir matematis secara cermat bersama Kaciro dan Naru. Ke depannya, aplikasi ini dapat
dikembangkan untuk materi matematika lain dengan pendekatan yang sama.

<div align="center">

**Ikuti Jejaknya, Taklukkan Kekuatan Pangkat!** 🌿

</div>
