# RisetKu — Arsip, Jurnal & Laboratorium Pribadi

RisetKu adalah aplikasi web riset pribadi berbahasa Indonesia untuk menyimpan analisis, jurnal/memo penelitian, paper dan PDF, slide presentasi, panggung kompetensi berbasis bukti, struktur sosial pendukung, serta asisten AI dengan sitasi dokumen. Penyimpanan cloud menggunakan proyek Supabase milik pengguna (Postgres + Auth + Storage + Row-Level Security).

## Fitur Utama

- **Beranda Konstelasi**: grafik jaringan SVG interaktif (seret simpul, pilih dengan klik/keyboard, filter jenis dokumen, tata ulang posisi).
- **Analisis, Jurnal, Paper** (`/analisis`, `/jurnal`, `/paper`): katalog dense yang dapat diperluas, pencarian dan filter status/tahun/label, mode daftar/kisi, tambah/sunting/duplikat/hapus, lampiran PDF ke Supabase Storage, impor JSON, ekspor BibTeX/CSV/JSON, dan telaah AI terstruktur.
- **Studio Slide** (`/slide`): multi-deck dengan 2 deck contoh (11 slide), editor slide (5 tema, 5 layout), susun ulang urutan, mode presentasi (panah keyboard, putar otomatis), dan ekspor kerangka bicara `.md`.
- **Panggung Kompetensi** (`/kompetensi`): sorotan keahlian, orbit simpul kompetensi, tautan ke dokumen bukti arsip, CRUD kompetensi.
- **Struktur Sosial** (`/sosial`): peta empat lapis (lingkar inti, institusional, komunitas ilmiah, publik & kemitraan), pencarian simpul, statistik bentuk dukungan, CRUD relasi.
- **Asisten AI** (`/asisten`): tanya-jawab melalui server Hono/tRPC dengan model yang dideteksi dinamis (`listModels`), sitasi kode dokumen, pilihan cakupan konteks, dan mode fallback lokal dengan pesan degradasi yang jelas saat kuota/kredensial AI tidak tersedia.
- **Empat halaman tentang & profil**: `/tentang-website`, `/tentang-saya`, `/profil-saya` (edit profil + unduh CV), dan `/profil-website` (status integrasi, matriks fitur, log aktivitas, ekspor/impor/reset data).
- **PWA**: manifest, ikon aplikasi, service worker network-first untuk navigasi, dan layout responsif desktop/mobile.

## Menghubungkan Supabase

1. Buat proyek di [supabase.com](https://supabase.com), lalu buka **SQL Editor → New query**.
2. Jalankan isi `supabase/migrations/001_risetku.sql` (atau tombol *Salin SQL / Unduh schema.sql* di modal koneksi aplikasi). Skrip ini membuat tabel, indeks unik `(user_id, external_id)`, kebijakan RLS, dan bucket privat `research-files`.
3. Di aplikasi, klik **Hubungkan Supabase**. Masukkan `Project URL` dan `anon public key` dari **Project Settings → API**. Jangan pernah memasukkan `service_role` key di browser (aplikasi menolaknya).
4. Pada tab **1. Koneksi**, masuk atau daftar akun melalui Supabase Auth (aktifkan provider **Email** di dashboard Supabase).
5. Buka tab **2. Sinkronisasi** lalu pilih *Kirim data lokal ke Supabase* atau *Tarik data cloud ke perangkat*. Selama akun aktif, perubahan baru otomatis di-upsert ke Supabase.

Alternatif konfigurasi awal untuk deployment hasil ekspor kode: salin `.env.example` menjadi `.env` lalu isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`.

## Menjalankan Proyek

```bash
npm install
npm run dev      # Hono API + Vite HMR pada http://localhost:3000
npm run check    # pemeriksaan tipe TypeScript
npm run build    # membangun dist/public dan bundel server dist/boot.js
npm start        # menjalankan server produksi
```

Variabel lingkungan AI (`KIMI_AGENTGW_API_KEY`, `KIMI_AGENTGW_BASE_URL`, `APP_ID`) diinjeksi oleh platform. Model tidak di-hardcode; dipilih saat runtime melalui `listModels()`.

## Struktur Penting

- `src/context/ResearchContext.tsx` — state arsip, cache lokal perangkat, dan operasi sinkronisasi.
- `src/services/supabaseService.ts` — klien Supabase, Auth, query/upsert tabel, dan Storage.
- `src/lib/supabaseSchema.ts` — SQL kanonis yang ditampilkan di antarmuka (sama dengan file migrasi).
- `api/aiRouter.ts` — prosedur tRPC `ai.status`, `ai.ask`, dan `ai.summarize`.
- `src/components/` — konstelasi, katalog, canvas slide, dan modal global.
- `src/pages/` — halaman rute aplikasi.
