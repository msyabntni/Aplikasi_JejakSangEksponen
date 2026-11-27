"""
Analisis jawaban siswa secara EKSAK (bukan tebakan AI).

1. Menormalkan notasi: 2³ → 2^3, × x * · → ×, ÷ / : → :, − → -.
2. Mengevaluasi ekspresi bilangan berpangkat dengan pecahan eksak (Fraction).
3. Memeriksa pernyataan siswa berbentuk "ruas kiri = ruas kanan" → benar / salah.
4. Mendeteksi miskonsepsi umum materi kelas VIII berdasarkan BENTUK jawabannya.

Hasilnya diberikan ke Gemini sebagai FAKTA, sehingga umpan balik matematikanya tidak bergantung pada
kemampuan berhitung model bahasa.
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from fractions import Fraction

PANGKAT_MAKS = 60
NILAI_MAKS = 10**40

_SUP = str.maketrans("⁰¹²³⁴⁵⁶⁷⁸⁹⁻", "0123456789-")
_SUP_RUN = re.compile(r"([⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+)")


def normalisasi(teks: str) -> str:
    """Menyeragamkan notasi matematika yang diketik siswa."""
    t = teks.replace("−", "-").replace("–", "-")
    t = _SUP_RUN.sub(lambda m: "^" + (m.group(1).translate(_SUP) if len(m.group(1)) == 1 else "(" + m.group(1).translate(_SUP) + ")"), t)
    t = re.sub(r"\^\((-?\d+)\)", r"^\1", t)
    t = re.sub(r"\^\{(-?\d+)\}", r"^\1", t)
    t = re.sub(r"(?<=[\d)\s])[x×*·](?=[\s\d(])", "×", t)
    t = t.replace("÷", ":").replace("/", ":")
    return t


class _GagalEvaluasi(ValueError):
    pass


class _Pengurai:
    """Pengurai rekursif kecil: ekspresi := faktor ((×|:) faktor)*,  faktor := -faktor | dasar (^ eksponen)?"""

    def __init__(self, teks: str):
        self.token = re.findall(r"\d+|[()×:^\-]", teks.replace(" ", ""))
        if "".join(self.token) != teks.replace(" ", ""):
            raise _GagalEvaluasi("karakter tidak dikenal")
        self.i = 0

    def lihat(self):
        return self.token[self.i] if self.i < len(self.token) else None

    def ambil(self, harap=None):
        t = self.lihat()
        if t is None or (harap is not None and t != harap):
            raise _GagalEvaluasi("bentuk tidak lengkap")
        self.i += 1
        return t

    def ekspresi(self) -> Fraction:
        nilai = self.faktor()
        while self.lihat() in ("×", ":"):
            op = self.ambil()
            kanan = self.faktor()
            if op == "×":
                nilai *= kanan
            else:
                if kanan == 0:
                    raise _GagalEvaluasi("pembagian dengan nol")
                nilai /= kanan
            if abs(nilai) > NILAI_MAKS:
                raise _GagalEvaluasi("terlalu besar")
        return nilai

    def faktor(self) -> Fraction:
        if self.lihat() == "-":
            self.ambil()
            return -self.faktor()
        dasar = self.dasar()
        if self.lihat() == "^":
            self.ambil()
            negatif = False
            if self.lihat() == "-":
                self.ambil()
                negatif = True
            if self.lihat() == "(":
                self.ambil("(")
                e = self.ekspresi()
                self.ambil(")")
            else:
                e = Fraction(int(self.ambil()))
            if negatif:
                e = -e
            if e.denominator != 1 or abs(e) > PANGKAT_MAKS:
                raise _GagalEvaluasi("pangkat di luar jangkauan")
            if dasar == 0 and e <= 0:
                raise _GagalEvaluasi("tidak terdefinisi")
            hasil = dasar ** int(e)
            if abs(hasil) > NILAI_MAKS:
                raise _GagalEvaluasi("terlalu besar")
            return Fraction(hasil)
        return dasar

    def dasar(self) -> Fraction:
        t = self.lihat()
        if t == "(":
            self.ambil("(")
            v = self.ekspresi()
            self.ambil(")")
            return v
        if t is not None and t.isdigit():
            self.ambil()
            return Fraction(int(t))
        raise _GagalEvaluasi("bukan bilangan")


def evaluasi(ekspresi: str) -> Fraction | None:
    """Nilai eksak ekspresi, atau None bila bukan ekspresi bilangan yang bisa dihitung."""
    e = normalisasi(ekspresi).strip()
    if not e or not re.fullmatch(r"[\d\s()×:^\-]+", e):
        return None
    try:
        p = _Pengurai(e)
        v = p.ekspresi()
        if p.lihat() is not None:
            return None
        return v
    except (_GagalEvaluasi, ZeroDivisionError, OverflowError):
        return None


def format_nilai(v: Fraction) -> str:
    return str(v.numerator) if v.denominator == 1 else f"{v.numerator}/{v.denominator}"


@dataclass
class Pernyataan:
    teks: str
    kiri: str
    kanan: str
    benar: bool
    nilai_kiri: str
    nilai_kanan: str
    miskonsepsi: list[str] = field(default_factory=list)


# ── miskonsepsi berdasarkan bentuk ──────────────────────────────────────────
_N = r"(-?\d+)"
_POLA = [
    # aᵐ × aⁿ = aᵏ
    (rf"^\(?{_N}\)?\^{_N}×\(?{_N}\)?\^{_N}$", "kali"),
    # aᵐ : aⁿ = aᵏ
    (rf"^\(?{_N}\)?\^{_N}:\(?{_N}\)?\^{_N}$", "bagi"),
    # (aᵐ)ⁿ = aᵏ
    (rf"^\(\(?{_N}\)?\^{_N}\)\^{_N}$", "pangkat"),
    # aⁿ (tunggal)
    (rf"^\(?{_N}\)?\^{_N}$", "tunggal"),
]
_KANAN_PANGKAT = re.compile(rf"^\(?{_N}\)?\^{_N}$")

MISKONSEPSI = {
    "kali-pangkat-dikali": "Pada perkalian basis sama, pangkat DIKALIKAN (seharusnya dijumlahkan).",
    "kali-basis-dikali": "Pada perkalian basis sama, basisnya ikut dikalikan (seharusnya basis tetap).",
    "bagi-pangkat-dibagi": "Pada pembagian basis sama, pangkat DIBAGI (seharusnya dikurangkan).",
    "bagi-basis-dibagi": "Pada pembagian basis sama, basisnya ikut dibagi (seharusnya basis tetap).",
    "pangkat-pangkat-dijumlah": "Pada pangkat dari pangkat, pangkat DIJUMLAHKAN (seharusnya dikalikan).",
    "pangkat-dikali-basis": "Pangkat dianggap perkalian basis × pangkat (mis. 2^3 = 6), padahal 2^3 = 2 × 2 × 2.",
    "pangkat-nol-nol": "Pangkat nol dianggap bernilai 0 (seharusnya a^0 = 1 untuk a ≠ 0).",
    "pangkat-negatif-negatif": "Pangkat negatif dianggap membuat hasil negatif (seharusnya a^-n = 1/a^n).",
}


def _deteksi(kiri: str, kanan: str, nilai_kanan: Fraction | None) -> list[str]:
    hasil = []
    mk = _KANAN_PANGKAT.match(kanan)
    for pola, jenis in _POLA:
        m = re.match(pola, kiri)
        if not m:
            continue
        g = [int(x) for x in m.groups()]
        if jenis == "kali" and g[0] == g[2] and mk:
            a, m1, n1 = g[0], g[1], g[3]
            kb, kp = int(mk.group(1)), int(mk.group(2))
            if kb == a and kp == m1 * n1 and m1 * n1 != m1 + n1:
                hasil.append("kali-pangkat-dikali")
            if kb == a * a and kp in (m1 + n1, m1 * n1):
                hasil.append("kali-basis-dikali")
        elif jenis == "bagi" and g[0] == g[2] and mk:
            a, m1, n1 = g[0], g[1], g[3]
            kb, kp = int(mk.group(1)), int(mk.group(2))
            if kb == a and n1 != 0 and m1 % n1 == 0 and kp == m1 // n1 and m1 // n1 != m1 - n1:
                hasil.append("bagi-pangkat-dibagi")
            if kb == 1 and a != 1:
                hasil.append("bagi-basis-dibagi")
        elif jenis == "pangkat" and mk:
            a, m1, n1 = g
            kb, kp = int(mk.group(1)), int(mk.group(2))
            if kb == a and kp == m1 + n1 and m1 + n1 != m1 * n1:
                hasil.append("pangkat-pangkat-dijumlah")
        elif jenis == "tunggal" and nilai_kanan is not None:
            a, n1 = g
            if n1 > 1 and nilai_kanan == a * n1 and a * n1 != a**n1:
                hasil.append("pangkat-dikali-basis")
            if n1 == 0 and a != 0 and nilai_kanan == 0:
                hasil.append("pangkat-nol-nol")
            if n1 < 0 and a > 0 and nilai_kanan < 0:
                hasil.append("pangkat-negatif-negatif")
        break
    return hasil


def periksa_pernyataan(pesan: str) -> list[Pernyataan]:
    """Mencari pernyataan "A = B" (maks. 3) dalam pesan siswa dan memeriksanya secara eksak."""
    t = normalisasi(pesan)
    hasil: list[Pernyataan] = []
    # potong per baris/kalimat, lalu ambil rantai "x = y (= z)"
    for bagian in re.split(r"[\n;,?!]|\.(?!\d)", t):
        ruas = [r.strip() for r in bagian.split("=")]
        if len(ruas) < 2:
            continue
        # buang kata di depan ruas pertama & di belakang ruas terakhir (mis. "jadi 2^3 = 8 kan")
        ruas[0] = re.sub(r"^.*?(?=[\d(\-])", "", ruas[0], count=1)
        ruas[-1] = re.match(r"^[\d\s()×:^\-]*", ruas[-1]).group(0).strip()
        for kiri, kanan in zip(ruas, ruas[1:]):
            kiri_b, kanan_b = kiri.replace(" ", ""), kanan.replace(" ", "")
            vk, vn = evaluasi(kiri_b), evaluasi(kanan_b)
            if vk is None or vn is None:
                continue
            p = Pernyataan(
                teks=f"{kiri_b} = {kanan_b}",
                kiri=kiri_b,
                kanan=kanan_b,
                benar=vk == vn,
                nilai_kiri=format_nilai(vk),
                nilai_kanan=format_nilai(vn),
            )
            if not p.benar:
                p.miskonsepsi = _deteksi(kiri_b, kanan_b, vn)
            hasil.append(p)
            if len(hasil) >= 3:
                return hasil
    return hasil


def ekspresi_ditanya(pesan: str) -> tuple[str, str] | None:
    """Ekspresi pangkat yang DITANYAKAN siswa tanpa tanda '=' (mis. 'berapa 2^3 × 2^2?') → (ekspresi, nilai)."""
    t = normalisasi(pesan)
    if "=" in t:
        return None
    for m in re.finditer(r"[\d(][\d\s()×:^\-]*\^[\d\s()×:^\-]*", t):
        e = m.group(0).strip().rstrip("×:-^ ")
        v = evaluasi(e)
        if v is not None and "^" in e:
            return e.replace(" ", ""), format_nilai(v)
    return None
