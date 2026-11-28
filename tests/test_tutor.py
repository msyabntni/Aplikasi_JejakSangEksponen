"""
Uji unit Asisten Belajar (backend Python): analisis eksak, mesin pedagogis, validasi, klien Gemini.
Gemini DITIRU dengan server HTTP lokal (tanpa biaya, tanpa API key asli).

    python -m unittest tests.test_tutor -v
"""

from __future__ import annotations

import json
import os
import sys
import threading
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "api"))

from _lib.tutor import gemini, prompt, sesi  # noqa: E402
from _lib.tutor.analisis import ekspresi_ditanya, evaluasi, normalisasi, periksa_pernyataan  # noqa: E402
from _lib.tutor.pedagogi import Jejak, tentukan_langkah  # noqa: E402

import importlib.util  # noqa: E402

_spec = importlib.util.spec_from_file_location("api_tutor", ROOT / "api" / "tutor.py")
api_tutor = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(api_tutor)


class UjiAnalisis(unittest.TestCase):
    def test_normalisasi_superskrip_dan_operator(self):
        self.assertEqual(normalisasi("2³ × 2²").replace(" ", ""), "2^3×2^2")
        self.assertEqual(normalisasi("2⁻³").replace(" ", ""), "2^-3")
        self.assertEqual(normalisasi("3 x 3 ÷ 3").replace(" ", ""), "3×3:3")

    def test_evaluasi_eksak(self):
        self.assertEqual(evaluasi("2^3 × 2^2"), 32)
        self.assertEqual(str(evaluasi("2^-3")), "1/8")
        self.assertEqual(evaluasi("(-2)^4"), 16)
        self.assertEqual(evaluasi("-2^4"), -16)
        self.assertEqual(evaluasi("7^0"), 1)
        self.assertIsNone(evaluasi("0^0"))  # tidak terdefinisi
        self.assertIsNone(evaluasi("a^2"))
        self.assertIsNone(evaluasi("2^999"))  # di luar jangkauan aman

    def cek(self, teks):
        return [(p.benar, p.miskonsepsi) for p in periksa_pernyataan(teks)]

    def test_pernyataan_benar(self):
        self.assertEqual(self.cek("2³ × 2² = 2⁵"), [(True, [])])
        self.assertEqual(self.cek("jadi 3^2 x 3^3 = 3^5 = 243 kan?"), [(True, []), (True, [])])
        self.assertEqual(self.cek("2^-3 = 1/8"), [(True, [])])

    def test_miskonsepsi(self):
        self.assertEqual(self.cek("2^3 × 2^2 = 2^6"), [(False, ["kali-pangkat-dikali"])])
        self.assertEqual(self.cek("2^3 × 2^2 = 4^5"), [(False, ["kali-basis-dikali"])])
        self.assertEqual(self.cek("5^6 : 5^2 = 5^3"), [(False, ["bagi-pangkat-dibagi"])])
        self.assertEqual(self.cek("(2^3)^2 = 2^5"), [(False, ["pangkat-pangkat-dijumlah"])])
        self.assertEqual(self.cek("2^3 = 6"), [(False, ["pangkat-dikali-basis"])])
        self.assertEqual(self.cek("7^0 = 0"), [(False, ["pangkat-nol-nol"])])
        self.assertEqual(self.cek("2^-3 = -8"), [(False, ["pangkat-negatif-negatif"])])

    def test_ekspresi_ditanya(self):
        self.assertEqual(ekspresi_ditanya("berapa 2^3 × 2^2?"), ("2^3×2^2", "32"))
        self.assertEqual(ekspresi_ditanya("aku bingung 3² × 3³"), ("3^2×3^3", "243"))
        self.assertIsNone(ekspresi_ditanya("halo naru"))
        self.assertIsNone(ekspresi_ditanya("2^3 = 8"))


