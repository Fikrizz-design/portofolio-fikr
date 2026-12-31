import type { Competency, Deck, ResearchItem, ResearchProfile, Slide, SocialConnection } from "@/types/research";

const now = "2026-12-30T09:00:00.000Z";

export const SEED_PROFILE: ResearchProfile = {
  name: "M Fikri Surya Firdaus",
  pronouns: "",
  title: "Siswa RPL & Pengembang Aplikasi",
  institution: "SMKN 1 Alas",
  location: "Indonesia",
  bio: "Belajar Rekayasa Perangkat Lunak sambil membuat aplikasi Android, website, melatih AI, dan meneliti masalah di sekitar untuk dicarikan solusinya.",
  story: "Saya ingin ilmu RPL berguna untuk lingkungan sendiri: mengamati masalah setempat, menelitinya, lalu membuat inovasi yang bisa dipakai.",
  email: "",
  website: "",
  orcid: "",
  linkedin: "",
  github: "",
  researchInterests: ["Aplikasi Android", "Website Statis", "Melatih AI", "Riset Masalah Setempat", "Inovasi"],
  education: [{ degree: "Rekayasa Perangkat Lunak (RPL)", school: "SMKN 1 Alas", year: "Sekarang" }],
  updatedAt: now,
};

export const SEED_ITEMS: ResearchItem[] = [];

export const SEED_COMPETENCIES: Competency[] = [
  { id: "cp-1", code: "CP-1", name: "Pembuatan Aplikasi Android", domain: "Metode", level: 50, years: 1, summary: "Membuat aplikasi Android.", tools: [], evidenceIds: [], accent: "#2dd4bf", updatedAt: now },
  { id: "cp-2", code: "CP-2", name: "Website Statis", domain: "Metode", level: 50, years: 1, summary: "Membuat website statis yang rapi di HP.", tools: [], evidenceIds: [], accent: "#2dd4bf", updatedAt: now },
  { id: "cp-3", code: "CP-3", name: "Melatih AI", domain: "Metode", level: 50, years: 1, summary: "Menyiapkan data dan melatih model AI.", tools: [], evidenceIds: [], accent: "#2dd4bf", updatedAt: now },
  { id: "cp-4", code: "CP-4", name: "Riset Masalah Setempat", domain: "Metode", level: 50, years: 1, summary: "Meneliti mendalam masalah di lingkungan sekitar.", tools: [], evidenceIds: [], accent: "#2dd4bf", updatedAt: now },
  { id: "cp-5", code: "CP-5", name: "Inovasi", domain: "Metode", level: 50, years: 1, summary: "Merancang solusi dari hasil riset.", tools: [], evidenceIds: [], accent: "#2dd4bf", updatedAt: now },
];

export const SEED_SOCIAL: SocialConnection[] = [];

export const SEED_DECKS: Deck[] = [
  {
    id: "deck-1",
    title: "Jaringan, Bukti, dan Keputusan Publik",
    subtitle: "Sintesis riset 2025–2026 tentang bagaimana informasi dipercaya dan diperbaiki",
    category: "Keynote Riset",
    duration: "18 menit · 6 slide",
    updatedAt: "2026-12-29T10:00:00.000Z",
  },
  {
    id: "deck-2",
    title: "Merancang Riset yang Dapat Diaudit",
    subtitle: "Prinsip metodologi terbuka dari lapangan hingga model komputasional",
    category: "Kuliah Metodologi",
    duration: "14 menit · 5 slide",
    updatedAt: "2026-12-20T10:00:00.000Z",
  },
];

