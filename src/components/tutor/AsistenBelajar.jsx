"use client";

/**
 * Asisten Belajar Jejak Sang Eksponen — bersama Kaciro & Naru, ditenagai Gemini API (lewat server, api/tutor.py).
 * - Kaciro: menjelaskan konsep & langkah penyelesaian secara bertahap.
 * - Naru  : menyapa, menyemangati, dan memberi arahan.
 * Tombol melayang di pojok kanan bawah (di HP: di atas navigasi bawah); panel layar penuh di HP,
 * panel mengambang di tablet/laptop. Disembunyikan saat siswa mengerjakan pretest/posttest.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { BookOpenCheck, HelpCircle, Lightbulb, ListChecks, MapPin, PencilLine, RefreshCw, RotateCcw, SendHorizontal, Sprout, X } from "lucide-react";
import Naru from "../characters/Naru";
import Kaciro from "../characters/Kaciro";
import { MathText } from "../ui/MathText";
import { BATAS_PESAN, PERTANYAAN_CEPAT, statusAsisten, tanyaAsisten, validasiPesan } from "@/lib/tutor/client";
import { konteksHalaman, naruBolehTampil } from "@/lib/tutor/konteks";
import { getTopik, TOPIK } from "@/lib/tutor/topik";
import { usePwa } from "../pwa/Pwa";

const KUNCI = "jse-asisten-v2";
const MAKS_DISIMPAN = 60;
const IKON_CEPAT = { "belum-paham": Sprout, sifat: ListChecks, "bingung-soal": HelpCircle, "materi-ini": BookOpenCheck, latihan: PencilLine };

/** Sapaan pembuka: seolah kedua maskot sedang berbicara kepada siswa. */
const SAPAAN = [
  { pembicara: "kaciro", teks: "Hai, Petualang! Selamat datang di Asisten Belajar Jejak Sang Eksponen!" },
  { pembicara: "naru", teks: "Hore! Ada yang ingin kamu tanyakan hari ini? Kami siap menemanimu belajar!" },
  { pembicara: "kaciro", teks: "Kalau ada soal yang membingungkan, jangan khawatir. Kita pelajari bersama langkah demi langkah!" },
];

const GAYA = {
  kaciro: { nama: "Kaciro", namaWarna: "text-[#2f7a46]", gelembung: "border-[#7fb685] bg-[#eef7e4] text-jungle shadow-[0_2px_0_#9cc89a]" },
  naru: { nama: "Naru", namaWarna: "text-[#b04a66]", gelembung: "border-[#e8a0ac] bg-[#fdeef1] text-[#4a2430] shadow-[0_2px_0_#e8a0ac]" },
};

function muatSesi() {
  try {
    const s = JSON.parse(sessionStorage.getItem(KUNCI) || "null");
    if (s && Array.isArray(s.pesan)) return s;
  } catch {
    /* sessionStorage tidak tersedia / rusak: mulai baru */
  }
  return SESI_BARU;
}

function simpanSesi(s) {
  try {
    sessionStorage.setItem(KUNCI, JSON.stringify({ ...s, pesan: s.pesan.slice(-MAKS_DISIMPAN) }));
  } catch {
    /* abaikan */
  }
}

const SESI_BARU = { pesan: [], topik: null, tingkat: 0, jejak: null };

let nomor = 0;
const idBaru = () => `${Date.now().toString(36)}-${(nomor++).toString(36)}`;
const tunda = (ms) => new Promise((r) => setTimeout(r, ms));

/* ───── avatar kepala (memakai gambar asli kedua maskot) ───── */

/** Kepala Kaciro: gambar Kaciro asli yang dipotong pada bagian kepala. */
function KepalaKaciro({ size }) {
  const skala = size / 120; // area kepala ±120 satuan (x 40–160, y 12–132)
  return (
    <span className="relative block overflow-hidden" style={{ width: size, height: size }} aria-hidden>
      <span className="absolute" style={{ left: -40 * skala, top: -12 * skala }}>
        <Kaciro width={200 * skala} animate={false} title="" />
      </span>
    </span>
  );
}

function KepalaNaru({ size }) {
  return (
    <span className="grid place-items-center" style={{ width: size, height: size }} aria-hidden>
      <Naru pose="peek" width={size * 0.95} animate={false} title="" />
    </span>
  );
}