class UjiPedagogi(unittest.TestCase):
    def test_salah_menaikkan_tingkat_dan_merahasiakan_jawaban(self):
        l = tentukan_langkah("chat", "2^3 × 2^2 = 2^6", 0, Jejak())
        self.assertEqual((l.mode, l.tingkat), ("jawaban-salah", 1))
        self.assertIn("32", l.jawaban_dirahasiakan)
        self.assertTrue(any("miskonsepsi" in f.lower() for f in l.fakta))

    def test_miskonsepsi_berulang_kembali_ke_dasar(self):
        j = Jejak()
        l1 = tentukan_langkah("chat", "2^3 × 2^2 = 2^6", 0, j)
        l2 = tentukan_langkah("chat", "3^2 × 3^4 = 3^8", l1.tingkat, l1.jejak)
        self.assertEqual(l2.mode, "kembali-ke-dasar")
        self.assertGreaterEqual(l2.tingkat, 4)
        self.assertEqual(l2.jawaban_dirahasiakan, [])  # tingkat ≥ 4 boleh penjelasan lengkap

    def test_benar_reset_tingkat_dan_tantangan(self):
        l = tentukan_langkah("chat", "2^3 × 2^2 = 2^5", 3, Jejak(salah_beruntun=2))
        self.assertEqual((l.mode, l.tingkat, l.jejak.salah_beruntun), ("jawaban-benar", 0, 0))
        self.assertTrue(any("ALASAN" in i for i in l.instruksi))

    def test_pertanyaan_mengapa_bukan_jawaban(self):
        l = tentukan_langkah("chat", "kenapa 5^0 = 1? bukannya 0?", 0, Jejak())
        self.assertEqual((l.mode, l.jejak.benar_beruntun), ("tanya-alasan", 0))
        self.assertTrue(any("BERTANYA" in i for i in l.instruksi))
        # jawaban yang ditanyakan konfirmasinya tetap diperiksa sebagai jawaban
        self.assertEqual(tentukan_langkah("chat", "2^-3 = -8 kan?", 0, Jejak()).mode, "jawaban-salah")

    def test_soal_cerita_dimulai_dari_yang_diketahui(self):
        soal = "Sebuah amoeba membelah diri menjadi 2 setiap 30 menit. Mula-mula ada 5 amoeba. Berapa banyak amoeba setelah 3 jam? aku bingung"
        l = tentukan_langkah("chat", soal, 0, Jejak())
        self.assertEqual(l.mode, "soal-cerita")
        self.assertTrue(any("DIKETAHUI" in i and "JANGAN menghitung" in i for i in l.instruksi))
        self.assertFalse(tentukan_langkah("chat", "berapa 2^3 × 2^2?", 0, Jejak()).mode == "soal-cerita")

    def test_soal_cerita_lanjut_tahap_berikutnya_dan_tafsir_hasil(self):
        riwayat = [{"peran": "siswa", "teks": "Sebuah amoeba membelah diri menjadi 2 setiap 30 menit. Mula-mula ada 5 amoeba. Berapa banyak amoeba setelah 3 jam?"}, {"peran": "kaciro", "teks": "Apa yang diketahui?"}]
        l = tentukan_langkah("chat", "mula-mula 5, membelah 2 tiap 30 menit", 1, Jejak(), riwayat=riwayat)
        self.assertTrue(any("tahap literasi" in i for i in l.instruksi))
        l = tentukan_langkah("chat", "5 × 2^6 = 320", 1, Jejak(), riwayat=riwayat)
        self.assertEqual(l.mode, "jawaban-benar")
        self.assertTrue(any("MENAFSIRKAN" in i and "KEWAJARAN" in i for i in l.instruksi))

    def test_soal_cerita_tetap_diingat_walau_riwayat_terpotong(self):
        soal = "Sebuah amoeba membelah diri menjadi 2 setiap 30 menit. Mula-mula ada 5 amoeba. Berapa banyak amoeba setelah 3 jam?"
        l = tentukan_langkah("chat", soal, 0, Jejak())
        j = Jejak.dari(l.jejak.ke_dict())  # bolak-balik lewat klien
        for _ in range(3):
            j = tentukan_langkah("chat", "oke lanjut", 1, j, riwayat=[]).jejak
        l = tentukan_langkah("chat", "5 × 2^6 = 320", 1, j, riwayat=[])  # riwayat tidak lagi memuat soal
        self.assertTrue(any("MENAFSIRKAN" in i for i in l.instruksi))
        self.assertEqual(tentukan_langkah("topik", "", 0, l.jejak).jejak.cerita, 0)

    def test_petunjuk_naik_bertahap_tidak_melompat(self):
        t = 0
        for harap in (1, 2, 3, 4, 5, 5):
            t = tentukan_langkah("petunjuk", "", t, Jejak()).tingkat
            self.assertEqual(t, harap)

    def test_minta_jawaban_langsung_tidak_langsung_diberi(self):
        l = tentukan_langkah("chat", "kasih jawabannya aja 2^4 × 2^3", 0, Jejak())
        self.assertEqual(l.tingkat, 1)
        self.assertIn("128", l.jawaban_dirahasiakan)
        self.assertTrue(any("jawaban langsung" in i for i in l.instruksi))

    def test_pertanyaan_cepat(self):
        self.assertEqual(tentukan_langkah("chat", "Aku ingin latihan soal.", 2, Jejak(), "latihan").mode, "latihan")
        self.assertEqual(tentukan_langkah("chat", "x", 0, Jejak(), "sifat").mode, "ikhtisar-sifat")

    def test_jejak_dari_klien_divalidasi(self):
        j = Jejak.dari({"salah_beruntun": 999, "petunjuk": "x", "miskonsepsi": {"palsu": 5, "kali-pangkat-dikali": 2}})
        self.assertEqual((j.salah_beruntun, j.petunjuk, j.miskonsepsi), (99, 0, {"kali-pangkat-dikali": 2}))


