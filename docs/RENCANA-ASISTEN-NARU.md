# Rencana Integrasi — Asisten Belajar Kaciro & Naru

> **Pembaruan 27 Nov 2026:** atas permintaan pengguna, mesin AI diganti dari DeepSeek ke **Gemini API**
> (`GEMINI_API_KEY`). Implementasi & panduan terbaru: [ASISTEN-BELAJAR-GEMINI.md](ASISTEN-BELAJAR-GEMINI.md).
> Bagian tentang DeepSeek di bawah disimpan sebagai riwayat audit/rencana awal.
> **Pembaruan 28 Nov 2026:** RMT kini aktif berdasarkan Kinard & Kozulin (2008). Lihat `api/_lib/tutor/rmt_konfigurasi.py`.

Status:
- **FASE 1 selesai** (audit + rencana).
- **UI chatbot selesai dengan MOCK SEMENTARA** (27 Nov 2026, atas permintaan pengguna, didahulukan sebelum backend):
  tombol melayang Kaciro & Naru, panel chat, sapaan pembuka dua maskot, pertanyaan cepat, gelembung berbeda
  untuk siswa/Kaciro/Naru, indikator berpikir, riwayat sesi, konteks halaman/wilayah.
  Mock ditandai jelas (`ASISTEN_PAKAI_MOCK` di `src/lib/tutor/client.js`, label "mode contoh" di UI).
- Berikutnya: FASE 2 (backend `api/tutor.py` + DeepSeek) mengikuti kontrak di `src/lib/tutor/client.js`.

Pembagian peran maskot (keputusan pengguna):
- **Kaciro** (kancil berkacamata) — menjelaskan konsep & langkah penyelesaian secara bertahap.
- **Naru** (monyet penjelajah) — menyapa, menyemangati, memberi arahan.
Backend mengembalikan `balasan: [{ pembicara: "kaciro" | "naru", teks }]`.

---

## 1. Hasil audit project

| Aspek | Temuan | Dampak untuk AI Tutor |
|---|---|---|
| Frontend | Next.js 16 (App Router) + React 19, JavaScript, Tailwind 4, framer-motion, lucide-react | UI tutor dibuat sebagai komponen React biasa, tanpa pustaka chat tambahan |
| Backend | Python **pustaka standar saja** di `api/*.py` (fungsi serverless Vercel, kelas `handler` turunan `BaseHTTPRequestHandler`), utilitas di `api/_lib/`, server lokal `backend/dev_server.py` (port 5328) yang otomatis memuat setiap `api/*.py` | Endpoint tutor cukup ditambah sebagai `api/tutor.py`; langsung jalan di Vercel **dan** lokal tanpa mengubah dev server |
| Penghubung FE↔BE | `src/lib/api.js` (fetch + timeout + cadangan di browser); `next.config.mjs` meneruskan `/api/*` ke Python saat lokal | Pola yang sama dipakai untuk klien tutor |
| Matematika eksak | `api/_lib/pangkat.py` (pecahan eksak, 0⁰/0⁻ⁿ tak terdefinisi), `api/_lib/penilaian.py`, padanan JS di `src/lib/math/` | **Kunci keakuratan**: jawaban latihan dihitung Python, bukan ditebak AI |
| Data belajar siswa | `ProgressProvider` (localStorage, versi 2): progres 7 wilayah, bagian materi yang dibaca, nilai misi, pretest/posttest **per indikator** (`perkalian`, `pembagian`, `nol`, `negatif`, …), riwayat aktivitas | Tutor bisa *context-aware* tanpa mengirim identitas siswa |
| Materi | 7 wilayah: pengertian, perkalian, pembagian, pangkat dari pangkat, pangkat nol, pangkat negatif, gabungan; tiap wilayah 7 bagian (Pembuka…Rangkuman) | **Catatan:** "pangkat dari perkalian (ab)ⁿ" dan "pangkat dari pembagian (a/b)ⁿ" yang diminta untuk basis pengetahuan **belum ada** di materi aplikasi. Tutor akan mendukungnya, materi tidak diubah |
| Keamanan rahasia | `.gitignore` sudah mengabaikan `.env`, `.env.local`, dll.; `.env.example` ada tanpa nilai rahasia | Cukup tambah `DEEPSEEK_API_KEY=` kosong di `.env.example` |
| Deploy | Vercel (auto-deploy dari `main`), belum ada `vercel.json` | Perlu `vercel.json` kecil untuk `maxDuration` fungsi tutor |
| Pengujian | vitest (24), Python unittest (17), Playwright E2E (e2e 75, journey 38, games 10, music 20, sfx 24), audit maskot | Ditambah uji unit Python tutor + E2E UI tutor dengan **API tiruan** (tanpa biaya) |
| RMT | Tidak ada dokumen/konfigurasi RMT di project | **Menunggu dokumen dari dosen** — lihat §6 |