function Avatar({ siapa, size = 34 }) {
  const latar = siapa === "naru" ? "bg-[#fde3ea]" : "bg-[#dff0c8]";
  return (
    <span className={`grid shrink-0 place-items-center overflow-hidden rounded-full border-2 border-bark ${latar}`} style={{ width: size, height: size }}>
      {siapa === "naru" ? <KepalaNaru size={size - 4} /> : <KepalaKaciro size={size - 4} />}
    </span>
  );
}

/** Teks dengan notasi pangkat (^) dirender superskrip, baris baru dipertahankan. */
function Isi({ teks }) {
  return teks.split("\n").map((baris, i) => (
    <span key={i} className="block">
      <MathText text={baris} />
    </span>
  ));
}

function Gelembung({ m, animasi = true, tunda: jeda = 0, onUlang, sibuk }) {
  if (m.peran === "siswa") {
    return (
      <motion.div
        initial={animasi ? { opacity: 0, y: 8 } : false}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-end"
        data-peran="siswa"
      >
        <span className="mb-0.5 mr-1 font-display text-[11px] font-extrabold text-earth">Kamu</span>
        <p data-gelembung className="max-w-[85%] rounded-2xl rounded-tr-sm border-2 border-[#d9782f] bg-orange px-3.5 py-2 text-[15px] leading-relaxed text-[#3d1f0a] shadow-[0_2px_0_#a3521c]">
          <Isi teks={m.teks} />
        </p>
      </motion.div>
    );
  }
  const g = GAYA[m.peran] ?? GAYA.kaciro;
  const galat = m.sumber === "error";
  return (
    <motion.div
      initial={animasi ? { opacity: 0, x: -12, scale: 0.97 } : false}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      transition={{ delay: jeda, duration: 0.3 }}
      className={`flex items-start gap-2 ${m.peran === "naru" ? "pl-3" : ""}`}
      data-peran={m.peran}
      data-sumber={m.sumber}
    >
      <Avatar siapa={m.peran} />
      <div className="min-w-0 max-w-[85%]">
        <span className={`mb-0.5 ml-1 block font-display text-[11px] font-extrabold ${g.namaWarna}`}>{g.nama}</span>
        <div
          data-gelembung
          className={`rounded-2xl rounded-tl-sm border-2 px-3.5 py-2 text-[15px] leading-relaxed ${galat ? "border-coral/60 bg-[#fde8e6] text-[#7a2a22]" : g.gelembung}`}
          role={galat ? "alert" : undefined}
        >
          <Isi teks={m.teks} />
          {galat && m.ulang && onUlang && (
            <button
              type="button"
              disabled={sibuk}
              onClick={() => onUlang(m)}
              className="mt-2 flex items-center gap-1.5 rounded-full border-2 border-[#b3261e]/40 bg-white px-3 py-1 font-display text-xs font-bold text-[#7a2a22] disabled:opacity-50"
              data-coba-lagi
            >
              <RefreshCw size={14} aria-hidden /> Coba lagi
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
}

function SedangBerpikir() {
  return (
    <div className="flex items-center gap-2" aria-label="Kaciro dan Naru sedang berpikir" data-berpikir>
      <span className="flex">
        <Avatar siapa="kaciro" size={30} />
        <span className="-ml-2">
          <Avatar siapa="naru" size={30} />
        </span>
      </span>
      <div className="flex items-center gap-2 rounded-2xl border-2 border-[#7fb685] bg-white px-3.5 py-2 text-sm font-semibold text-forest">
        <span className="flex gap-1" aria-hidden>
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              className="h-2 w-2 rounded-full bg-leaf"
              animate={{ y: [0, -4, 0], opacity: [0.5, 1, 0.5] }}
              transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }}
            />
          ))}
        </span>
        Kaciro &amp; Naru sedang berpikir…
      </div>
    </div>
  );
}

