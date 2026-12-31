import { useEffect, useRef, useState } from "react";
import { Cloud, Database, Download, HardDrive, RefreshCw, ShieldCheck, Upload } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/providers/trpc";
import { useResearch } from "@/context/ResearchContext";
import { Modal } from "@/components/Modal";

export default function WebsiteProfilePage() {
  const ctx = useResearch();
  const aiStatus = trpc.ai.status.useQuery(undefined, { retry: false });
  const [storageInfo, setStorageInfo] = useState<string>("Belum diperiksa");
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState("");
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    navigator.storage?.estimate?.().then((est) => {
      if (est.usage !== undefined) setStorageInfo(`${(est.usage / 1024).toFixed(0)} KB terpakai oleh browser`);
    }).catch(() => undefined);
  }, [ctx.items, ctx.slides]);

  const statusLabel = ctx.supabaseStatus === "connected" ? "Terhubung" : ctx.supabaseStatus === "connecting" ? "Menghubungkan" : ctx.supabaseStatus === "error" ? "Perlu perhatian" : "Belum terhubung";
  let hostLabel = "Belum dikonfigurasi";
  try { if (ctx.supabaseConfig.url) hostLabel = new URL(ctx.supabaseConfig.url).hostname; } catch { hostLabel = "URL tidak valid"; }

  const importFromFile = async (file: File) => {
    try {
      await ctx.importAll(JSON.parse(await file.text()));
      toast.success("Cadangan berhasil dipulihkan");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal membaca file cadangan");
    }
  };

  return (
    <div className="website-profile-page">
      <header className="website-id-hero">
        <div>
          <span className="eyebrow">PROFIL WEBSITE · KARTU TEKNIS</span>
          <h1>RisetKu <em>v1.0.0</em></h1>
          <p>Platform arsip penelitian pribadi dengan konektor Supabase native, asisten AI berbasis konteks server, dan kapabilitas Progressive Web App (PWA).</p>
          <div className="button-row">
            <button type="button" className="btn btn-dark" onClick={() => ctx.setSupabaseModalOpen(true)}><Cloud size={16} /> Kelola koneksi Supabase</button>
            <button type="button" className="btn btn-outline" onClick={ctx.exportAll}><Download size={16} /> Cadangkan semua (JSON)</button>
          </div>
        </div>
        <dl className="website-spec-grid">
          <div><dt>Nama produk</dt><dd>RisetKu</dd></div>
          <div><dt>Versi</dt><dd>1.0.0 · Edisi Arsip</dd></div>
          <div><dt>Dibangun</dt><dd>31 Desember 2026</dd></div>
          <div><dt>Bahasa antarmuka</dt><dd>Bahasa Indonesia</dd></div>
          <div><dt>Frontend</dt><dd>React 19 · TypeScript · Vite</dd></div>
          <div><dt>Server & AI</dt><dd>Hono · tRPC · AI SDK</dd></div>
          <div><dt>Database eksternal</dt><dd>Supabase Postgres + RLS</dd></div>
          <div><dt>Mode aplikasi</dt><dd>Responsif · Installable PWA</dd></div>
        </dl>
      </header>

      <section className="health-grid">
        <div className="health-card">
          <div className="health-card-head"><Database size={20} /><span className={`health-badge ${ctx.supabaseStatus}`}>{statusLabel}</span></div>
          <h3>Integrasi Supabase</h3>
          <dl className="mini-dl"><div><dt>Host proyek</dt><dd className="mono">{hostLabel}</dd></div><div><dt>Akun aktif</dt><dd>{ctx.supabaseUser?.email || "Belum masuk"}</dd></div><div><dt>Sinkron terakhir</dt><dd>{ctx.lastSyncedAt ? new Date(ctx.lastSyncedAt).toLocaleString("id-ID") : "—"}</dd></div></dl>
          <button type="button" className="btn btn-outline btn-compact" onClick={() => ctx.setSupabaseModalOpen(true)}>Buka pengaturan & sinkron</button>
        </div>

        <div className="health-card">
          <div className="health-card-head"><RefreshCw size={20} /><span className={`health-badge ${aiStatus.data?.available ? "connected" : "error"}`}>{aiStatus.data?.available ? "Model aktif" : "Cadangan lokal"}</span></div>
          <h3>Layanan Asisten AI</h3>
          <dl className="mini-dl"><div><dt>Model bawaan</dt><dd className="mono">{aiStatus.data?.defaultModelId || "Belum terdeteksi"}</dd></div><div><dt>Jumlah model tersedia</dt><dd>{aiStatus.data?.modelCount ?? "—"}</dd></div><div><dt>Kredensial</dt><dd>Server-side (terlindungi)</dd></div></dl>
          <button type="button" className="btn btn-outline btn-compact" onClick={() => { aiStatus.refetch(); toast.info("Memeriksa ulang status layanan model…"); }}>Uji ulang koneksi AI</button>
        </div>

        <div className="health-card">
          <div className="health-card-head"><HardDrive size={20} /><span className="health-badge local">Lokal + cloud</span></div>
          <h3>Penyimpanan Perangkat</h3>
          <dl className="mini-dl"><div><dt>Status cache</dt><dd>{storageInfo}</dd></div><div><dt>Jumlah objek lokal</dt><dd>{ctx.items.length + ctx.competencies.length + ctx.slides.length + ctx.social.length} item</dd></div><div><dt>Sinkronisasi lintas perangkat</dt><dd>{ctx.supabaseUser ? "Aktif via Supabase" : "Butuh login Supabase"}</dd></div></dl>
          <button type="button" className="btn btn-outline btn-compact" onClick={() => navigator.storage?.estimate?.().then((est) => setStorageInfo(`${((est.usage || 0) / 1024).toFixed(1)} KB terpakai`))}>Periksa ruang penyimpanan</button>
        </div>
      </section>

      <section className="spec-matrix-section">
        <div className="section-head-editorial"><div><span className="eyebrow">MATRIKS KEMAMPUAN</span><h2>Spesifikasi fungsional</h2></div></div>
        <div className="table-scroll">
          <table className="spec-table">
            <thead><tr><th>Modul</th><th>Lokasi rute</th><th>Tujuan penyimpanan</th><th>Format keluaran</th></tr></thead>
            <tbody>
              <tr><td>Analisis</td><td className="mono">/analisis</td><td>localStorage + Supabase research_items</td><td>BibTeX, CSV, JSON</td></tr>
              <tr><td>Jurnal</td><td className="mono">/jurnal</td><td>localStorage + Supabase research_items</td><td>BibTeX, CSV, JSON</td></tr>
              <tr><td>Paper</td><td className="mono">/paper</td><td>research_items + Storage bucket research-files</td><td>BibTeX, CSV, DOI link</td></tr>
              <tr><td>Slide</td><td className="mono">/slide</td><td>Supabase decks & slides</td><td>Presentasi layar penuh, .md</td></tr>
              <tr><td>Kompetensi</td><td className="mono">/kompetensi</td><td>Supabase competencies</td><td>Tautan bukti langsung</td></tr>
              <tr><td>Struktur Sosial</td><td className="mono">/sosial</td><td>Supabase social_connections</td><td>Peta SVG interaktif</td></tr>
              <tr><td>Profil</td><td className="mono">/profil-saya</td><td>Supabase research_profiles</td><td>CV Markdown (.md)</td></tr>
              <tr><td>Asisten AI</td><td className="mono">/asisten</td><td>Server gateway + riwayat browser</td><td>Jawaban + sitasi, .md</td></tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="shortcuts-data-grid">
        <div className="shortcuts-box">
          <span className="eyebrow">PINTASAN & AKSESIBILITAS</span>
          <h2>Kontrol papan ketik</h2>
          <ul className="shortcut-list">
            <li><span>Buka pencarian global</span><kbd>Ctrl / ⌘ + K</kbd></li>
            <li><span>Tutup modal / dialog</span><kbd>Esc</kbd></li>
            <li><span>Navigasi antar slide saat presentasi</span><kbd>← →</kbd></li>
            <li><span>Kirim pesan AI (baris baru: Shift+Enter)</span><kbd>Enter</kbd></li>
            <li><span>Geser posisi simpul konstelasi terfokus</span><kbd>Panah keyboard</kbd></li>
          </ul>
          <div className="env-config-note">
            <ShieldCheck size={18} />
            <p><b>Konfigurasi permanen via environment:</b> untuk hasil ekspor kode, Anda juga dapat mengisi <code>VITE_SUPABASE_URL</code> dan <code>VITE_SUPABASE_ANON_KEY</code> pada <code>.env</code> agar koneksi terisi otomatis tanpa mengetik ulang.</p>
          </div>
        </div>

        <div className="activity-box">
          <span className="eyebrow">JEJAK AKTIVITAS LOKAL</span>
          <h2>Aktivitas terbaru</h2>
          <div className="activity-list">
            {ctx.activity.slice(0, 8).map((a) => (
              <div key={a.id} className="activity-row"><span className="mono">{new Date(a.timestamp).toLocaleDateString("id-ID", { day: "2-digit", month: "short" })}</span><p>{a.message}</p></div>
            ))}
          </div>
        </div>
      </section>

      <section className="data-management-band">
        <div>
          <span className="mono-label">PORTABILITAS & PEMULIHAN DATA</span>
          <h2>Kendali penuh atas data Anda</h2>
          <p>Unduh satu berkas cadangan lengkap, pulihkan ke perangkat lain, atau kembalikan isi contoh bawaan untuk demonstrasi.</p>
        </div>
        <div className="button-row">
          <button type="button" className="btn btn-dark" onClick={ctx.exportAll}><Download size={16} /> Ekspor JSON lengkap</button>
          <button type="button" className="btn btn-outline" onClick={() => fileRef.current?.click()}><Upload size={16} /> Impor dari file JSON</button>
          <input ref={fileRef} type="file" accept=".json,application/json" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) importFromFile(f); e.target.value = ""; }} />
          <button type="button" className="btn btn-ghost" onClick={() => { setImportText(""); setImportOpen(true); }}>Tempel JSON manual</button>
          <button type="button" className="btn btn-ghost danger-text" onClick={() => { if (window.confirm("Ganti seluruh data lokal dengan data contoh awal? Pastikan Anda sudah mengekspor cadangan.")) ctx.resetDemo(); }}>Reset ke data contoh</button>
        </div>
      </section>

      <Modal open={importOpen} onOpenChange={setImportOpen} title="Impor JSON manual" description="Tempel isi berkas cadangan RisetKu ke kotak teks ini." size="md">
        <div className="form-stack">
          <textarea className="manual-json-input" rows={8} value={importText} onChange={(e) => setImportText(e.target.value)} placeholder='{"items": [...], "slides": [...]}' />
          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setImportOpen(false)}>Batal</button>
            <button type="button" className="btn btn-dark" onClick={async () => { try { await ctx.importAll(JSON.parse(importText)); toast.success("Data berhasil diimpor"); setImportOpen(false); } catch (err) { toast.error(err instanceof Error ? err.message : "JSON tidak valid"); } }}>Impor data</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
