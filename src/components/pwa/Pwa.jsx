"use client";

/**
 * Dukungan PWA Jejak Sang Eksponen:
 * - mendaftarkan service worker (/sw.js) agar aplikasi dapat dipasang & dibuka offline,
 * - menangkap event `beforeinstallprompt` (Android/Chrome/Edge) untuk tombol "Install Aplikasi",
 * - petunjuk pemasangan per perangkat (iPhone/iPad, Android, Windows/Mac/desktop),
 * - splash screen bertema hutan saat aplikasi dibuka dari ikon layar utama,
 * - pemberitahuan ketika perangkat offline.
 */
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Download, MonitorDown, MoreVertical, PlusSquare, Share, Smartphone, WifiOff, X } from "lucide-react";
import { Modal } from "../ui/Panels";
import { GameButton } from "../ui/GameButton";
import Naru from "../characters/Naru";
import Kaciro from "../characters/Kaciro";
import { HangingVines, Fireflies } from "../scenery/Scenery";

const PwaCtx = createContext(null);

/** Menebak jenis perangkat & browser (untuk memilih petunjuk pemasangan). */
export function deteksiPerangkat(ua = "", platform = "", sentuh = 0) {
  const iOS = /iPad|iPhone|iPod/.test(ua) || (platform === "MacIntel" && sentuh > 1);
  const android = /Android/i.test(ua);
  const edge = /Edg(A|iOS)?\//.test(ua);
  const samsung = /SamsungBrowser/i.test(ua);
  const firefox = /Firefox|FxiOS/i.test(ua);
  const chrome = /Chrome|CriOS/.test(ua) && !edge && !samsung;
  const safari = /Safari/.test(ua) && !/Chrome|CriOS|FxiOS|EdgiOS|Edg\//.test(ua);
  const mac = /Macintosh/.test(ua) && !iOS;
  const ipad = /iPad/.test(ua) || (platform === "MacIntel" && sentuh > 1);
  return { iOS, ipad, android, edge, samsung, firefox, chrome, safari, mac, desktop: !iOS && !android };
}

function sedangTerpasang() {
  if (typeof window === "undefined") return false;
  return window.matchMedia?.("(display-mode: standalone)").matches || window.matchMedia?.("(display-mode: minimal-ui)").matches || window.navigator.standalone === true;
}

export function PwaProvider({ children }) {
  const [prompt, setPrompt] = useState(null);
  const [terpasang, setTerpasang] = useState(false);
  const [online, setOnline] = useState(true);
  const [panduan, setPanduan] = useState(false);
  const [perangkat, setPerangkat] = useState(() => deteksiPerangkat());

  useEffect(() => {
    setPerangkat(deteksiPerangkat(navigator.userAgent, navigator.platform, navigator.maxTouchPoints || 0));
    setTerpasang(sedangTerpasang());
    setOnline(navigator.onLine);
    const simpanPrompt = (e) => {
      e.preventDefault(); // tampilkan lewat tombol "Install Aplikasi" kita sendiri
      setPrompt(e);
      window.__jsePwaPrompt = true; // untuk pengujian otomatis
    };
    const dipasang = () => {
      setTerpasang(true);
      setPrompt(null);
      setPanduan(false);
    };
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("beforeinstallprompt", simpanPrompt);
    window.addEventListener("appinstalled", dipasang);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    const mq = window.matchMedia?.("(display-mode: standalone)");
    const ubahMode = () => setTerpasang(sedangTerpasang());
    mq?.addEventListener?.("change", ubahMode);

    // service worker hanya untuk versi produksi (saat pengembangan bisa mengganggu hot reload)
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      const daftar = () =>
        navigator.serviceWorker
          .register("/sw.js", { scope: "/", updateViaCache: "none" })
          .then(async () => {
            const reg = await navigator.serviceWorker.ready;
            if (navigator.onLine) reg.active?.postMessage("segarkan");
          })
          .catch(() => {});
      if (document.readyState === "complete") daftar();
      else window.addEventListener("load", daftar, { once: true });
    }
    return () => {
      window.removeEventListener("beforeinstallprompt", simpanPrompt);
      window.removeEventListener("appinstalled", dipasang);
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
      mq?.removeEventListener?.("change", ubahMode);
    };
  }, []);

  const pasang = useCallback(async () => {
    if (prompt) {
      prompt.prompt();
      const hasil = await prompt.userChoice.catch(() => null);
      setPrompt(null);
      if (hasil?.outcome === "accepted") setTerpasang(true);
      return;
    }
    setPanduan(true); // perangkat tanpa pemasangan langsung (iPhone/iPad, Firefox, dll.) → tampilkan petunjuk
  }, [prompt]);

  const value = { bisaLangsung: !!prompt, terpasang, online, perangkat, pasang, bukaPanduan: () => setPanduan(true) };
  return (
    <PwaCtx.Provider value={value}>
      {children}
      <PanduanPasang open={panduan} onClose={() => setPanduan(false)} perangkat={perangkat} />
      <PemberitahuanOffline online={online} />
      <SplashAplikasi terpasang={terpasang} />
      <TawaranInstall terpasang={terpasang} pasang={pasang} perangkat={perangkat} />
    </PwaCtx.Provider>
  );
}

