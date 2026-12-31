import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { ArrowRight, ArrowUpRight, FileText, Layers, Network, Plus, Sparkles } from "lucide-react";
import { ConstellationGraph } from "@/components/ConstellationHero";
import { SlideCanvas } from "@/components/SlideCanvas";
import { useResearch } from "@/context/ResearchContext";

export function Home() {
  const { items, competencies, social, decks, slides, profile, openItemModal } = useResearch();
  const [recentTab, setRecentTab] = useState<"all" | "analisis" | "jurnal" | "paper">("all");
  const [activeDeckId, setActiveDeckId] = useState(decks[0]?.id || "");
  const [askDraft, setAskDraft] = useState("");
  const navigate = useNavigate();

  const recent = items
    .filter((i) => recentTab === "all" || i.kind === recentTab)
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 5);
  const activeDeck = decks.find((d) => d.id === activeDeckId) || decks[0];
  const deckSlides = slides.filter((s) => s.deckId === activeDeck?.id);
  const pubPapers = items.filter((i) => i.kind === "paper").length;

  const submitAsk = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(`/asisten${askDraft.trim() ? `?q=${encodeURIComponent(askDraft.trim())}` : ""}`);
  };

  return (
    <div className="home-page">
      <section className="home-hero">
        <div className="hero-top">
          <div className="hero-title-col">
            <div className="hero-meta-line"><span>ARSIP PRIBADI</span><i /> <span>EDISI 2026</span></div>
            <h1>Pengetahuan bukan tumpukan. <em>Ia konstelasi.</em></h1>
          </div>
          <div className="hero-intro-col">
            <p>Ruang kerja untuk menyimpan analisis, jurnal reflektif, dan paper penelitian—lalu menemukan hubungan tersembunyi di antaranya bersama asisten AI.</p>
            <form className="hero-ask-box" onSubmit={submitAsk}>
              <Sparkles size={17} />
              <input value={askDraft} onChange={(e) => setAskDraft(e.target.value)} placeholder="Tanyakan sesuatu pada arsip Anda…" aria-label="Pertanyaan cepat untuk AI" />
              <button type="submit" aria-label="Kirim ke asisten AI"><ArrowRight size={18} /></button>
            </form>
            <div className="hero-quick-links">
              <button type="button" onClick={() => openItemModal()}><Plus size={14} /> Simpan catatan baru</button>
              <Link to="/asisten">Buka asisten AI <ArrowUpRight size={14} /></Link>
            </div>
          </div>
        </div>
        <ConstellationGraph />
      </section>

      <section className="metrics-strip" aria-label="Ringkasan arsip">
        <div><span>ANALISIS</span><strong>{items.filter((i) => i.kind === "analisis").length}</strong><small>catatan model & eksperimen</small></div>
        <div><span>JURNAL</span><strong>{items.filter((i) => i.kind === "jurnal").length}</strong><small>memo & refleksi lapangan</small></div>
        <div><span>PAPER</span><strong>{pubPapers}</strong><small>naskah, preprint & rujukan</small></div>
        <div><span>KOMPETENSI</span><strong>{competencies.length}</strong><small>pilar keahlian terkurasi</small></div>
      </section>

      <section className="home-section" id="koleksi-terbaru">
        <div className="section-head-editorial">
          <div>
            <span className="eyebrow">INDEKS TERBARU</span>
            <h2>Yang sedang bergerak di meja riset</h2>
          </div>
          <div className="recent-tabs" role="tablist" aria-label="Filter dokumen terbaru">
            {([["all", "Semua"], ["analisis", "Analisis"], ["jurnal", "Jurnal"], ["paper", "Paper"]] as const).map(([k, l]) => (
              <button type="button" role="tab" aria-selected={recentTab === k} key={k} className={recentTab === k ? "active" : ""} onClick={() => setRecentTab(k)}>{l}</button>
            ))}
          </div>
        </div>
        <div className="recent-index">
          {recent.map((item, idx) => (
            <Link key={item.id} to={`/${item.kind === "paper" ? "paper" : item.kind}?open=${item.id}`} className="recent-row">
              <span className={`recent-index-num kind-${item.kind}`}>{String(idx + 1).padStart(2, "0")}</span>
              <span className="recent-code">{item.code}</span>
              <div className="recent-title"><strong>{item.title}</strong><small>{item.authors.join(", ")} · {item.venue}</small></div>
              <span className="recent-tags">{item.tags.slice(0, 2).join(" / ")}</span>
              <span className="recent-year mono">{item.year}</span>
              <ArrowUpRight size={18} />
            </Link>
          ))}
        </div>
        <div className="section-footer-link">
          <Link to="/paper">Jelajahi seluruh arsip bibliografis <ArrowRight size={16} /></Link>
          <Link to="/analisis">Buka meja analisis <ArrowRight size={16} /></Link>
        </div>
      </section>

      <section className="home-section slide-showcase">
        <div className="showcase-left">
          <span className="eyebrow">STUDIO SLIDE</span>
          <h2>Gagasan riset yang siap naik panggung.</h2>
          <p>Beberapa deck siap pakai dengan mode presentasi layar penuh, pengatur slide, tema visual akademik, dan ekspor kerangka bicara.</p>
          <div className="deck-selector-list">
            {decks.map((d) => (
              <button type="button" key={d.id} className={`deck-select-item ${activeDeck?.id === d.id ? "active" : ""}`} onClick={() => setActiveDeckId(d.id)}>
                <span><Layers size={16} /><strong>{d.title}</strong><small>{d.category} · {slides.filter((s) => s.deckId === d.id).length} slide</small></span>
                <ArrowUpRight size={17} />
              </button>
            ))}
          </div>
          <Link to="/slide" className="btn btn-dark">Buka Studio Slide <ArrowRight size={16} /></Link>
        </div>
        <div className="showcase-right">
          {deckSlides.slice(0, 2).map((s, idx) => (
            <Link key={s.id} to={`/slide?deck=${activeDeck?.id}&slide=${s.id}`} className={`mini-slide-preview mini-offset-${idx}`}>
              <SlideCanvas slide={s} label={`Buka ${s.title} di Studio Slide`} />
            </Link>
          ))}
          {activeDeck && <p className="mono showcase-caption">DECK AKTIF: {activeDeck.title} · {activeDeck.duration}</p>}
        </div>
      </section>

      <section className="home-section home-two-zone">
        <div className="competency-feature-block">
          <div className="feature-block-head">
            <span className="mono-label">PANGGUNG KOMPETENSI</span>
            <Link to="/kompetensi" aria-label="Buka panggung kompetensi"><ArrowUpRight size={22} /></Link>
          </div>
          <h2>Bukti keahlian,<br />bukan sekadar daftar keterampilan.</h2>
          <p>Setiap kompetensi ditautkan langsung ke analisis, jurnal, dan paper yang membuktikannya.</p>
          <div className="comp-pill-stack">
            {competencies.map((c) => (
              <Link key={c.id} to={`/kompetensi?focus=${c.id}`} className="comp-pill-row">
                <span className="comp-swatch" style={{ background: c.accent }} />
                <strong>{c.name}</strong>
                <span className="mono">{c.level}/100</span>
              </Link>
            ))}
          </div>
          <Link to="/kompetensi" className="btn btn-light">Lihat panggung kompetensi <ArrowRight size={16} /></Link>
        </div>

        <div className="social-feature-block">
          <div className="feature-block-head">
            <span className="mono-label">STRUKTUR SOSIAL YANG DIDUKUNG</span>
            <Network size={20} />
          </div>
          <h2>Riset adalah karya kolektif.</h2>
          <p>Peta empat lapis dukungan: lingkar inti, institusi, komunitas ilmiah, hingga publik dan mitra kebijakan.</p>
          <div className="layer-mini-list">
            {(
              [
                ["inti", "Lingkar Inti", "Mentor, kolaborator dekat, rekan lapangan"],
                ["institusi", "Institusional", "Afiliasi, laboratorium, tata kelola data"],
                ["komunitas", "Komunitas Ilmiah", "Peer review, asosiasi, forum metode"],
                ["publik", "Publik & Kemitraan", "Pengambil kebijakan, warga, diseminasi"],
              ] as const
            ).map(([key, title, desc]) => (
              <div className={`layer-mini layer-${key}`} key={key}><strong>{title}</strong><span>{desc}</span><em>{social.filter((s) => s.layer === key).length}</em></div>
            ))}
          </div>
          <Link to="/sosial" className="text-arrow-link">Jelajahi struktur sosial <ArrowRight size={16} /></Link>
        </div>
      </section>

      <section className="home-about-band">
        <div className="about-band-monogram" aria-hidden="true"><FileText size={42} /></div>
        <div>
          <span className="mono-label">MENGENAL RUANG & PENELITI</span>
          <h2>{profile.name}</h2>
          <p>{profile.bio}</p>
        </div>
        <div className="about-band-links">
          <Link to="/tentang-saya">Tentang Saya <ArrowUpRight size={15} /></Link>
          <Link to="/tentang-website">Tentang Website <ArrowUpRight size={15} /></Link>
          <Link to="/profil-saya">Profil Saya <ArrowUpRight size={15} /></Link>
          <Link to="/profil-website">Profil Website <ArrowUpRight size={15} /></Link>
        </div>
      </section>
    </div>
  );
}

export default Home;
