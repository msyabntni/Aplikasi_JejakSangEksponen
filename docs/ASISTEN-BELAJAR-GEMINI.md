# Asisten Belajar Kaciro & Naru — Gemini API

Fitur chatbot pembimbing belajar di aplikasi Jejak Sang Eksponen. Tombolnya berupa lingkaran hijau bergambar
kepala **Kaciro** dan **Naru** di pojok kanan bawah setiap halaman aplikasi (muncul setelah pretest selesai,
disembunyikan saat siswa mengerjakan pretest/posttest).

- **Kaciro** (kancil berkacamata): menjelaskan konsep, rumus, dan langkah penyelesaian secara bertahap.
- **Naru** (monyet penjelajah): menyapa, menyemangati, dan memberi arahan.

---

## 1. Cara kerja

```
Browser (React)                       Server (Python, api/tutor.py)                          Google
───────────────                       ───────────────────────────────                        ──────
AsistenBelajar.jsx ── POST /api/tutor ─▶ 1. validasi pesan (kosong, panjang, format)
  pesan siswa, riwayat (≤ 8),          2. batas laju per IP
  halaman/wilayah yang dibuka,          3. ANALISIS EKSAK (analisis.py): periksa "2^3 × 2^2 = 2^6"
  tingkat petunjuk, catatan sesi           → benar/salah + miskonsepsi
  (TANPA nama/kelas siswa)              4. MESIN PEDAGOGIS (pedagogi.py): pilih langkah mengajar
                                           (tingkat petunjuk 1–5, kembali ke konsep dasar, dst.)
                                        5. system instruction (prompt.py) ──────────────────▶ Gemini API
                                        6. bersihkan jawaban JSON, cegah bocoran jawaban akhir ◀─ generateContent
  ◀── {balasan: [{pembicara, teks}]} ──
```

API key **hanya** dibaca server dari variabel lingkungan `GEMINI_API_KEY`. Tidak ada di kode, tidak dikirim ke
browser, tidak dicetak di log, dan tidak muncul di pesan error. Endpoint `GET /api/tutor` hanya mengembalikan
`{"siap": true/false, "model": "...", "rmt": "..."}`.

- Endpoint Gemini: `POST https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent`
  dengan header `x-goog-api-key` (dokumentasi resmi Google AI).
- Model bawaan: `gemini-3.5-flash-lite` (stabil, cepat, hemat). Bisa diganti lewat `GEMINI_MODEL`.
- Keluaran terstruktur JSON (`responseMimeType: application/json` + skema), thinking `MINIMAL`.

## 2. Memasang API key

### Di komputer sendiri
1. Buat API key di https://aistudio.google.com/apikey
2. Buka file **`.env.local`** di folder proyek (nama diawali titik). Isi baris:
   ```
   GEMINI_API_KEY=tempel_key_di_sini
   ```
   tanpa tanda kutip dan tanpa spasi. File ini sudah diabaikan git (`.gitignore`), jadi tidak ikut ke GitHub.
3. **Tutup lalu jalankan ulang** `jalankan.cmd` (backend Python membaca `.env.local` saat mulai).
   Jendela "Backend Python" akan menampilkan `GEMINI_API_KEY: terpasang`.

### Di Vercel (website online)
1. Buka https://vercel.com → proyek **jejak-sang-eksponen** → **Settings** → **Environment Variables**.
2. Tambahkan: Key = `GEMINI_API_KEY`, Value = API key Anda, Environments = **Production** (dan Preview bila perlu). Simpan.
3. Buka tab **Deployments** → titik tiga pada deployment terbaru → **Redeploy** (variabel baru hanya berlaku setelah deploy ulang).
4. Buka website, tekan tombol Kaciro & Naru → status di header harus "Terhubung ke Gemini · siap membantu".

Variabel opsional: `GEMINI_MODEL`, `TUTOR_BATAS_PER_MENIT` (bawaan 40), `TUTOR_BATAS_PER_JAM` (bawaan 800).

### Catatan biaya & privasi
- Gemini API punya tingkat gratis dengan batas pemakaian; bila batas tercapai, siswa melihat pesan
  "Batas penggunaan Gemini sedang tercapai…" (bisa dicoba lagi).
- Menurut ketentuan Google, data pada **tingkat gratis dapat dipakai untuk meningkatkan produk Google**
  (tingkat berbayar tidak). Karena itu aplikasi **tidak mengirim nama, kelas, atau identitas siswa** ke Gemini.
  Ingatkan siswa agar tidak menuliskan data pribadi di chat.

## 3. Pesan error yang dilihat siswa