export const usePwa = () => useContext(PwaCtx);

/** Tombol "Install Aplikasi" — disembunyikan bila aplikasi sudah dibuka sebagai aplikasi terpasang. */
export function TombolInstall({ size = "md", variant = "leaf", className = "", keterangan = true }) {
  const p = usePwa();
  if (!p || p.terpasang) return null;
  return (
    <div className={`flex flex-col items-center gap-1 ${className}`}>
      <GameButton variant={variant} size={size} onClick={() => void p.pasang()} icon={<Download size={size === "sm" ? 16 : 20} />} data-pwa-install>
        INSTALL APLIKASI
      </GameButton>
      {keterangan && <span className="text-xs font-semibold text-[#3e5a45]">Pasang di HP, tablet, atau laptop — bisa dibuka tanpa internet</span>}
    </div>
  );
}

function Langkah({ no, children }) {
  return (
    <li className="flex gap-3 rounded-2xl bg-white/75 p-3">
      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-forest font-display text-sm font-extrabold text-white">{no}</span>
      <span className="text-[15px] leading-relaxed text-[#3a3020]">{children}</span>
    </li>
  );
}

const Ikon = ({ children }) => <span className="mx-0.5 inline-flex translate-y-0.5 items-center rounded-md border border-earth/30 bg-white px-1 py-0.5 text-jungle">{children}</span>;

