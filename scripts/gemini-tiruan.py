"""
Server Gemini TIRUAN untuk pengujian otomatis (tanpa biaya, tanpa API key asli).

Meniru endpoint resmi  POST /v1beta/models/{model}:generateContent  dan menjawab dengan JSON
{"balasan": [...]} yang mengikuti MODE dari system instruction (hasil mesin pedagogis).

Pakai (lihat scripts/asisten-e2e.mjs):
    python scripts/gemini-tiruan.py 5399
    GEMINI_API_BASE=http://127.0.0.1:5399/v1beta GEMINI_API_KEY=kunci-tiruan python backend/dev_server.py

Kata kunci khusus di pesan siswa:
    #gagalsekali  → permintaan pertama untuk pesan itu gagal 503 (dua kali, termasuk percobaan ulang server), berikutnya berhasil
    #kuota        → 429 RESOURCE_EXHAUSTED
"""

import json
import re
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

KUNCI_HARAP = "kunci-tiruan-e2e-123"
gagal_tercatat: dict[str, int] = {}

JAWABAN = {
    "pengenalan-topik": [("naru", "Siap! Kita jelajahi topik ini bersama!"), ("kaciro", "Coba amati 2^3 × 2^2. Apakah basis kedua bilangan itu sama?")],
    "ikhtisar-sifat": [("naru", "Wah, ada banyak sifat yang bisa kita jelajahi!"), ("kaciro", "1. a^m × a^n = a^{m+n}\n2. a^m : a^n = a^{m−n}\n3. (a^m)^n = a^{m×n}\nMau mulai dari sifat nomor 1?")],
    "materi-halaman": [("naru", "Ayo kita bahas materi yang sedang kamu buka!"), ("kaciro", "Pada perkalian basis sama, misalnya 3^2 × 3^3, coba tulis dulu sebagai perkalian berulang. Ada berapa angka 3?")],
    "latihan": [("naru", "Ayo, tunjukkan kemampuanmu!"), ("kaciro", "Soal latihan: 2^4 × 2^3 = 2^… ? Kirim jawabanmu, ya.")],
    "jawaban-salah": [("naru", "Hampir! Jangan menyerah."), ("kaciro", "Coba cek lagi pangkatnya. Pada perkalian basis sama, pangkatnya diapakan?")],
    "jawaban-benar": [("naru", "Hebat, kamu benar!"), ("kaciro", "Mengapa pangkatnya dijumlahkan? Coba jelaskan dengan kata-katamu.")],
    "petunjuk": [("kaciro", "Petunjuk: tulis 2^3 dan 2^2 sebagai perkalian berulang, lalu hitung banyak angka 2.")],
}


class Tiruan(BaseHTTPRequestHandler):
    def _kirim(self, kode, isi):
        body = json.dumps(isi).encode()
        self.send_response(kode)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self):  # noqa: N802
        if not re.fullmatch(r"/v1beta/models/[\w.\-]+:generateContent", self.path):
            return self._kirim(404, {"error": {"code": 404, "message": "not found", "status": "NOT_FOUND"}})
        if self.headers.get("x-goog-api-key") != KUNCI_HARAP:
            return self._kirim(401, {"error": {"code": 401, "message": "API key not valid", "status": "UNAUTHENTICATED"}})
        badan = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        sistem = badan["systemInstruction"]["parts"][0]["text"]
        pesan = badan["contents"][-1]["parts"][0]["text"]
        if "#kuota" in pesan:
            return self._kirim(429, {"error": {"code": 429, "message": "quota", "status": "RESOURCE_EXHAUSTED"}})
        if "#gagalsekali" in pesan:
            n = gagal_tercatat.get(pesan, 0)
            gagal_tercatat[pesan] = n + 1
            if n < 2:
                return self._kirim(503, {"error": {"code": 503, "message": "overloaded", "status": "UNAVAILABLE"}})
        mode = (re.search(r"MODE: ([\w-]+)", sistem) or [None, "percakapan"])[1]
        isi = JAWABAN.get(mode, [("naru", "Pertanyaan bagus!"), ("kaciro", "Mari kita lihat bersama. Apa yang diketahui dari soal ini?")])
        teks = json.dumps({"balasan": [{"pembicara": p, "teks": t} for p, t in isi]}, ensure_ascii=False)
        self._kirim(200, {"candidates": [{"content": {"role": "model", "parts": [{"text": teks}]}, "finishReason": "STOP"}], "usageMetadata": {"totalTokenCount": 100}})

    def log_message(self, *a):
        pass


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 5399
    print(f"Gemini tiruan di http://127.0.0.1:{port}/v1beta", flush=True)
    ThreadingHTTPServer(("127.0.0.1", port), Tiruan).serve_forever()