class UjiPromptDanSesi(unittest.TestCase):
    def test_prompt_memuat_peran_konteks_dan_rmt_tidak_dikarang(self):
        l = tentukan_langkah("chat", "berapa 2^3 × 2^2?", 0, Jejak())
        s = prompt.susun(konteks={"label": "Wilayah 02", "wilayah": {"kode": "02", "nama": "MULTIPLICATION VALLEY", "judul": "Perkalian"}}, topik="perkalian", langkah=l)
        for kata in ("KACIRO", "NARU", "Wilayah 02", "Cognitive Load", "Literasi matematis", "JANGAN menyebutkan hasil akhir (32)", "Kinard", "Fase I", "FOKUS RMT GILIRAN INI: [I-2]"):
            self.assertIn(kata, s)

    def test_rmt_lengkap_dari_sumber_dan_tidak_dikarang(self):
        from _lib.tutor import rmt, rmt_konfigurasi as k
        self.assertTrue(rmt.aktif())
        self.assertEqual([t["id"] for t in k.TAHAPAN], ["I-1", "I-2", "II-1", "II-2", "II-3", "III-1"])
        wajib = ("fase", "nama", "halaman", "tujuan_pembelajaran", "aktivitas_siswa", "peran_ai", "contoh_pertanyaan_pemantik", "indikator_keberhasilan")
        for t in k.TAHAPAN:
            self.assertTrue(all(t.get(f) for f in wajib), t["id"])
        ids = {t["id"] for t in k.TAHAPAN}
        for mode, tahap in k.MODE_KE_TAHAP.items():
            self.assertTrue(set(tahap) <= ids, mode)
        s = rmt.bagian_prompt()
        self.assertIn("jangan menambah tahap", s)
        self.assertEqual(rmt.fokus_giliran("percakapan"), "")
        self.assertIn("[III-1]", rmt.fokus_giliran("jawaban-benar"))
        self.assertIn("BELUM tersedia", rmt.bagian_prompt({"status": "MENUNGGU", "tahapan": []}))

    def test_validasi(self):
        with self.assertRaises(sesi.PermintaanTidakValid):
            sesi.validasi({"aksi": "chat", "pesan": "   "})
        with self.assertRaises(sesi.PermintaanTidakValid):
            sesi.validasi({"aksi": "chat", "pesan": "a" * 501})
        with self.assertRaises(sesi.PermintaanTidakValid):
            sesi.validasi({"aksi": "hapus"})
        p = sesi.validasi({"aksi": "chat", "pesan": " hai ", "riwayat": [{"peran": "admin", "teks": "x"}] + [{"peran": "siswa", "teks": str(i)} for i in range(20)], "tingkat": 99})
        self.assertEqual((p.pesan, p.tingkat, len(p.riwayat)), ("hai", 5, sesi.BATAS_RIWAYAT))

    def test_susun_contents_bergantian(self):
        c = sesi.susun_contents([{"peran": "naru", "teks": "Halo"}, {"peran": "kaciro", "teks": "Coba"}, {"peran": "siswa", "teks": "oke"}], "2^3?")
        self.assertEqual([x["role"] for x in c], ["user", "model", "user"])
        self.assertIn("Naru: Halo\nKaciro: Coba", c[1]["parts"][0]["text"])
        self.assertEqual(c[-1]["parts"][0]["text"], "oke\n2^3?")

    def test_bersihkan_balasan(self):
        b = sesi.bersihkan_balasan('```json\n{"balasan":[{"pembicara":"naru","teks":"**Hore!**"},{"pembicara":"x","teks":"$2^3$ \\\\times 2"},{"pembicara":"kaciro","teks":""}]}\n```')
        self.assertEqual(b, [{"pembicara": "naru", "teks": "Hore!"}, {"pembicara": "kaciro", "teks": "2^3 × 2"}])
        self.assertEqual(sesi.bersihkan_balasan("teks biasa"), [{"pembicara": "kaciro", "teks": "teks biasa"}])

    def test_deteksi_bocoran(self):
        self.assertTrue(sesi.membocorkan([{"teks": "Jadi hasilnya 32."}], ["32"]))
        self.assertFalse(sesi.membocorkan([{"teks": "Coba hitung 2^5, berapa?"}], ["32"]))
        self.assertFalse(sesi.membocorkan([{"teks": "= 320"}], ["32"]))

    def test_batas_laju(self):
        b = sesi.PembatasLaju(per_menit=2)
        self.assertEqual([b.izinkan("1.1.1.1") for _ in range(3)], [True, True, False])
        self.assertTrue(b.izinkan("2.2.2.2"))


