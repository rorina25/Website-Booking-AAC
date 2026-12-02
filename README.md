# SIP-AAC Dayan Dawood USK — Next.js

Aplikasi **Next.js App Router** untuk informasi, tarif, kalender ketersediaan, dan pengajuan pemesanan Gedung AAC Universitas Syiah Kuala.

> **Catatan implementasi:** aplikasi ini masih berupa frontend. Data booking contoh tersimpan di state browser; autentikasi pengelola dan penyimpanan permanen belum terhubung. Siapkan backend sebelum menerima pengajuan publik.

## Alur Pengajuan

Form pemesanan membuka WhatsApp resmi AAC (`wa.me`) dengan rincian pengajuan yang sudah diisi. WhatsApp dibuka di tab baru; jika browser memblokir pop-up, website langsung mengalihkannya ke WhatsApp di tab yang sama. Pemohon tetap perlu meninjau dan mengirim pesan dari WhatsApp. Pengelola melanjutkan konfirmasi jadwal dan memberikan arahan pembayaran melalui percakapan; website tidak memproses pembayaran.

## Menjalankan di Lokal

Gunakan Node.js 20.9 atau yang lebih baru.

```bash
npm install
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000). Untuk build produksi, jalankan `npm run build`, lalu `npm start`.

## Struktur Utama

- `app/page.jsx` — Halaman interaktif, kalender, tarif, booking, dan dashboard.
- `app/layout.jsx` — Root layout dan metadata Next.js.
- `app/globals.css` — Gaya visual responsif.
- `app/data.js` — Data zona, tarif, dan booking contoh.
- `public/assets/` — Foto Gedung AAC dan dokumentasi kegiatan.
- `public/usk-icon.png` — Lambang Universitas Syiah Kuala.

## Sumber Foto
- Gedung AAC: [Universitas Syiah Kuala](https://usk.ac.id/wp-content/uploads/2025/10/Gedung-AAC.jpg).
- Dokumentasi wisuda: [Universitas Syiah Kuala](https://usk.ac.id/wp-content/uploads/2025/02/2.-USK-Luluskan-1.691-Wisudawan.jpeg) dan [Universitas Syiah Kuala](https://usk.ac.id/wp-content/uploads/2025/02/5.-USK-Luluskan-1.691-Wisudawan.jpeg).
- Galeri kegiatan: [Universitas Syiah Kuala](https://usk.ac.id/wp-content/uploads/2025/02/3.-USK-Luluskan-1.691-Wisudawan.jpeg) dan [Universitas Syiah Kuala](https://usk.ac.id/wp-content/uploads/2025/02/4.-USK-Luluskan-1.691-Wisudawan.jpeg).

## Menjalankan di VS Code

Buka folder proyek di VS Code, jalankan `npm install` di terminal, lalu `npm run dev`. Halaman Next.js berjalan di `http://localhost:3000`.
