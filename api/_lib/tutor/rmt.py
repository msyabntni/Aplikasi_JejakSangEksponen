"""
Rigorous Mathematical Thinking (RMT) — dimuat dari rmt_konfigurasi.py (sumber: Kinard & Kozulin, 2008).

Tahapan RMT hanya boleh berasal dari sumber yang tercantum di rmt_konfigurasi.py. Selama status != "AKTIF",
prompt tidak memuat tahapan RMT apa pun dan Gemini diminta tidak mengarang tahapan RMT.
"""

from __future__ import annotations

from . import rmt_konfigurasi as k


def muat() -> dict:
    return {"status": k.STATUS, "sumber": k.SUMBER, "tahapan": list(k.TAHAPAN)}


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
    baris = [
        f"RMT (Rigorous Mathematical Thinking) — sumber: {cfg['sumber']}",
        "Proses RMT terdiri dari 3 fase dan 6 langkah berikut (tidak kaku-linear; pakai yang sesuai kebutuhan siswa). "
        "Jika siswa bertanya tentang RMT, jelaskan HANYA isi berikut; jangan menambah tahap atau teori lain.",
    ]
    fase_terakhir = None
    for t in cfg["tahapan"]:
        if t["fase"] != fase_terakhir:
            baris.append(t["fase"])
            fase_terakhir = t["fase"]
        baris.append(
            f"  [{t['id']}] {t['nama']} — tujuan: {t['tujuan_pembelajaran']} Aktivitas siswa: {t['aktivitas_siswa']} "
            f"Peran asisten: {t['peran_ai']} Indikator: {t['indikator_keberhasilan']}"
        )
    baris.append("Mediasi (Mediated Learning Experience): " + " ".join(k.KRITERIA_MEDIASI))
    baris.append("Fungsi kognitif (tindakan berpikir) yang dikembangkan: " + "; ".join(f"{n}: {v}" for n, v in k.FUNGSI_KOGNITIF.items()) + ".")
    baris.append(f"Konsep inti matematika: {k.KONSEP_INTI}. Alat khusus matematika: {k.ALAT_KHUSUS_MATEMATIKA}.")
    baris.append(k.RIGOR + " " + k.AKTIVITAS_BELAJAR)
    baris.append(
        "Cara menerapkan: Kaciro bertindak sebagai MEDIATOR, bukan pemberi jawaban jadi; minta siswa memberi BUKTI LOGIS "
        "('kenapa kamu yakin?'); sesekali ajak siswa menamai tindakan berpikirnya dengan bahasa sederhana "
        "(mis. 'tadi kamu sedang membandingkan'). Tetap satu langkah per giliran (Cognitive Load)."
    )
    return "\n".join(baris)


def fokus_giliran(mode: str, cfg: dict | None = None) -> str:
    """Penekanan langkah RMT untuk mode pedagogis giliran ini ('' bila tidak ada)."""
    cfg = cfg if cfg is not None else muat()
    if not aktif(cfg):
        return ""
    ids = k.MODE_KE_TAHAP.get(mode, [])
    peta = {t["id"]: t for t in cfg["tahapan"]}
    bagian = []
    for i in ids:
        t = peta.get(i)
        if t:
            contoh = t["contoh_pertanyaan_pemantik"][0]
            bagian.append(f"[{i}] {t['nama']} (peran: {t['peran_ai']} Contoh pemantik: \"{contoh}\")")
    if not bagian:
        return ""
    return "FOKUS RMT GILIRAN INI: " + " | ".join(bagian) + ". Sesuaikan contoh dengan soal/topik siswa."