| Kondisi | Pesan | Tombol "Coba lagi" |
|---|---|---|
| API key belum dipasang | "Asisten belum terhubung ke Gemini…" (juga di header panel) | – |
| API key salah/diblokir | "API key Gemini ditolak…" | – |
| Kuota/batas tercapai (429) | "Batas penggunaan Gemini sedang tercapai…" | ✔ |
| Gemini sibuk (5xx) — server sudah mencoba ulang 1× | "Layanan Gemini sedang sibuk…" | ✔ |
| Koneksi internet putus / waktu habis | "Tidak dapat terhubung…" / "terlalu lama berpikir…" | ✔ |
| Pesan terlalu cepat (batas laju) | "Kamu mengirim pesan terlalu cepat…" | ✔ |
| Pesan kosong / > 500 karakter | ditolak sebelum dikirim | – |

## 4. Pedagogi yang dijalankan kode (bukan hanya prompt)

| Aturan | Implementasi |
|---|---|
| Scaffolding 5 tingkat (pemantik → konsep → strategi → contoh terbimbing → penjelasan lengkap) | `pedagogi.py`, tingkat naik satu per satu saat minta petunjuk/bingung/salah |
| Tidak langsung memberi jawaban akhir | nilai akhir dihitung eksak lalu **dilarang** muncul sebelum tingkat 4; bila Gemini tetap menyebutkannya, server meminta ulang 1× (`sesi.membocorkan`) |
| Analisis kesalahan & miskonsepsi | `analisis.py`: aᵐ×aⁿ=aᵐˣⁿ, basis ikut dikali, aᵐ:aⁿ=aᵐ/ⁿ, (aᵐ)ⁿ=aᵐ⁺ⁿ, 2³=6, a⁰=0, a⁻ⁿ negatif |
| Kesulitan berulang → kembali ke konsep dasar | miskonsepsi sama ≥ 2× atau salah 3× beruntun |
| Jawaban benar → refleksi + tantangan | minta alasan, soal sedikit lebih sulit |
| Cognitive Load (intrinsic/extraneous/germane), literasi matematis | aturan di `prompt.py` + batas panjang gelembung |
| Konteks halaman | wilayah/halaman yang sedang dibuka dikirim (tanpa identitas siswa) |
| Memori percakapan | 8 pesan terakhir + catatan sesi (`jejak`) selama sesi browser |

**RMT (Rigorous Mathematical Thinking): aktif.** Sumber: Kinard, J. T. & Kozulin, A. (2008). *Rigorous Mathematical
Thinking: Conceptual Formation in the Mathematics Classroom*. Cambridge University Press. `api/_lib/tutor/rmt_konfigurasi.py`
memuat 3 fase dan 6 langkah proses RMT persis dari hlm. 122–123, kriteria mediasi (hlm. 77–81), fungsi kognitif Tabel 4.1
(hlm. 86–88), dan 6 konsep inti (hlm. 120). Setiap giliran, `rmt.fokus_giliran()` menambahkan penekanan langkah RMT sesuai
mode pedagogis (`MODE_KE_TAHAP`). Pemetaan ini dan contoh pertanyaan pemantik adalah **penerapan aplikasi**, bukan kutipan
buku, dan ditandai demikian di berkasnya. Gemini dilarang menambah tahap atau teori RMT di luar isi tersebut.

## 5. Pengujian

```
python -m unittest tests.test_tutor -v        # backend: analisis, pedagogi, validasi, klien Gemini (Gemini ditiru)
npm test                                      # frontend: konteks, validasi, klien
# uji browser HP & laptop tanpa biaya (Gemini tiruan):
python scripts/gemini-tiruan.py 5399
#   (jendela lain) set GEMINI_API_BASE=http://127.0.0.1:5399/v1beta & set GEMINI_API_KEY=kunci-tiruan-e2e-123 & python backend/dev_server.py
#   (jendela lain) npm start  → lalu:
E2E_CHANNEL=msedge npm run test:asisten
```

## 6. Berkas

| Berkas | Fungsi |
|---|---|
| `api/tutor.py` | Endpoint `/api/tutor` (GET status, POST chat) |
| `api/_lib/tutor/gemini.py` | Klien REST Gemini + pemetaan error |
| `api/_lib/tutor/prompt.py` | System instruction (persona, aturan mengajar, pengetahuan materi) |
| `api/_lib/tutor/pedagogi.py` | Mesin keputusan scaffolding |
| `api/_lib/tutor/analisis.py` | Pemeriksa eksak & detektor miskonsepsi |
| `api/_lib/tutor/sesi.py` | Validasi, riwayat, pembersihan jawaban, batas laju |
| `api/_lib/tutor/rmt.py`, `rmt_konfigurasi.py` | Konfigurasi RMT dari Kinard & Kozulin (2008) dan fokus per giliran |
| `backend/dev_server.py` | Server Python lokal; kini membaca `.env.local` |
| `src/components/tutor/AsistenBelajar.jsx` | Tombol melayang + panel chat |
| `src/lib/tutor/client.js`, `konteks.js`, `topik.js` | Klien API, konteks halaman, daftar topik |
| `tests/test_tutor.py`, `src/lib/tutor/tutor.test.js`, `scripts/asisten-e2e.mjs`, `scripts/gemini-tiruan.py` | Pengujian |