# ── Gemini tiruan ────────────────────────────────────────────────────────────
class _GeminiTiruan(BaseHTTPRequestHandler):
    terakhir: dict = {}
    mode = "ok"

    def do_POST(self):  # noqa: N802
        badan = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        _GeminiTiruan.terakhir = {"path": self.path, "kunci": self.headers.get("x-goog-api-key"), "badan": badan}
        kode, isi = 200, {"candidates": [{"content": {"parts": [{"text": json.dumps({"balasan": [{"pembicara": "naru", "teks": "Semangat!"}, {"pembicara": "kaciro", "teks": "Basisnya sama atau tidak?"}]})}]}, "finishReason": "STOP"}]}
        m = _GeminiTiruan.mode
        if m in ("401", "404", "429", "503"):
            kode, isi = int(m), {"error": {"code": int(m), "message": "tiruan"}}
        elif m == "skema":
            if "responseJsonSchema" in badan["generationConfig"]:
                kode, isi = 400, {"error": {"code": 400, "message": "Unknown name \"responseJsonSchema\""}}
        elif m == "blokir":
            isi = {"promptFeedback": {"blockReason": "SAFETY"}}
        elif m == "bocor":
            isi["candidates"][0]["content"]["parts"][0]["text"] = json.dumps({"balasan": [{"pembicara": "kaciro", "teks": "Jadi hasilnya 32."}]})
        body = json.dumps(isi).encode()
        self.send_response(kode)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *a):
        pass