### Fakta DeepSeek API (dibaca dari dokumentasi resmi api-docs.deepseek.com, 27 Nov 2026)
- Endpoint: `POST https://api.deepseek.com/chat/completions`, header `Authorization: Bearer <key>` (format kompatibel OpenAI).
- Model: `deepseek-flash` (murah, cepat) dan `deepseek-v4-pro`; keduanya punya mode *thinking* (default **aktif**) yang bisa dimatikan dengan `"thinking": {"type": "disabled"}`.
- Harga `deepseek-flash` per 1 juta token (jam sibuk / di luar jam sibuk): input $0,30 / $0,15 · output $1,20 / $0,60 · input cache-hit $0,006 / $0,003.
- Kode error penting: 400/422 (format/parameter), 401 (API key salah), **402 (saldo habis)**, 429 (terlalu cepat/konkurensi), 500/503 (server sibuk).
- Saat antrean ramai, respons non-stream bisa diawali baris kosong (keep-alive) — parser harus tahan.
- **API ini berbayar (prabayar), tidak gratis tanpa batas.** Saldo prabayar sekaligus menjadi batas biaya keras: bila habis, API mengembalikan 402 dan aplikasi menampilkan pesan ramah.

### Fakta Vercel (dokumentasi resmi)
- Paket Hobby + Fluid compute: durasi fungsi default & maksimum 300 detik → aman untuk panggilan AI.
- Streaming untuk kelas `handler` Python tidak dijamin di dokumentasi → versi pertama **tanpa streaming**, memakai indikator "Naru sedang berpikir…".

---

## 2. Prinsip desain: "AI untuk bahasa, kode untuk pedagogi & matematika"

Agar Cognitive Load Theory, scaffolding, dan RMT **benar-benar tercermin dalam perilaku** (bukan hanya ditulis di system prompt), keputusan pedagogis diambil oleh **kode Python yang dapat diuji**, lalu model bahasa hanya diminta *menyampaikan* langkah itu dengan gaya Naru.

```
Siswa ──pesan──▶ UI Naru (React)
                   │  status sesi terstruktur (topik, soal aktif, tingkat bantuan, catatan kesalahan)
                   ▼
            api/tutor.py  (Python)
   1. validasi      : pesan kosong/terlalu panjang/di luar batas → tolak dengan ramah
   2. analisis      : jawaban siswa dicek EKSAK oleh pangkat.py → benar / salah + jenis kesalahan
   3. detektor      : pola miskonsepsi (mis. aᵐ×aⁿ = aᵐˣⁿ, 2³ = 6, a⁰ = 0, a⁻ⁿ negatif)
   4. pengatur      : memilih LANGKAH PEDAGOGIS berikutnya (tingkat scaffolding 1–5,
      pedagogi        tahap RMT, tahap literasi matematis, batas panjang jawaban)
   5. prompt        : system prompt Naru + instruksi langkah ini + konteks ringkas
   6. DeepSeek      : deepseek-flash, thinking dimatikan, max_tokens kecil, timeout
   7. validasi      : jawaban AI terlalu panjang? membocorkan jawaban akhir padahal
      respons         tingkat bantuan < 5? → potong / minta ulang sekali / pakai cadangan
                   ▼
            balasan + status sesi baru + catatan analitik
```

