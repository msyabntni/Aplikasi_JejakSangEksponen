"""
Klien Gemini API (REST resmi, pustaka standar Python).

- Endpoint : POST {GEMINI_API_BASE}/models/{GEMINI_MODEL}:generateContent
- Auth     : header x-goog-api-key (API key HANYA dibaca dari environment, tidak pernah dikirim ke browser/log)
- Keluaran : JSON terstruktur {"balasan": [{"pembicara", "teks"}]}

Variabel lingkungan:
  GEMINI_API_KEY   (wajib)  — API key Gemini
  GEMINI_MODEL     (opsional, bawaan "gemini-3.5-flash-lite")
  GEMINI_API_BASE  (opsional, untuk pengujian dengan server tiruan)
"""

from __future__ import annotations

import json
import os
import socket
import time
import urllib.error
import urllib.request

MODEL_BAWAAN = "gemini-3.5-flash-lite"
BASE_BAWAAN = "https://generativelanguage.googleapis.com/v1beta"
BATAS_WAKTU = 20  # detik per percobaan

SKEMA = {
    "type": "object",
    "properties": {
        "balasan": {
            "type": "array",
            "minItems": 1,
            "maxItems": 3,
            "items": {
                "type": "object",
                "properties": {
                    "pembicara": {"type": "string", "enum": ["kaciro", "naru"]},
                    "teks": {"type": "string"},
                },
                "required": ["pembicara", "teks"],
            },
        }
    },
    "required": ["balasan"],
}


class GeminiError(Exception):
    """Kesalahan yang aman ditampilkan ke siswa (tanpa detail rahasia)."""

    def __init__(self, kode: str, pesan: str, status: int = 502, bisa_diulang: bool = True):
        super().__init__(pesan)
        self.kode, self.pesan, self.status, self.bisa_diulang = kode, pesan, status, bisa_diulang


def kunci() -> str:
    return (os.environ.get("GEMINI_API_KEY") or "").strip().strip('"').strip("'")


def model() -> str:
    return (os.environ.get("GEMINI_MODEL") or "").strip() or MODEL_BAWAAN


def terkonfigurasi() -> bool:
    return bool(kunci())


def _badan(system: str, contents: list, maks_token: int, lengkap: bool) -> dict:
    cfg = {"maxOutputTokens": maks_token, "responseMimeType": "application/json"}
    if lengkap:
        cfg["responseJsonSchema"] = SKEMA
        cfg["thinkingConfig"] = {"thinkingLevel": "MINIMAL"}
    return {"systemInstruction": {"parts": [{"text": system}]}, "contents": contents, "generationConfig": cfg}


def _kirim(url: str, badan: dict, timeout: float) -> dict:
    data = json.dumps(badan, ensure_ascii=False).encode("utf-8")
    req = urllib.request.Request(url, data=data, method="POST", headers={"Content-Type": "application/json", "x-goog-api-key": kunci()})
    with urllib.request.urlopen(req, timeout=timeout) as res:
        mentah = res.read().decode("utf-8", errors="replace").strip()
    return json.loads(mentah or "{}")


def _pesan_galat(e: urllib.error.HTTPError) -> str:
    try:
        return str(json.loads(e.read().decode("utf-8", errors="replace")).get("error", {}).get("message", ""))
    except Exception:  # noqa: BLE001 - isi galat tidak selalu JSON
        return ""
    finally:
        e.close()


def hasilkan(system: str, contents: list, maks_token: int = 1024) -> tuple[str, dict]:
    """Memanggil Gemini. Mengembalikan (teks jawaban, usageMetadata). Melempar GeminiError."""
    if not terkonfigurasi():
        raise GeminiError(
            "belum-dikonfigurasi",
            "Asisten belum terhubung: API key Gemini belum dipasang. Guru/pengembang perlu mengisi GEMINI_API_KEY.",
            503,
            False,
        )
    base = (os.environ.get("GEMINI_API_BASE") or BASE_BAWAAN).rstrip("/")
    url = f"{base}/models/{model()}:generateContent"
    lengkap = True
    percobaan = 0
    while True:
        percobaan += 1
        try:
            jawab = _kirim(url, _badan(system, contents, maks_token, lengkap), BATAS_WAKTU)
            break
        except urllib.error.HTTPError as e:
            info = _pesan_galat(e).lower()
            if e.code == 400 and lengkap and ("schema" in info or "thinking" in info or "unknown name" in info):
                lengkap = False  # model tidak mendukung salah satu opsi: ulangi dengan konfigurasi minimal
                continue
            if e.code in (500, 502, 503, 504) and percobaan < 2:
                time.sleep(1.0)
                continue
            if e.code in (401, 403) or (e.code == 400 and "api key" in info):
                raise GeminiError("kunci-tidak-valid", "API key Gemini ditolak (tidak valid, kedaluwarsa, atau diblokir). Periksa GEMINI_API_KEY.", 502, False) from None
            if e.code == 404:
                raise GeminiError("model-tidak-ditemukan", f"Model Gemini \"{model()}\" tidak tersedia. Periksa GEMINI_MODEL.", 502, False) from None
            if e.code == 429:
                raise GeminiError("kuota-habis", "Batas penggunaan Gemini sedang tercapai. Tunggu sebentar, lalu coba lagi.", 429, True) from None
            if e.code in (500, 502, 503, 504):
                raise GeminiError("layanan-sibuk", "Layanan Gemini sedang sibuk. Coba lagi sebentar lagi, ya.", 503, True) from None
            raise GeminiError("permintaan-ditolak", "Permintaan ke Gemini ditolak. Coba tulis ulang pertanyaanmu.", 502, True) from None
        except (socket.timeout, TimeoutError):
            raise GeminiError("waktu-habis", "Gemini terlalu lama menjawab. Coba kirim lagi, ya.", 504, True) from None
        except urllib.error.URLError as e:
            if isinstance(e.reason, (socket.timeout, TimeoutError)):
                raise GeminiError("waktu-habis", "Gemini terlalu lama menjawab. Coba kirim lagi, ya.", 504, True) from None
            raise GeminiError("koneksi-gagal", "Server tidak dapat terhubung ke Gemini. Periksa koneksi internet, lalu coba lagi.", 502, True) from None
        except json.JSONDecodeError:
            raise GeminiError("jawaban-rusak", "Jawaban Gemini tidak terbaca. Coba kirim lagi, ya.", 502, True) from None

    if (jawab.get("promptFeedback") or {}).get("blockReason"):
        raise GeminiError("diblokir", "Pesan ini tidak bisa diproses. Coba tanyakan dengan kalimat lain tentang bilangan berpangkat.", 422, False)
    kandidat = (jawab.get("candidates") or [{}])[0]
    bagian = ((kandidat.get("content") or {}).get("parts")) or []
    teks = "".join(p.get("text", "") for p in bagian if isinstance(p, dict) and not p.get("thought"))
    if not teks.strip():
        alasan = kandidat.get("finishReason", "")
        if alasan in ("SAFETY", "PROHIBITED_CONTENT", "BLOCKLIST", "SPII"):
            raise GeminiError("diblokir", "Pesan ini tidak bisa diproses. Coba tanyakan dengan kalimat lain tentang bilangan berpangkat.", 422, False)
        raise GeminiError("jawaban-kosong", "Gemini belum memberikan jawaban. Coba kirim lagi, ya.", 502, True)
    return teks, jawab.get("usageMetadata") or {}
