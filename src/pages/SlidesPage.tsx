import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Copy, Download, Maximize2, Pause, Pencil, Play, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Modal } from "@/components/Modal";
import { SlideCanvas } from "@/components/SlideCanvas";
import { useResearch, type DeckDraft } from "@/context/ResearchContext";
import type { Slide, SlideLayout, SlideTheme } from "@/types/research";
import { downloadText } from "@/utils/export";

const THEMES: { value: SlideTheme; label: string; swatch: string }[] = [
  { value: "ink", label: "Tinta Gelap", swatch: "#0f2233" },
  { value: "coral", label: "Koral Arsip", swatch: "#7fd8cc" },
  { value: "paper", label: "Kertas Krem", swatch: "#eef4f8" },
  { value: "sage", label: "Sage Lapangan", swatch: "#9cc4a8" },
  { value: "mustard", label: "Mustard Catatan", swatch: "#f2b84b" },
];

function SlideEditorModal({
  open,
  onClose,
  deckId,
  editing,
}: {
  open: boolean;
  onClose: () => void;
  deckId: string;
  editing?: Slide;
}) {
  const { saveSlide } = useResearch();
  const [eyebrow, setEyebrow] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [bullets, setBullets] = useState("");
  const [theme, setTheme] = useState<SlideTheme>("ink");
  const [layout, setLayout] = useState<SlideLayout>("bullets");
  const [metric, setMetric] = useState("");
  const [metricLabel, setMetricLabel] = useState("");
  const [chartValues, setChartValues] = useState("40, 62, 78, 90");
  const [chartLabels, setChartLabels] = useState("A, B, C, D");
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!open) return;
    setEyebrow(editing?.eyebrow ?? "TOPIK BARU");
    setTitle(editing?.title ?? "");
    setBody(editing?.body ?? "");
    setBullets((editing?.bullets ?? []).join("\n"));
    setTheme(editing?.theme ?? "coral");
    setLayout(editing?.layout ?? "bullets");
    setMetric(editing?.metric ?? "");
    setMetricLabel(editing?.metricLabel ?? "");
    setChartValues((editing?.chartValues.length ? editing.chartValues : [40, 62, 78, 90]).join(", "));
    setChartLabels((editing?.chartLabels.length ? editing.chartLabels : ["A", "B", "C", "D"]).join(", "));
    setErr("");
  }, [open, editing]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 3) {
      setErr("Judul slide minimal 3 karakter.");
      return;
    }
    const values = chartValues.split(",").map((v) => Number(v.trim())).filter((v) => !Number.isNaN(v));
    const labels = chartLabels.split(",").map((v) => v.trim()).filter(Boolean);
    await saveSlide(
      {
        deckId,
        eyebrow: eyebrow.trim() || "CATATAN RISET",
        title: title.trim(),
        body: body.trim(),
        bullets: bullets.split("\n").map((b) => b.trim()).filter(Boolean),
        theme,
        layout,
        metric: metric.trim() || undefined,
        metricLabel: metricLabel.trim() || undefined,
        chartValues: values.length ? values : [40, 60, 80],
        chartLabels: labels.length ? labels : ["A", "B", "C"],
      },
      editing?.id,
    );
    toast.success(editing ? "Slide diperbarui" : "Slide baru ditambahkan ke deck");
    onClose();
  };

  return (
    <Modal open={open} onOpenChange={(o) => !o && onClose()} title={editing ? "Sunting slide" : "Tambah slide baru"} description="Atur tata letak, tema warna, narasi, dan elemen visual." size="lg">
      <form onSubmit={submit} className="form-stack" noValidate>
        <div className="form-grid-2">
          <label className="field"><span>Label atas (eyebrow)</span><input value={eyebrow} onChange={(e) => setEyebrow(e.target.value)} /></label>
          <label className="field"><span>Tema warna</span><select value={theme} onChange={(e) => setTheme(e.target.value as SlideTheme)}>{THEMES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}</select></label>
        </div>
        <label className="field"><span>Judul slide *</span><input value={title} onChange={(e) => setTitle(e.target.value)} />{err && <small className="field-error">{err}</small>}</label>
        <label className="field"><span>Teks pendukung</span><textarea rows={3} value={body} onChange={(e) => setBody(e.target.value)} /></label>
        <div className="form-grid-2">
          <label className="field"><span>Tata letak</span><select value={layout} onChange={(e) => setLayout(e.target.value as SlideLayout)}>
            <option value="statement">Statement + lingkaran metrik</option>
            <option value="bullets">Poin-poin + statistik samping</option>
            <option value="chart">Grafik batang</option>
            <option value="network">Konstelasi jaringan</option>
            <option value="quote">Kutipan besar</option>
          </select></label>
          <div className="field"><span>Pilih cepat tema</span><div className="button-row">{THEMES.map((t) => <button key={t.value} type="button" className={`theme-swatch-btn ${theme === t.value ? "active" : ""}`} style={{ background: t.swatch }} onClick={() => setTheme(t.value)} aria-label={t.label} title={t.label} />)}</div></div>
        </div>
        {layout === "bullets" && <label className="field"><span>Butir poin (satu baris satu poin)</span><textarea rows={4} value={bullets} onChange={(e) => setBullets(e.target.value)} /></label>}
        {layout === "chart" && (
          <div className="form-grid-2">
            <label className="field"><span>Nilai grafik (koma)</span><input value={chartValues} onChange={(e) => setChartValues(e.target.value)} /></label>
            <label className="field"><span>Label sumbu (koma)</span><input value={chartLabels} onChange={(e) => setChartLabels(e.target.value)} /></label>
          </div>
        )}
        <div className="form-grid-2">
          <label className="field"><span>Angka / metrik sorotan</span><input value={metric} onChange={(e) => setMetric(e.target.value)} placeholder="Misal: 37%" /></label>
          <label className="field"><span>Keterangan metrik</span><input value={metricLabel} onChange={(e) => setMetricLabel(e.target.value)} placeholder="Percepatan koreksi" /></label>
        </div>
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Batal</button>
          <button type="submit" className="btn btn-dark">Simpan slide</button>
        </div>
      </form>
    </Modal>
  );
}