Keuntungan untuk tugas Algoritma & Pemrograman: setiap aturan (kapan memberi petunjuk, kapan turun ke konsep dasar, kapan memberi soal lebih sulit) berupa **algoritma eksplisit** yang bisa ditunjukkan, diuji unit, dan dipertanggungjawabkan.

---

## 3. Rancangan berkas

### Backend (Python, tanpa dependensi baru)
| Berkas | Fungsi |
|---|---|
| `api/tutor.py` | Endpoint `POST /api/tutor` (aksi: `chat`, `petunjuk`, `contoh`, `latihan`, `ringkasan`); hanya mengatur alur |
| `api/_lib/tutor/deepseek.py` | Klien DeepSeek (urllib): kunci dari `os.environ["DEEPSEEK_API_KEY"]`, timeout, 1× coba ulang untuk 429/503, pemetaan error → pesan Indonesia, toleran baris keep-alive |
| `api/_lib/tutor/prompt.py` | System prompt Naru (persona, aturan CLT, aturan matematika) + penyusun instruksi per giliran |
| `api/_lib/tutor/pedagogi.py` | Mesin keputusan: tingkat scaffolding 1–5, aturan adaptif (benar → naik tantangan; salah → pertanyaan pemantik; salah berulang → kembali ke konsep dasar; minta jawaban langsung → tetap bertahap) |
| `api/_lib/tutor/analisis.py` | Pemeriksa jawaban eksak + klasifikasi kesalahan (konsep / prosedur / hitung) + detektor miskonsepsi |
| `api/_lib/tutor/generator.py` | Pembuat soal latihan & contoh per topik dan tingkat kesulitan, termasuk soal cerita literasi matematis — **jawaban dihitung Python** |
| `api/_lib/tutor/rmt.py` + `rmt_config.json` | Memuat pemetaan RMT yang dapat dikonfigurasi (§6) |
| `api/_lib/tutor/sesi.py` | Validasi & pemangkasan status sesi: maks. N giliran terakhir, ringkasan terstruktur menggantikan riwayat panjang |
| `vercel.json` | `maxDuration` untuk `api/tutor.py` |
| `tests/test_tutor.py` | Uji unit (DeepSeek **ditiru**, tanpa biaya) |

### Frontend (JavaScript)
| Berkas | Fungsi |
|---|---|
| `src/components/tutor/AsistenBelajar.jsx` | ✅ Tombol melayang (kepala Kaciro & Naru) + panel chat: adegan pembuka dua maskot besar, sapaan bergantian, "Mau bertanya tentang apa hari ini?", 5 pertanyaan cepat, pilihan topik, gelembung siswa/Kaciro/Naru, indikator berpikir, Petunjuk, Percakapan baru |
| `src/lib/tutor/client.js` | ✅ Kontrak API + validasi pesan + pertanyaan cepat + saklar mock |
| `src/lib/tutor/mock.js` | ✅ MOCK SEMENTARA (dihapus setelah backend siap) |
| `src/lib/tutor/konteks.js`, `topik.js` | ✅ Konteks halaman/wilayah (tanpa identitas siswa), 9 topik |
| `src/lib/tutor/tutor.test.js`, `scripts/asisten-e2e.mjs` | ✅ Uji unit & uji browser HP/laptop |
| Ringkasan belajar + log analitik | ⏳ Fase 5 |
| Perubahan kecil | ✅ Dipasang di `AppShell` (hanya setelah pretest; disembunyikan saat mengerjakan pretest/posttest), ruang bawah konten agar tombol tidak menutupi footer |

---

## 4. Pemetaan fitur yang diminta → cara implementasi

