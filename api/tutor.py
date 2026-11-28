"""
/api/tutor — Asisten Belajar Kaciro & Naru (Gemini API).

GET  → status konfigurasi: {"siap": bool, "model": str, "rmt": str}   (TIDAK pernah memuat API key)
POST → body (lihat src/lib/tutor/client.js):
       {"aksi": "chat"|"petunjuk"|"topik", "pesan", "cepat", "topik", "tingkat", "riwayat", "konteks", "jejak"}
     ← {"balasan": [{"pembicara": "kaciro"|"naru", "teks"}], "topik", "tingkat", "jejak", "mode", "analisis"}
     ← galat: {"error": "<pesan ramah>", "kode": "<kode>", "bisa_diulang": bool}

Alur: validasi → batas laju → mesin pedagogis (eksak) → system instruction → Gemini → bersihkan & periksa jawaban.
"""

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from _lib.http_util import JsonHandler  # noqa: E402
from _lib.tutor import gemini, prompt, rmt, sesi  # noqa: E402
from _lib.tutor.pedagogi import tentukan_langkah  # noqa: E402

def _angka_env(nama: str, bawaan: int) -> int:
    try:
        return max(1, int(os.environ.get(nama, bawaan)))
    except ValueError:
        return bawaan


# per alamat IP; satu kelas di lab sekolah biasanya berbagi satu IP publik, jadi batasnya tidak terlalu ketat
BATAS_LAJU = sesi.PembatasLaju(per_menit=_angka_env("TUTOR_BATAS_PER_MENIT", 40), per_jam=_angka_env("TUTOR_BATAS_PER_JAM", 800))


def status() -> dict:
    return {"siap": gemini.terkonfigurasi(), "model": gemini.model(), "rmt": "aktif" if rmt.aktif() else "menunggu-sumber-dosen"}


def proses(data, ip: str = "lokal") -> tuple[int, dict]:
    """Logika endpoint (dipisah agar mudah diuji). Mengembalikan (status HTTP, body)."""
    try:
        p = sesi.validasi(data)
    except sesi.PermintaanTidakValid as e:
        return 400, {"error": str(e), "kode": "permintaan-tidak-valid", "bisa_diulang": False}
    if not gemini.terkonfigurasi():
        return 503, {
            "error": "Asisten belum terhubung: API key Gemini belum dipasang. Guru/pengembang perlu mengisi GEMINI_API_KEY.",
            "kode": "belum-dikonfigurasi",
            "bisa_diulang": False,
        }
    if not BATAS_LAJU.izinkan(ip):
        return 429, {"error": "Kamu mengirim pesan terlalu cepat. Istirahat sebentar, lalu coba lagi, ya.", "kode": "terlalu-cepat", "bisa_diulang": True}

    langkah = tentukan_langkah(p.aksi, p.pesan, p.tingkat, p.jejak, p.cepat, p.riwayat)
    topik = p.topik or (p.konteks["topikSaran"] if p.cepat == "materi-ini" or not p.riwayat else None)
    sistem = prompt.susun(konteks=p.konteks, topik=topik, langkah=langkah)
    contents = sesi.susun_contents(p.riwayat, sesi.pesan_siswa(p))

    try:
        teks, _pemakaian = gemini.hasilkan(sistem, contents)
        balasan = sesi.bersihkan_balasan(teks)
        if balasan and langkah.jawaban_dirahasiakan and sesi.membocorkan(balasan, langkah.jawaban_dirahasiakan):
            # coba sekali lagi dengan penegasan; bila tetap bocor, jawaban dipakai apa adanya
            teks, _pemakaian = gemini.hasilkan(
                sistem + "\n- PENTING: jawaban sebelumnya menyebutkan hasil akhir. Ulangi TANPA menyebutkan hasil akhir; beri petunjuk saja.",
                contents,
            )
            balasan = sesi.bersihkan_balasan(teks) or balasan
    except gemini.GeminiError as e:
        return e.status, {"error": e.pesan, "kode": e.kode, "bisa_diulang": e.bisa_diulang}
    if not balasan:
        return 502, {"error": "Gemini belum memberikan jawaban. Coba kirim lagi, ya.", "kode": "jawaban-kosong", "bisa_diulang": True}

    return 200, {
        "balasan": balasan,
        "topik": topik,
        "tingkat": langkah.tingkat,
        "jejak": langkah.jejak.ke_dict(),
        "mode": langkah.mode,
        "analisis": langkah.analisis,
    }


def ip_klien(h) -> str:
    """Alamat IP pengirim (untuk batas laju). Fungsi biasa agar juga bisa dipanggil dari backend/dev_server.py."""
    fwd = h.headers.get("x-forwarded-for") or h.headers.get("x-real-ip") or ""
    return fwd.split(",")[0].strip() or (h.client_address[0] if getattr(h, "client_address", None) else "lokal")


class handler(JsonHandler):  # noqa: N801 - nama wajib untuk Vercel
    def do_GET(self):  # noqa: N802
        self.kirim(200, status())

    def do_POST(self):  # noqa: N802
        try:
            data = self.baca_json()
        except ValueError as e:
            return self.kirim(400, {"error": str(e), "kode": "permintaan-tidak-valid", "bisa_diulang": False})
        kode, body = proses(data, ip_klien(self))
        self.kirim(kode, body)
