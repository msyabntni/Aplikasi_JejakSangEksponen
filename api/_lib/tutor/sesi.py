"""
Validasi permintaan, pengelolaan riwayat percakapan, pembersihan jawaban AI, dan batas laju.
"""

from __future__ import annotations

import json
import re
import threading
import time
from collections import deque
from dataclasses import dataclass

from .pedagogi import MODE_CEPAT, Jejak
from .prompt import TOPIK

AKSI = ("chat", "petunjuk", "topik")
PERAN = ("siswa", "kaciro", "naru")
BATAS_PESAN = 500
BATAS_RIWAYAT = 8
BATAS_TEKS_RIWAYAT = 600
BATAS_GELEMBUNG = 1200
MAKS_GELEMBUNG = 3


class PermintaanTidakValid(ValueError):
    pass


@dataclass
class Permintaan:
    aksi: str
    pesan: str
    cepat: str | None
    topik: str | None
    tingkat: int
    riwayat: list[dict]
    konteks: dict
    jejak: Jejak


def _teks(v, batas: int) -> str:
    return v.strip()[:batas] if isinstance(v, str) else ""


def validasi(data) -> Permintaan:
    if not isinstance(data, dict):
        raise PermintaanTidakValid("Format permintaan tidak valid.")
    aksi = data.get("aksi", "chat")
    if aksi not in AKSI:
        raise PermintaanTidakValid("Aksi tidak dikenal.")
    pesan = data.get("pesan", "")
    if not isinstance(pesan, str):
        raise PermintaanTidakValid("Pesan harus berupa teks.")
    pesan = pesan.strip()
    if aksi == "chat" and not pesan:
        raise PermintaanTidakValid("Tulis pertanyaanmu dulu, ya.")
    if len(pesan) > BATAS_PESAN:
        raise PermintaanTidakValid(f"Pesanmu terlalu panjang (maks. {BATAS_PESAN} karakter).")
    cepat = data.get("cepat")
    cepat = cepat if cepat in MODE_CEPAT else None
    topik = data.get("topik")
    topik = topik if topik in TOPIK else None
    if aksi == "topik" and not topik:
        raise PermintaanTidakValid("Topik tidak dikenal.")
    tingkat = data.get("tingkat", 0)
    tingkat = max(0, min(int(tingkat), 5)) if isinstance(tingkat, (int, float)) and not isinstance(tingkat, bool) else 0

    riwayat = []
    r = data.get("riwayat", [])
    if isinstance(r, list):
        for m in r[-BATAS_RIWAYAT:]:
            if isinstance(m, dict) and m.get("peran") in PERAN:
                t = _teks(m.get("teks"), BATAS_TEKS_RIWAYAT)
                if t:
                    riwayat.append({"peran": m["peran"], "teks": t})

    k = data.get("konteks") if isinstance(data.get("konteks"), dict) else {}
    w = k.get("wilayah") if isinstance(k.get("wilayah"), dict) else None
    konteks = {
        "label": _teks(k.get("label"), 80),
        "topikSaran": k.get("topikSaran") if k.get("topikSaran") in TOPIK else None,
        "wilayah": {"kode": _teks(w.get("kode"), 4), "nama": _teks(w.get("nama"), 40), "judul": _teks(w.get("judul"), 90)} if w else None,
    }
    return Permintaan(aksi, pesan, cepat, topik, tingkat, riwayat, konteks, Jejak.dari(data.get("jejak")))


def pesan_siswa(p: Permintaan) -> str:
    if p.aksi == "petunjuk":
        return "Minta petunjuk, dong."
    if p.aksi == "topik":
        return f"Aku mau belajar: {TOPIK[p.topik]}"
    return p.pesan


def susun_contents(riwayat: list[dict], pesan_sekarang: str) -> list[dict]:
    """Riwayat → format Gemini (user/model), menggabungkan giliran berurutan dengan peran sama."""
    hasil: list[dict] = []

    def tambah(role: str, teks: str):
        if hasil and hasil[-1]["role"] == role:
            hasil[-1]["parts"][0]["text"] += "\n" + teks
        else:
            hasil.append({"role": role, "parts": [{"text": teks}]})

    for m in riwayat:
        if m["peran"] == "siswa":
            tambah("user", m["teks"])
        else:
            tambah("model", f"{'Kaciro' if m['peran'] == 'kaciro' else 'Naru'}: {m['teks']}")
    tambah("user", pesan_sekarang)
    if hasil[0]["role"] != "user":
        hasil.insert(0, {"role": "user", "parts": [{"text": "(Siswa membuka Asisten Belajar.)"}]})
    return hasil


def _rapikan(teks: str) -> str:
    t = teks.replace("**", "").replace("__", "")
    t = re.sub(r"^\s*#+\s*", "", t, flags=re.M)
    t = re.sub(r"\$+", "", t)
    t = t.replace("\\times", "×").replace("\\cdot", "×").replace("\\div", ":")
    t = re.sub(r"\n{3,}", "\n\n", t)
    return t.strip()[:BATAS_GELEMBUNG]


def bersihkan_balasan(teks_ai: str) -> list[dict]:
    """JSON dari Gemini → daftar gelembung aman. Bila bukan JSON valid, seluruh teks dianggap ucapan Kaciro."""
    data = None
    t = teks_ai.strip()
    t = re.sub(r"^```(?:json)?\s*|\s*```$", "", t)
    try:
        data = json.loads(t)
    except json.JSONDecodeError:
        m = re.search(r"\{.*\}", t, re.S)
        if m:
            try:
                data = json.loads(m.group(0))
            except json.JSONDecodeError:
                data = None
    hasil = []
    if isinstance(data, dict) and isinstance(data.get("balasan"), list):
        for b in data["balasan"]:
            if isinstance(b, dict) and isinstance(b.get("teks"), str) and b["teks"].strip():
                hasil.append({"pembicara": "naru" if b.get("pembicara") == "naru" else "kaciro", "teks": _rapikan(b["teks"])})
    elif t and not t.startswith("{"):
        hasil.append({"pembicara": "kaciro", "teks": _rapikan(t)})
    return hasil[:MAKS_GELEMBUNG]


def membocorkan(balasan: list[dict], rahasia: list[str]) -> bool:
    """True bila jawaban akhir yang seharusnya dirahasiakan disebutkan sebagai hasil (mis. '= 32', 'hasilnya 32')."""
    semua = " ".join(b["teks"] for b in balasan)
    for v in rahasia:
        if re.search(rf"(=|adalah|hasilnya|jawabannya|jadi)\s*{re.escape(v)}(?![\d^/])", semua, re.I):
            return True
    return False


class PembatasLaju:
    """Batas laju sederhana per alamat IP (best effort: tiap instance serverless punya memorinya sendiri)."""

    def __init__(self, per_menit: int = 10, per_jam: int = 120):
        self.per_menit, self.per_jam = per_menit, per_jam
        self._log: dict[str, deque] = {}
        self._kunci = threading.Lock()

    def izinkan(self, ip: str) -> bool:
        kini = time.monotonic()
        with self._kunci:
            q = self._log.setdefault(ip, deque())
            while q and kini - q[0] > 3600:
                q.popleft()
            semenit = sum(1 for t in q if kini - t <= 60)
            if semenit >= self.per_menit or len(q) >= self.per_jam:
                return False
            q.append(kini)
            if len(self._log) > 5000:  # cegah memori membengkak
                self._log.clear()
            return True