export default function SlidesPage() {
  const { decks, slides, saveDeck, deleteDeck, saveSlide, duplicateSlide, deleteSlide, moveSlide } = useResearch();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialDeck = searchParams.get("deck");
  const [activeDeckId, setActiveDeckId] = useState(initialDeck && decks.some((d) => d.id === initialDeck) ? initialDeck : decks[0]?.id || "");
  const [activeSlideId, setActiveSlideId] = useState(searchParams.get("slide") || "");
  const [presenting, setPresenting] = useState(false);
  const [autoplay, setAutoplay] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingSlide, setEditingSlide] = useState<Slide | undefined>();
  const [deckModal, setDeckModal] = useState(false);
  const [deckTitle, setDeckTitle] = useState("");
  const [deckSubtitle, setDeckSubtitle] = useState("");
  const [deckCategory, setDeckCategory] = useState("Presentasi Riset");

  const activeDeck = decks.find((d) => d.id === activeDeckId) || decks[0];
  const deckSlides = useMemo(() => slides.filter((s) => s.deckId === activeDeck?.id), [slides, activeDeck?.id]);
  const activeIndex = Math.max(0, deckSlides.findIndex((s) => s.id === activeSlideId));
  const activeSlide = deckSlides[activeIndex];

  useEffect(() => {
    if (!decks.some((d) => d.id === activeDeckId) && decks[0]) setActiveDeckId(decks[0].id);
  }, [decks, activeDeckId]);

  useEffect(() => {
    if (deckSlides.length && !deckSlides.some((s) => s.id === activeSlideId)) setActiveSlideId(deckSlides[0].id);
  }, [deckSlides, activeSlideId]);

  const selectDeck = (id: string) => {
    setActiveDeckId(id);
    const first = slides.find((s) => s.deckId === id);
    setActiveSlideId(first?.id || "");
    setAutoplay(false);
    setSearchParams({ deck: id });
  };

  const goStep = useCallback((delta: number) => {
    if (!deckSlides.length) return;
    const next = (activeIndex + delta + deckSlides.length) % deckSlides.length;
    setActiveSlideId(deckSlides[next].id);
  }, [activeIndex, deckSlides]);

  useEffect(() => {
    if (!presenting) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); goStep(1); }
      else if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); goStep(-1); }
      else if (e.key === "Home") { e.preventDefault(); setActiveSlideId(deckSlides[0]?.id || ""); }
      else if (e.key === "End") { e.preventDefault(); setActiveSlideId(deckSlides[deckSlides.length - 1]?.id || ""); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [presenting, goStep, deckSlides]);

  useEffect(() => {
    if (!autoplay) return;
    const timer = window.setInterval(() => goStep(1), 5500);
    return () => window.clearInterval(timer);
  }, [autoplay, goStep]);

  const exportOutline = () => {
    if (!activeDeck) return;
    const md = [`# ${activeDeck.title}`, `_${activeDeck.subtitle}_`, ""];
    deckSlides.forEach((s, i) => {
      md.push(`## Slide ${i + 1} — ${s.title}`, `**${s.eyebrow}**`, "", s.body, ...s.bullets.map((b) => `- ${b}`), "");
    });
    downloadText(md.join("\n"), `${activeDeck.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-outline.md`);
    toast.success("Kerangka presentasi diunduh (.md)");
  };

  return (
    <div className="slides-page">
      <header className="page-head">
        <div>
          <span className="eyebrow">STUDIO SLIDE & PRESENTASI</span>
          <h1>Susun bukti menjadi cerita panggung.</h1>
          <p className="lead">Pilih deck, sunting setiap slide, putar otomatis, atau buka mode presentasi layar penuh dengan navigasi papan ketik.</p>
        </div>
        <div className="page-head-actions">
          <button type="button" className="btn btn-outline" onClick={() => setDeckModal(true)}><Plus size={16} /> Deck baru</button>
          <button type="button" className="btn btn-coral" onClick={() => { setEditingSlide(undefined); setEditorOpen(true); }} disabled={!activeDeck}><Plus size={16} /> Tambah slide</button>
        </div>
      </header>

      <div className="deck-strip" role="tablist" aria-label="Daftar deck presentasi">
        {decks.map((d) => {
          const count = slides.filter((s) => s.deckId === d.id).length;
          return (
            <button type="button" role="tab" aria-selected={activeDeck?.id === d.id} key={d.id} className={`deck-tab ${activeDeck?.id === d.id ? "active" : ""}`} onClick={() => selectDeck(d.id)}>
              <span className="mono">{d.category.toUpperCase()}</span>
              <strong>{d.title}</strong>
              <small>{count} slide</small>
            </button>
          );
        })}
      </div>

      {activeDeck ? (
        <div className="studio-layout">
          <aside className="slide-rail" aria-label="Urutan slide">
            <div className="rail-head"><span className="mono-label">URUTAN SLIDE</span><span className="mono">{deckSlides.length}</span></div>
            <div className="rail-list">
              {deckSlides.map((s, idx) => (
                <div key={s.id} className={`rail-item ${s.id === activeSlide?.id ? "active" : ""}`}>
                  <button type="button" className="rail-select" onClick={() => { setActiveSlideId(s.id); setAutoplay(false); }}>
                    <span className={`rail-thumb mini-theme-${s.theme}`}><strong>{String(idx + 1).padStart(2, "0")}</strong><i /></span>
                    <span><strong>{s.title}</strong><small>{s.layout} · {s.theme}</small></span>
                  </button>
                  <div className="rail-mini-actions">
                    <button type="button" onClick={() => moveSlide(s.id, -1)} disabled={idx === 0} aria-label={`Geser slide ${idx + 1} ke atas`}><ChevronUp size={13} /></button>
                    <button type="button" onClick={() => moveSlide(s.id, 1)} disabled={idx === deckSlides.length - 1} aria-label={`Geser slide ${idx + 1} ke bawah`}><ChevronDown size={13} /></button>
                  </div>
                </div>
              ))}
            </div>
          </aside>

          <div className="studio-stage-col">
            {activeSlide ? (
              <>
                <div className="slide-stage-frame">
                  <SlideCanvas slide={activeSlide} />
                </div>
                <div className="studio-controls">
                  <div className="button-row">
                    <button type="button" className="icon-btn bordered" onClick={() => { setAutoplay(false); goStep(-1); }} aria-label="Slide sebelumnya"><ChevronLeft size={20} /></button>
                    <button type="button" className="btn btn-outline btn-compact" onClick={() => setAutoplay((a) => !a)}>
                      {autoplay ? <Pause size={15} /> : <Play size={15} />} {autoplay ? "Jeda otomatis" : "Putar otomatis"}
                    </button>
                    <button type="button" className="icon-btn bordered" onClick={() => { setAutoplay(false); goStep(1); }} aria-label="Slide berikutnya"><ChevronRight size={20} /></button>
                    <span className="mono slide-counter">{activeIndex + 1} / {deckSlides.length}</span>
                  </div>
                  <div className="button-row">
                    <button type="button" className="btn btn-dark btn-compact" onClick={() => setPresenting(true)}><Maximize2 size={15} /> Presentasi</button>
                    <button type="button" className="btn btn-outline btn-compact" onClick={() => { setEditingSlide(activeSlide); setEditorOpen(true); }}><Pencil size={14} /> Sunting</button>
                    <button type="button" className="btn btn-outline btn-compact" onClick={() => duplicateSlide(activeSlide)}><Copy size={14} /> Duplikat</button>
                    <button type="button" className="btn btn-outline btn-compact danger-text" onClick={() => { deleteSlide(activeSlide.id); toast.success("Slide dihapus"); }}><Trash2 size={14} /> Hapus</button>
                  </div>
                </div>

                <div className="speaker-notes-box">
                  <span className="mono-label">CATATAN PEMBICARA & METADATA DECK</span>
                  <p>{activeSlide.body || "Slide ini mengandalkan visual dan poin singkat. Jelaskan konteks secara lisan saat presentasi."}</p>
                  <div className="deck-meta-footer">
                    <span>{activeDeck.subtitle}</span>
                    <div className="button-row">
                      <button type="button" className="btn btn-ghost btn-compact" onClick={exportOutline}><Download size={14} /> Unduh kerangka .md</button>
                      {decks.length > 1 && <button type="button" className="btn btn-ghost btn-compact danger-text" onClick={() => { if (window.confirm(`Hapus deck “${activeDeck.title}” beserta seluruh slidenya?`)) { deleteDeck(activeDeck.id); const next = decks.find((d) => d.id !== activeDeck.id); if (next) selectDeck(next.id); } }}><Trash2 size={14} /> Hapus deck</button>}
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="empty-state">
                <h3>Deck ini belum memiliki slide.</h3>
                <p>Tambahkan slide pertama atau hapus deck kosong ini.</p>
                <button type="button" className="btn btn-coral" onClick={() => { setEditingSlide(undefined); setEditorOpen(true); }}><Plus size={16} /> Buat slide pertama</button>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="empty-state"><h3>Belum ada deck presentasi.</h3><p>Buat deck pertama Anda untuk mulai menyusun presentasi.</p><button type="button" className="btn btn-coral" onClick={() => setDeckModal(true)}>Deck baru</button></div>
      )}

      <Modal open={presenting && Boolean(activeSlide)} onOpenChange={(o) => { setPresenting(o); if (!o) setAutoplay(false); }} title={`Presentasi · ${activeDeck?.title || "Slide"}`} description="Gunakan tombol ← / → atau klik kontrol di bawah. Esc untuk menutup." size="xl">
        {activeSlide && (
          <div className="present-mode">
            <SlideCanvas slide={activeSlide} />
            <div className="present-controls">
              <button type="button" className="btn btn-outline btn-compact" onClick={() => goStep(-1)}><ChevronLeft size={16} /> Sebelumnya</button>
              <span className="mono">{activeIndex + 1} / {deckSlides.length}</span>
              <button type="button" className="btn btn-dark btn-compact" onClick={() => goStep(1)}>Berikutnya <ChevronRight size={16} /></button>
            </div>
          </div>
        )}
      </Modal>

      <SlideEditorModal open={editorOpen} onClose={() => setEditorOpen(false)} deckId={activeDeck?.id || ""} editing={editingSlide} />

      <Modal open={deckModal} onOpenChange={setDeckModal} title="Buat deck presentasi baru" size="md">
        <form onSubmit={async (e: React.FormEvent) => {
          e.preventDefault();
          if (deckTitle.trim().length < 3) { toast.error("Judul deck minimal 3 karakter."); return; }
          const draft: DeckDraft = { title: deckTitle.trim(), subtitle: deckSubtitle.trim() || "Deck presentasi riset pribadi", category: deckCategory.trim() || "Presentasi", duration: "Kustom" };
          const created = await saveDeck(draft);
          const first = await saveSlide({ deckId: created.id, eyebrow: "PEMBUKA", title: created.title, body: created.subtitle, bullets: [], theme: "ink", layout: "statement", metric: "01", metricLabel: "Slide pembuka", chartValues: [], chartLabels: [] });
          selectDeck(created.id);
          setActiveSlideId(first.id);
          setDeckTitle(""); setDeckSubtitle(""); setDeckModal(false);
          toast.success("Deck baru beserta slide pembuka dibuat");
        }} className="form-stack">
          <label className="field"><span>Judul deck *</span><input value={deckTitle} onChange={(e) => setDeckTitle(e.target.value)} placeholder="Misal: Laporan Riset Triwulan I" /></label>
          <label className="field"><span>Subjudul</span><textarea rows={2} value={deckSubtitle} onChange={(e) => setDeckSubtitle(e.target.value)} /></label>
          <label className="field"><span>Kategori</span><input value={deckCategory} onChange={(e) => setDeckCategory(e.target.value)} /></label>
          <div className="modal-actions"><button type="button" className="btn btn-ghost" onClick={() => setDeckModal(false)}>Batal</button><button type="submit" className="btn btn-dark">Buat deck</button></div>
        </form>
      </Modal>
    </div>
  );
}