class UjiKlienGemini(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = ThreadingHTTPServer(("127.0.0.1", 0), _GeminiTiruan)
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()
        cls.env = {k: os.environ.get(k) for k in ("GEMINI_API_KEY", "GEMINI_API_BASE", "GEMINI_MODEL")}
        os.environ["GEMINI_API_BASE"] = f"http://127.0.0.1:{cls.server.server_port}/v1beta"
        os.environ["GEMINI_API_KEY"] = "kunci-uji-rahasia"
        os.environ.pop("GEMINI_MODEL", None)

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        for k, v in cls.env.items():
            if v is None:
                os.environ.pop(k, None)
            else:
                os.environ[k] = v

    def setUp(self):
        _GeminiTiruan.mode = "ok"
        api_tutor.BATAS_LAJU = sesi.PembatasLaju(per_menit=1000, per_jam=10000)

    def kirim(self, **body):
        return api_tutor.proses({"aksi": "chat", "pesan": "berapa 2^3 × 2^2?", **body})

    def test_permintaan_resmi_dan_balasan_dua_maskot(self):
        kode, body = self.kirim(konteks={"label": "Wilayah 02", "topikSaran": "perkalian"})
        self.assertEqual(kode, 200)
        self.assertEqual([b["pembicara"] for b in body["balasan"]], ["naru", "kaciro"])
        t = _GeminiTiruan.terakhir
        self.assertEqual(t["path"], "/v1beta/models/gemini-3.5-flash-lite:generateContent")
        self.assertEqual(t["kunci"], "kunci-uji-rahasia")  # lewat header, bukan URL
        self.assertNotIn("kunci-uji-rahasia", json.dumps(body))
        self.assertEqual(t["badan"]["generationConfig"]["responseMimeType"], "application/json")
        self.assertIn("KACIRO", t["badan"]["systemInstruction"]["parts"][0]["text"])
        self.assertEqual(body["topik"], "perkalian")

    def test_galat_dipetakan_ke_pesan_ramah_tanpa_rahasia(self):
        for mode, kode_harap, kode_galat, ulang in (("401", 502, "kunci-tidak-valid", False), ("404", 502, "model-tidak-ditemukan", False), ("429", 429, "kuota-habis", True), ("503", 503, "layanan-sibuk", True), ("blokir", 422, "diblokir", False)):
            _GeminiTiruan.mode = mode
            kode, body = self.kirim()
            self.assertEqual((kode, body["kode"], body["bisa_diulang"]), (kode_harap, kode_galat, ulang), mode)
            self.assertNotIn("kunci-uji-rahasia", json.dumps(body))

    def test_model_tanpa_dukungan_skema_diulang_dengan_konfigurasi_minimal(self):
        _GeminiTiruan.mode = "skema"
        kode, body = self.kirim()
        self.assertEqual(kode, 200)
        self.assertNotIn("responseJsonSchema", _GeminiTiruan.terakhir["badan"]["generationConfig"])

    def test_bocoran_jawaban_dicoba_ulang(self):
        _GeminiTiruan.mode = "bocor"
        kode, body = self.kirim()
        self.assertEqual(kode, 200)
        self.assertIn("PENTING", _GeminiTiruan.terakhir["badan"]["systemInstruction"]["parts"][0]["text"])

    def test_tanpa_api_key(self):
        os.environ["GEMINI_API_KEY"] = ""
        try:
            kode, body = self.kirim()
            self.assertEqual((kode, body["kode"]), (503, "belum-dikonfigurasi"))
            self.assertFalse(api_tutor.status()["siap"])
        finally:
            os.environ["GEMINI_API_KEY"] = "kunci-uji-rahasia"

    def test_status_tidak_membocorkan_kunci(self):
        s = api_tutor.status()
        self.assertTrue(s["siap"])
        self.assertNotIn("kunci-uji-rahasia", json.dumps(s))


if __name__ == "__main__":
    unittest.main()
