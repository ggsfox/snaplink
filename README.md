# SnapLink — Instant Image & Screenshot to Direct Link

![Preview SnapLink](preview.png)

Aplikasi web ringan untuk mengubah foto dan screenshot menjadi *direct link* publik (`.png`, `.jpg`, `.webp`, `.gif`) yang siap dikirim ke AI (seperti ChatGPT saat terkena batas upload gambar) tanpa API key pihak ketiga.

Dibangun dengan arsitektur **serverless** menggunakan **Cloudflare Workers** dan **Cloudflare R2 Object Storage**.

## ✨ Fitur Utama
- **Input Fleksibel:** Drag & drop, pilih file manual, atau tempel langsung dari clipboard (`Ctrl + V`).
- **Kompresi Client-Side:** Mengurangi ukuran file JPG/WebP langsung di browser sebelum diunggah.
- **Direct Link Ramah AI:** Menghasilkan URL langsung berakhiran ekstensi gambar asli beserta tombol salin format prompt ChatGPT, Markdown, dan HTML.
- **Hapus Otomatis (TTL):** Pengguna dapat memilih masa aktif gambar (**1 jam, 1 hari, 7 hari, 15 hari, atau 30 hari**) yang dibersihkan otomatis oleh Cloudflare Cron Triggers.
- **Riwayat Lokal:** Menyimpan riwayat upload langsung di `localStorage` browser tanpa perlu sistem login.
- **Tanpa API Key & Bebas CORS:** Menggunakan backend Cloudflare Worker pribadi.

## 🛠️ Teknologi yang Digunakan
- **Frontend:** HTML5, Vanilla JavaScript, Tailwind CSS (CDN)
- **Backend:** Cloudflare Workers
- **Storage:** Cloudflare R2 Object Storage
- **Penjadwalan:** Cloudflare Cron Triggers (`0 * * * *`)

## 🚀 Cara Menjalankan Sendiri (Self-Hosting)

1. **Buat R2 Bucket** di Cloudflare Dashboard dengan nama `snaplink-images`.
2. **Buat Cloudflare Worker**, salin isi file `worker.js`, lalu **Deploy**.
3. **Hubungkan Binding R2** pada menu *Settings → Bindings*:
   - Variable name: `BUCKET`
   - R2 Bucket: `snaplink-images`
4. **Aktifkan Cron Trigger** di *Settings → Trigger Events* dengan jadwal `0 * * * *` untuk pembersihan otomatis setiap jam.
5. **Deploy Frontend:** Unggah `index.html` ke Cloudflare Pages (atau buka langsung di browser) dan masukkan URL Worker Anda.

## 🔒 Keamanan & Privasi
- Batas ukuran upload dibatasi maksimal **10 MB**.
- Tidak ada kredensial atau API key yang disimpan di sisi frontend.
- Link yang sudah melewati masa aktif akan mengembalikan status `410 Gone` dan dihapus dari penyimpanan.

---
Dibuat oleh **[Gagas]** • 2026
