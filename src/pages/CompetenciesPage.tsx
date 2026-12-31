import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { ArrowUpRight, Pencil, Plus, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Modal } from "@/components/Modal";
import { useResearch, type CompetencyDraft } from "@/context/ResearchContext";
import type { Competency, CompetencyDomain } from "@/types/research";

const DOMAINS: ("Semua" | CompetencyDomain)[] = ["Semua", "Metode", "Data & Komputasi", "Riset Lapangan", "Komunikasi Ilmiah"];
const ACCENTS = ["#7fd8cc", "#f2b84b", "#9cc4a8", "#5d80d9", "#dd4a68", "#11bc74"];

function CompetencyModal({ open, onClose, editing }: { open: boolean; onClose: () => void; editing?: Competency }) {
  const { saveCompetency, items } = useResearch();
  const [name, setName] = useState("");
  const [domain, setDomain] = useState<CompetencyDomain>("Metode");
  const [level, setLevel] = useState(80);
  const [years, setYears] = useState(5);
  const [summary, setSummary] = useState("");
  const [tools, setTools] = useState("");
  const [accent, setAccent] = useState(ACCENTS[0]);
  const [evidenceIds, setEvidenceIds] = useState<string[]>([]);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!open) return;
    setName(editing?.name ?? "");
    setDomain(editing?.domain ?? "Metode");
    setLevel(editing?.level ?? 80);
    setYears(editing?.years ?? 5);
    setSummary(editing?.summary ?? "");
    setTools(editing?.tools.join(", ") ?? "");
    setAccent(editing?.accent ?? ACCENTS[0]);
    setEvidenceIds(editing?.evidenceIds ?? []);
    setErr("");
  }, [open, editing]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 3 || summary.trim().length < 10) {
      setErr("Isi nama kompetensi dan deskripsi ringkas minimal 10 karakter.");
      return;
    }
    const draft: CompetencyDraft = {
      name: name.trim(), domain, level, years: Math.max(0, years), summary: summary.trim(),
      tools: tools.split(",").map((t) => t.trim()).filter(Boolean), accent, evidenceIds,
    };
    await saveCompetency(draft, editing?.id);
    toast.success(editing ? "Kompetensi diperbarui" : "Kompetensi ditambahkan ke panggung");
    onClose();
  };

  return (
    <Modal open={open} onOpenChange={(o) => !o && onClose()} title={editing ? "Sunting kompetensi" : "Tambah kompetensi"} description="Hubungkan keahlian dengan dokumen bukti di arsip Anda." size="lg">
      <form onSubmit={submit} className="form-stack" noValidate>
        <div className="form-grid-3">
          <label className="field"><span>Nama kompetensi *</span><input value={name} onChange={(e) => setName(e.target.value)} /></label>
          <label className="field"><span>Domain</span><select value={domain} onChange={(e) => setDomain(e.target.value as CompetencyDomain)}>{DOMAINS.filter((d) => d !== "Semua").map((d) => <option key={d} value={d}>{d}</option>)}</select></label>
          <label className="field"><span>Lama pengalaman (tahun)</span><input type="number" min={0} max={60} value={years} onChange={(e) => setYears(Number(e.target.value))} /></label>
        </div>
        <label className="field"><span>Tingkat penguasaan: <b>{level}/100</b></span><input type="range" min={10} max={100} value={level} onChange={(e) => setLevel(Number(e.target.value))} className="range-input" /></label>
        <label className="field"><span>Deskripsi kemampuan *</span><textarea rows={3} value={summary} onChange={(e) => setSummary(e.target.value)} /></label>
        <label className="field"><span>Alat / metode pendukung (pisahkan koma)</span><input value={tools} onChange={(e) => setTools(e.target.value)} /></label>
        <div className="field"><span>Warna aksen panggung</span><div className="button-row">{ACCENTS.map((c) => <button type="button" key={c} className={`theme-swatch-btn ${accent === c ? "active" : ""}`} style={{ background: c }} onClick={() => setAccent(c)} aria-label={`Warna ${c}`} />)}</div></div>
        <div className="field"><span>Dokumen bukti dari arsip ({evidenceIds.length} dipilih)</span>
          <div className="evidence-picker">
            {items.map((i) => {
              const checked = evidenceIds.includes(i.id);
              return <label key={i.id} className="evidence-check"><input type="checkbox" checked={checked} onChange={() => setEvidenceIds((prev) => checked ? prev.filter((x) => x !== i.id) : [...prev, i.id])} /><span><b>{i.code}</b> {i.title}</span></label>;
            })}
          </div>
        </div>
        {err && <p className="field-error">{err}</p>}
        <div className="modal-actions"><button type="button" className="btn btn-ghost" onClick={onClose}>Batal</button><button type="submit" className="btn btn-dark">Simpan kompetensi</button></div>
      </form>
    </Modal>
  );
}

