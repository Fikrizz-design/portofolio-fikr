import { useEffect, useState } from "react";
import { Check, Cloud, Copy, Database, Download, KeyRound, Loader2, LogOut, ShieldCheck, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { Modal } from "./Modal";
import { useResearch } from "@/context/ResearchContext";
import { SUPABASE_SQL } from "@/lib/supabaseSchema";

function isServiceRoleKey(key: string): boolean {
  try {
    const payload = JSON.parse(atob(key.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return payload.role === "service_role";
  } catch {
    return false;
  }
}

export function SupabaseModal() {
  const ctx = useResearch();
  const [tab, setTab] = useState<"koneksi" | "sinkron" | "sql">("koneksi");
  const [url, setUrl] = useState("");
  const [anonKey, setAnonKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (ctx.supabaseModalOpen) {
      setUrl(ctx.supabaseConfig.url);
      setAnonKey(ctx.supabaseConfig.anonKey);
    }
  }, [ctx.supabaseModalOpen, ctx.supabaseConfig]);

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^https:\/\/.+\.supabase\.co/.test(url.trim()) && !url.trim().startsWith("http://localhost")) {
      toast.error("Project URL tidak valid. Contoh: https://abcdefgh.supabase.co");
      return;
    }
    if (anonKey.trim().length < 20) {
      toast.error("Masukkan anon public key Supabase yang lengkap.");
      return;
    }
    if (isServiceRoleKey(anonKey)) {
      toast.error("Jangan gunakan service_role key di browser. Gunakan anon public key yang aman dengan RLS.");
      return;
    }
    setBusy(true);
    const ok = await ctx.connectSupabase({ url: url.trim(), anonKey: anonKey.trim() });
    setBusy(false);
    if (ok) setTab("koneksi");
  };

  const copySql = async () => {
    await navigator.clipboard.writeText(SUPABASE_SQL);
    setCopied(true);
    toast.success("SQL disalin ke papan klip");
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadSql = () => {
    const blob = new Blob([SUPABASE_SQL], { type: "application/sql" });
    const href = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = href;
    a.download = "risetku-supabase-schema.sql";
    a.click();
    URL.revokeObjectURL(href);
  };

  const runSync = async (type: "push" | "pull") => {
    if (type === "pull" && !window.confirm("Menarik data dari Supabase akan menimpa koleksi lokal yang tidak kosong dengan versi cloud. Lanjutkan?")) return;
    setBusy(true);
    if (type === "push") await ctx.pushToSupabase();
    else await ctx.pullFromSupabase();
    setBusy(false);
  };

  return (
    <Modal
      open={ctx.supabaseModalOpen}
      onOpenChange={ctx.setSupabaseModalOpen}
      title="Pusat Koneksi Supabase"
      description="Hubungkan arsip pribadi Anda ke Postgres, Auth, dan Storage milik proyek Supabase sendiri."
      size="lg"
    >
      <div className="tab-bar" role="tablist" aria-label="Menu Supabase">
        <button type="button" role="tab" aria-selected={tab === "koneksi"} className={tab === "koneksi" ? "active" : ""} onClick={() => setTab("koneksi")}>
          <Cloud size={15} /> 1. Koneksi
        </button>
        <button type="button" role="tab" aria-selected={tab === "sinkron"} className={tab === "sinkron" ? "active" : ""} onClick={() => setTab("sinkron")}>
          <Database size={15} /> 2. Sinkronisasi
        </button>
        <button type="button" role="tab" aria-selected={tab === "sql"} className={tab === "sql" ? "active" : ""} onClick={() => setTab("sql")}>
          <ShieldCheck size={15} /> 3. SQL & Storage
        </button>
      </div>

      <div className={`status-banner status-${ctx.supabaseStatus}`}>
        <span className="status-dot" />
        <p>{ctx.supabaseMessage}</p>
      </div>

      {tab === "koneksi" && (
        <form onSubmit={handleConnect} className="form-stack">
          <div className="notice-box">
            <strong>Di mana menemukannya?</strong>
            <p>Buka Supabase Dashboard → <b>Project Settings → API</b>. Salin <b>Project URL</b> dan kunci <b>anon public</b> (bukan service_role).</p>
          </div>
          <label className="field">
            <span>Supabase Project URL</span>
            <input type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://xxxxxxxxxxxx.supabase.co" autoComplete="url" />
          </label>
          <label className="field">
            <span>Anon public key</span>
            <textarea rows={3} value={anonKey} onChange={(e) => setAnonKey(e.target.value)} placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9…" className="mono-input" />
          </label>
          <p className="form-hint">Kunci anon memang dirancang untuk sisi klien—akses datanya dijaga oleh Row-Level Security (RLS). Kunci ini hanya disimpan di browser Anda.</p>

          <div className="modal-actions split">
            <div>
              {ctx.supabaseConfig.url && (
                <button type="button" className="btn btn-ghost danger-text" onClick={ctx.disconnectSupabase}>Putus koneksi</button>
              )}
            </div>
            <button type="submit" className="btn btn-dark" disabled={busy}>
              {busy ? <Loader2 size={16} className="spin" /> : <Cloud size={16} />}
              Simpan & uji koneksi
            </button>
          </div>

          {ctx.supabaseStatus === "connected" && (
            <div className="auth-panel">
              <h4><KeyRound size={16} /> Autentikasi pemilik arsip</h4>
              {ctx.supabaseUser ? (
                <div className="auth-signed">
                  <div><strong>{ctx.supabaseUser.email}</strong><small>Akun Supabase aktif — tulis otomatis ke cloud berjalan untuk arsip baru/diubah.</small></div>
                  <button type="button" className="btn btn-ghost" onClick={ctx.logoutSupabase}><LogOut size={15} /> Keluar</button>
                </div>
              ) : (
                <div className="form-stack">
                  <p className="form-hint">Gunakan akun Supabase Auth Anda agar data tersimpan di bawah user_id Anda. Aktifkan provider Email di Supabase Authentication → Providers.</p>
                  <div className="form-grid-2">
                    <label className="field"><span>Email</span><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="anda@email.com" /></label>
                    <label className="field"><span>Kata sandi</span><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Minimal 6 karakter" /></label>
                  </div>
                  <div className="button-row">
                    <button type="button" className="btn btn-dark" disabled={busy || !email || password.length < 6} onClick={async () => { setBusy(true); await ctx.loginSupabase(email, password, "login"); setBusy(false); }}>Masuk akun</button>
                    <button type="button" className="btn btn-outline" disabled={busy || !email || password.length < 6} onClick={async () => { setBusy(true); await ctx.loginSupabase(email, password, "register"); setBusy(false); }}>Daftar akun baru</button>
                  </div>
                </div>
              )}
            </div>
          )}
        </form>
      )}

      {tab === "sinkron" && (
        <div className="form-stack">
          <div className="sync-stats">
            <div><strong>{ctx.items.length}</strong><span>Arsip lokal</span></div>
            <div><strong>{ctx.competencies.length}</strong><span>Kompetensi</span></div>
            <div><strong>{ctx.slides.length}</strong><span>Slide</span></div>
            <div><strong>{ctx.lastSyncedAt ? new Date(ctx.lastSyncedAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }) : "—"}</strong><span>Sinkron terakhir</span></div>
          </div>
          {!ctx.supabaseUser ? (
            <div className="notice-box">
              <strong>Masuk akun diperlukan untuk sinkronisasi pribadi</strong>
              <p>Buka tab <b>1. Koneksi</b>, sambungkan proyek, lalu masuk atau daftar akun Supabase Auth di bagian bawah.</p>
            </div>
          ) : (
            <div className="notice-box">
              <strong>Akun aktif: {ctx.supabaseUser.email}</strong>
              <p>Perubahan baru pada arsip, kompetensi, jejaring sosial, slide, dan profil otomatis di-upsert ke Supabase saat Anda menyimpannya.</p>
            </div>
          )}
          <div className="sync-actions-grid">
            <div className="sync-box">
              <UploadCloud size={24} />
              <h4>Kirim data lokal ke cloud</h4>
              <p>Menyalin seluruh isi perangkat ini ke Supabase tanpa menghapus entri cloud lain yang tidak ada di perangkat.</p>
              <button type="button" className="btn btn-dark" disabled={busy || !ctx.supabaseUser} onClick={() => runSync("push")}>
                {busy ? <Loader2 size={16} className="spin" /> : <UploadCloud size={16} />} Kirim lokal → Supabase
              </button>
            </div>
            <div className="sync-box">
              <Download size={24} />
              <h4>Tarik data cloud ke perangkat</h4>
              <p>Memuat data dari akun Supabase Anda ke perangkat ini. Cocok saat membuka RisetKu di laptop atau ponsel lain.</p>
              <button type="button" className="btn btn-outline" disabled={busy || !ctx.supabaseUser} onClick={() => runSync("pull")}>
                <Download size={16} /> Supabase → perangkat ini
              </button>
            </div>
          </div>
          {ctx.lastSyncedAt && <p className="form-hint">Terakhir sinkron: {new Date(ctx.lastSyncedAt).toLocaleString("id-ID")}</p>}
        </div>
      )}

      {tab === "sql" && (
        <div className="form-stack">
          <div className="sql-steps">
            <p><b>Langkah 1.</b> Buka proyek Anda di dashboard.supabase.com → menu <b>SQL Editor</b> → <b>New query</b>.</p>
            <p><b>Langkah 2.</b> Salin atau unduh SQL di bawah, tempelkan, lalu klik <b>Run</b>. Skrip ini aman dijalankan ulang.</p>
            <p><b>Langkah 3.</b> Kembali ke tab Koneksi untuk menguji dan masuk akun. Skrip otomatis membuat tabel, RLS, serta bucket privat <code>research-files</code>.</p>
          </div>
          <div className="button-row">
            <button type="button" className="btn btn-dark" onClick={copySql}>{copied ? <Check size={16} /> : <Copy size={16} />} {copied ? "Tersalin" : "Salin SQL"}</button>
            <button type="button" className="btn btn-outline" onClick={downloadSql}><Download size={16} /> Unduh schema.sql</button>
          </div>
          <pre className="sql-preview"><code>{SUPABASE_SQL}</code></pre>
        </div>
      )}
    </Modal>
  );
}
