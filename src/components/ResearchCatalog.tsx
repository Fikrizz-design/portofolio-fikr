import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { Download, ExternalLink, FileDown, FilePlus2, LayoutGrid, List, Loader2, Pencil, Plus, Search, Sparkles, Trash2, Copy } from "lucide-react";
import { toast } from "sonner";
import { useResearch } from "@/context/ResearchContext";
import { trpc } from "@/providers/trpc";
import type { ResearchItem } from "@/types/research";
import { downloadText, kindLabel, toBibTeX, toCSV } from "@/utils/export";
import { Modal } from "./Modal";

function localSummary(item: ResearchItem) {
  return {
    ringkasan: item.abstract,
    temuanUtama: (item.findings || item.abstract).split(/[.;]\s+/).filter(Boolean).slice(0, 3),
    catatanMetode: item.methodology || "Metodologi belum dicatat lengkap pada entri ini.",
    batasan: "Ringkasan lokal hanya mengekstrak catatan yang sudah tersimpan tanpa penalaran model cloud.",
    pertanyaanLanjutan: [`Bagaimana ${item.tags[0] || "topik utama"} berubah jika diuji pada populasi berbeda?`],
  };
}

function ExpandedItemDetail({ item }: { item: ResearchItem }) {
  const { competencies, openItemModal, duplicateItem, deleteItem, openItemFile } = useResearch();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [summary, setSummary] = useState<ReturnType<typeof localSummary> | null>(null);
  const [summaryMode, setSummaryMode] = useState<"ai" | "local" | null>(null);
  const [aiNote, setAiNote] = useState("");
  const summaryMutation = trpc.ai.summarize.useMutation();

  const runAi = async () => {
    setAiNote("");
    try {
      const res = await summaryMutation.mutateAsync({
        code: item.code,
        title: item.title,
        abstract: item.abstract,
        methodology: item.methodology,
        findings: item.findings,
        tags: item.tags,
      });
      if (res.ok) {
        setSummary(res.data);
        setSummaryMode("ai");
      } else {
        setSummary(localSummary(item));
        setSummaryMode("local");
        setAiNote(res.message);
      }
    } catch {
      setSummary(localSummary(item));
      setSummaryMode("local");
      setAiNote("Tidak dapat menjangkau layanan AI dari perangkat ini. Ditampilkan ekstraksi catatan lokal.");
    }
  };

  const linkedComps = competencies.filter((c) => item.linkedCompetencies.includes(c.id));

  return (
    <div className="item-expanded-body">
      <div className="expanded-main">
        <div className="expanded-section">
          <span className="mono-label">ABSTRAK / RINGKASAN</span>
          <p>{item.abstract}</p>
        </div>
        {item.methodology && (
          <div className="expanded-section">
            <span className="mono-label">METODOLOGI</span>
            <p>{item.methodology}</p>
          </div>
        )}
        {item.findings && (
          <div className="expanded-section">
            <span className="mono-label">TEMUAN / CATATAN KUNCI</span>
            <p>{item.findings}</p>
          </div>
        )}
        {summary && (
          <div className={`ai-summary-box ${summaryMode === "local" ? "is-local" : ""}`}>
            <div className="ai-summary-head">
              <Sparkles size={15} /> <strong>{summaryMode === "ai" ? "Telaah AI RisetKu" : "Ekstraksi lokal"}</strong>
              <span className="mono-label">{summaryMode === "ai" ? "Model terhubung" : "Mode lokal"}</span>
            </div>
            {aiNote && <p className="ai-fallback-note">{aiNote}</p>}
            <p>{summary.ringkasan}</p>
            <h5>Temuan utama</h5>
            <ul>{summary.temuanUtama.map((t, i) => <li key={i}>{t}</li>)}</ul>
            <p className="small-note"><b>Catatan metode:</b> {summary.catatanMetode}</p>
            <p className="small-note"><b>Batasan:</b> {summary.batasan}</p>
            <h5>Pertanyaan lanjutan</h5>
            <ul>{summary.pertanyaanLanjutan.map((t, i) => <li key={i}>{t}</li>)}</ul>
          </div>
        )}
      </div>
      <aside className="expanded-aside">
        <div className="meta-block">
          <span className="mono-label">LABEL</span>
          <div className="tags-wrap">{item.tags.length ? item.tags.map((t) => <span className="tag" key={t}>{t}</span>) : <small className="muted">Belum ada label</small>}</div>
        </div>
        <div className="meta-block">
          <span className="mono-label">KOMPETENSI TERKAIT</span>
          <div className="linked-comp-list">
            {linkedComps.length ? linkedComps.map((c) => <span key={c.id} className="linked-comp"><i style={{ background: c.accent }} />{c.name}</span>) : <small className="muted">Belum ditautkan</small>}
          </div>
        </div>
        <div className="meta-block">
          <span className="mono-label">BERKAS & AKSES</span>
          <p className="small-note">{item.isPublic ? "Ditandai publik di Supabase" : "Privat — hanya pemilik"}</p>
          {(item.fileName || item.filePath || item.fileUrl) && (
            <button type="button" className="btn btn-outline btn-compact w-full" onClick={() => openItemFile(item)}>
              <FileDown size={14} /> Buka {item.fileName || "lampiran"}
            </button>
          )}
          {item.doi && (
            <a className="doi-link" href={`https://doi.org/${item.doi}`} target="_blank" rel="noopener noreferrer">
              DOI: {item.doi} <ExternalLink size={12} />
            </a>
          )}
        </div>
        <div className="aside-actions">
          <button type="button" className="btn btn-dark btn-compact" onClick={runAi} disabled={summaryMutation.isPending}>
            {summaryMutation.isPending ? <Loader2 size={14} className="spin" /> : <Sparkles size={14} />} {summary ? "Analisis ulang" : "Analisis dengan AI"}
          </button>
          <button type="button" className="btn btn-outline btn-compact" onClick={() => openItemModal(item.kind, item)}><Pencil size={14} /> Sunting</button>
          <button type="button" className="btn btn-outline btn-compact" onClick={() => duplicateItem(item)}><Copy size={14} /> Duplikat</button>
          <button type="button" className="btn btn-outline btn-compact" onClick={() => downloadText(toBibTeX([item]), `${item.code}.bib`, "application/x-bibtex")}><Download size={14} /> BibTeX</button>
          <button type="button" className="btn btn-ghost btn-compact danger-text" onClick={() => setConfirmDelete(true)}><Trash2 size={14} /> Hapus</button>
        </div>
      </aside>

      <Modal open={confirmDelete} onOpenChange={setConfirmDelete} title={`Hapus ${item.code}?`} description="Tindakan ini menghapus entri dari perangkat dan dari Supabase bila akun sedang terhubung." size="md">
        <p className="confirm-quote">“{item.title}”</p>
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={() => setConfirmDelete(false)}>Batal</button>
          <button type="button" className="btn btn-dark" onClick={() => { deleteItem(item.id); setConfirmDelete(false); toast.success(`${item.code} dihapus`); }}>Ya, hapus entri</button>
        </div>
      </Modal>
    </div>
  );
}

