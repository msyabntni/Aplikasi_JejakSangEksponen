/**
 * Konfigurasi Next.js (frontend JavaScript).
 *
 * Backend Python ada di folder api/ (fungsi serverless Vercel).
 * - Di Vercel: /api/* otomatis ditangani fungsi Python.
 * - Di komputer sendiri: /api/* diteruskan ke server Python lokal
 *   (python backend/dev_server.py, port 5328). Jika server Python tidak berjalan,
 *   aplikasi tetap berfungsi karena penilaian punya cadangan di browser.
 */
const PY_DEV = process.env.PYTHON_API_URL || "http://127.0.0.1:5328";

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // service worker PWA: selalu ambil versi terbaru; skrip hanya dari situs sendiri,
  // koneksi boleh ke situs sendiri + server file musik/efek suara (untuk salinan offline)
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
          { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'; connect-src 'self' https://mp3tourl.com https://pdftourl.net" },
        ],
      },
    ];
  },
  async rewrites() {
    if (process.env.VERCEL) return [];
    return [{ source: "/api/:path*", destination: `${PY_DEV}/api/:path*` }];
  },
};

export default nextConfig;