| Fitur | Implementasi |
|---|---|
| Smart chat | DeepSeek memahami bahasa sehari-hari; pesan maks. ±500 karakter |
| Context-aware | Dikirim: wilayah & bagian materi yang sedang dibuka, indikator pretest yang lemah. **Tidak dikirim:** nama, kelas, atau identitas siswa |
| Error analysis | `analisis.py` (eksak) → jenis kesalahan diberikan ke AI sebagai fakta, bukan tebakan AI |
| Hint system (5 tingkat) | 1 pertanyaan pemantik → 2 petunjuk konsep → 3 petunjuk strategi → 4 contoh terbimbing → 5 penjelasan lengkap + soal serupa. Tingkat naik bila siswa meminta petunjuk/salah lagi, turun/reset saat berhasil |
| Example generator & practice mode | `generator.py` membuat soal; AI hanya membahasakan |
| Misconception detection | Aturan pola jawaban (dicatat & diklarifikasi) |
| Conversation memory | Status terstruktur + maks. ±8 pesan terakhir (hemat token) |
| Smart response / CLT | Batas panjang per tingkat; satu konsep & satu instruksi per pesan; format notasi pangkat rapi (superskrip) |
| Literasi matematis | Soal cerita dibimbing per tahap: diketahui → ditanya → model → strategi → hitung → tafsirkan → cek kewajaran |
| Learning summary | Dihitung dari log sesi (topik, petunjuk, kesalahan, latihan benar/salah) + dibahasakan AI |
| Di luar materi | Dialihkan dengan sopan kembali ke bilangan berpangkat |
| API gagal / tanpa API key | Pesan ramah; petunjuk bertingkat dan latihan tetap jalan dari templat lokal (mode tanpa AI) |

---

## 5. Keamanan & pengendalian biaya
- API key hanya di environment server (`.env.local` lokal, Environment Variables di Vercel). Tidak pernah ada di kode React, tidak di repo.
- Validasi input: tipe, panjang pesan, panjang status sesi, jumlah giliran per sesi.
- `max_tokens` kecil (±350–600), thinking dimatikan, riwayat dipangkas → perkiraan ±Rp20 per giliran pada harga jam sibuk (≈ 2.500 token input + 400 token output). Perkiraan, bukan jaminan.
- Batas laju per sesi di server serverless bersifat *best effort* (memori tiap instance terpisah); batas biaya keras = saldo prabayar DeepSeek.

## 6. RMT — menunggu sumber dosen
Tidak ada dokumen RMT di project. Sesuai aturan, **tahapan RMT tidak akan dikarang.** Fase 5 menyiapkan `rmt_config.json` dengan kolom: tahap, tujuan pembelajaran, aktivitas siswa, peran AI, contoh pertanyaan pemantik, indikator keberhasilan — semua bertanda `MENUNGGU SUMBER DOSEN` sampai ringkasan/dokumen dari dosen diberikan, lalu diisi persis dari sumber tersebut.

## 7. Analitik pembelajaran (dibedakan dengan jelas)
| Jenis data | Contoh | Sumber |
|---|---|---|
| Data interaksi chatbot | jumlah pesan, topik, jumlah petunjuk | log sesi tutor |
| Indikator perilaku belajar | kesalahan berulang, miskonsepsi, latihan diselesaikan | analisis.py |
| Hasil penilaian literasi matematis | — | pretest/posttest / instrumen penelitian, **bukan** chatbot |
| Cognitive Load | — | instrumen penelitian (angket), **bukan** chatbot |

Data disimpan minimal di perangkat siswa (mode lokal); tanpa identitas ke DeepSeek.

## 8. Fase berikutnya
| Fase | Isi | Butuh dari pengguna |
|---|---|---|
| 2 | Backend `api/tutor.py` + klien DeepSeek + validasi + error handling + uji dengan API tiruan | — (API key boleh menyusul) |
| 3 | System prompt pedagogis Naru | — |
| 4 | UI chat + tombol melayang | ✅ selesai dengan mock (perlu disambungkan ke backend) |
| 5 | Scaffolding, CLT, literasi, RMT, miskonsepsi, generator | **Dokumen/ringkasan RMT dari dosen** |
| 6 | 12 skenario uji wajib (dengan API asli bila key tersedia) | **DEEPSEEK_API_KEY** diisi sendiri di `.env.local` & Vercel |
| 7 | Dokumentasi + panduan | — |