export function ResearchCatalog({ kind }: { kind: ResearchItem["kind"] }) {
  const { items, importItems, openItemModal } = useResearch();
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("semua");
  const [yearFilter, setYearFilter] = useState("semua");
  const [tagFilter, setTagFilter] = useState("semua");
  const [sort, setSort] = useState("updated");
  const [view, setView] = useState<"list" | "grid">("list");
  const [expanded, setExpanded] = useState<string | null>(() => searchParams.get("open"));
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const importRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const open = searchParams.get("open");
    if (open) setExpanded(open);
  }, [searchParams]);

  const kindItems = useMemo(() => items.filter((i) => i.kind === kind), [items, kind]);
  const statuses = Array.from(new Set(kindItems.map((i) => i.status)));
  const years = Array.from(new Set(kindItems.map((i) => String(i.year)))).sort().reverse();
  const tags = Array.from(new Set(kindItems.flatMap((i) => i.tags))).sort();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = kindItems.filter((i) => {
      const matchesQ = !q || `${i.code} ${i.title} ${i.authors.join(" ")} ${i.abstract} ${i.tags.join(" ")}`.toLowerCase().includes(q);
      return matchesQ && (statusFilter === "semua" || i.status === statusFilter) && (yearFilter === "semua" || String(i.year) === yearFilter) && (tagFilter === "semua" || i.tags.includes(tagFilter));
    });
    return list.sort((a, b) => {
      if (sort === "year") return b.year - a.year;
      if (sort === "title") return a.title.localeCompare(b.title);
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
  }, [kindItems, query, statusFilter, yearFilter, tagFilter, sort]);

  const toggleExpand = (id: string) => {
    const next = expanded === id ? null : id;
    setExpanded(next);
    const params = new URLSearchParams(searchParams);
    if (next) params.set("open", next);
    else params.delete("open");
    setSearchParams(params, { replace: true });
  };

  const exportTargets = selected.size ? filtered.filter((i) => selected.has(i.id)) : filtered;

  const handleImport = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text());
      const arr = Array.isArray(parsed) ? parsed : Array.isArray(parsed.items) ? parsed.items : [parsed];
      const count = await importItems(arr);
      toast.success(`${count} dokumen berhasil diimpor`);
    } catch {
      toast.error("File JSON tidak dapat dibaca. Gunakan format ekspor RisetKu atau array objek dokumen.");
    }
  };

  const titles = {
    analisis: { eyebrow: "ANALISIS & EKSPLORASI DATA", title: "Catatan analisis yang tak kehilangan konteks.", desc: "Simpan proses berpikir, model, eksperimen, dan hasil sementara—bukan hanya angka akhir.", cta: "Analisis baru" },
    jurnal: { eyebrow: "JURNAL & MEMO PENELITI", title: "Refleksi harian, memo metode, dan jejak keraguan.", desc: "Ruang untuk menulis apa yang terjadi di lapangan, mengapa keputusan diambil, dan apa yang gagal.", cta: "Tulis jurnal" },
    paper: { eyebrow: "BIBLIOTEK & PAPER PENELITIAN", title: "Naskah, rujukan, dan argumen yang tertaut.", desc: "Kelola paper pribadi dan literatur rujukan dengan DOI, metadata bibliografis, status publikasi, serta lampiran PDF.", cta: "Tambah paper" },
  }[kind];

  return (
    <div className="catalog-page">
      <header className="page-head">
        <div>
          <span className="eyebrow">{titles.eyebrow}</span>
          <h1>{titles.title}</h1>
          <p className="lead">{titles.desc}</p>
        </div>
        <div className="page-head-actions">
          <button type="button" className="btn btn-outline" onClick={() => importRef.current?.click()}><FilePlus2 size={16} /> Impor JSON</button>
          <input ref={importRef} type="file" accept=".json,application/json" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleImport(f); e.target.value = ""; }} />
          <button type="button" className="btn btn-coral" onClick={() => openItemModal(kind)}><Plus size={17} /> {titles.cta}</button>
        </div>
      </header>

      <div className="catalog-filter-grid">
        <label className="catalog-search">
          <Search size={17} />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Cari di ${kind}, judul, penulis, label…`} aria-label={`Cari di ${kind}`} />
          {query && <button type="button" className="clear-filter" onClick={() => setQuery("")} aria-label="Hapus pencarian">×</button>}
        </label>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter status">
          <option value="semua">Semua status</option>
          {statuses.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={yearFilter} onChange={(e) => setYearFilter(e.target.value)} aria-label="Filter tahun">
          <option value="semua">Semua tahun</option>
          {years.map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
        <select value={tagFilter} onChange={(e) => setTagFilter(e.target.value)} aria-label="Filter label">
          <option value="semua">Semua label</option>
          {tags.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Urutkan arsip">
          <option value="updated">Diperbarui terakhir</option>
          <option value="year">Tahun terbaru</option>
          <option value="title">Judul A–Z</option>
        </select>
        <div className="view-switch" role="group" aria-label="Mode tampilan">
          <button type="button" className={view === "list" ? "active" : ""} onClick={() => setView("list")} aria-label="Tampilan daftar" aria-pressed={view === "list"}><List size={16} /></button>
          <button type="button" className={view === "grid" ? "active" : ""} onClick={() => setView("grid")} aria-label="Tampilan kisi" aria-pressed={view === "grid"}><LayoutGrid size={16} /></button>
        </div>
      </div>

      <div className="catalog-subbar">
        <div>
          <span className="mono">{filtered.length} dari {kindItems.length} {kindLabel(kind).toUpperCase()}</span>
          {selected.size > 0 && <span className="selected-note"> · {selected.size} dipilih</span>}
          {selected.size > 0 && <button type="button" className="link-btn" onClick={() => setSelected(new Set())}>Batalkan pilihan</button>}
        </div>
        <div className="button-row">
          <button type="button" className="btn btn-ghost btn-compact" disabled={!exportTargets.length} onClick={() => { downloadText(toBibTeX(exportTargets), `risetku-${kind}.bib`, "application/x-bibtex"); toast.success("BibTeX diunduh"); }}><Download size={14} /> BibTeX</button>
          <button type="button" className="btn btn-ghost btn-compact" disabled={!exportTargets.length} onClick={() => { downloadText(toCSV(exportTargets), `risetku-${kind}.csv`, "text/csv;charset=utf-8"); toast.success("CSV diunduh"); }}><Download size={14} /> CSV</button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <h3>{kindItems.length === 0 ? `Belum ada ${kindLabel(kind).toLowerCase()} di arsip.` : "Tidak ada catatan yang cocok dengan filter."}</h3>
          <p>{kindItems.length === 0 ? "Mulai simpan catatan pertama Anda atau impor berkas JSON." : "Coba longgarkan kata kunci atau pilih kembali semua status."}</p>
          <button type="button" className="btn btn-coral" onClick={() => (kindItems.length ? (setQuery(""), setStatusFilter("semua"), setYearFilter("semua"), setTagFilter("semua")) : openItemModal(kind))}>
            {kindItems.length ? "Reset filter" : titles.cta}
          </button>
        </div>
      ) : view === "list" ? (
        <div className="archive-table">
          <div className="archive-thead">
            <span>
              <input type="checkbox" aria-label="Pilih semua hasil" checked={filtered.length > 0 && filtered.every((i) => selected.has(i.id))} onChange={(e) => setSelected(e.target.checked ? new Set(filtered.map((i) => i.id)) : new Set())} />
            </span>
            <span>KODE</span>
            <span>JUDUL, PENULIS & LABEL</span>
            <span>METODE / TERBITAN</span>
            <span>TAHUN</span>
            <span>STATUS</span>
            <span>BUKA</span>
          </div>
          {filtered.map((item) => {
            const isOpen = expanded === item.id;
            return (
              <div key={item.id} className={`archive-row-wrap ${isOpen ? "is-open" : ""}`}>
                <div className="archive-row">
                  <span className="col-check"><input type="checkbox" aria-label={`Pilih ${item.code}`} checked={selected.has(item.id)} onChange={(e) => setSelected((prev) => { const next = new Set(prev); if (e.target.checked) next.add(item.id); else next.delete(item.id); return next; })} /></span>
                  <button type="button" className="row-code" onClick={() => toggleExpand(item.id)} aria-expanded={isOpen}>{item.code}</button>
                  <button type="button" className="row-title-btn" onClick={() => toggleExpand(item.id)} aria-expanded={isOpen}>
                    <strong>{item.title}</strong>
                    <small>{item.authors.join(", ")}</small>
                    <span className="row-mobile-meta">{item.year} · {item.status}</span>
                  </button>
                  <div className="row-method"><p>{item.methodology || item.venue}</p><small>{item.venue}</small></div>
                  <div className="row-year mono">{item.year}</div>
                  <div className="row-status"><span className={`status-pill status-${item.status.toLowerCase().replace(/\s+/g, "-")}`}>{item.status}</span></div>
                  <div><button type="button" className={`row-expand-btn ${isOpen ? "open" : ""}`} onClick={() => toggleExpand(item.id)} aria-label={`${isOpen ? "Tutup" : "Buka"} detail ${item.code}`} aria-expanded={isOpen}>{isOpen ? "−" : "+"}</button></div>
                </div>
                {isOpen && <ExpandedItemDetail item={item} />}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="archive-card-grid">
          {filtered.map((item, index) => (
            <article key={item.id} className={`archive-card scheme-${(index % 4) + 1}`}>
              <div className="archive-card-top"><span className="mono">{item.code} · {item.year}</span><span className="status-pill">{item.status}</span></div>
              <h3>{item.title}</h3>
              <p className="archive-card-authors">{item.authors.join(", ")}</p>
              <p>{item.abstract}</p>
              <div className="tags-wrap">{item.tags.map((t) => <span className="tag" key={t}>{t}</span>)}</div>
              <div className="archive-card-actions">
                <button type="button" className="btn btn-dark btn-compact" onClick={() => setExpanded(expanded === item.id ? null : item.id)}>{expanded === item.id ? "Tutup" : "Lihat detail"}</button>
                <button type="button" className="btn btn-outline btn-compact" onClick={() => openItemModal(item.kind, item)}><Pencil size={14} /> Sunting</button>
              </div>
              {expanded === item.id && <ExpandedItemDetail item={item} />}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