/** Adegan pembuka: Kaciro & Naru berukuran besar, berdampingan, menyapa siswa. */
function Panggung() {
  const ukuran = "min(37vw, 168px)";
  return (
    <div
      className="relative overflow-hidden rounded-3xl border-4 border-bark bg-[linear-gradient(180deg,#bfe6c9_0%,#e9f0d8_72%)] shadow-[0_4px_0_#3e2718]"
      data-panggung
    >
      {/* dekorasi hutan di latar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-full" aria-hidden>
        <span className="absolute -left-6 top-4 h-24 w-24 rounded-full bg-[#9fd3a4]/60" />
        <span className="absolute -right-8 top-10 h-28 w-28 rounded-full bg-[#9fd3a4]/60" />
        <span className="absolute left-1/2 top-2 h-16 w-16 -translate-x-1/2 rounded-full bg-sun/50 blur-[2px]" />
        <span className="absolute inset-x-0 bottom-0 h-9 rounded-t-[50%] bg-[#86bd7c]" />
        <span className="absolute inset-x-0 bottom-0 h-4 bg-[#6aa463]" />
      </div>
      <div className="relative flex items-end justify-center gap-0 px-2 pt-3">
        <motion.div initial={{ x: -30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.45 }} className="flex flex-col items-center">
          <Kaciro pose="cheer" width={ukuran} title="Kaciro menyapamu" />
          <span className="wood relative -mt-2 mb-2 rounded-lg px-3 py-0.5 font-display text-sm font-extrabold tracking-wider">Kaciro</span>
        </motion.div>
        <motion.div initial={{ x: 30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.45, delay: 0.15 }} className="flex flex-col items-center">
          <Naru pose="cheer" width={ukuran} title="Naru menyapamu" />
          <span className="wood relative -mt-2 mb-2 rounded-lg px-3 py-0.5 font-display text-sm font-extrabold tracking-wider">Naru</span>
        </motion.div>
      </div>
    </div>
  );
}

/**
 * Letak tombol + bubble (kelas Tailwind ditulis utuh agar terbaca saat build):
 * - "bawah": halaman aplikasi (di atas navigasi bawah HP) — bawaan.
 * - "atas-header": halaman pembuka — di bawah tombol musik/suara, area dekorasi kosong.
 * - "atas": halaman masuk — sejajar tombol "Kembali".
 * Di halaman pembuka & masuk tombol utama berada di bagian bawah layar HP, jadi asisten ditaruh di atas.
 */
const LETAK = {
  bawah: {
    tombol: "bottom-[calc(84px+env(safe-area-inset-bottom))] right-3 md:bottom-6 md:right-6",
    bubble: "bottom-[calc(84px+env(safe-area-inset-bottom))] right-[124px] md:bottom-6 md:right-[140px]",
    lebar: "w-[178px] text-[13px] md:w-[218px]",
    panel: "md:inset-auto md:bottom-28 md:right-6 md:h-[min(680px,calc(100dvh-180px))]",
  },
  "atas-header": {
    tombol: "top-[92px] right-3 md:top-[84px] md:right-6",
    bubble: "top-[92px] right-[124px] md:top-[84px] md:right-[140px]",
    lebar: "w-[140px] text-[13px] md:w-[218px]",
    panel: "md:inset-auto md:top-[160px] md:right-6 md:h-[min(620px,calc(100dvh-176px))]",
  },
  atas: {
    tombol: "top-3 right-3 md:top-4 md:right-6",
    bubble: "top-3 right-[124px] md:top-4 md:right-[140px]",
    lebar: "w-[112px] text-[12px] md:w-[218px]",
    panel: "md:inset-auto md:top-24 md:right-6 md:h-[min(640px,calc(100dvh-112px))]",
  },
};

/** @param {{ letak?: "bawah" | "atas-header" | "atas" }} props */
export function AsistenBelajar({ letak = "bawah" } = {}) {
  const L = LETAK[letak] ?? LETAK.bawah;
  const pwa = usePwa();
  const offline = pwa ? !pwa.online : false;
  // tombol "Putar musik latar" (kiri bawah HP) digeser naik hanya bila asisten ada di atas navigasi bawah
  useEffect(() => {
    if (letak !== "bawah") return;
    document.documentElement.setAttribute("data-asisten-bawah", "");
    return () => document.documentElement.removeAttribute("data-asisten-bawah");
  }, [letak]);
  const pathname = usePathname() ?? "";
  const konteks = konteksHalaman(pathname);
  const tampil = naruBolehTampil(pathname);

  const [buka, setBuka] = useState(false);
  const [sesi, setSesi] = useState(SESI_BARU);
  const [server, setServer] = useState({ dicek: false, siap: false, terjangkau: true });
  const [siap, setSiap] = useState(false);
  const [teks, setTeks] = useState("");
  const [memuat, setMemuat] = useState(false);
  const [galatInput, setGalatInput] = useState(null);
  const [animasiSapaan, setAnimasiSapaan] = useState(true);
  const daftarRef = useRef(null);
  const inputRef = useRef(null);
  const tombolRef = useRef(null);

  // riwayat percakapan bertahan selama sesi browser (sessionStorage)
  useEffect(() => {
    setSesi(muatSesi());
    setSiap(true);
  }, []);
  useEffect(() => {
    if (siap) simpanSesi(sesi);
  }, [sesi, siap]);

  // gulir ke pesan terbaru (bila sudah ada percakapan)
  useEffect(() => {
    const el = daftarRef.current;
    if (el && sesi.pesan.length) el.scrollTop = el.scrollHeight;
  }, [sesi.pesan.length, memuat, buka]);

  // fokus kolom input saat panel dibuka (laptop saja, agar keyboard HP tidak langsung muncul)
  useEffect(() => {
    if (buka && window.matchMedia("(min-width: 768px)").matches) inputRef.current?.focus();
  }, [buka]);

  // cek status server/Gemini setiap kali panel dibuka (tanpa pernah menerima API key)
  useEffect(() => {
    if (!buka) return;
    let batal = false;
    statusAsisten().then((st) => {
      if (!batal) setServer({ dicek: true, siap: Boolean(st?.siap), terjangkau: st !== null });
    });
    return () => {
      batal = true;
    };
  }, [buka]);

  // Esc menutup panel
  useEffect(() => {
    if (!buka) return;
    const onKey = (e) => {
      if (e.key === "Escape") {
        setBuka(false);
        tombolRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [buka]);

  // tutup otomatis bila siswa masuk ke halaman pretest/posttest
  useEffect(() => {
    if (!tampil) setBuka(false);
  }, [tampil]);

  const kirim = useCallback(
    async ({ aksi, pesan = "", cepat = null, topik = sesi.topik, ulangDari = null }) => {
      if (memuat) return;
      let teksSiswa;
      if (aksi === "chat") {
        const g = validasiPesan(pesan);
        if (g) {
          setGalatInput(g);
          return;
        }
        teksSiswa = pesan.trim();
      } else if (aksi === "topik") {
        teksSiswa = `Aku mau belajar: ${getTopik(topik)?.label ?? topik}`;
      } else {
        teksSiswa = "Minta petunjuk, dong.";
      }
      setGalatInput(null);
      // riwayat untuk konteks AI: tanpa pesan galat; saat "coba lagi", pesan siswa yang gagal tidak diulang di riwayat
      const iSiswa = ulangDari ? sesi.pesan.findIndex((m) => m.id === ulangDari.idSiswa) : -1;
      const sebelum = iSiswa >= 0 ? sesi.pesan.slice(0, iSiswa) : sesi.pesan;
      const riwayat = sebelum.filter((m) => m.sumber !== "error").map((m) => ({ peran: m.peran, teks: m.teks }));
      const idSiswa = ulangDari ? ulangDari.idSiswa : idBaru();
      if (ulangDari) {
        setSesi((s) => ({ ...s, pesan: s.pesan.filter((m) => m.id !== ulangDari.id) }));
      } else {
        setSesi((s) => ({ ...s, pesan: [...s.pesan, { id: idSiswa, peran: "siswa", teks: teksSiswa }] }));
      }
      if (aksi === "chat" && !ulangDari) setTeks("");
      setMemuat(true);
      try {
        const r = await tanyaAsisten({ aksi, pesan, cepat, topik, tingkat: sesi.tingkat, riwayat, konteks, jejak: sesi.jejak });
        setServer((v) => ({ ...v, dicek: true, siap: true, terjangkau: true }));
        setSesi((s) => ({ ...s, topik: r.topik ?? s.topik, tingkat: r.tingkat ?? s.tingkat, jejak: r.jejak ?? s.jejak }));
        // balasan muncul bergantian agar terasa seperti dua teman yang sedang berbicara
        for (let i = 0; i < r.balasan.length; i++) {
          if (i > 0) await tunda(550);
          const b = r.balasan[i];
          setSesi((s) => ({ ...s, pesan: [...s.pesan, { id: idBaru(), peran: b.pembicara, teks: b.teks, sumber: "ai" }] }));
        }
      } catch (e) {
        if (e.kode === "belum-dikonfigurasi") setServer({ dicek: true, siap: false, terjangkau: true });
        const ulang = e.bisaDiulang !== false ? { aksi, pesan, cepat, topik, idSiswa } : null;
        setSesi((s) => ({ ...s, pesan: [...s.pesan, { id: idBaru(), peran: "naru", teks: e.message, sumber: "error", kode: e.kode, ulang }] }));
      } finally {
        setMemuat(false);
      }
    },
    [memuat, sesi, konteks],
  );

  const cobaLagi = (m) => kirim({ ...m.ulang, ulangDari: { id: m.id, idSiswa: m.ulang.idSiswa } });

  const percakapanBaru = () => {
    setSesi(SESI_BARU);
    setTeks("");
    setGalatInput(null);
    setAnimasiSapaan(true);
    daftarRef.current?.scrollTo({ top: 0 });
  };

  if (!tampil) return null;

  const saran = konteks.topikSaran;
  const topikUrut = saran ? [getTopik(saran), ...TOPIK.filter((t) => t.id !== saran)] : TOPIK;
  const status = offline
    ? { warna: "bg-coral", teks: "Offline · Asisten Belajar AI memerlukan internet" }
    : memuat
    ? { warna: "bg-sun", teks: "Gemini sedang memproses jawaban…" }
    : !server.dicek
      ? { warna: "bg-cream/60", teks: "Memeriksa koneksi…" }
      : !server.terjangkau
        ? { warna: "bg-coral", teks: "Server asisten tidak terjangkau" }
        : !server.siap
          ? { warna: "bg-orange", teks: "Gemini belum dikonfigurasi" }
          : { warna: "bg-lime", teks: "Terhubung ke Gemini · siap membantu" };
  const adaPercakapan = sesi.pesan.length > 0;

  return (
    <>
      {/* ───── tombol melayang: Kaciro & Naru ───── */}
      <button
        ref={tombolRef}
        type="button"
        onClick={() => setBuka((v) => !v)}
        aria-label={buka ? "Tutup Asisten Belajar" : "Buka Asisten Belajar Kaciro dan Naru"}
        aria-expanded={buka}
        aria-controls="panel-asisten"
        data-asisten-fab
        className={`btn-game fixed ${L.tombol} z-50 flex h-16 items-center justify-center rounded-full border-4 border-bark bg-[radial-gradient(circle_at_35%_30%,#d6efb4,#62A66B)] px-1.5 shadow-[0_5px_0_#3e2718,0_10px_18px_rgba(0,0,0,0.3)] print:hidden`}
      >
        {buka ? (
          <span className="grid h-12 w-12 place-items-center">
            <X size={28} className="text-jungle" aria-hidden />
          </span>
        ) : (
          <span className="flex items-center" title="Asisten Belajar Kaciro & Naru">
            <Avatar siapa="kaciro" size={46} />
            <span className="-ml-3">
              <Avatar siapa="naru" size={46} />
            </span>
          </span>
        )}
      </button>

      {/* ───── bubble ajakan di samping tombol (HP & desktop): selalu tampil sebagai penanda fitur AI ───── */}
      {(
        <div
          data-asisten-ajakan
          className={`pointer-events-none fixed ${L.bubble} z-50 flex h-16 items-center print:hidden`}
        >
          <div className="ajakan-asisten pointer-events-auto">
            <div className={`ajakan-goyang relative ${L.lebar} rounded-2xl border-[3px] border-bark bg-parchment px-3 py-2 shadow-[0_4px_0_#3e2718,0_8px_16px_rgba(0,0,0,0.28)] `}>
              <Sprout size={18} aria-hidden className="absolute -left-2.5 -top-3 rotate-[-20deg] fill-lime/40 text-leaf" />
              <button
                type="button"
                onClick={() => setBuka(true)}
                aria-label="Buka Asisten Belajar: Ada yang mau ditanyakan? Tanya kita yuk!"
                className="block text-left font-display text-[1em] font-extrabold leading-snug text-jungle md:text-sm"
              >
                Ada yang mau ditanyakan? Tanya kita yuk! ✨
              </button>
              {/* ekor gelembung mengarah ke tombol */}
              <span aria-hidden className="absolute -right-[13px] top-1/2 h-0 w-0 -translate-y-1/2 border-y-[9px] border-l-[12px] border-y-transparent border-l-bark" />
              <span aria-hidden className="absolute -right-[8px] top-1/2 h-0 w-0 -translate-y-1/2 border-y-[6px] border-l-[8px] border-y-transparent border-l-parchment" />
            </div>
          </div>
        </div>
      )}

      {/* ───── panel chat ───── */}
      <AnimatePresence>
        {buka && (
          <motion.section
            id="panel-asisten"
            role="dialog"
            aria-label="Asisten Belajar Kaciro dan Naru"
            data-asisten-panel
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.2 }}
            className={`fixed inset-0 z-[55] flex flex-col overflow-hidden bg-parchment print:hidden ${L.panel} md:w-[440px] md:rounded-3xl md:border-4 md:border-bark md:shadow-[0_8px_0_#3e2718,0_20px_40px_rgba(0,0,0,0.35)]`}
          >
            {/* header */}
            <header className="motif-daun flex items-center gap-3 border-b-4 border-bark bg-jungle px-3 py-2.5 text-cream">
              <span className="flex shrink-0">
                <Avatar siapa="kaciro" size={44} />
                <span className="-ml-3">
                  <Avatar siapa="naru" size={44} />
                </span>
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-lg font-extrabold leading-tight text-sun">Asisten Belajar</h2>
                <p className="text-[11px] font-bold text-lime">bersama Kaciro &amp; Naru</p>
                <p className="flex items-center gap-1.5 text-[11px] text-cream/90" data-asisten-status>
                  <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${status.warna} ${memuat ? "animate-pulse" : ""}`} aria-hidden />
                  <span className="truncate">{status.teks}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={percakapanBaru}
                className="grid h-10 w-10 place-items-center rounded-full border-2 border-white/25 bg-white/10 text-cream hover:bg-white/20"
                aria-label="Mulai percakapan baru"
                title="Percakapan baru"
              >
                <RotateCcw size={18} />
              </button>
              <button
                type="button"
                onClick={() => setBuka(false)}
                className="grid h-10 w-10 place-items-center rounded-full border-2 border-white/25 bg-white/10 text-cream hover:bg-white/20"
                aria-label="Tutup Asisten Belajar"
              >
                <X size={20} />
              </button>
            </header>

            {/* konteks halaman */}
            <p className="flex items-center gap-1.5 border-b-2 border-[#d9c08f] bg-[#e3f4dc] px-3 py-1.5 text-xs font-semibold text-forest" data-asisten-konteks>
              <MapPin size={14} className="shrink-0" aria-hidden />
              <span className="truncate">Kamu sedang di: {konteks.label}</span>
            </p>
            {server.dicek && (!server.siap || !server.terjangkau) && (
              <p className="border-b-2 border-[#e9c46a] bg-[#fff4cf] px-3 py-1.5 text-[11px] leading-snug text-[#6b4a10]" role="status" data-asisten-konfigurasi>
                {!server.terjangkau ? (
                  <>
                    <b>Server asisten tidak terjangkau.</b> Periksa koneksi internet. Saat dijalankan di komputer sendiri, pastikan backend Python berjalan
                    (jalankan.cmd).
                  </>
                ) : (
                  <>
                    <b>Asisten belum terhubung ke Gemini.</b> API key belum dipasang. Guru/pengembang perlu mengisi <code>GEMINI_API_KEY</code> di{" "}
                    <code>.env.local</code> (komputer sendiri) atau Environment Variables Vercel (website online).
                  </>
                )}
              </p>
            )}

            {/* percakapan */}
            <div ref={daftarRef} className="flex-1 space-y-3 overflow-y-auto px-3 py-3" aria-live="polite" data-asisten-percakapan>
              <Panggung />

              <div className="space-y-2.5" data-sapaan>
                {SAPAAN.map((s, i) => (
                  <Gelembung key={i} m={{ peran: s.pembicara, teks: s.teks }} animasi={animasiSapaan} tunda={0.35 + i * 0.55} />
                ))}
              </div>

              <div className="pt-1" data-cepat-wadah>
                <h3 className="text-center font-display text-xl font-extrabold leading-tight text-jungle">Mau bertanya tentang apa hari ini?</h3>
                {konteks.wilayah && (
                  <p className="mt-0.5 text-center text-xs text-earth">
                    Kamu sedang di Wilayah {konteks.wilayah.kode}: {konteks.wilayah.judul}
                  </p>
                )}
                <div className="mt-2 grid gap-1.5">
                  {PERTANYAAN_CEPAT.map((q) => {
                    const Ikon = IKON_CEPAT[q.id];
                    return (
                      <button
                        key={q.id}
                        type="button"
                        disabled={memuat}
                        data-cepat={q.id}
                        onClick={() => {
                          setAnimasiSapaan(false);
                          kirim({ aksi: "chat", pesan: q.teks, cepat: q.id });
                        }}
                        className="flex items-center gap-2.5 rounded-2xl border-2 border-[#c9a96a] bg-white px-3 py-2 text-left text-sm font-bold text-jungle shadow-[0_2px_0_#c9a96a] transition hover:border-forest hover:bg-[#eef7e4] disabled:opacity-50"
                      >
                        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#e3f4dc] text-forest">
                          <Ikon size={16} aria-hidden />
                        </span>
                        {q.teks}
                      </button>
                    );
                  })}
                </div>
                <details className="mt-2 rounded-2xl border-2 border-dashed border-[#c9a96a] bg-[#fbf3dc] px-3 py-2" data-topik>
                  <summary className="cursor-pointer font-display text-sm font-bold text-earth">Atau pilih topik materi</summary>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {topikUrut.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        disabled={memuat}
                        onClick={() => {
                          setAnimasiSapaan(false);
                          kirim({ aksi: "topik", topik: t.id });
                        }}
                        className={`rounded-full border-2 px-3 py-1 text-left text-xs font-bold transition disabled:opacity-50 ${
                          t.id === saran
                            ? "border-orange bg-orange text-[#4a2410] shadow-[0_2px_0_#a3521c]"
                            : sesi.topik === t.id
                              ? "border-forest bg-forest text-white"
                              : "border-leaf/50 bg-white text-forest hover:bg-[#e3f4dc]"
                        }`}
                      >
                        {t.id === saran && "★ "}
                        {t.label}
                      </button>
                    ))}
                  </div>
                </details>
              </div>

              {adaPercakapan && <div className="border-t-2 border-dashed border-[#d9c08f]" aria-hidden />}
              {sesi.pesan.map((m) => (
                <Gelembung key={m.id} m={m} onUlang={cobaLagi} sibuk={memuat} />
              ))}
              {memuat && <SedangBerpikir />}
            </div>

            {/* input */}
            <form
              className="border-t-4 border-bark bg-[#f3e3b8] px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-2"
              onSubmit={(e) => {
                e.preventDefault();
                kirim({ aksi: "chat", pesan: teks });
              }}
            >
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={memuat}
                  onClick={() => kirim({ aksi: "petunjuk" })}
                  className="flex items-center gap-1.5 rounded-full border-2 border-[#c99a2e] bg-sun px-3 py-1 font-display text-sm font-bold text-[#5a3a10] shadow-[0_2px_0_#a57b1f] disabled:opacity-50"
                >
                  <Lightbulb size={16} aria-hidden /> Petunjuk
                </button>
                <span className={`text-[11px] ${teks.length > BATAS_PESAN ? "font-bold text-[#b3261e]" : "text-earth/80"}`}>
                  {teks.length}/{BATAS_PESAN}
                </span>
              </div>
              <div className="flex items-end gap-2">
                <label htmlFor="asisten-input" className="sr-only">
                  Pesan untuk Kaciro dan Naru
                </label>
                <textarea
                  id="asisten-input"
                  ref={inputRef}
                  rows={1}
                  value={teks}
                  maxLength={BATAS_PESAN + 50}
                  onChange={(e) => {
                    setTeks(e.target.value);
                    if (galatInput) setGalatInput(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      kirim({ aksi: "chat", pesan: teks });
                    }
                  }}
                  placeholder="Ketik pertanyaanmu di sini..."
                  className="max-h-28 min-h-[44px] flex-1 resize-none rounded-2xl border-2 border-[#c9a96a] bg-white px-3 py-2.5 text-[15px] text-jungle outline-none focus:border-forest"
                  aria-invalid={galatInput ? true : undefined}
                  aria-describedby={galatInput ? "asisten-galat" : undefined}
                />
                <button
                  type="submit"
                  disabled={memuat}
                  className="btn-game grid h-11 w-11 shrink-0 place-items-center rounded-full border-2 border-[#a3521c] bg-orange text-[#4a2410] shadow-[0_3px_0_#a3521c] disabled:opacity-50"
                  aria-label="Kirim pesan"
                >
                  <SendHorizontal size={20} />
                </button>
              </div>
              {galatInput && (
                <p id="asisten-galat" className="mt-1 text-xs font-semibold text-[#b3261e]" role="alert">
                  {galatInput}
                </p>
              )}
            </form>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
}