export const SEED_SLIDES: Slide[] = [
  { id: "sl-1", deckId: "deck-1", eyebrow: "SINTESIS RISET · 2026", title: "Jaringan, Bukti, dan Keputusan Publik", body: "Mengapa arus informasi tidak cukup diukur dari seberapa cepat ia bergerak—melainkan dari siapa yang memperbaikinya saat keliru.", bullets: [], theme: "ink", layout: "statement", metric: "2025—26", metricLabel: "Dua tahun observasi", chartValues: [], chartLabels: [] },
  { id: "sl-2", deckId: "deck-1", eyebrow: "TEMUAN UTAMA 01", title: "Perantara lokal memangkas koreksi pesan hingga 37%", body: "Derajat koneksi bukan satu-satunya penentu. Kepercayaan yang terbentuk sebelum krisis menjadi katalis ketika pesan resmi terlambat.", bullets: [], theme: "coral", layout: "network", metric: "37%", metricLabel: "Percepatan koreksi informasi", chartValues: [], chartLabels: [] },
  { id: "sl-3", deckId: "deck-1", eyebrow: "BUKTI KUANTITATIF", title: "Empat lapis jaringan, satu pola yang konsisten", body: "Konsistensi lintas gelombang pengamatan menguatkan interpretasi kausal terbatas.", bullets: [], theme: "paper", layout: "chart", metric: "N = 1.240", metricLabel: "Percakapan teranalisis", chartValues: [42, 58, 71, 86], chartLabels: ["Gel. 1", "Gel. 2", "Gel. 3", "Gel. 4"] },
  { id: "sl-4", deckId: "deck-1", eyebrow: "TEMUAN UTAMA 02", title: "Data jejak digital tidak pernah mewakili semua orang secara netral", body: "Perbedaan akses perangkat dan kualitas sinyal menghasilkan ketimpangan spasial yang terukur.", bullets: ["Wilayah peri-urban terwakili 2,4× lebih rendah", "Koreksi post-stratifikasi menurunkan galat 19%", "Bias moda transportasi tetap perlu validasi survei"], theme: "mustard", layout: "bullets", metric: "2,4×", metricLabel: "Kesenjangan representasi", chartValues: [], chartLabels: [] },
  { id: "sl-5", deckId: "deck-1", eyebrow: "PRINSIP KERJA", title: "“Bukti bukan tujuan akhir. Ia adalah awal dari percakapan yang lebih jujur.”", body: "Prinsip ini menautkan catatan lapangan, audit data, dan disain kebijakan partisipatif.", bullets: [], theme: "sage", layout: "quote", chartValues: [], chartLabels: [] },
  { id: "sl-6", deckId: "deck-1", eyebrow: "AGENDA BERIKUTNYA", title: "Dari arsip pasif menuju infrastruktur ingatan kolektif", body: "Tiga langkah untuk tahap berikutnya:", bullets: ["Replikasi longitudinal di empat kota baru", "Buka protokol audit dan kamus anotasi", "Libatkan warga sebagai pemilik taksonomi data"], theme: "ink", layout: "bullets", metric: "3", metricLabel: "Prioritas 2027", chartValues: [], chartLabels: [] },
  { id: "sl-7", deckId: "deck-2", eyebrow: "KULIAH METODOLOGI", title: "Merancang Riset yang Dapat Diaudit", body: "Transparansi bukan hiasan di akhir paper, melainkan arsitektur yang dibangun sejak pertanyaan dirumuskan.", bullets: [], theme: "ink", layout: "statement", metric: "5 bab", metricLabel: "Alur kerja riset", chartValues: [], chartLabels: [] },
  { id: "sl-8", deckId: "deck-2", eyebrow: "LAPIS 01", title: "Tulis keputusan sebelum melihat hasil", body: "Catatan praregistrasi melindungi peneliti dari godaan rasionalisasi pasca-hoc.", bullets: ["Tetapkan kriteria inklusi sebelum pengambilan data", "Pisahkan analisis eksploratori dan konfirmatori", "Catat penyimpangan protokol secara terbuka"], theme: "paper", layout: "bullets", chartValues: [], chartLabels: [] },
  { id: "sl-9", deckId: "deck-2", eyebrow: "LAPIS 02", title: "Uji kegagalan model secara sengaja", body: "Model terbaik pun memiliki zona buta. Peta kesalahan lebih jujur daripada satu angka akurasi.", bullets: [], theme: "coral", layout: "chart", metric: "20%", metricLabel: "Sampel audit manual minimum", chartValues: [64, 38, 52, 29], chartLabels: ["Istilah ganda", "Ironi", "Kutipan", "Jelas"] },
  { id: "sl-10", deckId: "deck-2", eyebrow: "LAPIS 03", title: "Etika adalah prosedur berlapis, bukan lembar persetujuan", body: "Anonimisasi, persetujuan komunitas, dan hak menarik diri berjalan bersama sepanjang siklus riset.", bullets: [], theme: "sage", layout: "quote", chartValues: [], chartLabels: [] },
  { id: "sl-11", deckId: "deck-2", eyebrow: "PENUTUP", title: "Simpan jejak berpikirnya, bukan hanya kesimpulannya", body: "Analisis mentah, memo kegagalan, dan versi draf adalah bagian dari pengetahuan—dan layak disimpan dengan terstruktur.", bullets: [], theme: "mustard", layout: "statement", metric: "100%", metricLabel: "Jejak keputusan tercatat", chartValues: [], chartLabels: [] },
];
