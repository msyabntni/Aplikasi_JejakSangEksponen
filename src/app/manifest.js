/**
 * Web App Manifest — membuat Jejak Sang Eksponen dapat dipasang (PWA) di Android, iPhone/iPad, dan desktop.
 * Disajikan Next.js di /manifest.webmanifest dan otomatis ditautkan di <head>.
 */
export default function manifest() {
  return {
    id: "/",
    name: "Jejak Sang Eksponen",
    short_name: "Jejak Eksponen",
    description:
      "Media pembelajaran sifat-sifat bilangan berpangkat (SMP kelas VIII) berbentuk petualangan hutan bersama Naru dan Kaciro, dilengkapi Asisten Belajar AI.",
    lang: "id",
    dir: "ltr",
    start_url: "/",
    scope: "/",
    display: "standalone",
    display_override: ["standalone", "minimal-ui"],
    orientation: "any",
    background_color: "#173F2A",
    theme_color: "#173F2A",
    categories: ["education", "games", "kids"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    ],
    screenshots: [
      { src: "/pwa/layar-lebar.png", sizes: "1280x800", type: "image/png", form_factor: "wide", label: "Halaman pembuka Jejak Sang Eksponen" },
      { src: "/pwa/layar-hp.png", sizes: "390x844", type: "image/png", form_factor: "narrow", label: "Camp Penjelajah di HP" },
    ],
    shortcuts: [
      { name: "Camp Penjelajah", short_name: "Camp", url: "/camp", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Peta Petualangan", short_name: "Peta", url: "/peta", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