/** Isi petunjuk sesuai perangkat; bagian lain tetap bisa dibuka lewat tab. */
function PanduanPasang({ open, onClose, perangkat }) {
  const awal = perangkat.iOS ? "ios" : perangkat.android ? "android" : "desktop";
  const [tab, setTab] = useState(awal);
  useEffect(() => {
    if (open) setTab(awal);
  }, [open, awal]);
  const TABS = [
    ["ios", "iPhone / iPad"],
    ["android", "Android"],
    ["desktop", "Windows / Mac"],
  ];
  return (
    <Modal open={open} onClose={onClose} title="Install Jejak Sang Eksponen">
      <div data-pwa-panduan={tab}>
        <div className="mb-3 flex items-center gap-3">
          <Kaciro pose="point" width={74} />
          <p className="text-[15px] leading-relaxed text-[#3a3020]">
            Pasang aplikasi ini agar bisa dibuka dari <b>ikon di layar utama</b> seperti aplikasi biasa, termasuk saat tidak ada internet.
          </p>
        </div>
        <div className="mb-3 grid grid-cols-3 gap-1 rounded-2xl bg-earth/10 p-1" role="tablist" aria-label="Pilih perangkat">
          {TABS.map(([id, label]) => (
            <button
              key={id}
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`rounded-xl px-2 py-1.5 font-display text-sm font-extrabold transition ${tab === id ? "bg-forest text-white shadow" : "text-bark hover:bg-white/60"}`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === "ios" && (
          <ol className="space-y-2">
            <Langkah no={1}>
              Buka link aplikasi di <b>Safari</b>{perangkat.iOS && !perangkat.safari ? " (browser yang sedang kamu pakai mungkin tidak menyediakan menu ini; salin link lalu buka di Safari)" : ""}.
            </Langkah>
            <Langkah no={2}>
              Ketuk tombol <b>Bagikan</b> <Ikon><Share size={15} /></Ikon> {perangkat.ipad ? "di kanan atas" : "di bagian bawah layar"}.
            </Langkah>
            <Langkah no={3}>
              Geser ke bawah, pilih <b>Tambah ke Layar Utama</b> <Ikon><PlusSquare size={15} /></Ikon>.
            </Langkah>
            <Langkah no={4}>
              Ketuk <b>Tambah</b>. Ikon kompas <b>Jejak Eksponen</b> muncul di layar utama.
            </Langkah>
          </ol>
        )}
        {tab === "android" && (
          <ol className="space-y-2">
            <Langkah no={1}>Buka link aplikasi di <b>Chrome</b> (atau Samsung Internet / Edge).</Langkah>
            <Langkah no={2}>
              Ketuk menu <Ikon><MoreVertical size={15} /></Ikon> di kanan atas.
            </Langkah>
            <Langkah no={3}>
              Pilih <b>Instal aplikasi</b> atau <b>Tambahkan ke layar utama</b>. Di Samsung Internet: menu → <b>Tambahkan halaman ke</b> → <b>Layar utama</b>.
            </Langkah>
            <Langkah no={4}>
              Ketuk <b>Instal</b>. Ikon <b>Jejak Eksponen</b> muncul di layar utama dan daftar aplikasi.
            </Langkah>
          </ol>
        )}
        {tab === "desktop" && (
          <ol className="space-y-2">
            <Langkah no={1}>
              Buka link aplikasi di <b>Microsoft Edge</b> atau <b>Google Chrome</b>.
            </Langkah>
            <Langkah no={2}>
              Klik ikon <b>Instal</b> <Ikon><MonitorDown size={15} /></Ikon> di ujung kanan kolom alamat. Atau buka menu <b>⋯</b> (Edge) → <b>Aplikasi</b> → <b>Instal situs ini sebagai aplikasi</b>; di Chrome: menu <b>⋮</b> →{" "}
              <b>Transmisikan, simpan, dan bagikan</b> → <b>Instal halaman sebagai aplikasi</b>.
            </Langkah>
            <Langkah no={3}>
              Klik <b>Instal</b>. Aplikasi muncul di menu Start / Desktop (Windows) atau Launchpad (Mac).
            </Langkah>
            <Langkah no={4}>
              Pengguna <b>Safari di Mac</b>: menu <b>File</b> → <b>Tambahkan ke Dock</b>. <b>Firefox</b> belum mendukung pemasangan — gunakan Edge atau Chrome.
            </Langkah>
          </ol>
        )}
        <p className="mt-3 flex items-start gap-2 rounded-xl bg-sky/30 p-3 text-sm text-jungle">
          <Smartphone size={18} className="mt-0.5 shrink-0" />
          Website tetap bisa dibuka lewat link seperti biasa. Asisten Belajar AI tetap memerlukan internet.
        </p>
      </div>
    </Modal>
  );
}

/** Pemberitahuan kecil saat offline (bisa ditutup; muncul lagi bila offline berikutnya). */
function PemberitahuanOffline({ online }) {
  const [tutup, setTutup] = useState(false);
  useEffect(() => {
    if (online) setTutup(false);
  }, [online]);
  if (online || tutup) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-16 z-[66] flex justify-center px-3 print:hidden" role="status" aria-live="polite" data-pwa-offline>
      <div className="parchment animate-pop pointer-events-auto flex max-w-md items-start gap-2 rounded-2xl border-2 border-bark py-2 pl-3 pr-2 shadow-xl">
        <WifiOff size={20} className="mt-0.5 shrink-0 text-coral" aria-hidden />
        <p className="text-sm leading-snug text-[#3a3020]">
          <b>Kamu sedang offline.</b> Materi, latihan, dan game tetap bisa dipakai. Asisten Belajar AI memerlukan internet.
        </p>
        <button onClick={() => setTutup(true)} className="rounded-full p-1 text-bark/70 hover:bg-bark/10" aria-label="Tutup pemberitahuan offline">
          <X size={16} />
        </button>
      </div>
    </div>
  );
}

/** Splash screen bertema hutan, hanya saat aplikasi dibuka dari ikon (mode terpasang), sekali per pembukaan. */
function SplashAplikasi({ terpasang }) {
  const [tampil, setTampil] = useState(false);
  useEffect(() => {
    if (!terpasang) return;
    let sudah = false;
    try {
      sudah = sessionStorage.getItem("jse-splash") === "1";
      sessionStorage.setItem("jse-splash", "1");
    } catch {}
    if (sudah) return;
    setTampil(true);
    const t = setTimeout(() => setTampil(false), 1800);
    return () => clearTimeout(t);
  }, [terpasang]);
  if (!tampil) return null;
  return (
    <div
      className="splash-aplikasi fixed inset-0 z-[90] grid place-items-center overflow-hidden motif-daun [--bg:radial-gradient(circle_at_50%_40%,#246B45,#173F2A_70%)]"
      role="status"
      aria-label="Memuat Jejak Sang Eksponen"
      data-pwa-splash
      onClick={() => setTampil(false)}
    >
      <HangingVines count={6} />
      <Fireflies count={14} />
      <div className="flex flex-col items-center gap-2 px-6 text-center">
        <div className="flex items-end">
          <Naru pose="swing" width={150} />
          <Kaciro pose="book" width={120} />
        </div>
        <p className="font-display text-3xl font-extrabold leading-tight text-sun drop-shadow">JEJAK SANG EKSPONEN</p>
        <p className="font-display text-base font-bold text-cream">Ikuti Jejaknya, Taklukkan Kekuatan Pangkat!</p>
        <div className="mt-2 flex gap-2" aria-hidden>
          {[0, 1, 2].map((i) => (
            <span key={i} className="h-3 w-3 animate-bob rounded-full bg-sun" style={{ animationDelay: `${i * 0.2}s`, animationDuration: "1s" }} />
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Jendela tawaran install yang muncul OTOMATIS sesaat setelah website dibuka.
 * - Tidak muncul bila aplikasi sudah terpasang, atau saat siswa mengerjakan pretest/posttest.
 * - "Nanti saja" → tidak muncul lagi sampai browser dibuka ulang (sessionStorage).
 * - Dialog install resmi browser hanya boleh dibuka lewat klik pengguna, jadi jendela ini
 *   berisi tombol "Install Sekarang" yang memanggilnya (Android/Windows) atau membuka petunjuk (iPhone/iPad).
 * - Tidak ditampilkan pada browser yang dikendalikan uji otomatis (navigator.webdriver),
 *   kecuali uji memintanya (window.__jseUjiTawaran), agar uji lain tidak terhalang.
 */
const KUNCI_TAWARAN = "jse-tawaran-install";
function TawaranInstall({ terpasang, pasang, perangkat }) {
  const pathname = usePathname() || "/";
  const [tampil, setTampil] = useState(false);
  const sedangUjian = /^\/(pretest|posttest)\/?$/.test(pathname);
  useEffect(() => {
    if (terpasang || sedangUjian) return;
    if (navigator.webdriver && !window.__jseUjiTawaran) return;
    try {
      if (sessionStorage.getItem(KUNCI_TAWARAN) === "1") return;
    } catch {}
    const t = setTimeout(() => setTampil(true), 1500);
    return () => clearTimeout(t);
  }, [terpasang, sedangUjian]);
  useEffect(() => {
    if (terpasang || sedangUjian) setTampil(false);
  }, [terpasang, sedangUjian]);
  const tutup = () => {
    setTampil(false);
    try {
      sessionStorage.setItem(KUNCI_TAWARAN, "1");
    } catch {}
  };
  useEffect(() => {
    if (!tampil) return;
    const esc = (e) => e.key === "Escape" && tutup();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [tampil]);
  if (!tampil) return null;
  const perangkatTeks = perangkat.iOS ? (perangkat.ipad ? "iPad" : "iPhone") : perangkat.android ? "HP" : "laptop";
  return (
    <div
      className="fixed inset-0 z-[68] flex items-end justify-center bg-jungle/70 p-3 backdrop-blur-sm print:hidden sm:items-center"
      onClick={tutup}
      role="dialog"
      aria-modal="true"
      aria-label="Pasang aplikasi Jejak Sang Eksponen"
      data-pwa-tawaran
    >
      <div className="parchment animate-pop relative w-full max-w-sm overflow-hidden rounded-3xl border-4 border-bark p-5 text-center shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <button onClick={tutup} className="absolute right-3 top-3 rounded-full bg-earth/10 p-2 text-bark hover:bg-earth/20" aria-label="Tutup tawaran install">
          <X size={16} />
        </button>
        <div className="flex items-end justify-center gap-1">
          <Naru pose="cheer" width={86} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/icon-192.png" alt="" width={72} height={72} className="mb-3 rounded-2xl shadow-lg" />
          <Kaciro pose="cheer" width={80} />
        </div>
        <h2 className="mt-2 font-display text-2xl font-extrabold leading-tight text-bark">Pasang Jejak Sang Eksponen di {perangkatTeks}-mu!</h2>
        <p className="mt-2 text-[15px] leading-relaxed text-[#3a3020]">
          Buka langsung dari <b>ikon di layar utama</b> seperti aplikasi biasa, lebih cepat, dan tetap bisa belajar <b>tanpa internet</b>.
        </p>
        <div className="mt-4 flex flex-col gap-2">
          <GameButton
            variant="leaf"
            size="lg"
            full
            icon={<Download size={20} />}
            onClick={() => {
              tutup();
              void pasang();
            }}
            data-pwa-tawaran-install
          >
            INSTALL SEKARANG
          </GameButton>
          <button onClick={tutup} className="rounded-xl py-2 font-display text-sm font-bold text-earth hover:bg-earth/10" data-pwa-tawaran-nanti>
            Nanti saja
          </button>
        </div>
      </div>
    </div>
  );
}
