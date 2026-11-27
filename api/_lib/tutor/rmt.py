"""
Konfigurasi Rigorous Mathematical Thinking (RMT) — dimuat dari rmt_konfigurasi.py.

Tahapan RMT hanya boleh diisi dari dokumen/ringkasan dosen. Selama status != "AKTIF",
prompt tidak memuat tahapan RMT apa pun dan Gemini diminta tidak mengarang tahapan RMT.
"""

from __future__ import annotations

from . import rmt_konfigurasi


def muat() -> dict:
    return {"status": rmt_konfigurasi.STATUS, "sumber": rmt_konfigurasi.SUMBER, "tahapan": list(rmt_konfigurasi.TAHAPAN)}


def aktif(cfg: dict | None = None) -> bool:
    cfg = cfg if cfg is not None else muat()
    return cfg.get("status") == "AKTIF" and bool(cfg.get("tahapan"))


def bagian_prompt(cfg: dict | None = None) -> str:
    cfg = cfg if cfg is not None else muat()
    if not aktif(cfg):
        return (
            "RMT (Rigorous Mathematical Thinking): dokumen sumber dari dosen BELUM tersedia. "
            "Jangan menyebut, mengarang, atau menamai tahapan RMT apa pun."
        )
    baris = ["RMT (Rigorous Mathematical Thinking) — ikuti tahapan berikut PERSIS sesuai sumber dosen:"]
    for i, t in enumerate(cfg["tahapan"], 1):
        contoh = "; ".join(t.get("contoh_pertanyaan_pemantik", []))
        baris.append(
            f"{i}. {t.get('nama')}: tujuan = {t.get('tujuan_pembelajaran')}; aktivitas siswa = {t.get('aktivitas_siswa')}; "
            f"peran asisten = {t.get('peran_ai')}; contoh pemantik = {contoh}; indikator = {t.get('indikator_keberhasilan')}"
        )
    return "\n".join(baris)
