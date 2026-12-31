import { Link } from "react-router";
import { ArrowRight, ArrowUpRight, Cloud, Cpu, Database, LockKeyhole, Server, ShieldCheck } from "lucide-react";
import { trpc } from "@/providers/trpc";
import { useResearch } from "@/context/ResearchContext";

const MODULES = [
  { to: "/analisis", title: "Analisis", desc: "Catatan model, eksperimen, dan audit data dengan tag serta tautan kompetensi." },
  { to: "/jurnal", title: "Jurnal", desc: "Memo harian, refleksi posisi peneliti, dan catatan keputusan metodologis." },
  { to: "/paper", title: "Paper", desc: "Bibliografi lengkap dengan penulis, DOI, status terbit, BibTeX, CSV, dan lampiran PDF." },
  { to: "/slide", title: "Studio Slide", desc: "Multi-deck berbasis slide canvas 16:9 dengan mode presentasi dan kerangka bicara." },
  { to: "/kompetensi", title: "Panggung Kompetensi", desc: "Vitrin keahlian berbasis bukti yang tertaut ke dokumen arsip." },
  { to: "/sosial", title: "Struktur Sosial", desc: "Peta empat lapis dukungan sosial di balik riset Anda." },
  { to: "/asisten", title: "Asisten AI", desc: "Tanya-jawab dengan konteks arsip yang dapat dipilih serta sitasi kode dokumen." },
];

export default function AboutWebsitePage() {
  const { setSupabaseModalOpen, supabaseStatus, items } = useResearch();
  const aiStatus = trpc.ai.status.useQuery(undefined, { retry: false, staleTime: 60_000 });

  return (
    <div className="about-page">
      <section className="about-web-hero">
        <div className="awh-main">
          <span className="mono-label">TENTANG WEBSITE · MANIFESTO PRODUK</span>
          <h1>Portofolio dan ruang riset M Fikri Surya Firdaus: karya, sertifikat, lomba, dan proses belajarnya.</h1>
          <p>RisetKu dirancang sebagai laboratorium pribadi yang tenang: cukup terstruktur untuk membuat bibliografi rapi, cukup luwes untuk menyimpan keraguan, dan cukup terhubung untuk memanggil kembali ingatan saat Anda membutuhkannya.</p>
          <div className="button-row">
            <button type="button" className="btn btn-dark" onClick={() => setSupabaseModalOpen(true)}><Cloud size={16} /> Hubungkan Supabase</button>
            <Link to="/" className="btn btn-outline">Masuk ke konstelasi <ArrowRight size={16} /></Link>
          </div>
        </div>
        <div className="awh-side">
          <div className="awh-stamp">
            <span className="mono">ARSITEKTUR</span>
            <strong>Local-first.</strong>
            <strong>Supabase-synced.</strong>
            <strong>AI-grounded.</strong>
          </div>
          <dl className="spec-list">
            <div><dt>Status Supabase</dt><dd>{supabaseStatus === "connected" ? "Terhubung" : "Siap dihubungkan"}</dd></div>
            <div><dt>Layanan model AI</dt><dd>{aiStatus.isLoading ? "Memeriksa…" : aiStatus.data?.available ? "Aktif" : "Mode lokal siap"}</dd></div>
            <div><dt>Dokumen tercurahkan</dt><dd>{items.length} entri awal + entri Anda</dd></div>
          </dl>
        </div>
      </section>

      <section className="editorial-essay">
        <div className="essay-aside"><span className="eyebrow">ALASAN DESAIN</span><h2>Mengapa katalog yang tenang tetap penting di era AI?</h2></div>
        <div className="essay-body">
          <p className="dropcap">Karena model bahasa bekerja paling baik ketika ingatannya disusun dengan disiplin. Paper yang tersebar di folder unduhan, analisis yang terkubur di notebook tanpa judul, dan refleksi lapangan di aplikasi catatan terpisah membuat peneliti kehilangan konteks.</p>
          <p>RisetKu menyatukan tiga bentuk pengetahuan tersebut dalam satu model arsip. Setiap dokumen memiliki kode tetap (seperti <span className="mono">AN-01</span> atau <span className="mono">PP-03</span>) sehingga jawaban asisten AI dapat menunjuk sumber secara eksplisit, dan setiap klaim dari luar arsip diberi penanda tersendiri.</p>
        </div>
      </section>

      <section className="architecture-section">
        <div className="section-head-editorial"><div><span className="eyebrow">ARSITEKTUR DATA</span><h2>Bagaimana informasi mengalir</h2></div></div>
        <div className="architecture-diagram" aria-label="Diagram aliran data RisetKu">
          <div className="arch-node arch-client">
            <Cpu size={22} />
            <span className="mono-label">ANTARMUKA</span>
            <h3>Browser & PWA RisetKu</h3>
            <p>React, cache lokal perangkat untuk kenyamanan kerja, dan kunci anon publik.</p>
          </div>
          <div className="arch-connector"><ArrowRight size={22} /><span>HTTPS</span></div>
          <div className="arch-branch">
            <div className="arch-node arch-supabase">
              <Database size={20} />
              <span className="mono-label">PENYIMPANAN UTAMA ANDA</span>
              <h3>Supabase</h3>
              <ul>
                <li><b>Postgres</b> — tabel arsip, kompetensi, jejaring, slide, profil</li>
                <li><b>Auth</b> — identitas pemilik akun</li>
                <li><b>Storage</b> — bucket privat berkas PDF</li>
                <li><b>RLS</b> — hanya pemilik dapat mengubah datanya</li>
              </ul>
            </div>
            <div className="arch-node arch-server">
              <Server size={20} />
              <span className="mono-label">SERVER SITUS (HONO + tRPC)</span>
              <h3>Gerbang AI Terlindungi</h3>
              <p>Kredensial model disimpan hanya di server. Browser mengirim pertanyaan dan potongan konteks terpilih; jawaban kembali bersama model yang dipakai.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="module-index-section">
        <div className="section-head-editorial"><div><span className="eyebrow">INVENTARIS MODUL</span><h2>Tujuh ruang, satu konstelasi</h2></div></div>
        <div className="module-ruled-list">
          {MODULES.map((m) => (
            <Link key={m.to} to={m.to} className="module-ruled-row">
              <strong>{m.title}</strong><p>{m.desc}</p><ArrowUpRight size={19} />
            </Link>
          ))}
        </div>
      </section>

      <section className="privacy-band">
        <div>
          <ShieldCheck size={30} />
          <h2>Privasi sebagai pilihan arsitektur, bukan janji pemasaran.</h2>
        </div>
        <div className="privacy-columns">
          <div><LockKeyhole size={18} /><h3>Tanpa service_role di browser</h3><p>Formulir koneksi menolak kunci service_role secara otomatis. Hanya anon public key yang diizinkan, dengan RLS aktif.</p></div>
          <div><Database size={18} /><h3>Jujur soal mode lokal</h3><p>Saat Supabase belum dihubungkan, data disimpan di localStorage browser ini saja—tidak tersinkron lintas perangkat.</p></div>
          <div><Cloud size={18} /><h3>Ekspor kapan saja</h3><p>Seluruh arsip dapat diunduh dalam format JSON, CSV, BibTeX, atau Markdown kerangka presentasi tanpa mengunci Anda.</p></div>
        </div>
      </section>
    </div>
  );
}