export default function CompetenciesPage() {
  const { competencies, items, deleteCompetency, supabaseStatus, setSupabaseModalOpen } = useResearch();
  const [searchParams] = useSearchParams();
  const [selectedId, setSelectedId] = useState(() => searchParams.get("focus") || competencies[0]?.id || "");
  const [domain, setDomain] = useState<"Semua" | CompetencyDomain>("Semua");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Competency | undefined>();

  useEffect(() => {
    const focus = searchParams.get("focus");
    if (focus && competencies.some((c) => c.id === focus)) setSelectedId(focus);
  }, [searchParams, competencies]);

  const selected = competencies.find((c) => c.id === selectedId) || competencies[0];
  const filtered = useMemo(() => competencies.filter((c) => domain === "Semua" || c.domain === domain), [competencies, domain]);
  const evidence = items.filter((i) => selected?.evidenceIds.includes(i.id));

  const itemPath = (kind: string, id: string) => `/${kind === "paper" ? "paper" : kind}?open=${id}`;

  return (
    <div className="competencies-page">
      <header className="page-head">
        <div>
          <span className="eyebrow">PANGGUNG KOMPETENSI · SUPABASE READY</span>
          <h1>Keahlian yang berdiri di atas bukti.</h1>
          <p className="lead">Panggung kompetensi menautkan penguasaan metode dan alat kerja langsung ke analisis, jurnal, dan paper yang membuktikannya.</p>
        </div>
        <div className="page-head-actions">
          <button type="button" className="btn btn-outline" onClick={() => setSupabaseModalOpen(true)}>{supabaseStatus === "connected" ? "Supabase terhubung" : "Koneksi Supabase"}</button>
          <button type="button" className="btn btn-coral" onClick={() => { setEditing(undefined); setModalOpen(true); }}><Plus size={16} /> Tambah kompetensi</button>
        </div>
      </header>

      <div className="domain-filter-bar" role="group" aria-label="Filter domain kompetensi">
        {DOMAINS.map((d) => <button type="button" key={d} className={domain === d ? "active" : ""} onClick={() => { setDomain(d); if (d !== "Semua") { const first = competencies.find((c) => c.domain === d); if (first) setSelectedId(first.id); } }} aria-pressed={domain === d}>{d}</button>)}
      </div>

      {selected ? (
        <section className="competency-stage" style={{ ["--comp-accent" as string]: selected.accent }}>
          <div className="comp-stage-main">
            <div className="comp-stage-top"><span className="comp-stage-code">{selected.code} · {selected.domain.toUpperCase()}</span><span className="comp-level-pill">LEVEL {selected.level}/100</span></div>
            <h2>{selected.name}</h2>
            <p className="comp-summary">{selected.summary}</p>
            <div className="level-track" role="progressbar" aria-valuenow={selected.level} aria-valuemin={0} aria-valuemax={100} aria-label="Tingkat penguasaan"><div style={{ width: `${selected.level}%` }} /></div>
            <div className="comp-meta-stats">
              <div><strong>{selected.years}</strong><span>Tahun praktik</span></div>
              <div><strong>{evidence.length}</strong><span>Dokumen bukti</span></div>
              <div><strong>{selected.tools.length}</strong><span>Alat & metode</span></div>
            </div>
            <div className="tags-wrap comp-tools">{selected.tools.map((t) => <span className="tag on-dark-tag" key={t}>{t}</span>)}</div>
            <div className="button-row">
              <Link to={`/asisten?q=${encodeURIComponent(`Bagaimana kompetensi ${selected.name} didukung oleh dokumen di arsip saya?`)}`} className="btn btn-coral"><Sparkles size={16} /> Tanya AI tentang keahlian ini</Link>
              <button type="button" className="btn btn-outline on-dark-outline-btn" onClick={() => { setEditing(selected); setModalOpen(true); }}><Pencil size={15} /> Sunting</button>
            </div>
          </div>

          <div className="comp-orbit-panel">
            <div className="orbit-panel-head"><span className="mono-label">KONSTELASI KEAHLIAN</span><small>Klik simpul untuk mengganti sorotan</small></div>
            <svg viewBox="0 0 400 320" className="comp-orbit-svg" role="group" aria-label="Peta simpul kompetensi">
              {competencies.map((c, idx) => {
                const angle = (idx / Math.max(competencies.length, 1)) * Math.PI * 2 - Math.PI / 2;
                return <line key={`l-${c.id}`} x1={200} y1={160} x2={200 + Math.cos(angle) * 118} y2={160 + Math.sin(angle) * 104} stroke={c.id === selected.id ? c.accent : "#5b554d"} strokeWidth={c.id === selected.id ? 2.5 : 1.2} />;
              })}
              <circle cx={200} cy={160} r={38} fill="#eef4f8" stroke="#0f2233" strokeWidth={2} />
              <text x={200} y={157} textAnchor="middle" fontFamily="IBM Plex Mono" fontSize="10" fontWeight="600">RISETKU</text>
              <text x={200} y={171} textAnchor="middle" fontFamily="IBM Plex Mono" fontSize="9">CORE</text>
              {competencies.map((c, idx) => {
                const angle = (idx / Math.max(competencies.length, 1)) * Math.PI * 2 - Math.PI / 2;
                const x = 200 + Math.cos(angle) * 118;
                const y = 160 + Math.sin(angle) * 104;
                const active = c.id === selected.id;
                return (
                  <g key={c.id} role="button" tabIndex={0} aria-label={`Pilih kompetensi ${c.name}`} onClick={() => setSelectedId(c.id)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSelectedId(c.id); } }} className="orbit-node" transform={`translate(${x},${y})`}>
                    <circle r={active ? 30 : 24} fill={c.accent} stroke={active ? "#eef4f8" : "#0f2233"} strokeWidth={active ? 3 : 1.5} />
                    <text y={4} textAnchor="middle" fontFamily="IBM Plex Mono" fontWeight="700" fontSize="11" fill="#0f2233">{c.code}</text>
                    <text y={43} textAnchor="middle" fontFamily="IBM Plex Mono" fontSize="9.5" fill="#eef4f8">{c.level}%</text>
                  </g>
                );
              })}
            </svg>

            <div className="comp-evidence-preview">
              <span className="mono-label">BUKTI TERPILIH</span>
              {evidence.length ? evidence.slice(0, 4).map((it) => (
                <Link key={it.id} to={itemPath(it.kind, it.id)} className="evidence-link"><span><b>{it.code}</b> · {it.title}</span><ArrowUpRight size={15} /></Link>
              )) : <p className="muted small-note">Belum ada dokumen bukti dipilih. Sunting kompetensi untuk menautkannya.</p>}
            </div>
          </div>
        </section>
      ) : (
        <div className="empty-state"><h3>Belum ada kompetensi.</h3><p>Tambahkan pilar keahlian pertama Anda.</p><button type="button" className="btn btn-coral" onClick={() => setModalOpen(true)}>Tambah kompetensi</button></div>
      )}

      <section className="comp-grid-section">
        <div className="section-head-editorial"><div><span className="eyebrow">INDEKS PENGALAMAN</span><h2>Empat lensa kemampuan</h2></div></div>
        <div className="comp-card-grid">
          {filtered.map((c) => {
            const count = items.filter((i) => c.evidenceIds.includes(i.id)).length;
            return (
              <article key={c.id} className={`comp-card ${c.id === selected?.id ? "selected" : ""}`}>
                <div className="comp-card-colorbar" style={{ background: c.accent }} />
                <div className="comp-card-head"><span className="mono">{c.code} · {c.domain}</span><span className="comp-card-score">{c.level}</span></div>
                <h3><button type="button" onClick={() => { setSelectedId(c.id); window.scrollTo({ top: 0, behavior: "smooth" }); }}>{c.name}</button></h3>
                <p>{c.summary}</p>
                <div className="tags-wrap">{c.tools.slice(0, 4).map((t) => <span className="tag" key={t}>{t}</span>)}</div>
                <div className="comp-card-footer">
                  <span className="mono">{count} BUKTI · {c.years} THN</span>
                  <div className="button-row">
                    <button type="button" className="icon-btn small-icon" onClick={() => { setEditing(c); setModalOpen(true); }} aria-label={`Sunting ${c.name}`}><Pencil size={15} /></button>
                    <button type="button" className="icon-btn small-icon danger-text" onClick={() => { if (window.confirm(`Hapus kompetensi “${c.name}”?`)) { deleteCompetency(c.id); toast.success("Kompetensi dihapus"); } }} aria-label={`Hapus ${c.name}`}><Trash2 size={15} /></button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <CompetencyModal open={modalOpen} onClose={() => setModalOpen(false)} editing={editing} />
    </div>
  );
}
